// Dev: stills of the tree and of the keepsake picture, drawn in Node with the same code the page uses.
// usage: node scripts/star/still.mjs <out-dir> [star or group name] [fan year | -] [fan name] [member whose birthday it is | g]
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { famOf, scaleOf, specOf, drawTree, drawCard, REACH } from '../../star/draw.js';
const [OUT = 'out/star', who = '방탄소년단', fy = '1995', fn = '포동', evWho = '제이홉'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
for (const [f, fam] of [['Pretendard-Black', 'G900'], ['Pretendard-Bold', 'G700'], ['Pretendard-Medium', 'G500'], ['NotoSerifKR-Black.hanja', 'S900'], ['SofiaSansExtraCondensed-Black', 'D900']]) GlobalFonts.registerFromPath(`fonts-src/${f}.woff2`, fam);
// this canvas picks a face by family name only, so each weight is a family of its own here
const patch = (ctx) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'font'); Object.defineProperty(ctx, 'font', { set(v) { d.set.call(this, v.replace(/^(\d+) ([\d.]+px) .*DG (Gothic|Serif|Digits).*$/, (m, w, s, k) => `${s} ${k === 'Gothic' ? 'G' + (w >= 800 ? 900 : w >= 600 ? 700 : 500) : k === 'Serif' ? 'S900' : 'D900'}`)); }, get() { return d.get.call(this); } }); return ctx; };
const F = { gothic: "'DG Gothic'", serif: "'DG Serif'", digits: "'DG Digits'" };
const D = JSON.parse(fs.readFileSync('star/data.json', 'utf8')), G = D.groups.find((g) => g[1] === who || g[2] === who), S = G ? null : D.stars.find((r) => r[0] === who && (r[9] & 7)) || D.stars.find((r) => r[0] === who);
const by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0];
const ny = 2027, fans = fy === '-' ? [] : [{ y: +fy, label: fn }], members = G ? G[11].map((i) => D.stars[i]) : [], evM = G && evWho !== 'g' ? members.find((r) => r[0] === evWho) : null;
const fam = famOf(evM ? evM[2] : G ? G[3] || members[0][2] : S[2]), base = { kind: G ? 'g' : 's', star: S ? { y: S[2], label: S[0] } : null, members: members.map((r) => ({ y: r[2], label: r[0] })), fans, ny, evY: evM ? evM[2] : null, Y0: D.Y0, by };
const nth = evM ? ny - evM[2] : G ? ny - G[3] : ny - S[2];
for (const [name, wrap, ghost] of [['wait', 0, true], ['wrap', 0.55, false], ['after', 1, false]]) {
  const w = 350, k = 3, c = createCanvas(w * k, w * k), ctx = patch(c.getContext('2d')); ctx.scale(k, k); ctx.fillStyle = fam.field; ctx.fillRect(0, 0, w, w);
  const sp = specOf({ ...base, fanA: wrap >= 1 ? 1 : 0 }), sc = scaleOf({ ...sp.scale, R: (w / 2 - 2) / REACH }), id = G ? G[0] : S[11];
  drawTree(ctx, { cx: w / 2, cy: w / 2, id, fam, sc, rings: sp.rings, wrap, ghost, fanA: wrap >= 1 ? 1 : 0, evLabel: `${nth}번째`, fonts: F });
  fs.writeFileSync(path.join(OUT, `tree-${name}.png`), c.toBuffer('image/png'));
}
const c = createCanvas(1080, 1350), ctx = patch(c.getContext('2d')), sp = specOf({ ...base, fanA: 1 });
drawCard(ctx, { fam, fonts: F, name: G ? G[1] : S[0], en: (G ? G[2] : S[1]) || null, date: '2027. 2. 18. 0시', zone: '한국 시각', tree: { id: G ? G[0] : S[11], scale: sp.scale, rings: sp.rings, evLabel: `${nth}번째` },
  lines: { brand: '동갑내기', kicker: evM ? `${evM[0]}, ${nth}번째 생일` : `${nth}번째 나이테`, fanLine: fans.length ? `${fans[0].label} · ${fans[0].y}년 테에 서 있었음` : '', ai: `이번 주 AI 답 ${D.answers.n}편 가운데 ${G ? G[7] : S[7]}편이 부른 이름`, source: '출처: GenRank.com · 12월 27일 주 · 이름과 생일: Wikidata', note: '비공식 팬 그림 · 본인, 소속사와 관계없음', stamp: '미리 보기' } });
fs.writeFileSync(path.join(OUT, 'card.png'), c.toBuffer('image/png'));
console.log(OUT, G ? G.slice(0, 5).join(' ') : S.slice(0, 6).join(' '), fam.key);
