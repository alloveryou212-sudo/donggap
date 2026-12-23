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
// usage: node scripts/match-years.mjs [--max 20000] [--minutes 40] [--retry-none] [--only 200] [--offline]
import fs from 'node:fs';
import path from 'node:path';
import { UA, sleep } from './lib/http.mjs';
import { ROOT_DIR } from './lib/paths.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MAX = +arg('max', 20000), DEADLINE = Date.now() + +arg('minutes', 40) * 60000, retryNone = process.argv.includes('--retry-none'), ONLY = +arg('only', 0);
const V = 10;      // answers made under older rules (a lower v, or none) are asked again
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
  if (!m) return { shown: t, full, also: [], hintYear: null, inside: '' };
  const inside = m[2], y = /(?:^|[^\d])(1[5-9]\d\d|20\d\d)(?:[^\d]|$)/.exec(inside);
  // Korean in the bracket says what kind of thing it is or who made it ("유튜브 채널", "윤태호"); Latin letters are another spelling ("Radical Candor").
  // Short ones are left out: "flex", "BBC" and "Roma" name too many other things.
  const also = inside.split(/[,，]/).map((x) => x.trim()).filter((x) => x && !hangul(x) && !KIND_WORD.test(x) && /[A-Za-z]/.test(x) && (x.replace(/[^A-Za-z]/g, '').length >= 6 || /\S\s+\S/.test(x)));
  return { shown: m[1], full, also, hintYear: y ? +y[1] : null, inside };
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
const PROPS = [...new Set(Object.values(cfg.profiles).flat().flatMap((p) => p.props))], ROOTS = [...new Set(Object.values(cfg.profiles).flat().flatMap((p) => [...p.roots, ...(p.not || [])]))].sort();

