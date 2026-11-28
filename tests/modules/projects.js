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

  await step('empty state for a new organization', async () => {
    await t.go('projects');
    await t.waitText(/No projects yet/);
    await t.shot('empty');
  });

  await step('create a capital project with standard phases (validation first)', async () => {
    await click('#main [data-act="pj_newproj"]');
    await waitDlg(/Start with standard phases.*Feasibility/);
    await click('[data-act="pj_saveproj"]');
    await waitDlg(/at least 3 characters/);
    await page.fill('#pj_f_name', 'Parking lot expansion');
    await page.fill('#pj_f_sponsor', 'Building committee');
    await page.fill('#pj_f_startOn', isoIn(0));
    await page.fill('#pj_f_targetOn', isoIn(-5));
    await click('[data-act="pj_saveproj"]');
    await waitDlg(/on or after the start date/);
    await page.fill('#pj_f_targetOn', isoIn(200));
    await click('[data-act="pj_saveproj"]');
    await dlgClosed();
    await t.waitText(/Parking lot expansion.*Overview.*Timeline/);
    const d = await data();
    const p = d.pjProjects.find((x) => x.name === 'Parking lot expansion');
    if (!p || p.kind !== 'capital' || p.health !== 'ontrack') throw new Error('project not saved: ' + JSON.stringify(p));
    pid = p.id;
    const ph = d.pjPhases.filter((x) => x.project.id === pid).map((x) => x.name);
    if (ph.join(',') !== 'Feasibility,Design,Permits,Fundraising,Construction,Closeout') throw new Error('phases: ' + ph.join(','));
    await t.shot('project');
  });

  await step('add a task in a phase, assigned to me', async () => {
    await tab('tasks');
    await t.waitText(/No tasks yet/);
    await click('#main [data-act="pj_newtask"]');
    await click('[data-act="pj_savetask"]');
    await waitDlg(/Describe the task/);
    await page.fill('#pj_f_title', 'Get three paving bids');
    const d = await data();
    const permits = d.pjPhases.find((x) => x.project.id === pid && x.name === 'Permits');
    await page.selectOption('#pj_f_phaseId', permits.id);
    await click('[data-act="pj_assignme"]');
    await page.fill('#pj_f_dueOn', isoIn(14));
    await click('[data-act="pj_savetask"]');
    await dlgClosed();
    await t.waitText(/Permits.*Get three paving bids/);
    const d2 = await data();
    const tk = d2.pjTasks.find((x) => x.title === 'Get three paving bids');
    if (!tk || !tk.phase || tk.phase.id !== permits.id || !/@/.test(tk.assignee || '')) throw new Error('task not saved: ' + JSON.stringify(tk));
    tid = tk.id;
  });

  await step('checklist items in the task dialog', async () => {
    await click(`[data-act="pj_task"][data-id="${tid}"]`);
    await waitDlg(/Checklist/);
    await page.fill('#pj_f_ck', 'Call contractor A');
    await click('[data-act="pj_ckadd"]');
    await waitDlg(/Call contractor A/);
    await click('#dlg [data-act="pj_ck"]');
    await page.waitForTimeout(1200);
    const d = await data();
    const c = d.pjCheckItems.find((x) => x.text === 'Call contractor A');
    if (!c || !c.done || c.task.id !== tid) throw new Error('checklist item not saved: ' + JSON.stringify(c));
    await click('#dlg .dlg-foot [data-act="closeDlg"]');
    await dlgClosed();
  });

  await step('board view moves a task, list view completes it', async () => {
    await click('[data-act="pj_tview"][data-v="board"]');
    await t.waitText(/To do.*In progress.*Blocked.*Done/);
    await click(`[data-act="pj_move"][data-id="${tid}"][data-v="doing"]`);
    let d, t0 = Date.now();
    do { await page.waitForTimeout(400); d = await data(); } while (d.pjTasks.find((x) => x.id === tid).status !== 'doing' && Date.now() - t0 < 15000);
    if (d.pjTasks.find((x) => x.id === tid).status !== 'doing') throw new Error('board move not saved');
    await page.waitForSelector(`[data-pjcol="doing"] [data-pjdrag="${tid}"]`, { timeout: 15000 });
    await t.shot('board');
    await click('[data-act="pj_tview"][data-v="list"]');
    await click(`[data-act="pj_tick"][data-id="${tid}"]`);
    await page.waitForTimeout(1200);
    d = await data();
    const tk = d.pjTasks.find((x) => x.id === tid);
    if (tk.status !== 'done' || !tk.completedAt) throw new Error('task not completed: ' + JSON.stringify(tk));
  });

  await step('budget line and funding source (cents, validation)', async () => {
    await tab('budget');
    await t.waitText(/No budget lines yet/);
    await click('#main [data-act="pj_newbudget"]');
    await page.fill('#pj_f_category', 'Paving and striping');
    await page.fill('#pj_f_budget', '85,000');
    await page.fill('#pj_f_committed', 'abc');
    await click('[data-act="pj_savechild"]');
    await waitDlg(/1250 or 1250\.50/);
    await page.fill('#pj_f_committed', '42000.50');
    await page.fill('#pj_f_spent', '10000');
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await t.waitText(/Paving and striping/);
    await click('[data-act="pj_newfund"]');
    await page.fill('#pj_f_source', 'Ramadan appeal');
    await page.selectOption('#pj_f_kind', 'campaign');
    await page.fill('#pj_f_pledged', '60000');
    await page.fill('#pj_f_received', '25000');
    await page.fill('#pj_f_camp', 'Build Our Masjid');
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await t.waitText(/Ramadan appeal.*Giving campaign: Build Our Masjid/);
    const d = await data();
    const b = d.pjBudgetLines.find((x) => x.project.id === pid);
    if (!b || b.budgetCents !== 8500000 || b.committedCents !== 4200050 || b.spentCents !== 1000000) throw new Error('budget cents wrong: ' + JSON.stringify(b));
    const f = d.pjFundings.find((x) => x.project.id === pid);
    if (!f || f.pledgedCents !== 6000000 || f.receivedCents !== 2500000) throw new Error('funding cents wrong: ' + JSON.stringify(f));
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

  await step('post a status update; it sets health and rolls up to Home', async () => {
    await click('.page-head [data-act="pj_post"]');
    await waitDlg(/How is it going/);
    await click('[data-act="pj_savepost"]');
    await waitDlg(/a sentence or two/);
    await click('[data-act="pj_fseg"][data-g="health"][data-k="offtrack"]');
    await page.fill('#pj_f_summary', 'Bids came in 20 percent over budget.');
    await page.fill('#pj_f_blk', 'Need the board to approve a revised budget.');
    await click('[data-act="pj_savepost"]');
    await dlgClosed();
    const d = await data();
    if (d.pjProjects.find((x) => x.id === pid).health !== 'offtrack') throw new Error('health not set by update');
    if (!d.pjUpdates.some((u) => u.project.id === pid && /20 percent/.test(u.summary))) throw new Error('update not saved');
    await t.go('home');
    await t.waitText(/Project updates.*Parking lot expansion/);
    await t.shot('home');
  });

  await step('permits and inspections for a capital project', async () => {
    await t.go('projects');
    await tab('permits');
    await t.waitText(/No permits yet/);
    await click('#main [data-act="pj_newpermit"]');
    await page.fill('#pj_f_type', 'Grading permit');
    await page.fill('#pj_f_agency', 'City Public Works');
    await page.selectOption('#pj_f_status', 'approved');
    await click('[data-act="pj_savechild"]');
    await waitDlg(/Enter the approval date/);
    await page.fill('#pj_f_sub', isoIn(-20));
    await page.fill('#pj_f_app', isoIn(-2));
    await page.fill('#pj_f_exp', isoIn(15));
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await t.waitText(/Grading permit.*Expires soon/);
    await click('[data-act="pj_newinsp"]');
    await page.fill('#pj_f_type', 'Final inspection');
    await page.fill('#pj_f_on', isoIn(30));
    await click('[data-act="pj_savechild"]');
    await dlgClosed();
    await t.waitText(/Final inspection/);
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
