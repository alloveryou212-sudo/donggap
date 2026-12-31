// A still picture of the scene's tree, for looking at the drawing without a browser.
//   node scripts/dev/scene-still.mjs <out-dir>
// It uses the same rings.js the page uses; only the camera and the strokes are written out by hand here.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Resvg } = require('@resvg/resvg-js');
const root = new URL('../..', import.meta.url);
globalThis.window = undefined;
new Function(readFileSync(new URL('scene/rings.js', root), 'utf8'))();
const R = globalThis.DG_RINGS;
const data = JSON.parse(readFileSync(new URL('scene/data.json', root), 'utf8'));
const out = process.argv[2] || 'out/scene-still';
mkdirSync(out, { recursive: true });
const TAU = Math.PI * 2;

function still({ birth = 1960, now = 2026, z = 1, at = 'out', lit = [], band = 0, words = '', px = 390 }) {
  const rings = R.layout(data.count, birth, now);
  const tw = rings[20];
  const W = 52 / Math.max(1, Math.min(12, 332 / tw.r1));
  const shift = (i) => (i > 20 ? W * band : 0);
  const Rout = rings.at(-1).r1 + W * band;
  const f = at === 'in' ? R.seat(tw.r1) : R.seat(Rout);
  const map = ([x, y]) => [(x - f.x) * z, (y - f.y) * z];
  const u = 936 / px;      // picture units per screen pixel
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-468 -468 936 936" width="${px * 2}" height="${px * 2}"><rect x="-468" y="-468" width="936" height="936" fill="${R.GROUND}"/>`;
  s += `<defs><filter id="bloom" filterUnits="userSpaceOnUse" x="-468" y="-468" width="936" height="936"><feGaussianBlur stdDeviation="${z > 3 ? 16 : 7}"/></filter></defs>`;
  s += `<path d="${R.arc(Rout + 7, 0, TAU, map, 0, true)}" fill="#1b1611" stroke="#3a2f22" stroke-width="${1.2 * u}"/>`;
  for (let i = rings.length - 1; i >= 0; i--) {
    const g = R.gz(rings[i].year), thick = (rings[i].r1 - rings[i].r0) * z / u;
    const so = Math.max(0.05, Math.min(0.26, thick / 5));
    if (i === 20 && band > 0) s += `<path d="${R.arc(tw.r1 + W * band, 0, TAU, map, 0, true)}" fill="#FFF1D0"/>`;
    s += `<path d="${R.arc(rings[i].r1 + shift(i), 0, TAU, map, 0, true)}" fill="${lit.includes(i) ? g.paint : g.unlit}" stroke="#f2eee4" stroke-opacity="${so.toFixed(3)}" stroke-width="${0.7 * u}"/>`;
  }
  s += `<path d="${R.arc(R.PITH, 0, TAU, map, 0, true)}" fill="#14110d" stroke="#f2eee4" stroke-opacity=".3" stroke-width="${0.7 * u}"/>`;
  if (band > 0) {
    const mid = tw.r1 + W * band / 2;
    s += `<path d="${R.arc(mid, 0, TAU, map, 0, true)}" fill="none" stroke="#FFB347" stroke-width="${W * band * z + 14}" opacity=".75" filter="url(#bloom)" style="mix-blend-mode:screen"/>`;
    if (words && z > 3) {
      s += `<path id="w" d="${R.arc(tw.r1, -250 / 360 * TAU, 70 / 360 * TAU, map, 13)}" fill="none"/>`;
      s += `<text font-family="Noto Serif KR" font-weight="700" font-size="36" fill="#1a1206" text-anchor="middle"><textPath href="#w" startOffset="50%">${words}</textPath></text>`;
    }
  }
  if (z * R.PITH > 70) {
    const c = map([0, 0]);
    s += `<text x="${c[0]}" y="${c[1] - 6}" text-anchor="middle" font-family="DG Serif" font-weight="900" font-size="58" fill="#f2eee4">${R.gz(birth).han}</text>`;
    s += `<text x="${c[0]}" y="${c[1] + 46}" text-anchor="middle" font-family="DG Digits" font-weight="900" font-size="44" fill="#9d968a" letter-spacing="1">${birth}</text>`;
  }
  return s + '</svg>';
}
const fonts = ['out/fonts-ttf/dg-serif-900.ttf', 'out/fonts-ttf/dg-digits-900.ttf', 'out/fonts-ttf/dg-gothic-700.ttf', process.env.MYEONGJO].filter(Boolean).map((p) => new URL(p, root).pathname);
const shots = {
  'full': { z: 1 },
  'full-thick': { z: 1, lit: [56] },
  'full-youth': { z: 1, lit: Array.from({ length: 21 }, (_, i) => i) },
  'near': { z: 11.8, at: 'in', lit: [20] },
  'near-lit': { z: 11.8, at: 'in', lit: [20], band: 1, words: '조용필 창밖의 여자 · 명동 음악다방' },
  'full-lit': { z: 1, lit: [20], band: 1 },
  'me-1984': { birth: 1984, z: 1, lit: [20] },
  'young-2000': { birth: 2000, z: 1, lit: [20] },
};
for (const [name, o] of Object.entries(shots)) {
  const svg = still(o);
  const png = new Resvg(svg, { font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: 'DG Gothic' }, fitTo: { mode: 'width', value: 780 } }).render().asPng();
  writeFileSync(`${out}/${name}.png`, png);
}
console.log('wrote', Object.keys(shots).length, 'stills to', out);
