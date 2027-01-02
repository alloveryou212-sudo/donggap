// The drawing kit: one object, one grammar.
// A ring is always one year. Colour = the year's 천간 (오행). Real thickness = names AI still calls, born that year.
// A ring may be "opened" to be read (it then holds text). Controls are capsules lying on the grain, never rings.
// Everything is drawn through a Canvas 2D context, so the same code paints the live canvas in the browser
// and, through SvgCtx, writes the static SVG of the first HTML.
import { gz, INK, BONE, ELEMENTS, PAL, STEMS } from './ganzhi.js';

export const W = 390, H = 844, M = 20, TAU = Math.PI * 2;
export const SIDE = 4000;      // a field of colour runs this far past the phone frame on both sides, so on a wide window it bleeds as the rings do
export const T0 = 1.1;          // thickness of a ring with no names, pt
export const KN = 1.75;         // added thickness per name, pt, when the tree holds about 190 names
export const R_GROWTH = 334.25; // what all names add to the radius together: with more names each one adds less, and the tree keeps its size
export const PITH = 15;         // radius of the pith: everything born before the first ring
export const CL = 22 * Math.PI / 180;   // the page is a wedge of the tree: type keeps inside two rays at +-22 degrees
const STACK = [0, 28, 44, 54, 61, 66, 70];   // lens: the six rings on each side of the opened one, widest first

// ---------- fonts. Short names in the drawing code, CSS shorthands for the context.
// The web files are renamed subsets ("DG Gothic" from Pretendard, "DG Serif" from Noto Serif KR, "DG Digits" from Sofia Sans
// Extra Condensed); the build measures with the original files, so the family names are swappable.
const FACES = {
  SerifBlack: ['900', 'serif'],
  PreBlack: ['900', 'gothic'], PreBold: ['700', 'gothic'], PreSemiBold: ['600', 'gothic'], PreMedium: ['500', 'gothic'],
  N9: ['900', 'digits'], N8: ['800', 'digits'],
};
const advCache = new Map(), inkCache = new Map();
// perWeight: each weight is its own family ("Pretendard 900"). The build's canvas picks a face by family name only,
// so one family with four weights would measure and draw every weight with the same file.
let FAMILIES = { gothic: 'DG Gothic', serif: 'DG Serif', digits: 'DG Digits', perWeight: false };
const cssCache = new Map();
export function setFamilies(map) { FAMILIES = { ...FAMILIES, ...map }; cssCache.clear(); advCache.clear(); inkCache.clear(); }
export function css(f) {
  let c = cssCache.get(f);
  if (!c) { const m = /^([\d.]+)px (\w+)$/.exec(f); if (!m || !FACES[m[2]]) throw new Error('font ' + f); const [w, fam] = FACES[m[2]]; c = `${w} ${m[1]}px "${FAMILIES[fam]}${FAMILIES.perWeight ? ' ' + w : ''}"`; cssCache.set(f, c); }
  return c;
}
const fsz = (f) => parseFloat(f);
export const HJ = (s, size = 12.5) => [s, `${size}px SerifBlack`, 0.3];
export const NUM = (s, size = 13.5, w = 8) => [String(s), `${size}px N${w}`, 0.2];
export const TX = (s, size = 11.5, w = 'SemiBold', tr = -0.15) => [s, `${size}px Pre${w}`, tr];
// air between a number and the word that belongs to it (1998 년생, 41 개): it takes room in the drawing and is no part of the text, so the page reads 1998년생
export const AIR = (size) => [' ', `${size}px PreBlack`, 0, 0, true];

