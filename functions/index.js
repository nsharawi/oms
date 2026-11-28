/* Masjid Hub Cloud Functions (2nd gen, Node 22, us-central1).
   files  documents service for every module (no secrets; deployable before Telnyx is set up)
   fax    Telnyx fax: send, retry, webhooks, media for Telnyx (needs secrets TELNYX_API_KEY and TELNYX_PUBLIC_KEY) */
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { REGION, ORIGINS, handle } = require('./lib/common');

const TELNYX_API_KEY = defineSecret('TELNYX_API_KEY');
const TELNYX_PUBLIC_KEY = defineSecret('TELNYX_PUBLIC_KEY');

exports.files = onRequest(
  { region: REGION, cors: ORIGINS, memory: '512MiB', timeoutSeconds: 120, maxInstances: 10, concurrency: 20 },
  handle((req, res) => require('./files').router(req, res)),
);

exports.fax = onRequest(
  { region: REGION, cors: ORIGINS, memory: '512MiB', timeoutSeconds: 120, maxInstances: 5, concurrency: 20, secrets: [TELNYX_API_KEY, TELNYX_PUBLIC_KEY] },
  handle((req, res) => require('./fax').router(req, res, { apiKey: TELNYX_API_KEY, publicKey: TELNYX_PUBLIC_KEY })),
);
