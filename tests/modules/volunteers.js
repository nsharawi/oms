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

  // ───────── wave 2 ─────────
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const at = (days, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, m, 0, 0); return d.toISOString(); };
  const priv = async () => { const r = await t.q('VlPrivate', {}); if (!r.ok) throw new Error('VlPrivate: ' + r.error); return r.data; };
  let recOppId, saraId, youthId;
  const refresh = async () => { await page.evaluate(() => { MH.invalidate('volunteers.'); MH.render(); }); await page.waitForTimeout(1200); };

  await step('recurring shifts: edit this and following, cancel one date, add dates', async () => {
    await tab('opps');
    await click('.page-head [data-act="vl_newopp"]');
    await page.fill('#vl_f_on', 'Jumuah parking crew');
    await click('[data-act="vl_fseg"][data-g="ot"][data-k="rec"]');
    const nx = new Date(); nx.setDate(nx.getDate() + 2);
    await page.fill('#vl_f_od', isoOf(nx));
    await page.fill('#vl_f_ow', '3');
    await page.fill('#vl_f_os', '12:30');
    await page.fill('#vl_f_oe', '14:00');
    await page.fill('#vl_f_rn1', 'Lot attendant');
    await page.fill('#vl_f_rs1', '2');
    await click('[data-act="vl_fseg"][data-g="og"][data-k="b"]');
    await page.fill('#vl_f_omin', '3');
    await click('[data-act="vl_oppok"]');
    await waitDlg(/Enter an age from 5 to 21/);
    await page.fill('#vl_f_omin', '16');
    await click('[data-act="vl_oppok"]');
    await dlgClosed();
    await t.waitText(/Jumuah parking crew.*Brothers only.*Age 16\+/);
    let d = await data();
    recOppId = d.vlOpps.find((o) => o.name === 'Jumuah parking crew').id;
    const ss = d.vlShifts.filter((s) => s.opportunity.id === recOppId).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    if (ss.length !== 3) throw new Error('expected 3 weekly shifts, got ' + ss.length);
    await click(`[data-act="vl_shedit"][data-id="${ss[0].id}"]`);
    await click('[data-act="vl_fseg"][data-g="sc"][data-k="fwd"]');
    await page.fill('#vl_f_sn', '5');
    await click('[data-act="vl_shok"]');
    await dlgClosed();
    await page.waitForTimeout(800);
    d = await data();
    const needs = d.vlShifts.filter((s) => s.opportunity.id === recOppId).map((s) => s.need);
    if (needs.some((n) => n !== 5)) throw new Error('series edit did not reach every date: ' + needs);
    await click(`[data-act="vl_shedit"][data-id="${ss[1].id}"]`);
    await click('[data-act="vl_shcx"]');
    await click('[data-act="vl_shcxok"]');
    await t.waitText(/Cancelled.*Restore/);
    await click('[data-act="vl_addd"]');
    await page.fill('#vl_f_aw', '2');
    await click('[data-act="vl_adddok"]');
    await dlgClosed();
    await page.waitForTimeout(800);
    d = await data();
    const mine = d.vlShifts.filter((s) => s.opportunity.id === recOppId);
    if (mine.length !== 5) throw new Error('expected 5 shifts after adding dates, got ' + mine.length);
    if (!mine.find((s) => s.id === ss[1].id).cancelled) throw new Error('date was not cancelled');
    await t.shot('series');
  });

  await step('brothers-only shifts are enforced by the server', async () => {
    const d = await data();
    const s0 = d.vlShifts.find((s) => s.opportunity.id === recOppId && !s.cancelled);
    const a = await t.m('VlAssign', { shiftId: s0.id, volunteerId: volId, gender: '' });
    if (a.ok) throw new Error('a volunteer with no gender was assigned to a brothers-only shift');
    const b = await t.m('VlAssign', { shiftId: s0.id, volunteerId: volId, gender: 'b' });
    if (b.ok) throw new Error('a false gender value was accepted');
    const cx = d.vlShifts.find((s) => s.opportunity.id === recOppId && s.cancelled);
    const c = await t.m('VlPublicSignUp', { shiftId: cx.id, name: 'Late Comer', email: 'late@example.org', phone: '', waiver: true });
    if (c.ok) throw new Error('public sign-up accepted a cancelled shift');
  });

  await step('waitlist: a full shift takes a waitlist, and a removal moves the first person up', async () => {
    let d = await data();
    const roleId = d.vlRoles.find((r) => r.opportunity.id === oppId).id;
    const add = await t.m('VlAddShift', { oppId, roleId, startsAt: at(1, 18), endsAt: at(1, 20), need: 1 });
    if (!add.ok) throw new Error(add.error);
    const sid = add.data.vlShift_insert.id;
    const asg = await t.m('VlAssign', { shiftId: sid, volunteerId: volId, gender: '' });
    if (!asg.ok) throw new Error(asg.error);
    d = await data();
    saraId = d.vlVolunteers.find((v) => v.name === 'Sara Haddad').id;
    await refresh();
    await tab('opps');
    await click(`[data-act="vl_opp"][data-id="${oppId}"]`);
    await click('[data-act="vl_mode"][data-v="manage"]');
    await click(`[data-act="vl_fill"][data-id="${sid}"]`);
    await waitDlg(/Add to waitlist/);
    await click(`#dlg [data-act="vl_waitadd"][data-v="${saraId}"]`);
    await page.waitForTimeout(1500);
    d = await data();
    if (d.vlSignups.find((x) => x.shift.id === sid && x.volunteer.id === saraId).status !== 'wait') throw new Error('not waitlisted');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await click(`[data-act="vl_roster"][data-id="${sid}"]`);
    await waitDlg(/Waitlist.*Sara Haddad/);
    const bil = d.vlSignups.find((x) => x.shift.id === sid && x.volunteer.id === volId);
    await click(`#dlg [data-act="vl_surm"][data-id="${bil.id}"]`);
    await page.waitForTimeout(2000);
    d = await data();
    const sara = d.vlSignups.find((x) => x.shift.id === sid && x.volunteer.id === saraId);
    if (!sara || sara.status !== 'signed') throw new Error('first person on the waitlist was not moved up: ' + JSON.stringify(sara));
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
  });

  await step('youth: minimum age, guardian consent and under-18 public sign-up', async () => {
    const dob = new Date(); dob.setFullYear(dob.getFullYear() - 14);
    const c = await t.m('VlCreateVolunteer', { name: 'Yahya Haddad', gender: 'b', skills: [], interests: [], availDays: [], email: 'yahya.h@example.org', ecName: 'Sara Haddad', ecPhone: '4085550111', ecRelation: 'parent', birthDate: isoOf(dob), guardianName: 'Sara Haddad', guardianEmail: 'sara.haddad@example.org' });
    if (!c.ok) throw new Error(c.error);
    youthId = c.data.vlVolunteer_insert.id;
    await refresh();
    const d = await data();
    const s0 = d.vlShifts.find((s) => s.opportunity.id === recOppId && !s.cancelled);
    await tab('opps');
    await click(`[data-act="vl_opp"][data-id="${recOppId}"]`);
    await click('[data-act="vl_mode"][data-v="manage"]');
    await click(`[data-act="vl_fill"][data-id="${s0.id}"]`);
    await waitDlg(/Yahya Haddad.*Must be 16 or older.*Guardian consent needed/);
    if (await page.$(`#dlg [data-act="vl_assign"][data-v="${youthId}"]`)) throw new Error('an underage volunteer can be assigned');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await tab('people');
    await click('[data-act="vl_pf"][data-v="youth"]');
    await click(`[data-act="vl_vol"][data-id="${youthId}"]`);
    await waitDlg(/Under 18.*No consent on file/);
    await click('#dlg [data-act="vl_gc"]');
    await click('[data-act="vl_gcok"]');
    await waitDlg(/Consent recorded/);
    const p = await priv();
    if (!p.vlContacts.find((x) => x.volunteer.id === youthId).guardianConsentAt) throw new Error('consent not saved');
    await click('#dlg .dlg-head [data-act="closeDlg"]');
    const bad = await t.m('VlPublicSignUp', { shiftId, name: 'Young One', email: 'young@example.org', phone: '', waiver: true, minor: true });
    if (bad.ok) throw new Error('under-18 sign-up without a guardian was accepted');
    const ok = await t.m('VlPublicSignUp', { shiftId, name: 'Young One', email: 'young@example.org', phone: '', waiver: true, minor: true, guardianName: 'Parent One', guardianEmail: 'parent@example.org' });
    if (!ok.ok) throw new Error(ok.error);
  });

  await step('settings, training with expiry, and recognition', async () => {
    await tab('people');
    await click('.page-head [data-act="vl_cfg"]');
    await page.fill('#vl_f_cm', '5, 10, abc');
    await click('[data-act="vl_cfgok"]');
    await waitDlg(/Enter 1 to 8 whole numbers/);
    await page.fill('#vl_f_cm', '5, 10');
    await click('[data-act="vl_fsw"][data-g="cy"]');
    await page.fill('#vl_f_csn', 'Imran Sheikh');
    await click('[data-act="vl_cfgok"]');
    await dlgClosed();
    await page.waitForTimeout(800);
    await click('.page-head [data-act="vl_cfg"]');
    await click('#dlg [data-act="vl_tredit"][data-id=""]');
    await page.fill('#vl_f_kn', 'Child safety training');
    await page.fill('#vl_f_km', '12');
    await click('[data-act="vl_fsw"][data-g="kk"]');
    await click('[data-act="vl_courseok"]');
    await waitDlg(/Child safety training.*Valid 12 months/);
    await click('#dlg .dlg-head [data-act="closeDlg"]');
    let d = await data();
    const tr = d.vlTrainings.find((x) => x.name === 'Child safety training');
    if (!tr || !d.vlConfig || !d.vlConfig.youthRules) throw new Error('settings or course not saved');
    await click('[data-act="vl_pf"][data-v="all"]');
    await click(`[data-act="vl_vol"][data-id="${volId}"]`);
    await click(`#dlg [data-act="vl_trrec"][data-k="${tr.id}"]`);
    await click('[data-act="vl_trok"]');
    await waitDlg(/Current/);
    const rec = (await priv()).vlTrainingRecords.find((r) => r.volunteer.id === volId);
    const exp = new Date(); exp.setMonth(exp.getMonth() + 12);
    if (!rec || rec.expiresOn !== isoOf(exp)) throw new Error('training expiry not set from validity: ' + JSON.stringify(rec));
    await click('#dlg .dlg-head [data-act="closeDlg"]');
    await tab('rec');
    await t.waitText(/Due for recognition.*Bilal A\. Rahim/);
    await click(`[data-act="vl_thank"][data-v="${volId}"]`);
    await page.waitForTimeout(1500);
    d = await data();
    if (!d.vlRecognitions.some((r) => r.volunteer.id === volId)) throw new Error('recognition not saved');
  });

  await step('service letter for school hours', async () => {
    await tab('people');
    await click(`[data-act="vl_vol"][data-id="${volId}"]`);
    await click('#dlg [data-act="vl_letter"]');
    await page.fill('#vl_f_lp', '');
    await click('[data-act="vl_letterok"]');
    await waitDlg(/Write what the letter is for/);
    await page.fill('#vl_f_lp', 'High school community service');
    await click('[data-act="vl_letterok"]');
    await waitDlg(/To whom it may concern.*Bilal A\. Rahim completed .* hours.*Imran Sheikh/);
    await t.shot('letter');
    const p = await priv();
    if (!p.vlLetters.some((l) => l.volunteer.id === volId && l.purpose === 'High school community service')) throw new Error('letter not recorded');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
  });

  await step('volunteers report their own hours; only for themselves', async () => {
    const me = await t.m('VlCreateVolunteer', { name: 'Admin Volunteer', gender: '', skills: [], interests: [], availDays: [], email: t.admin.email });
    if (!me.ok) throw new Error(me.error);
    const myId = me.data.vlVolunteer_insert.id;
    const other = await t.m('VlReportMyHours', { volunteerId: volId, workedAt: at(-1, 12), hours: 2, note: 'Not mine' });
    if (other.ok) throw new Error('reported hours for someone else');
    await refresh();
    await tab('mine');
    await click(`[data-act="vl_myhours"][data-v="${myId}"]`);
    await page.fill('#vl_f_lh', '2');
    await click('[data-act="vl_myhok"]');
    await waitDlg(/Describe what you did/);
    await page.fill('#vl_f_ln', 'Folded flyers for the open house');
    await click('[data-act="vl_myhok"]');
    await dlgClosed();
    const d = await data();
    const h = d.vlHourLogs.find((x) => x.volunteer.id === myId);
    if (!h || h.status !== 'pending' || h.source !== 'self') throw new Error('self-reported hours not pending: ' + JSON.stringify(h));
  });

  await step('kiosk mode shows first names only and checks people in', async () => {
    const d = await data();
    const roleId = d.vlRoles.find((r) => r.opportunity.id === oppId).id;
    const add = await t.m('VlAddShift', { oppId, roleId, startsAt: at(0, 0, 10), endsAt: at(0, 23, 50), need: 2 });
    if (!add.ok) throw new Error(add.error);
    const asg = await t.m('VlAssign', { shiftId: add.data.vlShift_insert.id, volunteerId: volId, gender: '' });
    if (!asg.ok) throw new Error(asg.error);
    await refresh();
    await tab('ci');
    await click('[data-act="vl_kstart"]');
    await page.fill('#vl_f_kc', '12');
    await click('[data-act="vl_kgo"]');
    await waitDlg(/Enter 4 digits/);
    await page.fill('#vl_f_kc', '2468');
    await click('[data-act="vl_kgo"]');
    await page.waitForSelector('#vl_kiosk', { state: 'visible' });
    await page.fill('#vl_kq', 'bil');
    await page.waitForFunction(() => /Bilal R\./.test(document.getElementById('vl_kiosk').textContent), null, { timeout: 15000 });
    const txt = await page.textContent('#vl_kiosk');
    if (/Rahim|@example\.org|555/.test(txt)) throw new Error('kiosk shows personal data: ' + txt.slice(0, 300));
    await t.shot('kiosk');
    await click(`#vl_kiosk [data-act="vl_kci"][data-id="${asg.data.vlSignup_insert.id}"]`);
    await page.waitForFunction(() => /You are checked in/.test(document.getElementById('vl_kiosk').textContent), null, { timeout: 15000 });
    await click('#vl_kiosk [data-act="vl_kexit"]');
    await page.fill('#vl_f_kx', '0000');
    await click('[data-act="vl_kexitok"]');
    await waitDlg(/That code is not right/);
    await page.fill('#vl_f_kx', '2468');
    await click('[data-act="vl_kexitok"]');
    await page.waitForFunction(() => !document.getElementById('vl_kiosk'), null, { timeout: 15000 });
  });

  await step('reports: hours by team and retention', async () => {
    await tab('rep');
    await t.waitText(/Hours by team.*No team.*Total/);
    await click('[data-act="vl_rp"][data-v="ret"]');
    await t.waitText(/Came back.*Active now/);
    await click('[data-act="vl_rp"][data-v="youth"]');
    await t.waitText(/Business and Professions Code section 18975/);
    await t.shot('reports');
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
    const w2 = [
      ['VlSaveConfig', { orgId: t.orgId, youthRules: false, milestones: [10] }],
      ['VlCreateTraining', { orgId: t.orgId, name: 'Should Fail', kids: false }],
      ['VlIssueLetter', { orgId: t.orgId, volunteerId: volId, fromDate: '2026-01-01', toDate: '2026-02-01', hours: 1, purpose: 'Should fail' }],
      ['VlUpdateOpp', { orgId: t.orgId, id: oppId, name: 'Should Fail', waiver: false, gender: '' }],
      ['VlPromote', { orgId: t.orgId, id: volId }],
    ];
    for (const [op, v] of w2) { const r = await t.m(op, v); if (r.ok) throw new Error('viewer ran ' + op); }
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
    const d2 = await t.m('VlUpdateOpp', { orgId: t.otherOrgId, id: oppId, name: 'Hijack', waiver: false, gender: '' });
    if (d2.ok) throw new Error('updated an opportunity through another organization');
    const e2 = await t.m('VlCancelShift', { orgId: t.otherOrgId, id: shiftId, cancelled: true });
    if (e2.ok) throw new Error('cancelled a shift through another organization');
    const f2 = await t.m('VlRecordGuardianConsent', { orgId: t.otherOrgId, volunteerId: youthId });
    if (f2.ok) throw new Error('recorded consent through another organization');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('VlSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await t.q('VlData', { orgId: t.otherOrgId });
    if (!d.ok || d.data.vlVolunteers.length < 5 || d.data.vlShifts.length < 5) throw new Error('seed data missing');
    if (!d.data.vlConfig || d.data.vlTrainings.length < 2 || !d.data.vlSignups.some((x) => x.status === 'wait')) throw new Error('wave 2 sample data missing');
  });
};
