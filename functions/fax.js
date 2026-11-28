/* Fax on Telnyx Programmable Fax. Routes (function `fax`):
     GET  /status?orgId            is the Telnyx key configured? (any Fax access)
     POST /send   {orgId, faxId}   submit a draft (Edit)
     POST /retry  {orgId, faxId}   resubmit a failed fax (Edit)
     POST /webhook                 Telnyx webhooks, Ed25519-verified
     GET  /media/<token>           the PDF for Telnyx to fetch; the token is random, single-fax and expires in 60 minutes
   Nothing here claims a fax was sent: status moves only on Telnyx's answers and webhooks. */
const crypto = require('crypto');
const { EMU, UUID, atLeast, httpErr, bucket, functionUrl, gql, caller, levelOf } = require('./lib/common');
const { E164, verifySignature, keyUsable, sendFax, RANK, STATUS_OF_EVENT } = require('./lib/telnyx');
const { storeFile, audit, AUDIT_VARS, AUDIT_INSERT } = require('./files');

const MEDIA_TTL_MS = 60 * 60 * 1000;
const MAX_INBOUND = 50 * 1000 * 1000; // Telnyx's own media limit
const NOT_CONNECTED = 'Fax is not connected yet. An administrator needs to add the Telnyx key.';
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

const Q_FAX = `query FnFax($orgId: UUID!, $id: UUID!) {
  fxFaxes(where: {id: {eq: $id}, orgId: {eq: $orgId}}, limit: 1) {
    id direction status toNumber attempts telnyxId
    file { id status type storagePath }
  }
  fxConfig(key: {orgId: $orgId}) { faxNumber connectionId }
}`;
const M_PREPARE = `mutation FnFaxPrepare($id: UUID!, $attempts: Int!, $hash: String!, $expires: Timestamp!) {
  fxFax_update(id: $id, data: {attempts: $attempts, mediaTokenHash: $hash, mediaTokenExpires: $expires, updatedAt_expr: "request.time"})
}`;
// One variable per field: the Admin API does not accept whole *_Data objects as variables.
const EV_VARS = '$eventType: String!, $telnyxEventId: String, $evStatus: String, $detail: String, $occurredAt: Timestamp!';
const EV_INSERT = 'fxEvent_insert(data: {orgId: $orgId, faxId: $id, eventType: $eventType, telnyxEventId: $telnyxEventId, status: $evStatus, detail: $detail, occurredAt: $occurredAt})';
const M_QUEUED = `mutation FnFaxQueued(${AUDIT_VARS}, $id: UUID!, $telnyxId: String!, $from: String!, ${EV_VARS}) @transaction {
  telnyx: fxFax_update(id: $id, data: {telnyxId: $telnyxId, fromNumber: $from, updatedAt_expr: "request.time"})
  queued: fxFax_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}, status: {in: ["draft", "failed"]}}}, data: {status: "queued", queuedAt_expr: "request.time", failureReason: null, finishedAt: null})
  ${EV_INSERT}
  ${AUDIT_INSERT}
}`;
const M_REFUSED = `mutation FnFaxRefused(${AUDIT_VARS}, $id: UUID!, $reason: String!) @transaction {
  fxFax_update(id: $id, data: {failureReason: $reason, mediaTokenHash: null, mediaTokenExpires: null, updatedAt_expr: "request.time"})
  ${AUDIT_INSERT}
}`;
const Q_BY_TELNYX = `query FnFaxByTelnyx($telnyxId: String!, $eventId: String!) {
  fxFaxes(where: {telnyxId: {eq: $telnyxId}}, limit: 1) { id org { id } direction status attempts toNumber pages }
  fxEvents(where: {telnyxEventId: {eq: $eventId}}, limit: 1) { id }
}`;
const Q_BY_ID = `query FnFaxById($id: UUID!) { fxFax(id: $id) { id org { id } direction status attempts toNumber telnyxId pages } }`;
const M_PROGRESS = `mutation FnFaxProgress($orgId: UUID!, $id: UUID!, $status: String!, $telnyxId: String!, ${EV_VARS}) @transaction {
  fxFax_update(id: $id, data: {status: $status, telnyxId: $telnyxId, updatedAt_expr: "request.time"})
  ${EV_INSERT}
}`;
const M_DELIVERED = `mutation FnFaxDelivered(${AUDIT_VARS}, $id: UUID!, $telnyxId: String!, $pages: Int, ${EV_VARS}) @transaction {
  fxFax_update(id: $id, data: {status: "delivered", telnyxId: $telnyxId, pages: $pages, finishedAt_expr: "request.time", mediaTokenHash: null, mediaTokenExpires: null, updatedAt_expr: "request.time"})
  ${EV_INSERT}
  ${AUDIT_INSERT}
}`;
const M_FAILED = `mutation FnFaxFailed(${AUDIT_VARS}, $id: UUID!, $telnyxId: String!, $reason: String!, ${EV_VARS}) @transaction {
  fxFax_update(id: $id, data: {status: "failed", telnyxId: $telnyxId, failureReason: $reason, finishedAt_expr: "request.time", mediaTokenHash: null, mediaTokenExpires: null, updatedAt_expr: "request.time"})
  ${EV_INSERT}
  ${AUDIT_INSERT}
}`;
const M_EVENT = `mutation FnFaxEvent($orgId: UUID!, $id: UUID!, ${EV_VARS}) { ${EV_INSERT} }`;
const Q_INBOUND = `query FnInbound($to: String!, $telnyxId: String!) {
  fxConfigs(where: {faxNumber: {eq: $to}}, limit: 1) { org { id } }
  fxFaxes(where: {telnyxId: {eq: $telnyxId}}, limit: 1) { id }
}`;
const M_INBOUND = `mutation FnInboundFax(${AUDIT_VARS}, $id: UUID!, $from: String, $to: String!, $pages: Int, $telnyxId: String!, $fileId: UUID!, ${EV_VARS}) @transaction {
  fxFax_insert(data: {id: $id, orgId: $orgId, direction: "inbound", status: "received", fromNumber: $from, toNumber: $to, pages: $pages, telnyxId: $telnyxId, fileId: $fileId, coverSheet: false, finishedAt_expr: "request.time", createdBy: $uid})
  ${EV_INSERT}
  ${AUDIT_INSERT}
}`;
const Q_MEDIA = `query FnFaxMedia($hash: String!) {
  fxFaxes(where: {mediaTokenHash: {eq: $hash}}, limit: 1) { id status mediaTokenExpires file { storagePath type status } }
}`;

