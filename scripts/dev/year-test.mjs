// Dev: draw one year's two screens as standalone SVG files, and list the characters each face needs.
import fs from 'node:fs';
import { measureCtx, ROOT } from '../lib/env.mjs';
import { SvgCtx, FACE_CSS } from '../../src/core/svgctx.js';
import { createKit, W, H } from '../../src/core/kit.js';
import { createYear } from '../../src/core/screens/year.js';
import { buildModel } from '../../src/core/model.js';
const S = JSON.parse(fs.readFileSync(ROOT + '/data/site.json', 'utf8'));
const model = buildModel({ names: S.names, week: S.week, Y1: S.bark || +S.week.start.slice(0, 4), undated: S.undated_count });
const L = createKit(model), Y = createYear(L), mc = measureCtx();
const out = process.argv[3] || ROOT + '/out'; fs.mkdirSync(out, { recursive: true });
const used = {};
const collect = (svg) => { for (const m of svg.matchAll(/<(?:text|tspan) class="(\w+)"[^>]*>([^<]*)</g)) { const set = (used[m[1]] = used[m[1]] || new Set()); for (const ch of m[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')) set.add(ch); } };
const wrap = (body, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}"><style>${FACE_CSS}</style>${body}</svg>`;
for (const ys of (process.argv[2] || '1998').split(',')) {
  const year = +ys, U = { home: '../../', source: 'https://www.genrank.com/ko-kr', year: (y) => `../${y}/`, names: '#names', genrank: (it) => `https://www.genrank.com/ko-kr/c/${it.catKey}`, basis: (it) => (it.qid ? `https://www.wikidata.org/wiki/${it.qid}` : null) };
  const a = new SvgCtx(mc); Y.drawHero(a, year, U); const sa = a.toString(); collect(sa); fs.writeFileSync(`${out}/y${year}-hero.svg`, wrap(sa, H));
  if (L.cnt(year)) { const b = new SvgCtx(mc), r = Y.drawNames(b, year, U); const sb = b.toString(); collect(sb); fs.writeFileSync(`${out}/y${year}-names.svg`, wrap(sb, r.h)); console.log(year, 'hero', sa.length, 'names', sb.length, 'h', r.h.toFixed(1)); }
  else console.log(year, 'hero', sa.length, '(no names)');
}
fs.writeFileSync(`${out}/used-chars.json`, JSON.stringify(Object.fromEntries(Object.entries(used).map(([k, v]) => [k, [...v].sort().join('')])), null, 1));
