// Concept sheets, not part of the site: three ways the next build could keep people coming back, drawn with the site's own type and this week's names.
// usage: node scripts/dev/concept3.mjs <serif-extra.ttf> <out-dir> [1|2|3|all]
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { initFonts, ROOT } from '../lib/env.mjs';
import { createKit, runWidth, flat, arcRun, TX, NUM, HJ } from '../../src/core/kit.js';
import { buildModel } from '../../src/core/model.js';
import { gz, PAL, INK, BONE } from '../../src/core/ganzhi.js';

initFonts();
GlobalFonts.registerFromPath(process.argv[2], 'SerifX');
const OUT = process.argv[3] || 'out/concepts', WHICH = process.argv[4] || 'all';
fs.mkdirSync(OUT, { recursive: true });
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8')), Y0 = 1900, Y1 = S.bark;
const model = buildModel({ names: S.names, week: S.week, Y1, undated: S.undated_count }), L = createKit(model);
const TAU = Math.PI * 2, W = 390, H = 844, M = 20, SC = 3;
const NIGHT = '#0B0A09', WOOD = '#171512', DIM = (a) => `rgba(242,238,228,${a})`;
const cnt = (y) => (model.namesOf[y] || []).length;
const between = (a, b) => { let n = 0; for (let y = Math.min(a, b) + 1; y < Math.max(a, b); y++) n += cnt(y); return n; };
const comma = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ---------- small tools
const line = (ctx, segs, x, y, color, align = 'left') => { const w = runWidth(ctx, segs); flat(ctx, segs, align === 'left' ? x + w / 2 : align === 'right' ? x - w / 2 : x, y, color); return w; };
const K = (s, size, w = 'Black', tr) => [s, `${size}px Pre${w}`, tr ?? -size * 0.045];
const pill = (ctx, x, y, w, h, fill, stroke, lw = 1.4) => { ctx.save(); ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } ctx.restore(); };
const rr = (ctx, x, y, w, h, r, fill, stroke, lw = 1.2) => { ctx.save(); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } ctx.restore(); };
const rule = (ctx, x0, x1, y, c, lw = 0.6) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore(); };
const dot = (ctx, x, y, r, c, stroke) => { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (c) { ctx.fillStyle = c; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } ctx.restore(); };
const arrowE = (ctx, x, y, c, s = 7, lw = 1.8) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x + s * 0.25, y - s * 0.72); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.25, y + s * 0.72); ctx.stroke(); ctx.restore(); };
const plus = (ctx, x, y, c, s = 6, lw = 2) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke(); ctx.restore(); };
const brand = (ctx, fg = BONE) => { line(ctx, [['同甲', '19px SerifBlack', -0.4], K('  동갑내기', 13.5, 'Bold', -0.3)], M, 40, fg); line(ctx, [TX('출처: GenRank.com  ·  ', 11, 'SemiBold'), ...L.weekSegs()], W - M, 40, fg, 'right'); };
const swatch = (year) => { const g = gz(year); return g.e === 4 ? { bg: '#000000', fg: BONE, rim: DIM(0.9) } : { bg: g.pal.bg, fg: g.pal.fg, rim: null }; };

// ---------- the tree at night: every year a hair-thin ring, real thickness by this week's names; a lit ring is a person's year, opened wide and filled with its 천간 colour
function tree(ctx, cx, cy, R, o = {}) {
  const lit = o.lit || {}, pith = o.pith ?? 7, wSum = Object.values(lit).reduce((a, b) => a + b, 0);
  let nat = 0; for (let y = Y0; y <= Y1; y++) if (!lit[y]) nat += 1 + cnt(y) * 0.045;
  const k = (R - pith - wSum) / nat, top = {}, bot = {}; let r = pith;
  for (let y = Y0; y <= Y1; y++) { bot[y] = r; r += lit[y] ? lit[y] : (1 + cnt(y) * 0.045) * k; top[y] = r; }
  ctx.save();
  if (o.clip) { ctx.beginPath(); ctx.rect(...o.clip); ctx.clip(); }
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = o.wood || WOOD; ctx.fill();
  // the grain
  for (let y = Y0; y <= Y1; y++) {
    if (lit[y] || lit[y + 1]) continue;
    const dec = (y + 1) % 10 === 0; ctx.beginPath(); ctx.arc(cx, cy, top[y], 0, TAU); ctx.strokeStyle = DIM(dec ? (o.grainDec ?? 0.34) : (o.grain ?? 0.13)); ctx.lineWidth = dec ? 0.5 : 0.36; ctx.stroke();
  }
  // lit rings
  for (const y of Object.keys(lit).map(Number)) {
    const s = swatch(y), a = o.alpha?.[y] ?? 1; ctx.save(); ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(cx, cy, (top[y] + bot[y]) / 2, 0, TAU); ctx.strokeStyle = s.bg; ctx.lineWidth = top[y] - bot[y]; ctx.stroke();
    if (s.rim) for (const q of [top[y], bot[y]]) { ctx.beginPath(); ctx.arc(cx, cy, q, 0, TAU); ctx.strokeStyle = s.rim; ctx.lineWidth = 0.7; ctx.stroke(); }
    ctx.restore();
  }
  // pith and bark
  ctx.beginPath(); ctx.arc(cx, cy, pith, 0, TAU); ctx.fillStyle = o.pithFill || BONE; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.strokeStyle = DIM(o.bark ?? 0.9); ctx.lineWidth = o.barkW ?? 1.1; ctx.stroke();
  ctx.restore();
  const mid = (y) => (top[y] + bot[y]) / 2;
  // a label lying in a lit ring, centred on the top of the tree (or at phi)
  const label = (y, segs, opt = {}) => { const s = swatch(y), cap = opt.cap ?? 9.2, rb = bot[y] + (top[y] - bot[y] - cap) / 2 + (opt.dy || 0), w = runWidth(ctx, segs); return arcRun(ctx, segs, cx, cy, rb, 0, opt.color || s.fg, { phi: (opt.phi ?? 0) - w / (2 * rb) }); };
  return { top, bot, mid, label, cx, cy, R };
}

