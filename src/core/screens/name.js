// The pages that are mostly words open on the tree too. A name's page opens on the ring the name stands on; the pith's page on the pith;
// the page about how it was made on this year's ring; the page for an address that is not there on a ring that has not grown.
// Each is one short slice, drawn with the same kit as the rings, so it bleeds across a wide window the way they do.
import { gz, INK, BONE, numCount, yearKo } from '../ganzhi.js';
import { W, M, SIDE, CL, TAU, TX, NUM, HJ, AIR, put, arcRun, block, onArc, grainLine, capsulePhi, capLabel, arrowNE, runWidth, link, hitArc, xEnd, colourKey, endTop } from '../kit.js';
import { YT, avail } from './year.js';

const BELOW = 84;      // older rings showing under the opened one
const N = (n) => n.toLocaleString('en-US');
const big = (s, size, w = 'Black') => [[s, `${size}px Pre${w}`, -0.042 * size]];
const ctrlSegs = (s) => [[s, '13.5px PreBlack', -0.4]];
function splits(name) { const out = [], i = name.indexOf(': '); if (i > 0) out.push([name.slice(0, i + 1), name.slice(i + 2)]); const j = name.indexOf(' ('); if (j > 0) out.push([name.slice(0, j), name.slice(j + 1)]); const ws = name.split(' '); for (let k = 1; k < ws.length; k++) out.push([ws.slice(0, k).join(' '), ws.slice(k).join(' ')]); return out; }

