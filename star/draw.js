// 한류 나이테: the drawing. One tree, one large colour, and the rings people stand on: a star's or a group's members', the fans', this year's.
// Plain Canvas 2D, no DOM: the page draws with it, the share picture is drawn with it, and Node draws stills with it.
// A ring is one year. Its colour is a tone of ONE family (the family of the star's birth year, by its 천간); the other four
// families never show on the same screen, so nothing flickers. The ten-year rhythm stays as a quiet light-and-dark grain.
import { lines } from './letter.js';
const TAU = Math.PI * 2;
export const STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥', STEMS_KO = '갑을병정무기경신임계', BRANCHES_KO = '자축인묘진사오미신유술해';
export const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'], ANIMALS_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const mod = (n, m) => ((n % m) + m) % m;
export const gz = (y) => { const s = mod(y - 4, 10), b = mod(y - 4, 12); return { s, b, e: s >> 1, han: STEMS[s] + BRANCHES[b], ko: STEMS_KO[s] + BRANCHES_KO[b], animal: ANIMALS[b], animalEn: ANIMALS_EN[b] }; };
// five families, each a ladder of five near tones (dark to light), a field, the colour of type on it, and the light a lit ring carries
export const FAM = [
  { key: 'blue', ko: '푸른', en: 'Blue', field: '#2A4496', tones: ['#1E3176', '#233984', '#2A4496', '#334FA6', '#3F5CB3'], fg: '#F3EFE6', dim: 'rgba(243,239,230,.62)', hi: '#F3EFE6', hiText: '#1B2C6B', line: 'rgba(243,239,230,.16)' },
  { key: 'red', ko: '붉은', en: 'Red', field: '#B6432C', tones: ['#8F3220', '#A03A25', '#B6432C', '#C2513A', '#CC6049'], fg: '#FBF3EA', dim: 'rgba(251,243,234,.66)', hi: '#FBF3EA', hiText: '#7E2A1A', line: 'rgba(251,243,234,.18)' },
  { key: 'yellow', ko: '노란', en: 'Yellow', field: '#DDAE3D', tones: ['#C39023', '#CF9E2E', '#DDAE3D', '#E4BA52', '#EAC568'], fg: '#17130C', dim: 'rgba(23,19,12,.64)', hi: '#17130C', hiText: '#EFCF78', line: 'rgba(23,19,12,.16)' },
  { key: 'bone', ko: '흰', en: 'White', field: '#E9E4D8', tones: ['#CFC8B7', '#D9D3C4', '#E2DCCF', '#E9E4D8', '#F1EDE4'], fg: '#17140F', dim: 'rgba(23,20,15,.62)', hi: '#17140F', hiText: '#F1EDE4', line: 'rgba(23,20,15,.14)' },
  { key: 'ink', ko: '검은', en: 'Black', field: '#26231F', tones: ['#171512', '#1E1C18', '#26231F', '#302C27', '#3D3832'], fg: '#F1EDE4', dim: 'rgba(241,237,228,.62)', hi: '#F1EDE4', hiText: '#1E1C18', line: 'rgba(241,237,228,.14)' },
];
// where a field goes at the edges of the room, away from the light
export const NIGHT = { blue: '#101A47', red: '#5C1A10', yellow: '#C08F27', bone: '#D3CBBA', ink: '#0F0D0B' };
export const roomy = (ctx, fam, W, H, cy, al = 0.9) => { const r = Math.hypot(W, H) * 0.62, q = ctx.createRadialGradient(W / 2, cy, r * 0.30, W / 2, cy, r); q.addColorStop(0, NIGHT[fam.key] + '00'); q.addColorStop(1, NIGHT[fam.key]); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = q; ctx.fillRect(0, 0, W, H); ctx.restore(); };
export const famOf = (year) => FAM[gz(year).e];
// the grain: a year's tone within the one family. The five pairs of the ten-year round rise and fall (1 2 3 2 1), so no ring meets a much darker one.
const WAVE = [1, 2, 3, 2, 1];
export const toneOf = (fam, year) => fam.tones[WAVE[gz(year).e]];

// ---------- the scale: where each year's ring lies between the pith and the bark
// Years before `from` are the heartwood: drawn by decades, soft, never as single lines. From `from` to the bark every year is a ring;
// its width follows the number of names AI recommends this week that were born that year (GenRank), and a ring someone stands on opens wider.
export function scaleOf({ Y0, Y1, from, by, open = {}, R, pith = 0.07, heart = 0.16 }) {
  const f = Math.max(Y0, Math.min(from, Y1)), hasHeart = f > Y0, n = Y1 - f + 1, r0 = R * pith, rH = hasHeart ? R * (pith + (n > 45 ? heart * 0.6 : heart)) : r0;
  // a ring someone stands on is opened to a set share of the radius; the others share what is left, by the week's names born that year
  let max = 1; for (let y = f; y <= Y1; y++) max = Math.max(max, by[y] || 0);
  let fixed = 0, sum = 0; const w = [];
  for (let y = f; y <= Y1; y++) { if (open[y]) { fixed += R * open[y]; w.push(0); } else { const k = 1 + 0.7 * ((by[y] || 0) / max); w.push(k); sum += k; } }
  const rest = Math.max(R * 0.12, R - rH - fixed), k = fixed + rest > R - rH ? (R - rH) / (fixed + rest) : 1;      // many opened rings: all give way alike
  const edge = [rH]; for (let y = f, i = 0; y <= Y1; y++, i++) edge.push(edge[i] + k * (open[y] ? R * open[y] : (sum ? rest * w[i] / sum : 0)));
  const inner = (y) => (y < f ? r0 + (rH - r0) * Math.max(0, (y - Y0)) / Math.max(1, f - Y0) : edge[y - f]), outer = (y) => (y < f ? inner(y + 1) : edge[y - f + 1]);
  return { Y0, Y1, from: f, R: edge[edge.length - 1], r0, rH, inner, outer, mid: (y) => (inner(y) + outer(y)) / 2, width: (y) => outer(y) - inner(y) };
}

