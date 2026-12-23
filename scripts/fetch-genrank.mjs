// Step 1 of the weekly job: read this week's rankings from the GenRank API (v2) into data/cache/.
// Kept: for each category this site reads, the names and their ranks for the newest week. Nothing else of the index is stored.
// The key comes from the environment (GENRANK_API_KEY, a repository secret). It is never written anywhere.
// API paths used:  GET /runs  ·  GET /categories  ·  GET /categories/{key}/rankings  ·  GET /entities/{id} (only for names that could not be dated)
// usage: node scripts/fetch-genrank.mjs [--force] [--details 300]
import fs from 'node:fs';
import path from 'node:path';
import { getJson, sleep } from './lib/http.mjs';
import { ROOT_DIR } from './lib/paths.mjs';

const API = 'https://www.genrank.com/api/v2', KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY is not set. Add it as a repository secret; see README.'); process.exit(2); }
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data/kinds.json'), 'utf8')), LANG = cfg.language || 'ko';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, force = process.argv.includes('--force');
const CACHE = path.join(ROOT_DIR, 'data/cache'); fs.mkdirSync(path.join(CACHE, 'weeks'), { recursive: true });
const readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);

let calls = 0, dayLeft = Infinity, lastCall = 0, gap = 6500, perMinute = null, told = false;      // 6.5 s apart until the API says how many calls a minute this key may make
async function api(pathname, params = {}) {
  const wait = gap - (Date.now() - lastCall); if (wait > 0) await sleep(wait);
  if (dayLeft <= 2) throw Object.assign(new Error('daily quota nearly used up; the rest waits for the next run'), { quota: true });
  const url = `${API}${pathname}?${new URLSearchParams(params)}`;
  let res;
  try { res = await getJson(url, { headers: { Authorization: `Bearer ${KEY}` }, label: pathname }); }
  catch (e) { lastCall = Date.now(); if (e.status === 429) { e.quota = true; console.warn(`the API says wait (429): ${String(e.body || '').slice(0, 160)}`); } throw e; }
  lastCall = Date.now(); calls++;
  const q = res.headers.get('x-quota-remaining'); if (q != null) dayLeft = +q;
  const lim = +res.headers.get('x-ratelimit-limit'); if (lim > 0) { perMinute = lim; gap = Math.ceil(60000 / lim) + 200; }
  if (!told) { told = true; console.log('limits the API reports:', [...res.headers].filter(([k]) => /^x-(ratelimit|quota)/i.test(k)).map(([k, v]) => `${k}=${v}`).join(', ') || 'none in the headers'); }
  if (res.headers.get('x-genrank-stale')) console.warn(`stale answer for ${pathname} (measured ${res.headers.get('x-genrank-stale')})`);
  return res.json;
}

