/* Documents service. Every byte goes through here: Storage rules deny all client access.
   Routes (function `files`):
     POST /upload?orgId&module&entity&entityId&name&sensitive=0|1&source=upload|scan   body: the file bytes
     GET  /download?orgId&id&mode=inline|attachment
     POST /delete   {orgId, id}
   Access is the caller's Access row on the file's module: view to open, edit to upload (and to open sensitive
   files), manage to delete. Each action writes an AuditEvent row. */
const crypto = require('crypto');
const { UUID, MODULE_KEY, atLeast, httpErr, bucket, gql, caller, levelOf } = require('./lib/common');
const { MAX_BYTES, sniff, pdfPages, cleanName } = require('./lib/sniff');

const ENTITY = /^[a-z][a-zA-Z0-9_-]{0,39}$/;
const ENTITY_ID = /^[A-Za-z0-9_.:-]{1,100}$/;

const M_INSERT = `mutation FnFileInsert($file: FlFile_Data!, $audit: AuditEvent_Data!) @transaction {
  flFile_insert(data: $file)
  auditEvent_insert(data: $audit)
}`;
const Q_FILE = `query FnFile($orgId: UUID!, $id: UUID!) {
  flFiles(where: {id: {eq: $id}, orgId: {eq: $orgId}, status: {eq: "active"}}, limit: 1) {
    id module entity entityId name type size pages sensitive storagePath
  }
}`;
const M_AUDIT = `mutation FnAudit($audit: AuditEvent_Data!) { auditEvent_insert(data: $audit) }`;
const M_DELETE = `mutation FnFileDelete($orgId: UUID!, $id: UUID!, $uid: String!, $audit: AuditEvent_Data!) @transaction {
  flFile_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {status: "deleted", deletedAt_expr: "request.time", deletedBy: $uid, updatedAt_expr: "request.time"})
  auditEvent_insert(data: $audit)
}`;

const audit = (orgId, module, action, id, summary, who) => ({ orgId, module, action, entity: 'file', entityId: id, summary: summary || null, actorUid: who.uid, actorEmail: who.email || null });

async function loadFile(orgId, id) {
  if (!UUID.test(orgId || '') || !UUID.test(id || '')) throw httpErr(404, 'This file was not found.', 'not_found');
  const d = await gql(Q_FILE, { orgId, id });
  const f = d && d.flFiles && d.flFiles[0];
  if (!f) throw httpErr(404, 'This file was not found.', 'not_found');
  return f;
}

/** Store bytes and their metadata row. Used by uploads and by the Fax module for received faxes. */
async function storeFile({ orgId, module, entity, entityId, name, buf, sensitive = false, source = 'upload', who, id = crypto.randomUUID(), action = 'file.upload' }) {
  const kind = sniff(buf, name);
  if (!kind) throw httpErr(415, 'This file type is not supported. Upload a PDF, a photo (JPEG, PNG, HEIC or WebP) or an Office document (Word, Excel or PowerPoint).', 'bad_type');
  const pages = kind.ext === 'pdf' ? await pdfPages(buf) : kind.type.startsWith('image/') ? 1 : null;
  const clean = cleanName(name, kind.ext);
  const storagePath = `orgs/${orgId}/${module}/${id}`;
  const obj = bucket().file(storagePath);
  await obj.save(buf, { resumable: false, contentType: kind.type, metadata: { cacheControl: 'private, max-age=0', metadata: { orgId, module, entity, entityId, uploadedBy: who.uid } } });
  try {
    await gql(M_INSERT, {
      file: { id, orgId, module, entity, entityId, name: clean, type: kind.type, size: buf.length, pages, sensitive: !!sensitive, source, storagePath, uploadedBy: who.uid, uploadedByEmail: who.email || null, createdBy: who.uid },
      audit: audit(orgId, module, action, id, clean, who),
    });
  } catch (e) {
    await obj.delete({ ignoreNotFound: true }).catch(() => {});
    throw e;
  }
  return { id, name: clean, type: kind.type, size: buf.length, pages, sensitive: !!sensitive, source, storagePath };
}

async function upload(req, res) {
  if (req.method !== 'POST') throw httpErr(405, 'Use POST to upload.');
  const who = await caller(req);
  const q = req.query;
  const orgId = String(q.orgId || ''), module = String(q.module || ''), entity = String(q.entity || ''), entityId = String(q.entityId || '');
  if (!UUID.test(orgId) || !MODULE_KEY.test(module) || !ENTITY.test(entity) || !ENTITY_ID.test(entityId)) throw httpErr(400, 'This upload is missing where the file belongs. Reload the page and try again.', 'bad_request');
  const level = await levelOf(orgId, who.uid, module);
  if (!level) throw httpErr(403, 'You do not have access to these files.', 'forbidden');
  if (!atLeast(level, 'edit')) throw httpErr(403, 'You need Edit access to upload files.', 'forbidden');
  const buf = req.rawBody;
  if (!buf || !buf.length) throw httpErr(400, 'The file is empty. Choose another file.', 'empty');
  if (buf.length > MAX_BYTES) throw httpErr(413, 'This file is larger than 20 MB. Choose a smaller file or scan fewer pages.', 'too_large');
  const source = q.source === 'scan' ? 'scan' : 'upload';
  const out = await storeFile({ orgId, module, entity, entityId, name: String(q.name || ''), buf, sensitive: q.sensitive === '1', source, who });
  delete out.storagePath;
  res.status(201).json(out);
}

async function download(req, res) {
  const who = await caller(req);
  const orgId = String(req.query.orgId || ''), id = String(req.query.id || '');
  const f = await loadFile(orgId, id);
  const level = await levelOf(orgId, who.uid, f.module);
  if (!level) throw httpErr(403, 'You do not have access to this file.', 'forbidden');
  if (f.sensitive && !atLeast(level, 'edit')) throw httpErr(403, 'This file is marked sensitive. You need Edit access to open it.', 'forbidden');
  const inline = req.query.mode !== 'attachment';
  const [buf] = await bucket().file(f.storagePath).download();
  await gql(M_AUDIT, { audit: audit(orgId, f.module, inline ? 'file.view' : 'file.download', f.id, f.name, who) });
  res.set({
    'Content-Type': f.type,
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Access-Control-Expose-Headers': 'Content-Disposition',
  });
  res.status(200).send(buf);
}

async function remove(req, res) {
  if (req.method !== 'POST') throw httpErr(405, 'Use POST to delete.');
  const who = await caller(req);
  const b = req.body || {};
  const f = await loadFile(String(b.orgId || ''), String(b.id || ''));
  const level = await levelOf(b.orgId, who.uid, f.module);
  if (!level) throw httpErr(403, 'You do not have access to this file.', 'forbidden');
  if (!atLeast(level, 'manage')) throw httpErr(403, 'You need Manage access to delete files.', 'forbidden');
  await bucket().file(f.storagePath).delete({ ignoreNotFound: true });
  await gql(M_DELETE, { orgId: b.orgId, id: f.id, uid: who.uid, audit: audit(b.orgId, f.module, 'file.delete', f.id, f.name, who) });
  res.status(200).json({ id: f.id, deleted: true });
}

const ROUTES = { '/upload': upload, '/download': download, '/delete': remove };
async function router(req, res) {
  const fn = ROUTES[req.path.replace(/\/+$/, '')];
  if (!fn) throw httpErr(404, 'Not found.');
  await fn(req, res);
}

module.exports = { router, storeFile, loadFile };
