// 나이테 읽기: one tree; the ring where half of a kind's names have arrived (its 중간 나이테) is opened.
import { gz, INK, BONE, numCount } from '../ganzhi.js';
import { W, H, M, SIDE, T, TX, NUM, HJ, put, arcRun, flat, grainLine, runWidth, link, hitArc, colourKey } from '../kit.js';
import { avail } from './year.js';
import { openTree, paintOpen } from '../open.js';
const LIM = 38 * Math.PI / 180, AX = { cx: W / 2 };
const ageWord = (n) => (n <= 0 ? '올해' : numCount(n) + ' 살');
export function createReading(L) {
  const { model } = L, { Y1 } = L;
  function drawReading(ctx, U = {}) {
    const year = Y1, g = gz(year), fg = g.pal.fg, lostLine = (U.undated ?? model.undated) > 0, dy = lostLine ? 0 : -18, HBme = 328 + dy, all = model.median, top = model.kinds.slice(0, 5);
    const marks = {}; const add = (y, label, href) => { (marks[y] = marks[y] || []).push({ label, href }); };
    for (const k of top) add(k.median, k.k, U.kind?.(k));
    add(all, '전체', null);
    // Every opened ring says the same three things in the same order: the kind, its middle year, and how old that year is now.
    // On a wide ring the line starts at the left ray; further in it is centred; near the heart it is set straight and the ring opens until it fits.
    const sm = (s, w = 'SemiBold') => TX(s, 11.5, w, -0.15), md = (s, w = 'SemiBold') => TX(s, 12.5, w, -0.25);
    const line = (y) => [[marks[y].map((m) => m.label).join(' · '), '15px PreBlack', -0.5], ['   ', '8px PreSemiBold'], NUM(y, 17, 9), ['   ', '8px PreSemiBold'], sm(ageWord(year - y), 'Black')];
    const plan = (y, r0) => {
      const segs = line(y), w = runWidth(ctx, segs), r = r0 + 13;
      if (r0 > 150 && w <= avail(AX, r)) return { segs, r, mode: 'left', t: 38 };
      if (w <= 2 * LIM * r) return { segs, r, mode: 'centre', t: 38 };
      return { segs, r, mode: 'flat', t: Math.max(38, Math.hypot(r + 13, w / 2) + 6 - r0) };
    };
    const ys = Object.keys(marks).map(Number).filter((y) => y !== year).sort((a, b) => a - b), opened = { [year]: HBme }, plans = {};
    for (const y of ys) opened[y] = 38;
    const tree = () => openTree(L, { cx: W / 2, top: 20, scale: 0.6, opened, future: [{ y: year + 1, t: 30 }], gap: 0 });
    let G = tree();
    for (const y of ys) { const p = plans[y] = plan(y, G.edge[y][0]); if (Math.abs(p.t - opened[y]) > 0.01) { opened[y] = p.t; G = tree(); } }      // from the oldest ring outward: a ring's radius depends only on the rings inside it
    const h = Math.round(Math.min(Math.max(G.cy + G.pith + 30, H), 1400));
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, h);      // outside the bark everything is sky, however wide the window
    paintOpen(ctx, L, G);
    const t = T(ctx, G, fg), n1 = gz(year + 1), rf = (G.fedge[year + 1][0] + G.fedge[year + 1][1]) / 2 - 3.4;
    put(ctx, G, [NUM(year + 1, 13), ['  ', '8px PreSemiBold'], HJ(n1.stem + n1.branch, 11.5), sm('  ' + n1.ko)], rf, M, INK, { free: true });
    put(ctx, G, [sm('아직 자라지 않은 나이테')], rf, W - M, INK, { align: 'right', free: true });
    const yT = G.cy - G.edge[year][1], N = (n) => NUM(n.toLocaleString('en-US'), 15);
    L.brandRow(ctx, G, fg, yT + 30, { home: U.home, source: U.source });
    t([md('나이테 읽기', 'Black')], yT + 62, M);
    t([sm('이번 주에 자른 단면')], yT + 62, W - M, { align: 'right' });
    t([['AI가 추천한 이름의 절반은', '28px PreBlack', -1.2]], yT + 104, M - 1 - 1.7);
    t([[String(all), '37px N9', 0.4], [' ', '5px PreBlack'], ['년 이후에 태어났습니다.', '28px PreBlack', -1.2]], yT + 140, M - 1);
    t([md('태어난 해를 찾은 '), N(model.total), md('개 기준입니다.')], yT + 168, M);
    const lost = U.undated ?? model.undated;      // names of this week whose year was not found
    if (lost > 0) t([md('찾지 못한 '), N(lost), md('개는 세우지 못했습니다.')], yT + 186, M);
    t([md(`이름이 많은 ${numCount(top.length)} 갈래와 전체의 `), md('중간 나이테', 'Black'), md('를 넓혀 두었습니다.')], yT + 208 + dy, M);
    t([md('사이의 나이테는 제 두께의 비례 그대로입니다.')], yT + 226 + dy, M);
    grainLine(ctx, G, yT + 242 + dy, fg, 1.1);
    t([sm('넓힌 나이테', 'Black'), sm('  갈래 · 중간 해 · 올해 나이')], yT + 264 + dy, M);
    t([sm('나이테의 색은 그 해의 천간')], yT + 264 + dy, W - M, { align: 'right' });
    colourKey(ctx, G, yT + 287 + dy, fg);
    for (const y of [...ys].reverse()) {      // from the bark inward, the order the eye and the Tab key take
      const ms = marks[y], n = gz(y), [r0, r1] = G.edge[y], c = n.pal.fg, p = plans[y], labels = ms.map((m) => m.label).join(' · '), href = ms.find((m) => m.href)?.href || U.year?.(y);
      link(ctx, href, { label: `${labels}: 중간 해 ${y}년 ${n.ko}년, 올해 ${ageWord(year - y)}. 이름의 절반은 이 해까지, 절반은 이 해부터 태어났습니다` }, () => {
        if (p.mode === 'left') put(ctx, G, p.segs, p.r, M, c); else if (p.mode === 'flat') flat(ctx, p.segs, G.cx, G.cy - p.r, c); else arcRun(ctx, p.segs, G.cx, G.cy, p.r, 0, c, { phi: -runWidth(ctx, p.segs) / (2 * p.r) });
        if (href) hitArc(ctx, G, (r0 + r1) / 2, -LIM, LIM, r1 - r0);
      });
    }
    return { G, h };
  }
  return { drawReading };
}
