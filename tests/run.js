/* End-to-end tests. Run inside `firebase emulators:exec --only auth,dataconnect,hosting`.
   Exercises the real SQL Connect schema, connector operations and @auth/@check rules. */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.OMS_URL || 'http://127.0.0.1:5000/';
const AUTH = 'http://127.0.0.1:9099';
const PROJECT = 'demo-oms';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
const pass = (name) => { results.push(['PASS', name]); console.log('PASS', name); };
const fail = (name, err) => { results.push(['FAIL', name, String(err && err.message || err)]); console.log('FAIL', name, '-', err && err.message || err); };
const PENDING = new Map(); let LOG = [];
async function step(name, fn) { LOG = []; try { await fn(); pass(name); } catch (e) { fail(name, e);
  const now = Date.now(); console.log('  [diag] pending SQL Connect requests:', JSON.stringify([...PENDING.values()].map((x) => [x.op, now - x.t])));
  console.log('  [diag] last events:\n    ' + LOG.slice(-40).join('\n    ')); } }

async function mkUser(email, password, verified = true) {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }) });
  const j = await r.json();
  if (!j.localId) throw new Error('signUp failed: ' + JSON.stringify(j));
  if (verified) {
    const u = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, {
      method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer owner' },
      body: JSON.stringify({ localId: j.localId, emailVerified: true }) });
    if (!u.ok) throw new Error('verify failed ' + u.status);
  }
  return j.localId;
}

