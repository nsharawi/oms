// People module: end-to-end test on the real SQL Connect schema and rules.
const iso = (d) => d.toISOString().slice(0, 10);
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => { await page.click(sel); await page.waitForTimeout(150); };
  const dlgOpen = async (sel, ms = 10000) => { await page.waitForSelector('#dlg.on ' + sel, { timeout: ms }); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.querySelector('#dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const data = async (orgId) => { const r = await t.q('PpData', { orgId: orgId || t.orgId }); if (!r.ok) throw new Error('PpData: ' + r.error); return r.data; };
  const tab = async (k) => { await click(`[data-act="pp_tab"][data-v="${k}"]`); };
  let otherPersonId = null;

  await t.step('empty state for a brand-new organization', async () => {
    await t.go('people');
    await t.waitText(/No one in the directory yet/);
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

  await t.step('CSV import adds valid rows and skips bad ones', async () => {
    await tab('dir');
    await click('#main [data-act="pp_import"]');
    await dlgOpen('#pp_im_text');
    await page.fill('#pp_im_text', 'name,email,phone,tags\nIdris Bakr,idris@example.com,408-555-0191,parent\nNoura Salem,bad@,(408) 555-0192,\nSumaya Again,sumaya.karim@example.com,,');
    await click('[data-act="pp_im_prev"]');
    await dlgOpen('[data-act="pp_im_go"]');
    await click('[data-act="pp_im_go"]');
    await dlgClosed();
    await t.waitText(/Idris Bakr/);
    const d = await data();
    if (d.ppPersons.length !== 2) throw new Error('expected 2 people after import, got ' + d.ppPersons.length);
  });

  await t.step('General Assembly: schedule and check in', async () => {
    await tab('mem');
    await click('#main [data-act="pp_gaplan"]');
    await dlgOpen('#pp_g_date');
    await page.fill('#pp_g_date', iso(new Date(Date.now() + 40 * 864e5)));
    await click('[data-act="pp_g_save"]');
    await dlgClosed();
    await t.waitText(/Annual General Assembly/);
    const d = await data();
    const r = await t.m('PpCheckIn', { orgId: t.orgId, assemblyId: d.ppAssemblies[0].id, personId: d.ppPersons[0].id });
    if (!r.ok) throw new Error('check-in failed: ' + r.error);
    if ((await data()).ppAttendances.length !== 1) throw new Error('attendance not saved');
  });

  await t.step('demo sample data, then merge a duplicate', async () => {
    const r = await t.m('PpSeedDemo', { orgId: t.orgId });
    if (!r.ok) throw new Error('seed: ' + r.error);
    let d = await data();
    if (d.ppPersons.length !== 28) throw new Error('seed people count ' + d.ppPersons.length);
    await page.evaluate(() => { MH.invalidate('people.'); MH.render(); });
    await click('[data-act="pp_tab"][data-v="dir"]');
    await page.waitForSelector('#main [data-act="pp_merge"]', { timeout: 15000 });
    await click('#main [data-act="pp_merge"]');
    await dlgOpen('[data-act="pp_mg_do"]');
    await click('[data-act="pp_mg_do"]');
    await page.waitForTimeout(1500);
    d = await data();
    if (d.ppPersons.length !== 27) throw new Error('merge did not remove the duplicate: ' + d.ppPersons.length);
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
