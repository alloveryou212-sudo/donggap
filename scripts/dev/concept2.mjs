// Concept sheets, not part of the site: four ways the third build could go, drawn with the site's own kit and this week's names.
// usage: node scripts/dev/concept2.mjs <serif-extra.ttf> <out-dir>
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { initFonts, ROOT } from '../lib/env.mjs';
import { createKit, runWidth, flat, arcRun, put, T, TX, NUM, HJ, capsulePhi, capLabel } from '../../src/core/kit.js';
import { buildModel, byGanada } from '../../src/core/model.js';
import { gz, PAL, INK, BONE, numBare, numCount } from '../../src/core/ganzhi.js';

initFonts();
GlobalFonts.registerFromPath(process.argv[2], 'SerifX');
const OUTDIR = process.argv[3] || 'out/concepts';
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8')), Y1 = S.bark;
const model = buildModel({ names: S.names, week: S.week, Y1, undated: S.undated_count }), L = createKit(model);
const TAU = Math.PI * 2, W = 390, H = 844, M = 20, PINK = '#FF9FC6', GOLD = PAL[2].bg;
const find = (n, y) => model.names.find((x) => x.n === n && (y == null || x.y === y)) || model.old.find((x) => x.n === n);
const HAN = (px) => `900 ${px}px "SerifX"`, KO = (px, w = 900) => `${w} ${px}px "Pretendard ${w}"`, DG = (px) => `900 ${px}px "Sofia Sans Extra Condensed 900"`;
const line = (ctx, segs, x, y, color, align = 'left') => { const w = runWidth(ctx, segs); flat(ctx, segs, align === 'left' ? x + w / 2 : align === 'right' ? x - w / 2 : x, y, color); return w; };
const pill = (ctx, x, y, w, h, fill, stroke, lw = 1.6) => { ctx.save(); ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } ctx.restore(); };
const rr = (ctx, x, y, w, h, r, fill, stroke, lw = 1.6) => { ctx.save(); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } ctx.restore(); };
const rule = (ctx, x0, x1, y, c, lw = 0.8) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore(); };
const brand = (ctx, fg) => { line(ctx, [['同甲', '20px SerifBlack', -0.4], ['  동갑내기', '14px PreBold', -0.3]], M, 40, fg); line(ctx, [TX('출처: GenRank.com  ·  '), ...L.weekSegs()], W - M, 40, fg, 'right'); };
const arrowNE = (ctx, x, y, s, c) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s); ctx.moveTo(x + s * 0.28, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y - s * 0.28); ctx.stroke(); ctx.restore(); };
const arrowE = (ctx, x, y, c) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.moveTo(x + 2, y - 6); ctx.lineTo(x + 8.5, y); ctx.lineTo(x + 2, y + 6); ctx.stroke(); ctx.restore(); };
const digits = (ctx, year, x, y, fg) => { for (const d of String(year)) { rr(ctx, x, y, 38, 50, 7, null, fg); flat(ctx, [[d, '46px N9', 0]], x + 19, y + 43, fg); x += 42; } return x; };
// a row of a list: the name, and at the right what it is and where its rank stands on GenRank
const row = (ctx, it, y, fg, o = {}) => {
  line(ctx, [[o.name || it.n, `${o.size || 20}px PreBlack`, -0.8]], o.x || M, y, o.nameColor || fg);
  line(ctx, [NUM(it.y, 13.5), TX(`년 ${it.b}  ·  AI 추천 ${it.cat} `, 11.5, 'SemiBold'), NUM(it.r, 13.5), TX('위', 11.5, 'SemiBold')], W - M - 12, y - 1, fg, 'right'); arrowNE(ctx, W - M - 8, y - 2, 6, fg);
  if (!o.noRule) rule(ctx, M, W - M, y + 13, fg);
};

