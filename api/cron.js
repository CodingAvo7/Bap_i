import { DAY, json, allSubs, readSub, writeSub, removeSub, push } from './_lib.js';

// Nudges after 2, 4 and 7 quiet days, then Bap-i stops until the learner comes back.
const STAGES = [2, 4, 7];
function message(stage, r) {
  const next = r.next ? `“${r.next}”` : 'your next lesson';
  const place = r.place || 'the town';
  const kid = r.mode === 'family' ? ' Bring your little one too!' : '';
  return [
    { title: 'Bap-i misses you! 🍙', body: `Just 4 minutes to finish ${next}. 기다릴게요!${kid}` },
    { title: r.streak > 1 ? `Your ${r.streak}-day streak is waiting` : `${place} is waiting for you`, body: `One quick lesson keeps your Korean fresh. 화이팅!${kid}` },
    { title: '오랜만이에요! Long time no see', body: `Bap-i is waiting for you at ${place}. Ready for ${next}?` }
  ][stage];
}
export default async function handler(req, res) {
  // If CRON_SECRET is set in Vercel it is enforced. Without it, a stray call can only send reminders that are already due (each stage fires once).
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return json(res, 401, { error: 'unauthorized' });
  const wp = await push(), now = Date.now(); let sent = 0, removed = 0, checked = 0;
  for await (const id of allSubs()) {
    checked++;
    const r = await readSub(id); if (!r || !r.sub) continue;
    const days = Math.floor((now - (r.last || now)) / DAY);
    const due = STAGES.findIndex((d, i) => i >= (r.stage || 0) && days >= d);
    if (due < 0) continue;
    const m = message(due, r);
    try {
      await wp.sendNotification(r.sub, JSON.stringify({ ...m, url: '/' }), { TTL: 60 * 60 * 20, urgency: 'normal' });
      await writeSub(id, { ...r, stage: due + 1, lastPush: now }); sent++;
    } catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) { await removeSub(id); removed++; }
    }
  }
  json(res, 200, { checked, sent, removed });
}
