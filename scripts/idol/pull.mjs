// 한류 on the tree: who stands on which ring, and the day each was born.
// Run in Actions (this needs the network). It reads the week that is already in data/site.json, makes no call to GenRank,
// and asks Wikidata, in small questions:
//   1. which genre item the names of GenRank's K-Pop category share (that item is K-pop; nothing is taken from memory),
//   2. who the members of those groups, and of every group with that genre, are,
//   3. which citizenship most of those members share (the country) and which occupations the week's own Korean names carry,
//   4. every person of that country with one of those occupations and a page on the Korean Wikipedia,
//   5. for each person: the birth date statements (rank and precision), a date of death if there is one, the Korean and English names.
// A person is kept only when Wikidata gives one birth date to the day; the rest are counted by reason in the report.
// Nothing but name, birth date, occupation and group is read. usage: node scripts/idol/pull.mjs [out-dir]
import fs from 'node:fs';
import path from 'node:path';
import { UA, sleep } from '../lib/http.mjs';
const OUT = process.argv[2] || 'out/idol'; fs.mkdirSync(OUT, { recursive: true });
const S = JSON.parse(fs.readFileSync('data/site.json', 'utf8'));
const SPARQL = 'https://query.wikidata.org/sparql';
let calls = 0; const trouble = [];
async function ask(query, label) {
  for (let i = 0; ; i++) {
    calls++; let res;
    try { res = await fetch(SPARQL, { method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(70000) }); }
    catch (e) { if (i >= 2) throw new Error(`${label}: ${e.message}`); await sleep(3000 * (i + 1)); continue; }
    if (res.ok) { const j = await res.json(); await sleep(300); return j.results.bindings; }
    const body = (await res.text().catch(() => '')).slice(0, 160).replace(/\s+/g, ' ');
    if (res.status === 429 && i < 3) { await sleep(1000 * Math.min(60, Math.max(+res.headers.get('retry-after') || 0, 5 * (i + 1)))); continue; }
    throw new Error(`${label}: HTTP ${res.status} ${body}`);      // a 500 here is the service's own time limit: asking again would only wait again
  }
}
// a question for many values: if the service will not answer the whole batch, ask the halves
async function askMany(values, make, label, size) {
  const out = [];
  const run = async (part) => {
    try { out.push(...await ask(make(part), label)); }
    catch (e) { if (part.length <= 5) { trouble.push(`${label}: gave up on ${part.length} values (${e.message.slice(0, 100)})`); return; } const h = part.length >> 1; await run(part.slice(0, h)); await run(part.slice(h)); }
  };
  for (let i = 0; i < values.length; i += size) await run(values.slice(i, i + size));
  return out;
}
const safe = async (fn, label) => { try { return await fn(); } catch (e) { trouble.push(`${label}: ${e.message.slice(0, 160)}`); return []; } };
const q = (b, k) => (b[k] ? b[k].value.replace('http://www.wikidata.org/entity/', '') : null), v = (b, k) => (b[k] ? b[k].value : null);
const vals = (ids) => ids.map((x) => 'wd:' + x).join(' ');
const top = (map, n = 8) => [...map.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, n);
const tally = (map, id, label) => { const e = map.get(id) || { n: 0, label }; e.n++; if (!e.label && label) e.label = label; map.set(id, e); };

const kpop = S.names.filter((n) => n.catKey === 'content-music-kpop' && n.qid);
// the stars GenRank itself names this week, in every category that holds stars: all of music, entertainment, athletes, creators.
// Politicians, religious leaders, business people, scholars, health and teaching names, historical figures and the arts category are left where they are.
const STAR = /^(content-music|people-entertainment$|people-sports$|people-creators$)/;
const weekGroups = S.names.filter((n) => n.qid && STAR.test(n.catKey) && n.b !== '출생'), weekPeople = S.names.filter((n) => n.qid && STAR.test(n.catKey) && n.b === '출생'), kpopSet = new Set(kpop.map((n) => n.qid));
const report = { made: new Date().toISOString(), week: S.week, kpopCategory: kpop.length };
const save = (out) => { report.calls = calls; report.trouble = trouble; fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(out)); fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1)); };

