// Dev check: what a built page's drawn slices look like in a window of a given width, without a browser.
// The page CSS shows each slice as an SVG at most 560 px wide in the middle of the window, with overflow visible sideways
// (.screen{overflow:hidden} .screen svg{width:100%;max-width:560px;margin:0 auto;overflow:visible}), on the page's background colour.
// This renders each slice with resvg inside a viewBox widened to the window, and stacks them. HTML parts (lists, footer) are left out.
// usage: node scripts/dev/wide.mjs <page.html> <fonts dir with .ttf> <out.png> [window width = 1440] [only slice index, last, or -] [zoom = 1]
import { Resvg } from '@resvg/resvg-js';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import { FACE_CSS } from '../../src/core/svgctx.js';
const [html, fontDir, out, win = '1440', onlyArg, zoom = '1'] = process.argv.slice(2), only = onlyArg == null || onlyArg === '-' ? null : onlyArg;
const src = fs.readFileSync(html, 'utf8'), fontFiles = fs.readdirSync(fontDir).filter((f) => f.endsWith('.ttf')).map((f) => fontDir + '/' + f);
const bg = (/html\{background:(#[0-9A-Fa-f]{3,8})/.exec(src) || [])[1] || '#ffffff', winW = +win, col = Math.min(winW, 560), s = col / 390, vw = winW / s, x0 = -(vw - 390) / 2;
const pngs = [];
const all = [...src.matchAll(/<svg [^>]*viewBox="0 0 390 ([\d.]+)"[^>]*>(.*?)<\/svg>/gs)], pick = only === 'last' ? all.length - 1 : only == null ? null : +only;
for (const [i, m] of all.entries()) {
  if (pick != null && pick !== i) continue;
  const h = +m[1];
  // the slices are HTML: an attribute may stand without a value there (data-nofo), which an XML reader refuses
  // the page's CSS keeps a link's hover and focus mark (class "fo") invisible until it is pointed at; resvg reads no page CSS, so the marks are taken out here
  const body = m[2].replace(/<a\b[^>]*>/g, (t) => t.replace(/ (data-[a-z-]+)(?=[ >])/g, ' $1=""')).replace(/<path class="fo"[^>]*\/>/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} 0 ${vw} ${h}"><style>${FACE_CSS}</style><rect x="${x0}" y="0" width="${vw}" height="${h}" fill="${bg}"/>${body}</svg>`;
  pngs.push(new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'NoSuchFamily' }, fitTo: { mode: 'width', value: Math.round(winW * +zoom) } }).render().asPng());
}
const imgs = await Promise.all(pngs.map((p) => loadImage(p))), H = imgs.reduce((a, im) => a + im.height, 0), cv = createCanvas(Math.round(winW * +zoom), H), ctx = cv.getContext('2d');
let y = 0; for (const im of imgs) { ctx.drawImage(im, 0, y); y += im.height; }
fs.writeFileSync(out, cv.toBuffer('image/png'));
console.log(out, Math.round(winW * +zoom), 'x', H, `(${imgs.length} slices, page colour ${bg})`);
