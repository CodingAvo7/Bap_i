// In the Wild: photo -> Korean for this moment. Uses the owner's ANTHROPIC_API_KEY (set in Vercel → Settings → Environment Variables).
// The prompt must carry the app's marker, so this endpoint only does this one job; a daily cap limits spend.
import { put, get } from '@vercel/blob';
import { json } from './_lib.js';

const DAILY_CAP = +process.env.WILD_DAILY_CAP || 40;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const MARK = 'XLB_WILD_V1';

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = ''; for await (const c of req) { s += c; if (s.length > 3_800_000) throw new Error('too big'); }
  return JSON.parse(s || '{}');
}
async function bump() {
  const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Singapore day
  const path = `wild/count-${day}.json`;
  let n = 0;
  try { const r = await get(path, { access: 'private', useCache: false }); if (r) n = JSON.parse(await new Response(r.stream).text()).n || 0; } catch {}
  if (n >= DAILY_CAP) return false;
  await put(path, JSON.stringify({ n: n + 1 }), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  return true;
}

export default async function handler(req, res) {
  const ready = !!process.env.ANTHROPIC_API_KEY;
  if (req.method === 'GET') return json(res, 200, { ready });
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!ready) return json(res, 503, { error: 'no_key' });
  let b;
  try { b = await readBody(req); } catch { return json(res, 413, { error: 'too_big' }); }
  const { image, mediaType, prompt } = b || {};
  if (typeof image !== 'string' || image.length < 100 || image.length > 3_500_000) return json(res, 400, { error: 'bad_image' });
  if (typeof prompt !== 'string' || prompt.length > 20000 || !prompt.startsWith(MARK)) return json(res, 400, { error: 'bad_prompt' });
  const mt = /^image\/(jpeg|png|webp)$/.test(mediaType || '') ? mediaType : 'image/jpeg';
  if (!(await bump())) return json(res, 429, { error: 'daily_cap' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mt, data: image } },
        { type: 'text', text: prompt.slice(MARK.length) },
      ] }] }),
    });
    const j = await r.json();
    if (!r.ok) return json(res, 502, { error: 'upstream', detail: j && j.error && j.error.type });
    const text = (j.content || []).filter(x => x.type === 'text').map(x => x.text).join('');
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return json(res, 502, { error: 'no_json' });
    return json(res, 200, JSON.parse(m[0]));
  } catch { return json(res, 502, { error: 'failed' }); }
}
