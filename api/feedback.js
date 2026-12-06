import { put } from '@vercel/blob';
import { body, json } from './_lib.js';
const clip = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
const TYPES = ['bug', 'chinese', 'idea', 'love', 'other'];
// Learner feedback lands in the private Blob store under feedback/ (browse it in the Vercel dashboard → Storage).
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  try {
    const b = await body(req);
    const msg = clip(b.msg, 2000).trim();
    if (!msg) return json(res, 400, { error: 'empty' });
    const now = new Date();
    const rec = {
      at: now.toISOString(), type: TYPES.includes(b.type) ? b.type : 'other', msg,
      email: clip(b.email, 120), ctx: clip(b.ctx, 600), mode: clip(b.mode, 10), ver: clip(b.ver, 30),
      ua: clip(req.headers['user-agent'], 200),
    };
    const name = `feedback/${now.toISOString().slice(0, 10)}/${now.toISOString().slice(11, 19).replace(/:/g, '')}-${rec.type}-${Math.random().toString(36).slice(2, 8)}.json`;
    await put(name, JSON.stringify(rec, null, 2), { access: 'private', addRandomSuffix: false, contentType: 'application/json' });
    json(res, 200, { ok: true });
  } catch (e) { json(res, 500, { error: 'failed' }); }
}
