import { vapid, json } from './_lib.js';
export default async function handler(req, res) {
  try { const k = await vapid(); res.setHeader('cache-control', 'public, max-age=3600'); json(res, 200, { publicKey: k.publicKey }); }
  catch (e) { json(res, 500, { error: 'failed' }); }
}