const SYSTEM = { uid: 'system:telnyx', email: null };
const auditRow = (orgId, action, id, summary, who) => audit(orgId, 'fax', action, id, summary, who, 'fax');
const evVars = (eventType, telnyxEventId, evStatus, detail, occurredAt) => ({ eventType, telnyxEventId: telnyxEventId || null, evStatus: evStatus || null, detail: detail || null, occurredAt: occurredAt || new Date().toISOString() });

function secrets(ctx) {
  const v = (s) => { try { return s.value() || ''; } catch (e) { return ''; } };
  return { apiKey: v(ctx.apiKey), publicKey: v(ctx.publicKey) };
}

async function status(req, res, ctx) {
  const who = await caller(req);
  const orgId = String(req.query.orgId || '');
  const level = await levelOf(orgId, who.uid, 'fax');
  if (!level) throw httpErr(403, 'You do not have access to Fax.', 'forbidden');
  const s = secrets(ctx);
  res.json({ keyConfigured: keyUsable(s.apiKey), webhookKeyConfigured: Buffer.from(s.publicKey.trim(), 'base64').length === 32, webhookUrl: functionUrl('fax') + '/webhook' });
}

async function submit(req, res, ctx, retry) {
  if (req.method !== 'POST') throw httpErr(405, 'Use POST.');
  const who = await caller(req);
  const { orgId, faxId } = req.body || {};
  if (!UUID.test(orgId || '') || !UUID.test(faxId || '')) throw httpErr(400, 'This fax was not found.', 'not_found');
  const level = await levelOf(orgId, who.uid, 'fax');
  if (!level) throw httpErr(403, 'You do not have access to Fax.', 'forbidden');
  if (!atLeast(level, 'edit')) throw httpErr(403, 'You need Edit access to Fax to send faxes.', 'forbidden');
  const d = await gql(Q_FAX, { orgId, id: faxId });
  const fax = d.fxFaxes && d.fxFaxes[0];
  if (!fax || fax.direction !== 'outbound') throw httpErr(404, 'This fax was not found.', 'not_found');
  const { apiKey } = secrets(ctx);
  if (!keyUsable(apiKey)) throw httpErr(409, NOT_CONNECTED, 'not_connected');
  const cfg = d.fxConfig;
  if (!cfg || !cfg.faxNumber || !cfg.connectionId) throw httpErr(409, 'Add this organization\'s fax number and Telnyx connection in Fax settings first. Nothing was sent.', 'no_number');
  if (retry ? fax.status !== 'failed' : fax.status !== 'draft') throw httpErr(409, retry ? 'Only failed faxes can be retried.' : 'This fax was already submitted.', 'bad_state');
  if (!E164.test(fax.toNumber || '')) throw httpErr(400, 'Enter the fax number with its country code, for example +1 408 555 0100.', 'bad_number');
  if (!fax.file || fax.file.status !== 'active' || fax.file.type !== 'application/pdf') throw httpErr(400, 'Add a PDF document to this fax first.', 'no_document');

  const token = crypto.randomBytes(32).toString('base64url');
  const attempts = (fax.attempts || 0) + 1;
  await gql(M_PREPARE, { id: faxId, attempts, hash: sha256(token), expires: new Date(Date.now() + MEDIA_TTL_MS).toISOString() }, who);
  let data;
  try {
    data = await sendFax({
      apiKey, connectionId: cfg.connectionId, from: cfg.faxNumber, to: fax.toNumber,
      mediaUrl: functionUrl('fax') + '/media/' + token, webhookUrl: functionUrl('fax') + '/webhook',
      clientState: Buffer.from(`${faxId}:${attempts}`).toString('base64'),
    });
  } catch (e) {
    await gql(M_REFUSED, { ...auditRow(orgId, 'fax.refused', faxId, e.telnyx || e.message, who), id: faxId, reason: e.telnyx || e.message }, who);
    throw e;
  }
  await gql(M_QUEUED, { ...auditRow(orgId, retry ? 'fax.retry' : 'fax.send', faxId, fax.toNumber, who), id: faxId, telnyxId: data.id, from: cfg.faxNumber, ...evVars('submitted', null, 'queued', data.status) }, who);
  res.json({ id: faxId, status: 'queued', telnyxId: data.id });
}

