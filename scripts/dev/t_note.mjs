// Dev: draw the first screen in its refused-year state (a year that has not grown yet) and save out/note.png. Needs a build with --ttf.
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import { FACE_CSS } from '../../src/core/svgctx.js';
const src = fs.readFileSync('dist/index.html', 'utf8'), fontDir = 'dist/fonts', fontFiles = fs.readdirSync(fontDir).filter((f) => f.endsWith('.ttf')).map((f) => fontDir + '/' + f);
let s = /<svg [^>]*>.*?<\/svg>/s.exec(src)[0];
const arc = / data-arc="([^"]*)"/.exec(s)[1].split(' '), late = / data-late="([^"]*)"/.exec(s)[1];
s = s.replace(/<g id="yq">.*?<\/g>/s, '');            // the question gives way
s = s.replace(/<text class="n9" font-size="62"[^>]*>1998<\/text>/, (m) => m.replace('>1998<', '>2031<'));
s = s.replace('</svg>', `<path id="yn-arc" d="M${arc[0]} ${arc[1]}A${arc[2]} ${arc[2]} 0 0 1 ${arc[3]} ${arc[4]}" fill="none"/><text id="yn" class="pb" font-size="12.5" letter-spacing="-.25" fill="#0D0C0A"><textPath href="#yn-arc"><tspan class="n9" font-size="15">2031</tspan>${late}</textPath></text></svg>`);
s = s.replace(/^<svg ([^>]*)>/, `<svg $1><style>${FACE_CSS}</style>`);
const png = new Resvg(s, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'NoSuchFamily' }, fitTo: { mode: 'width', value: 1170 } }).render();
fs.writeFileSync('out/note.png', png.asPng()); console.log(png.width, png.height, /id="yq"/.test(src));
