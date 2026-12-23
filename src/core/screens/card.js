// Share card, 9:16 (drawn at 360x640, exported at 1080x1920). Story UI covers the top 250px and the bottom 340px, so those hold rings only.
import { gz } from '../ganzhi.js';
import { CL, T, TX, NUM, block, onArc, arcLine, runWidth, css } from '../kit.js';
export const CW = 360, CH = 640, CM = 24;
export function createCard(L) {
  const { model } = L;
  const two = (name) => { const i = name.indexOf(': '); if (i > 0) return [name.slice(0, i + 1), name.slice(i + 2)]; const ws = name.split(' '); let best = null; for (let k = 1; k < ws.length; k++) { const a = ws.slice(0, k).join(' '), b = ws.slice(k).join(' '), d = Math.abs(a.length - b.length); if (!best || d < best.d) best = { d, v: [a, b] }; } return best ? best.v : [name]; };
  function drawCard(ctx, year) {
    const g = gz(year), bg = g.pal.bg, fg = g.pal.fg, YT = 70, HB = 457;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
    const G = Object.assign(L.geom(year, YT, HB, { cx: CW / 2 }), { W: CW, M: CM });
    L.paintRings(ctx, G, { bark: true });
    const t = T(ctx, G, fg), list = model.namesOf[year] || [];
    t([['同甲', '19px SerifBlack', -0.4], ['  동갑내기', '13.5px PreBold', -0.3]], 102, CM, { free: true });
    t([...L.weekSegs(), TX('에 AI가 부른 이름', 10.5)], 102, CW - CM, { align: 'right', free: true });
    { const rB = G.rApex(224), gs = 122, gap = 67; ctx.save(); ctx.fillStyle = fg; ctx.font = css(`${gs}px SerifBlack`); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      [[g.stem, -1], [g.branch, 1]].forEach(([ch, side]) => { const m = ctx.measureText(ch); onArc(ctx, G, rB, CW / 2 + side * gap + (side < 0 ? 2 : -2), () => ctx.fillText(ch, -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, 0)); }); ctx.restore(); }
    arcLine(ctx, G, 243, 0, CW, fg, 1.1);
    block(ctx, G, [[String(year), '58px N9', 0.3], [' ', '8px PreBlack'], ['년생과 동갑', '19px PreBlack', -0.8]], 299, CM - 2, fg);
    t([[`${g.el.adj} ${g.animal}`, '13.5px PreBold', -0.3]], 297, CW - CM, { align: 'right' });
    arcLine(ctx, G, 315, 0, CW, fg, 1.1);
    t([TX(list.length ? '같은 나이테에 서서 이번 주에도 불린 이름' : '이 나이테에는 아직 불리는 이름이 없습니다', 11, 'Bold', -0.2)], 336, CM);
    let y = 369;
    for (const it of list.slice().sort((p, q) => p.r - q.r).slice(0, 3)) {      // a ring can hold dozens of names: the card carries the three best ranked
      const room = 2 * CL * G.rApex(y) - 6;
      if (runWidth(ctx, [[it.n, '26px PreBlack', -1.1]]) <= room) t([[it.n, '26px PreBlack', -1.1]], y, CM);
      else { let [a, b = ''] = two(it.n); const fit = (s) => { let c = Array.from(s); while (c.length > 3 && runWidth(ctx, [[c.join(''), '19px PreBlack', -0.75]]) > room) c = [...c.slice(0, -2), '…']; return c.join(''); }; t([[fit(a), '19px PreBlack', -0.75]], y - 5, CM); if (b) { t([[fit(b), '19px PreBlack', -0.75]], y + 17, CM); y += 20; } }
      y += 33;
    }
    if (list.length > 3) t([TX(`외 ${list.length - 3}`, 12, 'Bold')], y - 8, CM);
    t([['동갑이니까, 위아래 없이.', '13.5px PreBlack', -0.4]], 484, CW / 2, { align: 'center' });
    t([TX('출처: GenRank.com  ·  태어난 해: Wikidata, 위키백과 등', 9.5, 'SemiBold')], 503, CW / 2, { align: 'center' });
  }
  return { drawCard };
}