// =====================================================================================================================
// 1. 화환: the same-age names send a wreath
function wreath(ctx, cx, cy, R, year, o) {
  const g = gz(year), band = o.band || 36, floor = o.floor, RIB = o.rib || BONE;
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 34, cy - R * 0.55); ctx.lineTo(cx + s * 116, floor); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - 92, floor - 62); ctx.lineTo(cx + 92, floor - 62); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  const outerN = Y1 - year, outerW = Math.min(outerN * 1.1, R * 0.27), rOut = R - outerW, rIn = rOut - band, pith = 9;
  let nat = 0; for (let y = model.Y0; y < year; y++) nat += L.th(y); const k = (rIn - pith) / nat;
  const rTop = {}; { let r = pith; for (let y = model.Y0; y < year; y++) { r += L.th(y) * k; rTop[y] = r; } rTop[year] = rOut; for (let y = year + 1; y <= Y1; y++) rTop[y] = rOut + (y - year) * outerW / outerN; }
  for (let y = Y1; y >= model.Y0; y--) { ctx.beginPath(); ctx.arc(cx, cy, rTop[y], 0, TAU); ctx.fillStyle = gz(y).pal.bg; ctx.fill(); }
  for (let y = Y1 - 1; y >= model.Y0; y--) { const a = gz(y), b = gz(y + 1); if (!L.needsKey(a, b)) continue; const th = rTop[y] - (rTop[y - 1] || pith); ctx.beginPath(); ctx.arc(cx, cy, rTop[y], 0, TAU); ctx.strokeStyle = a.e === b.e ? a.pal.fg : INK; ctx.lineWidth = y === year || y === year - 1 ? 1.2 : th > 1.6 ? 0.5 : 0.28; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.strokeStyle = g.pal.fg; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R + 1.2, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
  const rm = rIn + band / 2 - 5.4, segs = []; o.names.forEach((n, i) => { if (i) segs.push(['  ·  ', '13px PreBlack', 0]); segs.push([n, `${o.nameSize || 15.5}px PreBlack`, -0.5]); });
  arcRun(ctx, segs, cx, cy, rm, 0, g.pal.fg, { phi: -runWidth(ctx, segs) / (2 * rm) });
  const rib = (side, draw) => {
    ctx.save(); ctx.translate(cx + side * 3, cy + 4); ctx.rotate(-side * 0.075);
    const w = 56, x0 = side > 0 ? 4 : -4 - w, len = o.ribbon, notch = 15;
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + w, 0); ctx.lineTo(x0 + w, len); ctx.lineTo(x0 + w / 2, len - notch); ctx.lineTo(x0, len); ctx.closePath();
    ctx.fillStyle = RIB; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); draw(x0 + w / 2); ctx.restore();
  };
  const vert = (xc, y, chars, font, step) => { ctx.font = font; ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; for (const ch of chars) { const m = ctx.measureText(ch); ctx.fillText(ch, xc - m.width / 2, y); y += step; } return y; };
  rib(+1, (xc) => {
    if (o.to) { ctx.font = KO(o.to.length > 4 ? 11.5 : 13.5); ctx.fillStyle = INK; const m = ctx.measureText(o.to); ctx.fillText(o.to, xc - m.width / 2, 40); }
    else { ctx.font = KO(12); ctx.fillStyle = 'rgba(14,13,11,.5)'; const t = '받는 이', m = ctx.measureText(t); ctx.fillText(t, xc - m.width / 2, 39); ctx.save(); ctx.strokeStyle = 'rgba(14,13,11,.5)'; ctx.lineWidth = 1; ctx.setLineDash([2.2, 2.6]); ctx.beginPath(); ctx.moveTo(xc - 21, 45.5); ctx.lineTo(xc + 21, 45.5); ctx.stroke(); ctx.restore(); }
    let y = 88; vert(xc, y, o.wish[0], HAN(41), 0); y += 56; vert(xc, y, o.wish.slice(1), HAN(41), 45);
  });
  rib(-1, (xc) => { ctx.font = DG(21); ctx.fillStyle = INK; const t = String(year), m = ctx.measureText(t); ctx.fillText(t, xc - m.width / 2, 42); let y = 88; y = vert(xc, y, '同甲', HAN(41), 45); y += 11; vert(xc, y, '一同', HAN(41), 45); });
  ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 5.2, 0, TAU); ctx.fillStyle = RIB; ctx.fill();
}
const NOTE = '동갑내기가 그린 축하 그림입니다. 이름의 주인이 보낸 것이 아닙니다.';
const wreathA = (rib) => (ctx) => {
  const now = gz(Y1), bg = now.pal.bg, fg = now.pal.fg, year = 1998, g = gz(year), names = ['구글', '순풍산부인과', '스타크래프트'];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['내일 생일인 사람에게,', '28px PreBlack', -1.3]], M, 92, fg); line(ctx, [['동갑내기들이 화환을 보냅니다.', '28px PreBlack', -1.3]], M, 126, fg);
  line(ctx, [TX('AI가 이번 주에 추천한 영화, 책, 게임, 앱 가운데', 12.5, 'SemiBold', -0.2)], M, 153, fg);
  line(ctx, [TX('그 사람과 같은 해에 태어난 이름이 화환에 섭니다.', 12.5, 'SemiBold', -0.2)], M, 171, fg);
  line(ctx, [TX('생일인 사람은', 12.5, 'Bold', -0.2)], M, 205, fg);
  const x = digits(ctx, year, M, 214, fg); line(ctx, [['년생', '20px PreBlack', -0.8]], x + 4, 256, fg);
  line(ctx, [TX(`${g.ko}년 · ${g.el.adj} ${g.animal}`, 12.5, 'Bold', -0.2)], W - M, 240, fg, 'right'); line(ctx, [TX('숫자를 눌러 바꿉니다', 11.5, 'SemiBold', -0.2)], W - M, 258, fg, 'right');
  wreath(ctx, W / 2, 432, 138, year, { names, wish: '祝生日', floor: 740, ribbon: 290, band: 39, nameSize: 16.5, rib });
  rule(ctx, 0, W, 740.6, fg, 1.2);
  line(ctx, [TX('보낸 이  ', 11.5, 'Bold'), TX('1998년생 동갑 '), NUM(43, 14), TX('개 가운데 셋. 이름을 누르면 바뀝니다', 11.5, 'SemiBold')], M, 759, fg);
  line(ctx, [TX(NOTE, 10.5, 'SemiBold', -0.2)], M, 775, fg);
  pill(ctx, M, 786, 206, 48, INK); line(ctx, [['화환 보내기', '18px PreBlack', -0.7]], M + 95, 817, BONE, 'center'); arrowE(ctx, 184, 810, BONE);
  pill(ctx, 236, 786, 134, 48, null, fg); line(ctx, [['전날 밤 알림', '15px PreBlack', -0.5]], 303, 816, fg, 'center');
};
const wreathGot = (year, names, head, sub, to, wish, rib) => (ctx) => {
  const g = gz(year), bg = g.pal.bg, fg = g.pal.fg;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [[head[0], '28px PreBlack', -1.3]], M, 92, fg); line(ctx, [[head[1], '28px PreBlack', -1.3]], M, 126, fg);
  line(ctx, [TX(sub, 12, 'SemiBold', -0.25)], M, 153, fg);
  wreath(ctx, W / 2, 330, 128, year, { names, wish, to, floor: 604, ribbon: 256, band: 37, rib });
  rule(ctx, 0, W, 604.6, fg, 1.2);
  line(ctx, [TX('화환에 선 동갑내기', 12, 'Bold', -0.2)], M, 627, fg);
  let y = 655; for (const n of names) { row(ctx, find(n, year), y, fg); y += 37; }
  line(ctx, [TX(NOTE, 10.5, 'SemiBold', -0.2)], M, 770, fg);
  pill(ctx, M, 786, 206, 48, fg === BONE || fg === PAL[0].fg ? BONE : INK); line(ctx, [['나도 화환 보내기', '17px PreBlack', -0.7]], M + 103, 817, fg === BONE || fg === PAL[0].fg ? INK : BONE, 'center');
  pill(ctx, 236, 786, 134, 48, null, fg); line(ctx, [['동갑 ', '15px PreBlack', -0.5], NUM(model.namesOf[year].length, 17, 9), [' 모두 보기', '15px PreBlack', -0.5]], 303, 816, fg, 'center');
};