// ---------- screens
const FAMILY = [
  { who: '아빠', y: 1958, names: ['Michael Jackson', 'LG전자'] },
  { who: '엄마', y: 1960, names: ['The Beatles', '하녀'] },
  { who: '나', y: 1984, names: ['드래곤볼', '유니클로'] },
  { who: '짝', y: 1988, names: ['이웃집 토토로', '시네마 천국'] },
  { who: '아이', y: 2016, names: ['너의 이름은.', '블랙핑크'] },
];
const bandW = (y, lo = 26, hi = 20) => lo + hi * Math.sqrt(cnt(y) / 160);
const litOf = (people, lo, hi) => Object.fromEntries(people.map((p) => [p.y, bandW(p.y, lo, hi)]));
const personSegs = (p, size = 15) => [K(p.who, size), K('  ', size * 0.8), [String(p.y), `${size + 4}px N9`, 0.2], K(' ', size * 0.5), [gz(p.y).stem + gz(p.y).branch, `${size - 2}px SerifBlack`, 0.3]];
const find = (n, y) => model.names.find((x) => x.n === n && (y == null || x.y === y));
const sheet = (ctx, y, c = NIGHT) => { rr(ctx, 0, y, W, H - y + 40, 26, c); ctx.save(); ctx.beginPath(); ctx.moveTo(26, y + 0.5); ctx.lineTo(W - 26, y + 0.5); ctx.strokeStyle = DIM(0.3); ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); };
const scrim = (ctx, y0, y1, c = NIGHT) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(11,10,9,0)'); g.addColorStop(1, c); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); ctx.fillStyle = c; ctx.fillRect(0, y1, W, H - y1); };
const digitBoxes = (ctx, x, y, digits, fg, o = {}) => { const bw = o.w || 40, bh = o.h || 52; for (const d of digits) { rr(ctx, x, y, bw, bh, 8, d === '_' ? null : o.fill || null, d === '_' ? DIM(0.45) : fg, 1.3); if (d !== '_') flat(ctx, [[d, `${o.size || 46}px N9`, 0]], x + bw / 2, y + bh - 8, o.ink || fg); else rule(ctx, x + 11, x + bw - 11, y + bh - 11, DIM(0.45), 1.6); x += bw + 5; } return x; };
// a row of a list on the night page: the name, and at the right what it is and where its rank stands on GenRank
const nrow = (ctx, it, y, fg = BONE, o = {}) => {
  line(ctx, [K(o.name || it.n, o.size || 18)], o.x ?? M, y, fg);
  const w = line(ctx, [NUM(it.y, 13), K(`년 ${it.b}  ·  AI 추천 ${it.cat} `, 11, 'SemiBold'), NUM(it.r, 13), K('위', 11, 'SemiBold')], (o.x1 ?? W - M) - 12, y - 1, o.dim || DIM(0.8), 'right');
  ctx.save(); ctx.strokeStyle = o.dim || DIM(0.8); ctx.lineWidth = 1.2; const ax = (o.x1 ?? W - M) - 8, ay = y - 2, q = 5.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + q, ay - q); ctx.moveTo(ax + q * 0.25, ay - q); ctx.lineTo(ax + q, ay - q); ctx.lineTo(ax + q, ay - q * 0.25); ctx.stroke(); ctx.restore();
  if (!o.noRule) rule(ctx, o.x ?? M, o.x1 ?? W - M, y + 12, o.rule || DIM(0.22));
};

// 1-1: right after the year is typed. One ring is lit, and the page asks for the next person
function ours1(ctx) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H);
  const t = tree(ctx, W / 2, 452, 316, { lit: { 1984: 88 }, grain: 0.17, grainDec: 0.4 }), rb = t.bot[1984];
  arcRun(ctx, [K('나', 27), K('  ', 18), ['1984', '36px N9', 0.4], K(' ', 10), ['甲子', '22px SerifBlack', 0.5]], t.cx, t.cy, rb + 50, 0, BONE, { phi: 0, align: 'center' });
  arcRun(ctx, [K('동갑  ', 11.5, 'Bold'), K('드래곤볼 · 유니클로 · Apple Mac', 15, 'Bold'), K('  외 ', 11.5, 'Bold'), NUM(19, 16)], t.cx, t.cy, rb + 17, 0, BONE, { phi: 0, align: 'center' });
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, 60); const g = ctx.createLinearGradient(0, 60, 0, 150); g.addColorStop(0, NIGHT); g.addColorStop(1, 'rgba(11,10,9,0)'); ctx.fillStyle = g; ctx.fillRect(0, 60, W, 90);
  sheet(ctx, 622); brand(ctx);
  line(ctx, [['1984', '38px N9', 0.4], K('년, 푸른 쥐의 해.', 28)], M, 92, BONE);
  line(ctx, [K('내 테가 켜졌습니다.', 28)], M, 126, BONE);
  line(ctx, [K('옆 사람은', 30)], M, 664, BONE); line(ctx, [K('몇 년생이에요?', 30)], M, 700, BONE);
  line(ctx, [K('한 사람씩 올리면 한 나무에 테가 하나씩 켜집니다.', 12.5, 'SemiBold')], M, 723, DIM(0.78));
  const x = digitBoxes(ctx, M, 742, '19__', BONE); line(ctx, [K('년생', 18)], x + 3, 782, BONE);
  let cx0 = M; for (const [i, r] of ['엄마', '아빠', '짝', '친구', '아이'].entries()) { const w = runWidth(ctx, [K(r, 13, 'Bold')]) + 22; pill(ctx, cx0, 805, w, 28, i === 0 ? BONE : null, i === 0 ? null : DIM(0.5), 1); line(ctx, [K(r, 13, 'Bold')], cx0 + 11, 824, i === 0 ? INK : BONE); cx0 += w + 6; }
  pill(ctx, 268, 744, 102, 48, BONE); line(ctx, [K('올리기', 17)], 268 + 40, 774, INK, 'center'); arrowE(ctx, 268 + 80, 768, INK, 6);
}

// 1-2: a minute later, five people stand in one tree
function ours2(ctx, o = {}) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H);
  const t = tree(ctx, W / 2, 446, 312, { lit: litOf(FAMILY, 27, 20) });
  for (const p of FAMILY) { const big = t.mid(p.y) > 150; t.label(p.y, big ? [...personSegs(p, 16.5), K('    동갑 ', 10.5, 'Bold'), K(p.names.join(' · '), 13.5, 'Bold')] : personSegs(p, 15.5), { cap: 11.5 }); }
  if (o.badges) for (const [y, txt] of o.badges) { const r = t.mid(y), phi = o.badgePhi?.[y] ?? 0.62, bx = t.cx + r * Math.sin(phi), by = t.cy - r * Math.cos(phi), w = runWidth(ctx, [NUM(txt, 14, 9)]) + 14; pill(ctx, bx - w / 2, by - 10, w, 20, NIGHT, BONE, 1); flat(ctx, [NUM(txt, 14, 9)], bx, by + 5, BONE); }
  sheet(ctx, o.sheet ?? 640);
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, 60); const g = ctx.createLinearGradient(0, 60, 0, 140); g.addColorStop(0, NIGHT); g.addColorStop(1, 'rgba(11,10,9,0)'); ctx.fillStyle = g; ctx.fillRect(0, 60, W, 80);
  brand(ctx);
  if (o.body) return o.body(ctx, t);
  line(ctx, [K('우리 집 나이테', 31)], M, 92, BONE);
  line(ctx, [K('다섯 사람이 한 나무에 섰습니다.', 12.5, 'SemiBold')], M, 115, DIM(0.8));
  // what the tree says about these five
  const rows = [[1960, 1984, [K('엄마와 나', 14), K('는 같은 쥐띠, 띠동갑 두 바퀴', 14, 'SemiBold')]], [1958, 1988, [K('아빠와 짝', 14), K('은 같은 ', 14, 'SemiBold'), ['戊', '13.5px SerifBlack', 0.2], K(', 같은 노랑', 14, 'SemiBold')]], [1984, 2016, [K('나와 아이', 14), K(' 사이 ', 14, 'SemiBold'), NUM(31, 16), K('테, 그 사이에 태어난 이름 ', 14, 'SemiBold'), NUM(comma(between(1984, 2016)), 16), K('개', 14, 'SemiBold')]]];
  let y = 676; for (const [a, b, segs] of rows) { const sa = swatch(a), sb = swatch(b); dot(ctx, M + 5, y - 5, 5.5, sb.bg, sb.rim); dot(ctx, M + 13.5, y - 5, 5.5, sa.bg, NIGHT); line(ctx, segs, M + 30, y, BONE); y += 28; }
  pill(ctx, M, 776, 204, 50, BONE); plus(ctx, M + 29, 801, INK); line(ctx, [K('한 사람 더 올리기', 16.5)], M + 46, 807, INK);
  pill(ctx, 232, 776, 138, 50, null, BONE); line(ctx, [K('나무 보내기', 15.5)], 232 + 58, 807, BONE, 'center'); arrowE(ctx, 232 + 113, 801, BONE, 6);
}

