/* Giving module end-to-end test: real SQL Connect data, access rules and the public donation intent. */
module.exports = async function (t) {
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
  let fundId, zakatId;

  await t.step('empty state for a new organization', async () => {
    await t.go('giving');
    await t.waitText(/No campaigns yet/);
    await t.shot('01-empty');
  });

  await t.step('create a campaign from the empty state', async () => {
    await page.click('#main [data-act="gv_campNew"]');
    await page.click('#dlg [data-act="gv_campSave"]');
    await waitDlg(/Enter a campaign name/);
    await page.fill('#gv_kName', 'Winter coat drive');
    await page.fill('#gv_kGoal', '5000');
    await page.fill('#gv_kStory', 'Warm coats for families this winter.');
    await page.click('#dlg [data-act="gv_campSave"]');
    await waitClosed();
    await t.waitText(/Winter coat drive.*\$5,000/);
    const f = (await t.q('GvFunds', {})).data.gvFunds;
    fundId = f.find((x) => x.name === 'Winter coat drive').id;
    if (f.find((x) => x.id === fundId).goalCents !== 500000) throw new Error('goal not stored in cents');
    await t.shot('02-campaign');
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

  await t.step('year-end statements come from real gifts', async () => {
    await page.click('[data-act="gv_tab"][data-v="overview"]');
    await page.click('#main [data-act="gv_yearEnd"]');
    await waitDlg(/Bilal Rashid.*Sara Mahmoud|Sara Mahmoud.*Bilal Rashid/);
    await clickDlg('[data-act="gv_stmt"]');
    await waitDlg(/Giving statement/);
    await clickDlg('.dlg-foot [data-act="gv_yearEnd"]');
    await waitDlg(/One statement per donor/);
    await clickDlg('[data-act="gv_yeSave"]');
    await waitClosed();
    const b = (await manage()).gvReceiptBatches;
    if (b.length !== 1 || b[0].donorCount !== 2) throw new Error('statement run not saved: ' + JSON.stringify(b));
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
    must(await t.m('GvCancelPledge', { id: m.gvPledges[0].id }), 'cancel pledge');
    const zid = must(await t.m('GvCreateFund', { name: 'Old drive', story: null, goalCents: 10000, endsOn: null, zakatEligible: false, featured: false }), 'fund').gvFund_insert.id;
    must(await t.m('GvSetFundStatus', { id: zid, status: 'closed' }), 'close fund');
    denied(await t.m('GvDonate', { fundId: zid, amountCents: 5000, feeCents: 0, designation: 'general', frequency: 'once', anonymous: false, dedicationType: '', dedicationName: '', donorName: 'X', donorEmail: 'x@example.org', receivedOn: '2026-11-27' }), 'donation to a closed campaign');
    m = await manage();
    if (m.gvGifts.find((x) => x.id === g.id).status !== 'void') throw new Error('gift not void');
    await page.evaluate(() => { MH.invalidate('giving.'); MH.render(); });
  });

  await t.step('cross-organization ids are denied', async () => {
    const m = await manage();
    const donorId = m.gvDonors[0].id;
    denied(await t.m('GvRecordGift', { orgId: t.otherOrgId, donorId, fundId, amountCents: 100, designation: 'general', method: 'cash', checkNumber: null, receivedOn: '2026-11-27', dedicationType: null, dedicationName: null }), 'gift with another org\'s donor and fund');
    denied(await t.m('GvUpdateFund', { orgId: t.otherOrgId, id: fundId, name: 'Hijacked', story: null, goalCents: 100, endsOn: null, zakatEligible: false, featured: false }), 'update another org\'s fund');
    denied(await t.m('GvVoidGift', { orgId: t.otherOrgId, id: m.gvGifts[0].id }), 'void another org\'s gift');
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
    await page.click('[data-act="gv_mode"][data-v="manage"]');
    const tabs = (await page.textContent('#main .tabs')).replace(/\s+/g, ' ');
    if (/Donors|Transactions/.test(tabs)) throw new Error('viewer sees staff tabs: ' + tabs);
    await t.shot('07-viewer');
  });
};
