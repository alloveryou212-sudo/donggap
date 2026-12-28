// A concept sheet, not part of the site: the wreath ("동갑 화환") drawn with the site's own kit and this week's names.
// usage: node scripts/dev/concept-wreath.mjs <serif-extra.ttf> <out.png>
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { initFonts, ROOT } from '../lib/env.mjs';
import { createKit, css, runWidth, flat, arcRun, TX, NUM, advs } from '../../src/core/kit.js';
import { buildModel } from '../../src/core/model.js';
import { gz, PAL, INK, BONE, numAdj } from '../../src/core/ganzhi.js';

initFonts();
GlobalFonts.registerFromPath(process.argv[2], 'SerifX');
const OUT = process.argv[3] || 'out/concept-wreath.png';
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8')), Y1 = S.bark;
const model = buildModel({ names: S.names, week: S.week, Y1, undated: S.undated_count }), L = createKit(model);
const TAU = Math.PI * 2, W = 390, H = 844;
const byName = (y, n) => model.namesOf[y].find((x) => x.n === n);

// ---- the wreath: the whole tree as a disc, the chosen year's ring opened wide to carry its names; two ribbons hang from the pith; an easel behind
function wreath(ctx, cx, cy, R, year, o) {
  const g = gz(year), band = o.band || 36, floor = o.floor, bg = o.bg;
  // easel
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 34, cy - R * 0.55); ctx.lineTo(cx + s * 116, floor); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - 92, floor - 62); ctx.lineTo(cx + 92, floor - 62); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  // radii
  const outerN = Y1 - year, outerW = Math.min(outerN * 1.1, R * 0.27), rOut = R - outerW, rIn = rOut - band, pith = 9;
  let nat = 0; for (let y = model.Y0; y < year; y++) nat += L.th(y); const k = (rIn - pith) / nat;
  const rTop = {}; { let r = pith; for (let y = model.Y0; y < year; y++) { r += L.th(y) * k; rTop[y] = r; } rTop[year] = rOut; for (let y = year + 1; y <= Y1; y++) rTop[y] = rOut + (y - year) * outerW / outerN; }
  for (let y = Y1; y >= model.Y0; y--) { ctx.beginPath(); ctx.arc(cx, cy, rTop[y], 0, TAU); ctx.fillStyle = gz(y).pal.bg; ctx.fill(); }
  // hairlines where two neighbours share a colour (or yellow meets bone), as on the tree
  for (let y = Y1 - 1; y >= model.Y0; y--) { const a = gz(y), b = gz(y + 1); if (!L.needsKey(a, b)) continue; const th = rTop[y] - (rTop[y - 1] || pith); ctx.beginPath(); ctx.arc(cx, cy, rTop[y], 0, TAU); ctx.strokeStyle = a.e === b.e ? a.pal.fg : INK; ctx.lineWidth = y === year || y === year - 1 ? 1.2 : th > 1.6 ? 0.5 : 0.28; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.strokeStyle = g.pal.fg; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R + 1.2, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();      // bark
  // the names on the opened ring
  const rm = rIn + band / 2 - 5.4, segs = []; o.names.forEach((n, i) => { if (i) segs.push(['  ·  ', '13px PreBlack', 0]); segs.push([n, `${o.nameSize || 15.5}px PreBlack`, -0.5]); });
  arcRun(ctx, segs, cx, cy, rm, 0, g.pal.fg, { phi: -runWidth(ctx, segs) / (2 * rm) });
  // small: the year and its name, under the names' arc, upside to be read at the foot of the ring is hidden by the ribbons, so it stands inside the ring's lower edge left and right
  // ribbons
  const rib = (side, draw) => {
    ctx.save(); ctx.translate(cx + side * 3, cy + 4); ctx.rotate(-side * (o.splay ?? 0.075));
    const w = 56, x0 = side > 0 ? 4 : -4 - w, len = o.ribbon, notch = 15;
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + w, 0); ctx.lineTo(x0 + w, len); ctx.lineTo(x0 + w / 2, len - notch); ctx.lineTo(x0, len); ctx.closePath();
    ctx.fillStyle = BONE; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineJoin = 'miter'; ctx.stroke();
    draw(x0 + w / 2); ctx.restore();
  };
  const vert = (xc, y, chars, font, step, color = INK) => { ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; for (const ch of chars) { const m = ctx.measureText(ch); ctx.fillText(ch, xc - m.width / 2, y); y += step; } return y; };
  const HAN = (px) => `900 ${px}px "SerifX"`, KO = (px) => `900 ${px}px "Pretendard 900"`, DG = (px) => `900 ${px}px "Sofia Sans Extra Condensed 900"`;
  rib(+1, (xc) => {      // seen from the front, the right ribbon carries the wish; at its head, whom it is for
    if (o.to) { ctx.font = KO(o.to.length > 4 ? 11.5 : 13.5); ctx.fillStyle = INK; const m = ctx.measureText(o.to); ctx.fillText(o.to, xc - m.width / 2, 40); }
    else { ctx.font = KO(12); ctx.fillStyle = 'rgba(14,13,11,.42)'; const t = '받는 이', m = ctx.measureText(t); ctx.fillText(t, xc - m.width / 2, 39); ctx.save(); ctx.strokeStyle = 'rgba(14,13,11,.42)'; ctx.lineWidth = 1; ctx.setLineDash([2.2, 2.6]); ctx.beginPath(); ctx.moveTo(xc - 21, 45.5); ctx.lineTo(xc + 21, 45.5); ctx.stroke(); ctx.restore(); }
    let y = 88; vert(xc, y, o.wish[0], HAN(41), 0); y += 56; vert(xc, y, o.wish.slice(1), HAN(41), 45);
  });
  rib(-1, (xc) => {      // the left one says who sends it
    ctx.font = DG(21); ctx.fillStyle = INK; const t = String(year), m = ctx.measureText(t); ctx.fillText(t, xc - m.width / 2, 42);
    let y = 88; y = vert(xc, y, '同甲', HAN(41), 45); y += 11; vert(xc, y, '一同', HAN(41), 45);
  });
  // the knot: the pith
  ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 5.2, 0, TAU); ctx.fillStyle = g.pal.bg === INK ? BONE : g.pal.bg; ctx.fill();
}
const line = (ctx, segs, x, y, color, align = 'left') => { const w = runWidth(ctx, segs); flat(ctx, segs, align === 'left' ? x + w / 2 : align === 'right' ? x - w / 2 : x, y, color); return w; };
const pill = (ctx, x, y, w, h, fill, stroke) => { ctx.save(); ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); } ctx.restore(); };
const brand = (ctx, fg) => { line(ctx, [['同甲', '20px SerifBlack', -0.4], ['  동갑내기', '14px PreBold', -0.3]], 20, 40, fg); line(ctx, [TX('출처: GenRank.com  ·  '), ...L.weekSegs()], W - 20, 40, fg, 'right'); };
const arrowNE = (ctx, x, y, s, c) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s); ctx.moveTo(x + s * 0.28, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y - s * 0.28); ctx.stroke(); ctx.restore(); };

