/* Fax module end-to-end test. Telnyx is mocked: a local server on 127.0.0.1:4010 stands in for api.telnyx.com
   (the CI step points the Functions emulator's TELNYX_API_BASE at it) and serves inbound fax media. Webhooks are
   signed with the throwaway Ed25519 key the CI step generated (TELNYX_TEST_PRIVATE_KEY_FILE). No network calls
   leave the runner. Run directly by tests/run.js (key "fax") or from tests/modules/files.js on team/files. */
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const { PDFDocument } = require('pdf-lib');

const FN = 'http://127.0.0.1:5001/demo-oms/us-central1/fax';

async function makePdf(pages) {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([612, 792]).drawText('Fax test page ' + (i + 1), { x: 72, y: 700, size: 18 });
  return Buffer.from(await d.save());
}

function mockTelnyx(inboundPdf) {
  const M = { sends: [], mode: 'ok', n: 0 };
  M.server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      if (req.method === 'POST' && req.url === '/v2/faxes') {
        let j = {}; try { j = JSON.parse(body); } catch (e) {}
        M.sends.push({ auth: req.headers.authorization, body: j });
        if (M.mode === 'refuse') { res.writeHead(422, { 'content-type': 'application/json' }); res.end(JSON.stringify({ errors: [{ code: '10015', title: 'Invalid parameter', detail: 'The destination number is not valid' }] })); return; }
        const id = 'mock-fax-' + (++M.n);
        res.writeHead(202, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ data: { record_type: 'fax', id, status: 'queued', direction: 'outbound', to: j.to, from: j.from, connection_id: j.connection_id, media_url: j.media_url } }));
        return;
      }
      if (req.method === 'GET' && req.url === '/media/inbound.pdf') { res.writeHead(200, { 'content-type': 'application/pdf' }); res.end(inboundPdf); return; }
      res.writeHead(404); res.end();
    });
  });
  return new Promise((resolve) => M.server.listen(4010, '127.0.0.1', () => resolve(M)));
}

