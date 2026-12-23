// Builds the static site into dist/. Every word is in the first HTML: the screens are SVG text placed glyph by glyph.
// usage: node scripts/build.mjs [--data data/site.json] [--out dist] [--no-images] [--ttf]
// env:   SITE_URL=https://example.org/path/  (absolute address of the site, for canonical links, og:image and the sitemap)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { measureCtx, ROOT, createCanvas } from './lib/env.mjs';
import { SvgCtx, FACE_CSS } from '../src/core/svgctx.js';
import { createKit, W, H } from '../src/core/kit.js';
import { createYear } from '../src/core/screens/year.js';
import { createHome } from '../src/core/screens/home.js';
import { createRay } from '../src/core/screens/ray.js';
import { createReading } from '../src/core/screens/reading.js';
import { createKind } from '../src/core/screens/kind.js';
import { createCard, CW, CH } from '../src/core/screens/card.js';
import { createName } from '../src/core/screens/name.js';
import { buildModel } from '../src/core/model.js';
import { gz, PAL, INK, BONE, numBare } from '../src/core/ganzhi.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes('--' + k);
const DATA = path.resolve(ROOT, arg('data', fs.existsSync(path.join(ROOT, 'data/site.json')) ? 'data/site.json' : 'data/sample/names.json')), OUT = path.resolve(ROOT, arg('out', 'dist'));
const SITE = (process.env.SITE_URL || '').replace(/\/?$/, '/').replace(/^\/$/, '');
if (!fs.existsSync(DATA)) { console.error(`no data at ${path.relative(ROOT, DATA)}: run scripts/fetch-genrank.mjs and scripts/match-years.mjs first (see README)`); process.exit(1); }
const S = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const Y1 = S.bark || +S.week.start.slice(0, 4);
// Beside a year stands the name of the site it was read on. Where the data only says "공개 자료" (the site's name was long), the name is taken from the address.
const siteOf = (url) => { try { const p = new URL(url).hostname.replace(/^(www|m)\./, '').split('.'), n = p.length > 2 && /^(co|or|ne|go|ac|com|net|org)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? 3 : 2; return p.slice(-n).join('.'); } catch { return null; } };
for (const it of S.names) if (it.srcUrl && (!it.src || it.src === '공개 자료')) it.src = siteOf(it.srcUrl) || it.src;
// every name gets an address of its own on this site
const seen = new Set(); const slugify = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣ぁ-んァ-ヶ一-龥]+/g, '-').replace(/^-+|-+$/g, '') || 'name';
for (const it of S.names) { let s = slugify(it.slug || it.n), i = 2; while (seen.has(s)) s = slugify(it.slug || it.n) + '-' + i++; seen.add(s); it.id = s; }
const model = buildModel({ names: S.names, week: S.week, Y1, sample: !!S.note });
const L = createKit(model), Yr = createYear(L), Home = createHome(L), Ray = createRay(L), Reading = createReading(L), Kind = createKind(L), Card = createCard(L), Nm = createName(L, Yr), mc = measureCtx(), mk = () => new SvgCtx(mc);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WEEK = `${model.week.y}년 ${model.week.w}주`;
const N = (n) => n.toLocaleString('en-US');      // a count: 3,811 (years never go through this)

