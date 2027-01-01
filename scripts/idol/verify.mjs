// A second look at every birthday on the trees. The dates come from Wikidata; here the same person's page on the Korean and the English Wikipedia
// is read, and the date in its box, in its first lines and in its categories is set beside ours. Also read: whether the page says the person has died.
// Run in Actions (it needs the network). It changes nothing by itself: scripts/star/build.mjs leaves out who does not hold.
// It also keeps the title of the Korean page, because a name with a bracket behind it is one of several who bear it.
// usage: node scripts/idol/verify.mjs [out-dir]
import fs from 'node:fs'; import path from 'node:path'; import { UA, sleep } from '../lib/http.mjs';
const OUT = process.argv[2] || 'out/verify'; fs.mkdirSync(OUT, { recursive: true });
const D = JSON.parse(fs.readFileSync('data/stars.json', 'utf8')), P = D.stars.filter((s) => !s.x), trouble = []; let calls = 0;
async function api(host, params) {
  for (let i = 0; ; i++) {
    calls++; let res; try { res = await fetch(`https://${host}/w/api.php`, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ format: 'json', formatversion: '2', ...params }), signal: AbortSignal.timeout(60000) }); } catch (e) { if (i >= 3) { trouble.push(host + ' ' + e.message); return null; } await sleep(3000 * (i + 1)); continue; }
    const j = res.ok ? await res.json().catch(() => null) : null; if (j && !j.error) { await sleep(150); return j; } if (i < 3) console.log(host, res.status, j && j.error ? j.error.code : '', 'retry-after', res.headers.get('retry-after')); if (i >= 4) { trouble.push(`${host} ${res.status} ${j && j.error ? j.error.code : ''}`); return null; } await sleep(1000 * Math.min(60, Math.max(+res.headers.get('retry-after') || 0, 4 * (i + 1))));
  }
}
const LIMIT = (+process.env.MINUTES || 50) * 60, late = () => performance.now() / 1000 > LIMIT;      // what was read by then is written down; the rest is counted as not looked at
const page = new Map();      // item -> { ko, en } titles
// the titles of both pages, a thousand people to a question
for (let i = 0; i < P.length; i += 1000) {
  const sparql = `SELECT ?x ?site ?t WHERE { VALUES ?x { ${P.slice(i, i + 1000).map((s) => 'wd:' + s.q).join(' ')} } VALUES ?site { <https://ko.wikipedia.org/> <https://en.wikipedia.org/> } ?a schema:about ?x ; schema:isPartOf ?site ; schema:name ?t . }`;
  for (let k = 0; k < 4; k++) { calls++; try { const res = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: sparql }), signal: AbortSignal.timeout(90000) }); if (!res.ok) { console.log('titles', i, res.status, res.headers.get('retry-after')); await sleep(1000 * Math.max(+res.headers.get('retry-after') || 0, 10)); continue; } for (const b of (await res.json()).results.bindings) { const q = b.x.value.split('/').pop(), l = b.site.value.slice(8, 10); page.set(q, { ...page.get(q), [l]: b.t.value }); } await sleep(1500); break; } catch (e) { console.log('titles', i, e.message); await sleep(8000); if (k === 3) trouble.push('titles ' + i); } }
}
console.log(`${page.size} people looked up, ${calls} calls, ${trouble.length} in trouble, ${Math.round(performance.now() / 1000)} s`);
const p2 = (x) => String(x).padStart(2, '0'), iso = (y, m, d) => (+m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 && +y > 1850 ? `${y}-${p2(m)}-${p2(d)}` : null), MON = 'january february march april may june july august september october november december'.split(' ');
const clean = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/&nbsp;/g, ' ');
const field = (t, re) => { const m = re.exec(t); if (!m) return ''; let i = m.index + m[0].length, sq = 0, cu = 0; const from = i; for (; i < t.length; i++) { const two = t.substr(i, 2); if (two === '[[') { sq++; i++; } else if (two === ']]') { sq--; i++; } else if (two === '{{') { cu++; i++; } else if (two === '}}') { if (!cu) break; cu--; i++; } else if (t[i] === '|' && !sq && !cu) break; } return t.slice(from, i); };
const koDate = (s) => { const t = s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1'), m = /(\d{4})\s*년[^0-9]{0,12}(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(t); return m ? iso(m[1], m[2], m[3]) : null; };
const tpl = (s, re) => { const m = re.exec(s); if (!m) return null; const a = m[1].split('|').map((x) => x.trim()).filter((x) => /^\d+$/.test(x)); return a.length >= 3 ? iso(a[0], a[1], a[2]) : null; };
function readKo(raw) {
  const t = clean(raw), box = field(t, /\|\s*(?:출생일|생년월일|출생|태어난 날|birth_date)\s*=/), dead = field(t, /\|\s*(?:사망일|사망|death_date)\s*=/), body = t.replace(/\{\{[^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*\}\}/g, ''), at = body.search(/'''/), lead = body.slice(Math.max(0, at), at + 420);
  return { box: tpl(box, /\{\{\s*(?:출생일과 나이|출생일|생일|birth date and age|birth date|bda)\s*\|([^{}]*)\}\}/i) || koDate(box), lead: koDate(lead), year: +(/\[\[분류:(\d{4})년 출생/.exec(t) || [])[1] || null, died: /\d/.test(dead) || /^'''[^()]{0,60}\([^()]{0,160}\d일\s*~\s*\d{4}년/.test(lead) || /\[\[분류:\d{4}년 사망/.test(t) ? 1 : 0, living: /\[\[분류:살아있는 사람/.test(t) ? 1 : 0, lunar: /음력/.test(box + lead) ? 1 : 0, ...(/음력/.test(box + lead) ? { say: (box + ' / ' + lead).replace(/\s+/g, ' ').slice(0, 260) } : {}) };
}
function readEn(raw) {
  const t = clean(raw), body = t.replace(/\{\{[^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*\}\}/g, ''), at = body.search(/'''/), lead = body.slice(Math.max(0, at), at + 420), m = /born[^()]{0,90}?(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/i.exec(lead), w = /born[^()]{0,90}?(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i.exec(lead);
  return { box: tpl(t, /\{\{\s*(?:birth date and age|birth date|birth-date and age|bda|birth based on age as of date)\s*\|([^{}]*)\}\}/i), lead: m ? iso(m[3], MON.indexOf(m[1].toLowerCase()) + 1, m[2]) : w ? iso(w[3], MON.indexOf(w[2].toLowerCase()) + 1, w[1]) : null, year: +(/\[\[Category:\s*(\d{4}) births/i.exec(t) || [])[1] || null, died: /\{\{\s*(?:death date|dda)\b/i.test(t) || /\[\[Category:\s*\d{4} deaths/i.test(t) ? 1 : 0, living: /\[\[Category:\s*Living people/i.test(t) ? 1 : 0 };
}
const got = new Map();
await Promise.all([['ko', readKo], ['en', readEn]].map(async ([lang, read]) => {
  const list = P.filter((s) => page.get(s.q)?.[lang]).map((s) => [s.q, page.get(s.q)[lang]]);
  for (let i = 0; i < list.length && !late(); i += 50) { if (i % 500 === 0) console.log(lang, i, 'of', list.length, Math.round(performance.now() / 1000), 's', calls, 'calls', trouble.slice(-1)[0] || '');
    const part = list.slice(i, i + 50), texts = new Map(), to = new Map(); let more = {};
    do { const j = await api(`${lang}.wikipedia.org`, { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0', redirects: '1', titles: part.map((x) => x[1]).join('|'), ...more }); if (!j) break; for (const x of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) to.set(x.from, x.to); for (const p of j.query?.pages || []) { if (p.revisions) texts.set(p.title, (texts.get(p.title) || '') + p.revisions[0].slots.main.content); if (p.categories) texts.set(p.title, (texts.get(p.title) || '') + '\n' + p.categories.map((c) => `[[${c.title}]]`).join('\n')); } more = j.continue || null; } while (more);
    for (const [q, title] of part) { let n = title, k = 0; while (to.has(n) && k++ < 5) n = to.get(n); const x = texts.get(n); if (x) { const e = got.get(q) || {}; e[lang] = read(x); got.set(q, e); } }
  }
}));
const say = { people: P.length, agree: 0, agreeBoth: 0, differ: [], died: [], yearOnly: 0, none: 0, unread: 0, lunar: [] }, out = {};
for (const s of P) {
  if (!got.has(s.q) && (page.get(s.q)?.ko || page.get(s.q)?.en)) { say.unread++; continue; } const e = got.get(s.q) || {}, mine = `${s.y}-${s.d}`, all = ['ko', 'en'].flatMap((l) => (e[l] ? [e[l].box, e[l].lead] : [])).filter(Boolean), same = all.filter((x) => x === mine).length, other = [...new Set(all.filter((x) => x !== mine))], years = ['ko', 'en'].map((l) => e[l]?.year).filter(Boolean);
  const r = { ok: same ? 1 : 0, ...(other.length ? { other } : {}), ...(years.some((y) => y !== s.y) ? { years } : {}), ...(e.ko?.died || e.en?.died ? { died: 1 } : {}), ...(e.ko?.lunar ? { lunar: e.ko.say } : {}), src: ['ko', 'en'].filter((l) => e[l] && [e[l].box, e[l].lead].includes(mine)).join('+') }; const ot = ['ko', 'en'].map((l) => e[l] && (e[l].box || e[l].lead)); if (!same && ot[0] && ot[0] === ot[1] && other.length === 1) r.fix = ot[0];      // both pages give one other date
  if (page.get(s.q)?.ko) r.t = page.get(s.q).ko; out[s.q] = r;      // t: the title of the Korean page; a name in brackets there has namesakes
  const row = [s.q, s.n, mine, { ko: e.ko && [e.ko.box, e.ko.lead, e.ko.year], en: e.en && [e.en.box, e.en.lead, e.en.year] }]; if (r.died) say.died.push(row); if (other.length || r.years) say.differ.push(row); else if (same) { say.agree++; if (r.src === 'ko+en') say.agreeBoth++; } else if (years.length) say.yearOnly++; else say.none++; if (r.lunar) say.lunar.push([...row, r.lunar]);
}
say.calls = calls; say.trouble = trouble; fs.writeFileSync(path.join(OUT, 'verify.json'), JSON.stringify({ made: new Date().toISOString(), of: D.made, people: out })); fs.writeFileSync(path.join(OUT, 'verify.report.json'), JSON.stringify(say, null, 1));
console.log(JSON.stringify({ ...say, differ: say.differ.length, died: say.died.length, lunar: say.lunar.length }));
