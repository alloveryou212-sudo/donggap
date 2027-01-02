// 우리 나이테: one tree at night. Every year is a hair-thin ring whose real thickness follows this week's names;
// a person's year is opened into a band in its 천간 colour, with who stands there written on it.
// Before anyone is on the tree it shows all its colours (colour = 1); the first year turns the lights off and leaves one ring lit.
// Drawn through a Canvas 2D context, so the same code paints the live canvas in the browser and the build's pictures.
import { gz, BONE, INK } from './ganzhi.js';
import { arcRun, runWidth } from './kit.js';

export const NIGHT = '#171512', WOOD = '#1E1C18';
const TAU = Math.PI * 2, dim = (a) => `rgba(241,237,228,${a})`;
// 壬癸 is black: on the dark wood its band is pure black between two pale rims
export const swatch = (y) => { const g = gz(y); return g.e === 4 ? { bg: '#000000', fg: BONE, rim: dim(0.9) } : { bg: g.pal.bg, fg: g.pal.fg, rim: null }; };

// where every ring lies: o = { Y0, Y1, by: names per year, R, people: [{ y, w, ghost }] } (w: 0 closed .. 1 open).
// A ghost is a ring opened for a name, not for a person (today's name): narrower, and drawn as an outline.
export function ringsOf(o) {
  const { Y0, Y1, by, R } = o, pith = o.pith ?? R * 0.028, nat = (y) => 1 + (by[y - Y0] || 0) * 0.045, open = {}, ghost = {};
  const probe = {};
  for (const p of o.people) if (p.y >= Y0 && p.y <= Y1) { open[p.y] = Math.max(open[p.y] || 0, p.w ?? 1); ghost[p.y] = (ghost[p.y] ?? true) && !!p.ghost; probe[p.y] = (probe[p.y] ?? true) && !!p.probe; }
  const ys = Object.keys(open), years = ys.reduce((a, y) => a + (ghost[y] ? 0.6 : 1), 0), band = o.band ?? Math.max(15, Math.min(27, (R - pith - 64) / Math.max(1, years))), thin = Math.max(11.5, band * 0.6);
  let all = 0; for (let y = Y0; y <= Y1; y++) all += nat(y);
  const k0 = (R - pith) / all, wide = {}; let taken = 0, rest = 0;
  for (let y = Y0; y <= Y1; y++) { if (open[y]) { wide[y] = nat(y) * k0 + ((ghost[y] ? thin : band) - nat(y) * k0) * open[y]; taken += wide[y]; } else rest += nat(y); }
  const k = (R - pith - taken) / rest, top = {}, bot = {}; let r = pith;
  for (let y = Y0; y <= Y1; y++) { bot[y] = r; r += wide[y] ?? nat(y) * k; top[y] = r; }
  return { top, bot, open, ghost, probe, band, pith, mid: (y) => (top[y] + bot[y]) / 2 };
}
// which year's ring lies at radius r from the pith (null outside the bark)
export function yearAt(G, r, Y0, Y1, R) {
  if (r > R) return null; if (r <= G.top[Y0]) return Y0;
  let a = Y0, b = Y1; while (a < b) { const m = (a + b) >> 1; if (G.top[m] < r) a = m + 1; else b = m; }
  return a;
}

// the arm of a record player: its needle rests on the newest ring. P: pivot (below the tree, to the right), L: its length, r: the ring's radius, t: 0 away .. 1 on the ring
// The names are written along the top of the rings, so the arm lies across the bottom: flat on an outer ring, steep on an inner one.
function arm(ctx, o, r, t) {
  const P = o.pivot, L = o.armLen, dx = o.cx - P[0], dy = o.cy - P[1], d = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
  const ang = (rr) => base - Math.acos(Math.max(-1, Math.min(1, (d * d + L * L - rr * rr) / (2 * d * L))));
  const a = ang(o.R + 22) + (ang(Math.max(r, d - L + 1)) - ang(o.R + 22)) * t, c = BONE;
  ctx.save(); ctx.globalAlpha = Math.min(1, t * 5); ctx.translate(P[0], P[1]);
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fillStyle = '#2A2824'; ctx.fill();
  ctx.rotate(a); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(11,10,9,0.62)'; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(L - 12, 0); ctx.stroke();      // a dark edge: a bone arm on a bone ring still reads
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(L - 19, -5.5); ctx.lineTo(L + 1.5, -4); ctx.lineTo(L + 1.5, 4); ctx.lineTo(L - 19, 5.5); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = c;
  ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(L - 12, 0); ctx.stroke();
  ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-15, 0); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(L - 19, -5.5); ctx.lineTo(L + 1.5, -4); ctx.lineTo(L + 1.5, 4); ctx.lineTo(L - 19, 5.5); ctx.closePath(); ctx.fill();
  ctx.rotate(-a); ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fillStyle = c; ctx.fill();
  ctx.restore();
}