// ---------- the shape: a cut tree, not a record. The pith sits low, so the rings open wider towards the top, where the names are written;
// every tree has an outline of its own, drawn from the id of whose tree it is. All rings are one outline at different sizes, so none ever cross.
export function shapeOf(id = '') {
  let h = 2166136261; for (const c of String(id)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const u = (k) => { let x = (h ^ Math.imul(k + 1, 0x9E3779B9)) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x85EBCA6B) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
  return { ex: (u(1) - 0.5) * 0.12, ey: 0.2 + u(2) * 0.05, a2: 0.012 + u(3) * 0.007, a3: 0.009 + u(4) * 0.006, a5: 0.003 + u(5) * 0.003, p2: u(6) * TAU, p3: u(7) * TAU, p5: u(8) * TAU };
}
export const REACH = 1.085;      // how far the bark can stand out from the radius of the last ring
const wob = (g, a) => 1 + g.a2 * Math.cos(2 * a + g.p2) + g.a3 * Math.cos(3 * a + g.p3) + g.a5 * Math.cos(5 * a + g.p5);
const spot = (g, r, a) => { const q = r * wob(g, a), e = g.R - r; return [g.cx + g.ex * e + q * Math.sin(a), g.cy + g.ey * e - q * Math.cos(a)]; };
const SEG = 144;
const trace = (ctx, g, r, a0 = 0, a1 = TAU, join = false) => { const n = Math.max(6, Math.ceil(SEG * Math.abs(a1 - a0) / TAU)); for (let i = 0; i <= n; i++) { const [x, y] = spot(g, r, a0 + (a1 - a0) * i / n); if (i || join) ctx.lineTo(x, y); else ctx.moveTo(x, y); } };
const loop = (ctx, g, r) => { trace(ctx, g, r); ctx.closePath(); };
const ring = (ctx, g, ri, ro, fill) => { ctx.beginPath(); loop(ctx, g, ro); if (ri > 0) loop(ctx, g, ri); ctx.fillStyle = fill; ctx.fill('evenodd'); };
const line = (ctx, g, r) => { ctx.beginPath(); loop(ctx, g, r); ctx.stroke(); };
// a piece of a ring from a0 to a1 with round ends
const band = (ctx, g, ri, ro, a0, a1) => {
  ctx.beginPath(); trace(ctx, g, ro, a0, a1); trace(ctx, g, ri, a1, a0, true); ctx.closePath(); ctx.fill();
  for (const a of [a0, a1]) { const p = spot(g, ri, a), q = spot(g, ro, a); ctx.beginPath(); ctx.arc((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, 0, TAU); ctx.fill(); }
};
// a nickname can be in any script: letters that join or stack (Arabic, Hebrew, Devanagari, Thai ...) are set as one piece, the others one by one
const SEGM = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const pieces = (text) => (/[\u0590-\u0DFF\u0E00-\u109F\u1780-\u17FF]/.test(text) ? text.split(/( · )/).filter(Boolean) : SEGM ? [...SEGM.segment(text)].map((x) => x.segment) : Array.from(text));
// text set along the ring of radius r, centred on `at` (radians, 0 = twelve o'clock, clockwise)
export function arcText(ctx, text, g, r, at, font, color, track = 0) {
  ctx.save(); ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const chars = pieces(text), ws = chars.map((c) => ctx.measureText(c).width + track), total = ws.reduce((a, b) => a + b, 0) - track;
  let a = at - total / (2 * r);
  for (let i = 0; i < chars.length; i++) {
    const half = (ws[i] - track) / 2; a += half / r; const [x, y] = spot(g, r, a), p = spot(g, r, a - 0.02), q = spot(g, r, a + 0.02);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); ctx.fillText(chars[i], 0, 0); ctx.restore(); a += (half + track) / r;
  }
  ctx.restore(); return total;
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const fit = (ctx, text, family, weight, max, size, min = 9) => { let s = size; for (; s > min; s -= 0.5) { ctx.font = `${weight} ${s}px ${family}`; if (ctx.measureText(text).width <= max) break; } return s; };

// ---------- who stands where
// A person's tree: the star's ring carries the light, and the ring of the birthday's year closes round the tree at the midnight.
// A group's tree: each member stands on the ring of the year they were born (two born the same year share a ring); on a member's birthday
// that ring takes the light, and on the day the group began the tree grows a ring. Fans stand on the ring of their own year in both.
// in: kind 's' | 'g', star { y, label }, members [{ y, label }], fans [{ y, label }], ny (year of the midnight), evY (the ring the light
// goes round; null = the ring of that year), fanA (0..1 how far the fans' rings have taken the light). out: rings and the scale to draw them on.
// kind 'd': the people of one day. Each of their rings takes the light together with the one the midnight is for
export function specOf({ kind, star, members = [], fans = [], ny, evY = null, Y0, by, fanA = 0 }) {
  const rings = new Map(), day = kind === 'd'; if (day) kind = 'g';
  if (kind === 's') rings.set(star.y, { y: star.y, label: star.label, subs: [], st: 'lit' });
  else for (const m of members) { const r = rings.get(m.y); if (r) r.label += ' · ' + m.label; else rings.set(m.y, { y: m.y, label: m.label, subs: [], st: day ? 'fan' : 'stand', ...(day ? { a: fanA, day: 1 } : {}) }); }
  let fanRings = 0;
  for (const f of fans) { if (f.y >= ny) continue; const r = rings.get(f.y); if (r) { if (r.st === 'fan' && !r.day) r.label += ' · ' + f.label; else r.subs.push(f.label); } else { rings.set(f.y, { y: f.y, label: f.label, subs: [], st: 'fan', a: fanA }); fanRings++; } }
  const E = evY == null ? ny : evY; let ev = rings.get(E); if (!ev) { ev = { y: E, label: null, subs: [], st: 'year' }; rings.set(E, ev); } ev.ev = true;
  const open = {}, fanShare = Math.min(0.125, 0.3 / Math.max(1, fanRings));
  for (const r of rings.values()) open[r.y] = r.st === 'lit' ? 0.135 : r.st === 'stand' ? 0.13 : r.day ? 0.13 : r.st === 'fan' ? (r.ev ? Math.max(fanShare, 0.14) : fanShare) : kind === 's' ? 0.11 : 0.09;
  // a long row of names on the innermost ring needs room to bend: the heart of the tree grows with it
  const units = (s) => Array.from(s || '').reduce((a, c) => a + (/[\u1100-\uD7A3]/.test(c) ? 1 : 0.58), 0), inner = [...rings.values()].sort((a, b) => a.y - b.y)[0], heart = Math.min(0.24, Math.max(0.12, units(inner.label) * 0.03 - 0.05));
  return { rings: [...rings.values()], scale: { Y0, Y1: ny, from: Math.min(...rings.keys()), by, open, ...(kind === 'g' ? { pith: 0.05, heart: heart - 0.05 } : {}) } };
}

// ---------- the light of a midnight
// One ring is lit, and only what comes from it has more than one colour: the ring itself is mother-of-pearl, and when it closes the same light
// goes out through the younger rings and past the bark. Everything else is turned down first. Nothing blinks: each part comes up once and goes down once.
const PEARL = ['#FFF8EA', '#FFD9E6', '#FFF6E6', '#DCCDFF', '#BFE3FF', '#FFF8EA', '#C6FBE6', '#FFEFB8', '#FFF8EA', '#FFCFE0', '#D3C6FF', '#C4E8FF'];
// on the warm pale fields a quieter pearl, like the sun through a shell: on a small ring near the heart the full play of colours would look like a disc of plastic
const SHELL = ['#FFFDF6', '#FFF3DC', '#FFFFFF', '#FFE9EC', '#FFFCF0', '#F5EFFF', '#FFFFFF', '#FFF2CC'];
const LIGHTS = {
  blue: { glow: ['#FFE3BE', '#FF9DC6', '#B893FF', '#74CCFF', '#8CFAD6', '#FFE3BE', '#FF9DC6', '#9FA8FF', '#74E4FF'], shade: 'rgba(7,11,46,.52)', rest: 0.5 },
  red: { glow: ['#FFE7B8', '#FFA9C4', '#FFC48F', '#D9B3FF', '#FFE7B8', '#FFB09A', '#A9E9FF', '#FFD58C'], shade: 'rgba(66,10,2,.5)', rest: 0.5, silk: ['#FF8FB8', '#FFD08A', '#C79CFF', '#FF9A6A'] },
  ink: { glow: ['#FFE3BE', '#FF9DC6', '#B893FF', '#74CCFF', '#8CFAD6', '#FFE3BE', '#FF9DC6', '#9FA8FF', '#74E4FF'], shade: 'rgba(0,0,0,.52)', rest: 0.5 },
  yellow: { glow: ['#FFFBEA', '#FFD0DC', '#FFF4CF', '#E9D2FF', '#D3F1FF', '#FFFBEA', '#DDFFE6', '#FFF0A6'], shade: 'rgba(186,98,0,.46)', rest: 0.6, pearl: SHELL, silk: ['#FFB0CE', '#FFF6D8', '#BFE4FF', '#FFD27A'] },
  bone: { glow: ['#FFF6EA', '#FFC2DA', '#D3BCFF', '#A4DEFF', '#B6F6DC', '#FFE7AE', '#FFC2DA', '#BDB6FF'], shade: 'rgba(112,92,66,.56)', rest: 0.85, pearl: SHELL, silk: ['#C6B4FF', '#FFC2D6', '#B8E2FF', '#FFEBC2'] },
};
const DARK = (fam) => fam.hi !== fam.fg ? true : fam.key !== 'yellow' && fam.key !== 'bone';
const wheel = (ctx, x, y, rot, cols, R) => { const g = ctx.createConicGradient ? ctx.createConicGradient(rot, x, y) : ctx.createLinearGradient(x - R * Math.cos(rot), y - R * Math.sin(rot), x + R * Math.cos(rot), y + R * Math.sin(rot)); cols.forEach((c, i) => g.addColorStop(i / cols.length, c)); g.addColorStop(1, cols[0]); return g; };
const centre = (g, r) => [g.cx + g.ex * (g.R - r), g.cy + g.ey * (g.R - r)];
const out3 = (t) => 1 - (1 - t) ** 3, clamp = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
// how far round the light is: it sets out slowly and is at its fastest when the two ends meet
export const roundOf = (w) => { const t = clamp(w); return t * t * (1.7 - 0.7 * t); };
// The eight lights a closing can take (star/aura.js says how often). pearl: every colour of a shell, round and round. sunset: the evening from violet
// down to gold. aurora: curtains that stand up from the bark. rainbow: two bows over the tree, the outer one fainter and turned over, as in the sky.
// dew: clear as water, one ripple after another. halo: the ring round the moon. galaxy: a river of stars across the whole tree.
// the rarest: the other way round. It slowly gets dark, holds its breath, and then one ring of fire is lit.
// slow: how much longer than the first each one stays. The ring itself keeps the colours of its light from then on.
const KIND = [
  { slow: 1, waves: [[0, 1], [0.9, 0.34]], grand: 1 },
  { slow: 1.35, waves: [[0, 1], [1, 0.5]], grand: 1.12, silk: ['#8F6BFF', '#FF6FB0', '#FFA05E', '#FFDB8A'], ring: ['#FFF1C9', '#FFD9A0', '#FFC3A6', '#FFB9C6', '#E8C2F2', '#FFC9B4', '#FFE3A8'] },
  { slow: 2.05, waves: [[0, 1], [1, 0.45]], grand: 1.27, thin: 0.6, silk: ['#3FE6B0', '#7FFFD0', '#4FB8F5', '#B07BFF'], ring: ['#E4FFF0', '#A8F7D3', '#9CF0E4', '#B3E4FF', '#CFCBFF', '#B9F3F0', '#B6FADB'] },
  { slow: 1.75, waves: [[0, 1], [0.95, 0.5]], grand: 1.22, thin: 0.74 },
  { slow: 1.15, waves: [[0, 0.9], [0.42, 0.55], [0.9, 0.34]], grand: 1.05, silk: ['#8FD8FF', '#E6FBFF', '#9CEBE0', '#B8C8FF'], ring: ['#F7FEFF', '#D5F2FB', '#FFFFFF', '#C6E9F7', '#EAFBF8', '#FFFFFF', '#CFE6F8'] },
  { slow: 1.55, waves: [[0, 1], [1, 0.4]], grand: 1.16, thin: 0.8, silk: ['#AEBBF7', '#FFF2D0', '#DCE4FF', '#8E9CE6'], ring: ['#FFF6DE', '#F4F0FF', '#DCE3FF', '#FFFFFF', '#E6ECFF', '#FFF3DA', '#E0E6FF'] },
  { slow: 2.5, waves: [[0, 1], [0.95, 0.5]], grand: 1.36, thin: 0.66, silk: ['#7C74FF', '#C07CFF', '#FF8FD6', '#7FA0FF'], ring: ['#DAD4FF', '#B9B4FF', '#E6BEFF', '#FFC9E6', '#C4C9FF', '#A9BCFF', '#F0D2FF'] },
  { slow: 3.2, waves: [], grand: 1.3, silk: ['#FFC978', '#FFF3D6', '#C79BFF', '#FFE3AE'], ring: ['#FFF8E6', '#FFE2A8', '#FFFFFF', '#FFD58C', '#FFF1CF', '#FFFFFF', '#FFE0B0'] },
];
const NACRE = ['#8C7BFF', '#FF9CCB', '#7FE0FF', '#FFE1A8'];
const TINT = {
  dark: { sunset: ['#8F83FF', '#D77BEA', '#FF7DB0', '#FF9476', '#FFC062', '#FFEBA6'], aurora: ['#DFFFF0', '#8DFFD0', '#4FF0B8', '#49C9F2', '#8C8CFF', '#E07BF2'], dew: ['#FFFFFF', '#E3F8FF', '#B4E6FF', '#8FD0F5', '#A8F0E6', '#DDF7FF'], halo: ['#FFF3D2', '#FFFDF2', '#E2E6FF', '#AEBBF2', '#8E9CE6', '#C9CFFF'], galaxy: ['#7C86FF', '#8E74FF', '#B676FF', '#F08AE0', '#FFB4C8', '#8FA0FF'], eclipse: ['#FFFFFF', '#FFF0CC', '#FFC978', '#C79BFF', '#8C7BE8', '#FFE3AE'] },
  pale: { sunset: ['#A78CFF', '#E98AE0', '#FF7FA8', '#FF8B70', '#FFC27A', '#FFF6D6'], aurora: ['#FFFFFF', '#FAFFF6', '#D9FAE6', '#7FDDE8', '#8C97FF', '#D283F2'], dew: ['#FFFFFF', '#E6F8FF', '#A9DDF5', '#7FC4E8', '#9BE6DC', '#CFF0FA'], halo: ['#FFF8E2', '#FFFFFF', '#DCE0FA', '#A5B0E6', '#8C98DA', '#BEC6F5'], galaxy: ['#6C74F0', '#7D62EE', '#A262EE', '#E070CC', '#F79AB6', '#7F90F5'], eclipse: ['#FFFFFF', '#FFF0CC', '#FFC978', '#C79BFF', '#8C7BE8', '#FFE3AE'] },
};
const BOW = ['#FF7272', '#FF8F5E', '#FFB054', '#FFD65C', '#DDEB6A', '#93EC86', '#5FE6BE', '#5CD3EE', '#6DB2FF', '#8C98FF', '#AE8BFF', '#CC90FF'];
// what the light is doing. wrap: 0..1 on its way round; t: seconds since it burst (Infinity = long ago, under 0 = the ring has closed and waits to be
// pressed); age: seconds since it closed; now: any clock in seconds; charge: 0..1 how much light a pressing finger has gathered; kind: which of the eight; still: nothing moves
export function lightOf({ wrap = 0, t = -1, before = 0, still = false, kind = 0, charge = 0, age = 99, now = age, quick = false, again = false }) {
  if (quick && t >= 0 && t !== Infinity) { const L = lightOf({ wrap, t: t + 9, still, kind, charge, age, now }), up = 0.4 * ease(t / 0.22) * Math.exp(-Math.max(0, t - 0.22) / 0.45); return { ...L, dark: 0, ember: 0, bloom: Math.max(L.bloom, up), halo: L.halo + (1 - L.halo) * up * 0.7 }; }      // the second and every further draw of a day: a short swell in a light that is already there
  const shut = wrap >= 1, c = ease(charge), K = KIND[kind], T = still && t >= 0 ? Infinity : t, far = T === Infinity, lit = shut && T >= 0;
  const sun = lit && kind === 7, dark = sun && !far ? ease(T / 1.9) * (1 - ease((T - 6.2) / 4.6)) : 0;      // the rarest: how dark it is
  let up = sun ? (far ? 0 : ease((T - 2.9) / 1.8) * Math.exp(-Math.max(0, T - 5.2) / 3.4)) : !shut ? 0 : lit ? (far ? 0 : ease(T / 0.42) * Math.exp(-Math.max(0, T - 0.42) / (1.25 * K.slow))) : still ? 0 : 0.34 * ease(age / 0.5) * Math.exp(-Math.max(0, age - 0.5) / 1.1) + 0.16 * (0.5 - 0.5 * Math.cos(age * 1.7)) * clamp((LASTS - age) / 6);      // while it waits the light breathes, slowly
  if (again && lit && !sun) up *= 0.72;      // draw after draw the light swells less, so that the eye can rest
  const rest = lit ? 0.58 + 0.42 * up : 0.6 + 0.4 * up;
  return { again, dark, ember: sun && !far ? ease(T / 1.9) * (1 - ease((T - 3.1) / 2.2)) : 0, wrap, kind: lit ? kind : 0, t: shut ? T : -1, u: lit ? T / K.slow : -1, lit, charge: c, calls: shut && !lit && !still ? clamp(age / 0.8) * (1 - c) : 0, now, bloom: up, halo: sun && !far && T < 2.9 ? Math.max(0.02, (1 - ease(T / 1.5)) * 0.8) : shut ? rest + (1 - rest) * c : 0.34 * clamp(wrap * 5), shade: shut ? Math.max(c, lit ? (far ? 0 : sun ? 1 - ease((T - 6.2) / 5) : Math.exp(-T / (1.8 * K.slow))) : 1) : wrap > 0 ? 1 : before,
    rot: (shut ? 1.2 + 2.6 * (far ? 1 : 1 - Math.exp(-(lit ? T : age) / 11)) : 1.2 - 0.9 * (1 - wrap)) + 0.9 * c };
}
export const DUSK = '#03040C', duskOf = (L) => (L ? 0.84 * L.dark : 0);      // the page itself goes dark with the rarest: what is laid over it, and how much of it
export const AURA = 2.3, LASTS = 40;      // how far the light reaches, in radii of the tree; how many seconds until the sheen has come to rest
export const longOf = (kind) => KIND[kind].slow, GATHER = 1.3, LETGO = 0.4, ENOUGH = 0.6;      // seconds a press takes to gather all of the light, and the light to leave the finger; how much of it is enough to burst
const RUN = 3.6, go = (t) => 1 - (1 - t) ** 2.2;
const MOTES = Array.from({ length: 84 }, (_, i) => { const u = (k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; return { a: (i + u(1)) / 84 * TAU, far: 0.25 + 1.3 * u(2) ** 1.3, s: 0.35 + u(3) ** 3 * 1.5, d: u(4) * 0.6, life: 2.2 + u(5) * 2.4, turn: (u(6) - 0.5) * 0.5, c: Math.floor(u(7) * 8) }; });
const BELL = (q) => Math.exp(-(q * q) * 4.2) * (1 - q) ** 0.35, PEAK = (q) => (1 - q) ** 2.4;
// The soft part of the light, drawn small on a canvas of its own (ctx must hold nothing else) and laid behind and over the tree.
// First where there is light and how much, in white; then one set of colours over all of it; then the travelling ends, the bows and the dust.
export function drawAura(ctx, o) {
  const { fam, sc, L } = o, g = { ...shapeOf(o.id), cx: o.cx, cy: o.cy, R: sc.R }, k = o.rings.find((r) => r.ev); if (!k || !(L.halo > 0)) return;
  const P = LIGHTS[fam.key], K = KIND[L.kind], TN = TINT[DARK(fam) ? 'dark' : 'pale'], ri = sc.inner(k.y), ro = sc.outer(k.y), mid = (ri + ro) / 2, w = ro - ri, R = sc.R, shut = L.wrap >= 1, a = shut ? Math.PI : Math.max(0.004, roundOf(L.wrap) * Math.PI), [mx, my] = centre(g, mid), reach = R * AURA, C = L.charge;
  const thin = L.lit && K.thin ? 1 - (1 - K.thin) * ease(L.t / 0.5) * (DARK(fam) || L.kind === 2 ? 1 : 1.25) : 1, own = [P.glow, TN.sunset, TN.aurora, P.glow, TN.dew, TN.halo, TN.galaxy, TN.eclipse][L.kind];      // the colours of sparks and of the meeting point
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = ctx.fillStyle = '#FFFFFF';
  if (L.lit && L.kind === 7) { corona(ctx, o, g, L, mid, w, C, TN.eclipse); ctx.restore(); return; }
  const path = (r) => { ctx.beginPath(); if (shut) loop(ctx, g, r); else trace(ctx, g, r, -a, a); };
  // a soft band of light round the heart of the tree, at radius r, half as wide as W to each side
  const soft = (r, W, al, shape = BELL, core = 0) => { const [x, y] = centre(g, Math.min(r, R * 1.1)), r0 = Math.max(0, r - W), r1 = r + W, b = ctx.createRadialGradient(x, y, r0, x, y, r1); for (let i = 0; i <= 16; i++) { const at = r0 + (r1 - r0) * i / 16, v = shape(clamp((Math.abs(at - r) - core) / (W - core))); b.addColorStop(i / 16, `rgba(255,255,255,${v.toFixed(4)})`); } ctx.globalAlpha = Math.min(1, al); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r1, 0, TAU); if (r0 > 0) ctx.arc(x, y, r0, 0, TAU, true); ctx.fill(); };
  // the halo along the lit ring. Closed, it is one soft band, drawn in close while a finger gathers the light; on its way round, a few faint strokes, each wider than the last
  const far = R * (0.5 + 0.55 * L.bloom * K.grand) * (1 - 0.42 * C);
  if (shut) soft(mid, w * 0.45 + far, L.halo * 0.82 * (0.35 + 0.65 * thin), PEAK, w * (0.45 + 0.2 * C));
  else { const n = o.few ? 6 : 11; for (let i = 1; i <= n; i++) { ctx.globalAlpha = L.halo * 1.25 * (1 - (i - 0.5) / n) ** 1.5 / n * 2.1; ctx.lineWidth = w * 0.9 + 2 * far * (i / n) ** 1.7; path(mid); ctx.stroke(); } }
  if (L.lit) {
    // the aura that stands round the whole tree: it comes up as the first wave passes the bark and sinks to a breath of light
    const u = L.u, c = L.t === Infinity ? 0 : ease((L.t - 0.25) / 0.8) * Math.exp(-Math.max(0, L.t - 1.05) / (1.9 * K.slow)); soft(R * (0.98 + 0.1 * c), R * (0.5 + 0.55 * c) * (1 + (K.grand - 1) * c), (0.1 + 0.4 * c * K.grand * thin) * (1 - 0.6 * C));
    if (u < RUN + 1) for (const [d, al] of L.again ? K.waves.slice(0, 1) : K.waves) { const t = (u - d) / RUN; if (t <= 0 || t >= 1) continue; const p = go(t), r = mid + (reach * 0.9 - mid) * p; soft(r, R * (0.1 + 0.34 * p) * K.grand, al * 0.8 * thin * (1 - t) ** 1.2 * clamp(t * 14)); }
    const t = u / 1.7; if (t < 1 && ri > sc.r0 * 1.5) soft(Math.max(1, ri * (1 - out3(t))), R * 0.09, 0.4 * (1 - t));      // and once inwards, to the heart
    if (L.kind === 2) curtains(ctx, o, g, L, (1 - 0.7 * C) * (L.t === Infinity ? 0.26 : 0.26 * ease(L.t / 3) + 0.74 * ease((L.t - 0.3) / 1) * Math.exp(-Math.max(0, L.t - 3) / 4)));
    // the ring round the moon: it opens out of the lit ring, stands still, and stays as a breath
    if (L.kind === 5) { const q = L.t === Infinity ? 1 : 1 - Math.exp(-L.t / 0.7), up = L.t === Infinity ? 0.26 : 0.26 * ease(L.t / 2) + 0.74 * ease((L.t - 0.2) / 0.9) * Math.exp(-Math.max(0, L.t - 3.4) / 4), r = mid + (R * 1.3 - mid) * q; soft(r, R * 0.2, up * (DARK(fam) ? 0.95 : 0.66) * (1 - 0.7 * C)); soft(r, R * 0.52, up * (DARK(fam) ? 0.34 : 0.22) * (1 - 0.7 * C)); }
    if (L.kind === 6) river(ctx, o, L, (1 - 0.7 * C) * (L.t === Infinity ? 0.4 : 0.4 * ease(L.t / 3) + 0.6 * ease((L.t - 0.3) / 1.1) * Math.exp(-Math.max(0, L.t - 3.6) / 4.5)));
  }
  ctx.globalCompositeOperation = 'source-in'; ctx.globalAlpha = 1;
  if (L.kind === 1) { const b = ctx.createLinearGradient(o.cx + R * 0.25, o.cy - R * 1.5, o.cx - R * 0.25, o.cy + R * 1.35); TN.sunset.forEach((c, i) => b.addColorStop(i / (TN.sunset.length - 1), c)); ctx.fillStyle = b; }
  else if (L.kind === 2) { const [x, y] = centre(g, mid), b = ctx.createRadialGradient(x, y, mid * 0.4, x, y, R * 2.05); (DARK(fam) ? [0, 0.16, 0.34, 0.5, 0.7, 1] : [0, 0.3, 0.44, 0.53, 0.7, 1]).forEach((p, i) => b.addColorStop(p, TN.aurora[i])); ctx.fillStyle = b; }
  else if (L.kind === 5) { const b = ctx.createRadialGradient(o.cx, o.cy, R * 0.3, o.cx, o.cy, R * 2.1); [0, 0.26, 0.48, 0.6, 0.76, 1].forEach((p, i) => b.addColorStop(p, TN.halo[[2, 1, 0, 2, 3, 4][i]])); ctx.fillStyle = b; }
  else if (L.kind === 6) { const b = ctx.createLinearGradient(o.cx - R * 1.3, o.cy + R * 1.2, o.cx + R * 1.3, o.cy - R * 1.2); TN.galaxy.slice(0, 5).forEach((c, i) => b.addColorStop(i / 4, c)); ctx.fillStyle = b; }
  else ctx.fillStyle = wheel(ctx, mx, my, L.rot * 1.3, L.kind === 4 ? TN.dew : P.glow, R * 2);
  ctx.fillRect(o.cx - reach * 1.1, o.cy - reach * 1.1, reach * 2.2, reach * 2.2);
  if (L.lit && L.kind === 3) bows(ctx, o, g, L, mid, (1 - 0.8 * C));
  ctx.globalCompositeOperation = 'lighter';
  const blob = (x, y, rad, al, c) => { const b = ctx.createRadialGradient(x, y, 0, x, y, rad); b.addColorStop(0, '#FFFFFF'); b.addColorStop(0.14, own[own === P.glow ? 0 : own.length - 1]); b.addColorStop(0.42, c + '5E'); b.addColorStop(0.72, c + '1C'); b.addColorStop(1, c + '00'); ctx.globalAlpha = al; ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); };
  // the two ends on their way round; where they meet a light stays, and there it bursts
  const rad = R * 0.32 + w * 0.6, foot = spot(g, mid, Math.PI);
  if (!shut) for (const at of [-a, a]) blob(...spot(g, mid, at), rad, 0.85 * clamp(L.wrap * 8), P.glow[at < 0 ? 3 : 1]);
  else if (!L.lit) {
    blob(...foot, rad * (0.62 + 0.5 * C), 0.5 + 0.45 * C, P.glow[2]);
  }
  else if (L.u < 1.6) blob(...foot, rad * (1.1 + 1.5 * out3(L.u / 1.6)) * K.grand, (1 - L.u / 1.6) ** 2, own[2]);
  // fine dust: while a finger presses it runs in to the ring; the closing throws it off again, slowing as it goes
  if (C > 0 && !o.few) for (const m of MOTES) { const q = (L.now * (0.62 + 0.3 * m.turn) + m.d * 1.67 + m.far) % 1, r = ro + R * (0.12 + 0.95 * m.far) * (1 - q) ** 1.6, [x, y] = spot(g, Math.min(r, reach * 0.95), m.a + m.turn * (1 - q)); blob(x, y, R * 0.036 * (0.6 + m.s), C * Math.min(1, q * 4) * (1 - q ** 6) * 0.75, P.glow[m.c % P.glow.length]); }
  if (L.lit && !o.few && L.t < 5.3 * K.slow) for (const m of MOTES) { const t = (L.u - m.d) / m.life; if (t <= 0 || t >= 1) continue; const r = ro + R * m.far * K.grand * out3(t) + R * 0.03, [x, y] = spot(g, Math.min(r, reach * 0.95), m.a + m.turn * t), al = Math.min(1, t * 9) * (1 - t) ** 1.1, q = R * 0.0085 * (0.6 + m.s) * (1 + (K.grand - 1) * 1.6); blob(x, y - (L.kind === 1 ? R * 0.35 * t * t : 0), q * 4.2, al * 0.8, L.kind === 3 ? BOW[m.c] : own[m.c % own.length]); }
  // the stars that stand in the river: they come up one by one and glimmer slowly, each in its own time
  if (L.kind === 6 && L.lit && !o.few) { const at = L.t === Infinity ? 99 : L.t; for (const m of MOTES) { const up = ease((at - 0.5 - m.d * 2.2) / 0.9); if (up <= 0) continue; const s = (m.a / TAU * 2 - 1) * 1.95, off = (m.turn * 1.5) * (0.5 + 0.5 * m.far), x = o.cx + R * (s * 0.77 + off * 0.64), y = o.cy - R * (s * 0.64 - off * 0.77), d = Math.hypot(x - o.cx, y - o.cy); if (d > reach * 0.95) continue; blob(x, y, R * 0.03 * (0.5 + m.s), up * (1 - C) * (0.62 + 0.2 * Math.sin(0.9 * L.now + m.a * 7)) * (at === 99 ? 0.6 : 0.6 + 0.4 * Math.exp(-Math.max(0, at - 5) / 5)), m.c % 3 ? TN.galaxy[0] : TN.galaxy[4]); } }
  // and what has burst runs together again in the heart of the tree, where the piece sets
  if (L.lit && L.set > 0 && L.set < 1.2 && !o.few) for (const m of MOTES) { const t = clamp((L.set - m.d * 0.5) / 0.72); if (t <= 0 || t >= 1) continue; const q = t * t * (3 - 2 * t), r = R * (0.3 + 0.8 * m.far) * (1 - q) ** 1.25, a = m.a + m.turn + 2.4 * q; blob(o.cx + r * Math.sin(a), o.cy - r * Math.cos(a), R * 0.05 * (0.5 + 0.7 * m.s), Math.min(1, t * 6) * (1 - q ** 7) * 0.9, L.kind === 3 ? BOW[m.c] : own[m.c % own.length]); }
  ctx.restore();
}
// the black sun: when it is darkest one point on the bark lights up, and from there a ring of fire runs round the tree both ways; outside it more rings burn, thinner and fainter, like the years to come
function corona(ctx, o, g, L, mid, w, C, cols) {
  const R = o.sc.R, far = L.t === Infinity, T = far ? 99 : L.t, before = far ? 0 : 0.8 * (1 - ease(T / 1.5)), a0 = Math.PI * 0.22, on = far ? 1 : ease((T - 2.9) / 2.1), half = Math.max(0.001, Math.PI * on), calm = far ? 0.3 : 0.3 + 0.7 * Math.exp(-Math.max(0, T - 6) / 4), al = (1 - 0.7 * C) * calm * (T < 2.6 ? 0 : 1), r0 = R * 1.085, soft = !!ctx.createConicGradient;
  const arc = (r) => { ctx.beginPath(); if (on >= 1 || soft) loop(ctx, g, r); else trace(ctx, g, r, a0 - half, a0 + half); };
  if (before > 0.01) { const [x, y] = spot(g, mid, Math.PI), b = ctx.createRadialGradient(x, y, 0, x, y, R * 0.5); b.addColorStop(0, '#FFFFFF'); b.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = before; ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, R * 0.5, 0, TAU); ctx.fill(); }      // the light that was gathered goes out
  if (on > 0 && al > 0) {
    ctx.lineCap = 'butt'; const n = o.few ? 5 : 9; for (let i = 1; i <= n; i++) { ctx.globalAlpha = al * 0.5 * (1 - (i - 0.5) / n) ** 1.6; ctx.lineWidth = R * (0.03 + 0.62 * (i / n) ** 1.8); arc(r0); ctx.stroke(); }
    ctx.globalAlpha = al; ctx.lineWidth = R * 0.026; arc(r0); ctx.stroke();
    for (let i = 1; i <= 7; i++) { const r = R * (1.085 + 0.085 * i + 0.012 * Math.sin(i * 2.7)); ctx.globalAlpha = al * 0.62 * Math.exp(-i * 0.3) * (0.7 + 0.3 * Math.sin(i * 4.1)); ctx.lineWidth = R * (0.024 - 0.0018 * i); arc(r); ctx.stroke(); }
    if (on < 1 && soft) { const e = half / TAU, f = Math.min(0.1, e), m = ctx.createConicGradient(a0 - Math.PI / 2, o.cx, o.cy); for (const [p, v] of [[0, 1], [e - f, 1], [e, 0], [1 - e, 0], [1 - e + f, 1], [1, 1]]) m.addColorStop(clamp(p), `rgba(255,255,255,${v})`); ctx.globalCompositeOperation = 'destination-in'; ctx.globalAlpha = 1; ctx.fillStyle = m; ctx.fillRect(o.cx - R * 2.5, o.cy - R * 2.5, R * 5, R * 5); }      // the fire runs out softly at both ends
  }
  const b = ctx.createRadialGradient(o.cx, o.cy, R * 0.95, o.cx, o.cy, R * 1.95); [0, 0.12, 0.34, 0.66, 1].forEach((p, i) => b.addColorStop(p, cols[i])); ctx.globalCompositeOperation = 'source-in'; ctx.globalAlpha = 1; ctx.fillStyle = b; ctx.fillRect(o.cx - R * 2.5, o.cy - R * 2.5, R * 5, R * 5);
  // the last of the sun, like the stone of a ring: it swells slowly and stays as a spark
  const glow = (1 - 0.7 * C) * (far ? 0.42 : ease((T - 2.3) / 1.5) * (0.42 + 0.58 * Math.exp(-Math.max(0, T - 5.6) / 4))); if (glow <= 0.01) return; ctx.globalCompositeOperation = 'lighter'; const [x, y] = spot(g, r0, a0), q = R * (0.3 + 0.28 * glow), s = ctx.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, '#FFFFFF'); s.addColorStop(0.1, '#FFFDF4'); s.addColorStop(0.3, 'rgba(255,226,168,.42)'); s.addColorStop(1, 'rgba(255,200,140,0)'); ctx.globalAlpha = glow; ctx.fillStyle = s; ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.fill();
  for (const [turn, far] of [[a0, 0.78], [a0 + Math.PI / 2, 0.5]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn - Math.PI / 2); ctx.scale(1, 0.022); const f = ctx.createRadialGradient(0, 0, 0, 0, 0, R * far); f.addColorStop(0, 'rgba(255,255,255,.95)'); f.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = glow * 0.8; ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, R * far, 0, TAU); ctx.fill(); ctx.restore(); }
}
// the northern light: a hanging cloth of rays that stands on the bark, tallest above the tree, and folds slowly
function curtains(ctx, o, g, L, al) {
  if (al <= 0.01) return; const R = o.sc.R, n = o.few ? 90 : 180, T = L.t === Infinity ? 40 : L.t, [x, y] = centre(g, R * 0.95), rise = L.t === Infinity ? 1 : 0.55 + 0.45 * ease(L.t / 2.2), r0 = R * 0.74, r1 = R * (1.1 + 1.25 * rise), b = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [p, v] of [[0, 0], [0.06, 0.08], [0.13, 0.42], [0.2, 0.9], [0.27, 1], [0.4, 0.66], [0.62, 0.28], [0.82, 0.08], [1, 0]]) b.addColorStop(p, `rgba(255,255,255,${v})`); ctx.fillStyle = b;
  for (let i = 0; i < n; i++) { const th = (i + 0.5) / n * TAU, s = TAU / n * 0.5, f = 3 * th + 0.9 * Math.sin(2 * th + 0.22 * T), v = (0.5 + 0.5 * Math.sin(f + 0.35 * T + 1)) ** 1.5 * (0.72 + 0.28 * Math.sin(3 * f - 0.5 * T + 4)) * (0.86 + 0.14 * Math.sin(23 * th + 0.8 * T)) * 1.15 * (0.2 + 0.8 * clamp(0.45 + 0.8 * Math.cos(th))); if (v < 0.01) continue; ctx.globalAlpha = Math.min(1, al * v); ctx.beginPath(); ctx.moveTo(x + r0 * Math.sin(th - s), y - r0 * Math.cos(th - s)); ctx.arc(x, y, r1, th - s - Math.PI / 2, th + s - Math.PI / 2); ctx.lineTo(x + r0 * Math.sin(th + s), y - r0 * Math.cos(th + s)); ctx.fill(); }
}
// a river of light that runs across the whole tree, from low on the left to high on the right, thicker and thinner along its way
function river(ctx, o, L, al) {
  if (al <= 0.01) return; const R = o.sc.R, run = L.t === Infinity ? 1 : 0.35 + 0.65 * ease(L.t / 1.6); ctx.save(); ctx.translate(o.cx, o.cy); ctx.rotate(-0.69);
  for (let i = 0; i < 15; i++) { const s = (i / 14 * 2 - 1) * run, w = 0.3 + 0.12 * Math.sin(i * 1.9) + 0.06 * Math.sin(i * 4.3), y = 0.09 * Math.sin(i * 1.3 + 0.6), b = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); b.addColorStop(0, 'rgba(255,255,255,.62)'); b.addColorStop(0.4, 'rgba(255,255,255,.34)'); b.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); ctx.translate(s * R * 1.78, y * R); ctx.scale(R * 0.42, R * w); ctx.globalAlpha = al * (1 - s * s * 0.72); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
