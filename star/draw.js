// 한류 나이테: the drawing. One tree, one large colour, three rings that carry light: the star's, the fan's, this year's.
// Plain Canvas 2D, no DOM: the page draws with it, the share picture is drawn with it, and Node draws stills with it.
// A ring is one year. Its colour is a tone of ONE family (the family of the star's birth year, by its 천간); the other four
// families never show on the same screen, so nothing flickers. The ten-year rhythm stays as a quiet light-and-dark grain.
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
  { key: 'ink', ko: '검은', en: 'Black', field: '#181613', tones: ['#100F0C', '#181613', '#211E19', '#2B2721', '#36312A'], fg: '#F1EDE4', dim: 'rgba(241,237,228,.6)', hi: '#F1EDE4', hiText: '#181613', line: 'rgba(241,237,228,.14)' },
];
export const famOf = (year) => FAM[gz(year).e];

// ---------- the scale: where each year's ring lies between the pith and the bark
// Years before `from` are the heartwood: drawn by decades, soft, never as single lines. From `from` to the bark every year is a ring;
// its width follows the number of names AI recommends this week that were born that year (GenRank), and a ring someone stands on opens wider.
export function scaleOf({ Y0, Y1, from, by, open = {}, R, pith = 0.07, heart = 0.17 }) {
  const f = Math.max(Y0, Math.min(from, Y1)), hasHeart = f > Y0, r0 = R * pith, rH = hasHeart ? R * (pith + heart) : r0;
  let max = 1; for (let y = f; y <= Y1; y++) max = Math.max(max, by[y] || 0);
  const w = []; let sum = 0; for (let y = f; y <= Y1; y++) { const k = (1 + 0.7 * ((by[y] || 0) / max)) * (open[y] || 1); w.push(k); sum += k; }
  const edge = [rH]; for (let i = 0; i < w.length; i++) edge.push(edge[i] + (R - rH) * w[i] / sum);
  const inner = (y) => (y < f ? r0 + (rH - r0) * Math.max(0, (y - Y0)) / Math.max(1, f - Y0) : edge[y - f]), outer = (y) => (y < f ? inner(y + 1) : edge[y - f + 1]);
  return { Y0, Y1, from: f, R, r0, rH, inner, outer, mid: (y) => (inner(y) + outer(y)) / 2, width: (y) => outer(y) - inner(y) };
}

