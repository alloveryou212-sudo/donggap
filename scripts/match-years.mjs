// Step 2 of the weekly job: give every name of this week a birth year from Wikidata, and write data/site.json for the build.
// Rules (from a test on 71 names): only items whose type fits the name's GenRank category count; among those the most-linked wins;
// the Wikipedia title, the label or an alias must equal the name; which date is "birth" depends on the kind (see data/kinds.json).
// Names are asked many at a time through the Wikidata query service: four kinds of question, each for a batch of names.
//   1. which items have a Korean Wikipedia article with exactly this title      2. which items carry exactly this label or alias
//   3. what those items are (type, dates, how many wikis link them)              4. which of those types are a kind of film, person, company…
// Everything found is cached in data/cache/years.json with the Wikidata item it came from. data/overrides.json can set a year by hand, with its source.
// usage: node scripts/match-years.mjs [--max 20000] [--minutes 40] [--retry-none] [--only 200]
import fs from 'node:fs';
import path from 'node:path';
import { UA, sleep } from './lib/http.mjs';
import { ROOT_DIR } from './lib/paths.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MAX = +arg('max', 20000), DEADLINE = Date.now() + +arg('minutes', 40) * 60000, retryNone = process.argv.includes('--retry-none'), ONLY = +arg('only', 0);
const V = 7;      // answers made under older rules (a lower v, or none) are asked again
const CACHE = path.join(ROOT_DIR, 'data/cache'), readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const cfg = readJson(path.join(ROOT_DIR, 'data/kinds.json')), latest = readJson(path.join(CACHE, 'latest.json'));
if (!latest) { console.error('no week in the cache yet: run scripts/fetch-genrank.mjs first'); process.exit(2); }
const week = readJson(path.join(CACHE, 'weeks', `${latest.week_start}.json`)), years = readJson(path.join(CACHE, 'years.json'), {}), classes = readJson(path.join(CACHE, 'wd-classes.json'), {}), sites = readJson(path.join(CACHE, 'entities.json'), {});      // sites: the website GenRank gives for a name, where the fetch step has read it
const overrides = readJson(path.join(ROOT_DIR, 'data/overrides.json'), {});
const ruleOf = (key) => cfg.rules.find((r) => new RegExp(r.match).test(key));

// ---------- this week's names: one record per entity, with every category it ranks in
const ents = new Map();
for (const c of Object.values(week.categories)) {
  const rule = ruleOf(c.key); if (!rule) continue;
  for (const r of c.rankings) { const e = ents.get(r.id) || { id: r.id, slug: r.slug, name: r.name, cats: [] }; e.cats.push({ key: c.key, name: c.name, rank: r.rank, k: rule.k, wd: rule.wd, min: rule.min ?? null }); ents.set(r.id, e); }
}
for (const e of ents.values()) e.cats.sort((a, b) => a.rank - b.rank || a.key.length - b.key.length);
const list = [...ents.values()].sort((a, b) => a.cats[0].rank - b.cats[0].rank);
console.log(`${list.length} names in week ${week.week_start}`);

