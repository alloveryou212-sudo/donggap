// 띠동갑 · 환갑: every twelfth ring is opened; the eleven between keep their real thickness.
import { gz, INK, BONE, numBare, numAdj } from '../ganzhi.js';
import { W, H, M, SIDE, CL, T, TX, NUM, HJ, put, arcRun, block, flat, grainLine, runWidth, link, hitArc } from '../kit.js';
import { openTree, paintOpen } from '../open.js';
const AGO = { 1: '열두 해 전', 2: '스물네 해 전', 3: '서른여섯 해 전', 4: '마흔여덟 해 전', 5: '예순 해 전' };
export function createRay(L) {
  const { model } = L, { Y0, Y1 } = L;
  const short = (x) => Array.from(x.n).length <= 12;
  function namesLine(y, max = 2) { const a = model.namesOf[y] || []; if (!a.length) return '아직 불리는 이름 없음'; const b = a.slice().sort((p, q) => p.r - q.r).filter(short).slice(0, max).map((x) => x.n); if (!b.length) return `이름 ${a.length}개`; return b.join(', ') + (a.length > b.length ? ` 외 ${a.length - b.length}` : ''); }
  function drawRay(ctx, year, U = {}) {
    const g = gz(year), fg = g.pal.fg, HBme = 212;
    const opened = { [year]: HBme }, inner = []; for (let k = 1; k <= 5; k++) if (year - 12 * k >= Y0) { opened[year - 12 * k] = 56; inner.push(k); }
    const up = []; for (let y = year + 12; y <= Y1; y += 12) { opened[y] = 26; up.push(y); }
    const future = []; for (let y = (up.length ? up[up.length - 1] : year) + 12; y <= year + 60; y += 12) future.push({ y, t: y === year + 60 ? 34 : 16 });
    // deep in the tree the rings inside mine are few: the pith is drawn larger, so my ring still has room for its lines
    let inside = 0; for (let y = Y0; y < year; y++) inside += opened[y] != null ? opened[y] : L.th(y) * 0.3;
    const G = openTree(L, { cx: W / 2, top: 6, scale: 0.3, opened, future, pith: Math.max(5, 235 - inside) });
    const h = Math.round(Math.min(H, Math.max(G.cy + G.pith + 26, 520)));
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, h);      // outside the bark everything is sky, however wide the window
    paintOpen(ctx, L, G);
    const t = T(ctx, G, fg);
    // rings that have not grown yet: the one sixty years on is my 환갑
    for (const f of future) {
      const [a, b] = G.fedge[f.y], n = gz(f.y), big = f.y === year + 60, rm = (a + b) / 2 - (big ? 6.2 : 3.6);
      if (big) { put(ctx, G, [NUM(f.y, 24, 9), ['  ', '8px PreMedium'], HJ(n.stem + n.branch, 16.5)], rm, M, INK, { free: true }); put(ctx, G, [TX('예순 해 뒤, 같은 색으로 돌아오는 ', 11, 'SemiBold', -0.15), TX('내 환갑', 13, 'Black', -0.3)], rm + 1.5, W - M, INK, { align: 'right', free: true }); }
      else { put(ctx, G, [NUM(f.y, 13), ['  ', '8px PreMedium'], HJ(n.stem + n.branch, 11.5)], rm, M, INK, { free: true }); put(ctx, G, [TX(`${numAdj(f.y - year)} 해 뒤`, 10.5)], rm, W - M, INK, { align: 'right', free: true }); }
    }
    // opened rings outside mine, already grown
    for (const y of up) {
      const n = gz(y), rm = G.mid(y) - 3.8, c = n.pal.fg;
      link(ctx, U.year?.(y), { label: `${y}년 ${n.ko}년 나이테` }, () => {
        put(ctx, G, [NUM(y, 13), ['  ', '8px PreMedium'], HJ(n.stem + n.branch, 11.5), TX(`   ${numAdj(y - year)} 해 뒤${y === year + 60 ? ' · 내 환갑' : ''}`, 10.5, y === year + 60 ? 'Black' : 'SemiBold')], rm, M, c, { free: true }); put(ctx, G, [TX(namesLine(y, 1), 10.5, 'Bold')], rm, W - M, c, { align: 'right', free: true });
        if (U.year) hitArc(ctx, G, G.mid(y), -CL * 1.2, CL * 1.2, 26);
      });
    }
    // my ring
    const yT = G.cy - G.edge[year][1];
    L.brandRow(ctx, G, fg, yT + 30, { home: U.home, source: U.source });
    t([[`열두 해마다 같은 ${g.animal}띠,`, '27px PreBlack', -1.15]], yT + 80, M - 1);
    t([['예순 해면 색도 돌아옵니다.', '27px PreBlack', -1.15]], yT + 113, M - 1);
    t([TX('열두 해씩 다섯 번 건너면 다섯 색을 다 돌아 처음 색입니다. 그게 ', 11.5, 'SemiBold', -0.2), TX('환갑', 11.5, 'Black', -0.2), HJ(' 還甲', 11.5), TX('.', 11.5, 'SemiBold')], yT + 138, M);
    grainLine(ctx, G, yT + 154, fg, 1.1);
    const mine = [[String(year), '40px N9', 0.4], [' ', '8px PreBlack'], [g.stem + g.branch, '27px SerifBlack', 0.2]], tag = [['  ', '10px PreBlack'], ['내 나이테', '15px PreBlack', -0.5]];
    const hg = [TX(year + 60 <= Y1 ? '환갑은 지난 ' : '환갑은 ', 12.5, 'Bold', -0.25), NUM(year + 60, 19, 9), TX('년', 12.5, 'Bold', -0.25)], room = 2 * CL * G.rApex(yT + 190);
    // deep in the tree the ring is narrow: the 환갑 note shortens, and where even that would touch the year it is left to the row above that already names it
    const hgShort = [TX('환갑 ', 12.5, 'Bold', -0.25), NUM(year + 60, 19, 9)], wMine = runWidth(ctx, mine), beside = (segs) => wMine + runWidth(ctx, segs) + 16 <= room;
    const note = beside(hg) ? hg : beside(hgShort) ? hgShort : null;
    block(ctx, G, note && wMine + runWidth(ctx, tag) + runWidth(ctx, note) + 16 <= room ? [...mine, ...tag] : mine, yT + 190, M - 1, fg);
    if (note) t(note, yT + 189, W - M, { align: 'right' });
    // opened rings inside mine
    for (const k of inner) {
      const y = year - 12 * k, n = gz(y), [r0] = G.edge[y], c = n.pal.fg, small = r0 < 100, rA = r0 + (small ? 30 : 31), rB = r0 + (small ? 11 : 12);
      const l1 = small ? [[String(y), '25px N9', 0.3], [' ', '6px PreBlack'], [n.stem + n.branch, '17px SerifBlack', 0.2]] : [[String(y), '31px N9', 0.3], [' ', '7px PreBlack'], [n.stem + n.branch, '21px SerifBlack', 0.2]];
      const rel = AGO[k] + (k === 1 ? ' · 띠동갑' : k === 5 ? ' · 같은 색' : ''), a = model.namesOf[y] || [], best = L.best(y);
      const cands = [[TX(rel, 11, 'Black', -0.15), TX('    ' + namesLine(y), 11, 'SemiBold', -0.15)]];
      if (a.length) cands.push([TX(rel, 11, 'Black', -0.15), TX('    ' + (short(best) ? best.n : `이름 ${a.length}개`) + (a.length > 1 && short(best) ? ` 외 ${a.length - 1}` : ''), 11, 'SemiBold', -0.15)]);
      cands.push([TX(rel, 11, 'Black', -0.15)]);
      const wedge = (segs, r) => runWidth(ctx, segs) <= 2 * CL * r, wide = (segs, r) => runWidth(ctx, segs) <= 2 * (38 * Math.PI / 180) * r;
      link(ctx, U.year?.(y), { label: `${y}년 ${n.ko}년 나이테, ${rel}` }, () => {
        if (wedge(l1, rA) && r0 > 150) block(ctx, G, l1, G.cy - rA, M, c);
        else if (small) { const w = runWidth(ctx, l1); arcRun(ctx, l1, G.cx, G.cy, rA, 0, c, { phi: -w / (2 * rA) }); }
        else block(ctx, G, l1, G.cy - rA, W / 2, c, { align: 'center' });
        const fitW = cands.find((s2) => wedge(s2, rB));
        if (fitW && r0 > 150) put(ctx, G, fitW, rB, M, c);
        else { const s2 = cands.find((x) => wide(x, rB)) || cands[cands.length - 1], w = runWidth(ctx, s2); arcRun(ctx, s2, G.cx, G.cy, rB, 0, c, { phi: -w / (2 * rB) }); }
        if (U.year) hitArc(ctx, G, r0 + 28, -CL * 1.3, CL * 1.3, 56);
      });
    }
    // the pith: everything born before the first ring. Deep in the tree it is drawn large, so there it carries its name and leads to its page
    if (G.pith >= 46 && model.old && model.old.length) {
      const n = model.old.length, two = model.old.slice().sort((p, q) => p.r - q.r).filter(short).slice(0, 2).map((x) => x.n), href = U.pith || (U.home != null ? U.home + 'pith/' : null);
      link(ctx, href, { label: `고갱이: ${Y0 - 1}년과 그 전에 태어난 이름 ${n}개` }, () => {
        if (G.pith >= 150) {      // a cap of the disc shows: two lines on its grain, as on the opened rings
          const l1 = [['고갱이', '25px PreBlack', -0.9], [' ', '17px PreBlack'], [String(Y0 - 1), '31px N9', 0.3], [' ', '5px PreBlack'], ['년과 그 전', '15px PreBlack', -0.5]], rel = TX('첫 나이테보다 먼저 태어난 이름', 11, 'Black', -0.15), r2 = G.pith - 57;
          // the second line names two of them while it keeps within forty degrees of the apex; on a smaller disc it only counts them
          const full = [rel, TX('    ' + two.join(', ') + (n > two.length ? ` 외 ${n - two.length}` : ''), 11, 'SemiBold', -0.15)], l2 = runWidth(ctx, full) <= 2 * (40 * Math.PI / 180) * r2 ? full : [rel, TX(' ', 11, 'Black'), NUM(n, 13.5), TX('개', 11, 'Black', -0.15)];
          for (const [segs, r] of [[l1, G.pith - 38], [l2, r2]]) { const w = runWidth(ctx, segs); arcRun(ctx, segs, G.cx, G.cy, r, 0, BONE, { phi: -w / (2 * r) }); }
          if (href) hitArc(ctx, G, G.pith - 40, -CL * 1.3, CL * 1.3, 64);
        } else {      // the whole disc shows: its name across the heart, set straight
          const big = G.pith >= 74;
          flat(ctx, [['고갱이', `${big ? 21 : 16}px PreBlack`, big ? -0.8 : -0.6]], G.cx, G.cy + (big ? -2 : 5.5), BONE);
          if (big) flat(ctx, [[String(Y0 - 1), '14.5px N8', 0.2], ['년과 그 전', '11px PreBold', -0.2]], G.cx, G.cy + 15, BONE);
          if (href) hitArc(ctx, G, G.pith / 2, -3.1, 3.1, G.pith);
        }
      });
    }
    return { G, h };
  }
  return { drawRay };
}
