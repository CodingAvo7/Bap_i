import { body, json, validId, writeSub, progress } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  try {
    const b = await body(req);
    const s = b.sub || {};
    if (!validId(b.id) || typeof s.endpoint !== 'string' || !s.endpoint.startsWith('https://') || s.endpoint.length > 1000 || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return json(res, 400, { error: 'bad request' });
    await writeSub(b.id, { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh.slice(0, 200), auth: s.keys.auth.slice(0, 100) } }, last: Date.now(), stage: 0, created: Date.now(), ...progress(b) });
    json(res, 200, { ok: true });
  } catch (e) { json(res, 500, { error: 'failed' }); }
}
