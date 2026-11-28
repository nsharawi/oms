// Funeral services: end-to-end test against the real SQL Connect schema and access rules.
module.exports = async function (t) {
  const { page } = t;
  const must = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const deny = (r, what, re) => { if (r.ok) throw new Error(what + ' was allowed'); if (re && !re.test(r.error)) throw new Error(what + ' denied with unexpected message: ' + r.error); };
  const click = async (sel) => { await page.waitForSelector(sel, { state: 'visible', timeout: 15000 }); await page.click(sel); };
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re) => { const t0 = Date.now(); while (Date.now() - t0 < 15000) { if (re.test(await dlgText())) return; await page.waitForTimeout(200); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 200)); };
  let caseId;

  await t.step('ui: a new organization shows the empty case list', async () => {
    await t.go('funeral');
    await t.waitText(/No funeral cases yet/);
    await click('[data-act="fn_tab"][data-v="plots"]'); await t.waitText(/No burial sections yet/);
    await click('[data-act="fn_tab"][data-v="dispatch"]'); await t.waitText(/No vehicles yet/);
    await click('[data-act="fn_tab"][data-v="teams"]'); await t.waitText(/No ghusl volunteers yet/);
    await click('[data-act="fn_tab"][data-v="fund"]'); await t.waitText(/No fund activity yet/);
    await click('[data-act="fn_tab"][data-v="prices"]'); await t.waitText(/No prices yet/);
    await click('[data-act="fn_tab"][data-v="cases"]');
    await t.waitText(/Get started with.*0 of 5 done.*Add your ghusl volunteers/);
    await click('#main .ob-card [data-act="fn_obGo"]');
    await waitDlg(/Add volunteer/);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
    await click('[data-act="fn_tab"][data-v="cases"]');
    await t.shot('empty');
  });

  await t.step('ui: open a case through the intake form (validation first)', async () => {
    await click('#main [data-act="fn_new"]');
    await click('[data-act="fn_newSave"]');
    if ((await page.$$('#dlg .tf.err')).length < 3) throw new Error('intake validation did not flag the empty fields');
    await page.fill('#fn_nName', 'Amina Yusuf');
    await page.fill('#fn_nAge', '71');
    await page.fill('#fn_nNok', 'Omar Yusuf');
    await page.fill('#fn_nPhone', '4085550199');
    await page.selectOption('#fn_nRel', 'released');
    await click('[data-act="fn_newSave"]');
    await t.waitText(/Case file.*Amina Yusuf/);
    caseId = await page.evaluate(() => MH.state.funeral.caseId);
    if (!caseId) throw new Error('no case id after create');
  });

  await t.step('ui: complete the death certificate step with a responsible person (stored with timestamp)', async () => {
    await click('.fn-next [data-act="fn_stepDone"]');
    await waitDlg(/Choose who is responsible/);
    await page.selectOption('#fn_sBy', 'Funeral home');
    await click('#dlg [data-act="fn_stepDone"]');
    await t.waitText(/1 of 7 steps done/);
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const dc = d.fnCaseSteps.find((s) => s.step === 'dc' && s.funeralCase.id === caseId);
    if (!dc || !dc.doneAt || dc.responsible !== 'Funeral home') throw new Error('step not stored: ' + JSON.stringify(dc));
  });

  await t.step('ui: compliance details save, worksheet saves field values, custody handoff recorded', async () => {
    await click('[data-act="fn_ctab"][data-v="comp"]');
    await t.waitText(/California compliance/);
    await click('#main [data-act="fn_comp"]');
    await page.selectOption('#fn_kCor', 'no');
    await page.fill('#fn_kFd', 'Khalid Mansour');
    await click('[data-act="fn_compSave"]');
    if ((await page.$$('#dlg .tf.err')).length < 1) throw new Error('missing license not flagged');
    await page.fill('#fn_kFdl', 'FDR 5678');
    await click('[data-act="fn_compSave"]');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
    await click('[data-act="fn_ctab"][data-v="docs"]');
    await click('#main [data-act="fn_doc"][data-id="vs11"]');
    await waitDlg(/Not an official form/);
    await page.fill('#fn_w_f9', 'Syria');
    await click('[data-act="fn_docSave"]');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
    await click('[data-act="fn_ctab"][data-v="cust"]');
    await click('#main [data-act="fn_cust"]');
    await page.fill('#fn_hFrom', 'Hospital morgue');
    await page.fill('#fn_hTo', 'Masjid ghusl room');
    await click('[data-act="fn_custSave"]');
    if ((await page.$$('#dlg .tf.err')).length < 1) throw new Error('custody without staff was accepted');
    await page.keyboard.press('Escape');
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const c = d.fnCases.find((x) => x.id === caseId);
    if (c.coronerStatus !== 'no' || c.fdLicense !== 'FDR 5678') throw new Error('compliance not stored');
    const doc = d.fnDocuments.find((x) => x.doc === 'vs11');
    if (!doc || !doc.values || doc.values.f9 !== 'Syria') throw new Error('worksheet value not stored: ' + JSON.stringify(doc));
  });

  await t.step('backend: permit is gated by the death certificate; burial by the permit; assigning keeps the done time', async () => {
    const r = must(await t.m('FnCreateCase', { orgId: t.orgId, name: 'Test Deceased', gender: 'm', age: 70, diedAt: new Date(Date.now() - 3600e3).toISOString(), placeType: 'hosp', placeName: 'Test Hospital', releaseStatus: 'released', coordinator: null, nokName: 'Test Son', nokRelation: 'Son', nokPhone: '4085550100' }), 'FnCreateCase');
    const id = r.fnCase_insert.id;
    deny(await t.m('FnPermitDone', { orgId: t.orgId, caseId: id, responsible: 'Funeral home' }), 'permit before death certificate', /death certificate/);
    deny(await t.m('FnBurialDone', { orgId: t.orgId, caseId: id, responsible: 'x' }), 'burial before permit', /permit/);
    must(await t.m('FnStepDone', { orgId: t.orgId, caseId: id, step: 'dc', responsible: 'Funeral home' }), 'FnStepDone');
    must(await t.m('FnStepAssign', { orgId: t.orgId, caseId: id, step: 'dc', responsible: 'Someone else' }), 'FnStepAssign after done');
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const dc = d.fnCaseSteps.find((s) => s.step === 'dc' && s.funeralCase.id === id);
    if (!dc || !dc.doneAt || dc.responsible !== 'Someone else') throw new Error('assigning changed the done time: ' + JSON.stringify(dc));
    must(await t.m('FnPermitDone', { orgId: t.orgId, caseId: id, responsible: 'Funeral home' }), 'FnPermitDone');
    deny(await t.m('FnStepDone', { orgId: t.orgId, caseId: id, step: 'burial', responsible: 'x' }), 'burial through the generic step');
  });


  await t.step('ui: first call wizard validates each step, keeps a draft when closed, then opens the case', async () => {
    await page.evaluate(() => { MH.state.funeral.caseId = null; MH.state.funeral.tab = 'cases'; MH.go('funeral'); });
    await click('#main [data-act="fn_fc"]');
    await waitDlg(/First call.*Caller.*do not ask for a name or number first/i);
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Fix the highlighted fields/);
    if ((await page.$$('#dlg .tf.err')).length < 2) throw new Error('caller step did not flag the empty fields');
    await page.fill('#fn_wCn', 'Sara Karim');
    await page.fill('#fn_wCp', '4085550155');
    await page.fill('#fn_wCr', 'Daughter');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Ask gently/);
    await page.fill('#fn_wName', 'Hassan Karim');
    // close by accident: the draft is kept and offered again
    await page.keyboard.press('Escape');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
    await click('#main [data-act="fn_fc"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/Ask gently/);
    if ((await page.inputValue('#fn_wName')) !== 'Hassan Karim') throw new Error('draft lost the name');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/coroner must be told/);
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/transfer team/);
    await page.fill('#fn_wAddr', 'Room 412, Test Hospital');
    await page.fill('#fn_wLbs', '2000');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Fix the highlighted fields/);
    await page.fill('#fn_wLbs', '180');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Who took the call/);
    await click('#dlg [data-act="wzNext"]');
    if ((await page.$$('#dlg .tf.err')).length < 1) throw new Error('missing call taker not flagged');
    await page.selectOption('#fn_wBy', 'Funeral home');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Sara Karim.*Hassan Karim.*Room 412/);
    await click('#dlg [data-act="wzFinish"]');
    await t.waitText(/Case file.*Hassan Karim/);
    await t.waitText(/From Sara Karim \(Daughter\)/);
    const id = await page.evaluate(() => MH.state.funeral.caseId);
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const fc = d.fnFirstCalls.find((x) => x.funeralCase.id === id);
    if (!fc || fc.callerPhone !== '4085550155' || fc.weightLbs !== 180 || fc.takenBy !== 'Funeral home') throw new Error('first call not stored: ' + JSON.stringify(fc));
    const c = d.fnCases.find((x) => x.id === id);
    if (c.nokName !== 'Sara Karim') throw new Error('caller not stored as next of kin');
    await t.shot('first-call');
  });

  await t.step('ui: case guide leads into the arrangement wizard (price list before choices)', async () => {
    await t.waitText(/Case guide.*Hold the arrangement conference/);
    await click('.fn-guide [data-act="fn_arr"]');
    await waitDlg(/Arrangement conference.*Meeting/);
    if ((await page.inputValue('#fn_waWho')) !== 'Sara Karim') throw new Error('attendees not prefilled with the next of kin');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Price list first/);
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Hand the family the General Price List, then switch it on/);
    await click('#fn_waGpl');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Record what the family decided/);
    await page.selectOption('#fn_waEmb', 'declined');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/announce the janazah/);
    await page.selectOption('#fn_waPay', 'family');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Give it before the contract.*Embalming declined/);
    await click('#dlg [data-act="wzFinish"]');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
    await t.waitText(/Case guide.*Prepare the itemized statement/);
    const id = await page.evaluate(() => MH.state.funeral.caseId);
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const a = d.fnArrangements.find((x) => x.funeralCase.id === id);
    if (!a || a.embalming !== 'declined' || !a.gplGivenAt || a.guideGivenAt || a.payment !== 'family') throw new Error('arrangement not stored: ' + JSON.stringify(a));
  });

  await t.step('ui: repatriation wizard saves the destination and the checklist in one pass', async () => {
    await click('#main [data-act="fn_dest"]');
    await waitDlg(/Where to/);
    await click('#dlg [data-act="fn_seg"][data-v="intl"]');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Receiving side/);
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Enter the country/);
    await page.fill('#fn_wrPlace', 'Jordan');
    await page.fill('#fn_wrCons', 'Embassy of Jordan, consular section');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/when the airline confirms/);
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Switch on what is already done/);
    await click('#fn_wk_consulate');
    await click('#fn_wk_certs');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Jordan.*2 of \d+ done/);
    await click('#dlg [data-act="wzFinish"]');
    await t.waitText(/Repatriation checklist/);
    const id = await page.evaluate(() => MH.state.funeral.caseId);
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const c = { ...d.fnCases.find((x) => x.id === id), ...(d.fnCaseMore.find((x) => x.id === id) || {}) };
    if (c.destKind !== 'intl' || c.destPlace !== 'Jordan') throw new Error('destination not stored: ' + JSON.stringify(c));
    const ck = d.fnChecklistItems.filter((x) => x.funeralCase.id === id && x.doneAt).map((x) => x.item).sort().join(',');
    if (ck !== 'certs,consulate') throw new Error('checklist not stored: ' + ck);
  });

  await t.step('ui: paperwork wizard walks coroner, director, decider, certificate and permit in order', async () => {
    await page.evaluate((id) => { MH.state.funeral.caseId = id; MH.state.funeral.ctab = 'comp'; MH.go('funeral'); }, caseId);
    await click('#main [data-act="fn_paperWz"]');
    await waitDlg(/Death certificate and permit.*Coroner and doctor/);
    await page.selectOption('#fn_wpCorF', 'no');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/VS 9, items 8A/);
    if ((await page.inputValue('#fn_wpFdl')) !== 'FDR 5678') throw new Error('license not prefilled from the case');
    await page.fill('#fn_wpFdl', '');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Fix the highlighted fields/);
    await page.fill('#fn_wpFdl', 'FDR 5678');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/HSC §7100/);
    await page.fill('#fn_wpRn', 'Omar Yusuf');
    await click('#dlg [data-act="wzNext"]');
    if ((await page.$$('#dlg .tf.err')).length < 1) throw new Error('decider without a category was accepted');
    await page.selectOption('#fn_wpRc', '3');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Certificate filed.*Done/);
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/No burial without the permit/);
    await page.selectOption('#fn_wpPmF', 'yes');
    await page.selectOption('#fn_wpPmBy', 'Funeral home');
    await click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Omar Yusuf.*Yes, received/);
    await click('#dlg [data-act="wzFinish"]');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const p = d.fnCaseSteps.find((s) => s.step === 'permit' && s.funeralCase.id === caseId);
    const c = { ...d.fnCases.find((x) => x.id === caseId), ...d.fnCaseMore.find((x) => x.id === caseId) };
    if (!p || !p.doneAt || p.responsible !== 'Funeral home') throw new Error('permit not marked done: ' + JSON.stringify(p));
    if (c.rtcName !== 'Omar Yusuf' || c.rtcCategory !== 3 || c.fdLicense !== 'FDR 5678') throw new Error('paperwork details not stored');
  });

  await t.step('ui: case page shows the workflow card (janazah template) and the sensitive files card', async () => {
    const wf = must(await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Janazah case', description: '', module: 'funeral', entity: 'case', template: 'janazah' }), 'WfCreateWorkflow').wfWorkflow_insert.id;
    must(await t.m('WfAddStatus', { orgId: t.orgId, workflowId: wf, name: 'First call', category: 'todo', position: 0, isStart: true, assignType: 'none', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 }), 'WfAddStatus');
    await page.evaluate((id) => { MH.invalidate('wf.'); MH.state.funeral.caseId = id; MH.state.funeral.ctab = 'over'; MH.go('funeral'); }, caseId);
    await page.waitForSelector('#main .wf-rec [data-act="wfStartFor"]', { state: 'visible', timeout: 20000 });
    await click('[data-act="fn_ctab"][data-v="docs"]');
    await page.waitForSelector('#main .fl-card', { state: 'visible', timeout: 15000 });
    await t.waitText(/never type ID numbers/i);
    const lbl = await page.getAttribute('#main .fl-card', 'aria-label');
    if (lbl !== 'Case files') throw new Error('files card title: ' + lbl);
  });

  await t.step('backend: arrangement, itemized statement, destination checklist and permit return', async () => {
    const id = caseId;
    must(await t.m('FnSaveArrangement', { orgId: t.orgId, caseId: id, heldAt: new Date(Date.now() - 600e3).toISOString(), attendees: 'Omar Yusuf', gplGivenAt: new Date().toISOString(), guideGivenAt: new Date().toISOString(), embalming: 'declined', viewing: 'none', container: 'shroud', payment: 'family', announceOk: true, notes: null, gplGiven: true }), 'FnSaveArrangement');
    deny(await t.m('FnSaveArrangement', { orgId: t.orgId, caseId: id, heldAt: new Date().toISOString(), embalming: 'maybe', viewing: 'none', container: 'shroud', announceOk: true, gplGiven: true }), 'arrangement with a bad embalming value');
    const lines = { lines: [{ code: 'basic', name: 'Basic services', cents: 100000, qty: 1 }, { code: 'cpermit', name: 'County fees', cents: 5000, qty: 2 }] };
    const base = { orgId: t.orgId, caseId: id, lines, status: 'ip', costKafan: 0, costTransport: 0, costPlot: 0, costOpen: 0, costPermit: 10000, costOther: 100000, familyPaid: false };
    deny(await t.m('FnSaveStatement', { ...base, fundCents: 200000 }), 'fund larger than the statement total');
    must(await t.m('FnSaveStatement', { ...base, fundCents: 0 }), 'FnSaveStatement');
    deny(await t.m('FnSetDestination', { orgId: t.orgId, caseId: id, destKind: 'intl', destPlace: null }), 'overseas destination without a country');
    must(await t.m('FnSetDestination', { orgId: t.orgId, caseId: id, destKind: 'intl', destPlace: 'Jordan', repConsulate: null, repAirline: null, repFlight: null, repReceiver: null }), 'FnSetDestination');
    must(await t.m('FnCheckItem', { orgId: t.orgId, caseId: id, listKey: 'rep', item: 'consulate', note: null }), 'FnCheckItem');
    must(await t.m('FnCheckItem', { orgId: t.orgId, caseId: id, listKey: 'rep', item: 'certs', note: null }), 'FnCheckItem certs');
    must(await t.m('FnUncheckItem', { orgId: t.orgId, caseId: id, listKey: 'rep', item: 'certs' }), 'FnUncheckItem');
    deny(await t.m('FnPermitReturned', { orgId: t.orgId, caseId: id, at: new Date().toISOString() }), 'permit return before burial', /burial/);
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const c = { ...d.fnCases.find((x) => x.id === id), ...d.fnCaseMore.find((x) => x.id === id) };
    if (!c.gplGiven || c.costOther !== 100000 || c.costPermit !== 10000 || c.destKind !== 'intl' || c.destPlace !== 'Jordan') throw new Error('case fields not stored: ' + JSON.stringify(c));
    const doc = d.fnDocuments.find((x) => x.doc === 'sgs' && x.funeralCase.id === id);
    if (!doc || !doc.values || doc.values.lines.length !== 2) throw new Error('statement lines not stored');
    const ck = d.fnChecklistItems.filter((x) => x.funeralCase.id === id);
    if (!ck.find((x) => x.item === 'consulate' && x.doneAt) || ck.find((x) => x.item === 'certs' && x.doneAt)) throw new Error('checklist not stored: ' + JSON.stringify(ck));
    await page.evaluate((cid) => { MH.invalidate('funeral.'); MH.state.funeral.caseId = cid; MH.state.funeral.ctab = 'rep'; MH.go('funeral'); }, id);
    await t.waitText(/Repatriation checklist/);
    await t.waitText(/Questions for a scholar/);
    await click('[data-act="fn_ctab"][data-v="comp"]');
    await t.waitText(/Key dates/);
    await t.waitText(/Give the Bureau's Consumer Guide before the contract/);
  });

  await t.step('backend: prices, deeds and vehicle log (manage), trip cancel', async () => {
    must(await t.m('FnSaveGplInfo', { orgId: t.orgId, providerName: 'Test Funeral Services', address: '1 Test St', phone: '4085550100', effectiveDate: '2026-01-01' }), 'FnSaveGplInfo');
    const pi = must(await t.m('FnAddPriceItem', { orgId: t.orgId, code: 'hearse', name: 'Hearse', priceCents: 30000, unit: 'flat', descr: null }), 'FnAddPriceItem');
    must(await t.m('FnUpdatePriceItem', { orgId: t.orgId, id: pi.fnPriceItem_insert.id, code: 'hearse', name: 'Hearse (local)', priceCents: 32500, unit: 'flat', descr: null, active: true }), 'FnUpdatePriceItem');
    deny(await t.m('FnUpdatePriceItem', { orgId: t.otherOrgId, id: pi.fnPriceItem_insert.id, code: 'hearse', name: 'X', priceCents: 1, unit: 'flat', descr: null, active: true }), 'cross-org price update', /not found/);
    const sec = must(await t.m('FnAddSection', { orgId: t.orgId, code: 'Z', cemetery: 'Test Cemetery', address: null, plotCount: 4 }), 'FnAddSection').fnSection_insert.id;
    deny(await t.m('FnIssueDeed', { orgId: t.orgId, sectionId: sec, number: 9, deedNo: 'Z-9', ownerName: 'Nobody', issuedAt: '2026-01-02' }), 'deed for a plot outside the section', /not found/);
    must(await t.m('FnIssueDeed', { orgId: t.orgId, sectionId: sec, number: 2, deedNo: 'Z-2-1', ownerName: 'First Owner', ownerPhone: null, issuedAt: '2026-01-02', note: null }), 'FnIssueDeed');
    deny(await t.m('FnIssueDeed', { orgId: t.orgId, sectionId: sec, number: 2, deedNo: 'Z-2-X', ownerName: 'Second', issuedAt: '2026-01-02' }), 'second active deed', /active deed/);
    let d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const deed = d.fnPlotDeeds.find((x) => x.deedNo === 'Z-2-1');
    deny(await t.m('FnTransferDeed', { orgId: t.otherOrgId, deedId: deed.id, deedNo: 'Z-2-2', ownerName: 'Thief', issuedAt: '2026-02-01', spouseConsent: 'na' }), 'cross-org deed transfer', /not active/);
    must(await t.m('FnTransferDeed', { orgId: t.orgId, deedId: deed.id, deedNo: 'Z-2-2', ownerName: 'New Owner', ownerPhone: null, issuedAt: '2026-02-01', spouseConsent: 'yes', note: null }), 'FnTransferDeed');
    const veh = must(await t.m('FnAddVehicle', { orgId: t.orgId, name: 'Test hearse', kind: 'hearse', plate: 'TEST1', capacity: 1, miles: 1000, serviceDue: null }), 'FnAddVehicle').fnVehicle_insert.id;
    must(await t.m('FnLogVehicle', { orgId: t.orgId, vehicleId: veh, kind: 'inspect', at: new Date().toISOString(), miles: 1010, passed: false, failed: 'brakes', costCents: 0, staffName: 'Tester', note: null, vehicleMiles: 1010, serviceDue: null, inMaintenance: true }), 'FnLogVehicle');
    d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const ds = d.fnPlotDeeds.filter((x) => x.section.id === sec && x.number === 2);
    if (!ds.find((x) => x.deedNo === 'Z-2-1' && x.status === 'transferred') || !ds.find((x) => x.deedNo === 'Z-2-2' && x.status === 'active' && x.prevDeedNo === 'Z-2-1')) throw new Error('deed transfer not stored: ' + JSON.stringify(ds));
    const v = d.fnVehicles.find((x) => x.id === veh);
    if (!v.inMaintenance || v.miles !== 1010) throw new Error('vehicle not updated by the log: ' + JSON.stringify(v));
    if (!d.fnVehicleLogs.find((x) => x.vehicle.id === veh && !x.passed && x.failed === 'brakes')) throw new Error('vehicle log missing');
    if (!d.fnPriceItems.find((x) => x.name === 'Hearse (local)' && x.priceCents === 32500)) throw new Error('price update missing');
    deny(await t.m('FnCreateTrip', { orgId: t.orgId, caseId, kind: 'first', vehicleId: veh, driverId: '00000000-0000-0000-0000-000000000000', fromPlace: 'A', toPlace: 'B', startsAt: new Date().toISOString(), durationMin: 60 }), 'trip with a vehicle out of service', /not available/);
  });

  await t.step('backend: cross-organization access is denied (guessed id)', async () => {
    deny(await t.m('FnSetRelease', { orgId: t.otherOrgId, caseId, releaseStatus: 'pending' }), 'cross-org update', /not found/);
    deny(await t.m('FnAddContact', { orgId: t.otherOrgId, caseId, name: 'X', phone: '4085550100' }), 'cross-org contact', /not found/);
    deny(await t.m('FnCheckItem', { orgId: t.otherOrgId, caseId, listKey: 'rep', item: 'certs', note: null }), 'cross-org checklist', /not found/);
    deny(await t.m('FnSaveStatement', { orgId: t.otherOrgId, caseId, lines: { lines: [] }, status: 'ip', costKafan: 0, costTransport: 0, costPlot: 0, costOpen: 0, costPermit: 0, costOther: 0, fundCents: 0, familyPaid: false }), 'cross-org statement', /not found/);
    const d = must(await t.q('FnWorkspace', { orgId: t.otherOrgId }), 'FnWorkspace other');
    if (d.fnCases.length) throw new Error('other org sees cases');
  });

  await t.step('ui: sample data fills a demo organization (cases, dispatch, plots, fund)', async () => {
    must(await t.m('FnSeedDemo', { orgId: t.orgId }), 'FnSeedDemo');
    await page.evaluate(() => { MH.invalidate('funeral.'); MH.state.funeral.caseId = null; MH.state.funeral.tab = 'cases'; MH.go('funeral'); });
    await t.waitText(/Abdullah Mahmoud \(sample\)/);
    await click('[data-act="fn_tab"][data-v="dispatch"]'); await t.waitText(/Hearse 1/);
    await click('[data-act="fn_tab"][data-v="plots"]'); await t.waitText(/Al-Rahma Muslim Cemetery \(sample\)/);
    await click('[data-act="fn_tab"][data-v="fund"]'); await t.waitText(/Jumu'ah collection/);
    await click('[data-act="fn_tab"][data-v="rules"]'); await t.waitText(/Register the death within 8 days/);
    await click('[data-act="fn_tab"][data-v="prices"]'); await t.waitText(/Basic services of funeral director and staff/);
    await click('#main [data-act="fn_gpl"]'); await waitDlg(/General Price List.*You may choose only the items you desire/);
    await page.keyboard.press('Escape');
    await click('[data-act="fn_tab"][data-v="dispatch"]'); await t.waitText(/Failed check/);
    await click('[data-act="fn_tab"][data-v="dir"]'); await t.waitText(/Find nearest/, 20000);
    await t.shot('seeded');
  });

  await t.step('ui: cemetery trip cannot depart until the permit is confirmed on board', async () => {
    const d = must(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace');
    const trip = d.fnTrips.find((x) => x.kind === 'cem');
    deny(await t.m('FnTripDepart', { orgId: t.orgId, tripId: trip.id, caseId: trip.funeralCase.id }), 'departure without permit', /permit/);
    must(await t.m('FnTripPermit', { orgId: t.orgId, tripId: trip.id, caseId: trip.funeralCase.id }), 'FnTripPermit');
    must(await t.m('FnTripDepart', { orgId: t.orgId, tripId: trip.id, caseId: trip.funeralCase.id }), 'FnTripDepart');
    must(await t.m('FnTripHandoff', { orgId: t.orgId, tripId: trip.id, caseId: trip.funeralCase.id, status: 'picked', fromParty: 'Masjid main hall', toParty: 'Khalid Mansour, Hearse 1', staffName: 'Khalid Mansour', note: null }), 'FnTripHandoff');
    const van = d.fnVehicles.find((x) => x.name === 'First-call van'), drv = d.fnStaffs.find((x) => x.name === 'Yusuf Ibrahim');
    const nt = must(await t.m('FnCreateTrip', { orgId: t.orgId, caseId: trip.funeralCase.id, kind: 'first', vehicleId: van.id, driverId: drv.id, fromPlace: 'Home', toPlace: 'Masjid', startsAt: new Date(Date.now() + 86400e3).toISOString(), durationMin: 60 }), 'FnCreateTrip').fnTrip_insert.id;
    deny(await t.m('FnCancelTrip', { orgId: t.otherOrgId, tripId: nt }), 'cross-org trip cancel', /cancelled/);
    must(await t.m('FnCancelTrip', { orgId: t.orgId, tripId: nt }), 'FnCancelTrip');
    deny(await t.m('FnCancelTrip', { orgId: t.orgId, tripId: trip.id }), 'cancel a trip that already left', /cancelled/);
  });

  await t.step('ui: record a janazah announcement (saved, not sent)', async () => {
    await page.evaluate((id) => { MH.invalidate('funeral.'); MH.state.funeral.caseId = id; MH.state.funeral.ctab = 'over'; MH.go('funeral'); }, caseId);
    await t.waitText(/Amina Yusuf/);
    await click('.fn-hero [data-act="fn_jan"]');
    await page.fill('#fn_jTime', '13:30');
    await click('[data-act="fn_jPr"][data-v="dhuhr"]');
    await click('[data-act="fn_janSave"]');
    await waitDlg(/Messaging is not connected yet/);
    await click('[data-act="fn_send"]');
    await page.waitForSelector('#dlg.on', { state: 'hidden', timeout: 15000 });
  });

  await t.step('backend: view user reads only announcements and cannot write', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const a = must(await t.q('FnAnnouncements', { orgId: t.orgId }), 'FnAnnouncements as viewer');
    if (!a.fnAnnouncements.some((x) => x.deceasedName === 'Amina Yusuf')) throw new Error('announcement missing for viewer');
    deny(await t.q('FnWorkspace', { orgId: t.orgId }), 'FnWorkspace as viewer', /Edit access/);
    deny(await t.m('FnCreateCase', { orgId: t.orgId, name: 'X', gender: 'm', diedAt: new Date().toISOString(), placeType: 'home', releaseStatus: 'pending', nokName: 'Y', nokPhone: '4085550100' }), 'FnCreateCase as viewer', /Edit access/);
    deny(await t.m('FnSetRelease', { orgId: t.orgId, caseId, releaseStatus: 'pending' }), 'FnSetRelease as viewer', /Edit access/);
    deny(await t.m('FnAddPriceItem', { orgId: t.orgId, code: 'basic', name: 'X', priceCents: 1, unit: 'flat', descr: null }), 'FnAddPriceItem as viewer', /Manage access/);
    deny(await t.m('FnCheckItem', { orgId: t.orgId, caseId, listKey: 'rep', item: 'certs', note: null }), 'FnCheckItem as viewer', /Edit access/);
    await t.go('funeral');
    await t.waitText(/Janazah announcements.*Amina Yusuf/);
    const main = await t.text();
    if (/Omar Yusuf|4085550199|Case file/.test(main)) throw new Error('view user sees case details');
    await t.shot('viewer');
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
  });
};