// two bows: they swell out of the ring, stand high, and come down to rest just over the bark. Like bows in the sky they have no lower half.
function bows(ctx, o, g, L, mid, al) {
  const R = o.sc.R, T = L.t, far = T === Infinity, out = far ? 1 : 1 - Math.exp(-T / 0.55), down = far ? 1 : ease((T - 3.2) / 5), shine = far ? 0.42 : 0.42 + 0.53 * ease(T / 0.5) * (1 - down);
  for (const [hi, lo, wide, a, turn] of [[1.36, 1.1, 0.2, 1, false], [1.86, 1.37, 0.17, 0.5, true]]) {
    const r = mid + (R * (hi + (lo - hi) * down) - mid) * out, W = R * wide * (0.35 + 0.65 * out), n = BOW.length, [cx, cy] = centre(g, Math.min(r, R)); ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt'; ctx.lineWidth = W / n * 2.1;
    BOW.forEach((c, i) => { const q = r + W * (0.5 - (turn ? n - 1 - i : i) / (n - 1)), b = ctx.createLinearGradient(0, cy - q, 0, cy + q * 0.42); b.addColorStop(0, c); b.addColorStop(0.55, c + 'C0'); b.addColorStop(1, c + '00'); ctx.globalAlpha = al * a * shine * (i === 0 || i === n - 1 ? 0.35 : 0.62); ctx.strokeStyle = b; ctx.beginPath(); ctx.arc(cx, cy, q, Math.PI * 0.86, Math.PI * 2.14); ctx.stroke(); });
  }
}

