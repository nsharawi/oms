/* Board and governance module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [bd-test] pointer click blocked on', sel, '-', String(e.message).split('\n').slice(-2).join(' ')); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 300)); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const act = async (name, data = {}) => { await page.evaluate(([n, d]) => { const b = document.createElement('button'); b.dataset.act = n; for (const k in d) b.dataset[k] = d[k]; document.body.appendChild(b); b.click(); b.remove(); }, [name, data]); await page.waitForTimeout(300); };
  const tab = (v) => act('bd_tab', { v });
  const data = async (orgId) => { const r = await t.q('BdData', orgId ? { orgId } : {}); if (!r.ok) throw new Error('BdData: ' + r.error); return r.data; };
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = new Date(); const tomorrow = isoOf(new Date(now.getTime() + 864e5)); const yesterday = isoOf(new Date(now.getTime() - 864e5));
  const ids = {};

  await step('empty state for a new organization', async () => {
    await t.go('board');
    await t.waitText(/No board members yet/);
    await tab('meetings'); await t.waitText(/No meetings yet/);
    await tab('actions'); await t.waitText(/No action items yet/);
    await tab('elections'); await t.waitText(/No elections yet/);
    await tab('filings'); await t.waitText(/Statement of Information.*Add incorporation date/);
    await t.waitText(/Federal annual return.*Not required/);
    await t.shot('empty');
  });

  await step('add board members with validation and office conflicts', async () => {
    await tab('roster');
    await click('.page-head [data-act="bd_member_new"]');
    await page.fill('#bd_f_name', '');
    await page.fill('#bd_f_email', 'not-an-email');
    await click('[data-act="bd_member_save"]');
    await waitDlg(/Enter a full name.*Enter an email like/);
    await page.fill('#bd_f_name', 'Bilal Rahim');
    await page.fill('#bd_f_email', 'bilal@example.org');
    await page.selectOption('#bd_f_office', 'chair');
    await click('[data-act="bd_member_save"]');
    await dlgClosed();
    await t.waitText(/Bilal Rahim.*Chair/);
    await click('.page-head [data-act="bd_member_new"]');
    await page.fill('#bd_f_name', 'Sara Haddad');
    await page.selectOption('#bd_f_office', 'chair');
    await click('[data-act="bd_member_save"]');
    await waitDlg(/Bilal Rahim already holds this office/);
    await page.selectOption('#bd_f_office', 'secretary');
    await page.fill('#bd_f_tn', '3');
    await click('[data-act="bd_member_save"]');
    await dlgClosed();
    await click('.page-head [data-act="bd_member_new"]');
    await page.fill('#bd_f_name', 'Musa Karim');
    await click('[data-act="bd_member_save"]');
    await dlgClosed();
    await t.waitText(/Musa Karim/);
    const d = await data();
    for (const m of d.bdMembers) ids[m.name] = m.id;
    if (Object.keys(ids).length !== 3) throw new Error('expected 3 members: ' + JSON.stringify(d.bdMembers));
  });

  await step('open and edit a board member', async () => {
    await click(`[data-act="bd_member"][data-id="${ids['Bilal Rahim']}"]`);
    await waitDlg(/bilal@example\.org/);
    await click('#dlg [data-act="bd_member_edit"]');
    await page.fill('#bd_f_name', 'Bilal A. Rahim');
    await click('[data-act="bd_member_save"]');
    await dlgClosed();
    await t.waitText(/Bilal A\. Rahim/);
  });

  await step('legal profile drives the compliance calendar', async () => {
    await tab('filings');
    await click('[data-act="bd_settings"]');
    await page.fill('#bd_f_iy', '1700');
    await click('[data-act="bd_settings_save"]');
    await waitDlg(/Enter a year from 1850|Pick the month of incorporation/);
    await page.selectOption('#bd_f_im', '3');
    await page.fill('#bd_f_iy', '2010');
    await page.selectOption('#bd_f_tl', '3');
    await click('[data-act="bd_fsw"][data-g="church"]');
    await click('[data-act="bd_settings_save"]');
    await dlgClosed();
    await t.waitText(/Federal annual return.*IRS 990 \/ 990-EZ.*Due/);
    const d = await data();
    const s = d.bdSettings[0];
    if (!s || s.churchStatus !== false || s.incYear !== 2010 || s.termLimit !== 3) throw new Error('settings not saved: ' + JSON.stringify(s));
    await t.shot('compliance');
  });

  await step('record a filing and undo it', async () => {
    await click('[data-act="bd_file"][data-k="si100"]');
    await click('[data-act="bd_file_save"]');
    await dlgClosed();
    await t.waitText(/Statement of Information · \d{4}.*Filed/);
    let d = await data();
    const f = d.bdFilings.find((x) => x.kind === 'si100');
    if (!f) throw new Error('filing not recorded');
    await click(`[data-act="bd_unfile"][data-id="${f.id}"]`);
    await t.waitText(/No filings recorded yet/);
  });

  await step('create a committee and add a member', async () => {
    await tab('roster');
    await click('[data-act="bd_com_new"]');
    await click('[data-act="bd_com_save"]');
    await waitDlg(/Enter a committee name/);
    await page.fill('#bd_f_name', 'Finance committee');
    await page.selectOption('#bd_f_chair', ids['Sara Haddad']);
    await click('[data-act="bd_com_save"]');
    await dlgClosed();
    await t.waitText(/Finance committee.*Chair: Sara Haddad/);
    const d = await data(); ids.com = d.bdCommittees[0].id;
    await click(`[data-act="bd_com"][data-id="${ids.com}"]`);
    await page.selectOption('#bd_f_cm', ids['Musa Karim']);
    await click('#dlg [data-act="bd_com_add"]');
    await waitDlg(/Members: 1.*Musa Karim/);
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
  });

  await step('schedule a meeting and build the agenda', async () => {
    await tab('meetings');
    await click('.page-head [data-act="bd_mtg_new"]');
    await page.fill('#bd_f_title', 'X');
    await click('[data-act="bd_mtg_save"]');
    await waitDlg(/Enter a name of at least 3 characters/);
    await page.fill('#bd_f_title', 'December board meeting');
    await page.fill('#bd_f_date', tomorrow);
    await page.fill('#bd_f_time', '19:00');
    await page.fill('#bd_f_loc', 'Conference room');
    await click('[data-act="bd_mtg_save"]');
    await dlgClosed();
    await t.waitText(/December board meeting.*Agenda/);
    const d = await data(); ids.mtg = d.bdMeetings.find((g) => g.title === 'December board meeting').id;
    await click('[data-act="bd_item_new"]');
    await page.fill('#bd_f_title', 'Treasurer report');
    await page.fill('#bd_f_link', 'drive');
    await click('[data-act="bd_item_save"]');
    await waitDlg(/Enter a full link/);
    await page.fill('#bd_f_link', 'https://drive.google.com/file/d/example');
    await page.fill('#bd_f_dur', '15');
    await click('[data-act="bd_item_save"]');
    await dlgClosed();
    await click('[data-act="bd_item_new"]');
    await page.fill('#bd_f_title', 'Approve the budget');
    await page.selectOption('#bd_f_kind', 'decision');
    await click('[data-act="bd_item_save"]');
    await dlgClosed();
    await t.waitText(/Treasurer report.*Approve the budget.*Total time: 25 min/);
    await click('[data-act="bd_item_mv"][data-d="1"]');
    await t.waitText(/Approve the budget.*Treasurer report/);
  });

  await step('take attendance and see quorum', async () => {
    await click(`[data-act="bd_att"][data-m="${ids['Bilal Rahim']}"][data-v="present"]`);
    await t.waitText(/1 of 3 voting members present/);
    await click(`[data-act="bd_att"][data-m="${ids['Sara Haddad']}"][data-v="remote"]`);
    await t.waitText(/2 of 3 voting members present · quorum is 2/);
    await click(`[data-act="bd_att"][data-m="${ids['Musa Karim']}"][data-v="absent"]`);
    await page.waitForTimeout(800);
    const d = await data();
    if (d.bdAttendances.filter((a) => a.meeting.id === ids.mtg).length !== 3) throw new Error('attendance not saved');
  });

  await step('record a motion (Robert\'s Rules checks) into the resolutions register', async () => {
    await click('[data-act="bd_motion_new"]');
    await page.fill('#bd_f_text', 'Approve the 2027 operating budget.');
    await page.selectOption('#bd_f_by', ids['Bilal Rahim']);
    await page.selectOption('#bd_f_sec', ids['Bilal Rahim']);
    await page.fill('#bd_f_yes', '5');
    await click('[data-act="bd_motion_save"]');
    await waitDlg(/cannot also second.*More votes than members present \(2\)/);
    await page.selectOption('#bd_f_sec', ids['Sara Haddad']);
    await page.fill('#bd_f_yes', '2');
    await click('[data-act="bd_fsw"][data-g="reg"]');
    await page.waitForSelector('#bd_f_rno');
    await click('[data-act="bd_motion_save"]');
    await dlgClosed();
    await t.waitText(/Approve the 2027 operating budget.*Moved by Bilal A\. Rahim.*For 2 · Against 0 · Abstain 0.*Carried.*R-\d{4}-01/);
    await t.shot('meeting');
  });

  await step('write and approve minutes', async () => {
    await click('[data-act="bd_minutes"]');
    await click('[data-act="bd_minutes_save"]');
    await waitDlg(/Write the minutes before saving/);
    await page.fill('#bd_f_min', 'Quorum present. The board approved the 2027 budget.');
    await click('[data-act="bd_minutes_save"]');
    await dlgClosed();
    await t.waitText(/Draft minutes.*Quorum present/);
    await click('[data-act="bd_approve"]');
    await click('[data-act="bd_approve_ok"]');
    await dlgClosed();
    await t.waitText(/Approved .*Quorum present/);
  });

  await step('action items from the meeting feed Home and can be completed', async () => {
    await click('[data-act="bd_act_new"]');
    await click('[data-act="bd_act_save"]');
    await waitDlg(/Describe what needs to be done/);
    await page.fill('#bd_f_title', 'Send the approved budget to the treasurer');
    await page.selectOption('#bd_f_owner', ids['Sara Haddad']);
    await page.fill('#bd_f_due', yesterday);
    await click('[data-act="bd_act_save"]');
    await dlgClosed();
    await t.waitText(/Send the approved budget.*Overdue/);
    await t.go('home');
    await t.waitText(/Send the approved budget to the treasurer/);
    await t.go('board');
    await tab('actions');
    const d = await data(); const a = d.bdActions[0];
    await click(`[data-act="bd_act_done"][data-id="${a.id}"]`);
    await page.waitForTimeout(800);
    await act('bd_achip', { v: 'done' });
    await t.waitText(/Send the approved budget.*Done/);
    await tab('resolutions');
    await t.waitText(/Approve the 2027 operating budget.*R-\d{4}-01/);
  });

  await step('policies register with review dates', async () => {
    await tab('policies');
    await t.waitText(/Not recorded yet.*Conflict of interest policy/);
    await click('[data-act="bd_pol_new"][data-k="coi"]');
    await page.fill('#bd_f_adopted', '2020-01-15');
    await page.fill('#bd_f_reviewed', '2023-01-15');
    await click('[data-act="bd_pol_save"]');
    await dlgClosed();
    await t.waitText(/Conflict of interest policy.*Adopted.*Review due/);
    const d = await data(); const p = d.bdPolicies[0];
    await click(`[data-act="bd_pol_review"][data-id="${p.id}"]`);
    await t.waitText(/Conflict of interest policy.*Next review/);
  });

  await step('annual conflict-of-interest disclosures', async () => {
    await tab('coi');
    await t.waitText(/Not sent/);
    await click('[data-act="bd_coi_sendall"]');
    await t.waitText(/Sent .*Sent .*Sent /);
    const r = await t.q('BdPrivate', {});
    if (!r.ok) throw new Error(r.error);
    const dsc = r.data.bdDisclosures.find((x) => x.member.id === ids['Musa Karim']);
    await click(`[data-act="bd_coi_rec"][data-id="${dsc.id}"]`);
    await click('[data-act="bd_fsw"][data-g="flag"]');
    await page.waitForSelector('#bd_f_details');
    await click('[data-act="bd_coi_rec_save"]');
    await waitDlg(/Summarize what was disclosed/);
    await page.fill('#bd_f_details', 'Brother-in-law owns the roofing company bidding on the repair.');
    await click('[data-act="bd_coi_rec_save"]');
    await dlgClosed();
    await t.waitText(/Brother-in-law owns the roofing company.*Interest disclosed/);
  });

  await step('general assembly election: candidates, manual voter list, results', async () => {
    await tab('elections');
    await click('.page-head [data-act="bd_el_new"]');
    await page.fill('#bd_f_seats', '0');
    await click('[data-act="bd_el_save"]');
    await waitDlg(/Enter 1 to 50 seats/);
    await page.fill('#bd_f_seats', '1');
    await click('[data-act="bd_el_save"]');
    await dlgClosed();
    await t.waitText(/General assembly board election.*Candidates/);
    for (const n of ['Huda Nasser', 'Omar Haddad']) {
      await click('[data-act="bd_cand_new"]');
      await page.fill('#bd_f_name', n);
      await click('[data-act="bd_cand_save"]');
      await dlgClosed();
    }
    await click('[data-act="bd_voter_new"]');
    await page.fill('#bd_f_names', 'Fatima Noor\nAhmed Saleh\nFatima Noor\nYusuf Ibrahim');
    await click('[data-act="bd_voter_save"]');
    await dlgClosed();
    await t.waitText(/Eligible voters \(3\)/);
    const d = await data(); const c = d.bdCandidates;
    await click('[data-act="bd_results"]');
    await page.fill(`#bd_f_v_${c.find((x) => x.name === 'Huda Nasser').id}`, '41');
    await page.fill(`#bd_f_v_${c.find((x) => x.name === 'Omar Haddad').id}`, '27');
    await click('[data-act="bd_top"]');
    await click('[data-act="bd_results_save"]');
    await dlgClosed();
    await t.waitText(/Results recorded.*Huda Nasser.*41 votes.*Elected.*Omar Haddad/);
    await t.shot('election');
  });

  await step('view-only member can read but not write or see disclosures', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.q('BdData', { orgId: t.orgId });
    if (!r.ok) throw new Error('viewer could not read: ' + r.error);
    if (r.data.bdMembers.some((m) => 'email' in m)) throw new Error('viewer received member emails');
    const p = await t.q('BdPrivate', { orgId: t.orgId });
    if (p.ok) throw new Error('viewer read contact details and disclosures');
    const w = await t.m('BdCreateMember', { orgId: t.orgId, name: 'Should Fail', office: '', voting: true, termNumber: 1 });
    if (w.ok) throw new Error('viewer created a board member');
    const s = await t.m('BdSaveSettings', { orgId: t.orgId, fyEndMonth: 6, entityType: 'religious', churchStatus: true, smallOrg: false, agRegistered: false, quorumKind: 'majority', termYears: 2, termLimit: 0 });
    if (s.ok) throw new Error('viewer changed the legal profile');
    await t.go('board');
    await t.waitText(/Bilal A\. Rahim/);
    if (await page.$('.page-head [data-act="bd_member_new"]')) throw new Error('viewer sees Add board member');
    if (await page.$('[data-act="bd_tab"][data-v="coi"]')) throw new Error('viewer sees the Disclosures tab');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    const a = await t.m('BdUpdateMember', { orgId: t.otherOrgId, id: ids['Musa Karim'], status: 'active', name: 'Hijack', office: '', voting: true, termNumber: 1 });
    if (a.ok) throw new Error('updated a member through another organization');
    const b = await t.m('BdSetAttendance', { orgId: t.otherOrgId, meetingId: ids.mtg, memberId: ids['Musa Karim'], status: 'present' });
    if (b.ok) throw new Error('set attendance across organizations');
    const c = await t.m('BdCreateAction', { orgId: t.otherOrgId, title: 'Linked to a foreign member', ownerId: ids['Musa Karim'], dueOn: null, meetingId: null });
    if (c.ok) throw new Error('linked an action to a member of another organization');
    const ok = await t.m('BdCreateAction', { orgId: t.otherOrgId, title: 'No owner is fine', ownerId: null, dueOn: null, meetingId: null });
    if (!ok.ok) throw new Error('action without owner was refused: ' + ok.error);
    const e = await t.m('BdDeleteMeeting', { orgId: t.otherOrgId, id: ids.mtg });
    if (e.ok) throw new Error('deleted a meeting through another organization');
    if (!(await data(t.orgId)).bdMeetings.some((g) => g.id === ids.mtg)) throw new Error('meeting disappeared');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('BdSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await data(t.otherOrgId);
    if (d.bdMembers.length < 6 || d.bdMeetings.length < 2 || d.bdMotions.length < 1 || d.bdPolicies.length < 3) throw new Error('seed data missing');
  });
};