// 1-3: the one who got the link opens it and taps their own ring. The ring opens wide: the tree is the page
function ours3(ctx) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = 1560, open = 1960, heights = { 2016: 30, 1988: 28, 1984: 28, 1960: 452, 1958: 28 };
  // the stack, from the bark down: every year a hair, the family's years bands, the opened year a page
  const top = {}, bot = {}; let yy = 66; for (let y = Y1; y >= Y0; y--) { top[y] = yy; yy += heights[y] ?? (y > 1988 ? 0.5 : y > 1960 ? 0.42 : 2.3); bot[y] = yy; }
  ctx.beginPath(); ctx.arc(cx, cy, cy - top[Y1], 0, TAU); ctx.fillStyle = WOOD; ctx.fill();
  for (let y = Y1; y >= Y0; y--) { if (heights[y]) { const s = swatch(y); ctx.beginPath(); ctx.arc(cx, cy, cy - (top[y] + bot[y]) / 2, 0, TAU); ctx.strokeStyle = s.bg; ctx.lineWidth = bot[y] - top[y]; ctx.stroke(); } else if (!heights[y + 1]) { ctx.beginPath(); ctx.arc(cx, cy, cy - top[y], 0, TAU); ctx.strokeStyle = DIM(y % 10 === 9 ? 0.34 : 0.15); ctx.lineWidth = 0.4; ctx.stroke(); } }
  ctx.beginPath(); ctx.arc(cx, cy, cy - top[Y1], 0, TAU); ctx.strokeStyle = DIM(0.9); ctx.lineWidth = 1.1; ctx.stroke();
  const lab = (p, size) => { const s = swatch(p.y), segs = [...personSegs(p, size), K('    동갑 ', 10.5, 'Bold'), K(p.names.join(' · '), 13, 'Bold')], rb = cy - bot[p.y] + (bot[p.y] - top[p.y] - 11) / 2; arcRun(ctx, segs, cx, cy, rb, 0, s.fg, { phi: -Math.asin((cx - M) / rb) + 0.001 }); };
  for (const p of FAMILY) if (p.y !== open) lab(p, 15.5);
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, 54); brand(ctx);
  // the opened ring: 엄마's year, bone, with ink on it
  const A = (segs, y, x = M, c = INK) => arcRun(ctx, segs, cx, cy, cy - y, 0, c, { phi: Math.asin((x - cx) / (cy - y)) });
  const AR = (segs, y, x = W - M, c = INK) => { const r = cy - y; return arcRun(ctx, segs, cx, cy, r, 0, c, { phi: Math.asin((x - cx) / r) - runWidth(ctx, segs) / r }); };
  const y0 = top[open];
  A([K('우리 집 나이테에서, 엄마의 테', 12.5, 'Bold')], y0 + 30);
  A([K('엄마', 44), K('  ', 30), ['1960', '58px N9', 0.5]], y0 + 86);
  AR([['庚子', '30px SerifBlack', 0.6]], y0 + 76); AR([K('경자년 · 흰 쥐의 해', 12.5, 'Bold')], y0 + 97);
  A([K('엄마와 같은 해에 태어나, AI가 이번 주에도 추천하는 이름 ', 12.5, 'SemiBold'), NUM(cnt(1960), 15), K('개', 12.5, 'SemiBold')], y0 + 128);
  let ry = y0 + 172; for (const [n, alias] of [['The Beatles'], ['네 멋대로 해라'], ['하녀'], ['서강대']]) { const it = find(n, 1960), r = cy - ry; A([K(alias || it.n, 21)], ry); AR([NUM(it.y, 13), K(`년 ${it.b}  ·  AI 추천 ${it.cat} `, 11, 'SemiBold'), NUM(it.r, 13), K('위 ↗', 11, 'SemiBold')], ry + 1); ctx.beginPath(); ctx.arc(cx, cy, r - 14, -Math.PI / 2 - 0.2, -Math.PI / 2 + 0.2); ctx.strokeStyle = 'rgba(13,12,10,.28)'; ctx.lineWidth = 0.7; ctx.stroke(); ry += 42; }
  A([K('이번 주에 새로 선 동갑 ', 12, 'SemiBold'), NUM(2, 14.5), K('   빠진 동갑 ', 12, 'SemiBold'), NUM(1, 14.5), K('   다음 측정은 일요일', 12, 'SemiBold')], ry + 4);
  // what the one who opened it can do next
  const by = y0 + 384, r1 = cy - by - 25;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 48; ctx.beginPath(); ctx.arc(cx, cy, r1, -Math.PI / 2 + Math.asin((M + 24 - cx) / r1), -Math.PI / 2 + Math.asin((M + 190 - cx) / r1)); ctx.stroke();
  ctx.lineWidth = 48; ctx.beginPath(); ctx.arc(cx, cy, r1, -Math.PI / 2 + Math.asin((M + 246 - cx) / r1), -Math.PI / 2 + Math.asin((W - M - 24 - cx) / r1)); ctx.stroke(); ctx.strokeStyle = BONE; ctx.lineWidth = 45; ctx.stroke(); ctx.restore();
  A([K('내 나무 만들기', 17.5)], by + 31, M + 32, BONE); A([K('→', 17.5)], by + 31, M + 176, BONE);
  A([K('동갑 ', 14.5), NUM(17, 17.5, 9), K('개 모두', 14.5)], by + 30.5, M + 245, INK);
}

// 1-4: a week later. The tree has grown on Sunday, and a birthday is near
function ours4(ctx) {
  ours2(ctx, { badges: [[2016, '+10'], [1988, '+3'], [1984, '+3'], [1960, '+2']], badgePhi: { 2016: 0.5, 1988: 0.78, 1984: 0.92, 1960: 1.25 }, sheet: 590, body: (ctx) => {
    line(ctx, [K('일요일에 나무가 자랐습니다', 28)], M, 92, BONE);
    line(ctx, [K('12월 27일 주. 우리 집 다섯 테에 새로 선 동갑 ', 12.5, 'SemiBold'), NUM(18, 14.5), K('개, 빠진 동갑 ', 12.5, 'SemiBold'), NUM(14, 14.5), K('개.', 12.5, 'SemiBold')], M, 115, DIM(0.8));
    let y = 622; const row = (yr, head, tail) => { const s = swatch(yr); dot(ctx, M + 6, y - 5, 6, s.bg, s.rim); line(ctx, head, M + 22, y, BONE); if (tail) line(ctx, tail, W - M, y, DIM(0.8), 'right'); rule(ctx, M, W - M, y + 13, DIM(0.2)); y += 36; };
    row(2016, [K('아이 테', 15), K('  도깨비 · 태양의 후예 · 새소년', 14, 'SemiBold')], [K('새로 ', 11, 'SemiBold'), NUM(10, 14)]);
    row(1984, [K('내 테', 15), K('  The Smiths · 예성', 14, 'SemiBold')], [K('새로 ', 11, 'SemiBold'), NUM(3, 14)]);
    row(1988, [K('짝 테', 15), K('  박서준', 14, 'SemiBold'), K('  ·  윤하는 빠짐', 12.5, 'SemiBold')], [K('새로 ', 11, 'SemiBold'), NUM(3, 14)]);
    // the birthday that is near
    rr(ctx, M, 726, W - 2 * M, 56, 14, BONE); line(ctx, [K('엄마 생일까지 ', 15), NUM(9, 20, 9), K('일', 15)], M + 16, 750, INK); line(ctx, [K('The Beatles가 실린 동갑 카드를 준비해 둘까요', 11.5, 'SemiBold')], M + 16, 769, INK);
    pill(ctx, W - M - 92, 737, 80, 34, INK); line(ctx, [K('카드 보기', 13)], W - M - 52, 759, BONE, 'center');
    line(ctx, [K('식구 생일과 일요일마다의 소식을 달력에 넣기', 12.5, 'Bold')], M, 812, BONE); arrowE(ctx, W - M - 8, 807, BONE, 6);
    rule(ctx, M, W - M, 824, DIM(0.4));
  } });
}

