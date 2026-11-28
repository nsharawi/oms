/* Giving module end-to-end test: real SQL Connect data, access rules and the public donation intent. */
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
  const dlg = async () => ((await page.textContent('#dlg')) || '').replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (re.test(await dlg())) return; await page.waitForTimeout(250); }
    throw new Error('timeout waiting in dialog for ' + re + ' — dialog shows: ' + (await dlg()).slice(0, 200));
  };
  const dlgOpen = () => page.evaluate(() => document.getElementById('dlg').classList.contains('on'));
  const waitClosed = async () => { const t0 = Date.now(); while (Date.now() - t0 < 15000) { if (!(await dlgOpen())) return; await page.waitForTimeout(200); } throw new Error('dialog did not close: ' + (await dlg()).slice(0, 200)); };
  const clickDlg = async (sel) => {
    try { await page.waitForSelector('#dlg ' + sel, { state: 'visible', timeout: 10000 }); }
    catch (e) { throw new Error('missing ' + sel + ' — dialog shows: ' + (await dlg()).slice(0, 300)); }
    await page.click('#dlg ' + sel);
  };
  const poll = async (fn, what) => { for (let i = 0; i < 40; i++) { if (await fn()) return; await page.waitForTimeout(250); } throw new Error(what); };
  const must = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const denied = (r, what) => { if (r.ok) throw new Error(what + ' was allowed'); };
  const manage = async () => must(await t.q('GvManage', {}), 'GvManage');
  const fire = (name, data = {}) => page.evaluate(([n, d]) => { const b = document.createElement('button'); b.dataset.act = n; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [name, data]);
  const card = () => page.evaluate(() => MH.onboardingCard('giving').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  let fundId, zakatId;

  await t.step('empty state shows the Get started checklist', async () => {
    await t.go('giving');
    await t.waitText(/Get started with Giving.*0 of 4 done.*Create your first campaign or fund.*No campaigns yet/);
    await t.shot('01-empty');
  });

  await t.step('new campaign wizard: validation, steps, review, resume after closing, finish', async () => {
    await page.click('#main .state-view [data-act="gv_campNew"]');
    await waitDlg(/Name and goal/);
    if (!(await page.$('#dlg .wz-step.cur[aria-current="step"]'))) throw new Error('stepper not shown');
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Enter a campaign name.*Enter a goal of \$1 or more/);
    await page.fill('#gv_wName', 'Winter coat drive');
    await page.fill('#gv_wGoal', '5000');
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Zakat and visibility.*Turn on only if your zakat committee/);
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Tell people why this matters/);
    await page.fill('#gv_wStory', 'Warm coats for families this winter.');
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Winter coat drive.*\$5,000.*Ongoing, no end date.*Warm coats/);
    await t.shot('02-camp-review');
    await page.click('#dlg .dlg-head [data-act="closeDlg"]');
    await waitClosed();
    await fire('gv_campNew');
    await waitDlg(/Pick up where you left off/);
    await page.click('#dlg [data-act="wzResume"]');
    await waitDlg(/Check your answers.*Winter coat drive/);
    await page.click('#dlg [data-act="wzFinish"]');
    await waitClosed();
    await t.waitText(/Winter coat drive.*\$5,000/);
    const f = (await t.q('GvFunds', {})).data.gvFunds;
    fundId = f.find((x) => x.name === 'Winter coat drive').id;
    const fx = f.find((x) => x.id === fundId);
    if (fx.goalCents !== 500000 || fx.zakatEligible || fx.story !== 'Warm coats for families this winter.') throw new Error('campaign not stored as entered: ' + JSON.stringify(fx));
    await poll(async () => /1 of 4 done/.test(await card()), 'checklist did not count the campaign: ' + (await card()));
  });

  await t.step('edit the campaign', async () => {
    await page.click('#main [data-act="gv_campEdit"]');
    await page.fill('#gv_kGoal', '6000');
    await page.click('#dlg [data-act="gv_campSave"]');
    await waitClosed();
    await t.waitText(/\$6,000/);
    const zk = must(await t.m('GvCreateFund', { name: 'Zakat fund', story: null, goalCents: 2000000, endsOn: null, zakatEligible: true, featured: false }), 'create zakat fund');
    zakatId = zk.gvFund_insert.id;
  });

  await t.step('campaign page shows the workflow and files cards', async () => {
    if (!(await page.$('#main .fl-card'))) throw new Error('files card missing on the campaign page');
    const W = must(await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Campaign review', description: 'Committee check', module: 'giving', entity: '', template: '' }), 'workflow').wfWorkflow_insert.id;
    const st = (name, category, extra = {}) => ({ orgId: t.orgId, workflowId: W, name, category, position: 0, isStart: false, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0, ...extra });
    const a = must(await t.m('WfAddStatus', st('Proposed', 'todo', { isStart: true })), 'status a').wfStatus_insert.id;
    const b = must(await t.m('WfAddStatus', st('Approved', 'done', { position: 10 })), 'status b').wfStatus_insert.id;
    must(await t.m('WfAddTransition', { orgId: t.orgId, workflowId: W, fromId: a, toId: b, name: 'Approve', kind: 'move', gate: false, position: 0 }), 'path');
    await page.evaluate(() => MH.refresh('wf.'));
    await poll(async () => !!(await page.$('#main .wf-rec [data-act="wfStartFor"]')), 'workflow card with Start workflow not shown on the campaign page');
    await t.shot('02b-camp-cards');
  });

  await t.step('public donation is saved as pending, payment not connected', async () => {
    await page.evaluate(() => MH.invalidate('giving.'));
    await t.go('giving');
    await page.evaluate((id) => { const b = document.createElement('button'); b.dataset.act = 'gv_camp'; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, fundId);
    await t.waitText(/Winter coat drive/);
    await page.click('#main .gv_prog [data-act="gv_give"]');
    await waitDlg(/Card payments are not connected/);
    await page.fill('#gv_cName', '');
    await page.fill('#gv_cEmail', 'bad');
    await page.click('#gv_cPay');
    await waitDlg(/Enter a name.*Enter a valid email/);
    await page.click('#dlg [data-act="gv_coAmt"][data-v="50"]');
    await page.fill('#gv_cName', 'Sara Mahmoud');
    await page.fill('#gv_cEmail', 'sara.m@example.com');
    await page.click('#gv_cPay');
    await waitDlg(/Pending.*Payment not connected/);
    await t.shot('03-intent');
    await page.click('#dlg [data-act="closeDlg"].btn');
    const g = (await manage()).gvGifts.find((x) => x.donorEmail === 'sara.m@example.com');
    if (!g || g.status !== 'pending' || g.payment !== 'not_connected' || g.amountCents !== 5150) throw new Error('intent not stored as pending: ' + JSON.stringify(g));
    // Public flow is validated server-side
    denied(await t.m('GvDonate', { fundId, amountCents: 5000, feeCents: 0, designation: 'zakat', frequency: 'once', anonymous: false, dedicationType: '', dedicationName: '', donorName: 'X', donorEmail: 'x@example.org', receivedOn: '2026-11-27' }), 'zakat to a non-zakat fund');
    denied(await t.m('GvDonate', { fundId, amountCents: 0, feeCents: 0, designation: 'general', frequency: 'once', anonymous: false, dedicationType: '', dedicationName: '', donorName: 'X', donorEmail: 'x@example.org', receivedOn: '2026-11-27' }), 'zero amount');
  });

  await t.step('staff marks the online gift as received (creates the donor)', async () => {
    await page.evaluate(() => MH.invalidate('giving.'));
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'gv_txStatus'; b.dataset.v = 'pending'; document.body.appendChild(b); b.click(); b.remove(); });
    await t.waitText(/Sara Mahmoud/);
    await page.click('#gv_txList .li');
    await waitDlg(/has not arrived/);
    await page.click('#dlg [data-act="gv_confirm"]');
    await page.click('#dlg [data-act="gv_confirmSave"]');
    await waitClosed();
    const m = await manage();
    const g = m.gvGifts.find((x) => x.donorEmail === 'sara.m@example.com');
    if (g.status !== 'completed' || g.payment !== 'received' || !g.donor) throw new Error('not confirmed: ' + JSON.stringify(g));
    if (!m.gvDonors.find((d) => d.name === 'Sara Mahmoud')) throw new Error('donor not created');
  });

  await t.step('record an offline cash gift and see the donor listed', async () => {
    await page.evaluate(() => MH.go('giving'));
    await page.click('[data-act="gv_tab"][data-v="overview"]');
    await page.click('#main .btn[data-act="gv_record"]');
    await page.click('#dlg [data-act="gv_recSave"]');
    await waitDlg(/greater than zero/);
    await page.fill('#gv_gAmt', '120');
    await page.fill('#gv_gName', 'Bilal Rashid');
    await page.selectOption('#gv_gFund', fundId);
    await page.click('#dlg [data-act="gv_recSave"]');
    await waitClosed();
    await page.click('[data-act="gv_tab"][data-v="donors"]');
    await t.waitText(/Bilal Rashid.*\$120/);
    await t.shot('04-donors');
  });

  await t.step('record deposit wizard: counted total, fast entry, balance check, review, save', async () => {
    await fire('gv_tab', { v: 'batches' });
    await t.waitText(/No deposits yet/);
    await page.click('#main .state-view [data-act="gv_batch"]');
    await waitDlg(/Counted total/);
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Enter the counted total/);
    await page.fill('#gv_bExp', '150');
    await page.selectOption('#gv_bFund', fundId);
    await page.selectOption('#gv_bDes', 'general');
    await page.fill('#gv_bBy', 'Ahmed and Yusuf');
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Enter each envelope or check/);
    await page.fill('#gv_br_n_0', 'Bilal Rashid');
    await page.fill('#gv_br_a_0', '100');
    await page.press('#gv_br_a_0', 'Enter');
    await page.waitForSelector('#gv_br_a_1', { timeout: 10000 });
    await page.fill('#gv_br_a_1', '20');
    await waitDlg(/\$120 of \$150.*Off by \$30/);
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/The gifts add up to \$120 but the counted total is \$150/);
    await page.fill('#gv_br_a_1', '50');
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*\$150.*Bilal Rashid.*\$100.*No name.*\$50/);
    await t.shot('04b-deposit-review');
    await page.click('#dlg [data-act="wzFinish"]');
    await waitClosed();
    const m = await manage();
    if (m.gvBatches.length !== 1) throw new Error('deposit not saved: ' + JSON.stringify(m.gvBatches));
    const b = m.gvBatches[0];
    if (b.status !== 'closed' || b.giftCount !== 2 || b.totalCents !== 15000 || b.expectedCents !== 15000 || b.countedBy !== 'Ahmed and Yusuf') throw new Error('deposit stored wrong: ' + JSON.stringify(b));
    const gifts = m.gvGifts.filter((g) => g.batch && g.batch.id === b.id);
    if (gifts.length !== 2 || gifts.some((g) => g.fund.id !== fundId || g.status !== 'completed')) throw new Error('deposit gifts wrong: ' + JSON.stringify(gifts));
    if (m.gvDonors.filter((d) => d.name === 'Bilal Rashid').length !== 1) throw new Error('the deposit created a duplicate donor');
    await t.waitText(/Balanced/);
    await page.click('#main [data-act="gv_depOpen"]');
    await waitDlg(/Gifts in this deposit.*Bilal Rashid.*Deposit slip and count sheet/);
    if (!(await page.$('#dlg .fl-card'))) throw new Error('files card missing on the deposit');
    await poll(async () => !!(await page.$('#dlg .wf-rec')), 'workflow card missing on the deposit');
    await wfRepaintsInDlg('giving', 'batch', b.id, 'Started from another tab');
    await t.shot('04c-deposit');
    await page.click('#dlg .dlg-head [data-act="closeDlg"]');
    await waitClosed();
    denied(await t.m('GvBatchGift', { batchId: b.id, donorId: gifts[0].donor ? gifts[0].donor.id : m.gvDonors[0].id, fundId, designation: 'general', amountCents: 100, method: 'cash', checkNumber: null, receivedOn: '2026-11-27' }), 'adding a gift to a closed deposit');
    denied(await t.m('GvCreateBatch', { fundId, depositOn: '2026-11-27', method: 'cash', designation: 'zakat', expectedCents: 1000, countedBy: null }), 'zakat deposit into a non-zakat fund');
  });

  await t.step('pledge: create, record a payment, record a reminder', async () => {
    const m = await manage();
    const bilal = m.gvDonors.find((d) => d.name === 'Bilal Rashid');
    must(await t.m('GvCreatePledge', { donorId: bilal.id, fundId, event: 'Fundraising dinner', amountCents: 100000, dueOn: '2027-01-31' }), 'create pledge');
    await page.evaluate(() => MH.invalidate('giving.'));
    await page.click('[data-act="gv_tab"][data-v="pledges"]');
    await t.waitText(/Fundraising dinner/);
    await page.click('#main .list .li');
    await clickDlg('[data-act="gv_plPay"]');
    await page.fill('#gv_yAmt', '5000');
    await page.click('#dlg [data-act="gv_paySave"]');
    await waitDlg(/up to/);
    await page.fill('#gv_yAmt', '250');
    await page.click('#dlg [data-act="gv_paySave"]');
    await waitDlg(/Last reminder/);
    await clickDlg('[data-act="gv_remind"]');
    await poll(async () => !!(await manage()).gvPledges[0].lastRemindedAt, 'reminder not recorded');
    const p = (await manage()).gvPledges[0];
    const paid = (await manage()).gvGifts.filter((g) => g.pledge && g.pledge.id === p.id).reduce((s, g) => s + g.amountCents, 0);
    if (paid !== 25000) throw new Error('pledge payment not stored: ' + paid);
    await page.click('#dlg .dlg-head [data-act="closeDlg"]');
    await t.shot('05-pledges');
  });

  await t.step('zakat calculator feeds the checkout', async () => {
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'gv_zakat'; document.body.appendChild(b); b.click(); b.remove(); });
    await page.fill('#gv_zk_cash', '20000');
    await waitDlg(/\$500/);
    await page.click('#dlg [data-act="gv_zkGive"]');
    await waitDlg(/Make a donation/);
    if ((await page.inputValue('#gv_cOther')) !== '500') throw new Error('zakat amount not passed');
    if ((await page.inputValue('#gv_cFund')) !== zakatId) throw new Error('zakat fund not selected');
    await page.click('#dlg .dlg-head [data-act="closeDlg"]');
  });

  await t.step('year-end wizard: check donors, print one and all, save the run', async () => {
    await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
    await page.click('[data-act="gv_tab"][data-v="overview"]');
    await page.click('#main [data-act="gv_yearEnd"]');
    await waitDlg(/Tax year/);
    await page.selectOption('#gv_yeY', String(new Date().getFullYear()));
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Bilal Rashid.*Sara Mahmoud|Sara Mahmoud.*Bilal Rashid/);
    await waitDlg(/single gift of \$250 or more.*Publication 1771/);
    await page.click('#dlg [data-act="gv_stmtPrint"]');
    await poll(async () => (await page.evaluate(() => window.__printed)) === 1, 'print not started');
    const one = await page.evaluate(() => ({ n: document.querySelectorAll('#gv_printArea .gv_ps').length, txt: document.getElementById('gv_printArea').textContent }));
    if (one.n !== 1 || !/Giving statement/.test(one.txt)) throw new Error('single statement not printed: ' + JSON.stringify(one).slice(0, 200));
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Thank-you message/);
    await page.fill('#gv_yeMsg', 'JazakAllahu khayran for your support.');
    await page.click('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*JazakAllahu khayran/);
    await page.click('#dlg [data-act="gv_printAll"]');
    const all = await page.evaluate(() => ({ n: document.querySelectorAll('#gv_printArea .gv_ps').length, txt: document.getElementById('gv_printArea').textContent, p: window.__printed }));
    if (all.n !== 2 || !/JazakAllahu khayran for your support/.test(all.txt) || all.p !== 2) throw new Error('print all failed: ' + JSON.stringify(all).slice(0, 200));
    await t.shot('06-yearend-review');
    await page.click('#dlg [data-act="wzFinish"]');
    await waitClosed();
    const r = (await manage()).gvReceiptBatches;
    if (r.length !== 1 || r[0].donorCount !== 2 || r[0].message !== 'JazakAllahu khayran for your support.') throw new Error('statement run not saved: ' + JSON.stringify(r));
    await poll(async () => (await card()) === '', 'checklist still shown after every item is done: ' + (await card()));
    await t.shot('06-overview');
  });

  await t.step('monthly plan, donor edit, void, cancel pledge, close campaign', async () => {
    let m = await manage();
    const bilal = m.gvDonors.find((d) => d.name === 'Bilal Rashid');
    must(await t.m('GvUpdateDonor', { id: bilal.id, name: 'Bilal Rashid', email: 'bilal.r@example.com', phone: '(408) 555-0101', notes: null }), 'update donor');
    denied(await t.m('GvCreatePlan', { donorId: bilal.id, fundId, amountCents: 5000, designation: 'zakat', dayOfMonth: 1 }), 'zakat plan on a non-zakat fund');
    const plan = must(await t.m('GvCreatePlan', { donorId: bilal.id, fundId, amountCents: 5000, designation: 'general', dayOfMonth: 1 }), 'create plan').gvPlan_insert.id;
    must(await t.m('GvRecordPlanPayment', { planId: plan, donorId: bilal.id, fundId, amountCents: 5000, designation: 'general', method: 'cash', checkNumber: null, receivedOn: '2026-11-27' }), 'plan payment');
    must(await t.m('GvSetPlanStatus', { id: plan, status: 'paused' }), 'pause plan');
    denied(await t.m('GvRecordPlanPayment', { planId: plan, donorId: bilal.id, fundId, amountCents: 5000, designation: 'general', method: 'cash', checkNumber: null, receivedOn: '2026-11-27' }), 'payment on a paused plan');
    m = await manage();
    if (m.gvDonors.find((d) => d.id === bilal.id).email !== 'bilal.r@example.com') throw new Error('donor not updated');
    const g = m.gvGifts.find((x) => x.plan && x.plan.id === plan);
    must(await t.m('GvVoidGift', { id: g.id }), 'void gift');
    must(await t.m('GvCancelPledge', { id: m.gvPledges.find((p) => p.event === 'Fundraising dinner').id }), 'cancel pledge');
    const zid = must(await t.m('GvCreateFund', { name: 'Old drive', story: null, goalCents: 10000, endsOn: null, zakatEligible: false, featured: false }), 'fund').gvFund_insert.id;
    must(await t.m('GvSetFundStatus', { id: zid, status: 'closed' }), 'close fund');
    denied(await t.m('GvDonate', { fundId: zid, amountCents: 5000, feeCents: 0, designation: 'general', frequency: 'once', anonymous: false, dedicationType: '', dedicationName: '', donorName: 'X', donorEmail: 'x@example.org', receivedOn: '2026-11-27' }), 'donation to a closed campaign');
    m = await manage();
    if (m.gvGifts.find((x) => x.id === g.id).status !== 'void') throw new Error('gift not void');
    await page.evaluate(() => { MH.invalidate('giving.'); MH.render(); });
  });

  await t.step('pledges: record reminders for every overdue pledge at once', async () => {
    const m = await manage();
    const sara = m.gvDonors.find((d) => d.name === 'Sara Mahmoud');
    const pid = must(await t.m('GvCreatePledge', { donorId: sara.id, fundId, event: 'Masjid expansion', amountCents: 20000, dueOn: '2026-01-31' }), 'overdue pledge').gvPledge_insert.id;
    await page.evaluate(() => MH.refresh('giving.'));
    await fire('gv_tab', { v: 'pledges' });
    await page.waitForSelector('#main [data-act="gv_remindAll"]', { timeout: 15000 });
    await page.click('#main [data-act="gv_remindAll"]');
    await poll(async () => !!(await manage()).gvPledges.find((p) => p.id === pid).lastRemindedAt, 'bulk reminder not recorded');
  });

  await t.step('cross-organization ids are denied', async () => {
    const m = await manage();
    const donorId = m.gvDonors[0].id;
    denied(await t.m('GvRecordGift', { orgId: t.otherOrgId, donorId, fundId, amountCents: 100, designation: 'general', method: 'cash', checkNumber: null, receivedOn: '2026-11-27', dedicationType: null, dedicationName: null }), 'gift with another org\'s donor and fund');
    denied(await t.m('GvUpdateFund', { orgId: t.otherOrgId, id: fundId, name: 'Hijacked', story: null, goalCents: 100, endsOn: null, zakatEligible: false, featured: false }), 'update another org\'s fund');
    denied(await t.m('GvVoidGift', { orgId: t.otherOrgId, id: m.gvGifts[0].id }), 'void another org\'s gift');
    denied(await t.m('GvCloseBatch', { orgId: t.otherOrgId, id: m.gvBatches[0].id, giftCount: 0, totalCents: 0 }), 'close another org\'s deposit');
    denied(await t.m('GvCreateBatch', { orgId: t.otherOrgId, fundId, depositOn: '2026-11-27', method: 'cash', designation: 'general', expectedCents: 1000, countedBy: null }), 'deposit into another org\'s fund');
    const f = (await t.q('GvFunds', {})).data.gvFunds.find((x) => x.id === fundId);
    if (f.name !== 'Winter coat drive') throw new Error('fund was changed cross-org');
  });

  await t.step('demo sample data can be added', async () => {
    must(await t.m('GvSeedDemo', {}), 'GvSeedDemo');
    const f = (await t.q('GvFunds', {})).data.gvFunds;
    if (!f.find((x) => x.name === 'New classroom wing')) throw new Error('seed funds missing');
    await page.evaluate(() => { MH.invalidate('giving.'); MH.render(); });
    await t.waitText(/Giving/);
  });

  await t.step('a view-only user can see campaigns but cannot write or read donors', async () => {
    await page.evaluate(() => MH.closeDlg());
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    await t.go('giving');
    await t.waitText(/Winter coat drive/);
    denied(await t.m('GvCreateFund', { name: 'Nope', story: null, goalCents: 10000, endsOn: null, zakatEligible: false, featured: false }), 'viewer creating a fund');
    denied(await t.m('GvRecordAnonGift', { fundId, amountCents: 100, designation: 'general', method: 'cash', checkNumber: null, receivedOn: '2026-11-27', dedicationType: null, dedicationName: null }), 'viewer recording a gift');
    denied(await t.q('GvManage', {}), 'viewer reading donors');
    denied(await t.m('GvCreateBatch', { fundId, depositOn: '2026-11-27', method: 'cash', designation: 'general', expectedCents: 1000, countedBy: null }), 'viewer starting a deposit');
    await page.click('[data-act="gv_mode"][data-v="manage"]');
    const tabs = (await page.textContent('#main .tabs')).replace(/\s+/g, ' ');
    if (/Donors|Transactions|Deposits/.test(tabs)) throw new Error('viewer sees staff tabs: ' + tabs);
    await t.shot('07-viewer');
  });
};
