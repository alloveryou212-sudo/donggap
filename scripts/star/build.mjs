// Makes star/data.json: the tree (how many of the week's names were born each year) and the people who stand on it.
// usage: node scripts/star/build.mjs [stars.json from the pull] [answers file, optional] [out dir]
// - the tree: data/site.json, the week GenRank measured (every kind of name; a ring's width is their number, as on the whole site)
// - the people: data/stars.json (scripts/idol/pull.mjs: Wikidata, one birth date to the day). People who have passed away are not put in.
// - which names AI called: a name that is in this week's GenRank rankings (joined by its Wikidata item), a member of a group that is,
//   and, when the answers file is there, how many of the week's answers and how many of the six AIs named it (joined by GenRank's own
//   address of the name, or by the name when exactly one person on the tree bears it).
import fs from 'node:fs';
import path from 'node:path';
const [starsPath = 'data/stars.json', hmPath = 'data/hm-week.json', OUT = 'star'] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync('data/site.json', 'utf8')), D = JSON.parse(fs.readFileSync(starsPath, 'utf8'));
const Y0 = 1900, bark = S.bark, by = Array.from({ length: bark - Y0 + 1 }, () => 0);
for (const n of S.names) if (n.y >= Y0 && n.y <= bark) by[n.y - Y0]++;
const clean = (s) => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
// answers of the week (Korean questions about music and entertainment): name or address -> [answers, AIs]
const hm = new Map(); let hmInfo = null;
if (fs.existsSync(hmPath)) {
  const rows = JSON.parse(fs.readFileSync(hmPath, 'utf8')), lang = rows.find((r) => r.t === 'lang' && r.l === 'ko');
  hmInfo = lang ? { answers: lang.n, questions: lang.nq, week: lang.weeks?.[0]?.[0], models: lang.models } : null;
  for (const r of rows) if (r.t === 'e' && r.l === 'ko') { const pairs = r.d[2], e = [pairs.length / 2, new Set(pairs.filter((_, i) => i % 2)).size]; hm.set('slug:' + r.d[1], e); if (!hm.has('name:' + r.d[0])) hm.set('name:' + r.d[0], e); else hm.set('name:' + r.d[0], null); }
}
const alive = D.stars.filter((s) => !s.x && s.y >= Y0), nameCount = new Map();
for (const s of alive) { const n = clean(s.n); nameCount.set(n, (nameCount.get(n) || 0) + 1); }
const KO_OCC = { singer: '가수', 'pop singer': '가수', 'singer-songwriter': '가수', rapper: '래퍼', actor: '배우', 'film actor': '배우', 'television actor': '배우', 'stage actor': '배우', 'musical theatre actor': '배우', 'character actor': '배우', dancer: '댄서', 'ballet dancer': '무용가', model: '모델', 'fashion model': '모델', 'advertising model': '모델', comedian: '희극인', 'television presenter': '방송인', 'television personality': '방송인', announcer: '아나운서' };
const ORDER = ['가수', '배우', '래퍼', '희극인', '방송인', '아나운서', '모델', '댄서', '무용가'], OCC = ORDER, rep = { stars: 0, called: 0, inCalledGroup: 0, inAnswers: 0, passedAway: D.stars.filter((s) => s.x).length };
const rows = alive.map((s) => {
  const n = clean(s.n), en = s.en ? clean(s.en) : 0, g = (s.g || []).filter((x) => !x[1]).sort((a, b) => b[3] - a[3])[0], occ = [...new Set((s.o || []).map((o) => KO_OCC[o]).filter(Boolean))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0];
  let f = 0; if (s.a) f |= 1; if ((s.g || []).some((x) => x[3] && !x[1])) f |= 2;
  const ai = (s.a && hm.get('slug:' + s.a.slug)) || (nameCount.get(n) === 1 && hm.get('name:' + n)) || (s.a && hm.get('name:' + s.a.n)) || null; if (ai) f |= 4;
  rep.stars++; if (f & 1) rep.called++; if (f & 2) rep.inCalledGroup++; if (f & 4) rep.inAnswers++;
  return [n, en && en !== n ? en : 0, s.y, s.d, g ? clean(g[0]) : 0, g && g[2] ? clean(g[2]) : 0, s.a ? s.a.slug : 0, ai ? ai[0] : 0, ai ? ai[1] : 0, f, occ ? OCC.indexOf(occ) : -1, s.q];
});
rows.sort((a, b) => a[3].localeCompare(b[3]) || a[2] - b[2] || a[0].localeCompare(b[0], 'ko'));
const days = new Set(rows.map((r) => r[3])), calledDays = new Set(rows.filter((r) => r[9] & 7).map((r) => r[3]));
rep.days = days.size; rep.calledDays = calledDays.size; rep.left = D.left; rep.counted = D.counted; rep.week = S.week; rep.answers = hmInfo;
const out = { made: D.made, week: S.week.start, names: S.names.length, Y0, bark, by, occ: OCC, answers: hmInfo ? { n: hmInfo.answers, q: hmInfo.questions, week: hmInfo.week, ais: hmInfo.models.length } : null, src: 'https://www.genrank.com/ko-kr/', wd: 'https://www.wikidata.org/wiki/', stars: rows };
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(out)); fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rep, null, 1));
// every character the page may have to set: for the font subsets
const chars = new Set(); for (const r of rows) for (const t of [r[0], r[1], r[4], r[5]]) if (t) for (const c of t) chars.add(c);
fs.writeFileSync(path.join(OUT, 'names.chars.txt'), [...chars].sort().join(''));
console.log(JSON.stringify({ ...rep, left: undefined, counted: undefined }), 'bytes', fs.statSync(path.join(OUT, 'data.json')).size, 'chars', chars.size);