// 1. the genre the K-Pop category shares
const gCount = new Map();
for (const b of await askMany(kpop.map((n) => n.qid), (part) => `SELECT ?x ?g ?gl WHERE { VALUES ?x { ${vals(part)} } ?x wdt:P136 ?g . OPTIONAL { ?g rdfs:label ?gl FILTER(lang(?gl) = "en") } }`, 'genres', 50)) tally(gCount, q(b, 'g'), v(b, 'gl'));
report.genres = top(gCount).map(([g, e]) => [g, e.label, e.n]);
const KPOP = report.genres.length ? report.genres[0][0] : null;

// 2. members: of the week's groups, and of every group with the genre
const memberOf = new Map();      // person -> [{ q: group, f: former }]
const addMem = (p, g, f) => { const a = memberOf.get(p) || []; const e = a.find((x) => x.q === g); if (e) e.f = e.f && f; else a.push({ q: g, f }); memberOf.set(p, a); };
for (const b of await askMany(weekGroups.map((n) => n.qid), (part) => `SELECT ?g ?m ?end WHERE { VALUES ?g { ${vals(part)} } ?m p:P463 ?st . ?st ps:P463 ?g . OPTIONAL { ?st pq:P582 ?end } }`, 'members of the week\'s groups', 40)) addMem(q(b, 'm'), q(b, 'g'), v(b, 'end') ? 1 : 0);
for (const b of await askMany(weekGroups.map((n) => n.qid), (part) => `SELECT ?g ?m WHERE { VALUES ?g { ${vals(part)} } ?g wdt:P527 ?m . }`, 'parts of the week\'s groups', 40)) addMem(q(b, 'm'), q(b, 'g'), 0);
const weekMembers = new Set(memberOf.keys()), kpopMembers = new Set([...memberOf.entries()].filter(([, a]) => a.some((x) => kpopSet.has(x.q))).map(([m]) => m));
if (KPOP) for (const b of await safe(() => ask(`SELECT ?g ?m ?end WHERE { ?g wdt:P136 wd:${KPOP} . ?m p:P463 ?st . ?st ps:P463 ?g . OPTIONAL { ?st pq:P582 ?end } }`, 'members of every group with the genre'), 'members of every group with the genre')) addMem(q(b, 'm'), q(b, 'g'), v(b, 'end') ? 1 : 0);
report.memberships = memberOf.size; report.weekMembers = weekMembers.size;
// the names of the groups
const groupIds = [...new Set([...memberOf.values()].flat().map((x) => x.q))], gName = new Map();
for (const b of await askMany(groupIds, (part) => `SELECT ?g ?ko ?en ?mul WHERE { VALUES ?g { ${vals(part)} } OPTIONAL { ?g rdfs:label ?ko FILTER(lang(?ko) = "ko") } OPTIONAL { ?g rdfs:label ?en FILTER(lang(?en) = "en") } OPTIONAL { ?g rdfs:label ?mul FILTER(lang(?mul) = "mul") } }`, 'group names', 120)) gName.set(q(b, 'g'), { ko: v(b, 'ko'), en: v(b, 'en') || v(b, 'mul') });

// 3. the country and the occupations, from the week's own names
const seed = [...new Set([...kpopMembers, ...S.names.filter((n) => n.qid && n.b === '출생' && (n.catKey === 'people-entertainment' || n.catKey === 'content-music-kpop' || n.catKey === 'content-music-trot' || n.catKey === 'content-music-ballad')).map((n) => n.qid)])];
const cCount = new Map(), oCount = new Map();
for (const b of await askMany(seed, (part) => `SELECT ?m ?c ?cl WHERE { VALUES ?m { ${vals(part)} } ?m wdt:P27 ?c . OPTIONAL { ?c rdfs:label ?cl FILTER(lang(?cl) = "en") } }`, 'citizenship of the seed', 150)) if (kpopMembers.has(q(b, 'm'))) tally(cCount, q(b, 'c'), v(b, 'cl'));
for (const b of await askMany(seed, (part) => `SELECT ?m ?o ?ol WHERE { VALUES ?m { ${vals(part)} } ?m wdt:P106 ?o . OPTIONAL { ?o rdfs:label ?ol FILTER(lang(?ol) = "en") } }`, 'occupations of the seed', 150)) tally(oCount, q(b, 'o'), v(b, 'ol'));
report.citizenships = top(cCount, 6).map(([c, e]) => [c, e.label, e.n]);
const KR = report.citizenships.length ? report.citizenships[0][0] : null; report.country = KR ? report.citizenships[0].slice(0, 2) : null;
const TRADE = /\b(actor|actress|singer|idol|rapper|comedian|model|television presenter|television personality|entertainer|dancer|announcer|host)\b/i, NOT = /porn|adult|erotic|nude|glamour|gravure|voice|opera|classical|folk|jazz|choir|session|disc jockey|radio|child/i;
const occs = [...oCount.entries()].filter(([, e]) => e.label && TRADE.test(e.label) && !NOT.test(e.label)).sort((a, b) => b[1].n - a[1].n);
report.occupations = occs.map(([o, e]) => [o, e.label, e.n]);
report.occupationsNotUsed = [...oCount.entries()].filter(([o]) => !occs.some((x) => x[0] === o)).sort((a, b) => b[1].n - a[1].n).slice(0, 40).map(([o, e]) => [o, e.label, e.n]);