// the picture that goes with the link: the family's rings alone, as an emblem
function oursCard(ctx, S2) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, S2, S2);
  const lit = Object.fromEntries(FAMILY.map((p) => [p.y, S2 * 0.052 + S2 * 0.03 * Math.sqrt(cnt(p.y) / 160)]));
  tree(ctx, S2 / 2, S2 / 2, S2 * 0.44, { lit, pith: S2 * 0.012 });
}

// =====================================================================================================================
// 2. 오늘의 과녁: the tree in its colours is the board. Five names a day; press the ring you think each was born in
function ctree(ctx, cx, cy, R, o = {}) {
  const pith = o.pith ?? 6; let nat = 0; for (let y = Y0; y <= Y1; y++) nat += 1 + cnt(y) * 0.045;
  const k = (R - pith) / nat, top = {}, bot = {}; let r = pith;
  for (let y = Y0; y <= Y1; y++) { bot[y] = r; r += (1 + cnt(y) * 0.045) * k; top[y] = r; }
  for (let y = Y1; y >= Y0; y--) { ctx.beginPath(); ctx.arc(cx, cy, top[y], 0, TAU); ctx.fillStyle = gz(y).pal.bg; ctx.fill(); }
  for (let y = Y1 - 1; y >= Y0; y--) { const a = gz(y), b = gz(y + 1); if (!L.needsKey(a, b)) continue; ctx.beginPath(); ctx.arc(cx, cy, top[y], 0, TAU); ctx.strokeStyle = a.e === b.e ? a.pal.fg : INK; ctx.lineWidth = top[y] - bot[y] > 2.4 ? 0.5 : 0.25; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(cx, cy, pith, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = o.bark ?? 2.4; ctx.stroke();
  const mid = (y) => (top[y] + bot[y]) / 2, at = (y, phi) => [cx + mid(y) * Math.sin(phi), cy - mid(y) * Math.cos(phi)];
  const ring = (y, c1 = INK, c2 = BONE, w = 2.2) => { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, mid(y), 0, TAU); ctx.strokeStyle = c1; ctx.lineWidth = w + 2.4; ctx.stroke(); ctx.strokeStyle = c2; ctx.lineWidth = w; ctx.stroke(); ctx.restore(); };
  return { top, bot, mid, at, ring, cx, cy, R };
}
const SHOTS = [['유니클로', 1984, 1996], ['넷플릭스', 1997, 2007], ['Roblox', 2006, 2012], ['슬램덩크', 1990, 1988], ['카카오톡', 2010, 2010]];
const MISS = SHOTS.reduce((a, [, t, g]) => a + Math.abs(t - g), 0);
const dayHead = (ctx, t, fg = INK) => line(ctx, [K('오늘의 과녁', 12.5), K('   12월 28일', 12.5, 'SemiBold'), K('   ·   ', 12.5, 'SemiBold'), K(t, 12.5, 'SemiBold')], M, 76, fg);
const dots5 = (ctx, x, y, on, fg) => { for (let i = 0; i < 5; i++) dot(ctx, x + i * 15, y, 4.2, i < on ? fg : null, fg); };
const flag = (ctx, x, y, segs, fill, fg, side = 1) => { const w = runWidth(ctx, segs) + 20; pill(ctx, side > 0 ? x + 8 : x - 8 - w, y - 13, w, 26, fill); line(ctx, segs, side > 0 ? x + 18 : x - 8 - w + 10, y + 5, fg); dot(ctx, x, y, 4, fill, fg); };

// 2-1: right after the year. The board, the first name, a finger on a ring
function mark1(ctx, o = {}) {
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, W, H); brand(ctx, INK);
  const t = ctree(ctx, W / 2, o.cy ?? 492, o.R ?? 300);
  if (!o.noMine) { const [mx, my] = t.at(1984, -0.62); t.ring(1984, INK, PAL[0].bg, 0.01); flag(ctx, mx, my, [K('내 테 ', 12), NUM(1984, 15, 9)], INK, BONE, -1); }
  if (!o.noTouch) {
    t.ring(1996); const [x, y] = t.at(1996, 0.5);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.fillStyle = 'rgba(242,238,228,.55)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); dot(ctx, x, y, 4.5, INK);
    rr(ctx, x - 150, y - 86, 132, 62, 14, INK); line(ctx, [['1996', '34px N9', 0.4], K(' ', 8), ['丙子', '17px SerifBlack', 0.4]], x - 138, y - 48, BONE); line(ctx, [K('내 테보다 열두 테 바깥', 11, 'SemiBold')], x - 138, y - 32, BONE);
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 20, y - 26); ctx.lineTo(x - 13, y - 16); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, W, 58); const g = ctx.createLinearGradient(0, 58, 0, 170); g.addColorStop(0, BONE); g.addColorStop(1, 'rgba(242,238,228,0)'); ctx.fillStyle = g; ctx.fillRect(0, 58, W, 112); brand(ctx, INK);
  if (o.head) o.head(ctx); else { dayHead(ctx, '다섯 발 가운데 첫 발'); line(ctx, [K('유니클로는', 31)], M, 112, INK); line(ctx, [K('몇 년에 태어났을까요?', 31)], M, 148, INK); }
  sheet(ctx, o.sheet ?? 716, INK);
  if (o.foot) return o.foot(ctx, t);
  dots5(ctx, M + 5, 748, 1, BONE); line(ctx, [K('테를 누른 채 밀면 해가 바뀝니다', 12.5, 'SemiBold')], W - M, 752, DIM(0.8), 'right');
  pill(ctx, M, 772, W - 2 * M, 52, BONE); line(ctx, [['1996', '22px N9', 0.3], K('년 테에 던지기', 17)], W / 2 - 8, 804, INK, 'center'); arrowE(ctx, W - M - 30, 798, INK, 6.5);
}
// 2-2: a minute later. Five throws, and how far each fell from the ring it belonged to
function mark2(ctx) {
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, W, H); brand(ctx, INK); dayHead(ctx, '다섯 발을 다 던졌습니다');
  line(ctx, [K('다섯 발, 모두 ', 31), [String(MISS), '40px N9', 0.4], K('테 차이', 31)], M, 114, INK);
  line(ctx, [K('가장 속은 이름은 유니클로. 생각보다 열두 살 많습니다.', 12.5, 'SemiBold')], M, 138, INK);
  const t = ctree(ctx, W / 2, 322, 140, { bark: 2 });
  SHOTS.forEach(([n, tr, gs], i) => {
    const phi = -1.25 + i * 0.62, [x0, y0] = t.at(gs, phi), [x1, y1] = t.at(tr, phi);
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = BONE; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    dot(ctx, x0, y0, 5.5, BONE, INK); dot(ctx, x1, y1, 6.5, INK); dot(ctx, x1, y1, 2.2, BONE);
    const lx = t.cx + (t.R + 17) * Math.sin(phi), ly = t.cy - (t.R + 17) * Math.cos(phi); dot(ctx, lx, ly, 10, INK); flat(ctx, [[String(i + 1), '14px N9', 0]], lx, ly + 5, BONE);
  });
  let y = 510; SHOTS.forEach(([n, tr, gs], i) => {
    const it = find(n, tr), d = gs - tr; dot(ctx, M + 10, y - 6, 10, INK); flat(ctx, [[String(i + 1), '14px N9', 0]], M + 10, y - 1, BONE);
    line(ctx, [K(n, 19)], M + 30, y, INK);
    line(ctx, d === 0 ? [NUM(tr, 14), K(`년 ${it.b}  ·  `, 11.5, 'SemiBold'), K('한가운데', 13.5)] : [NUM(tr, 14), K(`년 ${it.b}  ·  `, 11.5, 'SemiBold'), NUM(Math.abs(d), 16, 9), K(d > 0 ? '테 바깥에 던짐' : '테 안쪽에 던짐', 12)], W - M, y - 1, INK, 'right');
    rule(ctx, M, W - M, y + 13, 'rgba(13,12,10,.3)'); y += 42;
  });
  sheet(ctx, 724, INK);
  pill(ctx, M, 746, 204, 50, BONE); line(ctx, [K('과녁 보내기', 17)], M + 88, 777, INK, 'center'); arrowE(ctx, M + 172, 771, INK, 6.5);
  pill(ctx, 232, 746, 138, 50, null, BONE); line(ctx, [K('이름 다섯 보기', 14.5)], 301, 777, BONE, 'center');
  line(ctx, [K('내일 0시에 새 이름 다섯이 걸립니다.', 12.5, 'SemiBold')], M, 822, DIM(0.8));
}
// 2-3: the one who got the link. The same five names, at once, with no year asked
function mark3(ctx) {
  mark1(ctx, { noMine: true, noTouch: true, cy: 560, R: 300, sheet: 706, head: (ctx) => {
    rr(ctx, M, 62, W - 2 * M, 78, 16, INK); line(ctx, [K('받은 과녁', 12), K('   12월 28일', 12, 'SemiBold')], M + 16, 86, BONE);
    line(ctx, [K('보낸 사람은 다섯 발 ', 19), [String(MISS), '25px N9', 0.3], K('테 차이', 19)], M + 16, 119, BONE);
    SHOTS.forEach(([, tr, gs], i) => dot(ctx, W - M - 100 + i * 20, 86, 2.5 + Math.abs(tr - gs) * 0.5, PAL[1].bg));
    line(ctx, [K('같은 다섯 이름,', 30)], M, 184, INK); line(ctx, [K('더 가까이 던져 보세요.', 30)], M, 219, INK);
  }, foot: (ctx) => {
    dots5(ctx, M + 5, 738, 0, BONE); line(ctx, [K('몇 년생인지 넣지 않아도 바로 시작합니다', 12.5, 'SemiBold')], W - M, 742, DIM(0.8), 'right');
    line(ctx, [K('첫 발', 12.5, 'Bold'), K('   유니클로는 몇 년에 태어났을까요?', 17)], M, 778, BONE);
    line(ctx, [K('나무에서 테를 눌러 던집니다.', 12.5, 'SemiBold')], M, 806, DIM(0.8)); arrowE(ctx, W - M - 8, 801, BONE, 6.5);
  } });
}
// 2-4: a week later. Seven days of boards, and Sunday's special
function mark4(ctx) {
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, W, H); brand(ctx, INK); line(ctx, [K('오늘의 과녁', 12.5), K('   1월 3일 일요일', 12.5, 'SemiBold')], M, 76, INK);
  line(ctx, [K('이레째 과녁', 31)], M, 112, INK);
  line(ctx, [K('이번 주 평균 ', 12.5, 'SemiBold'), NUM(22, 15), K('테. 처음 던진 날보다 ', 12.5, 'SemiBold'), NUM(8, 15), K('테 가까워졌습니다.', 12.5, 'SemiBold')], M, 136, INK);
  const days = [['월', 30], ['화', 24], ['수', 27], ['목', 19], ['금', 22], ['토', 15], ['일', null]], step = (W - 2 * M) / 7;
  days.forEach(([d, v], i) => {
    const x = M + step * i + step / 2, y = 196;
    if (v == null) { ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); flat(ctx, [K('오늘', 11)], x, y + 4, INK); }
    else { ctree(ctx, x, y, 21, { bark: 1.4, pith: 1.5 }); const q = 2 + v * 0.5; dot(ctx, x + q * 0.7, y - q * 0.7, 3.2, INK); dot(ctx, x + q * 0.7, y - q * 0.7, 1.1, BONE); }
    flat(ctx, [K(d, 11.5, 'Bold')], x, y + 42, INK); if (v != null) flat(ctx, [NUM(v, 17, 9)], x, y + 62, INK);
  });
  rr(ctx, M, 284, W - 2 * M, 150, 18, INK);
  line(ctx, [K('일요일 특집', 12.5)], M + 18, 312, PAL[2].bg);
  line(ctx, [K('이번 주에 새로 선 이름', 21)], M + 18, 346, BONE); line(ctx, [['352', '27px N9', 0.3], K('개에서만 다섯 발.', 21)], M + 18, 374, BONE);
  line(ctx, [K('GenRank가 일요일마다 새로 측정한 이름이 걸립니다.', 12, 'SemiBold')], M + 18, 400, DIM(0.8));
  pill(ctx, W - M - 116, 338, 98, 38, BONE); line(ctx, [K('던지기', 14.5)], W - M - 75, 363, INK, 'center'); arrowE(ctx, W - M - 36, 357, INK, 5.5);
  line(ctx, [K('이번 주에 가장 속은 이름', 12.5, 'Bold')], M, 474, INK);
  let y = 510; for (const [n, yr, d] of [['유니클로', 1984, 12], ['넷플릭스', 1997, 10], ['Photoshop', 1990, 9], ['무한도전', 2005, 7]]) { const it = find(n, yr); line(ctx, [K(n, 19)], M, y, INK); line(ctx, [NUM(yr, 14), K(`년 ${it.b}  ·  생각보다 `, 11.5, 'SemiBold'), NUM(d, 16, 9), K('살 많음', 12)], W - M, y - 1, INK, 'right'); rule(ctx, M, W - M, y + 13, 'rgba(13,12,10,.3)'); y += 42; }
  line(ctx, [K('친구 셋과 이번 주 겨루는 중', 12.5, 'Bold'), K('   나 22 · 수진 26 · 민호 31', 12.5, 'SemiBold')], M, 700, INK);
  sheet(ctx, 724, INK);
  pill(ctx, M, 746, W - 2 * M, 52, BONE); line(ctx, [K('오늘의 과녁 던지기', 17)], W / 2 - 8, 778, INK, 'center'); arrowE(ctx, W - M - 30, 772, INK, 6.5);
  line(ctx, [K('날마다 0시의 새 과녁을 달력에 넣기', 12.5, 'SemiBold')], M, 822, DIM(0.8)); arrowE(ctx, W - M - 8, 817, BONE, 5.5);
}

