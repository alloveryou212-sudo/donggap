// Step 2 of the weekly job: give every name of this week a birth year from Wikidata, and write data/site.json for the build.
// Rules (from a test on 71 names): only items whose type fits the name's GenRank category count; among those the most-linked wins;
// the label or an alias must equal the name; which date is "birth" depends on the kind (see data/kinds.json).
// Everything found is cached in data/cache/years.json with the Wikidata item it came from. data/overrides.json can set a year by hand, with its source.
// usage: node scripts/match-years.mjs [--max 2500] [--minutes 45] [--retry-none]
import fs from 'node:fs';
import path from 'node:path';
import { getJson, sleep } from './lib/http.mjs';
import { ROOT_DIR } from './lib/paths.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MAX = +arg('max', 2500), DEADLINE = Date.now() + +arg('minutes', 45) * 60000, retryNone = process.argv.includes('--retry-none');
const CACHE = path.join(ROOT_DIR, 'data/cache'), readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const cfg = readJson(path.join(ROOT_DIR, 'data/kinds.json')), latest = readJson(path.join(CACHE, 'latest.json'));
if (!latest) { console.error('no week in the cache yet: run scripts/fetch-genrank.mjs first'); process.exit(2); }
const week = readJson(path.join(CACHE, 'weeks', `${latest.week_start}.json`)), years = readJson(path.join(CACHE, 'years.json'), {}), classes = readJson(path.join(CACHE, 'wd-classes.json'), {});
const details = readJson(path.join(CACHE, 'entities.json'), {}), overrides = readJson(path.join(ROOT_DIR, 'data/overrides.json'), {});
const ruleOf = (key) => cfg.rules.find((r) => new RegExp(r.match).test(key));

// ---------- this week's names: one record per entity, with every category it ranks in
const ents = new Map();
for (const c of Object.values(week.categories)) {
  const rule = ruleOf(c.key); if (!rule) continue;
  for (const r of c.rankings) { const e = ents.get(r.id) || { id: r.id, slug: r.slug, name: r.name, cats: [] }; e.cats.push({ key: c.key, name: c.name, rank: r.rank, k: rule.k, wd: rule.wd }); ents.set(r.id, e); }
}
for (const e of ents.values()) e.cats.sort((a, b) => a.rank - b.rank || a.key.length - b.key.length);
const list = [...ents.values()].sort((a, b) => a.cats[0].rank - b.cats[0].rank);
console.log(`${list.length} names in week ${week.week_start}`);

