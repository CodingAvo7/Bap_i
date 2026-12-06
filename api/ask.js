// Ask Bap-i: short answers to a learner's question about the card they're on.
// Uses the owner's ANTHROPIC_API_KEY; the prompt is built here so the endpoint only does this one job; a daily cap limits spend.
import { put, get } from '@vercel/blob';
import { json } from './_lib.js';

const DAILY_CAP = +process.env.ASK_DAILY_CAP || 150;
const MODEL = process.env.ASK_MODEL || 'claude-haiku-5-5';
const clip = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = ''; for await (const c of req) { s += c; if (s.length > 20000) throw new Error('too big'); }
  return JSON.parse(s || '{}');
}
async function bump() {
  const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const path = `ask/count-${day}.json`;
  let n = 0;
  try { const r = await get(path, { access: 'private', useCache: false }); if (r) n = JSON.parse(await new Response(r.stream).text()).n || 0; } catch {}
  if (n >= DAILY_CAP) return false;
  await put(path, JSON.stringify({ n: n + 1 }), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  return true;
}
export const prompt = (q, ctx, hist, lang) => `You are Bap-i, a warm, encouraging Korean tutor (a kimbap mascot) in a beginner app for adults, set in Seoul (TOPIK I, polite 해요 style).
What the learner is looking at in the app (their screen text, so "this sentence" / "this word" means what is shown here):
${ctx || 'browsing'}
${hist ? 'Earlier in this chat:\n' + hist + '\n' : ''}The learner asks: ${q}
Answer in plain English (if the learner writes in Vietnamese, answer in Vietnamese and point out Hán-Việt links where they help), friendly and short: under 150 words, and always finish your last sentence. When you write Korean, add romanisation in brackets. Stick to beginner-level Korean. Never ask them to paste the sentence: use the screen text above. If the question isn't about learning Korean or Korean culture, gently steer back. No markdown headings; short lines are fine.`;

export default async function handler(req, res) {
  const ready = !!process.env.ANTHROPIC_API_KEY;
  if (req.method === 'GET') return json(res, 200, { ready });
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!ready) return json(res, 503, { error: 'no_key' });
  let b; try { b = await readBody(req); } catch { return json(res, 413, { error: 'too_big' }); }
  const q = clip(b.q, 500).trim(); if (!q) return json(res, 400, { error: 'empty' });
  if (!(await bump())) return json(res, 429, { error: 'daily_cap' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: 'user', content: prompt(q, clip(b.ctx, 1800), clip(b.hist, 3000), b.lang === 'vi' ? 'vi' : 'en') }] }),
    });
    const j = await r.json();
    if (!r.ok) return json(res, 502, { error: 'upstream', detail: j && j.error && j.error.type });
    let answer = (j.content || []).filter(x => x.type === 'text').map(x => x.text).join('').trim();
    if (j.stop_reason === 'max_tokens') answer += '…\n\n(That got long! Ask me to carry on if you want the rest.)';
    return json(res, 200, { answer });
  } catch { return json(res, 502, { error: 'failed' }); }
}
