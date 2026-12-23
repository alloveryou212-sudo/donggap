// Home = this year's ring. The whole tree rises below it, every ring at its real thickness, bark to pith.
import { gz, INK } from '../ganzhi.js';
import { W, H, M, SIDE, CL, T, TX, NUM, HJ, put, arcRun, capsule, grainLine, advs, runWidth, atPhi, arrowE, link, hitArc, rayX, css } from '../kit.js';
export const YT = 56, HB = 298;
// said in place of the question when someone types a year the tree has not grown yet; the page puts the year in front
export const LATE = '년은 아직 자라지 않았어요';
export function createHome(L) {
  const { model } = L, Y1 = L.Y1;
  const pickName = (y) => { const a = (model.namesOf[y] || []).slice().sort((p, q) => p.r - q.r); return a.find((x) => Array.from(x.n).length <= 12) || a[0]; };
  function selfLabels(ctx, G, U, minT = 15) {
    for (let y = L.Y0; y <= Y1; y++) {
      if (Math.abs(y - G.yearF) < 0.5) continue;
      const r0 = G.rOf(y - 0.5), r1 = G.rOf(y + 0.5); if (r1 - r0 < minT) continue;
      const g = gz(y), rm = (r0 + r1) / 2 - 3.5, c = g.pal.fg, b = pickName(y), k = L.cnt(y);
      link(ctx, U.year?.(y), { label: `${y}년 ${g.ko}년 나이테: ${b.n}${k > 1 ? ` 외 ${k - 1}개` : ''}` }, () => {
        const left = [NUM(y, 13), ['  ', '8px PreMedium'], HJ(g.stem + g.branch, 11.5)], right = [TX(b.n + (k > 1 ? ' 외 ' : ''), 10.5, 'Bold'), ...(k > 1 ? [NUM(k - 1, 12.5), TX('개', 10.5, 'Bold')] : [])];
        if (runWidth(ctx, left) + runWidth(ctx, right) + 18 <= 2 * CL * rm) { put(ctx, G, left, rm, M, c); put(ctx, G, right, rm, W - M, c, { align: 'right' }); }
        else { const w = runWidth(ctx, left); arcRun(ctx, left, G.cx, G.cy, rm, 0, c, { phi: -w / (2 * rm) }); }
        if (U.year) hitArc(ctx, G, (r0 + r1) / 2, -CL * 1.2, CL * 1.2, r1 - r0);
      });
    }
  }
  const PREF = ['영화', '음악', '책', '게임', '방송', '만화', '사람'];      // the line names two kinds: the ones a visitor thinks of first, where the week has them
  const kindsLine = () => { const ks = model.kinds.map((x) => x.k); if (ks.length <= 3) return ks.join(', ') + '에서 '; const two = [...PREF.filter((k) => ks.includes(k)), ...ks.filter((k) => !PREF.includes(k))].slice(0, 2); return `${two.join(', ')} 등 ${ks.length}개 분야 `; };
  // digits: the year shown in the input. It is an example until the visitor types their own.
  function drawHome(ctx, U = {}, digits = '1998') {
    const year = Y1, g = gz(year), bg = g.pal.bg, fg = g.pal.fg;
    ctx.fillStyle = bg; ctx.fillRect(-SIDE, 0, W + 2 * SIDE, H);
    const G = L.geom(year, YT, HB, { real: true });
    L.paintRings(ctx, G, { bark: true });
    const t = T(ctx, G, fg), n1 = gz(year + 1), rm = (G.rOf(year + 1.5) + G.rOf(year + 0.5)) / 2 - 2.6;
    put(ctx, G, [NUM(year + 1, 13), ['  ', '8px PreMedium'], HJ(n1.stem + n1.branch, 11.5)], rm, M, INK);
    put(ctx, G, [TX('아직 자라지 않은 나이테', 10.5)], rm, W - M, INK, { align: 'right' });
    t([['AI가 이번 주에 추천한 이름을', '28px PreBlack', -1.2]], 142, M - 1);
    t([['태어난 해의 나이테에', '28px PreBlack', -1.2]], 176, M - 1);
    t([['세웠습니다.', '28px PreBlack', -1.2]], 210, M - 1);
    t([TX(kindsLine(), 12.5, 'SemiBold', -0.25), NUM(model.total.toLocaleString('en-US'), 15), TX('개. 같은 나이테면 ', 12.5, 'SemiBold', -0.25), TX('동갑', 12.5, 'Black', -0.25), TX('입니다.', 12.5, 'SemiBold', -0.25)], 237, M);
    grainLine(ctx, G, 254, fg, 1.1);
    // the input: digits you can change, and one capsule to go
    ctx.beginGroup?.('', ' id="yq"'); t([TX('몇 년생이세요?', 12.5, 'Bold', -0.25)], 273, M); ctx.endGroup?.();
    t([HJ(g.stem + g.branch, 11.5), TX(`  올해는 ${g.el.adj} ${g.animal}의 해라 ${g.el.color}입니다`, 10.5, 'Medium')], 273, W - M, { align: 'right' });
    // four slots of one width, each digit centred in its slot, so the page can swap digits without measuring anything
    const DIG = '62px N9', advD = [...'0123456789'].map((d) => advs(ctx, d, DIG, 0).total), sw = Math.max(...advD) + 2.4;
    const tail = [[' ', '6px PreBlack'], ['년생', '19px PreBlack', -0.7]], wAll = 4 * sw + runWidth(ctx, tail), rB = G.rApex(334);
    const xL = Math.max(M - 1, rayX(G, rB, -1)), phi = Math.asin(Math.max(-1, Math.min(1, (xL + wAll / 2 - G.cx) / rB))), bx = G.cx + rB * Math.sin(phi), by = G.cy - rB * Math.cos(phi);
    const slots = [0, 1, 2, 3].map((i) => { const lx = -wAll / 2 + i * sw; return `${(bx + lx * Math.cos(phi)).toFixed(2)},${(by + lx * Math.sin(phi)).toFixed(2)}`; });
    ctx.beginGroup?.('yi', ` id="yi" data-rot="${(phi * 180 / Math.PI).toFixed(3)}" data-sw="${sw.toFixed(2)}" data-slots="${slots.join(' ')}" data-adv="${advD.map((a) => a.toFixed(2)).join(' ')}" data-y0="${L.Y0}" data-y1="${Y1}" data-arc="${[M, G.yAt(G.rApex(273), M), G.rApex(273), W * 0.56, G.yAt(G.rApex(273), W * 0.56)].map((v) => v.toFixed(2)).join(' ')}" data-late="${LATE}"`);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(phi); ctx.fillStyle = fg; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    for (let i = 0; i < 4; i++) ctx.fillRect(-wAll / 2 + i * sw + 0.6, 7, sw - 3.2, 2.6);
    ctx.beginRun?.(); ctx.font = css(DIG);
    Array.from(digits.slice(0, 4)).forEach((d, i) => { if (/\d/.test(d)) ctx.fillText(d, -wAll / 2 + i * sw + (sw - advD[+d]) / 2, 0); });
    ctx.endRun?.();
    ctx.beginRun?.(); let cxx = -wAll / 2 + 4 * sw;
    for (const [str, f, tr = 0] of tail) { const a = advs(ctx, str, f, tr); ctx.font = css(f); a.chars.forEach((ch, i) => { ctx.fillText(ch, cxx, 0); cxx += a.adv[i]; }); }
    ctx.endRun?.();
    ctx.restore();
    ctx.endGroup?.();
    const go = /^\d{4}$/.test(digits) && +digits >= L.Y0 && +digits <= Y1 ? U.year?.(+digits) : null;
    link(ctx, go, { label: `${digits}년생의 나이테 보기`, id: 'go' }, () => {
      const cap = capsule(ctx, G, 315, 226, W - M + 2, 40, fg);
      const lw = runWidth(ctx, [['내 나이테 보기', '14.5px PreBlack', -0.4]]), r = cap.r - 5.2, p0 = cap.mid - (lw + 22) / (2 * r);
      arcRun(ctx, [['내 나이테 보기', '14.5px PreBlack', -0.4]], G.cx, G.cy, r, 0, bg, { phi: p0 });
      atPhi(ctx, G, cap.r, p0 + (lw + 15) / r, () => arrowE(ctx, 0, 0, 7, bg, 2));
    });
    selfLabels(ctx, G, U);
    L.brandRow(ctx, G, fg, YT + 30, { source: U.source });      // drawn last, so the Tab key goes from the year to its capsule before it leaves for the source
    return G;
  }
  return { drawHome, pickName };
}
