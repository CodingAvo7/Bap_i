// Builds tools/audio-texts.json: every fixed Korean line the app can play.
// Run: node tools/texts.mjs   (then the Audio workflow voices any new lines)
import fs from 'node:fs';
const html = fs.readFileSync('index.html', 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('marker ' + a); return html.slice(i, j); };
const code = cut('const w=(', 'const inWindow') + cut('const NUMS=', 'const CONT=') + cut('const INTRO=', 'function introView')
  + ';return{START,PLACES,BJ,EVENTS,ADVENT,CHARS,CANDO,INTRO,NUMS,numZh}';
const D = new Function(code)();
const out = new Set(); const add = t => { t = String(t || '').trim(); if (t) out.add(t); };
// Same joining as the app's sTxt(): words separated by spaces, punctuation stuck to the word before it.
const join = s => s.split(' ').map(t => t.split('|')).reduce((o, p) => p.length > 1 ? o + (o ? ' ' : '') + p[0] : o + p[0], '');
for (const p of [D.START, ...D.PLACES, ...D.BJ, ...D.EVENTS]) {
  add(p.jp);
  for (const l of p.lessons) {
    l.words.forEach(x => add(x.hz)); l.sents.forEach(s => add(join(s)));
    (l.dialog ? l.dialog.lines : []).forEach(x => add(x[1]));
    (l.groups || []).forEach(g => g[2].forEach(r => r[2].forEach(e => add(e[0]))));
    (l.quiz || []).forEach(q => add(q[0])); (l.speak || []).forEach(x => add(x[0]));
  }
  (p.story && p.story.paras ? p.story.paras.flat() : []).forEach(x => add(x[0]));
}
Object.values(D.CANDO).flat().forEach(c => add(c[2]));
D.ADVENT.forEach(a => { add(a[0]); add(a[4]); }); D.INTRO.forEach(i => add(i[1]));
D.NUMS.forEach(n => add(D.numZh(n)));
['잘했어요!', '안녕하세요! 저는 밥이예요!'].forEach(add);
fs.writeFileSync('tools/audio-texts.json', JSON.stringify([...out].map(t => [t])));
const fnv = t => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(t)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const missing = [...out].filter(t => !fs.existsSync('audio/' + fnv(t) + '.mp3'));
console.log(`${out.size} lines, ${missing.length} need voicing (${missing.join('').length} characters)`);