// ---------- who was called: the answers of the week stand as grains in the bark, and from each answer that called the name a ray runs in to its ring, as the rays do in real wood.
// said: { n: how many answers called the name, of: how many there were, mine: 0..1 how far one's own ray has come }. Where a ray stands says nothing; how many there are is the count
const dice = (j, k) => { const x = Math.sin(j * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rayAt = (n, j) => { const few = n < 8 ? 0.9 : 0.34, left = j % 2, all = left ? n >> 1 : (n + 1) >> 1, q = ((j >> 1) + 0.5 + (n < 8 ? 0 : (dice(j, 1) - 0.5) * 0.62)) / all, a = few + (Math.PI - few - 0.4) * q; return left ? -a : a; };
const grains = (ctx, g, fam, of, rb) => { const d = Math.max(0.5, g.R * 0.0046), step = g.R * 0.021; ctx.save(); ctx.globalAlpha *= DARK(fam) ? 0.4 : 0.34; ctx.fillStyle = fam.fg; ctx.beginPath(); for (let j = 0; j < of; j++) { const [x, y] = spot(g, rb - (j % 3) * step, TAU * j / of); ctx.moveTo(x + d, y); ctx.arc(x, y, d, 0, TAU); } ctx.fill(); ctx.restore(); };
let laid = null;      // the many rays of the last tree, laid down once
// a ray is wide at the bark and thins out on its way in; of many, no two are as wide or go as deep as each other
function rays(ctx, g, fam, ro, said, front, al, rb) {
  const u = g.R / 170, many = said.n >= 8, warm = (x) => `rgba(255,250,232,${x})`;
  const ray = (a, from, p, w, deep, mine, al) => {
    if (p <= 0) return; const A = spot(g, from, a), E = spot(g, ro - 1, a), d = Math.min(p, deep), B = [A[0] + (E[0] - A[0]) * d, A[1] + (E[1] - A[1]) * d], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l;
    const wedge = (w0, w1, c0, c1, c2) => { const f = ctx.createLinearGradient(A[0], A[1], B[0], B[1]); f.addColorStop(0, warm(c0)); f.addColorStop(0.55, warm(c1)); f.addColorStop(1, warm(c2)); ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(A[0] + nx * w0, A[1] + ny * w0); ctx.lineTo(B[0] + nx * w1, B[1] + ny * w1); ctx.lineTo(B[0] - nx * w1, B[1] - ny * w1); ctx.lineTo(A[0] - nx * w0, A[1] - ny * w0); ctx.closePath(); ctx.fill(); };
    const end = mine || !many ? 1 : 0.1; ctx.globalAlpha = al; wedge(w * 2.6, w * 1.5, 0.24, 0.13, 0.05 + 0.16 * (end === 1)); wedge(w * 0.72, w * (mine ? 0.55 : 0.26), 0.95, mine ? 0.95 : 0.6, mine ? 1 : end * 0.85);
    const R = (mine ? 17 : 5.5 + w * 1.6) * u, q = ctx.createRadialGradient(A[0], A[1], 0, A[0], A[1], R); q.addColorStop(0, warm(1)); q.addColorStop(mine ? 0.16 : 0.26, warm(0.55)); q.addColorStop(1, warm(0)); ctx.fillStyle = q; ctx.beginPath(); ctx.arc(A[0], A[1], R, 0, TAU); ctx.fill();
  };
  const others = (al) => { for (let j = 0; j < said.n; j++) { const a = rayAt(said.n, j); ray(a, rb - g.R * 0.021 * (j % 3), clamp((front - Math.abs(a)) / 0.45), (many ? 0.75 + 0.85 * dice(j, 2) : 1.5) * u, many ? 0.74 + 0.26 * dice(j, 3) : 1, false, al); } };
  // once all of them are in they stand still: many are laid down once, and only one's own still moves
  const cv = ctx.canvas; ctx.save(); if (many && front === 9 && cv && cv.width && ctx.getTransform && typeof document !== 'undefined') {
    const m = ctx.getTransform(), key = [cv.width, cv.height, m.a, m.e, m.f, ro, rb, fam.key, said.n, JSON.stringify(g)].join(); if (!laid || laid.key !== key) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.setTransform(m); const to = ctx; ctx = x; others(1); ctx = to; laid = { key, c }; }
    ctx.globalAlpha = al; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(laid.c, 0, 0); ctx.setTransform(m);
  } else others(al); ray(Math.PI, rb + g.R * 0.037, clamp(said.mine || 0), 3.2 * u, 1, true, al); ctx.restore();
}
// ---------- the tree
// o: { cx, cy, id, fam, sc (scaleOf), rings (specOf), wrap: 0..1 how far the light has gone round the ring of the midnight (1 = closed),
//      ghost: that ring is still waiting (dotted), evLabel: what a ring that closed round the tree says, fanA: how far fans' rings have taken
//      the light, fonts: { gothic }, labels: bool, layer: 'base' (all but the ring of the midnight, without fans' rings and without names) |
//      'names' (those, and the star's own ring: they lie over the light) | 'ev' (the midnight's ring and its light) | nothing = all in that order; L: lightOf(...); alone: nothing but the tree is on this canvas; aura: (ctx) => lays the soft light down; said: whose answers called the name (see above) }
// cut: the years are there in the wood, and nothing flat is laid over them
// What the tree is cut from. Set by the page once the telephone has shown that it can draw it (plate.js); until then, and wherever it cannot, the flat tones below stand in for it
let wood = null; export const setWood = (f) => { wood = f; };
export function drawTree(ctx, o) {
  const { fam, sc } = o, F = o.fonts || { gothic: 'sans-serif' }, wrap = o.wrap || 0, g = { ...shapeOf(o.id), cx: o.cx, cy: o.cy, R: sc.R }, base = !o.layer || o.layer === 'base', named = !o.layer || o.layer === 'names' || o.over, evt = !o.layer || o.layer === 'ev', L = o.L, P = LIGHTS[fam.key];
  ctx.save(); ctx.lineJoin = 'round';
  const H2 = sc.R * REACH, px = 2 * H2 * ((wood && ctx.getTransform && ctx.getTransform()) || { a: 1 }).a, slab = base && wood ? wood(o, px, null) : null, cut = base ? !!slab : !!(wood && wood(o, px, 'here')); if (slab) ctx.drawImage(slab, o.cx - H2, o.cy - H2, H2 * 2, H2 * 2);
  if (base && !slab) {
    // the bark, then the heartwood by decades in two near tones, then a tone of the one family for each year, by its place in the ten-year round
    ring(ctx, g, sc.R * 0.99, sc.R * 1.04, fam.tones[0]);
    if (sc.from > sc.Y0) {
      const d0 = Math.floor(sc.Y0 / 10) * 10;
      for (let d = Math.floor((sc.from - 1) / 10) * 10; d >= d0; d -= 10) { const ro = sc.inner(Math.min(sc.from, d + 10)), ri = sc.inner(Math.max(sc.Y0, d)); if (ro - ri > 0.2) ring(ctx, g, ri, ro, fam.tones[(d / 10) % 2 ? 1 : 0]); }
    }
    ring(ctx, g, 0, sc.r0, fam.tones[0]);
    for (let y = sc.from; y <= sc.Y1; y++) ring(ctx, g, sc.inner(y), sc.outer(y) + 0.3, toneOf(fam, y));
  }
  const onPearl = DARK(fam) ? fam.hiText : fam.fg;      // type on the lit ring is dark on every field
  const open = 1 + g.ey;      // at twelve o'clock a ring is this much wider than its share
  const geo = (y) => { const ri = sc.inner(y) + 0.5, ro = sc.outer(y) - 0.5, w = (ro - ri) * open, size = Math.min(sc.R * 0.118, Math.max(10.5, w * 0.62)); return { ri, ro, w, size, r: (ri + ro) / 2 - size * 0.04, show: o.labels !== false && w >= 12 }; };
  // the names on a ring, upright at twelve o'clock. A fan who shares the ring stands beside them on a short band of their own: an outline
  // while waiting, light once the midnight has passed
  const words = (k, q, color, label = k.label, under = null) => {
    if (!q.show || !label) return;
    if (cut && color === fam.fg && o.few) arcText(ctx, label, g, q.r - 1.2, 0, `900 ${q.size}px ${F.gothic}`, DARK(fam) ? 'rgba(4,8,36,.7)' : 'rgba(255,250,238,.8)', q.size * 0.02);      // a soft shadow is dear to draw: a slow telephone gets a hard one
    else if (cut && color === fam.fg) { ctx.save(); ctx.shadowColor = DARK(fam) ? 'rgba(4,8,36,.78)' : 'rgba(255,250,238,.9)'; ctx.shadowBlur = q.size * 0.55 * px / (2 * H2); arcText(ctx, label, g, q.r, 0, `900 ${q.size}px ${F.gothic}`, color, q.size * 0.02); ctx.restore(); }
    const used = arcText(ctx, label, g, q.r, 0, `900 ${q.size}px ${F.gothic}`, color, q.size * 0.02), sub = k.subs && k.subs.join(' · ');
    if (!sub) return;
    const s2 = Math.max(10, q.size * 0.84), pad = s2 * 0.6, gap = q.size * 0.55; ctx.font = `900 ${s2}px ${F.gothic}`; const w2 = ctx.measureText(sub).width; if ((used + w2 + (gap + pad) * 2) / q.r > 5.6) return;
    const at = (used / 2 + gap + pad + w2 / 2) / q.r, mid = (q.ri + q.ro) / 2, h = Math.min((q.ro - q.ri) * 0.9, s2 * 1.45), half = w2 / 2 / mid; let c2 = color;
    if (under) {
      const piece = (lw, col, al) => { ctx.save(); ctx.globalAlpha *= al; ctx.fillStyle = col; band(ctx, g, mid - lw / 2, mid + lw / 2, at - half, at + half); ctx.restore(); };
      const a = o.fanA || 0; piece(h, fam.fg, 1); if (a < 1) piece(h - 2.4, under, 1 - a * 0.999); if (a > 0) piece(h, fam.hi, a); c2 = a > 0.5 ? fam.hiText : fam.fg;
    }
    arcText(ctx, sub, g, mid - s2 * 0.04, at, `900 ${s2}px ${F.gothic}`, c2, 0);
  };
  const dots = (r) => { ctx.save(); ctx.setLineDash([0.1, 6.3]); ctx.lineCap = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = fam.fg; ctx.globalAlpha *= 0.76; line(ctx, g, r); ctx.restore(); };
  const light = (k, q, a, label, body = true, said = true, fill = fam.hi) => { ctx.save(); ctx.globalAlpha = a; if (body) ring(ctx, g, q.ri, q.ro, fill); if (said) words(k, q, fam.hiText, label); ctx.restore(); };
  // mother-of-pearl: the colours go round the heart of the tree, with a thin bright edge where the light falls
  const pearl = (q) => { const [mx, my] = centre(g, (q.ri + q.ro) / 2); return L ? wheel(ctx, mx, my, L.rot, KIND[L.kind].ring || P.pearl || ((q.ri + q.ro) / 2 < sc.R * 0.3 ? SHELL : PEARL), sc.R) : fam.hi; }, edge = (q, a0, a1) => { if (!L) return; ctx.save(); ctx.globalAlpha *= 0.75; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1, (q.ro - q.ri) * 0.05); ctx.beginPath(); const r = q.ro - (q.ro - q.ri) * 0.09; if (a1 - a0 >= TAU) loop(ctx, g, r); else trace(ctx, g, r, a0, a1); ctx.stroke(); ctx.restore(); };
  // and it is round, like a tube of glass: dark where it turns away at both sides, clear along the top
  const tube = (q, a0, a1) => { if (!cut || !L) return; const w = q.ro - q.ri, full = a1 - a0 >= TAU, go = (r, lw, c, al) => { ctx.save(); ctx.globalAlpha *= al; ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); if (full) loop(ctx, g, r); else trace(ctx, g, r, a0, a1); ctx.stroke(); ctx.restore(); }; const d = DARK(fam) ? '#3A2C86' : '#9A6A4A';
    go(q.ri + w * 0.05, w * 0.10, d, 0.34); if (o.few) { go(q.ri + w * 0.72, w * 0.12, '#FFFFFF', 0.5); return; } go(q.ri + w * 0.13, w * 0.12, d, 0.14); go(q.ro - w * 0.04, w * 0.08, d, 0.22); go(q.ri + w * 0.70, w * 0.20, '#FFFFFF', 0.30); go(q.ri + w * 0.72, w * 0.07, '#FFFFFF', 0.55); };
  // how a ring stands when nothing is happening on it: a member's ring is a lighter band with the name, a fan's an outline, the star's is light
  const rest = (k, q, body = true, said = true) => {
    if (k.st === 'stand') { if (body && !cut) ring(ctx, g, q.ri, q.ro, fam.tones[4]); if (said) words(k, q, fam.fg, k.label, fam.tones[4]); }
    // on the tree of one day every star's ring is lit, but as clear glass over the silk: solid bands one inside the other would hide the wood
    else if (k.day && cut) { if (said) { const a = k.a || 0; ctx.save(); ctx.globalAlpha *= 0.08 + 0.12 * a; ring(ctx, g, q.ri, q.ro, fam.hi); ctx.restore(); ctx.save(); ctx.globalAlpha *= 0.34 + 0.3 * a; ctx.lineWidth = 1.2; ctx.strokeStyle = fam.fg; line(ctx, g, q.ri); line(ctx, g, q.ro); ctx.restore(); words(k, q, fam.fg, k.label, fam.tones[4]); } }
    else if (k.st === 'fan') { const a = k.a == null ? 0 : k.a; if (a < 1) { ctx.save(); ctx.globalAlpha *= 1 - a; ctx.lineWidth = 1.3; ctx.strokeStyle = fam.fg; if (said) { line(ctx, g, q.ri); line(ctx, g, q.ro); words(k, q, fam.fg); } ctx.restore(); } if (a > 0 && said) light(k, q, a, k.label); }
    else if (k.st === 'lit' && said) light(k, q, 1, k.label);
  };
  const each = (fn) => { for (const k of o.rings) if (k.y >= sc.from && k.y <= sc.Y1) fn(k, geo(k.y)); };
  // where the grains stand and how far the rays run: from the bark to the ring of the midnight. Where that ring is itself the bark (the ring that closes round a tree), from just inside it to the one whose day it is, or to the heart
  const evk = o.said && o.rings.find((k) => k.ev && k.y >= sc.from && k.y <= sc.Y1), evq = evk && geo(evk.y), bark = evq && evq.ro > sc.R * 0.9 ? evq.ri - sc.R * 0.035 : sc.R * 0.975, own = evq && evq.ro > sc.R * 0.9 && o.rings.find((k) => !k.ev && k.st !== 'fan' && k.st !== 'stand'), goal = evq && (evq.ro <= sc.R * 0.9 ? evq.ro : own ? geo(own.y).ro : sc.r0);
  if (base) each((k, q) => { if (!k.ev) rest(k, q, true, false); }); if (base && o.said && o.said.of) grains(ctx, g, fam, o.said.of, bark);
  // the rest of the tree is turned down, and the light lies over it
  // the wood itself takes the light of the ring: the ridges beside it catch it, and the silk turns to its colours
  const evr = evt && L && wood && o.rings.find((x) => x.ev && x.y >= sc.from && x.y <= sc.Y1), burn = evr ? wood(o, px, { lit: 1, dim: 0.66, ring: sc.mid(evr.y) / sc.R, cols: L.lit ? (KIND[L.kind].silk || P.silk || NACRE) : P.silk || NACRE, kind: L.lit ? L.kind : 0 }) : null;
  if (burn) { ctx.save(); ctx.globalAlpha = L.wrap >= 1 ? 1 : Math.max(L.shade, L.wrap > 0 ? 1 : 0); ctx.drawImage(burn, o.cx - H2, o.cy - H2, H2 * 2, H2 * 2); ctx.restore(); }
  if (evt && L && (L.halo > 0 || L.shade > 0)) {
    ctx.save(); if (o.alone) ctx.globalCompositeOperation = 'source-atop'; else { ctx.beginPath(); loop(ctx, g, sc.R * 1.04); ctx.clip(); } ctx.globalAlpha = (wrap >= 1 ? P.rest + (1 - P.rest) * L.shade : L.shade) * (burn ? 0.16 + (L.lit || L.charge ? 0.5 * L.charge : 0) : 1); ctx.fillStyle = P.shade; ctx.fillRect(o.cx - sc.R * 1.2, o.cy - sc.R * 1.2, sc.R * 2.4, sc.R * 2.4); if (L.dark > 0) { ctx.globalAlpha = 0.8 * L.dark; ctx.fillStyle = DUSK; ctx.fillRect(o.cx - sc.R * 1.2, o.cy - sc.R * 1.2, sc.R * 2.4, sc.R * 2.4); } ctx.globalAlpha = 1;
    // where a wave passes, the fine lines between the years catch it; they lie under the colours and take them on
    const k = o.rings.find((x) => x.ev);
    if (k && !o.few && L.lit && L.u < RUN) { const mid = sc.mid(k.y); ctx.save(); ctx.strokeStyle = '#FFFFFF'; const lots = Array.from({ length: 7 }, () => []); for (const [d, s] of KIND[L.kind].waves) { const t = (L.u - d) / RUN; if (t <= 0 || t >= 1) continue; const at = mid + (sc.R * AURA * 0.9 - mid) * go(t), W = sc.R * 0.13; for (let y = Math.max(sc.from, k.y + 1); y <= sc.Y1 + 1; y++) { const r = y > sc.Y1 ? sc.R * 1.015 : sc.inner(y), al = s * (1 - t) * Math.exp(-(((r - at) / W) ** 2)) * 0.8; if (al >= 0.06) lots[Math.min(6, Math.floor(al * 7))].push(r); } }
      ctx.lineWidth = Math.max(1, sc.R * 0.0075); lots.forEach((rs, i) => { if (!rs.length) return; ctx.globalAlpha = (i + 0.5) / 7; ctx.beginPath(); for (const r of rs) loop(ctx, g, r); ctx.stroke(); }); ctx.restore(); }
    if (o.aura && L.halo > 0) { if (burn) ctx.globalAlpha = DARK(fam) ? 0.62 : 0.7; o.aura(ctx); } ctx.restore();
  }
  if (evt && L && L.cross) cross(ctx, g, o, L.cross);
  if (named) each((k, q) => { if (!k.ev) rest(k, q, false, true); });
  if (evt) for (const k of o.rings) {
    if (k.y < sc.from || k.y > sc.Y1 || !k.ev) continue; const q = geo(k.y);
    // the ring of the midnight: waiting (dotted), the light on its way round from twelve o'clock both ways, or closed
    const label = k.label || o.evLabel; if (o.said && wrap > 0) rays(ctx, g, fam, goal, o.said, wrap >= 1 ? 9 : roundOf(wrap) * Math.PI, 1 - (L ? L.dark : 0), bark);
    if (wrap >= 1) { light(k, q, 1, label, true, false, pearl(q)); tube(q, 0, TAU); edge(q, 0, TAU); if (L && L.ember > 0) { ctx.save(); ctx.globalAlpha = 0.9 * L.ember; ring(ctx, g, q.ri - 1, q.ro + 1, DUSK); ctx.restore(); } words(k, q, L ? onPearl : fam.hiText, label); continue; }
    if (k.st === 'fan' && o.ghost) words(k, q, fam.fg); else if (k.st === 'fan' && wrap > 0) { ctx.save(); ctx.globalAlpha = 1 - clamp(wrap * 1.6); rest(k, q); ctx.restore(); } else rest(k, q);
    if (wrap > 0) {
      const a = Math.max(0.004, roundOf(wrap) * Math.PI);
      ctx.save(); ctx.fillStyle = pearl(q); band(ctx, g, q.ri, q.ro, -a, a); tube(q, -a, a); edge(q, -a, a);
      if (k.label) { ctx.beginPath(); trace(ctx, g, q.ro + 1, -a, a); trace(ctx, g, Math.max(0, q.ri - 1), a, -a, true); ctx.closePath(); ctx.clip(); words(k, q, L ? onPearl : fam.hiText); }      // where the light has passed, the names turn dark
      ctx.restore();
    } else if (o.ghost) { if (k.label) { dots(q.ri); dots(q.ro); } else dots((q.ri + q.ro) / 2); }
  }
  ctx.restore();
}

