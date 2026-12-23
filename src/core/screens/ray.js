// 띠동갑 · 환갑: every twelfth ring is opened; the eleven between keep their real thickness.
import { gz, INK, BONE, numBare, numAdj } from '../ganzhi.js';
import { W, H, M, SIDE, CL, T, TX, NUM, HJ, AIR, put, arcRun, block, flat, grainLine, runWidth, link, hitArc } from '../kit.js';
import { openTree, paintOpen } from '../open.js';
const AGO = { 1: '열두 해 전', 2: '스물네 해 전', 3: '서른여섯 해 전', 4: '마흔여덟 해 전', 5: '예순 해 전' };
export function createRay(L) {
  const { model } = L, { Y0, Y1 } = L;
  const short = (x) => Array.from(x.n).length <= 12;
  const NONE = '이름 없음';
  function namesLine(y, max = 2) { const a = model.namesOf[y] || []; if (!a.length) return NONE; const b = a.slice().sort((p, q) => p.r - q.r).filter(short).slice(0, max).map((x) => x.n); if (!b.length) return `이름 ${a.length}개`; return b.join(', ') + (a.length > b.length ? ` 외 ${a.length - b.length}` : ''); }
  const countLine = (y) => { const k = (model.namesOf[y] || []).length; return k ? `이름 ${k}개` : NONE; };
  const sm = (s2, w = 'SemiBold') => TX(s2, 11.5, w, -0.15);
  // a ring's tag in small type: the year, its two characters, and how they are read
  const tag = (y, read = true) => { const n = gz(y); return [NUM(y, 13.5), ['  ', '8px PreSemiBold'], HJ(n.stem + n.branch, 12.5), ...(read ? [sm('  ' + n.ko)] : [])]; };
  function drawRay(ctx, year, U = {}) {
    const g = gz(year), fg = g.pal.fg, HBme = 212;
    const opened = { [year]: HBme }, inner = []; for (let k = 1; k <= 5; k++) if (year - 12 * k >= Y0) { opened[year - 12 * k] = 56; inner.push(k); }
    const up = []; for (let y = year + 12; y <= Y1; y += 12) { opened[y] = 26; up.push(y); }
    const future = []; for (let y = (up.length ? up[up.length - 1] : year) + 12; y <= year + 60; y += 12) future.push({ y, t: y === year + 60 ? 34 : 16 });
    // The pith is drawn large here. Deep in the tree the rings inside mine are few, and a large pith leaves my ring room for its lines;
    // everywhere else it keeps the innermost opened ring wide enough for its two lines to lie on the grain without wrapping round the heart.
    let inside = 0; for (let y = Y0; y < year; y++) inside += opened[y] != null ? opened[y] : L.th(y) * 0.3;
    const G = openTree(L, { cx: W / 2, top: 6, scale: 0.3, opened, future, pith: Math.max(94, 235 - inside) });
    // the slice ends a little under the pith's own lines: across the heart where the whole disc shows, 40pt under them where only its cap does
    const h = Math.round(Math.max(G.pith >= 150 ? G.cy - G.pith + 57 + 48 : G.cy + 68, 520));
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, h);      // outside the bark everything is sky, however wide the window
    paintOpen(ctx, L, G);
    const t = T(ctx, G, fg);
    // a row with something at each end: the right end gives way (to a shorter saying, then to nothing) rather than run into the left
    const ends = (rm, c, lefts, rights) => { const room = 2 * Math.asin(Math.min(1, (W / 2 - M) / rm)) * rm - 14; for (const l of lefts) for (const r of rights) if (runWidth(ctx, l) + runWidth(ctx, r) <= room) { put(ctx, G, l, rm, M, c, { free: true }); if (r.length) put(ctx, G, r, rm, W - M, c, { align: 'right', free: true }); return; } put(ctx, G, lefts[lefts.length - 1], rm, M, c, { free: true }); };
    const later = (y) => `${numAdj(y - year)} 해 뒤${y === year + 12 ? ' · 띠동갑' : ''}`;
    // rings that have not grown yet: the one sixty years on is this year's 환갑
    for (const f of future) {
      const [a, b] = G.fedge[f.y], n = gz(f.y), big = f.y === year + 60, rm = (a + b) / 2 - (big ? 6.2 : 3.8);
      if (big) {
        const l0 = [NUM(f.y, 24, 9), ['  ', '8px PreSemiBold'], HJ(n.stem + n.branch, 16.5)], l1 = [...l0, TX('  ' + n.ko, 12.5, 'Bold', -0.25)], say = [sm('예순 해 뒤, 같은 색으로 돌아오는 '), TX('이 해의 환갑', 13.5, 'Black', -0.3)];
        const room = 2 * Math.asin(Math.min(1, (W / 2 - M) / rm)) * rm - 14;      // the reading stands beside the 한자 where the row has room for it
        put(ctx, G, runWidth(ctx, l1) + runWidth(ctx, say) <= room ? l1 : l0, rm, M, INK, { free: true }); put(ctx, G, say, rm + 1.5, W - M, INK, { align: 'right', free: true });
      }
      else ends(rm, INK, [tag(f.y), tag(f.y, false)], [[sm(later(f.y))]]);
    }
    // opened rings outside mine, already grown
    for (const y of up) {
      const n = gz(y), rm = G.mid(y) - 3.8, c = n.pal.fg, rel = sm(`   ${later(y)}${y === year + 60 ? ' · 이 해의 환갑' : ''}`, y === year + 60 ? 'Black' : 'SemiBold');
      link(ctx, U.year?.(y), { label: `${y}년 ${n.ko}년 나이테` }, () => {
        ends(rm, c, [[...tag(y), rel], [...tag(y, false), rel]], [[sm(namesLine(y, 1), 'Bold')], [sm(countLine(y), 'Bold')], []]);
        if (U.year) hitArc(ctx, G, G.mid(y), -CL * 1.2, CL * 1.2, 26);
      });
    }
    // my ring. Deep in the tree it is narrow (the page margin lies outside the wedge): there every line is centred, so they share one axis
    const yT = G.cy - G.edge[year][1], narrow = W / 2 - G.rApex(yT + 190) * Math.sin(CL) > M + 20;
    L.brandRow(ctx, G, fg, yT + 30, { home: U.home, source: U.source });
    const line = (segs, y, x) => (narrow ? t(segs, y, W / 2, { align: 'center' }) : t(segs, y, x));
    line([[`열두 해마다 같은 ${g.animal}띠,`, '27px PreBlack', -1.15]], yT + 80, M);
    line([['예순 해면 색도 돌아옵니다.', '27px PreBlack', -1.15]], yT + 113, M);
    line([sm('열두 해씩 다섯 번 건너면 다섯 색을 다 돌아 처음 색입니다. 그게 '), sm('환갑', 'Black'), HJ(' 還甲', 12.5), sm('.')], yT + 138, M);
    grainLine(ctx, G, yT + 154, fg, 1.1);
    const mine = [[String(year), '40px N9', 0.4], [' ', '8px PreBlack'], [g.stem + g.branch, '27px SerifBlack', 0.2]], mark = [['  ', '10px PreBlack'], ['이 나이테', '15px PreBlack', -0.5]];
    const when = year + 60 < Y1 ? '환갑은 지난 ' : year + 60 === Y1 ? '환갑은 올해, ' : '환갑은 ';
    const hg = [TX(when, 12.5, 'Bold', -0.25), NUM(year + 60, 19, 9), TX('년', 12.5, 'Bold', -0.25)], room = 2 * CL * G.rApex(yT + 190);
    // where the ring is too narrow for the 환갑 note beside the year, the note shortens; where even that would touch the year it is left to the row that already names it
    const hgShort = [TX('환갑 ', 12.5, 'Bold', -0.25), NUM(year + 60, 19, 9)], wMine = runWidth(ctx, mine), wMark = runWidth(ctx, mark);
    const read = [['  ', '8px PreBlack'], TX(g.ko, 13.5, 'Bold', -0.3)], wRead = runWidth(ctx, read);      // how the two characters are read, where the row has room for it
    if (narrow) { const segs = wMine + wRead + wMark <= room ? [...mine, ...read, ...mark] : wMine + wMark <= room ? [...mine, ...mark] : mine; block(ctx, G, segs, yT + 190, W / 2, fg, { align: 'center' }); }
    else {
      const note = [hg, hgShort].find((x) => wMine + wMark + runWidth(ctx, x) + 16 <= room) || [hg, hgShort].find((x) => wMine + runWidth(ctx, x) + 16 <= room) || null, wNote = note ? runWidth(ctx, note) + 16 : 0;
      const withMark = !note || wMine + wMark + wNote <= room, withRead = withMark && wMine + wRead + wMark + wNote <= room;
      block(ctx, G, withRead ? [...mine, ...read, ...mark] : withMark ? [...mine, ...mark] : mine, yT + 190, M, fg);
      if (note) t(note, yT + 189, W - M, { align: 'right' });
    }
    // opened rings inside mine: the year and its two characters, then how long ago and who stands there. A line never turns further than
    // 38 degrees to each side: it shortens first (two names, one name, a count), and the pith above is sized so that the shortest always fits.
    const LIM = 38 * Math.PI / 180;
    for (const k of inner) {
      const y = year - 12 * k, n = gz(y), [r0] = G.edge[y], c = n.pal.fg, small = r0 < 100, rA = r0 + (small ? 30 : 31), rB = r0 + (small ? 11 : 12);
      const l1 = small ? [[String(y), '25px N9', 0.3], [' ', '6px PreBlack'], [n.stem + n.branch, '17px SerifBlack', 0.2]] : [[String(y), '31px N9', 0.3], [' ', '7px PreBlack'], [n.stem + n.branch, '21px SerifBlack', 0.2]];
      const l1r = [...l1, ['  ', '8px PreBlack'], TX(n.ko, small ? 12.5 : 13.5, 'Bold', -0.3)];      // with the reading, where the line has room for it
      const rel = AGO[k] + (k === 1 ? ' · 띠동갑' : k === 5 ? ' · 같은 색' : ''), a = model.namesOf[y] || [], best = L.best(y);
      const says = [namesLine(y)]; if (a.length) { if (short(best)) says.push(best.n + (a.length > 1 ? ` 외 ${a.length - 1}` : '')); says.push(countLine(y)); }
      const cands = says.map((x) => [sm(rel, 'Black'), sm('    ' + x)]);
      const wedge = (segs, r) => runWidth(ctx, segs) <= 2 * CL * r, wide = (segs, r) => runWidth(ctx, segs) <= 2 * LIM * r, mid = (segs, r) => { const w = runWidth(ctx, segs); arcRun(ctx, segs, G.cx, G.cy, r, 0, c, { phi: -w / (2 * r) }); };
      link(ctx, U.year?.(y), { label: `${y}년 ${n.ko}년 나이테, ${rel}, ${a.length ? `이름 ${a.length}개` : NONE}` }, () => {
        const left = r0 > 150 && wedge(l1, rA) && cands.some((x) => wedge(x, rB));      // both lines from the left margin, or both centred
        if (left) { block(ctx, G, wedge(l1r, rA) ? l1r : l1, G.cy - rA, M, c); put(ctx, G, cands.find((x) => wedge(x, rB)), rB, M, c); }
        else { const top = [l1r, l1].find((x) => wide(x, rA)) || l1; if (small) mid(top, rA); else block(ctx, G, top, G.cy - rA, W / 2, c, { align: 'center' }); mid(cands.find((x) => wide(x, rB)) || cands[cands.length - 1], rB); }
        if (U.year) hitArc(ctx, G, r0 + 28, -CL * 1.3, CL * 1.3, 56);
      });
    }
    // the pith: everything born before the first ring. Deep in the tree it is drawn large, so there it carries its name and leads to its page
    if (G.pith >= 46 && model.old && model.old.length) {
      const n = model.old.length, two = model.old.slice().sort((p, q) => p.r - q.r).filter(short).slice(0, 2).map((x) => x.n), href = U.pith || (U.home != null ? U.home + 'pith/' : null);
      link(ctx, href, { label: `고갱이: ${Y0 - 1}년과 그 전에 태어난 이름 ${n}개` }, () => {
        if (G.pith >= 150) {      // a cap of the disc shows: two lines on its grain, as on the opened rings
          const l1 = [['고갱이', '25px PreBlack', -0.9], [' ', '17px PreBlack'], [String(Y0 - 1), '31px N9', 0.3], AIR(5), ['년과 그 전', '15px PreBlack', -0.5]], rel = sm('첫 나이테보다 먼저 태어난 이름', 'Black'), r2 = G.pith - 57;
          // the second line names two of them while it keeps within 38 degrees of the apex; on a smaller disc it only counts them
          const count = [sm(' ', 'Black'), NUM(n, 13.5), sm('개', 'Black')], l2 = [[rel, sm('    ' + two.join(', ') + (n > two.length ? ` 외 ${n - two.length}` : ''))], [rel, ...count], [sm('먼저 태어난 이름', 'Black'), ...count]].find((x, i) => i === 2 || runWidth(ctx, x) <= 2 * LIM * r2);
          for (const [segs, r] of [[l1, G.pith - 38], [l2, r2]]) { const w = runWidth(ctx, segs); arcRun(ctx, segs, G.cx, G.cy, r, 0, BONE, { phi: -w / (2 * r) }); }
          if (href) hitArc(ctx, G, G.pith - 40, -CL * 1.3, CL * 1.3, 64);
        } else {      // the whole disc shows: its name across the heart, set straight
          const big = G.pith >= 74;
          flat(ctx, [['고갱이', `${big ? 21 : 16}px PreBlack`, big ? -0.8 : -0.6]], G.cx, G.cy + (big ? -2 : 5.5), BONE);
          if (big) flat(ctx, [[String(Y0 - 1), '13.5px N8', 0.2], ['년과 그 전  ·  이름 ', '11.5px PreBold', -0.2], [String(n), '13.5px N8', 0.2], ['개', '11.5px PreBold', -0.2]], G.cx, G.cy + 16, BONE);
          if (href) hitArc(ctx, G, G.pith / 2, -3.1, 3.1, G.pith);
        }
      });
    }
    return { G, h };
  }
  return { drawRay };
}
