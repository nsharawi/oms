/* Files (documents service) end-to-end test, run by tests/run.js against the Auth, SQL Connect, Storage, Functions and
   Hosting emulators. Covers the files Cloud Function's access rules (view / edit / manage / sensitive / other org),
   Storage rules denying direct access, the Files card, the scanner and the Documents library.
   On branch team/files it also runs tests/modules/fax.js (CI runs only this file there). */
const path = require('path');
const { PDFDocument } = require('pdf-lib');
const { sniff, cleanName } = require('../../functions/lib/sniff');
const { verifySignature, keyUsable } = require('../../functions/lib/telnyx');
const crypto = require('crypto');

async function makePdf(pages) {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([612, 792]).drawText('Masjid Hub test page ' + (i + 1), { x: 72, y: 700, size: 18 });
  return Buffer.from(await d.save());
}

module.exports = async function (t) {
  const { page } = t;
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
  const LIB = { module: 'files', entity: 'library', entityId: 'org' };
  const asUser = async (email, pw, orgId) => {
    await t.signInAs(email, pw);
    await t.waitText(/Assalamu alaikum|Welcome/, 20000);
    await ev((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, orgId);
    await page.reload(); await t.waitText(/Assalamu alaikum/, 20000);
  };
  // Upload / download / delete through MH.files inside the page (it adds the caller's ID token).
  const upload = (spec, b64, name, type, opt = {}) => ev(async ([s, b, n, ty, o]) => {
    const bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
    try { return { ok: true, data: await MH.files.upload(s, new Blob([bin], { type: ty }), { name: n, ...o }) }; } catch (e) { return { ok: false, status: e.status, error: e.message }; }
  }, [spec, b64, name, type, opt]);
  const download = (orgId, id, mode = 'inline') => ev(async ([o, i, m]) => {
    try { const b = await MH.files.call('files', '/download', { query: { orgId: o, id: i, mode: m }, blob: true }); return { ok: true, size: b.size, type: b.type }; } catch (e) { return { ok: false, status: e.status, error: e.message }; }
  }, [orgId, id, mode]);
  const remove = (orgId, id) => ev(async ([o, i]) => {
    try { return { ok: true, data: await MH.files.call('files', '/delete', { method: 'POST', body: { orgId: o, id: i } }) }; } catch (e) { return { ok: false, status: e.status, error: e.message }; }
  }, [orgId, id]);
  const waitFile = async (name) => { let f; for (let i = 0; i < 60 && !f; i++) { f = (await list()).find((x) => x.name === name); if (!f) await page.waitForTimeout(500); } if (!f) throw new Error(name + ' not in the list: ' + JSON.stringify((await list()).map((x) => [x.name, x.pages, x.source]))); return f; };
  const list = async (vars) => { const r = await t.q('FlListFiles', { orgId: t.orgId, ...LIB, ...vars }); if (!r.ok) throw new Error('FlListFiles: ' + r.error); return r.data.flFiles; };

  const pdf2 = (await makePdf(2)).toString('base64');
  let bylawsId, photoId, secretId;

  await step('server helpers: type detection from bytes and Telnyx signature check (unit)', async () => {
    expect(sniff(Buffer.from(pdf2, 'base64'), 'x.pdf').type === 'application/pdf', 'PDF not detected');
    expect(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]), 'a.jpg').type === 'image/jpeg', 'JPEG not detected');
    expect(sniff(Buffer.from('<html><script>alert(1)</script></html>'), 'evil.pdf') === null, 'HTML renamed .pdf was accepted');
    expect(sniff(Buffer.from('MZ\x90\x00\x03\x00\x00\x00', 'latin1'), 'setup.exe') === null, 'EXE accepted');
    expect(sniff(Buffer.from('PK\x03\x04[Content_Types].xml word/document.xml vbaProject.bin', 'latin1'), 'm.docx') === null, 'macro document accepted');
    expect(cleanName('../../etc/passwd', 'pdf') === 'passwd.pdf', 'path not stripped: ' + cleanName('../../etc/passwd', 'pdf'));
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    const pub = publicKey.export({ format: 'der', type: 'spki' }).subarray(12).toString('base64');
    const body = Buffer.from('{"data":{"event_type":"fax.delivered"}}');
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = crypto.sign(null, Buffer.concat([Buffer.from(ts + '|'), body]), privateKey).toString('base64');
    expect(verifySignature(body, sig, ts, pub).ok, 'valid signature rejected');
    expect(!verifySignature(Buffer.from(body.toString() + ' '), sig, ts, pub).ok, 'tampered body accepted');
    expect(!verifySignature(body, sig, String(Number(ts) - 600), pub).ok, 'stale timestamp accepted');
    expect(!keyUsable('') && !keyUsable('unset') && keyUsable('KEY0123456789abcdefghijkl'), 'keyUsable wrong');
  });

  await step('Documents library: empty state when switched on', async () => {
    const r = await t.m('SetModuleEnabled', { orgId: t.orgId, module: 'files', enabled: true });
    expect(r.ok, 'SetModuleEnabled: ' + r.error);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await t.go('files');
    await t.waitText(/Organization files.*No files yet/, 20000);
    await t.shot('empty');
  });

  await step('upload a PDF through the files function (edit) and see pages and size in the card', async () => {
    const r = await upload(LIB, pdf2, 'Bylaws 2026.pdf', 'application/pdf');
    expect(r.ok, 'upload failed: ' + r.error);
    expect(r.data.type === 'application/pdf' && r.data.pages === 2, 'unexpected metadata ' + JSON.stringify(r.data));
    bylawsId = r.data.id;
    await ev(() => { MH.files.refresh({ module: 'files', entity: 'library', entityId: 'org' }); });
    await t.waitText(/Bylaws 2026\.pdf.*PDF · 2 pages/, 20000);
  });

  await step('upload a photo with the Upload button (file picker)', async () => {
    const png = await ev(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d'); x.fillStyle = '#0b57d0'; x.fillRect(0, 0, 64, 48); return c.toDataURL('image/png').split(',')[1]; });
    await page.setInputFiles('.fl-card input[type=file]', { name: 'Insurance certificate.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    photoId = (await waitFile('Insurance certificate.png')).id;
    await t.waitText(/Insurance certificate\.png.*PNG · 1 page/, 20000);
  });

  await step('the server refuses disguised and unsupported files', async () => {
    const r = await upload(LIB, Buffer.from('<html><body>not a pdf</body></html>').toString('base64'), 'trick.pdf', 'application/pdf');
    expect(!r.ok && r.status === 415 && /not supported/.test(r.error), 'disguised HTML accepted: ' + JSON.stringify(r));
    const big = await ev(async () => { try { await MH.files.upload({ module: 'files', entity: 'library', entityId: 'org' }, new Blob([new Uint8Array(21 * 1024 * 1024)]), { name: 'big.pdf' }); return 'allowed'; } catch (e) { return e.message; } });
    expect(/larger than 20 MB/.test(big), 'oversize not refused: ' + big);
  });

  await step('open, download and preview a file (view) and every access is audited', async () => {
    const r = await download(t.orgId, bylawsId, 'attachment');
    expect(r.ok && r.size > 200 && /pdf/.test(r.type), 'download failed ' + JSON.stringify(r));
    await page.click(`.fl-card [data-act="fl_open"][data-id="${bylawsId}"]`);
    await page.waitForSelector('#dlg.on .fl-pdf, #dlg.on .fl-state', { timeout: 20000 });
    await page.click('#dlg .dlg-head [data-act="closeDlg"]');
    const log = await t.q('AuditLog', { orgId: t.orgId, limit: 100 });
    expect(log.ok, 'AuditLog: ' + log.error);
    const acts = log.data.auditEvents.map((e) => e.action);
    for (const a of ['file.upload', 'file.download', 'file.view']) expect(acts.includes(a), 'audit row missing: ' + a + ' in ' + acts.join(','));
  });

  await step('rename and mark sensitive (manage), with a sensitive upload', async () => {
    let r = await t.m('FlRename', { orgId: t.orgId, module: 'files', id: photoId, name: 'Insurance 2026.png' });
    expect(r.ok, 'rename: ' + r.error);
    r = await upload(LIB, pdf2, 'Board minutes (private).pdf', 'application/pdf', { sensitive: true });
    expect(r.ok && r.data.sensitive === true, 'sensitive upload failed ' + JSON.stringify(r));
    secretId = r.data.id;
    const s = await t.q('FlListSensitive', { orgId: t.orgId, ...LIB });
    expect(s.ok && s.data.flFiles.some((f) => f.id === secretId), 'sensitive list missing the file');
    expect(!(await list()).some((f) => f.id === secretId), 'sensitive file in the normal list');
  });

  await step('Storage rules deny direct client reads and writes, even for the uploader', async () => {
    const res = await ev(async ([org, id]) => {
      const tok = await MH.user.getIdToken();
      const out = [];
      for (const b of ['demo-oms.appspot.com', 'demo-oms.firebasestorage.app']) {
        const p = encodeURIComponent(`orgs/${org}/files/${id}`);
        const g = await fetch(`http://127.0.0.1:9199/v0/b/${b}/o/${p}?alt=media`, { headers: { Authorization: 'Firebase ' + tok } });
        const w = await fetch(`http://127.0.0.1:9199/v0/b/${b}/o?name=${p}`, { method: 'POST', headers: { Authorization: 'Firebase ' + tok, 'Content-Type': 'application/pdf' }, body: '%PDF-1.4' });
        out.push([g.status, w.status]);
      }
      return out;
    }, [t.orgId, bylawsId]);
    for (const [g, w] of res) expect(g === 403 && w === 403, 'direct Storage access not denied: ' + JSON.stringify(res));
  });

  await step('another organization: guessed ids are not found and other-org uploads are scoped', async () => {
    let r = await download(t.otherOrgId, bylawsId);
    expect(!r.ok && r.status === 404, 'cross-org download not refused ' + JSON.stringify(r));
    r = await remove(t.otherOrgId, bylawsId);
    expect(!r.ok && r.status === 404, 'cross-org delete not refused ' + JSON.stringify(r));
    const m = await t.m('FlRename', { orgId: t.otherOrgId, module: 'files', id: bylawsId, name: 'hijack.pdf' });
    expect(!m.ok, 'cross-org rename allowed');
    expect((await list()).find((f) => f.id === bylawsId).name === 'Bylaws 2026.pdf', 'name changed by cross-org call');
  });

  await step('people cannot call the server-only write operations, even as a manager', async () => {
    const a = await t.m('FlSrvAudit', { orgId: t.orgId, module: 'files', action: 'file.view', auditEntity: 'file', auditId: 'x', summary: null, uid: 'forged', email: null });
    expect(!a.ok, 'FlSrvAudit callable by a person');
    const b = await t.m('FlSrvDeleteFile', { orgId: t.orgId, module: 'files', action: 'file.delete', auditEntity: 'file', auditId: bylawsId, summary: null, uid: 'forged', email: null, id: bylawsId });
    expect(!b.ok, 'FlSrvDeleteFile callable by a person');
    expect((await list()).some((f) => f.id === bylawsId), 'file deleted by a forged call');
  });

  const cleanUi = async () => {
    await ev(() => { const el = document.getElementById('fl_scan'); if (el) el.remove(); document.body.classList.remove('fl-scan-on'); if (document.getElementById('dlg').classList.contains('on')) MH.closeDlg(); if (MH.lang === 'ar') { const b = document.createElement('button'); b.dataset.act = 'toggleLang'; document.body.appendChild(b); b.click(); b.remove(); } });
    await page.setViewportSize({ width: 1366, height: 860 });
  };
  const scanState = () => ev(() => { const el = document.getElementById('fl_scan'); return (el ? el.innerText.replace(/\s+/g, ' ').slice(0, 300) : '(scanner closed)') + ' | snackbar: ' + document.getElementById('snack').innerText; });
  await step('scan two pages with the phone scanner at 400px, reorder, and save one PDF', async () => {
   try {
    await page.setViewportSize({ width: 400, height: 860 });
    await page.click('.fl-card [data-act="fl_scan"]');
    await page.waitForSelector('#fl_scan [data-sc-in="pick"]', { state: 'attached', timeout: 15000 });
    // Wait until the camera check has finished (it repaints the capture view once: camera or "not available").
    await page.waitForFunction(() => { const el = document.querySelector('#fl_scan'); return el && (el.querySelector('video') || /camera is not available/i.test(el.innerText)); }, null, { timeout: 15000 });
    const mk = (color) => ev((c) => { const cv = document.createElement('canvas'); cv.width = 600; cv.height = 800; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 800); x.fillStyle = c; x.fillRect(60, 60, 480, 120); return cv.toDataURL('image/png').split(',')[1]; }, color);
    await page.setInputFiles('#fl_scan [data-sc-in="pick"]', [
      { name: 'p1.png', mimeType: 'image/png', buffer: Buffer.from(await mk('#000'), 'base64') },
      { name: 'p2.png', mimeType: 'image/png', buffer: Buffer.from(await mk('#c00'), 'base64') }]);
    try { await page.waitForSelector('#fl_scan .fl-pg[data-act="fl_s_page"]:nth-child(2) img', { timeout: 20000 }); } catch (e) { throw new Error('pages did not appear: ' + await scanState()); }
    await t.shot('scan-review-400');
    await page.click('#fl_scan [data-act="fl_s_page"][data-i="1"]');
    await page.click('#fl_scan .fl-sheet [data-act="fl_s_up"]');
    await page.click('#fl_scan [data-act="fl_s_filter"][data-v="bw"]');
    await page.fill('#fl_s_name', 'Signed lease');
    await page.click('#fl_scan [data-act="fl_s_save"]');
    await page.waitForSelector('#fl_scan', { state: 'detached', timeout: 30000 });
    const f = await waitFile('Signed lease.pdf');
    await t.waitText(/Signed lease\.pdf/, 20000);
    expect(f && f.source === 'scan' && f.pages === 2, 'scan metadata wrong ' + JSON.stringify(f));
   } finally { await cleanUi(); }
  });

  await step('Arabic (RTL) Files card and scanner at 400px', async () => {
   try {
    await page.setViewportSize({ width: 400, height: 860 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'toggleLang'; document.body.appendChild(b); b.click(); b.remove(); });
    await t.waitText(/ملفات المؤسسة/);
    expect((await page.getAttribute('html', 'dir')) === 'rtl', 'not RTL');
    const over = await ev(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(!over, 'horizontal overflow at 400px in Arabic');
    await t.shot('files-ar-400');
    await page.click('.fl-card [data-act="fl_scan"]');
    await page.waitForSelector('#fl_scan', { timeout: 10000 });
    await t.shot('scan-ar-400');
    await page.click('#fl_scan [data-act="fl_s_close"]');
    await page.waitForSelector('#fl_scan', { state: 'detached', timeout: 10000 });
   } finally { await cleanUi(); }
  });

  await step('view-only user: lists and opens files, cannot upload, rename, delete or open sensitive files', async () => {
    await asUser(t.viewer.email, t.viewer.password, t.orgId);
    await t.go('files');
    await t.waitText(/Bylaws 2026\.pdf/, 20000);
    expect(!(await page.$('.fl-card [data-act="fl_up"]')), 'viewer sees the Upload button');
    expect(!/Board minutes/.test(await t.text()), 'viewer sees the sensitive file');
    let r = await download(t.orgId, bylawsId);
    expect(r.ok, 'viewer could not open a normal file: ' + r.error);
    r = await download(t.orgId, secretId);
    expect(!r.ok && r.status === 403 && /sensitive/.test(r.error), 'viewer opened a sensitive file ' + JSON.stringify(r));
    const s = await t.q('FlListSensitive', { orgId: t.orgId, ...LIB });
    expect(!s.ok, 'viewer listed sensitive files');
    r = await upload(LIB, pdf2, 'viewer.pdf', 'application/pdf');
    expect(!r.ok && r.status === 403 && /Edit access/.test(r.error), 'viewer uploaded ' + JSON.stringify(r));
    r = await remove(t.orgId, bylawsId);
    expect(!r.ok && r.status === 403, 'viewer deleted ' + JSON.stringify(r));
    const m = await t.m('FlRename', { orgId: t.orgId, module: 'files', id: bylawsId, name: 'x.pdf' });
    expect(!m.ok, 'viewer renamed a file');
    r = await download(t.otherOrgId, bylawsId);
    expect(!r.ok && (r.status === 404 || r.status === 403), 'viewer reached another org ' + JSON.stringify(r));
    r = await upload({ ...LIB, orgId: t.otherOrgId }, pdf2, 'other.pdf', 'application/pdf');
    expect(!r.ok && r.status === 403, 'viewer uploaded into another org ' + JSON.stringify(r));
  });

  await step('manager deletes a file: bytes and listing are gone, the change log keeps it', async () => {
    await asUser(t.admin.email, t.admin.password, t.orgId);
    const r = await remove(t.orgId, photoId);
    expect(r.ok, 'delete failed: ' + r.error);
    const d = await download(t.orgId, photoId);
    expect(!d.ok && d.status === 404, 'deleted file still opens');
    expect(!(await list()).some((f) => f.id === photoId), 'deleted file still listed');
    const log = await t.q('AuditLog', { orgId: t.orgId, limit: 100 });
    expect(log.data.auditEvents.some((e) => e.action === 'file.delete'), 'no delete audit row');
  });

  // CI runs only the branch's own test file on team/<key>; the Fax module belongs to this team too.
  if (process.env.OMS_MODULE === 'files') {
    const me = await ev(() => MH.user.uid);
    for (const [org, uid, lvl] of [[t.orgId, me, 'manage'], [t.otherOrgId, me, 'manage'], [t.orgId, t.viewer.uid, 'view']]) {
      const r = await t.m('SetAccess', { orgId: org, userUid: uid, module: 'fax', level: lvl, email: null });
      if (!r.ok) throw new Error('SetAccess fax: ' + r.error);
    }
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await require(path.join(__dirname, 'fax.js'))({ ...t, step: (name, fn) => t.step('fax: ' + name, fn), shot: (n) => t.shot('fax-' + n) });
  }
};