// =====================================================================================================================
// 2. 내 나이테: a tree with as many rings as the person is old; on each ring the names born that year
const AGES = { 2022: ['ChatGPT'], 2019: ['기생충'], 2016: ['블랙핑크', '너의 이름은.'], 2013: ['방탄소년단'], 2010: ['인스타그램', '카카오톡'], 2005: ['YouTube', '무한도전'], 2001: ['센과 치히로의 행방불명'] };
function lifeTree(ctx) {
  const birth = 1998, age = Y1 - birth, cx = W / 2, cy = 838, now = gz(Y1), G = { cx, cy, W, M, rApex: (y) => cy - y };
  // the stack, from the bark (this year, wide: it holds the page's head) down to the birth year
  const rings = []; let y = 0;
  for (let yr = Y1; yr >= birth; yr--) { const h = yr === Y1 ? 252 : AGES[yr] ? 54 : yr === birth ? 86 : 4.2; rings.push({ yr, top: y, bot: y + h, open: yr === Y1 || !!AGES[yr] || yr === birth }); y += h; }
  const pithR = cy - y;
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, W, H);
  for (const r of rings) { ctx.beginPath(); ctx.arc(cx, cy, cy - r.top, 0, TAU); ctx.fillStyle = gz(r.yr).pal.bg; ctx.fill(); }
  ctx.beginPath(); ctx.arc(cx, cy, pithR, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  rings.forEach((r, i) => { const up = rings[i - 1]; if (!up) return; const a = gz(r.yr), b = gz(up.yr); if (!L.needsKey(a, b)) return; ctx.beginPath(); ctx.arc(cx, cy, cy - r.top, 0, TAU); ctx.strokeStyle = a.e === b.e ? a.pal.fg : INK; ctx.lineWidth = r.open || up.open ? 1.1 : 0.5; ctx.stroke(); });
  // head, on this year's ring
  const fg = now.pal.fg, t = T(ctx, G, fg);
  L.brandRow(ctx, G, fg, 40, {});
  t([['지민의 나무에는', '28px PreBlack', -1.3]], 92, M, { free: true }); t([[`${numBare(age)} 테가 있습니다.`, '28px PreBlack', -1.3]], 126, M, { free: true });
  t([TX('1998년에 태어나 자라는 동안, 해마다 태어난 이름들입니다.', 12.5, 'SemiBold', -0.2)], 153, M, { free: true });
  t([TX('이번 주에도 AI가 추천하는 이름만 테에 섰습니다.', 12.5, 'SemiBold', -0.2)], 171, M, { free: true });
  t([[String(age), '46px N9', 0.3], [' 살의 테', '18px PreBlack', -0.7]], 232, M, { free: true });
  t([NUM(Y1, 15), TX('  '), HJ(now.stem + now.branch, 13), TX('  올해 태어난 이름 ', 11.5, 'Bold'), NUM(L.cnt(Y1), 15), TX('개', 11.5, 'Bold')], 230, W - M, { align: 'right', free: true });
  // the opened rings
  for (const r of rings) {
    if (!AGES[r.yr]) continue;
    const g = gz(r.yr), c = g.pal.fg, base = r.bot - 17, rad = cy - base, a = r.yr - birth, names = AGES[r.yr];
    const left = [[String(a), '30px N9', 0.2], [' 살', '13px PreBlack', -0.4], ['   ', '13px PreBlack', 0]]; names.forEach((n, i) => { if (i) left.push(['  ·  ', '13px PreBlack', 0]); left.push([n, `${rad < 260 ? 17 : 20}px PreBlack`, -0.8]); });
    const right = [NUM(r.yr, 14), TX('  '), HJ(g.stem + g.branch, 12.5)];
    if (rad >= 300) { put(ctx, G, left, rad, M, c, { free: true }); put(ctx, G, right, rad, W - M, c, { align: 'right', free: true }); }
    else arcRun(ctx, left, cx, cy, rad, 0, c, { phi: -runWidth(ctx, left) / (2 * rad) });
  }
  // the birth year, at the heart
  const gb = gz(birth);
  flat(ctx, [['0', '26px N9', 0.2], [' 살', '12px PreBlack', -0.4], ['   구글  ·  스타크래프트', '16px PreBlack', -0.6]], cx, cy - pithR - 44, gb.pal.fg);
  flat(ctx, [NUM(birth, 14), TX('  '), HJ(gb.stem + gb.branch, 12.5), TX('  태어난 해', 11.5, 'Bold')], cx, cy - pithR - 20, gb.pal.fg);
}
function lifeRing(ctx) {
  const yr = 2005, g = gz(yr), bg = g.pal.bg, fg = g.pal.fg, list = ['YouTube', '무한도전', '용의자 X의 헌신', 'HYBE', '구글 지도'];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['지민이 일곱 살이던 해,', '28px PreBlack', -1.3]], M, 92, fg); line(ctx, [['YouTube가 태어났습니다.', '28px PreBlack', -1.3]], M, 126, fg);
  line(ctx, [TX(`${yr}년 ${g.ko}년에 태어나 이번 주에도 AI가 추천하는 이름 `, 12, 'SemiBold', -0.25), NUM(L.cnt(yr), 14), TX('개입니다.', 12, 'SemiBold', -0.25)], M, 153, fg);
  // where the ring lies in the person's tree: a small section, birth at the heart
  const cx = W / 2, cy = 318, R = 112, birth = 1998; let tot = 0; for (let y = birth; y <= Y1; y++) tot += 1.3 + L.cnt(y) * 0.02; const k = (R - 7) / tot; let r = 7; const top = {};
  for (let y = birth; y <= Y1; y++) { r += (1.3 + L.cnt(y) * 0.02) * k; top[y] = r; }
  for (let y = Y1; y >= birth; y--) { ctx.beginPath(); ctx.arc(cx, cy, top[y], 0, TAU); ctx.fillStyle = y === yr ? BONE : gz(y).pal.bg; ctx.fill(); }
  for (let y = Y1 - 1; y >= birth; y--) { const a = gz(y), b = gz(y + 1); if (!L.needsKey(a, b) && y !== yr && y + 1 !== yr) continue; ctx.beginPath(); ctx.arc(cx, cy, top[y], 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 0.5; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(cx, cy, 7, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R + 1, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  // a pin on the ring
  const pr = (top[yr] + top[yr - 1]) / 2, pa = -0.62, px = cx + pr * Math.sin(pa), py = cy - pr * Math.cos(pa);
  ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(62, 218); ctx.stroke(); ctx.beginPath(); ctx.arc(px, py, 3.4, 0, TAU); ctx.fillStyle = fg; ctx.fill(); ctx.restore();
  line(ctx, [['7', '26px N9', 0.2], [' 살의 테', '13px PreBlack', -0.4]], M, 214, fg);
  line(ctx, [TX('고갱이가 태어난 해 1998,', 11.5, 'Bold')], W - M, 420, fg, 'right'); line(ctx, [TX('껍질이 올해 2026', 11.5, 'Bold')], W - M, 436, fg, 'right');
  rule(ctx, 0, W, 462.6, fg, 1.2);
  line(ctx, [TX('일곱 살의 테에 선 이름', 12, 'Bold', -0.2)], M, 485, fg);
  let y = 513; for (const n of list) { row(ctx, find(n, yr), y, fg, { size: 19 }); y += 36; }
  line(ctx, [TX('이름은 GenRank의 그 이름 페이지로, 분야는 그 분야 순위로 이어집니다.', 10.5, 'SemiBold', -0.2)], M, 708, fg);
  pill(ctx, M, 786, 206, 48, BONE); line(ctx, [['이 나무 보내기', '17px PreBlack', -0.7]], M + 95, 817, INK, 'center'); arrowE(ctx, 190, 810, INK);
  pill(ctx, 236, 786, 134, 48, null, fg); line(ctx, [['여덟 살의 테', '15px PreBlack', -0.5]], 303, 816, fg, 'center');
  line(ctx, [TX('생일마다 테가 하나 늘고, 주마다 테에 선 이름이 바뀝니다.', 11.5, 'Bold', -0.2)], M, 762, fg);
}

// =====================================================================================================================
// 3. 출석부와 짝꿍: type a name; it takes its seat among the names of its year, 가나다순
function seat(ctx) {
  const year = 1990, g = gz(year), bg = g.pal.bg, fg = g.pal.fg, me = '김서준', all = model.namesOf[year].slice().sort(byGanada), at = all.findIndex((x) => byGanada({ n: me }, x) < 0), prev = all[at - 1], next = all[at];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // the ring, opened: neighbours above and below
  const cx = W / 2, cy = 1080, G = { cx, cy, W, M, rApex: (y) => cy - y }, yT = 268, yB = 392;
  const above = [year + 4, year + 3, year + 2, year + 1], below = [year - 1, year - 2, year - 3, year - 4, year - 5];
  { let y = yT - 10 * above.length; ctx.beginPath(); ctx.arc(cx, cy, cy - y, 0, TAU); ctx.fillStyle = bg; ctx.fill(); above.forEach((yr, i) => { ctx.beginPath(); ctx.arc(cx, cy, cy - (y + i * 10), 0, TAU); ctx.fillStyle = gz(yr).pal.bg; ctx.fill(); }); }
  ctx.beginPath(); ctx.arc(cx, cy, cy - yT, 0, TAU); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
  below.forEach((yr, i) => { ctx.beginPath(); ctx.arc(cx, cy, cy - (yB + i * 10), 0, TAU); ctx.fillStyle = gz(yr).pal.bg; ctx.fill(); if (i === 0) { ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); } });
  ctx.beginPath(); ctx.arc(cx, cy, cy - (yB + below.length * 10), 0, TAU); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, yT - 10 * above.length - 30 > 0 ? 0 : 0);
  brand(ctx, fg);
  line(ctx, [['1990년생 반,', '28px PreBlack', -1.3]], M, 92, fg); line(ctx, [['김서준의 짝꿍은 김연아입니다.', '26px PreBlack', -1.3]], M, 126, fg);
  line(ctx, [TX('1990년에 태어나 이번 주에도 AI가 추천하는 이름 ', 12, 'SemiBold', -0.25), NUM(all.length, 14), TX('개와 한 반입니다.', 12, 'SemiBold', -0.25)], M, 153, fg);
  // fields
  const x = digits(ctx, year, M, 170, fg); line(ctx, [['년생', '17px PreBlack', -0.7]], x + 2, 209, fg);
  rr(ctx, 248, 170, 122, 50, 7, null, fg); line(ctx, [[me, '22px PreBlack', -0.9]], 262, 204, fg); line(ctx, [TX('이름', 10.5, 'Bold')], 344, 186, fg);
  // seats on the ring
  const t = T(ctx, G, fg), mid = 345, rM = cy - mid;
  const wMe = runWidth(ctx, [[me, '24px PreBlack', -1]]) + 30, a0 = -wMe / (2 * rM), cap = capsulePhi(ctx, G, rM + 8, a0, -a0, 40, INK); capLabel(ctx, G, cap, [[me, '24px PreBlack', -1]], BONE, 8.5);
  const lw = runWidth(ctx, [[prev.n, '24px PreBlack', -1]]), rw = runWidth(ctx, [[next.n, '24px PreBlack', -1]]), gap = 16 / rM;
  arcRun(ctx, [[prev.n, '24px PreBlack', -1]], cx, cy, rM, 0, fg, { phi: a0 - gap - lw / rM }); arcRun(ctx, [[next.n, '24px PreBlack', -1]], cx, cy, rM, 0, fg, { phi: -a0 + gap });
  const far = (it, phi, right) => { const s = [[it.n, '13px PreBold', -0.3]], w = runWidth(ctx, s); arcRun(ctx, s, cx, cy, rM, 0, 'rgba(14,13,11,.55)', { phi: right ? phi : phi - w / rM }); };
  far(all[at - 2], a0 - gap - lw / rM - 14 / rM, false); far(all[at + 1], -a0 + gap + rw / rM + 14 / rM, true);
  const num = (n, phi, w) => arcRun(ctx, [NUM(n, 13), TX('번', 10.5, 'Bold')], cx, cy, rM + 34, 0, fg, { phi: phi + (w - 22) / (2 * (rM + 34)) });
  num(at, a0 - gap - lw / rM, lw); num(at + 1, -a0 + gap, rw);
  arcRun(ctx, [TX('새 자리', 10.5, 'Bold')], cx, cy, rM + 34, 0, fg, { phi: -18 / (rM + 34) });
  arcRun(ctx, [TX('가나다순으로 앉습니다. 동갑이니까, 위아래 없이.', 11.5, 'Bold', -0.2)], cx, cy, cy - 380, 0, fg, { phi: -runWidth(ctx, [TX('가나다순으로 앉습니다. 동갑이니까, 위아래 없이.', 11.5, 'Bold', -0.2)]) / (2 * (cy - 380)) });
  // the roll
  line(ctx, [TX('출석부', 12, 'Bold', -0.2)], M, 487, fg); line(ctx, [TX('이번 주 전학 온 이름 ', 11.5, 'Bold'), NUM(all.filter((z) => z.new).length, 14), TX('개. 주마다 자리가 바뀝니다', 11.5, 'Bold')], W - M, 487, fg, 'right');
  let y = 517; const show = [all[at - 2], all[at - 1], null, all[at], all[at + 1], all[at + 2]];
  show.forEach((it, i) => {
    if (!it) { ctx.fillStyle = INK; ctx.fillRect(0, y - 23, W, 36); line(ctx, [[me, '20px PreBlack', -0.8]], M + 30, y, BONE); line(ctx, [TX('구글도 유튜브도 아닌, 받는 사람의 이름', 11.5, 'SemiBold')], W - M, y - 1, BONE, 'right'); line(ctx, [TX('▸', 12, 'Black')], M + 6, y - 1, BONE); y += 36; return; }
    const no = all.indexOf(it) + 1; line(ctx, [NUM(no, 15)], M + 6, y - 1, fg); row(ctx, it, y, fg, { x: M + 30, size: 20 }); y += 36;
  });
  pill(ctx, M, 786, 206, 48, INK); line(ctx, [['자리표 보내기', '17px PreBlack', -0.7]], M + 95, 817, BONE, 'center'); arrowE(ctx, 186, 810, BONE);
  pill(ctx, 236, 786, 134, 48, null, fg); line(ctx, [['반 전체 ', '15px PreBlack', -0.5], NUM(all.length, 17, 9), ['명', '15px PreBlack', -0.5]], 303, 816, fg, 'center');
  line(ctx, [TX('짝꿍의 이름을 누르면 GenRank의 그 이름 페이지가 열립니다.', 10.5, 'SemiBold', -0.2)], M, 762, fg);
}
function seatCard(ctx) {
  const year = 1990, g = gz(year), fg = INK, me = '김서준';
  ctx.fillStyle = PAL[2].bg; ctx.fillRect(0, 0, W, H);      // the card stands on last year's ring (1989, yellow), the 1990 ring runs across it
  const cx = W / 2, cy = 1500, G = { cx, cy, W, M, rApex: (y) => cy - y };
  ctx.beginPath(); ctx.arc(cx, cy, cy - 250, 0, TAU); ctx.fillStyle = BONE; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, cy - 560, 0, TAU); ctx.fillStyle = PAL[2].bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  for (const [i, yr] of [1988, 1987, 1986, 1985, 1984].entries()) { ctx.beginPath(); ctx.arc(cx, cy, cy - (640 + i * 34), 0, TAU); ctx.fillStyle = gz(yr).pal.bg; ctx.fill(); }
  for (const [i, yr] of [1994, 1993, 1992, 1991].entries()) { ctx.beginPath(); ctx.arc(cx, cy, cy - (60 + i * 0), 0, TAU); }
  const t = T(ctx, G, fg);
  L.brandRow(ctx, G, fg, 52, {});
  t([['庚午', '112px SerifBlack', 0]], 208, cx, { align: 'center' });
  t([['1990', '58px N9', 0.3], [' 년생 반', '20px PreBlack', -0.8]], 322, M, { free: true }); t([TX('경오년 · 흰 말', 13.5, 'Black', -0.3)], 318, W - M, { align: 'right', free: true });
  t([TX('가나다순 자리표', 12, 'Bold')], 366, cx, { align: 'center' });
  const rM = cy - 432, wMe = runWidth(ctx, [[me, '34px PreBlack', -1.4]]) + 40, a0 = -wMe / (2 * rM), cap = capsulePhi(ctx, G, rM + 12, a0, -a0, 56, INK); capLabel(ctx, G, cap, [[me, '34px PreBlack', -1.4]], BONE, 12);
  t([['김보경', '22px PreBlack', -0.9]], 432, M, { free: true }); t([['김연아', '22px PreBlack', -0.9]], 432, W - M, { align: 'right', free: true });
  t([TX('2번', 11.5, 'Bold')], 400, M, { free: true }); t([TX('3번', 11.5, 'Bold')], 400, W - M, { align: 'right', free: true });
  t([['짝꿍은 김연아.', '30px PreBlack', -1.3]], 506, cx, { align: 'center' });
  t([TX('동갑이니까, 위아래 없이 가나다순.', 13, 'Black', -0.3)], 534, cx, { align: 'center' });
  flat(ctx, [TX('출처: GenRank.com  ·  12월 27일 주  ·  주마다 자리가 바뀝니다', 11, 'Bold', -0.2)], cx, 612, fg);
}

