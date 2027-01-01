// Dev: stills of the tree and of the keepsake picture, drawn in Node with the same code the page uses.
// usage: node scripts/star/still.mjs <out-dir> [star name] [fan year] [fan name]
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { famOf, scaleOf, drawTree, drawCard } from '../../star/draw.js';
const [OUT = 'out/star', who = '지수', fy = '1988', fn = '포동'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
for (const [f, fam] of [['Pretendard-Black', 'G900'], ['Pretendard-Bold', 'G700'], ['Pretendard-Medium', 'G500'], ['NotoSerifKR-Black.hanja', 'S900'], ['SofiaSansExtraCondensed-Black', 'D900']]) GlobalFonts.registerFromPath(`fonts-src/${f}.woff2`, fam);
// this canvas picks a face by family name only, so each weight is a family of its own here
const patch = (ctx) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'font'); Object.defineProperty(ctx, 'font', { set(v) { d.set.call(this, v.replace(/^(\d+) ([\d.]+px) .*DG (Gothic|Serif|Digits).*$/, (m, w, s, k) => `${s} ${k === 'Gothic' ? 'G' + (w >= 800 ? 900 : w >= 600 ? 700 : 500) : k === 'Serif' ? 'S900' : 'D900'}`)); }, get() { return d.get.call(this); } }); return ctx; };
const F = { gothic: "'DG Gothic'", serif: "'DG Serif'", digits: "'DG Digits'" };
const D = JSON.parse(fs.readFileSync('star/data.json', 'utf8')), S = D.stars.find((r) => r[0] === who && (r[9] & 7)) || D.stars.find((r) => r[0] === who);
const by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0];
const fam = famOf(S[2]), ny = 2027, fan = fy === '-' ? null : { n: fn, y: +fy };
const open = { [S[2]]: 0.135, [ny]: 0.11 }; if (fan && fan.y !== S[2]) open[fan.y] = 0.125;
for (const [name, wrap, ghost] of [['wait', 0, true], ['wrap', 0.55, false], ['after', 1, false]]) {
  const w = 350, k = 3, c = createCanvas(w * k, w * k), ctx = patch(c.getContext('2d')); ctx.scale(k, k); ctx.fillStyle = fam.field; ctx.fillRect(0, 0, w, w);
  const sc = scaleOf({ Y0: D.Y0, Y1: ny, from: Math.min(S[2], fan ? fan.y : S[2]), by, open, R: w / 2 - 6 });
  drawTree(ctx, { cx: w / 2, cy: w / 2, fam, sc, star: { y: S[2], label: S[0] }, fans: fan && fan.y !== S[2] ? [{ y: fan.y, label: fan.n, a: wrap >= 1 ? 1 : 0 }] : [], now: ny, wrap, ghost, nowLabel: '서른두 번째', fonts: F });
  fs.writeFileSync(path.join(OUT, `tree-${name}.png`), c.toBuffer('image/png'));
}
const c = createCanvas(1080, 1350), ctx = patch(c.getContext('2d'));
drawCard(ctx, { fam, fonts: F, star: { name: S[0], en: S[1] || null, y: S[2] }, date: '2027. 1. 3. 0시', zone: '한국 시각', fan: fan ? { name: fan.n, y: fan.y } : null, scale: { Y0: D.Y0, Y1: ny, from: Math.min(S[2], fan ? fan.y : S[2]), by, open },
  lines: { brand: '동갑내기', kicker: '서른두 번째 나이테', nowLabel: '서른두 번째', fanLine: fan ? `${fan.n} · ${fan.y}년 테에 서 있었음` : '', ai: S[9] & 4 ? `이번 주 AI 답 ${D.answers.n}편 가운데 ${S[7]}편이 부른 이름` : '', source: '출처: GenRank.com · 12월 27일 주 · 이름과 생일: Wikidata', note: '비공식 팬 그림 · 본인, 소속사와 관계없음', stamp: '미리 보기' } });
fs.writeFileSync(path.join(OUT, 'card.png'), c.toBuffer('image/png'));
console.log(OUT, S.slice(0, 6).join(' '));