// ---------- measuring (cached: the live stage asks for the same runs every frame)
export function advs(ctx, s, font, track = 0) {
  const key = font + '|' + track + '|' + s; let v = advCache.get(key); if (v) return v;
  ctx.save(); ctx.font = css(font); const chars = Array.from(s), upto = [0]; let acc = '';
  for (const ch of chars) { acc += ch; upto.push(ctx.measureText(acc).width); }
  // A glyph starts where the run up to and including it ends, less its own width: a kerned pair (Yo, To, AV, 74) then closes its own gap.
  // Taking each advance as the growth of the run would leave that gap open and tighten the next one instead.
  const own = (ch) => { const k = font + '|w|' + ch; let w = inkCache.get(k); if (w == null) { w = ctx.measureText(ch).width; inkCache.set(k, w); } return w; };
  const start = chars.map((ch, i) => (i ? upto[i + 1] - own(ch) : 0)), n = chars.length, adv = chars.map((ch, i) => (i < n - 1 ? start[i + 1] - start[i] : upto[n] - start[i]) + track);
  ctx.restore(); v = { chars, adv, total: adv.reduce((a, b) => a + b, 0) }; if (advCache.size < 20000) advCache.set(key, v); return v;
}
export const clearMeasureCache = () => advCache.clear();
export const runWidth = (ctx, segs) => segs.reduce((a, [s, f, tr = 0]) => a + advs(ctx, s, f, tr).total, 0);
function ink(ctx, ch, font) {
  const key = font + '|' + ch; let v = inkCache.get(key);
  if (!v) { ctx.save(); ctx.font = css(font); const m = ctx.measureText(ch); ctx.restore(); v = { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, t: m.actualBoundingBoxAscent }; inkCache.set(key, v); }
  return v;
}
// How high the glyph at one end of a run stands (the first glyph, or the last when the run is set from the right).
// A glyph on the grain leans, so its upper corner is the part that reaches the page margin first: lines are set so that this corner meets the margin.
export function endTop(ctx, segs, right = false) { return endInk(ctx, segs, right).top; }
// The same end glyph, with how far its ink stands in from where the glyph starts (or, from the right, from where it ends): large digits and round letters
// carry a few points of air at their sides, and a line is set by its ink.
export function endInk(ctx, segs, right = false) {
  const list = right ? [...segs].reverse() : segs;
  for (const [str, f, tr = 0] of list) {
    const chars = Array.from(str), ch = (right ? chars.reverse() : chars).find((c) => c.trim()); if (!ch) continue;
    const k = ink(ctx, ch, f), w = advs(ctx, ch, f, 0).total;
    // A and 4 have no ink at their upper left corner (nor A at its upper right): such a glyph is set by its foot
    return { top: /[AΛ]/.test(ch) ? 0 : !right && ch === '4' ? Math.max(0, k.t) * 0.35 : Math.max(0, k.t), air: right ? w - k.r : -k.l, adv: w + tr };      // (the bar of a 4 ends a third of the way up)
  }
  return { top: 0, air: 0, adv: 0 };
}
// the angle at which a run set from x on radius r starts (or, set from the right, ends): its end glyph's upper ink corner stands on x, unless the ray comes first
export function startPhi(ctx, G, segs, r, x, right = false, lim = CL) {
  // the end glyph stands at its own angle pc, turned by pc; its upper ink corner lies at cx + (r + top) sin pc -/+ (adv / 2 - air) cos pc
  const e = endInk(ctx, segs, right), A = r + e.top, B = e.adv / 2 - e.air, R = Math.hypot(A, B), d = Math.atan2(B, A), q = (x - G.cx) / R;
  const pc = Math.abs(q) <= 1 ? Math.asin(q) + (right ? -d : d) : (q < 0 ? -Math.PI / 2 : Math.PI / 2), a = right ? pc + e.adv / (2 * r) : pc - e.adv / (2 * r);
  return right ? Math.min(a, lim) : Math.max(a, -lim);
}