// =====================================================================================================================
// 4. 위아래: ten names a day; is each older or younger than you
function game(ctx) {
  const fg = INK, it = find('스타크래프트');
  ctx.fillStyle = BONE; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['이 이름, 나보다', '28px PreBlack', -1.3]], M, 92, fg); line(ctx, [['위일까요 아래일까요.', '28px PreBlack', -1.3]], M, 126, fg);
  line(ctx, [TX('AI가 이번 주에 추천한 이름으로 날마다 열 문제. 맞히면 그 나이테가 열립니다.', 12, 'SemiBold', -0.25)], M, 153, fg);
  // progress: ten rings
  for (let i = 0; i < 10; i++) { const x = M + 9 + i * 24.4, done = i < 2; ctx.beginPath(); ctx.arc(x, 186, 8, 0, TAU); if (done) { ctx.fillStyle = [PAL[0].bg, PAL[1].bg][i]; ctx.fill(); } ctx.strokeStyle = INK; ctx.lineWidth = i === 2 ? 2.4 : 1.2; ctx.stroke(); }
  line(ctx, [NUM(3, 16, 9), TX(' / ', 12, 'Bold'), NUM(10, 16, 9)], W - M, 191, fg, 'right');
  // the card, face down: rings without colour
  rr(ctx, M, 214, W - 2 * M, 300, 18, INK);
  ctx.save(); ctx.beginPath(); ctx.rect(M, 214, W - 2 * M, 300); ctx.clip(); for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(W - 64, 560, 60 + i * 21, 0, TAU); ctx.strokeStyle = 'rgba(242,238,228,.16)'; ctx.lineWidth = 1; ctx.stroke(); } ctx.restore();
  line(ctx, [TX('게임', 12, 'Bold')], M + 22, 252, BONE);
  line(ctx, [['스타크래프트', '40px PreBlack', -1.8]], M + 22, 306, BONE);
  line(ctx, [TX(`AI 추천 ${it.cat} `, 12.5, 'SemiBold'), NUM(it.r, 15), TX('위', 12.5, 'SemiBold')], M + 22, 334, BONE); arrowNE(ctx, M + 22 + runWidth(ctx, [TX(`AI 추천 ${it.cat} `, 12.5, 'SemiBold'), NUM(it.r, 15), TX('위', 12.5, 'SemiBold')]) + 5, 332, 6, BONE);
  line(ctx, [['?', '120px N9', 0], ['?', '120px N9', 0], ['?', '120px N9', 0], ['?', '120px N9', 0]], M + 20, 486, BONE); line(ctx, [['년생', '20px PreBlack', -0.8]], M + 222, 484, BONE);
  // my year, and three answers
  line(ctx, [NUM(1998, 22, 9), TX(' 년생인 나보다', 13, 'Bold')], M, 552, fg); line(ctx, [TX('내 해 바꾸기', 11.5, 'Bold')], W - M, 551, fg, 'right'); rule(ctx, W - M - 62, W - M, 555, fg, 1);
  const bw = (W - 2 * M - 16) / 3; [['위', '먼저 태어남', PAL[0]], ['동갑', '같은 해', PAL[2]], ['아래', '나중에 태어남', PAL[1]]].forEach(([a, b, p], i) => { const x = M + i * (bw + 8); rr(ctx, x, 570, bw, 96, 16, p.bg, INK, 1.8); line(ctx, [[a, '30px PreBlack', -1.2]], x + bw / 2, 622, p.fg, 'center'); line(ctx, [TX(b, 11.5, 'Bold')], x + bw / 2, 646, p.fg, 'center'); });
  rule(ctx, 0, W, 700.6, fg, 1.2);
  line(ctx, [TX('어제의 서열표  ', 11.5, 'Bold'), NUM(7, 15), TX(' / ', 11.5, 'Bold'), NUM(10, 15), TX('  ·  나는 열 이름 가운데 여섯째였습니다', 11.5, 'SemiBold')], M, 728, fg);
  line(ctx, [TX('문제는 주마다 새 순위에서 뽑습니다. 이름을 누르면 GenRank의 그 이름 페이지가 열립니다.', 10.5, 'SemiBold', -0.25)], M, 762, fg);
  pill(ctx, M, 786, 206, 48, INK); line(ctx, [['서열표 보내기', '17px PreBlack', -0.7]], M + 95, 817, BONE, 'center'); arrowE(ctx, 186, 810, BONE);
  pill(ctx, 236, 786, 134, 48, null, fg); line(ctx, [['동갑만 보기', '15px PreBlack', -0.5]], 303, 816, fg, 'center');
}
function gameBoard(ctx) {
  const g = gz(1998), bg = g.pal.bg, fg = g.pal.fg, mine = 1998;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['스타크래프트는', '28px PreBlack', -1.3]], M, 92, fg); line(ctx, [['1998년생, 동갑입니다.', '28px PreBlack', -1.3]], M, 126, fg);
  line(ctx, [TX('무인년 · 노란 호랑이의 해에 발매. 같은 나이테에 선 이름이 ', 12, 'SemiBold', -0.25), NUM(L.cnt(1998), 14), TX('개입니다.', 12, 'SemiBold', -0.25)], M, 153, fg);
  line(ctx, [TX('오늘의 서열표', 12, 'Bold', -0.2)], M, 196, fg); line(ctx, [NUM(7, 16, 9), TX(' / ', 12, 'Bold'), NUM(10, 16, 9), TX('  맞힘', 11.5, 'Bold')], W - M, 196, fg, 'right');
  const list = ['볼프강 아마데우스 모차르트', 'Reuters', '서울대학교', '슬램덩크', '원피스', '스타크래프트', 'Roblox', '마인크래프트', '기생충', 'ChatGPT'].map((n) => find(n)).sort((a, b) => a.y - b.y);
  let y = 226, n = 1;
  for (const it of list) {
    const gg = gz(it.y);
    if (it.y === mine) { ctx.fillStyle = INK; ctx.fillRect(0, y - 22, W, 34); line(ctx, [NUM(n, 15)], M, y - 1, BONE); line(ctx, [['나, 그리고 스타크래프트', '18px PreBlack', -0.7]], M + 30, y, BONE); line(ctx, [NUM(it.y, 15), TX('  '), HJ(gg.stem + gg.branch, 12.5), TX('  동갑', 11.5, 'Bold')], W - M, y - 1, BONE, 'right'); }
    else { line(ctx, [NUM(n, 15)], M, y - 1, fg); ctx.beginPath(); ctx.arc(M + 36, y - 6, 6.5, 0, TAU); ctx.fillStyle = gg.pal.bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); line(ctx, [[it.n, '18px PreBlack', -0.7]], M + 52, y, fg); line(ctx, [NUM(it.y, 15), TX(it.y < mine ? `  ${mine - it.y}해 위` : `  ${it.y - mine}해 아래`, 11.5, 'Bold')], W - M - 12, y - 1, fg, 'right'); arrowNE(ctx, W - M - 8, y - 2, 6, fg); rule(ctx, M, W - M, y + 12, fg); }
    y += 34; n++;
  }
  line(ctx, [TX('가장 위는 모차르트(1756년), 가장 아래는 ChatGPT(2022년). 열 이름이 266해에 걸쳐 있습니다.', 10.5, 'SemiBold', -0.3)], M, 592, fg);
  rule(ctx, 0, W, 612.6, fg, 1.2);
  line(ctx, [['내일은 새 열 문제.', '24px PreBlack', -1]], M, 652, fg);
  line(ctx, [TX('일요일마다 GenRank의 새 순위가 오면 문제에 나오는 이름도 바뀝니다.', 12, 'SemiBold', -0.25)], M, 676, fg);
  line(ctx, [TX('동갑을 맞히면 그 이름과 내 해가 한 테에 선 카드를 받습니다.', 12, 'SemiBold', -0.25)], M, 694, fg);
  pill(ctx, M, 786, 206, 48, INK); line(ctx, [['서열표 보내기', '17px PreBlack', -0.7]], M + 95, 817, BONE, 'center'); arrowE(ctx, 186, 810, BONE);
  pill(ctx, 236, 786, 134, 48, null, fg); line(ctx, [['동갑 ', '15px PreBlack', -0.5], NUM(43, 17, 9), ['개 보기', '15px PreBlack', -0.5]], 303, 816, fg, 'center');
}

