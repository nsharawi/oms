// People module end-to-end test (placeholder while the client is migrated: checks the schema and operations compile)
module.exports = async function (t) {
  await t.step('PpData reads an empty organization', async () => {
    const r = await t.q('PpData', { orgId: t.orgId });
    if (!r.ok) throw new Error(r.error);
    if (r.data.ppPersons.length !== 0) throw new Error('expected empty');
  });
  await t.step('seed demo data', async () => {
    const r = await t.m('PpSeedDemo', { orgId: t.orgId });
    if (!r.ok) throw new Error(r.error);
    const d = await t.q('PpData', { orgId: t.orgId });
    if (!d.ok || d.data.ppPersons.length !== 26) throw new Error('seed count ' + JSON.stringify(d).slice(0, 300));
  });
};
