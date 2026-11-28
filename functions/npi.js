/* Doctor lookup for Funeral (certifier and backup doctor): a small authenticated, rate-limited proxy to the federal
   NPPES NPI Registry API (https://npiregistry.cms.hhs.gov/api/?version=2.1, free, no key). Browsers cannot call it
   directly (no CORS). Route (function `files`): GET /npi?orgId&first&last&state
   Needs Edit on Funeral in that organization. Returns only name, credential, NPI number, primary specialty and the
   practice CITY as a hint: never a street address, because some doctors list their home (owner rule: the certifier
   address is the facility where the person died). In the emulator it calls a local mock (127.0.0.1:4011), never the
   real registry; NPI_API_BASE overrides the base. */
const { UUID, atLeast, httpErr, caller, levelOf } = require('./lib/common');

const BASE = process.env.NPI_API_BASE || (process.env.FUNCTIONS_EMULATOR === 'true' ? 'http://127.0.0.1:4011/api/' : 'https://npiregistry.cms.hhs.gov/api/');
const NAME = /^[A-Za-z][A-Za-z' .-]{0,40}\*?$/;
const HITS = new Map(); // uid -> recent request times (per instance; 20 per minute)

function limited(uid) {
  const now = Date.now(), list = (HITS.get(uid) || []).filter((t) => now - t < 60000);
  list.push(now); HITS.set(uid, list);
  if (HITS.size > 5000) HITS.clear();
  return list.length > 20;
}

async function search(req, res) {
  if (req.method !== 'GET') throw httpErr(405, 'Use GET.');
  const who = await caller(req);
  const q = req.query, orgId = String(q.orgId || ''), first = String(q.first || '').trim(), last = String(q.last || '').trim(), state = String(q.state || 'CA').toUpperCase();
  if (!UUID.test(orgId)) throw httpErr(400, 'Reload the page and try again.', 'bad_request');
  if (!NAME.test(last) || (first && !NAME.test(first)) || !/^[A-Z]{2}$/.test(state)) throw httpErr(400, 'Type the doctor\'s last name (and first name if you know it) in English letters.', 'bad_request');
  const level = await levelOf(orgId, who.uid, 'funeral');
  if (!level || !atLeast(level, 'edit')) throw httpErr(403, 'You need Edit access to Funeral services to look up doctors.', 'forbidden');
  if (limited(who.uid)) throw httpErr(429, 'Too many lookups. Wait a minute and try again.', 'rate_limited');
  const p = new URLSearchParams({ version: '2.1', enumeration_type: 'NPI-1', last_name: last, state, limit: '15' });
  if (first) p.set('first_name', first);
  let j;
  try {
    const r = await fetch(BASE + '?' + p.toString(), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    j = await r.json();
  } catch (e) { throw httpErr(502, 'The federal doctor directory did not answer. Type the doctor\'s details yourself.', 'upstream'); }
  const out = (j.results || []).slice(0, 15).map((x) => {
    const b = x.basic || {}, tx = (x.taxonomies || []).find((t) => t.primary) || (x.taxonomies || [])[0] || {};
    const loc = (x.addresses || []).find((a) => a.address_purpose === 'LOCATION') || {};
    return { npi: String(x.number || ''), name: [b.first_name, b.middle_name, b.last_name].filter(Boolean).join(' '), credential: b.credential || '', specialty: tx.desc || '', city: loc.city || '' };
  }).filter((x) => /^\d{10}$/.test(x.npi));
  res.status(200).json({ results: out });
}

module.exports = { search };
