/* Staff module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [st-test] pointer click blocked on', sel, '-', String(e.message).split('\n').slice(-2).join(' ')); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 300)); };
  const dlgClosed = async (ms = 30000) => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: ms }); };
  const act = async (a, data = {}) => { await page.evaluate(([x, d]) => { const b = document.createElement('button'); b.dataset.act = x; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]); await page.waitForTimeout(300); };
  const tab = (v) => act('st_tab', { v });
  const q = async (op, vars = {}) => { const r = await t.q(op, vars); if (!r.ok) throw new Error(op + ': ' + r.error); return r.data; };
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayOff = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoOf(d); };
  let staffId, policyId, reqId, shptId;

  await step('empty state for a new organization', async () => {
    await t.go('staff');
    await t.waitText(/No staff yet/);
    await tab('timeoff'); await t.waitText(/Time off is not set up yet/);
    await tab('onboarding'); await t.waitText(/No open checklists/);
    await tab('contracts'); await t.waitText(/No contracts yet/);
    await t.shot('empty');
  });

  await step('add recommended California settings', async () => {
    await tab('settings');
    await t.waitText(/Start with recommended California settings/);
    await click('[data-act="st_kit"]');
    await t.waitText(/California paid sick leave.*Employee onboarding.*Harassment prevention training/, 60000);
    const d = await q('StData');
    const p = d.stLeavePolicies.find((x) => x.name === 'California paid sick leave');
    if (!p || p.accrueHours !== 1 || p.perHours !== 30 || p.capHours !== 80 || p.waitDays !== 90) throw new Error('sick policy wrong: ' + JSON.stringify(p));
    policyId = p.id;
    shptId = d.stCredTypes.find((x) => x.name === 'Harassment prevention training').id;
    const pr = await q('StPrivate');
    if (pr.stTemplates.length !== 3 || pr.stTemplateItems.length < 20) throw new Error('templates not created');
    await t.shot('settings');
  });

  await step('add a staff member (validation, then save) and open the profile', async () => {
    await tab('people');
    await click('.page-head [data-act="st_add"]');
    await click('[data-act="st_savestaff"]');
    await waitDlg(/Enter a full name/);
    await page.fill('#st_f_name', 'Amina Yusuf');
    await page.fill('#st_f_pos', 'Office manager');
    await page.fill('#st_f_dept', 'Administration');
    await page.fill('#st_f_start', dayOff(-200));
    await page.fill('#st_f_email', 'not-an-email');
    await click('[data-act="st_savestaff"]');
    await waitDlg(/Enter an email like/);
    await page.fill('#st_f_email', t.viewer.email);
    await page.fill('#st_f_ecn', 'Omar Yusuf');
    await page.selectOption('#st_f_ecr', 'spouse');
    await page.fill('#st_f_ecp', '(408) 555-0190');
    await click('[data-act="st_savestaff"]');
    await dlgClosed();
    await t.waitText(/Amina Yusuf.*Office manager.*Omar Yusuf/);
    staffId = (await q('StData')).stStaffs.find((s) => s.name === 'Amina Yusuf').id;
    await t.shot('profile');
  });

  await step('edit the staff member and set a manager', async () => {
    const r = await t.m('StCreateStaff', { orgId: t.orgId, name: 'Hamza Idris', position: 'Imam', empType: 'ft', hourly: false, supervisor: true, startDate: dayOff(-900) });
    if (!r.ok) throw new Error(r.error);
    await act('st_retry');
    await act('st_open', { id: staffId });
    await t.waitText(/Amina Yusuf.*Office manager/);
    await click('.st_acts [data-act="st_edit"]');
    await page.fill('#st_f_pos', 'Office and programs manager');
    await page.selectOption('#st_f_mgr', r.data.stStaff_insert.id);
    await click('[data-act="st_savestaff"]');
    await dlgClosed();
    await t.waitText(/Office and programs manager.*Hamza Idris/);
  });

  await step('apply the onboarding template and tick an item', async () => {
    await click('[data-act="st_onb"][data-id="' + staffId + '"]');
    await waitDlg(/Employee onboarding/);
    await click('[data-act="st_onbok"]');
    await dlgClosed(60000);
    await t.waitText(/Onboarding.*0 of 13 done.*Form I-9 Section 1/);
    await click('[data-act="st_task"][data-v="1"]');
    await t.waitText(/1 of 13 done/);
    const pr = await q('StPrivate');
    if (pr.stTasks.filter((x) => x.staff.id === staffId && x.doneAt).length !== 1) throw new Error('task not completed');
  });

  await step('request time off with validation, then approve it', async () => {
    await tab('timeoff');
    await click('.page-head [data-act="st_req"]');
    await page.selectOption('#st_f_who', staffId);
    await page.selectOption('#st_f_pol', policyId);
    await page.fill('#st_f_hrs', '0');
    await click('[data-act="st_reqok"]');
    await waitDlg(/Enter hours between 0\.5 and 2000/);
    await page.fill('#st_f_hrs', '6');
    await click('[data-act="st_reqok"]');
    await dlgClosed();
    await t.waitText(/Waiting for your decision.*Amina Yusuf/);
    await click('[data-act="st_decide"]');
    await waitDlg(/Balance after approval/);
    await page.fill('#st_f_dn', 'Feel better soon.');
    await click('[data-act="st_decok"][data-v="approved"]');
    await dlgClosed();
    const pr = await q('StPrivate');
    const r = pr.stLeaveRequests.find((x) => x.staff.id === staffId);
    if (!r || r.status !== 'approved' || r.decisionNote !== 'Feel better soon.') throw new Error('request not approved: ' + JSON.stringify(r));
    reqId = r.id;
    await t.shot('timeoff');
  });

  await step('record accrued sick hours from hours worked', async () => {
    await act('st_bal', { id: staffId, p: policyId });
    await page.fill('#st_f_wh', '300');
    await page.dispatchEvent('#st_f_wh', 'change');
    await waitDlg(/adds 10 h/);
    await click('[data-act="st_balok"]');
    await dlgClosed();
    const pr = await q('StPrivate');
    const e = pr.stLeaveEntries.find((x) => x.staff.id === staffId);
    if (!e || e.hours !== 10 || e.workedHours !== 300) throw new Error('accrual wrong: ' + JSON.stringify(e));
  });

  await step('add a weekly shift (validation, then save)', async () => {
    await tab('schedule');
    await click('.page-head [data-act="st_shift"]');
    await page.selectOption('#st_f_who', staffId);
    await page.fill('#st_f_d', dayOff(0));
    await page.fill('#st_f_s', '09:00');
    await page.fill('#st_f_e', '08:00');
    await click('[data-act="st_shiftok"]');
    await waitDlg(/End time must be after the start time/);
    await page.fill('#st_f_e', '13:00');
    await click('[data-act="st_shiftok"]');
    await dlgClosed();
    await t.waitText(/Amina Yusuf · 4 h/);
  });

  await step('record training, a contract with pay and a check-in', async () => {
    await tab('training');
    await click('.page-head [data-act="st_cred"]');
    await page.selectOption('#st_f_who', staffId);
    await page.selectOption('#st_f_ct', shptId);
    await click('[data-act="st_credok"]');
    await dlgClosed();
    const pr = await q('StPrivate');
    const c = pr.stCredentials.find((x) => x.staff.id === staffId);
    if (!c || !c.expiresOn) throw new Error('training not saved with expiry: ' + JSON.stringify(c));

    await tab('contracts');
    await click('.page-head [data-act="st_con"]');
    await page.selectOption('#st_f_who', staffId);
    await page.fill('#st_f_title', 'Employment agreement');
    await page.fill('#st_f_amt', '52000');
    await page.selectOption('#st_f_per', 'year');
    await click('[data-act="st_conok"]');
    await dlgClosed();
    await t.waitText(/Employment agreement.*\$52,000/);

    await tab('checkins');
    await click('.page-head [data-act="st_ck"]');
    await page.selectOption('#st_f_who', staffId);
    await page.fill('#st_f_goals', 'Move room bookings online.');
    await click('[data-act="st_ckok"]');
    await dlgClosed();
    const g = await q('StManage');
    if (!g.stCheckins.length || g.stPays[0].amountCents !== 5200000) throw new Error('check-in or pay missing');
  });

  await step('view-only member: own request works, everything else is denied', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const d = await t.q('StData', { orgId: t.orgId });
    if (!d.ok) throw new Error('viewer could not read the directory: ' + d.error);
    if ((await t.q('StPrivate', { orgId: t.orgId })).ok) throw new Error('viewer read emergency contacts and checklists');
    if ((await t.q('StManage', { orgId: t.orgId })).ok) throw new Error('viewer read check-ins and pay');
    if ((await t.m('StCreateStaff', { orgId: t.orgId, name: 'Should Fail', position: 'Nope', empType: 'ft', hourly: false, supervisor: false, startDate: dayOff(0) })).ok) throw new Error('viewer created a staff member');
    if ((await t.m('StDecideLeave', { orgId: t.orgId, id: reqId, status: 'declined' })).ok) throw new Error('viewer decided a request');
    const me = await t.q('StMe', { orgId: t.orgId });
    if (!me.ok || me.data.stStaffs[0].id !== staffId) throw new Error('viewer not linked by work email');
    const own = await t.m('StRequestMyLeaveViaManager', { orgId: t.orgId, policyId, startDate: dayOff(20), endDate: dayOff(20), hours: 8, note: 'Appointment' });
    if (!own.ok) throw new Error('viewer could not request own time off: ' + own.error);
    await t.go('staff');
    await act('st_retry');
    await t.waitText(/Directory/);
    if (await page.$('.page-head [data-act="st_add"]')) throw new Error('viewer sees Add staff member');
    await tab('timeoff');
    await t.waitText(/Your requests.*Pending/);
    await t.shot('viewer');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    const a = await t.m('StUpdateStaff', { orgId: t.otherOrgId, id: staffId, name: 'Hijack', position: 'X', empType: 'ft', hourly: false, supervisor: false, startDate: dayOff(0) });
    if (a.ok) throw new Error('updated a staff member through another organization');
    const b = await t.m('StDecideLeave', { orgId: t.otherOrgId, id: reqId, status: 'cancelled' });
    if (b.ok) throw new Error('decided a request through another organization');
    const o = await t.m('StCreateStaff', { orgId: t.otherOrgId, name: 'Other Org Person', position: 'Guard', empType: 'contractor', hourly: true, supervisor: false, startDate: dayOff(0) });
    if (!o.ok) throw new Error(o.error);
    const c = await t.m('StSetManager', { orgId: t.orgId, id: staffId, managerId: o.data.stStaff_insert.id });
    if (c.ok) throw new Error('linked a manager from another organization');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('StSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await t.q('StData', { orgId: t.otherOrgId });
    if (!d.ok || d.data.stStaffs.length < 7 || d.data.stLeavePolicies.length < 3) throw new Error('seed data missing');
  });
};
