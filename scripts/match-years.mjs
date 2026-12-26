// Step 2 of the weekly job: give every name of this week a birth year, and write data/site.json for the build.
// The year comes from Wikidata; where the item has no date, from the infobox of its Wikipedia article; where neither knows, from data/curated.json (looked up by hand, with its source).
// Rules (from a test on 71 names, then on the whole week): only items whose type fits the name's GenRank category count; among those the most-linked wins;
// the Wikipedia title (or a redirect to it), the label or an alias must equal the name; which date is "birth" depends on the kind (see data/kinds.json).
// Names are asked many at a time:
//   1. Wikipedia (ko, and en for names in Latin letters): which article has exactly this title, or is reached from it by a redirect
//   2. Wikidata: which items carry exactly this label or alias
//   3. Wikidata: what those items are (type, dates, official website, how many wikis link them, their articles)
//   4. Wikidata: which of those types are a kind of film, person, company…
//   5. Wikipedia: for names still without an item, its own search; for items without a date, the article's infobox
// Everything found is cached in data/cache/years.json (the answer for each name) and data/cache/wiki.json (what Wikipedia said).
// People are checked harder than anything else, because their names are shared most: what Wikidata says a person does must fit the list (and the bracket of the name),
// and the birth year on the item is held against the infobox of the person's article; where the two differ, the name stands without a year until someone looks.
// usage: node scripts/match-years.mjs [--max 20000] [--minutes 40] [--retry-none] [--only 200] [--offline] [--dump-cands] [--replay] [--allow-small]
//   --offline: ask nothing, write data/site.json again from the cache.  --dump-cands: also keep every candidate in out/cands.json.  --replay: choose again from that file with today's rules, asking nothing.
import fs from 'node:fs';
import path from 'node:path';
import { UA, sleep } from './lib/http.mjs';
import { ROOT_DIR } from './lib/paths.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MAX = +arg('max', 20000), DEADLINE = Date.now() + +arg('minutes', 40) * 60000, retryNone = process.argv.includes('--retry-none'), ONLY = +arg('only', 0);
const OFFLINE = process.argv.includes('--offline');      // ask nothing: write data/site.json again from what the cache holds
const DUMP = process.argv.includes('--dump-cands'), REPLAY = process.argv.includes('--replay'), ALLOW_SMALL = process.argv.includes('--allow-small');      // dump: keep every candidate and what Wikidata said of it (out/cands.json); replay: choose again from that file, asking nothing
const V = 13;      // answers made under older rules (a lower v, or none) are asked again
const CACHE = path.join(ROOT_DIR, 'data/cache'), readJson = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const cfg = readJson(path.join(ROOT_DIR, 'data/kinds.json')), latest = readJson(path.join(CACHE, 'latest.json'));
if (!latest) { console.error('no week in the cache yet: run scripts/fetch-genrank.mjs first'); process.exit(2); }
const week = readJson(path.join(CACHE, 'weeks', `${latest.week_start}.json`)), years = readJson(path.join(CACHE, 'years.json'), {}), classes = readJson(path.join(CACHE, 'wd-classes.json'), {}), sites = readJson(path.join(CACHE, 'entities.json'), {});      // sites: the website GenRank gives for a name, where the fetch step has read it
const overrides = readJson(path.join(ROOT_DIR, 'data/overrides.json'), {}), curated = readJson(path.join(ROOT_DIR, 'data/curated.json'), {});
const wp = readJson(path.join(CACHE, 'wiki.json'), {}); for (const k of ['t', 's', 'lead']) wp[k] = wp[k] || {};      // t: titles asked, s: searches, lead: infoboxes read
const ruleOf = (key) => cfg.rules.find((r) => new RegExp(r.match).test(key));
const TODAY = new Date().toISOString().slice(0, 10), daysSince = (d) => (Date.parse(TODAY) - Date.parse(d || '2000-01-01')) / 86400000;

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
  if (!m) return { shown: t, full, also: [], hintYear: null, inside: '', told: false };
  const inside = m[2], y = /(?:^|[^\d])(1[5-9]\d\d|20\d\d)(?:[^\d]|$)/.exec(inside);
  // Korean in the bracket says what kind of thing it is or who made it ("유튜브 채널", "윤태호"); Latin letters are another spelling ("Radical Candor").
  // Short ones are left out: "flex", "BBC" and "Roma" name too many other things.
  const also = inside.split(/[,，]/).map((x) => x.trim()).filter((x) => x && !hangul(x) && !KIND_WORD.test(x) && /[A-Za-z]/.test(x) && (x.replace(/[^A-Za-z]/g, '').length >= 6 || /\S\s+\S/.test(x)));
  return { shown: m[1], full, also, hintYear: y ? +y[1] : null, inside, told: hangul(inside) };      // told: the bracket describes the thing in Korean ("AI 코딩 도구", "트로트 가수")
}
const norm = (x) => String(x).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
const words = (x) => String(x).normalize('NFKC').toLowerCase().split(/[\s\p{P}\p{S}]+/u).filter(Boolean);
const bare = (t) => t.replace(/\s*\([^()]*\)$/, '');      // a Wikipedia title without its bracket
function distance(a, b) {      // how many letters apart two spellings are
  const m = a.length, n = b.length; if (!m || !n) return m + n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
const closeness = (a, b) => { const x = [...norm(a)], y = [...norm(b)]; return 1 - distance(x, y) / Math.max(x.length, y.length, 1); };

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
// who a list of people expects, which country a list of films is from, and what a word in the name's bracket asks for (all in data/kinds.json)
const WALK = cfg.walks || {}, walksOf = (ns) => [...new Set(ns.flatMap((n) => WALK[n] || []))];
const OCC = (cfg.occupations || []).map((o) => ({ re: new RegExp(o.match), roots: walksOf(o.walks), names: o.walks, few: o.walks.length <= 2 })), LANDS = (cfg.countries || []).map((o) => ({ re: new RegExp(o.match), is: o.is }));
const BR_WALK = (cfg.bracketWalks || []).map((o) => ({ re: new RegExp(o.words), roots: Object.assign(walksOf(o.walks), { names: o.walks }), few: o.walks.length <= 2 })), BR_CLASS = (cfg.bracketClasses || []).map((o) => ({ re: new RegExp(o.words), roots: o.roots }));
const VERSION = /리메이크|리마스터|리부트|시즌\s*\d|\d\s*기(?![가-힣])|파트\s*\d|part\s*\d|season\s*\d|확장판|감독판|에디션|edition|DLC|개정판|실사/i;      // a bracket that names one version of a thing
const PROPS = [...new Set(Object.values(cfg.profiles).flat().flatMap((p) => p.props))], ROOTS = [...new Set([...Object.values(cfg.profiles).flat().flatMap((p) => [...p.roots, ...(p.not || [])]), ...Object.values(WALK).flat(), ...BR_CLASS.flatMap((o) => o.roots)])].sort();

const qLabels = (ls) => `SELECT ?l ?p ?item ?links WHERE { VALUES ?l { ${ls.join(' ')} } VALUES ?p { rdfs:label skos:altLabel } ?item ?p ?l . ?item wikibase:sitelinks ?links . FILTER(?links > 0) }`;
const qFacts = (ids) => `SELECT ?item ?k ?v WHERE { VALUES ?item { ${ids.map((q) => 'wd:' + q).join(' ')} } { ?item wdt:P31 ?v . BIND("C" AS ?k) } UNION { ?item wdt:P856 ?v . BIND("W" AS ?k) } UNION { ?item wikibase:sitelinks ?v . BIND("L" AS ?k) } UNION { ?item p:P106 ?os . ?os ps:P106 ?v . FILTER NOT EXISTS { ?os wikibase:rank wikibase:DeprecatedRank } BIND("O" AS ?k) } UNION { ?item wdt:P495 ?v . BIND("N" AS ?k) }${DUMP ? ' UNION { ?item schema:description ?v . FILTER(LANG(?v) = "ko") BIND("DK" AS ?k) } UNION { ?item schema:description ?v . FILTER(LANG(?v) = "en") BIND("DE" AS ?k) } UNION { ?item rdfs:label ?v . FILTER(LANG(?v) = "ko") BIND("LK" AS ?k) } UNION { ?item rdfs:label ?v . FILTER(LANG(?v) = "en") BIND("LE" AS ?k) }' : ''} UNION { ?a schema:about ?item ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?v . BIND("K" AS ?k) } UNION { ?a schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?v . BIND("E" AS ?k) } ${PROPS.map((p) => `UNION { ?item p:${p} ?s . ?s a wikibase:BestRank ; psv:${p} ?n . ?n wikibase:timeValue ?t ; wikibase:timePrecision ?pr . BIND(CONCAT(STR(?t), "/", STR(?pr)) AS ?v) BIND("${p}" AS ?k) }`).join(' ')} }`;
const qKinds = (cs) => `SELECT ?c ?r WHERE { VALUES ?c { ${cs.map((q) => 'wd:' + q).join(' ')} } VALUES ?r { ${ROOTS.map((q) => 'wd:' + q).join(' ')} } ?c wdt:P279* ?r . }`;

// ---------- Wikipedia (the MediaWiki API), one request at a time
const WIKI = { ko: 'https://ko.wikipedia.org/w/api.php', en: 'https://en.wikipedia.org/w/api.php' };
let wpCalls = 0, wpWait = 0, wpPause = 1100, wpCalm = 0, wpRefused = 0;      // wpPause: the gap between two requests; it widens when Wikipedia says slow down and narrows again when all is well
async function wiki(lang, params, label) {
  for (let i = 0; ; i++) {
    wpCalls++;
    let res;
    try { res = await fetch(WIKI[lang], { method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...params }), signal: AbortSignal.timeout(45000) }); }
    catch (e) { if (i >= 3) throw new Error(`${label}: ${e.message}`); await sleep(3000 * (i + 1)); continue; }
    const wait = async (why) => {
      const s = Math.min(60, Math.max(+res.headers.get('retry-after') || 0, 5 * (i + 1))); wpWait += s; wpCalm = 0; wpPause = Math.min(6000, Math.round(wpPause * 1.6));
      if (wpRefused++ < 3) console.log(`Wikipedia said to slow down (${why}, retry-after ${res.headers.get('retry-after') ?? 'none'}): waiting ${s} s, then ${wpPause} ms between requests`);
      await sleep(s * 1000);
    };
    if (res.ok) {
      const j = await res.json().catch(() => null);
      if (j && !j.error) { if (++wpCalm >= 25) { wpCalm = 0; wpPause = Math.max(700, Math.round(wpPause * 0.9)); } await sleep(wpPause); return j; }
      if (j?.error?.code === 'maxlag' && i < 5) { await wait('maxlag'); continue; }      // the servers are busy: wait as told
      throw new Error(`${label}: ${j?.error?.code || 'no JSON'} ${String(j?.error?.info || '').slice(0, 120)}`);
    }
    if ((res.status === 429 || res.status >= 500) && i < 3) { await wait('HTTP ' + res.status); continue; }
    throw Object.assign(new Error(`${label}: HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 160).replace(/\s+/g, ' ')}`), { status: res.status });
  }
}
const okTitle = (t) => t && !/[#<>\[\]|{}\n]/.test(t) && Buffer.byteLength(t) <= 250 && !/^[\s:]/.test(t);
const tKey = (lang, t) => `${lang}|${t}`;
// 1. which article has this title, or is reached from it by a redirect. Kept: its item, and whether a redirect, a redirect into a section, or a disambiguation page.
async function askTitles(lang, titles) {
  const need = [...new Set(titles)].filter((t) => okTitle(t) && !(wp.t[tKey(lang, t)] && daysSince(wp.t[tKey(lang, t)].at) < (wp.t[tKey(lang, t)].x ? 28 : 120)));
  for (let i = 0; i < need.length; i += 50) {
    const part = need.slice(i, i + 50);
    const j = await wiki(lang, { action: 'query', redirects: '1', prop: 'pageprops', ppprop: 'wikibase_item|disambiguation', titles: part.join('|') }, 'titles'), q = j.query || {};
    const normed = new Map((q.normalized || []).map((x) => [x.from, x.to])), red = new Map((q.redirects || []).map((x) => [x.from, x])), pages = new Map((q.pages || []).map((p) => [p.title, p]));
    for (const t of part) {
      let cur = normed.get(t) ?? t; const r = red.get(cur); if (r) cur = r.to;
      const p = pages.get(cur);
      wp.t[tKey(lang, t)] = !p || p.missing || p.invalid || p.ns !== 0 ? { x: 1, at: TODAY }
        : { to: p.title, q: p.pageprops?.wikibase_item || null, ...(r ? { r: 1 } : {}), ...(r && r.tofragment ? { f: 1 } : {}), ...(p.pageprops && 'disambiguation' in p.pageprops ? { d: 1 } : {}), at: TODAY };
    }
  }
}
// 5a. the wiki's own search, for a name nothing was filed under: the top three articles
async function askSearch(lang, text) {
  const key = tKey(lang, text), c = wp.s[key]; if (c && daysSince(c.at) < 28) return c.hits;
  const j = await wiki(lang, { action: 'query', generator: 'search', gsrsearch: text, gsrlimit: '3', gsrnamespace: '0', prop: 'pageprops', ppprop: 'wikibase_item|disambiguation' }, 'search');
  const hits = (j.query?.pages || []).sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => ({ t: p.title, q: p.pageprops?.wikibase_item || null, ...(p.pageprops && 'disambiguation' in p.pageprops ? { d: 1 } : {}) }));
  wp.s[key] = { hits, at: TODAY }; return hits;
}
// 5b. the top of an article: which infobox it carries, and the fields of it that hold a year
const YEAR_IN = /(?<![\d.,])(1[5-9]\d\d|20[0-2]\d)(?![\d.]|px|x\d)/;
function readLead(text) {
  const t = text.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '');
  const boxes = [], fields = [];
  for (const m of t.matchAll(/\{\{\s*([^|{}\n]+?)\s*(?=\||\n|\}\})/g)) {
    const name = m[1].toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' '); if (!/^infobox\b|정보(?:\/|$)|^정보상자/.test(name) || boxes.length >= 6) continue;
    boxes.push(name);
    // the template's parameters: cut at the bars of its own level, so a date template or a link inside a value stays whole
    let depth = 0, cur = ''; const parts = [];
    for (let i = m.index; i < t.length; i++) {
      const two = t.substr(i, 2);
      if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue; }
      if (two === '}}' || two === ']]') { depth--; if (depth <= 0) break; cur += two; i++; continue; }
      if (t[i] === '|' && depth === 1) { parts.push(cur); cur = ''; continue; }
      cur += t[i];
    }
    parts.push(cur);
    for (const part of parts.slice(1)) {
      const eq = part.indexOf('='); if (eq < 1 || eq > 40) continue;
      const y = YEAR_IN.exec(part.slice(eq + 1)); if (y && fields.length < 60) fields.push([part.slice(0, eq).trim().toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' '), +y[1]]);
    }
  }
  // the names the article opens with: what stands in bold in its first paragraph ("'''한국철도공사'''(…, '''코레일''')는 …")
  let prose = t; for (let i = 0; i < 6 && /\{\{[^{}]*\}\}/.test(prose); i++) prose = prose.replace(/\{\{[^{}]*\}\}/g, '');
  prose = prose.replace(/\[\[(?:파일|그림|File|Image):[^\[\]]*(?:\[\[[^\[\]]*\]\][^\[\]]*)*\]\]/gi, '').replace(/\{\|[\s\S]*?\|\}/g, '').trim();
  const first = prose.split(/\n\s*\n/)[0].slice(0, 1200), names = [];
  for (const m of first.matchAll(/'''(.+?)'''/g)) { const x = norm(m[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/''/g, '')); if (x && x.length <= 60 && !names.includes(x) && names.length < 8) names.push(x); }
  return { boxes, fields, names };
}
const wantNames = new Set(); let leadsOneByOne = false; const LEAD_V = 2;      // LEAD_V: the reader's version; what an older reader took from an article is read again
async function askLeads(keys) {
  const need = [...new Set(keys)].filter((k) => !(wp.lead[k] && wp.lead[k].pv === LEAD_V && daysSince(wp.lead[k].at) < 60 && (wp.lead[k].names || !wantNames.has(k))));      // read before the opening names were kept: read again when they are wanted
  for (const lang of ['ko', 'en']) {
    const ts = need.filter((k) => k.startsWith(lang + '|')).map((k) => k.slice(3)).filter(okTitle);
    for (let i = 0; i < ts.length; i += 20) {
      const part = ts.slice(i, i + 20), read = async (titles) => {
        const j = await wiki(lang, { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0', titles: titles.join('|') }, 'leads'), q = j.query || {};
        const normed = new Map((q.normalized || []).map((x) => [x.from, x.to])), pages = new Map((q.pages || []).map((p) => [p.title, p]));
        for (const t of titles) { const p = pages.get(normed.get(t) ?? t), text = p?.revisions?.[0]?.slots?.main?.content; wp.lead[tKey(lang, t)] = typeof text === 'string' ? { ...readLead(text), pv: LEAD_V, at: TODAY } : { boxes: [], fields: [], names: [], pv: LEAD_V, at: TODAY }; }
      };
      if (!leadsOneByOne) { try { await read(part); continue; } catch (err) { leadsOneByOne = true; console.warn(`articles are read one a call from here on: ${err.message.slice(0, 140)}`); } }
      for (const t of part) { try { await read([t]); } catch { wp.lead[tKey(lang, t)] = { boxes: [], fields: [], names: [], pv: LEAD_V, at: TODAY }; } }
    }
  }
}
// What an infobox is, which of our kinds it suits, and which of its fields holds the birth. First match wins: people before films ("영화인 정보"), games before software.
const BOXES = [
  { is: 'person', re: /인물|영화인|기업인|언론인|방송인|종교인|배우|가수|음악가|작가|선수|정치인|과학자|학자|예술가|유튜버|person|artist|writer|scientist|biography|officeholder|youtube personality|sportsperson/, fields: ['출생일', '출생', 'birth date', 'born'], b: { person: '출생', music: '출생', channel: '출생' } },
  { is: 'group', re: /음악 그룹|밴드|musical ensemble|band/, fields: ['결성', '결성일', 'formed', 'founded'], then: [{ fields: ['활동 시기', '활동 기간', 'years active'], b: '활동 시작' }], b: { music: '결성', person: '결성' } },
  { is: 'game', re: /비디오 게임|게임 정보|video game|\bvg\b/, fields: ['출시일', '발매일', '출시', '발매', 'released', 'release'], b: { game: '발매', esports: '발매' } },
  { is: 'software', re: /소프트웨어|software|웹 브라우저|web browser|운영 체제|\bos\b|operating system|프로그래밍 언어|programming language|모바일 앱|mobile app|앱 정보/, fields: ['발표일', '출시일', '최초 출시일', '초기 출시일', '첫 출시', '공개일', '출시', '발표', 'released', 'release date', 'initial release', 'first release', 'launch date', 'launched'], b: { software: '출시', product: '출시' } },
  { is: 'website', re: /웹사이트|website|online service|온라인 서비스|dot-com/, fields: ['개설일', '개설', '시작일', '서비스 시작', '서비스 개시', '출시일', 'launch date', 'launched', 'launchdate'], found: ['설립일', '설립', '창립', '창립일', 'founded', 'foundation'], b: { software: '출시', product: '출시', channel: '시작', tv: '시작', org: '설립' } },
  { is: 'company', re: /기업|회사|company|corporation/, fields: ['창립', '창립일', '설립', '설립일', '창업', '창업일', 'founded', 'foundation', 'founding'], b: { org: '설립', software: '설립', product: '설립', channel: '설립' } },
  { is: 'press', re: /신문|언론|잡지|방송국|newspaper|magazine|broadcasting|network/, fields: ['창간', '창간일', '설립', '설립일', '개국', '개국일', 'founded', 'foundation', 'launched', 'launch date', 'first issue'], b: { channel: '시작', org: '설립' } },
  { is: 'org', re: /조직|단체|기관|대학|학교|정당|organization|organisation|university|institute|political party/, fields: ['설립', '설립일', '창립', '창립일', '결성일', '개교', 'founded', 'formation', 'established', 'foundation'], b: { org: '설립' } },
  { is: 'podcast', re: /팟캐스트|podcast|라디오|radio/, fields: ['방송 기간', '방송 시작', '첫 방송', '시작일', '시작', 'began', 'first aired', 'debut'], b: { channel: '시작', tv: '첫 방송' } },
  { is: 'tv', re: /텔레비전|television|드라마|방송 프로그램|예능/, fields: ['방송 기간', '방영 기간', '방송기간', '방영기간', '첫 방송', '첫방송', '방송 시작', '방영 시작', 'first aired', 'released', 'release'], b: { tv: '첫 방송', anime: '첫 방송', channel: '시작' } },
  { is: 'film', re: /영화|film/, fields: ['개봉일', '개봉', '공개일', 'released', 'release date'], b: { film: '개봉', anime: '개봉' } },
  { is: 'comic', re: /만화|웹툰|comic|manga|animanga|graphic novel/, fields: ['연재 시작', '연재 기간', '연재기간', '시작', 'first', 'date', 'published'], b: { comic: '연재 시작' } },
  { is: 'book', re: /^책|도서|소설|\bbook\b|novel|light novel|라이트 노벨/, fields: ['발행일', '출판일', '출간일', '발행', '출간', '연재 시작', 'pub date', 'release date', 'published', 'publication date'], b: { book: '출간' } },
];
const boxOf = (lead, w) => { for (const n of lead.boxes) { const B = BOXES.find((x) => x.re.test(n)); if (B) return B.b[w] ? B : null; } return null; };      // the article's first infobox decides what the article is about
function leadBirth(lead, w, prof, floor) {
  const B = boxOf(lead, w); if (!B) return null;
  const lo = Math.max(prof?.min ?? -Infinity, floor ?? -Infinity);
  const take = (names, b) => { for (const k of names) { const hit = lead.fields.find(([name, y]) => name === k && y >= lo); if (hit) return { year: hit[1], md: null, prop: 'lead', b }; } return null; };
  // a site's box can hold both the day it opened and the day its company was founded: a company is asked for the founding, an app for the opening
  if (B.found && w === 'org') return take(B.found, '설립') || take(B.fields, '설립');
  let got = take(B.fields, B.b[w]) || (B.found ? take(B.found, '설립') : null);
  for (const t of B.then || []) got = got || take(t.fields, t.b);      // a band's box may give only the years it has been active
  return got;
}
const wikiUrl = (key) => `https://${key.slice(0, 2)}.wikipedia.org/wiki/${encodeURIComponent(key.slice(3).replace(/ /g, '_'))}`;

const facts = new Map();      // qid -> { links, types: Set, occ: Set (occupations), from: Set (countries of origin), dates: { P577: [{ year, md }] }, sites, art: { ko, en } }
if (classes['#roots'] !== ROOTS.join(' ') && !OFFLINE && !REPLAY) { for (const k of Object.keys(classes)) delete classes[k]; classes['#roots'] = ROOTS.join(' '); }      // other roots: every lineage is asked again
const fact = (q) => facts.get(q) || facts.set(q, { links: 0, types: new Set(), occ: new Set(), from: new Set(), dates: {}, sites: new Set(), art: {} }).get(q);
const leadKey = (f, enFirst = false) => { const ko = f.art.ko ? tKey('ko', f.art.ko) : null, en = f.art.en ? tKey('en', f.art.en) : null; return enFirst ? en || ko : ko || en; };      // a name in Latin letters is read from the English article first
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
  let best = prof.pick === 'earliest' ? per.sort((a, b) => a.d.year - b.d.year)[0] : per[0];
  if (prof.bBy && best.p === 'P577') { const began = per.find((x) => x.p === 'P571'); if (began && best.d.year - began.d.year > 3) best = began; }      // Microsoft Edge: begun 2015, "published" 2021 (a later version); Db2: 1983 and 1995
  return { year: best.d.year, md: best.d.md, prop: best.p };
}
const under = (types, roots) => [...types].some((t) => roots.some((r) => t === r || classes[`${t}>${r}`]));
const fits = (types, prof) => under(types, prof.roots) && !(prof.not && under(types, prof.not));      // not: a band is an organisation too, and so is a country

// How sure the name match is.  3: the Korean Wikipedia title is the whole name, bracket and all.  2: the title or the item's label is the name, in the name's own script.
// 1.8: a Korean Wikipedia redirect leads from the name to the article.  1.6: an alias, or an English Wikipedia redirect.
// 1.2: the wiki's search found an article whose title holds every word of the name.  1: only the other spelling in the bracket matched.
// A weak match (under 1.5) counts only for the kind's first profile, never for a person and never for an app.
// A redirect whose two ends are spelled alike ("루트비히 반 베토벤" to "루트비히 판 베토벤") is as good as the title. One that leads somewhere else in spelling is "far":
// it may be another name of the same thing ("붓다" to "석가모니") or a part sent to its whole ("당근알바" to "당근마켓"). A far redirect counts for people and for works
// (a film, a book: the kind check keeps the whole apart from the part), not for apps and companies, where the whole has its own birth year.
const STRONG = 1.5, WORKS = new Set(['film', 'tv', 'anime', 'book', 'comic', 'game']), PEOPLE = new Set(['person', 'music']);
const better = (e, q, s, far = false, wiki = false) => { if ((e.cand.get(q) || 0) < s) e.cand.set(q, s); if (wiki) e.wiki.add(q); if (far) { if (!e.near.has(q)) e.far.add(q); } else { e.near.add(q); e.far.delete(q); } };      // wiki: Wikipedia itself leads from the name to this item (a title, a redirect, its search)
function plan(e) {
  const n = readName(e.name); e.n = n; e.cand = new Map(); e.far = new Set(); e.near = new Set(); e.wiki = new Set(); e.shared = false; e.leads = [];
  // what the bracket asks for: a walk of life ("트로트 가수"), a kind of thing ("웹툰"), one version ("리메이크", "시즌 4")
  e.need = { occ: BR_WALK.find((o) => o.re.test(n.inside))?.roots || null, cls: BR_CLASS.find((o) => o.re.test(n.inside))?.roots || null, version: VERSION.test(n.inside), told: n.told };
  const spell = [n.shown, ...(n.shown.includes(':') ? [n.shown.replace(/\s*:\s*/g, ' ')] : [])];      // "강철의 연금술사: BROTHERHOOD" is also filed without the colon
  e.titles = new Map(); e.titles.set(n.full, n.full !== n.shown ? 3 : 2); for (const x of spell) if (!e.titles.has(x)) e.titles.set(x, 2);
  for (const x of n.also) if (!e.titles.has(x)) e.titles.set(x, 1);
  e.en = new Map(); if (!hangul(n.shown)) for (const x of spell) e.en.set(x, 2); for (const x of n.also) if (!e.en.has(x)) e.en.set(x, 1);      // English Wikipedia: for names in Latin letters
  e.labels = new Map();      // literal -> is this the name itself (true) or the bracket's other spelling (false)
  for (const x of spell) for (const lang of hangul(x) ? ['ko'] : ['en', 'mul', 'ko']) e.labels.set(lit(x, lang), true);
  for (const x of n.also) for (const lang of hangul(x) ? ['ko'] : ['en', 'mul', 'ko']) if (!e.labels.has(lit(x, lang))) e.labels.set(lit(x, lang), false);
  // is the name also an everyday word? Wikidata labels common nouns in lower case ("linear", "bubble", "front"): one more literal asks
  e.probe = /^[A-Z][a-z]+$/.test(n.shown) ? lit(n.shown.toLowerCase(), 'en') : null; e.common = false;
}
function useTitles(e) {      // what Wikipedia answered for this name's titles
  for (const [lang, map] of [['ko', e.titles], ['en', e.en]]) for (const [t, s] of map) {
    const c = wp.t[tKey(lang, t)]; if (!c || c.x) continue;
    if (c.d) { e.shared = true; continue; }      // a disambiguation page: the name is shared
    if (!c.q || c.f) continue;                    // a redirect into a section of a wider article says nothing about this name's own birth
    const f = fact(c.q); f.art[lang] = f.art[lang] || c.to;
    if (!c.r) { better(e, c.q, s, false, true); continue; }
    const top = Math.min(s, lang === 'ko' ? 1.8 : 1.6), cl = closeness(readName(t).shown, bare(c.to));
    if (cl === 1) better(e, c.q, s, false, true); else better(e, c.q, top, cl < 0.7, true);
  }
}
async function learn(chunk) {      // questions 3 and 4 for every candidate of these names
  const want = [...new Set(chunk.flatMap((e) => [...e.cand.keys()]))].filter((q) => !fact(q).asked);
  for (const b of await askBatch(want, qFacts, 'facts', 100)) {
    const f = fact(qidOf(b.item)), k = b.k.value, v = b.v.value;
    if (k === 'C') { f.types.add(v.slice(v.lastIndexOf('/') + 1)); continue; }
    if (k === 'W') { const h = hostOf(v); if (h) f.sites.add(h); continue; }
    if (k === 'L') { f.links = +v; continue; }
    if (k === 'O') { f.occ.add(v.slice(v.lastIndexOf('/') + 1)); continue; }
    if (k === 'N') { f.from.add(v.slice(v.lastIndexOf('/') + 1)); continue; }
    if (k === 'DK' || k === 'DE' || k === 'LK' || k === 'LE') { (f.says = f.says || {})[k] = v.slice(0, 120); continue; }      // only for the dump
    if (k === 'K') { f.art.ko = v; continue; }
    if (k === 'E') { f.art.en = v; continue; }
    const m = /^(-?)(\d+)-(\d\d)-(\d\d)T[^/]*\/(\d+)$/.exec(v); if (!m || +m[5] < 9) continue;      // known to the year or better
    const a = (m[1] ? -1 : 1) * +m[2], year = a <= 0 ? a - 1 : a;      // the query service counts astronomically: 1 BCE is year 0, 4 BCE is -3. Here 4 BCE is -4
    (f.dates[k] = f.dates[k] || []).push({ year, md: +m[5] >= 11 && year > 0 ? `${m[3]}-${m[4]}` : null });
  }
  for (const q of want) { const f = fact(q); f.asked = true; for (const p of Object.keys(f.dates)) f.dates[p].sort((a, b) => a.year - b.year || String(a.md).localeCompare(String(b.md))); }
  const types = [...new Set(want.flatMap((q) => [...fact(q).types, ...fact(q).occ]))].filter((t) => classes[`${t}>?`] === undefined);      // an occupation has a lineage too: a pianist is a musician
  for (const b of await askBatch(types, qKinds, 'kinds', 60)) classes[`${qidOf(b.c)}>${qidOf(b.r)}`] = true;
  for (const t of types) classes[`${t}>?`] = 1;
}
const GENERIC = /^(?:AI|소프트웨어|프로그램|앱|어플|서비스|플랫폼|엔진|검색|챗봇|메신저|브라우저|웹|도구|툴|제품|모델|어시스턴트|에이전트|라이브러리|프레임워크|쇼핑몰|온라인|사이트|웹사이트|포털|신문사|신문|언론사|방송사|통신사|회사|기업|은행|[\s·/,])+$/;
const HUMAN = 'Q5', NOT_A_PERSON = /채널|팟캐스트|프로그램|방송|커뮤니티|밴드|그룹/, A_PERSON = /가수|배우|작가|소설가|시인|감독|선수|정치인|유튜버|교수|목사|스님|신부|주교|의사|코미디언|개그맨|아나운서|작곡가|화가|강사|기업인/;
// Many names are shared: Linear is an issue tracker and an old chip maker, Amplitude an analytics tool and a video game.
//   1. Where GenRank gives the name's website and Wikidata the item's official website: the same site settles it for the item;
//      another site settles it against the item, unless the item is very widely linked (sites move) or the name is Korean (a Korean name rarely has a namesake of the same kind).
//   2. For apps the name alone is thin evidence. Three signs say a name is shared: there is a disambiguation page under it, in Wikidata or in Wikipedia (Parallel, Domo, Stripe),
//      it is an everyday word (Tempo, Front), or it is a short acronym (SSG, PASS). Such a name stands without a site match only on a widely linked item.
//      And "a company of this name" is the weakest match there is: without a site match it stands only for a label (not an alias)
//      on an item known on eight wikis or more, or for a coined name (BambooHR, New Relic) with a single item to it.
const LATIN = /^[\x20-\x7E]+$/, COINED = /[a-z][A-Z]|\d|\S\s+\S/, ACRONYM = /^[A-Z]{2,5}$/, DISAMBIGUATION = 'Q4167410';
function appStands(e, f, strength, company) {
  if (ACRONYM.test(e.n.shown)) return f.links >= (company ? 40 : 20);
  if (e.common || e.shared || [...e.cand.keys()].some((q) => fact(q).types.has(DISAMBIGUATION))) return f.links >= (company ? 15 : 10);
  if (!company) return true;
  return strength >= 2 && (f.links >= 8 || (COINED.test(e.n.shown) && e.cand.size === 1));
}
const fitsWalk = (occ, roots) => [...occ].some((o) => roots.some((r) => o === r || classes[`${o}>${r}`]));
// what the name's lists of people expect: walks of life, or null where anyone fits (역사적 인물, 종교 지도자)
function walksFor(e) { const roots = [], names = []; let few = true; for (const c of e.cats) { if (!PEOPLE.has(c.wd)) continue; const o = OCC.find((x) => x.re.test(c.key)); if (!o) return null; roots.push(...o.roots); names.push(...o.names); few = few && o.few; } if (!roots.length) return null; roots.few = few; roots.names = names; return roots; }
function landsFor(e) { const s = new Set(); for (const c of e.cats) for (const l of LANDS) if (l.re.test(c.key)) for (const q of l.is) s.add(q); return s.size ? s : null; }
// A person. Names of people are shared more than any other (three singers called 김다현, a politician and a lecturer called 조정식), so the name alone is not enough:
//   the bracket's word, if there is one ("트로트 가수", "코미디언"), must fit what Wikidata says the person does;
//   otherwise the person's occupations must fit the list (a singer in a list of singers), and nobody else of the name may fit as well, unless Wikipedia leads from the name to this one;
//   someone whose occupations are known and do not fit is another person; someone of whom nothing is known stands only when Wikipedia's own title is the name and the name is not shared.
// Returns null when the person stands, or why not.
// what the title of the person's own article says they do: "남진 (가수)", "Lisa (rapper)", "김민재 (1996년생 축구 선수)"
const titleWalk = (f) => { const out = []; for (const t of [f.art.ko, f.art.en]) { const m = t && /\(([^()]*)\)\s*$/.exec(t); if (m) for (const o of BR_WALK) if (o.re.test(m[1])) out.push(...o.roots.names); } return out; };      // the names of the walks of life (data/kinds.json)
const walkOf = (f, roots) => fitsWalk(f.occ, roots) || (roots.names ? titleWalk(f).some((n) => roots.names.includes(n)) : false);
function personStands(e, qid, f, strength) {
  const wikiB = e.wiki.has(qid), humans = [...e.cand.keys()].filter((q) => fact(q).types.has(HUMAN) && fact(q).links > 0);
  const shared = e.shared || humans.length > 1 || [...e.cand.keys()].some((q) => fact(q).types.has(DISAMBIGUATION)), acr = ACRONYM.test(e.n.shown);
  const roots = e.need.occ || walksFor(e);
  if (!roots) return wikiB || (!shared && !acr && f.links >= 10) ? null : 'a shared name, and the list takes anyone';
  if (walkOf(f, roots)) {
    const rivals = humans.filter((q) => q !== qid && walkOf(fact(q), roots));
    // one of them is far better known than every other who fits (이민호 the actor, 78 wikis, beside a singer of 24 and two ballplayers): that one is meant
    const towers = strength >= 2 && f.links >= 20 && rivals.every((q) => f.links >= 3 * fact(q).links);
    if (rivals.length && !towers && !(wikiB && !rivals.some((q) => e.wiki.has(q)))) return 'more than one person of this name fits the list';
    // reached only through another name of theirs (an alias), in a list that takes many walks of life: a composer called Stu Phillips is not the nutrition scientist Stuart Phillips
    const own = [f.art.ko, f.art.en].some((t) => { if (!t) return false; const A = new Set(words(e.n.shown)), b = words(bare(t)); return b.length > 1 && b.every((x) => A.has(x)); });      // "Dr. Mark Hyman" for the article "Mark Hyman (doctor)"
    if (strength < 2 && !wikiB && !own && !roots.few && !e.need.occ) return 'another person may go by this name';
    // (a list of one walk of life — scientists, athletes, politicians — and the only namesake of that walk, with an article of their own: 박남규 the chemist at the head of the science list)
    const alone = roots.few && !e.need.occ && !acr && !!(hangul(e.n.shown) ? f.art.ko : f.art.en);
    return wikiB || f.links >= (shared || acr ? (alone ? 3 : 8) : 3) ? null : 'too little known to tell from a namesake';
  }
  if (e.need.occ) return strength >= 3 && wikiB ? null : 'not the person the bracket names';
  if (f.occ.size) return 'a person of another walk of life';
  return wikiB && !shared && strength >= 2 ? null : 'nothing says what this person does';
}
// The name and the article it was matched through. "Zoom Meetings" matched to "Zoom", "DALL-E 3" to "DALL-E", "크라임씬 리턴즈" to "크라임씬": the name says more than the title,
// so it is a part, a sequel or a plan of that thing, with a birth of its own. "GA4" matched to "Google Analytics" by an alias: a version. "힐스테이트" to "현대건설": another name altogether.
// A short name ("포토샵" for "어도비 포토샵") or an abbreviation ("VS Code" for "Visual Studio Code") is the same thing. People are left out: "붓다" is 석가모니.
// Words a name may carry beyond the title and still be the same thing: an article, its maker, a web ending, "series".
const LEAD_WORD = /^(?:the|a|an|더|어|디)$/i, MAKER = /^(?:apple|google|microsoft|adobe|openai|amazon|aws|meta|samsung|naver|kakao|ibm|oracle|mozilla|autodesk|apache|jetbrains|애플|구글|마이크로소프트|어도비|아마존|메타|삼성|네이버|카카오)$/i, TAIL_WORD = /^(?:com|net|org|io|co|kr|app|ai|시리즈|series)$/i;
function partOf(e, f, worky) {
  if (f.types.has(HUMAN)) return null;
  const t = hangul(e.n.shown) ? f.art.ko : f.art.en || null; if (!t) return null;
  const a = words(e.n.shown), b = words(bare(t)), A = new Set(a), B = new Set(b), extra = a.filter((x) => !B.has(x)), missing = b.filter((x) => !A.has(x));
  if (!extra.length || !b.length || norm(e.n.shown) === norm(bare(t))) return null;
  if (e.n.also.some((x) => [f.art.en, f.art.ko].some((y) => y && norm(x) === norm(bare(y))))) return null;      // "패트리온 (Patreon)": the bracket's own spelling is the article's title
  if (hangul(e.n.shown) && !/[A-Za-z]/.test(e.n.shown) && !hangul(bare(t)) && a.length === b.length && a.length <= 2) return null;      // "아이브" for the article "IVE", "뉴진스" for "NewJeans": the name read aloud in Korean
  if (!missing.length) {
    const inBracket = new Set(words((/\(([^()]*)\)\s*$/.exec(t) || [])[1] || '')), k = a.findIndex((x) => B.has(x)), head = a.slice(0, k), tail = a.slice(k + b.length);      // the name = head + the title's words + tail
    const whole = k >= 0 && a.slice(k, k + b.length).join(' ') === b.join(' ');
    if (extra.every((x) => inBracket.has(x))) return null;      // "Apple Calendar" for "Calendar (Apple)", "mpv media player" for "Mpv (media player)"
    if (whole && tail.every((x) => TAIL_WORD.test(x)) && (!head.length || head.every((x) => LEAD_WORD.test(x) || MAKER.test(x)) || new RegExp('^\\s*' + head.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\p{P}]+') + '\\s*:', 'iu').test(e.n.shown))) return null;      // "Microsoft Windows 11", "The Late Show…", "techcrunch.com", "Batman: The Dark Knight Returns"
    return 'says more than the article it leads to: a part, a sequel or a plan of it';
  }
  if (worky) return null;
  if (extra.some((x) => /\d/.test(x))) return 'a numbered version of another thing';
  const pool = missing.join(''), abbr = (x) => missing.some((m) => m[0] === x[0]) && [...x].reduce((i, ch) => (i < 0 ? i : pool.indexOf(ch, i) + 1 || -1), 0) > 0;
  return extra.every(abbr) ? null : 'another name: no telling whether it is the same thing';
}
// the year the article's own infobox gives for a person's birth or a group's forming, to hold against the item's date
function leadYear(lead, human) {
  let B = null; for (const n of lead.boxes) { B = BOXES.find((x) => x.re.test(n)); if (B) break; }
  if (!B || B.is !== (human ? 'person' : 'group')) return null;
  const take = (names) => { for (const k of names) { const hit = lead.fields.find(([name]) => name === k); if (hit) return hit[1]; } return null; };
  return take(B.fields) ?? (human ? null : (B.then || []).map((t) => take(t.fields)).find((y) => y != null) ?? null);
}
function choose(e, extra = {}) {
  const thisYear = new Date().getUTCFullYear(), kinds = [...new Set(e.cats.map((c) => c.wd))];
  const floor = e.cats.every((c) => c.min != null) ? Math.min(...e.cats.map((c) => c.min)) : null;      // a founder listed under business was not born in 619
  const pin = overrides[e.id] || overrides[e.slug];
  if (pin?.skip) { years[e.id] = { name: e.name, none: 'set aside by hand', v: V, at: TODAY }; return; }
  const known = sites[e.id] && !sites[e.id].missing ? sites[e.id] : null, host = known?.host || null, latin = LATIN.test(e.n.shown);
  const need = e.need, lands = landsFor(e), worky = kinds.every((w) => WORKS.has(w)), acr = ACRONYM.test(e.n.shown), pinned = !!pin?.qid;
  let best = null, sawFit = false, namesake = 0, differ = null; const seen = [], acc = [], why = []; e.leads = [];
  const allProfiles = kinds.flatMap((w) => cfg.profiles[w] || []), kindred = [...e.cand.keys()].filter((q) => { const f = fact(q); return f.links > 0 && f.types.size && allProfiles.some((p) => fits(f.types, p)); }).length;      // how many things of the list's kind go by this name
  for (const [qid, strength] of e.cand) {
    const f = fact(qid), typed = f.types.size > 0, lk = leadKey(f, latin), lead = lk && wp.lead[lk]?.pv === LEAD_V ? wp.lead[lk] : null;      // lead: what the article's infobox says, once it has been read
    const no = (r) => { namesake++; if (why.length < 5) why.push(`${qid} ${r}`); };
    if (!f.links && !pinned) continue;
    if (!typed && !(strength >= 2 && lk)) continue;      // an item that does not say what it is counts only when its article carries the very name
    seen.push({ qid, links: f.links, types: [...f.types].slice(0, 6), has: Object.keys(f.dates), ...(f.occ.size ? { occ: [...f.occ].slice(0, 4) } : {}) });
    if (typed && !f.types.has(HUMAN) && A_PERSON.test(e.n.inside) && !NOT_A_PERSON.test(e.n.inside)) continue;      // "한강 (소설가)" is the novelist, not the novel of that name
    const weak = strength < STRONG; if (weak && (f.types.has(HUMAN) || kinds.includes('software'))) continue;      // the bracket of a song names its singer; the bracket of an app names its platform
    let same = null; if (host && f.sites.size) { const ms = [...f.sites].map((h) => siteMatch(h, host)); same = ms.includes(true) ? true : ms.includes(null) ? null : false; }
    if (same === false && (f.links < 15 || need.told) && (latin || kinds.includes('software')) && !pinned) { no('its website is another one'); continue; }
    const far = e.far.has(qid) && same !== true && !pinned, wikiB = e.wiki.has(qid);
    if (!pinned && typed) {      // the bracket of the name says what it is, or which version ("프로그램" in a list of apps is a program, not a television show: there the bracket is weighed further down)
      if (need.cls && kinds.some((w) => WORKS.has(w) || PEOPLE.has(w)) && !under(f.types, need.cls)) { no('not the kind of thing the bracket names'); continue; }
      if (need.version && strength < 3) { no('the bracket names one version of it'); continue; }
    }
    if (!pinned && same !== true && (strength < 2 || e.far.has(qid))) {
      const r = partOf(e, f, worky);
      if (r && r.startsWith('another name') && wikiB && lk && !e.far.has(qid)) {      // Wikipedia leads from the name to an article titled otherwise (코레일 to 한국철도공사): it is the same thing when the article opens with this name too
        if (!lead || !lead.names) { wantNames.add(lk); e.leads.push(lk); continue; }
        if (!lead.names.includes(norm(e.n.shown))) { no(r); continue; }
      } else if (r) { no(r); continue; }
    }
    if (!typed && lk && !lead) { e.leads.push(lk); continue; }      // ask its article what it is, then choose again
    // in a list of people or of musicians a person and a group stand side by side: the better known wins, not whichever profile comes first (퀸 the band, not a singer called 퀸)
    const profiles = kinds.flatMap((w) => (cfg.profiles[w] || []).map((p, i) => ({ p, first: i === 0 || (i === 1 && PEOPLE.has(w)), w })).filter((x) => !weak || x.first));
    for (const { p: prof, first, w } of profiles) {
      if (typed ? !fits(f.types, prof) : !(first && boxOf(lead, w))) continue;
      if (far && !(WORKS.has(w) || (f.types.has(HUMAN) && PEOPLE.has(w)))) { no('a redirect to something spelled otherwise'); break; }
      sawFit = true;
      const human = typed && f.types.has(HUMAN) && prof.roots.includes(HUMAN);
      if (human && PEOPLE.has(w) && !pinned) { const r = personStands(e, qid, f, strength); if (r) { no(r); break; } }
      // 괴물 in a list of Korean films is not The Thing. Where the name is this film's alone (슬럼독 밀리어네어 in a list of Indian films), the list is only loose and the film stands.
      if (!pinned && lands && f.from.size && ![...f.from].some((q) => lands.has(q)) && (e.shared || kindred > 1 || strength < 2 || !wikiB)) { no('from another country than the list'); break; }
      if (!pinned && acr && same !== true && !human && w !== 'software' && !(w === 'esports' && prof.b === '창단')) {      // an acronym (PMI, ABA, JDC) stands for many things; an e-sports team in a list of e-sports teams (TSM, DRX) is told by its kind
        if (strength < 2 && !wikiB) { no('an acronym matched through another name only'); break; }
        if (f.links < 10) { no('an acronym on a little known item'); break; }
      }
      let b = typed ? birth(f, prof) : null;
      if (!b && lk) { if (!lead) { e.leads.push(lk); break; } b = leadBirth(lead, w, prof, floor); }      // no date on the item: the article's infobox may have it
      if (!b || b.year > thisYear || (floor != null && b.year < floor)) break;
      const what = b.b || (b.prop === 'P2031' ? '활동 시작' : prof.bBy?.[b.prop] || prof.b);      // bBy: a year that is the item's inception, not its release, says so
      if (what === '출생' && NOT_A_PERSON.test(e.n.inside)) break;      // "슈카월드 (유튜브 채널)": the channel is asked for, not the birthday of the person behind it
      // a Korean name: the kind check does most of the work, but "a company of this name" under a shared name (자비스: an accounting service, and an X-ray maker) needs a widely known item
      const shared = e.shared || [...e.cand.keys()].some((q) => fact(q).types.has(DISAMBIGUATION));
      if (w === 'software' && same !== true && !pinned && (latin ? !appStands(e, f, strength, what === '설립') : what === '설립' && shared && f.links < 15)) { no('an app name shared with other things'); break; }
      // "Bolt (AI 코딩 도구)", "SAM (교보문고 전자책 구독 서비스)": GenRank added the description because the name is shared; without the same website or the same full title the match is a guess
      // A bracket that only says what kind of thing it is ("React (소프트웨어)", "구글 (검색 엔진)", "Gemini (챗봇)") is Wikipedia's way of telling namesakes apart: a widely known item of the list's kind is the one meant.
      if (need.told && !pinned && same !== true && strength < 3 && !human && !WORKS.has(w) && !PEOPLE.has(w) && !(GENERIC.test(e.n.inside) && ((first && !shared && !e.common && f.links >= 10) || (strength >= 2 && f.links >= 30)))) { no('the bracket describes it and nothing confirms the match'); break; }
      if (e.n.hintYear != null && Math.abs(b.year - e.n.hintYear) > 1 && !pinned) { no(`the name itself says ${e.n.hintYear}`); break; }      // "리틀 포레스트 (2014년 일본 영화)" is not the film of 2018
      if (PEOPLE.has(w) && typed && b.prop !== 'lead' && lk && !pinned) {      // a person or a group: the article's infobox is held against the item's date
        if (!lead) e.leads.push(lk);
        else { const ly = b.year >= 1000 ? leadYear(lead, human) : null; /* the reader of infoboxes sees four-digit years only: nothing before 1000 is held against it */ if (ly != null && Math.abs(ly - b.year) > 1) { differ = `${b.year} on the item, ${ly} in the article`; no(`its sources disagree: ${differ}`); break; } }
      }
      const score = f.links + strength * 10000 + (wikiB ? 5000 : 0) + (e.n.hintYear != null ? 50000 : 0) + (first ? 6000 : 0) + (same ? 100000 : 0) + (b.prop === 'lead' ? -2000 : 0);      // a film named in a film list beats its better known namesake of a fallback kind
      const c = { score, wikiB, same, qid, year: b.year, md: b.md, prop: b.prop, b: what, links: f.links, how: strength, t: [...f.types].slice(0, 4), ...(b.prop === 'lead' ? { wiki: lk } : {}), ...(known ? { w: same === true ? 1 : same === false ? -1 : 0 } : {}) };
      acc.push(c); if (!best || score > best.score) best = c;
      break;
    }
  }
  // Wikipedia leads nowhere and the label belongs to a little known item, while another name of a far better known one fits as well (Big Bang: an obscure act, and BIGBANG): the better known one
  if (best && !best.wikiB && best.same !== true && best.how < 3 && !pinned) { const top = acc.filter((c) => c !== best && c.b === best.b && c.how >= 1.6 && c.links >= Math.max(30, 8 * best.links)).sort((a, b) => b.links - a.links)[0]; if (top) best = top; }
  const { score, wikiB, same, ...keep } = best || {};
  const none = !e.cand.size ? 'no item with this name' : best ? null : differ ? 'its sources disagree' : namesake ? 'a namesake, or no way to tell' : sawFit ? 'item found, no date on it' : 'no item of a fitting kind';
  years[e.id] = { name: e.name, ...(best ? keep : { none, ...(known ? { w: 0 } : {}), ...(seen.length ? { seen: seen.sort((a, b) => b.links - a.links).slice(0, 3) } : {}), ...(why.length ? { why } : {}) }), ...extra, v: V, at: TODAY };
}
// choose, read the articles that choosing asked for, choose again
async function settle(group) {
  for (const e of group) choose(e);
  const want = group.filter((e) => e.leads.length);
  if (want.length) { await askLeads(want.flatMap((e) => e.leads)); for (const e of want) choose(e); }
}
function hitStrength(e, title) {      // is this search hit the name?
  if (norm(title) === norm(e.n.full)) return 2;                           // the same title but for spacing and marks: "칭기즈칸" and "칭기즈 칸"
  if (norm(bare(title)) === norm(e.n.shown)) return 1.2;                  // the name with a bracket of Wikipedia's own: "사피엔스 (책)"
  const a = words(e.n.shown), b = new Set(words(bare(title)));
  return a.length >= 3 && a.every((x) => b.has(x)) && b.size <= a.length + 3 ? 1.2 : 0;      // every word of the name, and little more: "스타워즈 에피소드 4: 새로운 희망"
}
async function matchChunk(chunk) {
  for (const e of chunk) plan(e);
  const byLabel = new Map(), add = (m, k, e) => (m.get(k) || m.set(k, []).get(k)).push(e);
  const byProbe = new Map();
  for (const e of chunk) { for (const l of e.labels.keys()) add(byLabel, l, e); if (e.probe) add(byProbe, e.probe, e); }
  // 1. Wikipedia titles and redirects
  await askTitles('ko', chunk.flatMap((e) => [...e.titles.keys()])); await askTitles('en', chunk.flatMap((e) => [...e.en.keys()]));
  for (const e of chunk) useTitles(e);
  // 2. labels and aliases
  for (const b of await askBatch([...new Set([...byLabel.keys(), ...byProbe.keys()])], qLabels, 'labels', 50)) {
    const q = qidOf(b.item), key = lit(b.l.value, b.l['xml:lang']), isLabel = b.p.value.endsWith('#label'); fact(q).links = +b.links.value;
    if (isLabel && +b.links.value >= 10) for (const e of byProbe.get(key) || []) e.common = true;
    for (const e of byLabel.get(key) || []) better(e, q, e.labels.get(key) ? (isLabel ? 2 : 1.6) : 1);
  }
  for (const e of chunk) { const pin = overrides[e.id] || overrides[e.slug]; if (pin?.qid) e.cand = new Map([[pin.qid, 3]]); }      // data/overrides.json can say which item a name is
  // a common word can be the label of hundreds of items: keep the surest and most linked few for each name
  for (const e of chunk) if (e.cand.size > 8) e.cand = new Map([...e.cand].sort((a, b) => b[1] - a[1] || fact(b[0]).links - fact(a[0]).links).slice(0, 8));
  await learn(chunk);
  await settle(chunk);
  // 5. names nothing fitting was filed under: the wiki's own search, which forgives spacing, marks and a longer title
  // (a name with a bracket whose every candidate was turned away is searched too: "러브레터 (1995년 영화)" is filed under a title the lookups above do not guess)
  const astray = (e) => /^no item/.test(years[e.id]?.none || '') || (/^a namesake/.test(years[e.id]?.none || '') && (e.need.told || e.n.hintYear != null));
  const lost = chunk.filter((e) => astray(e) && !(overrides[e.id] || overrides[e.slug])?.qid && (e.cats[0].rank <= 10 || e.cats.some((c) => c.wd !== 'software'))), found = [];
  for (const e of lost) {
    if (Date.now() > DEADLINE) { for (const x of lost.slice(lost.indexOf(e))) years[x.id].v = 0; break; }      // out of time: these are asked again next run
    const lang = hangul(e.n.shown) ? 'ko' : 'en', text = words(e.n.full).join(' '); if (text.length < 2) continue;
    let got = false;
    for (const h of await askSearch(lang, text)) {
      if (h.d) { e.shared = true; continue; }
      const s = h.q ? hitStrength(e, h.t) : 0; if (!s || e.cand.has(h.q)) continue;
      better(e, h.q, s, false, s >= 2); const f = fact(h.q); f.art[lang] = f.art[lang] || h.t; got = true;
    }
    if (got) found.push(e);
  }
  if (found.length) { await learn(found); await settle(found); for (const e of found) if (!years[e.id].none) years[e.id].searched = 1; }
  if (dump) for (const e of chunk) {      // --dump-cands: every candidate of the name and what Wikidata said of it, so that the choosing can be done again without asking
    dump.ents[e.id] = { c: [...e.cand], far: [...e.far], wiki: [...e.wiki], ...(e.shared ? { sh: 1 } : {}), ...(e.common ? { cm: 1 } : {}), ...(found.includes(e) ? { sr: 1 } : {}) };
    for (const q of e.cand.keys()) { const f = fact(q); dump.facts[q] = { l: f.links, t: [...f.types], o: [...f.occ], n: [...f.from], d: f.dates, s: [...f.sites], a: f.art, ...(f.says ? { says: f.says } : {}) }; }
  }
}

// ---------- match what is new, within the budget of this run
const DUMP_FILE = path.join(ROOT_DIR, 'out/cands.json'), dump = DUMP ? readJson(DUMP_FILE, { ents: {}, facts: {} }) : null;      // out/ is not kept in the repository
const todo = OFFLINE || REPLAY ? [] : list.filter((e) => { const c = years[e.id]; return !(c && c.name === e.name && c.v === V && !(c.none && retryNone) && !(sites[e.id] && !sites[e.id].missing && c.w === undefined)); }).slice(0, ONLY || MAX);
// the caches are written one record a line, and only when they changed: a week's commit then shows what changed
const lines = (o) => '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}';
const put = (file, text) => { if (!(fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text)) fs.writeFileSync(file, text); };
const save = () => {
  put(path.join(CACHE, 'years.json'), lines(years) + '\n'); put(path.join(CACHE, 'wd-classes.json'), lines(classes) + '\n');
  put(path.join(CACHE, 'wiki.json'), '{\n' + Object.entries(wp).map(([k, v]) => JSON.stringify(k) + ':' + (v && typeof v === 'object' ? lines(v) : JSON.stringify(v))).join(',\n') + '\n}\n');
  if (dump) { fs.mkdirSync(path.dirname(DUMP_FILE), { recursive: true }); fs.writeFileSync(DUMP_FILE, JSON.stringify(dump)); }
};
if (REPLAY) {      // choose again for every name in the dump, with today's rules; articles are read from the cache only
  const d = readJson(DUMP_FILE); if (!d) { console.error('--replay needs out/cands.json (made by a run with --dump-cands)'); process.exit(2); }
  for (const [q, x] of Object.entries(d.facts)) { const f = fact(q); f.links = x.l; for (const t of x.t) f.types.add(t); for (const o of x.o || []) f.occ.add(o); for (const n of x.n || []) f.from.add(n); f.dates = x.d || {}; for (const h of x.s || []) f.sites.add(h); f.art = x.a || {}; f.asked = true; }
  let n = 0;
  for (const e of list) {
    const x = d.ents[e.id]; if (!x) continue;
    plan(e); e.cand = new Map(x.c); e.far = new Set(x.far); e.wiki = new Set(x.wiki); e.shared = !!x.sh; e.common = !!x.cm;
    const pin = overrides[e.id] || overrides[e.slug]; if (pin?.qid && fact(pin.qid).asked) e.cand = new Map([[pin.qid, 3]]);
    choose(e); if (x.sr && !years[e.id].none) years[e.id].searched = 1; n++;
  }
  console.log(`replayed the choosing for ${n} of ${list.length} names from out/cands.json`);
}
let done = 0; const t0 = Date.now();
for (let i = 0; i < todo.length && Date.now() < DEADLINE; i += 300) {
  const chunk = todo.slice(i, i + 300);
  try { await matchChunk(chunk); done += chunk.length; save(); }
  catch (err) { console.warn(`a batch of ${chunk.length} names could not be matched: ${err.message.slice(0, 200)}`); await sleep(15000); }
  const got = chunk.filter((e) => years[e.id] && !years[e.id].none).length;
  const told = `asked ${done} of ${todo.length}: ${got} of the last ${chunk.length} got a year (${wdCalls} questions to Wikidata, ${wpCalls} to Wikipedia, ${Math.round((Date.now() - t0) / 1000)} s, waited ${wdWait + wpWait} s when told to)`;
  console.log(told); if (process.env.GITHUB_ACTIONS && (i === 0 || (i / 300) % 6 === 5)) console.log(`::notice title=matching::${told}`);      // a few lines that can be read while the job still runs
}
save();

// ---------- for whoever tunes data/kinds.json: what the roots are called, and which kinds of item were turned away most
if (done) try {
  const turned = {}; for (const e of list) { const c = years[e.id]; if (c?.none === 'no item of a fitting kind' && c.seen) for (const t of c.seen[0].types.slice(0, 3)) { const k = `${e.cats[0].wd} ${t}`; turned[k] = (turned[k] || 0) + 1; } }
  const top = Object.entries(turned).sort((a, b) => b[1] - a[1]).slice(0, 60), ids = [...new Set([...ROOTS, ...top.map(([k]) => k.split(' ')[1])])], name = {};
  for (const b of await askBatch(ids, (qs) => `SELECT ?i ?l WHERE { VALUES ?i { ${qs.map((q) => 'wd:' + q).join(' ')} } ?i rdfs:label ?l . FILTER(LANG(?l) = "en") }`, 'names of kinds', 200)) name[qidOf(b.i)] = b.l.value;
  console.log('roots: ' + ROOTS.map((q) => `${q} ${name[q] || '?'}`).join(' | '));
  console.log('turned away most: ' + top.map(([k, n]) => { const [w, q] = k.split(' '); return `${w}: ${q} ${name[q] || '?'} x${n}`; }).join(' | '));
  // one look at how an ancient birth date is written (예수, Q302), to see why none was read
  const rows = await ask('SELECT ?rank ?t ?pr WHERE { wd:Q302 p:P569 ?s . ?s wikibase:rank ?rank . OPTIONAL { ?s psv:P569 ?n . ?n wikibase:timeValue ?t ; wikibase:timePrecision ?pr . } }', 'one ancient date');
  console.log('Q302 P569 as the query service gives it: ' + (rows.map((r) => `${r.rank.value.split('#')[1]} ${r.t?.value ?? 'no value'} /${r.pr?.value ?? '-'}`).join(' | ') || 'no statement'));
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
// the short name of a source, for "근거 …" beside a year: 위키백과, or the site's own domain
function srcName(url) {
  const h = hostOf(url); if (!h) return '공개 자료';
  if (/(^|\.)wikipedia\.org$/.test(h)) return '위키백과'; if (/(^|\.)namu\.wiki$/.test(h)) return '나무위키'; if (/(^|\.)wikidata\.org$/.test(h)) return 'Wikidata';
  const p = h.split('.'), n = p.length > 2 && /^(co|or|ne|go|ac|com|net|org)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? 3 : 2, d = p.slice(-n).join('.');
  return d.length <= 18 ? d : '공개 자료';
}
// The kind follows what the thing is: a company in a list of people (포스코 among 기업인) is shown as a company, a group as music, a person in a list of books (한강) as a person.
const kindBy = (k, b) => (k === '사람' ? (b === '설립' || b === '창단' ? '회사와 단체' : b === '결성' || b === '활동 시작' ? '음악' : b === '시작' ? '채널' : k) : b === '출생' && (k === '책' || k === '만화' || k === '채널') ? '사람' : k);
const about = (y, flag) => (flag || y < 1000 ? { c: 1 } : {});      // a year before 1000 is a tradition or an estimate: shown with 무렵
const short = (id) => String(id).replace(/-/g, '').slice(0, 12);      // a name's GenRank id, shortened: enough to tell this week's names from last week's, and it says nothing else
const names = [], undated = [], why = {}, bySource = {}, differ = [];
for (const e of list) {
  const top = e.cats[0], o = overrides[e.id] || overrides[e.slug], y = years[e.id], c = curated[e.id], n = readName(e.name);
  const base = { n: n.shown, ...(n.shown !== e.name ? { full: e.name } : {}), r: top.rank, k: top.k, cat: top.name, catKey: top.key, slug: e.slug, i: short(e.id) };
  const auto = y && !y.none && y.year != null, hand = c && Number.isInteger(c.year) && /^https?:\/\//.test(c.source || '');
  const handWins = hand && (c.prefer || !auto || !!y.wiki);      // a date on the Wikidata item first, then a year looked up on a page, then what an infobox gave
  if (auto && hand && Math.abs(c.year - y.year) > 1) differ.push(`${e.name}: ${y.year} ${y.b} (${y.wiki ? '위키백과' : 'Wikidata'} ${y.qid}) / ${c.year} ${c.b} (${srcName(c.source)}) [${handWins ? 'the latter' : 'the former'} is used]`);
  if (o?.skip) { const w = 'set aside by hand'; why[w] = (why[w] || 0) + 1; undated.push({ n: e.name, cat: top.name, r: top.rank, why: w }); }      // set aside in data/overrides.json: it stands without a year whatever the cache or a looked-up page says
  else if (o?.year != null) { names.push({ ...base, k: kindBy(top.k, o.b), y: o.year, b: o.b || '태어난 해', srcUrl: o.source || null, src: o.source ? srcName(o.source) : undefined, ...about(o.year), from: 'hand' }); }
  else if (handWins) { names.push({ ...base, k: kindBy(top.k, c.b), y: c.year, b: c.b || '태어난 해', srcUrl: c.source, src: srcName(c.source), ...about(c.year, c.circa), from: 'page' }); }      // looked up by hand, with the page it was read on
  else if (auto) { names.push({ ...base, k: kindBy(top.k, y.b), y: y.year, b: y.b, qid: y.qid, ...(y.md ? { d: y.md } : {}), ...(y.wiki ? { srcUrl: wikiUrl(y.wiki), src: '위키백과' } : {}), ...about(y.year), from: y.wiki ? 'infobox' : 'wikidata' }); }
  else { const w = y?.none || 'not tried yet'; why[w] = (why[w] || 0) + 1; undated.push({ n: e.name, cat: top.name, r: top.rank, why: w }); }
}
// GenRank can list one thing under two names ("Padlet" and "패들렛", "SAP" and "SAP (ERP 소프트웨어)"): they found the same Wikidata item (or the same source page),
// and the tree holds it once, under the better ranked name. Two different things that share a shown name keep their brackets ("전지적 독자 시점 (웹툰)").
let merged = 0;
{
  const same = (x) => x.qid || (x.srcUrl ? `${x.srcUrl} ${x.y}` : null);      // one source page can date two things (a web novel and its webtoon): only the same page with the same year is the same thing
  const byItem = new Map(); for (const x of names) if (same(x)) { const a = byItem.get(same(x)); if (!a || x.r < a.r || (x.r === a.r && hangul(x.n) && !hangul(a.n))) byItem.set(same(x), x); }
  for (let i = names.length - 1; i >= 0; i--) if (same(names[i]) && byItem.get(same(names[i])) !== names[i]) { names.splice(i, 1); merged++; }
  const byShown = new Map(); for (const x of names) (byShown.get(`${x.y} ${x.n}`) || byShown.set(`${x.y} ${x.n}`, []).get(`${x.y} ${x.n}`)).push(x);
  for (const g of byShown.values()) if (g.length > 1) for (const x of g) if (x.full) { x.n = x.full; delete x.full; }
}
// ---------- what changed since the week before
// data/week-seen.json is this week as the tree saw it: every name GenRank ranked, as its shortened id (no name, no rank), and the names that stand on the tree.
// When a new week takes over, last week's file becomes data/week-prev.json. From the two:
//   new:  a name on the tree that GenRank did not rank the week before (a name that only now got its year is not new: it was ranked before)
//   left: a name that stood on the tree the week before and that GenRank does not rank now
const seenFile = path.join(ROOT_DIR, 'data/week-seen.json'), prevFile = path.join(ROOT_DIR, 'data/week-prev.json');
{ const was = readJson(seenFile, null); if (was && was.week < start && was.complete) put(prevFile, JSON.stringify(was) + '\n'); }      // the first run of a new week: what stood there is last week's
let since = null; const left = [];
{
  const prev = readJson(prevFile, null);
  if (prev && prev.week < start && week.complete) {
    const was = new Set(prev.seen.split(' ')), wasItem = new Set(prev.names.map((x) => x.qid).filter(Boolean)), now = new Set(list.map((e) => short(e.id))), nowItem = new Set(names.map((x) => x.qid).filter(Boolean));
    for (const x of names) if (!was.has(x.i) && !(x.qid && wasItem.has(x.qid))) x.new = 1;      // the same thing under another name last week is not new either
    for (const x of prev.names) if (!now.has(x.i) && !(x.qid && nowItem.has(x.qid))) left.push({ n: x.n, y: x.y, k: x.k, cat: x.cat, r: x.r, b: x.b, slug: x.slug, ...(x.c ? { c: 1 } : {}) });
    left.sort((a, b) => a.r - b.r || a.n.localeCompare(b.n, 'ko'));
    since = { start: prev.week, new: names.filter((x) => x.new).length, left: left.length };
  }
}
put(seenFile, JSON.stringify({ week: start, complete: !!week.complete, seen: list.map((e) => short(e.id)).join(' '), names: names.map((x) => ({ n: x.n, y: x.y, k: x.k, cat: x.cat, r: x.r, b: x.b, slug: x.slug, i: x.i, ...(x.qid ? { qid: x.qid } : {}), ...(x.c ? { c: 1 } : {}) })) }) + '\n');
const pending = list.filter((e) => !years[e.id]).length;
for (const x of names) { bySource[x.from] = (bySource[x.from] || 0) + 1; delete x.from; }      // where the years on the tree come from, counted after the doubles are gone: wikidata, infobox (a Wikipedia article), page (looked up, with its page), hand
// A floor: a tree that lost a third of its names since the last writing is a broken reading, not a new week. It is not written (pass --allow-small to write it all the same).
const siteFile = path.join(ROOT_DIR, 'data/site.json'), before = readJson(siteFile, null), had = before?.names?.length || 0;
if (had && names.length < had * 0.7 && !ALLOW_SMALL) { console.error(`::error::data/site.json was not written: ${names.length} names got a year, ${had} had one before. Look at the week in data/cache and at the matcher's log; pass --allow-small if this is right.`); process.exit(4); }
const head = { week: wk, ...(since ? { since } : {}), bark: new Date(Date.now() + 9 * 3600000).getUTCFullYear(), categories_read: Object.keys(week.categories).length, categories_complete: !!week.complete, names_read: list.length, same_thing_twice: merged, sources: bySource, undated_count: undated.length, undated_why: why, pending };
const rows = (a) => '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]';
put(siteFile, '{\n' + Object.entries(head).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + ',\n"names":' + rows(names) + (since ? ',\n"left":' + rows(left) : '') + ',\n"undated":' + rows(undated.slice(0, 300)) + '\n}\n');
console.log(`site.json: ${names.length} names with a year${merged ? ` (${merged} more were the same thing under another name)` : ''}, ${undated.length} without (${Object.entries(why).map(([k, v]) => `${k}: ${v}`).join('; ') || 'none'}); ${done} asked in this run with ${wdCalls} questions to Wikidata and ${wpCalls} to Wikipedia`);
if (since) console.log(`since week ${since.start}: ${since.new} names are new on the tree, ${since.left} have left it`);
console.log(`where the years come from: ${Object.entries(bySource).map(([k, v]) => `${k}: ${v}`).join('; ')}`);
if (differ.length) console.log(`looked up by hand and found automatically, more than a year apart (${differ.length}):\n  ` + differ.join('\n  '));