// ---- frame A: the first screen. Nothing to type: a year is already set, its wreath already stands.
function frameA(ctx) {
  const now = gz(Y1), bg = now.pal.bg, fg = now.pal.fg, year = 1998, g = gz(year), names = ['구글', '순풍산부인과', '킬리안 음바페'];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['내일 생일인 사람에게,', '28px PreBlack', -1.3]], 20, 92, fg);
  line(ctx, [['동갑내기들이 화환을 보냅니다.', '28px PreBlack', -1.3]], 20, 126, fg);
  line(ctx, [TX('AI가 이번 주에 추천한 영화, 책, 사람, 앱 가운데', 12.5, 'SemiBold', -0.2)], 20, 153, fg);
  line(ctx, [TX('그 사람과 같은 해에 태어난 이름이 보내는 사람입니다.', 12.5, 'SemiBold', -0.2)], 20, 171, fg);
  // the year, already set
  line(ctx, [TX('생일인 사람은', 12.5, 'Bold', -0.2)], 20, 205, fg);
  let x = 20; for (const d of String(year)) { ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 1.6; ctx.beginPath(); const r = 7, w = 38, h = 50, y = 214; ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.stroke(); ctx.restore(); const dw = runWidth(ctx, [[d, '46px N9', 0]]); flat(ctx, [[d, '46px N9', 0]], x + 19, 257, fg); x += 42; }
  line(ctx, [['년생', '20px PreBlack', -0.8]], x + 4, 256, fg);
  line(ctx, [TX(`${g.ko}년 · ${g.el.adj} ${g.animal}`, 12.5, 'Bold', -0.2)], W - 20, 240, fg, 'right');
  line(ctx, [TX('숫자를 눌러 바꿉니다', 11.5, 'SemiBold', -0.2)], W - 20, 258, fg, 'right');
  wreath(ctx, W / 2, 432, 138, year, { names, wish: '祝生日', floor: 742, ribbon: 292, bg, band: 39, nameSize: 16.5 });
  ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 742.6); ctx.lineTo(W, 742.6); ctx.stroke(); ctx.restore();
  line(ctx, [TX('보낸 이  ', 11.5, 'Bold'), TX('1998년생 동갑 '), NUM(43, 14), TX('개 가운데 셋. 이름을 누르면 바뀝니다', 11.5, 'SemiBold')], 20, 765, fg);
  pill(ctx, 20, 780, 206, 50, INK); line(ctx, [['화환 보내기', '18px PreBlack', -0.7]], 20 + 103 - 8, 812, BONE, 'center');
  ctx.save(); ctx.strokeStyle = BONE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(176, 805); ctx.lineTo(192, 805); ctx.moveTo(186, 799); ctx.lineTo(192.5, 805); ctx.lineTo(186, 811); ctx.stroke(); ctx.restore();
  pill(ctx, 236, 780, 134, 50, null, fg); line(ctx, [['전날 밤 알림', '15px PreBlack', -0.5]], 303, 811, fg, 'center');
}
// ---- frame B: what the person with the birthday opens
function frameB(ctx) {
  const year = 1994, g = gz(year), bg = g.pal.bg, fg = g.pal.fg, names = ['프렌즈', '중경삼림', '오타니 쇼헤이'];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['지민 님께', '28px PreBlack', -1.3]], 20, 92, fg);
  line(ctx, [['생일 화환이 왔습니다.', '28px PreBlack', -1.3]], 20, 126, fg);
  line(ctx, [TX(`${year}년 ${g.ko}년에 함께 태어나, 이번 주에도 AI가 추천하는 이름들이 보냅니다.`, 12, 'SemiBold', -0.25)], 20, 153, fg);
  wreath(ctx, W / 2, 330, 128, year, { names, wish: '祝生日', to: '지민 님', floor: 606, ribbon: 258, bg, band: 37 });
  ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 606.6); ctx.lineTo(W, 606.6); ctx.stroke(); ctx.restore();
  line(ctx, [TX('화환을 보낸 동갑내기', 12, 'Bold', -0.2)], 20, 631, fg);
  let y = 660;
  for (const n of names) {
    const it = byName(year, n); line(ctx, [[n, '20px PreBlack', -0.8]], 20, y, fg);
    const w = line(ctx, [NUM(year, 13.5), TX(`년 ${it.b}  ·  AI 추천 ${it.cat} `, 11.5, 'SemiBold'), NUM(it.r, 13.5), TX('위', 11.5, 'SemiBold')], W - 20 - 12, y - 1, fg, 'right'); arrowNE(ctx, W - 20 - 8, y - 2, 6, fg);
    ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(20, y + 13); ctx.lineTo(W - 20, y + 13); ctx.stroke(); ctx.restore();
    y += 38;
  }
  pill(ctx, 20, 780, 206, 50, BONE); line(ctx, [['나도 화환 보내기', '17px PreBlack', -0.7]], 123, 812, INK, 'center');
  pill(ctx, 236, 780, 134, 50, null, fg); line(ctx, [['동갑 ', '15px PreBlack', -0.5], NUM(model.namesOf[year].length, 17, 9), [' 모두 보기', '15px PreBlack', -0.5]], 303, 811, fg, 'center');
}
// ---- frame C: the ribbon knows the age. Sixty years on, a year's own name comes round again: 還甲
function frameC(ctx) {
  const year = Y1 - 59, g = gz(year), bg = g.pal.bg, fg = g.pal.fg, names = ['현대자동차', '송강호', '사티아 나델라'];      // as the page will stand once the week of 2027 comes in
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); brand(ctx, fg);
  line(ctx, [['아버지께', '28px PreBlack', -1.3]], 20, 92, fg);
  line(ctx, [['환갑 화환이 왔습니다.', '28px PreBlack', -1.3]], 20, 126, fg);
  line(ctx, [TX(`${year}년 ${g.ko}년생은 ${Y1 + 1}년에 예순 해를 돌아 제 해를 다시 맞습니다.`, 12, 'SemiBold', -0.25)], 20, 153, fg);
  wreath(ctx, W / 2, 330, 128, year, { names, wish: '祝還甲', to: '아버지', floor: 606, ribbon: 258, bg, band: 37 });
  ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 606.6); ctx.lineTo(W, 606.6); ctx.stroke(); ctx.restore();
  line(ctx, [TX('화환을 보낸 동갑내기', 12, 'Bold', -0.2)], 20, 631, fg);
  let y = 660;
  for (const n of names) {
    const it = byName(year, n); line(ctx, [[n, '20px PreBlack', -0.8]], 20, y, fg);
    line(ctx, [NUM(year, 13.5), TX(`년 ${it.b}  ·  AI 추천 ${it.cat} `, 11.5, 'SemiBold'), NUM(it.r, 13.5), TX('위', 11.5, 'SemiBold')], W - 20 - 12, y - 1, fg, 'right'); arrowNE(ctx, W - 20 - 8, y - 2, 6, fg);
    ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(20, y + 13); ctx.lineTo(W - 20, y + 13); ctx.stroke(); ctx.restore();
    y += 38;
  }
  pill(ctx, 20, 780, 206, 50, INK); line(ctx, [['나도 화환 보내기', '17px PreBlack', -0.7]], 123, 812, BONE, 'center');
  pill(ctx, 236, 780, 134, 50, null, fg); line(ctx, [['동갑 ', '15px PreBlack', -0.5], NUM(model.namesOf[year].length, 17, 9), [' 모두 보기', '15px PreBlack', -0.5]], 303, 811, fg, 'center');
}

