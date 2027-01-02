// Share card, 9:16 (drawn at 360x640, exported at 1080x1920). Story UI covers the top 250px and the bottom 340px, so those hold rings only.
import { gz } from '../ganzhi.js';
import { T, TX, NUM, AIR, block, flat, arcLine, runWidth } from '../kit.js';
export const CW = 360, CH = 640, CM = 24;
export function createCard(L) {
  const { model } = L;
  const two = (name) => { const i = name.indexOf(': '); if (i > 0) return [name.slice(0, i + 1), name.slice(i + 2)]; const ws = name.split(' '); let best = null; for (let k = 1; k < ws.length; k++) { const a = ws.slice(0, k).join(' '), b = ws.slice(k).join(' '), d = Math.abs(a.length - b.length); if (!best || d < best.d) best = { d, v: [a, b] }; } return best ? best.v : [name]; };
  // o.site: where the card came from, when the build knows where the site lives. Either the site's address as it is said ("example.org/donggap"),
  // to which the year's page is added, or that page's address whole ("example.org/donggap/y/1998"). No scheme, so it reads as a place, not a link.
  function drawCard(ctx, year, o = {}) {
    const g = gz(year), bg = g.pal.bg, fg = g.pal.fg, YT = 70, HB = 457;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
    const G = Object.assign(L.geom(year, YT, HB, { cx: CW / 2 }), { W: CW, M: CM });
    L.paintRings(ctx, G, { bark: true });
    // The lower half of the card is set one of three ways, by how deep in the tree the ring lies (the radius of its last line):
    //   wide grain: every line starts at the card's margin, one edge for all of them (the card has its full width; the wedge's ray would step them right);
    //   tighter: an arc from the margin would turn the type too far, so the lines are centred on the grain;
    //   near the heart: even a centred line would wrap round, so the lines are set straight, centred, above the ring's inner edge.
    const rLow = G.rApex(503), mode = rLow >= 320 ? 'left' : rLow >= 240 ? 'mid' : 'flat';
    const setC = (segs, y) => { if (mode === 'flat') flat(ctx, segs, CW / 2, y, fg); else t(segs, y, CW / 2, { align: 'center' }); };
    const setL = (segs, y) => { if (mode === 'left') t(segs, y, CM, { free: true }); else setC(segs, y); };
    const t = T(ctx, G, fg), list = model.namesOf[year] || [], shown = (model.showOf && model.showOf[year]) || list;      // shown: the twelve the year's page draws, 가나다순
    t([['동갑내기', '15.5px PreBlack', -0.5], ['  ', '8px PreBlack'], ['同甲', '15px SerifBlack', -0.2]], 102, CM, { free: true });
    t([...L.weekSegs(), TX('에 AI가 추천한 이름')], 102, CW - CM, { align: 'right', free: true });
    L.bigPair(ctx, G, g, fg, 224, 122, 65, { margin: 14 });      // the same pair as on the year's page: equal side margins from its true ink
    arcLine(ctx, G, 243, 0, CW, fg, 1.1);
    block(ctx, G, [[String(year), '58px N9', 0.3], AIR(8), ['년생과 동갑', '19px PreBlack', -0.8]], 299, CM, fg);
    t([[`${g.ko}년`, '13.5px PreBlack', -0.3]], 280, CW - CM, { align: 'right' });      // how the pair above is read
    t([[`${g.el.adj} ${g.animal}`, '13.5px PreBold', -0.3]], 297, CW - CM, { align: 'right' });
    // Near the heart the rule under the year curves down fast, and the lines below it are straight: there the rule runs only while it stays within 8 units of its apex,
    // and the line under it stands 2 units lower, so the rule never strikes through the type.
    const r315 = G.rApex(315), dRule = mode === 'flat' ? Math.sqrt(Math.max(0, 16 * r315 - 64)) : CW / 2;
    arcLine(ctx, G, 315, CW / 2 - dRule, CW / 2 + dRule, fg, 1.1);
    const yHead = mode === 'flat' ? 338 : 336;
    // o.pick: one name of the ring, chosen on the year's page ({ n, b, cat, r }). The card then carries that name, large, with what it is and where it ranks,
    // in place of the ring's first three. Drawn in the browser on a canvas (src/client/app.js), with the same code that draws the static card.
    if (o.pick && list.length) {
      const p = o.pick, room = CW - 2 * CM - 8, w = (px) => runWidth(ctx, [[p.n, `${px}px PreBlack`, -0.042 * px]]), size = [30, 26, 22].find((px) => w(px) <= room);
      setL([TX('같은 나이테에서 고른 동갑', 11.5, 'Bold', -0.2)], yHead);
      let y;
      if (size) { setL([[p.n, `${size}px PreBlack`, -0.042 * size]], 375); y = 398; }
      else { const fit = (s) => { let c = Array.from(s); while (c.length > 3 && runWidth(ctx, [[c.join(''), '20px PreBlack', -0.8]]) > room) c = [...c.slice(0, -2), '…']; return c.join(''); }, [a, b = ''] = two(p.n); setL([[fit(a), '20px PreBlack', -0.8]], 364); if (b) setL([[fit(b), '20px PreBlack', -0.8]], 387); y = b ? 408 : 386; }
      setL([NUM(year, 14), TX(`년 ${p.b}`, 12, 'Bold', -0.2)], y);
      const rank = [TX(`AI 추천 ${p.cat} `, 11.5, 'SemiBold', -0.2), NUM(p.r, 14), TX('위', 11.5, 'SemiBold', -0.2)];
      if (runWidth(ctx, rank) <= room) setL(rank, y + 16); else setL([TX('AI 추천 ', 11.5, 'SemiBold', -0.2), NUM(p.r, 14), TX('위', 11.5, 'SemiBold', -0.2)], y + 16);
      if (list.length > 1) setL([TX('같은 나이테에 ', 12.5, 'Bold'), NUM(list.length - 1, 15), TX('개 더', 12.5, 'Bold')], y + 42);
      setC([['동갑이니까, 위아래 없이.', '13.5px PreBlack', -0.4]], 484);
      setC([TX('출처: GenRank.com  ·  태어난 해: Wikidata, 위키백과 등')], 503);
      const at = o.site ? String(o.site).replace(/^https?:\/\//, '').replace(/\/$/, '') : '', where = !at ? null : new RegExp(`/y/${year}$`).test(at) ? at : `${at}/y/${year}`;
      if (where && runWidth(ctx, [TX(where, 11.5, 'Black', 0)]) <= CW - 2 * CM) setC([TX(where, 11.5, 'Black', 0)], 520);
      return;
    }
    if (!list.length) {      // an empty ring says so the way its page does: the small line, then the sentence's end in the size a name would have
      setL([TX('이 해에 태어나 AI가 아직 추천하는', 11.5, 'Bold', -0.2)], yHead);
      setL([['이름이 없어요.', '26px PreBlack', -1.1]], 369);
    } else setL([TX('같은 나이테에 서서 AI가 아직 추천하는 이름', 11.5, 'Bold', -0.2)], yHead);
    let y = 369, n = 0;
    const room = CW - 2 * CM - 8, fit = (s) => { let c = Array.from(s); while (c.length > 3 && runWidth(ctx, [[c.join(''), '19px PreBlack', -0.75]]) > room) c = [...c.slice(0, -2), '…']; return c.join(''); };
    for (const it of shown.slice(0, 3)) {      // a ring can hold dozens of names: the card carries the first three of the page's twelve, 가나다순 like the page (no rank among 동갑)
      const one = runWidth(ctx, [[it.n, '26px PreBlack', -1.1]]) <= room, [a, b = ''] = one ? [it.n] : two(it.n), h = b ? 53 : 33;
      if (n && y + h > 470) break;      // the lines under the names keep their place: a name that needs two lines takes the room of the next one
      if (one) setL([[it.n, '26px PreBlack', -1.1]], y);
      else { setL([[fit(a), '19px PreBlack', -0.75]], y - 5); if (b) setL([[fit(b), '19px PreBlack', -0.75]], y + 17); }
      y += h; n++;
    }
    if (list.length > n) setL([TX('외 ', 12.5, 'Bold'), NUM(list.length - n, 15), TX('개', 12.5, 'Bold')], y - 8);
    setC([['동갑이니까, 위아래 없이.', '13.5px PreBlack', -0.4]], 484);
    setC([TX('출처: GenRank.com  ·  태어난 해: Wikidata, 위키백과 등')], 503);
    const at = o.site ? String(o.site).replace(/^https?:\/\//, '').replace(/\/$/, '') : '', where = !at ? null : new RegExp(`/y/${year}$`).test(at) ? at : `${at}/y/${year}`;
    if (where && runWidth(ctx, [TX(where, 11.5, 'Black', 0)]) <= CW - 2 * CM) setC([TX(where, 11.5, 'Black', 0)], 520);      // so whoever receives the card can find the ring; an address too long for the line is left out rather than cut
  }
  return { drawCard };
}
