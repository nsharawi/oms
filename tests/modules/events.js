// Events module end-to-end test (run by tests/run.js against the emulators).
module.exports = async function (t) {
  const { page } = t;
  const tomorrow = () => { const d = new Date(Date.now() + 86400000); return d.toISOString().slice(0, 10); };
  const click = async (sel) => { await page.click(sel); await page.waitForTimeout(150); };
  const dlgOpen = () => page.evaluate(() => document.getElementById('dlg').classList.contains('on'));
  const waitDlgClosed = async () => { for (let i = 0; i < 60; i++) { if (!(await dlgOpen())) return; await page.waitForTimeout(250); } throw new Error('dialog stayed open: ' + (await page.textContent('#dlg')).slice(0, 200)); };
  let eventId = null;

  await t.step('empty states for a brand-new organization', async () => {
    await t.go('events');
    await t.waitText(/No upcoming events yet/);
    await click('[data-act="ev_tab"][data-v="mine"]');
    await t.waitText(/No tickets yet/);
    await click('[data-act="ev_tab"][data-v="manage"]');
    await t.waitText(/No events yet/);
    await t.shot('empty');
  });

  await t.step('validation: publishing needs a name, date and location', async () => {
    await click('#main [data-act="ev_new"]');
    await click('#dlg [data-act="ev_save"][data-v="publish"]');
    if (!(await page.$('#dlg .tf.err #ev_fTitle'))) throw new Error('no title error');
    await page.fill('#ev_fTitle', 'Test Halaqa');
    await click('#dlg [data-act="ev_save"][data-v="publish"]');
    if (!(await page.$('#dlg .tf.err #ev_fDate'))) throw new Error('no date error');
  });

  await t.step('create an event with two ticket types and publish it', async () => {
    await page.fill('#ev_fDate', tomorrow());
    await page.fill('#dlg input[data-ev-f="loc"]', 'Main hall');
    await click('#dlg [data-act="ev_preset"][data-v="ac"]');
    await click('#dlg [data-act="ev_save"][data-v="publish"]');
    await waitDlgClosed();
    await t.waitText(/Test Halaqa.*Published/);
    const r = await t.q('EvListEvents', { orgId: t.orgId });
    if (!r.ok) throw new Error(r.error);
    const e = r.data.evEvents.find((x) => x.title === 'Test Halaqa');
    if (!e || e.status !== 'published' || e.ticketTypes.length !== 2) throw new Error('event not saved as expected: ' + JSON.stringify(e));
    eventId = e.id;
    await t.shot('admin');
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
    await t.shot('viewer');
  });
};