// ---------- Wikidata
const WD = 'https://www.wikidata.org/w/api.php', SPARQL = 'https://query.wikidata.org/sparql';
const norm = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
let wdCalls = 0;
const wd = async (params) => { wdCalls++; const r = await getJson(`${WD}?${new URLSearchParams({ format: 'json', maxlag: '5', ...params })}`, { label: 'wikidata ' + params.action }); await sleep(120); return r.json; };
async function search(text, language) { const j = await wd({ action: 'wbsearchentities', search: text, language, uselang: language, type: 'item', limit: '8' }); return (j.search || []).map((s) => ({ id: s.id, hit: s.match?.text ?? s.label })); }
async function entities(ids) { const out = {}; for (let i = 0; i < ids.length; i += 45) { const j = await wd({ action: 'wbgetentities', ids: ids.slice(i, i + 45).join('|'), props: 'claims|sitelinks' }); Object.assign(out, j.entities || {}); } return out; }
// is type T the root R or a subclass of it? asked once per pair, then remembered
async function fitsRoots(types, roots) {
  const ask = []; for (const t of types) for (const r of roots) { if (t === r) return true; if (classes[`${t}>${r}`] === undefined) ask.push([t, r]); }
  for (const [t, r] of ask) { wdCalls++; try { const j = (await getJson(`${SPARQL}?${new URLSearchParams({ format: 'json', query: `ASK{wd:${t} wdt:P279* wd:${r}}` })}`, { label: 'wikidata subclass' })).json; classes[`${t}>${r}`] = !!j.boolean; } catch { classes[`${t}>${r}`] = false; } await sleep(250); }
  return types.some((t) => roots.some((r) => classes[`${t}>${r}`]));
}
const ids = (ent, p) => (ent.claims?.[p] || []).map((c) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
function dates(ent, p) {      // [{ year, md }] for values known to the year or better
  const out = [];
  for (const c of ent.claims?.[p] || []) { if (c.rank === 'deprecated') continue; const v = c.mainsnak?.datavalue?.value; if (!v?.time || v.precision < 9) continue; const m = /^([+-])(\d+)-(\d\d)-(\d\d)/.exec(v.time); if (!m) continue; out.push({ year: (m[1] === '-' ? -1 : 1) * +m[2], md: v.precision >= 11 ? `${m[3]}-${m[4]}` : null }); }
  return out.sort((a, b) => a.year - b.year || String(a.md).localeCompare(String(b.md)));
}
function birth(ent, prof) {
  const per = prof.props.map((p) => ({ p, d: dates(ent, p)[0] })).filter((x) => x.d); if (!per.length) return null;
  const best = prof.pick === 'earliest' ? per.sort((a, b) => a.d.year - b.d.year)[0] : per[0];
  return { year: best.d.year, md: best.d.md, prop: best.p };
}
async function match(e) {
  const d = details[e.id], names = [...new Set([e.name, ...(d?.aliases || [])])].slice(0, 5), wanted = new Set(names.map(norm));
  const cand = new Map();
  for (const n of names) for (const lang of /[가-힣]/.test(n) ? ['ko', 'en'] : ['en', 'ko']) for (const s of await search(n, lang)) if (wanted.has(norm(s.hit)) && !cand.has(s.id)) cand.set(s.id, s);
  if (!cand.size) return { none: 'no item with this name' };
  const ent = await entities([...cand.keys()]), thisYear = new Date().getUTCFullYear();
  const profiles = [...new Set(e.cats.map((c) => c.wd))].flatMap((w) => cfg.profiles[w] || []);
  let best = null, sawFit = false;
  for (const [qid, x] of Object.entries(ent)) {
    if (x.missing !== undefined) continue;
    const types = ids(x, 'P31'), links = Object.keys(x.sitelinks || {}).length; if (!types.length || !links) continue;
    for (const prof of profiles) {
      if (!(await fitsRoots(types, prof.roots))) continue;
      sawFit = true; const b = birth(x, prof); if (!b || b.year > thisYear) break;
      const site = (x.claims?.P856 || []).map((c) => c.mainsnak?.datavalue?.value).filter(Boolean).some((u) => d?.website && String(u).includes(String(d.website).replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')));
      const score = links + (site ? 1000 : 0);
      if (!best || score > best.score) best = { score, qid, year: b.year, md: b.md, prop: b.prop, b: prof.b, links };
      break;
    }
  }
  if (best) { const { score, ...keep } = best; return keep; }
  return { none: sawFit ? 'item found, no date on it' : 'no item of a fitting kind' };
}

// ---------- match what is new, within the budget of this run
let done = 0, need = [];
for (const e of list) {
  const c = years[e.id], stale = c && c.none && (retryNone || (details[e.id] && !c.withDetails));
  if (c && c.name === e.name && !stale) continue;
  if (done >= MAX || Date.now() > DEADLINE) break;
  try { years[e.id] = { name: e.name, ...(await match(e)), withDetails: !!details[e.id] || undefined, at: new Date().toISOString().slice(0, 10) }; }
  catch (err) { console.warn(`could not match ${e.name}: ${err.message}`); await sleep(5000); continue; }
  if (years[e.id].none && !details[e.id]) need.push(e.id);
  if (++done % 50 === 0) { fs.writeFileSync(path.join(CACHE, 'years.json'), JSON.stringify(years, null, 0)); fs.writeFileSync(path.join(CACHE, 'wd-classes.json'), JSON.stringify(classes)); console.log(`matched ${done} (${wdCalls} Wikidata calls)`); }
}
fs.writeFileSync(path.join(CACHE, 'years.json'), JSON.stringify(years, null, 0)); fs.writeFileSync(path.join(CACHE, 'wd-classes.json'), JSON.stringify(classes));
// names without an item get their aliases and website from GenRank on the next run (best ranked first), then one more try
const prev = readJson(path.join(CACHE, 'need-details.json'), []);
fs.writeFileSync(path.join(CACHE, 'need-details.json'), JSON.stringify([...new Set([...list.filter((e) => years[e.id]?.none && !details[e.id]).map((e) => e.id)])].slice(0, 2000)));

// ---------- data/site.json: what the build reads
const start = week.week_start, jan1 = new Date(Date.UTC(+start.slice(0, 4), 0, 1)), doy = Math.round((Date.parse(start + 'T00:00:00Z') - jan1) / 86400000);
const label = /^(\d{4})-W?(\d{1,2})$/.exec(String(week.meta?.week || week.meta?.week_label || ''));   // GenRank counts weeks from Sunday; if the API names the week, that name is used
const wk = label ? { y: +label[1], w: +label[2], start } : { y: +start.slice(0, 4), w: Math.floor((doy + jan1.getUTCDay()) / 7) + 1, start };
const names = [], undated = [];
for (const e of list) {
  const top = e.cats[0], o = overrides[e.id] || overrides[e.slug], y = years[e.id];
  if (o?.year != null) names.push({ n: e.name, y: o.year, r: top.rank, k: top.k, cat: top.name, catKey: top.key, b: o.b || '태어난 해', slug: e.slug, srcUrl: o.source || null, src: o.source ? '직접 확인' : undefined });
  else if (y && !y.none && y.year != null) names.push({ n: e.name, y: y.year, r: top.rank, k: top.k, cat: top.name, catKey: top.key, b: y.b, slug: e.slug, qid: y.qid, ...(y.md ? { d: y.md } : {}) });
  else undated.push({ n: e.name, cat: top.name, r: top.rank, why: y?.none || 'not tried yet' });
}
const pending = list.filter((e) => !years[e.id]).length;
fs.writeFileSync(path.join(ROOT_DIR, 'data/site.json'), JSON.stringify({ generated_at: new Date().toISOString(), week: wk, bark: new Date(Date.now() + 9 * 3600000).getUTCFullYear(), categories_read: Object.keys(week.categories).length, undated_count: undated.length, pending, names, undated: undated.slice(0, 300) }));
console.log(`site.json: ${names.length} names with a year, ${undated.length} without (${pending} not tried yet); ${done} matched in this run with ${wdCalls} Wikidata calls`);
