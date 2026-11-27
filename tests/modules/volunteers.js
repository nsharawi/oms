/* Volunteers module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [vl-test] pointer click blocked on', sel, '-', String(e.message).split('\n').slice(-2).join(' ')); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 200)); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const tab = async (v) => { await page.evaluate((x) => { const b = document.createElement('button'); b.dataset.act = 'vl_tab'; b.dataset.v = x; document.body.appendChild(b); b.click(); b.remove(); }, v); await page.waitForTimeout(300); };
  const data = async () => { const r = await t.q('VlData', {}); if (!r.ok) throw new Error('VlData: ' + r.error); return r.data; };
  const pad = (n) => String(n).padStart(2, '0');
  const d0 = new Date(); const todayIso = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`;
  let volId, oppId, shiftId;

  await step('empty state for a new organization', async () => {
    await t.go('volunteers');
    await t.waitText(/No volunteer opportunities yet/);
    await tab('people'); await t.waitText(/No volunteers yet/);
    await tab('teams'); await t.waitText(/No teams yet/);
    await tab('hours'); await t.waitText(/All caught up/);
    await t.shot('empty');
  });

  await step('add a volunteer (validation, then save) and see the profile', async () => {
    await tab('people');
    await click('.page-head [data-act="vl_edit"]');
    await click('[data-act="vl_save"]');
    await waitDlg(/Enter a full name/);
    await page.fill('#vl_f_name', 'Bilal Rahim');
    await page.fill('#vl_f_email', 'bilal.rahim@example.org');
    await page.fill('#vl_f_ph', '(408) 555-0170');
    await click('[data-act="vl_ftog"][data-g="sk"][data-k="parking"]');
    await click('[data-act="vl_ftog"][data-g="av"][data-k="5"]');
    await page.fill('#vl_f_ecn', 'Hana Rahim');
    await page.fill('#vl_f_ecp', '(408) 555-0171');
    await click('[data-act="vl_save"]');
    await dlgClosed();
    await t.waitText(/Bilal Rahim/);
    const d = await data(); volId = d.vlVolunteers.find((v) => v.name === 'Bilal Rahim').id;
    await click(`[data-act="vl_vol"][data-id="${volId}"]`);
    await waitDlg(/bilal\.rahim@example\.org.*Hana Rahim/);
  });

  await step('record a background check (sensitive, edit level)', async () => {
    await click('#dlg [data-act="vl_clr"]');
    await page.selectOption('#vl_f_cls', 'cleared');
    await page.waitForSelector('#vl_f_exp');
    await page.fill('#vl_f_exp', '2020-01-01');
    await click('[data-act="vl_clrok"]');
    await waitDlg(/Pick a date after today/);
    await page.fill('#vl_f_exp', `${d0.getFullYear() + 2}-06-30`);
    await click('[data-act="vl_clrok"]');
    await dlgClosed();
    const r = await t.q('VlPrivate', {});
    if (!r.ok) throw new Error(r.error);
    const c = r.data.vlClearances.find((x) => x.volunteer.id === volId);
    if (!c || c.status !== 'cleared') throw new Error('clearance not saved: ' + JSON.stringify(c));
  });

  await step('edit the volunteer', async () => {
    await tab('people');
    await click(`[data-act="vl_vol"][data-id="${volId}"]`);
    await click('#dlg [data-act="vl_edit"]');
    await page.fill('#vl_f_name', 'Bilal A. Rahim');
    await click('[data-act="vl_save"]');
    await dlgClosed();
    await t.waitText(/Bilal A\. Rahim/);
  });

  await step('create a team and add the volunteer', async () => {
    await tab('teams');
    await click('.page-head [data-act="vl_newteam"]');
    await click('[data-act="vl_teamok"]');
    await waitDlg(/Enter a team name/);
    await page.fill('#vl_f_tn', 'Parking team');
    await page.selectOption('#vl_f_tl', volId);
    await click('[data-act="vl_teamok"]');
    await dlgClosed();
    await t.waitText(/Parking team.*1 members.*Lead: Bilal/);
  });

  await step('create a one-time opportunity with a role and a shift today', async () => {
    await tab('opps');
    await click('.page-head [data-act="vl_newopp"]');
    await click('[data-act="vl_oppok"]');
    await waitDlg(/Enter a name/);
    await page.fill('#vl_f_on', 'Community dinner');
    await page.fill('#vl_f_od', todayIso);
    await page.fill('#vl_f_os', '00:30');
    await page.fill('#vl_f_oe', '23:30');
    await page.fill('#vl_f_oloc', 'Main hall');
    await page.fill('#vl_f_rn1', 'Serving');
    await page.fill('#vl_f_rs1', '3');
    await click('[data-act="vl_oppok"]');
    await dlgClosed();
    await t.waitText(/Community dinner.*Serving/);
    const d = await data();
    oppId = d.vlOpps.find((o) => o.name === 'Community dinner').id;
    shiftId = d.vlShifts.find((s) => s.opportunity.id === oppId).id;
    await t.shot('opportunity');
  });

  await step('fill a gap: assign the volunteer, record a reminder (not sent)', async () => {
    await click(`[data-act="vl_fill"][data-id="${shiftId}"]`);
    await click(`#dlg [data-act="vl_assign"][data-v="${volId}"]`);
    await page.waitForTimeout(1500);
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await click(`[data-act="vl_remind"][data-id="${shiftId}"]`);
    await page.fill('#vl_f_msg', '');
    await click('[data-act="vl_remindok"]');
    await waitDlg(/Write a short message/);
    await page.fill('#vl_f_msg', 'See you tonight, insha Allah.');
    await click('[data-act="vl_remindok"]');
    await dlgClosed();
    const r = await t.q('VlPrivate', {});
    if (!r.ok || !r.data.vlReminders.length) throw new Error('reminder not recorded');
  });

  await step('sign-up request flow: pick a slot, send, coordinator accepts', async () => {
    await click('[data-act="vl_mode"][data-v="signup"]');
    await click(`[data-act="vl_pick"][data-id="${shiftId}"]`);
    await click('[data-act="vl_go"]');
    await page.fill('#vl_f_name', 'Sara Haddad');
    await page.fill('#vl_f_email', 'not-an-email');
    await click('[data-act="vl_submit"]');
    await waitDlg(/Enter an email like/);
    await page.fill('#vl_f_email', 'sara.haddad@example.org');
    await click('[data-act="vl_submit"]');
    await waitDlg(/accept the waiver/);
    await click('[data-act="vl_waiver"]');
    await click('[data-act="vl_submit"]');
    await waitDlg(/Request sent/);
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await click('[data-act="vl_mode"][data-v="manage"]');
    await t.waitText(/Sign-up requests.*Sara Haddad/);
    await click('[data-act="vl_rqok"]');
    await t.waitText(/Serving.*2 of 3 spots filled/);
    const d = await data();
    if (!d.vlVolunteers.some((v) => v.name === 'Sara Haddad')) throw new Error('volunteer not created from request');
  });

  await step('public sign-up is insert-only and validated', async () => {
    const bad = await t.m('VlPublicSignUp', { orgId: t.orgId, shiftId, name: 'X', email: 'nope', phone: '', waiver: true });
    if (bad.ok) throw new Error('invalid public sign-up was accepted');
    const cross = await t.m('VlPublicSignUp', { orgId: t.otherOrgId, shiftId, name: 'Guess Who', email: 'guess@example.org', phone: '', waiver: true });
    if (cross.ok) throw new Error('public sign-up accepted a shift from another organization');
    const ok = await t.m('VlPublicSignUp', { orgId: t.orgId, shiftId, name: 'Musa Karim', email: 'musa@example.org', phone: '4085550100', waiver: true });
    if (!ok.ok) throw new Error('public sign-up failed: ' + ok.error);
  });

  await step('kiosk check-in and check-out create hours for approval', async () => {
    await tab('ci');
    await t.waitText(/Community dinner/);
    await t.shot('checkin');
    const d = await data();
    const su = d.vlSignups.find((s) => s.volunteer.id === volId && s.shift.id === shiftId);
    await click(`[data-act="vl_ci"][data-id="${su.id}"]`);
    await click(`[data-act="vl_co"][data-id="${su.id}"]`);
    await t.waitText(/Done/);
    const sara = (await data()).vlSignups.find((s) => s.volunteer.id !== volId && s.shift.id === shiftId);
    await click(`[data-act="vl_ns"][data-id="${sara.id}"]`);
    await t.waitText(/No-show/);
    await tab('hours');
    await t.waitText(/Bilal A\. Rahim/);
    await click('[data-act="vl_appr"]');
    await t.waitText(/All caught up/);
  });

  await step('log hours and see the leaderboard and milestones', async () => {
    await click('.page-head [data-act="vl_log"]');
    await click('[data-act="vl_logok"]');
    await waitDlg(/Choose a volunteer/);
    await page.selectOption('#vl_f_lv', volId);
    await page.fill('#vl_f_lh', '9');
    await click('[data-act="vl_logok"]');
    await dlgClosed();
    await tab('rec');
    await t.waitText(/Leaderboard.*Bilal A\. Rahim/);
    await t.shot('recognition');
  });

  await step('view-only member can read but not write or see sensitive data', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.q('VlData', { orgId: t.orgId });
    if (!r.ok) throw new Error('viewer could not read: ' + r.error);
    const p = await t.q('VlPrivate', { orgId: t.orgId });
    if (p.ok) throw new Error('viewer read contact details and background checks');
    const w = await t.m('VlCreateVolunteer', { orgId: t.orgId, name: 'Should Fail', gender: '', email: 'x@example.org' });
    if (w.ok) throw new Error('viewer created a volunteer');
    const c = await t.m('VlCreateOpp', { orgId: t.orgId, name: 'Should Fail', icon: 'groups', waiver: false });
    if (c.ok) throw new Error('viewer created an opportunity');
    await t.go('volunteers');
    await t.waitText(/Community dinner/);
    const hasNew = await page.$('.page-head [data-act="vl_newopp"]');
    if (hasNew) throw new Error('viewer sees New opportunity');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    const a = await t.m('VlSetClearance', { orgId: t.otherOrgId, volunteerId: volId, status: 'none' });
    if (a.ok) throw new Error('changed a clearance through another organization');
    const b = await t.m('VlAssign', { orgId: t.otherOrgId, shiftId, volunteerId: volId });
    if (b.ok) throw new Error('assigned across organizations');
    const c = await t.m('VlUpdateVolunteer', { orgId: t.otherOrgId, id: volId, name: 'Hijack', gender: '', email: 'h@example.org' });
    if (c.ok) throw new Error('updated a volunteer through another organization');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('VlSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await t.q('VlData', { orgId: t.otherOrgId });
    if (!d.ok || d.data.vlVolunteers.length < 5 || d.data.vlShifts.length < 5) throw new Error('seed data missing');
  });
};