// o: { W, H, cx, cy, R, Y0, Y1, by, people: [{ who, y, w, names }], colour: 0..1, armOn: 0..1, sheen: angle or null, pivot, armLen, text: false leaves the names off (the fonts have not come yet),
//      armYear: the ring the needle rests on (a fraction lies between two rings), hot: { y, a } the ring under a finger, lit in its colour }
// A person with probe: true is the ring the needle was set down on: a dark band between two lines in the ring's colour, with the year and its names.
// 이어 심는 나무: spans: [[year, year]] the years the people on the tree stand across, whose rings stay softly in their colours; fronts: [{ f, al }] a light running
// along the rings from a new ring to the ring it joins (f: a year, may lie between two); pulse: [{ y, a }] a ring the light has just reached;
// seat: { a, b, al, label, bold } a place kept for a ring that is not on the tree yet: a dotted band over the years it may still be (one dotted ring when a = b).
export function drawWe(ctx, o) {
  const { cx, cy, R, Y0, Y1 } = o, G = ringsOf(o), col = Math.max(0, Math.min(1, o.colour || 0));
  ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, o.W, o.H);
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = WOOD; ctx.fill();
  // the tree in its colours, as it stands before anyone is on it
  if (col > 0.004) {
    ctx.save(); ctx.globalAlpha = col;
    for (let y = Y0; y <= Y1; y++) { if (G.open[y]) continue; ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = gz(y).pal.bg; ctx.lineWidth = G.top[y] - G.bot[y] + 0.35; ctx.stroke(); }
    for (let y = Y0; y < Y1; y++) { const a = gz(y), b = gz(y + 1); if (a.e !== b.e || G.open[y] || G.open[y + 1]) continue; ctx.beginPath(); ctx.arc(cx, cy, G.top[y], 0, TAU); ctx.strokeStyle = a.pal.fg; ctx.lineWidth = 0.3; ctx.stroke(); }
    ctx.restore();
  }
  // the grain
  if (col < 0.996) {
    ctx.save(); ctx.globalAlpha = 1 - col;
    for (let y = Y0; y <= Y1; y++) { if (G.open[y] || G.open[y + 1]) continue; const dec = (y + 1) % 10 === 0; ctx.beginPath(); ctx.arc(cx, cy, G.top[y], 0, TAU); ctx.strokeStyle = gz(y).e === 4 ? dim(dec ? 0.3 : 0.13) : gz(y).pal.bg; ctx.globalAlpha = (1 - col) * (gz(y).e === 4 ? 1 : dec ? 0.85 : 0.5); ctx.lineWidth = dec ? 0.55 : 0.4; ctx.stroke(); }
    ctx.restore();
  }
  // the years between the people on the tree: every ring softly in its own colour. A light runs along them from a new ring to the ring it joins.
  if (col < 0.996 && ((o.spans && o.spans.length) || (o.fronts && o.fronts.length))) {
    const on = new Float32Array(Y1 - Y0 + 1), WASH = 0.3, REACH = 5;
    for (const [a, b] of o.spans || []) for (let y = Math.max(Y0, Math.ceil(Math.min(a, b))); y <= Math.min(Y1, Math.floor(Math.max(a, b))); y++) on[y - Y0] = Math.max(on[y - Y0], WASH);
    for (const f of o.fronts || []) for (let y = Math.max(Y0, Math.ceil(f.f - REACH)); y <= Math.min(Y1, Math.floor(f.f + REACH)); y++) on[y - Y0] = Math.max(on[y - Y0], (1 - Math.abs(y - f.f) / REACH) * (f.al ?? 1));
    ctx.save();
    for (let y = Y0; y <= Y1; y++) { const v = on[y - Y0]; if (v < 0.01 || G.open[y]) continue; const g = gz(y), flare = v > WASH && g.e === 4; ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = flare ? BONE : g.pal.bg; ctx.globalAlpha = (1 - col) * (flare ? v * 0.42 : v); ctx.lineWidth = G.top[y] - G.bot[y] + 0.35; ctx.stroke(); }      // a black year cannot shine in black: the light passes over it in bone
    ctx.restore();
  }
  // the opened rings: first the light each one throws on the wood around it, then the rings themselves
  const opened = Object.keys(G.open).map(Number);
  for (const y of opened) {
    if (G.ghost[y]) continue;
    const s = swatch(y), h = G.top[y] - G.bot[y], lit = Math.max(0, Math.min(1, G.open[y])) * (1 - col); if (lit <= 0.01) continue;
    for (const [more, al] of [[26, 0.05], [15, 0.08], [7, 0.12]]) { ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = s.rim ? BONE : s.bg; ctx.globalAlpha = al * lit * (s.rim ? 0.6 : 1); ctx.lineWidth = h + more; ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  for (const y of opened) {
    if (G.ghost[y]) {      // today's name: a dark ring between two dotted lines. The needle's ring: the same dark ring between two lines in its own colour
      const s = swatch(y), mine = G.probe[y];
      ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = '#050505'; ctx.lineWidth = G.top[y] - G.bot[y]; ctx.stroke();
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, G.open[y])); if (!mine && ctx.setLineDash) ctx.setLineDash([2.2, 3]);
      for (const q of [G.top[y], G.bot[y]]) { ctx.beginPath(); ctx.arc(cx, cy, q, 0, TAU); ctx.strokeStyle = mine && !s.rim ? s.bg : BONE; ctx.lineWidth = mine ? 1.5 : 0.9; ctx.stroke(); }
      ctx.restore(); continue;
    }
    const s = swatch(y);
    ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = s.bg; ctx.lineWidth = G.top[y] - G.bot[y]; ctx.stroke();
    if (s.rim) for (const q of [G.top[y], G.bot[y]]) { ctx.beginPath(); ctx.arc(cx, cy, q, 0, TAU); ctx.strokeStyle = s.rim; ctx.lineWidth = 0.7; ctx.stroke(); }
  }
  // a ring the light has just reached: it shines once
  for (const p of o.pulse || []) {
    if (G.top[p.y] == null || !(p.a > 0.01)) continue; const s = swatch(p.y), h = G.top[p.y] - G.bot[p.y], a = Math.min(1, p.a);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, G.mid(p.y), 0, TAU); ctx.strokeStyle = s.rim ? BONE : s.bg; ctx.globalAlpha = 0.24 * a; ctx.lineWidth = h + 24; ctx.stroke();
    for (const q of [G.top[p.y], G.bot[p.y]]) { ctx.beginPath(); ctx.arc(cx, cy, q, 0, TAU); ctx.strokeStyle = BONE; ctx.globalAlpha = a; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore();
  }
  // the ring under a finger: lit in its own colour while the needle passes
  if (o.hot && o.hot.a > 0.01 && G.top[o.hot.y] != null) {
    const y = o.hot.y, s = swatch(y), h = G.top[y] - G.bot[y], c = s.rim ? BONE : s.bg, a = Math.min(1, o.hot.a);
    ctx.save();
    if (G.open[y]) for (const q of [G.top[y], G.bot[y]]) { ctx.beginPath(); ctx.arc(cx, cy, q, 0, TAU); ctx.strokeStyle = BONE; ctx.globalAlpha = a; ctx.lineWidth = 1.5; ctx.stroke(); }
    else {
      for (const [more, al] of [[20, 0.1], [10, 0.16], [4, 0.3]]) { ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = c; ctx.globalAlpha = al * a; ctx.lineWidth = h + more; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = Math.max(h, 1.7); ctx.stroke();
    }
    ctx.restore();
  }
  // light lying across the record
  if (o.sheen != null && ctx.createConicGradient) {
    const g = ctx.createConicGradient(o.sheen, cx, cy), a = 0.075;
    for (const [at, v] of [[0, 0], [0.06, a], [0.12, 0], [0.5, 0], [0.56, a], [0.62, 0], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${v})`);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(cx, cy, G.pith, 0, TAU); ctx.fillStyle = BONE; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.strokeStyle = dim(0.9); ctx.lineWidth = 1.1; ctx.stroke();
  // who stands on each opened ring
  const byYear = new Map(); for (const p of o.people) { if (!G.open[p.y]) continue; if (p.ghost && !G.ghost[p.y]) continue; const e = byYear.get(p.y) || { who: [], names: p.names, w: 0 }; if (p.who && !e.who.includes(p.who)) e.who.push(p.who); e.w = Math.max(e.w, p.w ?? 1); if (p.names) e.names = p.names; byYear.set(p.y, e); }
  if (o.text !== false) for (const [y, e] of byYear) {
    const s = swatch(y), g = gz(y), h = G.top[y] - G.bot[y]; if (h < 9) continue;
    if (G.ghost[y] && G.probe[y]) {      // 1994 甲戌  중경삼림 · 프렌즈
      const q = Math.min(11, h * 0.68), cap = q * 0.73, rb = G.bot[y] + (h - cap) / 2, room = Math.min(2 * rb * Math.asin(Math.min(1, (o.W / 2 - 10) / rb)) - 6, 2 * rb * 1.1), nm = e.names || [];
      const run = (n) => [[String(y), `${q + 3}px N9`, 0.2], [' ', `${q * 0.5}px PreBlack`, 0], [g.stem + g.branch, `${q - 1}px SerifBlack`, 0.3], ...(n ? [['   ', `${q * 0.7}px PreBlack`, 0], [nm.slice(0, n).join(' · '), `${q * 0.92}px PreBlack`, -q * 0.03]] : [])];
      let segs = run(Math.min(2, nm.length)); if (runWidth(ctx, segs) > room) segs = run(Math.min(1, nm.length)); if (runWidth(ctx, segs) > room) segs = run(0);
      if (runWidth(ctx, segs) <= room) { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (e.w - 0.55) / 0.45)); arcRun(ctx, segs, cx, cy, rb, 0, BONE, { phi: -runWidth(ctx, segs) / (2 * rb) }); ctx.restore(); }
      continue;
    }
    if (G.ghost[y]) {      // 오늘의 이름 · 갯마을 차차차 2021
      let q = Math.min(10.5, h * 0.66); const cap = q * 0.73, rb = G.bot[y] + (h - cap) / 2, room = Math.min(2 * rb * Math.asin(Math.min(1, (o.W / 2 - 10) / rb)) - 6, 2 * rb * 1.1), nm = (e.names || [''])[0];
      const run = (v, withName) => [[o.todayWord || '오늘의 이름', `${v * 0.8}px PreBlack`, 0], ...(withName ? [['  ', `${v * 0.7}px PreBlack`, 0], [nm, `${v}px PreBlack`, -v * 0.03]] : []), ['  ', `${v * 0.7}px PreBlack`, 0], [String(y), `${v + 3}px N9`, 0.2]];
      let segs = run(q, true); if (runWidth(ctx, segs) > room) segs = run(q, false);
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (e.w - 0.55) / 0.45)); arcRun(ctx, segs, cx, cy, rb, 0, BONE, { phi: -runWidth(ctx, segs) / (2 * rb) }); ctx.restore(); continue;
    }
    const sz = Math.min(15.5, h * 0.56), cap = sz * 0.73, rb = G.bot[y] + (h - cap) / 2, room = Math.min(2 * rb * Math.asin(Math.min(1, (o.W / 2 - 10) / rb)) - 6, 2 * rb * 1.1);      // the names keep to the top of the ring: 63 degrees to each side at most
    const who = (q) => [[e.who.join(' · '), `${q}px PreBlack`, -q * 0.045], ['  ', `${q * 0.8}px PreBlack`, 0], [String(y), `${q + 4}px N9`, 0.2], [' ', `${q * 0.5}px PreBlack`, 0], [g.stem + g.branch, `${q - 2}px SerifBlack`, 0.3]];
    const more = (q, n) => (e.names && e.names.length ? [['    동갑 ', `${q * 0.68}px PreBlack`, 0], [e.names.slice(0, n).join(' · '), `${q * 0.84}px PreBlack`, -q * 0.03]] : []);
    let segs = [...who(sz), ...more(sz, 2)]; if (runWidth(ctx, segs) > room) segs = [...who(sz), ...more(sz, 1)]; if (runWidth(ctx, segs) > room) segs = who(sz);      // two names of the same age, or one, or none
    let q = sz; while (runWidth(ctx, segs) > room && q > 8) { q -= 1; segs = who(q); }
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (e.w - 0.55) / 0.45));
    arcRun(ctx, segs, cx, cy, rb, 0, s.fg, { phi: -runWidth(ctx, segs) / (2 * rb) });
    ctx.restore();
  }
  // a place kept for a ring that is not on the tree yet
  if (o.seat && o.seat.al > 0.01) {
    const a = Math.max(Y0, Math.min(Y1, Math.round(Math.min(o.seat.a, o.seat.b)))), b = Math.max(Y0, Math.min(Y1, Math.round(Math.max(o.seat.a, o.seat.b)))), r0 = G.bot[a], r1 = G.top[b], al = Math.min(1, o.seat.al), one = b === a;
    ctx.save();
    if (!one && b - a <= 12) for (let y = a; y <= b; y++) { if (G.open[y]) continue; const g = gz(y); ctx.beginPath(); ctx.arc(cx, cy, G.mid(y), 0, TAU); ctx.strokeStyle = g.e === 4 ? BONE : g.pal.bg; ctx.globalAlpha = al * (g.e === 4 ? 0.28 : 0.66); ctx.lineWidth = G.top[y] - G.bot[y] + 0.35; ctx.stroke(); }      // ten years it may be: each in its colour
    else if (!one) { ctx.beginPath(); ctx.arc(cx, cy, (r0 + r1) / 2, 0, TAU); ctx.strokeStyle = BONE; ctx.globalAlpha = 0.045 * al; ctx.lineWidth = r1 - r0; ctx.stroke(); }
    const bold = !!o.seat.bold;      // on a picture a chat shows small, the kept place is drawn heavier: it is what the picture is about
    if (bold && one) for (const [more, a2] of [[9, 0.05], [5, 0.09]]) { ctx.beginPath(); ctx.arc(cx, cy, (r0 + r1) / 2, 0, TAU); ctx.strokeStyle = BONE; ctx.globalAlpha = a2 * al; ctx.lineWidth = 1.9 + more; ctx.stroke(); }
    if (ctx.setLineDash) ctx.setLineDash(bold ? [4.6, 3.6] : [2.2, 3.2]);
    for (const q of one ? [(r0 + r1) / 2] : [r0, r1]) { if (q < 3) continue; ctx.beginPath(); ctx.arc(cx, cy, q, 0, TAU); ctx.strokeStyle = BONE; ctx.globalAlpha = (bold ? 0.96 : 0.85) * al; ctx.lineWidth = bold ? 1.9 : 1; ctx.stroke(); }
    ctx.restore();
    if (o.seat.label && o.text !== false) {
      const q = bold ? 12.5 : 10, cap = q * 0.73, segs = [[o.seat.label, `${q}px PreBlack`, 0]], inside = r1 - r0 >= cap + 8, rb = inside ? r1 - cap - 4 : r1 + 5 + cap > R - 3 ? r0 - cap - 5 : r1 + 5;
      const busy = opened.some((y) => rb + cap + 2 > G.bot[y] && rb - 2 < G.top[y]);      // the label does not write across somebody's ring
      if (rb > 24 && !busy) { ctx.save(); ctx.globalAlpha = al; arcRun(ctx, segs, cx, cy, rb, 0, BONE, { phi: -runWidth(ctx, segs) / (2 * rb) }); ctx.restore(); }
    }
  }
  if (o.pivot && o.armOn > 0.004 && o.armYear != null) {
    const ya = Math.max(Y0, Math.min(Y1, Math.floor(o.armYear))), yb = Math.min(Y1, ya + 1), f = Math.max(0, Math.min(1, o.armYear - ya));
    arm(ctx, o, G.mid(ya) + (G.mid(yb) - G.mid(ya)) * f, o.armOn);
  }
  return G;
}
// the canvas the pages use. On a phone: 390 wide like every slice, the tree a little wider than its window.
// On a wider screen: a square that holds the whole tree.
export const WE_VIEW = { W: 390, H: 500, cx: 195, cy: 252, R: 242, pivot: [356, 474], armLen: 270 };
export const WE_WIDE = { W: 500, H: 500, cx: 250, cy: 252, R: 242, pivot: [411, 474], armLen: 270 };
