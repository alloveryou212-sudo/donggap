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
// two sides can speak of a membership: the person's item and the group's. If either says it has ended, it has ended.
const addMem = (p, g, f) => { const a = memberOf.get(p) || []; const e = a.find((x) => x.q === g); if (e) e.f = e.f || f; else a.push({ q: g, f }); memberOf.set(p, a); };
for (const b of await askMany(weekGroups.map((n) => n.qid), (part) => `SELECT ?g ?m ?end WHERE { VALUES ?g { ${vals(part)} } ?m p:P463 ?st . ?st ps:P463 ?g . OPTIONAL { ?st pq:P582 ?end } }`, 'members of the week\'s groups', 40)) addMem(q(b, 'm'), q(b, 'g'), v(b, 'end') ? 1 : 0);
for (const b of await askMany(weekGroups.map((n) => n.qid), (part) => `SELECT ?g ?m ?end WHERE { VALUES ?g { ${vals(part)} } ?g p:P527 ?st . ?st ps:P527 ?m ; wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank) OPTIONAL { ?st pq:P582 ?end } }`, 'parts of the week\'s groups', 40)) addMem(q(b, 'm'), q(b, 'g'), v(b, 'end') ? 1 : 0);
const weekMembers = new Set(memberOf.keys()), kpopMembers = new Set([...memberOf.entries()].filter(([, a]) => a.some((x) => kpopSet.has(x.q))).map(([m]) => m));
if (KPOP) for (const b of await safe(() => ask(`SELECT ?g ?m ?end WHERE { ?g wdt:P136 wd:${KPOP} . ?m p:P463 ?st . ?st ps:P463 ?g . OPTIONAL { ?st pq:P582 ?end } }`, 'members of every group with the genre'), 'members of every group with the genre')) addMem(q(b, 'm'), q(b, 'g'), v(b, 'end') ? 1 : 0);
report.memberships = memberOf.size; report.weekMembers = weekMembers.size;
// the names of the groups
const groupIds = [...new Set([...memberOf.values()].flat().map((x) => x.q))], gName = new Map();
for (const b of await askMany(groupIds, (part) => `SELECT ?g ?ko ?en ?mul WHERE { VALUES ?g { ${vals(part)} } OPTIONAL { ?g rdfs:label ?ko FILTER(lang(?ko) = "ko") } OPTIONAL { ?g rdfs:label ?en FILTER(lang(?en) = "en") } OPTIONAL { ?g rdfs:label ?mul FILTER(lang(?mul) = "mul") } }`, 'group names', 120)) gName.set(q(b, 'g'), { ko: v(b, 'ko'), en: v(b, 'en') || v(b, 'mul') });

