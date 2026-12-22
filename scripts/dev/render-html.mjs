// Dev check: pull the inline SVGs out of a built page and render each with resvg and the built web fonts (as TTF).
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import { FACE_CSS } from '../../src/core/svgctx.js';
const [html, fontDir, outBase, width = '1170'] = process.argv.slice(2);
const src = fs.readFileSync(html, 'utf8'), fontFiles = fs.readdirSync(fontDir).filter((f) => f.endsWith('.ttf')).map((f) => fontDir + '/' + f);
let i = 0;
for (const m of src.matchAll(/<svg [^>]*>.*?<\/svg>/gs)) {
  const s = m[0].replace(/^<svg ([^>]*)>/, `<svg $1><style>${FACE_CSS}</style>`);
  const png = new Resvg(s, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'NoSuchFamily' }, fitTo: { mode: 'width', value: +width } }).render();
  fs.writeFileSync(`${outBase}-${i}.png`, png.asPng()); console.log(`${outBase}-${i}.png`, png.width, png.height); i++;
}