/** Find the outbound fax a webhook is about: by Telnyx fax id, or (before our own write lands) by client_state. */
async function findOutbound(p, eventId) {
  const d = await gql(Q_BY_TELNYX, { telnyxId: String(p.fax_id || ''), eventId });
  if (d.fxEvents && d.fxEvents.length) return { duplicate: true };
  if (d.fxFaxes && d.fxFaxes[0]) return { fax: d.fxFaxes[0] };
  try {
    const [id, n] = Buffer.from(String(p.client_state || ''), 'base64').toString('utf8').split(':');
    if (UUID.test(id || '')) {
      const r = await gql(Q_BY_ID, { id });
      const f = r.fxFax;
      if (f && f.direction === 'outbound' && String(f.attempts) === n && (!f.telnyxId || f.telnyxId === p.fax_id)) return { fax: f };
    }
  } catch (e) { /* not ours */ }
  return {};
}

async function outboundEvent(type, ev, p) {
  const { fax, duplicate } = await findOutbound(p, ev.id);
  if (duplicate || !fax) return duplicate ? 'duplicate' : 'unknown fax';
  const orgId = fax.org.id;
  const next = STATUS_OF_EVENT[type];
  const ev0 = evVars(type, ev.id, next, p.failure_reason || (p.page_count != null ? String(p.page_count) + ' pages' : null), ev.occurred_at);
  const telnyxId = String(p.fax_id || '');
  if ((RANK[next] || 0) <= (RANK[fax.status] || 0)) { await gql(M_EVENT, { orgId, id: fax.id, ...ev0 }, SYSTEM); return 'kept ' + fax.status; }
  if (next === 'delivered') {
    await gql(M_DELIVERED, { ...auditRow(orgId, 'fax.delivered', fax.id, fax.toNumber, SYSTEM), id: fax.id, telnyxId, pages: Number.isInteger(p.page_count) ? p.page_count : (fax.pages ?? null), ...ev0 }, SYSTEM);
  } else if (next === 'failed') {
    const reason = String(p.failure_reason || 'unknown').slice(0, 200);
    await gql(M_FAILED, { ...auditRow(orgId, 'fax.failed', fax.id, reason, SYSTEM), id: fax.id, telnyxId, reason, ...ev0 }, SYSTEM);
  } else {
    await gql(M_PROGRESS, { orgId, id: fax.id, status: next, telnyxId, ...ev0 }, SYSTEM);
  }
  return next;
}

