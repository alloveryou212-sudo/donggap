// The picture to show around: 1080 x 1920, for a phone's whole screen. The piece that came is the largest thing on it and one's own words stand small underneath.
// A story app lays its own buttons over the top and the foot of such a picture, so nothing that has to be read stands in the first 270 or the last 350 lines.
import { drawTree, drawAura, lightOf, scaleOf, AURA, REACH, fit, roomy } from './draw.js'; import { lines } from './letter.js';
export const BW = 1080, BH = 1920, TOP = 270, FOOT = 350;
// c: { fam, fonts, kind, img, piece (its name), rare (how often it comes, or what is beautiful about it), got (whose birthday, and when it was drawn), word, by, brand, note, stamp, tree: { id, scale, rings }, canvas }
export function drawBoast(ctx, c) {
  const { fam, fonts: F } = c, W = BW, H = BH, cx = W / 2, cy = 720, room = W - 168; ctx.globalAlpha = 1; ctx.fillStyle = fam.field; ctx.fillRect(0, 0, W, H);
  const sc = scaleOf({ ...c.tree.scale, R: 500 / REACH }), ext = sc.R * AURA, G = 760, a = c.canvas(G, G), x = a.getContext('2d'), L = lightOf({ wrap: 1, t: [1.5, 1.5, 2.1, 1.7, 1.5, 2, 2.3, 7][c.kind], kind: c.kind, now: 7 });
  x.setTransform(G / (2 * ext), 0, 0, G / (2 * ext), 0, 0); drawAura(x, { cx: ext, cy: ext, id: c.tree.id, fam, sc, rings: c.tree.rings, L });
  // the tree it came from, quiet, and the light it burst out of
  const t = c.canvas(W, 1100), y = t.getContext('2d'); drawTree(y, { cx, cy: 550, id: c.tree.id, fam, sc, rings: c.tree.rings, wrap: 1, fanA: 1, fonts: { gothic: F.gothic }, labels: false, L }); ctx.globalAlpha = 0.8; ctx.drawImage(t, 0, cy - 550);
  ctx.globalAlpha = 0.9; ctx.drawImage(a, cx - ext, cy - ext, 2 * ext, 2 * ext); ctx.globalAlpha = 1;
  const lower = ctx.createLinearGradient(0, 1060, 0, 1300); lower.addColorStop(0, fam.field + '00'); lower.addColorStop(1, fam.field); ctx.fillStyle = lower; ctx.fillRect(0, 1060, W, H - 1060);      // the words stand on the plain field
  roomy(ctx, fam, W, H, cy);
  const sh = ctx.createRadialGradient(cx, cy, 60, cx, cy, 420); const pale = fam.key === 'yellow' || fam.key === 'bone', ink = pale ? '120,64,20' : '8,10,40'; sh.addColorStop(0, `rgba(${ink},${pale ? 0.2 : 0.5})`); sh.addColorStop(0.55, `rgba(${ink},${pale ? 0.12 : 0.26})`); sh.addColorStop(1, `rgba(${ink},0)`); ctx.fillStyle = sh; ctx.fillRect(0, cy - 440, W, 880);
  if (c.img) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c.img, cx - 410, cy - 410, 820, 820); }
  const say = (s, at, weight, size, col) => { const px = fit(ctx, s, F.gothic, weight, room, size, 22); ctx.font = `${weight} ${px}px ${F.gothic}`; ctx.fillStyle = col; ctx.fillText(s, cx, at); return px; };
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; say(c.brand, TOP + 34, 900, 34, fam.fg);
  let at = 1238; say(c.piece, at, 900, 104, fam.fg); at += 68; say(c.rare, at, 900, 50, fam.hi); at += 52; say(c.got, at, 700, 36, fam.fg);
  // one's own words, no more than two lines of them
  if (c.word) { let size = 40, ls; for (; size >= 26; size -= 2) { ctx.font = `700 ${size}px ${F.gothic}`; ls = lines(c.word, room, (s) => ctx.measureText(s).width); if (ls.length <= 2) break; } at += 22 + size; ctx.fillStyle = fam.fg; ctx.globalAlpha = 0.25; ctx.fillRect(cx - 28, at - size - 2, 56, 2); ctx.globalAlpha = 1; at += 8; ls.slice(0, 2).forEach((l, i) => ctx.fillText(l, cx, at + i * size * 1.24)); at += (ls.length - 1) * size * 1.24 + 36; if (at < H - FOOT - 30) say(c.by, at, 700, 26, fam.dim); }
  say(c.note, H - FOOT - 4, 500, 22, fam.dim); if (c.at) say(c.at, H - FOOT + 38, 700, 26, fam.fg);
  if (c.stamp) { ctx.font = `900 30px ${F.gothic}`; const w = ctx.measureText(c.stamp).width; ctx.strokeStyle = ctx.fillStyle = fam.fg; ctx.lineWidth = 2.5; ctx.strokeRect(cx - w / 2 - 22, TOP + 62, w + 44, 54); ctx.fillText(c.stamp, cx, TOP + 100); }
  return at;
}
