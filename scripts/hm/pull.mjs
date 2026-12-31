// 「호명」: reads this week's music answers of the Korean, US and Japan indexes of GenRank.com (API v2)
// and keeps only what the page shows: which answer named which artist, and short quoted sentences.
// The raw answers are not written anywhere. The key comes from the environment (GENRANK_API_KEY, a repository
// secret) and is sent only in the Authorization header: it is never printed or written.
// usage: node scripts/hm/pull.mjs out/hm
import fs from 'node:fs';
import path from 'node:path';
import { getJson, sleep } from '../lib/http.mjs';

const API = 'https://www.genrank.com/api/v2', KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY is not set.'); process.exit(2); }
const out = process.argv[2] || 'out/hm'; fs.mkdirSync(out, { recursive: true });
const FLOOR = 150;                       // leave this much of the day's allowance for the nightly job
const CATS = ['content-music', 'people-entertainment'];
const LANGS = (process.env.HM_LANGS || 'ko,en,ja').split(',');
// names whose every quoted sentence is kept, to be read by hand before any of them is shown large
const FEATURED = /bts|방탄소년단|防弾少年団|정국|jung ?kook|ジョングク|지민|jimin|ジミン|뷔|^v$|v \(bts\)|テテ|제이홉|j-?hope|슈가|suga|^rm$|^진$|^jin$|임영웅|송가인|아이유|^iu$|세븐틴|seventeen|르세라핌|le sserafim|실리카겔|잔나비|데이식스|day6|qwer|혁오|새소년|aespa|blackpink|블랙핑크|stray kids|스트레이 키즈|twice|newjeans|뉴진스/i;
let gap = 2300, last = 0, dayLeft = Infinity; const log = [];

async function call(p, params, cost = 1) {
  if (dayLeft - cost < FLOOR) { log.push({ path: p, skipped: 'the day\'s allowance is nearly used', dayLeft }); return null; }
  const wait = gap - (Date.now() - last); if (wait > 0) await sleep(wait);
  const url = `${API}${p}?${new URLSearchParams(params)}`;
  try {
    const res = await getJson(url, { headers: { Authorization: `Bearer ${KEY}` }, label: p });
    last = Date.now();
    const h = (k) => res.headers.get(k);
    if (h('x-quota-remaining') != null) dayLeft = +h('x-quota-remaining');
    const lim = +h('x-ratelimit-limit'); if (lim > 0) gap = Math.ceil(60000 / lim) + 250;
    log.push({ path: p, ok: true, dayLeft });
    return res.json;
  } catch (e) { last = Date.now(); log.push({ path: p, ok: false, status: e.status || null, error: String(e.body || e.message).slice(0, 200) }); return null; }
}

const clean = (s) => s.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/\[\d+\]/g, '')
  .replace(/[*_`#>|]+/g, ' ').replace(/^\s*[-•·\d.)]+\s+/, '').replace(/\s+/g, ' ').trim();
const base = (n) => n.replace(/\s*\([^)]*\)\s*$/, '').trim();
function sentences(text) {
  const outS = [];
  for (const line of String(text || '').split(/\n+/)) {
    const c = clean(line); if (!c) continue;
    for (const s of c.split(/(?<=[.!?。！？])\s+(?=[^\s])/)) { const t = s.trim(); if (t.length >= 18 && t.length <= 240) outS.push(t); }
  }
  return outS;
}
const has = (s, name) => { const b = base(name); if (b.length < 2) return false; return /^[\x00-\x7f]+$/.test(b) ? new RegExp(`(^|[^A-Za-z0-9])${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9]|$)`, 'i').test(s) : s.includes(b); };

for (const lang of LANGS) {
  const qs = []; const seen = new Set();
  for (const cat of CATS) {
    const j = await call(`/categories/${cat}/questions`, { language: lang, limit: '200' });
    for (const q of (j?.questions || [])) if (q.status !== 'retired' && !seen.has(q.slug)) { seen.add(q.slug); qs.push({ s: q.slug, t: q.text, c: cat }); }
  }
  const models = []; const mi = (id) => { let i = models.indexOf(id); if (i < 0) { models.push(id); i = models.length - 1; } return i; };
  const ents = new Map(); const weeks = {}; const cites = {}; const asked = []; const answered = [];
  let answers = 0; const got = new Set();
  for (let i = 0; i < qs.length; i += 50) {
    const part = qs.slice(i, i + 50);
    const j = await call('/questions/results', { language: lang, slugs: part.map((q) => q.s).join(',') }, part.length);
    for (const x of (j?.results || [])) {
      const qi = qs.findIndex((q) => q.s === x.question.slug); if (qi < 0) continue;
      got.add(qi); qs[qi].w = x.week_start; weeks[x.week_start] = (weeks[x.week_start] || 0) + 1;
      qs[qi].k = (x.question.categories || []).map((c) => c.key || c)[0] || qs[qi].c;
      const w4 = {}; for (const c of (x.cells_4w?.cells || [])) { const e = w4[c.entity_id] || (w4[c.entity_id] = [0, 0]); e[0] += c.mentions || 0; e[1] += c.trials || 0; }
      for (const r of (x.responses || [])) {
        const m = mi(r.model_id); asked[m] = (asked[m] || 0) + 1;
        if (r.status !== 'ok') continue;
        answers++; answered[m] = (answered[m] || 0) + 1;
        for (const c of (r.citations || [])) if (c.domain) { const d = cites[c.domain] || (cites[c.domain] = { n: 0, type: c.type }); d.n++; }
        const sents = sentences(r.response_text); const done = new Set();
        for (const e of (r.entities || [])) {
          if (done.has(e.id)) continue; done.add(e.id);
          let o = ents.get(e.id); if (!o) { o = { i: e.id, s: e.slug, n: e.name, m: [], q: [], w4: [0, 0] }; ents.set(e.id, o); }
          o.m.push([qi, m]);
          const cap = FEATURED.test(base(e.name)) ? 120 : 6;
          if (o.q.length < cap) { const s = sents.find((t) => has(t, e.name)); if (s) o.q.push([qi, m, s]); }
        }
      }
      for (const [id, v] of Object.entries(w4)) { const o = ents.get(id); if (o) { o.w4[0] += v[0]; o.w4[1] += v[1]; } }
    }
  }
  const list = [...ents.values()].sort((a, b) => b.m.length - a.m.length);
  const top = Object.entries(cites).sort((a, b) => b[1].n - a[1].n).slice(0, 40).map(([d, v]) => [d, v.n, v.type]);
  fs.writeFileSync(path.join(out, `hm-${lang}.json`), JSON.stringify({ lang, generated: new Date().toISOString(), weeks, models, asked, answered, answers,
    questions: qs.filter((_, i) => got.has(i)).length, qs, ents: list, cites: top }));
  console.log(`${lang}: ${qs.length} questions listed, ${got.size} read, ${answers} answers, ${list.length} names (day left ${dayLeft})`);
}
fs.writeFileSync(path.join(out, '_log.json'), JSON.stringify(log.map(({ path: p, ...r }) => ({ path: p, ...r })), null, 1));
