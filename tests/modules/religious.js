/* Religious services: end-to-end test against the SQL Connect emulator.
   Covers the four wizards (roster, iqamah setup, booking/intake, certificate), the Get started checklist,
   record pages with the Files and Workflows cards, settings, bulk reminders, and the access rules. */
module.exports = async function (t) {
  const { page } = t;
  const sleep = (ms) => page.waitForTimeout(ms);
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); let last; while (Date.now() - t0 < ms) { last = await fn(); if (last) return last; await sleep(150); } throw new Error('timeout: ' + what); };
  const dlg = async (sel, ms = 10000) => page.waitForSelector('#dlg.on ' + sel, { timeout: ms });
  const dlgClosed = async () => page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 });
  const waitDlg = async (re, ms = 15000) => { try { await until(async () => re.test(await t.dlgText()), 'dialog ' + re, ms); } catch (e) { throw new Error(e.message + ' — dialog shows: ' + (await t.dlgText()).slice(0, 400)); } };
  const waitSnack = async (re) => { try { await until(async () => re.test(await t.snackText()), 'snack ' + re, 15000); } catch (e) { throw new Error(e.message + ' — snack shows: ' + (await t.snackText())); } };
  const click = async (sel) => { await page.click(sel + ' >> visible=true'); await sleep(80); };
  const next = () => click('#dlg [data-act="wzNext"]');
  const tab = async (v) => { await click(`[data-act="rl_tab"][data-v="${v}"]`); };
  const must = (r, what) => { if (!r.ok) throw new Error(what + ' failed: ' + r.error); return r.data; };
  const denied = (r, what) => { if (r.ok) throw new Error(what + ' was allowed'); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const later = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d; };
  const board = async () => must(await t.q('RlBoard', { orgId: t.orgId }), 'RlBoard');
  let otherKhatib;
  // Signing out clears the remembered organization, so pick the test organization again.
  const useOrg = async () => { await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId); await page.reload(); await t.waitText(/Assalamu alaikum/); };

  await t.step('empty organization: designed empty states and the Get started checklist', async () => {
    await t.go('religious');
    await t.waitText(/No khatibs yet/);
    await t.waitText(/Get started with Religious services.*0 of 5 done.*Add your khatibs and imams/);
    if (!(await page.$('#main .ob-card [data-act="rl_kAdd"]'))) throw new Error('checklist Start does not open Add khatib');
    await tab('iqamah'); await t.waitText(/No iqamah times yet/); await t.waitText(/not connected yet/);
    await tab('services'); await t.waitText(/No service requests yet/);
    await tab('certs'); await t.waitText(/No certificates yet/);
    await tab('ramadan'); await t.waitText(/Ramadan is not set up yet/);
    await t.shot('empty');
  });

  await t.step('add a khatib (validation, then saved and listed)', async () => {
    await tab('jumuah');
    await click('.state-view [data-act="rl_kAdd"]');
    await dlg('#rl_kn');
    await click('#dlg [data-act="rl_kSave"]');
    await dlg('.tf.err');
    await page.fill('#rl_kn', 'Imam Test Khatib');
    await page.fill('#rl_ke', 'imam.test@example.org');
    await page.selectOption('#rl_kr', 'res');
    await click('#dlg [data-act="rl_kSave"]');
    await dlgClosed();
    must(await t.m('RlAddKhatib', { orgId: t.orgId, name: 'Ust. Second Speaker', role: 'guest', priorCount: 3 }), 'second khatib');
    await page.evaluate(() => MH.refresh('religious.'));
    await click('[data-act="rl_jv"][data-v="roster"]');
    await t.waitText(/Imam Test Khatib.*Ust. Second Speaker/);
  });

  await t.step('request a khutbah, record acceptance, edit the topic', async () => {
    await click('[data-act="rl_jv"][data-v="sched"]');
    await t.waitText(/1 of 5 done.*Set your iqamah times/);
    await t.waitText(/Needs a khatib/);
    await click('[data-act="rl_slot"]');
    await dlg('#rl_sk');
    await click('#dlg [data-act="rl_slotSave"]');
    await dlg('.tf.err');
    const kid = await page.$eval('#rl_sk option:nth-child(2)', (o) => o.value);
    await page.selectOption('#rl_sk', kid);
    await page.fill('#rl_stp', 'Gratitude test topic');
    await click('#dlg [data-act="rl_slotSave"]');
    await dlgClosed();
    await t.waitText(/Gratitude test topic.*Requested/);
    await click('[data-act="rl_slot"]');
    await dlg('[data-act="rl_reply"][data-v="accepted"]');
    await click('#dlg [data-act="rl_remind"]');
    await dlg('[data-act="rl_reply"][data-v="accepted"]');
    await click('#dlg [data-act="rl_reply"][data-v="accepted"]');
    await dlgClosed();
    await t.waitText(/Accepted/);
    await click('[data-act="rl_slot"]');
    await dlg('#rl_stp');
    await page.fill('#rl_stp', 'Gratitude edited topic');
    await click('#dlg [data-act="rl_slotSave"]');
    await dlgClosed();
    await t.waitText(/Gratitude edited topic/);
  });

  await t.step('roster wizard: validation, Suggest, topics, review, resume after closing, then saved', async () => {
    await click('#main [data-act="rl_roster"]');
    await waitDlg(/Plan the Jumuah roster.*Month/);
    // The last month offered never holds this week's Friday, so it starts with no khatibs.
    const months = await page.$$eval('#rl_rom option', (os) => os.map((o) => o.value));
    const month = months[months.length - 1];
    await page.selectOption('#rl_rom', month);
    await next();
    await waitDlg(/Suggest khatibs/);
    await next();
    await waitDlg(/Choose a khatib for at least one khutbah/);
    await click('#dlg [data-act="rl_roAuto"]');
    await waitSnack(/Suggested \d+ khatibs/);
    const filled = await page.$$eval('#dlg select[id^="rl_ro_"]', (ss) => ss.filter((s) => s.value).length);
    if (filled < 2) throw new Error('Suggest filled only ' + filled + ' khutbahs');
    await next();
    await waitDlg(/Topics.*optional/i);
    await page.fill('#dlg input[id^="rl_rt_"] >> nth=0', 'Roster wizard topic');
    await next();
    await waitDlg(/Check your answers.*New request.*Roster wizard topic/);
    await page.keyboard.press('Escape');
    await dlgClosed();
    await waitSnack(/Draft kept/);
    await click('#main [data-act="rl_roster"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/Check your answers/);
    await t.shot('roster-review');
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await waitSnack(/Roster saved: \d+ changes.*not connected/);
    const b = await board();
    const mine = b.rlKhutbahs.filter((k) => k.day.slice(0, 7) === month);
    if (mine.length < filled || !mine.some((k) => k.topic === 'Roster wizard topic') || mine.some((k) => k.status !== 'requested')) throw new Error('roster not saved: ' + JSON.stringify(mine));
    const again = await page.evaluate(() => MH.wizard({ id: 'religious.roster', steps: [] }).hasDraft());
    if (again) throw new Error('roster draft kept after finishing');
  });

  await t.step('bulk: remind every khatib still waiting for a reply', async () => {
    // A khutbah waiting for a reply on the Friday after next (always within the six Fridays shown).
    const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7) + 7);
    const b0 = await board();
    const kid = b0.rlKhatibs.find((k) => k.name === 'Ust. Second Speaker').id;
    if (!b0.rlKhutbahs.some((k) => k.day.slice(0, 10) === iso(d) && k.slot === 2)) must(await t.m('RlRequestKhutbah', { orgId: t.orgId, day: iso(d), slot: 2, khatibId: kid }), 'waiting khutbah');
    await page.evaluate(() => MH.refresh('religious.'));
    await until(async () => page.$('#main [data-act="rl_remindAll"]'), 'Remind waiting button');
    await click('#main [data-act="rl_remindAll"]');
    await waitSnack(/Reminders recorded for \d+ khutbahs/);
    const b1 = await board();
    const waiting = b1.rlKhutbahs.filter((k) => k.status === 'requested' && k.day.slice(0, 10) === iso(d));
    if (!waiting.length || waiting.some((k) => !k.remindedAt)) throw new Error('reminders not recorded: ' + JSON.stringify(waiting));
  });

  await t.step('khatib page: availability, block out a Friday, files and edit details', async () => {
    await click('[data-act="rl_jv"][data-v="roster"]');
    await click('[data-act="rl_khatib"]:has-text("Imam Test Khatib")');
    await t.waitText(/Availability.*Fridays they cannot give a khutbah/);
    await page.waitForSelector('#main .fl-card', { timeout: 10000 });
    await click('#main [data-act="rl_kBlk"]');
    await page.waitForSelector('#main [data-act="rl_kUnblk"]', { timeout: 15000 });
    await click('#main [data-act="rl_kEdit"]');
    await dlg('#rl_kn');
    if (await page.$('#dlg #rl_kp')) throw new Error('edit shows the prior-count field');
    await page.fill('#rl_kn', 'Imam Test Khatib');
    await click('#dlg [data-act="rl_kSave"]');
    await dlgClosed();
    await click('#main [data-act="rl_back"]');
    await t.waitText(/Who gives khutbahs/);
  });

  await t.step('iqamah wizard: validation, all prayers at once, review, saved', async () => {
    await tab('iqamah');
    await click('.state-view [data-act="rl_iqSetup"]');
    await waitDlg(/Set up iqamah times.*Daily prayers/);
    await page.fill('#rl_iwv_fajr', '06:00');
    await page.fill('#rl_iwv_maghrib', '99');
    await page.fill('#rl_iwv_isha', '19:45');
    await next();
    await waitDlg(/Enter 1 to 60 minutes/);
    await page.fill('#rl_iwv_maghrib', '5');
    await next();
    await waitDlg(/The time each Jumuah prayer starts/);
    await page.fill('#rl_iwv_jum1', '13:15');
    await next();
    await waitDlg(/Start date/);
    await page.fill('#rl_iwd', '2020-01-01');
    await next();
    await waitDlg(/Pick today or a later date/);
    await page.fill('#rl_iwd', iso(later(0)));
    await next();
    await waitDlg(/Check your answers.*Fajr.*Maghrib.*5 min after adhan.*Isha/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await waitSnack(/Saved 4 iqamah times/);
    await t.waitText(/Isha.*7:45/);
  });

  await t.step('change one iqamah later and record the announcement', async () => {
    await click('[data-act="rl_iqEdit"][data-k="fajr"]');
    await dlg('#rl_iqt');
    await page.fill('#rl_iqt', '06:30');
    await page.fill('#rl_iqd', '2020-01-01');
    await click('#dlg [data-act="rl_iqSave"]');
    await dlg('.tf.err');
    await page.fill('#rl_iqd', iso(later(10)));
    await click('#dlg [data-act="rl_iqSave"]');
    await dlg('[data-act="rl_annSend"]', 15000);
    await click('#dlg [data-act="rl_annSend"]');
    await dlgClosed();
    await t.waitText(/Scheduled changes.*Fajr/);
    await t.shot('iqamah');
  });

  await t.step('public booking: anyone can request; invalid input and non-insert use are denied', async () => {
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'signOut'; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForFunction(() => !window.MH.user, null, { timeout: 15000 });
    const base = { orgId: t.orgId, service: 'shahada', startsAt: later(5).toISOString(), durationMin: 30, name: 'Public Visitor', email: 'visitor@example.com' };
    must(await t.m('RlRequestService', base), 'public request');
    denied(await t.m('RlRequestService', { ...base, service: 'other' }), 'unknown service');
    denied(await t.m('RlRequestService', { ...base, service: 'nikah', durationMin: 60 }), 'nikah without couple names');
    denied(await t.q('RlRequests', { orgId: t.orgId }), 'public read of requests');
    denied(await t.m('RlIntakeRequest', { ...base, status: 'confirmed' }), 'public staff intake');
    await page.evaluate(([e, p]) => window.__omsTest.signIn(e, p), [t.admin.email, t.admin.password]);
    await t.waitText(/Assalamu alaikum/);
    await useOrg();
  });

  await t.step('booking form wizard (what the community sees): service, time, details, review, received', async () => {
    await t.go('religious');
    await t.waitText(/Religious services/);
    await tab('services');
    await t.waitText(/Public Visitor/);
    await click('.rl_pub [data-act="rl_book"]');
    await waitDlg(/Request an imam service.*the form community members see/);
    await click('#dlg [data-act="rl_bwSv"][data-v="consult"]');
    await waitDlg(/Pick a day.*Pick a time/);
    await click('#dlg [data-act="rl_bwTime"]');
    await next();
    await page.fill('#rl_bn', 'Form Visitor');
    await page.fill('#rl_be', 'not-an-email');
    await next();
    await waitDlg(/Enter a valid email/);
    await page.fill('#rl_be', 'form.visitor@example.com');
    await next();
    await waitDlg(/Check your answers.*Question for the imam.*Form Visitor/);
    await click('#dlg [data-act="wzFinish"]');
    await waitDlg(/Request received/);
    await click('#dlg [data-act="closeDlg"]');
    await t.waitText(/Form Visitor/);
  });

  await t.step('staff intake wizard: validation, phone-only contact, imam and confirm, opens the request page', async () => {
    await click('.rl_pub [data-act="rl_intake"]');
    await waitDlg(/Record a service request/);
    await next();
    await waitDlg(/Choose a service to continue/);
    await click('#dlg [data-act="rl_bwSv"][data-v="nikah"]');
    await waitDlg(/Pick a day/);
    await next();
    await waitDlg(/Pick a time to continue/);
    await click('#dlg [data-act="rl_bwTime"]');
    await next();
    await dlg('#rl_bg');
    await next();
    await waitDlg(/Enter the groom's name.*Enter the bride's name/);
    await page.fill('#rl_bg', 'Test Groom'); await page.fill('#rl_bb', 'Test Bride');
    await page.fill('#rl_bn', 'Test Groom');
    await next();
    await waitDlg(/Enter an email or a phone number/);
    await page.fill('#rl_bp', '555-0100');
    await next();
    await waitDlg(/Imam and status.*Confirm this appointment now/);
    await next();
    await waitDlg(/Check your answers.*Test Groom & Test Bride.*Imam Test Khatib.*Confirmed/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await waitSnack(/Confirmed for Test Groom & Test Bride.*not connected/);
    await t.waitText(/Test Groom & Test Bride.*Nikah \(marriage\).*Confirmed.*555-0100/);
    await page.waitForSelector('#main .fl-card', { timeout: 10000 });
    await t.waitText(/Documents/);
    await page.fill('#rl_note', 'Bring two forms of ID');
    await click('#main [data-act="rl_noteAdd"]');
    await t.waitText(/Bring two forms of ID/);
    await t.shot('request-page');
  });

  await t.step('workflow card on the request page offers Start workflow once a Religious workflow exists', async () => {
    const st = (wf, name, category, extra = {}) => ({ orgId: t.orgId, workflowId: wf, name, category, position: 0, isStart: false, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0, ...extra });
    const wf = must(await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Nikah file test', description: 'Test', module: 'religious', entity: '', template: '' }), 'workflow').wfWorkflow_insert.id;
    const a = must(await t.m('WfAddStatus', st(wf, 'Requested', 'todo', { isStart: true })), 'start step').wfStatus_insert.id;
    const c = must(await t.m('WfAddStatus', st(wf, 'Done', 'done', { position: 10 })), 'done step').wfStatus_insert.id;
    must(await t.m('WfAddTransition', { orgId: t.orgId, workflowId: wf, fromId: a, toId: c, name: 'Finish', kind: 'move', gate: false, position: 0 }), 'path');
    await page.evaluate(() => MH.refresh('wf.'));
    await until(async () => page.$('#main .wf-rec [data-act="wfStartFor"]'), 'Start workflow on the request page', 20000);
  });

  await t.step('certificate wizard: officiant, required wali and mahr, witnesses, review, certificate', async () => {
    await click('#main [data-act="rl_rqSt"][data-v="completed"]');
    await waitDlg(/Complete and issue certificate.*Officiant/);
    await next();
    await dlg('#rl_rwali');
    await next();
    await waitDlg(/Enter the wali.*Enter the mahr/);
    await page.fill('#rl_rwali', 'Test Wali'); await page.fill('#rl_rmahr', '$1,000');
    await next();
    await dlg('#rl_rw1');
    await next();
    await waitDlg(/Needed for the certificate/);
    await page.fill('#rl_rw1', 'Witness One'); await page.fill('#rl_rw2', 'Witness Two');
    await next();
    await waitDlg(/Check your answers.*Test Wali.*Witness One/);
    await click('#dlg [data-act="wzFinish"]');
    await dlg('#rl_cert', 20000);
    const cert = await page.textContent('#rl_cert');
    if (!/Certificate of Marriage/.test(cert) || !/Test Wali/.test(cert) || !/Imam Test Khatib/.test(cert)) throw new Error('certificate content: ' + cert.slice(0, 300));
    await t.shot('certificate');
    await page.keyboard.press('Escape');
    await t.waitText(/Completed/);
    await click('#main [data-act="rl_back"]');
    await tab('certs');
    await t.waitText(/Test Groom & Test Bride/);
  });

  await t.step('settings: one Jumuah and no wali requirement (Manage only)', async () => {
    await click('#main [data-act="rl_settings"]');
    await waitDlg(/Religious services settings.*Jumuah prayers each Friday/);
    await click('#dlg [data-act="rl_cfgJ"][data-v="1"]');
    await click('#dlg #rl_cfw');
    await click('#dlg [data-act="rl_cfgSave"]');
    await dlgClosed();
    await waitSnack(/Settings saved/);
    const b = await board();
    if (!b.rlConfig || b.rlConfig.jumuahCount !== 1 || b.rlConfig.requireWali !== false || b.rlConfig.requireMahr !== true) throw new Error('settings not saved: ' + JSON.stringify(b.rlConfig));
    await tab('jumuah');
    await until(async () => !(/2nd Jumuah/.test(await page.textContent('#main'))), 'second Jumuah hidden');
    must(await t.m('RlSaveConfig', { orgId: t.orgId, jumuahCount: 2, requireWali: true, requireMahr: true }), 'restore settings');
    denied(await t.m('RlSaveConfig', { orgId: t.orgId, jumuahCount: 3, requireWali: true, requireMahr: true }), 'three Jumuah prayers');
  });

  await t.step('set up Ramadan and add an Eid prayer', async () => {
    await tab('ramadan');
    await click('.state-view [data-act="rl_season"]');
    await dlg('#rl_sy');
    await page.fill('#rl_ss', '2027-02-08'); await page.fill('#rl_se', '2027-01-01');
    await click('#dlg [data-act="rl_seasonSave"]');
    await dlg('.tf.err');
    await page.fill('#rl_se', '2027-03-10');
    await click('#dlg [data-act="rl_seasonSave"]');
    await dlgClosed();
    await t.waitText(/Night 1/);
    await click('[data-act="rl_night"][data-n="1"]');
    await dlg('#rl_na');
    const kid = await page.$eval('#rl_na option:nth-child(2)', (o) => o.value);
    await page.selectOption('#rl_na', kid); await page.selectOption('#rl_nb', kid);
    await click('#dlg [data-act="rl_nightSave"]');
    await dlgClosed();
    await t.waitText(/1 of 30 nights fully assigned/);
    await click('[data-act="rl_rv"][data-v="eid"]');
    await t.waitText(/No Eid prayers yet/);
    await click('.state-view [data-act="rl_shift"]');
    await dlg('#rl_eT');
    await page.fill('#rl_eT', '07:30');
    await click('#dlg [data-act="rl_shiftSave"]');
    await dlgClosed();
    await t.waitText(/Prayer 1.*7:30/);
  });

  await t.step('home and search show religious data', async () => {
    await t.go('home');
    await t.waitText(/Jumuah|service requests/);
    await page.fill('#gq', 'Imam Test');
    await page.waitForSelector('#gres .sr', { timeout: 10000 });
    await page.fill('#gq', '');
  });

  await t.step('demo sample data loads, with Jumuah on Fridays', async () => {
    must(await t.m('RlSeedDemo', { orgId: t.orgId }), 'RlSeedDemo');
    const b = await board();
    const days = b.rlKhutbahs.filter((k) => k.topic === 'Rights of neighbors').map((k) => k.day);
    const wd = days.map((d) => new Date(d + 'T12:00:00Z').getUTCDay());
    console.log('  [religious] seeded khutbah days', days.join(','), 'weekdays', wd.join(','));
    if (!wd.length || wd.some((x) => x !== 5)) throw new Error('seeded khutbahs are not on Fridays: ' + days.join(','));
    if (b.rlKhatibs.length < 6) throw new Error('seed khatibs missing');
    const first = b.rlKhutbahs.filter((k) => k.topic === 'Gratitude in hard times').map((k) => k.day.slice(0, 10));
    const todayIso = new Date().toISOString().slice(0, 10);
    if (!first.length || first.some((d) => d < todayIso)) throw new Error('first seeded khutbah is in the past: ' + first.join(',') + ' (today ' + todayIso + ')');
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await t.go('religious'); await t.waitText(/Gratitude in hard times|Rights of neighbors|Honesty in trade|Raising children with faith|The virtue of patience/);
    await t.shot('seeded');
  });

  await t.step('swap two khutbahs (server swaps khatib and topic, both back to requested)', async () => {
    const b = await board();
    const [a, c] = b.rlKhutbahs.filter((k) => k.khatib && k.khatib.id && k.topic).filter((k, i, arr) => arr.findIndex((x) => x.khatib.id === k.khatib.id) === i);
    must(await t.m('RlSwapKhutbahs', { orgId: t.orgId, idA: a.id, idB: c.id }), 'RlSwapKhutbahs');
    const b2 = await board();
    const a2 = b2.rlKhutbahs.find((k) => k.id === a.id), c2 = b2.rlKhutbahs.find((k) => k.id === c.id);
    if (a2.khatib.id !== c.khatib.id || c2.khatib.id !== a.khatib.id || a2.topic !== c.topic || a2.status !== 'requested') throw new Error('swap result wrong: ' + JSON.stringify([a2, c2]));
    denied(await t.m('RlSwapKhutbahs', { orgId: t.otherOrgId, idA: a.id, idB: c.id }), 'swap from another org');
  });

  await t.step('cross-organization ids are denied', async () => {
    const r = must(await t.m('RlAddKhatib', { orgId: t.otherOrgId, name: 'Other Org Khatib', role: 'guest', priorCount: 0 }), 'add khatib in other org');
    otherKhatib = r.rlKhatib_insert.id;
    denied(await t.m('RlUpdateKhatib', { orgId: t.orgId, id: otherKhatib, name: 'Hijack', role: 'guest', availability: 'away' }), 'update other-org khatib');
    denied(await t.m('RlRequestKhutbah', { orgId: t.orgId, day: iso(later(30)), slot: 1, khatibId: otherKhatib }), 'assign other-org khatib');
    denied(await t.m('RlAddBlockout', { orgId: t.orgId, khatibId: otherKhatib, day: iso(later(30)) }), 'block other-org khatib');
    denied(await t.m('RlIntakeRequestImam', { orgId: t.orgId, service: 'consult', startsAt: later(3).toISOString(), durationMin: 30, name: 'Cross Org', email: 'x@example.com', status: 'new', imamId: otherKhatib }), 'intake with other-org imam');
    const other = must(await t.q('RlBoard', { orgId: t.otherOrgId }), 'other board');
    if (other.rlKhatibs.some((k) => k.name === 'Imam Test Khatib')) throw new Error('data leaked across organizations');
  });

  await t.step('view-only user can read but not write or see private requests', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    must(await t.q('RlBoard', { orgId: t.orgId }), 'viewer read');
    denied(await t.m('RlAddKhatib', { orgId: t.orgId, name: 'Viewer Khatib', role: 'guest', priorCount: 0 }), 'viewer add khatib');
    denied(await t.q('RlRequests', { orgId: t.orgId }), 'viewer reads service requests');
    const b = must(await t.q('RlBoard', { orgId: t.orgId }), 'viewer board');
    denied(await t.m('RlSetKhutbahStatus', { orgId: t.orgId, id: b.rlKhutbahs[0].id, status: 'declined' }), 'viewer changes khutbah');
    denied(await t.m('RlSaveConfig', { orgId: t.orgId, jumuahCount: 1, requireWali: false, requireMahr: false }), 'viewer changes settings');
    denied(await t.m('RlIntakeRequest', { orgId: t.orgId, service: 'consult', startsAt: later(3).toISOString(), durationMin: 30, name: 'Viewer Intake', email: 'v@example.com', status: 'confirmed' }), 'viewer staff intake');
    denied(await t.m('RlSeedDemo', { orgId: t.orgId }), 'viewer seeds');
    await t.go('religious');
    await t.waitText(/Religious services/);
    if (await page.$('#main [data-act="rl_kAdd"]')) throw new Error('viewer sees Add khatib');
    if (await page.$('#main [data-act="rl_roster"]')) throw new Error('viewer sees Plan roster');
    if (await page.$('#main [data-act="rl_settings"]')) throw new Error('viewer sees Settings');
    if (await page.$('#main .ob-card')) throw new Error('viewer sees the Get started checklist');
    await tab('services');
    await t.waitText(/Only staff with Edit access/);
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    await useOrg();
  });
};
