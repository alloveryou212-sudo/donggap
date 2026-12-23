// One kind (a GenRank category) read on the tree: its youngest name, its middle ring, its oldest name.
import { gz, INK, BONE, numCount, iga } from '../ganzhi.js';
import { W, H, M, SIDE, CL, T, TX, NUM, HJ, put, arcRun, grainLine, runWidth, link, hitArc, arrowNE, onArc, xEnd } from '../kit.js';
import { avail } from './year.js';
import { openTree, paintOpen } from '../open.js';
const cut = (s, n) => { const c = Array.from(s); return c.length > n ? c.slice(0, n - 1).join('') + '…' : s; };
export function createKind(L) {
  const { Y0, Y1 } = L;
  function drawKind(ctx, kind, U = {}) {
    const year = Y1, g = gz(year), fg = g.pal.fg, HBme = 232;
    const marks = {}; const add = (y, tag, it) => { if (y >= Y0 && y < year) (marks[y] = marks[y] || []).push({ tag, it }); };
    add(kind.youngest.y, '가장 어린 이름', kind.youngest); add(kind.median, '한가운데 나이테', null); add(kind.oldest.y, '가장 오래된 이름', kind.oldest);
    const opened = { [year]: HBme }; for (const y of Object.keys(marks)) opened[y] = 44;
    const G = openTree(L, { cx: W / 2, top: 20, scale: 0.6, opened, future: [{ y: year + 1, t: 30 }], gap: 0 });
    const h = Math.round(Math.min(Math.max(G.cy + G.pith + 30, 700), 1400));
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, h);      // outside the bark everything is sky, however wide the window
    paintOpen(ctx, L, G);
    const t = T(ctx, G, fg), n1 = gz(year + 1), rf = (G.fedge[year + 1][0] + G.fedge[year + 1][1]) / 2 - 3.4;
    put(ctx, G, [NUM(year + 1, 13), ['  ', '8px PreMedium'], HJ(n1.stem + n1.branch, 11.5)], rf, M, INK, { free: true });
    put(ctx, G, [TX('아직 자라지 않은 나이테', 10.5)], rf, W - M, INK, { align: 'right', free: true });
    const yT = G.cy - G.edge[year][1];
    L.brandRow(ctx, G, fg, yT + 30, { home: U.home, source: U.source });
    t([TX('나이테 읽기 · ' + kind.k, 12.5, 'Black', -0.25)], yT + 62, M);
    t([[cut(kind.k, 8) + '의 이름 절반은', '28px PreBlack', -1.2]], yT + 104, M - 1);
    t([[String(kind.median), '37px N9', 0.4], [' ', '5px PreBlack'], ['년 뒤에 태어났습니다.', '28px PreBlack', -1.2]], yT + 140, M - 1);
    // a kind gathers names from one GenRank category or from many: the line says which, and leads to that category or to GenRank itself
    const many = kind.cats > 1, grHref = many ? U.source : U.genrankCat?.(kind);
    link(ctx, grHref, { label: many ? `GenRank 순위 ${kind.cats}곳 보기` : `GenRank ${kind.cat} 순위 보기`, ext: true }, () => {
      const from = many ? [TX('GenRank 순위 ', 12.5, 'SemiBold', -0.25), NUM(kind.cats, 15), TX('곳에서 태어난 해를 찾은 이름 ', 12.5, 'SemiBold', -0.25)] : [TX('GenRank ' + kind.cat + ' 순위에서 태어난 해를 찾은 이름 ', 12.5, 'SemiBold', -0.25)];
      const a = t([...from, NUM(kind.count.toLocaleString('en-US'), 15), TX('개', 12.5, 'SemiBold', -0.25)], yT + 170, M);
      if (grHref) { onArc(ctx, G, a.r, xEnd(G, a) + 4.5, () => arrowNE(ctx, 0, -0.5, 8, fg, 1.3)); hitArc(ctx, G, a.r + 4, a.phi0, a.phi1 + 16 / a.r, 26); }
    });
    grainLine(ctx, G, yT + 188, fg, 1.1);
    // The line lists what the opened rings hold. The youngest name may stand on this year's ring, which is the page itself, and the oldest
    // may stand in the pith, before the first ring: neither is an opened ring, so the line names one of them at its right end instead.
    const here = kind.youngest.y >= year, deep = kind.oldest.y < Y0, parts = [here ? null : '가장 어린 이름', '한가운데', deep ? null : '가장 오래된 이름'].filter(Boolean);
    const legend = [TX('열린 나이테', 10.5, 'Black'), TX('  ' + parts.join(' · '), 10.5, 'Medium')];
    t(legend, yT + 212, M);
    if (here || deep) {
      const it = here ? kind.youngest : kind.oldest, tag = here ? '가장 어린 이름 ' : '가장 오래된 이름 ', href = here ? U.year?.(it.y) : (U.pith || (U.home != null ? U.home + 'pith/' : null));
      const rr = G.rApex(yT + 212), room = avail(G, rr) - runWidth(ctx, legend) - 18, mk = (k) => [TX(tag, 10.5, 'Medium'), TX(cut(it.n, k), 10.5, 'Black')];
      let k = 16; while (k > 5 && runWidth(ctx, mk(k)) > room) k--;
      if (runWidth(ctx, mk(k)) <= room) link(ctx, href, { label: `${tag}${it.n}: ${here ? `${it.y}년 나이테` : '고갱이'}` }, () => { const b = t(mk(k), yT + 212, W - M, { align: 'right' }); if (href) hitArc(ctx, G, rr + 4, b.phi0, b.phi1, 24); });
    }
    for (const [ys, ms] of Object.entries(marks)) {
      const y = +ys, n = gz(y), [r0, r1] = G.edge[y], c = n.pal.fg, rA = r0 + 25, rB = r0 + 9.5, its = ms.filter((m) => m.it).map((m) => m.it), mid = ms.some((m) => !m.it);
      const head = [NUM(y, 19, 9), ['  ', '8px PreMedium'], HJ(n.stem + n.branch, 12.5), TX('   ' + ms.map((m) => m.tag).join(' · '), 11, 'Black', -0.15)];
      // a name on a tight ring is set smaller, then cut, until it keeps within forty degrees of the apex: it is never left out
      const nameFit = (name) => { const lim = 2 * (40 * Math.PI / 180) * rB; for (const [size, tr] of [[15, -0.5], [13, -0.4], [11.5, -0.3]]) { const s2 = [[cut(name, 22), `${size}px PreBlack`, tr]]; if (runWidth(ctx, s2) <= lim) return s2; } let k = 21, s2; do { s2 = [[cut(name, k), '11.5px PreBlack', -0.3]]; k--; } while (k > 3 && runWidth(ctx, s2) > lim); return s2; };
      // the line under the middle ring shortens the same way
      const lim40 = (r) => 2 * (40 * Math.PI / 180) * r, age = `올해 ${numCount(year - y)} 살`, said = [`${kind.k} 이름의 절반이 이 나이테까지 들어왔습니다 · ${age}`, `이름의 절반이 여기까지 · ${age}`, age].map((x) => [TX(x, 11, 'SemiBold', -0.15)]);
      const body = its.length ? (r0 > 150 ? [[cut(its[0].n, 22), '15px PreBlack', -0.5]] : nameFit(its[0].n)) : said.find((x) => runWidth(ctx, x) <= (r0 > 150 ? Math.max(2 * CL * rB, lim40(rB)) : lim40(rB))) || said[2];
      link(ctx, U.year?.(y), { label: `${y}년 ${n.ko}년 나이테: ${ms.map((m) => m.tag).join(', ')}` }, () => {
        for (const [segs, r] of [[head, rA], [body, rB]]) { const w = runWidth(ctx, segs); if (w <= 2 * CL * r && r0 > 150) put(ctx, G, segs, r, M, c); else if (w <= 2 * (40 * Math.PI / 180) * r) arcRun(ctx, segs, G.cx, G.cy, r, 0, c, { phi: -w / (2 * r) }); else if (segs === head) { const s2 = head.slice(0, 3), w2 = runWidth(ctx, s2); arcRun(ctx, s2, G.cx, G.cy, r, 0, c, { phi: -w2 / (2 * r) }); } }
        if (U.year) hitArc(ctx, G, (r0 + r1) / 2, -CL * 1.3, CL * 1.3, 44);
      });
    }
    return { G, h };
  }
  return { drawKind };
}