// who is in the group now: the Korean Wikipedia page of the group keeps two lists in its box, the members and the former members, and its
// readers keep them up to date. Where the page has the list, it decides; Wikidata is used for the groups without one.
const WIKI = 'https://ko.wikipedia.org/w/api.php';
async function wiki(params, label) {
  for (let i = 0; ; i++) {
    calls++; let res; try { res = await fetch(WIKI + '?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', ...params }), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(40000) }); } catch (e) { if (i >= 2) { trouble.push(`${label}: ${e.message}`); return null; } await sleep(3000 * (i + 1)); continue; }
    if (res.ok) { const j = await res.json(); if (!j.error) { await sleep(400); return j.query || {}; } if (i >= 2) { trouble.push(`${label}: ${j.error.code}`); return null; } } else if (i >= 2) { trouble.push(`${label}: HTTP ${res.status}`); return null; }
    await sleep(1000 * Math.min(60, Math.max(+res.headers.get('retry-after') || 0, 5 * (i + 1))));
  }
}
const through = (r) => { const m = new Map(); for (const x of [...(r.normalized || []), ...(r.redirects || [])]) m.set(x.from, x.to); return (t) => { let n = t, i = 0; while (m.has(n) && i++ < 5) n = m.get(n); return n; }; };
function boxField(text, re) {
  const m = re.exec(text); if (!m) return null; let i = m.index + m[0].length, sq = 0, cu = 0; const from = i;
  for (; i < text.length; i++) { const two = text.substr(i, 2); if (two === '[[') { sq++; i++; } else if (two === ']]') { sq--; i++; } else if (two === '{{') { cu++; i++; } else if (two === '}}') { if (cu === 0) break; cu--; i++; } else if (text[i] === '|' && sq === 0 && cu === 0) break; }
  return text.slice(from, i).replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '');
}
const linksIn = (t) => [...(t || '').matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g)].map((m) => m[1].trim().replace(/_/g, ' ')).filter((x) => !/^(파일|File|분류|Category|그림):/i.test(x));
const itemsIn = (t) => (t || '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\{\{[^{}|]*\|?/g, '\n').replace(/\}\}/g, '\n').split(/<br[^>]*>|\n|,|\||·|、/).map((x) => x.replace(/<[^>]+>/g, '').replace(/^[*#:\s]+/, '').replace(/['\s]+$/g, '').trim()).filter((x) => x && !/^\(.*\)$/.test(x) && x.length < 30);
const pageOf = new Map(); for (const b of await askMany(groupIds, (part) => `SELECT ?g ?t WHERE { VALUES ?g { ${vals(part)} } ?a schema:about ?g ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?t . }`, 'pages of the groups', 200)) pageOf.set(v(b, 't'), q(b, 'g'));
const box = new Map(), linked = new Set(), titles = [...pageOf.keys()];
for (let i = 0; i < titles.length; i += 40) {
  const part = titles.slice(i, i + 40), r = await wiki({ prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: part.join('|') }, 'boxes of the groups'); if (!r) continue;
  const to = through(r), pages = new Map((r.pages || []).map((p) => [p.title, p]));
  for (const t of part) { const p = pages.get(to(t)), text = p && p.revisions && p.revisions[0].slots.main.content; if (!text) continue; const now = boxField(text, /\|\s*(?:현재\s*)?(?:구성원|멤버)\s*=/), was = boxField(text, /\|\s*(?:이전|예전|전|과거|옛)\s*(?:구성원|멤버)\s*=/); if (!now || !linksIn(now).length) continue; const e = { now: linksIn(now), was: linksIn(was), total: itemsIn(now).length, plain: itemsIn(now.replace(/\[\[[^\]]*\]\]/g, '')) }; box.set(pageOf.get(t), e); for (const x of [...e.now, ...e.was]) linked.add(x); }
}
const itemOf = new Map(), lt = [...linked];
for (let i = 0; i < lt.length; i += 50) { const part = lt.slice(i, i + 50), r = await wiki({ prop: 'pageprops', ppprop: 'wikibase_item', titles: part.join('|') }, 'items of the members'); if (!r) continue; const to = through(r), pages = new Map((r.pages || []).map((p) => [p.title, p])); for (const t of part) { const p = pages.get(to(t)); if (p && p.pageprops && p.pageprops.wikibase_item) itemOf.set(t, p.pageprops.wikibase_item); } }
const changed = [], totals = new Map();
for (const [g, e] of box) {
  const now = new Set(e.now.map((x) => itemOf.get(x)).filter(Boolean)), was = new Set(e.was.map((x) => itemOf.get(x)).filter((x) => x && !now.has(x))); if (now.size < 1) continue; totals.set(g, Math.max(e.total, now.size));
  for (const [p, a] of memberOf) { const x = a.find((y) => y.q === g); if (!x) continue; const f = now.has(p) ? 0 : x.f ? 1 : e.plain.length && !was.has(p) ? 2 : 1; if (x.f !== f) { if (f !== 2) changed.push([gName.get(g)?.ko || g, p, f ? 'not in the list of members now' : 'in the list of members now']); x.f = f; } now.delete(p); }
  for (const p of now) { addMem(p, g, 0); changed.push([gName.get(g)?.ko || g, p, 'added from the list']); } for (const p of was) if (!(memberOf.get(p) || []).some((y) => y.q === g)) addMem(p, g, 1);
}
report.groupBoxes = { groups: groupIds.length, withAPage: pageOf.size, withAList: box.size, changed: changed.length, examples: changed.slice(0, 60) };

// other names a group goes by (에스파 for aespa), for the search
const alias = {}; for (const b of await askMany(groupIds, (part) => `SELECT ?g ?a WHERE { VALUES ?g { ${vals(part)} } { ?g skos:altLabel ?a } UNION { ?g rdfs:label ?a } FILTER(lang(?a) IN ("ko", "en", "ja")) }`, 'other names of the groups', 100)) { const g = q(b, 'g'), a = v(b, 'a').replace(/\|/g, ' '); if (!alias[g]) alias[g] = []; if (!alias[g].includes(a)) alias[g].push(a); }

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

