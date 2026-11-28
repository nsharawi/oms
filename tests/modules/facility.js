/* Facility end-to-end test: real SQL Connect schema, connector rules and the module UI. */
const iso = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => iso(new Date(Date.now() + n * 864e5));

module.exports = async function (t) {
  const { page } = t;
  // Text of the open dialog only (a closed dialog keeps its old markup).
  const dlgText = async () => (await page.evaluate(() => { const d = document.getElementById('dlg'); return d && d.classList.contains('on') ? d.textContent : ''; })).replace(/\s+/g, ' ');
  // Click the first visible element that matches (the section rail and the chip row share data-act).
  const act = async (sel) => {
    const ok = await page.evaluate((s) => {
      const el = [...document.querySelectorAll(s)].find((e) => e.offsetParent !== null) || document.querySelector(s);
      if (!el) return false; el.click(); return true;
    }, sel);
    if (!ok) throw new Error('missing ' + sel);
    await page.waitForTimeout(200);
  };
  const waitDlg = async (re, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); }
    throw new Error('timeout waiting for dialog ' + re + ' — shows: ' + (await dlgText()).slice(0, 200));
  };
  const dlgClosed = async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) { if (!(await page.evaluate(() => document.getElementById('dlg').classList.contains('on')))) return; await page.waitForTimeout(250); }
    throw new Error('dialog did not close: ' + (await dlgText()).slice(0, 200));
  };
  const load = async (orgId) => { const r = await t.q('FcLoad', { orgId }); if (!r.ok) throw new Error('FcLoad: ' + r.error); return r.data; };
  const signOut = async () => {
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'signOut'; document.body.appendChild(b); b.click(); b.remove(); });
    await t.waitText(/Sign in/);
  };
  const goFc = async () => { await t.go('facility'); await page.waitForSelector('[data-act="fc_sec"]', { state: 'attached', timeout: 20000 }); };
  // Sign in and open the test organization (the core remembers the chosen organization in localStorage).
  const signInTo = async (u) => {
    if (await page.evaluate(() => !!(window.MH && MH.user))) await signOut();
    await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId);
    await page.evaluate(([e, p]) => window.__omsTest.signIn(e, p), [u.email, u.password]);
    await page.waitForFunction((id) => window.MH && MH.user && MH.org && MH.org.id === id, t.orgId, { timeout: 20000 });
  };
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await fn(); if (r) return r; await page.waitForTimeout(250); } throw new Error('timeout: ' + what); };
  const fire = (name, data = {}) => page.evaluate(([n, d]) => { const b = document.createElement('button'); b.dataset.act = n; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [name, data]);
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
  const localDay = (n) => page.evaluate((k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, n);
  const next = () => act('#dlg [data-act="wzNext"]');
  let woId = null, roomId = null;

  await t.step('empty organization shows the set-up empty state', async () => {
    await goFc();
    await t.waitText(/Set up your facility/);
    await t.waitText(/Get started with Facility.*0 of 5 done.*Add your buildings and rooms/);
    await act('[data-act="fc_sec"][data-v="loc"]');
    await t.waitText(/No rooms yet/);
    await act('[data-act="fc_sec"][data-v="wo"]');
    await t.waitText(/No work orders yet/);
    await t.shot('01-empty');
  });

  await t.step('create a building and a room in the UI (validation, then saved)', async () => {
    await act('[data-act="fc_sec"][data-v="loc"]');
    await act('[data-act="fc_bldNew"]');
    await act('[data-act="fc_bldSave"]');
    if (!(await page.$('#dlg .tf.err'))) throw new Error('empty building name was accepted');
    await page.fill('#fc_f_name', 'Main building');
    await page.press('#fc_f_name', 'Enter');
    await dlgClosed();
    await t.waitText(/Add the rooms of your buildings/);
    if (!(await load(t.orgId)).fcBuildings.some((b) => b.name === 'Main building')) throw new Error('building not saved');
    await act('[data-act="fc_roomNew"]');
    await page.fill('#fc_f_name', 'Main prayer hall');
    await page.fill('#fc_f_floor', 'Ground floor');
    await page.selectOption('#fc_f_kind', 'prayer');
    await page.fill('#fc_f_cap', '400');
    await act('[data-act="fc_roomSave"]');
    await dlgClosed();
    await t.waitText(/Main prayer hall/);
  });

  await t.step('campus wizard: validation, room picks, review, then the building and rooms are saved', async () => {
    await fire('fc_wzCampus');
    await waitDlg(/Set up buildings and rooms.*Building/);
    await page.fill('#fc_w_bname', '');
    await next();
    if (!(await page.$('#dlg .tf.err'))) throw new Error('empty building name was accepted');
    await page.fill('#fc_w_bname', 'Annex');
    await page.fill('#fc_w_floor', 'First floor');
    await next();
    await waitDlg(/Tick the rooms/);
    for (const k of ['prayer', 'sisters', 'wuduM', 'wuduW', 'rest', 'office', 'hall', 'class']) await act(`#dlg [data-act="fc_wzTog"][data-k="${k}"]`);
    await next();
    if (!(await page.$('#dlg .fc_ferr'))) throw new Error('no rooms ticked was accepted');
    await act('#dlg [data-act="fc_wzTog"][data-k="hall"]');
    await act('#dlg [data-act="fc_wzTog"][data-k="class"]');
    await page.fill('#fc_w_classes', '2');
    await next();
    await waitDlg(/Check your answers.*Annex.*First floor.*3 rooms.*Multipurpose hall.*Classroom 1.*Classroom 2/);
    await act('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Multipurpose hall/);
    const d = await load(t.orgId);
    const b = d.fcBuildings.find((x) => x.name === 'Annex');
    const rs = b ? d.fcRooms.filter((r) => r.building.id === b.id) : [];
    if (rs.length !== 3 || !rs.every((r) => r.floor === 'First floor') || !rs.find((r) => r.name === 'Multipurpose hall').bookable) throw new Error('campus rooms not saved: ' + JSON.stringify(rs));
    const ob = await page.evaluate(() => MH.onboardingCard('facility'));
    if (!/1 of 5 done/.test(ob)) throw new Error('set-up checklist progress: ' + ob.replace(/<[^>]+>/g, ' ').slice(0, 200));
    await t.shot('01b-campus');
  });

  await t.step('work order wizard: validation, priority sets the due date, review, then saved with its checklist', async () => {
    await act('[data-act="fc_sec"][data-v="wo"]');
    await act('#main [data-act="fc_woNew"]');
    await waitDlg(/New work order.*The problem/);
    await next();
    if (!(await page.$('#dlg .tf.err'))) throw new Error('empty work order was accepted');
    await page.fill('#fc_w_title', 'Replace hall light');
    await page.selectOption('#fc_w_room', { index: 1 });
    await next();
    await waitDlg(/Priority and who/);
    if ((await page.inputValue('#fc_w_due')) !== (await localDay(3))) throw new Error('medium priority is not due in 3 days');
    await page.selectOption('#fc_w_pri', 'high');
    if ((await page.inputValue('#fc_w_due')) !== (await localDay(0))) throw new Error('high priority did not move the due date to today');
    await page.fill('#fc_w_who', 'Hamza Ali');
    await next();
    await waitDlg(/Checklist and photos.*Photos and documents/);
    await page.fill('#fc_w_steps', 'Turn off breaker\nReplace bulb');
    await next();
    await waitDlg(/Check your answers.*Replace hall light.*High.*Hamza Ali.*2 steps/);
    await act('#dlg [data-act="wzFinish"]');
    await waitDlg(/WO-0001.*Replace hall light/, 20000);
    if (!(await page.$('#dlg .fl-card')) || !/Photos and documents/.test(await dlgText())) throw new Error('no files card on the work order');
    await page.evaluate(() => MH.closeDlg());
    await t.waitText(/Replace hall light/);
    const d = await load(t.orgId);
    const w = d.fcWorkOrders.find((x) => x.title === 'Replace hall light');
    if (!w || w.status !== 'open') throw new Error('work order not saved: ' + JSON.stringify(d.fcWorkOrders));
    woId = w.id; roomId = w.room && w.room.id;
    const steps = d.fcWoSteps.filter((s) => s.wo.id === woId);
    if (steps.length !== 2) throw new Error('expected 2 checklist steps, got ' + steps.length);
    await t.shot('02-wo-list');
  });

  await t.step('work order dialog: comment and checklist persist; sign-off blocked until steps are done', async () => {
    await act('#main [data-act="fc_wo"]');
    await waitDlg(/Replace hall light/);
    await page.fill('#fc_cm', 'Bought bulbs');
    await page.evaluate(() => MH.refresh('facility.'));
    await page.waitForTimeout(1500);
    if ((await page.inputValue('#fc_cm')) !== 'Bought bulbs') throw new Error('a background refresh wiped the comment being typed');
    await act('#dlg [data-act="fc_cmt"]');
    await waitDlg(/Bought bulbs/);
    await until(async () => (await page.inputValue('#fc_cm')) === '', 'comment box cleared after posting');
    await act('#dlg [data-act="fc_woSt"][data-s="done"]');
    if (await page.$('[data-act="fc_fset"][data-k="ok"][aria-checked="false"]')) await act('[data-act="fc_fset"][data-k="ok"]');
    await act('[data-act="fc_signSave"]');
    await page.waitForTimeout(1500);
    const d = await load(t.orgId);
    if (d.fcWorkOrders.find((x) => x.id === woId).status === 'done') throw new Error('work order closed with unfinished steps');
    if (!d.fcWoComments.some((c) => c.wo.id === woId && c.text === 'Bought bulbs')) throw new Error('comment not saved');
    await page.evaluate(() => MH.closeDlg());
  });

  await t.step('edit a work order and finish it (writes change-log entries)', async () => {
    const r = await t.m('FcUpdateWorkOrder', { id: woId, title: 'Replace hall lights', priority: 'high', kind: 'repair', roomId, team: 'maint', dueOn: inDays(2), recur: 'none', assignee: 'Hamza Ali' });
    if (!r.ok) throw new Error('update: ' + r.error);
    let d = await load(t.orgId);
    for (const s of d.fcWoSteps.filter((x) => x.wo.id === woId)) {
      const x = await t.m('FcSetWoStep', { id: s.id, done: true }); if (!x.ok) throw new Error('step: ' + x.error);
    }
    const c = await t.m('FcCompleteWorkOrder', { id: woId, signedBy: 'Hamza Ali', doneOn: inDays(0) });
    if (!c.ok) throw new Error('complete: ' + c.error);
    d = await load(t.orgId);
    const w = d.fcWorkOrders.find((x) => x.id === woId);
    if (w.title !== 'Replace hall lights' || w.priority !== 'high' || w.status !== 'done' || w.signedBy !== 'Hamza Ali') throw new Error('edit not saved: ' + JSON.stringify(w));
    const log = await t.q('AuditLog', { orgId: t.orgId });
    if (log.ok) {
      const s = JSON.stringify(log.data);
      if (!/wo\.create/.test(s) || !/wo\.update/.test(s)) throw new Error('change log is missing facility entries');
    }
  });

  await t.step('workflow card on a work order: an admin-defined workflow can be started; the Workflows page opens the record', async () => {
    const w = await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Facility repair request', description: '', module: 'facility', entity: 'workorder', template: 'repair' });
    if (!w.ok) throw new Error('workflow: ' + w.error);
    const s = await t.m('WfAddStatus', { orgId: t.orgId, workflowId: w.data.wfWorkflow_insert.id, name: 'Reported', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s.ok) throw new Error('status: ' + s.error);
    await page.evaluate(() => MH.invalidate('wf.'));
    await fire('wfOpenRecord', { m: 'facility', e: 'workorder', id: woId });
    await waitDlg(/WO-0001.*Photos and documents/);
    await waitDlg(/Workflow.*Start workflow/);
    await wfRepaintsInDlg('facility', 'workorder', woId, 'Started from another tab');
    await act('#dlg [data-act="wfStartFor"]');
    await waitDlg(/Facility repair request/);
    await t.shot('02b-wo-workflow');
    await page.evaluate(() => MH.closeDlg());
  });

  await t.step('inventory, PM, booking and compliance records save and list', async () => {
    const p = await t.m('FcAddPart', { name: 'Hand soap', category: 'rest', unit: 'bottles', unitCostCents: 450, minQty: 4, maxQty: 12, qty: 2, location: 'Janitor closet' });
    if (!p.ok) throw new Error('part: ' + p.error);
    const out = await t.m('FcStockOut', { id: p.data.fcPart_insert.id, qty: 5 });
    if (out.ok) throw new Error('stock went below zero');
    const pm = await t.m('FcAddPm', { title: 'Change AC filters', trigger: 'time', frequency: 'quarter', nextDue: inDays(10), leadDays: 7, roomId, priority: 'med', steps: 'Shut off unit\nSwap filter' });
    if (!pm.ok) throw new Error('pm: ' + pm.error);
    const bk = await t.m('FcAddBooking', { roomId, title: 'Youth halaqa', organizer: 'Br. Hamza', day: inDays(3), startMin: 1140, endMin: 1230, status: 'ok', kind: 'internal', people: 25, chairs: 25, tables: 2, av: false, partition: false, kitchen: false, setupMins: 15, teardownMins: 15 });
    if (!bk.ok) throw new Error('booking: ' + bk.error);
    const cp = await t.m('FcAddCompliance', { code: 'ca-ext', title: 'Fire extinguisher annual service', category: 'fire', months: 12, source: 'Cal. Code Regs. tit. 19 §575.1', verified: true });
    if (!cp.ok) throw new Error('compliance: ' + cp.error);
    const d = await load(t.orgId);
    if (d.fcParts.length !== 1 || d.fcPmSchedules.length !== 1 || d.fcBookings.length !== 1 || d.fcComplianceItems.length !== 1) throw new Error('records not listed');
    await page.evaluate(() => MH.invalidate('facility.'));
    await act('[data-act="fc_sec"][data-v="inv"]');
    await t.waitText(/Hand soap/);
  });

  await t.step('asset wizard: validation, resume after an accidental close, maintenance plan, review', async () => {
    await act('[data-act="fc_sec"][data-v="assets"]');
    await act('#main [data-act="fc_astNew"]');
    await waitDlg(/Add asset.*What it is/);
    await next();
    if (!(await page.$('#dlg .tf.err'))) throw new Error('empty asset was accepted');
    await page.fill('#fc_w_name', 'Rooftop AC 1');
    await page.selectOption('#fc_w_room', { index: 1 });
    await page.evaluate(() => MH.closeDlg());
    await act('#main [data-act="fc_astNew"]');
    await waitDlg(/Pick up where you left off/);
    await act('#dlg [data-act="wzResume"]');
    if ((await page.inputValue('#fc_w_name')) !== 'Rooftop AC 1') throw new Error('draft not resumed');
    await next();
    await waitDlg(/Purchase and warranty/);
    await page.fill('#fc_w_life', '0');
    await next();
    if (!(await page.$('#dlg .tf.err'))) throw new Error('a life of 0 years was accepted');
    await page.fill('#fc_w_life', '12');
    await next();
    await waitDlg(/Schedule preventive maintenance/);
    if (!/Rooftop AC 1/.test(await page.inputValue('#fc_w_pmt'))) throw new Error('schedule title not prefilled');
    await page.selectOption('#fc_w_freq', 'month');
    await page.fill('#fc_w_steps', 'Swap filter\nCheck drain');
    await next();
    await waitDlg(/Check your answers.*Rooftop AC 1.*Maintenance plan.*2 steps/);
    await act('#dlg [data-act="wzFinish"]');
    await waitDlg(/MH-0001.*Manuals and documents/, 20000);
    const d = await load(t.orgId);
    const a = d.fcAssets.find((x) => x.name === 'Rooftop AC 1');
    const pm = a && d.fcPmSchedules.find((p) => p.asset && p.asset.id === a.id);
    if (!a || a.lifeYears !== 12 || !pm || pm.frequency !== 'month' || pm.steps !== 'Swap filter\nCheck drain') throw new Error('asset or schedule not saved: ' + JSON.stringify([a, pm]));
    await page.evaluate(() => MH.closeDlg());
    // rooms, an asset, a work order, a booking and the compliance list now exist: the set-up checklist is complete and hides
    await until(async () => (await page.evaluate(() => MH.onboardingCard('facility'))) === '', 'set-up checklist hides when every item is done');
  });

  await t.step('booking wizard: event, room and time, setup, review; a second booking at the same time is refused', async () => {
    await act('[data-act="fc_sec"][data-v="book"]');
    await fire('fc_bkNew');
    await waitDlg(/Book a room.*The event/);
    await next();
    if (!(await page.$('#dlg .tf.err'))) throw new Error('empty booking was accepted');
    await page.fill('#fc_w_title', 'Sisters circle');
    await page.fill('#fc_w_org', 'Sisters committee');
    await page.fill('#fc_w_ppl', '15');
    await next();
    await waitDlg(/Room and time/);
    const rid = await page.inputValue('#fc_w_room');
    await page.fill('#fc_w_day', await localDay(5));
    await page.fill('#fc_w_s', '10:00');
    await page.fill('#fc_w_e', '11:00');
    await next();
    await waitDlg(/Setup requirements|setup team/);
    await page.fill('#fc_w_chairs', '15');
    await act('#dlg #fc_w_av');
    await next();
    await waitDlg(/Check your answers.*Sisters circle.*15 chairs/);
    await act('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    const d = await load(t.orgId);
    const b = d.fcBookings.find((x) => x.title === 'Sisters circle');
    if (!b || b.room.id !== rid || !b.av || b.chairs !== 15 || b.status !== 'ok') throw new Error('booking not saved: ' + JSON.stringify(b));
    if (d.fcWorkOrders.filter((w) => w.booking && w.booking.id === b.id).length !== 2) throw new Error('setup and teardown work orders not created');
    await t.waitText(/Sisters circle/);
    await fire('fc_bkNew');
    await waitDlg(/The event/);
    await page.fill('#fc_w_title', 'Board meeting');
    await page.fill('#fc_w_org', 'Board');
    await page.fill('#fc_w_ppl', '5');
    await next();
    await page.selectOption('#fc_w_room', rid);
    await page.fill('#fc_w_day', await localDay(5));
    await page.fill('#fc_w_s', '10:30');
    await page.fill('#fc_w_e', '11:30');
    await next();
    await waitDlg(/Room is booked for "Sisters circle"/);
    await page.evaluate(() => MH.closeDlg());
    if ((await load(t.orgId)).fcBookings.some((x) => x.title === 'Board meeting')) throw new Error('clashing booking was saved');
  });

  await t.step('bulk actions: select work orders, assign them together, then start them', async () => {
    await act('[data-act="fc_sec"][data-v="wo"]');
    await act('#main [data-act="fc_woF"][data-v="active"]');
    await act('#main [data-act="fc_selT"]');
    await act('#main [data-act="fc_selAll"]');
    const open = (await load(t.orgId)).fcWorkOrders.filter((w) => w.status !== 'done');
    await t.waitText(new RegExp(open.length + ' selected'));
    await act('#main [data-act="fc_bulkWho"]');
    await act('[data-act="fc_bulkWhoGo"]');
    if (!(await page.$('#dlg .tf.err'))) throw new Error('empty assignee was accepted');
    await page.fill('#fc_f_who', 'Yusuf');
    await page.press('#fc_f_who', 'Enter');
    await dlgClosed();
    await until(async () => (await load(t.orgId)).fcWorkOrders.filter((w) => w.status !== 'done').every((w) => w.assignee === 'Yusuf'), 'all assigned');
    await act('#main [data-act="fc_selT"]');
    await act('#main [data-act="fc_bulkSt"][data-s="prog"]');
    await until(async () => (await load(t.orgId)).fcWorkOrders.some((w) => w.status === 'prog'), 'status changed');
    await t.shot('04-bulk');
  });

  await t.step('demo seed fills a demo organization', async () => {
    const r = await t.m('FcSeedDemo', { orgId: t.otherOrgId });
    if (!r.ok) throw new Error('seed: ' + r.error);
    const d = await load(t.otherOrgId);
    if (d.fcWorkOrders.length < 3 || d.fcRooms.length < 5 || d.fcAssets.length < 3) throw new Error('seed too small');
  });

  await t.step('cross-organization: a work order id from another org cannot be changed or read', async () => {
    const other = (await load(t.otherOrgId)).fcWorkOrders[0];
    const r = await t.m('FcUpdateWorkOrder', { orgId: t.orgId, id: other.id, title: 'Hijacked', priority: 'low', kind: 'repair', team: 'maint', dueOn: inDays(1), recur: 'none' });
    if (r.ok) throw new Error('updated a work order from another organization');
    const s = await t.m('FcSetWoStatus', { orgId: t.orgId, id: other.id, status: 'hold', note: 'x' });
    if (s.ok) throw new Error('changed status in another organization');
    const after = (await load(t.otherOrgId)).fcWorkOrders.find((x) => x.id === other.id);
    if (after.title === 'Hijacked' || after.status === 'hold') throw new Error('other organization record changed');
    const mine = (await load(t.orgId)).fcWorkOrders;
    if (mine.some((x) => x.id === other.id)) throw new Error('another org record leaked into this org');
  });

  await t.step('public scan-to-report: signed-out insert works, status is fixed, bad input denied', async () => {
    await signOut();
    const call = (vars) => page.evaluate(async (v) => {
      try { await window.__omsTest.db.m('FcSubmitRequest', v); return 'ok'; } catch (e) { return 'denied: ' + e.message; }
    }, vars);
    const good = await call({ orgId: t.orgId, issue: 'leaking', location: 'Main prayer hall', urgent: true, note: 'Water under the sink', source: 'qr', assetTag: 'A-0001' });
    if (good !== 'ok') throw new Error('public report failed: ' + good);
    const bad = await call({ orgId: t.orgId, issue: 'hack', location: 'x', urgent: false, source: 'qr' });
    if (bad === 'ok') throw new Error('invalid public report was accepted');
    const read = await page.evaluate(async (id) => { try { await window.__omsTest.db.q('FcLoad', { orgId: id }); return 'allowed'; } catch (e) { return 'denied'; } }, t.orgId);
    if (read !== 'denied') throw new Error('signed-out user read facility data');
    const write = await page.evaluate(async (id) => { try { await window.__omsTest.db.m('FcAddBuilding', { orgId: id, name: 'x' }); return 'allowed'; } catch (e) { return 'denied'; } }, t.orgId);
    if (write !== 'denied') throw new Error('signed-out user wrote facility data');
  });

  await t.step('the public report arrives as a new request and staff approve it into a work order', async () => {
    await signInTo(t.admin);
    const d = await load(t.orgId);
    const rq = d.fcRequests.find((x) => x.location === 'Main prayer hall');
    if (!rq || rq.status !== 'new' || !rq.urgent) throw new Error('request missing or wrong status: ' + JSON.stringify(d.fcRequests));
    await goFc();
    await act('[data-act="fc_sec"][data-v="req"]');
    await t.waitText(/Main prayer hall/);
    await act('#main [data-act="fc_rqOk"]');
    await waitDlg(/WO-\d+.*Main prayer hall|Main prayer hall.*WO-\d+/, 20000);
    await page.evaluate(() => MH.closeDlg());
    const d2 = await load(t.orgId);
    const rq2 = d2.fcRequests.find((x) => x.id === rq.id);
    if (rq2.status !== 'approved' || !rq2.wo) throw new Error('request not approved: ' + JSON.stringify(rq2));
  });

  await t.step('view-only user can read but every write is denied', async () => {
    await signInTo(t.viewer);
    const d = await load(t.orgId);
    if (!d.fcWorkOrders.length) throw new Error('viewer cannot read work orders');
    const tries = [
      ['FcCreateWorkOrder', { number: 99, title: 'Viewer job', priority: 'low', kind: 'repair', team: 'maint', dueOn: inDays(1), recur: 'none', source: 'staff' }],
      ['FcAddBuilding', { name: 'Viewer building' }],
      ['FcUpdateWorkOrder', { id: woId, title: 'Viewer edit', priority: 'low', kind: 'repair', team: 'maint', dueOn: inDays(1), recur: 'none' }],
    ];
    for (const [op, v] of tries) { const r = await t.m(op, v); if (r.ok) throw new Error(op + ' allowed for a view-only user'); }
    const other = await t.q('FcLoad', { orgId: t.otherOrgId });
    if (other.ok) throw new Error('viewer read another organization');
    await goFc();
    await act('[data-act="fc_sec"][data-v="wo"]');
    await act('[data-act="fc_woF"][data-v="all"]');
    await t.waitText(/Replace hall lights/);
    if (await page.$('#main [data-act="fc_woNew"], #main [data-act="fc_main"]')) throw new Error('viewer sees the create button');
    if (await page.$('#main [data-act="fc_selT"]')) throw new Error('viewer sees bulk selection');
    if (/Get started with Facility/.test(await page.evaluate(() => MH.onboardingCard('facility')))) throw new Error('viewer sees the set-up checklist');
    await t.shot('03-viewer');
  });
};