// ---------- the picture a fan keeps: 1080 x 1350
// c: { fam, fonts, name, en, date, zone, tree: { id, scale, rings, evLabel }, lines: { brand, kicker, fanLine, ai, source, note, stamp } }
// c.aura { kind, text, img }: the piece this fan drew, what the seal on the picture says of it, and its own picture once that has come
// c.canvas(w, h) gives an empty canvas: with it the light of the closing stays in the picture, just after it has burst
export function drawCard(ctx, c) {
  const at = {}; layCard(ctx, c, at); if (!c.canvas) return;
  const ext = at.sc.R * AURA, G = 720, a = c.canvas(G, G), x = a.getContext('2d'), kind = c.aura ? c.aura.kind : 0, L = lightOf({ wrap: 1, t: [1.1, 1.15, 1.7, 1.35, 1.1, 1.6, 1.9, 7.5][kind], kind }); x.setTransform(G / (2 * ext), 0, 0, G / (2 * ext), 0, 0);
  drawAura(x, { cx: ext, cy: ext, id: c.tree.id, fam: c.fam, sc: at.sc, rings: c.tree.rings, L }); layCard(ctx, c, { L, horizon: at.horizon, lay: (q, al = 1) => { q.save(); q.globalAlpha *= al; q.drawImage(a, at.cx - ext, at.cy - ext, ext * 2, ext * 2); q.restore(); } });
}
function layCard(ctx, c, at) {
  const W = 1080, H = 1350, fam = c.fam, F = c.fonts, m = 72;
  ctx.fillStyle = fam.field; ctx.fillRect(0, 0, W, H); if (at.lay) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, at.horizon); ctx.clip(); at.lay(ctx, 0.85); if (!c.word) { const f = ctx.createLinearGradient(0, at.horizon - 130, 0, at.horizon); f.addColorStop(0, fam.field + '00'); f.addColorStop(1, fam.field); ctx.fillStyle = f; ctx.fillRect(0, at.horizon - 130, W, 131); } ctx.restore(); }      // the light ends where the small print begins
  roomy(ctx, fam, W, H, H * 0.62);
  ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fam.fg;
  ctx.font = `900 34px ${F.gothic}`; ctx.textAlign = 'left'; ctx.fillText(c.lines.brand, m, 104);
  const bw = ctx.measureText(c.lines.brand).width; ctx.font = `900 32px ${F.serif}`; ctx.fillText('同甲', m + bw + 14, 103); if (c.lines.at) { ctx.font = `700 22px ${F.gothic}`; ctx.fillStyle = fam.dim; ctx.fillText(c.lines.at, m, 138); ctx.fillStyle = fam.fg; }      // where the picture comes from, for whoever gets only the picture
 
  ctx.textAlign = 'right'; ctx.font = `700 28px ${F.gothic}`; ctx.fillStyle = fam.dim; ctx.fillText(c.date, W - m, 92); ctx.font = `700 26px ${F.gothic}`; ctx.fillText(c.zone, W - m, 128);
  if (c.word) { wordCard(ctx, c, { W, H, m, fam, F }, at); return; }
  // the name, as large as the width allows
  ctx.textAlign = 'left'; ctx.fillStyle = fam.fg;
  const ns = fit(ctx, c.name, F.gothic, 900, W - 2 * m, 176, 64), nameTop = c.lines.stamp ? 40 : 0; ctx.font = `900 ${ns}px ${F.gothic}`; ctx.fillText(c.name, m - ns * 0.04, 168 + nameTop + ns * 0.8);
  let y = 168 + nameTop + ns * 0.8 + 50;
  if (c.en) { ctx.font = `700 30px ${F.gothic}`; ctx.fillStyle = fam.dim; ctx.fillText(c.en, m, y); y += 10; }
  ctx.fillStyle = fam.fg; const st = c.aura ? 176 : 0, sw = c.aura ? seal(ctx, W - m - st, y + 56, c.aura, F, 32, 0) + st : 0, ks = fit(ctx, c.lines.kicker, F.gothic, 900, W - 2 * m - (sw ? sw + 24 : 0), 50, 30); ctx.font = `900 ${ks}px ${F.gothic}`; y += 56; ctx.fillText(c.lines.kicker, m, y); if (sw) { seal(ctx, W - m - st, y, c.aura, F, 32); stone(ctx, W - m - 84, y - 22, 236, c.aura); }
  // under the tree: the fan's line, what AI said, the sources
  const foot = H - 64, lines = [c.lines.fanLine, c.lines.ai].filter(Boolean), top = y + 44, bottom = foot - 86 - lines.length * 46 - (lines.length ? 26 : 0);
  const half = Math.min((bottom - top) / 2, (W - 2 * m) / 2), cx = W / 2, cy = top + half, sc = scaleOf({ ...c.tree.scale, R: half / REACH });
  Object.assign(at, { cx, cy, sc, horizon: bottom + 26 }); drawTree(ctx, { cx, cy, id: c.tree.id, fam, sc, rings: c.tree.rings, wrap: 1, fanA: 1, evLabel: c.tree.evLabel, said: c.tree.said, fonts: { gothic: F.gothic }, labels: true, L: at.L, aura: at.lay });
  let by = bottom + 26 + 40; ctx.textAlign = 'left';
  if (c.lines.fanLine) { ctx.fillStyle = fam.fg; const fs = fit(ctx, c.lines.fanLine, F.gothic, 900, W - 2 * m, 36, 22); ctx.font = `900 ${fs}px ${F.gothic}`; ctx.fillText(c.lines.fanLine, m, by); by += 46; }
  if (c.lines.ai) { ctx.fillStyle = fam.fg; const as = fit(ctx, c.lines.ai, F.gothic, 700, W - 2 * m, 28, 18); ctx.font = `700 ${as}px ${F.gothic}`; ctx.fillText(c.lines.ai, m, by); }
  footOf(ctx, c, { W, H, m, fam, F });
}
// Where a finger may go, and that it must stay there: a fingertip comes down on the meeting point, a line fills round it while it rests, and a ring opens when it lifts
export function drawCall(ctx, { id, cx, cy, fam, sc, rings, L }) {
  const k = rings.find((r) => r.ev); if (!k || !(L.calls > 0)) return;
  const g = { ...shapeOf(id), cx, cy, R: sc.R }, mid = (sc.inner(k.y) + sc.outer(k.y)) / 2, [x, y0] = spot(g, mid, Math.PI), t = (L.now / 3.1 % 1) * 3.1, f = Math.max(13, sc.R * 0.095), dark = DARK(fam), y = Math.min(y0 + (mid < sc.R * 0.3 ? f * 1.9 : 0), cy + sc.R * 0.86), down = ease(t / 0.32), held = clamp((t - 0.34) / 1.3), up = clamp((t - 1.72) / 0.95), tau = Math.PI * 2;
  ctx.save(); ctx.lineCap = 'round'; const s = ctx.createRadialGradient(x, y, f * 0.6, x, y, f * 2.9), c = dark ? '9,13,52' : '255,250,236'; s.addColorStop(0, `rgba(${c},.78)`); s.addColorStop(0.5, `rgba(${c},.5)`); s.addColorStop(1, `rgba(${c},0)`);      // a quiet place behind it, or a white fingertip is lost on a ring of pearl
  ctx.globalAlpha = L.calls * down * (1 - ease(up * 1.3)); ctx.fillStyle = s; ctx.beginPath(); ctx.arc(x, y, f * 2.9, 0, tau); ctx.fill(); ctx.strokeStyle = ctx.fillStyle = dark ? '#FFFFFF' : fam.fg;
  ctx.globalAlpha = L.calls * (dark ? 0.94 : 0.66) * down * (1 - ease(up * 1.6)); ctx.beginPath(); ctx.arc(x, y, f * (1.45 - 0.45 * down + 0.3 * up), 0, tau); ctx.fill();
  if (t > 0.34) { ctx.lineWidth = f * 0.2; ctx.globalAlpha = L.calls * 0.24 * clamp((t - 0.34) / 0.2) * (1 - up); ctx.beginPath(); ctx.arc(x, y, f * 1.62, 0, tau); ctx.stroke(); ctx.globalAlpha = L.calls * (1 - up) ** 1.4; ctx.beginPath(); ctx.arc(x, y, f * (1.62 + Math.min(2.1, Math.max(0.2, (cy + sc.R * 1.075 - y) / f - 1.75)) * out3(up)), -Math.PI / 2, -Math.PI / 2 + tau * held); ctx.stroke(); }
  ctx.restore();
}
// From the second draw on: the light goes from the lit ring towards the bark and crosses one line for every step in how rare the piece is (x: how many it has crossed so far, n: how many it will).
// Where the lit ring is itself the bark it goes inwards, to the heart. The last line it reaches already has the colour of what comes.
function cross(ctx, g, o, { at, n, kind }) {
  const sc = o.sc, R = sc.R, k = o.rings.find((r) => r.ev); if (!k) return; const ri = sc.inner(k.y), ro = sc.outer(k.y), inward = ro > R * 0.8, r0 = inward ? ri : ro, own = inward && o.rings.find((r) => !r.ev && r.st !== 'fan' && r.st !== 'stand'), r1 = own ? sc.outer(own.y) + R * 0.03 : inward ? sc.r0 + R * 0.05 : R * 0.985, pale = !DARK(o.fam), night = o.fam.key === 'ink';  // on a black ground the same light would blink
  ctx.save(); ctx.lineJoin = 'round'; if (o.alone) ctx.globalCompositeOperation = 'source-atop';
  for (let i = 1; i <= n; i++) { const age = at - (i - 1); if (age < 0) break; const last = i === n, r = r0 + (r1 - r0) * (i / 7) ** 0.92, al = Math.min(1, age * 4) * (last ? 1 : Math.exp(-age * 0.42)), c = last && kind !== 7 ? (KIND[kind].silk || NACRE)[1] : '#FFFFFF'; ctx.strokeStyle = c; ctx.beginPath(); loop(ctx, g, r); if (!o.few) for (const [w, v] of night ? [[0.085, 0.22], [0.04, 0.3]] : last ? [[0.19, 0.16], [0.11, 0.28], [0.055, 0.5]] : [[0.13, 0.13], [0.06, 0.32]]) { ctx.globalAlpha = al * v; ctx.lineWidth = R * w; ctx.stroke(); } ctx.strokeStyle = last && !night ? '#FFFFFF' : c; ctx.globalAlpha = al; ctx.lineWidth = R * (night ? 0.013 : last ? 0.022 : pale ? 0.019 : 0.014); ctx.stroke(); }
  ctx.restore();
}
// how much of the tree lies free of names: [the lowest place where something is written near the middle, the foot of the tree]. There the piece shows itself, so that it never covers whose birthday it is
export function freeOf({ id, cx, cy, sc, rings }, wide = 0.27) {
  const g = { ...shapeOf(id), cx, cy, R: sc.R }, units = (s) => Array.from(s || '').reduce((a, c) => a + (/[\u1100-\uD7A3\u3040-\u30ff\u4e00-\u9fff]/.test(c) ? 1 : 0.6), 0); let low = cy - sc.R * 0.5;
  for (const k of rings) { if (!k.label || k.y < sc.from || k.y > sc.Y1) continue; const ri = sc.inner(k.y), ro = sc.outer(k.y), w = (ro - ri) * (1 + g.ey), size = Math.min(sc.R * 0.118, Math.max(10.5, w * 0.62)); if (w < 12) continue; const r = (ri + ro) / 2, half = Math.min(1.5, units(k.label) * size / 2 / r); for (let i = 0; i <= 8; i++) { const [x, y] = spot(g, Math.max(0, r - size * 0.5), half * i / 8); if (Math.abs(x - cx) < sc.R * 2 * wide) low = Math.max(low, y); } }
  return [low, cy + sc.R];
}
// how wide the piece is shown and where its middle stands on a tree w wide: [wide, mid]
export function showAt({ id, w, sc, rings }) { const [low, foot] = freeOf({ id, cx: w / 2, cy: w / 2, sc, rings }), wide = Math.round(Math.max(w * 0.36, Math.min(w * 0.56, (foot - low) * 1.14))); return [wide, Math.round(Math.max(w * 0.55, low + w * 0.02 + wide * 0.43))]; }
// where a finger has pressed, at the foot of the lit ring: there the piece is set in the end, like a stone in a ring. On a ring that runs near the bark it keeps inside the picture
export function footAt({ id, cx, cy, sc, rings }) { const k = rings.find((r) => r.ev); if (!k) return [cx, cy]; const [x, y] = spot({ ...shapeOf(id), cx, cy, R: sc.R }, (sc.inner(k.y) + sc.outer(k.y)) / 2, Math.PI); return [x, Math.min(y, cy + sc.R * 0.8)]; }
// how the tree gives under the finger and springs back when the light goes: c 0..1 gathered, t seconds since the burst
export const giveOf = (c, t) => (t >= 0 && t < 1.2 ? 1 - 0.05 * Math.exp(-6 * t) * Math.cos(12 * t) : 1 - 0.05 * (1 - (1 - clamp(c)) ** 2.4));
// the seal: the name of the light that was drawn and how often it comes, on a slip of that same light
export const SLIP = [['#FFF6E4', '#FFD9E6', '#DCCDFF', '#BFE3FF', '#C6FBE6'], ['#C9B6FF', '#FFA9CF', '#FFB08C', '#FFD98A'], ['#9BFFD6', '#7FE9EE', '#A9B4FF', '#E0A6F7'], ['#FF9C93', '#FFC97A', '#FFF09A', '#A6F2A8', '#8FDBF7', '#A9AEFF', '#DDA6FA'], ['#F4FDFF', '#D6F1FD', '#BFE6F8', '#E6FAF5'], ['#FFF4D6', '#F6F1FF', '#D8DFFC', '#C3D0F4'], ['#B3B8FF', '#CBA8FF', '#F3B0E6', '#C5C4FF'], ['#FFE9BE', '#FFFFFF', '#FFD796', '#E7D0FF']];
function seal(ctx, right, base, a, F, size, al = 1) {
  ctx.save(); ctx.font = `900 ${size}px ${F.gothic}`; ctx.textAlign = 'left'; const w = ctx.measureText(a.text).width + size * 1.3, h = size * 1.7, x = right - w, y = base - size * 0.36 - h / 2;
  if (al) { const b = ctx.createLinearGradient(x, 0, x + w, 0), c = SLIP[a.kind]; c.forEach((k, i) => b.addColorStop(i / (c.length - 1), k)); ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(x + h / 2, y); ctx.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1A1630'; ctx.fillText(a.text, x + size * 0.65, base); }
  ctx.restore(); return w;
}
// the piece itself, hard and clear in front of the light it came from
function stone(ctx, x, y, size, a) { if (!a.img) return; ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, size * 0.5); g.addColorStop(0, 'rgba(10,13,46,.34)'); g.addColorStop(1, 'rgba(10,13,46,0)'); ctx.fillStyle = g; ctx.fillRect(x - size / 2, y - size / 2, size, size); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(a.img, x - size / 2, y - size / 2, size, size); ctx.restore(); }
function footOf(ctx, c, { W, H, m, fam, F }) {
  const foot = H - 64; ctx.textAlign = 'left';
  ctx.fillStyle = fam.dim; for (const [t, yy] of [[c.lines.source, foot - 37], [c.lines.note, foot]]) { const s = fit(ctx, t, F.gothic, 500, W - 2 * m, 26, 15); ctx.font = `500 ${s}px ${F.gothic}`; ctx.fillText(t, m, yy); }
  if (c.lines.stamp) { ctx.save(); ctx.translate(W - m, 184); ctx.textAlign = 'right'; ctx.font = `900 26px ${F.gothic}`; const w = ctx.measureText(c.lines.stamp).width; ctx.strokeStyle = fam.fg; ctx.lineWidth = 2.5; ctx.strokeRect(-w - 40, -36, w + 40, 50); ctx.fillStyle = fam.fg; ctx.fillText(c.lines.stamp, -20, -3); ctx.restore(); }
}
// the same picture with the fan's own words: they are the largest thing on it, the one they are for stands above, and the tree of that midnight below
function wordCard(ctx, c, { W, H, m, fam, F }, at) {
  const foot = H - 64, room = W - 2 * m, say = (t, x, y, w, size, col) => { ctx.font = `${w} ${size}px ${F.gothic}`; ctx.fillStyle = col; ctx.fillText(t, x, y); };
  ctx.textAlign = 'left'; const hs = fit(ctx, c.word.head, F.gothic, 900, room - (c.lines.stamp ? 190 : 0), 46, 26); say(c.word.head, m, 226, 900, hs, fam.fg); let y = 226;
  if (c.en) { const es = fit(ctx, c.en, F.gothic, 700, room, 26, 18); y += 40; say(c.en, m, y, 700, es, fam.dim); }
  // as large as four lines of it can be, or five when it is long
  let size = 138, ls = []; for (; size >= 50; size -= 2) { ctx.font = `900 ${size}px ${F.gothic}`; ls = lines(c.word.text, room, (t) => ctx.measureText(t).width); if (ls.length * size * 1.16 <= 400 && ls.every((l) => ctx.measureText(l).width <= room)) break; }
  ls = ls.slice(0, 6); ctx.font = `900 ${size}px ${F.gothic}`; ctx.fillStyle = fam.fg; y += 34 + size * 0.86; ls.forEach((l, i) => ctx.fillText(l, m - size * 0.03, y + i * size * 1.16)); y += (ls.length - 1) * size * 1.16 + size * 0.3;
  y += 46; const by = y, sw = c.aura ? seal(ctx, W - m - 176, y, c.aura, F, 32) + 200 : 0; say(c.word.by, m, y, 900, fit(ctx, c.word.by, F.gothic, 900, room - sw, 40, 24), fam.fg);
  if (c.word.more) { y += 40; say(c.word.more, m, y, 700, fit(ctx, c.word.more, F.gothic, 700, room - (c.aura ? 210 : 0), 26, 18), fam.dim); }
  // the tree rises from the foot of the picture, as wide as there is room for: down to the whole of the innermost ring somebody stands on
  const top = y + 46, floor = foot - 88 - (c.lines.ai ? 54 : 8), unit = scaleOf({ ...c.tree.scale, R: 1 / REACH }), inner = Math.min(...c.tree.rings.map((k) => k.y)), deep = unit.outer(inner) * 1.06 + 0.02, half = Math.min(W / 2 - 26, (floor - top) / (1 + deep)), sc = scaleOf({ ...c.tree.scale, R: half / REACH });
  Object.assign(at, { cx: W / 2, cy: top + half, sc, horizon: floor });
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, floor); ctx.clip();
  drawTree(ctx, { cx: W / 2, cy: top + half, id: c.tree.id, fam, sc, rings: c.tree.rings, wrap: 1, fanA: 1, evLabel: c.tree.evLabel, said: c.tree.said, fonts: { gothic: F.gothic }, labels: true, L: at.L, aura: at.lay }); ctx.restore(); if (c.aura) stone(ctx, W - m - 84, by + 8, 236, c.aura);      // beside the name of who wrote, a hand's breadth under the words
  ctx.textAlign = 'left'; if (c.lines.ai) say(c.lines.ai, m, foot - 88, 700, fit(ctx, c.lines.ai, F.gothic, 700, room, 26, 18), fam.fg);
  footOf(ctx, c, { W, H, m, fam, F });
}
