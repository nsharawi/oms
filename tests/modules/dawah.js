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
  let brotherId, sisterId, visitId, cvId, itemId;

  await step('empty states for a new organization', async () => {
    await t.go('dawah');
    await t.waitText(/No visit requests yet/);
    await t.waitText(/Visit request form/);
    await tab('care'); await t.waitText(/No new Muslims recorded yet/);
    await tab('outreach'); await t.waitText(/No outreach events yet/);
    await tab('lit'); await t.waitText(/No literature yet/);
    await tab('partners'); await t.waitText(/No partners yet/);
    await tab('team'); await t.waitText(/No outreach team yet/);
    await t.shot('empty');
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

  await step('record a new Muslim with consent and a follow-up plan', async () => {
    await tab('care');
    await click('.page-head [data-act="dw_cvnew"]');
    await click('[data-act="dw_cvok"]');
    await waitDlg(/Enter a full name.*Choose brother or sister.*Ask for their permission first/);
    await page.fill('#dw_f_name', 'Jonathan Price');
    await page.fill('#dw_f_pn', 'Yahya');
    await click('[data-act="dw_fseg"][data-g="g"][data-k="b"]');
    await page.fill('#dw_f_w1', 'Yusuf Adams');
    await page.fill('#dw_f_ph', '(408) 555-0190');
    await click('[data-act="dw_fsw"][data-g="consent"]');
    await click('[data-act="dw_cvok"]');
    await dlgClosed();
    await t.waitText(/Yahya.*Shahada record.*Follow-up plan.*1-week check-in.*1-year check-in/);
    const p = await priv();
    const c = p.dwConverts.find((x) => x.name === 'Jonathan Price');
    if (!c || !c.consent || c.privacy !== 'discreet') throw new Error('record not saved with consent and discreet default');
    cvId = c.id;
    const steps = p.dwTouches.filter((x) => x.convert.id === cvId).map((x) => x.step).sort().join(',');
    if (steps !== 'm1,m12,m3,m6,w1') throw new Error('follow-up cadence missing: ' + steps);
    await t.shot('person');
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