// A GenRank name may end in a bracket that tells namesakes apart: "러브레터 (1995년 영화)", "캔바 (Canva)", "로마 (Roma, 2018)",
// and may come wrapped in title marks: "〈패왕별희〉", "《그릿 (GRIT)》".
// shown: the name without them.  hintYear: a year inside the bracket.  also: another spelling inside it.
const hangul = (x) => /[가-힣]/.test(x);
const KIND_WORD = /\d{4}|년|영화|소설|드라마|웹툰|웹소설|만화|애니메이션|채널|게임|평전|가수|배우|기업|회사|앱|책|음반|노래|밴드|그룹|프로그램|시리즈|에이전트|서비스|플랫폼|작가|감독|선수|정치인/;
function readName(name) {
  const full = name.trim();
  let t = full.replace(/^[〈《「『“"]\s*(.*?)\s*[〉》」』”"]$/, '$1');
  // a bracket at the end: after a space, or straight after Korean when it holds a spelling in Latin letters ("팀 오브 라이벌스(Team of Rivals)")
  const m = /^(.*\S)\s+\(([^()]*)\)$/.exec(t) || (/^(.*[가-힣])\(([^()]*[A-Za-z]{3}[^()]*)\)$/.exec(t));
  if (!m) return { shown: t, full, also: [], hintYear: null };
  const inside = m[2], y = /(?:^|[^\d])(1[5-9]\d\d|20\d\d)(?:[^\d]|$)/.exec(inside);
  // Korean in the bracket says what kind of thing it is or who made it ("유튜브 채널", "윤태호"); Latin letters are another spelling ("Radical Candor").
  // Short ones are left out: "flex", "BBC" and "Roma" name too many other things.
  const also = inside.split(/[,，]/).map((x) => x.trim()).filter((x) => x && !hangul(x) && !KIND_WORD.test(x) && /[A-Za-z]/.test(x) && (x.replace(/[^A-Za-z]/g, '').length >= 6 || /\S\s+\S/.test(x)));
  return { shown: m[1], full, also, hintYear: y ? +y[1] : null };
}
const norm = (x) => String(x).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');

// ---------- the Wikidata query service
const SPARQL = 'https://query.wikidata.org/sparql';
let wdCalls = 0, wdWait = 0;
async function ask(query, label) {
  for (let i = 0; ; i++) {
    wdCalls++;
    let res;
    try { res = await fetch(SPARQL, { method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(75000) }); }
    catch (e) { if (i >= 3) throw new Error(`${label}: ${e.message}`); await sleep(4000 * (i + 1)); continue; }
    if (res.ok) { const j = await res.json(); await sleep(250); return j.results.bindings; }
    const body = (await res.text().catch(() => '')).slice(0, 300).replace(/\s+/g, ' ');
    if ((res.status === 429 || res.status >= 500) && i < 3) { const s = Math.min(90, Math.max(+res.headers.get('retry-after') || 0, 5 * (i + 1))); wdWait += s; await sleep(s * 1000); continue; }
    throw Object.assign(new Error(`${label}: HTTP ${res.status} ${body}`), { status: res.status });
  }
}
// a question for many values: if the service will not answer the whole batch, ask the halves
async function askBatch(values, make, label, size) {
  const out = [];
  const run = async (part) => {
    try { out.push(...await ask(make(part), label)); }
    catch (e) { if (part.length <= 4) { console.warn(`gave up on ${part.length} values: ${e.message.slice(0, 160)}`); return; } const h = part.length >> 1; await run(part.slice(0, h)); await run(part.slice(h)); }
  };
  for (let i = 0; i < values.length; i += size) await run(values.slice(i, i + size));
  return out;
}
const lit = (s, lang) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\n\r\t]/g, ' ')}"@${lang}`;
const qidOf = (b) => b.value.slice(b.value.lastIndexOf('/') + 1);
const PROPS = [...new Set(Object.values(cfg.profiles).flat().flatMap((p) => p.props))], ROOTS = [...new Set(Object.values(cfg.profiles).flat().flatMap((p) => [...p.roots, ...(p.not || [])]))].sort();

