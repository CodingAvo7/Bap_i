import { body, json, validId, removeSub } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  try { const b = await body(req); if (!validId(b.id)) return json(res, 400, { error: 'bad request' }); await removeSub(b.id); json(res, 200, { ok: true }); }
  catch (e) { json(res, 500, { error: 'failed' }); }
}