const qLabels = (ls) => `SELECT ?l ?p ?item ?links WHERE { VALUES ?l { ${ls.join(' ')} } VALUES ?p { rdfs:label skos:altLabel } ?item ?p ?l . ?item wikibase:sitelinks ?links . FILTER(?links > 0) }`;
const qFacts = (ids) => `SELECT ?item ?k ?v WHERE { VALUES ?item { ${ids.map((q) => 'wd:' + q).join(' ')} } { ?item wdt:P31 ?v . BIND("C" AS ?k) } UNION { ?item wdt:P856 ?v . BIND("W" AS ?k) } UNION { ?item wikibase:sitelinks ?v . BIND("L" AS ?k) } UNION { ?a schema:about ?item ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?v . BIND("K" AS ?k) } UNION { ?a schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?v . BIND("E" AS ?k) } ${PROPS.map((p) => `UNION { ?item p:${p} ?s . ?s a wikibase:BestRank ; psv:${p} ?n . ?n wikibase:timeValue ?t ; wikibase:timePrecision ?pr . BIND(CONCAT(STR(?t), "/", STR(?pr)) AS ?v) BIND("${p}" AS ?k) }`).join(' ')} }`;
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
  return { boxes, fields };
}
let leadsOneByOne = false; const LEAD_V = 2;      // LEAD_V: the reader's version; what an older reader took from an article is read again
async function askLeads(keys) {
  const need = [...new Set(keys)].filter((k) => !(wp.lead[k] && wp.lead[k].pv === LEAD_V && daysSince(wp.lead[k].at) < 60));
  for (const lang of ['ko', 'en']) {
    const ts = need.filter((k) => k.startsWith(lang + '|')).map((k) => k.slice(3)).filter(okTitle);
    for (let i = 0; i < ts.length; i += 20) {
      const part = ts.slice(i, i + 20), read = async (titles) => {
        const j = await wiki(lang, { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0', titles: titles.join('|') }, 'leads'), q = j.query || {};
        const normed = new Map((q.normalized || []).map((x) => [x.from, x.to])), pages = new Map((q.pages || []).map((p) => [p.title, p]));
        for (const t of titles) { const p = pages.get(normed.get(t) ?? t), text = p?.revisions?.[0]?.slots?.main?.content; wp.lead[tKey(lang, t)] = typeof text === 'string' ? { ...readLead(text), pv: LEAD_V, at: TODAY } : { boxes: [], fields: [], pv: LEAD_V, at: TODAY }; }
      };
      if (!leadsOneByOne) { try { await read(part); continue; } catch (err) { leadsOneByOne = true; console.warn(`articles are read one a call from here on: ${err.message.slice(0, 140)}`); } }
      for (const t of part) { try { await read([t]); } catch { wp.lead[tKey(lang, t)] = { boxes: [], fields: [], pv: LEAD_V, at: TODAY }; } }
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

const facts = new Map();      // qid -> { links, types: Set, dates: { P577: [{ year, md }] }, sites, art: { ko, en } }
if (classes['#roots'] !== ROOTS.join(' ')) { for (const k of Object.keys(classes)) delete classes[k]; classes['#roots'] = ROOTS.join(' '); }      // other roots: every lineage is asked again
const fact = (q) => facts.get(q) || facts.set(q, { links: 0, types: new Set(), dates: {}, sites: new Set(), art: {} }).get(q);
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
  const best = prof.pick === 'earliest' ? per.sort((a, b) => a.d.year - b.d.year)[0] : per[0];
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
const better = (e, q, s, far = false) => { if ((e.cand.get(q) || 0) < s) e.cand.set(q, s); if (far) { if (!e.near.has(q)) e.far.add(q); } else { e.near.add(q); e.far.delete(q); } };
function plan(e) {
  const n = readName(e.name); e.n = n; e.cand = new Map(); e.far = new Set(); e.near = new Set(); e.shared = false; e.leads = [];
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
    if (!c.r) { better(e, c.q, s); continue; }
    const top = Math.min(s, lang === 'ko' ? 1.8 : 1.6), cl = closeness(readName(t).shown, bare(c.to));
    if (cl === 1) better(e, c.q, s); else better(e, c.q, top, cl < 0.7);
  }
}
async function learn(chunk) {      // questions 3 and 4 for every candidate of these names
  const want = [...new Set(chunk.flatMap((e) => [...e.cand.keys()]))].filter((q) => !fact(q).asked);
  for (const b of await askBatch(want, qFacts, 'facts', 100)) {
    const f = fact(qidOf(b.item)), k = b.k.value, v = b.v.value;
    if (k === 'C') { f.types.add(v.slice(v.lastIndexOf('/') + 1)); continue; }
    if (k === 'W') { const h = hostOf(v); if (h) f.sites.add(h); continue; }
    if (k === 'L') { f.links = +v; continue; }
    if (k === 'K') { f.art.ko = v; continue; }
    if (k === 'E') { f.art.en = v; continue; }
    const m = /^(-?)(\d+)-(\d\d)-(\d\d)T[^/]*\/(\d+)$/.exec(v); if (!m || +m[5] < 9) continue;      // known to the year or better
    const a = (m[1] ? -1 : 1) * +m[2], year = a <= 0 ? a - 1 : a;      // the query service counts astronomically: 1 BCE is year 0, 4 BCE is -3. Here 4 BCE is -4
    (f.dates[k] = f.dates[k] || []).push({ year, md: +m[5] >= 11 && year > 0 ? `${m[3]}-${m[4]}` : null });
  }
  for (const q of want) { const f = fact(q); f.asked = true; for (const p of Object.keys(f.dates)) f.dates[p].sort((a, b) => a.year - b.year || String(a.md).localeCompare(String(b.md))); }
  const types = [...new Set(want.flatMap((q) => [...fact(q).types]))].filter((t) => classes[`${t}>?`] === undefined);
  for (const b of await askBatch(types, qKinds, 'kinds', 60)) classes[`${qidOf(b.c)}>${qidOf(b.r)}`] = true;
  for (const t of types) classes[`${t}>?`] = 1;
}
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
function choose(e, extra = {}) {
  const thisYear = new Date().getUTCFullYear(), kinds = [...new Set(e.cats.map((c) => c.wd))];
  const floor = e.cats.every((c) => c.min != null) ? Math.min(...e.cats.map((c) => c.min)) : null;      // a founder listed under business was not born in 619
  const pin = overrides[e.id] || overrides[e.slug];
  if (pin?.skip) { years[e.id] = { name: e.name, none: 'set aside by hand', v: V, at: TODAY }; return; }
  const known = sites[e.id] && !sites[e.id].missing ? sites[e.id] : null, host = known?.host || null, latin = LATIN.test(e.n.shown);
  let best = null, sawFit = false, namesake = 0; const seen = []; e.leads = [];
  for (const [qid, strength] of e.cand) {
    const f = fact(qid), typed = f.types.size > 0, lk = leadKey(f, latin), lead = lk && wp.lead[lk]?.pv === LEAD_V ? wp.lead[lk] : null;      // lead: what the article's infobox says, once it has been read
    if (!f.links && !pin?.qid) continue;
    if (!typed && !(strength >= 2 && lk)) continue;      // an item that does not say what it is counts only when its article carries the very name
    seen.push({ qid, links: f.links, types: [...f.types].slice(0, 6), has: Object.keys(f.dates) });
    if (typed && !f.types.has(HUMAN) && A_PERSON.test(e.n.inside) && !NOT_A_PERSON.test(e.n.inside)) continue;      // "한강 (소설가)" is the novelist, not the novel of that name
    const weak = strength < STRONG; if (weak && (f.types.has(HUMAN) || kinds.includes('software'))) continue;      // the bracket of a song names its singer; the bracket of an app names its platform
    let same = null; if (host && f.sites.size) { const ms = [...f.sites].map((h) => siteMatch(h, host)); same = ms.includes(true) ? true : ms.includes(null) ? null : false; }
    if (same === false && f.links < 15 && (latin || kinds.includes('software')) && !pin?.qid) { namesake++; continue; }
    const far = e.far.has(qid) && same !== true && !pin?.qid;
    if (!typed && lk && !lead) { e.leads.push(lk); continue; }      // ask its article what it is, then choose again
    const profiles = kinds.flatMap((w) => (cfg.profiles[w] || []).map((p, i) => ({ p, first: i === 0, w })).filter((x) => !weak || x.first));
    for (const { p: prof, first, w } of profiles) {
      if (typed ? !fits(f.types, prof) : !(first && boxOf(lead, w))) continue;
      if (far && !(WORKS.has(w) || (f.types.has(HUMAN) && PEOPLE.has(w)))) { namesake++; break; }
      sawFit = true;
      let b = typed ? birth(f, prof) : null;
      if (!b && lk) { if (!lead) { e.leads.push(lk); break; } b = leadBirth(lead, w, prof, floor); }      // no date on the item: the article's infobox may have it
      if (!b || b.year > thisYear || (floor != null && b.year < floor)) break;
      const what = b.b || (b.prop === 'P2031' ? '활동 시작' : prof.b);
      if (what === '출생' && NOT_A_PERSON.test(e.n.inside)) break;      // "슈카월드 (유튜브 채널)": the channel is asked for, not the birthday of the person behind it
      // a Korean name: the kind check does most of the work, but "a company of this name" under a shared name (자비스: an accounting service, and an X-ray maker) needs a widely known item
      const shared = e.shared || [...e.cand.keys()].some((q) => fact(q).types.has(DISAMBIGUATION));
      if (w === 'software' && same !== true && !pin?.qid && (latin ? !appStands(e, f, strength, what === '설립') : what === '설립' && shared && f.links < 15)) { namesake++; break; }
      const hint = e.n.hintYear == null ? 0 : Math.abs(b.year - e.n.hintYear) <= 1 ? 50000 : -50000;      // the name itself says which year's namesake it is
      const score = f.links + strength * 10000 + hint + (first ? 4000 : 0) + (same ? 100000 : 0) + (b.prop === 'lead' ? -2000 : 0);      // a film named in a film list beats its better known namesake of a fallback kind
      if (!best || score > best.score) best = { score, qid, year: b.year, md: b.md, prop: b.prop, b: what, links: f.links, how: strength, t: [...f.types].slice(0, 4), ...(b.prop === 'lead' ? { wiki: lk } : {}), ...(known ? { w: same === true ? 1 : same === false ? -1 : 0 } : {}) };
      break;
    }
  }
  const { score, ...keep } = best || {};
  const none = !e.cand.size ? 'no item with this name' : best ? null : namesake ? 'a namesake, or no way to tell' : sawFit ? 'item found, no date on it' : 'no item of a fitting kind';
  years[e.id] = { name: e.name, ...(best ? keep : { none, ...(known ? { w: 0 } : {}), ...(seen.length ? { seen: seen.sort((a, b) => b.links - a.links).slice(0, 3) } : {}) }), ...extra, v: V, at: TODAY };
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
  const lost = chunk.filter((e) => /^no item/.test(years[e.id]?.none || '') && !(overrides[e.id] || overrides[e.slug])?.qid && (e.cats[0].rank <= 10 || e.cats.some((c) => c.wd !== 'software'))), found = [];
  for (const e of lost) {
    if (Date.now() > DEADLINE) { for (const x of lost.slice(lost.indexOf(e))) years[x.id].v = 0; break; }      // out of time: these are asked again next run
    const lang = hangul(e.n.shown) ? 'ko' : 'en', text = words(e.n.full).join(' '); if (text.length < 2) continue;
    let got = false;
    for (const h of await askSearch(lang, text)) {
      if (h.d) { e.shared = true; continue; }
      const s = h.q ? hitStrength(e, h.t) : 0; if (!s || e.cand.has(h.q)) continue;
      better(e, h.q, s); const f = fact(h.q); f.art[lang] = f.art[lang] || h.t; got = true;
    }
    if (got) found.push(e);
  }
  if (found.length) { await learn(found); await settle(found); for (const e of found) if (!years[e.id].none) years[e.id].searched = 1; }
}

// ---------- match what is new, within the budget of this run
const OFFLINE = process.argv.includes('--offline');      // ask nothing: write data/site.json again from what the cache holds
const todo = OFFLINE ? [] : list.filter((e) => { const c = years[e.id]; return !(c && c.name === e.name && c.v === V && !(c.none && retryNone) && !(sites[e.id] && !sites[e.id].missing && c.w === undefined)); }).slice(0, ONLY || MAX);
const save = () => { fs.writeFileSync(path.join(CACHE, 'years.json'), JSON.stringify(years, null, 0)); fs.writeFileSync(path.join(CACHE, 'wd-classes.json'), JSON.stringify(classes)); fs.writeFileSync(path.join(CACHE, 'wiki.json'), JSON.stringify(wp)); };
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
const names = [], undated = [], why = {}, bySource = {}, differ = [];
for (const e of list) {
  const top = e.cats[0], o = overrides[e.id] || overrides[e.slug], y = years[e.id], c = curated[e.id], n = readName(e.name);
  const base = { n: n.shown, ...(n.shown !== e.name ? { full: e.name } : {}), r: top.rank, k: top.k, cat: top.name, catKey: top.key, slug: e.slug };
  const auto = y && !y.none && y.year != null, hand = c && Number.isInteger(c.year) && /^https?:\/\//.test(c.source || '');
  const handWins = hand && (c.prefer || !auto || !!y.wiki);      // a date on the Wikidata item first, then a year looked up on a page, then what an infobox gave
  if (auto && hand && Math.abs(c.year - y.year) > 1) differ.push(`${e.name}: ${y.year} ${y.b} (${y.wiki ? '위키백과' : 'Wikidata'} ${y.qid}) / ${c.year} ${c.b} (${srcName(c.source)}) [${handWins ? 'the latter' : 'the former'} is used]`);
  const count = (s) => { bySource[s] = (bySource[s] || 0) + 1; };
  if (o?.year != null) { names.push({ ...base, y: o.year, b: o.b || '태어난 해', srcUrl: o.source || null, src: o.source ? srcName(o.source) : undefined }); count('set by hand'); }
  else if (handWins) { names.push({ ...base, y: c.year, b: c.b || '태어난 해', srcUrl: c.source, src: srcName(c.source), ...(c.circa ? { c: 1 } : {}) }); count('looked up, with its page'); }      // looked up by hand, with the page it was read on
  else if (auto) { names.push({ ...base, y: y.year, b: y.b, qid: y.qid, ...(y.md ? { d: y.md } : {}), ...(y.wiki ? { srcUrl: wikiUrl(y.wiki), src: '위키백과' } : {}) }); count(y.wiki ? 'Wikipedia infobox' : 'Wikidata'); }
  else { const w = y?.none || 'not tried yet'; why[w] = (why[w] || 0) + 1; undated.push({ n: e.name, cat: top.name, r: top.rank, why: w }); }
}
// GenRank can list one thing under two names ("Padlet" and "패들렛", "SAP" and "SAP (ERP 소프트웨어)"): they found the same Wikidata item (or the same source page),
// and the tree holds it once, under the better ranked name. Two different things that share a shown name keep their brackets ("전지적 독자 시점 (웹툰)").
let merged = 0;
{
  const same = (x) => x.qid || x.srcUrl || null;
  const byItem = new Map(); for (const x of names) if (same(x)) { const a = byItem.get(same(x)); if (!a || x.r < a.r || (x.r === a.r && hangul(x.n) && !hangul(a.n))) byItem.set(same(x), x); }
  for (let i = names.length - 1; i >= 0; i--) if (same(names[i]) && byItem.get(same(names[i])) !== names[i]) { names.splice(i, 1); merged++; }
  const byShown = new Map(); for (const x of names) (byShown.get(`${x.y} ${x.n}`) || byShown.set(`${x.y} ${x.n}`, []).get(`${x.y} ${x.n}`)).push(x);
  for (const g of byShown.values()) if (g.length > 1) for (const x of g) if (x.full) { x.n = x.full; delete x.full; }
}
const pending = list.filter((e) => !years[e.id]).length;
fs.writeFileSync(path.join(ROOT_DIR, 'data/site.json'), JSON.stringify({ generated_at: new Date().toISOString(), week: wk, bark: new Date(Date.now() + 9 * 3600000).getUTCFullYear(), categories_read: Object.keys(week.categories).length, categories_complete: !!week.complete, undated_count: undated.length, pending, names, undated: undated.slice(0, 300) }));
console.log(`site.json: ${names.length} names with a year${merged ? ` (${merged} more were the same thing under another name)` : ''}, ${undated.length} without (${Object.entries(why).map(([k, v]) => `${k}: ${v}`).join('; ') || 'none'}); ${done} asked in this run with ${wdCalls} questions to Wikidata and ${wpCalls} to Wikipedia`);
console.log(`where the years come from: ${Object.entries(bySource).map(([k, v]) => `${k}: ${v}`).join('; ')}`);
if (differ.length) console.log(`looked up by hand and found automatically, more than a year apart (${differ.length}):\n  ` + differ.join('\n  '));
