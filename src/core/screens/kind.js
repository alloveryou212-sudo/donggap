// One kind (영화, 음악, 책 … ten of them) read on the tree: its youngest name, its middle ring, its oldest name.
import { gz, INK, BONE, numCount, yearKo } from '../ganzhi.js';
import { W, M, SIDE, T, TX, NUM, HJ, put, arcRun, flat, grainLine, runWidth, link, hitArc, arrowNE, onArc, xEnd } from '../kit.js';
import { avail } from './year.js';
import { openTree, paintOpen } from '../open.js';
const LIM = 38 * Math.PI / 180;      // type that follows a small ring never turns further than this from upright
const AX = { cx: W / 2 };
export function createKind(L) {
  const { Y0, Y1 } = L;
  const sm = (s, w = 'SemiBold') => TX(s, 11.5, w, -0.15);
  // every way of setting words on n lines, in order
  function* groups(ws, n, from = 0) { if (n === 1) { yield [ws.slice(from).join(' ')]; return; } for (let i = from + 1; i <= ws.length - (n - 1); i++) for (const rest of groups(ws, n - 1, i)) yield [ws.slice(from, i).join(' '), ...rest]; }
  // A name is never cut. It is set on one line, then smaller, then on two lines, and so on, and its ring is opened as far as that takes.
  function nameLines(ctx, name, size, rooms) {
    const seg = (s) => [[s, `${size}px PreBlack`, -size / 30]], n = rooms.length, ws = name.split(' ');
    let best = null, bw = Infinity;
    if (ws.length >= n) for (const g of groups(ws, n)) { const w = g.map((s) => runWidth(ctx, seg(s))); if (w.every((x, i) => x <= rooms[i])) { const m = Math.max(...w); if (m < bw) { bw = m; best = g; } } }
    if (!best && n > 1 && ws.length < n) {      // one long word: it breaks where the line ends
      const ch = Array.from(name), out = []; let i = 0;
      for (let k = 0; k < n && i < ch.length; k++) { let j = i + 1; while (j < ch.length && runWidth(ctx, seg(ch.slice(i, j + 1).join(''))) <= rooms[k]) j++; out.push(ch.slice(i, j).join('')); i = j; }
      if (i >= ch.length && out.length === n) best = out;
    }
    return best && best.map(seg);
  }
  // The label of an opened ring: the year with its 간지, what the ring is, and the name or the sentence under it.
  // On a wide ring it follows the grain from the left ray; further in it is centred on the apex; and near the heart, where a line
  // on the grain would have to wrap round it, the label is set straight, and the ring is opened until the straight lines fit inside it.
  function ringPlan(ctx, y, ms, r0, year) {
    const n = gz(y), tags = ms.map((m) => m.tag).join(' · '), it = (ms.find((m) => m.it) || {}).it;
    const yr = [NUM(y, 19, 9), ['  ', '8px PreSemiBold'], HJ(n.stem + n.branch, 12.5)], rd = sm('  ' + n.ko), tg = sm('   ' + tags, 'Black');
    const heads = [{ segs: [...yr, rd, tg] }, { segs: [...yr, tg] }, { segs: [...yr, rd], own: true }, { segs: yr, own: true }];
    const age = `올해 ${numCount(year - y)} 살`, half = ['절반은 이 해까지,', '절반은 이 해부터'];
    const said = (lines) => ({ n: lines.length, make: (rooms) => { const s = lines.map((x) => [sm(x)]); return s.every((x, i) => runWidth(ctx, x) <= rooms[i]) ? s : null; } });
    const bodies = it
      ? [[1, 15], [1, 13.5], [2, 15], [2, 13.5], [2, 12.5], [3, 13.5], [3, 12.5], [4, 12.5], [5, 12.5]].map(([k, size]) => ({ n: k, make: (rooms) => nameLines(ctx, it.n, size, rooms) }))
      : [said([`${half.join(' ')} · ${age}`]), said([half[0], `${half[1]} · ${age}`]), said([half.join(' ')]), said(half), said([age])];
    const room = (r, mode) => (mode === 'left' ? avail(AX, r) : mode === 'flat' ? W - 2 * M : 2 * LIM * r), fits = (segs, r, mode) => runWidth(ctx, segs) <= room(r, mode);
    const lay = (hd, bd, mode) => {
      const rs = []; for (let i = bd.n - 1; i >= 0; i--) rs.push(r0 + 11.5 + 18 * i);      // baselines of the body, top line first
      const rT = hd.own ? rs[0] + 17 : null, rH = (rT ?? rs[0]) + 20;
      if (!fits(hd.segs, rH, mode) || (hd.own && !fits([tg], rT, mode))) return null;
      const body = bd.make(rs.map((r) => room(r, mode))); if (!body) return null;
      const lines = [[hd.segs, rH]]; if (hd.own) lines.push([[sm(tags, 'Black')], rT]); body.forEach((s, i) => lines.push([s, rs[i]]));
      let t = rH - r0 + 20.5;
      if (mode === 'flat') for (const [segs, d] of lines) t = Math.max(t, Math.hypot(d + 0.76 * Math.max(...segs.map((x) => parseFloat(x[1]))), runWidth(ctx, segs) / 2) + 6 - r0);      // the upper corners of a straight line reach the ring's outer edge first
      return { lines, mode, t };
    };
    const modes = r0 > 150 ? ['left', 'centre'] : ['centre'];
    for (const mode of modes) for (const hd of heads.slice(0, 2)) { const p = lay(hd, bodies[0], mode); if (p) return p; }      // the plain label: two lines, nothing left out
    if (r0 <= 150) {
      let best = null;
      heads.forEach((hd, hi) => bodies.forEach((bd, bi) => { const p = lay(hd, bd, 'flat'); if (!p) return; const cost = p.t + 8 * (p.lines.length - 2) + 0.5 * bi + [0, 3, 0, 3][hi]; if (!best || cost < best.cost) best = { ...p, cost }; }));
      if (best) return best;
    }
    for (const bd of bodies) for (const mode of modes) for (const hd of heads) { const p = lay(hd, bd, mode); if (p) return p; }
    return { lines: [[yr, r0 + 31.5], [[[it ? it.n : age, '12.5px PreBlack', -0.4]], r0 + 11.5]], mode: 'centre', t: 52 };
  }
  function drawKind(ctx, kind, U = {}) {
    const year = Y1, g = gz(year), fg = g.pal.fg;
    const marks = {}; const add = (y, tag, it) => { if (y >= Y0 && y < year) (marks[y] = marks[y] || []).push({ tag, it }); };
    add(kind.youngest.y, '가장 어린 이름', kind.youngest); add(kind.median, '중간 나이테', null); add(kind.oldest.y, '가장 오래된 이름', kind.oldest);
    // Under the rule the page says what it opened. The youngest name may stand on this year's ring, which is the page itself, and the oldest
    // in the pith, before the first ring: neither is an opened ring, so each gets a line of its own here, with the name whole.
    const here = kind.youngest.y >= year, deep = kind.oldest.y < Y0, parts = [here ? null : '가장 어린 이름', '중간 해', deep ? null : '가장 오래된 이름'].filter(Boolean);
    const wide = avail(AX, 600) - 6, rows = [];
    const row = (lead, what, it, tail, href, label) => {
      const head = [sm(lead, 'Black'), sm('  ' + what + '  ')], ws = (it.n + tail).split(' '), nm = (s) => sm(s, 'Black'), lines = []; let cur = [], first = true;
      const w = (a) => runWidth(ctx, [...(first ? head : []), nm(a.join(' '))]);
      for (const x of ws) { if (cur.length && w([...cur, x]) > wide) { lines.push([...(first ? head : []), nm(cur.join(' '))]); first = false; cur = [x]; } else cur.push(x); }
      lines.push([...(first ? head : []), nm(cur.join(' '))]);
      rows.push({ lines, href, label, skip: runWidth(ctx, head) });
    };
    if (here) row('올해 나이테', '가장 어린 이름', kind.youngest, '', U.year?.(kind.youngest.y), `가장 어린 이름 ${kind.youngest.n}: ${year}년 나이테`);
    rows.push({ lines: [[sm('넓힌 나이테', 'Black'), sm('  ' + parts.join(' · '))]] });
    if (deep) row('고갱이', '가장 오래된 이름', kind.oldest, ' · ' + yearKo(kind.oldest.y), U.pith || (U.home != null ? U.home + 'pith/' : null), `가장 오래된 이름 ${kind.oldest.n}, ${yearKo(kind.oldest.y)}: 고갱이`);
    const HBme = 212 + 17 * (rows.reduce((k, rw) => k + rw.lines.length, 0) - 1) + 20;
    // a ring's radius depends only on the rings inside it, so the labels are planned from the oldest ring outward and each ring is opened once
    const ys = Object.keys(marks).map(Number).sort((a, b) => a - b), opened = { [year]: HBme }, plans = {};
    for (const y of ys) opened[y] = 52;
    const tree = () => openTree(L, { cx: W / 2, top: 20, scale: 0.6, opened, future: [{ y: year + 1, t: 30 }], gap: 0 });
    let G = tree();
    for (const y of ys) { const p = plans[y] = ringPlan(ctx, y, marks[y], G.edge[y][0], year); if (Math.abs(p.t - opened[y]) > 0.01) { opened[y] = p.t; G = tree(); } }
    const h = Math.round(Math.min(Math.max(G.cy + G.pith + 30, 700), 1400));
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, h);      // outside the bark everything is sky, however wide the window
    paintOpen(ctx, L, G);
    const t = T(ctx, G, fg), n1 = gz(year + 1), rf = (G.fedge[year + 1][0] + G.fedge[year + 1][1]) / 2 - 3.4;
    put(ctx, G, [NUM(year + 1), ['  ', '8px PreSemiBold'], HJ(n1.stem + n1.branch), sm('  ' + n1.ko)], rf, M, INK, { free: true });
    put(ctx, G, [sm('아직 자라지 않은 나이테')], rf, W - M, INK, { align: 'right', free: true });
    const yT = G.cy - G.edge[year][1];
    L.brandRow(ctx, G, fg, yT + 30, { home: U.home, source: U.source });
    t([TX('나이테 읽기 · ' + kind.k, 12.5, 'Black', -0.25)], yT + 62, M);
    // the two lines of the sentence are one size: the largest at which the longer of them keeps inside the margins
    const l1 = (s) => [[kind.k + ' 이름의 절반은', `${s}px PreBlack`, -1.2 * s / 28]], l2 = (s) => [[String(kind.median), `${Math.round(s * 37 / 28 * 2) / 2}px N9`, 0.4], [' ', '5px PreBlack'], ['년 이후에 태어났습니다.', `${s}px PreBlack`, -1.2 * s / 28]];
    let s = 28; while (s > 22 && (runWidth(ctx, l1(s)) > avail(G, G.rApex(yT + 104)) || runWidth(ctx, l2(s)) > avail(G, G.rApex(yT + 140)))) s -= 0.5;
    t(l1(s), yT + 104, M - 1); t(l2(s), yT + 140, M - 1);
    // a kind gathers names from one GenRank category (분야) or from many: the line says how many, and leads to that category or to GenRank itself
    const many = kind.cats > 1, grHref = many ? U.source : U.genrankCat?.(kind);
    link(ctx, grHref, { label: many ? `GenRank ${kind.k} 분야 ${kind.cats}곳에서 고른 이름: GenRank.com 열기` : `GenRank ${kind.cat} 분야 보기`, ext: true }, () => {
      const md = (x) => TX(x, 12.5, 'SemiBold', -0.25), tail = [md('에서 태어난 해를 찾은 이름 '), NUM(kind.count.toLocaleString('en-US'), 15), md('개')], rr = G.rApex(yT + 170);
      const from = (many ? [[md(`GenRank ${kind.k} 분야 `), NUM(kind.cats, 15), md('곳')], [md('GenRank 분야 '), NUM(kind.cats, 15), md('곳')]] : [[md(`GenRank ${kind.cat} 분야`)], [md('GenRank 한 분야')]]).find((x) => runWidth(ctx, [...x, ...tail]) + 16 <= avail(G, rr)) || [md('GenRank')];
      const a = t([...from, ...tail], yT + 170, M);
      if (grHref) { onArc(ctx, G, a.r, xEnd(G, a) + 4.5, () => arrowNE(ctx, 0, -0.5, 8, fg, 1.3)); hitArc(ctx, G, a.r + 4, a.phi0, a.phi1 + 16 / a.r, 26); }
    });
    grainLine(ctx, G, yT + 188, fg, 1.1);
    let yy = yT + 212;
    for (const rw of rows) link(ctx, rw.href, { label: rw.label }, () => rw.lines.forEach((segs, i) => { const b = t(segs, yy, M); if (rw.href) hitArc(ctx, G, b.r + 4, b.phi0 + (i ? 0 : rw.skip / b.r), b.phi1, 20); yy += 17; }));
    for (const y of [...ys].reverse()) {      // from the bark inward, the order the eye and the Tab key take
      const ms = marks[y], n = gz(y), [r0, r1] = G.edge[y], c = n.pal.fg, p = plans[y], it = (ms.find((m) => m.it) || {}).it;
      link(ctx, U.year?.(y), { label: `${y}년 ${n.ko}년 나이테: ${ms.map((m) => m.tag).join(', ')}${it ? ' ' + it.n : ''}` }, () => {
        for (const [segs, r] of p.lines) { if (p.mode === 'left') put(ctx, G, segs, r, M, c); else if (p.mode === 'flat') flat(ctx, segs, G.cx, G.cy - r, c); else { const w = runWidth(ctx, segs); arcRun(ctx, segs, G.cx, G.cy, r, 0, c, { phi: -w / (2 * r) }); } }
        if (U.year) hitArc(ctx, G, (r0 + r1) / 2, -LIM, LIM, r1 - r0);
      });
    }
    return { G, h };
  }
  return { drawKind };
}
