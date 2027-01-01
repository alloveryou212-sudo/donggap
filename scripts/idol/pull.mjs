// Idols on the tree: who stands on which ring.
// Run in Actions (this needs the network). It reads the week that is already in data/site.json, makes no call to GenRank,
// and asks Wikidata three things about the K-pop names AI recommended this week:
//   1. which genre item the names of GenRank's K-Pop category share (that item is K-pop; nothing is taken from memory),
//   2. which other music names of the week carry that genre,
//   3. who the members of each group are and the day each was born.
// A birth date is kept only when Wikidata gives it to the day and gives one date; a member whose date is missing, vague or
// disputed is left out and counted in the report. Former members (a membership with an end date) are kept apart.
// usage: node scripts/idol/pull.mjs [out-dir]
import fs from 'node:fs';
import path from 'node:path';
import { UA, sleep } from '../lib/http.mjs';
const OUT = process.argv[2] || 'out/idol'; fs.mkdirSync(OUT, { recursive: true });
const S = JSON.parse(fs.readFileSync('data/site.json', 'utf8'));
const SPARQL = 'https://query.wikidata.org/sparql';
let calls = 0;
async function ask(query, label) {
  for (let i = 0; ; i++) {
    calls++; let res;
    try { res = await fetch(SPARQL, { method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(75000) }); }
    catch (e) { if (i >= 3) throw new Error(`${label}: ${e.message}`); await sleep(4000 * (i + 1)); continue; }
    if (res.ok) { const j = await res.json(); await sleep(400); return j.results.bindings; }
    const body = (await res.text().catch(() => '')).slice(0, 300).replace(/\s+/g, ' ');
    if ((res.status === 429 || res.status >= 500) && i < 3) { await sleep(1000 * Math.min(90, Math.max(+res.headers.get('retry-after') || 0, 5 * (i + 1)))); continue; }
    throw new Error(`${label}: HTTP ${res.status} ${body}`);
  }
}
const chunks = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const q = (b, k) => (b[k] ? b[k].value.replace('http://www.wikidata.org/entity/', '') : null), v = (b, k) => (b[k] ? b[k].value : null);
const vals = (ids) => ids.map((x) => 'wd:' + x).join(' ');

const kpop = S.names.filter((n) => n.catKey === 'content-music-kpop' && n.qid);
const music = S.names.filter((n) => (n.k === '음악' || n.catKey === 'people-entertainment') && n.qid);
const report = { made: new Date().toISOString(), week: S.week, kpopCategory: kpop.length, musicNames: music.length };

// 1. the genre the K-Pop category shares
const genreRows = []; for (const part of chunks(kpop.map((n) => n.qid), 60)) genreRows.push(...await ask(`SELECT ?x ?g ?gl WHERE { VALUES ?x { ${vals(part)} } ?x wdt:P136 ?g . OPTIONAL { ?g rdfs:label ?gl FILTER(lang(?gl) = "en") } }`, 'genres'));
const gCount = new Map(); for (const b of genreRows) { const g = q(b, 'g'); const e = gCount.get(g) || { n: 0, label: v(b, 'gl') }; e.n++; gCount.set(g, e); }
const genres = [...gCount.entries()].sort((a, b) => b[1].n - a[1].n); report.genres = genres.slice(0, 8).map(([g, e]) => [g, e.label, e.n]);
const KPOP = genres.length ? genres[0][0] : null; report.kpopGenre = KPOP ? [KPOP, genres[0][1].label] : null;

// 2. other music names of the week with that genre (directly)
const extra = new Set();
if (KPOP) for (const part of chunks(music.map((n) => n.qid), 150)) for (const b of await ask(`SELECT DISTINCT ?x WHERE { VALUES ?x { ${vals(part)} } ?x wdt:P136 wd:${KPOP} . }`, 'others with the genre')) extra.add(q(b, 'x'));
const byQ = new Map(S.names.filter((n) => n.qid).map((n) => [n.qid, n]));
const roster = new Map(); for (const n of kpop) roster.set(n.qid, n); for (const x of extra) if (!roster.has(x) && byQ.has(x)) roster.set(x, byQ.get(x));
report.roster = roster.size; report.addedByGenre = [...extra].filter((x) => !kpop.some((n) => n.qid === x)).map((x) => byQ.get(x)?.n);