export function createName(L, Yr) {
  const { model } = L, { Y0, Y1 } = L;

  // ---------- where a slice stands
  // a ring of the tree, opened hb tall (the same stage as the year's own page, with its two neighbours as ways out)
  const ringStage = (year) => (ctx, hb, U) => Yr.stage(ctx, year, U, hb);
  // the pith, opened as if it were a ring: everything born before the first one. The first rings lie above it.
  const pithStage = (ctx, hb, U = {}) => {
    const G = L.geom(Y0 - 1, YT, hb);
    ctx.fillStyle = INK; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, YT + hb + BELOW + 400);
    L.paintRings(ctx, G, { cut: YT + hb + G.rIn + 40 });
    ctx.beginPath(); ctx.arc(G.cx, G.cy, G.rOf(Y0 - 0.5), 0, TAU); ctx.fillStyle = INK; ctx.fill();
    L.ringLabel(ctx, G, Y0, { chev: 'up', href: U.year?.(Y0) });
    // the very middle of the tree: three hair rings and a point
    ctx.save(); ctx.strokeStyle = BONE; ctx.lineWidth = 0.7; for (const r of [21, 13, 6]) { ctx.beginPath(); ctx.arc(G.cx, G.cy, r, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.arc(G.cx, G.cy, 1.8, 0, TAU); ctx.fillStyle = BONE; ctx.fill(); ctx.restore();
    return { G, bg: INK, fg: BONE, below: G.rIn + 40 };
  };
  // next year's ring, which has not grown: sky, with this year's bark below it
  const skyStage = (ctx, hb) => {
    const G = L.geom(Y1 + 1, YT, hb);
    ctx.fillStyle = BONE; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, YT + hb + BELOW + 400);
    L.paintRings(ctx, G, { bark: true, cut: YT + hb + BELOW });
    return { G, bg: BONE, fg: INK };
  };

  // ---------- setting lines on the grain, top down. Every line reports how far down it reached.
  // memo: what earlier passes of the same slice decided. A slice is set several times while its height settles (see slice()), and a line that
  // fell back once (a smaller size, two lines, capsules one under the other) keeps that fall-back in later passes: otherwise two passes can
  // each undo the other's choice for ever (side by side at one height, stacked at the next).
  function pen(ctx, G, fg, memo = {}) {
    // how long a line may be at y: between the margins (or the rays), measured where the type's upper corners are, since those reach the margin first
    const room = (y, segs) => avail(G, G.rApex(y), segs ? Math.max(endTop(ctx, segs), endTop(ctx, segs, true)) : 0) - 2;
    let nth = 0; const keep = (k, v) => (memo[k] = Math.max(memo[k] ?? 0, v));      // an index into a list of sizes: it only moves on
    // a line of large type: the first size that fits from the left margin (or the left ray); if none fits, the smallest, centred on the apex
    const head = (mk, sizes, y, centre = false) => {
      const key = 'head' + nth++, from = memo[key] ?? 0;
      for (let i = from; i < sizes.length; i++) { const s = sizes[i]; if (runWidth(ctx, mk(s)) <= room(y, mk(s))) { keep(key, i); if (centre) { const w = runWidth(ctx, mk(s)), r = G.rApex(y); arcRun(ctx, mk(s), G.cx, G.cy, r, 0, fg, { phi: -w / (2 * r) }); } else put(ctx, G, mk(s), G.rApex(y), M, fg); return s; } }
      keep(key, sizes.length);
      const s = sizes[sizes.length - 1], w = runWidth(ctx, mk(s)), r = G.rApex(y); arcRun(ctx, mk(s), G.cx, G.cy, r, 0, fg, { phi: -w / (2 * r) }); return s;
    };
    const small = (segs, y, x = M, opt = {}) => put(ctx, G, segs, G.rApex(y), x, fg, opt);
    const mid = (segs, y) => { const w = runWidth(ctx, segs), r = G.rApex(y); return arcRun(ctx, segs, G.cx, G.cy, r, 0, fg, { phi: -w / (2 * r) }); };      // small type keeps to the wedge by itself
    const rule = (y) => grainLine(ctx, G, y, fg, 1.1);
    // a name in large type: one line if it fits at 34 or more, else the most even two lines, else one line made smaller
    const ONE = [64, 58, 52, 46, 42, 38, 34], TWO = [38, 34, 30, 27, 24, 21];
    const name = (s, y) => {
      if (!memo.two && !memo.cut) for (let i = memo.one ?? 0; i < ONE.length; i++) { const size = ONE[i], yb = y + Math.max(0, size - 46) * 0.7; if (runWidth(ctx, big(s, size)) <= room(yb, big(s, size))) { keep('one', i); put(ctx, G, big(s, size), G.rApex(yb), M, fg); return yb; } }
      if (!memo.cut) {
        let best = null;
        for (const [a, b] of memo.two ? [[memo.two.a, memo.two.b]] : splits(s)) for (let i = memo.two ? memo.two.i : 0; i < TWO.length; i++) {
          const size = TWO[i], ya = y - 6, yb = ya + size * 1.14;
          if (runWidth(ctx, big(a, size)) <= room(ya, big(a, size)) && runWidth(ctx, big(b, size)) <= room(yb, big(b, size))) { const score = size * 100 - Math.abs(runWidth(ctx, big(a, size)) - runWidth(ctx, big(b, size))) * 0.5; if (!best || score > best.score) best = { score, a, b, size, i, ya, yb }; break; }
        }
        if (best) { memo.two = { a: best.a, b: best.b, i: best.i }; put(ctx, G, big(best.a, best.size), G.rApex(best.ya), M, fg); put(ctx, G, big(best.b, best.size), G.rApex(best.yb), M, fg); return best.yb; }
      }
      let size = memo.cut ?? 32; while (size > 17 && runWidth(ctx, big(s, size)) > room(y, big(s, size))) size -= 1;
      memo.cut = size;
      let text = s; if (runWidth(ctx, big(s, size)) > room(y, big(s, size))) { const ch = Array.from(s); let cut = ch.length; while (cut > 4 && runWidth(ctx, big(ch.slice(0, cut).join('') + '…', size)) > room(y, big(s, size))) cut--; text = ch.slice(0, cut).join('') + '…'; }
      put(ctx, G, big(text, size), G.rApex(y), M, fg); return y;
    };
    // an outbound link in small type, with its arrow
    const out = (href, label, segs, y) => link(ctx, href, { label, ext: true }, () => { const a = small(segs, y); if (href) { onArc(ctx, G, a.r, xEnd(G, a) + 4.5, () => arrowNE(ctx, 0, -0.5, 8, fg, 1.3)); hitArc(ctx, G, a.r + 4, a.phi0, a.phi1 + 16 / a.r, 26); } return a; });
    // capsules: side by side while the wedge holds them, else one under the other. Returns the last row's y.
    const caps = (items, y, bg) => {
      items = items.filter((c) => c.href); if (!items.length) return y - 44;
      const ws = items.map((c) => runWidth(ctx, ctrlSegs(c.label)) + 30), rows = [], r0 = G.rApex(y);
      if (!memo.stacked && ws.reduce((a, b) => a + b, 0) + (items.length - 1) * 8 <= 2 * r0 * Math.sin(CL) + 12) rows.push(items.map((c, i) => ({ ...c, w: ws[i] }))); else { memo.stacked = items.length > 1; items.forEach((c, i) => rows.push([{ ...c, w: ws[i] }])); }
      rows.forEach((row, k) => {
        const r = G.rApex(y + k * 44), tot = row.reduce((a, c) => a + c.w, 0) + (row.length - 1) * 8; let ph = -tot / (2 * r);
        for (const c of row) { const a0 = ph, a1 = ph + c.w / r; link(ctx, c.href, { label: c.aria || c.label }, () => { const b = c.solid ? capsulePhi(ctx, G, r, a0, a1, 36, fg) : capsulePhi(ctx, G, r, a0, a1, 36, bg, fg); capLabel(ctx, G, b, ctrlSegs(c.label), c.solid ? bg : fg, 4.8); }); ph = a1 + 8 / r; }
      });
      return y + (rows.length - 1) * 44;
    };
    return { head, small, mid, rule, name, out, caps, room, keep };
  }
  // A slice is as tall as its lines need. It is set at a first height to learn that, and again at the height it asked for: a taller ring has a
  // wider grain, so the lines may fall differently the second time. The first two passes are free; from the third on, what a pass decided
  // stays decided (memo), so the height can only settle. The slice that is returned is always one that was drawn at the height it reports.
  // Deep in the tree the last line keeps 170pt of radius under it.
  function slice(mk, stage, content, U = {}) {
    let hb = 400, ctx, st, end, memo = {}, settled = false, passes = 0;
    const need = () => Math.max(end + 34 - YT, 170 + end - YT - st.G.rIn);
    for (let i = 0; i < 12 && !settled; i++) {
      if (i < 2) memo = {};
      ctx = mk(); st = stage(ctx, hb, U); end = content(ctx, st, U, memo); passes++;
      if (Math.abs(need() - hb) < 0.5) settled = true; else hb = need();
    }
    if (!settled) { hb = Math.max(hb, need()); ctx = mk(); st = stage(ctx, hb, U); end = content(ctx, st, U, memo); hb = Math.max(hb, need()); passes++; }      // never seen; kept so that a drawing and its height cannot part
    return { ctx, G: st.G, h: Math.round(YT + hb + (st.below ?? BELOW)), hb, end, passes, settled };
  }

  // ---------- a name on its ring
  function drawName(mk, it, U = {}) {
    const inTree = it.y >= Y0, g = gz(it.y), mates = (inTree ? model.namesOf[it.y] : model.old).length - 1, age = Y1 - (it.y < 0 ? it.y + 1 : it.y);
    return slice(mk, inTree ? ringStage(it.y) : pithStage, (ctx, { G, bg, fg }, _U, memo) => {
      const p = pen(ctx, G, fg, memo);
      L.brandRow(ctx, G, fg, YT + 30, { home: U.home, source: U.source });
      p.small([TX(it.k, 11.5, 'Black', -0.2)], 126);
      let y = p.name(it.n, 170);
      p.rule(y += 22);
      // the year, as large as the year's own page sets it small: digits first, then what happened that year
      const yr = (s) => [...(it.y < 0 ? [['기원전 ', `${s * 0.33}px PreBlack`, -0.012 * s]] : []), [String(Math.abs(it.y)), `${s}px N9`, -0.3], AIR(s * 0.16), [`년${it.c ? ' 무렵' : ''}${it.b ? ' ' + it.b : ''}`, `${s * 0.33}px PreBlack`, -0.012 * s]];
      const YR = [64, 56, 48, 40], yi = YR.findIndex((v, i) => i >= (memo.yr ?? 0) && runWidth(ctx, yr(v)) <= p.room(y + 62, yr(v))), s = YR[p.keep('yr', yi < 0 ? YR.length - 1 : yi)], w = runWidth(ctx, yr(s));
      y += s * 0.72 + 16;
      if (!memo.yrMid && w <= p.room(y, yr(s))) block(ctx, G, yr(s), y, M, fg); else { memo.yrMid = true; block(ctx, G, yr(s), y, W / 2, fg, { align: 'center' }); }
      p.small([HJ(g.stem + g.branch, 13.5), TX(`  ${g.ko}년 · ${g.el.adj} ${g.animal}의 해`, 12.5, 'Bold', -0.25)], y += 25);
      const old = age >= 200 ? (v) => [...big('올해 ', v), [N(age), `${v * 1.3}px N9`, 0], ...big(`살${it.c ? '쯤' : ''}`, v)] : (v) => big(age <= 0 ? '올해 태어난 이름' : `올해 ${numCount(age)} 살`, v);
      p.head(old, [27, 24, 21], y += 38);
      p.rule(y += 20);
      p.out(U.genrank?.(it), `GenRank에서 ${it.n} 보기: AI 추천 ${it.cat} ${it.r}위`, [TX('AI 추천 ' + it.cat + ' '), NUM(it.r), TX('위')], y += 25);
      const basis = U.basis?.(it);
      if (basis || it.src || it.qid) p.out(basis, `${it.n}: ${yearKo(it.y)}${it.c ? ' 무렵' : ''}${it.b ? ' ' + it.b : ''}, 근거 보기`, [TX('태어난 해의 근거: ' + (it.src || 'Wikidata'))], y += 21);
      return p.caps([{ href: inTree ? U.year?.(it.y) : U.pith, label: inTree ? `${it.y}년 나이테로` : '고갱이로', solid: true }, { href: mates > 0 ? U.mates : null, label: `${inTree ? '동갑' : '이름'} ${N(mates)}개`, aria: `같은 ${inTree ? '나이테' : '고갱이'}에 선 이름 ${mates}개 보기` }], y += 52, bg);
    }, U);
  }

  // ---------- the pith
  function drawPith(mk, U = {}) {
    const n = model.old.length, first = model.old.slice().sort((a, b) => a.y - b.y).filter((x) => Array.from(x.n).length <= 8).slice(0, 3).map((x) => x.n);
    return slice(mk, pithStage, (ctx, { G, bg, fg }, _U, memo) => {
      const p = pen(ctx, G, fg, memo);
      L.brandRow(ctx, G, fg, YT + 30, { home: U.home, source: U.source });
      p.mid([TX('나무 한가운데', 11.5, 'Black', -0.2)], 126);
      p.head((v) => big('고갱이', v), [64, 56, 48], 186, true);
      p.rule(210);
      p.head((v) => [[String(Y0 - 1), `${v * 1.3}px N9`, -0.2], ...big('년과 그 전', v)], [27, 24, 21], 252, true);
      p.mid([TX(`나이테는 ${Y0}년부터 셉니다. 그보다 먼저 태어나`, 12.5, 'SemiBold', -0.25)], 280);
      p.mid([TX('이번 주에도 AI가 추천하는 이름이 여기 서 있습니다.', 12.5, 'SemiBold', -0.25)], 299);
      p.rule(320);
      p.mid([TX(first.join(' · ') + (n > first.length ? ` 외 ${N(n - first.length)}` : ''), 13.5, 'Black', -0.3)], 348);
      return p.caps([{ href: U.list, label: `이름 ${N(n)}개`, aria: `고갱이에 선 이름 ${n}개 보기`, solid: true }, { href: U.year?.(Y0), label: `${Y0}년 나이테로` }], 396, bg);
    }, U);
  }

  // ---------- how it was made: this year's ring, with the three things a ring says
  function drawAbout(mk, U = {}) {
    return slice(mk, ringStage(Y1), (ctx, { G, bg, fg }, _U, memo) => {
      const p = pen(ctx, G, fg, memo), g = gz(Y1);
      L.brandRow(ctx, G, fg, YT + 30, { home: U.home, source: U.source });
      p.small([TX('무엇을 어떻게 세웠나', 11.5, 'Black', -0.2)], 126);
      p.head((v) => big('만든 방법', v), [58, 50, 44], 182);
      p.rule(206);
      const tx = (v) => TX(v, 12.5, 'SemiBold', -0.25), row = (k, segs, y) => { p.small([TX(k, 11.5, 'Black', -0.2)], y); p.small(segs, y, W - M, { align: 'right' }); };
      row('한 해', [tx('나이테 한 테')], 234); row('테의 색', [tx('그 해의 천간 · 올해는 '), HJ(g.stem, 13.5), tx(` ${g.ko[0]}, ${g.el.color}`)], 258);
      colourKey(ctx, G, 282, fg);      // the five colours, each with its two stems
      row('테의 두께', [tx('그 해에 태어나 AI가 아직 추천하는 이름 수')], 334); row('같은 테', [tx('동갑')], 358);
      p.rule(378);
      p.head((v) => [...big('이름 ', v), [N(model.total), `${v * 1.3}px N9`, 0], ...big('개를 세웠습니다', v)], [24, 21, 19], 416);
      return p.caps([{ href: U.text, label: '어떻게 세웠는지 읽기', solid: true }, { href: U.home, label: '첫 화면' }], 464, bg);
    }, U);
  }

  // ---------- an address that is not there: a ring that has not grown yet
  function drawLost(mk, U = {}) {
    return slice(mk, skyStage, (ctx, { G, bg, fg }, _U, memo) => {
      const p = pen(ctx, G, fg, memo), n = gz(Y1 + 1);
      L.brandRow(ctx, G, fg, YT + 30, { home: U.home, source: U.source });
      p.small([NUM(Y1 + 1), ['  ', '8px PreSemiBold'], HJ(n.stem + n.branch), TX('  ' + n.ko), TX('  그리고 그 뒤', 11.5, 'Black', -0.2)], 126);
      p.head((v) => big('아직 자라지 않은', v), [38, 34, 30], 176);
      p.head((v) => big('나이테입니다.', v), [38, 34, 30], 218);
      p.rule(242);
      p.small([TX('찾으시는 페이지가 없습니다.', 12.5, 'Bold', -0.25)], 270);
      p.small([TX(`나이테는 ${Y0}년부터 ${Y1}년까지 있습니다.`, 12.5, 'SemiBold', -0.25)], 290);
      return p.caps([{ href: U.home, label: '첫 화면으로', solid: true }, { href: U.year?.(Y1), label: `${Y1}년 나이테로` }], 338, bg);
    }, U);
  }
  return { drawName, drawPith, drawAbout, drawLost };
}
