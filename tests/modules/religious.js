/* Religious services: end-to-end test against the SQL Connect emulator. */
module.exports = async function (t) {
  const { page } = t;
  const dlg = async (sel, ms = 10000) => page.waitForSelector('#dlg.on ' + sel, { timeout: ms });
  const dlgClosed = async () => page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 });
  const click = async (sel) => { await page.click(sel + ' >> visible=true'); await page.waitForTimeout(80); };
  const tab = async (v) => { await click(`[data-act="rl_tab"][data-v="${v}"]`); };
  const must = (r, what) => { if (!r.ok) throw new Error(what + ' failed: ' + r.error); return r.data; };
  const denied = (r, what) => { if (r.ok) throw new Error(what + ' was allowed'); };
  const iso = (d) => d.toISOString().slice(0, 10);
  const later = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d; };
  let otherKhatib;
  // Signing out clears the remembered organization, so pick the test organization again.
  const useOrg = async () => { await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId); await page.reload(); await t.waitText(/Assalamu alaikum/); };

  await t.step('empty organization shows designed empty states', async () => {
    await t.go('religious');
    await t.waitText(/No khatibs yet/);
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
    await click('[data-act="rl_jv"][data-v="roster"]');
    await t.waitText(/Imam Test Khatib/);
  });

  await t.step('request a khutbah, record acceptance, edit the topic', async () => {
    await click('[data-act="rl_jv"][data-v="sched"]');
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

  await t.step('block out a Friday for a khatib', async () => {
    await click('[data-act="rl_jv"][data-v="roster"]');
    await click('[data-act="rl_khatib"]');
    await dlg('[data-act="rl_kBlk"]');
    await click('#dlg [data-act="rl_kBlk"]');
    await dlg('[data-act="rl_kUnblk"]', 15000);
    await page.keyboard.press('Escape');
  });

  await t.step('schedule an iqamah change and record the announcement', async () => {
    await tab('iqamah');
    await click('.state-view [data-act="rl_iqEdit"]');
    await dlg('#rl_iqk');
    await page.selectOption('#rl_iqk', 'isha');
    await dlg('#rl_iqt');
    await page.fill('#rl_iqd', '2020-01-01');
    await click('#dlg [data-act="rl_iqSave"]');
    await dlg('.tf.err');
    await page.fill('#rl_iqt', '19:45');
    await page.fill('#rl_iqd', iso(later(0)));
    await click('#dlg [data-act="rl_iqSave"]');
    await dlg('[data-act="rl_annSend"]', 15000);
    await click('#dlg [data-act="rl_annSend"]');
    await dlgClosed();
    await t.waitText(/Isha.*7:45/);
    await click('[data-act="rl_iqEdit"][data-k="fajr"]');
    await dlg('#rl_iqt');
    await page.fill('#rl_iqt', '06:30');
    await page.fill('#rl_iqd', iso(later(10)));
    await click('#dlg [data-act="rl_iqAnn"]');
    await click('#dlg [data-act="rl_iqSave"]');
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
    await page.evaluate(([e, p]) => window.__omsTest.signIn(e, p), [t.admin.email, t.admin.password]);
    await t.waitText(/Assalamu alaikum/);
    await useOrg();
  });

  await t.step('book through the in-app form, then confirm, complete and see the certificate', async () => {
    await t.go('religious');
    await t.waitText(/Religious services/);
    await tab('services');
    try { await t.waitText(/Public Visitor/); } catch (e) {
      const st = await page.evaluate(() => ({ text: document.querySelector('#main').textContent.replace(/\s+/g, ' ').slice(0, 1500), dlg: document.getElementById('dlg').classList.contains('on'), lv: window.MH.can('religious', 'edit') }));
      const q = await t.q('RlRequests', { orgId: t.orgId });
      throw new Error('Public Visitor missing: ' + JSON.stringify(st) + ' requests=' + JSON.stringify(q).slice(0, 600));
    }
    await click('.rl_pub [data-act="rl_book"]');
    await click('#dlg [data-act="rl_bkSv"][data-v="nikah"]');
    await dlg('.rl_days');
    await click('#dlg [data-act="rl_bkNext"]');
    await dlg('.rl_err');
    await click('#dlg [data-act="rl_bkTime"]');
    await click('#dlg [data-act="rl_bkNext"]');
    await dlg('#rl_bn');
    await click('#dlg [data-act="rl_bkSubmit"]');
    await dlg('.tf.err');
    await page.fill('#rl_bg', 'Test Groom'); await page.fill('#rl_bb', 'Test Bride');
    await page.fill('#rl_bn', 'Test Groom'); await page.fill('#rl_be', 'groom@example.com');
    await click('#dlg [data-act="rl_bkSubmit"]');
    await dlg('.success-ic', 15000);
    await click('#dlg [data-act="closeDlg"]');
    await t.waitText(/Test Groom & Test Bride/);
    await click('[data-act="rl_rq"]:has-text("Test Groom")');
    await dlg('#rl_note');
    await page.fill('#rl_note', 'Bring two forms of ID');
    await click('#dlg [data-act="rl_noteAdd"]');
    await page.waitForFunction(() => /Bring two forms of ID/.test(document.querySelector('#dlg .rl_note') && document.querySelector('#dlg .rl_note').textContent), null, { timeout: 15000 });
    await click('#dlg [data-act="rl_rqSt"][data-v="confirmed"]');
    await dlg('[data-act="rl_rqSt"][data-v="completed"]', 15000);
    await click('#dlg [data-act="rl_rqSt"][data-v="completed"]');
    await dlg('[data-act="rl_recSave"]');
    await click('#dlg [data-act="rl_recSave"]');
    await dlg('.tf.err');
    await page.fill('#rl_rwali', 'Test Wali'); await page.fill('#rl_rmahr', '$1,000');
    await page.fill('#rl_rw1', 'Witness One'); await page.fill('#rl_rw2', 'Witness Two');
    await click('#dlg [data-act="rl_recSave"]');
    await dlg('#rl_cert', 15000);
    const cert = await page.textContent('#rl_cert');
    if (!/Certificate of Marriage/.test(cert) || !/Test Wali/.test(cert)) throw new Error('certificate content: ' + cert.slice(0, 200));
    await t.shot('certificate');
    await page.keyboard.press('Escape');
    await tab('certs');
    await t.waitText(/Test Groom & Test Bride/);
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
    const b = must(await t.q('RlBoard', { orgId: t.orgId }), 'RlBoard');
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
    const b = must(await t.q('RlBoard', { orgId: t.orgId }), 'RlBoard');
    const [a, c] = b.rlKhutbahs.filter((k) => k.khatib && k.khatib.id && k.topic).filter((k, i, arr) => arr.findIndex((x) => x.khatib.id === k.khatib.id) === i);
    must(await t.m('RlSwapKhutbahs', { orgId: t.orgId, idA: a.id, idB: c.id }), 'RlSwapKhutbahs');
    const b2 = must(await t.q('RlBoard', { orgId: t.orgId }), 'RlBoard');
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
    denied(await t.m('RlSeedDemo', { orgId: t.orgId }), 'viewer seeds');
    await t.go('religious');
    await t.waitText(/Religious services/);
    const add = await page.$('#main [data-act="rl_kAdd"]');
    if (add) throw new Error('viewer sees Add khatib');
    await tab('services');
    await t.waitText(/Only staff with Edit access/);
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    await useOrg();
  });
};
