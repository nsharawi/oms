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
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); let last; while (Date.now() - t0 < ms) { last = await fn(); if (last) return last; await page.waitForTimeout(200); } throw new Error('timeout: ' + what); };
  const next = () => click('#dlg [data-act="wzNext"]');
  const snackHas = (re) => until(async () => re.test(await t.snackText()), 'snackbar ' + re, 8000);

  await step('empty state for a new organization', async () => {
    await t.go('board');
    await t.waitText(/Get started with .*0 of 6 done.*Add your directors and officers.*No board members yet.*Set up your board/);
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

  await step('board setup wizard: rules, members, committees, legal profile, review, resume', async () => {
    await act('bd_wz_setup');
    await waitDlg(/Set up your board.*Bylaws rules/);
    if (!(await page.$('#dlg .wz-step.cur[aria-current="step"]'))) throw new Error('no stepper');
    await page.selectOption('#bd_w_qk', 'number');
    await page.fill('#bd_w_qn', '');
    await next();
    await waitDlg(/Enter how many members make a quorum/);
    await page.selectOption('#bd_w_qk', 'majority');
    await next();
    await waitDlg(/Already on the board: .*Bilal A\. Rahim/);
    const offs = await page.$eval('#bd_w_ro0', (e) => e.value);
    if (offs !== 'vice') throw new Error('first open office should be pre-filled as vice-chair, got ' + offs);
    await page.fill('#bd_w_rn0', 'L');
    await next();
    await waitDlg(/Enter a full name/);
    await page.fill('#bd_w_rn0', 'Layla Aziz');
    await click('#bd_w_rv0');
    await page.fill('#bd_w_rn1', 'Omar Faruq');
    await page.selectOption('#bd_w_ro1', 'vice');
    await next();
    await waitDlg(/Two people cannot hold the same office/);
    await page.selectOption('#bd_w_ro1', '');
    await click('#dlg [data-act="bd_wz_row"][data-list="rows"][data-op="rm"][data-i="1"]');
    await next();
    await waitDlg(/Governance and nominating committee/);
    if (await page.$('#bd_w_c_finance')) throw new Error('existing committee offered again');
    await click('#bd_w_c_audit');
    await next();
    await waitDlg(/Legal profile/);
    if ((await page.$eval('#bd_w_iy', (e) => e.value)) !== '2010') throw new Error('legal profile not pre-filled');
    await next();
    await waitDlg(/Check your answers.*Layla Aziz \(Vice-chair\) · Non-voting.*Governance and nominating committee, Audit committee/);
    await page.evaluate(() => MH.closeDlg());
    await snackHas(/Draft kept/);
    await act('bd_wz_setup');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/Check your answers.*Layla Aziz/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Layla Aziz/);
    const d = await data();
    const l = d.bdMembers.find((m) => m.name === 'Layla Aziz');
    if (!l || l.office !== 'vice' || l.voting !== false || !l.termEnd) throw new Error('setup member wrong: ' + JSON.stringify(l));
    const names = d.bdCommittees.map((c) => c.name).sort().join('|');
    if (names !== 'Audit committee|Finance committee|Governance and nominating committee') throw new Error('committees: ' + names);
    const s = d.bdSettings[0];
    if (s.termLimit !== 3 || s.incYear !== 2010 || s.churchStatus !== false) throw new Error('setup changed the legal profile: ' + JSON.stringify(s));
    if (await page.evaluate(() => MH.wizard({ id: 'board.setup', steps: [] }).hasDraft())) throw new Error('draft kept after finishing');
  });

  await step('prepare a meeting wizard: details, agenda, board packet, notice, review', async () => {
    await tab('meetings');
    await click('.page-head [data-act="bd_mtg_new"]');
    await waitDlg(/Prepare a meeting.*Details/);
    await page.fill('#bd_w_title', 'X');
    await next();
    await waitDlg(/Enter a name of at least 3 characters/);
    await page.fill('#bd_w_title', 'December board meeting');
    await page.fill('#bd_w_date', tomorrow);
    await page.fill('#bd_w_time', '19:00');
    await page.fill('#bd_w_loc', 'Conference room');
    await next();
    await waitDlg(/Standard order/);
    const std = await page.$$eval('#dlg [id^="bd_w_at"]', (els) => els.map((e) => e.value).join('|'));
    if (!/^Call to order\|.*New business\|Adjourn$/.test(std)) throw new Error('standard agenda not filled in: ' + std);
    await click('#dlg [data-act="bd_wz_src"][data-v="blank"]');
    await page.fill('#bd_w_at0', 'Treasurer report');
    await page.fill('#bd_w_ad0', '15');
    await click('#dlg [data-act="bd_wz_row"][data-list="ag"][data-op="add"]');
    await page.fill('#bd_w_at1', 'Approve the budget');
    await page.selectOption('#bd_w_ak1', 'decision');
    await next();
    await waitDlg(/Board packet/);
    await page.fill('#bd_w_al0', 'drive');
    await next();
    await waitDlg(/Enter a full link/);
    await page.fill('#bd_w_al0', 'https://drive.google.com/file/d/example');
    await next();
    await waitDlg(/cannot send email yet.*Notice of meeting: December board meeting.*Treasurer report.*Copy notice/);
    if ((await page.$eval('#bd_w_owner', (e) => e.value)) !== ids['Sara Haddad']) throw new Error('notice to-do should default to the secretary');
    await next();
    await waitDlg(/Check your answers.*Treasurer report · Approve the budget.*Yes, for Sara Haddad/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/December board meeting.*Agenda/);
    const d = await data(); ids.mtg = d.bdMeetings.find((g) => g.title === 'December board meeting').id;
    const its = d.bdAgendaItems.filter((x) => x.meeting.id === ids.mtg).sort((a, b) => a.position - b.position);
    if (its.length !== 2 || its[0].link !== 'https://drive.google.com/file/d/example' || its[1].kind !== 'decision') throw new Error('agenda: ' + JSON.stringify(its));
    if (!d.bdActions.some((a) => /Send the notice for December board meeting/.test(a.title) && a.owner && a.owner.id === ids['Sara Haddad'])) throw new Error('notice to-do missing');
    await t.waitText(/Board packet and signed minutes/);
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
    if (await page.$('[data-act="bd_wz_run"]')) throw new Error('Run meeting offered after minutes were approved');
  });

  await step('run a meeting wizard: attendance, motions, action items, minutes, review', async () => {
    const at = new Date(now.getTime() - 864e5); at.setHours(18, 0, 0, 0);
    const r = await t.m('BdCreateMeeting', { orgId: t.orgId, title: 'Special meeting on the roof', kind: 'special', startsAt: at.toISOString(), location: null, committeeId: null });
    if (!r.ok) throw new Error(r.error);
    ids.mtg2 = r.data.bdMeeting_insert.id;
    await page.evaluate(() => MH.refresh('board.'));
    await act('bd_mtg', { id: ids.mtg2 });
    await t.waitText(/Special meeting on the roof/);
    await click('[data-act="bd_wz_run"]');
    await waitDlg(/Attendance and quorum/);
    await next();
    await waitDlg(/Mark attendance for at least one member/);
    await click('#dlg [data-act="bd_wz_allp"]');
    await waitDlg(/3 of 3 voting members present/);
    await next();
    await page.fill('#bd_w_mt', 'Approve the roof repair contract.');
    await page.selectOption('#bd_w_mby', ids['Bilal Rahim']);
    await page.selectOption('#bd_w_msec', ids['Bilal Rahim']);
    await page.fill('#bd_w_my', '5');
    await click('#dlg [data-act="bd_wz_motion"]');
    await waitDlg(/cannot also second.*More votes than members present \(3\)/);
    await page.selectOption('#bd_w_msec', ids['Sara Haddad']);
    await page.fill('#bd_w_my', '3');
    await click('#bd_w_mreg');
    await click('#dlg [data-act="bd_wz_motion"]');
    await waitDlg(/Approve the roof repair contract.*Carried.*R-\d{4}-02/);
    await next();
    await page.fill('#bd_w_xt0', 'Sign the roof contract');
    await page.selectOption('#bd_w_xo0', ids['Musa Karim']);
    await next();
    await waitDlg(/Present: .*A quorum was present.*Approve the roof repair contract.*Sign the roof contract/);
    await next();
    await waitDlg(/Check your answers.*Sign the roof contract/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Special meeting on the roof.*Draft minutes/);
    const d = await data();
    const g = d.bdMeetings.find((x) => x.id === ids.mtg2);
    if (g.status !== 'held' || !/A quorum was present/.test(g.minutes || '')) throw new Error('meeting not recorded: ' + JSON.stringify(g));
    if (d.bdAttendances.filter((a) => a.meeting.id === ids.mtg2).length !== 4) throw new Error('attendance not saved for everyone');
    const mo = d.bdMotions.find((x) => x.meeting.id === ids.mtg2);
    if (!mo || mo.result !== 'carried' || !/^R-\d{4}-02$/.test(mo.resolutionNo || '')) throw new Error('motion: ' + JSON.stringify(mo));
    if (!d.bdActions.some((a) => a.title === 'Sign the roof contract' && a.meeting && a.meeting.id === ids.mtg2)) throw new Error('action item not saved');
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
    const d = await data(); const a = d.bdActions.find((x) => x.title === 'Send the approved budget to the treasurer');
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

  await step('policy and resolution records show files and workflows', async () => {
    const w = await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Policy adoption', description: '', module: 'board', entity: 'policy', template: '' });
    if (!w.ok) throw new Error('WfCreateWorkflow: ' + w.error);
    const s = await t.m('WfAddStatus', { orgId: t.orgId, workflowId: w.data.wfWorkflow_insert.id, name: 'Draft', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s.ok) throw new Error('WfAddStatus: ' + s.error);
    const d = await data(); const p = d.bdPolicies[0];
    await page.evaluate(() => MH.refresh('wf.'));
    await until(async () => /Start workflow/.test(await page.evaluate((id) => MH.workflowCard({ module: 'board', entity: 'policy', entityId: id, entityLabel: 'x' }), p.id)), 'workflow card for a policy');
    await click(`[data-act="bd_pol"][data-id="${p.id}"]`);
    await waitDlg(/Conflict of interest policy.*Policy documents.*Workflows?.*Start workflow/);
    if (!(await page.$('#dlg .fl-card')) || !(await page.$('#dlg .wf-rec'))) throw new Error('files or workflow card missing in the policy record');
    await page.evaluate(() => MH.closeDlg());
    await tab('resolutions');
    const mo = d.bdMotions.find((x) => x.text === 'Approve the 2027 operating budget.');
    await click(`[data-act="bd_res"][data-id="${mo.id}"]`);
    await waitDlg(/Approve the 2027 operating budget.*Signed resolution/);
    if (!(await page.$('#dlg .fl-card'))) throw new Error('files card missing in the resolution record');
    await click('#dlg [data-act="bd_mtg"]');
    await t.waitText(/December board meeting.*Board packet and signed minutes/);
    if (!(await page.$('.bd_root .fl-card'))) throw new Error('files card missing on the meeting page');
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
    await waitDlg(/Signed disclosure form/);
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
    const card = (await page.evaluate(() => MH.onboardingCard('board'))).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    if (!/5 of 6 done.*Record your bylaws.*Start/.test(card)) throw new Error('checklist progress: ' + card.slice(0, 300));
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
