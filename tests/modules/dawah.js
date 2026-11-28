/* Dawah and outreach module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [dw-test] pointer click blocked on', sel, '-', String(e.message).split('\n').slice(-2).join(' ')); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 300)); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const tab = async (v) => { await page.evaluate((x) => { const b = document.createElement('button'); b.dataset.act = 'dw_tab'; b.dataset.v = x; document.body.appendChild(b); b.click(); b.remove(); }, v); await page.waitForTimeout(300); };
  const data = async (orgId) => { const r = await t.q('DwData', orgId ? { orgId } : {}); if (!r.ok) throw new Error('DwData: ' + r.error); return r.data; };
  const priv = async (orgId) => { const r = await t.q('DwPrivate', orgId ? { orgId } : {}); if (!r.ok) throw new Error('DwPrivate: ' + r.error); return r.data; };
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const future = isoOf(new Date(Date.now() + 9 * 864e5));
  const later = (days) => new Date(Date.now() + days * 864e5).toISOString();
  let brotherId, sisterId, visitId, cvId, itemId, campId;
  const fire = (name, d = {}) => page.evaluate(([n, x]) => { const b = document.createElement('button'); b.dataset.act = n; Object.assign(b.dataset, x); document.body.appendChild(b); b.click(); b.remove(); }, [name, d]);
  const openCv = async () => { await t.go('dawah'); await t.waitText(/New Muslims/); const t0 = Date.now();
    while (!(await page.$('#main .wf-rec'))) { if (Date.now() - t0 > 20000) throw new Error('the new Muslim record did not open with its workflow card'); await fire('wfOpenRecord', { m: 'dawah', e: 'convert', id: cvId }); await page.waitForTimeout(700); } };
  const denied = async (p, re, what) => { const r = await p; if (r.ok) throw new Error(what + ' was allowed'); if (re && !re.test(r.error)) throw new Error(what + ' failed with an unexpected message: ' + r.error); };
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
  const next = () => click('#dlg [data-act="wzNext"]');
  const onHand = async (id) => (await data()).dwStockMoves.filter((x) => x.item.id === id).reduce((a, x) => a + x.qty, 0);

  await step('empty states for a new organization', async () => {
    await t.go('dawah');
    await t.waitText(/No visit requests yet/);
    await t.waitText(/Visit request form/);
    await tab('care'); await t.waitText(/No new Muslims recorded yet/);
    await tab('outreach'); await t.waitText(/No outreach events yet/);
    await tab('lit'); await t.waitText(/No literature yet/);
    await tab('partners'); await t.waitText(/No partners yet/);
    await tab('team'); await t.waitText(/No outreach team yet/);
    await t.waitText(/Add a tour guide.*Add a brother and a sister mentor.*Add your literature stock.*Book your first visit.*Plan an outreach event/);
    await t.shot('empty');
  });

  await step('get started checklist: Start opens the first task', async () => {
    await click('.ob-card [data-act="dw_memnew"]');
    await waitDlg(/Add team member/);
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await dlgClosed();
  });

  await step('add outreach team members (validation, then save)', async () => {
    await click('.page-head [data-act="dw_memnew"]');
    await click('[data-act="dw_memok"]');
    await waitDlg(/Enter a full name.*Choose brother or sister/);
    await page.fill('#dw_f_name', 'Yusuf Adams');
    await click('[data-act="dw_fseg"][data-g="g"][data-k="b"]');
    await click('[data-act="dw_ftog"][data-g="roles"][data-k="mentor"]');
    await page.fill('#dw_f_lang', 'English, Arabic');
    await click('[data-act="dw_memok"]');
    await dlgClosed();
    await t.waitText(/Yusuf Adams.*Tour guide.*Mentor/);
    const s = await t.m('DwCreateMember', { name: 'Maryam Lewis', gender: 's', canGuide: false, canMentor: true, languages: 'English', email: '', phone: '' });
    if (!s.ok) throw new Error('create member: ' + s.error);
    const d = await data();
    brotherId = d.dwMembers.find((x) => x.name === 'Yusuf Adams').id;
    sisterId = d.dwMembers.find((x) => x.name === 'Maryam Lewis').id;
  });

  await step('public visit request form (validation, then send)', async () => {
    await tab('visits');
    await click('.dw_portal [data-act="dw_req"]');
    await click('[data-act="dw_reqok"]');
    await waitDlg(/Enter the school or group name/);
    await page.fill('#dw_f_group', 'Roosevelt Elementary, grade 4');
    await page.fill('#dw_f_contact', 'Ana Ortiz');
    await page.fill('#dw_f_email', 'ana.ortiz@example.org');
    await page.fill('#dw_f_date', future);
    await page.fill('#dw_f_size', '25');
    await page.selectOption('#dw_f_age', 'children');
    await click('[data-act="dw_reqok"]');
    await waitDlg(/Your request was received/);
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await t.waitText(/Roosevelt Elementary, grade 4.*New request/);
    visitId = (await data()).dwVisits.find((v) => v.groupName === 'Roosevelt Elementary, grade 4').id;
    await t.shot('visits');
  });

  await step('public visit operation is insert-only and validated', async () => {
    const bad = await t.m('DwPublicRequestVisit', { kind: 'hack', groupName: '', groupSize: 0, ageGroup: 'adults', preferredAt: later(5), language: '', accessNeeds: '', message: '', contactName: 'X', email: 'nope', phone: '' });
    if (bad.ok) throw new Error('invalid public request accepted');
    const big = await t.m('DwPublicRequestVisit', { kind: 'school', groupName: 'Too big', groupSize: 5000, ageGroup: 'adults', preferredAt: later(5), language: '', accessNeeds: '', message: '', contactName: 'Big Group', email: 'big@example.org', phone: '' });
    if (big.ok) throw new Error('oversized group accepted');
    const ok = await t.m('DwPublicRequestVisit', { kind: 'media', groupName: 'Valley News', groupSize: 2, ageGroup: 'adults', preferredAt: later(6), language: '', accessNeeds: '', message: 'Ramadan feature', contactName: 'Lee Park', email: 'lee.park@example.org', phone: '' });
    if (!ok.ok) throw new Error('valid public request failed: ' + ok.error);
    const v = (await data()).dwVisits.find((x) => x.groupName === 'Valley News');
    if (!v || v.status !== 'new') throw new Error('public request status not set server-side to new');
  });

  await step('schedule the visit with a guide, mark it done, record the follow-up', async () => {
    await click(`[data-act="dw_vsched"][data-id="${visitId}"]`);
    await waitDlg(/Confirmation emails are not connected yet/);
    await click('[data-act="dw_vschedok"]');
    await dlgClosed();
    await click('[data-act="dw_vchip"][data-v="scheduled"]');
    await t.waitText(/Roosevelt Elementary, grade 4.*Host: Yusuf Adams/);
    await click(`[data-act="dw_vdone"][data-id="${visitId}"]`);
    await page.fill('#dw_f_att', '');
    await click('[data-act="dw_vdoneok"]');
    await waitDlg(/Enter a number, 0 or more/);
    await page.fill('#dw_f_att', '23');
    await page.fill('#dw_f_outcome', 'Tour and wudu demonstration.');
    await click('[data-act="dw_vdoneok"]');
    await dlgClosed();
    const v = (await data()).dwVisits.find((x) => x.id === visitId);
    if (v.status !== 'done' || v.attended !== 23 || !v.followUpOk) throw new Error('visit not completed: ' + JSON.stringify(v));
    await click('[data-act="dw_vchip"][data-v="done"]');
    await click(`[data-act="dw_vfu"][data-id="${visitId}"]`);
    await click('[data-act="dw_vfuok"]');
    await waitDlg(/Write a short note/);
    await page.fill('#dw_f_note', 'Thank-you call to the teacher.');
    await click('[data-act="dw_vfuok"]');
    await dlgClosed();
    const p = (await priv()).dwVisits.find((x) => x.id === visitId);
    if (p.followUpNote !== 'Thank-you call to the teacher.') throw new Error('follow-up not saved');
  });

  await step('book a visit wizard: validation, guide by load, review, saved as scheduled', async () => {
    await tab('visits');
    await click('.page-head [data-act="dw_visitnew"]');
    await page.waitForSelector('#dw_w_group');
    await next();
    await waitDlg(/Enter the school or group name.*Enter a full name.*Add a phone number or an email/);
    await page.fill('#dw_w_group', 'Scout Troop 12');
    await page.fill('#dw_w_contact', 'Omar Ali');
    await page.fill('#dw_w_ph', '(408) 555-0111');
    await next();
    await page.waitForSelector('#dw_w_size');
    await next();
    await waitDlg(/Enter how many people, from 1 to 500/);
    await page.fill('#dw_w_size', '12');
    await next();
    await page.waitForSelector('#dw_w_host');
    const host = await page.$eval('#dw_w_host', (e) => e.value);
    if (host !== brotherId) throw new Error('active guide not suggested by default: ' + host);
    await next();
    await waitDlg(/Check your answers.*Confirmation emails are not connected yet.*Scout Troop 12.*Omar Ali.*Yusuf Adams/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Scout Troop 12.*Host: Yusuf Adams/);
    const v = (await data()).dwVisits.find((x) => x.groupName === 'Scout Troop 12');
    if (!v || v.status !== 'scheduled' || !v.host || v.host.id !== brotherId || !v.scheduledAt) throw new Error('booked visit not scheduled: ' + JSON.stringify(v));
    const pv = (await priv()).dwVisits.find((x) => x.id === v.id);
    if (pv.contactName !== 'Omar Ali' || pv.phone !== '(408) 555-0111') throw new Error('contact not saved');
    const bad = await t.m('DwBookVisit', { kind: 'school', groupName: 'No host', groupSize: 5, ageGroup: 'teens', preferredAt: later(5), language: '', accessNeeds: '', message: '', contactName: 'Test Person', email: 'x@example.org', phone: '', status: 'scheduled', scheduledAt: later(5) });
    if (bad.ok) throw new Error('scheduled a visit without a host');
    const notGuide = await t.m('DwBookVisit', { kind: 'school', groupName: 'Wrong host', groupSize: 5, ageGroup: 'teens', preferredAt: later(5), language: '', accessNeeds: '', message: '', contactName: 'Test Person', email: 'x@example.org', phone: '', status: 'scheduled', scheduledAt: later(5), hostId: sisterId });
    if (notGuide.ok) throw new Error('a member who is not a guide hosted a visit');
    const noReach = await t.m('DwBookVisit', { kind: 'individual', groupName: '', groupSize: 1, ageGroup: 'adults', preferredAt: later(5), language: '', accessNeeds: '', message: '', contactName: 'Test Person', email: '', phone: '', status: 'new' });
    if (noReach.ok) throw new Error('visit saved without any way to reach the visitor');
  });

  await step('new Muslim intake wizard: consent, record, privacy, mentor, plan, review', async () => {
    await tab('care');
    await click('.page-head [data-act="dw_cvnew"]');
    await waitDlg(/They agreed that the masjid may keep this record/);
    await next();
    await waitDlg(/Ask for their permission first/);
    await click('#dlg [data-act="dw_wsw"][data-g="consent"]');
    await next();
    await page.waitForSelector('#dw_w_name');
    await next();
    await waitDlg(/Enter a full name.*Choose brother or sister/);
    await page.fill('#dw_w_name', 'Jonathan Price');
    await page.fill('#dw_w_pn', 'Yahya');
    await click('#dlg [data-act="dw_wseg"][data-g="g"][data-k="b"]');
    await page.fill('#dw_w_w1', 'Yusuf Adams');
    await next();
    await page.waitForSelector('#dw_w_pref');
    await click('#dlg [data-act="dw_wseg"][data-g="priv"][data-k="private"]');
    await next();
    await waitDlg(/choose the one way they agreed to be contacted/);
    await page.selectOption('#dw_w_pref', 'text');
    await next();
    await waitDlg(/Add their phone number/);
    await page.fill('#dw_w_ph', '(408) 555-0190');
    await next();
    await waitDlg(/Match later/);
    const txt = await dlgText();
    if (!/Yusuf Adams/.test(txt) || /Maryam Lewis/.test(txt)) throw new Error('mentor step must offer only brother mentors: ' + txt.slice(0, 300));
    // close part-way: the draft is kept and can be resumed
    await click('#dlg .dlg-head [data-act="closeDlg"]');
    await dlgClosed();
    await click('.page-head [data-act="dw_cvnew"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/Match later/);
    await click('#dlg [data-act="dw_wpick"][data-k=""]');
    await next();
    await waitDlg(/1-week check-in.*1-year check-in/);
    await click('#dlg [data-act="dw_wtog"][data-g="needs"][data-k="quran"]');
    await next();
    await waitDlg(/Check your answers.*Jonathan Price.*Yahya.*Private.*Text only.*Match later.*Quran with translation/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Yahya.*Shahada record.*Follow-up plan.*1-week check-in.*1-year check-in/);
    await t.waitText(/Certificate and documents/);
    const p = await priv();
    const c = p.dwConverts.find((x) => x.name === 'Jonathan Price');
    if (!c || !c.consent || c.privacy !== 'private' || c.contactPref !== 'text' || c.mentor || !(c.needs || []).includes('quran')) throw new Error('intake not saved as entered: ' + JSON.stringify(c));
    cvId = c.id;
    const ts = p.dwTouches.filter((x) => x.convert.id === cvId);
    if (ts.map((x) => x.step).sort().join(',') !== 'm1,m12,m3,m6,w1' || ts.some((x) => x.status !== 'due')) throw new Error('follow-up plan wrong: ' + JSON.stringify(ts));
    await t.shot('person');
  });

  await step('intake operation enforces privacy, same-gender mentor and skipped past check-ins', async () => {
    const base = { name: 'Old Record', preferredName: '', gender: 'b', email: '', phone: '', contactPref: 'any', privacy: 'open', consent: true, shahadaAt: later(-60), witness1: '', witness2: '', source: 'walkin', notes: '', needs: [], classStartedAt: null, d1: later(-53), d2: later(-30), d3: later(30), d4: later(120), d5: later(300), s1: 'skipped', s2: 'skipped', s3: 'due', s4: 'due', s5: 'due' };
    const a = await t.m('DwIntakeConvert', { ...base, privacy: 'private', contactPref: 'any' });
    if (a.ok) throw new Error('private record accepted with "any way" contact');
    const b = await t.m('DwIntakeConvert', { ...base, mentorId: sisterId });
    if (b.ok) throw new Error('intake matched a mentor of the other gender');
    const c0 = await t.m('DwIntakeConvert', { ...base, consent: false });
    if (c0.ok) throw new Error('intake accepted without consent');
    const ok = await t.m('DwIntakeConvert', { ...base, mentorId: brotherId });
    if (!ok.ok) throw new Error('valid intake failed: ' + ok.error);
    const id = ok.data.dwConvert_insert.id;
    const p = await priv();
    const st = p.dwTouches.filter((x) => x.convert.id === id).map((x) => x.step + ':' + x.status).sort().join(',');
    if (st !== 'm12:due,m1:skipped,m3:due,m6:due,w1:skipped') throw new Error('past check-ins not skipped: ' + st);
    if ((p.dwConverts.find((x) => x.id === id).mentor || {}).id !== brotherId) throw new Error('mentor not set by intake');
    const del = await t.m('DwDeleteConvert', { id });
    if (!del.ok) throw new Error('cleanup: ' + del.error);
  });

  await step('mentor matching is same-gender (UI and server)', async () => {
    await click('[data-act="dw_match"]');
    await waitDlg(/Yusuf Adams/);
    if (/Maryam Lewis/.test(await dlgText())) throw new Error('a sister mentor was offered to a brother');
    const x = await t.m('DwAssignMentor', { id: cvId, mentorId: sisterId, gender: 'b' });
    if (x.ok) throw new Error('server matched a mentor of the other gender');
    const y = await t.m('DwAssignMentor', { id: cvId, mentorId: sisterId, gender: 's' });
    if (y.ok) throw new Error('server matched by spoofing the gender');
    await click(`[data-act="dw_matchok"][data-v="${brotherId}"]`);
    await dlgClosed();
    const c = (await priv()).dwConverts.find((z) => z.id === cvId);
    if (!c.mentor || c.mentor.id !== brotherId) throw new Error('mentor not matched');
  });

  await step('record a check-in, needs, class progress and the certificate', async () => {
    const w1 = (await priv()).dwTouches.find((x) => x.convert.id === cvId && x.step === 'w1');
    await click(`[data-act="dw_touch"][data-id="${w1.id}"]`);
    await click('[data-act="dw_touchok"]');
    await waitDlg(/Choose how you reached them/);
    await click('[data-act="dw_fseg"][data-g="method"][data-k="call"]');
    await click('[data-act="dw_fseg"][data-g="conn"][data-k="yes"]');
    await click('[data-act="dw_touchok"]');
    await dlgClosed();
    const done = (await priv()).dwTouches.find((x) => x.id === w1.id);
    if (done.status !== 'done' || done.method !== 'call' || done.connected !== 'yes') throw new Error('check-in not recorded');
    const badNeeds = await t.m('DwSetNeeds', { id: cvId, needs: ['quran'], needsMet: ['clothes'] });
    if (badNeeds.ok) throw new Error('provided a need that was not listed');
    const okNeeds = await t.m('DwSetNeeds', { id: cvId, needs: ['quran', 'clothes'], needsMet: ['quran'] });
    if (!okNeeds.ok) throw new Error('needs: ' + okNeeds.error);
    const badClass = await t.m('DwSetClass', { id: cvId, classStartedAt: later(0), lessonsDone: ['nope'] });
    if (badClass.ok) throw new Error('unknown lesson accepted');
    await click('[data-act="dw_class"]');
    await click('[data-act="dw_fsw"][data-g="enr"]');
    await click('[data-act="dw_ftog"][data-g="les"][data-k="wudu"]');
    await click('[data-act="dw_classok"]');
    await dlgClosed();
    await t.waitText(/Wudu \(ablution\)/);
    await click('[data-act="dw_cert"]');
    await waitDlg(/Certificate of Shahada.*شهادة إسلام.*Jonathan Price/);
    await click('[data-act="dw_certok"]');
    await dlgClosed();
    const c = (await priv()).dwConverts.find((z) => z.id === cvId);
    if (!c.certNo || !c.certIssuedAt || !(c.lessonsDone || []).includes('wudu') || !(c.needsMet || []).includes('quran')) throw new Error('care details not saved: ' + JSON.stringify(c));
  });

  await step('literature: add stock, block over-distribution, low-stock alert', async () => {
    await tab('lit');
    await click('.page-head [data-act="dw_itemnew"]');
    await page.fill('#dw_f_name', 'English Quran translation');
    await page.fill('#dw_f_qty', '30');
    await page.fill('#dw_f_low', '10');
    await click('[data-act="dw_itemok"]');
    await dlgClosed();
    await t.waitText(/English Quran translation.*30/);
    itemId = (await data()).dwItems.find((i) => i.name === 'English Quran translation').id;
    await click(`[data-act="dw_move"][data-id="${itemId}"][data-dir="out"]`);
    await page.fill('#dw_f_qty', '40');
    await click('[data-act="dw_moveok"]');
    await waitDlg(/Only 30 on hand/);
    await page.fill('#dw_f_qty', '25');
    await click('[data-act="dw_moveok"]');
    await dlgClosed();
    await t.waitText(/Running low on 1 items.*Low stock/);
    const bad = await t.m('DwMoveStock', { itemId, qty: -5, reason: 'received', movedAt: later(0), note: '' });
    if (bad.ok) throw new Error('received stock with a negative quantity');
  });

  await step('plan an outreach event wizard with literature to take', async () => {
    await tab('outreach');
    await click('.page-head [data-act="dw_campnew"]');
    await page.waitForSelector('#dw_w_name');
    await next();
    await waitDlg(/Enter a name \(at least 3 letters\)/);
    await page.fill('#dw_w_name', 'Mall dawah booth');
    await page.fill('#dw_w_loc', 'Westside mall');
    await next();
    await page.waitForSelector('#dw_w_notes');
    await page.selectOption('#dw_w_lead', brotherId);
    await next();
    await page.waitForSelector(`#dw_w_q_${itemId}`);
    await page.fill(`#dw_w_q_${itemId}`, '10');
    await next();
    await waitDlg(/Only 5 on hand/);
    await page.fill(`#dw_w_q_${itemId}`, '3');
    await next();
    await waitDlg(/Check your answers.*Mall dawah booth.*Westside mall.*Yusuf Adams.*English Quran translation × 3/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Mall dawah booth/);
    const d = await data();
    const c = d.dwCampaigns.find((x) => x.name === 'Mall dawah booth');
    if (!c || c.status !== 'planned' || !c.lead || c.lead.id !== brotherId) throw new Error('event not created: ' + JSON.stringify(c));
    campId = c.id;
    const pl = d.dwCampaignItems.filter((x) => x.campaign.id === campId);
    if (pl.length !== 1 || pl[0].planned !== 3 || pl[0].item.id !== itemId) throw new Error('literature plan not saved: ' + JSON.stringify(pl));
    if ((await onHand(itemId)) !== 5) throw new Error('planning must not move stock');
    const x = await t.m('DwAddPlanItem', { orgId: t.otherOrgId, campaignId: campId, itemId, planned: 2 });
    if (x.ok) throw new Error('added a plan item through another organization');
  });

  await step('event page shows plan, files and workflow cards; results wizard updates stock', async () => {
    const wf = await t.m('WfCreateWorkflow', { sensitive: false, name: 'Outreach event debrief', description: '', module: 'dawah', entity: 'campaign', template: '' });
    if (!wf.ok) throw new Error('create workflow: ' + wf.error);
    const s0 = await t.m('WfAddStatus', { workflowId: wf.data.wfWorkflow_insert.id, name: 'To debrief', category: 'todo', position: 0, isStart: true, assignType: 'none', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s0.ok) throw new Error('add status: ' + s0.error);
    await page.evaluate(() => { MH.invalidate('wf.'); MH.render(); });
    await click(`[data-act="dw_camp"][data-id="${campId}"]`);
    await waitDlg(/Literature to take.*English Quran translation.*Planned 3.*Photos, permits and flyers/);
    await page.waitForSelector('#dlg .wf-rec [data-act="wfStartFor"]', { timeout: 15000 });
    await wfRepaintsInDlg('dawah', 'campaign', campId, 'Started from another tab');
    await page.waitForSelector('#dlg .fl-card');
    await t.shot('event-view');
    await click('#dlg [data-act="dw_results"]');
    await page.waitForSelector('#dw_w_conv');
    await next();
    await waitDlg(/Enter a whole number, 0 or more/);
    await page.fill('#dw_w_conv', '12');
    await page.fill('#dw_w_cont', '3');
    await next();
    await page.waitForSelector(`#dw_w_g_${itemId}`);
    const def = await page.$eval(`#dw_w_g_${itemId}`, (e) => e.value);
    if (def !== '3') throw new Error('given out should default to the planned count: ' + def);
    await page.fill(`#dw_w_g_${itemId}`, '2');
    await next();
    await waitDlg(/Check your answers.*12 conversations.*English Quran translation × 2/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    const d = await data();
    const c = d.dwCampaigns.find((x) => x.id === campId);
    if (c.status !== 'done' || c.conversations !== 12 || c.contacts !== 3) throw new Error('results not saved: ' + JSON.stringify(c));
    const mv = d.dwStockMoves.filter((x) => x.campaign && x.campaign.id === campId);
    if (mv.length !== 1 || mv[0].qty !== -2 || mv[0].reason !== 'distributed') throw new Error('stock not checked in: ' + JSON.stringify(mv));
    if ((await onHand(itemId)) !== 3) throw new Error('on hand should be 3');
  });

  await step('bulk: receive a shipment of several titles at once', async () => {
    const r = await t.m('DwCreateItem', { name: 'What is Islam? pamphlet', kind: 'pamphlet', language: 'English', lowAt: 50 });
    if (!r.ok) throw new Error('create item: ' + r.error);
    const second = r.data.dwItem_insert.id;
    await page.evaluate(() => { MH.invalidate('dawah.'); MH.render(); });
    await tab('lit');
    await click('[data-act="dw_recv"]');
    await click('[data-act="dw_recvok"]');
    await waitDlg(/Enter a quantity for at least one title/);
    await page.fill(`#dw_f_r_${itemId}`, '10');
    await page.fill(`#dw_f_r_${second}`, '200');
    await page.press(`#dw_f_r_${second}`, 'Enter');
    await dlgClosed();
    if ((await onHand(itemId)) !== 13 || (await onHand(second)) !== 200) throw new Error('shipment not received');
  });

  await step('outreach event with optional lead, then results', async () => {
    const c = await t.m('DwCreateCampaign', { name: 'Library dawah table', kind: 'booth', startsAt: later(-2), location: 'Central library', notes: '' });
    if (!c.ok) throw new Error('create campaign without lead: ' + c.error);
    const id = c.data.dwCampaign_insert.id;
    const u = await t.m('DwUpdateCampaign', { id, name: 'Library dawah table', kind: 'booth', startsAt: later(-2), location: 'Central library', notes: '', status: 'done', conversations: 18, contacts: 4, shahadas: 0 });
    if (!u.ok) throw new Error('update campaign: ' + u.error);
    const w = await t.m('DwSetCampaignLead', { id, leadId: brotherId });
    if (!w.ok) throw new Error('set lead: ' + w.error);
    const x = await t.m('DwSetCampaignLead', { orgId: t.otherOrgId, id, leadId: brotherId });
    if (x.ok) throw new Error('set a lead through another organization');
    const y = await t.m('DwClearCampaignLead', { id });
    if (!y.ok) throw new Error('clear lead: ' + y.error);
    await page.evaluate(() => { MH.invalidate('dawah.'); MH.render(); });
    await tab('outreach');
    await click('[data-act="dw_ochip"][data-v="past"]');
    await t.waitText(/Library dawah table.*18 conversations/);
  });

  await step('partners: add one, log a contact with a next step', async () => {
    await tab('partners');
    await click('.page-head [data-act="dw_partnew"]');
    await page.fill('#dw_f_name', 'Grace Community Church');
    await page.fill('#dw_f_contact', 'Pastor John Reed');
    await click('[data-act="dw_partok"]');
    await dlgClosed();
    await t.waitText(/Grace Community Church/);
    const p = (await data()).dwPartners.find((x) => x.name === 'Grace Community Church');
    await click(`[data-act="dw_partner"][data-id="${p.id}"]`);
    await click('#dlg [data-act="dw_log"]');
    await page.fill('#dw_f_summary', 'Agreed on a joint youth service day.');
    await page.fill('#dw_f_next', 'Send the date options');
    await page.fill('#dw_f_nextAt', isoOf(new Date(Date.now() + 3 * 864e5)));
    await click('[data-act="dw_logok"]');
    await waitDlg(/Agreed on a joint youth service day.*Send the date options/);
    await click('#dlg .dlg-head [data-act="closeDlg"]');
    await dlgClosed();
    await t.waitText(/Next steps due.*Send the date options/);
  });

  await step('reports show visitors, literature and retention', async () => {
    await tab('reports');
    await t.waitText(/Visitors served/);
    await t.waitText(/Literature distributed/);
    await t.waitText(/Retained at 12 months/);
    await t.shot('reports');
  });

  await step('workflow items on a new Muslim record are private: an Edit member sees them, a View-only member never does', async () => {
    const O = t.orgId, title = 'Arrange the first class';
    const w = await t.m('WfCreateWorkflow', { orgId: O, name: 'New Muslim follow-up', description: '', module: 'dawah', entity: 'convert', template: '', sensitive: false });
    if (!w.ok) throw new Error('WfCreateWorkflow: ' + w.error);
    const s = await t.m('WfAddStatus', { orgId: O, workflowId: w.data.wfWorkflow_insert.id, name: 'Open', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s.ok) throw new Error('WfAddStatus: ' + s.error);
    await page.evaluate(() => MH.refresh('wf.'));
    await openCv();
    const btn = '#main .wf-rec [data-act="wfStartFor"]';
    await page.waitForSelector(btn, { timeout: 20000 });
    if ((await page.getAttribute(btn, 'data-s')) !== '1') throw new Error('the new Muslim card does not start private items');
    await click(btn);
    await waitDlg(/New Muslim follow-up/);
    await page.selectOption('#wfs_wf', { label: 'New Muslim follow-up' });
    await page.fill('#wfs_title', title);
    await click('#dlg [data-act="wfStartSave"]');
    await dlgClosed();
    await t.waitText(new RegExp(title));
    const rec = await t.q('WfRecord', { orgId: O, module: 'dawah', entity: 'convert', entityId: cvId, canSens: true });
    if (!rec.ok) throw new Error('WfRecord: ' + rec.error);
    const it = [...rec.data.wfInstances, ...rec.data.sens].find((x) => x.title === title);
    if (!it || !it.sensitive) throw new Error('the item was not saved as private');
    const log = await t.q('AuditLog', { orgId: O, limit: 1000 });
    if (log.ok && log.data.auditEvents.some((e) => (e.summary || '').includes(title))) throw new Error('private title in the audit log');
    // a member with Edit sees it
    const ed = { email: 'dawah-editor@example.org', password: 'test-pass-dw-ed' };
    const uid = await t.mkUser(ed.email, ed.password);
    const a = await t.m('SetAccess', { orgId: O, userUid: uid, module: 'dawah', level: 'edit', email: null });
    if (!a.ok) throw new Error('SetAccess: ' + a.error);
    await t.signInAs(ed.email, ed.password); await t.waitText(/Assalamu alaikum/);
    const el = await t.q('WfItems', { orgId: O, modules: ['dawah'], sensMods: ['dawah'], hasSens: true });
    if (!el.ok) throw new Error('editor list: ' + el.error);
    if (![...el.data.wfInstances, ...el.data.sens].some((x) => x.id === it.id)) throw new Error('an Edit member cannot see the private item');
    const eo = await t.q('WfItem', { orgId: O, id: it.id, module: 'dawah', sensitive: true });
    if (!eo.ok) throw new Error('an Edit member cannot open the private item: ' + eo.error);
    await openCv();
    await t.waitText(new RegExp(title));
    // a View-only member never does
    await t.signInAs(t.viewer.email, t.viewer.password); await t.waitText(/Assalamu alaikum/);
    const vl = await t.q('WfItems', { orgId: O, modules: ['dawah'], sensMods: ['-'], hasSens: false });
    if (!vl.ok) throw new Error('viewer list: ' + vl.error);
    if ([...vl.data.wfInstances, ...vl.data.sens].some((x) => x.id === it.id)) throw new Error('a View-only member sees the private item');
    await denied(t.q('WfItems', { orgId: O, modules: ['dawah'], sensMods: ['dawah'], hasSens: true }), null, 'a View-only member claiming Edit');
    await denied(t.q('WfItem', { orgId: O, id: it.id, module: 'dawah', sensitive: false }), /not found/, 'the private item read as public');
    await denied(t.q('WfItem', { orgId: O, id: it.id, module: 'dawah', sensitive: true }), /private/, 'the private item read with View');
    await denied(t.q('WfRecord', { orgId: O, module: 'dawah', entity: 'convert', entityId: cvId, canSens: true }), null, 'the record card claiming Edit');
    const vr = await t.q('WfRecord', { orgId: O, module: 'dawah', entity: 'convert', entityId: cvId, canSens: false });
    if (!vr.ok) throw new Error('viewer record: ' + vr.error);
    if ([...vr.data.wfInstances, ...vr.data.sens].some((x) => x.id === it.id || x.sensitive)) throw new Error('the record card leaks the private item');
    const card = await page.evaluate((id) => MH.workflowCard({ module: 'dawah', entity: 'convert', entityId: id, entityLabel: 'New Muslim record', sensitive: true }), cvId);
    if (card.replace(/<[^>]+>/g, '').trim()) throw new Error('the private card is shown to View');
    await t.go('workflows'); await page.waitForTimeout(1500);
    if ((await t.text()).includes(title)) throw new Error('the private title is on screen for View');
    await t.signInAs(t.admin.email, t.admin.password); await t.waitText(/Assalamu alaikum/);
  });

  await step('view-only member: no private records, no writes, not in search', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.q('DwData', { orgId: t.orgId });
    if (!r.ok) throw new Error('viewer could not read: ' + r.error);
    if (JSON.stringify(r.data).includes('ana.ortiz@example.org')) throw new Error('visitor contact details leaked to a viewer');
    const p = await t.q('DwPrivate', { orgId: t.orgId });
    if (p.ok) throw new Error('viewer read new Muslim records');
    const w = await t.m('DwCreateConvert', { orgId: t.orgId, name: 'Should Fail', preferredName: '', gender: 'b', email: '', phone: '', contactPref: 'any', privacy: 'open', consent: true, shahadaAt: later(0), witness1: '', witness2: '', source: 'other', notes: '', d1: later(7), d2: later(30), d3: later(90), d4: later(180), d5: later(365) });
    if (w.ok) throw new Error('viewer created a new Muslim record');
    const m = await t.m('DwCreateMember', { orgId: t.orgId, name: 'Should Fail', gender: 'b', canGuide: true, canMentor: false, languages: '', email: '', phone: '' });
    if (m.ok) throw new Error('viewer added a team member');
    const s = await t.m('DwScheduleVisit', { orgId: t.orgId, id: visitId, scheduledAt: later(3), hostId: brotherId });
    if (s.ok) throw new Error('viewer scheduled a visit');
    const bv = await t.m('DwBookVisit', { orgId: t.orgId, kind: 'school', groupName: 'Viewer booking', groupSize: 5, ageGroup: 'teens', preferredAt: later(5), language: '', accessNeeds: '', message: '', contactName: 'Test Person', email: 'x@example.org', phone: '', status: 'new' });
    if (bv.ok) throw new Error('viewer booked a visit');
    const ic = await t.m('DwIntakeConvert', { orgId: t.orgId, name: 'Should Fail', preferredName: '', gender: 'b', email: '', phone: '', contactPref: 'any', privacy: 'open', consent: true, shahadaAt: later(0), witness1: '', witness2: '', source: 'other', notes: '', needs: [], classStartedAt: null, d1: later(7), d2: later(30), d3: later(90), d4: later(180), d5: later(365), s1: 'due', s2: 'due', s3: 'due', s4: 'due', s5: 'due' });
    if (ic.ok) throw new Error('viewer used the intake wizard operation');
    const pc = await t.m('DwClearPlan', { orgId: t.orgId, campaignId: campId });
    if (pc.ok) throw new Error('viewer changed an event plan');
    const pub = await t.m('DwPublicRequestVisit', { orgId: t.orgId, kind: 'individual', groupName: '', groupSize: 1, ageGroup: 'adults', preferredAt: later(4), language: '', accessNeeds: '', message: '', contactName: 'Viewer Guest', email: 'guest@example.org', phone: '' });
    if (!pub.ok) throw new Error('public request failed for a signed-in member: ' + pub.error);
    await t.go('dawah');
    await t.waitText(/Visit request form/);
    if (await page.$('[data-act="dw_tab"][data-v="care"]')) throw new Error('viewer sees the New Muslims tab');
    if (await page.$('[data-act="dw_vsched"]')) throw new Error('viewer sees Schedule');
    await page.fill('#gq', 'Yahya');
    await page.waitForTimeout(600);
    const res = await page.$$eval('#gres .sr', (els) => els.map((e) => e.textContent).join(' | '));
    if (/Yahya|Jonathan/.test(res)) throw new Error('new Muslim record shown in search to a viewer: ' + res);
    await page.fill('#gq', '');
    await page.keyboard.press('Escape');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    const a = await t.m('DwScheduleVisit', { orgId: t.otherOrgId, id: visitId, scheduledAt: later(3), hostId: brotherId });
    if (a.ok) throw new Error('scheduled a visit through another organization');
    const b = await t.m('DwUpdateConvert', { orgId: t.otherOrgId, id: cvId, name: 'Hijack', preferredName: '', email: '', phone: '', contactPref: 'any', privacy: 'open', shahadaAt: later(0), witness1: '', witness2: '', source: 'other', notes: '', d1: later(7), d2: later(30), d3: later(90), d4: later(180), d5: later(365) });
    if (b.ok) throw new Error('updated a new Muslim record through another organization');
    const c = await t.m('DwDeleteConvert', { orgId: t.otherOrgId, id: cvId });
    if (c.ok) throw new Error('deleted a record through another organization');
    const d = await t.m('DwMoveStock', { orgId: t.otherOrgId, itemId, qty: 5, reason: 'received', movedAt: later(0), note: '' });
    if (d.ok) throw new Error('moved stock through another organization');
    const still = (await priv(t.orgId)).dwConverts.find((x) => x.id === cvId);
    if (!still || still.name !== 'Jonathan Price') throw new Error('record changed by a cross-organization call');
  });

  await step('a manager removes a record on request (record and follow-ups)', async () => {
    const r = await t.m('DwDeleteConvert', { orgId: t.orgId, id: cvId });
    if (!r.ok) throw new Error('delete: ' + r.error);
    const p = await priv(t.orgId);
    if (p.dwConverts.some((x) => x.id === cvId) || p.dwTouches.some((x) => x.convert.id === cvId)) throw new Error('record or follow-ups remain');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('DwSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await data(t.otherOrgId);
    if (d.dwVisits.length < 4 || d.dwMembers.length < 4 || d.dwItems.length < 4 || d.dwPartners.length < 3) throw new Error('seed data missing');
    const p = await t.q('DwPrivate', { orgId: t.otherOrgId });
    if (!p.ok || p.data.dwConverts.length < 3 || p.data.dwTouches.length < 15) throw new Error('seed care data missing');
  });
};