const qTitles = (ts) => `SELECT ?t ?item ?links WHERE { VALUES ?t { ${ts.map((t) => lit(t, 'ko')).join(' ')} } ?a schema:name ?t ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:about ?item . ?item wikibase:sitelinks ?links . }`;
const qLabels = (ls) => `SELECT ?l ?p ?item ?links WHERE { VALUES ?l { ${ls.join(' ')} } VALUES ?p { rdfs:label skos:altLabel } ?item ?p ?l . ?item wikibase:sitelinks ?links . FILTER(?links > 0) }`;
const qFacts = (ids) => `SELECT ?item ?k ?v WHERE { VALUES ?item { ${ids.map((q) => 'wd:' + q).join(' ')} } { ?item wdt:P31 ?v . BIND("C" AS ?k) } UNION { ?item wdt:P856 ?v . BIND("W" AS ?k) } ${PROPS.map((p) => `UNION { ?item p:${p} ?s . ?s a wikibase:BestRank ; psv:${p} ?n . ?n wikibase:timeValue ?t ; wikibase:timePrecision ?pr . BIND(CONCAT(STR(?t), "/", STR(?pr)) AS ?v) BIND("${p}" AS ?k) }`).join(' ')} }`;
const qKinds = (cs) => `SELECT ?c ?r WHERE { VALUES ?c { ${cs.map((q) => 'wd:' + q).join(' ')} } VALUES ?r { ${ROOTS.map((q) => 'wd:' + q).join(' ')} } ?c wdt:P279* ?r . }`;

const facts = new Map();      // qid -> { links, types: Set, dates: { P577: [{ year, md }] } }
if (classes['#roots'] !== ROOTS.join(' ')) { for (const k of Object.keys(classes)) delete classes[k]; classes['#roots'] = ROOTS.join(' '); }      // other roots: every lineage is asked again
const fact = (q) => facts.get(q) || facts.set(q, { links: 0, types: new Set(), dates: {}, sites: new Set() }).get(q);
const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; } };
// Two hosts: the same site (true), another site (false), or no telling (null).
// Only the same host says yes. The same word under another ending says nothing: zendesk.kr is zendesk.com's Korean door,
// but linear.co.jp, linear.com and linear.app are three companies.
const CC = /\.(?:(?:co|or|ne|go|ac|com|net|org)\.)?(?:kr|jp|cn|tw|hk|uk|de|fr|es|it|nl|se|no|fi|dk|ru|br|in|au|ca|us|eu|sg|id|vn|th|mx)$/;
const brandOf = (h) => { const p = h.replace(CC, '').split('.'); return p.length > 1 && !CC.test(h) ? p[p.length - 2] : p[p.length - 1]; };
function siteMatch(a, b) {
  if (a === b || a.endsWith('.' + b) || b.endsWith('.' + a)) return true;
  const ba = brandOf(a), bb = brandOf(b);
  if (ba === bb && ba.length >= 3) return null;
  if (a.split('.').includes(bb) || b.split('.').includes(ba)) return null;      // jtbc.co.kr and jtbc.joins.com
  return false;
}
function birth(f, prof) {
  const per = prof.props.map((p) => ({ p, d: (f.dates[p] || []).find((d) => prof.min == null || d.year >= prof.min) })).filter((x) => x.d); if (!per.length) return null;      // min: no software before computers
  const best = prof.pick === 'earliest' ? per.sort((a, b) => a.d.year - b.d.year)[0] : per[0];
  return { year: best.d.year, md: best.d.md, prop: best.p };
}
const under = (types, roots) => [...types].some((t) => roots.some((r) => t === r || classes[`${t}>${r}`]));
const fits = (types, prof) => under(types, prof.roots) && !(prof.not && under(types, prof.not));      // not: a band is an organisation too, and so is a country