// 3. what each roster item is, and the members of the groups
const ids = [...roster.keys()];
const kindRows = []; for (const part of chunks(ids, 80)) kindRows.push(...await ask(`SELECT ?x ?human WHERE { VALUES ?x { ${vals(part)} } BIND(EXISTS { ?x wdt:P31 wd:Q5 } AS ?human) }`, 'human or group'));
const human = new Set(kindRows.filter((b) => v(b, 'human') === 'true').map((b) => q(b, 'x')));
const groups = ids.filter((x) => !human.has(x)), solos = ids.filter((x) => human.has(x));
const memRows = [];
for (const part of chunks(groups, 25)) memRows.push(...await ask(`SELECT ?g ?m ?ko ?en ?dob ?prec ?end ?kowiki WHERE {
  VALUES ?g { ${vals(part)} }
  { ?m p:P463 ?st . ?st ps:P463 ?g . OPTIONAL { ?st pq:P582 ?end } } UNION { ?g wdt:P527 ?m }
  ?m wdt:P31 wd:Q5 .
  OPTIONAL { ?m p:P569 ?ds . ?ds psv:P569 ?dv . ?dv wikibase:timeValue ?dob ; wikibase:timePrecision ?prec . FILTER NOT EXISTS { ?ds wikibase:rank wikibase:DeprecatedRank } }
  OPTIONAL { ?m rdfs:label ?ko FILTER(lang(?ko) = "ko") }
  OPTIONAL { ?m rdfs:label ?en FILTER(lang(?en) = "en") }
  OPTIONAL { ?kowiki schema:about ?m ; schema:isPartOf <https://ko.wikipedia.org/> }
}`, 'members'));
// the soloists of the category: the groups they belong to (so a soloist who is also a member is one person), and their own date checked the same way
const soloRows = [];
for (const part of chunks(solos, 60)) soloRows.push(...await ask(`SELECT ?m ?ko ?en ?dob ?prec ?g ?end WHERE {
  VALUES ?m { ${vals(part)} }
  OPTIONAL { ?m p:P569 ?ds . ?ds psv:P569 ?dv . ?dv wikibase:timeValue ?dob ; wikibase:timePrecision ?prec . FILTER NOT EXISTS { ?ds wikibase:rank wikibase:DeprecatedRank } }
  OPTIONAL { ?m rdfs:label ?ko FILTER(lang(?ko) = "ko") }
  OPTIONAL { ?m rdfs:label ?en FILTER(lang(?en) = "en") }
  OPTIONAL { ?m p:P463 ?st . ?st ps:P463 ?g . OPTIONAL { ?st pq:P582 ?end } }
}`, 'soloists'));

// one person, one date: to the day, and the same on every statement
function person(rows) {
  const ko = rows.map((b) => v(b, 'ko')).find(Boolean), en = rows.map((b) => v(b, 'en')).find(Boolean);
  const dates = new Set(), vague = new Set();
  for (const b of rows) { const d = v(b, 'dob'), p = +v(b, 'prec'); if (!d) continue; if (p >= 11) dates.add(d.slice(0, 10)); else vague.add(d.slice(0, 4)); }
  let why = null, y = null, md = null;
  if (dates.size === 1) { const d = [...dates][0]; y = +d.slice(0, 4); md = d.slice(5); }
  else if (dates.size > 1) why = 'its dates disagree: ' + [...dates].join(', ');
  else if (vague.size) why = 'only the year is given';
  else why = 'no birth date';
  return { ko, en, y, md, why };
}
const people = new Map();      // qid -> { n, en, y, d, groups: [[gqid, former]] }
const dropped = [];
const byGM = new Map(); for (const b of memRows) { const k = q(b, 'g') + ' ' + q(b, 'm'); (byGM.get(k) || byGM.set(k, []).get(k)).push(b); }
for (const [k, rows] of byGM) {
  const [g, m] = k.split(' '), p = person(rows), former = rows.some((b) => v(b, 'end')), gname = roster.get(g)?.n;
  if (p.why) { dropped.push({ n: p.ko || p.en || m, q: m, of: gname, why: p.why }); continue; }
  const e = people.get(m) || { n: p.ko || p.en, en: p.en, q: m, y: p.y, d: p.md, groups: [] };
  e.groups.push([g, former ? 1 : 0]); if (rows.some((b) => v(b, 'kowiki'))) e.w = 1; people.set(m, e);
}
const bySolo = new Map(); for (const b of soloRows) { const m = q(b, 'm'); (bySolo.get(m) || bySolo.set(m, []).get(m)).push(b); }
for (const [m, rows] of bySolo) {
  const p = person(rows), own = roster.get(m);
  if (p.why) { dropped.push({ n: own?.n || p.ko || p.en, q: m, of: null, why: p.why }); continue; }
  const e = people.get(m) || { n: p.ko || p.en, en: p.en, q: m, y: p.y, d: p.md, groups: [] };
  e.solo = { r: own.r, n: own.n, i: own.i, slug: own.slug };
  for (const b of rows) { const g = q(b, 'g'); if (g && !e.groups.some((x) => x[0] === g)) e.groups.push([g, v(b, 'end') ? 1 : 0, roster.has(g) ? 0 : 1]); }      // third mark: a group that is not on this week's list
  people.set(m, e);
}
const out = {
  made: report.made, week: S.week, source: 'Wikidata', genre: report.kpopGenre,
  groups: groups.map((g) => { const n = roster.get(g); return { n: n.n, q: g, y: n.y, d: n.d || null, b: n.b, r: n.r, cat: n.cat, catKey: n.catKey, i: n.i, slug: n.slug }; }).sort((a, b) => a.r - b.r),
  people: [...people.values()].map((p) => ({ ...p, groups: p.groups.filter((x) => !x[2]) })).sort((a, b) => a.y - b.y || a.d.localeCompare(b.d)),
  dropped,
};
report.groups = out.groups.length; report.people = out.people.length; report.dropped = dropped.length; report.calls = calls;
report.perGroup = out.groups.map((g) => [g.n, out.people.filter((p) => p.groups.some((x) => x[0] === g.q && !x[1])).length, out.people.filter((p) => p.groups.some((x) => x[0] === g.q && x[1])).length, dropped.filter((d) => d.of === g.n).length]);
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(out));
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report).slice(0, 3000));
