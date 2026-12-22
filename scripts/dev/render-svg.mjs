// Dev check: render an SVG with resvg (an engine that is not a browser and not my canvas code), using only the subset web fonts.
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
const [svgPath, outPng, width = '1170', fontDir = 'out/fonts'] = process.argv.slice(2);
const fontFiles = fs.readdirSync(fontDir).filter((f) => f.endsWith('.ttf')).map((f) => fontDir + '/' + f);
const r = new Resvg(fs.readFileSync(svgPath, 'utf8'), { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'NoSuchFamily' }, fitTo: { mode: 'width', value: +width } });
const png = r.render(); fs.writeFileSync(outPng, png.asPng()); console.log(outPng, png.width, 'x', png.height);