// =====================================================================================================================
// 3. 나이테 레코드: the rings are grooves. Set the needle on a year and the names born that year come out
function record(ctx, cx, cy, R, year, o = {}) {
  const lab = o.label ?? 58, t = tree(ctx, cx, cy, R, { pith: lab, wood: o.wood || '#141210', grain: o.grain ?? 0.17, grainDec: 0.36, bark: o.bark ?? 0.9, pithFill: o.labelFill || swatch(year).bg });
  const s = swatch(year), fg = o.labelFg || s.fg;
  if (!o.noPlay) { ctx.beginPath(); ctx.arc(cx, cy, t.mid(year), 0, TAU); ctx.strokeStyle = o.playColor || (s.bg === '#000000' ? BONE : s.bg); ctx.lineWidth = 3; ctx.stroke(); }
  if (o.labelText) o.labelText(fg); else { flat(ctx, [[gz(year).stem + gz(year).branch, `${lab * 0.5}px SerifBlack`, 0.5]], cx, cy - lab * 0.1, fg); flat(ctx, [[String(year), `${lab * 0.42}px N9`, 0.3]], cx, cy + lab * 0.5, fg); }
  dot(ctx, cx, cy + (o.holeDy ?? 0), 3.4, o.hole || NIGHT);
  return t;
}
function tonearm(ctx, px, py, nx, ny, c = BONE, base = '#2A2824') {
  const a = Math.atan2(ny - py, nx - px), len = Math.hypot(nx - px, ny - py);
  ctx.save(); ctx.translate(px, py); dot(ctx, 0, 0, 19, base); ctx.rotate(a); ctx.lineCap = 'round';
  ctx.strokeStyle = c; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(len - 16, 0); ctx.stroke();
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-22, 0); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(len - 24, -7); ctx.lineTo(len + 2, -5); ctx.lineTo(len + 2, 5); ctx.lineTo(len - 24, 7); ctx.closePath(); ctx.fill();
  ctx.restore(); dot(ctx, px, py, 6.5, c);
}
// 3-1: right after the year. The record of 1984 turns, and the first name is out
function rec1(ctx) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H);
  const t = record(ctx, W / 2, 392, 262, 1984), phi = 0.82, r = t.mid(1984); tonearm(ctx, W - 26, 150, t.cx + r * Math.sin(phi), t.cy - r * Math.cos(phi));
  sheet(ctx, 610); brand(ctx);
  line(ctx, [['1984', '38px N9', 0.4], K('년의 판', 29)], M, 92, BONE);
  line(ctx, [K('바늘이 놓인 테에서 그 해에 태어난 이름이 나옵니다.', 12.5, 'SemiBold')], M, 115, DIM(0.8));
  const it = find('드래곤볼', 1984);
  line(ctx, [K('지금 나오는 이름', 12, 'Bold'), K('   첫째 / 스물둘', 12, 'SemiBold')], M, 644, DIM(0.8));
  line(ctx, [K('드래곤볼', 36)], M, 686, BONE);
  line(ctx, [NUM(1984, 14), K(`년 ${it.b}  ·  AI 추천 ${it.cat} `, 12, 'SemiBold'), NUM(it.r, 14), K('위 ↗', 12, 'SemiBold')], M, 710, DIM(0.85));
  rule(ctx, M, W - M, 730, DIM(0.3), 2); rule(ctx, M, M + 46, 730, BONE, 2); dot(ctx, M + 46, 730, 4.5, BONE);
  line(ctx, [K('다음', 11.5, 'Bold'), K('   유니클로 · Apple Mac · 르브론 제임스', 12.5, 'SemiBold')], M, 754, DIM(0.85));
  pill(ctx, M, 776, 104, 46, null, DIM(0.6)); line(ctx, [K('‹  ', 16), NUM(1983, 17, 9)], M + 52, 806, BONE, 'center');
  pill(ctx, 143, 776, 104, 46, BONE); ctx.fillStyle = INK; ctx.fillRect(186, 790, 5.5, 18); ctx.fillRect(198, 790, 5.5, 18);
  pill(ctx, 266, 776, 104, 46, null, DIM(0.6)); line(ctx, [NUM(1985, 17, 9), K('  ›', 16)], 318, 806, BONE, 'center');
}
// 3-2: a minute later. A birthday record for someone: their year's sleeve, three names on the front
function sleeve(ctx, x, y, sz, year, to, o = {}) {
  const g = gz(year), s = swatch(year);
  if (!o.noDisc) { record(ctx, x + sz * 0.98, y + sz / 2, sz * 0.46, year, { label: sz * 0.14, noPlay: true, labelFill: BONE, labelFg: INK, labelText: () => {}, bark: 0.5 }); }
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = s.bg; ctx.fillRect(x, y, sz, sz); ctx.restore();
  const u = sz / 250;
  line(ctx, [['同甲', `${15 * u}px SerifBlack`, -0.3], K('  동갑내기', 11 * u, 'Bold')], x + 16 * u, y + 30 * u, s.fg); line(ctx, [K('생일 판', 11 * u, 'Bold')], x + sz - 16 * u, y + 30 * u, s.fg, 'right');
  flat(ctx, [[g.stem + g.branch, `${108 * u}px SerifBlack`, 2 * u]], x + sz / 2, y + 150 * u, s.fg);
  line(ctx, [[String(year), `${54 * u}px N9`, 0.5]], x + 16 * u, y + sz - 18 * u, s.fg);
  line(ctx, [K(`${to}에게`, 19 * u)], x + sz - 16 * u, y + sz - 38 * u, s.fg, 'right'); line(ctx, [K(`${g.ko}년 · ${g.el.adj} ${g.animal}의 해`, 10.5 * u, 'Bold')], x + sz - 16 * u, y + sz - 20 * u, s.fg, 'right');
}
function rec2(ctx) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H); brand(ctx);
  line(ctx, [K('생일 판 만들기', 31)], M, 92, BONE);
  line(ctx, [K('받는 사람이 태어난 해의 판에 이름 셋을 골라 싣습니다.', 12.5, 'SemiBold')], M, 115, DIM(0.8));
  sleeve(ctx, M + 6, 146, 262, 1998, '지민');
  line(ctx, [K('앞면에 실을 이름 셋', 12.5, 'Bold'), K('   1998년에 태어난 이름 ', 12.5, 'SemiBold'), NUM(43, 14.5), K('개 가운데', 12.5, 'SemiBold')], M, 458, DIM(0.85));
  let x = M, y = 474; for (const [n, on] of [['구글', 1], ['순풍산부인과', 1], ['스타크래프트', 1], ['링', 0], ['8월의 크리스마스', 0], ['헌터×헌터', 0], ['Cowboy Bebop', 0], ['킬리안 음바페', 0], ['핑클', 0]]) {
    const w = runWidth(ctx, [K(n, 14.5, 'Bold')]) + 26; if (x + w > W - M) { x = M; y += 42; }
    pill(ctx, x, y, w, 34, on ? BONE : null, on ? null : DIM(0.5), 1); line(ctx, [K(n, 14.5, 'Bold')], x + 13, y + 22.5, on ? INK : BONE); x += w + 7;
  }
  line(ctx, [K('받는 사람', 12.5, 'Bold')], M, 654, DIM(0.85)); line(ctx, [K('지민', 24)], M + 70, 658, BONE); rule(ctx, M + 70, W - M, 668, DIM(0.5), 1);
  line(ctx, [K('판에는 이름의 주인이 보낸 것이 아니라고 적힙니다.', 11.5, 'SemiBold')], M, 700, DIM(0.7));
  pill(ctx, M, 772, 204, 50, BONE); line(ctx, [K('판 보내기', 17)], M + 88, 803, INK, 'center'); arrowE(ctx, M + 168, 797, INK, 6.5);
  pill(ctx, 232, 772, 138, 50, null, BONE); line(ctx, [K('미리 듣기', 15.5)], 301, 803, BONE, 'center');
}
// 3-3: the one whose birthday it is opens the link. The whole screen is the sleeve's colour, and the record turns
function rec3(ctx) {
  const yr = 1998, s = swatch(yr); ctx.fillStyle = s.bg; ctx.fillRect(0, 0, W, H); brand(ctx, s.fg);
  line(ctx, [K('지민에게 온 생일 판', 12.5, 'Bold')], M, 76, s.fg);
  line(ctx, [['1998', '38px N9', 0.4], K('년에 태어난 이름들이', 27)], M, 112, s.fg); line(ctx, [K('생일을 축하합니다.', 27)], M, 146, s.fg);
  const t = record(ctx, W / 2, 420, 232, yr, { label: 62, wood: '#0E0D0B', labelFill: BONE, labelFg: INK, playColor: s.bg, bark: 0, labelText: (fg) => { flat(ctx, [K('지민', 25)], W / 2, 414, fg); flat(ctx, [['1998', '19px N9', 0.3], K(' ', 6), ['戊寅', '13px SerifBlack', 0.3]], W / 2, 446, fg); }, holeDy: -36, hole: INK });
  arcRun(ctx, [K('구글', 18), K('   ·   ', 14), K('순풍산부인과', 18), K('   ·   ', 14), K('스타크래프트', 18)], t.cx, t.cy, 176, 0, BONE, { phi: 0, align: 'center' });
  arcRun(ctx, [K('같은 나이테에서 온 이름 셋', 11, 'Bold')], t.cx, t.cy, 204, 0, DIM(0.75), { phi: 0, align: 'center' });
  const phi = 0.9, r = t.mid(yr); tonearm(ctx, W - 24, 196, t.cx + r * Math.sin(phi), t.cy - r * Math.cos(phi), INK, 'rgba(13,12,10,.18)');
  line(ctx, [K('동갑내기가 만든 축하 판입니다. 이름의 주인이 보낸 것은 아닙니다.', 11, 'SemiBold')], M, 694, s.fg);
  const it = find('구글', 1998); line(ctx, [K('지금 나오는 이름', 11.5, 'Bold'), K('   구글', 19), K('   1998년 설립 · AI 추천 브랜드 2위 ↗', 11.5, 'SemiBold')], M, 730, s.fg); rule(ctx, M, W - M, 746, 'rgba(13,12,10,.4)', 1);
  pill(ctx, M, 772, 204, 50, INK); line(ctx, [K('내 해의 판 틀기', 17)], M + 90, 803, BONE, 'center'); arrowE(ctx, M + 174, 797, BONE, 6.5);
  pill(ctx, 232, 772, 138, 50, null, INK, 1.6); line(ctx, [K('동갑 ', 14.5), NUM(43, 17, 9), K('개 듣기', 14.5)], 301, 803, INK, 'center');
}
// 3-4: a week later. Sunday's new pressing: which names came in, which went out
function rec4(ctx) {
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H);
  const t = record(ctx, W - 18, 150, 118, 1984, { label: 34 }); ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, 58); brand(ctx);
  line(ctx, [K('일요일,', 30)], M, 104, BONE); line(ctx, [['1984', '38px N9', 0.4], K('년의 새 판', 30)], M, 140, BONE);
  line(ctx, [K('12월 27일 주. 들어온 이름 ', 12.5, 'SemiBold'), NUM(3, 15), K(', 나간 이름 ', 12.5, 'SemiBold'), NUM(1, 15), K('.', 12.5, 'SemiBold')], M, 166, DIM(0.85));
  let y = 348; const tag = (txt, on) => { const w = runWidth(ctx, [K(txt, 10.5)]) + 14; pill(ctx, M, y - 15, w, 20, on ? BONE : null, on ? null : DIM(0.6), 1); line(ctx, [K(txt, 10.5)], M + 7, y - 1, on ? INK : BONE); return w; };
  line(ctx, [K('이번 주 판에서 달라진 이름', 12.5, 'Bold')], M, 312, DIM(0.85));
  for (const [n, kind] of [['The Smiths', 1], ['예성', 1], ['Phil Wickham', 1]]) { const it = find(n, 1984), w = tag('들어옴', 1); line(ctx, [K(it.n, 19)], M + w + 10, y + 1, BONE); line(ctx, [K(`AI 추천 ${it.cat.replace(' 및 얼터너티브 아티스트', '')} `, 11, 'SemiBold'), NUM(it.r, 13), K('위 ↗', 11, 'SemiBold')], W - M, y, DIM(0.8), 'right'); rule(ctx, M, W - M, y + 14, DIM(0.22)); y += 44; }
  { const w = tag('나감', 0); line(ctx, [K('Cisco', 19)], M + w + 10, y + 1, DIM(0.6)); line(ctx, [K('지난주 AI 추천 네트워크 장비 순위', 11, 'SemiBold')], W - M, y, DIM(0.6), 'right'); rule(ctx, M, W - M, y + 14, DIM(0.22)); y += 44; }
  line(ctx, [K('자리를 지킨 이름 ', 12.5, 'Bold'), NUM(19, 14.5)], M, y + 14, DIM(0.85)); y += 48;
  for (const n of ['드래곤볼', '르브론 제임스', '유니클로']) { nrow(ctx, find(n, 1984), y, BONE, { size: 19 }); y += 42; }
  sheet(ctx, 724);
  line(ctx, [K('다음 판은 ', 15), NUM('1', 19, 9), K('월 ', 15), NUM('3', 19, 9), K('일 일요일', 15)], M, 762, BONE); line(ctx, [K('GenRank가 새로 측정하면 판을 다시 찍습니다.', 12, 'SemiBold')], M, 784, DIM(0.8));
  pill(ctx, W - M - 112, 744, 112, 44, BONE); line(ctx, [K('달력에 넣기', 14.5)], W - M - 56, 772, INK, 'center');
  rule(ctx, M, W - M, 802, DIM(0.2)); line(ctx, [K('다른 해의 판 틀기', 12.5, 'Bold')], M, 826, BONE); arrowE(ctx, W - M - 8, 821, BONE, 5.5);
}
const SCREENS = { ours1, ours2, ours3, ours4, mark1, mark2, mark3, mark4, rec1, rec2, rec3, rec4 };
function shot(fn) { const c = createCanvas(W * SC, H * SC), ctx = c.getContext('2d'); ctx.scale(SC, SC); fn(ctx); return c; }
const save = (c, name, q = 90) => { const f = path.join(OUT, name); fs.writeFileSync(f, name.endsWith('.png') ? c.toBuffer('image/png') : c.toBuffer('image/jpeg', q)); console.log(f); };
const CAPS = ['해를 넣은 직후', '1분 뒤', '받은 사람이 열었을 때', '일주일 뒤'];
const SHEETS = [
  { key: 'ours', file: '동갑내기_구상1_우리나이테', no: '구상 1', name: '우리 나이테', one: '한 나무에 식구와 친구를 한 사람씩 올립니다. 사람마다 그 해의 테가 켜지고, 그 해의 동갑내기 이름이 곁에 섭니다.',
    caps: ['내 테가 켜지고, 곧바로 옆 사람의 해를 묻습니다', '다섯 사람이 한 나무에. 띠동갑과 같은 색이 드러납니다', '자기 테를 누르면 테가 펼쳐져 쪽이 됩니다', '일요일마다 테마다 새 동갑, 생일 앞에는 카드'],
    tests: ['한 사람을 올리려면 그 사람의 해가 있어야 합니다. 묻는 것이 곧 쓰는 법입니다.', '자기 테를 눌러 본 다음, 자기 식구와 친구로 새 나무를 만듭니다.', '일요일마다 식구 테의 동갑이 바뀌고, 식구 생일 아흐레 앞에 카드를 권합니다.'] },
  { key: 'mark', file: '동갑내기_구상2_오늘의과녁', no: '구상 2', name: '오늘의 과녁', one: '나무가 과녁이 됩니다. 날마다 이름 다섯, 몇 년에 태어났을지 테를 눌러 던지고 몇 테 빗나갔는지 겨룹니다.',
    caps: ['내 테가 표시된 과녁에 첫 이름이 걸립니다', '다섯 발의 결과. 가장 속은 이름이 남습니다', '해를 넣지 않고 같은 다섯 이름으로 바로 붙습니다', '이레의 기록, 일요일에는 새로 선 이름만'],
    tests: ['해보다는 "오늘 몇 테 나왔어?"를 묻게 됩니다. 묻는 힘은 있지만 동갑과는 멀어집니다.', '받은 사람은 같은 다섯 이름으로 바로 던집니다. 셋 가운데 가장 빨리 시작합니다.', '날마다 0시에 새 과녁이 걸립니다. 다시 올 이유는 셋 가운데 가장 셉니다.'] },
  { key: 'rec', file: '동갑내기_구상3_나이테레코드', no: '구상 3', name: '나이테 레코드', one: '나이테는 나무의 레코드판. 바늘을 올린 테에서 그 해에 태어난 이름이 흘러나오고, 생일인 사람에게 그 해의 판을 보냅니다.',
    caps: ['1984년의 판이 돌고 첫 이름이 나옵니다', '받는 사람의 해로 생일 판을 만듭니다', '화면 전체가 그 해의 색. 판이 돌며 축하합니다', '일요일의 새 판: 들어온 이름과 나간 이름'],
    tests: ['생일 판을 보내려면 그 사람의 해가 있어야 합니다.', '받은 사람은 내 해의 판을 틀어 봅니다. 한 번 틀고 나면 더 할 일이 적습니다.', '일요일의 새 판뿐이라 셋 가운데 가장 약합니다. 한 번 보고 끝날 위험이 큽니다.'] },
];
const TESTQ = ['옆 사람에게 몇 년생인지 묻게 되나', '받은 사람이 자기 것을 만들고 싶나', '일주일 뒤에 다시 열 이유가 있나'];
function buildSheet(sh, sc = 2) {
  const PW = 888, X0 = 40, GAP = 28, HEAD = 150, CAPH = 58, ROWGAP = 30, FOOT = 190, PH = HEAD + (CAPH + H) * 2 + ROWGAP + FOOT;
  const c = createCanvas(PW * sc, PH * sc), ctx = c.getContext('2d'); ctx.scale(sc, sc);
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, PW, PH);
  line(ctx, [K(sh.no, 15, 'Bold')], X0, 52, INK); line(ctx, [['同甲', '17px SerifBlack', -0.3], K('  동갑내기  ·  새 구상 그림', 12.5, 'Bold')], PW - X0, 52, INK, 'right');
  line(ctx, [K(sh.name, 46)], X0, 102, INK);
  line(ctx, [K(sh.one, 14, 'SemiBold')], X0, 130, INK);
  if (sh.key === 'ours') { const z = 92, ex = PW - X0 - z, ey = 62; ctx.save(); ctx.translate(ex, ey); ctx.beginPath(); ctx.rect(0, 0, z, z); ctx.clip(); oursCard(ctx, z); ctx.restore(); line(ctx, [K('링크에 붙는 그림', 11.5, 'Bold')], ex - 10, ey + z - 4, INK, 'right'); }
  for (let i = 0; i < 4; i++) {
    const x = X0 + (i % 2) * (W + GAP), y = HEAD + Math.floor(i / 2) * (CAPH + H + ROWGAP);
    dot(ctx, x + 11, y + 20, 11, INK); flat(ctx, [[String(i + 1), '15px N9', 0]], x + 11, y + 25.5, BONE);
    line(ctx, [K(CAPS[i], 16)], x + 30, y + 26, INK); line(ctx, [K(sh.caps[i], 12, 'SemiBold')], x, y + 46, INK);
    ctx.save(); ctx.translate(x, y + CAPH); ctx.beginPath(); const r = 30; ctx.moveTo(r, 0); ctx.arcTo(W, 0, W, H, r); ctx.arcTo(W, H, 0, H, r); ctx.arcTo(0, H, 0, 0, r); ctx.arcTo(0, 0, W, 0, r); ctx.closePath(); ctx.clip(); SCREENS[sh.key + (i + 1)](ctx); ctx.restore();
    rr(ctx, x, y + CAPH, W, H, 30, null, INK, 1.4);
  }
  let y = PH - FOOT + 44; rule(ctx, X0, PW - X0, y - 26, INK, 1.2);
  line(ctx, [K('세 가지 물음', 13, 'Bold')], X0, y, INK); y += 30;
  TESTQ.forEach((q, i) => { line(ctx, [K(q, 14)], X0, y, INK); line(ctx, [K(sh.tests[i], 13, 'SemiBold')], X0 + 250, y, INK); y += 30; });
  line(ctx, [K('화면의 이름과 순위는 12월 27일 주 데이터 그대로이고, 식구와 지민은 꾸민 보기입니다.', 11.5, 'SemiBold')], X0, PH - 22, 'rgba(13,12,10,.6)');
  return c;
}
if (WHICH === 'all' || WHICH === 'sheets') for (const sh of SHEETS) save(buildSheet(sh), sh.file + '.jpg', 88);
for (const [name, fn] of Object.entries(SCREENS)) if (WHICH === 'all' || (WHICH !== 'sheets' && name.startsWith(WHICH))) save(shot(fn), `${name}.png`);
