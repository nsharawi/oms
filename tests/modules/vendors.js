/* Vendors and purchasing end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [vn-test] pointer click blocked on', sel, '-', String(e.message).split('\n').slice(-2).join(' ')); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 300)); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const act = async (name, data = {}) => { await page.evaluate(([n, d]) => { const b = document.createElement('button'); b.dataset.act = n; for (const k in d) b.dataset[k] = d[k]; document.body.appendChild(b); b.click(); b.remove(); }, [name, data]); await page.waitForTimeout(300); };
  const tab = (v) => act('vn_tab', { v });
  const data = async (orgId) => { const r = await t.q('VnData', orgId ? { orgId } : {}); if (!r.ok) throw new Error('VnData: ' + r.error); return r.data; };
  const must = async (op, vars) => { const r = await t.m(op, vars); if (!r.ok) throw new Error(op + ': ' + r.error); return r.data; };
  const pad = (n) => String(n).padStart(2, '0');
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  // Signing out clears the remembered organization, so pick the test organization again after signing back in.
  const asAdmin = async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
  };
  let vendorId, v2, v3, blockedId, req1, req2, orderId;

  await step('empty states for a new organization', async () => {
    await t.go('vendors');
    await t.waitText(/No vendors yet/);
    await tab('req'); await t.waitText(/No purchase requests yet/);
    await tab('po'); await t.waitText(/No purchase orders yet/);
    await tab('con'); await t.waitText(/No contracts yet/);
    await tab('dir');
    await t.shot('empty');
  });

  await step('add a vendor (validation, then save) with W-9 status only', async () => {
    await click('.page-head [data-act="vn_newvendor"]');
    await click('[data-act="vn_savevendor"]');
    await waitDlg(/Enter the vendor.s name/);
    await page.fill('#vn_f_name', 'Crescent Facility Services');
    await page.fill('#vn_f_ph', '(408) 555-0141');
    await page.fill('#vn_f_email', 'not-an-email');
    await page.selectOption('#vn_f_w9', 'received');
    await page.waitForSelector('#vn_f_w9on');
    await click('[data-act="vn_savevendor"]');
    await waitDlg(/Enter an email like/);
    await page.fill('#vn_f_email', 'service@crescent.example');
    await page.fill('#vn_f_w9on', day(-3));
    await click('[data-act="vn_savevendor"]');
    await dlgClosed();
    await t.waitText(/Crescent Facility Services/);
    const d = await data();
    const v = d.vnVendors.find((x) => x.name === 'Crescent Facility Services');
    if (!v || v.w9Status !== 'received' || !v.w9On) throw new Error('vendor not saved: ' + JSON.stringify(v));
    vendorId = v.id;
  });

  await step('vendor page: insurance certificate with expiry warning, contact and auto-renew contract', async () => {
    await click(`[data-act="vn_ven"][data-id="${vendorId}"]`);
    await click('[data-act="vn_newins"]');
    await page.fill('#vn_f_ii', 'Sample Mutual Insurance');
    await click('[data-act="vn_saveins"]');
    await waitDlg(/Enter the expiration date/);
    await page.fill('#vn_f_ie', day(10));
    await page.fill('#vn_f_il', '$1,000,000 each occurrence');
    await click('[data-act="vn_saveins"]');
    await dlgClosed();
    await t.waitText(/General liability.*Expires/);
    await click('[data-act="vn_newcontact"]');
    await page.fill('#vn_f_cn', 'Tariq Hassan');
    await page.fill('#vn_f_cp', '(408) 555-0151');
    await click('[data-act="vn_savecontact"]');
    await dlgClosed();
    await t.waitText(/Tariq Hassan.*Primary/);
    await click('[data-act="vn_newcon"]');
    await page.fill('#vn_f_kt', 'Weekly janitorial service');
    await click('[data-act="vn_fsw"][data-k="kauto"]');
    await page.waitForSelector('#vn_f_kn');
    await click('[data-act="vn_savecon"]');
    await waitDlg(/needs an end date/);
    await page.fill('#vn_f_ke', day(40));
    await page.fill('#vn_f_kval', '18000');
    await click('[data-act="vn_savecon"]');
    await dlgClosed();
    await t.waitText(/Weekly janitorial service.*Give notice by/);
    await t.shot('vendor');
  });

  await step('more vendors for quotes; a blocked vendor cannot be quoted', async () => {
    v2 = (await must('VnCreateVendor', { name: 'Second Supply', category: 'events', status: 'active', w9Status: 'none' })).vnVendor_insert.id;
    v3 = (await must('VnCreateVendor', { name: 'Third Supply', category: 'events', status: 'active', w9Status: 'none' })).vnVendor_insert.id;
    blockedId = (await must('VnCreateVendor', { name: 'Unreliable Roofing', category: 'construction', status: 'active', w9Status: 'none' })).vnVendor_insert.id;
    const nb = await t.m('VnSetVendorStatus', { id: blockedId, status: 'blocked', reason: null });
    if (nb.ok) throw new Error('blocked a vendor without a reason');
    await must('VnSetVendorStatus', { id: blockedId, status: 'blocked', reason: 'Left a job unfinished' });
  });

  await step('purchase request: create with items, add a line, submit; requester cannot approve', async () => {
    await act('vn_back'); await tab('req');
    await click('.page-head [data-act="vn_newreq"]');
    await click('[data-act="vn_savereq"]');
    await waitDlg(/Say what you need/);
    await page.fill('#vn_f_rt', 'Folding tables for the hall');
    await page.selectOption('#vn_f_rv', vendorId);
    await page.fill('#vn_f_d0', 'Folding table, 6 ft');
    await page.fill('#vn_f_q0', '10');
    await page.fill('#vn_f_u0', '189');
    await click('[data-act="vn_savereq"]');
    await dlgClosed();
    await t.waitText(/Folding tables for the hall.*\$1,890/);
    await page.fill('#vn_f_ld', 'Table cart');
    await page.fill('#vn_f_lu', '110');
    await click('[data-act="vn_addline"]');
    await t.waitText(/Table cart.*\$2,000/);
    await click('[data-act="vn_submit"]');
    await waitDlg(/purchasing manager/);
    await click('[data-act="vn_submitok"]');
    await dlgClosed();
    await t.waitText(/Waiting for another approver/);
    const d = await data();
    const r = d.vnRequests.find((x) => x.title === 'Folding tables for the hall');
    if (!r || r.status !== 'pending' || r.approverLevel !== 'manage' || r.totalCents !== 200000 || r.number !== 1) throw new Error('request not submitted right: ' + JSON.stringify(r));
    req1 = r.id;
    const own = await t.m('VnDecideRequestMgr', { id: req1, round: 1, decision: 'approved', note: '' });
    if (own.ok || !/own request/.test(own.error)) throw new Error('requester approved their own request: ' + JSON.stringify(own));
    await t.shot('request');
  });

  await step('quote rules above the threshold are enforced on the server', async () => {
    req2 = (await must('VnCreateRequest', { title: 'Hall stage rental', category: 'events', neededBy: null, justification: null })).vnRequest_insert.id;
    await must('VnAddLine', { requestId: req2, description: 'Stage rental, 3 days', qty: 1, unitCents: 600000, lineCents: 600000 });
    const bad = await t.m('VnAddLine', { requestId: req2, description: 'Bad math', qty: 2, unitCents: 100, lineCents: 1 });
    if (bad.ok) throw new Error('accepted a line whose total does not match');
    const lie = await t.m('VnSubmitRequest', { id: req2, total: 600000, quotesNeeded: false, manager: true, dual: false, soleSource: null });
    if (lie.ok) throw new Error('skipped the quote rule by claiming none was needed');
    const nq = await t.m('VnSubmitRequest', { id: req2, total: 600000, quotesNeeded: true, manager: true, dual: false, soleSource: null });
    if (nq.ok) throw new Error('submitted without quotes or a vendor');
    const bq = await t.m('VnAddQuote', { requestId: req2, vendorId: blockedId, amountCents: 500000, validUntil: null, notes: null });
    if (bq.ok) throw new Error('quoted a blocked vendor');
    await must('VnAddQuote', { requestId: req2, vendorId: vendorId, amountCents: 640000, validUntil: null, notes: null });
    await must('VnAddQuote', { requestId: req2, vendorId: v2, amountCents: 600000, validUntil: day(30), notes: 'Includes setup' });
    await must('VnAddQuote', { requestId: req2, vendorId: v3, amountCents: 655000, validUntil: null, notes: null });
    const q = (await data()).vnQuotes.find((x) => x.request.id === req2 && x.vendor.id === v2);
    await page.evaluate(() => { MH.invalidate('vendors.'); MH.render(); });
    await act('vn_req', { id: req2 });
    await t.waitText(/Hall stage rental.*Quotes/);
    await click(`[data-act="vn_choose"][data-id="${q.id}"]`);
    await waitDlg(/Second Supply/);
    await click('[data-act="vn_chooseok"]');
    await dlgClosed();
    await t.waitText(/Chosen/);
    await click('[data-act="vn_submit"]');
    await click('[data-act="vn_submitok"]');
    await dlgClosed();
    await t.waitText(/Waiting for another approver/);
    const r = (await data()).vnRequests.find((x) => x.id === req2);
    if (r.status !== 'pending' || !r.quotesNeeded || r.vendor.id !== v2) throw new Error('quoted request not submitted right: ' + JSON.stringify(r));
  });

  await step('a different manager approves one request and returns the other', async () => {
    const em = 'approver-vendors@example.org', pw = 'test-pass-appr';
    const uid = await t.mkUser(em, pw);
    await must('SetAccess', { orgId: t.orgId, userUid: uid, module: 'vendors', level: 'manage', email: null });
    await t.signInAs(em, pw);
    await t.waitText(/Assalamu alaikum/);
    await t.go('vendors'); await tab('req');
    await t.waitText(/Needs your approval/);
    await act('vn_req', { id: req1 });
    await click('[data-act="vn_decide"][data-v="approved"]');
    await click('[data-act="vn_decideok"]');
    await dlgClosed();
    await t.waitText(/Decisions.*Approved/);
    await act('vn_req', { id: req2 });
    await click('[data-act="vn_decide"][data-v="returned"]');
    await click('[data-act="vn_decideok"]');
    await waitDlg(/Write a short note/);
    await page.fill('#vn_f_dn', 'Please confirm the setup time.');
    await click('[data-act="vn_decideok"]');
    await dlgClosed();
    await t.waitText(/Returned for changes/);
    const again = await t.m('VnDecideRequestMgr', { id: req1, round: 1, decision: 'approved', note: '' });
    if (again.ok) throw new Error('decided twice on the same request');
  });

  await step('issue the purchase order with the next PO number, receive partly then fully', async () => {
    await asAdmin();
    await t.go('vendors'); await tab('req');
    await t.waitText(/Folding tables for the hall/);
    await act('vn_req', { id: req1 });
    await t.waitText(/Decisions.*Approved/);
    await click('[data-act="vn_issue"]');
    await page.fill('#vn_f_oe', day(5));
    await click('[data-act="vn_issueok"]');
    await dlgClosed();
    await t.waitText(/PO-1001/);
    const d = await data();
    const o = d.vnOrders.find((x) => x.request.id === req1);
    if (!o || o.number !== 1001 || o.totalCents !== 200000 || o.status !== 'issued') throw new Error('order not issued right: ' + JSON.stringify(o));
    orderId = o.id;
    const dup = await t.m('VnIssueOrder', { requestId: req1, expectedOn: null, shipTo: null, notes: null });
    if (dup.ok) throw new Error('issued a second order for the same request');
    const lines = d.vnRequestLines.filter((x) => x.request.id === req1);
    const tables = lines.find((x) => x.qty === 10), cart = lines.find((x) => x.qty === 1);
    await click('[data-act="vn_receive"]');
    await page.fill(`#vn_f_rq_${tables.id}`, '4');
    await page.fill(`#vn_f_rq_${cart.id}`, '0');
    await click('[data-act="vn_receiveok"]');
    await dlgClosed();
    await t.waitText(/Partly received.*5 of 11 received|Partly received/);
    const over = await t.m('VnReceive', { orderId, requestId: req1, lineId: tables.id, qty: 7, receivedOn: day(0), note: null });
    if (over.ok) throw new Error('received more than was ordered');
    await click('[data-act="vn_receive"]');
    await click('[data-act="vn_receiveok"]');
    await dlgClosed();
    await t.waitText(/Close order/);
    const o2 = (await data()).vnOrders.find((x) => x.id === orderId);
    if (o2.status !== 'received' || o2.qtyReceived !== 11) throw new Error('order not received: ' + JSON.stringify(o2));
    await t.shot('order');
  });

  await step('rate the vendor and close the order', async () => {
    await click('[data-act="vn_review"]');
    await click('[data-act="vn_reviewok"]');
    await waitDlg(/Pick 1 to 5 stars/);
    await click('[data-act="vn_star"][data-v="5"]');
    await click('[data-act="vn_reviewok"]');
    await dlgClosed();
    await click('[data-act="vn_closepo"]');
    await click('[data-act="vn_closeok"]');
    await dlgClosed();
    await t.waitText(/Closed/);
    const d = await data();
    if (!d.vnReviews.some((x) => x.po.id === orderId && x.rating === 5)) throw new Error('rating not saved');
    if (d.vnOrders.find((x) => x.id === orderId).status !== 'closed') throw new Error('order not closed');
  });

  await step('spending by vendor and purchasing rules', async () => {
    await act('vn_back'); await tab('spend');
    await t.waitText(/Ordered on purchase orders.*\$2,000.*Crescent Facility Services/);
    await t.shot('spend');
    await click('[data-act="vn_settings"]');
    await page.fill('#vn_f_sd', '50');
    await click('[data-act="vn_savesettings"]');
    await waitDlg(/at least the manager approval amount/);
    await page.fill('#vn_f_sd', '10000');
    await page.fill('#vn_f_sq', '2500');
    await click('[data-act="vn_savesettings"]');
    await dlgClosed();
    const s = (await data()).vnSettings[0];
    if (!s || s.quoteCents !== 250000) throw new Error('rules not saved: ' + JSON.stringify(s));
  });

  await step('view-only member can read but not write', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.q('VnData', { orgId: t.orgId });
    if (!r.ok) throw new Error('viewer could not read: ' + r.error);
    const w = await t.m('VnCreateVendor', { orgId: t.orgId, name: 'Should Fail', category: 'other', status: 'active', w9Status: 'none' });
    if (w.ok) throw new Error('viewer created a vendor');
    const s = await t.m('VnSaveSettings', { orgId: t.orgId, quoteCents: 0, managerCents: 0, dualCents: 0, poPrefix: '', poStart: 1 });
    if (s.ok) throw new Error('viewer changed purchasing rules');
    const c = await t.m('VnCreateRequest', { orgId: t.orgId, title: 'Should fail', category: 'other' });
    if (c.ok) throw new Error('viewer created a request');
    await t.go('vendors');
    await t.waitText(/Crescent Facility Services/);
    if (await page.$('.page-head [data-act="vn_newvendor"]')) throw new Error('viewer sees Add vendor');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    const o = t.otherOrgId;
    const a = await t.m('VnUpdateVendor', { orgId: o, id: vendorId, name: 'Hijack', category: 'other', w9Status: 'none' });
    if (a.ok) throw new Error('updated a vendor through another organization');
    const b = await t.m('VnDecideRequestMgr', { orgId: o, id: req2, round: 1, decision: 'approved', note: '' });
    if (b.ok) throw new Error('decided on a request through another organization');
    const c = await t.m('VnAddLine', { orgId: o, requestId: req2, description: 'Sneaky', qty: 1, unitCents: 1, lineCents: 1 });
    if (c.ok) throw new Error('added a line through another organization');
    const d = await t.m('VnSetVendorStatus', { orgId: o, id: vendorId, status: 'blocked', reason: 'Hijack attempt' });
    if (d.ok) throw new Error('blocked a vendor through another organization');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('VnSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await data(t.otherOrgId);
    if (d.vnVendors.length < 5 || d.vnOrders.length < 2 || d.vnRequests.length < 4) throw new Error('seed data missing');
  });
};