// ---------- type on the grain
export function arcRun(ctx, segs, cx, cy, r, x, color, opt = {}) {
  const parts = segs.map(([s, f, tr = 0, , air]) => ({ f, air, ...advs(ctx, s, f, tr) })), total = parts.reduce((a, p) => a + p.total, 0);
  if (!(r > 1) || (opt.phi == null && Math.abs((x - cx) / r) > 1)) return { total, phi0: 0, phi1: 0, skipped: true };
  let phi = opt.phi != null ? opt.phi : Math.asin((x - cx) / r);
  if (opt.align === 'right') phi -= total / r; else if (opt.align === 'center') phi -= total / (2 * r);
  const phi0 = phi;
  ctx.save(); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.beginRun?.();
  for (const p of parts) { ctx.font = css(p.f); p.chars.forEach((ch, i) => { const a = p.adv[i], pc = phi + a / (2 * r); if (!p.air) { ctx.save(); ctx.translate(cx + r * Math.sin(pc), cy - r * Math.cos(pc)); ctx.rotate(pc); ctx.fillText(ch, -a / 2, 0); ctx.restore(); } phi += a / r; }); }
  ctx.endRun?.();
  ctx.restore();
  return { total, phi0, phi1: phi, r };
}
// small type is clamped to the wedge; if it cannot fit, it is centred on the apex
export function put(ctx, G, segs, r, x, color, opt = {}) {
  const big = Math.max(...segs.map((s) => fsz(s[1]))) >= 17, total = runWidth(ctx, segs);
  if (!(r > 1)) return { total, phi0: 0, phi1: 0, r, skipped: true };
  if (opt.align === 'center' || opt.phi != null) return arcRun(ctx, segs, G.cx, G.cy, r, x, color, opt);
  const lim = opt.free ? Math.PI / 2 : CL, right = opt.align === 'right', a = startPhi(ctx, G, segs, r, x, right, lim);      // the upper ink corner of the end glyph meets x; deep in the tree the ray takes over
  if (!big && !opt.free && total > 2 * CL * r) return arcRun(ctx, segs, G.cx, G.cy, r, 0, color, { phi: -total / (2 * r) });
  return arcRun(ctx, segs, G.cx, G.cy, r, 0, color, right ? { phi: a, align: 'right' } : { phi: a });
}
export const rayX = (G, r, side) => { const q = r * Math.sin(CL), w = G.W || W, m = G.M || M; return side < 0 ? Math.max(m, G.cx - q) : Math.min(w - m, G.cx + q); };
export const T = (ctx, G, fg) => (segs, yApex, x, opt = {}) => put(ctx, G, segs, G.rApex(yApex), x, opt.color || fg, opt);
export const xEnd = (G, res) => G.cx + res.r * Math.sin(res.phi1);
// rigid block: big numerals sit tangent to the grain at their own centre, all digits at one angle
export function block(ctx, G, segs, yApex, x, color, opt = {}) {
  const r = G.rApex(yApex), w = runWidth(ctx, segs); if (!(r > 1)) return { w, xr: x };
  if (!opt.free && opt.align !== 'center') x = opt.align === 'right' ? Math.min(x, rayX(G, r, 1)) : Math.max(x, rayX(G, r, -1));
  // A block set from a side stands with its upper corner on x: the whole block leans, so that corner (not the foot of its first glyph) is what reaches the margin.
  // The corner of a block of half-width B and height top, centred at angle phi on radius r, lies at cx + (r + top) sin phi -/+ B cos phi.
  let phi;
  if (opt.align === 'center') phi = Math.asin(Math.max(-1, Math.min(1, (x - G.cx) / r)));
  else { const right = opt.align === 'right', e = endInk(ctx, segs, right), A = r + e.top, B = w / 2 - e.air, R = Math.hypot(A, B), d = Math.atan2(B, A), q = Math.max(-1, Math.min(1, (x - G.cx) / R)); phi = right ? Math.asin(q) - d : Math.asin(q) + d; }
  ctx.save(); ctx.translate(G.cx + r * Math.sin(phi), G.cy - r * Math.cos(phi)); ctx.rotate(phi);
  ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  let cxx = -w / 2;
  ctx.beginRun?.();
  for (const [s, f, tr = 0, dy = 0, air] of segs) { const a = advs(ctx, s, f, tr); ctx.font = css(f); a.chars.forEach((ch, i) => { if (!air) ctx.fillText(ch, cxx, dy); cxx += a.adv[i]; }); }
  ctx.endRun?.();
  if (opt.fn) opt.fn(-w / 2, w);
  ctx.restore();
  return { w, phi, r };
}
// a rigid line set straight and centred on xc: for the heart of the tree, where there is no grain to follow
export function flat(ctx, segs, xc, y, color) {
  const w = runWidth(ctx, segs); let x = xc - w / 2;
  ctx.save(); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.beginRun?.();
  for (const [s, f, tr = 0] of segs) { const a = advs(ctx, s, f, tr); ctx.font = css(f); a.chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += a.adv[i]; }); }
  ctx.endRun?.();
  ctx.restore();
  return w;
}
export function onArc(ctx, G, r, x, fn, upright = false) { if (!(r > 1) || Math.abs((x - G.cx) / r) > 1) return; const phi = Math.asin((x - G.cx) / r); ctx.save(); ctx.translate(G.cx + r * Math.sin(phi), G.cy - r * Math.cos(phi)); if (!upright) ctx.rotate(phi); fn(phi); ctx.restore(); }
export function atPhi(ctx, G, r, phi, fn) { ctx.save(); ctx.translate(G.cx + r * Math.sin(phi), G.cy - r * Math.cos(phi)); ctx.rotate(phi); fn(); ctx.restore(); }
// the same place, turned by no more than `max`: a chevron leaning further than that stops reading as up or down
export const TILT = 26 * Math.PI / 180;
export function atPhiUpright(ctx, G, r, phi, fn, max = 0) { ctx.save(); ctx.translate(G.cx + r * Math.sin(phi), G.cy - r * Math.cos(phi)); if (max && Math.abs(phi) <= max) ctx.rotate(phi); fn(); ctx.restore(); }
export function arcLine(ctx, G, yApex, x0, x1, color, lw, dash) {
  const r = G.rApex(yApex); if (!(r > 1)) return; const c = (x) => Math.max(-1, Math.min(1, (x - G.cx) / r)), p0 = Math.asin(c(x0)), p1 = Math.asin(c(x1));
  ctx.save(); if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(G.cx, G.cy, r, p0 - Math.PI / 2, p1 - Math.PI / 2); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); ctx.restore();
}
// a rule on the grain is a whole ring, hair-thin: inside the phone frame it is the arc it always was, and on a wide window it runs off both sides
export function grainLine(ctx, G, yApex, color, lw) { const r = G.rApex(yApex); if (!(r > 1)) return; ctx.save(); ctx.beginPath(); ctx.arc(G.cx, G.cy, r, 0, TAU); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); ctx.restore(); }
// a control: a capsule lying on the grain. Never a full ring.
export function capsule(ctx, G, yApexMid, x0, x1, h, fill, stroke) {
  const r = G.rApex(yApexMid); if (!(r > 1)) return null; const c = (x) => Math.max(-1, Math.min(1, (x - G.cx) / r));
  return capsulePhi(ctx, G, r, Math.asin(c(x0)), Math.asin(c(x1)), h, fill, stroke);
}
export function capsulePhi(ctx, G, r, a0, a1, h, fill, stroke) {
  const p0 = a0 + (h / 2) / r, p1 = a1 - (h / 2) / r;
  ctx.save(); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(G.cx, G.cy, r, p0 - Math.PI / 2, p1 - Math.PI / 2);
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = h; ctx.stroke(); ctx.strokeStyle = fill; ctx.lineWidth = h - 2.6; ctx.stroke(); } else { ctx.strokeStyle = fill; ctx.lineWidth = h; ctx.stroke(); }
  ctx.restore();
  return { r, mid: (a0 + a1) / 2, a0, a1, h };
}
export function capLabel(ctx, G, cap, segs, color, dy = 0) { const w = runWidth(ctx, segs); return arcRun(ctx, segs, G.cx, G.cy, cap.r - dy, 0, color, { phi: cap.mid - w / (2 * (cap.r - dy)) }); }
export function arrowDown(ctx, x, y, s, color, w = 2.2) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s * 0.9); ctx.moveTo(x - s * 0.72, y + s * 0.2); ctx.lineTo(x, y + s * 0.95); ctx.lineTo(x + s * 0.72, y + s * 0.2); ctx.stroke(); ctx.restore(); }
export function arrowNE(ctx, x, y, s, color, w = 1.3) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s); ctx.moveTo(x + s * 0.28, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y - s * 0.28); ctx.stroke(); ctx.restore(); }
export function arrowE(ctx, x, y, s, color, w = 2) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x + s * 0.21, y - s * 0.79); ctx.lineTo(x + s * 1.06, y); ctx.lineTo(x + s * 0.21, y + s * 0.79); ctx.stroke(); ctx.restore(); }
export function chev(ctx, x, y, s, up, color, w = 1.5) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); const d = up ? -1 : 1; ctx.moveTo(x - s, y - d * s * 0.55); ctx.lineTo(x, y + d * s * 0.55); ctx.lineTo(x + s, y - d * s * 0.55); ctx.stroke(); ctx.restore(); }
// a link is a region of the page: on the SVG it becomes a real <a>; on the live canvas the stage lays an anchor over it
export function link(ctx, href, attrs, fn) { if (!href) return fn(); ctx.beginLink?.(href, attrs || {}); const v = fn(); ctx.endLink?.(); return v; }
// an invisible arc-shaped target, so a thin label is still easy to tap
export function hitArc(ctx, G, r, a0, a1, h) { if (!ctx.hit) return; ctx.hit(G.cx, G.cy, r, a0, a1, h); }
// a rounded box, outlined, in the current transform
export function rbox(ctx, x, y, w, h, r, color, lw) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
  if (ctx.rrect) ctx.rrect(x, y, w, h, r);
  else { const q = Math.PI / 2; ctx.beginPath(); ctx.arc(x + w - r, y + r, r, -q, 0); ctx.arc(x + w - r, y + h - r, r, 0, q); ctx.arc(x + r, y + h - r, r, q, 2 * q); ctx.arc(x + r, y + r, r, 2 * q, 3 * q); ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}
