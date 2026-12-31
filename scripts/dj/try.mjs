// 「등짝」: what mom makes of a product name, without a browser.
// usage: node scripts/dj/try.mjs "상품 이름" [--gift] [--short]    (several names: one per argument)
// It takes the name as the name line of a capture (the letters already read), tells the thing, and prints every path of the two questions.
import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(new URL('../../dj/index.html', import.meta.url), 'utf8');
const a = html.indexOf('// ───── the things ─────'), b = html.indexOf('const WORD = { slap:'); if (a < 0 || b < 0) throw new Error('anchors');
const ctx = { console }; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['lex.js', 'tell.js']) vm.runInContext(fs.readFileSync(new URL('../../dj/' + f, import.meta.url), 'utf8'), ctx);
vm.runInContext(html.slice(a, b) + '\n;globalThis.X = { KINDS, TREE, RULES, JOKES, wd, lab, kindOf, J, idsOf };', ctx);
const { KINDS, TREE, RULES, JOKES, wd, lab, kindOf, J, idsOf } = ctx.X, LEX = ctx.DJLEX, NOSAY = ctx.DJLEX_NOSAY, T = ctx.DJTELL;
// the name laid out as a reader would hand it over: letters as wide as they are tall, a real gap between words (so words are not glued), the price under it
const asLine = (title) => { const h = 0.016, cw = h * (1560 / 720) * 0.9, out = []; let x = 0.03; for (const t of title.trim().split(/\s+/)) { const w = [...t].reduce((n, ch) => n + (/[가-힣]/.test(ch) ? 1 : 0.55), 0) * cw; out.push({ t, c: 92, x0: x, y0: 0.5, x1: x + w, y1: 0.5 + h, h, ln: 1 }); x += w + cw * 0.45; }
  return out.concat([{ t: '89,000원', c: 92, x0: 0.03, y0: 0.53, x1: 0.2, y1: 0.546, h: 0.016, ln: 2 }]); };
const args = process.argv.slice(2), gift = args.includes('--gift'), short = args.includes('--short'), HAND = { slap: '찰싹', tok: '톡', pet: '쓰담쓰담' };
for (const title of args.filter((x) => !x.startsWith('--'))) {
  const r = T.tell(asLine(title), { w: 720, h: 1560 });
  console.log(`\n■ "${title}"`);
  if (!r.name) { console.log('  엄마: "이게 뭔데?" (물건 낱말을 못 찾음 → 내가 고르거나 적음. 적은 이름이 사전에 없으면 「하나면 되는 것」 물음으로 감)'); continue; }
  const e = r.entry, say = r.exact && /^[가-힣 ]{2,}$/.test(r.word) && !NOSAY.has(r.word) ? r.word : e[0], br = e[1];
  console.log(`  엄마: "${r.sure ? `${J(say, '이네', '네')}?${'WBC'.includes(br) ? ' 또?' : ''}` : `혹시 ${J(say, '이야', '야')}?`}"  (사전의 물건: ${e[0]}, 갈래 ${br}${gift ? ', 선물로' : ''}, 읽은 낱말 ‘${r.word}’, ${r.sure ? '확실' : '자신 없음'}${r.others.length ? ', 다른 후보: ' + r.others.join(', ') : ''})`);
  if (short) continue;
  const K = !gift && e[3].id && KINDS[e[3].id] ? KINDS[e[3].id] : kindOf(e, say, gift);
  if (K.safe) { console.log('  → 말리지 않는 물건: "그건 엄마가 말릴 물건이 아니야." → 쓰담쓰담'); continue; }
  const Tr = TREE[K.tree], [q1, as] = Tr.q1; console.log(`  물음 1: ${wd(K, q1)}`);
  for (const x of as) { const [q2, bs0] = Tr.q2[x], bs = idsOf(K, bs0); console.log(`   “${wd(K, x)}” → 물음 2: ${wd(K, q2)}`);
    for (const y of bs) { const key = x + '.' + y, R = { ...RULES[key], ...((K.r && K.r[key]) || {}) }, pool = R.jokes || [].concat((K.joke && K.joke[key]) || [], JOKES[key] || []);
      console.log(`      “${wd(K, y)}” ⇒ ${HAND[R.v]} | 엄마 말: ${pool.map((j) => lab(j, K)).join(' / ')} | 그래서: ${lab(R.so, K)} | ${R.ok ? '이러면 사' : '살 때는'}: ${lab(R.ok || R.then, K)}${K.fact ? ' | 사면: ' + K.fact.t : ''}`); } }
}