module.exports = async function (t) {
  const { page } = t;
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const keyFile = process.env.TELNYX_TEST_PRIVATE_KEY_FILE;
  const privateKey = keyFile && fs.existsSync(keyFile) ? crypto.createPrivateKey(fs.readFileSync(keyFile)) : null;
  const call = (path, body, orgId) => ev(async ([p, b, o]) => {
    try { return { ok: true, data: await MH.files.call('fax', p, b ? { method: 'POST', body: { orgId: o || MH.org.id, ...b } } : { query: { orgId: o || MH.org.id } }) }; }
    catch (e) { return { ok: false, status: e.status, error: e.message, code: e.code }; }
  }, [path, body, orgId]);
  const data = async () => { const r = await t.q('FxData', { orgId: t.orgId }); if (!r.ok) throw new Error('FxData: ' + r.error); return r.data; };
  const fax = async (id) => (await data()).fxFaxes.find((f) => f.id === id);
  let evN = 0;
  const hook = async (type, payload, opt = {}) => {
    const body = Buffer.from(JSON.stringify({ data: { record_type: 'event', event_type: type, id: opt.eventId || ('evt-' + Date.now() + '-' + (++evN)), occurred_at: new Date().toISOString(), payload }, meta: { attempt: 1, delivered_to: FN + '/webhook' } }));
    const ts = String(opt.ts || Math.floor(Date.now() / 1000));
    const sig = opt.badSig ? Buffer.alloc(64, 1).toString('base64') : crypto.sign(null, Buffer.concat([Buffer.from(ts + '|'), body]), privateKey).toString('base64');
    const headers = { 'content-type': 'application/json' };
    if (!opt.noHeaders) Object.assign(headers, { 'telnyx-signature-ed25519': sig, 'telnyx-timestamp': ts });
    const r = await fetch(FN + '/webhook', { method: 'POST', headers, body });
    let j = null; try { j = await r.json(); } catch (e) {}
    return { status: r.status, body: j };
  };
  const draft = async (to, extra = {}) => {
    const r = await t.m('FxCreateDraft', { orgId: t.orgId, toNumber: to, coverSheet: false, ...extra });
    if (!r.ok) throw new Error('FxCreateDraft: ' + r.error);
    const id = r.data.fxFax_insert.id;
    const pdf = (await makePdf(2)).toString('base64');
    const up = await ev(async ([b, i]) => { const bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)); return MH.files.upload({ module: 'fax', entity: 'fax', entityId: i }, new Blob([bin]), { name: 'Fax ' + i + '.pdf' }); }, [pdf, id]);
    const s = await t.m('FxSetDocument', { orgId: t.orgId, id, fileId: up.id, pages: up.pages });
    if (!s.ok) throw new Error('FxSetDocument: ' + s.error);
    return id;
  };

  const M = await mockTelnyx(await makePdf(2));
  let d1, d2, inboundId;
  try {
    await step('test keys are present (CI generates them) and the fax function answers', async () => {
      expect(privateKey, 'TELNYX_TEST_PRIVATE_KEY_FILE missing: the CI step that writes functions/.secret.local did not run');
      const r = await t.m('SetModuleEnabled', { orgId: t.orgId, module: 'fax', enabled: true });
      expect(r.ok, 'SetModuleEnabled: ' + r.error);
      const s = await call('/status');
      expect(s.ok && s.data.keyConfigured === true && s.data.webhookKeyConfigured === true, 'status: ' + JSON.stringify(s));
    });

    await step('empty state and the "no fax number" banner', async () => {
      await page.reload(); await t.waitText(/Assalamu alaikum/);
      await t.go('fax');
      await t.waitText(/Add this organization's fax number in Settings/, 20000);
      await t.waitText(/No faxes received yet/);
      await page.click('[data-act="fx_tab"][data-v="sent"]');
      await t.waitText(/No faxes sent yet/);
      await t.shot('empty');
    });

    await step('without the Telnyx key: the module says so and only saves drafts (compose with cover sheet)', async () => {
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
      await page.route('**/fax/status**', (r) => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: cors }) : r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ keyConfigured: false, webhookKeyConfigured: false }) }));
      await ev(() => { MH.invalidate('fax.'); MH.render(); });
      await t.waitText(/Fax is not connected yet\. An administrator needs to add the Telnyx key\./, 20000);
      await page.click('.page-head [data-act="fx_new"]');
      await page.waitForSelector('#dlg.on #fx_c_to');
      expect(!(await page.$('#dlg [data-act="fx_go"][data-v="send"]')), 'Send button shown while not connected');
      await page.click('#dlg [data-act="fx_go"][data-v="draft"]');
      await page.waitForSelector('#dlg .fx-docpick.err');
      await page.setInputFiles('#fx_file', { name: 'Permit renewal.pdf', mimeType: 'application/pdf', buffer: await makePdf(2) });
      await page.waitForSelector('#dlg .fx-doc', { timeout: 15000 });
      await page.fill('#fx_c_to', '12');
      await page.click('#dlg [data-act="fx_go"][data-v="draft"]');
      await page.waitForSelector('#dlg .tf.err #fx_c_to');
      await page.fill('#fx_c_to', '(650) 555-0123');
      await page.fill('#fx_c_name', 'County Clerk');
      await page.fill('#fx_c_subj', 'Permit renewal');
      await page.fill('#fx_c_msg', 'Please find the renewal form attached.\nجزاكم الله خيرًا');
      await page.click('#dlg [data-act="fx_go"][data-v="draft"]');
      await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 30000 });
      await t.waitText(/County Clerk.*Draft/, 20000);
      const f = (await data()).fxFaxes.find((x) => x.recipientName === 'County Clerk');
      expect(f && f.status === 'draft' && f.toNumber === '+16505550123' && f.file && f.pages === 3, 'draft wrong ' + JSON.stringify(f));
      expect(M.sends.length === 0, 'Telnyx was called while not connected');
      d1 = f.id;
      await page.unroute('**/fax/status**');
    });

    await step('the server will not send before the organization has a fax number', async () => {
      const r = await call('/send', { faxId: d1 });
      expect(!r.ok && r.status === 409 && r.code === 'no_number', 'send without number: ' + JSON.stringify(r));
      expect(M.sends.length === 0, 'Telnyx was called');
    });

    await step('settings: validation, save (manage) and webhook URL', async () => {
      await ev(() => { MH.invalidate('fax.'); MH.render(); });
      await page.click('[data-act="fx_tab"][data-v="settings"]');
      await page.waitForSelector('#fx_s_num');
      await page.fill('#fx_s_num', '555');
      await page.click('[data-act="fx_saveset"]');
      await page.waitForSelector('#fx_t_num.err');
      await page.fill('#fx_s_num', '+1 408 555 0100');
      await page.fill('#fx_s_conn', '2123456789');
      await page.click('[data-act="fx_saveset"]');
      let g = null; for (let i = 0; i < 40 && !(g && g.faxNumber); i++) { await page.waitForTimeout(250); g = (await data()).fxConfig; }
      await t.waitText(/fax\/webhook/, 20000);
      expect(g && g.faxNumber === '+14085550100' && g.connectionId === '2123456789', 'settings not saved ' + JSON.stringify(g));
    });

    await step('send a draft: Telnyx gets connection, numbers and a short-lived media link that serves the PDF', async () => {
      const r = await call('/send', { faxId: d1 });
      expect(r.ok && r.data.status === 'queued', 'send: ' + JSON.stringify(r));
      expect(M.sends.length === 1, 'mock not called once: ' + M.sends.length);
      const b = M.sends[0].body;
      expect(M.sends[0].auth === 'Bearer KEY-emulator-test-only-not-a-real-key', 'API key not sent as Bearer');
      expect(b.connection_id === '2123456789' && b.from === '+14085550100' && b.to === '+16505550123' && /\/fax\/webhook$/.test(b.webhook_url), 'bad Telnyx body ' + JSON.stringify(b));
      const m = await fetch(b.media_url);
      const buf = Buffer.from(await m.arrayBuffer());
      expect(m.status === 200 && buf.subarray(0, 5).toString() === '%PDF-', 'media link did not serve the PDF: ' + m.status);
      const bad = await fetch(b.media_url.replace(/.{4}$/, 'AAAA'));
      expect(bad.status === 404, 'wrong token served media: ' + bad.status);
      const f = await fax(d1);
      expect(f.status === 'queued' && f.attempts === 1, 'not queued ' + JSON.stringify(f));
      const again = await call('/send', { faxId: d1 });
      expect(!again.ok && again.status === 409, 'double send allowed');
    });

    await step('webhooks: signature, replay window and duplicates are enforced; status moves forward only', async () => {
      const tid = M.sends[0].body && 'mock-fax-1';
      let r = await hook('fax.sending.started', { fax_id: tid, status: 'sending', direction: 'outbound' }, { badSig: true });
      expect(r.status === 401, 'bad signature accepted: ' + r.status);
      r = await hook('fax.sending.started', { fax_id: tid, status: 'sending', direction: 'outbound' }, { ts: Math.floor(Date.now() / 1000) - 600 });
      expect(r.status === 401, 'stale timestamp accepted: ' + r.status);
      r = await hook('fax.sending.started', { fax_id: tid }, { noHeaders: true });
      expect(r.status === 401, 'unsigned webhook accepted: ' + r.status);
      expect((await fax(d1)).status === 'queued', 'rejected webhook changed status');
      r = await hook('fax.queued', { fax_id: tid, status: 'queued', direction: 'outbound' });
      expect(r.status === 200, 'fax.queued: ' + JSON.stringify(r));
      r = await hook('fax.sending.started', { fax_id: tid, status: 'sending', direction: 'outbound' }, { eventId: 'evt-sending-1' });
      expect(r.status === 200 && (await fax(d1)).status === 'sending', 'not sending');
      r = await hook('fax.sending.started', { fax_id: tid, status: 'sending', direction: 'outbound' }, { eventId: 'evt-sending-1' });
      expect(r.status === 200 && r.body.result === 'duplicate', 'duplicate not detected ' + JSON.stringify(r.body));
      r = await hook('fax.delivered', { fax_id: tid, status: 'delivered', direction: 'outbound', page_count: 3, call_duration_secs: 52 });
      let f = await fax(d1);
      expect(r.status === 200 && f.status === 'delivered' && f.pages === 3 && f.finishedAt, 'not delivered ' + JSON.stringify(f));
      await hook('fax.sending.started', { fax_id: tid, status: 'sending', direction: 'outbound' });
      f = await fax(d1);
      expect(f.status === 'delivered', 'late webhook moved status back to ' + f.status);
      const m = await fetch(M.sends[0].body.media_url);
      expect(m.status === 404, 'media link still works after delivery: ' + m.status);
      const e = await t.q('FxEvents', { orgId: t.orgId, faxId: d1 });
      expect(e.ok && e.data.fxEvents.map((x) => x.eventType).includes('fax.delivered'), 'history missing');
    });

    await step('a failed fax shows the reason and can be retried from its details', async () => {
      d2 = await draft('+16505550188', { recipientName: 'Insurance office' });
      let r = await call('/send', { faxId: d2 });
      expect(r.ok, 'send 2: ' + JSON.stringify(r));
      const tid = r.data.telnyxId;
      await hook('fax.failed', { fax_id: tid, status: 'failed', direction: 'outbound', failure_reason: 'user_busy' });
      const f = await fax(d2);
      expect(f.status === 'failed' && f.failureReason === 'user_busy', 'not failed ' + JSON.stringify(f));
      await ev(() => { MH.invalidate('fax.'); MH.render(); });
      await page.click('[data-act="fx_tab"][data-v="sent"]');
      await page.click(`[data-act="fx_open"][data-id="${d2}"]`);
      await page.waitForSelector('#dlg.on [data-act="fx_retry"]', { timeout: 20000 });
      expect(/The line was busy/.test(await page.textContent('#dlg')), 'friendly reason missing');
      await page.click('#dlg [data-act="fx_retry"]');
      await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 20000 });
      const g = await fax(d2);
      expect(g.status === 'queued' && g.attempts === 2 && M.sends.length === 3, 'retry wrong ' + JSON.stringify(g) + ' sends=' + M.sends.length);
    });

    await step('if Telnyx refuses a fax, it stays a draft with the reason and nothing is claimed sent', async () => {
      const d3 = await draft('+16505550177');
      M.mode = 'refuse';
      const r = await call('/send', { faxId: d3 });
      M.mode = 'ok';
      expect(!r.ok && /Telnyx did not accept the fax: The destination number is not valid/.test(r.error), 'refusal: ' + JSON.stringify(r));
      const f = await fax(d3);
      expect(f.status === 'draft' && /destination number/.test(f.failureReason || ''), 'refused fax state ' + JSON.stringify(f));
    });

    await step('inbound fax: stored in Storage, listed as new, shown on Home, duplicates ignored', async () => {
      let r = await hook('fax.received', { fax_id: 'in-fax-1', direction: 'inbound', status: 'received', from: '+16505550142', to: '+14085550100', page_count: 2, media_url: 'http://127.0.0.1:4010/media/inbound.pdf', call_duration_secs: 40 });
      expect(r.status === 200 && r.body.result === 'received', 'inbound: ' + JSON.stringify(r));
      r = await hook('fax.received', { fax_id: 'in-fax-1', direction: 'inbound', status: 'received', from: '+16505550142', to: '+14085550100', page_count: 2, media_url: 'http://127.0.0.1:4010/media/inbound.pdf' });
      expect(r.status === 200 && r.body.result === 'duplicate', 'duplicate inbound stored');
      r = await hook('fax.received', { fax_id: 'in-fax-2', direction: 'inbound', status: 'received', from: '+16505550142', to: '+19995550100', page_count: 1, media_url: 'http://127.0.0.1:4010/media/inbound.pdf' });
      expect(r.status === 200 && r.body.result === 'no organization', 'unknown number not ignored');
      const L = (await data()).fxFaxes.filter((f) => f.direction === 'inbound');
      expect(L.length === 1 && L[0].status === 'received' && L[0].pages === 2 && L[0].file && !L[0].readAt, 'inbound record ' + JSON.stringify(L));
      inboundId = L[0].id;
      const dl = await ev(async (id) => { try { const b = await MH.files.blob(id); return b.size; } catch (e) { return e.message; } }, L[0].file.id);
      expect(typeof dl === 'number' && dl > 200, 'received PDF not downloadable: ' + dl);
      await ev(() => { MH.invalidate('fax.'); MH.go('home'); });
      await t.waitText(/New fax from \+1 \(650\) 555-0142/, 20000);
    });

    await step('opening a received fax marks it read; monthly usage counts pages', async () => {
      await t.go('fax');
      await page.click('[data-act="fx_tab"][data-v="received"]');
      await page.click(`[data-act="fx_open"][data-id="${inboundId}"]`);
      await page.waitForSelector('#dlg.on [data-act="fx_doc"]', { timeout: 20000 });
      await page.click('#dlg .dlg-head [data-act="closeDlg"]');
      let tries = 0; while (!(await fax(inboundId)).readAt && tries++ < 20) await page.waitForTimeout(250);
      expect((await fax(inboundId)).readAt, 'not marked read');
      await t.waitText(/This month: 3 pages sent · 2 pages received/, 15000);
      await t.shot('log');
    });

    await step('view-only user: sees the log, cannot draft, send, retry or change settings', async () => {
      await t.signInAs(t.viewer.email, t.viewer.password);
      await t.waitText(/Assalamu alaikum/, 20000);
      await ev((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId);
      await page.reload(); await t.waitText(/Assalamu alaikum/);
      await t.go('fax');
      await t.waitText(/Received/, 20000);
      expect(!(await page.$('.page-head [data-act="fx_new"]')), 'viewer sees Send a fax');
      let r = await t.m('FxCreateDraft', { orgId: t.orgId, toNumber: '+16505550100', coverSheet: false });
      expect(!r.ok, 'viewer created a draft');
      r = await t.m('FxSaveSettings', { orgId: t.orgId, faxNumber: '+16505559999' });
      expect(!r.ok, 'viewer changed settings');
      const s = await call('/retry', { faxId: d2 });
      expect(!s.ok && s.status === 403, 'viewer retried ' + JSON.stringify(s));
      const o = await call('/status', null, t.otherOrgId);
      expect(!o.ok && o.status === 403, 'viewer read another org fax status');
    });

    await step('another organization: guessed fax ids are refused', async () => {
      await t.signInAs(t.admin.email, t.admin.password);
      await t.waitText(/Assalamu alaikum/, 20000);
      await ev((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId);
      await page.reload(); await t.waitText(/Assalamu alaikum/);
      const r = await call('/retry', { faxId: d2 }, t.otherOrgId);
      expect(!r.ok && r.status === 404, 'cross-org retry ' + JSON.stringify(r));
      const m = await t.m('FxDeleteDraft', { orgId: t.otherOrgId, id: d1 });
      expect(!m.ok, 'cross-org delete allowed');
      const s = await t.m('FxSetDocument', { orgId: t.otherOrgId, id: d2, fileId: (await fax(d2)).file.id });
      expect(!s.ok, 'cross-org document change allowed');
      expect((await fax(d1)).status === 'delivered', 'cross-org call changed a fax');
    });

    await step('Arabic (RTL) fax log at 400px', async () => {
      await page.setViewportSize({ width: 400, height: 860 });
      await t.go('fax');
      await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'toggleLang'; document.body.appendChild(b); b.click(); b.remove(); });
      await t.waitText(/الفاكس/);
      const over = await ev(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      await t.shot('ar-400');
      await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'toggleLang'; document.body.appendChild(b); b.click(); b.remove(); });
      await page.setViewportSize({ width: 1366, height: 860 });
      expect(!over, 'horizontal overflow at 400px');
    });
  } finally {
    await new Promise((r) => M.server.close(r));
  }
};
