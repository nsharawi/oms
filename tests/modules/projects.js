/* Projects module end-to-end test (run by tests/run.js). */
module.exports = async function (t) {
  const { page } = t;
  const click = async (sel) => {
    await page.waitForSelector(sel, { state: 'visible', timeout: 15000 });
    try { await page.click(sel, { timeout: 5000 }); }
    catch (e) { console.log('  [pj-test] pointer click blocked on', sel, '-', String(e.message).split('\n').slice(-2).join(' ')); await page.$eval(sel, (el) => el.click()); }
  };
  const step = (name, fn) => t.step(name, async () => { try { await fn(); } catch (e) { await t.shot('fail-' + name.replace(/\W+/g, '-').slice(0, 40)).catch(() => {}); throw e; } });
  const dlgText = async () => (await page.textContent('#dlg')).replace(/\s+/g, ' ');
  const waitDlg = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await dlgText())) return; await page.waitForTimeout(250); } throw new Error('dialog never showed ' + re + ': ' + (await dlgText()).slice(0, 300)); };
  const dlgClosed = async () => { await page.waitForFunction(() => !document.getElementById('dlg').classList.contains('on'), null, { timeout: 15000 }); };
  const data = async (orgId) => { const r = await t.q('PjData', orgId ? { orgId } : {}); if (!r.ok) throw new Error('PjData: ' + r.error); return r.data; };
  const tab = async (v) => { await click(`[data-act="pj_tab"][data-v="${v}"]`); await page.waitForTimeout(200); };
  const pad = (n) => String(n).padStart(2, '0');
  const isoIn = (days) => { const d = new Date(Date.now() + days * 864e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  let pid, tid;

  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); let last; while (Date.now() - t0 < ms) { last = await fn(); if (last) return last; await page.waitForTimeout(300); } throw new Error('timeout: ' + what); };
  const next = () => click('#dlg [data-act="wzNext"]');
  let phases = {}, tid2;

  await step('empty state shows the Get started checklist', async () => {
    await t.go('projects');
    await t.waitText(/No projects yet.*Get started with Projects.*0 of 4 done.*Create your first project/);
    await t.shot('empty');
  });

  await step('new project wizard: validation on each step, template phases, review', async () => {
    await click('#main .ob-card [data-act="pj_newproj"]');
    await waitDlg(/New project.*Name and type.*Capital project.*Program or initiative/);
    await next();
    await waitDlg(/at least 3 characters/);
    await page.fill('#pjw_name', 'Parking lot expansion');
    await next();
    await waitDlg(/Phases run in this order/);
    for (const [i, n] of ['Feasibility', 'Design', 'Permits', 'Fundraising', 'Construction', 'Closeout'].entries()) {
      if ((await page.inputValue('#pjw_ph' + i)) !== n) throw new Error('template phase ' + i + ' is not ' + n);
    }
    await click('#dlg [data-act="pj_wzrow_del"][data-k="phases"][data-i="3"]');
    await click('#dlg [data-act="pj_wzph_add"]');
    await page.fill('#pjw_ph5', 'Landscaping');
    await next();
    await waitDlg(/People and dates/);
    await page.fill('#pjw_sponsor', 'Building committee');
    await page.fill('#pjw_start', isoIn(0));
    await page.fill('#pjw_target', isoIn(-5));
    await next();
    await waitDlg(/on or after the start date/);
    await page.fill('#pjw_target', isoIn(200));
    await next();
    await waitDlg(/Rows without an amount are skipped/);
    if ((await page.inputValue('#pjw_bc0')) !== 'Architecture and engineering') throw new Error('budget template not prefilled');
    await page.fill('#pjw_ba0', 'abc');
    await next();
    await waitDlg(/1250 or 1250\.50/);
    await page.fill('#pjw_ba0', '12000');
    await page.fill('#pjw_ba2', '85,000');
    await next();
    await waitDlg(/Check your answers.*Parking lot expansion.*Feasibility → Design → Permits → Construction → Closeout → Landscaping.*Building committee.*97,000/);
    await t.shot('wizard-review');
  });

  await step('new project wizard: closing keeps a draft, Resume finishes it', async () => {
    await page.keyboard.press('Escape');
    await dlgClosed();
    await click('#main [data-act="pj_newproj"]');
    await waitDlg(/Pick up where you left off/);
    await click('#dlg [data-act="wzResume"]');
    await waitDlg(/Check your answers.*Parking lot expansion/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await t.waitText(/Parking lot expansion.*Overview.*Timeline/);
    const d = await data();
    const p = d.pjProjects.find((x) => x.name === 'Parking lot expansion');
    if (!p || p.kind !== 'capital' || p.health !== 'ontrack' || p.sponsor !== 'Building committee') throw new Error('project not saved: ' + JSON.stringify(p));
    pid = p.id;
    const ph = d.pjPhases.filter((x) => x.project.id === pid).sort((a, b) => a.sort - b.sort);
    if (ph.map((x) => x.name).join(',') !== 'Feasibility,Design,Permits,Construction,Closeout,Landscaping') throw new Error('phases: ' + ph.map((x) => x.name).join(','));
    ph.forEach((x) => { phases[x.name] = x.id; });
    const b = d.pjBudgetLines.filter((x) => x.project.id === pid).map((x) => x.budgetCents).sort((a, c) => a - c);
    if (b.join(',') !== '1200000,8500000') throw new Error('budget lines: ' + b.join(','));
    await t.waitText(/Drawings and documents/);
    if (!(await page.$('#main .fl-card'))) throw new Error('files card missing on the project');
    await t.shot('project');
  });

  await step('Get started on Home moves on; its Start opens the tasks of the project', async () => {
    await t.go('home');
    await t.waitText(/Get started with Projects.*2 of 5 done.*Add the first tasks/);
    await click('#main .ob-card [data-act="pj_ob"][data-v="tasks"]');
    await t.waitText(/Type a task under a phase and press Enter/);
    await page.waitForSelector(`#pj_qa_${phases.Permits}`, { timeout: 15000 });
  });

  await step('quick add: Enter saves a task in its phase and keeps the cursor for the next', async () => {
    await page.fill(`#pj_qa_${phases.Permits}`, 'Get three paving bids');
    await page.press(`#pj_qa_${phases.Permits}`, 'Enter');
    await until(async () => (await data()).pjTasks.some((x) => x.title === 'Get three paving bids'), 'first quick-add task');
    try { await until(async () => page.evaluate((id) => document.activeElement && document.activeElement.id === id, `pj_qa_${phases.Permits}`), 'focus kept in the quick-add row'); }
    catch (e) { const why = await page.evaluate((want) => { const a = document.activeElement; return { active: a ? a.tagName + '#' + a.id + '.' + a.className : null, dlg: MH.dlgIsOpen(), dlgText: MH.dlgIsOpen() ? document.querySelector('#dlg').textContent.slice(0, 200) : '', view: location.hash, qa: [...document.querySelectorAll('[data-pjqa]')].map((i) => i.id + '=' + JSON.stringify(i.value)).join(' '), want }; }, phases.Permits); throw new Error(e.message + ' ' + JSON.stringify(why) + ' snack: ' + (await t.snackText())); }
    await page.keyboard.type('Call the city planner');
    await page.keyboard.press('Enter');
    await until(async () => (await data()).pjTasks.some((x) => x.title === 'Call the city planner'), 'second quick-add task');
    const d = await data();
    const a = d.pjTasks.find((x) => x.title === 'Get three paving bids'), b = d.pjTasks.find((x) => x.title === 'Call the city planner');
    if (!a.phase || a.phase.id !== phases.Permits || !b.phase || b.phase.id !== phases.Permits || a.status !== 'todo') throw new Error('quick-add tasks not in the phase: ' + JSON.stringify([a, b]));
    tid = a.id; tid2 = b.id;
    await t.waitText(/Permits.*Get three paving bids.*Call the city planner/);
  });

  await step('edit a task: assign to me and set a due date', async () => {
    await click(`[data-act="pj_task"][data-id="${tid}"]`);
    await waitDlg(/Edit task/);
    await click('[data-act="pj_assignme"]');
    await page.fill('#pj_f_dueOn', isoIn(14));
    await click('#dlg .dlg-foot [data-act="pj_savetask"]');
    await dlgClosed();
    const tk = (await data()).pjTasks.find((x) => x.id === tid);
    if (!/@/.test(tk.assignee || '') || !tk.dueOn) throw new Error('task not saved: ' + JSON.stringify(tk));
  });

  await step('checklist items: Enter adds, ticking repaints only the list', async () => {
    await click(`[data-act="pj_task"][data-id="${tid}"]`);
    await waitDlg(/Checklist/);
    await page.fill('#pj_f_notes', 'Ask about permeable paving');
    await page.fill('#pj_f_ck', 'Call contractor A');
    await page.press('#pj_f_ck', 'Enter');
    await waitDlg(/Call contractor A/);
    if ((await page.inputValue('#pj_f_ck')) !== '') throw new Error('checklist input not cleared');
    if ((await page.inputValue('#pj_f_notes')) !== 'Ask about permeable paving') throw new Error('typed notes were lost by the checklist save');
    await click('#dlg [data-act="pj_ck"]');
    await until(async () => { const c = (await data()).pjCheckItems.find((x) => x.text === 'Call contractor A'); return c && c.done && c.task.id === tid; }, 'checklist item ticked');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await dlgClosed();
  });

  await step('board view moves a task', async () => {
    await click('[data-act="pj_tview"][data-v="board"]');
    await t.waitText(/To do.*In progress.*Blocked.*Done/);
    await click(`[data-act="pj_move"][data-id="${tid}"][data-v="doing"]`);
    await until(async () => (await data()).pjTasks.find((x) => x.id === tid).status === 'doing', 'board move saved');
    await page.waitForSelector(`[data-pjcol="doing"] [data-pjdrag="${tid}"]`, { timeout: 15000 });
    if (await page.$('#dlg.on')) throw new Error('a board move reopened a closed dialog');
    await t.shot('board');
    await click('[data-act="pj_tview"][data-v="list"]');
  });

  await step('bulk actions: move to a phase, assign to me, mark done', async () => {
    const pick = async () => {
      await click('[data-act="pj_sel"]');
      await click(`[data-act="pj_selt"][data-id="${tid}"]`);
      await click(`[data-act="pj_selt"][data-id="${tid2}"]`);
      await t.waitText(/2 selected/);
    };
    await pick();
    await page.selectOption('#pj_bulkph', phases.Design);
    await until(async () => (await data()).pjTasks.filter((x) => x.id === tid || x.id === tid2).every((x) => x.phase && x.phase.id === phases.Design), 'bulk move to Design');
    await pick();
    await click('[data-act="pj_bulk"][data-v="me"]');
    await until(async () => (await data()).pjTasks.filter((x) => x.id === tid || x.id === tid2).every((x) => /@/.test(x.assignee || '')), 'bulk assign');
    await pick();
    await click('[data-act="pj_bulk"][data-v="done"]');
    await until(async () => (await data()).pjTasks.filter((x) => x.id === tid || x.id === tid2).every((x) => x.status === 'done' && x.completedAt), 'bulk done');
    await t.waitText(/Tasks updated: 2/).catch(() => {});
  });

  await step('budget lines from the wizard, a funding source, invoices on a cost line', async () => {
    await tab('budget');
    await t.waitText(/Architecture and engineering.*Construction/);
    await click('[data-act="pj_newfund"]');
    await page.fill('#pj_f_source', 'Ramadan appeal');
    await page.selectOption('#pj_f_kind', 'campaign');
    await page.fill('#pj_f_pledged', 'abc');
    await click('[data-act="pj_savechild"]');
    await waitDlg(/1250 or 1250\.50/);
    await page.fill('#pj_f_pledged', '60000');
    await page.fill('#pj_f_received', '25000');
    await page.fill('#pj_f_camp', 'Build Our Masjid');
    await page.press('#pj_f_camp', 'Enter');
    await dlgClosed();
    await t.waitText(/Ramadan appeal.*Giving campaign: Build Our Masjid/);
    const f = (await data()).pjFundings.find((x) => x.project.id === pid);
    if (!f || f.pledgedCents !== 6000000 || f.receivedCents !== 2500000) throw new Error('funding cents wrong: ' + JSON.stringify(f));
    await click('[data-act="pj_budget"]');
    await waitDlg(/Edit budget line.*Invoices and receipts/);
    if (!(await page.$('#dlg .fl-card'))) throw new Error('files card missing on the budget line');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await dlgClosed();
    await t.shot('budget');
  });

  await step('risk and decision logs', async () => {
    await tab('risks');
    await click('#main [data-act="pj_newrisk"]');
    await click('[data-act="pj_fseg"][data-g="kind"][data-k="issue"]');
    await page.fill('#pj_f_title', 'Asphalt supplier backlog');
    await page.fill('#pj_f_resp', 'Ask two more suppliers for dates');
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await t.waitText(/Asphalt supplier backlog/);
    await tab('decisions');
    await click('#main [data-act="pj_newdec"]');
    await page.fill('#pj_f_title', 'Use permeable paving in the overflow lot');
    await page.fill('#pj_f_by', 'Board of trustees');
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await t.waitText(/Use permeable paving/);
  });

  await step('weekly update wizard: drafted from tasks, validation, review; sets health and rolls up to Home', async () => {
    await click('.page-head [data-act="pj_post"]');
    await waitDlg(/Status update.*Overall status.*On track.*At risk.*Off track/);
    await page.check('#dlg input[name="pjw_health"][value="offtrack"]');
    await next();
    await waitDlg(/What happened/);
    const draft = await page.inputValue('#pjw_usum');
    if (!/Finished:[\s\S]*Get three paving bids/.test(draft)) throw new Error('summary not drafted from finished tasks: ' + draft);
    await page.fill('#pjw_usum', '');
    await next();
    await waitDlg(/a sentence or two/);
    await page.fill('#pjw_usum', 'Bids came in 20 percent over budget.');
    await next();
    await waitDlg(/Next steps and help/);
    await page.fill('#pjw_blk', 'Need the board to approve a revised budget.');
    await next();
    await waitDlg(/Check your answers.*Off track.*20 percent over budget.*revised budget/);
    await click('#dlg [data-act="wzFinish"]');
    await dlgClosed();
    await until(async () => (await data()).pjProjects.find((x) => x.id === pid).health === 'offtrack', 'health set by update');
    const d = await data();
    if (!d.pjUpdates.some((u) => u.project.id === pid && /20 percent/.test(u.summary) && /revised budget/.test(u.blockers || ''))) throw new Error('update not saved');
    await t.go('home');
    await t.waitText(/Project updates.*Parking lot expansion/);
    await t.shot('home');
  });

  await step('add permit wizard: suggested inspections, then the permit document card', async () => {
    await t.go('projects');
    await tab('permits');
    await t.waitText(/No permits yet/);
    await click('#main [data-act="pj_newpermit"]');
    await waitDlg(/Permit and agency/);
    await next();
    await waitDlg(/Enter the permit name/);
    await page.fill('#pjw_pt', 'Building permit');
    await page.fill('#pjw_ag', 'City Building and Safety');
    await next();
    await waitDlg(/Status and dates/);
    await page.selectOption('#pjw_ps', 'approved');
    await next();
    await waitDlg(/Enter the approval date/);
    await page.fill('#pjw_sub', isoIn(-20));
    await page.fill('#pjw_app', isoIn(-2));
    await page.fill('#pjw_exp', isoIn(15));
    await next();
    await waitDlg(/Typical inspections for this permit/);
    const checked = await page.$$eval('#dlg input[name="pjw_insp"]:checked', (a) => a.map((i) => i.value));
    if (checked.join(',') !== 'pj_it_found,pj_it_frame,pj_it_rough,pj_it_insul,pj_it_final') throw new Error('suggested inspections: ' + checked.join(','));
    await page.uncheck('#dlg input[name="pjw_insp"][value="pj_it_insul"]');
    await next();
    await waitDlg(/Check your answers.*Building permit.*City Building and Safety.*Approved.*Foundation, Framing, Rough electrical and plumbing, Final inspection/);
    await click('#dlg [data-act="wzFinish"]');
    await waitDlg(/Edit permit.*Permit documents/, 20000);
    if (!(await page.$('#dlg .fl-card'))) throw new Error('files card missing on the permit');
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await dlgClosed();
    await t.waitText(/Building permit.*Expires soon/);
    const d = await data();
    const pm = d.pjPermits.find((x) => x.project.id === pid);
    if (!pm || pm.status !== 'approved' || pm.agency !== 'City Building and Safety' || !pm.approvedOn) throw new Error('permit not saved: ' + JSON.stringify(pm));
    const ins = d.pjInspections.filter((x) => x.permit && x.permit.id === pm.id);
    if (ins.length !== 4 || !ins.every((x) => x.result === 'scheduled')) throw new Error('inspections: ' + JSON.stringify(ins));
    await t.shot('permits');
  });

  await step('workflow card on the project offers Start workflow once a Projects workflow exists', async () => {
    const w = await t.m('WfCreateWorkflow', { sensitive: false, orgId: t.orgId, name: 'Change order approval', description: 'Cost or scope change approved by the committee', module: 'projects', entity: 'project', template: '' });
    if (!w.ok) throw new Error('create workflow: ' + w.error);
    const wid = w.data.wfWorkflow_insert.id;
    const s = await t.m('WfAddStatus', { orgId: t.orgId, workflowId: wid, name: 'Requested', category: 'todo', position: 0, isStart: true, assignType: 'keep', assignLevel: '', assigneeUid: '', assigneeEmail: '', slaDays: 0, notify: false, followUp: '', approvalsNeeded: 0 });
    if (!s.ok) throw new Error('add status: ' + s.error);
    await page.evaluate(() => MH.refresh('wf.'));
    await tab('overview');
    await until(async () => page.$('#main .wf-rec [data-act="wfStartFor"]'), 'Start workflow on the project');
    await t.shot('workflow-card');
  });

  await step('timeline shows phases with dates', async () => {
    await tab('timeline');
    await t.waitText(/Feasibility/);
    const d = await data();
    const ph = d.pjPhases.find((x) => x.project.id === pid && x.name === 'Design');
    await click(`.list [data-act="pj_phase"][data-id="${ph.id}"]`);
    await page.fill('#pj_f_startOn', isoIn(5));
    await page.fill('#pj_f_endOn', isoIn(60));
    await page.selectOption('#pj_f_status', 'doing');
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await page.waitForSelector('.pj_bar.doing', { timeout: 15000 });
    await t.shot('timeline');
  });

  await step('edit the project', async () => {
    await click('[data-act="pj_editproj"]');
    await page.fill('#pj_f_name', 'Parking lot expansion and paving');
    await page.selectOption('#pj_f_status', 'active');
    await click('[data-act="pj_saveproj"]');
    await dlgClosed();
    await t.waitText(/Parking lot expansion and paving/);
  });

  await step('view-only member can read but not write', async () => {
    await t.signInAs(t.viewer.email, t.viewer.password);
    await t.waitText(/Assalamu alaikum/);
    const r = await t.q('PjData', { orgId: t.orgId });
    if (!r.ok || !r.data.pjProjects.length) throw new Error('viewer could not read: ' + r.error);
    const w = await t.m('PjCreateProject', { orgId: t.orgId, name: 'Should fail', kind: 'other', status: 'planned' });
    if (w.ok) throw new Error('viewer created a project');
    const w2 = await t.m('PjAddTask', { orgId: t.orgId, projectId: pid, title: 'Should fail', status: 'todo', priority: 'normal' });
    if (w2.ok) throw new Error('viewer added a task');
    const w3 = await t.m('PjDeleteProject', { orgId: t.orgId, id: pid });
    if (w3.ok) throw new Error('viewer deleted a project');
    await t.go('projects');
    await t.waitText(/Parking lot expansion and paving/);
    if (await page.$('[data-act="pj_newproj"]')) throw new Error('viewer sees New project');
    await click(`[data-act="pj_open"][data-id="${pid}"]`);
    await tab('tasks');
    await t.waitText(/Get three paving bids/);
    if (await page.$('[data-pjqa]') || await page.$('[data-act="pj_sel"]')) throw new Error('viewer sees quick add or bulk select');
    if (await page.$('.ob-card')) throw new Error('viewer sees the Get started checklist');
  });

  await step('cross-organization ids are denied', async () => {
    await t.signInAs(t.admin.email, t.admin.password);
    await t.waitText(/Assalamu alaikum/);
    const a = await t.m('PjUpdateProject', { orgId: t.otherOrgId, id: pid, name: 'Hijack', kind: 'other', status: 'planned' });
    if (a.ok) throw new Error('updated a project through another organization');
    const b = await t.m('PjAddTask', { orgId: t.otherOrgId, projectId: pid, title: 'Hijack task', status: 'todo', priority: 'normal' });
    if (b.ok) throw new Error('added a task to another organization project');
    const c = await t.m('PjCompleteTask', { orgId: t.otherOrgId, id: tid });
    if (c.ok) throw new Error('completed a task through another organization');
    const e = await t.m('PjDeleteProject', { orgId: t.otherOrgId, id: pid });
    if (e.ok) throw new Error('deleted a project through another organization');
    const f = await t.m('PjAddCheckItem', { orgId: t.otherOrgId, taskId: tid, text: 'x' });
    if (f.ok) throw new Error('added a checklist item through another organization');
    const d = await data(t.orgId);
    if (d.pjProjects.find((x) => x.id === pid).name !== 'Parking lot expansion and paving') throw new Error('project changed across organizations');
  });

  await step('manager deletes a project and everything in it', async () => {
    const r = await t.m('PjCreateProjectPhased4', { orgId: t.orgId, name: 'Website launch', kind: 'program', status: 'planned', p1: 'Plan', p2: 'Prepare', p3: 'Launch', p4: 'Review' });
    if (!r.ok) throw new Error('create: ' + r.error);
    const id = r.data.pjProject_insert.id;
    const tk = await t.m('PjAddTask', { orgId: t.orgId, projectId: id, title: 'Pick a domain', status: 'todo', priority: 'normal', phaseId: null });
    if (!tk.ok) throw new Error('add task: ' + tk.error);
    const del = await t.m('PjDeleteProject', { orgId: t.orgId, id });
    if (!del.ok) throw new Error('delete: ' + del.error);
    const d = await data(t.orgId);
    if (d.pjProjects.some((x) => x.id === id) || d.pjPhases.some((x) => x.project.id === id) || d.pjTasks.some((x) => x.project.id === id)) throw new Error('project rows left behind');
  });

  await step('demo sample data seeds a demo organization', async () => {
    const s = await t.m('PjSeedDemo', { orgId: t.otherOrgId });
    if (!s.ok) throw new Error('seed failed: ' + s.error);
    const d = await data(t.otherOrgId);
    if (d.pjProjects.length < 4 || d.pjTasks.length < 10 || d.pjPermits.length < 3 || d.pjBudgetLines.length < 5) throw new Error('seed data missing');
    await page.evaluate((id) => { try { localStorage.setItem('oms-org', id); } catch (e) {} }, t.otherOrgId);
    await page.reload(); await t.waitText(/Assalamu alaikum/);
    await t.go('projects');
    await t.waitText(/Prayer hall expansion and parking/);
    await t.shot('seeded');
  });
};