// The matcher asks for the website of names that share their name with other things (data/cache/need-details.json):
// GET /entities/{id}, and of the answer only the website's host and the type are kept. A budget keeps the month's allowance for the rankings.
const hostOf = (u) => { if (!u) return null; try { return new URL(/^[a-z]+:\/\//i.test(u) ? u : 'https://' + u).hostname.toLowerCase().replace(/^www\./, '') || null; } catch { return null; } };
async function details() {
  const file = path.join(CACHE, 'entities.json'), want = readJson(path.join(CACHE, 'need-details.json'), []), ents = readJson(file, {});
  const budget = Math.min(+arg('details', 0), Number.isFinite(dayLeft) ? Math.max(0, dayLeft - 60) : 0); let n = 0, shown = false, described = 0;
  const save = () => fs.writeFileSync(file, JSON.stringify(ents));
  for (const id of want) {
    if (ents[id] || n >= budget) continue;
    try {
      const r = await api(`/entities/${encodeURIComponent(id)}`, { language: LANG }), e = r.entity || r;
      if (!shown) { shown = true; console.log('fields of an entity answer:', Object.keys(e).join(', ')); }
      if (described < 3 && e.description) { described++; console.log(`how GenRank describes a name (${e.name || id}): ${String(e.description).replace(/\s+/g, ' ').slice(0, 400)}`); }      // do the descriptions state a launch year? three are enough to see
      ents[id] = { host: hostOf(e.website || e.site?.host || e.site?.url || e.url), type: e.type || null, at: new Date().toISOString().slice(0, 10) }; n++;
    } catch (e) { if (e.quota) break; ents[id] = { missing: true, at: new Date().toISOString().slice(0, 10) }; }
    if (n && n % 50 === 0) save();
  }
  if (n) save();
  console.log(`${n} entity answers read for their website (${Object.values(ents).filter((x) => x.host).length} hosts known, ${want.filter((id) => !ents[id]).length} still wanted)`);
}

// 1. which week is the newest finished one
let runs;
try { runs = await api('/runs', { language: LANG }); }
catch (e) { if (e.quota && fs.existsSync(path.join(CACHE, 'latest.json'))) { console.log('the API allowance is used up for now: nothing new was read, the cache stays as it is'); process.exit(0); } throw e; }
const done = (runs.runs || []).filter((r) => r.status === 'completed').sort((a, b) => (a.week_start < b.week_start ? 1 : -1))[0];
if (!done) { console.log('no completed run yet'); process.exit(0); }
const weekFile = path.join(CACHE, 'weeks', `${done.week_start}.json`), week = readJson(weekFile, { week_start: done.week_start, run_id: done.id, fetched: {}, categories: {} });
console.log(`newest completed week: ${done.week_start}`);
if (week.complete && !force) { console.log('that week is already whole in the cache: one call made, no ranking to read'); try { await details(); } catch (e) { if (!e.quota) throw e; console.warn(e.message); } process.exit(0); }

// 2. the categories this site reads
let cats;
try { cats = await api('/categories', { language: LANG, limit: 1000 }); }
catch (e) { if (e.quota) { console.log('the API allowance is used up for now: the rest of this week waits for the next run'); process.exit(0); } throw e; }
const all = cats.categories || cats.items || cats.data || [];
const wanted = all.filter((c) => (cfg.include || ['.']).some((re) => new RegExp(re).test(c.key)) && cfg.rules.some((r) => new RegExp(r.match).test(c.key)));
console.log(`${all.length} categories, ${wanted.length} read by this site`);

// 3. rankings, one call per category; what is already in the cache for this week is kept
try {
  for (const c of wanted) {
    if (week.fetched[c.key] && !force) continue;
    try {
      const r = await api(`/categories/${encodeURIComponent(c.key)}/rankings`, { language: LANG, week: done.week_start, limit: cfg.top || 50 });
      if (!week.meta && r.meta) week.meta = r.meta;
      week.categories[c.key] = { key: c.key, name: c.name_ko || c.name_en || c.key, level: c.level, total: r.total, rankings: (r.rankings || []).map(({ id, slug, name, rank }) => ({ id, slug, name, rank })) };      // only what the pages show: no scores, no history
      week.fetched[c.key] = new Date().toISOString();
    } catch (e) { if (e.quota) throw e; if (e.status === 404) { week.fetched[c.key] = 'not measured'; continue; } console.warn(`skipped ${c.key}: ${e.message}`); }
    if (calls % 20 === 0) fs.writeFileSync(weekFile, JSON.stringify(week));
  }
  await details();
} catch (e) { if (!e.quota) throw e; console.warn(e.message); }
week.complete = wanted.every((c) => week.fetched[c.key]);
fs.writeFileSync(weekFile, JSON.stringify(week));
// the cache holds one week: once the new week is whole, earlier weeks go
if (week.complete) for (const f of fs.readdirSync(path.join(CACHE, 'weeks'))) if (f !== path.basename(weekFile)) fs.rmSync(path.join(CACHE, 'weeks', f));
// the site is built from the newest whole week; a week still being read (it takes more than one night) takes over only when it is whole, or when there is no whole week yet
const before = readJson(path.join(CACHE, 'latest.json'), null);
if (week.complete || !before || !before.complete || before.week_start === done.week_start) fs.writeFileSync(path.join(CACHE, 'latest.json'), JSON.stringify({ week_start: done.week_start, complete: week.complete, categories: Object.keys(week.categories).length, at: new Date().toISOString() }, null, 1));
console.log(`${calls} API calls; ${Object.keys(week.categories).length} of ${wanted.length} categories in the cache (${wanted.filter((c) => !week.fetched[c.key]).length} still to read); calls a minute allowed: ${perMinute ?? 'not said'}; daily quota left: ${dayLeft}`);
