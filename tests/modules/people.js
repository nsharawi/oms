// People module: end-to-end test on the real SQL Connect schema and rules.
const iso = (d) => d.toISOString().slice(0, 10);
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => { await page.click(sel); await page.waitForTimeout(150); };
  const dlgOpen = async (sel, ms = 10000) => { await page.waitForSelector('#dlg.on ' + sel, { timeout: ms }); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.querySelector('#dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const data = async (orgId) => { const r = await t.q('PpData', { orgId: orgId || t.orgId }); if (!r.ok) throw new Error('PpData: ' + r.error); return r.data; };
  const tab = async (k) => { await click(`[data-act="pp_tab"][data-v="${k}"]`); };
  const sleep = (ms) => page.waitForTimeout(ms);
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return; await sleep(200); } throw new Error('timeout: ' + what + ' — dialog: ' + (await t.dlgText()).slice(0, 300)); };
  const waitDlg = (re) => until(async () => re.test(await t.dlgText()), 'dialog ' + re);
  const waitSnack = (re) => until(async () => re.test(await t.snackText()), 'snack ' + re, 8000);
  const next = async () => { await click('#dlg [data-act="wzNext"]'); };
  const stepIs = async (id) => { await page.waitForSelector(`#dlg .wz-body[data-step="${id}"]`, { timeout: 10000 }); };
  let otherPersonId = null;

  { // diagnostic: which People operations work on this emulator
    const r1 = await t.m('PpAddPlan', { orgId: t.otherOrgId, name: 'Diag', priceCents: 0, coversHousehold: false });
    console.log('[diag] PpAddPlan', JSON.stringify(r1).slice(0, 300));
    const r2 = await t.q('PpData', { orgId: t.otherOrgId });
    console.log('[diag] PpData', JSON.stringify(r2).slice(0, 300));
  }
  await t.step('empty state for a brand-new organization', async () => {
    await t.go('people');
    await t.waitText(/No one in the directory yet/);
    await t.waitText(/Get started with People.*0 of 6 done.*Add your membership plans/);
    await click('#main .ob-card [data-act="pp_plan"]');
    await dlgOpen('#pp_pl_name');
    await click('#dlg [data-act="closeDlg"]'); await dlgClosed();
    const d = await data();
    if (d.ppPersons.length || d.ppPlans.length || d.ppMessages.length) throw new Error('new org is not empty');
    await tab('mem'); await t.waitText(/No General Assembly scheduled.*No membership plans yet/);
    await tab('msg'); await t.waitText(/No messages yet/);
    await tab('lead'); await t.waitText(/No board members yet/);
    await t.shot('empty');
    await tab('dir');
  });

  await t.step('add a membership plan with validation', async () => {
    await tab('mem');
    await click('#main [data-act="pp_plan"]');
    await dlgOpen('#pp_pl_name');
    await page.fill('#pp_pl_name', 'Family');
    await page.fill('#pp_pl_price', 'abc');
    await click('[data-act="pp_pl_save"]');
    await dlgOpen('.tf.err #pp_pl_price');
    await page.fill('#pp_pl_price', '200');
    await click('[data-act="pp_pl_cov"]');
    await click('[data-act="pp_pl_save"]');
    await dlgClosed();
    await t.waitText(/Family.*\$200/);
    const d = await data();
    if (d.ppPlans.length !== 1 || d.ppPlans[0].priceCents !== 20000 || !d.ppPlans[0].coversHousehold) throw new Error('plan not saved: ' + JSON.stringify(d.ppPlans));
  });

  await t.step('add a person (validation, new household, membership paid today)', async () => {
    await tab('dir');
    await click('#main [data-act="pp_add"]');
    await dlgOpen('#pp_f_first');
    await click('[data-act="pp_f_save"]');
    await dlgOpen('.tf.err #pp_f_first');
    await page.fill('#pp_f_first', 'Sumaya');
    await page.fill('#pp_f_last', 'Karim');
    await page.fill('#pp_f_email', 'not-an-email');
    await click('[data-act="pp_f_save"]');
    await dlgOpen('.tf.err #pp_f_email');
    await page.fill('#pp_f_email', 'sumaya.karim@example.com');
    await page.fill('#pp_f_phone', '408 555 0190');
    await page.selectOption('#pp_f_hh', 'new'); await page.waitForTimeout(150);
    await page.fill('#pp_f_addr', '9 Olive St, San Jose');
    const planId = (await data()).ppPlans[0].id;
    await page.selectOption('#pp_f_plan', planId); await page.waitForTimeout(150);
    await click('[data-act="pp_f_save"]');
    await dlgOpen('#pp_rn_plan', 15000); // record the dues next
    await click('[data-act="pp_rn_m"][data-v="check"]');
    await click('[data-act="pp_rn_save"]');
    await dlgClosed();
    await t.waitText(/Sumaya Karim.*Active/);
    const d = await data();
    const p = d.ppPersons.find((x) => x.firstName === 'Sumaya');
    if (!p || p.status !== 'active' || !p.expiresOn || !p.household) throw new Error('person not saved as active member: ' + JSON.stringify(p));
    if (d.ppPayments.length !== 1 || d.ppPayments[0].amountCents !== 20000 || d.ppPayments[0].method !== 'check') throw new Error('payment missing');
    if (d.ppHouseholds.length !== 1) throw new Error('household missing');
    await t.shot('profile');
  });

  await t.step('edit the person, add a note, tags and a board role', async () => {
    await click('#main .btn-row [data-act="pp_edit"]');
    await dlgOpen('#pp_f_last');
    await page.fill('#pp_f_last', 'Karim-Saleh');
    await click('[data-act="pp_f_save"]');
    await dlgClosed();
    await t.waitText(/Sumaya Karim-Saleh/);
    await page.fill('#pp_note', 'Called about volunteering at the food drive.');
    await click('[data-act="pp_noteadd"]');
    await t.waitText(/Called about volunteering/);
    await click('#main [data-act="pp_tags"]');
    await dlgOpen('[data-act="pp_tg_t"]');
    await click('[data-act="pp_tg_t"][data-v="volunteer"]');
    await click('[data-act="pp_tg_done"]');
    await dlgClosed();
    await click('#main [data-act="pp_role"]');
    await dlgOpen('#pp_rf_g');
    await page.fill('#pp_rf_s', '2027-01-01'); await page.fill('#pp_rf_e', '2026-01-01');
    await click('[data-act="pp_rf_save"]');
    await dlgOpen('.tf.err #pp_rf_e');
    await page.fill('#pp_rf_e', '2028-12-31');
    await click('[data-act="pp_rf_save"]');
    await dlgClosed();
    await t.waitText(/Director · Board of directors/);
    const d = await data();
    const p = d.ppPersons.find((x) => x.firstName === 'Sumaya');
    if (p.lastName !== 'Karim-Saleh' || !/volunteer/.test(p.tags || '')) throw new Error('edit/tags not saved');
    if (d.ppNotes.length !== 1 || d.ppRoles.length !== 1) throw new Error('note/role not saved');
  });

  await t.step('message is logged as not sent (messaging not connected)', async () => {
    await click('#main [data-act="pp_compose"][data-ch="email"]');
    await dlgOpen('#pp_c_body');
    await click('[data-act="pp_cm_next"]');
    await dlgOpen('.tf.err #pp_c_subj');
    await page.fill('#pp_c_subj', 'Food drive');
    await page.fill('#pp_c_body', 'Assalamu alaikum {first}, thank you for helping.');
    await click('[data-act="pp_cm_next"]');
    await dlgOpen('.pp_mail');
    await click('[data-act="pp_cm_send"]');
    await dlgClosed();
    await click('#main [data-act="pp_back"]');
    await tab('msg');
    await t.waitText(/Food drive.*Not sent/);
    const d = await data();
    if (d.ppMessages.length !== 1 || d.ppMessages[0].status !== 'not_sent') throw new Error('message not logged as not_sent');
  });

  await t.step('smart list: create, list, delete', async () => {
    await tab('lists');
    await click('#main [data-act="pp_newlist"]');
    await dlgOpen('#pp_lb_name');
    await click('[data-act="pp_lb_save"]');
    await dlgOpen('.tf.err #pp_lb_name');
    await page.fill('#pp_lb_name', 'Active volunteers');
    await click('[data-act="pp_lb_save"]');
    await dlgClosed();
    await t.waitText(/Active volunteers.*Sumaya/);
    let d = await data();
    if (d.ppLists.length !== 1 || d.ppListRules.length !== 2) throw new Error('list or rules not saved');
    await click('#main [data-act="pp_dellist"]');
    await t.waitText(/Lists update themselves/);
    d = await data();
    if (d.ppLists.length !== 0) throw new Error('list not deleted');
  });

  await t.step('household wizard: validation, members with family roles, family plan, review and Change', async () => {
    await tab('hh');
    await click('#main [data-act="pp_hhwiz"]');
    await stepIs('home');
    await next();
    await dlgOpen('.tf.err #pp_hw_fam');
    await page.fill('#pp_hw_fam', 'Haddad');
    await page.fill('#pp_hw_addr', '12 Cedar Ave, San Jose');
    await next(); await stepIs('mem');
    await page.fill('#pp_hw_f0', 'Omar');
    await page.fill('#pp_hw_e0', 'omar@');
    await next();
    await dlgOpen('.tf.err #pp_hw_e0');
    await page.fill('#pp_hw_e0', 'omar.haddad@example.com');
    await click('#dlg [data-act="pp_hw_add"]');
    await page.fill('#pp_hw_f1', 'Layla');
    await click('#dlg [data-act="pp_hw_add"]');
    await page.fill('#pp_hw_f2', 'Yusuf');
    const roles = await page.evaluate(() => [0, 1, 2].map((i) => document.getElementById('pp_hw_r' + i).value).join(','));
    if (roles !== 'head,spouse,child') throw new Error('default family roles: ' + roles);
    const last = await page.$eval('#pp_hw_l2', (e) => e.value); if (last !== 'Haddad') throw new Error('last name not prefilled: ' + last);
    await next(); await stepIs('plan');
    const planId = (await data()).ppPlans[0].id;
    await page.selectOption('#pp_hw_plan', planId); await sleep(200);
    await waitDlg(/Covers the adults: Omar, Layla/);
    await click('#dlg [data-act="pp_wset"][data-k="m"][data-v="check"]');
    await next(); await stepIs('__review');
    await waitDlg(/Haddad household.*Head of household.*Omar Haddad.*Spouse.*Layla Haddad.*Child.*Yusuf Haddad.*Family/);
    await click('#dlg .wz-rev [data-act="wzGo"][data-i="0"]');
    await stepIs('home');
    const fam = await page.$eval('#pp_hw_fam', (e) => e.value); if (fam !== 'Haddad') throw new Error('Change lost the answers');
    await next(); await next(); await next(); await stepIs('__review');
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Haddad household/);
    const d = await data();
    const h = d.ppHouseholds.find((x) => x.name === 'Haddad household'); if (!h) throw new Error('household not saved');
    const hp = d.ppPersons.filter((x) => x.household && x.household.id === h.id);
    const by = Object.fromEntries(hp.map((x) => [x.firstName, x]));
    if (hp.length !== 3 || by.Omar.familyRole !== 'head' || by.Layla.familyRole !== 'spouse' || by.Yusuf.familyRole !== 'child') throw new Error('members or roles wrong: ' + JSON.stringify(hp));
    if (by.Omar.status !== 'active' || by.Layla.status !== 'active' || by.Yusuf.status !== 'none') throw new Error('family plan coverage wrong');
    if (!d.ppPayments.some((x) => x.method === 'check' && x.person.id === by.Omar.id)) throw new Error('household dues not recorded');
  });

  await t.step('membership wizard: existing person paid now', async () => {
    await tab('mem');
    await click('#main [data-act="pp_apply"]');
    await stepIs('who');
    await next();
    await dlgOpen('.tf.err #pp_ap_pid');
    const yusuf = (await data()).ppPersons.find((x) => x.firstName === 'Yusuf').id;
    await page.selectOption('#pp_ap_pid', yusuf);
    await next(); await stepIs('plan');
    await next(); await stepIs('pay');
    await next(); await stepIs('__review');
    await waitDlg(/Recording \$200/);
    await waitDlg(/Yusuf Haddad.*Payment method\s*Check/); // the method chosen in the household wizard is remembered
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Yusuf Haddad/);
    const p = (await data()).ppPersons.find((x) => x.id === yusuf);
    if (p.status !== 'active' || !p.expiresOn) throw new Error('existing applicant not activated: ' + JSON.stringify(p));
  });

  await t.step('membership wizard: new applicant saved as pending, draft resumes after closing', async () => {
    await tab('mem');
    await click('#main [data-act="pp_apply"]');
    await stepIs('who');
    if (await page.$('#dlg [data-act="pp_wset"][data-k="who"]')) await click('#dlg [data-act="pp_wset"][data-k="who"][data-v="new"]');
    await next();
    await dlgOpen('.tf.err #pp_ap_first');
    await page.fill('#pp_ap_first', 'Bilal');
    await page.fill('#pp_ap_last', 'Ahmed');
    await page.fill('#pp_ap_email', 'omar.haddad@example.com');
    await next();
    await dlgOpen('.tf.err #pp_ap_email');
    await waitDlg(/Omar Haddad already uses this/);
    await page.fill('#pp_ap_email', 'bilal.ahmed@example.com');
    await next(); await stepIs('plan');
    await next(); await stepIs('pay');
    await click('#dlg [data-act="pp_wset"][data-k="paid"]');
    await waitDlg(/Saved as a pending application/);
    await next(); await stepIs('__review');
    await click('#dlg .dlg-head [data-act="closeDlg"]');
    await dlgClosed();
    await waitSnack(/Draft kept/);
    await click('#main [data-act="pp_apply"]');
    await dlgOpen('[data-act="wzResume"]');
    await click('#dlg [data-act="wzResume"]');
    await stepIs('__review');
    await waitDlg(/will wait for approval.*Bilal Ahmed/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Bilal Ahmed/);
    const p = (await data()).ppPersons.find((x) => x.firstName === 'Bilal');
    if (!p || p.status !== 'pending' || !p.appliedOn || !p.plan) throw new Error('application not pending: ' + JSON.stringify(p));
  });

  await t.step('profile shows the workflow and documents cards', async () => {
    const w = await t.m('WfCreateWorkflow', { orgId: t.orgId, name: 'Membership review', description: 'Test', module: 'people', entity: 'person', template: '' });
    if (!w.ok) throw new Error('create workflow: ' + w.error);
    const wid = w.data.wfWorkflow_insert.id;
    const s = await t.m('WfAddStatus', { orgId: t.orgId, workflowId: wid, name: 'Applied', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s.ok) throw new Error('add status: ' + s.error);
    await page.evaluate(() => { MH.invalidate('wf.'); MH.render(); });
    await tab('dir');
    await page.fill('#pp_q', 'Bilal'); await sleep(300);
    await click('#pp_rows [data-act="pp_open"]');
    await t.waitText(/Bilal Ahmed/);
    await page.waitForSelector('#main .wf-rec', { timeout: 15000 });
    await page.waitForSelector('#main .fl-card', { timeout: 15000 });
    await t.waitText(/Workflows?.*Start workflow/);
    await t.shot('profile-cards');
    await click('#main [data-act="pp_back"]');
    await page.fill('#pp_q', ''); await page.dispatchEvent('#pp_q', 'input'); await sleep(200);
  });

  await t.step('import wizard: match columns, duplicate check, tag everyone, review', async () => {
    await tab('dir');
    const before = (await data()).ppPersons.length;
    await click('#main [data-act="pp_import"]');
    await stepIs('file');
    await next();
    await dlgOpen('.tf.err #pp_iw_text');
    await page.fill('#pp_iw_text', 'Full name,Email address,Mobile,Notes\nIdris Bakr,idris@example.com,408-555-0191,"likes ""tea"", coffee"\nNoura Salem,bad@,(408) 555-0192,\nSumaya Again,sumaya.karim@example.com,(408) 555-0199,');
    await next(); await stepIs('map');
    const map = await page.evaluate(() => [0, 1, 2, 3].map((i) => document.getElementById('pp_iw_m' + i).value).join(','));
    if (map !== 'name,email,phone,') throw new Error('column guess: ' + map);
    await waitDlg(/likes "tea", coffee/);
    await page.selectOption('#pp_iw_m3', 'email');
    await next();
    await waitDlg(/Email is chosen for two columns/);
    await page.selectOption('#pp_iw_m3', '');
    await next(); await stepIs('check');
    await waitDlg(/1\s*New people\s*1\s*Already in the directory\s*1\s*Need fixing/);
    await waitDlg(/Already in the directory as Sumaya Karim-Saleh/);
    await page.selectOption('#pp_iw_tag', 'newcomer');
    await next(); await stepIs('__review');
    await waitDlg(/1 records will be saved/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Idris Bakr/);
    const d = await data();
    if (d.ppPersons.length !== before + 1) throw new Error('expected one new person, got ' + (d.ppPersons.length - before));
    const idris = d.ppPersons.find((x) => x.firstName === 'Idris');
    if (!/newcomer/.test(idris.tags || '') || idris.phone !== '(408) 555-0191') throw new Error('import values wrong: ' + JSON.stringify(idris));
  });

  await t.step('bulk tag the selected people', async () => {
    await tab('dir');
    await page.evaluate(() => { const s = MH.state.people; s.ft = ''; s.fs = 'all'; s.q = ''; MH.render(); });
    await click('#main [data-act="pp_sel"]');
    const ids = await page.$$eval('#pp_rows [data-act="pp_selt"]', (els) => els.slice(0, 2).map((e) => e.dataset.id));
    for (const id of ids) await click(`#pp_rows [data-act="pp_selt"][data-id="${id}"]`);
    await t.waitText(/2 selected/);
    await click('#main [data-act="pp_bt"]');
    await dlgOpen('[data-act="pp_bt_tag"]');
    await click('#dlg [data-act="pp_bt_save"]');
    await waitDlg(/Choose a tag first/);
    await click('#dlg [data-act="pp_bt_tag"][data-v="donor"]');
    await click('#dlg [data-act="pp_bt_save"]');
    await dlgClosed();
    const d = await data();
    for (const id of ids) { const p = d.ppPersons.find((x) => x.id === id); if (!/donor/.test(p.tags || '')) throw new Error('bulk tag missing on ' + p.firstName); }
    await click('#main [data-act="pp_sel_x"]');
  });

  await t.step('General Assembly: schedule and check in', async () => {
    await tab('mem');
    await click('#main [data-act="pp_gaplan"]');
    await dlgOpen('#pp_g_date');
    await page.fill('#pp_g_date', iso(new Date(Date.now() + 40 * 864e5)));
    await click('[data-act="pp_g_save"]');
    await dlgClosed();
    await t.waitText(/Annual General Assembly/);
    await page.waitForSelector('#main .fl-card', { timeout: 15000 });
    await t.waitText(/Meeting documents/);
    const d = await data();
    const r = await t.m('PpCheckIn', { orgId: t.orgId, assemblyId: d.ppAssemblies[0].id, personId: d.ppPersons[0].id });
    if (!r.ok) throw new Error('check-in failed: ' + r.error);
    if ((await data()).ppAttendances.length !== 1) throw new Error('attendance not saved');
  });

  await t.step('demo sample data, then merge a duplicate', async () => {
    const before = (await data()).ppPersons.length;
    const r = await t.m('PpSeedDemo', { orgId: t.orgId });
    if (!r.ok) throw new Error('seed: ' + r.error);
    let d = await data();
    const seeded = d.ppPersons.length;
    if (seeded <= before) throw new Error('seed added no people');
    await page.evaluate(() => { MH.invalidate('people.'); MH.render(); });
    await click('[data-act="pp_tab"][data-v="dir"]');
    await page.waitForSelector('#main [data-act="pp_merge"]', { timeout: 15000 });
    await click('#main [data-act="pp_merge"]');
    await dlgOpen('[data-act="pp_mg_do"]');
    await click('[data-act="pp_mg_do"]');
    await page.waitForTimeout(1500);
    d = await data();
    if (d.ppPersons.length !== seeded - 1) throw new Error('merge did not remove the duplicate: ' + d.ppPersons.length);
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await t.shot('directory');
  });

  await t.step('cross-organization: a record id from another organization is denied', async () => {
    const a = await t.m('PpAddPerson', { orgId: t.otherOrgId, firstName: 'Other', lastName: 'Org', email: 'other@example.org', phone: null, householdId: null, tags: null, status: 'none', planId: null, appliedOn: null, summary: 'x' });
    if (!a.ok) throw new Error('setup in other org failed: ' + a.error);
    otherPersonId = a.data.ppPerson_insert.id;
    const r = await t.m('PpUpdatePerson', { orgId: t.orgId, id: otherPersonId, firstName: 'Hijack', lastName: 'X', email: null, phone: null, householdId: null, tags: null, summary: 'x' });
    if (r.ok) throw new Error('update across organizations was allowed');
    const n = await t.m('PpAddNote', { orgId: t.orgId, personId: otherPersonId, body: 'x' });
    if (n.ok) throw new Error('note on another organization’s person was allowed');
    const o = await data(t.otherOrgId);
    if (o.ppPersons[0].firstName !== 'Other') throw new Error('other org record changed');
  });

  await t.step('view-only user can read but cannot write', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await page.waitForTimeout(1500);
    await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.orgId);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await t.go('people');
    await t.waitText(/You can view People/);
    if (await page.$('#main [data-act="pp_add"]')) throw new Error('view user sees Add person');
    const d = await data();
    if (!d.ppPersons.length) throw new Error('viewer cannot read');
    const w = await t.m('PpAddPerson', { orgId: t.orgId, firstName: 'No', lastName: 'Access', email: null, phone: '(408) 555-0000', householdId: null, tags: null, status: 'none', planId: null, appliedOn: null, summary: 'x' });
    if (w.ok) throw new Error('view user was able to add a person');
    const o = await t.q('PpData', { orgId: t.otherOrgId });
    if (o.ok) throw new Error('viewer read another organization');
    await t.shot('viewer');
  });
};
