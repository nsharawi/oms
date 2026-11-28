/* Telnyx Programmable Fax: API call and webhook signature check.
   Sources (checked 2026-11-28):
   - Send a fax: POST https://api.telnyx.com/v2/faxes, Bearer API key, JSON fields connection_id, from, to, media_url,
     quality, webhook_url, client_state; 202 returns { data: Fax }.
     https://developers.telnyx.com/api-reference/programmable-fax-commands/send-a-fax
   - Webhook events: fax.queued, fax.media.processed, fax.sending.started, fax.delivered, fax.failed (outbound);
     fax.receiving.started, fax.media.processing.started, fax.received (inbound, payload.media_url is a short-lived link).
     https://developers.telnyx.com/docs/programmable-fax/receiving-webhooks
     https://developers.telnyx.com/docs/programmable-fax/receive-a-fax-api
   - Signatures: headers telnyx-signature-ed25519 (base64) and telnyx-timestamp (Unix seconds); Ed25519 over
     "<timestamp>|<raw body>" with the account public key (base64, Mission Control > API Keys > Public Key);
     Telnyx SDKs reject timestamps more than 300 s away.
     https://developers.telnyx.com/docs/development/api-fundamentals/webhooks/receiving-webhooks
     https://developers.telnyx.com/docs/development/sdk/node/webhooks */
const crypto = require('crypto');

const E164 = /^\+[1-9][0-9]{6,14}$/;
const TOLERANCE_S = 300;
// DER prefix of an Ed25519 SubjectPublicKeyInfo (RFC 8410); the 32 raw key bytes follow it.
const SPKI_ED25519 = Buffer.from('302a300506032b6570032100', 'hex');

const EMU = process.env.FUNCTIONS_EMULATOR === 'true';
/** Production always talks to Telnyx; only the local emulator may point at a mock (tests never reach Telnyx). */
const apiBase = () => (EMU && process.env.TELNYX_API_BASE) || 'https://api.telnyx.com/v2';

/** Verify a webhook. Returns {ok:true} or {ok:false, why}. */
function verifySignature(rawBody, signatureB64, timestamp, publicKeyB64, nowS = Math.floor(Date.now() / 1000)) {
  if (!publicKeyB64) return { ok: false, why: 'public key not configured' };
  if (!signatureB64 || !timestamp) return { ok: false, why: 'missing signature headers' };
  if (!/^[0-9]{9,11}$/.test(String(timestamp))) return { ok: false, why: 'bad timestamp' };
  if (Math.abs(nowS - Number(timestamp)) > TOLERANCE_S) return { ok: false, why: 'timestamp outside the 5 minute window' };
  const raw = Buffer.from(String(publicKeyB64).trim(), 'base64');
  if (raw.length !== 32) return { ok: false, why: 'public key is not a 32-byte Ed25519 key' };
  const sig = Buffer.from(String(signatureB64), 'base64');
  if (sig.length !== 64) return { ok: false, why: 'bad signature length' };
  try {
    const key = crypto.createPublicKey({ key: Buffer.concat([SPKI_ED25519, raw]), format: 'der', type: 'spki' });
    const msg = Buffer.concat([Buffer.from(String(timestamp) + '|', 'utf8'), Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8')]);
    return crypto.verify(null, msg, key, sig) ? { ok: true } : { ok: false, why: 'signature does not match' };
  } catch (e) {
    return { ok: false, why: 'signature check failed' };
  }
}

/** A usable API key is present (the owner adds it in Secret Manager). */
function keyUsable(v) {
  const s = String(v || '').trim();
  return s.length >= 20 && !/^(unset|not[ _-]?set|placeholder|todo|none|changeme)$/i.test(s);
}

/** POST /v2/faxes. Throws an Error with .status and a readable .message when Telnyx refuses. */
async function sendFax({ apiKey, connectionId, from, to, mediaUrl, webhookUrl, clientState }) {
  const body = { connection_id: connectionId, from, to, media_url: mediaUrl, quality: 'high', webhook_url: webhookUrl, client_state: clientState };
  let r;
  try {
    r = await fetch(apiBase() + '/faxes', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    throw Object.assign(new Error('Telnyx could not be reached. Nothing was sent. Try again in a few minutes.'), { status: 502 });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.data || !j.data.id) {
    const e0 = (j.errors && j.errors[0]) || {};
    const why = String(e0.detail || e0.title || ('HTTP ' + r.status)).slice(0, 300);
    throw Object.assign(new Error('Telnyx did not accept the fax: ' + why), { status: 502, telnyx: why });
  }
  return j.data;
}

/* Outbound status order: a late or repeated webhook never moves a fax backwards. */
const RANK = { draft: 0, queued: 1, sending: 2, delivered: 3, failed: 3 };
const STATUS_OF_EVENT = { 'fax.queued': 'queued', 'fax.media.processed': 'queued', 'fax.sending.started': 'sending', 'fax.delivered': 'delivered', 'fax.failed': 'failed' };

module.exports = { E164, TOLERANCE_S, verifySignature, keyUsable, sendFax, apiBase, RANK, STATUS_OF_EVENT };
