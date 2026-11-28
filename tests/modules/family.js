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
  const openCase = async () => { await t.go('family'); const t0 = Date.now();
    while (!(await page.$('#main .wf-rec'))) { if (Date.now() - t0 > 20000) throw new Error('the case did not open with its workflow card'); await act('fm_open', { id: marId }); await page.waitForTimeout(700); } };

  const next = () => click('#dlg [data-act="wzNext"]');
  const seg = (g, k) => click(`#dlg [data-act="fm_wseg"][data-g="${g}"][data-k="${k}"]`);
  const tog = (g) => click(`#dlg [data-act="fm_wtog"][data-g="${g}"]`);
  const screen = async (answers) => { for (const [q, a] of Object.entries(answers)) await seg(q, a); await tog('sep'); };

  await step('switch the module on and see the empty state with the Get started checklist', async () => {
    const r = await t.m('SetModuleEnabled', { orgId: t.orgId, module: 'family', enabled: true });
    if (!r.ok) throw new Error('SetModuleEnabled: ' + r.error);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await t.go('family');
    await t.waitText(/Get started with Family Services.*Review this masjid.s choices with your imam.*Open the first file.*No marriage files yet/);
    await act('fm_tab', { v: 'divorce' });
    await t.waitText(/religious divorce is not a civil divorce.*No divorce files yet/);
    await act('fm_tab', { v: 'marriage' });
    await t.shot('empty');
  });

  await step('marriage wizard: safety first, validation, resume a closed draft, review, open the file', async () => {
    await click('.page-head [data-act="fm_new"]');
    await waitDlg(/Safety first.*Are you afraid/);
    await next();
    await waitDlg(/Answer all three questions/);
    await screen({ q1: 'no', q2: 'no', q3: 'no' });
    await next();
    await waitDlg(/Groom.*Bride/);
    await next();
    await waitDlg(/Enter a full name/);
    await page.fill('#fm_w_a', 'Bilal Rahim');
    await page.fill('#fm_w_b', 'Sara Haddad');
    await page.fill('#fm_w_aPh', '123');
    await next();
    await waitDlg(/at least 10 digits/);
    await page.fill('#fm_w_aPh', '(408) 555-0170');
    await next();
    await waitDlg(/Confirm both are 18 or older/);
    await tog('adults');
    await click('#dlg [data-act="closeDlg"]');
    await dlgClosed();
    await click('.page-head [data-act="fm_new"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await page.waitForSelector('#fm_w_a');
    if (await page.inputValue('#fm_w_a') !== 'Bilal Rahim') throw new Error('draft not resumed');
    await next();
    await waitDlg(/Wali and witnesses/);
    await page.fill('#fm_w_wn', 'Yusuf Haddad');
    await page.fill('#fm_w_wr', 'Father');
    await page.fill('#fm_w_w1', 'Omar Saleh');
    await page.fill('#fm_w_w2', 'Hamza Ali');
    await next();
    await waitDlg(/Prompt mahr/);
    await page.fill('#fm_w_mpt', 'A gold set and a copy of the Quran');
    await page.fill('#fm_w_mdc', '5000');
    await next();
    await waitDlg(/Course or program/);
    await next();
    await waitDlg(/County marriage license/);
    await seg('lic', 'have');
    await next();
    await waitDlg(/Choose public or confidential/);
    await seg('lt', 'public');
    await page.fill('#fm_w_lc', 'Santa Clara');
    await page.fill('#fm_w_li', day(-5));
    await page.fill('#fm_w_cer', day(-8));
    await next();
    await waitDlg(/cannot be before the license was issued/);
    await page.fill('#fm_w_cer', day(-2));
    await page.fill('#fm_w_off', 'Imam Ahmad Karim');
    await next();
    await waitDlg(/Check your answers.*Done privately.*Bilal Rahim.*Yusuf Haddad · Father.*Omar Saleh & Hamza Ali.*\$5,000.*Public · Santa Clara County/);
    await click('#dlg .wz-rev [data-act="wzGo"][data-i="3"]');
    await waitDlg(/Prompt mahr/);
    if (await page.inputValue('#fm_w_mdc') !== '5000') throw new Error('Change lost the mahr');
    await next(); await next(); await next();
    await waitDlg(/Check your answers/);
    await t.shot('marriage-wizard-review');
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Bilal Rahim & Sara Haddad.*Return the license by .*8 days left/);
    const d = await cases();
    const c = d.fmCases.find((x) => x.partyA === 'Bilal Rahim');
    marId = c.id;
    const m = d.fmMarriages.find((x) => x.fmCase.id === marId);
    if (!c.screenedAt || c.mediationPaused) throw new Error('screening not recorded correctly: ' + JSON.stringify(c));
    if (!m.bothAdults || m.waliName !== 'Yusuf Haddad' || m.mahrDeferredCents !== 500000 || m.licenseType !== 'public' || m.licenseCounty !== 'Santa Clara') throw new Error('wizard values not saved: ' + JSON.stringify(m));
    await t.shot('marriage-file');
  });

  await step('finish-the-nikah wizard: ceremony, license return and certificate in one save', async () => {
    await click('[data-act="fm_wzDone"]');
    await waitDlg(/After the ceremony.*Ceremony date/);
    await page.fill('#fm_w_cer', day(3));
    await next();
    await waitDlg(/Pick the day the ceremony took place/);
    await page.fill('#fm_w_cer', day(-2));
    await next();
    await waitDlg(/License return.*county recorder/);
    await seg('ret', 'yes');
    await next();
    await waitDlg(/Islamic marriage certificate/);
    if (!/^NK-\d{4}-001$/.test(await page.inputValue('#fm_w_cno'))) throw new Error('certificate number not suggested');
    await next();
    await waitDlg(/Check your answers.*NK-\d{4}-001/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Complete.*NK-\d{4}-001/);
    if (await page.$('[data-act="fm_wzDone"]')) throw new Error('finish button still offered on a complete file');
    const m = (await cases()).fmMarriages.find((x) => x.fmCase.id === marId);
    if (!m.licenseReturnedOn || !m.certNumber) throw new Error('nikah completion not saved: ' + JSON.stringify(m));
  });

  await step('edit the couple and update every document at once', async () => {
    await click('[data-act="fm_parties"]');
    await page.fill('#fm_f_a', 'Bilal A. Rahim');
    await click('[data-act="fm_partiesok"]');
    await dlgClosed();
    await t.waitText(/Bilal A\. Rahim & Sara Haddad/);
    await t.waitText(/0 of 6 done/);
    await click('[data-act="fm_docs"]');
    await waitDlg(/Set each item, then save once/);
    await click('#dlg [data-act="fm_fseg"][data-g="prior"][data-k="na"]');
    await click('#dlg [data-act="fm_docsAll"]');
    await click('#dlg [data-act="fm_docsok"]');
    await dlgClosed();
    await t.waitText(/6 of 6 done/);
    const d = await cases();
    const ck = d.fmChecks.filter((x) => x.fmCase.id === marId);
    if (ck.length !== 6 || ck.find((x) => x.item === 'prior').status !== 'na') throw new Error('bulk documents not saved: ' + JSON.stringify(ck));
    await click('[data-act="fm_back"]');
  });

  await step('divorce wizard: a safety concern opens the file paused and shows the hotline', async () => {
    await act('fm_tab', { v: 'divorce' });
    await click('.page-head [data-act="fm_new"]');
    await waitDlg(/Safety first/);
    await screen({ q1: 'yes', q2: 'no', q3: 'no' });
    await next();
    await waitDlg(/Husband.*Wife/);
    await page.fill('#fm_w_a', 'Khalid Mansour');
    await page.fill('#fm_w_b', 'Huda Nasser');
    await next();
    await waitDlg(/Divorce details/);
    await page.selectOption('#fm_w_type', 'khul');
    await waitDlg(/refers this type of case.*compensation agreed/);
    await page.selectOption('#fm_w_type', 'talaq');
    await waitDlg(/Which talaq/);
    await next();
    await waitDlg(/Court case.*Court papers stay out/);
    await page.selectOption('#fm_w_cs', 'judgment');
    await page.waitForSelector('#fm_w_cj');
    await next();
    await waitDlg(/Enter the date of the judgment/);
    await page.selectOption('#fm_w_cs', 'filed');
    await page.waitForFunction(() => !document.getElementById('fm_w_cj'));
    await next();
    await waitDlg(/Check your answers.*safety concern was noted.*Concern noted/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Khalid Mansour & Huda Nasser.*Mediation paused for safety.*1-800-799-7233.*88788/);
    const c = (await cases()).fmCases.find((x) => x.partyA === 'Khalid Mansour');
    divId = c.id;
    if (!c.mediationPaused || !c.screenedAt) throw new Error('risk did not pause the file: ' + JSON.stringify(c));
    await expectDenied(t.m('FmSaveArbitration', { caseId: divId, hakamA: 'A', hakamB: 'B' }), /paused for safety/, 'arbitration on a paused case');
    await expectDenied(t.m('FmAddMediationSession', { caseId: divId, kind: 'reconcile', at: new Date().toISOString(), status: 'scheduled' }), /paused for safety/, 'a reconciliation meeting on a paused case');
    const s = await t.m('FmAddSession', { caseId: divId, kind: 'counsel', at: new Date().toISOString(), status: 'scheduled', withWhom: 'Imam' });
    if (!s.ok) throw new Error('counseling appointment refused: ' + s.error);
    if (await page.$('[data-act="fm_arb"]')) throw new Error('arbitration can still be edited while paused');
    await t.shot('divorce-paused');
  });

  await step('mediation stays locked until the safety screening is recorded', async () => {
    const r = await t.m('FmOpenDivorce', { openedOn: day(0), partyA: 'Test Husband', partyB: 'Test Wife', divType: 'talaq', initiatedBy: 'husband', talaqNumber: 0, iddahRule: 'cycles3', civilStatus: 'unknown', civilCopySeen: false });
    if (!r.ok) throw new Error('FmOpenDivorce: ' + r.error);
    const id = r.data.fmCase_insert.id;
    await expectDenied(t.m('FmAddMediationSession', { caseId: id, kind: 'reconcile', at: new Date().toISOString(), status: 'scheduled' }), /safety screening/, 'a reconciliation meeting before screening');
    await expectDenied(t.m('FmSaveArbitration', { caseId: id, hakamA: 'A', hakamB: 'B' }), /safety screening/, 'an arbitration panel before screening');
    await expectDenied(t.m('FmOpenMarriage', { openedOn: day(0), partyA: 'X Y', partyB: 'Z W', bothAdults: true, licenseType: 'public' }), null, 'a license type without its county');
    const del = await t.m('FmDeleteCase', { caseId: id });
    if (!del.ok) throw new Error('cleanup: ' + del.error);
  });

  await step('files and workflow cards on the case page', async () => {
    await t.waitText(/Scans and signed copies.*Never upload court papers/);
    if (!(await page.$('.fl-card'))) throw new Error('files card missing');
    if (/Start workflow/.test(await t.text())) throw new Error('workflow card shown with no workflow');
    const w = await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Nikah file', description: '', module: 'family', entity: '', template: 'nikah' });
    if (!w.ok) throw new Error('WfCreateWorkflow: ' + w.error);
    const wid = w.data.wfWorkflow_insert.id;
    const st = await t.m('WfAddStatus', { orgId: t.orgId, workflowId: wid, name: 'Requested', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!st.ok) throw new Error('WfAddStatus: ' + st.error);
    await page.evaluate(() => { MH.invalidate('wf.'); MH.render(); });
    await t.waitText(/Workflow.*Start workflow/);
    await t.shot('divorce-cards');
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

  await step('workflow items on a case are private: an Edit member sees them, a View-only member never does', async () => {
    const O = t.orgId, title = 'Confirm the wali by phone';
    const w = await t.m('WfCreateWorkflow', { orgId: O, name: 'Marriage follow-up', description: '', module: 'family', entity: 'marriage', template: '', sensitive: false });
    if (!w.ok) throw new Error('WfCreateWorkflow: ' + w.error);
    const s = await t.m('WfAddStatus', { orgId: O, workflowId: w.data.wfWorkflow_insert.id, name: 'Open', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s.ok) throw new Error('WfAddStatus: ' + s.error);
    await page.evaluate(() => MH.refresh('wf.'));
    await openCase();
    const btn = '#main .wf-rec [data-act="wfStartFor"]';
    await page.waitForSelector(btn, { timeout: 20000 });
    if ((await page.getAttribute(btn, 'data-s')) !== '1') throw new Error('the case card does not start private items');
    await click(btn);
    await waitDlg(/Marriage follow-up/);
    await page.selectOption('#wfs_wf', { label: 'Marriage follow-up' });
    await page.fill('#wfs_title', title);
    await click('#dlg [data-act="wfStartSave"]');
    await dlgClosed();
    await t.waitText(new RegExp(title));
    const rec = await t.q('WfRecord', { orgId: O, module: 'family', entity: 'marriage', entityId: marId, canSens: true });
    if (!rec.ok) throw new Error('WfRecord: ' + rec.error);
    const it = [...rec.data.wfInstances, ...rec.data.sens].find((x) => x.title === title);
    if (!it || !it.sensitive) throw new Error('the item was not saved as private');
    const log = await t.q('AuditLog', { orgId: O, limit: 1000 });
    if (log.ok && log.data.auditEvents.some((e) => (e.summary || '').includes(title))) throw new Error('private title in the audit log');
    // a member with Edit sees it
    const ed = { email: 'family-editor@example.org', password: 'test-pass-fm-ed' };
    const uid = await t.mkUser(ed.email, ed.password);
    const a = await t.m('SetAccess', { orgId: O, userUid: uid, module: 'family', level: 'edit', email: null });
    if (!a.ok) throw new Error('SetAccess: ' + a.error);
    await t.signInAs(ed.email, ed.password); await t.waitText(/Assalamu alaikum/);
    const el = await t.q('WfItems', { orgId: O, modules: ['family'], sensMods: ['family'], hasSens: true });
    if (!el.ok) throw new Error('editor list: ' + el.error);
    if (![...el.data.wfInstances, ...el.data.sens].some((x) => x.id === it.id)) throw new Error('an Edit member cannot see the private item');
    const eo = await t.q('WfItem', { orgId: O, id: it.id, module: 'family', sensitive: true });
    if (!eo.ok) throw new Error('an Edit member cannot open the private item: ' + eo.error);
    await openCase();
    await t.waitText(new RegExp(title));
    // a View-only member never does
    await t.signInAs(t.viewer.email, t.viewer.password); await t.waitText(/Assalamu alaikum/);
    const vl = await t.q('WfItems', { orgId: O, modules: ['family'], sensMods: ['-'], hasSens: false });
    if (!vl.ok) throw new Error('viewer list: ' + vl.error);
    if ([...vl.data.wfInstances, ...vl.data.sens].some((x) => x.id === it.id)) throw new Error('a View-only member sees the private item');
    await expectDenied(t.q('WfItems', { orgId: O, modules: ['family'], sensMods: ['family'], hasSens: true }), null, 'a View-only member claiming Edit');
    await expectDenied(t.q('WfItem', { orgId: O, id: it.id, module: 'family', sensitive: false }), /not found/, 'the private item read as public');
    await expectDenied(t.q('WfItem', { orgId: O, id: it.id, module: 'family', sensitive: true }), /private/, 'the private item read with View');
    await expectDenied(t.q('WfRecord', { orgId: O, module: 'family', entity: 'marriage', entityId: marId, canSens: true }), null, 'the record card claiming Edit');
    const vr = await t.q('WfRecord', { orgId: O, module: 'family', entity: 'marriage', entityId: marId, canSens: false });
    if (!vr.ok) throw new Error('viewer record: ' + vr.error);
    if ([...vr.data.wfInstances, ...vr.data.sens].some((x) => x.id === it.id || x.sensitive)) throw new Error('the record card leaks the private item');
    const card = await page.evaluate((id) => MH.workflowCard({ module: 'family', entity: 'marriage', entityId: id, entityLabel: 'Marriage file', sensitive: true }), marId);
    if (card.replace(/<[^>]+>/g, '').trim()) throw new Error('the private card is shown to View');
    await t.go('workflows'); await page.waitForTimeout(1500);
    if ((await t.text()).includes(title)) throw new Error('the private title is on screen for View');
    await t.signInAs(t.admin.email, t.admin.password); await t.waitText(/Assalamu alaikum/);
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
    await expectDenied(t.m('FmOpenDivorceScreened', { orgId: t.orgId, openedOn: day(0), partyA: 'Should Fail', partyB: 'Should Fail', divType: 'talaq', initiatedBy: 'husband', talaqNumber: 0, iddahRule: 'cycles3', civilStatus: 'unknown', civilCopySeen: false, paused: false }), /Edit access/, 'viewer opening a file through the wizard');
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
    await expectDenied(t.m('FmCompleteNikah', { orgId: t.otherOrgId, caseId: marId, ceremonyOn: day(-1) }), /not found/, 'completing a nikah through another organization');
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