const Z = 3, GAP = 44, PAD = 56, CAP = 64, frames = [[frameA, '보내는 사람의 첫 화면', '넣을 것 없이 화환이 서 있습니다'], [frameB, '받는 사람이 여는 화면', '링크를 누르면 리본에 제 이름이 있습니다'], [frameC, '나이를 아는 리본', '예순이면 祝 還甲, 일흔이면 祝 古稀']];
const cv = createCanvas((PAD * 2 + frames.length * W + (frames.length - 1) * GAP) * Z, (PAD + H + CAP + PAD - 20) * Z), ctx = cv.getContext('2d');
ctx.scale(Z, Z); ctx.fillStyle = '#1b1a17'; ctx.fillRect(0, 0, cv.width, cv.height);
frames.forEach(([fn, t1, t2], i) => {
  const x = PAD + i * (W + GAP);
  ctx.save(); ctx.translate(x, PAD); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); fn(ctx); ctx.restore();
  ctx.save(); ctx.translate(x, PAD + H); flat(ctx, [[t1, '17px PreBlack', -0.6]], W / 2, 34, BONE); flat(ctx, [[t2, '12.5px PreSemiBold', -0.2]], W / 2, 55, '#b9b4a8'); ctx.restore();
});
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(OUT, cv.toBuffer('image/png')); console.log('wrote', OUT, cv.width, cv.height);
