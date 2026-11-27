/* Education module: end-to-end tests against the real SQL Connect schema and rules. */
module.exports = async function (t) {
  const must = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const denied = (r, what) => { if (r.ok) throw new Error(what + ' was allowed'); };
  let progId, famId, stuId, secId;
  await t.step('a new organization starts empty', async () => {
    const d = must(await t.q('EdBase', {}), 'EdBase');
    if (d.edStudents.length || d.edPrograms.length) throw new Error('not empty');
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
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum|Welcome/);
  });
};
