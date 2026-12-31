// 「등짝」: walks every thing of the list through its two questions and writes down what mom would say. usage: node scripts/dj/rows.mjs [out.json]
import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(new URL('../../dj/index.html', import.meta.url), 'utf8');
const a = html.indexOf('// ───── the things ─────'), b = html.indexOf('const WORD = { slap:'); if (a < 0 || b < 0) throw new Error('anchors');
const ctx = { globalThis: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../../dj/lex.js', import.meta.url), 'utf8'), ctx);
vm.runInContext(html.slice(a, b) + '\n;globalThis.X = { KINDS, TREE, RULES, WORDS, JOKES, wd, lab, ruleOf, kindOf, KEYS, J, verb, idsOf };', ctx);
const { KINDS, TREE, RULES, JOKES, wd, lab, kindOf, KEYS, idsOf } = ctx.globalThis.X, LEX = ctx.globalThis.DJLEX;
const bad = [], rows = []; const ok = (s, where) => { if (typeof s !== 'string' || !s.trim() || /undefined|NaN|\[object|null/.test(s)) bad.push(where + ' → ' + String(s)); return s; };
function walk(K, label, branch) {
  if (K.safe) { rows.push({ thing: label, branch, q1: '', a1: '', q2: '', a2: '', hand: 'pet', joke: JOKES.safe[0], so: RULES.safe.so, last: '필요한 만큼만 사.' }); return; }
  const T = TREE[K.tree]; if (!T) return bad.push(label + ' no tree ' + K.tree);
  const [q1, as] = T.q1;
  for (const x of as) { const [q2, bs0] = T.q2[x], bs = idsOf(K, bs0); for (const y of bs) { const key = x + '.' + y; if (!RULES[key]) { bad.push(label + ' no rule ' + key); continue; }
    const R = { ...RULES[key], ...((K.r && K.r[key]) || {}) }, pool = R.jokes || [].concat((K.joke && K.joke[key]) || [], JOKES[key] || []);
    const row = { thing: label, branch, q1: ok(wd(K, q1), label + ' q1'), a1: ok(wd(K, x), label + ' ' + x), q2: ok(wd(K, q2), label + ' ' + q2), a2: ok(wd(K, y), label + ' ' + y), hand: R.v, jokes: pool.map((j, i) => ok(lab(j, K), label + ' joke ' + key + i)), so: ok(lab(R.so, K), label + ' so ' + key), last: (R.ok ? '이러면 사: ' : '살 때는: ') + ok(lab(R.ok || R.then, K), label + ' last ' + key), fact: K.fact ? K.fact.t : '' };
    if (!pool.length) bad.push(label + ' no joke ' + key); rows.push(row); } }
}
LEX.forEach((e) => { const rich = e[3].id && KINDS[e[3].id]; walk(rich ? KINDS[e[3].id] : kindOf(e, e[0]), e[0], e[1]); });
walk(kindOf(LEX[0], LEX[0][0], true), LEX[0][0] + ' (선물)', 'G'); walk(KINDS.etc, '그 밖의 것', 'R');
const tally = {}; for (const r of rows) { const k = r.branch; tally[k] = tally[k] || { slap: 0, tok: 0, pet: 0 }; tally[k][r.hand]++; }
console.log('things', LEX.length, 'rows', rows.length, 'rules', KEYS.length, 'problems', bad.length); bad.slice(0, 30).forEach((x) => console.log('  ', x)); console.log(JSON.stringify(tally));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(rows));
if (process.env.SHOW) for (const r of rows.filter((r) => process.env.SHOW.split(',').includes(r.thing))) console.log(`[${r.thing}] ${r.q1} “${r.a1}” → ${r.q2} “${r.a2}” ⇒ ${r.hand} | ${(r.jokes || [r.joke]).join(' / ')} | ${r.so} | ${r.last}`);
