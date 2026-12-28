// Home = this year's ring. The whole tree rises below it, every ring at its real thickness, bark to pith.
import { gz, INK, BONE, eun, numCount } from '../ganzhi.js';
import { W, H, M, SIDE, CL, T, TX, NUM, HJ, put, arcRun, capsule, capsulePhi, capLabel, grainLine, advs, runWidth, atPhi, arrowE, link, rayX, css, rbox } from '../kit.js';
export const YT = 56, HB = 298;
// said in place of the question when someone types a year the tree has not grown yet; the page puts the year in front
export const LATE = '년은 아직 자라지 않았습니다';
// said beside the question while the field still shows its example year (the page shows it; without the script the field cannot be typed in)
export const HINT = '숫자를 눌러 바꿉니다';
export function createHome(L) {
  const { model } = L, Y1 = L.Y1;
  const pickName = (y) => { const a = (model.namesOf[y] || []).slice().sort((p, q) => p.r - q.r); return a.find((x) => Array.from(x.n).length <= 12) || a[0]; };
  // The tree under the hero is read like a cut trunk. Every ring can be pressed and opens its year; the decades are marked on the left ray;
  // the thickest ring says how many names made it thick.
  function treeMarks(ctx, G, U) {
    const mid = (y) => (G.rOf(y - 0.5) + G.rOf(y + 0.5)) / 2, said = (y) => { const g = gz(y), k = L.cnt(y); return `${y}년 ${g.ko}년 나이테: ${k ? `이름 ${k}개` : '이름 없음'}`; };
    // One band for each ring, exactly as thick as the ring (the upper half of the circle: the lower half lies under the next slice).
    // These are for the pointer: the Tab key and a screen reader go by the decades and by the year index of the page.
    if (ctx.raw && U.year) {
      const f = (v) => String(Math.round(v * 100) / 100);
      ctx.raw(`<g class="rg" fill="none" stroke="#000" stroke-opacity="0" pointer-events="stroke" transform="translate(${f(G.cx)} ${f(G.cy)})">`);
      for (let y = L.Y0; y < Y1; y++) { const href = U.year(y), r = f(mid(y)); if (href) link(ctx, href, { quiet: true, title: said(y) }, () => ctx.raw(`<path d="M-${r} 0A${r} ${r} 0 0 1 ${r} 0" stroke-width="${f(G.rOf(y + 0.5) - G.rOf(y - 0.5))}"/>`)); }
      ctx.raw('</g>');
    }
    const pill = (y, segs, side) => {
      const r = mid(y), w = runWidth(ctx, segs) + 18, aL = Math.max(-CL, Math.asin(Math.max(-1, (M - G.cx) / r))), aR = Math.min(CL, Math.asin(Math.min(1, (W - M - G.cx) / r))), a0 = side < 0 ? aL : aR - w / r;
      link(ctx, U.year?.(y), { label: said(y) }, () => { const cap = capsulePhi(ctx, G, r, a0, a0 + w / r, 18, BONE, INK); capLabel(ctx, G, cap, segs, INK, 4.4); });
    };
    let last = Infinity;
    for (let y = Math.floor((Y1 - 1) / 10) * 10; y >= L.Y0; y -= 10) { const r = mid(y); if (r < 88) break; if (last - r < 21) continue; last = r; pill(y, [NUM(y, 13.5)], -1); }      // deeper in, a mark would wrap round the heart
    let thick = null; for (let y = L.Y0; y < Y1; y++) if (thick == null || L.th(y) > L.th(thick)) thick = y;
    if (thick != null && L.cnt(thick)) {
      const b = (s) => TX(s, 11.5, 'Bold', -0.15), short = [NUM(thick, 13.5), b(' · 이름 '), NUM(L.cnt(thick), 13.5), b('개')], long = [b('가장 두꺼운 나이테 '), ...short], r = mid(thick);
      const fit = [long, short].find((x) => runWidth(ctx, x) + 18 <= 2 * CL * r - 64);      // clear of a decade's mark on the same ring
      if (fit) pill(thick, fit, 1);
    }
  }
  // digits: the year shown in the input. It is an example until the visitor types their own.
  function drawHome(ctx, U = {}, digits = '1998') {
    const year = Y1, g = gz(year), bg = g.pal.bg, fg = g.pal.fg;
    ctx.fillStyle = bg; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, H);
    const G = L.geom(year, YT, HB, { real: true });
    L.paintRings(ctx, G, { bark: true });
    const t = T(ctx, G, fg), n1 = gz(year + 1), rm = (G.rOf(year + 1.5) + G.rOf(year + 0.5)) / 2 - 2.6, sm = (s, w = 'SemiBold') => TX(s, 11.5, w, -0.15), md = (s, w = 'SemiBold') => TX(s, 12.5, w, -0.25);
    put(ctx, G, [NUM(year + 1), ['  ', '8px PreSemiBold'], HJ(n1.stem + n1.branch), sm('  ' + n1.ko)], rm, M, INK);
    put(ctx, G, [sm('아직 자라지 않은 나이테')], rm, W - M, INK, { align: 'right' });
    // three lines of one size: 28, or as much smaller as the longest of them needs to keep inside the margins
    const LINES = ['AI가 이번 주에 추천한', '영화, 책, 사람, 앱을', '태어난 해의 나이테에 세웠습니다.'], hd = (x, v) => [[x, `${v}px PreBlack`, -1.2 * v / 28]];
    let hs = 28; while (hs > 23 && LINES.some((x) => runWidth(ctx, hd(x, hs)) > W - 2 * M)) hs -= 0.5;
    LINES.forEach((x, i) => t(hd(x, hs), 136 + 34 * i, M));
    t([md('영화는 개봉한 해, 사람은 태어난 해, 앱은 나온 해.')], 226, M);
    t([md(`${numCount(model.kinds.length)} 갈래 `), NUM(model.total.toLocaleString('en-US'), 15), md('개. 같은 나이테면 '), md('동갑', 'Black'), md('입니다.')], 243, M);
    grainLine(ctx, G, 255, fg, 1.1);
    // the input: digits you can change, and one capsule to go
    const yQ = 273, ask = [TX('어느 해를 열까요?', 12.5, 'Bold', -0.25)];      // the page's first question (몇 년생이세요?) is asked by the tree above; this field opens a ring's own page
    ctx.beginGroup?.('', ' id="yq"'); const q = t(ask, yQ, M); ctx.endGroup?.();
    if (ctx.beginGroup) { ctx.beginGroup('', ' id="yh" visibility="hidden" aria-hidden="true"'); arcRun(ctx, [sm('  ' + HINT)], G.cx, G.cy, q.r, 0, fg, { phi: q.phi1 }); ctx.endGroup(); }      // the page shows this while the example year stands
    t([sm('올해 '), HJ(g.stem + g.branch), sm(` ${g.ko}년 · `), HJ(g.stem), sm(`${eun(g.ko[0])} ${g.el.why}`)], yQ, W - M, { align: 'right' });
    // four slots of one width, each digit centred in its slot, so the page can swap digits without measuring anything.
    // Each slot is a box: four boxes in a row are read as a place to type a number.
    const DIG = '62px N9', advD = [...'0123456789'].map((d) => advs(ctx, d, DIG, 0).total), sw = Math.max(...advD) + 10;
    ctx.save(); ctx.font = css(DIG); const capH = ctx.measureText('8').actualBoundingBoxAscent; ctx.restore();
    const tail = [[' ', '8px PreBlack'], ['년생', '19px PreBlack', -0.7]], wAll = 4 * sw + runWidth(ctx, tail), rB = G.rApex(335);
    const xL = Math.max(M - 1, rayX(G, rB, -1)), phi = Math.asin(Math.max(-1, Math.min(1, (xL + wAll / 2 - G.cx) / rB))), bx = G.cx + rB * Math.sin(phi), by = G.cy - rB * Math.cos(phi);
    const slots = [0, 1, 2, 3].map((i) => { const lx = -wAll / 2 + i * sw; return `${(bx + lx * Math.cos(phi)).toFixed(2)},${(by + lx * Math.sin(phi)).toFixed(2)}`; });
    ctx.beginGroup?.('yi', ` id="yi" data-rot="${(phi * 180 / Math.PI).toFixed(3)}" data-sw="${sw.toFixed(2)}" data-slots="${slots.join(' ')}" data-adv="${advD.map((a) => a.toFixed(2)).join(' ')}" data-y0="${L.Y0}" data-y1="${Y1}" data-arc="${[M, G.yAt(G.rApex(yQ), M), G.rApex(yQ), W * 0.56, G.yAt(G.rApex(yQ), W * 0.56)].map((v) => v.toFixed(2)).join(' ')}" data-late="${LATE}" data-hint="${HINT}"`);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(phi); ctx.fillStyle = fg; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    for (let i = 0; i < 4; i++) rbox(ctx, -wAll / 2 + i * sw + 1.6, -capH - 8, sw - 3.2, capH + 16.5, 6.5, fg, 1.3);
    ctx.beginRun?.(); ctx.font = css(DIG);
    Array.from(digits.slice(0, 4)).forEach((d, i) => { if (/\d/.test(d)) ctx.fillText(d, -wAll / 2 + i * sw + (sw - advD[+d]) / 2, 0); });
    ctx.endRun?.();
    ctx.beginRun?.(); let cxx = -wAll / 2 + 4 * sw;
    for (const [str, f, tr = 0] of tail) { const a = advs(ctx, str, f, tr); ctx.font = css(f); a.chars.forEach((ch, i) => { if (ch.trim()) ctx.fillText(ch, cxx, 0); cxx += a.adv[i]; }); }      // the air before 년생 is room, not text: the page reads 1998년생
    ctx.endRun?.();
    ctx.restore();
    ctx.endGroup?.();
    const go = /^\d{4}$/.test(digits) && +digits >= L.Y0 && +digits <= Y1 ? U.year?.(+digits) : null;
    link(ctx, go, { label: `${digits}년생의 나이테 보기`, id: 'go' }, () => {
      const cap = capsule(ctx, G, 316, 226, W - M + 2, 40, fg);
      const lw = runWidth(ctx, [['내 나이테 보기', '14.5px PreBlack', -0.4]]), r = cap.r - 5.2, p0 = cap.mid - (lw + 22) / (2 * r);
      arcRun(ctx, [['내 나이테 보기', '14.5px PreBlack', -0.4]], G.cx, G.cy, r, 0, bg, { phi: p0 });
      atPhi(ctx, G, cap.r, p0 + (lw + 15) / r, () => arrowE(ctx, 0, 0, 7, bg, 2));
    });
    treeMarks(ctx, G, U);
    L.brandRow(ctx, G, fg, YT + 30, { source: U.source });      // drawn last, so the Tab key goes from the year to its capsule before it leaves for the source
    return G;
  }
  return { drawHome, pickName };
}
