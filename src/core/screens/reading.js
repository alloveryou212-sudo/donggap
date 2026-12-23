// 나이테 읽기: one tree; the ring where half of a kind's names have arrived is opened.
import { gz, INK, BONE, numCount } from '../ganzhi.js';
import { W, H, M, SIDE, CL, T, TX, NUM, HJ, put, arcRun, grainLine, runWidth, link, hitArc } from '../kit.js';
import { openTree, paintOpen } from '../open.js';
const ageWord = (n) => (n <= 0 ? '올해' : numCount(n) + ' 살');
export function createReading(L) {
  const { model } = L, { Y1 } = L;
  function drawReading(ctx, U = {}) {
    const year = Y1, g = gz(year), fg = g.pal.fg, HBme = 262, all = model.median;
    const marks = {}; const add = (y, label, href) => { (marks[y] = marks[y] || []).push({ label, href }); };
    for (const k of model.kinds.slice(0, 5)) add(k.median, k.k, U.kind?.(k));
    add(all, '전체', null);
    const opened = { [year]: HBme }; for (const y of Object.keys(marks)) if (+y !== year) opened[y] = 38;
    const G = openTree(L, { cx: W / 2, top: 20, scale: 0.6, opened, future: [{ y: year + 1, t: 30 }], gap: 0 });
    const h = Math.round(Math.min(Math.max(G.cy + G.pith + 30, H), 1400));
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, h);      // outside the bark everything is sky, however wide the window
    paintOpen(ctx, L, G);
    const t = T(ctx, G, fg), n1 = gz(year + 1), rf = (G.fedge[year + 1][0] + G.fedge[year + 1][1]) / 2 - 3.4;
    put(ctx, G, [NUM(year + 1, 13), ['  ', '8px PreMedium'], HJ(n1.stem + n1.branch, 11.5)], rf, M, INK, { free: true });
    put(ctx, G, [TX('아직 자라지 않은 나이테', 10.5)], rf, W - M, INK, { align: 'right', free: true });
    const yT = G.cy - G.edge[year][1];
    L.brandRow(ctx, G, fg, yT + 30, { home: U.home, source: U.source });
    t([TX('나이테 읽기', 12.5, 'Black', -0.25)], yT + 62, M);
    t([TX('이번 주에 자른 단면', 10.5, 'Medium')], yT + 62, W - M, { align: 'right' });
    t([['AI가 추천한 이름의 절반은', '28px PreBlack', -1.2]], yT + 104, M - 1);
    t([[String(all), '37px N9', 0.4], [' ', '5px PreBlack'], ['년 뒤에 태어났습니다.', '28px PreBlack', -1.2]], yT + 140, M - 1);
    t([TX('추천에도 나이가 있습니다. 분야마다 이름의 절반이 들어온', 12.5, 'SemiBold', -0.25)], yT + 170, M);
    t([TX('한가운데 나이테', 12.5, 'Black', -0.25), TX('를 열어 두었습니다. 사이의 나이테는 제 두께 그대로입니다.', 12.5, 'SemiBold', -0.25)], yT + 189, M);
    grainLine(ctx, G, yT + 206, fg, 1.1);
    t([TX('열린 나이테', 10.5, 'Black'), TX('  분야 · 한가운데 해 · 올해 나이', 10.5, 'Medium')], yT + 230, M);
    t([TX('이름 ', 10.5, 'Medium'), NUM(model.total.toLocaleString('en-US'), 13), TX('개', 10.5, 'Medium')], yT + 230, W - M, { align: 'right' });
    for (const [ys, ms] of Object.entries(marks)) {
      const y = +ys; if (y === year) continue;
      const n = gz(y), [r0, r1] = G.edge[y], c = n.pal.fg, rm = (r0 + r1) / 2 - 6, labels = ms.map((m) => m.label).join(' · '), href = ms.find((m) => m.href)?.href || U.year?.(y);
      const left = [[labels, '17px PreBlack', -0.6], [' ', '6px PreBlack'], TX('의 한가운데', 11, 'SemiBold', -0.15)];
      const right = [NUM(y, 19, 9), ['  ', '8px PreMedium'], HJ(n.stem + n.branch, 12.5), TX('   ' + ageWord(year - y), 12, 'Black', -0.25)];
      link(ctx, href, { label: `${labels}: 이름의 절반이 ${y}년까지 태어남` }, () => {
        if (runWidth(ctx, left) + runWidth(ctx, right) + 16 <= 2 * CL * rm && r0 > 150) { put(ctx, G, left, rm, M, c); put(ctx, G, right, rm, W - M, c, { align: 'right' }); }
        else { const one = [[labels, '15px PreBlack', -0.5], ['   ', '8px PreMedium'], NUM(y, 17, 9), TX('  ' + ageWord(year - y), 11, 'Black', -0.2)], w = runWidth(ctx, one); arcRun(ctx, one, G.cx, G.cy, rm + 0.5, 0, c, { phi: -w / (2 * rm) }); }
        if (href) hitArc(ctx, G, (r0 + r1) / 2, -CL * 1.3, CL * 1.3, 38);
      });
    }
    return { G, h };
  }
  return { drawReading };
}
