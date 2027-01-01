// How often each name was called this week: for every answer the six AIs gave to GenRank's Korean questions on music and entertainment,
// which names it named. Kept as counts only (name, GenRank's own address of it, answers, AIs); no answer text is written anywhere.
// GET /api/v2/categories/{key}/questions, GET /api/v2/questions/results. The key comes from the environment (GENRANK_API_KEY, a repository
// secret), goes only into the Authorization header and is never printed. One question costs one call of the day's allowance, so nothing is
// asked again while the week in the file is the week the site is built from.
// usage: node scripts/star/answers.mjs [data/answers-week.json]
import fs from 'node:fs';
import { getJson, sleep } from '../lib/http.mjs';
const OUT = process.argv[2] || 'data/answers-week.json', API = 'https://www.genrank.com/api/v2', KEY = process.env.GENRANK_API_KEY, FLOOR = 150;
const week = JSON.parse(fs.readFileSync('data/site.json', 'utf8')).week.start, had = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
if (had && had.week === week) { console.log(`the counts are of this week already (${week})`); process.exit(0); }
if (!KEY) { console.log('GENRANK_API_KEY is not set: the counts stay as they are'); process.exit(0); }
let gap = 2300, last = 0, left = Infinity;
async function call(p, params, cost = 1) {
  if (left - cost < FLOOR) throw new Error(`the day's allowance is nearly used (${left} left)`);
  const wait = gap - (Date.now() - last); if (wait > 0) await sleep(wait);
  const res = await getJson(`${API}${p}?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${KEY}` }, label: p }); last = Date.now();
  const h = (k) => res.headers.get(k); if (h('x-quota-remaining') != null) left = +h('x-quota-remaining'); const lim = +h('x-ratelimit-limit'); if (lim > 0) gap = Math.ceil(60000 / lim) + 250; return res.json;
}
try {
  const qs = new Set(), models = new Set(), names = new Map(), weeks = {}; let n = 0, nq = 0;
  for (const cat of ['content-music', 'people-entertainment']) for (const q of (await call(`/categories/${cat}/questions`, { language: 'ko', limit: '200' })).questions || []) if (q.status !== 'retired') qs.add(q.slug);
  const all = [...qs];
  for (let i = 0; i < all.length; i += 50) for (const x of (await call('/questions/results', { language: 'ko', slugs: all.slice(i, i + 50).join(',') }, Math.min(50, all.length - i))).results || []) {
    nq++; weeks[x.week_start] = (weeks[x.week_start] || 0) + 1;
    for (const r of x.responses || []) { if (r.status !== 'ok') continue; n++; models.add(r.model_id); const seen = new Set(); for (const e of r.entities || []) { if (seen.has(e.id)) continue; seen.add(e.id); const o = names.get(e.id) || names.set(e.id, [e.name, e.slug, 0, new Set()]).get(e.id); o[2]++; o[3].add(r.model_id); } }
  }
  const of = Object.entries(weeks).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (n < 300 || of !== week) throw new Error(`the answers are of ${of}, ${n} in all: not used`);
  fs.writeFileSync(OUT, JSON.stringify({ week: of, n, nq, ais: models.size, e: [...names.values()].map((o) => [o[0], o[1], o[2], o[3].size]) })); console.log(`${n} answers to ${nq} questions, ${names.size} names, week ${of}`);
} catch (e) { console.log(`::notice::the week's counts were not read (${e.message}); the page goes on with those of ${had ? had.week : 'no week'}, and says so`); }