// The key to the five colours: a ring takes the colour of its year's 천간. Five chips on the grain, each in its own colour with its two stems,
// and under each the element and the colour's name. yApex is the middle of the chips; the words stand 25 under it.
export function colourKey(ctx, G, yApex, fg, o = {}) {
  const r = G.rApex(yApex); if (!(r > 1)) return yApex;
  const a0 = Math.max(-CL, Math.asin(Math.max(-1, ((o.x0 ?? M) - G.cx) / r))), a1 = Math.min(CL, Math.asin(Math.min(1, ((o.x1 ?? (G.W || W) - M) - G.cx) / r))), gap = 7 / r, w = (a1 - a0 + gap) / 5;
  ELEMENTS.forEach((el, e) => {
    const p0 = a0 + e * w, p1 = p0 + w - gap, pal = PAL[e], cap = capsulePhi(ctx, G, r, p0, p1, 19, pal.bg, fg);
    capLabel(ctx, G, cap, [HJ(STEMS[2 * e] + ' ' + STEMS[2 * e + 1])], pal.fg, 4.4);
    const segs = [HJ(el.han), TX(' ' + el.color)], wd = runWidth(ctx, segs), r2 = r - 25;
    arcRun(ctx, segs, G.cx, G.cy, r2, 0, fg, { phi: (p0 + p1) / 2 - wd / (2 * r2) });
  });
  return yApex + 25;
}

