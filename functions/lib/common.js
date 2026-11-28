/* Shared server helpers: Admin SDK, caller identity, Access checks, GraphQL against SQL Connect. */
const { initializeApp, getApps, getApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getStorage } = require('firebase-admin/storage');
const { getDataConnect } = require('firebase-admin/data-connect');

const EMU = process.env.FUNCTIONS_EMULATOR === 'true';
// CI starts the SQL Connect emulator outside `firebase emulators:exec`, so tell the Admin SDK where it is.
if (EMU && !process.env.DATA_CONNECT_EMULATOR_HOST) process.env.DATA_CONNECT_EMULATOR_HOST = '127.0.0.1:9399';
if (!getApps().length) initializeApp();

const PROJECT = process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT || (JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId) || 'demo-oms';
const REGION = 'us-central1';
// SQL Connect returns UUIDs as 32 hex digits without hyphens; crypto.randomUUID() has hyphens. Accept both.
const UUID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const MODULE_KEY = /^[a-z]{2,20}$/;
const LV = { view: 1, edit: 2, manage: 3 };
const atLeast = (level, need) => !!level && LV[level] >= LV[need];

/** The app's web origins (production, preview channels, local emulator). CORS is not the security boundary: every call needs a Firebase ID token. */
const ORIGINS = [/^https:\/\/paltech-oms-app(--[a-z0-9-]+)?\.(web\.app|firebaseapp\.com)$/, /^http:\/\/(127\.0\.0\.1|localhost):5000$/];

const httpErr = (status, message, code) => Object.assign(new Error(message), { status, code });

function bucket() {
  const cfg = JSON.parse(process.env.FIREBASE_CONFIG || '{}');
  // New Firebase projects get <project>.firebasestorage.app as the default bucket.
  return getStorage().bucket(process.env.FILES_BUCKET || cfg.storageBucket || PROJECT + '.firebasestorage.app');
}

/** Public base URL of a function (used for links Telnyx calls). */
function functionUrl(name) {
  if (process.env.FUNCTIONS_PUBLIC_BASE) return process.env.FUNCTIONS_PUBLIC_BASE.replace(/\/$/, '') + '/' + name;
  return EMU ? `http://127.0.0.1:5001/${PROJECT}/${REGION}/${name}` : `https://${REGION}-${PROJECT}.cloudfunctions.net/${name}`;
}

// firebase-admin caches one DataConnect instance per app, service and location (not per connector), so each
// connector gets its own named app.
const dcs = {};
const dcFor = (connector) => dcs[connector] || (dcs[connector] = getDataConnect({ serviceId: 'oms', location: REGION, connector },
  connector === 'files' ? getApp() : (getApps().find((a) => a.name === 'dc-' + connector) || initializeApp(undefined, 'dc-' + connector))));
/** Read with the Admin SDK (ad-hoc GraphQL, admin privileges). Used only after the caller's identity is verified. */
async function gql(query, variables) {
  const r = await dcFor('files').executeGraphql(query, { variables });
  return r.data;
}
/** Write through a server-only connector operation, impersonating the actor ({uid, email}) so auth.uid defaults
    resolve, with the claim mhServer = true that those operations require (people's ID tokens never carry it). */
async function op(connector, name, variables, as) {
  const d = dcFor(connector);
  const claims = { sub: as.uid, mhServer: true, ...(as.email ? { email: as.email, email_verified: true } : {}) };
  const r = await d.executeMutation(name, variables, { impersonate: { authClaims: claims } });
  return r.data;
}

/** Verify the caller's Firebase ID token. */
async function caller(req) {
  const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  if (!m) throw httpErr(401, 'Sign in again to continue.', 'unauthenticated');
  try {
    const d = await getAuth().verifyIdToken(m[1]);
    return { uid: d.uid, email: d.email || null };
  } catch (e) {
    throw httpErr(401, 'Your sign-in has expired. Sign in again to continue.', 'unauthenticated');
  }
}

const Q_LEVEL = `query FnLevel($orgId: UUID!, $uid: String!, $module: String!) {
  access(key: {orgId: $orgId, userUid: $uid, module: $module}) { level }
}`;
/** The caller's level on one module of one organization, or null. */
async function levelOf(orgId, uid, module) {
  if (!UUID.test(orgId || '') || !MODULE_KEY.test(module || '')) return null;
  const d = await gql(Q_LEVEL, { orgId, uid, module });
  return d && d.access ? d.access.level : null;
}

/** Wrap a handler: JSON errors with the right status, no stack traces to clients. */
function handle(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error('[handler]', req.method, req.path, e);
      if (!res.headersSent) res.status(status).json({ error: { message: status >= 500 && !e.status ? 'Something went wrong on the server. Try again.' : e.message, code: e.code || null } });
    }
  };
}

module.exports = { EMU, PROJECT, REGION, UUID, MODULE_KEY, LV, atLeast, ORIGINS, httpErr, bucket, functionUrl, gql, op, caller, levelOf, handle };