// 4. the people: that country, one of those occupations, a page on the Korean Wikipedia
const occOf = new Map(), counted = {};
if (KR) for (const [occ, e] of occs) {
  const rows = await safe(() => ask(`SELECT DISTINCT ?p WHERE { ?p wdt:P106 wd:${occ} ; wdt:P27 wd:${KR} . ?kw schema:about ?p ; schema:isPartOf <https://ko.wikipedia.org/> . }`, 'people: ' + e.label), 'people: ' + e.label);
  const all = await safe(() => ask(`SELECT (COUNT(DISTINCT ?p) AS ?n) WHERE { ?p wdt:P106 wd:${occ} ; wdt:P27 wd:${KR} . }`, 'count: ' + e.label), 'count: ' + e.label);
  counted[e.label] = { onWikidata: all.length ? +v(all[0], 'n') : null, withKoreanPage: rows.length };
  for (const b of rows) { const id = q(b, 'p'); (occOf.get(id) || occOf.set(id, new Set()).get(id)).add(e.label); }
}
report.counted = counted;
const everyone = [...new Set([...occOf.keys(), ...memberOf.keys(), ...weekPeople.map((n) => n.qid)])]; report.candidates = everyone.length; report.weekGroups = weekGroups.length; report.weekPeople = weekPeople.length;
save({ note: 'partial: candidates only' });

// 5. each person's dates and names
const rowsOf = new Map();
const det = await askMany(everyone, (part) => `SELECT ?p ?dob ?prec ?rk ?dod ?human WHERE { VALUES ?p { ${vals(part)} } BIND(EXISTS { ?p wdt:P31 wd:Q5 } AS ?human) OPTIONAL { ?p p:P569 ?st . ?st psv:P569 ?dv ; wikibase:rank ?rk . ?dv wikibase:timeValue ?dob ; wikibase:timePrecision ?prec . } OPTIONAL { ?p wdt:P570 ?dod } }`, 'dates', 150);
for (const b of det) { const id = q(b, 'p'); (rowsOf.get(id) || rowsOf.set(id, []).get(id)).push(b); }
const nameOf = new Map();
// (a name that is written the same in every language with Latin letters may be kept once, under "mul": it stands in for the English name)
for (const b of await askMany(everyone, (part) => `SELECT ?p ?ko ?en ?mul WHERE { VALUES ?p { ${vals(part)} } OPTIONAL { ?p rdfs:label ?ko FILTER(lang(?ko) = "ko") } OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en) = "en") } OPTIONAL { ?p rdfs:label ?mul FILTER(lang(?mul) = "mul") } }`, 'names', 150)) nameOf.set(q(b, 'p'), { ko: v(b, 'ko'), en: v(b, 'en') || v(b, 'mul') });