// The ink of the ten stems and twelve branches in the serif face: each glyph's convex outline in em, as x,y pairs from the text origin (x right, y down).
// Traced once from the font (out of the build: the face is fixed); it is what says where a leaning glyph's ink ends.
const INK_HULL = {
  '甲': [0.095,-0.813, 0.805,-0.825, 0.938,-0.721, 0.897,-0.231, 0.563,0.065, 0.53,0.083, 0.468,0.096, 0.416,0.096, 0.095,-0.181],
  '乙': [0.098,-0.739, 0.723,-0.809, 0.861,-0.676, 0.973,-0.064, 0.969,-0.033, 0.953,-0.007, 0.916,0.015, 0.786,0.04, 0.63,0.045, 0.29,0.036, 0.224,0.022, 0.185,0.009, 0.13,-0.025, 0.091,-0.071, 0.072,-0.13, 0.071,-0.142],
  '丙': [0.03,-0.774, 0.835,-0.868, 0.974,-0.762, 0.889,0, 0.873,0.036, 0.848,0.06, 0.792,0.084, 0.714,0.096, 0.098,0.098, 0.029,-0.77],
  '丁': [0.815,-0.835, 0.963,-0.714, 0.963,-0.709, 0.552,0.029, 0.514,0.061, 0.47,0.079, 0.376,0.092, 0.217,-0.07, 0.041,-0.724],
  '戊': [0.121,-0.675, 0.46,-0.854, 0.642,-0.836, 0.777,-0.815, 0.826,-0.791, 0.838,-0.78, 0.973,-0.608, 0.974,0.049, 0.963,0.069, 0.939,0.087, 0.916,0.095, 0.03,0.094, 0.024,0.089],
  '己': [0.113,-0.77, 0.725,-0.844, 0.861,-0.739, 0.963,-0.05, 0.955,-0.005, 0.944,0.014, 0.92,0.034, 0.869,0.052, 0.771,0.064, 0.26,0.06, 0.198,0.045, 0.159,0.021, 0.138,-0.005, 0.119,-0.058, 0.114,-0.099],
  '庚': [0.113,-0.767, 0.459,-0.855, 0.635,-0.843, 0.854,-0.807, 0.975,-0.703, 0.988,-0.406, 0.974,-0.05, 0.873,0.095, 0.031,0.094, 0.022,0.086],
  '辛': [0.089,-0.691, 0.421,-0.855, 0.608,-0.841, 0.782,-0.787, 0.922,-0.68, 0.978,-0.411, 0.922,-0.199, 0.559,0.07, 0.505,0.09, 0.466,0.094, 0.422,0.094, 0.091,-0.193, 0.025,-0.421],
  '壬': [0.085,-0.65, 0.723,-0.855, 0.871,-0.718, 0.976,-0.367, 0.938,0.026, 0.929,0.035, 0.914,0.039, 0.096,0.039, 0.089,0.013, 0.025,-0.379],
  '癸': [0.115,-0.775, 0.403,-0.85, 0.555,-0.854, 0.718,-0.84, 0.851,-0.75, 0.983,-0.624, 0.984,-0.47, 0.956,-0.045, 0.836,0.098, 0.063,0.09, 0.058,0.079, 0.026,-0.345],
  '子': [0.138,-0.754, 0.767,-0.833, 0.901,-0.716, 0.968,-0.381, 0.531,0.052, 0.491,0.074, 0.384,0.095, 0.375,0.095, 0.214,-0.061, 0.041,-0.371, 0.035,-0.394],
  '丑': [0.117,-0.76, 0.681,-0.841, 0.821,-0.721, 0.99,-0.395, 0.965,0.03, 0.951,0.04, 0.051,0.041, 0.044,0.015, 0.026,-0.401],
  '寅': [0.039,-0.623, 0.05,-0.642, 0.166,-0.787, 0.422,-0.856, 0.609,-0.844, 0.855,-0.782, 0.971,-0.671, 0.914,0.044, 0.904,0.061, 0.882,0.08, 0.84,0.095, 0.029,0.089],
  '卯': [0.099,-0.774, 0.34,-0.858, 0.845,-0.796, 0.97,-0.7, 0.924,-0.16, 0.906,-0.121, 0.891,-0.106, 0.661,0.072, 0.619,0.089, 0.58,0.094, 0.084,0.096, 0.08,0.089, 0.025,-0.211],
  '辰': [0.124,-0.834, 0.82,-0.863, 0.953,-0.756, 0.973,-0.411, 0.986,-0.039, 0.864,0.086, 0.03,0.098, 0.022,0.091],
  '巳': [0.116,-0.815, 0.746,-0.83, 0.881,-0.726, 0.974,-0.049, 0.968,-0.015, 0.956,0.005, 0.927,0.028, 0.864,0.049, 0.754,0.06, 0.305,0.058, 0.233,0.044, 0.189,0.025, 0.159,0.001, 0.14,-0.024, 0.125,-0.059, 0.116,-0.107],
  '午': [0.028,-0.371, 0.216,-0.856, 0.767,-0.765, 0.907,-0.656, 0.973,-0.357, 0.97,-0.352, 0.571,0.064, 0.534,0.084, 0.474,0.095, 0.42,0.095, 0.034,-0.344],
  '未': [0.033,-0.449, 0.116,-0.66, 0.42,-0.854, 0.606,-0.836, 0.761,-0.752, 0.894,-0.649, 0.969,-0.436, 0.981,-0.138, 0.98,-0.129, 0.861,0.004, 0.465,0.095, 0.42,0.095, 0.028,0.022, 0.02,0.014],
  '申': [0.104,-0.733, 0.417,-0.854, 0.608,-0.836, 0.802,-0.744, 0.932,-0.641, 0.894,-0.19, 0.54,0.07, 0.486,0.091, 0.464,0.095, 0.417,0.095, 0.104,-0.133],
  '酉': [0.029,-0.749, 0.833,-0.846, 0.975,-0.736, 0.912,0.049, 0.904,0.056, 0.851,0.077, 0.811,0.083, 0.091,0.091],
  '戌': [0.114,-0.686, 0.482,-0.853, 0.802,-0.816, 0.845,-0.795, 0.858,-0.782, 0.973,-0.619, 0.976,0.049, 0.961,0.072, 0.938,0.089, 0.914,0.095, 0.031,0.092, 0.024,0.086],
  '亥': [0.026,-0.682, 0.419,-0.855, 0.608,-0.843, 0.831,-0.785, 0.97,-0.671, 0.921,0.039, 0.914,0.058, 0.891,0.083, 0.86,0.095, 0.036,0.094, 0.034,0.085]
};

