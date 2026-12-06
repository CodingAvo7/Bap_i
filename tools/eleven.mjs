// Regenerates every fixed Korean audio clip with ElevenLabs.
// Run by .github/workflows/audio.yml (needs the ELEVENLABS_API_KEY repo secret).
// Local run: ELEVENLABS_API_KEY=... VOICE_ID=... node tools/eleven.mjs
import fs from 'node:fs';

const KEY = process.env.ELEVENLABS_API_KEY;
const VOICE = process.env.VOICE_ID;
const MODEL = process.env.MODEL_ID || 'eleven_multilingual_v2';
const SPEED = Number(process.env.SPEED || 0.8);
const LANG = process.env.LANGUAGE_CODE || '';
const TEST = process.env.TEST_LABEL || '';  // set = sample run into audio-test/<label>/, app untouched
if (!KEY) throw new Error('Missing ELEVENLABS_API_KEY');
if (!VOICE) throw new Error('Missing VOICE_ID');

// Same FNV-1a hash the app uses to find a clip for a piece of text.
const fnv = t => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(t)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };

const items = TEST ? JSON.parse(fs.readFileSync('tools/audio-test.json', 'utf8')) : JSON.parse(fs.readFileSync('tools/audio-texts.json', 'utf8')).map(x => x[0]);
const OUT = TEST ? `audio-test/${TEST}` : 'audio';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function tts(text) {
  // A lone character or short word is easier to say clearly with a full stop after it.
  const say = /[.!?…]$/.test(text) ? text : text + '.';
  for (let attempt = 1; attempt <= 5; attempt++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: say, model_id: MODEL, ...(LANG ? { language_code: LANG } : {}), voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed: SPEED } })
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const body = await r.text();
    if (r.status === 409 || r.status === 429 || r.status >= 500) { await sleep(3000 * attempt); continue; }
    throw new Error(`ElevenLabs ${r.status}: ${body.slice(0, 300)}`);
  }
  throw new Error('ElevenLabs kept failing for: ' + text);
}

const hashes = [];
let i = 0, made = 0;
async function worker(once) {
  while (i < items.length) {
    const t = items[i++], h = fnv(t);
    // Only voice new lines: existing clips are kept (set FORCE_ALL=1 to redo everything).
    if (TEST || process.env.FORCE_ALL || !fs.existsSync(`${OUT}/${h}.mp3`)) { fs.writeFileSync(`${OUT}/${h}.mp3`, await tts(t)); made++; }
    hashes.push(h);
    if (hashes.length % 25 === 0) console.log(`${hashes.length}/${items.length}`);
    if (once) return;
  }
}
// First clip alone: a Voice Library voice is attached to the account on first use,
// and parallel first calls clash (HTTP 409).
await worker.call(null, true);
await Promise.all([worker(), worker()]);

if (TEST) { console.log(`Test set done: ${hashes.length} clips in ${OUT}`); process.exit(0); }
// Drop clips that are no longer used, then point the app at the new set.
const keep = new Set(hashes);
for (const f of fs.readdirSync('audio')) if (f.endsWith('.mp3') && !keep.has(f.slice(0, -4))) fs.unlinkSync('audio/' + f);
const html = fs.readFileSync('index.html', 'utf8');
const ver = 'el' + Date.now().toString(36);
const out = html.replace(/const AUDV='[^']*';/, `const AUDV='${ver}';`).replace(/const AUD=new Set\(\[[^\]]*\]\);/, 'const AUD=new Set(' + JSON.stringify(hashes.sort()) + ');');
if (out === html && !html.includes('const AUD=new Set(')) throw new Error('Could not find the AUD list in index.html');
fs.writeFileSync('index.html', out);
console.log(`Done: ${made} new, ${hashes.length} clips with voice ${VOICE}, model ${MODEL}, speed ${SPEED}`);