// How sure the name match is.  3: the Korean Wikipedia title is the whole name, bracket and all.  2: the item's label is the name, in the name's own script.
// 1.6: an alias is.  1: only the other spelling in the bracket matched, or a label in the other script. A weak match counts only for the kind's first profile.
const STRONG = 1.5;
const better = (e, q, s) => { if ((e.cand.get(q) || 0) < s) e.cand.set(q, s); };
function plan(e) {
  const n = readName(e.name); e.n = n; e.cand = new Map();
  const spell = [n.shown, ...(n.shown.includes(':') ? [n.shown.replace(/\s*:\s*/g, ' ')] : [])];      // "강철의 연금술사: BROTHERHOOD" is also filed without the colon
  e.titles = new Map(); e.titles.set(n.full, n.full !== n.shown ? 3 : 2); for (const x of spell) if (!e.titles.has(x)) e.titles.set(x, 2);
  e.labels = new Map();      // literal -> is this the name itself (true) or the bracket's other spelling (false)
  for (const x of spell) for (const lang of hangul(x) ? ['ko'] : ['en', 'mul', 'ko']) e.labels.set(lit(x, lang), true);
  for (const x of n.also) for (const lang of hangul(x) ? ['ko'] : ['en', 'mul', 'ko']) if (!e.labels.has(lit(x, lang))) e.labels.set(lit(x, lang), false);
  // is the name also an everyday word? Wikidata labels common nouns in lower case ("linear", "bubble", "front"): one more literal asks
  e.probe = /^[A-Z][a-z]+$/.test(n.shown) ? lit(n.shown.toLowerCase(), 'en') : null; e.common = false;
}
async function learn(chunk) {      // questions 3 and 4 for every candidate of these names
  const want = [...new Set(chunk.flatMap((e) => [...e.cand.keys()]))].filter((q) => !fact(q).asked);
  for (const b of await askBatch(want, qFacts, 'facts', 120)) {
    const f = fact(qidOf(b.item)), k = b.k.value, v = b.v.value;
    if (k === 'C') { f.types.add(v.slice(v.lastIndexOf('/') + 1)); continue; }
    if (k === 'W') { const h = hostOf(v); if (h) f.sites.add(h); continue; }
    const m = /^(-?)(\d+)-(\d\d)-(\d\d)T[^/]*\/(\d+)$/.exec(v); if (!m || +m[5] < 9) continue;      // known to the year or better
    (f.dates[k] = f.dates[k] || []).push({ year: (m[1] ? -1 : 1) * +m[2], md: +m[5] >= 11 ? `${m[3]}-${m[4]}` : null });
  }
  for (const q of want) { const f = fact(q); f.asked = true; for (const p of Object.keys(f.dates)) f.dates[p].sort((a, b) => a.year - b.year || String(a.md).localeCompare(String(b.md))); }
  const types = [...new Set(want.flatMap((q) => [...fact(q).types]))].filter((t) => classes[`${t}>?`] === undefined);
  for (const b of await askBatch(types, qKinds, 'kinds', 60)) classes[`${qidOf(b.c)}>${qidOf(b.r)}`] = true;
  for (const t of types) classes[`${t}>?`] = 1;
}
const HUMAN = 'Q5';
// Many names are shared: Linear is an issue tracker and an old chip maker, Amplitude an analytics tool and a video game.
//   1. Where GenRank gives the name's website and Wikidata the item's official website: the same site settles it for the item;
//      another site settles it against the item, unless the item is very widely linked (sites move) or the name is Korean (a Korean name rarely has a namesake of the same kind).
//   2. For apps the name alone is thin evidence. Three signs say a name is shared: Wikidata has a disambiguation page under it (Parallel, Domo, Stripe),
//      it is an everyday word (Tempo, Front), or it is a short acronym (SSG, PASS). Such a name stands without a site match only on a widely linked item.
//      And "a company of this name" is the weakest match there is: without a site match it stands only for a label (not an alias)
//      on an item known on eight wikis or more, or for a coined name (BambooHR, New Relic) with a single item to it.
const LATIN = /^[\x20-\x7E]+$/, COINED = /[a-z][A-Z]|\d|\S\s+\S/, ACRONYM = /^[A-Z]{2,5}$/, DISAMBIGUATION = 'Q4167410';
function appStands(e, f, strength, company) {
  if (ACRONYM.test(e.n.shown)) return f.links >= (company ? 40 : 20);
  if (e.common || [...e.cand.keys()].some((q) => fact(q).types.has(DISAMBIGUATION))) return f.links >= (company ? 15 : 10);
  if (!company) return true;
  return strength >= 2 && (f.links >= 8 || (COINED.test(e.n.shown) && e.cand.size === 1));
}
function choose(e, extra = {}) {
  const thisYear = new Date().getUTCFullYear(), kinds = [...new Set(e.cats.map((c) => c.wd))];
  const floor = e.cats.every((c) => c.min != null) ? Math.min(...e.cats.map((c) => c.min)) : null;      // a founder listed under business was not born in 619
  const pin = overrides[e.id] || overrides[e.slug];
  if (pin?.skip) { years[e.id] = { name: e.name, none: 'set aside by hand', v: V, at: new Date().toISOString().slice(0, 10) }; return; }
  const known = sites[e.id] && !sites[e.id].missing ? sites[e.id] : null, host = known?.host || null, latin = LATIN.test(e.n.shown);
  let best = null, sawFit = false, namesake = 0; const seen = [];
  for (const [qid, strength] of e.cand) {
    const f = fact(qid); if (!f.types.size || (!f.links && !pin?.qid)) continue;
    seen.push({ qid, links: f.links, types: [...f.types].slice(0, 6), has: Object.keys(f.dates) });
    const weak = strength < STRONG; if (weak && (f.types.has(HUMAN) || kinds.includes('software'))) continue;      // the bracket of a song names its singer; the bracket of an app names its platform
    let same = null; if (host && f.sites.size) { const ms = [...f.sites].map((h) => siteMatch(h, host)); same = ms.includes(true) ? true : ms.includes(null) ? null : false; }
    if (same === false && f.links < 15 && (latin || kinds.includes('software')) && !pin?.qid) { namesake++; continue; }
    const profiles = kinds.flatMap((w) => (cfg.profiles[w] || []).map((p, i) => ({ p, first: i === 0, w })).filter((x) => !weak || x.first));
    for (const { p: prof, first, w } of profiles) {
      if (!fits(f.types, prof)) continue;
      sawFit = true; const b = birth(f, prof); if (!b || b.year > thisYear || (floor != null && b.year < floor)) break;
      if (w === 'software' && same !== true && latin && !pin?.qid && !appStands(e, f, strength, prof.b === '설립')) { namesake++; break; }
      const hint = e.n.hintYear == null ? 0 : Math.abs(b.year - e.n.hintYear) <= 1 ? 50000 : -50000;      // the name itself says which year's namesake it is
      const score = f.links + strength * 10000 + hint + (first ? 4000 : 0) + (same ? 100000 : 0);      // a film named in a film list beats its better known namesake of a fallback kind
      if (!best || score > best.score) best = { score, qid, year: b.year, md: b.md, prop: b.prop, b: prof.b, links: f.links, how: strength, t: [...f.types].slice(0, 4), ...(known ? { w: same === true ? 1 : same === false ? -1 : 0 } : {}) };
      break;
    }
  }
  const { score, ...keep } = best || {};
  const none = !e.cand.size ? 'no item with this name' : best ? null : namesake ? 'a namesake, or no way to tell' : sawFit ? 'item found, no date on it' : 'no item of a fitting kind';
  years[e.id] = { name: e.name, ...(best ? keep : { none, ...(known ? { w: 0 } : {}), ...(seen.length ? { seen: seen.sort((a, b) => b.links - a.links).slice(0, 3) } : {}) }), ...extra, v: V, at: new Date().toISOString().slice(0, 10) };
}
async function matchChunk(chunk) {
  for (const e of chunk) plan(e);
  const byTitle = new Map(), byLabel = new Map(), add = (m, k, e) => (m.get(k) || m.set(k, []).get(k)).push(e);
  const byProbe = new Map();
  for (const e of chunk) { for (const t of e.titles.keys()) add(byTitle, t, e); for (const l of e.labels.keys()) add(byLabel, l, e); if (e.probe) add(byProbe, e.probe, e); }
  // 1. Korean Wikipedia titles
  for (const b of await askBatch([...byTitle.keys()], qTitles, 'titles', 60)) {
    const q = qidOf(b.item); fact(q).links = +b.links.value;
    for (const e of byTitle.get(b.t.value) || []) better(e, q, e.titles.get(b.t.value));
  }
  // 2. labels and aliases
  for (const b of await askBatch([...new Set([...byLabel.keys(), ...byProbe.keys()])], qLabels, 'labels', 50)) {
    const q = qidOf(b.item), key = lit(b.l.value, b.l['xml:lang']), isLabel = b.p.value.endsWith('#label'); fact(q).links = +b.links.value;
    if (isLabel && +b.links.value >= 10) for (const e of byProbe.get(key) || []) e.common = true;
    for (const e of byLabel.get(key) || []) better(e, q, e.labels.get(key) ? (isLabel ? 2 : 1.6) : 1);
  }
  // a common word can be the label of hundreds of items: keep the surest and most linked few for each name
  for (const e of chunk) { const pin = overrides[e.id] || overrides[e.slug]; if (pin?.qid) e.cand = new Map([[pin.qid, 3]]); }      // data/overrides.json can say which item a name is
  for (const e of chunk) if (e.cand.size > 8) e.cand = new Map([...e.cand].sort((a, b) => b[1] - a[1] || fact(b[0]).links - fact(a[0]).links).slice(0, 8));
  await learn(chunk);
  for (const e of chunk) choose(e);
}