// ---------- the tree, built from a model: { Y0, Y1, byYear: {year: count}, namesOf: {year: [name]}, week: {y, w} }
export function createKit(model) {
  const { Y0, Y1 } = model;
  const cnt = (y) => model.byYear[y] || 0;
  const inTree = Object.keys(model.byYear).reduce((a, y) => a + model.byYear[y], 0), kn = inTree ? R_GROWTH / inTree : KN;
  const th = (y) => T0 + kn * cnt(y);
  const PRE = {}; { let r = PITH; for (let y = Y0; y <= Y1 + 200; y++) { PRE[y] = r; r += y <= Y1 ? th(y) : T0; } }
  function Dd(u) { if (u <= Y0 - 0.5) return PITH; const y = Math.max(Y0, Math.round(u)); return PRE[y] + (u - (y - 0.5)) * (y <= Y1 ? th(y) : T0); }
  function cum(d) { if (d <= 0) return 0; const i = Math.floor(d); if (i >= 6) return 70 + (d - 6) * 3; return STACK[i] + (STACK[i + 1] - STACK[i]) * (d - i); }
  function geom(yearF, yT, Hband, o = {}) {
    const real = !!o.real, rIn = real ? Dd(yearF - 0.5) : 70 + Dd(yearF - 6.5), cx = o.cx != null ? o.cx : W / 2, cy = yT + Hband + rIn;
    const rOf = (u) => { const x = u - yearF; if (x > 0.5) return rIn + Hband + cum(x - 0.5); if (x >= -0.5) return rIn + (x + 0.5) * Hband; if (real) return Dd(u); if (x >= -6.5) return rIn - cum(-x - 0.5); return Dd(u); };
    return { yearF, yT, Hband, rIn, cx, cy, rOf, real, rApex: (y) => cy - y, yAt: (r, x) => cy - Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))) };
  }
  const needsKey = (a, b) => a.e === b.e || (a.e === 2 && b.e === 3) || (a.e === 3 && b.e === 2);   // same colour, or yellow against bone
  function paintRings(ctx, G, o = {}) {
    const yc = Math.round(G.yearF), first = Math.min(yc + 14, o.bark ? Y1 : yc + 14);
    ctx.beginGroup?.('rings');
    if (o.bark && yc + 14 > Y1) { ctx.save(); ctx.fillStyle = BONE; ctx.fillRect(-4000, -4000, 8000 + W, 8000 + H); for (let y = Y1 + 1; y <= yc + 14; y++) { ctx.beginPath(); ctx.arc(G.cx, G.cy, G.rOf(y + 0.5), 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.setLineDash([1.2, 3.2]); ctx.stroke(); } ctx.restore(); }
    // o.cut: the slice ends at this y. A ring that lies wholly under it is never seen, so it is not drawn (most of the tree, on most slices).
    const low = o.cut != null ? G.cy - o.cut : -1;
    for (let y = first; y >= Y0; y--) { const r = G.rOf(y + 0.5); if (r < low) break; ctx.beginPath(); ctx.arc(G.cx, G.cy, r, 0, TAU); ctx.fillStyle = gz(y).pal.bg; ctx.fill(); }
    if (PITH >= low) { ctx.beginPath(); ctx.arc(G.cx, G.cy, PITH, 0, TAU); ctx.fillStyle = INK; ctx.fill(); }
    for (let y = first - 1; y >= Y0; y--) {
      if (G.rOf(y + 0.5) < low) break;
      const g = gz(y), up = gz(y + 1); if (!needsKey(g, up)) continue;
      const r0 = G.rOf(y - 0.5), r1 = G.rOf(y + 0.5), r2 = G.rOf(y + 1.5), wide = Math.max(r1 - r0, r2 - r1) > 9;
      ctx.beginPath(); ctx.arc(G.cx, G.cy, r1, 0, TAU); ctx.strokeStyle = g.e === up.e ? g.pal.fg : INK; ctx.lineWidth = wide ? 1.5 : 0.55; ctx.stroke();
    }
    if (o.bark && yc + 14 > Y1) { const w = 4.5; ctx.save(); ctx.beginPath(); ctx.arc(G.cx, G.cy, G.rOf(Y1 + 0.5) + w / 2 - 0.2, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke(); ctx.restore(); }
    ctx.endGroup?.();
  }
  // the week is said as a date, the day it began: 12월 20일 주
  const weekSegs = () => { const m = /^\d{4}-(\d\d)-(\d\d)/.exec(model.week.start || ''); return m ? [NUM(+m[1]), TX('월 '), NUM(+m[2]), TX('일 주')] : [NUM(model.week.y), TX('년 '), NUM(model.week.w), TX('주')]; };
  function brandRow(ctx, G, fg, yApex, o = {}) {
    const t = T(ctx, G, fg);
    link(ctx, o.home, { label: '동갑내기 첫 화면' }, () => t([['동갑내기', '16px PreBlack', -0.5], ['  ', '8px PreBlack'], ['同甲', '15.5px SerifBlack', -0.2]], yApex, o.M ?? M, { free: true }));
    link(ctx, o.source, { label: '출처: GenRank.com', ext: true }, () => t([...(o.short ? [] : [TX('출처: GenRank.com  ·  ')]), ...weekSegs()], yApex, (G.W || W) - (o.M ?? M), { align: 'right', free: true }));
  }
  const best = (y) => (model.namesOf[y] || []).slice().sort((a, b) => a.r - b.r)[0];
  // label a neighbour ring: it is a way to the next year, so it carries a chevron
  function ringLabel(ctx, G, y, o = {}) {
    const n = gz(y), r0 = G.rOf(y - 0.5), r1 = G.rOf(y + 0.5), rm = (r0 + r1) / 2 - 3.7, c = n.pal.fg, k = cnt(y);
    const bare = [NUM(y), ['  ', '8px PreSemiBold'], HJ(n.stem + n.branch)], read = [...bare, TX('  ' + n.ko)];      // 1999 己卯 기묘: the reading stands beside the 한자 where the ring has room for it
    return link(ctx, o.href, { label: `${y}년 ${n.ko}년 나이테` }, () => {
      const b = best(y);
      const right = o.future ? [TX('아직 자라지 않은 나이테')] : k ? [TX(o.name && b ? b.n + (k > 1 ? ' 외 ' : '') : '이름 '), ...(o.name && k === 1 ? [] : [NUM(o.name ? k - 1 : k), TX('개')])] : [TX('이름 없음')];
      const room = (l) => runWidth(ctx, l) + runWidth(ctx, right) + (o.chev ? 15 : 0) + 18 <= 2 * CL * rm, left = room(read) ? read : bare, both = room(left);      // deep in the tree the wedge holds only the year
      const a = both ? put(ctx, G, left, rm, M + (o.chev ? 15 : 0), c) : arcRun(ctx, left, G.cx, G.cy, rm, 0, c, { phi: -(runWidth(ctx, left) - (o.chev ? 13 : 0)) / (2 * rm) });
      if (o.chev) { const ph = a.phi0 - 9.5 / rm; atPhiUpright(ctx, G, rm + 4.2, ph, () => chev(ctx, 0, 0, 3.6, o.chev === 'up', c), TILT); }      // on a tight ring the label starts far round the arc: there the chevron stands upright
      if (both) put(ctx, G, right, rm, W - M, c, { align: 'right' });
      if (o.href) hitArc(ctx, G, (r0 + r1) / 2, -CL * 1.25, CL * 1.25, Math.max(r1 - r0, 22));
      return a;
    });
  }
  // The year's two characters, as large as the page holds. Each leans with the grain, and a leaning glyph reaches further out at its top
  // than its width says: the outline (INK_HULL) tells where the ink really ends. The pair is then set so that both side margins are equal,
  // and at least `margin` wide: first the two are brought together (a clear gap stays between them), then, if that is not enough, made smaller.
  function pairPlan(ctx, G, g, by, gs, gap, o = {}) {
    const rB = G.rApex(by), Wd = G.W || W, minM = o.margin ?? 12, minIn = o.inner ?? 14;
    const reach = (ch, x, size) => {
      const m = ink(ctx, ch, `${size}px SerifBlack`), h = INK_HULL[ch], phi = Math.asin(Math.max(-1, Math.min(1, (x - G.cx) / rB))), px = G.cx + rB * Math.sin(phi), co = Math.cos(phi), si = Math.sin(phi), x0 = -(m.r - m.l) / 2;
      let lo = Infinity, hi = -Infinity; for (let i = 0; i < h.length; i += 2) { const X = px + (x0 + h[i] * size) * co - h[i + 1] * size * si; if (X < lo) lo = X; if (X > hi) hi = X; }
      return { lo, hi };
    };
    let size = gs, half = gap, dx = 0, a, b;
    const centre = () => { for (let i = 0; i < 8; i++) { a = reach(g.stem, Wd / 2 - half + dx, size); b = reach(g.branch, Wd / 2 + half + dx, size); dx += ((Wd - b.hi) - a.lo) / 2; } a = reach(g.stem, Wd / 2 - half + dx, size); b = reach(g.branch, Wd / 2 + half + dx, size); };
    for (let n = 0; n < 60; n++) {
      centre();
      const short = minM - a.lo, inner = b.lo - a.hi; if (short <= 0.05) break;
      if (inner - minIn > 0.1) half -= Math.min(short, (inner - minIn) / 2) * 0.9 + 0.05; else size -= 1;
    }
    return { rB, size, xs: [Wd / 2 - half + dx, Wd / 2 + half + dx], margin: [a.lo, Wd - b.hi], inner: b.lo - a.hi };
  }
  function bigPair(ctx, G, g, fg, by, gs, gap, o = {}) {
    const rB = G.rApex(by); if (!(rB > 1)) return null;
    const p = pairPlan(ctx, G, g, by, gs, gap, o), font = `${p.size}px SerifBlack`;
    ctx.save(); ctx.fillStyle = fg; ctx.font = css(font); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.beginRun?.();
    [g.stem, g.branch].forEach((ch, i) => { const m = ink(ctx, ch, font); onArc(ctx, G, rB, p.xs[i], () => ctx.fillText(ch, -(m.r - m.l) / 2, 0)); });
    ctx.endRun?.();
    ctx.restore();
    return p;
  }
  return { model, Y0, Y1, kn, cnt, th, Dd, cum, geom, needsKey, paintRings, brandRow, ringLabel, bigPair, pairPlan, best, weekSegs };
}