// text set along a circle, centred on `at` (radians, 0 = twelve o'clock, clockwise), upright at the top of the tree
export function arcText(ctx, text, cx, cy, r, at, font, color, track = 0) {
  ctx.save(); ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const chars = Array.from(text), ws = chars.map((c) => ctx.measureText(c).width + track), total = ws.reduce((a, b) => a + b, 0) - track;
  let a = at - total / (2 * r);
  for (let i = 0; i < chars.length; i++) { const half = (ws[i] - track) / 2; a += half / r; ctx.save(); ctx.translate(cx + r * Math.sin(a), cy - r * Math.cos(a)); ctx.rotate(a); ctx.fillText(chars[i], 0, 0); ctx.restore(); a += (half + track) / r; }
  ctx.restore(); return total;
}
const ring = (ctx, cx, cy, ri, ro, fill) => { ctx.beginPath(); ctx.arc(cx, cy, ro, 0, TAU); ctx.arc(cx, cy, ri, 0, TAU, true); ctx.fillStyle = fill; ctx.fill('evenodd'); };
const arcBand = (ctx, cx, cy, ri, ro, a0, a1, fill) => { ctx.beginPath(); ctx.arc(cx, cy, ro, a0 - Math.PI / 2, a1 - Math.PI / 2); ctx.arc(cx, cy, ri, a1 - Math.PI / 2, a0 - Math.PI / 2, true); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const fit = (ctx, text, family, weight, max, size, min = 9) => { let s = size; for (; s > min; s -= 0.5) { ctx.font = `${weight} ${s}px ${family}`; if (ctx.measureText(text).width <= max) break; } return s; };

// ---------- the tree
// o: { cx, cy, R, fam, sc (scaleOf), star: { y, label }, fans: [{ y, label, a (0..1 lit) }], now: year of the ring under the bark,
//      wrap: 0..1 how far the light has gone round this year's ring, lit: 0..1 how settled the ring is once closed, ghost: show this year's ring as not yet the star's,
//      fonts: { gothic, digits }, labels: bool }
export function drawTree(ctx, o) {
  const { cx, cy, fam, sc } = o, F = o.fonts || { gothic: 'sans-serif', digits: 'sans-serif' };
  ctx.save();
  // heartwood: decades, two near tones
  if (sc.from > sc.Y0) {
    const d0 = Math.floor(sc.Y0 / 10) * 10;
    for (let d = Math.floor((sc.from - 1) / 10) * 10; d >= d0; d -= 10) { const ro = sc.inner(Math.min(sc.from, d + 10)), ri = sc.inner(Math.max(sc.Y0, d)); if (ro - ri > 0.2) ring(ctx, cx, cy, ri, ro, fam.tones[(d / 10) % 2 ? 1 : 0]); }
  }
  ctx.beginPath(); ctx.arc(cx, cy, sc.r0, 0, TAU); ctx.fillStyle = fam.tones[0]; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.6, sc.r0 * 0.22), 0, TAU); ctx.fillStyle = fam.fg; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
  // the rings: a tone of the one family for each year, by that year's own place in the ten-year round
  for (let y = sc.from; y <= sc.Y1; y++) ring(ctx, cx, cy, sc.inner(y), sc.outer(y), fam.tones[gz(y).e]);
  // hairlines only where two rings share a tone, and only where the rings are wide enough to carry one calmly
  ctx.lineWidth = 0.6; ctx.strokeStyle = fam.line;
  for (let y = sc.from; y < sc.Y1; y++) if (gz(y).e === gz(y + 1).e && sc.width(y) > 2.2) { ctx.beginPath(); ctx.arc(cx, cy, sc.outer(y), 0, TAU); ctx.stroke(); }
  if (sc.from > sc.Y0) { ctx.beginPath(); ctx.arc(cx, cy, sc.rH, 0, TAU); ctx.stroke(); }
  // the bark
  ctx.beginPath(); ctx.arc(cx, cy, sc.R + 1.2, 0, TAU); ctx.lineWidth = 2.4; ctx.strokeStyle = fam.tones[0]; ctx.stroke();

  const lit = (y, a, label, sub) => {
    if (!(a > 0) || y < sc.from || y > sc.Y1) return;
    const ri = sc.inner(y) + 0.5, ro = sc.outer(y) - 0.5, w = ro - ri;
    ctx.globalAlpha = a; ring(ctx, cx, cy, ri, ro, fam.hi); ctx.globalAlpha = 1;
    if (label && o.labels !== false && w >= 11) {
      const size = Math.min(17, Math.max(10.5, w * 0.62)), r = (ri + ro) / 2 - size * 0.04;
      ctx.globalAlpha = a; const used = arcText(ctx, label, cx, cy, r, 0, `900 ${size}px ${F.gothic}`, fam.hiText, size * 0.02);
      if (sub) { const s2 = Math.max(9.5, size * 0.66); ctx.font = `700 ${s2}px ${F.gothic}`; const w2 = ctx.measureText(sub).width; if ((used + w2 + 26) / r < 2.4) arcText(ctx, sub, cx, cy, r, (used / 2 + 13 + w2 / 2) / r, `700 ${s2}px ${F.gothic}`, fam.hiText, 0); }
      ctx.globalAlpha = 1;
    }
  };
  // this year's ring: not yet the star's (a dotted line), the light on its way round, or closed and settled
  const ny = o.now, nri = sc.inner(ny) + 0.5, nro = sc.outer(ny) - 0.5, nr = (nri + nro) / 2;
  if (o.ghost && !(o.wrap > 0)) { ctx.save(); ctx.setLineDash([2, 5]); ctx.lineWidth = 1.4; ctx.strokeStyle = fam.fg; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(cx, cy, nr, 0, TAU); ctx.stroke(); ctx.restore(); }
  if (o.wrap > 0 && o.wrap < 1) {
    const a = ease(o.wrap) * Math.PI;      // from twelve o'clock both ways round, meeting at the foot of the tree
    arcBand(ctx, cx, cy, nri, nro, -a, a, fam.hi);
    for (const s of [-1, 1]) { const x = cx + nr * Math.sin(s * a), y = cy - nr * Math.cos(s * a), g = ctx.createRadialGradient(x, y, 0, x, y, (nro - nri) * 2.2); g.addColorStop(0, fam.hi); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, (nro - nri) * 2.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  } else if (o.wrap >= 1) lit(ny, 1, o.nowLabel, o.nowSub);
  lit(o.star.y, 1, o.star.label, o.star.sub);
  for (const f of o.fans || []) lit(f.y, f.a == null ? 1 : f.a, f.label, f.sub);
  ctx.restore();
}

