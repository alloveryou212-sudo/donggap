// A year's ring, opened. Two parts: the face of the ring (hero) and the names standing on it.
import { gz, eun, numAdj, numCount, yearKo } from '../ganzhi.js';
import { W, H, M, SIDE, CL, PITH, T, TX, NUM, HJ, AIR, put, arcRun, block, flat, onArc, atPhiUpright, grainLine, capsule, capsulePhi, capLabel, arrowDown, arrowNE, chev, rayX, xEnd, runWidth, link, hitArc, startPhi, endTop } from '../kit.js';

export const YT = 56, HB = 612, BELOW = H - YT - HB;   // the opened ring starts 56pt down and is 612pt tall on a phone; 176pt of older rings show below it

// how much of an arc at radius r is ours: inside the wedge and inside the page margins
// top: how high the type stands (see endTop in the kit): its upper corners are what must keep inside the margins
export function avail(G, r, top = 0) {
  if (!(r > 1)) return 0;
  const a0 = Math.max(-CL, Math.asin(Math.max(-1, (M - G.cx) / (r + top)))), a1 = Math.min(CL, Math.asin(Math.min(1, (W - M - G.cx) / (r + top))));
  return (a1 - a0) * r;
}

export function createYear(L) {
  const { model } = L, Y1 = L.Y1;
  // a ring can hold hundreds of names: the opened ring sets the best-ranked dozen in large type (가나다순), the page lists the rest below it
  const shown = (y) => (model.showOf && model.showOf[y]) || model.namesOf[y] || [];

  function stage(ctx, year, U = {}, hb = HB) {
    const g = gz(year), G = L.geom(year, YT, hb);
    ctx.fillStyle = g.pal.bg; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, YT + hb + BELOW);
    L.paintRings(ctx, G, { bark: true, cut: YT + hb + BELOW });
    if (year + 1 > Y1) {
      const rm = (G.rOf(year + 1.5) + G.rOf(year + 0.5)) / 2 - 2.6, n = gz(year + 1), INK = '#0E0D0B';
      put(ctx, G, [NUM(year + 1), ['  ', '8px PreSemiBold'], HJ(n.stem + n.branch), TX('  ' + n.ko)], rm, M, INK); put(ctx, G, [TX('아직 자라지 않은 나이테')], rm, W - M, INK, { align: 'right' });
    } else L.ringLabel(ctx, G, year + 1, { chev: 'up', href: U.year?.(year + 1) });
    if (year - 1 >= L.Y0) L.ringLabel(ctx, G, year - 1, { chev: 'down', href: U.year?.(year - 1) });
    else pithLabel(ctx, G, g.pal.fg, U.pith);
    return { G, g, bg: g.pal.bg, fg: g.pal.fg };
  }
  // Inside the first ring the next stop is the pith: everything born before the tree's first year. A ring label names the ring it leads to;
  // the pith is a dot too small to carry one, so its label stands straight just above it, with the same chevron, and leads to its page.
  function pithLabel(ctx, G, fg, href) {
    const old = model.old || []; if (!old.length) return;
    const n = old.length, first = old.slice().sort((p, q) => p.r - q.r).find((x) => Array.from(x.n).length <= 12);
    const segs = [TX('고갱이', 13.5, 'Black', -0.3), TX('   '), NUM(L.Y0 - 1), TX('년과 그 전   ·   '), ...(first && n > 1 ? [TX(first.n + ' 외 '), NUM(n - 1)] : first ? [TX(first.n)] : [TX('이름 '), NUM(n), TX('개')])];
    const w = runWidth(ctx, segs), y = G.cy - PITH - 14, xc = G.cx + 7.5;
    link(ctx, href, { label: `고갱이: ${L.Y0 - 1}년과 그 전에 태어난 이름 ${n}개` }, () => {
      chev(ctx, xc - w / 2 - 9.5, y - 4.2, 3.6, false, fg);
      flat(ctx, segs, xc, y, fg);
      // one target for the label and the dot under it: a band from over the label to under the dot (an arc of so large a radius that it is straight)
      if (href && ctx.hit) { const R = 6000, half = (w + 15 + 24) / 2; ctx.hit(G.cx, G.cy - 13 + R, R, -half / R, half / R, 62); }
    });
  }

  // names stand around the heart, on the innermost arc of my ring
  function nameStrip(ctx, G, fg, year, yApex) {
    const names = shown(year), all = L.cnt(year), r = G.rApex(yApex); if (!names.length || !(r > 1)) return;
    const f = '16px PreBlack', span = (deg, rr) => Math.min(2 * (deg * Math.PI / 180) * rr, W - 2 * M - 24), lim = span(25, r);
    const more = (k) => (all > k ? [[`   외 ${all - k}`, '13.5px PreBold', -0.3]] : []), centre = (segs, rr) => arcRun(ctx, segs, G.cx, G.cy, rr, 0, fg, { phi: -runWidth(ctx, segs) / (2 * rr) });
    for (let k = Math.min(3, names.length); k >= 1; k--) {
      const segs = []; names.slice(0, k).forEach((n, i) => { if (i) segs.push(['   ·   ', '16px PreBlack', 0]); segs.push([n.n, f, -0.5]); });
      segs.push(...more(k));
      if (runWidth(ctx, segs) <= lim) return centre(segs, r);
    }
    // Even the first name alone is too long for this arc (deep in the tree it is short). A name is not cut while there is another way:
    // smaller on one line, then on two lines (each within 30 degrees of the apex), and only then shortened.
    const nm = names[0].n, sm = (s) => [[s, '13.5px PreBlack', -0.4]], one = [...sm(nm), ...more(1)];
    if (runWidth(ctx, one) <= span(30, r)) return centre(one, r);
    const r1 = r + 9, r2 = r - 9, wd = (s) => runWidth(ctx, sm(s));
    // of the splits that fit, one whose outer line is the longer (the grain narrows toward the heart, and so should the name), then the most even
    const even = (p) => Math.abs(wd(p[0]) - wd(p[1])), funnel = (p) => (wd(p[0]) >= wd(p[1]) ? 0 : 1);
    const pair = splits(nm).filter(([a, b]) => wd(a) <= span(30, r1) && runWidth(ctx, [...sm(b), ...more(1)]) <= span(30, r2)).sort((p, q) => funnel(p) - funnel(q) || even(p) - even(q))[0];
    if (pair) { centre(sm(pair[0]), r1); return centre([...sm(pair[1]), ...more(1)], r2); }
    let c = Array.from(nm); while (c.length > 4 && runWidth(ctx, [...sm(c.join('') + '…'), ...more(1)]) > span(30, r)) c.pop();
    return centre([...sm(c.join('') + '…'), ...more(1)], r);
  }
  function nearest(year) { let up = null, dn = null; for (let y = year + 1; y <= Y1 && !up; y++) if (L.cnt(y)) up = y; for (let y = year - 1; y >= L.Y0 && !dn; y--) if (L.cnt(y)) dn = y; return { up, dn }; }

  function drawHero(ctx, year, U = {}) { const st = stage(ctx, year, U); heroContent(ctx, st.G, year, U); return st.G; }
  function heroContent(ctx, G, year, U = {}, o = {}) {
    const g = gz(year), bg = g.pal.bg, fg = g.pal.fg, t = T(ctx, G, fg), k = L.cnt(year);
    const fits = (segs, yApex, x) => { const r = G.rApex(yApex), a = startPhi(ctx, G, segs, r, x); return a + runWidth(ctx, segs) / r <= CL + 0.02; };      // set from x (or from the left ray), does the run end before the right ray
    // One left edge for the whole face of the ring. Where the grain is wide enough that a line starting at the page margin turns no more than
    // 30 degrees (rings from about 1990 outward), every line starts at the margin, like the lines above it, and the arrow stands at the right margin.
    // Deeper in, the upper lines keep to the wedge and the last block is centred. (Before, the last lines stepped in along the ray: 20, 20, 37, 51.)
    const atMargin = Math.asin(Math.min(1, (W / 2 - M) / G.rApex(562))) <= 30 * Math.PI / 180, wide = atMargin ? { free: true } : {};
    // the year and the age line under it start at the margin together while the margin is at (or within 4 degrees of) the left ray there; further in, both keep to the ray
    const upper = atMargin || Math.asin(Math.max(-1, (M - G.cx) / G.rApex(477))) >= -(CL + 0.07);
    if (!o.noBrand) L.brandRow(ctx, G, fg, YT + 30, { home: U.home, source: U.source });
    L.bigPair(ctx, G, g, fg, 268, 172, 91);
    grainLine(ctx, G, 300, fg, 1.1);
    t([[g.ko + '년', '31px PreBlack', -1.3]], 343, M);
    t([[`${g.el.adj} ${g.animal}의 해`, '15px PreBold', -0.35]], 343, W - M, { align: 'right', free: true });
    t([HJ(g.stem, 12.5), TX(`${eun(g.ko[0])} ${g.el.why},  `, 11.5, 'SemiBold', -0.2), HJ(g.branch, 12.5), TX(`${eun(g.ko[1])} ${g.animal}`, 11.5, 'SemiBold', -0.2)], 322, W - M, { align: 'right', free: true });
    grainLine(ctx, G, 366, fg, 1.1);
    block(ctx, G, [[String(year), '104px N9', -0.5], AIR(14), ['년생', '23px PreBlack', -0.8]], 452, M, fg, upper ? { free: true } : {});
    const n = Y1 - year;      // this year's ring is the first under the bark, so a ring n years in is the (n + 1)th
    // deep in the tree the wedge is narrow, and the page margin lies outside it: there the line starts at the left ray, under the year
    const age = n > 0 ? [TX('올해 ', 12.5, 'SemiBold', -0.25), TX(numCount(n) + ' 살', 12.5, 'Black', -0.25), TX('  ·  껍질에서 ', 12.5, 'SemiBold', -0.25), TX(numAdj(n + 1) + ' 번째', 12.5, 'Black', -0.25), TX(' 나이테', 12.5, 'SemiBold', -0.25)] : [TX('껍질 바로 안쪽, ', 12.5, 'SemiBold', -0.25), TX('올해의 나이테', 12.5, 'Black', -0.25)];
    t(age, 477, M, { free: upper });      // further in: from the ray, or centred if it cannot fit
    grainLine(ctx, G, 496, fg, 1.1);
    if (k) {
      link(ctx, U.names, { label: `${year}년에 태어나 AI가 아직 추천하는 이름 ${k}개 보기` }, () => {
        const r2 = G.rApex(562), head = (s) => [[['아직 추천하는 이름 ', `${s}px PreBlack`, -1.1 * s / 27]], [[String(k), `${Math.round(s * 37 / 27 * 2) / 2}px N9`, 0]], [['개', `${s}px PreBlack`, -1.1 * s / 27]]];
        const wHead = (s) => head(s).reduce((a, seg) => a + runWidth(ctx, seg), 0) + 2, xArrow = W - M - 10;
        const set = (s, phi) => { for (const [i, seg] of head(s).entries()) phi = arcRun(ctx, seg, G.cx, G.cy, r2, 0, fg, { phi }).phi1 + (i === 1 ? 2 / r2 : 0); };
        const a0 = startPhi(ctx, G, head(27)[0], r2, M, false, Math.PI / 2);
        if (atMargin && G.cx + r2 * Math.sin(a0 + wHead(27) / r2) + 14 <= xArrow - 8.64) {      // the heading and its arrow share the line while a clear third of an em stays between them (the last glyph leans toward the arrow)
          t([TX('같은 나이테에 서서, AI가', 12.5, 'SemiBold', -0.25)], 526, M, wide);
          set(27, a0);
          onArc(ctx, G, G.rApex(552), xArrow, () => arrowDown(ctx, 0, 0, 12, fg, 2.4), true);
        } else {      // a tight ring: both lines are centred on the apex, the heading as large as 27 degrees to each side allow, and the arrow goes under it
          let s = 27; while (s > 21 && wHead(s) > 2 * (27 * Math.PI / 180) * r2) s -= 0.5;
          t([TX('같은 나이테에 서서, AI가', 12.5, 'SemiBold', -0.25)], 526, W / 2, { align: 'center' });
          set(s, -wHead(s) / (2 * r2));
          onArc(ctx, G, G.rApex(599), W / 2, () => arrowDown(ctx, 0, 0, 10, fg, 2.2), true);
        }
        nameStrip(ctx, G, fg, year, 636);
        if (U.names) { const half = atMargin ? Math.asin(Math.min(1, (W / 2 - M) / G.rApex(590))) : CL; hitArc(ctx, G, G.rApex(590), -half, half, 130); }
      });
    } else {
      // an empty ring is not a dead end
      const none = [['이름이 없습니다.', '27px PreBlack', -1.1]];
      t([TX('이 해에 태어나 AI가 아직 추천하는', 12.5, 'SemiBold', -0.25)], 526, atMargin ? M : W / 2, atMargin ? wide : { align: 'center' });
      t(none, 562, atMargin ? M : W / 2, atMargin ? wide : { align: 'center' });
      const { up, dn } = nearest(year), r = G.rApex(624);
      // the nearest rings that hold names, as capsules of the page's one size (36 tall, 13.5 type). Each says as much as the arc lets it:
      // the year with its first name, the year with a count, or the year alone, so the row never wraps further than 30 degrees to each side.
      const cs = (s) => [[s, '13.5px PreBlack', -0.4]], said = [
        (y) => { const b = L.best(y), more = L.cnt(y) - 1, nm = Array.from(b.n); return [NUM(y, 15), ...cs('  ' + (nm.length > 13 ? nm.slice(0, 12).join('') + '…' : b.n) + (more ? ` 외 ${more}` : ''))]; },
        (y) => [NUM(y, 15), ...cs(`  이름 ${L.cnt(y)}개`)],
        (y) => [NUM(y, 15)]];
      const near = []; if (up) near.push([true, up]); if (dn) near.push([false, dn]);
      if (near.length) {
        const room = Math.min(2 * (30 * Math.PI / 180) * r, W - 2 * M);
        let items, ws, tot;
        for (const say of said) { items = near.map(([dirUp, y]) => [say(y), dirUp, y]); ws = items.map(([s]) => runWidth(ctx, s) + 42); tot = ws.reduce((a, b) => a + b, 0) + (items.length - 1) * 8; if (tot <= room) break; }
        let ph = -tot / (2 * r);
        items.forEach(([s, dirUp, y], i) => {
          const a0 = ph, a1 = ph + ws[i] / r;
          link(ctx, U.year?.(y), { label: `${y}년 나이테로: ${L.cnt(y) ? `이름 ${L.cnt(y)}개` : '이름 없음'}` }, () => {
            capsulePhi(ctx, G, r, a0, a1, 36, bg, fg);
            arcRun(ctx, s, G.cx, G.cy, r - 4.8, 0, fg, { phi: a0 + 27 / r });
            atPhiUpright(ctx, G, r, a0 + 15.5 / r, () => chev(ctx, 0, 0, 3.8, dirUp, fg, 1.6));      // upright: turned with the capsule it reads as a slanted tick
          });
          ph = a1 + 8 / r;
        });
        t([TX('가까운 나이테')], 593, W / 2, { align: 'center' });
      }
    }
    return G;
  }

  // ---------- the names. Laid out from the bottom of the ring upward, because the grain is tightest there.
  const NAME1 = [34, -1.4], NAME2 = [25, -0.95];
  const nameSegs = (s, size) => [[s, `${size}px PreBlack`, size >= 30 ? -1.4 : -0.95 * size / 25]];
  function splits(name) {
    const out = [], i = name.indexOf(': '); if (i > 0) out.push([name.slice(0, i + 1), name.slice(i + 2)]);
    const ws = name.split(' ');
    for (let k = 1; k < ws.length; k++) out.push([ws.slice(0, k).join(' '), ws.slice(k).join(' ')]);
    return out;
  }
  // choose how a name is set, given the radius of the line under it (rMeta). Returns { lines: [[text, size, rBaseline]], h: height above the meta baseline }
  function fitName(ctx, G, name, rMeta) {
    const w = (s, size) => runWidth(ctx, nameSegs(s, size)), room = (r, size) => avail(G, r, size * 0.76) - 2;      // 0.76 em: how high Hangul stands in this face; the upper corners of a line are what must keep inside
    const r1 = rMeta + 21;
    if (w(name, 34) <= room(r1, 34)) return { lines: [[name, 34, r1]], top: 60 + 21 };
    // two lines: the most even split that fits; if none fits at 25, the split that needs the least shrinking
    let best = null;
    for (const [a, b] of splits(name)) {
      const rb = rMeta + 21, ra = rMeta + 49, fa = room(ra, 25) / w(a, 25), fb = room(rb, 25) / w(b, 25), f = Math.min(fa, fb, 1);
      const score = f * 1000 - Math.abs(w(a, 25) - w(b, 25)) * (f >= 1 ? 1 : 0.2) + (name.indexOf(': ') > 0 && a.endsWith(':') ? 40 : 0);
      if (!best || score > best.score) best = { score, a, b, f };
    }
    if (best && best.f >= 0.68) { const size = Math.floor(25 * best.f * 2) / 2, gap = 28 * size / 25; return { lines: [[best.a, size, rMeta + 21 + gap], [best.b, size, rMeta + 21]], top: 56 + gap + 21 }; }
    // one unbreakable or very long name: shrink one line, and cut it only if it would go under 17pt
    const f = room(r1, 34) / w(name, 34);
    if (f >= 0.5) return { lines: [[name, Math.floor(34 * f * 2) / 2, r1]], top: 60 + 21 };
    const chars = Array.from(name); let cut = chars.length; while (cut > 4 && w(chars.slice(0, cut).join('') + '…', 17) > room(r1, 17)) cut--;
    return { lines: [[chars.slice(0, cut).join('') + '…', 17, r1]], top: 60 + 21 };
  }
  const metaL = (it) => [TX('AI 추천 ' + it.cat + ' '), NUM(it.r), TX('위')];      // the rank is how often AI recommends the name in that GenRank category: said so, every time
  const metaR = (it) => [NUM(it.y), TX((it.c ? ' 무렵' : '') + (it.b ? ' ' + it.b : '') + (it.src ? ' · 근거 ' + it.src : it.qid ? ' · 근거 Wikidata' : ''))];
  // header of the names part: 간지, the line about 가나다순, and, where the ring holds more names than are drawn, a line that says which ones were
  const headOf = (year) => (L.cnt(year) > shown(year).length ? 284 : 264);
  const CTRL_ALL = [['card', '카드 저장', true], ['ics', '생일 달력', true], ['ray', '띠동갑 · 환갑', false]];
  const ctrlSegs = (s) => [[s, '13.5px PreBlack', -0.4]];
  // controls sit at the bottom of the ring, where the grain is tightest: as many capsules per row as the wedge holds
  function layoutControls(ctx, Gp, rIn, U = {}) {
    const CTRL = CTRL_ALL.filter(([key]) => U[key]); if (!CTRL.length) return { rows: [], rTop: rIn + 4 };
    const lw = CTRL.map(([, label]) => runWidth(ctx, ctrlSegs(label))), r1 = rIn + 40, room1 = 2 * r1 * Math.sin(CL) + 12;
    const sum = lw.reduce((a, b) => a + b, 0), gaps = (CTRL.length - 1) * 8;
    if (sum + CTRL.length * 6 + gaps <= room1) {      // one row: the room that is left is shared out as padding
      const pad = Math.min(24, (room1 - sum - gaps) / CTRL.length);
      return { rows: [{ r: r1, items: CTRL.map(([key, label, solid], i) => ({ key, label, solid, w: lw[i] + pad })) }], rTop: r1 };
    }
    const items = CTRL.map(([key, label, solid], i) => ({ key, label, solid, w: lw[i] + 22 })), rows = [];
    let r = r1, rest = items.slice();
    while (rest.length) {
      const room = 2 * r * Math.sin(CL) + 12; let n = 0, w = 0;
      while (n < rest.length && w + rest[rest.length - 1 - n].w + (n ? 8 : 0) <= room) { w += rest[rest.length - 1 - n].w + (n ? 8 : 0); n++; }
      if (!n) n = 1;
      rows.push({ r, items: rest.slice(-n) }); rest = rest.slice(0, rest.length - n); r += 44;      // the last controls go lowest
    }
    return { rows, rTop: r - 44 };
  }
  function layoutNames(ctx, year, U = {}) {
    const list = shown(year);
    // only rIn matters here: radii are measured up from the ring's inner edge
    const rIn = L.geom(year, YT, HB).rIn, Gp = { cx: W / 2 }, ctrl = layoutControls(ctx, Gp, rIn, U);
    const run = (rStart) => {
      let r = rStart; const rows = [];
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i], rBottom = r, lw = runWidth(ctx, metaL(it)), rw = runWidth(ctx, metaR(it));
        const stacked = lw + rw + 13 + 30 > avail(Gp, rBottom + 15);
        const rMeta = rBottom + 15 + (stacked ? 16 : 0), fit = fitName(ctx, Gp, it.n, rMeta);
        const rTop = rMeta + fit.top;
        rows.unshift({ it, rBottom, rMeta, stacked, fit, rTop, rKind: rTop - 24 });
        r = rTop;
      }
      return { rows, rTop: r };
    };
    const r0 = ctrl.rTop + 76, HEAD = headOf(year); let lay = run(r0);
    const need = HEAD - YT + lay.rTop - rIn;
    if (need < HB) { lay = run(r0 + (HB - need)); if (HEAD - YT + lay.rTop - rIn > HB + 0.01) lay = run(r0 + (HB - need) - (HEAD - YT + lay.rTop - rIn - HB)); }   // few names: they start right under the header, and the room is left above the controls
    const hb = Math.max(HB, HEAD - YT + lay.rTop - rIn);
    return { rows: lay.rows, hb, rIn, ctrl };
  }
  function drawNames(ctx, year, U = {}) {
    const lay = layoutNames(ctx, year, U), st = stage(ctx, year, U, lay.hb);
    L.brandRow(ctx, st.G, st.fg, YT + 30, { home: U.home, source: U.source });
    grainLine(ctx, st.G, 100, st.fg, 1.1);
    namesContent(ctx, st.G, year, U, lay);
    return { G: st.G, h: YT + lay.hb + BELOW };
  }
  function namesContent(ctx, G, year, U = {}, lay) {
    const g = gz(year), bg = g.pal.bg, fg = g.pal.fg, t = T(ctx, G, fg);
    const R = (r) => G.cy - r;      // radius -> y on the centre line
    const c1 = t([[g.stem + g.branch, '36px SerifBlack', -1.2]], 146, M);
    const c2 = arcRun(ctx, [[String(year), '27px N9', 0]], G.cx, G.cy, G.rApex(146), 0, fg, { phi: c1.phi1 + 10 / G.rApex(146) });
    arcRun(ctx, [TX(`${g.ko}년 · ${g.el.adj} ${g.animal}`, 12.5, 'Bold', -0.25)], G.cx, G.cy, G.rApex(146), 0, fg, { phi: c2.phi1 + 9 / G.rApex(146) });
    t([TX('이름 ', 11.5, 'Bold', -0.2), NUM(L.cnt(year)), TX('개', 11.5, 'Bold', -0.2)], 146, W - M, { align: 'right' });
    grainLine(ctx, G, 166, fg, 1.1);
    t([['동갑이니까,', '29px PreBlack', -1.2]], 207, M);
    t([['위아래 없이 가나다순.', '29px PreBlack', -1.2]], 242, M);
    const all = L.cnt(year), drawn = lay.rows.length, HEAD = headOf(year);
    if (all > drawn) t([TX(`AI 추천 순위가 앞선 ${numCount(drawn)} 이름을 먼저 그렸습니다. 나머지 `), NUM(all - drawn), TX('개는 아래에.')], 265, M);
    const top = lay.rows.length ? lay.rows[0].rTop : G.rApex(HEAD);
    grainLine(ctx, G, R(top), fg, 1.1);
    lay.rows.forEach((row, i) => {
      const { it, rMeta, stacked, fit, rKind, rBottom } = row;
      ctx.beginGroup?.('name');
      put(ctx, G, [TX(it.k, 11.5, 'Black', -0.2)], rKind, M, fg);
      link(ctx, U.name?.(it), { label: it.n }, () => { for (const [s, size, rr] of fit.lines) put(ctx, G, nameSegs(s, size), rr, M, fg); });
      const rL = stacked ? rMeta : rMeta, rR = stacked ? rMeta - 16 : rMeta;
      const a = link(ctx, U.genrank?.(it), { label: `GenRank에서 ${it.n} 보기: AI 추천 ${it.cat} ${it.r}위`, ext: true }, () => {
        const a = put(ctx, G, metaL(it), rL, M, fg);
        onArc(ctx, G, a.r, xEnd(G, a) + 4.5, () => arrowNE(ctx, 0, -0.5, 8, fg, 1.3));
        hitArc(ctx, G, rL + 4, a.phi0, a.phi1 + 16 / rL, 26);
        return a;
      });
      const href = U.basis?.(it);
      link(ctx, href, { label: `${it.n}: ${yearKo(it.y)}${it.c ? ' 무렵' : ''}${it.b ? ' ' + it.b : ''}, 근거 보기`, ext: true }, () => {
        if (stacked) { const b = put(ctx, G, metaR(it), rR, M, fg); if (href) { onArc(ctx, G, b.r, xEnd(G, b) + 4.5, () => arrowNE(ctx, 0, -0.5, 8, fg, 1.3)); hitArc(ctx, G, rR + 4, b.phi0, b.phi1 + 16 / rR, 22); } }
        else { const xr = rayX(G, rR, 1), b = put(ctx, G, metaR(it), rR, xr - (href ? 13 : 0), fg, { align: 'right', free: true }); if (href) { onArc(ctx, G, rR, xr - 9, () => arrowNE(ctx, 0, -0.5, 8, fg, 1.3)); hitArc(ctx, G, rR + 4, b.phi0 - 4 / rR, b.phi1 + 14 / rR, 26); } }
      });
      if (i < lay.rows.length - 1) grainLine(ctx, G, R(rBottom), fg, 1.1);
      ctx.endGroup?.();
    });
    // controls are capsules, not rings
    for (const row of lay.ctrl.rows) {
      const tot = row.items.reduce((a, c) => a + c.w, 0) + (row.items.length - 1) * 8; let ph = -tot / (2 * row.r);
      for (const c of row.items) {
        const a0 = ph, a1 = ph + c.w / row.r, label = { card: `${year}년생 카드 저장`, ics: `${year}년 동갑 생일 달력 받기`, ray: `${year}년생의 띠동갑과 환갑 보기` }[c.key];
        link(ctx, U[c.key], { label }, () => { const b = c.solid ? capsulePhi(ctx, G, row.r, a0, a1, 36, fg) : capsulePhi(ctx, G, row.r, a0, a1, 36, bg, fg); capLabel(ctx, G, b, ctrlSegs(c.label), c.solid ? bg : fg, 4.8); });
        ph = a1 + 8 / row.r;
      }
    }
    return G;
  }
  return { stage, drawHero, heroContent, drawNames, namesContent, layoutNames, nameStrip, nearest, fitName };
}