// ---------- which characters each font must hold
const used = {}; const use = (cls, text) => { const set = (used[cls] = used[cls] || new Set()); for (const ch of text) set.add(ch); };
const collectSvg = (svg) => { for (const m of svg.matchAll(/<(?:text|tspan) class="(\w+)"[^>]*>([^<]*)</g)) use(m[1], m[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')); };
const collectDoc = (html) => { const text = html.replace(/<[^>]+>/g, ' ').replace(/[ \t\r\n]+/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'); for (const c of ['pk', 'pb', 'ps']) use(c, text.replace(/[\u4e00-\u9fff]/g, '')); use('n9', text.replace(/[^0-9.,:·\- ]/g, '')); use('sb', text.replace(/[^\u4e00-\u9fff]/g, '')); };
const files = []; const write = (rel, body) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); files.push(rel); };

// ---------- page shell
const FONT_FILES = [['DG Gothic', 900, 'dg-gothic-900'], ['DG Gothic', 700, 'dg-gothic-700'], ['DG Gothic', 600, 'dg-gothic-600'], ['DG Gothic', 500, 'dg-gothic-500'], ['DG Serif', 900, 'dg-serif-900'], ['DG Digits', 900, 'dg-digits-900'], ['DG Digits', 800, 'dg-digits-800']];
const fontCss = (root) => FONT_FILES.map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w};font-style:normal;font-display:block;src:url(${root}fonts/${f}.woff2) format("woff2")}`).join('');
const CSS = `html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body{margin:0}
.screen{overflow:hidden}.screen svg{display:block;width:100%;max-width:560px;margin:0 auto;overflow:visible;pointer-events:none}.screen svg a{pointer-events:auto}
svg text{font-kerning:none;font-variant-ligatures:none}svg a{cursor:pointer;-webkit-tap-highlight-color:transparent}svg a:focus-visible{outline:none}svg a[data-nofo]:focus-visible{outline:2px solid currentColor;outline-offset:2px}svg .fo{opacity:0;pointer-events:none}svg a:focus-visible .fo{opacity:1}
.doc,.foot .in{max-width:520px;margin:0 auto;padding:0 20px}.doc,.foot{font-family:"DG Gothic",system-ui,sans-serif;font-weight:600;font-size:15px;line-height:1.65;font-kerning:none;word-break:keep-all;overflow-wrap:anywhere;line-break:strict}
.doc{padding-top:26px;padding-bottom:44px}.doc a,.foot a{color:inherit;text-underline-offset:3px;text-decoration-thickness:1.1px;position:relative}
.doc a:focus-visible,.foot a:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:2px}
.doc a::after,.foot a::after{content:"";position:absolute;left:0;right:0;top:-14px;bottom:-14px}
.bar{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:12px;border-bottom:1.1px solid;padding-bottom:10px}.bar a{text-decoration:none}.bar b{font-weight:700;font-size:14px}
.hj{font-family:"DG Serif",serif;font-weight:900;line-height:0}.n{font-family:"DG Digits",sans-serif;font-weight:900;font-size:1.22em;letter-spacing:.01em;line-height:0}
.doc h1{font-weight:900;font-size:34px;line-height:1.18;letter-spacing:-.045em;margin:28px 0 12px;text-wrap:balance}.doc h1 .n{font-size:1.5em;letter-spacing:0}.doc h1 .hj{font-size:1.1em;letter-spacing:0}
.doc h2{font-weight:900;font-size:19px;letter-spacing:-.03em;margin:34px 0 8px}.doc p{margin:0 0 12px}.doc .lead{font-size:15.5px}.doc .small{font-size:12.5px}
.rows{list-style:none;margin:18px 0 0;padding:0;border-top:1.1px solid}.rows li{padding:11px 0 12px;border-bottom:1.1px solid}.rows .k{display:block;font-weight:900;font-size:11.5px}.rows .nm{display:block;width:fit-content;max-width:100%;font-weight:900;font-size:25px;letter-spacing:-.04em;line-height:1.22;text-decoration:none;margin:1px 0 3px}.rows .mt{display:flex;justify-content:space-between;gap:0 10px;flex-wrap:wrap;font-size:12px}.rows .mt .yr{margin-left:auto;text-align:right}.rows .nm::after{top:-16px;bottom:-3px}.rows .mt a::after{top:-5px;bottom:-20px}.rows .yr a::after{top:-8px;bottom:-22px}
.foot{border-top:1.1px solid;padding-bottom:36px;font-size:12.5px}.foot nav{display:flex;flex-wrap:wrap;gap:22px 16px;padding-top:20px;margin-bottom:24px;font-weight:700;font-size:13.5px}.foot nav span{display:flex;gap:16px;white-space:nowrap}.foot nav a::after{top:-11px;bottom:-11px}.foot p{margin:0 0 4px}
.screen{position:relative}.yi-input{position:absolute;opacity:0;border:0;border-radius:0;padding:0;margin:0;font-size:16px;line-height:1;background:transparent;color:transparent;caret-color:transparent;outline:0;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}
#yi.on rect{stroke:currentColor;stroke-width:1.7;animation:dg-blink 1.1s steps(2,jump-none) infinite}@keyframes dg-blink{50%{opacity:.25}}#go{transition:opacity .15s}#go.off{opacity:.4;pointer-events:none}
#yi .n9{transition:opacity .12s}#yi.ghost .n9{opacity:.3}#yi.bad .n9{animation:dg-shake .38s cubic-bezier(.36,.07,.19,.97)}@keyframes dg-shake{20%,60%{transform:translate(-4px,0)}40%,80%{transform:translate(4px,0)}}
#yq.out{visibility:hidden}#yn{letter-spacing:-.25px}
@media (min-width:900px) and (max-height:699px){.screen svg{max-width:420px}.doc,.foot .in{max-width:380px}}
@media (min-width:900px) and (min-height:700px) and (max-height:799px){.screen svg{max-width:480px}.doc,.foot .in{max-width:440px}}
@media (min-width:1400px) and (min-height:1000px){.screen svg{max-width:660px}.doc,.foot .in{zoom:1.18}}
@media (min-width:1800px) and (min-height:1200px){.screen svg{max-width:760px}.doc,.foot .in{zoom:1.357}}
@view-transition{navigation:auto}
::view-transition{pointer-events:none}
::view-transition-old(root),::view-transition-new(root){animation-duration:.3s;animation-timing-function:cubic-bezier(.65,0,.35,1)}
html[data-dir=down]::view-transition-old(root){animation-name:dg-out-up}html[data-dir=down]::view-transition-new(root){animation-name:dg-in-up}
html[data-dir=up]::view-transition-old(root){animation-name:dg-out-down}html[data-dir=up]::view-transition-new(root){animation-name:dg-in-down}
@keyframes dg-out-up{to{transform:translateY(-100vh)}}@keyframes dg-in-up{from{transform:translateY(100vh)}}@keyframes dg-out-down{to{transform:translateY(100vh)}}@keyframes dg-in-down{from{transform:translateY(-100vh)}}
@media (prefers-reduced-motion:reduce){::view-transition-old(root),::view-transition-new(root){animation:none}#yi.on rect,#yi.bad .n9{animation:none}}`;
// ---------- links drawn on arcs: where a finger lands, and what the Tab key shows
// A link on a curve has no useful box, since its words run along an arc. When a slice is put together each link gets, from what the
// drawing already says: (1) a band to press, 44 units tall where its neighbours leave room (a later link wins where two bands meet), and
// (2) a mark of its own for keyboard focus, in place of the browser's box: a rule under its words in their own colour, or a ring round a capsule.
const f2 = (v) => +v.toFixed(2), listOf = (s) => s.trim().split(/\s+/).map(Number), attr = (s, k) => new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(s)?.[1];
const TAP = 48, HITP = (d, w, cap = '') => `<path class="hit" d="${d}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="${f2(w)}"${cap} pointer-events="stroke"/>`;
function textRuns(inner) {      // every <text> of a link: where its glyphs start, how they turn, the largest size in it, its colour
  const out = [];
  for (const m of inner.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const pts = []; let fs = 0;
    const take = (a) => { const x = attr(a, 'x'), y = attr(a, 'y'), f = +(attr(a, 'font-size') || 0); if (x == null || y == null) return; const xs = listOf(x), ys = listOf(y), rs = attr(a, 'rotate') ? listOf(attr(a, 'rotate')) : [0]; xs.forEach((v, i) => pts.push({ x: v, y: ys[Math.min(i, ys.length - 1)], a: rs[Math.min(i, rs.length - 1)] * Math.PI / 180 })); fs = Math.max(fs, f); };
    take(m[1]); for (const t of m[2].matchAll(/<tspan\b([^>]*)>/g)) take(t[1]);
    if (pts.length && fs) out.push({ fill: attr(m[1], 'fill') || 'currentColor', fs, pts });
  }
  return out;
}
// a line that follows a run of glyphs, `off` units below the baseline (above it when negative), to the far edge of the last glyph
function along(run, off) {
  const P = run.pts, f1 = (v) => +v.toFixed(1), q = (p, t = 0) => [f1(p.x - Math.sin(p.a) * off + Math.cos(p.a) * t), f1(p.y + Math.cos(p.a) * off + Math.sin(p.a) * t)], last = P[P.length - 1];
  const adv = P.length > 1 ? Math.min(run.fs * 1.1, Math.max(run.fs * 0.3, Math.hypot(last.x - P[P.length - 2].x, last.y - P[P.length - 2].y))) : run.fs * 0.9;
  // a point where the line has turned 3 degrees or run 28 units since the last one: enough to look round, and a third of the weight
  const keep = [P[0]]; for (const p of P.slice(1)) { const k = keep[keep.length - 1]; if (Math.abs(p.a - k.a) >= 0.052 || Math.hypot(p.x - k.x, p.y - k.y) >= 28) keep.push(p); }
  return [...keep.map((p) => q(p)), q(last, adv)];
}
const poly = (lines) => lines.map((pts) => 'M' + pts.map((p) => p.join(' ')).join('L')).join('');
function arcOf(d) {      // the arcs the kit draws: M x0 y0 A r r 0 large 1 x1 y1, centre below the chord unless the arc is the larger one
  const m = /^M(\S+) (\S+)A(\S+) \S+ 0 ([01]) 1 (\S+) (\S+)$/.exec(d); if (!m) return null;
  const [x0, y0, r, , x1, y1] = [+m[1], +m[2], +m[3], 0, +m[5], +m[6]], c = Math.hypot(x1 - x0, y1 - y0) / 2; if (!(c > 0) || r < c) return null;
  let nx = -(y1 - y0) / (2 * c), ny = (x1 - x0) / (2 * c); if ((ny < 0) !== (m[4] === '1')) { nx = -nx; ny = -ny; }
  const h = Math.sqrt(r * r - c * c), cx = (x0 + x1) / 2 + nx * h, cy = (y0 + y1) / 2 + ny * h;
  return { r, cy, at: (r2) => `M${f2(cx + (x0 - cx) * r2 / r)} ${f2(cy + (y0 - cy) * r2 / r)}A${f2(r2)} ${f2(r2)} 0 ${m[4]} 1 ${f2(cx + (x1 - cx) * r2 / r)} ${f2(cy + (y1 - cy) * r2 / r)}` };
}
function wire(svg, bg) {
  const links = [...svg.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => { const hit = /<path class="hit" d="([^"]+)"[^>]*?stroke-width="([\d.]+)"[^>]*\/>/.exec(m[2]), label = attr(m[1], 'aria-label') || ''; return { src: m[0], attrs: m[1], inner: m[2], hit: hit && { tag: hit[0], d: hit[1], w: +hit[2], arc: arcOf(hit[1]) }, meta: /^GenRank에서 |근거 보기$/.test(label) }; });
  links.forEach((l, i) => {
    let inner = l.inner, mark = '', lead = '';
    const cap = /^<path d="([^"]+)" fill="none" stroke="([^"]+)" stroke-width="([\d.]+)" stroke-linecap="round"\/>/.exec(inner), runs = textRuns(inner);
    // (1) the band to press
    if (l.hit?.arc && l.hit.w < TAP) {
      const { arc, w } = l.hit, prev = links[i - 1], next = links[i + 1], twin = (o) => (o?.meta && o.hit?.arc && Math.abs(o.hit.arc.r - arc.r) > 6 && Math.abs(o.hit.arc.r - arc.r) < 40 ? o.hit.arc.r : null);
      let lo = arc.r - TAP / 2, hi = arc.r + TAP / 2;                                   // a ring's own link: the same band, taller
      if (arc.cy > hi - TAP && arc.cy < hi) { hi = arc.cy; lo = hi - TAP; }             // at the top of a slice the band would run off the page: it moves down by as much
      if (l.meta) {                                                                     // the small links under a name: its words stay above, so the band grows downward only
        hi = arc.r + w / 2; lo = hi - TAP;
        const below = l.meta && twin(next) != null && twin(next) < arc.r ? twin(next) : null, above = twin(prev) != null && twin(prev) > arc.r ? twin(prev) : null;
        if (below != null) { hi = arc.r + 16; lo = (arc.r + below) / 2; }               // two lines stacked: they share the room, the upper one borrows a little from the name's descenders
        else if (above != null) { hi = (arc.r + above) / 2; lo = Math.min(arc.r - 28, hi - 30); }
      }
      inner = inner.replace(l.hit.tag, HITP(arc.at((lo + hi) / 2), hi - lo));
    } else if (!l.hit && cap && +cap[3] < 54) inner += HITP(cap[1], 54);                 // a capsule: taller to the finger, as long as it looks
    else if (!l.hit && !cap && runs.length) { const lift = links[i + 1]?.meta ? -0.56 : -0.34; inner += HITP(poly(runs.map((r) => along(r, r.fs >= 26 ? lift * r.fs : -0.1 * r.fs))), TAP); }      // large words: the band is centred on them, or sits high when small links hang under a name; small words: on their own line
    // (2) the mark for the Tab key
    if (cap) lead = `<path class="fo" d="${cap[1]}" fill="none" stroke="${cap[2]}" stroke-width="${f2(+cap[3] + 9)}" stroke-linecap="round"/><path class="fo" d="${cap[1]}" fill="none" stroke="${bg || '#888'}" stroke-width="${f2(+cap[3] + 5)}" stroke-linecap="round"/>`;
    else if (runs.length) {
      const big = Math.max(...runs.map((r) => r.fs)), main = runs.filter((r) => r.fs >= big * 0.7), top = Math.max(...main.map((r) => r.fs)), off = 2 + 0.09 * top, lines = [];
      for (const r of main) { const pts = along(r, off), before = lines[lines.length - 1], gap = before ? Math.hypot(pts[0][0] - before[before.length - 1][0], pts[0][1] - before[before.length - 1][1]) : Infinity; if (gap < 1.3 * top) before.push(...pts); else lines.push(pts); }
      mark = `<path class="fo" d="${poly(lines)}" fill="none" stroke="${main[0].fill}" stroke-width="${top >= 20 ? 2.4 : 1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const at = inner.indexOf('<path class="hit"'), body = mark ? (at < 0 ? inner + mark : inner.slice(0, at) + mark + inner.slice(at)) : inner;
    l.out = `<a${l.attrs}${cap || mark ? '' : ' data-nofo'}>${lead}${body}</a>`;
  });
  let i = 0; return svg.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, () => links[i++].out);
}
// The brand, the source and the neighbouring rings are drawn again at the top of every slice. For the Tab key each is one stop, the first.
function oneStop(body) { const seen = new Set(); return body.replace(/<a (href="[^"]*" aria-label="[^"]*")/g, (m, k) => (seen.has(k) ? `<a tabindex="-1" ${k}` : (seen.add(k), m))); }
function page({ root, pathname, title, desc, bg, fg, body, og, head = '' }) {
  body = oneStop(body);
  const canonical = SITE ? SITE + pathname : null, ogUrl = og ? (SITE ? SITE + og : root + og) : null;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${head}<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${bg}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="동갑내기">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${ogUrl ? `<meta property="og:image" content="${esc(ogUrl)}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:url" content="${esc(canonical)}">\n` : ''}<link rel="icon" href="${root}icon.svg" type="image/svg+xml">
<link rel="preload" href="${root}fonts/dg-gothic-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/dg-serif-900.woff2" as="font" type="font/woff2" crossorigin>
<style>${fontCss(root)}${FACE_CSS}${CSS}html{background:${bg};color:${fg}}</style>
<script src="${root}js/slide.js"></script>
</head>
<body>
${body}
<script type="module" src="${root}js/app.js"></script>
</body>
</html>
`;
}
const slice = (inner, h, label, id, bg) => { inner = wire(inner, bg); collectSvg(inner); for (const m of inner.matchAll(/ data-late="([^"]*)"/g)) use('pb', m[1]); return `<div class="screen"${id ? ` id="${id}"` : ''}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" role="group" aria-label="${esc(label)}">${inner}</svg></div>\n`; };
const SRC = 'https://www.genrank.com/ko-kr';
const grCat = (key) => `${SRC}/c/${key}`, grName = (it) => (it.slug ? `${SRC}/e/${encodeURIComponent(it.slug)}` : grCat(it.catKey));
// where a name's year was read: the page it was found on (a Wikipedia article, a maker's own page), else its Wikidata item
const basisUrl = (it) => it.srcUrl || (it.qid ? `https://www.wikidata.org/wiki/${it.qid}` : null), basisName = (it) => it.src || 'Wikidata';
// a year in words and in markup: 1998 · 기원전 4년 · 기원전 563년 무렵
const yearText = (y) => (y < 0 ? `기원전 ${-y}년` : `${y}년`), numY = (y) => (y < 0 ? `기원전 <span class="n">${-y}</span>` : `<span class="n">${y}</span>`);
const ageOf = (y) => Y1 - (y < 0 ? y + 1 : y);
const urls = (root) => ({ home: root, source: SRC, year: (y) => (y >= model.Y0 && y <= Y1 ? `${root}y/${y}/` : null), kind: (k) => `${root}k/${k.key}/`, name: (it) => `${root}n/${it.id}/`, genrank: grName, genrankCat: (k) => grCat(k.catKey), basis: basisUrl, pith: `${root}pith/` });
function footer(root, o = {}) {
  const rings = `${o.newer ? `<a href="${root}y/${o.newer}/">위로 ${o.newer}</a>` : ''}${o.older ? `<a href="${root}y/${o.older}/">아래로 ${o.older}</a>` : ''}`;      // the two groups break apart as wholes on a narrow screen
  const html = `<footer class="foot"><div class="in"><nav>${rings ? `<span>${rings}</span>` : ''}<span><a href="${root}">첫 화면</a><a href="${root}#read">나이테 읽기</a><a href="${root}pith/">고갱이</a><a href="${root}about/">만든 방법</a></span></nav>
<p>출처: <a href="${SRC}" target="_blank" rel="noopener">GenRank.com</a> · ${WEEK} 측정. AI가 답에서 추천한 이름이며, 품질이나 판매 순위가 아닙니다.</p>
<p>태어난 해의 근거는 이름마다 달아 둔 고리에 있습니다(Wikidata, 위키백과, 공식 사이트 등). 간지는 양력 해를 따랐습니다.${model.sample ? ' 지금은 견본 자료로 지은 미리보기입니다.' : ''}</p></div></footer>`;
  collectDoc(html); return html;
}
const bar = (root) => `<div class="bar"><a href="${root}"><b><span class="hj">同甲</span> 동갑내기</b></a><span>출처: GenRank.com · ${WEEK}</span></div>`;
const row = (root, it, o = {}) => `<li><span class="k">${esc(o.lead || it.k)}</span><a class="nm" href="${root}n/${it.id}/">${esc(it.n)}</a><span class="mt"><a href="${esc(grName(it))}" target="_blank" rel="noopener">GenRank ${esc(it.cat)} <span class="n">${it.r}</span>위 ↗</a><span class="yr"><a href="${it.y >= model.Y0 ? `${root}y/${it.y}/` : `${root}pith/`}">${numY(it.y)}${it.y < 0 ? '년' : ''}${it.c ? ' 무렵' : ''} ${esc(it.b)}</a>${basisUrl(it) ? ` · <a href="${esc(basisUrl(it))}" target="_blank" rel="noopener">근거 ${esc(basisName(it))} ↗</a>` : ''}</span></span></li>`;
const doc = (root, inner, o = {}) => { const html = `<main class="doc">${o.bar === false ? '' : bar(root)}${inner}</main>`; collectDoc(html); return html; };

// ---------- pages
function homePage() {
  const root = './', U = urls(root), g = gz(Y1);
  const a = new SvgCtx(mc); Home.drawHome(a, U);
  const b = new SvgCtx(mc), r = Reading.drawReading(b, U);
  const body = `<main>\n${slice(a.toString(), H, '동갑내기: 올해의 나이테와 나무 전체', 'home', g.pal.bg)}${slice(b.toString(), r.h, '나이테 읽기: 분야마다 한가운데 나이테', 'read', g.pal.bg)}</main>\n${footer(root)}`;
  write('index.html', page({ root, pathname: '', title: '동갑내기 同甲: AI가 추천한 이름을 태어난 해의 나이테에', desc: `이번 주에 AI가 추천한 이름 ${N(model.total)}개를 태어난 해의 나이테에 세웠습니다. 같은 나이테에 선 이름이 동갑입니다. 몇 년생인지 넣으면 나와 동갑인 이름이 나옵니다. 출처: GenRank.com, ${WEEK}.`, bg: g.pal.bg, fg: g.pal.fg, body, og: 'og.png' }));
}
function yearPage(year) {
  const g = gz(year), k = L.cnt(year), names = model.namesOf[year] || [], root = '../../';
  const dated = names.filter((x) => /^\d\d-\d\d$/.test(x.d || ''));
  if (dated.length) write(`y/${year}/dongap.ics`, ics(year, dated));
  const U = { ...urls(root), names: k ? '#names' : null, card: 'card.png', ray: '#ddi', ics: dated.length ? 'dongap.ics' : null };
  const a = new SvgCtx(mc); Yr.drawHero(a, year, U);
  let body = `<main data-year="${year}">\n${slice(a.toString(), H, `${year}년 ${g.ko}년의 나이테`, 'ring', g.pal.bg)}`;
  if (k) { const b = new SvgCtx(mc), r = Yr.drawNames(b, year, U); body += slice(b.toString(), r.h, `${year}년에 태어나 아직 불리는 이름 ${k}개`, 'names', g.pal.bg); }
  const rest = names.filter((x) => !model.showOf[year].includes(x));
  if (rest.length) body += doc(root, `<h2>같은 나이테에 선 나머지 이름 <span class="n">${N(rest.length)}</span>개</h2><ol class="rows">${rest.map((x) => row(root, x)).join('')}</ol>`, { bar: false }).replace('<main class="doc">', '<div class="doc" id="rest" style="padding-top:6px">').replace('</main>', '</div>') + '\n';
  { const c = new SvgCtx(mc), r = Ray.drawRay(c, year, U); body += slice(c.toString(), r.h, `${year}년생의 띠동갑과 환갑`, 'ddi', g.pal.bg); }
  body += `</main>\n${footer(root, { newer: year < Y1 ? year + 1 : null, older: year > model.Y0 ? year - 1 : null })}`;
  const title = `${year}년생 동갑내기: ${g.ko}년, ${g.el.adj} ${g.animal}의 해`;
  const desc = k ? `${year}년(${g.ko}년)에 태어나 이번 주에도 AI가 추천하는 이름 ${k}개: ${names.slice(0, 4).map((x) => x.n).join(', ')}${k > 4 ? ' 외' : ''}. 같은 나이테에 선 이름이 동갑입니다. 출처: GenRank.com, ${WEEK}.`
    : `${year}년(${g.ko}년), ${g.el.adj} ${g.animal}의 해. 이 해에 태어나 이번 주에 AI가 추천하는 이름은 아직 없습니다. 출처: GenRank.com, ${WEEK}.`;
  write(`y/${year}/index.html`, page({ root, pathname: `y/${year}/`, title, desc, bg: g.pal.bg, fg: g.pal.fg, body, og: `y/${year}/og.png` }));
}
function kindPage(kind) {
  const root = '../../', U = urls(root), a = new SvgCtx(mc), r = Kind.drawKind(a, kind, U);
  const list = model.names.filter((x) => x.k === kind.k).sort((p, q) => q.y - p.y || p.n.localeCompare(q.n, 'ko'));
  const inner = `<h1>${esc(kind.k)}, 어린 이름부터</h1><p class="lead">GenRank ${kind.cats > 1 ? `순위 ${kind.cats}곳` : `${esc(kind.cat)} 순위`}에서 태어난 해를 찾은 이름 <span class="n">${N(list.length)}</span>개입니다. 껍질 쪽 어린 이름에서 고갱이 쪽 오래된 이름으로 내려갑니다.</p><ol class="rows">${list.map((it) => row(root, it, { lead: `${yearText(it.y)} · ${gz(it.y).ko}년` })).join('')}</ol>`;
  const body = `<main>\n${slice(a.toString(), r.h, `${kind.k}의 나이테 읽기`, 'read', gz(Y1).pal.bg)}</main>\n<div style="background:${BONE};color:${INK}">${doc(root, inner, { bar: false }).replace('<main class="doc">', '<div class="doc">').replace('</main>', '</div>')}</div>\n${footer(root)}`;
  write(`k/${kind.key}/index.html`, page({ root, pathname: `k/${kind.key}/`, title: `${kind.k}의 나이: 이름의 절반은 ${kind.median}년 뒤에 태어났습니다 | 동갑내기`, desc: `AI가 이번 주에 추천한 ${kind.k} 이름 ${N(list.length)}개를 태어난 해로 세웠습니다. 한가운데 나이테는 ${kind.median}년, 가장 오래된 이름은 ${kind.oldest.n}(${yearText(kind.oldest.y)}), 가장 어린 이름은 ${kind.youngest.n}(${yearText(kind.youngest.y)}). 출처: GenRank.com, ${WEEK}.`, bg: gz(Y1).pal.bg, fg: gz(Y1).pal.fg, body, og: 'og.png' }));
}
function namePage(it) {
  const root = '../../', inTree = it.y >= model.Y0, g = gz(it.y), pal = inTree ? g.pal : PAL[4], mates = (inTree ? model.namesOf[it.y] : model.old).filter((x) => x !== it), age = ageOf(it.y);
  // a full ring can hold hundreds of names: a name's own page lists the twelve best ranked of them, in the ring's order
  const best = new Set(mates.slice().sort((p, q) => p.r - q.r).slice(0, 12)), shown = mates.filter((x) => best.has(x)), countWord = (n) => ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'][n] || String(n);
  const hero = Nm.drawName(mk, it, { ...urls(root), mates: mates.length ? '#mates' : null });
  const inner = `<h2>${mates.length ? `같은 ${inTree ? '나이테에 선 동갑' : '고갱이에 선 이름'} <span class="n">${N(mates.length)}</span>개` : '같은 나이테에 선 이름은 아직 없습니다'}</h2>${mates.length ? `<ol class="rows">${shown.map((x) => row(root, x)).join('')}</ol>` : ''}${mates.length > shown.length ? `<p class="small" style="margin-top:14px">순위가 앞선 ${countWord(shown.length)} 이름만 가나다순으로 적었습니다. 나머지 <span class="n">${N(mates.length - shown.length)}</span>개는 <a href="${inTree ? `${root}y/${it.y}/` : `${root}pith/`}">${inTree ? `${it.y}년 나이테` : '고갱이'}</a>에 있습니다.</p>` : ''}`;
  write(`n/${it.id}/index.html`, page({ root, pathname: `n/${it.id}/`, title: `${it.n}: ${yearText(it.y)}생, ${g.ko}년 ${g.animal}띠 | 동갑내기`, desc: `${it.n}: ${yearText(it.y)}${it.c ? ' 무렵' : ''} ${it.b}. 이번 주 AI 추천에서 GenRank ${it.cat} ${it.r}위. ${mates.length ? `동갑은 ${mates.slice(0, 3).map((x) => x.n).join(', ')}${mates.length > 3 ? ' 외' : ''}.` : ''} 출처: GenRank.com, ${WEEK}.`, bg: pal.bg, fg: pal.fg, body: `<main data-page="${esc(it.n)}">\n${slice(hero.ctx.toString(), hero.h, `${it.n}: ${yearText(it.y)} ${it.b}`, 'name', pal.bg)}</main>\n${doc(root, inner, { bar: false }).replace('<main class="doc">', '<div class="doc" id="mates" style="padding-top:2px">').replace('</main>', '</div>')}\n${footer(root, inTree ? { newer: it.y < Y1 ? it.y + 1 : null, older: it.y > model.Y0 ? it.y - 1 : null } : { newer: model.Y0 })}`, og: inTree ? `y/${it.y}/og.png` : 'og.png' }));
}
function pithPage() {
  const root = '../', hero = Nm.drawPith(mk, { ...urls(root), list: '#list' }), inner = `<h2>고갱이에 선 이름 <span class="n">${N(model.old.length)}</span>개, 오래된 이름부터</h2><ol class="rows">${model.old.map((x) => row(root, x, { lead: `${yearText(x.y)} · ${gz(x.y).ko}년` })).join('')}</ol>`;
  write('pith/index.html', page({ root, pathname: 'pith/', title: `고갱이: ${model.Y0 - 1}년과 그 전에 태어난 이름 | 동갑내기`, desc: `${model.Y0}년보다 먼저 태어나 이번 주에도 AI가 추천하는 이름 ${N(model.old.length)}개: ${model.old.slice(0, 4).map((x) => x.n).join(', ')}. 출처: GenRank.com, ${WEEK}.`, bg: INK, fg: BONE, body: `<main data-page="고갱이">\n${slice(hero.ctx.toString(), hero.h, `고갱이: ${model.Y0 - 1}년과 그 전에 태어난 이름`, 'pith', INK)}</main>\n${doc(root, inner, { bar: false }).replace('<main class="doc">', '<div class="doc" id="list" style="padding-top:2px">').replace('</main>', '</div>')}\n${footer(root, { newer: model.Y0 })}`, og: 'og.png' }));
}
function aboutPage() {
  const root = '../', hero = Nm.drawAbout(mk, { ...urls(root), text: '#text' }), src = fs.readFileSync(path.join(ROOT, 'src/pages/about.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => ({ week: WEEK, total: model.total.toLocaleString('en-US'), undatedLine: (S.undated_count ?? model.undated) > 0 ? ` 해를 찾지 못한 이름 <span class="n">${(S.undated_count ?? model.undated).toLocaleString('en-US')}</span>개는 세우지 않았습니다. 대부분 순위가 뒤쪽인 앱과 서비스로, 공개된 자료에서 처음 나온 해를 확인하지 못한 것들입니다.` : '', y0: model.Y0, y1: Y1, kinds: model.kinds.length, byHand: model.names.filter((x) => x.srcUrl && !x.qid).length.toLocaleString('en-US'), byWiki: model.names.filter((x) => x.srcUrl && x.qid).length.toLocaleString('en-US') })[k] ?? '');
  write('about/index.html', page({ root, pathname: 'about/', title: '만든 방법: 동갑내기는 무엇을 어떻게 세웠나', desc: '동갑내기가 GenRank의 주간 AI 추천 데이터에 Wikidata, 위키백과, 공개된 자료에서 읽은 태어난 해를 어떻게 맞추고, 나이테 두께와 색을 어떻게 정했는지, 어디까지 확인했는지 적었습니다.', bg: gz(Y1).pal.bg, fg: gz(Y1).pal.fg, body: `<main data-page="만든 방법">\n${slice(hero.ctx.toString(), hero.h, '만든 방법: 나이테 한 테가 말하는 것', 'about', gz(Y1).pal.bg)}</main>\n<div class="band" style="background:${BONE};color:${INK}">${doc(root, src, { bar: false }).replace('<main class="doc">', '<div class="doc" id="text">').replace('</main>', '</div>')}</div>\n${footer(root)}`, og: 'og.png' }));
}
function notFound() {
  const root = SITE || '/', hero = Nm.drawLost(mk, urls(root));
  write('404.html', page({ root, pathname: '404.html', title: '아직 자라지 않은 나이테 | 동갑내기', desc: '찾으시는 쪽이 없습니다.', bg: BONE, fg: INK, body: `<main data-page="아직 자라지 않은 나이테">\n${slice(hero.ctx.toString(), hero.h, '아직 자라지 않은 나이테: 찾으시는 쪽이 없습니다', 'lost', BONE)}</main>\n${footer(root)}` }));
}

// a calendar file: each name of the ring that has a full birth date comes back once a year
function ics(year, list) {
  const fold = (l) => l.replace(/(.{1,60})/gu, '$1\r\n ').replace(/\r\n $/, ''), escT = (t) => String(t).replace(/[\\;,]/g, (c) => '\\' + c);
  const ev = list.map((it) => ['BEGIN:VEVENT', `UID:${it.id}-${year}@donggap`, `DTSTAMP:${model.week.start.replace(/-/g, '')}T000000Z`, `DTSTART;VALUE=DATE:${Y1}${it.d.replace('-', '')}`, 'RRULE:FREQ=YEARLY', fold(`SUMMARY:${escT(`${it.n}의 생일 (${year}년생 동갑)`)}`), fold(`DESCRIPTION:${escT(`${it.n}: ${year}년 ${+it.d.slice(0, 2)}월 ${+it.d.slice(3)}일 ${it.b}. 동갑내기${SITE ? ' ' + SITE + 'y/' + year + '/' : ''}`)}`), 'TRANSP:TRANSPARENT', 'END:VEVENT'].join('\r\n')).join('\r\n');
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//donggap//KO\r\nCALSCALE:GREGORIAN\r\n${fold(`X-WR-CALNAME:${year}년생 동갑내기 생일`)}\r\n${ev}\r\nEND:VCALENDAR\r\n`;
}

// ---------- images
function png(w, h, scale, draw) { const cv = createCanvas(w, h), ctx = cv.getContext('2d'); ctx.scale(scale, scale); draw(ctx); return cv.toBuffer('image/png'); }
function images() {
  const k = 1200 / W;
  write('og.png', png(1200, 630, k, (ctx) => { ctx.translate(0, -62); Home.drawHome(ctx, {}); }));
  for (let y = model.Y0; y <= Y1; y++) {
    // the link picture: the top of the ring's screen down to the year block, so the two characters and the year both read
    write(`y/${y}/og.png`, png(1200, 630, 1, (ctx) => { const z = 630 / 440; ctx.fillStyle = gz(y).pal.bg; ctx.fillRect(0, 0, 1200, 630); ctx.translate((1200 - W * z) / 2, -50 * z); ctx.scale(z, z); Yr.drawHero(ctx, y, {}); }));
    write(`y/${y}/card.png`, png(CW * 3, CH * 3, 3, (ctx) => Card.drawCard(ctx, y)));
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
homePage();
for (let y = model.Y0; y <= Y1; y++) yearPage(y);
for (const kind of model.kinds) kindPage(kind);
for (const it of model.names) namePage(it);
pithPage(); aboutPage(); notFound();
if (!has('no-images')) images();
// the client: the same drawing code, served as plain modules
for (const f of fs.readdirSync(path.join(ROOT, 'src/core'))) if (f.endsWith('.js')) write(`js/core/${f}`, fs.readFileSync(path.join(ROOT, 'src/core', f)));
for (const f of fs.readdirSync(path.join(ROOT, 'src/core/screens'))) write(`js/core/screens/${f}`, fs.readFileSync(path.join(ROOT, 'src/core/screens', f)));
for (const f of fs.readdirSync(path.join(ROOT, 'src/client'))) write(`js/${f}`, fs.readFileSync(path.join(ROOT, 'src/client', f)));
write('icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${[[32, PAL[1].bg], [26, PAL[0].bg], [20, PAL[2].bg], [14, PAL[3].bg], [7, PAL[4].bg]].map(([r, c]) => `<circle cx="32" cy="32" r="${r}" fill="${c}"/>`).join('')}</svg>`);
write('robots.txt', `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}sitemap.xml\n` : ''}`);
if (SITE) write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.filter((f) => f.endsWith('index.html')).map((f) => `<url><loc>${esc(SITE + encodeURI(f.replace(/index\.html$/, '')))}</loc><lastmod>${model.week.start}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('.nojekyll', '');
const usedPath = path.join(OUT, 'used-chars.json');
fs.writeFileSync(usedPath, JSON.stringify(Object.fromEntries(Object.entries(used).map(([k, v]) => [k, [...v].sort().join('')]))));
const rep = execFileSync('python3', [path.join(ROOT, 'scripts/fonts.py'), usedPath, path.join(OUT, 'fonts'), ...(has('ttf') ? ['--ttf'] : [])], { encoding: 'utf8' }).trim();
fs.rmSync(usedPath);
if (/MISSING/.test(rep)) console.log(rep.split('\n').filter((l) => /MISSING/.test(l)).join('\n'));
console.log(`built ${files.length} files into ${OUT}: ${model.total} names, ${Y1 - model.Y0 + 1} rings, week ${model.week.start}${SITE ? '' : ' (SITE_URL not set: no canonical links, no sitemap)'}`);