// ---------- the picture a fan keeps: 1080 x 1350
// c: { fam, star: { name, en, y }, count (which ring it is), countWord, date (text), zone (text), fan: { name, y } | null, lines: { brand, kicker, fanLine, ai, source, note, stamp }, sc opts, fonts }
export function drawCard(ctx, c) {
  const W = 1080, H = 1350, fam = c.fam, F = c.fonts, m = 72;
  ctx.fillStyle = fam.field; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fam.fg;
  ctx.font = `900 34px ${F.gothic}`; ctx.textAlign = 'left'; ctx.fillText(c.lines.brand, m, 104);
  ctx.font = `900 34px ${F.serif}`; const bw = (() => { ctx.font = `900 34px ${F.gothic}`; return ctx.measureText(c.lines.brand).width; })(); ctx.font = `900 32px ${F.serif}`; ctx.fillText('同甲', m + bw + 14, 103);
  ctx.textAlign = 'right'; ctx.font = `700 28px ${F.gothic}`; ctx.fillStyle = fam.dim; ctx.fillText(c.date, W - m, 92); ctx.font = `700 22px ${F.gothic}`; ctx.fillText(c.zone, W - m, 124);
  // the name, as large as the width allows
  ctx.textAlign = 'left'; ctx.fillStyle = fam.fg;
  const ns = fit(ctx, c.star.name, F.gothic, 900, W - 2 * m, 190, 80); ctx.font = `900 ${ns}px ${F.gothic}`; ctx.fillText(c.star.name, m - ns * 0.04, 190 + ns * 0.78);
  let y = 190 + ns * 0.78 + 58;
  if (c.star.en) { ctx.font = `700 32px ${F.gothic}`; ctx.fillStyle = fam.dim; ctx.fillText(c.star.en, m, y); y += 14; }
  ctx.fillStyle = fam.fg; ctx.font = `900 54px ${F.gothic}`; y += 62; ctx.fillText(c.lines.kicker, m, y);
  // the tree
  const R = 372, cx = W / 2, cy = y + 64 + R, sc = scaleOf({ ...c.scale, R });
  drawTree(ctx, { cx, cy, fam, sc, star: { y: c.star.y, label: c.star.name }, fans: c.fan ? [{ y: c.fan.y, label: c.fan.name }] : [], now: c.scale.Y1, wrap: 1, nowLabel: c.lines.nowLabel, fonts: { gothic: F.gothic, digits: F.digits }, labels: true, cardScale: true });
  // under the tree
  let by = Math.min(H - 150, cy + R + 64);
  ctx.textAlign = 'left'; ctx.fillStyle = fam.fg; ctx.font = `900 36px ${F.gothic}`; if (c.lines.fanLine) { ctx.fillText(c.lines.fanLine, m, by); by += 46; }
  ctx.font = `700 26px ${F.gothic}`; ctx.fillStyle = fam.dim; if (c.lines.ai) { ctx.fillText(c.lines.ai, m, by); by += 36; }
  ctx.font = `500 22px ${F.gothic}`; ctx.fillText(c.lines.source, m, H - 84); ctx.fillText(c.lines.note, m, H - 52);
  if (c.lines.stamp) { ctx.save(); ctx.translate(W - m, H - 64); ctx.textAlign = 'right'; ctx.font = `900 30px ${F.gothic}`; const w = ctx.measureText(c.lines.stamp).width; ctx.strokeStyle = fam.fg; ctx.lineWidth = 3; ctx.strokeRect(-w - 28, -44, w + 56, 60); ctx.fillStyle = fam.fg; ctx.fillText(c.lines.stamp, -0, -4); ctx.restore(); }
}
