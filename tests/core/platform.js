/* Core platform features: wizard, first-run checklist, version notice, mutate close:'own', MH.refresh, workflows.
   Runs as a core suite: t.admin has admin "manage" and "workflows" manage in t.orgId and t.otherOrgId;
   t.viewer has "workflows" view in t.orgId only. */
module.exports = async function (t) {
  const { page } = t;
  const sleep = (ms) => page.waitForTimeout(ms);
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); let last; while (Date.now() - t0 < ms) { last = await fn(); if (last) return last; await sleep(200); } throw new Error('timeout: ' + what); };
  const waitDlg = (re) => until(async () => re.test(await t.dlgText()), 'dialog ' + re + ' — dialog shows: ' + '');
  const waitSnack = async (re) => { try { await until(async () => re.test(await t.snackText()), 'snack ' + re, 8000); } catch (e) { throw new Error(e.message + ' — snack shows: ' + (await t.snackText())); } };
  const act = (sel) => page.click(sel);
  const fire = (name, data = {}) => page.evaluate(([n, d]) => { const b = document.createElement('button'); b.dataset.act = n; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [name, data]);
  const ok = (r, what) => { if (!r.ok) throw new Error(what + ': ' + r.error); return r.data; };
  const denied = (r, re, what) => { if (r.ok) throw new Error(what + ' was allowed'); if (re && !re.test(r.error)) throw new Error(what + ' denied with an unexpected message: ' + r.error); };
  const O = t.orgId;
  const adminUid = await page.evaluate(() => MH.user.uid);
  const toOrg = async () => {
    await t.waitText(/Assalamu alaikum/);
    const cur = await page.evaluate(() => MH.org && MH.org.id);
    if (cur !== O) { await page.evaluate((id) => { const b = document.createElement('button'); b.dataset.act = 'switchOrg'; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, O); await until(async () => (await page.evaluate(() => MH.org && MH.org.id)) === O, 'org switch'); await sleep(1500); await t.waitText(/Assalamu alaikum/); }
  };
  const as = async (u) => { await t.signInAs(u.email, u.password); await toOrg(); };
  const defs = async () => ok(await t.q('WfDefs', { orgId: O }), 'WfDefs');
  const items = async () => ok(await t.q('WfItems', { orgId: O, modules: ['workflows'], sensMods: ['workflows'], hasSens: true }), 'WfItems').wfInstances;

  await t.step('first-run checklist on Home offers to create the first workflow', async () => {
    await t.go('home');
    await t.waitText(/Get started with Workflows.*0 of 3 done.*Create your first workflow/);
  });

  await t.step('version notice appears when version.json has a newer build, with Reload', async () => {
    const build = await page.evaluate(() => MH.build);
    if (!build) throw new Error('no build id stamped into the page');
    const v = await page.evaluate(async () => (await (await fetch('version.json', { cache: 'no-store' })).json()).build);
    if (v !== build) throw new Error('version.json build ' + v + ' differs from page build ' + build);
    await page.route('**/version.json*', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-cache' }, body: JSON.stringify({ build: 'newer-' + Date.now() }) }));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    const txt = await until(async () => page.evaluate(() => { const e = document.querySelector('#mhVersion.on'); return e && e.textContent.replace(/\s+/g, ' '); }), 'version notice');
    if (!/A new version of Masjid Hub is available.*Reload/.test(txt)) throw new Error('notice text: ' + txt);
    if (!(await page.$('#mhVersion [data-act="reloadApp"]'))) throw new Error('no Reload button');
    await act('#mhVersion [data-act="dismissVersion"]');
    await until(async () => !(await page.$('#mhVersion.on')), 'notice dismissed');
    await page.unroute('**/version.json*');
  });

  await t.step('wizard: numbered stepper, per-step validation, review, resume after an accidental close', async () => {
    await page.evaluate(() => {
      window.__wz = MH.wizard({ id: 'test.wz', title: 'Test setup', initial: { a: '', b: '' }, steps: [
        { id: 's1', title: 'Your name', render: (v, e) => MH.field({ id: 'tw_a', label: 'Name', value: v.a, err: e.a }), read: () => ({ a: MH.val('tw_a') }), validate: (v) => (v.a ? null : { a: 'Enter a name' }), summary: (v) => [['Name', MH.esc(v.a)]] },
        { id: 's2', title: 'Your city', render: (v) => MH.field({ id: 'tw_b', label: 'City', value: v.b }), read: () => ({ b: MH.val('tw_b') }), summary: (v) => [['City', MH.esc(v.b)]] }],
        onFinish: async (v) => { window.__wzDone = v; return true; } });
      window.__wz.open();
    });
    await waitDlg(/Test setup.*Your name.*Your city.*Review/);
    if (!(await page.$('#dlg .wz-step.cur[aria-current="step"]'))) throw new Error('current step not marked');
    await act('#dlg [data-act="wzNext"]');
    await waitDlg(/Fix the highlighted fields.*Enter a name/);
    await page.fill('#tw_a', 'Aisha');
    await act('#dlg [data-act="wzNext"]');
    await waitDlg(/Step 2 of 3/);
    await page.fill('#tw_b', 'Fremont');
    await act('#dlg [data-act="closeDlg"]');
    await waitSnack(/Draft kept/);
    await page.evaluate(() => window.__wz.open());
    await waitDlg(/Pick up where you left off\?.*Start over.*Resume/);
    await act('#dlg [data-act="wzResume"]');
    await waitDlg(/Step 2 of 3/);
    const b = await page.inputValue('#tw_b'); if (b !== 'Fremont') throw new Error('draft lost the city: ' + b);
    await act('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Your name.*Change.*Aisha.*Your city.*Fremont/);
    await act('#dlg [data-act="wzFinish"]');
    await until(async () => page.evaluate(() => !!window.__wzDone && !MH.dlgIsOpen()), 'wizard finished and closed');
    const again = await page.evaluate(() => window.__wz.hasDraft()); if (again) throw new Error('draft kept after finishing');
  });

  await t.step('wizard works at phone width (400px) and in Arabic (RTL)', async () => {
    await page.setViewportSize({ width: 400, height: 820 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'toggleLang'; document.body.appendChild(b); b.click(); b.remove(); window.__wz.open(); });
    await waitDlg(/الخطوة 1 من 3/);
    const st = await page.evaluate(() => { const b = document.querySelector('#dlg .dlg-body'); return { dir: document.documentElement.dir, phone: getComputedStyle(document.querySelector('#dlg .wz-phone')).display, steps: getComputedStyle(document.querySelector('#dlg .wz-steps')).display, dw: document.querySelector('#dlg').getBoundingClientRect().width, over: b.scrollWidth - b.clientWidth }; });
    if (st.dir !== 'rtl' || st.phone === 'none' || st.steps !== 'none') throw new Error('phone/RTL stepper: ' + JSON.stringify(st));
    if (st.dw > 400 || st.over > 1) throw new Error('horizontal overflow at 400px: ' + JSON.stringify(st));
    await t.shot('wizard-phone-rtl');
    await page.evaluate(() => { window.__wz.discard(); MH.closeDlg(); window.__wz.discard(); const b = document.createElement('button'); b.dataset.act = 'toggleLang'; document.body.appendChild(b); b.click(); b.remove(); });
    await page.setViewportSize({ width: 1366, height: 860 });
  });

  await t.step('workflows: empty state, then an admin builds one from a template with the wizard', async () => {
    await t.go('workflows');
    await t.waitText(/No workflows yet.*Create a workflow/);
    await act('#main [data-act="wfNew"]');
    await waitDlg(/New workflow.*Start from.*Document review/);
    await act('#dlg [data-act="wfPickTpl"][data-k="docreview"]');
    await act('#dlg [data-act="wzNext"]');
    await waitDlg(/Name and area/);
    if ((await page.inputValue('#wn_name')) !== 'Document review') throw new Error('template name not prefilled');
    await page.selectOption('#wn_mod', 'workflows');
    await act('#dlg [data-act="wzNext"]');
    await waitDlg(/Draft.*In review.*Two different approvers.*Changes requested/);
    await act('#dlg [data-act="wzNext"]');
    await waitDlg(/Check your answers.*Document review.*Whole organization/);
    await act('#dlg [data-act="wzFinish"]');
    await t.waitText(/Document review.*Steps.*In review.*Two different approvers.*Request changes/, 30000);
    await t.shot('wf-builder');
    const d = await defs();
    const w = d.wfWorkflows.find((x) => x.template === 'docreview');
    if (!w || w.module !== 'workflows') throw new Error('workflow not saved: ' + JSON.stringify(d.wfWorkflows));
    if (d.wfStatuses.filter((s) => s.workflow.id === w.id).length !== 4) throw new Error('expected 4 steps');
  });

  // A small workflow built with the builder operations: Intake (start, 1 required field, 1 required item) → Working → Closed
  const G = {};
  await t.step('workflows: builder operations create steps, paths, fields and checklist (admin only)', async () => {
    const st = (name, category, extra = {}) => ({ orgId: O, workflowId: G.w, name, category, position: 0, isStart: false, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0, ...extra });
    G.w = ok(await t.m('WfCreateWorkflow', { sensitive: false, orgId: O, name: 'Repair test', description: 'Gate checks', module: 'workflows', entity: '', template: '' }), 'create').wfWorkflow_insert.id;
    G.a = ok(await t.m('WfAddStatus', st('Intake', 'todo', { isStart: true })), 'A').wfStatus_insert.id;
    G.b = ok(await t.m('WfAddStatus', st('Working', 'doing', { position: 10, slaDays: 2, notify: true, followUp: 'Call the requester', assignType: 'person', assigneeUid: adminUid, assigneeEmail: t.admin.email })), 'B').wfStatus_insert.id;
    G.c = ok(await t.m('WfAddStatus', st('Closed', 'done', { position: 20 })), 'C').wfStatus_insert.id;
    G.t1 = ok(await t.m('WfAddTransition', { orgId: O, workflowId: G.w, fromId: G.a, toId: G.b, name: 'Begin work', kind: 'move', gate: true, position: 0 }), 'T1').wfTransition_insert.id;
    G.t2 = ok(await t.m('WfAddTransition', { orgId: O, workflowId: G.w, fromId: G.b, toId: G.c, name: 'Close', kind: 'move', gate: true, position: 0 }), 'T2').wfTransition_insert.id;
    denied(await t.m('WfAddTransition', { orgId: O, workflowId: G.w, fromId: G.a, toId: G.b, name: 'Again', kind: 'move', gate: true, position: 0 }), /already a path/, 'duplicate path');
    denied(await t.m('WfAddTransition', { orgId: O, workflowId: G.w, fromId: G.a, toId: G.c, name: 'Approve', kind: 'approve', gate: true, position: 0 }), /approval step/i, 'approve path from a normal step');
    G.f = ok(await t.m('WfAddField', { orgId: O, workflowId: G.w, statusId: G.a, label: 'Location', kind: 'text', required: true, position: 0 }), 'F').wfField_insert.id;
    G.k = ok(await t.m('WfAddCheck', { orgId: O, workflowId: G.w, statusId: G.a, title: 'Photo taken', required: true, position: 0 }), 'K').wfCheck_insert.id;
    await page.evaluate(() => MH.refresh('wf.'));
  });

  await t.step('workflows: start an item from the Workflows page', async () => {
    await fire('wfGo');
    await until(async () => page.$('#main [data-act="wfStartDlg"]'), 'Start button');
    await act('#main [data-act="wfStartDlg"]');
    await waitDlg(/Start workflow.*Workflow.*Title/);
    await act('#dlg [data-act="wfStartSave"]');
    await waitDlg(/Choose a workflow.*Give it a short title/);
    await page.selectOption('#wfs_wf', G.w);
    await page.fill('#wfs_title', 'Leaking tap in wudu area');
    await act('#dlg [data-act="wfStartSave"]');
    await t.waitText(/Leaking tap in wudu area.*Intake.*Before moving on: 1 required field\(s\), 1 checklist item\(s\)/);
    G.i = (await items()).find((x) => x.title === 'Leaking tap in wudu area');
    if (!G.i || G.i.status.id !== G.a || G.i.round !== 1) throw new Error('item not at the first step: ' + JSON.stringify(G.i));
  });

  await t.step('workflows: a move is refused until required fields and checklist are done (server and screen)', async () => {
    const mv = (extra) => t.m('WfMove', { orgId: O, id: G.i.id, module: 'workflows', workflowId: G.w, transitionId: G.t1, fromId: G.a, round: 1, gate: true, reqFields: 1, reqChecks: 1, ...extra });
    denied(await mv({}), /required fields/, 'move without the required field');
    denied(await mv({ reqFields: 0, reqChecks: 0 }), /workflow changed/, 'move that understates the requirements');
    denied(await mv({ gate: false }), /not allowed/, 'move that claims the gate is off');
    await act('#main [data-act="wfMove"]');
    await waitSnack(/Finish what this step requires first: Location, Photo taken/);
    await page.fill(`#wff_${G.f}`, 'Brothers wudu area');
    await page.press(`#wff_${G.f}`, 'Tab');
    await waitSnack(/Saved/);
    denied(await mv({}), /checklist/, 'move without the required checklist item');
    await act(`#main [data-act="wfTick"][data-c="${G.k}"]`);
    await until(async () => page.$(`#main [data-act="wfTick"][data-c="${G.k}"][aria-checked="true"]`), 'item ticked');
    await act('#main [data-act="wfMove"]');
    await waitSnack(/Moved to Working/);
    await t.waitText(/Working.*Call the requester.*Intake → Working.*Notification recorded, not sent/);
    await t.waitText(new RegExp('Assignee\\s*' + t.admin.email.replace(/[.@]/g, '\\$&')));
    await t.shot('wf-item');
    const i = (await items()).find((x) => x.id === G.i.id);
    if (i.status.id !== G.b || i.round !== 2 || i.assigneeUid !== adminUid) throw new Error('move automations not applied: ' + JSON.stringify(i));
    denied(await mv({}), /changed since you opened it/, 'stale move');
  });

  await t.step("mutate close:'own' closes only the dialog the save started from", async () => {
    const r = await page.evaluate(async (id) => {
      const out = {};
      const save = (btn, close) => MH.mutate('WfRename', { id, module: 'workflows', title: 'Leaking tap in wudu area' }, { btn, close });
      MH.openDlg('<div class="dlg-body"><button id="tA">Save</button></div>');
      let p = save(document.querySelector('#tA'), 'own');
      MH.closeDlg(); MH.openDlg('<div class="dlg-body" id="dB">Another dialog</div>');
      await p; out.otherStays = MH.dlgIsOpen() && !!document.querySelector('#dB');
      MH.closeDlg(); MH.openDlg('<div class="dlg-body"><button id="tC">Save</button></div>');
      p = save(document.querySelector('#tC'), 'own');
      MH.openDlg('<div class="dlg-body" id="dC2"><button>Save</button></div>'); /* the same dialog redraws itself */
      await p; out.ownCloses = !MH.dlgIsOpen();
      MH.openDlg('<div class="dlg-body"><button id="tD">Save</button></div>');
      p = save(document.querySelector('#tD'), true);
      MH.closeDlg(); MH.openDlg('<div class="dlg-body" id="dE">Another</div>');
      await p; out.legacyClosesAny = !MH.dlgIsOpen();
      return out;
    }, G.i.id);
    if (!r.otherStays || !r.ownCloses || !r.legacyClosesAny) throw new Error(JSON.stringify(r));
  });

  await t.step('MH.refresh keeps data on screen while reloading; invalidate still drops it', async () => {
    const r = await page.evaluate(async (id) => {
      let n = 0; const fn = () => new Promise((res) => setTimeout(() => res({ n: ++n }), 300));
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      MH.loader('zz.t', fn); await wait(500);
      const p = MH.refresh('zz.'); const l = MH.loader('zz.t', fn);
      const during = { status: l.status, n: l.data && l.data.n, refreshing: l.refreshing };
      await p; const after = MH.loader('zz.t', fn).data.n;
      await MH.mutate('WfRename', { id, module: 'workflows', title: 'Leaking tap in wudu area' }, { refresh: ['zz.'] });
      const keep = MH.loader('zz.t', fn).data; /* right after the save, while the reload runs */
      MH.invalidate('zz.'); const dropped = MH.loader('zz.t', fn);
      return { during, after, keep: !!keep, droppedStatus: dropped.status, droppedData: dropped.data };
    }, G.i.id);
    if (r.during.status !== 'ready' || r.during.n !== 1 || !r.during.refreshing || r.after !== 2 || !r.keep || r.droppedStatus !== 'loading' || r.droppedData) throw new Error(JSON.stringify(r));
  });

  await t.step('workflows: board, list and My work', async () => {
    await act('#main [data-act="wfClose"]');
    await act('#main [data-act="wfTab"][data-v="board"]');
    await act(`#main [data-act="wfBoardWf"][data-v="${G.w}"]`).catch(() => {});
    await t.waitText(/Intake\s*0.*Working\s*1.*Leaking tap.*Closed\s*0/);
    await t.shot('wf-board');
    await act('#main [data-act="wfTab"][data-v="list"]');
    await t.waitText(/#\d+ Leaking tap in wudu area/);
    await act('#main [data-act="wfTab"][data-v="mine"]');
    await t.waitText(/Assigned to you.*Leaking tap in wudu area/);
  });

  // Two-person approval on the Document review template
  const D = {};
  const u2 = { email: 'wf-approver2@example.org', password: 'test-pass-a2' }, u3 = { email: 'wf-approver3@example.org', password: 'test-pass-a3' };
  await t.step('workflows: two-person approval; the requester cannot approve their own', async () => {
    const d = await defs();
    const w = d.wfWorkflows.find((x) => x.template === 'docreview'); D.w = w.id;
    const S = (n) => d.wfStatuses.find((s) => s.workflow.id === w.id && s.name === n);
    D.draft = S('Draft').id; D.rev = S('In review'); D.ok = S('Approved').id; D.chg = S('Changes requested').id;
    const P = (from, kind) => d.wfTransitions.find((x) => x.fromStatus.id === from && x.kind === kind);
    D.send = P(D.draft, 'move'); D.approve = P(D.rev.id, 'approve'); D.decline = P(D.rev.id, 'decline');
    const link = d.wfFields.find((f) => f.status.id === D.draft && f.required);
    const start = async (title) => ok(await t.m('WfStart', { sensitive: false, orgId: O, workflowId: D.w, module: 'workflows', entity: 'doc', entityId: 'D-1', entityLabel: 'Volunteer policy', title, dueOn: null }), 'start').wfInstance_insert.id;
    for (const [k, title] of [['i', 'Volunteer policy v2'], ['j', 'Parking letter']]) {
      D[k] = await start(title);
      ok(await t.m('WfSetValue', { orgId: O, id: D[k], module: 'workflows', workflowId: D.w, fieldId: link.id, statusId: D.draft, required: true, answer: 'https://example.org/doc' }), 'value');
      ok(await t.m('WfMove', { orgId: O, id: D[k], module: 'workflows', workflowId: D.w, transitionId: D.send.id, fromId: D.draft, round: 1, gate: true, reqFields: 1, reqChecks: 0 }), 'send');
    }
    D.vars = (id, extra) => ({ orgId: O, id, module: 'workflows', workflowId: D.w, statusId: D.rev.id, round: 2, need: 2, rule: 'role', level: 'edit', transitionId: D.approve.id, note: '', ...extra });
    denied(await t.m('WfApprove', D.vars(D.i)), /your own request/, 'requester approving');
    denied(await t.m('WfApprove', D.vars(D.i, { need: 1 })), /approval rules changed/, 'approval claiming one approver');
    for (const u of [u2, u3]) { u.uid = await t.mkUser(u.email, u.password); ok(await t.m('SetAccess', { orgId: O, userUid: u.uid, module: 'workflows', level: 'edit', email: u.email }), 'access'); }
  });

  await t.step('workflows: first approver sees it in My work and on Home, approves on screen; cannot approve twice', async () => {
    await as(u2);
    await t.waitText(/Needs attention.*Volunteer policy v2/);
    await t.go('workflows');
    await t.waitText(/Waiting for your approval.*Volunteer policy v2/);
    await page.click(`#main [data-act="wfOpen"][data-id="${D.i}"]`);
    await t.waitText(/0 of 2 approvals.*Needs two different approvers.*Approve.*Decline/);
    await act('#main [data-act="wfDecide"][data-v="approve"]');
    await waitDlg(/Approve.*Note/);
    await act('#dlg [data-act="wfDecideSave"]');
    await waitSnack(/Approved/);
    await t.waitText(/1 of 2 approvals.*You approved this/);
    denied(await t.m('WfApprove', D.vars(D.i)), /already approved/, 'second approval by the same person');
    denied(await t.m('WfDecline', D.vars(D.j, { transitionId: D.decline.id, note: 'no' })), null, 'decline without a reason');
  });

  await t.step('workflows: a different second approver completes the approval; decline needs a reason and moves back', async () => {
    await as(u3);
    ok(await t.m('WfApprove', D.vars(D.i, { note: 'Looks good' })), 'second approval');
    ok(await t.m('WfDecline', D.vars(D.j, { transitionId: D.decline.id, note: 'Add the parking map' })), 'decline');
    const all = await items();
    const i = all.find((x) => x.id === D.i), j = all.find((x) => x.id === D.j);
    if (i.status.id !== D.ok || i.round !== 3) throw new Error('not approved after two approvals: ' + JSON.stringify(i));
    if (j.status.id !== D.chg) throw new Error('decline did not move to Changes requested');
    const det = ok(await t.q('WfItem', { orgId: O, id: D.i, module: 'workflows', sensitive: false }), 'item');
    const ap = det.wfApprovals.filter((a) => a.decision === 'approved').map((a) => a.approverEmail).sort();
    if (ap.join() !== [u2.email, u3.email].sort().join()) throw new Error('approvals: ' + ap);
  });

  await t.step('workflows: a view-only user sees items but cannot move, comment or approve', async () => {
    await as(t.viewer);
    const its = ok(await t.q('WfItems', { orgId: O, modules: ['workflows'], sensMods: ['-'], hasSens: false }), 'view items').wfInstances;
    if (!its.some((x) => x.id === G.i.id)) throw new Error('viewer cannot see items');
    denied(await t.m('WfMove', { orgId: O, id: G.i.id, module: 'workflows', workflowId: G.w, transitionId: G.t2, fromId: G.b, round: 2, gate: true, reqFields: 0, reqChecks: 0 }), /Edit access/, 'viewer move');
    denied(await t.m('WfComment', { orgId: O, id: G.i.id, module: 'workflows', body: 'hello' }), /Edit access/, 'viewer comment');
    denied(await t.m('WfApprove', D.vars(D.j)), null, 'viewer approve');
    denied(await t.m('WfCreateWorkflow', { sensitive: false, orgId: O, name: 'Mine', description: '', module: 'workflows', entity: '', template: '' }), /organization admins/, 'viewer building a workflow');
    denied(await t.q('WfItems', { orgId: O, modules: ['workflows', 'funeral'], sensMods: ['-'], hasSens: false }), null, 'viewer listing an area they lack');
    await t.go('workflows');
    await t.waitText(/My work/);
    if (await page.$('#main [data-act="wfStartDlg"]')) throw new Error('viewer sees Start workflow');
    await act('#main [data-act="wfTab"][data-v="list"]');
    await page.click(`#main [data-act="wfOpen"][data-id="${G.i.id}"]`);
    await t.waitText(/Leaking tap in wudu area.*Working/);
    if (await page.$('#main [data-act="wfMove"]')) throw new Error('viewer sees move buttons');
  });

  await t.step('workflows: another organization cannot read or change these items (cross-org)', async () => {
    await as(t.admin);
    const X = t.otherOrgId;
    denied(await t.q('WfItem', { orgId: X, id: G.i.id, module: 'workflows', sensitive: false }), /not found/, 'cross-org read');
    denied(await t.m('WfMove', { orgId: X, id: G.i.id, module: 'workflows', workflowId: G.w, transitionId: G.t2, fromId: G.b, round: 2, gate: true, reqFields: 0, reqChecks: 0 }), null, 'cross-org move');
    denied(await t.m('WfStart', { sensitive: false, orgId: X, workflowId: G.w, module: 'workflows', entity: '', entityId: '', entityLabel: '', title: 'Hijack', dueOn: null }), /turned off or belongs/, 'cross-org start');
    denied(await t.m('WfAddStatus', { orgId: X, workflowId: G.w, name: 'X', category: 'todo', position: 0, isStart: false, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 }), /not found/, 'cross-org builder');
    denied(await t.m('WfDeleteItem', { orgId: X, id: G.i.id, module: 'workflows' }), /not found/, 'cross-org delete');
    const other = ok(await t.q('WfItems', { orgId: X, modules: ['workflows'], sensMods: ['-'], hasSens: false }), 'other items').wfInstances;
    if (other.length) throw new Error('items leaked into the other organization');
  });

  await t.step('workflows: every change is in the audit log', async () => {
    const log = ok(await t.q('AuditLog', { orgId: O, limit: 500 }), 'audit').auditEvents.map((e) => e.action);
    for (const a of ['workflow.create', 'workflow.status.add', 'workflow.path.add', 'workflow.field.add', 'workflow.check.add', 'workflow.start', 'workflow.field', 'workflow.check', 'workflow.move', 'workflow.approve', 'workflow.decline', 'workflow.task.auto', 'workflow.rename'])
      if (!log.includes(a)) throw new Error('missing audit action ' + a);
  });

  await t.step('workflows: record card for modules, global search, and Home checklist progress', async () => {
    await toOrg();
    await page.evaluate(() => MH.workflowCard({ module: 'workflows', entity: 'doc', entityId: 'D-1', entityLabel: 'Volunteer policy' }));
    const html = await until(async () => { const h = await page.evaluate(() => MH.workflowCard({ module: 'workflows', entity: 'doc', entityId: 'D-1', entityLabel: 'Volunteer policy' })); return /Volunteer policy v2/.test(h) && h; }, 'workflow card');
    if (!/Parking letter/.test(html) || !/Start workflow/.test(html) || !/Approved/.test(html)) throw new Error('card: ' + html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300));
    await t.go('workflows');
    await page.fill('#gq', 'leaking');
    await until(async () => /Leaking tap in wudu area/.test(await page.textContent('#gres')), 'search result');
    await page.evaluate(() => { document.querySelector('#gq').value = ''; });
    await t.go('home');
    await page.evaluate(() => MH.refresh('wf.'));
    await t.waitText(/Assalamu alaikum/);
    const txt = await t.text();
    if (/Get started with Workflows/.test(txt)) throw new Error('checklist still shown after every item is done');
  });

  // ---------- Owner rule: permissions and delegations decide, admin controlled ----------
  await t.step('access dialog: role presets never set the Workflows level; the admin chooses it', async () => {
    await fire('closeSearchFull'); await page.keyboard.press('Escape');
    await as(t.admin);
    await t.go('org');
    await t.waitText(/Members/);
    await act('#main [data-act="admInvite"]');
    await waitDlg(/Workflows.*Not set by a role/);
    for (const r of ['admin', 'staff', 'viewer']) {
      await act(`#dlg [data-act="admPreset"][data-v="${r}"]`);
      const v = await page.inputValue('#ad_workflows'); if (v !== 'none') throw new Error(`preset ${r} set Workflows to ${v}`);
    }
    if ((await page.inputValue('#ad_events')) !== 'view') throw new Error('presets stopped filling the other areas');
    await page.selectOption('#ad_workflows', 'edit');
    await act('#dlg [data-act="admPreset"][data-v="viewer"]');
    if ((await page.inputValue('#ad_workflows')) !== 'edit') throw new Error('a preset overwrote the level the admin chose');
    await act('#dlg [data-act="closeDlg"]');
  });

  const ov = { email: 'wf-oversight@example.org', password: 'test-pass-ov' };
  await t.step('workflow oversight: an admin grants view of other areas; the member can view but never move or approve', async () => {
    ov.uid = await t.mkUser(ov.email, ov.password);
    ok(await t.m('SetAccess', { orgId: O, userUid: ov.uid, module: 'events', level: 'view', email: ov.email }), 'member');
    denied(await t.m('WfGrantOversight', { orgId: t.otherOrgId, userUid: ov.uid, email: ov.email, module: '*' }), /not a member/, 'oversight in an organization they are not in');
    // granted through the member's access dialog, as an admin would
    await t.go('org'); await fire('admReload'); await t.waitText(new RegExp(ov.email.replace(/[.@]/g, '\\$&')));
    await act(`#main [data-act="admEdit"][data-uid="${ov.uid}"]`);
    await waitDlg(/Workflow oversight.*never lets them move or approve.*All areas.*Approval delegation/);
    await act('#dlg [data-act="wfOvChip"][data-k="workflows"]');
    await act('#dlg [data-act="admSaveAccess"]');
    await waitSnack(/Access updated/);
    await t.waitText(/Workflow oversight: Whole organization/);
    await as(ov);
    denied(await t.q('WfItem', { orgId: O, id: G.i.id, module: 'workflows', sensitive: false }), null, 'plain read without access');
    const it = ok(await t.q('WfItemOv', { orgId: O, id: G.i.id, module: 'workflows', scope: 'workflows' }), 'oversight read').wfInstances[0];
    if (!it || it.id !== G.i.id) throw new Error('oversight read returned no item');
    denied(await t.q('WfItemOv', { orgId: O, id: G.i.id, module: 'workflows', scope: '*' }), null, 'claiming oversight of every area');
    const its = ok(await t.q('WfOversightItems', { orgId: O, ovAll: false, ovModules: ['workflows'] }), 'oversight list').wfInstances;
    if (!its.some((x) => x.id === G.i.id)) throw new Error('oversight list misses items');
    denied(await t.q('WfOversightItems', { orgId: O, ovAll: true, ovModules: ['workflows', 'funeral'] }), null, 'oversight list beyond the grant');
    denied(await t.m('WfMove', { orgId: O, id: G.i.id, module: 'workflows', workflowId: G.w, transitionId: G.t2, fromId: G.b, round: 2, gate: true, reqFields: 0, reqChecks: 0 }), null, 'oversight move');
    denied(await t.m('WfComment', { orgId: O, id: G.i.id, module: 'workflows', body: 'x' }), null, 'oversight comment');
    denied(await t.m('WfGrantOversight', { orgId: O, userUid: ov.uid, email: ov.email, module: '*' }), /organization admins/, 'granting oversight to oneself');
    denied(await t.q('WfItemOv', { orgId: t.otherOrgId, id: G.i.id, module: 'workflows', scope: 'workflows' }), null, 'cross-org oversight read');
    await t.go('workflows');
    await act('#main [data-act="wfTab"][data-v="list"]');
    await page.click(`#main [data-act="wfOpen"][data-id="${G.i.id}"]`);
    await t.waitText(/Leaking tap in wudu area.*Working/);
    if (await page.$('#main [data-act="wfMove"]')) throw new Error('oversight member sees move buttons');
  });

  await t.step('workflow oversight: once the admin revokes it, the member is denied', async () => {
    await as(t.admin);
    ok(await t.m('WfRevokeOversight', { orgId: O, userUid: ov.uid, email: ov.email, module: 'workflows' }), 'revoke');
    await as(ov);
    denied(await t.q('WfItemOv', { orgId: O, id: G.i.id, module: 'workflows', scope: 'workflows' }), null, 'read after revoke');
    denied(await t.q('WfOversightItems', { orgId: O, ovAll: false, ovModules: ['workflows'] }), null, 'list after revoke');
  });

  const u4 = { email: 'wf-delegate4@example.org', password: 'test-pass-a4' };
  const K = {};
  const hour = 3600e3, iso = (ms) => new Date(Date.now() + ms).toISOString();
  await t.step('approval delegation: set up by the approver for themselves; only admins delegate for someone else', async () => {
    await as(t.admin);
    u4.uid = await t.mkUser(u4.email, u4.password);
    ok(await t.m('SetAccess', { orgId: O, userUid: u4.uid, module: 'workflows', level: 'edit', email: u4.email }), 'u4 access');
    const d = await defs(); const link = d.wfFields.find((f) => f.status.id === D.draft && f.required);
    for (const k of ['k', 'n']) {
      K[k] = ok(await t.m('WfStart', { sensitive: false, orgId: O, workflowId: D.w, module: 'workflows', entity: '', entityId: '', entityLabel: '', title: 'Delegation test ' + k, dueOn: null }), 'start').wfInstance_insert.id;
      ok(await t.m('WfSetValue', { orgId: O, id: K[k], module: 'workflows', workflowId: D.w, fieldId: link.id, statusId: D.draft, required: true, answer: 'https://example.org/d' }), 'value');
      ok(await t.m('WfMove', { orgId: O, id: K[k], module: 'workflows', workflowId: D.w, transitionId: D.send.id, fromId: D.draft, round: 1, gate: true, reqFields: 1, reqChecks: 0 }), 'send');
    }
    K.link = link;
    // admin delegates u3 for a future window (not active yet)
    K.future = ok(await t.m('WfDelegate', { orgId: O, forSelf: false, fromUid: u3.uid, fromEmail: u3.email, toUid: u4.uid, toEmail: u4.email, startsAt: iso(24 * hour), endsAt: iso(72 * hour), note: '' }), 'future').wfDelegation_insert.id;
    await as(u2);
    denied(await t.m('WfDelegate', { orgId: O, forSelf: false, fromUid: u3.uid, fromEmail: u3.email, toUid: u4.uid, toEmail: u4.email, startsAt: iso(-hour), endsAt: iso(hour), note: '' }), /Only organization admins/, 'non-admin delegating for someone else');
    denied(await t.m('WfDelegate', { orgId: O, forSelf: true, fromUid: u3.uid, fromEmail: u3.email, toUid: u4.uid, toEmail: u4.email, startsAt: iso(-hour), endsAt: iso(hour), note: '' }), null, 'claiming someone else is oneself');
    // u2 is out of office: approvals go to u4 (on screen)
    await t.go('workflows');
    await act('#main [data-act="wfOooDlg"]');
    await waitDlg(/Delegate your approvals/);
    await until(async () => (await page.$$eval('#wo_to option', (o) => o.length)) > 1, 'delegate list');
    await page.selectOption('#wo_to', u4.uid);
    await act('#dlg [data-act="wfOooSave"]');
    await waitSnack(/Delegation saved/);
    await t.go('home');
    await t.waitText(/Out of office: your approvals go to wf-delegate4@example\.org/);
    K.u2del = ok(await t.q('WfMyDelegations', { orgId: O }), 'mine').out[0].id;
  });

  await t.step('approval delegation: works inside the date range and is denied outside it; history shows who acted for whom', async () => {
    await as(u4);
    await t.waitText(/You can approve on behalf of wf-approver2@example\.org/);
    const v = (id, forUid, delegationId, extra) => ({ orgId: O, id, module: 'workflows', workflowId: D.w, statusId: D.rev.id, round: 2, need: 2, rule: 'role', level: 'edit', transitionId: D.approve.id, note: '', forUid, delegationId, ...extra });
    denied(await t.m('WfApproveFor', v(K.k, u3.uid, K.future)), /not active right now/, 'delegation before its start');
    denied(await t.m('WfApproveFor', v(K.k, u2.uid, K.future)), /not active/, 'using someone else\'s delegation');
    denied(await t.m('WfApproveFor', v(K.k, u2.uid, K.u2del, { orgId: t.otherOrgId })), null, 'cross-org delegated approval');
    await t.go('workflows');
    await t.waitText(/Waiting for your approval.*Delegation test k/);
    await page.click(`#main [data-act="wfOpen"][data-id="${K.k}"]`);
    await t.waitText(/Approve for wf-approver2@example\.org/);
    await act('#main [data-act="wfDecide"][data-v="approve"][data-dl]');
    await waitDlg(/Approve for wf-approver2/);
    await act('#dlg [data-act="wfDecideSave"]');
    await waitSnack(/Approved/);
    await t.waitText(/approved by wf-delegate4@example\.org on behalf of wf-approver2@example\.org/);
    const det = ok(await t.q('WfItem', { orgId: O, id: K.k, module: 'workflows', sensitive: false }), 'item');
    const a = det.wfApprovals.find((x) => x.round === 2);
    if (!a || a.approverUid !== u4.uid || a.personUid !== u2.uid || a.onBehalfEmail !== u2.email) throw new Error('approval record: ' + JSON.stringify(a));
  });

  await t.step('approval delegation: one delegation cannot give both approvals of a two-person rule, and acting and principal count as one', async () => {
    await as(t.admin);
    const now3 = ok(await t.m('WfDelegate', { orgId: O, forSelf: false, fromUid: u3.uid, fromEmail: u3.email, toUid: u4.uid, toEmail: u4.email, startsAt: iso(-hour), endsAt: iso(hour), note: 'cover' }), 'u3 now').wfDelegation_insert.id;
    const v = (id, forUid, delegationId) => ({ orgId: O, id, module: 'workflows', workflowId: D.w, statusId: D.rev.id, round: 2, need: 2, rule: 'role', level: 'edit', transitionId: D.approve.id, note: '', forUid, delegationId });
    const plain = (id) => ({ orgId: O, id, module: 'workflows', workflowId: D.w, statusId: D.rev.id, round: 2, need: 2, rule: 'role', level: 'edit', transitionId: D.approve.id, note: '' });
    await as(u4);
    denied(await t.m('WfApproveFor', v(K.k, u3.uid, now3)), /already decided/, 'same delegate giving the second approval for another person');
    denied(await t.m('WfApprove', plain(K.k)), /already approved/, 'delegate approving again in their own name');
    await as(u2);
    denied(await t.m('WfApprove', plain(K.k)), /delegate already decided/, 'principal approving after their delegate');
    await as(u3);
    ok(await t.m('WfApprove', plain(K.k)), 'a different second approver');
    const i = (await items()).find((x) => x.id === K.k);
    if (i.status.id !== D.ok) throw new Error('not approved after two different people');
  });

  await t.step('approval delegation: a delegate cannot approve their own request, nor act for the requester', async () => {
    await as(u4);
    const own = ok(await t.m('WfStart', { sensitive: false, orgId: O, workflowId: D.w, module: 'workflows', entity: '', entityId: '', entityLabel: '', title: 'Delegate own request', dueOn: null }), 'own').wfInstance_insert.id;
    ok(await t.m('WfSetValue', { orgId: O, id: own, module: 'workflows', workflowId: D.w, fieldId: K.link.id, statusId: D.draft, required: true, answer: 'https://example.org/o' }), 'value');
    ok(await t.m('WfMove', { orgId: O, id: own, module: 'workflows', workflowId: D.w, transitionId: D.send.id, fromId: D.draft, round: 1, gate: true, reqFields: 1, reqChecks: 0 }), 'send');
    const v = (id, forUid, delegationId) => ({ orgId: O, id, module: 'workflows', workflowId: D.w, statusId: D.rev.id, round: 2, need: 2, rule: 'role', level: 'edit', transitionId: D.approve.id, note: '', forUid, delegationId });
    denied(await t.m('WfApproveFor', v(own, u2.uid, K.u2del)), /your own request/, 'delegate approving their own request');
    await as(u2);
    const mine = ok(await t.m('WfStart', { sensitive: false, orgId: O, workflowId: D.w, module: 'workflows', entity: '', entityId: '', entityLabel: '', title: 'Principal own request', dueOn: null }), 'mine').wfInstance_insert.id;
    ok(await t.m('WfSetValue', { orgId: O, id: mine, module: 'workflows', workflowId: D.w, fieldId: K.link.id, statusId: D.draft, required: true, answer: 'https://example.org/p' }), 'value');
    ok(await t.m('WfMove', { orgId: O, id: mine, module: 'workflows', workflowId: D.w, transitionId: D.send.id, fromId: D.draft, round: 1, gate: true, reqFields: 1, reqChecks: 0 }), 'send');
    await as(u4);
    denied(await t.m('WfApproveFor', v(mine, u2.uid, K.u2del)), /on behalf of the person who requested/, 'acting for the requester');
  });

  await t.step('approval delegation: ending it stops it; grants, uses and revokes are audited', async () => {
    await as(u2);
    ok(await t.m('WfRevokeDelegation', { orgId: O, id: K.u2del, forSelf: true }), 'revoke');
    await as(u4);
    denied(await t.m('WfApproveFor', { orgId: O, id: K.n, module: 'workflows', workflowId: D.w, statusId: D.rev.id, round: 2, need: 2, rule: 'role', level: 'edit', transitionId: D.approve.id, note: '', forUid: u2.uid, delegationId: K.u2del }), /not active/, 'ended delegation');
    denied(await t.m('WfRevokeDelegation', { orgId: O, id: K.future, forSelf: false }), /Only organization admins/, 'non-admin ending someone else\'s delegation');
    await as(t.admin);
    await t.go('org'); await t.waitText(/Members/);
    await t.waitText(/Approvals go to wf-delegate4@example\.org until/);
    const log = ok(await t.q('AuditLog', { orgId: O, limit: 1000 }), 'audit').auditEvents.map((e) => e.action);
    for (const a of ['workflow.oversight.grant', 'workflow.oversight.revoke', 'workflow.delegate.create', 'workflow.approve.delegated', 'workflow.delegate.revoke'])
      if (!log.includes(a)) throw new Error('missing audit action ' + a);
  });

  // ---------- Wave 4: templates, private items, self-repainting card, scanner, wizard and core APIs ----------
  await t.step('templates: every new template installs with the right area and record kind; Nikah also for Family', async () => {
    await as(t.admin);
    const tpls = await page.evaluate(() => MH.workflows.templates());
    const want = { offboard: ['staff', 'staff'], divorce: ['family', 'divorce'], offering: ['giving', 'batch'], campaign: ['giving', 'campaign'], policy: ['board', 'policy'], monthend: ['finance', ''], budget: ['finance', 'budget'], booking: ['facility', 'booking'], vendor: ['vendors', 'vendor'], member: ['people', 'person'], changeorder: ['projects', 'project'], withdraw: ['education', 'student'], khatib: ['religious', 'khatib'], newmuslim: ['dawah', 'convert'], visit: ['dawah', 'visit'], bgcheck: ['volunteers', 'volunteer'] };
    for (const k of Object.keys(want)) { const x = tpls.find((y) => y.key === k); if (!x || x.module !== want[k][0] || x.entity !== want[k][1]) throw new Error('template ' + k + ': ' + JSON.stringify(x)); }
    const janazah = tpls.find((y) => y.key === 'janazah'); const nikah = tpls.find((y) => y.key === 'nikah');
    if (!nikah.modules.includes('family')) throw new Error('Nikah is not offered for Family');
    for (const k of [...Object.keys(want), 'janazah']) { const id = await page.evaluate((key) => MH.workflows.install(key), k); if (!id) throw new Error('install failed: ' + k + ' — ' + (await t.snackText())); }
    const nid = await page.evaluate(() => MH.workflows.install('nikah', 'family')); if (!nid) throw new Error('Nikah for Family did not install');
    const d = await defs();
    for (const k of [...Object.keys(want), 'janazah']) {
      const w = d.wfWorkflows.find((x) => x.template === k && x.module === (want[k] || ['funeral'])[0]); const x = tpls.find((y) => y.key === k);
      if (!w) throw new Error('workflow missing: ' + k);
      const st = d.wfStatuses.filter((s) => s.workflow.id === w.id), tr = d.wfTransitions.filter((s) => s.workflow.id === w.id), fi = d.wfFields.filter((s) => s.workflow.id === w.id), ch = d.wfChecks.filter((s) => s.workflow.id === w.id);
      if (st.length !== x.steps || tr.length !== x.paths || fi.length !== x.fields || ch.length !== x.checks || st.filter((s) => s.isStart).length !== 1) throw new Error(`template ${k} saved ${st.length}/${tr.length}/${fi.length}/${ch.length}, expected ${x.steps}/${x.paths}/${x.fields}/${x.checks}`);
      if (w.entity !== (want[k] ? want[k][1] : 'case')) throw new Error('entity of ' + k + ': ' + w.entity);
      if (w.sensitive !== (k === 'divorce' || k === 'newmuslim')) throw new Error('private flag of ' + k);
      if ([...fi.map((f) => f.label), ...ch.map((c) => c.title)].some((l) => /\b(SSN|social security|tax id number|passport number)\b/i.test(l) && !/never|status only/i.test(l))) throw new Error('template ' + k + ' asks for an ID number');
    }
    const nk = d.wfWorkflows.find((x) => x.id === nid); if (nk.module !== 'family' || nk.entity !== 'marriage') throw new Error('Nikah for Family: ' + nk.module + '/' + nk.entity);
    const jz = d.wfWorkflows.find((x) => x.template === 'janazah' && x.module === 'funeral');
    const jzSt = d.wfStatuses.filter((s) => s.workflow.id === jz.id).sort((a, b) => a.position - b.position).map((s) => s.name);
    if (jzSt.indexOf('Certificate and permit') < 0 || jzSt.indexOf('Certificate and permit') > jzSt.indexOf('Burial')) throw new Error('Janazah steps: ' + jzSt.join(', '));
    const jzCh = d.wfChecks.filter((c) => c.workflow.id === jz.id).map((c) => c.title);
    if (!jzCh.includes('Death certificate filed') || !jzCh.includes('Disposition permit received (status only)')) throw new Error('Janazah checks: ' + jzCh.join(', '));
    if (!janazah) throw new Error('janazah missing');
  });

  const P = {};
  await t.step('private items: only people with Edit see them; View, oversight and the audit log never show the title', async () => {
    await as(t.admin);
    P.w = ok(await t.m('WfCreateWorkflow', { orgId: O, name: 'Private care', description: '', module: 'workflows', entity: 'case', template: '', sensitive: true }), 'create').wfWorkflow_insert.id;
    ok(await t.m('WfAddStatus', { orgId: O, workflowId: P.w, name: 'Open', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 }), 'status');
    P.i = ok(await t.m('WfStart', { orgId: O, workflowId: P.w, module: 'workflows', entity: 'case', entityId: 'C-9', entityLabel: 'Case C-9', title: 'Secret family matter', dueOn: null, sensitive: false }), 'start').wfInstance_insert.id;
    P.j = ok(await t.m('WfStart', { orgId: O, workflowId: D.w, module: 'workflows', entity: 'case', entityId: 'C-9', entityLabel: 'Case C-9', title: 'Marked private at start', dueOn: null, sensitive: true }), 'start').wfInstance_insert.id;
    const log = ok(await t.q('AuditLog', { orgId: O, limit: 1000 }), 'audit').auditEvents;
    if (log.some((e) => /Secret family matter|Marked private at start/.test(e.summary || ''))) throw new Error('private title in the audit log');
    // a person with Edit sees both
    await as(u2);
    const mine = ok(await t.q('WfItems', { orgId: O, modules: ['workflows'], sensMods: ['workflows'], hasSens: true }), 'edit list');
    const all = [...mine.wfInstances, ...mine.sens].map((x) => x.id);
    if (!all.includes(P.i) || !all.includes(P.j)) throw new Error('an editor cannot see private items');
    ok(await t.q('WfItem', { orgId: O, id: P.i, module: 'workflows', sensitive: true }), 'editor opens a private item');
    // View only: never
    await as(t.viewer);
    const vl = ok(await t.q('WfItems', { orgId: O, modules: ['workflows'], sensMods: ['-'], hasSens: false }), 'viewer list');
    if ([...vl.wfInstances, ...vl.sens].some((x) => x.id === P.i || x.id === P.j)) throw new Error('View-only member sees private items');
    denied(await t.q('WfItems', { orgId: O, modules: ['workflows'], sensMods: ['workflows'], hasSens: true }), null, 'View-only member claiming Edit');
    denied(await t.q('WfItem', { orgId: O, id: P.i, module: 'workflows', sensitive: false }), /not found/, 'private item read as public');
    denied(await t.q('WfItem', { orgId: O, id: P.i, module: 'workflows', sensitive: true }), /private/, 'private item read with View');
    const rec = ok(await t.q('WfRecord', { orgId: O, module: 'workflows', entity: 'case', entityId: 'C-9', canSens: false }), 'record');
    if ([...rec.wfInstances, ...rec.sens].some((x) => x.sensitive)) throw new Error('record card leaks private items');
    denied(await t.q('WfRecord', { orgId: O, module: 'workflows', entity: 'case', entityId: 'C-9', canSens: true }), null, 'record card claiming Edit');
    await t.go('workflows'); await act('#main [data-act="wfTab"][data-v="list"]'); await t.waitText(/Leaking tap/);
    if (/Secret family matter|Marked private/.test(await t.text())) throw new Error('private title on screen for View');
    const card = await page.evaluate(() => MH.workflowCard({ module: 'workflows', entity: 'case', entityId: 'C-9', sensitive: true }));
    if (/Secret|Marked private/.test(card) || card.replace(/<[^>]+>/g, '').trim()) throw new Error('private card shown to View');
    // oversight never shows private items
    await as(t.admin);
    ok(await t.m('WfGrantOversight', { orgId: O, userUid: ov.uid, email: ov.email, module: '*' }), 'grant');
    await as(ov);
    const ovl = ok(await t.q('WfOversightItems', { orgId: O, ovAll: true, ovModules: ['workflows'] }), 'oversight').wfInstances;
    if (ovl.some((x) => x.id === P.i || x.id === P.j)) throw new Error('oversight sees private items');
    denied(await t.q('WfItemOv', { orgId: O, id: P.i, module: 'workflows', scope: '*' }), null, 'oversight opening a private item');
    await as(t.admin);
    ok(await t.m('WfRevokeOversight', { orgId: O, userUid: ov.uid, email: ov.email, module: '*' }), 'revoke');
  });

  await t.step('workflow card repaints itself inside a dialog and reports changes', async () => {
    await page.evaluate(() => { window.__wfc = 0; MH.openDlg(MH.head('Record') + `<div class="dlg-body">${MH.workflowCard({ module: 'workflows', entity: 'rp', entityId: 'R1', entityLabel: 'Record R1', onChange: () => { window.__wfc++; } })}</div>`); });
    await until(async () => /Workflow/.test(await t.dlgText()), 'card in dialog');
    ok(await t.m('WfStart', { orgId: O, workflowId: G.w, module: 'workflows', entity: 'rp', entityId: 'R1', entityLabel: 'Record R1', title: 'Started elsewhere', dueOn: null, sensitive: false }), 'start');
    await page.evaluate(() => MH.refresh('wf.'));
    await until(async () => /Started elsewhere/.test(await t.dlgText()), 'card repainted in the open dialog');
    await until(async () => (await page.evaluate(() => window.__wfc)) > 0, 'onChange called');
    await page.evaluate(() => MH.closeDlg());
  });

  await t.step('scanner opens above a dialog; Esc closes the scanner, not the dialog', async () => {
    await page.evaluate(() => { MH.openDlg(MH.head('Under the scanner') + '<div class="dlg-body"><p>Keep me</p></div>'); MH.files.scan({}); });
    await page.waitForSelector('#fl_scan', { timeout: 10000 });
    const top = await page.evaluate(() => { const r = document.querySelector('#fl_scan').getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(el && el.closest('#fl_scan')); });
    if (!top) throw new Error('the dialog is above the scanner');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#fl_scan', { state: 'detached', timeout: 10000 });
    if (!/Keep me/.test(await t.dlgText())) throw new Error('Esc closed the dialog under the scanner');
    await page.evaluate(() => MH.closeDlg());
  });

  await t.step('wizard API: labels from answers, current(), redraw, onReset, noDraft with onDiscard, suspend and resume', async () => {
    const r = await page.evaluate(async () => {
      const out = {}; const wait = (ms) => new Promise((res) => setTimeout(res, ms)); const dt = () => document.querySelector('#dlg').textContent.replace(/\s+/g, ' ');
      window.__reset = 0; window.__disc = 0;
      const w = MH.wizard({ id: 'test.wz2', title: (v) => (v.draft ? 'Draft intake' : 'New intake'), finishLabel: (v) => (v.draft ? 'Save as draft' : 'Submit'), initial: () => ({ a: 'x', draft: false }), onReset: () => { window.__reset++; },
        steps: [{ id: 's1', title: () => (MH.lang === 'ar' ? 'الأول' : 'First'), render: (v) => MH.field({ id: 'w2_a', label: 'A', value: v.a }) + MH.field({ id: 'w2_g', label: 'G', kind: 'select', value: 'b', options: [['', 'Choose'], { group: 'Group one', options: [['b', 'Bee']] }] }), read: () => ({ a: MH.val('w2_a') }) }], review: false, onFinish: async () => true });
      w.open(); await wait(50); out.cur = MH.wizard.current() === w; out.t1 = dt();
      w.v.draft = true; w.redraw(); await wait(50); out.t2 = dt(); out.og = !!document.querySelector('#dlg optgroup[label="Group one"]');
      document.querySelector('#w2_a').value = 'typed'; w.suspend(); await wait(50); out.closedOnSuspend = !MH.dlgIsOpen(); out.noDraftAfterSuspend = !w.hasDraft();
      w.resume(); await wait(50); out.kept = document.querySelector('#w2_a').value;
      MH.closeDlg(); await wait(50); w.open(); await wait(50); out.resumeOffered = /Pick up where you left off/.test(dt());
      document.querySelector('[data-act="wzRestart"]').click(); await wait(50); out.reset = window.__reset;
      MH.closeDlg(); w.discard();
      const n = MH.wizard({ id: 'test.wz3', title: 'Private intake', noDraft: true, onDiscard: () => { window.__disc++; }, steps: [{ id: 's', title: 'S', render: (v) => MH.field({ id: 'w3_a', label: 'A', value: v.a }), read: () => ({ a: MH.val('w3_a') }) }, { id: 't', title: 'T', render: () => '' }], review: false, onFinish: async () => true });
      n.open(); await wait(50); document.querySelector('#w3_a').value = 'secret'; document.querySelector('[data-act="wzNext"]').click(); await wait(50); MH.closeDlg(); await wait(50);
      out.noDraft = !n.hasDraft(); out.disc = window.__disc; n.open(); await wait(50); out.fresh = !/Pick up/.test(dt()) && !/secret/.test(document.querySelector('#dlg').innerHTML); MH.closeDlg();
      return out;
    });
    if (!r.cur || !/New intake.*First.*Submit/.test(r.t1) || !/Draft intake.*Save as draft/.test(r.t2) || !r.og) throw new Error('labels: ' + JSON.stringify(r));
    if (!r.closedOnSuspend || !r.noDraftAfterSuspend || r.kept !== 'typed' || !r.resumeOffered || r.reset !== 1) throw new Error('suspend/resume/reset: ' + JSON.stringify(r));
    if (!r.noDraft || r.disc !== 1 || !r.fresh) throw new Error('noDraft: ' + JSON.stringify(r));
  });

  await t.step('MH.refresh re-runs a load that was already in flight', async () => {
    const r = await page.evaluate(async () => {
      let n = 0; const fn = () => new Promise((res) => { const k = ++n; setTimeout(() => res({ n: k }), 300); }); const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      MH.loader('zz2.t', fn); await wait(50); MH.refresh('zz2.'); await wait(1200);
      return { calls: n, data: MH.loader('zz2.t', fn).data };
    });
    if (r.calls !== 2 || !r.data || r.data.n !== 2) throw new Error(JSON.stringify(r));
  });

  await t.step('Add sample data reports "Already added" instead of failed', async () => {
    ok(await t.m('SetAccess', { orgId: O, userUid: adminUid, module: 'vendors', level: 'manage', email: t.admin.email }), 'vendors access');
    await page.reload(); await toOrg();
    await t.go('org'); await act('#main [data-act="admTab"][data-v="settings"]');
    await until(async () => page.$('#main [data-act="admSeed"]'), 'seed button');
    await page.evaluate(() => { window.__m = MH.db.m; MH.db.m = async (n) => { if (/SeedDemo$/.test(n)) throw { message: 'Sample data is already added to this organization' }; return window.__m.call(MH.db, n); }; });
    await act('#main [data-act="admSeed"]');
    await waitSnack(/Already added: .*Vendors/);
    if (/failed/.test(await t.snackText())) throw new Error('reported as failed: ' + await t.snackText());
    await page.evaluate(() => { MH.db.m = window.__m; });
  });
};
