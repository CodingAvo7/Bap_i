import { put, get, del, list } from '@vercel/blob';
import webpush from 'web-push';

export const DAY = 864e5;
const PATH = id => `subs/${id}.json`;
export const validId = id => typeof id === 'string' && /^[a-z0-9]{16,48}$/.test(id);
const clip = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');

export async function readSub(id) {
  const r = await get(PATH(id), { access: 'private', useCache: false });
  if (!r) return null;
  try { return JSON.parse(await new Response(r.stream).text()); } catch { return null; }
}
export async function writeSub(id, rec) {
  await put(PATH(id), JSON.stringify(rec), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
}
export const removeSub = id => del(PATH(id)).catch(() => {});
export async function* allSubs() {
  let cursor;
  do {
    const r = await list({ prefix: 'subs/', cursor, limit: 1000 });
    for (const b of r.blobs) yield b.pathname.slice(5, -5);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
}
export function progress(b = {}) {
  return { next: clip(b.next, 60), place: clip(b.place, 20), streak: Math.max(0, Math.min(9999, +b.streak || 0)), mode: b.mode === 'family' ? 'family' : 'solo' };
}
export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = ''; for await (const c of req) { s += c; if (s.length > 8000) throw new Error('too big'); }
  return JSON.parse(s || '{}');
}
// VAPID keys are created once on the server and kept in the private store; the private key never leaves it.
let vapidCache = null;
export async function vapid() {
  if (vapidCache) return vapidCache;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return (vapidCache = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY });
  const read = async () => { const r = await get('config/vapid.json', { access: 'private', useCache: false }); return r ? JSON.parse(await new Response(r.stream).text()) : null; };
  let k = await read();
  if (!k) {
    const fresh = webpush.generateVAPIDKeys();
    try { await put('config/vapid.json', JSON.stringify(fresh), { access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json' }); k = fresh; }
    catch { k = await read(); }
  }
  return (vapidCache = k);
}
export async function push() {
  const k = await vapid();
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://xiao-long-bao.vercel.app', k.publicKey, k.privateKey);
  return webpush;
}
export const json = (res, code, obj) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(obj)); };