async function main() {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { const x = m.text(); if (/\[db\]|error/i.test(x)) console.log('  [browser]', x.slice(0, 600)); });
  const opOf = (req) => { try { const b = JSON.parse(req.postData() || '{}'); return (req.url().match(/(\w+):execute\w+/) || [])[1] + '/' + (b.operationName || ''); } catch (e) { return req.url(); } };
  const T0 = Date.now(); const ts = () => ((Date.now() - T0) / 1000).toFixed(2);
  page.on('request', (req) => { if (/:9399\//.test(req.url())) { PENDING.set(req, { op: opOf(req), t: Date.now() }); LOG.push(ts() + ' > ' + opOf(req)); } });
  const done = (req, how) => { const x = PENDING.get(req); if (x) { PENDING.delete(req); LOG.push(ts() + ' < ' + x.op + ' ' + how + ' ' + (Date.now() - x.t) + 'ms'); } };
  page.on('requestfinished', (req) => done(req, 'ok')); page.on('requestfailed', (req) => done(req, 'FAILED ' + (req.failure() || {}).errorText));
  page.on('console', (m) => { LOG.push(ts() + ' console.' + m.type() + ' ' + m.text().slice(0, 160)); });
  await page.exposeFunction('__diag', (x) => LOG.push(ts() + ' ' + x));
  await page.addInitScript(() => {
    for (const ev of ['input', 'change']) document.addEventListener(ev, (e) => { if (window.__diag && e.target && e.target.id) window.__diag(ev + ' #' + e.target.id + ' = ' + String(e.target.value).slice(0, 30)); }, true);
    document.addEventListener('click', (e) => { const el = e.target.closest && e.target.closest('[data-act]'); if (el && window.__diag) window.__diag('click ' + el.dataset.act + (el.disabled ? ' (disabled)' : '')); }, true);
    document.addEventListener('DOMContentLoaded', () => { const d = document.getElementById('dlg'); if (!d) return; let on = false;
      const m = document.getElementById('main'); if (m) new MutationObserver(() => window.__diag && window.__diag('main redrawn')).observe(m, { childList: true });
      new MutationObserver(() => window.__diag && window.__diag('dialog redrawn')).observe(d, { childList: true });
      new MutationObserver(() => { const n = d.classList.contains('on'); if (n !== on) { on = n; window.__diag && window.__diag('dialog ' + (n ? 'open' : 'closed')); } }).observe(d, { attributes: true, attributeFilter: ['class'] }); });
  });
  page.on('response', async (r) => { if (/:9399\//.test(r.url()) && r.status() >= 400) { let b = ''; try { b = await r.text(); } catch (e) {} console.log('  [sqlconnect]', r.status(), r.url().replace(/^.*\//, ''), b.slice(0, 800)); } });
  const text = async () => (await page.textContent('#main')).replace(/\s+/g, ' ');
  // Dialogs and snackbars sit outside #main
  const dlgText = async () => (await page.evaluate(() => { const d = document.querySelector('#dlg'); return d && d.classList.contains('on') ? d.textContent : ''; })).replace(/\s+/g, ' ');
  const snackText = async () => (await page.evaluate(() => { const s = document.querySelector('#snack'); return s && s.classList.contains('on') ? s.textContent : ''; })).replace(/\s+/g, ' ');
  const waitText = async (re, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (re.test(await text())) return; await page.waitForTimeout(250); }
    throw new Error('timeout waiting for ' + re + ' — main shows: ' + (await text()).slice(0, 200));
  };
  const signIn = async (email, pw) => { await page.evaluate(([e, p]) => window.__omsTest.signIn(e, p), [email, pw]); };
  const signOut = async () => { await page.evaluate(async () => { const b = document.createElement('button'); b.dataset.act = 'signOut'; document.body.appendChild(b); b.click(); b.remove(); }); };

  await mkUser('admin@paltechz.com', 'test-pass-1');
  await mkUser('staff@example.org', 'test-pass-2');
  await mkUser('outsider@example.org', 'test-pass-3');

  await page.goto(BASE);

  await step('signed-out view shows sign-in options', async () => {
    await waitText(/Sign in.*Continue with Google.*Continue with Microsoft/);
    await page.screenshot({ path: path.join(SHOTS, '01-sign-in.png') });
  });

  await step('platform admin sees onboarding with Create organization', async () => {
    await signIn('admin@paltechz.com', 'test-pass-1');
    await waitText(/Welcome.*Create organization/);
  });

  await step('platform admin creates an organization (CreateOrg mutation + access row)', async () => {
    await page.click('[data-act="orgCreate"]');
    await page.fill('#of_name', 'Masjid Al-Huda Test');
    await page.fill('#of_city', 'Santa Clara');
    await page.fill('#of_region', 'CA');
    await page.click('[data-act="orgCreateSave"]');
    await waitText(/Assalamu alaikum/);
    await page.screenshot({ path: path.join(SHOTS, '02-home.png') });
  });

  await step('admin opens organization settings and invites staff to Events (edit)', async () => {
    await page.evaluate(() => MH.go('org'));
    await waitText(/Members/);
    await page.click('[data-act="admInvite"]');
    await page.fill('#ad_email', 'staff@example.org');
    await page.selectOption('#ad_events', 'edit');
    await page.click('[data-act="admSendInvite"]');
    await waitText(/staff@example\.org/);
    await page.screenshot({ path: path.join(SHOTS, '03-invites.png') });
  });

  await step('admin can read the change log', async () => {
    await page.click('[data-act="admTab"][data-v="log"]');
    await waitText(/org\.create|invite\.create/);
  });

  await step('outsider cannot invite people into the organization (@check denies)', async () => {
    const orgId = await page.evaluate(() => MH.org.id);
    await signOut();
    await waitText(/Sign in/);
    await signIn('outsider@example.org', 'test-pass-3');
    await waitText(/not part of an organization/);
    const res = await page.evaluate(async (id) => {
      try { await window.__omsTest.db.m('InviteMember', { orgId: id, email: 'x@example.org', module: 'events', level: 'manage' }); return 'allowed'; }
      catch (e) { return 'denied: ' + e.message; }
    }, orgId);
    if (!/^denied/.test(res)) throw new Error('outsider was able to invite: ' + res);
    const read = await page.evaluate(async (id) => {
      try { await window.__omsTest.db.q('Members', { orgId: id }); return 'allowed'; } catch (e) { return 'denied'; }
    }, orgId);
    if (read !== 'denied') throw new Error('outsider could read members');
  });

  await step('outsider cannot create an organization (not a platform admin)', async () => {
    const res = await page.evaluate(async () => {
      try { await window.__omsTest.db.m('CreateOrg', { name: 'Hijack' }); return 'allowed'; } catch (e) { return 'denied'; }
    });
    if (res !== 'denied') throw new Error('non-admin created an organization');
  });

  await step('staff accepts the invitation and sees only the Events area', async () => {
    await signOut();
    await waitText(/Sign in/);
    await signIn('staff@example.org', 'test-pass-2');
    await waitText(/Invitations.*Accept/);
    await page.click('[data-act="obAccept"]');
    await waitText(/Assalamu alaikum/);
    const drawer = (await page.textContent('#drawer')).replace(/\s+/g, ' ');
    if (!/Events/.test(drawer)) throw new Error('Events missing from drawer: ' + drawer);
    if (/Giving|Facility|Organization settings/.test(drawer)) throw new Error('staff sees areas without access: ' + drawer);
    await page.screenshot({ path: path.join(SHOTS, '04-staff-home.png') });
  });

  await step('staff cannot change organization settings (@check denies)', async () => {
    const res = await page.evaluate(async () => {
      try { await window.__omsTest.db.m('SetModuleEnabled', { orgId: MH.org.id, module: 'funeral', enabled: false }); return 'allowed'; } catch (e) { return 'denied'; }
    });
    if (res !== 'denied') throw new Error('staff toggled a module');
  });

  // ---------- Suites: core features (tests/core, always run) and modules (tests/modules) ----------
  // Each suite gets a fresh demo org, a view-only user and a second org. A core suite names the access
  // module it is granted (e.g. "workflows"). OMS_MODULE (from the CI branch team/<key>) limits the module
  // suites to that module; when no module test has that name (core teams such as team/platform) all run.
  const modDir = path.join(__dirname, 'modules');
  const coreDir = path.join(__dirname, 'core');
  const only = process.env.OMS_MODULE;
  const modFiles = fs.existsSync(modDir) ? fs.readdirSync(modDir).filter((f) => f.endsWith('.js')).sort() : [];
  const runAll = !only || !modFiles.includes(only + '.js');
  const CORE_SUITES = [['platform', 'workflows']];
  const files = [...CORE_SUITES.filter(([k]) => fs.existsSync(path.join(coreDir, k + '.js'))).map(([k, acc]) => ({ key: k, acc, file: path.join(coreDir, k + '.js') })),
    ...modFiles.filter((f) => runAll || f === only + '.js').map((f) => ({ key: f.replace(/\.js$/, ''), file: path.join(modDir, f) }))];
  console.log('Suites:', files.map((x) => x.key).join(', '));
  let n = 0;
  for (const suite of files) {
    const key = suite.key, acc = suite.acc || suite.key; n++;
    const adminEmail = `admin${n}@paltechz.com`, viewerEmail = `viewer-${key}@example.org`, pw = 'test-pass-' + n;
    await mkUser(adminEmail, pw); const viewerUid = await mkUser(viewerEmail, pw);
    const call = (kind) => (name, vars) => page.evaluate(async ([k, nm, v]) => {
      try { return { ok: true, data: await window.__omsTest.db[k](nm, v) }; } catch (e) { return { ok: false, error: e.message, kind: e.kind }; } }, [kind, name, vars || {}]);
    const ctx = { page, key, text, dlgText, snackText, waitText, step: (name, fn) => step(`${key}: ${name}`, fn), mkUser, q: call('q'), m: call('m'),
      shot: (name) => page.screenshot({ path: path.join(SHOTS, `${key}-${name}.png`) }),
      go: (view) => page.evaluate((v) => MH.go(v), view),
      signInAs: async (email, password) => { await signOut(); await waitText(/Sign in/); await signIn(email, password); },
      admin: { email: adminEmail, password: pw }, viewer: { email: viewerEmail, password: pw, uid: viewerUid } };
    try {
      await ctx.signInAs(adminEmail, pw);
      await waitText(/Welcome/);
      const mk = async (name) => { const r = await ctx.m('CreateOrg', { name, isDemo: true }); if (!r.ok) throw new Error('CreateOrg: ' + r.error); return r.data.org_insert.id; };
      ctx.orgId = await mk(`Test ${key}`); ctx.otherOrgId = await mk(`Other ${key}`);
      const me = await page.evaluate(() => MH.user.uid);
      for (const [org, uid, lvl] of [[ctx.orgId, me, 'manage'], [ctx.otherOrgId, me, 'manage'], [ctx.orgId, viewerUid, 'view']]) {
        const r = await ctx.m('SetAccess', { orgId: org, userUid: uid, module: acc, level: lvl, email: null });
        if (!r.ok) throw new Error('SetAccess: ' + r.error);
      }
      await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, ctx.orgId);
      await page.reload(); await waitText(/Assalamu alaikum/);
      await require(suite.file)(ctx);
    } catch (e) { fail(`${key}: setup or test crashed`, e); }
  }

  await step('no uncaught page errors', async () => { if (errors.length) throw new Error(errors.join(' | ')); });

  await browser.close();
  const failed = results.filter((r) => r[0] === 'FAIL');
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
