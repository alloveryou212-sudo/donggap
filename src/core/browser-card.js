// The share card in the browser: one picked name of a ring, painted on a canvas by the same code that paints the static card
// (screens/card.js). The build joins this file and the three it imports into one script (js/card.js) and puts the tree's ring
// counts in place of TREE, so the rings on the canvas are as thick as the rings on the page.
// p: { y, n, b, cat, r, k }  year, name, what "born" means for it (개봉, 출간, 출생 ...), GenRank category, rank this week, names on the ring.
import { gz } from './ganzhi.js';
import { createKit } from './kit.js';
import { createCard, CW, CH } from './screens/card.js';

const TREE = /*TREE*/null;      // { Y0, Y1, by: [names on each ring from Y0 on], week, site }
const byYear = {}; TREE.by.forEach((n, i) => { if (n) byYear[TREE.Y0 + i] = n; });
const namesOf = {}, L = createKit({ Y0: TREE.Y0, Y1: TREE.Y1, byYear, namesOf, week: TREE.week }), Card = createCard(L);
const SCALE = 3;      // 1080 x 1920: a story's size
// The page's fonts are files of their own, fetched when a letter first needs them. A canvas does not wait for a font: it would draw
// the card in the system's face and measure it wrong. So each face the card is set in is asked for, with this card's letters, before the first stroke.
function fonts(p) {
  if (!(document.fonts && document.fonts.load)) return Promise.resolve();
  const g = gz(p.y), words = `${p.n}${p.b}${p.cat}${g.ko}${g.el.adj}${g.animal}동갑내기년생과같은나이테에서고른이니까위아래없추천출처태어난해등개더주월일`;
  return Promise.all([['900 20px "DG Gothic"', words], ['700 12px "DG Gothic"', words], ['600 12px "DG Gothic"', words], ['900 20px "DG Serif"', `同甲${g.stem}${g.branch}`], ['900 20px "DG Digits"', '0123456789'], ['800 12px "DG Digits"', '0123456789']]
    .map(([font, text]) => document.fonts.load(font, text))).catch(() => {});      // a face that does not come leaves the system's in its place: the card is still drawn
}
async function paint(canvas, p) {
  await fonts(p);
  namesOf[p.y] = Array.from({ length: p.k });      // the card only counts them
  canvas.width = CW * SCALE; canvas.height = CH * SCALE;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('no canvas');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, CW, CH); ctx.clip();
  Card.drawCard(ctx, p.y, { site: TREE.site || null, pick: p });
  ctx.restore();
}
const toFile = (canvas, name) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(new File([b], name, { type: 'image/png' })) : no(new Error('no picture'))), 'image/png'));
self.DG_CARD = { paint, toFile, CW, CH };
if (self.DG_CARD_READY) self.DG_CARD_READY();