async function inboundReceived(ev, p) {
  const to = String(p.to || ''), from = String(p.from || '');
  const d = await gql(Q_INBOUND, { to, telnyxId: String(p.fax_id || '') });
  if (d.fxFaxes && d.fxFaxes.length) return 'duplicate';
  const cfg = d.fxConfigs && d.fxConfigs[0];
  if (!cfg) { console.warn('[fax] inbound fax for a number no organization uses', to); return 'no organization'; }
  const url = String(p.media_url || '');
  // Telnyx sends a signed HTTPS link (S3). The emulator test serves the PDF from a local mock.
  if (!/^https:\/\//.test(url) && !(EMU && /^http:\/\/127\.0\.0\.1[:/]/.test(url))) throw httpErr(400, 'media_url must be https');
  const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw httpErr(502, 'Could not download the received fax (HTTP ' + r.status + ')');
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX_INBOUND) throw httpErr(413, 'Received fax is too large');
  const orgId = cfg.org.id;
  const faxId = crypto.randomUUID();
  const day = (ev.occurred_at || new Date().toISOString()).slice(0, 10);
  const file = await storeFile({ orgId, module: 'fax', entity: 'fax', entityId: faxId, name: `Fax from ${from || 'unknown'} ${day}.pdf`, buf, source: 'fax', who: SYSTEM, action: 'file.fax.receive' });
  try {
    await gql(M_INBOUND, { ...auditRow(orgId, 'fax.receive', faxId, from, SYSTEM), id: faxId, from: from || null, to, pages: Number.isInteger(p.page_count) ? p.page_count : file.pages, telnyxId: String(p.fax_id || ''), fileId: file.id, ...evVars('fax.received', ev.id, 'received', from, ev.occurred_at) }, SYSTEM);
  } catch (e) {
    // A duplicate webhook raced us: the other delivery stored the fax. Remove this copy's bytes.
    await bucket().file(file.storagePath).delete({ ignoreNotFound: true }).catch(() => {});
    const again = await gql(Q_INBOUND, { to, telnyxId: String(p.fax_id || '') });
    if (again.fxFaxes && again.fxFaxes.length) return 'duplicate';
    throw e;
  }
  return 'received';
}

async function webhook(req, res, ctx) {
  if (req.method !== 'POST') throw httpErr(405, 'Use POST.');
  const { publicKey } = secrets(ctx);
  const raw = req.rawBody || Buffer.from('');
  const v = verifySignature(raw, req.get('telnyx-signature-ed25519'), req.get('telnyx-timestamp'), publicKey);
  if (!v.ok) { console.warn('[fax] webhook rejected:', v.why); throw httpErr(401, 'Invalid signature', 'bad_signature'); }
  let body;
  try { body = JSON.parse(raw.toString('utf8')); } catch (e) { throw httpErr(400, 'Invalid JSON'); }
  const ev = (body && body.data) || {};
  const p = ev.payload || {};
  const type = String(ev.event_type || '');
  if (!ev.id || !type.startsWith('fax.')) { res.json({ ok: true, ignored: 'not a fax event' }); return; }
  let result;
  if (type === 'fax.received') result = await inboundReceived(ev, p);
  else if (STATUS_OF_EVENT[type] && p.direction !== 'inbound') result = await outboundEvent(type, ev, p);
  else result = 'ignored';
  res.json({ ok: true, result });
}

async function media(req, res) {
  const token = req.path.replace(/^\/media\//, '');
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw httpErr(404, 'Not found');
  const d = await gql(Q_MEDIA, { hash: sha256(token) });
  const f = d.fxFaxes && d.fxFaxes[0];
  if (!f || !f.file || f.file.status !== 'active' || !f.mediaTokenExpires || new Date(f.mediaTokenExpires).getTime() < Date.now()) throw httpErr(404, 'Not found');
  const [buf] = await bucket().file(f.file.storagePath).download();
  res.set({ 'Content-Type': 'application/pdf', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline; filename="fax.pdf"' });
  res.status(200).send(buf);
}

async function router(req, res, ctx) {
  const p = req.path.replace(/\/+$/, '');
  if (p === '/status') return status(req, res, ctx);
  if (p === '/send') return submit(req, res, ctx, false);
  if (p === '/retry') return submit(req, res, ctx, true);
  if (p === '/webhook') return webhook(req, res, ctx);
  if (p.startsWith('/media/') && req.method === 'GET') return media(req, res);
  throw httpErr(404, 'Not found.');
}

module.exports = { router, NOT_CONNECTED };
