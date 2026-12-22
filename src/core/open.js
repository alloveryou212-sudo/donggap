// A tree with some rings opened. Unopened rings keep their real thickness (times a scale), so the years between are still there.
import { gz, INK } from './ganzhi.js';
import { TAU, PITH } from './kit.js';
export function openTree(L, spec) {
  const { cx, top, scale: s, opened = {}, future = [], gap = 7, pith = Math.max(5, PITH * s) } = spec, { Y0, Y1 } = L;
  let r = pith; const edge = {};
  for (let y = Y0; y <= Y1; y++) { const t = opened[y] != null ? opened[y] : L.th(y) * s; edge[y] = [r, r + t]; r += t; }
  const barkR = r; r += future.length ? 4.5 : 0;
  const fedge = {}; for (const f of future) { r += gap; fedge[f.y] = [r, r + f.t]; r += f.t; }
  const R = r, cy = top + R;
  return { cx, cy, R, edge, fedge, barkR, pith, opened, future, rApex: (y) => cy - y, yAt: (rr, x) => cy - Math.sqrt(Math.max(0, rr * rr - (x - cx) * (x - cx))), mid: (y) => (edge[y][0] + edge[y][1]) / 2 };
}
export function paintOpen(ctx, L, G) {
  const { Y0, Y1 } = L;
  ctx.beginGroup?.('rings');
  for (const f of G.future) { const [a, b] = G.fedge[f.y]; ctx.save(); ctx.setLineDash([1.2, 3.2]); ctx.strokeStyle = INK; ctx.lineWidth = 0.9; for (const rr of [a, b]) { ctx.beginPath(); ctx.arc(G.cx, G.cy, rr, 0, TAU); ctx.stroke(); } ctx.restore(); }   // beyond the bark: rings that have not grown yet
  for (let y = Y1; y >= Y0; y--) { ctx.beginPath(); ctx.arc(G.cx, G.cy, G.edge[y][1], 0, TAU); ctx.fillStyle = gz(y).pal.bg; ctx.fill(); }
  ctx.beginPath(); ctx.arc(G.cx, G.cy, G.pith, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  for (let y = Y1 - 1; y >= Y0; y--) {
    const g = gz(y), up = gz(y + 1); if (!L.needsKey(g, up)) continue;
    const wide = Math.max(G.edge[y][1] - G.edge[y][0], G.edge[y + 1][1] - G.edge[y + 1][0]) > 9;
    ctx.beginPath(); ctx.arc(G.cx, G.cy, G.edge[y][1], 0, TAU); ctx.strokeStyle = g.e === up.e ? g.pal.fg : INK; ctx.lineWidth = wide ? 1.5 : 0.5; ctx.stroke();
  }
  if (G.future.length) { ctx.save(); ctx.beginPath(); ctx.arc(G.cx, G.cy, G.barkR + 2.05, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(); ctx.restore(); }
  ctx.endGroup?.();
}