// ---------- a second way in, for names nothing was filed under: Wikidata's own search, which forgives spacing and marks
// ("칭기즈칸" finds "칭기즈 칸"). One name at a time, so it runs last and only as long as the run's time allows.
const WD = 'https://www.wikidata.org/w/api.php';
async function search(text, language) {
  wdCalls++;
  const res = await fetch(`${WD}?${new URLSearchParams({ action: 'wbsearchentities', search: text, language, uselang: language, type: 'item', limit: '7', format: 'json' })}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
  if (res.status === 429 || res.status >= 500) { const w = Math.min(60, +res.headers.get('retry-after') || 10); wdWait += w; await sleep(w * 1000); throw new Error('search: HTTP ' + res.status); }
  const j = await res.json(); if (j.error) throw new Error('search: ' + (j.error.code || 'error'));
  await sleep(120);
  return (j.search || []).map((x) => ({ id: x.id, hit: x.match?.text ?? x.label, alias: x.match?.type === 'alias' }));
}
async function searchChunk(chunk) {
  for (const e of chunk) {
    plan(e); const texts = [e.n.shown, ...e.n.also], wanted = new Set(texts.map(norm));
    try { for (const t of texts.slice(0, 2)) for (const lang of hangul(t) ? ['ko'] : ['en', 'ko']) for (const h of await search(t, lang)) if (wanted.has(norm(h.hit))) better(e, h.id, norm(h.hit) === norm(e.n.shown) ? (h.alias ? 1.6 : 2) : 1); }
    catch (err) { e.failed = true; }
  }
  const ok = chunk.filter((e) => !e.failed);
  // the search does not say how many wikis link an item: ask with the facts
  const ids = [...new Set(ok.flatMap((e) => [...e.cand.keys()]))].filter((q) => !fact(q).links);
  for (const b of await askBatch(ids, (qs) => `SELECT ?item ?links WHERE { VALUES ?item { ${qs.map((q) => 'wd:' + q).join(' ')} } ?item wikibase:sitelinks ?links . }`, 'links', 150)) fact(qidOf(b.item)).links = +b.links.value;
  await learn(ok);
  for (const e of ok) choose(e, { searched: 1 });
  return ok.length;
}

// ---------- match what is new, within the budget of this run
const OFFLINE = process.argv.includes('--offline');      // ask nothing: write data/site.json again from what the cache holds
const todo = OFFLINE ? [] : list.filter((e) => { const c = years[e.id]; return !(c && c.name === e.name && c.v === V && !(c.none && retryNone) && !(sites[e.id] && !sites[e.id].missing && c.w === undefined)); }).slice(0, ONLY || MAX);
const save = () => { fs.writeFileSync(path.join(CACHE, 'years.json'), JSON.stringify(years, null, 0)); fs.writeFileSync(path.join(CACHE, 'wd-classes.json'), JSON.stringify(classes)); };
let done = 0; const t0 = Date.now();
for (let i = 0; i < todo.length && Date.now() < DEADLINE; i += 300) {
  const chunk = todo.slice(i, i + 300);
  try { await matchChunk(chunk); done += chunk.length; save(); }
  catch (err) { console.warn(`a batch of ${chunk.length} names could not be matched: ${err.message.slice(0, 200)}`); await sleep(15000); }
  const got = chunk.filter((e) => years[e.id] && !years[e.id].none).length;
  console.log(`asked ${done} of ${todo.length}: ${got} of the last ${chunk.length} got a year (${wdCalls} questions to Wikidata, ${Math.round((Date.now() - t0) / 1000)} s, waited ${wdWait} s when told to)`);
}
save();
// then the slower second way in, best ranked names first
const left = OFFLINE || !process.argv.includes('--search') ? [] : list.filter((e) => { const c = years[e.id]; return c && c.v === V && c.none === 'no item with this name' && !c.searched; }).slice(0, ONLY || MAX);      // it found a year for 8 names of 225 in half an hour: off unless asked for
let searched = 0, found = 0;
for (let i = 0; i < left.length && Date.now() < DEADLINE; i += 40) {
  const chunk = left.slice(i, i + 40);
  try { searched += await searchChunk(chunk); found += chunk.filter((e) => years[e.id] && !years[e.id].none).length; save(); }
  catch (err) { console.warn(`a search batch could not be finished: ${err.message.slice(0, 200)}`); await sleep(15000); }
}
if (left.length) console.log(`searched ${searched} of ${left.length} names that had no item: ${found} got a year (${wdCalls} questions to Wikidata in all, ${Math.round((Date.now() - t0) / 1000)} s)`);
save();

// ---------- for whoever tunes data/kinds.json: what the roots are called, and which kinds of item were turned away most
if (done) try {
  const turned = {}; for (const e of list) { const c = years[e.id]; if (c?.none === 'no item of a fitting kind' && c.seen) for (const t of c.seen[0].types.slice(0, 3)) { const k = `${e.cats[0].wd} ${t}`; turned[k] = (turned[k] || 0) + 1; } }
  const top = Object.entries(turned).sort((a, b) => b[1] - a[1]).slice(0, 60), ids = [...new Set([...ROOTS, ...top.map(([k]) => k.split(' ')[1])])], name = {};
  for (const b of await askBatch(ids, (qs) => `SELECT ?i ?l WHERE { VALUES ?i { ${qs.map((q) => 'wd:' + q).join(' ')} } ?i rdfs:label ?l . FILTER(LANG(?l) = "en") }`, 'names of kinds', 200)) name[qidOf(b.i)] = b.l.value;
  console.log('roots: ' + ROOTS.map((q) => `${q} ${name[q] || '?'}`).join(' | '));
  console.log('turned away most: ' + top.map(([k, n]) => { const [w, q] = k.split(' '); return `${w}: ${q} ${name[q] || '?'} x${n}`; }).join(' | '));
} catch (err) { console.warn('the names of the kinds could not be read: ' + err.message.slice(0, 120)); }

// ---------- which names the fetch step should read the website of: things that have websites and share their names, the dated and best ranked first
{
  const WEBBY = new Set(['software', 'org', 'channel', 'product', 'esports']);
  const need = list.filter((e) => !sites[e.id] && e.cats.some((c) => WEBBY.has(c.wd)) && years[e.id] && (years[e.id].year != null || years[e.id].seen))
    .sort((a, b) => (years[b.id].year != null) - (years[a.id].year != null) || a.cats[0].rank - b.cats[0].rank).map((e) => e.id);
  fs.writeFileSync(path.join(CACHE, 'need-details.json'), JSON.stringify(need));
  console.log(`${Object.keys(sites).length} names have their GenRank website read; ${need.length} more would help`);
}

// ---------- data/site.json: what the build reads
const start = week.week_start, jan1 = new Date(Date.UTC(+start.slice(0, 4), 0, 1)), doy = Math.round((Date.parse(start + 'T00:00:00Z') - jan1) / 86400000);
const label = /^(\d{4})-W?(\d{1,2})$/.exec(String(week.meta?.week || week.meta?.week_label || ''));   // GenRank counts weeks from Sunday; if the API names the week, that name is used
const wk = label ? { y: +label[1], w: +label[2], start } : { y: +start.slice(0, 4), w: Math.floor((doy + jan1.getUTCDay()) / 7) + 1, start };
const names = [], undated = [], why = {};
for (const e of list) {
  const top = e.cats[0], o = overrides[e.id] || overrides[e.slug], y = years[e.id], n = readName(e.name);
  const base = { n: n.shown, ...(n.shown !== e.name ? { full: e.name } : {}), r: top.rank, k: top.k, cat: top.name, catKey: top.key, slug: e.slug };
  if (o?.year != null) names.push({ ...base, y: o.year, b: o.b || '태어난 해', srcUrl: o.source || null, src: o.source ? '직접 확인' : undefined });
  else if (y && !y.none && y.year != null) names.push({ ...base, y: y.year, b: y.b, qid: y.qid, ...(y.md ? { d: y.md } : {}) });
  else { const w = y?.none || 'not tried yet'; why[w] = (why[w] || 0) + 1; undated.push({ n: e.name, cat: top.name, r: top.rank, why: w }); }
}
// GenRank can list one thing under two names ("Padlet" and "패들렛", "SAP" and "SAP (ERP 소프트웨어)"): they found the same Wikidata item,
// and the tree holds it once, under the better ranked name. Two different things that share a shown name keep their brackets ("전지적 독자 시점 (웹툰)").
let merged = 0;
{
  const byItem = new Map(); for (const x of names) if (x.qid) { const a = byItem.get(x.qid); if (!a || x.r < a.r || (x.r === a.r && hangul(x.n) && !hangul(a.n))) byItem.set(x.qid, x); }
  for (let i = names.length - 1; i >= 0; i--) if (names[i].qid && byItem.get(names[i].qid) !== names[i]) { names.splice(i, 1); merged++; }
  const byShown = new Map(); for (const x of names) (byShown.get(`${x.y} ${x.n}`) || byShown.set(`${x.y} ${x.n}`, []).get(`${x.y} ${x.n}`)).push(x);
  for (const g of byShown.values()) if (g.length > 1) for (const x of g) if (x.full) { x.n = x.full; delete x.full; }
}
const pending = list.filter((e) => !years[e.id]).length;
fs.writeFileSync(path.join(ROOT_DIR, 'data/site.json'), JSON.stringify({ generated_at: new Date().toISOString(), week: wk, bark: new Date(Date.now() + 9 * 3600000).getUTCFullYear(), categories_read: Object.keys(week.categories).length, categories_complete: !!week.complete, undated_count: undated.length, pending, names, undated: undated.slice(0, 300) }));
console.log(`site.json: ${names.length} names with a year${merged ? ` (${merged} more were the same thing under another name)` : ''}, ${undated.length} without (${Object.entries(why).map(([k, v]) => `${k}: ${v}`).join('; ') || 'none'}); ${done} asked in this run with ${wdCalls} questions to Wikidata`);
