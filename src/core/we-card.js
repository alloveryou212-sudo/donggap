// The pictures a tree's link arrives with (1200 by 630, the size a chat shows above a link's title).
// 묻는 카드 (drawAsk): the sender's ring lit on the night tree, a dotted place beside it; the chat writes "엄마 자리가 비어 있습니다" under it.
// 답하는 카드 (drawTie): the two rings a returned tree joined, with every year between them; the chat writes "엄마와 나, 스물네 해" under it.
// Drawn through a Canvas 2D context: the build writes them as files (to/1998/og.png, tie/24/og.png), and the first page
// draws the very same picture on a canvas before the link is sent, so the sender sees what will arrive.
import { BONE } from './ganzhi.js';
import { css } from './kit.js';
import { drawWe, WE_WIDE, NIGHT, WOOD } from './we-draw.js';

export const CARD_W = 1200, CARD_H = 630;
const TAU = Math.PI * 2, dim = (a) => `rgba(242,238,228,${a})`;
// where the tree lies in the picture: whole, on the right half, so that a ring at the bark (a child's year) and the words on it are never cut off
const K = 1.27, TX = 878, TY = 315;

// the words down the left side: the brand, one very large line, one or two lines under it
function words(ctx, o) {
  ctx.fillStyle = BONE; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.font = css('34px PreBlack'); ctx.fillText(o.brand, 64, 92); const bw = ctx.measureText(o.brand).width; ctx.font = css('36px SerifBlack'); ctx.fillText(o.hj, 64 + bw + 12, 93);
}
// a line set as large as its room allows: size falls from `size` until the line is no wider than `room`
const fit = (ctx, text, face, size, room, least = 40) => { let s = size; for (;;) { ctx.font = css(`${s}px ${face}`); if (s <= least || ctx.measureText(text).width <= room) return s; s -= 4; } };

// o: { y, Y0, Y1, by, names: the ring's first names, who: what the sender is called on the ring (나), seat: the dotted place's label,
//      brand, hj, lines: [the line under the year, the smaller line under that], src: the source line (the ring carries names from GenRank), text: false leaves the words off }
export function drawAsk(ctx, o) {
  const V = WE_WIDE, y = o.y, away = y - 27 >= o.Y0 + 4 ? y - 27 : Math.min(o.Y1, y + 27);      // the kept place is drawn a generation away from the lit ring
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.save(); ctx.translate(TX - V.cx * K, TY - V.cy * K); ctx.scale(K, K);
  drawWe(ctx, { ...V, Y0: o.Y0, Y1: o.Y1, by: o.by, text: o.text, people: [{ who: o.who, y, w: 1, names: (o.names || []).slice(0, 2) }], colour: 0, armOn: 1, armYear: y, sheen: 3, seat: { a: away, b: away, al: 1, label: o.seat, bold: true } });
  ctx.restore();
  if (o.text === false) return;
  words(ctx, o);
  ctx.font = css('240px N9'); const year = String(y); ctx.fillText(year, 56, 344); const yw = ctx.measureText(year).width;
  ctx.font = css('70px PreBlack'); ctx.fillText('년', 56 + yw + 8, 338);
  ctx.font = css(`${fit(ctx, o.lines[0], 'PreBlack', 50, 486)}px PreBlack`); ctx.fillText(o.lines[0], 62, 436);
  if (o.lines[1]) { ctx.globalAlpha = 0.86; ctx.font = css(`${fit(ctx, o.lines[1], 'PreSemiBold', 34, 486, 24)}px PreSemiBold`); ctx.fillText(o.lines[1], 63, 490); }
  if (o.src) { ctx.globalAlpha = 0.66; ctx.font = css('21px PreSemiBold'); ctx.fillText(o.src, 64, 586); }
  ctx.globalAlpha = 1;
}

// o: { gap: years between the two rings (0: the same ring), brand, hj, big: '스물네 해', lines: [one line under it, a smaller one], text }
// The rings are counted, not sketched: between the two lit rings lie exactly gap - 1 thin ones.
export function drawTie(ctx, o) {
  const gap = Math.max(0, Math.round(o.gap)), R = WE_WIDE.R * K, r1 = 78, step = Math.max(1.6, Math.min(15, 204 / Math.max(1, gap))), r2 = r1 + gap * step;
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.beginPath(); ctx.arc(TX, TY, R, 0, TAU); ctx.fillStyle = WOOD; ctx.fill();
  // the grain: every ring the same step apart, inside the pair, between them, and on out to the bark
  for (let r = r1 - step; r > 14; r -= step) { ctx.beginPath(); ctx.arc(TX, TY, r, 0, TAU); ctx.strokeStyle = dim(0.1); ctx.lineWidth = 0.9; ctx.stroke(); }
  for (let r = r2 + step; r < R - 3; r += step) { ctx.beginPath(); ctx.arc(TX, TY, r, 0, TAU); ctx.strokeStyle = dim(0.1); ctx.lineWidth = 0.9; ctx.stroke(); }
  if (gap > 0) {      // the years between the two: lit softly, as the light left them
    ctx.beginPath(); ctx.arc(TX, TY, (r1 + r2) / 2, 0, TAU); ctx.strokeStyle = dim(0.085); ctx.lineWidth = r2 - r1; ctx.stroke();
    for (let i = 1; i < gap; i++) { ctx.beginPath(); ctx.arc(TX, TY, r1 + i * step, 0, TAU); ctx.strokeStyle = dim(step < 3 ? 0.34 : 0.46); ctx.lineWidth = Math.min(1.5, step * 0.42); ctx.stroke(); }
  }
  for (const r of gap > 0 ? [r1, r2] : [r1 + 100]) {      // the two rings themselves, with the light each throws on the wood
    for (const [more, al] of [[40, 0.05], [24, 0.08], [12, 0.13]]) { ctx.beginPath(); ctx.arc(TX, TY, r, 0, TAU); ctx.strokeStyle = BONE; ctx.globalAlpha = al; ctx.lineWidth = 9 + more; ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(TX, TY, r, 0, TAU); ctx.strokeStyle = BONE; ctx.lineWidth = 9; ctx.stroke();
  }
  if (ctx.createConicGradient) {
    const g = ctx.createConicGradient(3, TX, TY), a = 0.07;
    for (const [at, v] of [[0, 0], [0.06, a], [0.12, 0], [0.5, 0], [0.56, a], [0.62, 0], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${v})`);
    ctx.save(); ctx.beginPath(); ctx.arc(TX, TY, R, 0, TAU); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(TX - R, TY - R, 2 * R, 2 * R); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(TX, TY, 10, 0, TAU); ctx.fillStyle = BONE; ctx.fill();
  ctx.beginPath(); ctx.arc(TX, TY, R, 0, TAU); ctx.strokeStyle = dim(0.9); ctx.lineWidth = 1.6; ctx.stroke();
  if (o.text === false) return;
  words(ctx, o);
  const s = fit(ctx, o.big, 'PreBlack', 160, 490, 72); ctx.font = css(`${s}px PreBlack`); ctx.fillText(o.big, 56, 296 + s * 0.3);
  ctx.font = css(`${fit(ctx, o.lines[0], 'PreBlack', 50, 486)}px PreBlack`); ctx.fillText(o.lines[0], 62, 436);
  if (o.lines[1]) { ctx.globalAlpha = 0.86; ctx.font = css(`${fit(ctx, o.lines[1], 'PreSemiBold', 34, 486, 24)}px PreSemiBold`); ctx.fillText(o.lines[1], 63, 490); }
  ctx.globalAlpha = 1;
}
