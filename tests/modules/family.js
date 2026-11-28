/* Family Services module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [fm-test] pointer click blocked on', sel); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 300)); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const act = async (a, data = {}) => { await page.evaluate(([x, d]) => { const b = document.createElement('button'); b.dataset.act = x; for (const k in d) b.dataset[k] = d[k]; document.body.appendChild(b); b.click(); b.remove(); }, [a, data]); await page.waitForTimeout(300); };
  const refresh = async () => { await page.evaluate(() => { MH.invalidate('family.'); MH.render(); }); await page.waitForTimeout(500); };
  const cases = async (orgId) => { const r = await t.q('FmCases', orgId ? { orgId } : {}); if (!r.ok) throw new Error('FmCases: ' + r.error); return r.data; };
  const expectDenied = async (p, re, what) => { const r = await p; if (r.ok) throw new Error(what + ' was allowed'); if (re && !re.test(r.error)) throw new Error(what + ' failed with an unexpected message: ' + r.error); };
  const pad = (n) => String(n).padStart(2, '0');
  const day = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  let marId, divId;

  await step('switch the module on and see the empty state', async () => {
    const r = await t.m('SetModuleEnabled', { orgId: t.orgId, module: 'family', enabled: true });
    if (!r.ok) throw new Error('SetModuleEnabled: ' + r.error);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await t.go('family');
    await t.waitText(/No marriage files yet/);
    await act('fm_tab', { v: 'divorce' });
    await t.waitText(/religious divorce is not a civil divorce.*No divorce files yet/);
    await act('fm_tab', { v: 'marriage' });
    await t.shot('empty');
  });

  await step('open a marriage file (validation, then save)', async () => {
    await click('.page-head [data-act="fm_new"]');
    await click('[data-act="fm_newok"]');
    await waitDlg(/Enter a full name/);
    await page.fill('#fm_f_a', 'Bilal Rahim');
    await page.fill('#fm_f_b', 'Sara Haddad');
    await page.fill('#fm_f_aPh', '123');
    await click('[data-act="fm_newok"]');
    await waitDlg(/at least 10 digits/);
    await page.fill('#fm_f_aPh', '(408) 555-0170');
    await click('[data-act="fm_newok"]');
    await waitDlg(/Confirm both are 18 or older/);
    await click('[data-act="fm_ftog"][data-g="adults"]');
    await click('[data-act="fm_newok"]');
    await dlgClosed();
    await t.waitText(/Bilal Rahim & Sara Haddad.*Safety screening not recorded yet/);
    marId = (await cases()).fmCases.find((c) => c.partyA === 'Bilal Rahim').id;
  });

  await step('safety screening records only that it happened', async () => {
    await click('[data-act="fm_screen"]');
    await click('[data-act="fm_screenok"]');
    await waitDlg(/Answer all three questions/);
    for (const q of ['q1', 'q2', 'q3']) await click(`[data-act="fm_fseg"][data-g="${q}"][data-k="no"]`);
    await click('[data-act="fm_ftog"][data-g="sep"]');
    await click('[data-act="fm_screenok"]');
    await dlgClosed();
    await t.waitText(/County license not recorded yet/);
    const c = (await cases()).fmCases.find((x) => x.id === marId);
    if (!c.screenedAt || c.mediationPaused) throw new Error('screening not recorded correctly: ' + JSON.stringify(c));
  });

  await step('county license: validation, return-deadline countdown, returned, certificate', async () => {
    await click('[data-act="fm_lic"]');
    await click('[data-act="fm_licok"]');
    await waitDlg(/Choose public or confidential/);
    await click('[data-act="fm_fseg"][data-g="lt"][data-k="public"]');
    await page.fill('#fm_f_lc', 'Santa Clara');
    await page.fill('#fm_f_li', day(-5));
    await page.fill('#fm_f_cer', day(-8));
    await click('[data-act="fm_licok"]');
    await waitDlg(/cannot be before the license was issued/);
    await page.fill('#fm_f_cer', day(-2));
    await page.fill('#fm_f_off', 'Imam Ahmad Karim');
    await click('[data-act="fm_licok"]');
    await dlgClosed();
    await t.waitText(/Return the license by .*8 days left/);
    await t.shot('marriage-file');
    await click('[data-act="fm_ret"]');
    await click('[data-act="fm_retok"]');
    await dlgClosed();
    await t.waitText(/Record the certificate/);
    await click('[data-act="fm_cert"]');
    await page.waitForSelector('#fm_f_cno');
    if (!/^NK-\d{4}-001$/.test(await page.inputValue('#fm_f_cno'))) throw new Error('certificate number not suggested');
    await click('[data-act="fm_certok"]');
    await dlgClosed();
    await t.waitText(/Complete.*NK-\d{4}-001/);
  });

  await step('edit the couple, wali, witnesses and mahr', async () => {
    await click('[data-act="fm_parties"]');
    await page.fill('#fm_f_a', 'Bilal A. Rahim');
    await click('[data-act="fm_partiesok"]');
    await dlgClosed();
    await t.waitText(/Bilal A\. Rahim & Sara Haddad/);
    await click('[data-act="fm_wali"]');
    await page.fill('#fm_f_wn', 'Yusuf Haddad');
    await page.fill('#fm_f_wr', 'Father');
    await page.fill('#fm_f_w1', 'Omar Saleh');
    await page.fill('#fm_f_w2', 'Hamza Ali');
    await click('[data-act="fm_waliok"]');
    await dlgClosed();
    await t.waitText(/Yusuf Haddad · Father.*Omar Saleh & Hamza Ali/);
    await click('[data-act="fm_mahr"]');
    await page.fill('#fm_f_mpt', 'A gold set and a copy of the Quran');
    await page.fill('#fm_f_mdc', '5000');
    await click('[data-act="fm_mahrok"]');
    await dlgClosed();
    await t.waitText(/A gold set and a copy of the Quran.*\$5,000/);
    await click('[data-act="fm_back"]');
  });

  await step('divorce file: a safety concern pauses reconciliation and shows the hotline', async () => {
    const r = await t.m('FmCreateDivorce', { openedOn: day(0), partyA: 'Khalid Mansour', partyB: 'Huda Nasser', divType: 'talaq', initiatedBy: 'husband', iddahRule: 'cycles3' });
    if (!r.ok) throw new Error('FmCreateDivorce: ' + r.error);
    divId = r.data.fmCase_insert.id;
    const p = await t.m('FmPauseForSafety', { caseId: divId });
    if (!p.ok) throw new Error('FmPauseForSafety: ' + p.error);
    await expectDenied(t.m('FmSaveArbitration', { caseId: divId, hakamA: 'A', hakamB: 'B' }), /paused for safety/, 'arbitration on a paused case');
    await expectDenied(t.m('FmAddMediationSession', { caseId: divId, kind: 'reconcile', at: new Date().toISOString(), status: 'scheduled' }), /paused for safety/, 'a reconciliation meeting on a paused case');
    const s = await t.m('FmAddSession', { caseId: divId, kind: 'counsel', at: new Date().toISOString(), status: 'scheduled', withWhom: 'Imam' });
    if (!s.ok) throw new Error('counseling appointment refused: ' + s.error);
    await refresh();
    await act('fm_tab', { v: 'divorce' });
    await click(`[data-act="fm_open"][data-id="${divId}"]`);
    await t.waitText(/Mediation paused for safety.*1-800-799-7233.*88788/);
    if (await page.$('[data-act="fm_arb"]')) throw new Error('arbitration can still be edited while paused');
    await t.shot('divorce-paused');
  });

  await step('religious divorce certificate follows the civil-divorce policy', async () => {
    await expectDenied(t.m('FmIssueDivorceCert', { caseId: divId, divType: 'talaq', civilPolicy: 'before', certNumber: 'TD-1', certIssuedOn: day(0) }), /date the divorce took effect/, 'a certificate before the divorce date');
    const i = await t.m('FmSaveIddah', { caseId: divId, decisionOn: day(0), iddahRule: 'months3', iddahStart: day(0), iddahEnd: null });
    if (!i.ok) throw new Error('FmSaveIddah: ' + i.error);
    await expectDenied(t.m('FmIssueDivorceCert', { caseId: divId, divType: 'talaq', civilPolicy: 'before', certNumber: 'TD-1', certIssuedOn: day(0) }), /civil divorce judgment first/, 'a certificate without a civil judgment');
    await expectDenied(t.m('FmIssueDivorceCert', { caseId: divId, divType: 'talaq', civilPolicy: 'record', certNumber: 'TD-1', certIssuedOn: day(0) }), /civil divorce judgment first/, 'a certificate claiming a record-only policy');
    await expectDenied(t.m('FmIssueDivorceCert', { caseId: divId, divType: 'khul', civilPolicy: 'before', certNumber: 'TD-1', certIssuedOn: day(0) }), null, 'a certificate with the wrong divorce type');
    await expectDenied(t.m('FmSaveCivil', { caseId: divId, civilStatus: 'judgment', civilCopySeen: true }), null, 'a judgment without its date');
    const c = await t.m('FmSaveCivil', { caseId: divId, civilStatus: 'judgment', civilCounty: 'Santa Clara', civilJudgmentOn: day(-1), civilCopySeen: true });
    if (!c.ok) throw new Error('FmSaveCivil: ' + c.error);
    const ok = await t.m('FmIssueDivorceCert', { caseId: divId, divType: 'talaq', civilPolicy: 'before', certNumber: 'TD-2026-001', certIssuedOn: day(0) });
    if (!ok.ok) throw new Error('certificate refused after the civil judgment: ' + ok.error);
    await refresh();
    await t.waitText(/TD-2026-001.*religious only/);
  });

  await step('a manager lifts the safety pause, then the arbitration panel can be saved', async () => {
    await click('[data-act="fm_lift"]');
    await t.waitText(/Arbiter from the husband/);
    await click('[data-act="fm_arb"]');
    await page.fill('#fm_f_ha', 'Mansour Khalid');
    await page.fill('#fm_f_hb', 'Nasser Ali');
    await click('[data-act="fm_arbok"]');
    await dlgClosed();
    await t.waitText(/Mansour Khalid.*Nasser Ali/);
  });

  await step('confidential notes: manage only, audited unlock, never in the case list', async () => {
    const n = await t.m('FmAddConfidentialNote', { caseId: divId, body: 'Private detail for the imam only' });
    if (!n.ok) throw new Error('FmAddConfidentialNote: ' + n.error);
    const d = await cases();
    if (d.fmNotes.some((x) => /Private detail/.test(x.body))) throw new Error('confidential note leaked into FmCases');
    await t.m('FmLockNotes', { caseId: divId });
    await expectDenied(t.q('FmConfidentialNotes', { caseId: divId }), /Open the confidential notes again/, 'reading confidential notes without unlocking');
    await refresh();
    await click('[data-act="fm_unlock"]');
    await t.waitText(/Private detail for the imam only/);
    const log = await t.q('AuditLog', { limit: 50 });
    if (!log.ok || !log.data.auditEvents.some((e) => e.action === 'note.confidentialOpen')) throw new Error('unlock not audited');
    if (log.data.auditEvents.some((e) => /Khalid|Huda|Bilal|Private/.test(e.summary || ''))) throw new Error('audit summaries contain names or note text');
    await click('[data-act="fm_lock"]');
    await t.shot('divorce-file');
  });

  await step('settings: a manager changes the civil-divorce policy', async () => {
    await click('[data-act="fm_back"]');
    await act('fm_tab', { v: 'guide' });
    await t.waitText(/National Domestic Violence Hotline.*§310/);
    await click('[data-act="fm_cfg"]');
    await page.selectOption('#fm_f_civ', 'record');
    await page.fill('#fm_f_res', 'Next Door Solutions, (408) 279-2962');
    await click('[data-act="fm_cfgok"]');
    await dlgClosed();
    await t.waitText(/recorded but does not block the certificate/);
    const i = await t.q('FmInfo', {});
    if (!i.ok || i.data.fmConfig.civilPolicy !== 'record') throw new Error('settings not saved');
    await expectDenied(t.m('FmSaveConfig', { civilPolicy: 'maybe', khulMode: 'refer', faskhMode: 'refer', iddahTalaq: 'cycles3', iddahKhul: 'cycles3', iddahFaskh: 'cycles3', monthsCount: 'hijri', witnessRule: 'twoMen', waliRule: 'required', requireLicense: true }), null, 'an invalid policy value');
  });

  await step('view-only member sees policies and resources, but no case data', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const info = await t.q('FmInfo', { orgId: t.orgId });
    if (!info.ok) throw new Error('viewer could not read policies: ' + info.error);
    await expectDenied(t.q('FmCases', { orgId: t.orgId }), /Edit access/, 'viewer reading case files');
    await expectDenied(t.q('FmConfidentialNotes', { orgId: t.orgId, caseId: divId }), null, 'viewer reading confidential notes');
    await expectDenied(t.m('FmCreateMarriage', { orgId: t.orgId, openedOn: day(0), partyA: 'Should Fail', partyB: 'Should Fail', bothAdults: true }), null, 'viewer opening a file');
    await expectDenied(t.m('FmSetCheck', { orgId: t.orgId, caseId: marId, item: 'ids', status: 'received' }), null, 'viewer changing a checklist');
    await t.go('family');
    await t.waitText(/Case files are private.*1-800-799-7233/);
    if (/Bilal|Khalid/.test(await t.text())) throw new Error('viewer sees case names');
    await page.fill('#gq', 'Bilal');
    await page.waitForTimeout(500);
    const hits = await page.$$eval('#gres .sr', (els) => els.map((e) => e.textContent).join(' | '));
    if (/Bilal/.test(hits)) throw new Error('global search shows a case to a view user: ' + hits);
    await page.fill('#gq', '');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    await expectDenied(t.m('FmSaveLicense', { orgId: t.otherOrgId, caseId: marId, licenseType: 'public', licenseCounty: 'Santa Clara' }), /not found/, 'editing a license through another organization');
    await expectDenied(t.m('FmUnlockNotes', { orgId: t.otherOrgId, caseId: divId }), /not found/, 'unlocking notes through another organization');
    await expectDenied(t.q('FmConfidentialNotes', { orgId: t.otherOrgId, caseId: divId }), null, 'reading notes through another organization');
    await expectDenied(t.m('FmDeleteCase', { orgId: t.otherOrgId, caseId: divId }), /not found/, 'deleting a case through another organization');
    const still = await cases(t.orgId);
    if (!still.fmCases.some((c) => c.id === divId)) throw new Error('case vanished after a cross-organization delete attempt');
  });

  await step('a manager deletes a file with its appointments and notes', async () => {
    const r = await t.m('FmDeleteCase', { orgId: t.orgId, caseId: divId });
    if (!r.ok) throw new Error('FmDeleteCase: ' + r.error);
    const d = await cases(t.orgId);
    if (d.fmCases.some((c) => c.id === divId) || d.fmSessions.some((s) => s.fmCase.id === divId)) throw new Error('case or its rows remain');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('FmSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await cases(t.otherOrgId);
    if (d.fmCases.length < 3 || !d.fmDivorces.length || !d.fmMarriages.some((m) => m.licenseType === 'public')) throw new Error('seed data missing');
  });
};
