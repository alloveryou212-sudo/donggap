// Makes star/data.json: the tree (how many of the week's names were born each year) and the people who stand on it.
// usage: node scripts/star/build.mjs [stars.json from the pull] [answers file, optional] [out dir]
// - the tree: data/site.json, the week GenRank measured (every kind of name; a ring's width is their number, as on the whole site)
// - the people: data/stars.json (scripts/idol/pull.mjs: Wikidata, one birth date to the day). People who have passed away are not put in.
// - which names AI called: a name that is in this week's GenRank rankings (joined by its Wikidata item), a member of a group that is,
//   and, when the answers file is there, how many of the week's answers and how many of the six AIs named it (joined by GenRank's own
//   address of the name, or by the name when exactly one person on the tree bears it).
import fs from 'node:fs';
import path from 'node:path';
const [starsPath = 'data/stars.json', hmPath = 'data/answers-week.json', OUT = 'star'] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync('data/site.json', 'utf8')), D = JSON.parse(fs.readFileSync(starsPath, 'utf8'));
const Y0 = 1900, bark = S.bark, by = Array.from({ length: bark - Y0 + 1 }, () => 0);
for (const n of S.names) if (n.y >= Y0 && n.y <= bark) by[n.y - Y0]++;
const clean = (s) => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
// answers of the week (Korean questions about music and entertainment): name or address -> [answers, AIs]
const hm = new Map(); let hmInfo = null;
if (fs.existsSync(hmPath)) {
  const A = JSON.parse(fs.readFileSync(hmPath, 'utf8')); hmInfo = { answers: A.n, questions: A.nq, week: A.week, ais: A.ais };
  for (const [name, slug, n, k] of A.e) { hm.set('slug:' + slug, [n, k, slug]); hm.set('name:' + name, hm.has('name:' + name) ? null : [n, k, slug]); }
}
const hasHangul = (t) => /[\uAC00-\uD7A3]/.test(t || ''), hangulFirst = (...c) => clean(c.find((t) => t && hasHangul(t)) || c.find(Boolean) || '');
const week = new Map((D.groups || []).map((g) => [g.q, g]));
// A second look (scripts/idol/verify.mjs, verify-rest.mjs): every date of the public data set beside the person's own pages on the Korean and the English
// Wikipedia, or, for a member without one, the page of the group; and a list looked up by hand (data/checked.json). Who stays: the pages give the same
// date and no other. Corrected: both pages agree with each other on another date. Left out: the pages disagree, the day is counted by the moon, nobody
// repeats the date, a first of January that only one of the two gives (often a filled-in date), or a page says the person has died.
const has = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null), V = (has('data/verify.json') || {}).people || {}, H = has('data/checked.json') || { leave: {}, date: {} }, second = { looked: 0, agree: 0, corrected: [], byHand: [], died: [], lunar: [], disagree: [], firstOfJanuary: [], twice: [], onGroupPage: 0, out: 0, notFound: [] }, Rest = { dead: {}, found: {}, out: [], ...(has('data/verify-rest.json') || {}) }; H.en ||= {};
const settled = (s) => {
  const v = V[s.q], say = [s.q, s.n, `${s.y}-${s.d}`]; if (H.leave[s.q]) { second.byHand.push([...say, H.leave[s.q]]); return null; } if (H.date[s.q]) { const d = H.date[s.q].d || H.date[s.q]; if (d !== say[2]) second.corrected.push([...say, d]); return { ...s, y: +d.slice(0, 4), d: d.slice(5) }; }
  if (!v) return s; second.looked++;
  if (Rest.out.includes(s.q)) { second.out++; return null; }
  const gone = Rest.dead[s.q]; if (v.died && !(gone && ['ko', 'en'].every((l) => !gone[l] || (gone[l].live && !gone[l].cat && !/\d{4}/.test(gone[l].field))))) { second.died.push(say); return null; }
  if (v.lunar && !(v.ok && /일\]*\s*\(\[*음력|일\]*\s*\(\s*\[*음력/.test(v.lunar))) { second.lunar.push(say); return null; }
  const other = (v.other || []).filter((d) => Math.abs(+d.slice(0, 4) - s.y) < 10);      // a date ten years or more away in the first lines is a debut, not a birthday
  if (v.fix) { second.corrected.push([...say, v.fix]); return { ...s, y: +v.fix.slice(0, 4), d: v.fix.slice(5) }; }
  if (other.length) { second.disagree.push([...say, other.join(' / ')]); return null; }
  if (v.ok) { if (s.d === '01-01' && v.src !== 'ko+en') { second.firstOfJanuary.push(say); return null; } second.agree++; return s; }
  if (Rest.found[s.q]) { second.onGroupPage++; return s; }
  second.notFound.push(say); return null;
};
const alive = D.stars.filter((s) => !s.x && s.y >= Y0).map(settled).filter(Boolean), nameCount = new Map();
// a name alone joins an answer to a person only when nobody else could be meant: one bearer here, no bracket in the title of their page, and no other
// birth year at GenRank's own name of that address
const yearAt = new Map(S.names.filter((n) => n.b === '출생').map((n) => [n.slug, n.y])), slugBy = new Map(); if (fs.existsSync(hmPath)) for (const [name, slug] of JSON.parse(fs.readFileSync(hmPath, 'utf8')).e) slugBy.set(name, slug);
const noOther = (s, n) => { const t = V[s.q] && V[s.q].t, y = yearAt.get(slugBy.get(n)); if (y && y !== s.y) return false; return !t || t === n || (y === s.y) || (s.g || []).some((x) => x[3] && !x[1]); };
// one person entered twice in the public data (the same name, the same day of the same year) stands once: the entry that says more, with the groups of both
{ const by = new Map(), says = (s) => (s.a ? 8 : 0) + (s.g || []).length * 2 + (s.en ? 1 : 0); for (const s of [...alive]) { const k = [clean(s.n), s.y, s.d].join('|'), t = by.get(k); if (!t) { by.set(k, s); continue; } const [a, b] = says(s) > says(t) ? [s, t] : [t, s]; a.g = [...(a.g || []), ...(b.g || []).filter((x) => !(a.g || []).some((z) => z[4] === x[4]))]; a.en = a.en || b.en; a.o = a.o || b.o; alive.splice(alive.indexOf(b), 1); by.set(k, a); second.twice.push([a.q, b.q, a.n]); } }
for (const s of alive) { const n = clean(s.n); nameCount.set(n, (nameCount.get(n) || 0) + 1); }
const KO_OCC = { singer: '가수', 'pop singer': '가수', 'singer-songwriter': '가수', rapper: '래퍼', actor: '배우', 'film actor': '배우', 'television actor': '배우', 'stage actor': '배우', 'musical theatre actor': '배우', 'character actor': '배우', dancer: '댄서', 'ballet dancer': '무용가', model: '모델', 'fashion model': '모델', 'advertising model': '모델', comedian: '희극인', 'television presenter': '방송인', 'television personality': '방송인', announcer: '아나운서' };
const ORDER = ['가수', '배우', '래퍼', '희극인', '방송인', '아나운서', '모델', '댄서', '무용가'], OCC = ORDER, rep = { stars: 0, called: 0, inCalledGroup: 0, inAnswers: 0, passedAway: D.stars.filter((s) => s.x).length };
// Korean names written the Czech way (Či Kon-u) are not how anyone would look for them
const latin = (s) => { const t = s.en ? clean(s.en).replace(/\u2011/g, '-') : ''; return !t || (hasHangul(s.n) && /[čČžŽ]|tchä/.test(t)) ? 0 : t; };
// A member is often called with the group beside the name ("BTS 뷔", "우지 (세븐틴)", "하이드 (HYDE)"), or shares the name with someone else on the tree.
// What can be told apart is counted; what cannot is marked, and the page then says nothing of how often that person was called.
const flat = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), HAZY = /^(가수|래퍼|배우|인물|아티스트|뮤지션|.*가수·?.*|.*래퍼.*|.*배우.*)$/;
const called = hmInfo ? JSON.parse(fs.readFileSync(hmPath, 'utf8')).e.map(([name, slug, c, k]) => { const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(name); return { c, k, slug, all: flat(name), a: flat(m ? m[1] : name), b: m ? flat(m[2]) : '', note: m ? m[2] : '', words: String(name).split(/\s+/).map(flat) }; }) : [];
function soloOf(s, n) {
  const gs = (s.g || []).filter((x) => x[3] && !x[1]); if (!gs.length || !called.length) return null;
  const ks = new Set([flat(n), flat(s.en && clean(s.en)), flat(H.en[s.q])].filter(Boolean)), gn = new Set(gs.flatMap((x) => [x[0], x[2], H.en[x[4]], ...((D.alias || {})[x[4]] || [])]).map(flat).filter(Boolean)), full = /^[가-힣]{3,}$/.test(n); let hazy = false;
  for (const e of called) {
    if (e.b && ks.has(e.a) && (gn.has(e.b) || ks.has(e.b) || [...gn].some((g) => g.length > 1 && e.b.startsWith(g)))) return e; if (e.b && full && ks.has(e.b)) return e;
    if (e.words.length === 2 && ks.has(e.words[1]) && gn.has(e.words[0])) return e;
    if (ks.has(e.all)) { if (full && alive.filter((x) => clean(x.n) === n).length === 1) return e; hazy = true; }
    else if (e.b && ks.has(e.a) && HAZY.test(e.note)) hazy = true;
  }
  return hazy ? 'hazy' : null;
}
const rows = alive.map((s) => {
  const n = clean(s.n), en = H.en[s.q] || latin(s), g = (s.g || []).filter((x) => !x[1]).sort((a, b) => b[3] - a[3])[0], occ = [...new Set((s.o || []).map((o) => KO_OCC[o]).filter(Boolean))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0];
  let f = 0; if (s.a) f |= 1; if ((s.g || []).some((x) => x[3] && !x[1])) f |= 2;
  let ai = (s.a && hm.get('slug:' + s.a.slug)) || (nameCount.get(n) === 1 && noOther(s, n) && hm.get('name:' + n)) || (s.a && hm.get('name:' + s.a.n)) || null; if (!ai) { const e = soloOf(s, n); if (e === 'hazy') { f |= 8; rep.hazy = (rep.hazy || []).concat(n); } else if (e) { ai = [e.c, e.k, e.slug]; rep.besides = (rep.besides || []).concat(`${n} ${e.c}`); } } if (ai) f |= 4;
  rep.stars++; if (f & 1) rep.called++; if (f & 2) rep.inCalledGroup++; if (f & 4) rep.inAnswers++;
  const gr = g && g[4] && week.get(g[4]), gko = g ? hangulFirst(gr && gr.n, g[0], gr && gr.ko) : 0, gen = g ? H.en[g[4]] || clean((gr && gr.en) || g[2] || '') : 0;
  const row = [n, en && en !== n ? en : 0, s.y, s.d, gko || 0, gen && gen !== gko ? gen : 0, s.a ? s.a.slug : 0, ai ? ai[0] : 0, ai ? ai[1] : 0, f, occ ? OCC.indexOf(occ) : -1, s.q]; if (!row[6] && ai) { row[12] = 0; row[13] = ai[2]; }      // 13: GenRank's own address of a name that is in the answers but not in this week's ranking
  return row;
});
rows.sort((a, b) => a[3].localeCompare(b[3]) || a[2] - b[2] || a[0].localeCompare(b[0], 'ko'));
// the groups: every group with two or more members on the tree (people who are in it now). A group GenRank names this week carries its
// place in GenRank's category (the order in which AI recommends, not a measure of quality or sales) and its count in the week's answers.
const at = new Map(rows.map((r, i) => [r[11], i])), gmap = new Map();
for (const s of alive) for (const x of s.g || []) { if (x[1] || !x[4]) continue; if (!gmap.has(x[4])) gmap.set(x[4], { q: x[4], ko: x[0], en: x[2], m: [] }); gmap.get(x[4]).m.push(at.get(s.q)); }
const groups = [];
for (const g of gmap.values()) {
  if (g.m.length < 2) continue; const w = week.get(g.q), ko = hangulFirst(w && w.n, g.ko, w && w.ko), en = H.en[g.q] || clean((w && w.en) || g.en || ''), ai = w ? hm.get('slug:' + w.slug) || hm.get('name:' + w.n) || null : null;
  g.m.sort((a, b) => rows[a][2] - rows[b][2] || rows[a][3].localeCompare(rows[b][3]));
  groups.push([g.q, ko, en && en !== ko ? en : 0, w && w.y ? w.y : 0, w && w.d ? w.d : 0, w ? w.slug : 0, w ? 1 : 0, ai ? ai[0] : 0, ai ? ai[1] : 0, w ? w.cat : 0, w ? w.r : 0, g.m, Math.max(g.m.length, (D.totals || {})[g.q] || 0), w ? w.catKey : 0, ((D.alias || {})[g.q] || []).filter((x) => x !== ko && x !== en).slice(0, 8).join('|') || 0]);
}
groups.sort((a, b) => b[6] - a[6] || a[1].localeCompare(b[1], 'ko'));
// the tree a first visit opens on: the group that stands first in GenRank's music artists this week
const top = (() => { let best = -1; groups.forEach((g, i) => { if (!g[6] || g[13] !== 'content-music') return; if (best < 0 || g[10] < groups[best][10]) best = i; }); if (best < 0) groups.forEach((g, i) => { if (g[6] && (best < 0 || g[7] > groups[best][7])) best = i; }); return best; })();
rep.groups = groups.length; rep.groupsOnGenRank = groups.filter((g) => g[6]).length; rep.groupsWithDay = groups.filter((g) => g[4]).length; rep.top = top >= 0 ? groups[top].slice(0, 11) : null;
rep.second = second;
const days = new Set(rows.map((r) => r[3])), calledDays = new Set(rows.filter((r) => r[9] & 7).map((r) => r[3]));
rep.days = days.size; rep.calledDays = calledDays.size; rep.left = D.left; rep.counted = D.counted; rep.week = S.week; rep.answers = hmInfo;
const head = { made: D.made, week: S.week.start, names: S.names.length, Y0, bark, by, occ: OCC, answers: hmInfo ? { n: hmInfo.answers, q: hmInfo.questions, week: hmInfo.week, ais: hmInfo.ais } : null, src: 'https://www.genrank.com/ko-kr/', wd: 'https://www.wikidata.org/wiki/' };
// pages of their own: every group, and everyone GenRank or the week's answers name. The address is GenRank's word for the name where there is one.
const taken = new Set(), slugOf = (want, y) => { let t = String(want).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'x'; if (taken.has(t)) t += '-' + y; while (taken.has(t)) t += '-2'; taken.add(t); return t; };
for (const g of groups) g[15] = slugOf(g[2] && /^[\x20-\x7e]+$/.test(g[2]) ? g[2] : g[1], g[3] || 'g'); taken.clear();
for (const r of [...rows].sort((a, b) => b[7] - a[7])) if (r[9] & 7) r[12] = slugOf(r[1] && /^[\x20-\x7e]+$/.test(r[1]) ? r[1] : r[0], r[2]);
// people the week names who were born on the very same day of the same year: seen only when names stand on their birthdays
const born = new Map(); for (const r of rows) if (r[9] & 7) (born.get(r[2] + r[3]) || born.set(r[2] + r[3], []).get(r[2] + r[3])).push(r); const twins = [...born.values()].filter((a) => a.length > 1).sort((a, b) => b.reduce((s, r) => s + r[7] + (r[9] & 2 ? 6 : 0), 0) - a.reduce((s, r) => s + r[7] + (r[9] & 2 ? 6 : 0), 0)); head.twins = twins.length; rep.twins = twins.length;
const row = (g, m) => [...g.slice(0, 11), m || g[11], g[12], g[14], g[15]];
const out = { ...head, stars: rows, groups: groups.map((g) => row(g)), top };
// the first screen does not wait for everyone: a small file with the first tree's own people comes first
const door = ['방탄소년단', '리센느'].map((n) => groups.findIndex((g) => g[1] === n && g[6])).filter((i) => i >= 0), doorS = ['임영웅'].map((n) => rows.findIndex((r) => r[0] === n && r[6])).filter((i) => i >= 0), few = [...new Set([...door.flatMap((i) => groups[i][11]), ...doorS])]; out.door = door; out.doorS = doorS;      // the three names the page opens with, two groups and one who stands alone: the maker's choice, not a place in any list
const first = door.length ? { ...head, partial: 1, count: rows.length, stars: few.map((i) => rows[i]), groups: door.map((i) => { const g = groups[i]; return row(g, g[11].map((x) => few.indexOf(x))); }), top: 0, door: door.map((_, i) => i), doorS: doorS.map((i) => few.indexOf(i)) } : null;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(out)); fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rep, null, 1));
if (first) fs.writeFileSync(path.join(OUT, 'first.json'), JSON.stringify(first));
// every character the page may have to set: for the font subsets
const chars = new Set(); for (const r of rows) for (const t of [r[0], r[1], r[4], r[5]]) if (t) for (const c of t) chars.add(c);
for (const g of groups) for (const t of [g[1], g[2], g[9]]) if (t) for (const c of t) chars.add(c);
fs.writeFileSync(path.join(OUT, 'names.chars.txt'), [...chars].sort().join(''));
console.log(JSON.stringify({ ...rep, left: undefined, counted: undefined }), 'bytes', fs.statSync(path.join(OUT, 'data.json')).size, 'chars', chars.size);