// people whose item names a criminal conviction are not put among birthdays to be celebrated; only how many there are is kept
const convicted = new Set(); for (const b of await askMany(everyone, (part) => `SELECT DISTINCT ?p WHERE { VALUES ?p { ${vals(part)} } ?p p:P1399 ?st . ?st wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank) }`, 'convictions', 300)) convicted.add(q(b, 'p'));
// the name people know: the title of the Korean Wikipedia page, without what stands in brackets (RM, not the name on his papers)
const strip = (t) => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim(), titleOf = new Map();
for (const b of await askMany([...everyone, ...groupIds], (part) => `SELECT ?p ?t WHERE { VALUES ?p { ${vals(part)} } ?a schema:about ?p ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?t . }`, 'titles of the Korean pages', 200)) titleOf.set(q(b, 'p'), strip(v(b, 't')));
for (const [g, e] of gName) if (titleOf.get(g)) e.ko = titleOf.get(g);
for (const [p, a] of memberOf) for (const x of a) if (x.f === 2) { const names = [titleOf.get(p), nameOf.get(p)?.ko, nameOf.get(p)?.en].filter(Boolean).map((t) => t.replace(/\s/g, '').toLowerCase()); x.f = box.get(x.q).plain.some((i) => { const k = i.replace(/\(.*$/, '').replace(/\s/g, '').toLowerCase(); return k.length > 1 && names.some((n) => n === k || n.endsWith(k)); }) ? 0 : 1; if (x.f) changed.push([gName.get(x.q)?.ko || x.q, p, 'not in the list of members now']); }
const onTree = new Map(S.names.filter((n) => n.qid).map((n) => [n.qid, n]));
const stars = [], left = { notAPerson: 0, noDate: 0, notToTheDay: 0, datesDisagree: 0, noName: 0, convicted: 0, notAnswered: 0 }, leftWeek = [];
for (const id of everyone) {
  const rows = rowsOf.get(id), nm = nameOf.get(id) || {}, wk = weekMembers.has(id), drop = (why) => { left[why]++; if (wk) leftWeek.push([nm.ko || nm.en || id, why]); };
  if (!rows) { drop('notAnswered'); continue; }
  if (convicted.has(id)) { left.convicted++; continue; }
  if (rows.some((b) => v(b, 'human') === 'false')) { drop('notAPerson'); continue; }
  const good = rows.filter((b) => v(b, 'dob') && !/DeprecatedRank/.test(v(b, 'rk') || '')), pref = good.filter((b) => /PreferredRank/.test(v(b, 'rk') || '')), use = pref.length ? pref : good;
  const day = new Set(use.filter((b) => +v(b, 'prec') >= 11).map((b) => v(b, 'dob').slice(0, 10)));
  if (!use.length) { drop('noDate'); continue; } if (day.size === 0) { drop('notToTheDay'); continue; } if (day.size > 1) { drop('datesDisagree'); continue; }
  const name = titleOf.get(id) || nm.ko || nm.en; if (!name) { drop('noName'); continue; }
  const d = [...day][0], t = onTree.get(id), g = (memberOf.get(id) || []).map((x) => { const gn = gName.get(x.q) || {}, on = onTree.get(x.q); return [gn.ko || gn.en || x.q, x.f, gn.en && gn.en !== gn.ko ? gn.en : 0, on ? 1 : 0, x.q]; });
  stars.push({ q: id, n: name, ...(nm.en && nm.en !== name ? { en: nm.en } : {}), y: +d.slice(0, 4), d: d.slice(5), ...(occOf.has(id) ? { o: [...occOf.get(id)] } : {}), ...(g.length ? { g } : {}), ...(rows.some((b) => v(b, 'dod')) ? { x: 1 } : {}), ...(t ? { a: { r: t.r, cat: t.cat, catKey: t.catKey, i: t.i, slug: t.slug, n: t.n } } : {}) });
}
stars.sort((a, b) => a.y - b.y || a.d.localeCompare(b.d) || a.n.localeCompare(b.n, 'ko'));
const groups = weekGroups.map((n) => ({ t: totals.get(n.qid) || null, n: n.n, ko: gName.get(n.qid)?.ko || null, en: gName.get(n.qid)?.en || null, q: n.qid, y: n.y, d: n.d || null, b: n.b, r: n.r, cat: n.cat, catKey: n.catKey, i: n.i, slug: n.slug }));
report.stars = stars.length; report.alive = stars.filter((s) => !s.x).length; report.onGenRank = stars.filter((s) => s.a).length; report.inAGroupOnGenRank = stars.filter((s) => (s.g || []).some((x) => x[3] && !x[1])).length; report.left = left; report.leftWeek = leftWeek;
report.byDecade = {}; for (const s of stars) { const k = Math.floor(s.y / 10) * 10; report.byDecade[k] = (report.byDecade[k] || 0) + 1; }
const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(5, 10);
report.todayKST = [kst, stars.filter((s) => s.d === kst && !s.x).map((s) => `${s.n} ${s.y}${s.a ? ' *' : ''}`).slice(0, 80)];
report.perGroup = groups.map((g) => [g.n, g.t, stars.filter((s) => (s.g || []).some((x) => x[4] === g.q && !x[1])).map((s) => s.n).join(' ')]);
// by GenRank category: how many people it names, how many stand on the tree with a birth date, how many were left out
const keptQ = new Set(stars.map((s) => s.q)); report.byCategory = {};
for (const n of weekPeople) { const e = report.byCategory[n.cat] || (report.byCategory[n.cat] = { people: 0, kept: 0, passedAway: 0 }); e.people++; const st = keptQ.has(n.qid) && stars.find((s) => s.q === n.qid); if (st) { e.kept++; if (st.x) e.passedAway++; } }
report.weekPeopleNoItem = S.names.filter((n) => !n.qid && STAR.test(n.catKey) && n.b === '출생').length;
const md = (s) => s.d, alive = stars.filter((s) => !s.x), daysAll = new Set(alive.map(md)), daysCalled = new Set(alive.filter((s) => s.a || (s.g || []).some((x) => x[3] && !x[1])).map(md));
report.days = { withABirthday: daysAll.size, withACalledBirthday: daysCalled.size, of: 366 };
save({ made: report.made, week: S.week, source: 'Wikidata', genre: report.genres[0] || null, country: report.country, occupations: report.occupations, counted, left, groups, totals: Object.fromEntries(totals), alias, stars });
console.log(JSON.stringify({ ...report, perGroup: undefined, occupationsNotUsed: undefined }).slice(0, 4000));
