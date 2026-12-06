import { body, json, validId, readSub, writeSub, progress } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  try {
    const b = await body(req);
    if (!validId(b.id)) return json(res, 400, { error: 'bad request' });
    const rec = await readSub(b.id);
    if (!rec) return json(res, 404, { error: 'not subscribed' });
    await writeSub(b.id, { ...rec, ...progress(b), last: Date.now(), stage: 0 });
    json(res, 200, { ok: true });
  } catch (e) { json(res, 500, { error: 'failed' }); }
}
