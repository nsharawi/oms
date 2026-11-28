/* Finance module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const wfRepaintsInDlg = async (module, entity, entityId, title) => {
    const d = await t.q('WfDefs', { orgId: t.orgId }); if (!d.ok) throw new Error('WfDefs: ' + d.error);
    const w = d.data.wfWorkflows.find((x) => x.module === module && x.active && (!x.entity || x.entity === entity) && d.data.wfStatuses.some((s) => s.workflow.id === x.id && s.isStart));
    if (!w) throw new Error('no workflow to start for ' + module + '/' + entity);
    const r = await t.m('WfStart', { orgId: t.orgId, workflowId: w.id, module, entity, entityId: String(entityId), entityLabel: title, title, dueOn: null, sensitive: false });
    if (!r.ok) throw new Error('WfStart: ' + r.error);
    await page.evaluate(() => MH.refresh('wf.'));
    const t0 = Date.now();
    while (!(await t.dlgText()).includes(title)) { if (Date.now() - t0 > 20000) throw new Error('the workflow card in the open dialog did not repaint with ' + title); await page.waitForTimeout(250); }
  };
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [fi-test] pointer click blocked on', sel); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } { const tx = await dlgText(); throw new Error('dialog never showed ' + re + ': ' + tx.slice(0, 200) + ' … ' + (tx.match(/(Enter|Choose|Pick|Add|Say|Fix|The )[^.]{0,120}.?/g) || []).slice(0, 6).join(' | ')); } };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 20000 }); };
  const act = async (name, data = {}) => { await page.evaluate(([n, d]) => { const b = document.createElement('button'); b.dataset.act = n; for (const k in d) b.dataset[k] = d[k]; document.body.appendChild(b); b.click(); b.remove(); }, [name, data]); await page.waitForTimeout(300); };
  const data = async (orgId) => { const r = await t.q('FiData', orgId ? { orgId } : {}); if (!r.ok) throw new Error('FiData: ' + r.error); return r.data; };
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const d0 = new Date(); const todayIso = iso(d0); const us = `${pad(d0.getMonth() + 1)}/${pad(d0.getDate())}/${d0.getFullYear()}`;
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  let D, acc, fund, jeId, smallBill, bigBill, checking;
  const backToOrg = async (email, pw) => {
    await t.signInAs(email, pw); await t.waitText(/Welcome|Assalamu alaikum/);
    await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
  };
  const next = async () => { await click('#dlg [data-act="wzNext"]'); await page.waitForTimeout(150); };
  const refreshUi = async () => { await page.evaluate(() => { MH.invalidate('finance.'); MH.render(); }); await page.waitForTimeout(800); };
  const load = async () => { D = await data(); acc = (code) => D.fiAccounts.find((a) => a.code === code).id; fund = (kind) => D.fiFunds.find((f) => f.kind === kind).id; checking = acc('1000'); };

  await step('empty state before setup shows the Get started checklist', async () => {
    await t.go('finance');
    await t.waitText(/Finance is not set up yet/);
    await t.waitText(/Get started with Finance.*0 of 6 done.*Set up Finance.*Enter opening balances/);
    await t.shot('empty');
  });

  await step('setup wizard: validation, resume after closing, funds, banks, opening balances, review', async () => {
    await click('[data-act="fi_setup"]');
    await waitDlg(/Fiscal year and approvals/);
    if (!(await page.$('#dlg .wz-step.cur[aria-current="step"]'))) throw new Error('stepper not shown');
    await page.fill('#fi_w_th', 'abc');
    await next();
    await waitDlg(/Enter an amount like/);
    await page.fill('#fi_w_th', '500');
    await next();
    await waitDlg(/Chart of accounts.*standard masjid chart of accounts.*Start with an empty list/);
    await next();
    await waitDlg(/Keep the funds your masjid uses/);
    // close part-way: the draft is kept and offered again
    await page.evaluate(() => MH.closeDlg());
    await dlgClosed();
    await click('[data-act="fi_setup"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/Keep the funds your masjid uses/);
    await click('#fi_w_fd_perpetual');
    await next();
    await waitDlg(/Name each bank account/);
    await page.fill('#fi_w_bl_0', '12');
    await next();
    await waitDlg(/Enter exactly 4 digits/);
    await page.fill('#fi_w_bl_0', '4321');
    await next();
    await waitDlg(/Copy each balance from your last bank statement/);
    await page.fill('#fi_ob_b_1000', '1000');
    await page.fill('#fi_ob_f_general', '700');
    await waitDlg(/Out of balance by \$300\.00/);
    await next();
    await waitDlg(/banks total \$1,000\.00 but the funds total \$700\.00/);
    await page.fill('#fi_ob_f_zakat', '300');
    await next();
    await waitDlg(/Check your answers.*Operating checking ••4321.*\$1,000\.00/);
    if (/Waqf endowment/.test(await dlgText())) throw new Error('turned-off fund listed in review');
    await t.shot('setup-review');
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Cash in bank.*Fund balances/);
    await load();
    if (D.fiAccounts.length !== 60 || D.fiFunds.length !== 7) throw new Error(`template: ${D.fiAccounts.length} accounts, ${D.fiFunds.length} funds`);
    if (D.fiConfigs[0].approvalThreshold !== 50000 || !D.fiConfigs[0].apAccount) throw new Error('config not saved: ' + JSON.stringify(D.fiConfigs[0]));
    if (D.fiFunds.find((f) => f.kind === 'perpetual').active) throw new Error('turned-off fund is still active');
    if (D.fiAccounts.find((a) => a.code === '1000').last4 !== '4321') throw new Error('last 4 digits not saved');
    const ob = D.fiJournals.find((j) => j.source === 'opening');
    if (!ob || ob.status !== 'posted' || ob.debitTotal !== 100000) throw new Error('opening balances not posted: ' + JSON.stringify(ob));
    const zk = D.fiLines.filter((l) => l.journal.id === ob.id && l.fund.id === fund('zakat') && l.account.id === acc('3500'));
    if (zk.reduce((s, l) => s + l.credit, 0) !== 30000) throw new Error('zakat opening balance not credited to restricted net assets');
    const again = await t.m('FiAdoptTemplate', {});
    if (again.ok) throw new Error('template was added twice');
    await t.shot('overview');
  });

  await step('opening balances wizard: amounts must match the funds', async () => {
    await act('fi_opening');
    await waitDlg(/already entered as of/);
    await page.fill(`#fi_ob_b_${checking}`, '50');
    await next();
    await waitDlg(/Which funds own this money/);
    await page.fill(`#fi_ob_f_${fund('general')}`, '40');
    await next();
    await waitDlg(/banks total \$50\.00 but the funds total \$40\.00/);
    await page.fill(`#fi_ob_f_${fund('general')}`, '50');
    await next();
    await waitDlg(/Check your answers.*\$50\.00/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await load();
    const obs = D.fiJournals.filter((j) => j.source === 'opening' && j.status === 'posted');
    if (obs.length !== 2 || !obs.some((j) => j.debitTotal === 5000)) throw new Error('second opening entry missing: ' + JSON.stringify(obs));
    await t.waitText(/Get started with Finance.*2 of 6 done.*Record your first deposit/);
  });

  await step('record a deposit split between General and Zakat (validation first)', async () => {
    await act('fi_dep');
    await waitDlg(/Funds in this deposit/);
    await click('[data-act="fi_dep_save"]');
    await waitDlg(/Enter an amount like/);
    await page.fill('#fi_s_0_amt', '1500');
    await click('[data-act="fi_sp_add"]');
    await page.selectOption('#fi_s_1_f', fund('zakat'));
    await page.fill('#fi_s_1_amt', '400');
    await page.fill('#fi_f_memo', 'Jumuah collection test');
    await click('[data-act="fi_dep_save"]');
    await dlgClosed();
    await load();
    const j = D.fiJournals.find((x) => x.source === 'deposit');
    if (!j || j.status !== 'posted' || j.debitTotal !== 190000 || j.creditTotal !== 190000) throw new Error('deposit not posted: ' + JSON.stringify(j));
    const zl = D.fiLines.find((l) => l.journal.id === j.id && l.account.id === acc('4020'));
    if (!zl || zl.credit !== 40000 || zl.fund.id !== fund('zakat')) throw new Error('zakat line wrong: ' + JSON.stringify(zl));
  });

  await step('record a Zakat expense: category is required', async () => {
    await act('fi_exp');
    await waitDlg(/What it was for/);
    await page.fill('#fi_f_payee', 'Zakat recipient');
    await page.selectOption('#fi_s_0_a', acc('5100'));
    await page.selectOption('#fi_s_0_f', fund('zakat'));
    await page.fill('#fi_s_0_amt', '250');
    await click('[data-act="fi_exp_save"]');
    await waitDlg(/needs a recipient category/);
    await page.selectOption('#fi_s_0_zk', 'fuqara');
    await click('[data-act="fi_exp_save"]');
    await dlgClosed();
    await load();
    const l = D.fiLines.find((x) => x.account.id === acc('5100'));
    if (!l || l.zakatCat !== 'fuqara' || l.debit !== 25000 || l.functional !== 'program' || !l.posted) throw new Error('zakat expense line wrong: ' + JSON.stringify(l));
  });

  await step('journal entry must balance before it posts', async () => {
    await t.go('finance');
    await act('fi_tab', { v: 'txns' });
    await t.waitText(/Jumuah collection test/);
    await click('.page-head [data-act="fi_je"]');
    await waitDlg(/Lines/);
    await page.fill('#fi_f_memo', 'Test utilities');
    await page.selectOption('#fi_l_0_a', acc('5200'));
    await page.selectOption('#fi_l_1_a', checking);
    await page.fill('#fi_l_0_d', '100');
    await page.fill('#fi_l_1_c', '90');
    await waitDlg(/Out of balance by \$10\.00/);
    await click('[data-act="fi_je_save"][data-post="1"]');
    await waitDlg(/differ by \$10\.00/);
    await page.fill('#fi_l_1_c', '100');
    await click('[data-act="fi_je_save"][data-post="1"]');
    await dlgClosed();
    await load();
    const j = D.fiJournals.find((x) => x.memo === 'Test utilities');
    if (!j || j.status !== 'posted' || j.debitTotal !== 10000) throw new Error('entry not posted: ' + JSON.stringify(j));
    jeId = j.id;
    await t.shot('transactions');
  });

  await step('server refuses an unbalanced post and edits to posted entries', async () => {
    const c = await t.m('FiCreateEntry', { txnDate: todayIso, memo: 'Unbalanced', source: 'manual', payee: null, method: '', checkNo: '' });
    if (!c.ok) throw new Error(c.error);
    const id = c.data.fiJournal_insert.id;
    const a = await t.m('FiAddLine', { journalId: id, accountId: acc('5990'), fundId: fund('general'), debit: 1000, credit: 0, functional: 'mgmt', zakatCat: '', memo: null });
    if (!a.ok) throw new Error(a.error);
    const both = await t.m('FiAddLine', { journalId: id, accountId: checking, fundId: fund('general'), debit: 500, credit: 500, functional: '', zakatCat: '', memo: null });
    if (both.ok) throw new Error('a line with both debit and credit was accepted');
    const p = await t.m('FiPostEntry', { id, txnDate: todayIso });
    if (p.ok) throw new Error('unbalanced entry posted');
    const up = await t.m('FiUpdateEntry', { id: jeId, txnDate: todayIso, memo: 'Changed', payee: null, method: '', checkNo: '' });
    if (up.ok) throw new Error('posted entry was edited');
    const add = await t.m('FiAddLine', { journalId: jeId, accountId: checking, fundId: fund('general'), debit: 100, credit: 0, functional: '', zakatCat: '', memo: null });
    if (add.ok) throw new Error('line added to a posted entry');
    const del = await t.m('FiDeleteDraft', { id });
    if (!del.ok) throw new Error('could not discard draft: ' + del.error);
  });

  await step('reverse a posted entry with a correcting entry', async () => {
    await act('fi_jview', { id: jeId });
    await waitDlg(/Test utilities/);
    await click('#dlg [data-act="fi_jrev"]');
    await waitDlg(/opposite direction/);
    await click('[data-act="fi_jrev_ok"]');
    await dlgClosed();
    await load();
    const o = D.fiJournals.find((x) => x.id === jeId);
    if (!o.reversedBy) throw new Error('original not marked reversed');
    const r = D.fiJournals.find((x) => x.id === o.reversedBy.id);
    if (!r || r.status !== 'posted' || r.source !== 'reversal' || r.debitTotal !== 10000) throw new Error('reversal wrong: ' + JSON.stringify(r));
    const twice = await t.m('FiCreateReversalDraft', { reversesId: jeId, txnDate: todayIso, memo: null });
    if (twice.ok) throw new Error('entry reversed twice');
  });

  await step('bill wizard: validation, receipt file, review with Change, two-person approval', async () => {
    await act('fi_tab', { v: 'bills' });
    await t.waitText(/No bills yet/);
    await click('.page-head [data-act="fi_bill_new"]');
    await waitDlg(/Who and how much/);
    await next();
    await waitDlg(/Enter the vendor or payee.*Enter an amount like/);
    await page.fill('#fi_wb_payee', 'Test Roofing Co');
    await page.fill('#fi_wb_amt', '700');
    await page.fill('#fi_wb_ref', 'R-100');
    await next();
    await waitDlg(/This decides where the cost shows/);
    await next();
    await waitDlg(/Choose an account/);
    await page.selectOption('#fi_wb_a', acc('5220'));
    await waitDlg(/Functional class/);
    await next();
    await waitDlg(/Attach the bill or receipt/);
    await page.setInputFiles('#fi_wb_file', { name: 'roof-invoice.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%test receipt\n%%EOF\n') });
    await waitDlg(/roof-invoice\.pdf/);
    await next();
    await waitDlg(/Check your answers.*second person with Manage access.*Test Roofing Co.*\$700\.00.*R-100.*1 file\(s\) to attach/);
    await click('#dlg [data-act="wzGo"][data-i="0"]');
    await waitDlg(/Copy these from the bill or the receipt/);
    if ((await page.inputValue('#fi_wb_payee')) !== 'Test Roofing Co') throw new Error('Change lost the answers');
    await next(); await next(); await next();
    await waitDlg(/Check your answers/);
    await t.shot('bill-review');
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Test Roofing Co/);
    await load();
    bigBill = D.fiBills.find((b) => b.payee === 'Test Roofing Co');
    if (!bigBill || bigBill.amount !== 70000 || !bigBill.hasReceipt || bigBill.ref !== 'R-100') throw new Error('bill not saved: ' + JSON.stringify(bigBill));
    await click(`[data-act="fi_bill"][data-id="${bigBill.id}"]`);
    await waitDlg(/someone else with Manage access must approve/);
    if (await page.$('#dlg [data-act="fi_bill_approve"]')) throw new Error('submitter sees Approve on a large bill');
    await page.waitForSelector('#dlg .fl-card', { timeout: 15000 });
    await page.evaluate(() => MH.closeDlg());
    const self = await t.m('FiApproveBill', { id: bigBill.id, billDate: bigBill.billDate });
    if (self.ok) throw new Error('submitter approved their own large bill');
    const small = await t.m('FiApproveSmallBill', { id: bigBill.id, billDate: bigBill.billDate, amount: bigBill.amount });
    if (small.ok) throw new Error('large bill approved through the small-bill path');
  });

  await step('reimbursement wizard needs a receipt; it is approved and paid by check', async () => {
    await click('.page-head [data-act="fi_bill_new"]');
    await waitDlg(/Who and how much/);
    await click('#dlg [data-act="fi_wbkind"][data-v="reimb"]');
    await waitDlg(/Person to reimburse/);
    await page.fill('#fi_wb_payee', 'Office Supply Test');
    await page.fill('#fi_wb_amt', '200');
    await next();
    await page.selectOption('#fi_wb_a', acc('5400'));
    await next();
    await waitDlg(/Say what was bought/);
    await page.fill('#fi_wb_memo', 'Printer paper');
    await next();
    await waitDlg(/Attach the bill or receipt/);
    await next();
    await waitDlg(/Add a receipt, or confirm the paper receipt is kept/);
    await click('#fi_w_paper');
    await next();
    await waitDlg(/Check your answers.*Reimbursement.*Office Supply Test.*Paper copy kept/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await load();
    smallBill = D.fiBills.find((b) => b.payee === 'Office Supply Test');
    if (!smallBill || smallBill.kind !== 'reimb' || !smallBill.hasReceipt || smallBill.memo !== 'Printer paper') throw new Error('reimbursement not saved: ' + JSON.stringify(smallBill));
    await act('fi_bill', { id: smallBill.id });
    await click('#dlg [data-act="fi_bill_approve"]');
    await dlgClosed();
    await act('fi_bill', { id: smallBill.id });
    await click('#dlg [data-act="fi_bill_pay"]');
    await waitDlg(/No money is sent/);
    await click('[data-act="fi_pay_ok"]');
    await waitDlg(/Enter the check number/);
    await page.fill('#fi_f_checkNo', '2001');
    await click('[data-act="fi_pay_ok"]');
    await dlgClosed();
    await load();
    const b = D.fiBills.find((x) => x.id === smallBill.id);
    if (b.status !== 'paid' || b.checkNo !== '2001' || !b.entry || !b.payEntry) throw new Error('bill not paid: ' + JSON.stringify(b));
    const ap = D.fiLines.filter((l) => l.account.id === acc('2000')).reduce((s, l) => s + l.credit - l.debit, 0);
    if (ap !== 0) throw new Error('accounts payable should be zero after payment, is ' + ap);
  });

  await step('bulk approval of several small bills', async () => {
    for (const [p, a] of [['Bulk Test A', 10000], ['Bulk Test B', 15000]]) {
      const r = await t.m('FiSubmitBill', { kind: 'bill', payee: p, ref: null, billDate: todayIso, dueDate: null, amount: a, memo: null, expenseAccountId: acc('5400'), fundId: fund('general'), functional: 'mgmt', zakatCat: '', hasReceipt: false });
      if (!r.ok) throw new Error(r.error);
    }
    await refreshUi();
    await act('fi_chip_bill', { v: 'submitted' });
    await click('[data-act="fi_bulk"]');
    await waitDlg(/Approve bills.*Bulk Test A/);
    await waitDlg(/Bulk Test B/);
    if (/Test Roofing Co/.test(await dlgText())) throw new Error('own large bill offered for bulk approval');
    await click('[data-act="fi_bulk_ok"]');
    await dlgClosed();
    await load();
    const st = D.fiBills.filter((b) => /^Bulk Test/.test(b.payee)).map((b) => b.status);
    if (st.length !== 2 || st.some((x) => x !== 'approved')) throw new Error('bulk approval failed: ' + st);
  });

  await step('workflow and files cards on finance records', async () => {
    const w = await t.m('WfCreateWorkflow', { sensitive: false, name: 'Finance review test', description: 'Card test', module: 'finance', entity: '', template: '' });
    if (!w.ok) throw new Error('WfCreateWorkflow: ' + w.error);
    const ws = await t.m('WfAddStatus', { workflowId: w.data.wfWorkflow_insert.id, name: 'To review', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!ws.ok) throw new Error('WfAddStatus: ' + ws.error);
    await page.evaluate(() => { MH.invalidate('wf.'); });
    await act('fi_bill', { id: bigBill.id });
    await page.waitForSelector('#dlg .wf-rec', { timeout: 20000 });
    await wfRepaintsInDlg('finance', 'bill', bigBill.id, 'Started from another tab');
    await page.waitForSelector('#dlg .fl-card', { timeout: 15000 });
    await t.shot('bill-cards');
    await page.evaluate(() => MH.closeDlg());
    // Workflows → "Linked to" opens the bill through openRecord
    await act('wfOpenRecord', { m: 'finance', e: 'bill', id: bigBill.id });
    await waitDlg(/Test Roofing Co.*Waiting for approval/);
    await page.evaluate(() => MH.closeDlg());
  });

  await step('bills: a second manager approves the large bill', async () => {
    const mgr = 'mgr-finance@example.org', pw = 'test-pass-mgr';
    const uid = await t.mkUser(mgr, pw);
    const g = await t.m('SetAccess', { orgId: t.orgId, userUid: uid, module: 'finance', level: 'manage', email: mgr });
    if (!g.ok) throw new Error('SetAccess: ' + g.error);
    await t.signInAs(mgr, pw);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.m('FiApproveBill', { orgId: t.orgId, id: bigBill.id, billDate: bigBill.billDate });
    if (!r.ok) throw new Error('second manager could not approve: ' + r.error);
    await backToOrg(t.admin.email, t.admin.password);
    await load();
    if (D.fiBills.find((b) => b.id === bigBill.id).status !== 'approved') throw new Error('large bill not approved');
  });

  await step('month-end close wizard: reconciliation check, then the period is locked', async () => {
    await t.go('finance');
    await act('fi_tab', { v: 'banking' });
    await click('[data-act="fi_close_wz"]');
    await waitDlg(/Pick the last day to close/);
    await page.fill('#fi_w_mcd', todayIso);
    await next();
    await waitDlg(/Bank reconciliation.*Operating checking/);
    await next();
    await waitDlg(/Reconcile the accounts above, or turn on/);
    await click('#dlg [data-act="wzBack"]');
    await waitDlg(/Pick the last day to close/);
    await page.fill('#fi_w_mcd', daysAgo(60));
    await next();
    await waitDlg(/No bank activity up to this date/);
    await next();
    await waitDlg(/No drafts or bills waiting/);
    await next();
    await waitDlg(/Review the month.*Net/);
    await next();
    await waitDlg(/Check your answers.*will be locked/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await load();
    if (D.fiConfigs[0].lockedThrough !== daysAgo(60)) throw new Error('period not locked: ' + D.fiConfigs[0].lockedThrough);
    const e = await t.m('FiCreateEntry', { txnDate: daysAgo(90), memo: 'Old entry', source: 'manual', payee: null, method: '', checkNo: '' });
    const id = e.data.fiJournal_insert.id;
    await t.m('FiAddLine', { journalId: id, accountId: acc('5990'), fundId: fund('general'), debit: 1000, credit: 0, functional: 'mgmt', zakatCat: '', memo: null });
    await t.m('FiAddLine', { journalId: id, accountId: checking, fundId: fund('general'), debit: 0, credit: 1000, functional: '', zakatCat: '', memo: null });
    const p = await t.m('FiPostEntry', { id, txnDate: daysAgo(90) });
    if (p.ok || !/closed/.test(p.error)) throw new Error('posted into a closed period: ' + JSON.stringify(p));
    const o = await t.m('FiReopenAll', {});
    if (!o.ok) throw new Error(o.error);
    const p2 = await t.m('FiPostEntry', { id, txnDate: daysAgo(90) });
    if (!p2.ok) throw new Error('could not post after reopening: ' + p2.error);
  });

  await step('bank reconciliation with CSV statement matching', async () => {
    await load();
    const bal = D.fiLines.filter((l) => l.account.id === checking && l.posted).reduce((s, l) => s + l.debit - l.credit, 0);
    await t.go('finance');
    await act('fi_tab', { v: 'banking' });
    await click(`[data-act="fi_recon_new"][data-a="${checking}"]`);
    await page.fill('#fi_f_stmt', 'twelve');
    await click('[data-act="fi_recon_start"]');
    await waitDlg(/Enter the statement balance/);
    await page.fill('#fi_f_stmt', (bal / 100).toFixed(2));
    await click('[data-act="fi_recon_start"]');
    await dlgClosed();
    await t.waitText(/Reconcile Operating checking/);
    await page.waitForSelector('#main .fl-card', { timeout: 15000 });
    await load();
    const r = D.fiRecons.find((x) => x.status === 'open');
    const early = await t.m('FiFinishRecon', { id: r.id });
    if (early.ok) throw new Error('finished a reconciliation that does not balance');
    await click('[data-act="fi_csv"]');
    await page.fill('#fi_f_csv', `Date,Description,Amount\n${us},DEPOSIT,1900.00\n${us},MONTHLY SERVICE FEE,-5.00\n`);
    await click('[data-act="fi_csv_read"]');
    await waitDlg(/1 matched.*1 not in the books/);
    await click('[data-act="fi_csv_apply"]');
    await dlgClosed();
    const settled = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 15000 }).then(() => page.waitForTimeout(1200));
    await settled();
    for (let i = 0; i < 20; i++) {
      const box = await page.$('[data-act="fi_rtog"][aria-checked="false"]');
      if (!box) break;
      await box.click();
      await settled();
    }
    await t.waitText(/Difference is \$0\.00/);
    await t.shot('reconcile');
    await click('[data-act="fi_recon_finish"]');
    await t.waitText(/Finished reconciliations/);
    await load();
    if (D.fiRecons.find((x) => x.id === r.id).status !== 'done') throw new Error('reconciliation not finished');
  });

  await step('budget and budget vs actual', async () => {
    await act('fi_tab', { v: 'budgets' });
    await t.waitText(/No budgets yet/);
    await click('.page-head [data-act="fi_bud_new"]');
    await page.fill('#fi_f_name', 'Test budget');
    await page.selectOption('#fi_f_fy', String(d0.getFullYear()));
    await click('[data-act="fi_bud_save"]');
    await dlgClosed();
    await t.waitText(/Test budget/);
    await click('[data-act="fi_bl_new"]');
    await page.selectOption('#fi_f_a', acc('4000'));
    await page.fill('#fi_f_annual', '12000');
    await click('[data-act="fi_bl_save"]');
    await dlgClosed();
    await t.waitText(/\$12,000\.00/);
    await page.waitForSelector('#main .wf-rec', { timeout: 20000 });
    await click('[data-act="fi_bva"]');
    await t.waitText(/Budget vs actual.*General donations/);
    await t.shot('bva');
  });

  await step('board reports render and balance', async () => {
    const checks = [['sofp', /Total liabilities and net assets/], ['soa', /Net assets released from restrictions/], ['func', /Program services.*Total expenses/], ['funds', /Zakat al-mal/], ['zakat', /The poor/], ['tb', /Trial balance/]];
    for (const [k, re] of checks) { await act('fi_chip_rep', { v: k }); await t.waitText(re); }
    await act('fi_chip_rep', { v: 'sofp' });
    const txt = await t.text();
    if (/Assets do not equal/.test(txt)) throw new Error('statement of financial position does not balance');
    await t.shot('sofp');
  });

  await step('view-only member can read but not write', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.q('FiData', { orgId: t.orgId });
    if (!r.ok) throw new Error('viewer could not read: ' + r.error);
    const w = await t.m('FiCreateEntry', { orgId: t.orgId, txnDate: todayIso, memo: 'x', source: 'manual', payee: null, method: '', checkNo: '' });
    if (w.ok) throw new Error('viewer created an entry');
    const b = await t.m('FiSubmitBill', { orgId: t.orgId, kind: 'bill', payee: 'Nope Inc', ref: null, billDate: todayIso, dueDate: null, amount: 100, memo: null, expenseAccountId: acc('5400'), fundId: fund('general'), functional: 'mgmt', zakatCat: '', hasReceipt: false });
    if (b.ok) throw new Error('viewer submitted a bill');
    await t.go('finance');
    await act('fi_tab', { v: 'txns' });
    await t.waitText(/Jumuah collection test/);
    if (await page.$('.page-head [data-act="fi_je"]')) throw new Error('viewer sees Journal entry');
  });

  await step('demo sample data seeds a demo organization', async () => {
    await backToOrg(t.admin.email, t.admin.password);
    const s = await t.m('FiSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await data(t.otherOrgId);
    if (d.fiJournals.length < 10 || d.fiBills.length < 3 || d.fiBudgetLines.length < 10) throw new Error('seed data missing');
    const again = await t.m('FiSeedDemo', { orgId: t.otherOrgId });
    if (again.ok || !/already/i.test(again.error)) throw new Error('a second seed should say the sample data is already there: ' + (again.ok ? 'it was allowed' : again.error));
    const tb = d.fiLines.filter((l) => l.posted).reduce((s, l) => s + l.debit - l.credit, 0);
    if (tb !== 0) throw new Error('seeded ledger does not balance: ' + tb);
  });

  await step('cross-organization ids are denied', async () => {
    const other = await data(t.otherOrgId);
    const otherAcct = other.fiAccounts[0].id, otherFund = other.fiFunds[0].id;
    const c = await t.m('FiCreateEntry', { orgId: t.orgId, txnDate: todayIso, memo: 'Cross test', source: 'manual', payee: null, method: '', checkNo: '' });
    const id = c.data.fiJournal_insert.id;
    const a = await t.m('FiAddLine', { orgId: t.orgId, journalId: id, accountId: otherAcct, fundId: fund('general'), debit: 100, credit: 0, functional: '', zakatCat: '', memo: null });
    if (a.ok) throw new Error('used another organization\'s account');
    const f = await t.m('FiAddLine', { orgId: t.orgId, journalId: id, accountId: checking, fundId: otherFund, debit: 100, credit: 0, functional: '', zakatCat: '', memo: null });
    if (f.ok) throw new Error('used another organization\'s fund');
    const x = await t.m('FiAddLine', { orgId: t.otherOrgId, journalId: id, accountId: otherAcct, fundId: otherFund, debit: 100, credit: 0, functional: '', zakatCat: '', memo: null });
    if (x.ok) throw new Error('added a line to another organization\'s entry');
    const u = await t.m('FiUpdateAccount', { orgId: t.otherOrgId, id: checking, code: '1000', name: 'Hijack', subtype: 'bank', functional: '', irs990Line: '', last4: '', active: true });
    if (u.ok) throw new Error('changed an account through another organization');
    const p = await t.m('FiPayBill', { orgId: t.otherOrgId, id: bigBill.id, bankAccountId: otherAcct, paidOn: todayIso, method: 'check', checkNo: '1' });
    if (p.ok) throw new Error('paid a bill through another organization');
    await t.m('FiDeleteDraft', { orgId: t.orgId, id });
  });
};