// =====================================================================================================================
function sheet(file, title, frames) {
  const Z = 3, GAP = 44, PAD = 56, CAP = 64, TOP = title ? 64 : 0;
  const cv = createCanvas((PAD * 2 + frames.length * W + (frames.length - 1) * GAP) * Z, (PAD + TOP + H + CAP + PAD - 20) * Z), ctx = cv.getContext('2d');
  ctx.scale(Z, Z); ctx.fillStyle = '#1b1a17'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (title) { line(ctx, [[title[0], '30px PreBlack', -1.2]], PAD, PAD + 22, BONE); line(ctx, [[title[1], '14px PreSemiBold', -0.3]], PAD, PAD + 46, '#b9b4a8'); }
  frames.forEach(([fn, t1, t2], i) => {
    const x = PAD + i * (W + GAP);
    ctx.save(); ctx.translate(x, PAD + TOP); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); fn(ctx); ctx.restore();
    ctx.save(); ctx.translate(x, PAD + TOP + H); flat(ctx, [[t1, '17px PreBlack', -0.6]], W / 2, 34, BONE); flat(ctx, [[t2, '12.5px PreSemiBold', -0.2]], W / 2, 55, '#b9b4a8'); ctx.restore();
  });
  fs.mkdirSync(OUTDIR, { recursive: true }); fs.writeFileSync(path.join(OUTDIR, file), cv.toBuffer('image/png')); console.log('wrote', file, cv.width, cv.height);
}
const only = process.argv[4];
if (!only || only === '1') sheet('1-wreath.png', ['구상 1. 동갑 화환', '생일 전날 밤, 생일인 사람과 동갑인 이름들이 축하 화환에 섭니다. 리본을 축하 색으로 바꾸고, 그림이라는 것을 화면에 밝혔습니다.'], [
  [wreathA(PINK), '보내는 사람의 첫 화면', '분홍 리본. 넣을 것 없이 화환이 서 있습니다'],
  [wreathGot(1994, ['프렌즈', '중경삼림', '라이온 킹'], ['지민 님께', '생일 화환이 왔습니다.'], '1994년 갑술년에 함께 태어나, 이번 주에도 AI가 추천하는 이름들입니다.', '지민 님', '祝生日', PINK), '받는 사람이 여는 화면', '리본 머리에 제 이름이 있습니다'],
  [wreathGot(Y1 - 59, ['현대자동차', 'GS칼텍스', '한국수자원공사'], ['아버지께', '환갑 화환이 왔습니다.'], `${Y1 - 59}년 정미년생은 ${Y1 + 1}년에 예순 해를 돌아 제 해를 다시 맞습니다.`, '아버지', '祝還甲', PINK), '나이를 아는 리본', '예순이면 祝 還甲, 일흔이면 祝 古稀'],
  [wreathA(GOLD), '금색 리본으로 바꾼 판', '분홍과 견주어 보시라고 그렸습니다'],
]);
if (!only || only === '2') sheet('2-lifetree.png', ['구상 2. 내 나이만큼 테가 있는 나무', '태어난 해를 넣으면 나이만큼 테가 있는 나무가 서고, 테마다 그해 태어난 이름이 섭니다. 생일에 그 사람의 나무를 보냅니다.'], [
  [lifeTree, '한 사람의 나무', '위가 올해, 아래로 내려가면 태어난 해입니다'],
  [lifeRing, '테 하나를 열면', '그 나이에 태어난 이름과 GenRank 링크'],
]);
if (!only || only === '3') sheet('3-seat.png', ['구상 3. 출석부와 짝꿍', '이름과 태어난 해를 넣으면 동갑 이름들 사이 가나다순 내 자리가 생기고, 양옆 짝꿍이 나옵니다. 주마다 전학생이 와서 자리가 바뀝니다.'], [
  [seat, '이름을 넣은 첫 화면', '나이테 한 줄이 한 반, 자리는 가나다순'],
  [seatCard, '보내는 자리표', '짝꿍이 누구인지 한 장에'],
]);
if (!only || only === '4') sheet('4-game.png', ['구상 4. 위아래 열 문제', 'AI가 추천한 이름이 나보다 먼저 태어났는지 나중에 태어났는지 맞히는 하루 열 문제. 끝나면 서열표가 나옵니다.'], [
  [game, '첫 화면이 곧 문제', '넣을 것 없이 누르면 시작합니다'],
  [gameBoard, '맞힌 뒤의 서열표', '나를 끼워 넣은 열 이름의 나이 순서'],
]);
