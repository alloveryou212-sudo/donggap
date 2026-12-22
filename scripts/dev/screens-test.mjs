// Dev: draw the other screens as SVG, cut fonts for them, and render with resvg.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { measureCtx, ROOT, createCanvas } from '../lib/env.mjs';
import { SvgCtx, FACE_CSS } from '../../src/core/svgctx.js';
import { createKit, W, H } from '../../src/core/kit.js';
import { createHome } from '../../src/core/screens/home.js';
import { createRay } from '../../src/core/screens/ray.js';
import { createReading } from '../../src/core/screens/reading.js';
import { createCard, CW, CH } from '../../src/core/screens/card.js';
import { buildModel } from '../../src/core/model.js';
const S = JSON.parse(fs.readFileSync(fs.existsSync(ROOT + '/data/site.json') ? ROOT + '/data/site.json' : ROOT + '/data/sample/names.json', 'utf8'));      // the fixture is local only
const model = buildModel({ names: S.names, week: S.week, Y1: 2026, sample: true });
const L = createKit(model), mc = measureCtx(), out = ROOT + '/out'; fs.mkdirSync(out, { recursive: true });
const U = { home: './', source: 'https://www.genrank.com/ko-kr', year: (y) => `y/${y}/`, kind: (k) => `k/${k.key}/` };
const used = {}; const collect = (svg) => { for (const m of svg.matchAll(/<(?:text|tspan) class="(\w+)"[^>]*>([^<]*)</g)) { const set = (used[m[1]] = used[m[1]] || new Set()); for (const ch of m[2]) set.add(ch); } };
const save = (name, body, h) => { collect(body); fs.writeFileSync(`${out}/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}"><style>${FACE_CSS}</style>${body}</svg>`); console.log(name, body.length, 'h', h); };
{ const c = new SvgCtx(mc); createHome(L).drawHome(c, U); save('home', c.toString(), H); }
{ const c = new SvgCtx(mc), r = createReading(L).drawReading(c, U); save('reading', c.toString(), r.h); }
for (const y of [1998, 1962, 2021, 1920]) { const c = new SvgCtx(mc), r = createRay(L).drawRay(c, y, U); save('ray' + y, c.toString(), r.h); }
{ const cv = createCanvas(CW * 3, CH * 3), ctx = cv.getContext('2d'); ctx.scale(3, 3); createCard(L).drawCard(ctx, 1998); fs.writeFileSync(out + '/card1998.png', cv.toBuffer('image/png')); console.log('card ok'); }
fs.writeFileSync(out + '/used2.json', JSON.stringify(Object.fromEntries(Object.entries(used).map(([k, v]) => [k, [...v].join('')]))));
console.log(execFileSync('python3', [ROOT + '/scripts/fonts.py', out + '/used2.json', out + '/fonts2', '--ttf'], { encoding: 'utf8' }).split('\n').filter((l) => /MISSING/.test(l)).join('\n') || 'fonts ok');
