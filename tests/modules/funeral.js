// Funeral services: end-to-end test against the real SQL Connect schema and access rules.
module.exports = async function (t) {
  const must = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const deny = (r, what, re) => { if (r.ok) throw new Error(what + ' was allowed'); if (re && !re.test(r.error)) throw new Error(what + ' denied with unexpected message: ' + r.error); };
  let caseId;

  await t.step('backend: a new organization starts empty', async () => {
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    if (d.fnCases.length || d.fnTeamMembers.length || d.fnSections.length) throw new Error('not empty');
  });

  await t.step('backend: create a case, assign and complete steps, permit gated by death certificate', async () => {
    const r = must(await t.m('FnCreateCase', { orgId: t.orgId, name: 'Test Deceased', gender: 'm', age: 70, diedAt: new Date(Date.now() - 3600e3).toISOString(), placeType: 'hosp', placeName: 'Test Hospital', releaseStatus: 'released', coordinator: null, nokName: 'Test Son', nokRelation: 'Son', nokPhone: '4085550100' }), 'FnCreateCase');
    caseId = r.fnCase_insert.id;
    deny(await t.m('FnPermitDone', { orgId: t.orgId, caseId, responsible: 'Funeral home' }), 'permit before death certificate', /death certificate/);
    must(await t.m('FnStepAssign', { orgId: t.orgId, caseId, step: 'dc', responsible: 'Funeral home' }), 'FnStepAssign');
    must(await t.m('FnStepDone', { orgId: t.orgId, caseId, step: 'dc', responsible: 'Funeral home' }), 'FnStepDone');
    must(await t.m('FnStepAssign', { orgId: t.orgId, caseId, step: 'dc', responsible: 'Someone else' }), 'FnStepAssign after done');
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const dc = d.fnCaseSteps.find((s) => s.step === 'dc');
    if (!dc || !dc.doneAt) throw new Error('assigning a responsible person cleared the done time: ' + JSON.stringify(dc));
    must(await t.m('FnPermitDone', { orgId: t.orgId, caseId, responsible: 'Funeral home' }), 'FnPermitDone');
    deny(await t.m('FnStepDone', { orgId: t.orgId, caseId, step: 'burial', responsible: 'x' }), 'burial via generic step');
  });

  await t.step('backend: cross-organization access is denied (guessed id)', async () => {
    deny(await t.m('FnSetRelease', { orgId: t.otherOrgId, caseId, releaseStatus: 'pending' }), 'cross-org update', /not found/);
    const d = must(await t.q('FnWorkspace', { orgId: t.otherOrgId }), 'FnWorkspace other');
    if (d.fnCases.length) throw new Error('other org sees cases');
  });

  await t.step('backend: sample data seeds a demo organization', async () => {
    must(await t.m('FnSeedDemo', { orgId: t.otherOrgId }), 'FnSeedDemo');
    const d = must(await t.q('FnWorkspace', { orgId: t.otherOrgId }), 'FnWorkspace');
    if (d.fnCases.length !== 2 || d.fnSections.length !== 2 || d.fnVehicles.length !== 3) throw new Error('seed counts ' + JSON.stringify([d.fnCases.length, d.fnSections.length, d.fnVehicles.length]));
  });

  await t.step('backend: view user reads only announcements and cannot write', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    must(await t.q('FnAnnouncements', { orgId: t.orgId }), 'FnAnnouncements as viewer');
    deny(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace as viewer', /Edit access/);
    deny(await t.m('FnCreateCase', { orgId: t.orgId, name: 'X', gender: 'm', diedAt: new Date().toISOString(), placeType: 'home', releaseStatus: 'pending', nokName: 'Y', nokPhone: '4085550100' }), 'FnCreateCase as viewer', /Edit access/);
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
  });
};