// the name people know: the title of the Korean Wikipedia page, without what stands in brackets (RM, not the name on his papers)
const strip = (t) => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim(), titleOf = new Map();
for (const b of await askMany([...everyone, ...groupIds], (part) => `SELECT ?p ?t WHERE { VALUES ?p { ${vals(part)} } ?a schema:about ?p ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?t . }`, 'titles of the Korean pages', 200)) titleOf.set(q(b, 'p'), strip(v(b, 't')));
for (const [g, e] of gName) if (titleOf.get(g)) e.ko = titleOf.get(g);
const onTree = new Map(S.names.filter((n) => n.qid).map((n) => [n.qid, n]));
const stars = [], left = { notAPerson: 0, noDate: 0, notToTheDay: 0, datesDisagree: 0, noName: 0, notAnswered: 0 }, leftWeek = [];
for (const id of everyone) {
  const rows = rowsOf.get(id), nm = nameOf.get(id) || {}, wk = weekMembers.has(id), drop = (why) => { left[why]++; if (wk) leftWeek.push([nm.ko || nm.en || id, why]); };
  if (!rows) { drop('notAnswered'); continue; }
  if (rows.some((b) => v(b, 'human') === 'false')) { drop('notAPerson'); continue; }
  const good = rows.filter((b) => v(b, 'dob') && !/DeprecatedRank/.test(v(b, 'rk') || '')), pref = good.filter((b) => /PreferredRank/.test(v(b, 'rk') || '')), use = pref.length ? pref : good;
  const day = new Set(use.filter((b) => +v(b, 'prec') >= 11).map((b) => v(b, 'dob').slice(0, 10)));
  if (!use.length) { drop('noDate'); continue; } if (day.size === 0) { drop('notToTheDay'); continue; } if (day.size > 1) { drop('datesDisagree'); continue; }
  const name = titleOf.get(id) || nm.ko || nm.en; if (!name) { drop('noName'); continue; }
  const d = [...day][0], t = onTree.get(id), g = (memberOf.get(id) || []).map((x) => { const gn = gName.get(x.q) || {}, on = onTree.get(x.q); return [gn.ko || gn.en || x.q, x.f, gn.en && gn.en !== gn.ko ? gn.en : 0, on ? 1 : 0, x.q]; });
  stars.push({ q: id, n: name, ...(nm.en && nm.en !== name ? { en: nm.en } : {}), y: +d.slice(0, 4), d: d.slice(5), ...(occOf.has(id) ? { o: [...occOf.get(id)] } : {}), ...(g.length ? { g } : {}), ...(rows.some((b) => v(b, 'dod')) ? { x: 1 } : {}), ...(t ? { a: { r: t.r, cat: t.cat, catKey: t.catKey, i: t.i, slug: t.slug, n: t.n } } : {}) });
}
stars.sort((a, b) => a.y - b.y || a.d.localeCompare(b.d) || a.n.localeCompare(b.n, 'ko'));
const groups = weekGroups.map((n) => ({ n: n.n, ko: gName.get(n.qid)?.ko || null, en: gName.get(n.qid)?.en || null, q: n.qid, y: n.y, d: n.d || null, b: n.b, r: n.r, cat: n.cat, catKey: n.catKey, i: n.i, slug: n.slug }));
report.stars = stars.length; report.alive = stars.filter((s) => !s.x).length; report.onGenRank = stars.filter((s) => s.a).length; report.inAGroupOnGenRank = stars.filter((s) => (s.g || []).some((x) => x[3] && !x[1])).length; report.left = left; report.leftWeek = leftWeek;
report.byDecade = {}; for (const s of stars) { const k = Math.floor(s.y / 10) * 10; report.byDecade[k] = (report.byDecade[k] || 0) + 1; }
const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(5, 10);
report.todayKST = [kst, stars.filter((s) => s.d === kst && !s.x).map((s) => `${s.n} ${s.y}${s.a ? ' *' : ''}`).slice(0, 80)];
report.perGroup = groups.map((g) => [g.n, stars.filter((s) => (s.g || []).some((x) => x[0] === (gName.get(g.q)?.ko || gName.get(g.q)?.en) && !x[1])).length]);
// by GenRank category: how many people it names, how many stand on the tree with a birth date, how many were left out
const keptQ = new Set(stars.map((s) => s.q)); report.byCategory = {};
for (const n of weekPeople) { const e = report.byCategory[n.cat] || (report.byCategory[n.cat] = { people: 0, kept: 0, passedAway: 0 }); e.people++; const st = keptQ.has(n.qid) && stars.find((s) => s.q === n.qid); if (st) { e.kept++; if (st.x) e.passedAway++; } }
report.weekPeopleNoItem = S.names.filter((n) => !n.qid && STAR.test(n.catKey) && n.b === '출생').length;
const md = (s) => s.d, alive = stars.filter((s) => !s.x), daysAll = new Set(alive.map(md)), daysCalled = new Set(alive.filter((s) => s.a || (s.g || []).some((x) => x[3] && !x[1])).map(md));
report.days = { withABirthday: daysAll.size, withACalledBirthday: daysCalled.size, of: 366 };
save({ made: report.made, week: S.week, source: 'Wikidata', genre: report.genres[0] || null, country: report.country, occupations: report.occupations, counted, left, groups, stars });
console.log(JSON.stringify({ ...report, perGroup: undefined, occupationsNotUsed: undefined }).slice(0, 4000));
