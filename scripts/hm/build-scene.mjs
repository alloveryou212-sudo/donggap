// 「호명」: puts the counts (branch hm-data, made by scripts/hm/pull.mjs) and the hand-reviewed sentences
// (scripts/hm/featured.json) into the page (hm/src/index.src.html -> hm/index.html).
// It refuses to build if a reviewed sentence is not found, word for word, in what the service answered.
// usage: node scripts/hm/build-scene.mjs <dir with hm-ko.json, hm-en.json, hm-ja.json> [out dir]
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2] || 'out/hm', outDir = process.argv[3] || 'hm';
const F = JSON.parse(fs.readFileSync(new URL('./featured.json', import.meta.url), 'utf8'));
const LABEL = {
  ko: { 'claude-haiku-5.5': 'Claude', 'gemini-3.5-flash-lite': 'Gemini', 'gpt-6-luna': 'ChatGPT', 'google-ai-overview': '구글 AI 개요', 'naver-ai-mode': '네이버 AI탭', 'naver-ai-overview': '네이버 AI 브리핑' },
  en: { 'claude-haiku-5.5': 'Claude', 'gemini-3.5-flash-lite': 'Gemini', 'gpt-6-luna': 'ChatGPT', 'bing-copilot': 'Microsoft Copilot', 'google-ai-mode': 'Google AI Mode', 'google-ai-overview': 'Google AI Overviews' },
  ja: { 'claude-haiku-5.5': 'Claude', 'gemini-3.5-flash-lite': 'Gemini', 'gpt-6-luna': 'ChatGPT', 'google-ai-mode': 'Google AIモード', 'google-ai-overview': 'Google AIによる概要', 'agent-i': 'Yahoo! JAPAN' },
};
const squash = (s) => s.normalize('NFKC').replace(/\s+/g, '').replace(/[‐-―−]/g, '-').replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
const out = { gen: new Date().toISOString().slice(0, 10), L: {}, F: {} };
const chars = new Set(); const eat = (s) => { for (const ch of String(s)) chars.add(ch); };
const problems = [];

for (const lang of ['ko', 'en', 'ja']) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, `hm-${lang}.json`), 'utf8'));
  const M = d.models.length, short = d.models.map((m) => m.split('/').pop());
  const labels = short.map((s) => LABEL[lang][s] || s);
  // only the questions that were measured; their place in the list becomes their number
  const keep = d.qs.map((q, i) => (q.w && q.w !== 'null' ? i : -1)).filter((i) => i >= 0);
  const renum = new Map(keep.map((i, k) => [i, k]));
  const q = keep.map((i) => [d.qs[i].s, d.qs[i].t, d.qs[i].w]);
  const called = new Set();
  const e = d.ents.map((x) => {
    const pairs = []; for (const [qi, m] of x.m) { if (!renum.has(qi)) continue; const k = renum.get(qi); pairs.push(k, m); called.add(k * M + m); }
    return [x.n, x.s, pairs, x.w4[0], x.w4[1]];
  }).filter((x) => x[2].length);
  // seats: one for every answer that came back. Answers that did not come back are taken from pairs where nobody was named.
  const missing = [];
  for (let m = 0; m < M; m++) {
    let lack = q.length - (d.answered[m] || 0);
    for (let k = q.length - 1; k >= 0 && lack > 0; k--) if (!called.has(k * M + m)) { missing.push(k * M + m); lack--; }
  }
  const weeks = Object.entries(q.reduce((a, r) => { a[r[2]] = (a[r[2]] || 0) + 1; return a; }, {})).sort();
  out.L[lang] = { models: labels, n: q.length * M - missing.length, nq: q.length, weeks, q, e, x: missing, cites: d.cites.slice(0, 6).map((c) => [c[0], c[1]]) };
  if (out.L[lang].n !== d.answered.reduce((a, b) => a + (b || 0), 0)) problems.push(`${lang}: seats ${out.L[lang].n} but answers ${d.answered.reduce((a, b) => a + (b || 0), 0)}`);
  for (const r of q) eat(r[1]); for (const x of e) eat(x[0]); labels.forEach(eat);
  // the reviewed sentences of this language
  for (const fq of F.quotes.filter((x) => x.l === lang)) {
    const name = F.names[fq.k]?.n?.[lang]; const ent = d.ents.find((x) => x.n === name);
    const qi = d.qs.findIndex((x) => x.t === fq.q); const m = short.findIndex((s) => s.includes(fq.m));
    if (!ent || qi < 0 || m < 0 || !renum.has(qi)) { problems.push(`not found: ${fq.k} ${lang} "${fq.q}" ${fq.m}`); continue; }
    const from = fq.via ? d.ents.find((x) => x.n === F.names[fq.via]?.n?.[lang]) : ent;
    if (!from || !ent.m.some((x) => x[0] === qi && x[1] === m)) { problems.push(`that answer did not call this name: ${fq.k} ${lang} "${fq.q}" ${fq.m}`); continue; }
    const said = from.q.filter((x) => x[0] === qi && x[1] === m).map((x) => x[2]);
    if (!said.some((s) => squash(s).includes(squash(fq.t)))) { problems.push(`not word for word: ${fq.k} ${lang} ${fq.m} "${fq.t}"\n   the service said: ${JSON.stringify(said)}`); continue; }
    const o = out.F[fq.k] || (out.F[fq.k] = { n: F.names[fq.k].n, s: F.names[fq.k].show, a: F.names[fq.k].a, q: {} });
    (o.q[lang] || (o.q[lang] = [])).push({ q: renum.get(qi), m, t: fq.t, tr: fq.tr || {} });
    eat(fq.t); Object.values(fq.tr || {}).forEach(eat);
  }
}
for (const [k, v] of Object.entries(F.names)) { if (!out.F[k]) out.F[k] = { n: v.n, s: v.show, a: v.a, q: {} }; Object.values(v.show).forEach(eat); }
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

// the page and, beside it, the data: one record on each line, so that a change shows as the lines that changed
const src = fs.readFileSync(path.join(outDir, 'src/index.src.html'), 'utf8');
const html = src;
fs.writeFileSync(path.join(outDir, 'index.html'), html);
const rows = [{ t: 'gen', d: out.gen }];
for (const [l, L] of Object.entries(out.L)) {
  rows.push({ t: 'lang', l, models: L.models, n: L.n, nq: L.nq, weeks: L.weeks, x: L.x, cites: L.cites });
  for (const q of L.q) rows.push({ t: 'q', l, d: q });
  for (const e of L.e) rows.push({ t: 'e', l, d: e });
}
for (const [k, v] of Object.entries(out.F)) rows.push({ t: 'f', k, d: v });
const data = '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n';
fs.writeFileSync(path.join(outDir, 'data.json'), data);
eat(src);
fs.writeFileSync(path.join(outDir, 'src/chars.txt'), [...chars].filter((c) => c > ' ').sort().join(''));
const count = (l, n) => { const x = out.L[l].e.find((r) => r[0] === n); return x ? x[2].length / 2 : 0; };
console.log(`built: page ${(html.length / 1024).toFixed(0)} KB, data ${(data.length / 1024).toFixed(0)} KB in ${rows.length} lines; ko ${out.L.ko.e.length} names in ${out.L.ko.n} answers, en ${out.L.en.e.length} in ${out.L.en.n}, ja ${out.L.ja.e.length} in ${out.L.ja.n}; BTS ${count('ko', '방탄소년단')}/${count('en', 'BTS')}/${count('ja', 'BTS')}; ${chars.size} characters`);
