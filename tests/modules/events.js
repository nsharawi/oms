// Events module end-to-end test (run by tests/run.js against the emulators).
module.exports = async function (t) {
  const { page } = t;
  const tomorrow = () => { const d = new Date(Date.now() + 86400000); return d.toISOString().slice(0, 10); };
  const click = async (sel) => { await page.click(sel); await page.waitForTimeout(150); };
  const dlgOpen = () => page.evaluate(() => document.getElementById('dlg').classList.contains('on'));
  const waitDlgClosed = async () => { for (let i = 0; i < 60; i++) { if (!(await dlgOpen())) return; await page.waitForTimeout(250); } throw new Error('dialog stayed open: ' + (await page.textContent('#dlg')).slice(0, 200)); };
  let eventId = null;
  const sleep = (ms) => page.waitForTimeout(ms);
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); let last; while (Date.now() - t0 < ms) { last = await fn(); if (last) return last; await sleep(200); } throw new Error('timeout: ' + what); };
  const waitDlg = async (re) => { try { await until(async () => re.test(await t.dlgText()), 'dialog ' + re); } catch (e) { throw new Error(e.message + ' — dialog shows: ' + (await t.dlgText()).slice(0, 300)); } };
  const hasErr = async (id) => { if (!(await page.$(`#dlg .tf.err #${id}`))) throw new Error('no error shown on #' + id + ' — dialog: ' + (await t.dlgText()).slice(0, 300)); };
  const next = () => click('#dlg [data-act="wzNext"]');
  const ok = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const denied = (r, re, what) => { if (r.ok) throw new Error(what + ' was allowed'); if (re && !re.test(r.error)) throw new Error(what + ' denied with an unexpected message: ' + r.error); };
  const obText = () => page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = MH.onboardingCard('events'); return d.textContent.replace(/\s+/g, ' '); });

  await t.step('empty states for a brand-new organization', async () => {
    await t.go('events');
    await t.waitText(/No upcoming events yet/);
    await click('[data-act="ev_tab"][data-v="mine"]');
    await t.waitText(/No tickets yet/);
    await click('[data-act="ev_tab"][data-v="manage"]');
    await t.waitText(/Get started with Events.*0 of 5 done.*Create your first event.*No events yet/);
    await t.shot('empty');
  });

  await t.step('create wizard: per-step validation, and a draft that resumes after an accidental close', async () => {
    await click('#main .ob-card [data-act="ev_new"]');
    await waitDlg(/New event.*Details.*Date and place.*Tickets and capacity.*Registration form.*Publish.*Review/);
    await next();
    await hasErr('evw_title');
    await page.fill('#evw_title', 'Draft only');
    await next();
    await waitDlg(/Date and place.*When it starts and ends/);
    await page.evaluate(() => MH.closeDlg());
    await until(async () => /Draft kept/.test(await t.snackText()), 'draft kept snackbar');
    await click('#main [data-act="ev_new"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/When it starts and ends/);
    await next();
    await hasErr('evw_date');
    await hasErr('evw_loc');
    await page.fill('#evw_date', tomorrow());
    await page.fill('#evw_loc', 'Main hall');
    await next();
    await waitDlg(/Each ticket type has a price/);
    await click('#dlg [data-act="ev_wzPreset"][data-v="ac"]');
    if ((await page.inputValue('#evw_tn1')) !== 'Child (under 12)') throw new Error('preset not applied');
    await page.fill('#evw_tc0', '');
    await next();
    await hasErr('evw_tc0');
    await page.fill('#evw_tc0', '100');
    await next();
    await waitDlg(/Registration form.*seating choice/);
    await page.fill('#evw_q', 'Any food allergies?');
    await next();
    await waitDlg(/Choose what happens when you finish/);
    if ((await page.inputValue('#evw_pub')) !== 'publish') throw new Error('publish is not the default');
    await next();
    await waitDlg(/Check your answers.*Draft only.*Main hall.*Adult.*Child \(under 12\).*Any food allergies\?.*Publish now/);
    await t.shot('wizard-review');
  });

  await t.step('create wizard: change a step from the review, finish and publish', async () => {
    await click('#dlg .wz-rev [data-act="wzGo"][data-i="0"]');
    await waitDlg(/Name the event/);
    await page.fill('#evw_title', 'Test Halaqa');
    for (let i = 0; i < 5; i++) await next();
    await waitDlg(/Check your answers.*Test Halaqa/);
    await click('#dlg [data-act="wzFinish"]');
    await waitDlgClosed();
    await t.waitText(/Test Halaqa.*Published/);
    const r = await t.q('EvListEvents', { orgId: t.orgId });
    if (!r.ok) throw new Error(r.error);
    const e = r.data.evEvents.find((x) => x.title === 'Test Halaqa');
    if (!e || e.status !== 'published' || e.ticketTypes.length !== 2 || e.regQuestion !== 'Any food allergies?' || e.regQuestionRequired) throw new Error('event not saved as expected: ' + JSON.stringify(e));
    eventId = e.id;
    const reopened = await page.evaluate(() => MH.wizard({ id: 'events.new', steps: [] }).hasDraft());
    if (reopened) throw new Error('draft kept after finishing');
    await t.shot('admin');
  });

  await t.step('event page shows the files card and the workflow card once an events workflow exists', async () => {
    await until(async () => /Flyers, permits and contracts/.test(await t.text()), 'files card');
    const w = ok(await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Event approval', description: '', module: 'events', entity: 'event', template: 'event' }), 'workflow');
    ok(await t.m('WfAddStatus', { orgId: t.orgId, workflowId: w.wfWorkflow_insert.id, name: 'Proposed', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 }), 'start step');
    await page.evaluate(() => { MH.invalidate('wf.'); MH.render(); });
    await until(async () => page.evaluate(() => { const c = document.querySelector('#main .wf-rec'); return c && /Workflow.*Start workflow/.test(c.textContent); }), 'workflow card with Start workflow');
    await click('#main .wf-rec [data-act="wfStartFor"]');
    await waitDlg(/Start workflow.*Test Halaqa/);
    await page.evaluate(() => MH.closeDlg());
  });

  await t.step('edit the event', async () => {
    await click('#main [data-act="ev_edit"]');
    await page.fill('#ev_fTitle', 'Test Halaqa Night');
    await click('#dlg [data-act="ev_save"][data-v="publish"]');
    await waitDlgClosed();
    await t.waitText(/Test Halaqa Night/);
  });

  await t.step('list shows the event under Discover', async () => {
    await click('#main [data-act="ev_tab"]');
    await click('[data-act="ev_tab"][data-v="discover"]');
    await t.waitText(/This week.*Test Halaqa Night/);
  });

  await t.step('register through the public flow and see the ticket', async () => {
    await click(`.ev-card[data-id="${eventId}"]`);
    await click('.ev_side [data-act="ev_buy"]');
    await click('#dlg [data-act="ev_next"]');
    if (!(await page.$('#dlg .ev_note.bad'))) throw new Error('no "pick one" error');
    await click('#dlg [data-act="ev_qty"][data-d="1"]');
    await click('#dlg [data-act="ev_next"]');
    await page.fill('#ev_coName', '');
    await click('#dlg [data-act="ev_place"]');
    if (!(await page.$('#dlg .tf.err #ev_coName'))) throw new Error('no name error');
    await page.fill('#ev_coName', 'Test Attendee');
    await page.fill('#ev_coEmail', 'attendee@example.org');
    await page.fill('#ev_coAns', 'No allergies');
    await click('#dlg [data-act="ev_place"]');
    await page.waitForSelector('#dlg .qr', { timeout: 15000 });
    await t.shot('ticket');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await click('[data-act="ev_tab"]');
    await click('[data-act="ev_tab"][data-v="mine"]');
    await t.waitText(/Test Halaqa Night/);
  });

  await t.step('organizer checks the attendee in and records payment', async () => {
    await page.evaluate((id) => { const s = MH.state.events; s.page = 'admin'; s.id = id; s.atab = 'att'; MH.render(); }, eventId);
    await t.waitText(/Test Attendee/);
    await click('#ev_alist [data-act="ev_in"]');
    await page.waitForSelector('#ev_alist .ev_inOn', { timeout: 15000 });
    await click('#ev_alist [data-act="ev_order"]');
    await click('#dlg [data-act="ev_pay"]');
    await waitDlgClosed();
    const a = await t.q('EvAttendees', { orgId: t.orgId, eventId });
    const r = a.data.evRegistrations[0];
    if (!r.checkedIn || !r.paidAt) throw new Error('check-in or payment not saved: ' + JSON.stringify(r));
    if (r.answer !== 'No allergies') throw new Error('registration answer not saved: ' + JSON.stringify(r));
    await until(async () => /4 of 5 done.*Wrap up an event/.test(await obText()), 'checklist at 4 of 5 — shows: ');
  });

  await t.step('message attendees is recorded and marked as not sent', async () => {
    await click('#main [data-act="ev_msg"]');
    await page.fill('#dlg textarea[data-ev-f="body"]', 'See you tonight');
    await click('#dlg [data-act="ev_msgSend"]');
    await waitDlgClosed();
    await t.waitText(/Saved, not sent/);
  });

  await t.step('public operations are constrained (quantity, draft events)', async () => {
    const id = await page.evaluate(() => crypto.randomUUID());
    const ev = (await t.q('EvListEvents', { orgId: t.orgId })).data.evEvents.find((x) => x.id === eventId);
    const tt = ev.ticketTypes[0].id;
    const bad = await t.m('EvPublicRegister', { orgId: t.orgId, id, eventId, name: 'X', email: 'x@example.org', section: '', ticketTypeId: tt, quantity: 50 });
    if (bad.ok) throw new Error('quantity 50 was accepted');
    const d = await t.m('EvCreateEvent', { orgId: t.orgId, title: 'Hidden draft', category: 'youth', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString(), repeatWeekly: false, seating: 'open', status: 'draft' });
    if (!d.ok) throw new Error(d.error);
    const id2 = await page.evaluate(() => crypto.randomUUID());
    const draftId = d.data.evEvent_insert.id;
    const r2 = await t.m('EvPublicJoinWaitlist', { orgId: t.orgId, eventId: draftId, name: 'X', email: 'x@example.org', quantity: 1 });
    if (r2.ok) throw new Error('joined the waitlist of a draft event');
    const ok = await t.m('EvPublicRegister', { orgId: t.orgId, id: id2, eventId, name: 'Y', email: 'y@example.org', section: '', ticketTypeId: tt, quantity: 1 });
    if (!ok.ok) throw new Error('valid public registration failed: ' + ok.error);
    const dup = await t.m('EvPublicAddRegItem', { orgId: t.orgId, registrationId: id2, eventId, ticketTypeId: tt, quantity: 1 });
    if (dup.ok) throw new Error('a second line for the same ticket type was accepted');
    const tt2 = ev.ticketTypes[1].id;
    const line = await t.m('EvPublicAddRegItem', { orgId: t.orgId, registrationId: id2, eventId, ticketTypeId: tt2, quantity: 2 });
    if (!line.ok) throw new Error('adding a second ticket type failed: ' + line.error);
    const x = await t.m('EvPublicAddRegItem', { orgId: t.otherOrgId, registrationId: id2, eventId, ticketTypeId: tt2, quantity: 1 });
    if (x.ok) throw new Error('a line for another organization was accepted');
  });

  await t.step('bulk check-in: select everyone shown and check them in at once', async () => {
    await page.evaluate((id) => { const s = MH.state.events; s.page = 'admin'; s.id = id; s.atab = 'att'; s.afil = 'all'; s.aq = ''; s.sel = []; MH.refresh('events.'); MH.render(); }, eventId);
    await until(async () => (await page.$$('#ev_alist [data-ev-sel]')).length >= 2, 'two attendee rows');
    await click('#main [data-act="ev_selAll"]');
    await until(async () => page.$('#ev_bulk [data-act="ev_bulkIn"]'), 'bulk bar');
    await click('#ev_bulk [data-act="ev_bulkIn"]');
    await until(async () => { const a = await t.q('EvAttendees', { orgId: t.orgId, eventId }); return a.ok && a.data.evRegistrations.filter((r) => r.status === 'registered').every((r) => r.checkedIn); }, 'everyone checked in');
    await until(async () => !(await page.$('#ev_bulk .ev_bulk')), 'selection cleared');
  });

  await t.step('waitlist and cancellation flows are saved', async () => {
    const w = await t.m('EvPublicJoinWaitlist', { orgId: t.orgId, eventId, name: 'Wait Person', email: 'wait@example.org', quantity: 2 });
    if (!w.ok) throw new Error('join waitlist: ' + w.error);
    let a = await t.q('EvAttendees', { orgId: t.orgId, eventId });
    const wl = a.data.evWaitlists.find((x) => x.name === 'Wait Person');
    const ev = (await t.q('EvListEvents', { orgId: t.orgId })).data.evEvents.find((x) => x.id === eventId);
    const regId = await page.evaluate(() => crypto.randomUUID());
    const g = await t.m('EvWaitlistGiveSpot', { orgId: t.orgId, id: wl.id, regId, eventId, ticketTypeId: ev.ticketTypes[0].id });
    if (!g.ok) throw new Error('give spot: ' + g.error);
    a = await t.q('EvAttendees', { orgId: t.orgId, eventId });
    if (!a.data.evRegistrations.some((r) => r.id.replace(/-/g, '') === regId.replace(/-/g, '') && r.name === 'Wait Person')) throw new Error('registration from waitlist missing: ' + JSON.stringify({ g: g.data, regs: a.data.evRegistrations.map((r) => [r.id === regId, r.name, r.status]) }));
    if (a.data.evWaitlists.some((x) => x.id === wl.id)) throw new Error('still waiting');
    const mine = await t.q('EvMine', { orgId: t.orgId });
    const own = mine.data.evRegistrations.find((r) => r.status === 'registered');
    const c = await t.m('EvCancelMyRegistration', { orgId: t.orgId, id: own.id });
    if (!c.ok) throw new Error('cancel: ' + c.error);
    const again = await t.m('EvCancelMyRegistration', { orgId: t.orgId, id: own.id });
    if (again.ok) throw new Error('cancelled twice');
  });

  let pastId = null;
  await t.step('wrap-up wizard: attendance, money, notes and a thank-you, with validation and review', async () => {
    const now = Date.now();
    pastId = ok(await t.m('EvCreateEvent', { orgId: t.orgId, title: 'Past Iftar', category: 'family', startsAt: new Date(now - 3 * 3600000).toISOString(), endsAt: new Date(now - 3600000).toISOString(), repeatWeekly: false, location: 'Hall', seating: 'open', status: 'published' }), 'past event').evEvent_insert.id;
    const tt = ok(await t.m('EvAddTicketType', { orgId: t.orgId, eventId: pastId, name: 'Adult', priceCents: 1000, capacity: 50, sortOrder: 0 }), 'ticket');
    const ev = (await t.q('EvListEvents', { orgId: t.orgId })).data.evEvents.find((x) => x.id === pastId);
    const rid = await page.evaluate(() => crypto.randomUUID());
    ok(await t.m('EvPublicRegister', { orgId: t.orgId, id: rid, eventId: pastId, name: 'Guest One', email: 'g1@example.org', section: '', ticketTypeId: ev.ticketTypes[0].id, quantity: 2 }), 'register');
    const reg = (await t.q('EvAttendees', { orgId: t.orgId, eventId: pastId })).data.evRegistrations[0];
    ok(await t.m('EvSetCheckIn', { orgId: t.orgId, id: reg.id, checkedIn: true }), 'check in');
    ok(await t.m('EvRecordPayment', { orgId: t.orgId, id: reg.id, method: 'cash' }), 'pay');
    if (!tt) throw new Error('no ticket');
    await page.evaluate((id) => { const s = MH.state.events; s.page = 'admin'; s.id = id; s.atab = 'wrap'; MH.invalidate('events.'); MH.render(); }, pastId);
    await t.waitText(/Not wrapped up yet.*Wrap up event.*Receipts/);
    await click('#main [data-act="ev_wrapStart"]');
    await waitDlg(/Wrap up: Past Iftar.*Attendance.*Money.*Notes.*Thank attendees.*Review/);
    if ((await page.inputValue('#evx_head')) !== '2') throw new Error('headcount not prefilled from check-ins: ' + (await page.inputValue('#evx_head')));
    await page.fill('#evx_walk', '3');
    if ((await page.inputValue('#evx_head')) !== '5') throw new Error('walk-ins not added to the headcount');
    await page.fill('#evx_head', '');
    await next();
    await hasErr('evx_head');
    await page.fill('#evx_head', '12');
    await next();
    await waitDlg(/Ticket money comes from the registrations/);
    await page.fill('#evx_exp', '-5');
    await next();
    await hasErr('evx_exp');
    await page.fill('#evx_exp', '25');
    await next();
    await page.fill('#evx_well', 'Food arrived on time');
    await next();
    await waitDlg(/Save a thank-you message/);
    await next();
    await waitDlg(/Check your answers.*12.*Food arrived on time.*Thank you for coming to Past Iftar/);
    await click('#dlg [data-act="wzFinish"]');
    await waitDlgClosed();
    await t.waitText(/Total people who came.*12.*Change wrap-up/);
    const a = ok(await t.q('EvAttendees', { orgId: t.orgId, eventId: pastId }), 'attendees');
    const w = a.evWrapUps[0];
    if (!w || w.headcount !== 12 || w.walkIns !== 3 || w.expensesCents !== 2500 || w.wentWell !== 'Food arrived on time') throw new Error('wrap-up not saved: ' + JSON.stringify(w));
    if (!a.evMessages.some((m) => m.audience === 'in' && m.recipientCount === 1 && m.delivery === 'not_connected')) throw new Error('thank-you message not recorded: ' + JSON.stringify(a.evMessages));
    await until(async () => (await obText()) === '', 'checklist complete and hidden');
    await t.shot('wrapup');
  });

  await t.step('wrap-up rules: once per event, only after it starts, never across organizations', async () => {
    denied(await t.m('EvSaveWrapUp', { orgId: t.orgId, eventId: pastId, sessionKey: '', headcount: 1, walkIns: 0, expensesCents: 0 }), /already has a wrap-up/, 'second wrap-up');
    denied(await t.m('EvSaveWrapUp', { orgId: t.orgId, eventId, sessionKey: '', headcount: 1, walkIns: 0, expensesCents: 0 }), /once it has started/, 'wrap-up of a future event');
    const w = ok(await t.q('EvAttendees', { orgId: t.orgId, eventId: pastId }), 'attendees').evWrapUps[0];
    denied(await t.m('EvUpdateWrapUp', { orgId: t.otherOrgId, id: w.id, headcount: 0, walkIns: 0, expensesCents: 0 }), null, 'cross-org wrap-up update');
    denied(await t.m('EvSaveWrapUp', { orgId: t.otherOrgId, eventId: pastId, sessionKey: '', headcount: 1, walkIns: 0, expensesCents: 0 }), null, 'cross-org wrap-up');
    ok(await t.m('EvUpdateWrapUp', { orgId: t.orgId, id: w.id, headcount: 13, walkIns: 3, expensesCents: 2500, wentWell: 'Food arrived on time' }), 'update wrap-up');
  });

  await t.step('registration closes: the public flow refuses after the closing time', async () => {
    const now = Date.now();
    const id = ok(await t.m('EvCreateEvent', { orgId: t.orgId, title: 'Closed early', category: 'youth', startsAt: new Date(now + 5 * 86400000).toISOString(), endsAt: new Date(now + 5 * 86400000 + 3600000).toISOString(), repeatWeekly: false, location: 'Hall', seating: 'open', status: 'published', regClosesAt: new Date(now - 60000).toISOString() }), 'event').evEvent_insert.id;
    const tt = ok(await t.m('EvAddTicketType', { orgId: t.orgId, eventId: id, name: 'Player', priceCents: 0, capacity: 10, sortOrder: 0 }), 'ticket');
    const ev = (await t.q('EvListEvents', { orgId: t.orgId })).data.evEvents.find((x) => x.id === id);
    if (!tt || !ev.regClosesAt) throw new Error('closing time not saved');
    const rid = await page.evaluate(() => crypto.randomUUID());
    denied(await t.m('EvPublicRegister', { orgId: t.orgId, id: rid, eventId: id, name: 'Late', email: 'late@example.org', section: '', ticketTypeId: ev.ticketTypes[0].id, quantity: 1 }), /has closed/, 'registration after closing');
  });

  await t.step('cross-organization: a guessed id from another organization is denied', async () => {
    const r = await t.m('EvUpdateEvent', { orgId: t.otherOrgId, id: eventId, title: 'Hijacked', category: 'youth', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString(), repeatWeekly: false, seating: 'open' });
    if (r.ok) throw new Error('update across organizations was accepted');
    const a = await t.q('EvAttendees', { orgId: t.otherOrgId, eventId });
    if (a.ok && a.data.evRegistrations.length) throw new Error('attendees leaked across organizations');
    const l = await t.q('EvListEvents', { orgId: t.orgId });
    if (l.data.evEvents.some((e) => e.title === 'Hijacked')) throw new Error('title changed');
  });

  await t.step('demo sample data can be added to a demo organization', async () => {
    const r = await t.m('EvSeedDemo', { orgId: t.otherOrgId });
    if (!r.ok) throw new Error(r.error);
    const l = await t.q('EvListEvents', { orgId: t.otherOrgId });
    if (l.data.evEvents.length < 5) throw new Error('seed inserted ' + l.data.evEvents.length + ' events');
  });

  await t.step('a view-only user can browse but not create or see attendees', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    await t.go('events');
    await t.waitText(/Test Halaqa Night/);
    if (await page.$('#main [data-act="ev_new"]')) throw new Error('viewer sees Create event');
    if (await page.$('[data-act="ev_tab"][data-v="manage"]')) throw new Error('viewer sees Manage');
    const w = await t.m('EvCreateEvent', { orgId: t.orgId, title: 'Nope', category: 'youth', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString(), repeatWeekly: false, seating: 'open', status: 'draft' });
    if (w.ok) throw new Error('viewer created an event');
    const a = await t.q('EvAttendees', { orgId: t.orgId, eventId });
    if (a.ok) throw new Error('viewer read attendees');
    const c = await t.m('EvSetCheckIn', { orgId: t.orgId, id: eventId, checkedIn: true });
    if (c.ok) throw new Error('viewer checked someone in');
    const wu = await t.m('EvSaveWrapUp', { orgId: t.orgId, eventId: pastId, sessionKey: '2030-01-01', headcount: 1, walkIns: 0, expensesCents: 0 });
    if (wu.ok) throw new Error('viewer saved a wrap-up');
    if (await page.$('#main .ob-card')) throw new Error('viewer sees the Get started checklist');
    await t.shot('viewer');
  });
};
