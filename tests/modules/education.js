/* Education module: end-to-end tests against the real SQL Connect schema and rules. */
module.exports = async function (t) {
  const must = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const denied = (r, what) => { if (r.ok) throw new Error(what + ' was allowed'); };
  let progId, famId, stuId, secId;
  const click = (sel) => t.page.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('missing ' + s); e.click(); }, sel);
  const area = async (a, re) => { await click(`[data-act="ed_area"][data-v="${a}"]`); await t.waitText(re); const tx = await t.text(); if (/could not load|Something went wrong/.test(tx)) throw new Error(a + ': ' + tx.slice(0, 200)); };
  await t.step('UI: a brand-new organization shows the setup checklist and empty states', async () => {
    await t.go('education');
    await t.waitText(/Set up your school/);
    await area('stu', /No students yet/);
    await area('adm', /No applications yet/);
    await area('bill', /No invoices yet/);
    await area('hz', /No Hifz circle yet/);
    await t.shot('empty');
  });
  await t.step('UI: create a program from Academics', async () => {
    await area('acad', /No programs yet/);
    await click('[data-act="ed_progDlg"]');
    await t.page.fill('#ed_pgN', 'UI Sunday School');
    await t.page.selectOption('#ed_pgK', 'weekend');
    await t.page.fill('#ed_pgF', '40');
    await click('[data-act="ed_progSave"]');
    await t.waitText(/UI Sunday School/);
  });
  await t.step('a new organization starts empty', async () => {
    const d = must(await t.q('EdBase', {}), 'EdBase');
    if (d.edStudents.length || d.edFamilies.length) throw new Error('not empty');
  });
  await t.step('create program, class, family and student', async () => {
    progId = must(await t.m('EdCreateProgram', { name: 'Test Academy', kind: 'academy', schedule: null, monthlyFeeCents: 0 }), 'program').edProgram_insert.id;
    secId = must(await t.m('EdCreateSection', { programId: progId, name: 'Math · Grade 3', subject: 'MTH', gradeLevel: 3, teacherId: null, room: '104', period: 2, capacity: 16 }), 'section').edSection_insert.id;
    famId = must(await t.m('EdCreateFamily', { name: 'Testfamily', address: null, carTag: null, plan: 'p10', guardianName: 'Parent Test', relation: 'mother', phone: '4085550100', email: null }), 'family').edFamily_insert.id;
    stuId = must(await t.m('EdCreateStudent', { familyId: famId, firstName: 'Testchild', lastName: 'Testfamily', gradeLevel: 3, gender: 'f', birthDate: '2018-04-02', status: 'active', enrolledOn: '2026-08-19' }), 'student').edStudent_insert.id;
    const d = must(await t.q('EdBase', {}), 'EdBase');
    if (!d.edStudents.some((s) => s.id === stuId)) throw new Error('student not listed');
  });
  await t.step('attendance, scores, hifz, billing and sensitive records persist', async () => {
    must(await t.m('EdMarkAttendance', { studentId: stuId, day: '2026-11-25', scope: 'day', code: 'T' }), 'attendance');
    const a = must(await t.q('EdAttendance', { from: '2026-11-01', to: '2026-11-30' }), 'read attendance');
    if (!a.edAttendanceRows.some((r) => r.code === 'T')) throw new Error('attendance missing');
    const asg = must(await t.m('EdCreateAssignment', { sectionId: secId, title: 'Quiz 1', category: 'qz', points: 20, dueOn: '2026-11-20' }), 'assignment').edAssignment_insert.id;
    must(await t.m('EdSetScore', { assignmentId: asg, studentId: stuId, score: 18, flag: 'none', comment: null }), 'score');
    must(await t.m('EdAddJuz', { studentId: stuId, juz: 30 }), 'juz');
    must(await t.m('EdCreateInvoice', { familyId: famId, title: 'Tuition', issuedOn: '2026-11-01', dueOn: '2026-11-05', amountCents: 78000, discountCents: 0, aidCents: 0 }), 'invoice');
    must(await t.m('EdRecordPayment', { familyId: famId, amountCents: 20000, method: 'cash', reference: null, paidOn: '2026-11-06' }), 'payment');
    must(await t.m('EdSaveHealth', { studentId: stuId, allergies: 'Peanuts', severe: true, medications: null, conditions: null }), 'health');
    const s = must(await t.q('EdSensitive', {}), 'sensitive');
    if (!s.edHealthRecords.length) throw new Error('health not saved');
  });
  await t.step('public school application is an insert with stage new', async () => {
    const r = await t.m('EdSubmitApplication', { childName: 'Public Child', gradeLevel: 2, programKind: 'academy', schoolYear: '2027-28', birthDate: null, guardianName: 'Public Parent', phone: '4085550199', email: null, prevSchool: null, notes: null });
    must(r, 'public submit');
    const bad = await t.m('EdSubmitApplication', { childName: 'X', programKind: 'pirates', schoolYear: '2027-28', guardianName: 'Y', phone: '1' });
    denied(bad, 'invalid public application');
    const d = must(await t.q('EdAdmissions', {}), 'admissions');
    const app = d.edApplications.find((x) => x.childName === 'Public Child');
    if (!app || app.stage !== 'new') throw new Error('public application not stored as new');
  });
  await t.step('sample data seeds a demo organization', async () => {
    must(await t.m('EdSeedDemo', {}), 'seed');
    const d = must(await t.q('EdBase', {}), 'EdBase');
    if (d.edStudents.length < 6) throw new Error('seed missing students');
  });
  await t.step('UI: every area renders the seeded school without errors', async () => {
    await t.page.reload(); await t.waitText(/Assalamu alaikum|Dashboard/); await t.go('education'); await t.waitText(/Needs attention/);
    const areas = [['dash', /Needs attention/], ['adm', /Pipeline/], ['stu', /Directory/], ['acad', /Programs/], ['sch', /Timetable|No Academy classes/], ['att', /Grades marked/], ['gb', /class average/], ['rc', /Report cards/], ['cls', /Coming soon/],
      ['beh', /Incidents/], ['hz', /Hifz students/], ['stf', /Directory/], ['bill', /Accounts receivable aging/], ['com', /Announcements/], ['cal', /Add event/], ['svc', /Coming soon/], ['rep', /Admissions funnel/], ['ca', /Private School Affidavit/]];
    for (const [a, re] of areas) await area(a, re);
    await t.shot('areas');
  });
  await t.step('UI: take attendance for a grade and see it saved', async () => {
    await area('att', /Daily register/);
    await click('[data-act="ed_take"][data-g="3"]');
    await t.page.waitForSelector('#ed_attList');
    await click('#ed_attList .ed_attrow:first-child button[data-v="T"]');
    await click('[data-act="ed_saveAtt"]');
    await t.waitText(/present/);
    const d = await t.q('EdAttendance', { from: '2026-01-01', to: '2027-12-31' });
    if (!d.ok || !d.data.edAttendanceRows.some((r) => r.code === 'T')) throw new Error('attendance not saved from the UI');
  });
  await t.step('UI: enter a score in the gradebook', async () => {
    await area('gb', /class average/);
    await click('[data-act="ed_ui"][data-k="gbg"][data-v="3"]');
    await t.waitText(/Math · Grade 3/);
    await t.page.evaluate(() => { const b = [...document.querySelectorAll('[data-act="ed_open"][data-k="gb"]')].find((x) => /Math · Grade 3/.test(x.textContent)); b.click(); });
    await t.waitText(/Scoresheet/);
    await t.page.evaluate(() => { const g = [...document.querySelectorAll('[data-act="ed_ui"][data-k="gbt"], .ed_seg[data-f="gbt"] button')].find((b) => b.dataset.v === 'all'); if (g) g.click(); });
    await t.page.waitForSelector('.ed_sc');
    await click('.ed_sc');
    await t.page.fill('#ed_scS', '9999');
    await click('[data-act="ed_scSave"]');
    await t.page.waitForSelector('#dlg .tf.err');
    await t.page.fill('#ed_scS', '17');
    await click('[data-act="ed_scSave"]');
    await t.waitText(/Scoresheet/);
  });
  await t.step('UI: the public application form validates and submits', async () => {
    await area('adm', /Pipeline/);
    await click('[data-act="ed_newApp"][data-pub="1"]');
    await click('[data-act="ed_submitApp"]');
    await t.page.waitForSelector('#dlg .tf.err');
    await t.page.fill('#ed_fChild', 'Form Child');
    await t.page.fill('#ed_fGn', 'Form Parent');
    await t.page.fill('#ed_fPh', '4085550142');
    await click('#dlg .ed_ck[data-f="consent"]');
    await click('[data-act="ed_submitApp"]');
    await t.page.waitForSelector('#dlg .success-ic');
    await t.page.keyboard.press('Escape');
    await t.waitText(/Form Child/);
  });
  await t.step('UI: open a student, health tab and statement', async () => {
    await area('stu', /Directory/);
    await t.page.evaluate(() => { const b = [...document.querySelectorAll('#ed_stuList [data-act="ed_open"]')].find((x) => /Sara Saleh/.test(x.textContent)); b.click(); });
    await t.waitText(/Sara Saleh/);
    await click('[data-act="ed_stab"][data-v="health"]');
    await t.waitText(/Peanuts/);
    await click('[data-act="ed_stab"][data-v="fam"]');
    await t.waitText(/Authorized pickup/);
    await area('bill', /Accounts receivable aging/);
    await click('[data-act="ed_ui"][data-k="bill"][data-v="acct"]');
    await t.waitText(/Saleh family/);
  });
  await t.step('cross-organization ids are denied', async () => {
    denied(await t.m('EdUpdateStudent', { orgId: t.otherOrgId, id: stuId, firstName: 'Hacked', lastName: 'X', status: 'active' }), 'cross-org update');
    denied(await t.m('EdMarkAttendance', { orgId: t.otherOrgId, studentId: stuId, day: '2026-11-25', scope: 'day', code: 'P' }), 'cross-org attendance');
  });
  await t.step('a view-only user can read but not write, and cannot read health records', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum|Welcome/);
    const r = await t.q('EdBase', { orgId: t.orgId });
    must(r, 'viewer read');
    denied(await t.m('EdCreateStudent', { orgId: t.orgId, familyId: famId, firstName: 'No', lastName: 'Way', status: 'active' }), 'viewer write');
    denied(await t.q('EdSensitive', { orgId: t.orgId }), 'viewer sensitive read');
    await t.go('education');
    await t.waitText(/Dashboard/);
    if (await t.page.$('[data-act="ed_stuDlg"]')) throw new Error('viewer sees Add student');
    await area('stu', /Directory/);
    if (await t.page.$('[data-act="ed_ui"][data-k="stu"][data-v="health"]')) throw new Error('viewer sees the health tab');
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum|Welcome/);
  });
};
