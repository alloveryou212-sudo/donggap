// Builds the static site into dist/. Every word is in the first HTML: the screens are SVG text placed glyph by glyph.
// usage: node scripts/build.mjs [--data data/site.json] [--out dist] [--no-images] [--ttf]
// env:   SITE_URL=https://example.org/path/  (absolute address of the site, for canonical links, og:image and the sitemap)
//        REPO_URL=https://github.com/owner/repo  (the public repository, once there is one: the about page links it)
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
import { buildModel, byGanada, lowerMedian } from '../src/core/model.js';
import { gz, PAL, INK, BONE, numCount, STEMS, BRANCHES, STEMS_KO, BRANCHES_KO, ANIMALS, ELEMENTS } from '../src/core/ganzhi.js';
import { ringsOf, swatch, drawWe, WE_VIEW, WE_WIDE, NIGHT } from '../src/core/we-draw.js';
import { findsOf, quizOf, oddOf, ageSay, placeSay, rowSay, placeOf, count as ageCount, tieOf, tieHead, NUMERALS, wa, ga, eun, tpl, ROLE_KEYS, askCard, tieCard, gapSeg, gapWords, momentOf, momentSay } from '../src/core/we-finds.js';
import { drawAsk, drawTie, CARD_W, CARD_H } from '../src/core/we-card.js';
import { siteCss, faceOf } from './lib-site/css.mjs';
import { PAGE_KINDS, headTags } from './lib-site/pages.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes('--' + k);
const DATA = path.resolve(ROOT, arg('data', 'data/site.json')), OUT = path.resolve(ROOT, arg('out', 'dist'));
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
const model = buildModel({ names: S.names, week: S.week, Y1, sample: !!S.note, undated: S.undated_count });
const L = createKit(model), Yr = createYear(L), Home = createHome(L), Ray = createRay(L), Reading = createReading(L), Kind = createKind(L), Card = createCard(L), Nm = createName(L, Yr), mc = measureCtx(), mk = () => new SvgCtx(mc);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// the week is a date, never a week number: "2026년 12월 20일 주" (long) and "12월 20일 주" (short), from the first day of GenRank's week
const [WY, WM, WD] = model.week.start.split('-').map(Number), WEEK = `${WY}년 ${WM}월 ${WD}일 주`;
const N = (n) => n.toLocaleString('en-US');      // a count: 3,811 (years never go through this)
const REPO = (process.env.REPO_URL || '').replace(/\/$/, '');      // the public repository, once there is one: the about page links its issues
const UNDATED = S.undated_count ?? model.undated;
// The week before (data/site.json: since, left, and `new` on a name; scripts/match-years.mjs writes them once there has been a week to compare with):
// a name is new when GenRank did not rank it the week before, and has left when it stood on the tree then and is not ranked now.
const SINCE = S.since?.start ? S.since : null, LEFT = SINCE ? S.left || [] : [];
const dayOf = (iso, add = 0) => { const [y, m, d] = iso.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + add)); return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`; };
const PREV_WEEK = SINCE ? `${dayOf(SINCE.start)} 주` : null, NEXT_WEEK = `${dayOf(model.week.start, 7)} 주`;      // GenRank measures every Sunday: the week after this one starts seven days on
const leftOf = {}; for (const x of LEFT) (leftOf[x.y >= model.Y0 ? x.y : 'pith'] = leftOf[x.y >= model.Y0 ? x.y : 'pith'] || []).push(x);
const newOf = (y) => (model.namesOf[y] || []).filter((x) => x.new);
// A week that is ten days old has not been followed by the next one: the pages say that they still show it (the weekly job found no new week, or could not read it).
const STALE = !model.sample && (Date.now() + 9 * 3600000 - Date.UTC(WY, WM - 1, WD)) / 86400000 >= 10;

// ---------- which characters each font must hold
const used = {}; const use = (cls, text) => { const set = (used[cls] = used[cls] || new Set()); for (const ch of text) set.add(ch); };
const unesc = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const collectSvg = (svg) => { for (const m of svg.matchAll(/<(?:text|tspan) class="(\w+)"[^>]*>([^<]*)</g)) use(m[1], unesc(m[2])); };
// HTML text: each run of words goes to the one face its element is set in (lib-site/css.mjs faceOf), so a face holds only the letters it sets
const HANJA = /[\u4e00-\u9fff]/g;
const useDoc = (face, text) => { const t = unesc(text).replace(/[ \t\r\n]+/g, ' '); use(face, t.replace(HANJA, '')); use('n9', t.replace(/[^0-9.,:·\- ]/g, '')); use('sb', t.replace(/[^\u4e00-\u9fff]/g, '')); };
function collectDoc(html) {
  const stack = ['ps']; let last = 0;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g)) {
    const text = html.slice(last, m.index); last = m.index + m[0].length;
    if (text.trim()) useDoc(stack[stack.length - 1], text);
    if (m[1]) { if (stack.length > 1) stack.pop(); } else if (!/\/\s*$/.test(m[3]) && !/^(br|img|input|meta|link|hr|wbr)$/.test(m[2])) stack.push(faceOf(m[2], m[3], stack[stack.length - 1]));
  }
  if (html.slice(last).trim()) useDoc(stack[stack.length - 1], html.slice(last));
}
const files = []; const write = (rel, body) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); files.push(rel); };

// ---------- page shell
const FONT_FILES = [['DG Gothic', 900, 'dg-gothic-900', 'pk'], ['DG Gothic', 700, 'dg-gothic-700', 'pb'], ['DG Gothic', 600, 'dg-gothic-600', 'ps'], ['DG Gothic', 500, 'dg-gothic-500', 'pm'], ['DG Serif', 900, 'dg-serif-900', 'sb'], ['DG Digits', 900, 'dg-digits-900', 'n9'], ['DG Digits', 800, 'dg-digits-800', 'n8']];      // family, weight, file, the class that asks for it
const fontCss = (root) => FONT_FILES.map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w};font-style:normal;font-display:block;src:url(${root}fonts/${f}.woff2) format("woff2")}`).join('');
const cssOf = siteCss({ PAL, BONE, INK });      // cssOf(['rows', 'yx']): the base rules and the parts a page uses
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
// The brand, the source and the neighbouring rings are drawn again at the top of every slice. For the Tab key and for a screen reader each is one stop, the first.
function oneStop(body) { const seen = new Set(); return body.replace(/<a (href="[^"]*" aria-label="[^"]*")/g, (m, k) => (seen.has(k) ? `<a tabindex="-1" aria-hidden="true" ${k}` : (seen.add(k), m))); }
const abs = (p) => (SITE ? SITE + encodeURI(p) : null);      // a page's full address, once the site has one
const PAGES = [];      // every page as it was written: its address, title, description and link picture (the about page and the pages report read it)
function page({ root, pathname, title, desc, bg, fg, body, og, css = [], ld = null, noindex = false, head = '', theme = null }) {
  PAGES.push({ pathname, title, desc, og, noindex });
  body = oneStop(body);
  const canonical = noindex ? null : abs(pathname), ogUrl = og ? (SITE ? SITE + og : root + og) : null;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${headTags({ title, desc, theme: theme || bg, noindex, canonical, ogUrl })}<link rel="icon" href="${root}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="preload" href="${root}fonts/dg-gothic-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/dg-serif-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/dg-digits-900.woff2" as="font" type="font/woff2" crossorigin>
<style>${fontCss(root)}${FACE_CSS}/*site*/${cssOf(css)}html{background:${bg};color:${fg};--b:${bg};--f:${fg}}</style>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}<script src="${root}js/slide.js"></script>
${head}</head>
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
// a year in words and in markup: 1998년 · 기원전 4년 · 기원전 563년 무렵
const yearText = (y) => (y < 0 ? `기원전 ${-y}년` : `${y}년`), numY = (y) => (y < 0 ? `기원전 <span class="n">${-y}</span>` : `<span class="n">${y}</span>`);
const whenText = (it) => `${yearText(it.y)}${it.c ? ' 무렵' : ''} ${it.b}`;      // 2015년 출시 · 기원전 563년 무렵 출생
const ageOf = (y) => Y1 - (y < 0 ? y + 1 : y);
const kindOf = Object.fromEntries(model.kinds.map((k) => [k.k, k]));
const urls = (root) => ({ home: root, source: SRC, year: (y) => (y >= model.Y0 && y <= Y1 ? `${root}y/${y}/` : null), kind: (k) => `${root}k/${k.key}/`, name: (it) => `${root}n/${it.id}/`, genrank: grName, genrankCat: (k) => grCat(k.catKey), basis: basisUrl, pith: `${root}pith/`, find: `${root}find/`, about: `${root}about/` });

// ---------- HTML parts: a column as wide as the drawing (.doc > .w), lists of names, the year index, the footer
const doc = (inner, o = {}) => { const html = `<div class="doc${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}><div class="w"${o.style ? ` style="${o.style}"` : ''}>${inner}</div></div>`; collectDoc(html); return html; };
// the five rings, small: the brand's mark where the brand is set in HTML (the same circles as icon.svg)
const RINGS = [[32, PAL[1].bg], [26, PAL[0].bg], [20, PAL[2].bg], [14, PAL[3].bg], [7, PAL[4].bg]].map(([r, c]) => `<circle cx="32" cy="32" r="${r}" fill="${c}"/>`).join('');
const MARK = `<svg class="mk" viewBox="0 0 64 64" aria-hidden="true">${RINGS}</svg>`;
const band = (bg, fg, html) => `<div class="band" style="--b:${bg};--f:${fg}">${html}</div>`;
const h1 = (text) => `<h1 class="vh">${esc(text)}</h1>\n`;      // the page's headline for readers that do not see the drawing: the same words the first slice draws
const nameHtml = (n) => { const i = n.indexOf(': '); return i > 0 && i < n.length - 2 ? `${esc(n.slice(0, i + 1))} <i>${esc(n.slice(i + 2))}</i>` : esc(n); };      // a title with a colon breaks after it, not one word later
// A rank is shown with both pages it comes from: the category's page on GenRank (the list the rank stands in) and the name's own page there.
const catHtml = (it) => (it.catKey ? `<a class="x" href="${esc(grCat(it.catKey))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(it.cat)} 분야 순위 보기">${esc(it.cat)}</a>` : esc(it.cat));
const rankHtml = (it, lead = '') => `<span class="gr">${lead}AI 추천 ${catHtml(it)} <a class="x" href="${esc(grName(it))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(it.n)} 보기"><span class="n">${it.r}</span>위</a></span>`;
// one name in a list. year: 'link' (the year opens its ring), 'text' (said, not linked: the page is that ring or the pith), 'none' (the heading above says it)
function row(root, it, o = {}) {
  const kind = kindOf[it.k], lead = o.kind === false ? '' : kind ? `<a class="k" href="${root}k/${kind.key}/">${esc(it.k)}</a>` : `<span class="k">${esc(it.k)}</span>`;      // on a kind's own page every row would say the same word: it is left out
  const yr = `${numY(it.y)}년${it.c ? ' 무렵' : ''}`, when = o.year === 'none' ? esc(it.b) : o.year === 'text' ? `${yr} ${esc(it.b)}` : `<a href="${it.y >= model.Y0 ? `${root}y/${it.y}/` : `${root}pith/`}">${yr}</a> ${esc(it.b)}`;
  const basis = basisUrl(it) ? ` · <a class="x" href="${esc(basisUrl(it))}" target="_blank" rel="noopener">근거 ${esc(basisName(it))}</a>` : '';
  return `<li>${lead}<a class="nm" href="${root}n/${it.id}/">${nameHtml(it.n)}</a><span class="mt">${rankHtml(it)}<span>${when}${basis}</span></span></li>`;
}
const rows = (root, list, o) => `<ol class="rows">${list.map((it) => row(root, it, o)).join('')}</ol>`;
// a name that stood on the tree the week before and is not ranked now: it has no page here any more, so it is words, with its GenRank page beside it
const goneRow = (x) => `<li><span class="k">${esc(x.k)}</span><span class="nm">${nameHtml(x.n)}</span><span class="mt">${rankHtml(x, `${PREV_WEEK}에는 `)}<span>${numY(x.y)}년${x.c ? ' 무렵' : ''} ${esc(x.b)}</span></span></li>`;
const goneRows = (list) => `<ol class="rows">${list.map((x) => goneRow(x)).join('')}</ol>`;
// what a button or a field of the page says once it is used: kept in the page, so the words are set in the page's own letters (the fonts hold only the letters the build has seen)
const sayAttr = (say) => { for (const v of Object.values(say)) use('ps', v); return esc(JSON.stringify(say)); };
// every ring, ten to a line: a year's last digit gives its colour, so each column is one stem
const yearIndex = (root, cur) => `<nav class="yx" aria-label="해 고르기">${'<i></i>'.repeat(model.Y0 % 10)}${Array.from({ length: Y1 - model.Y0 + 1 }, (_, i) => { const y = model.Y0 + i, z = L.cnt(y) ? '' : ' class="z"'; return y === cur ? `<span aria-current="page"${z}>${y}</span>` : `<a href="${root}y/${y}/"${z}>${y}</a>`; }).join('')}</nav><p><a href="${root}pith/">고갱이: ${model.Y0 - 1}년과 그 전에 태어난 이름</a></p>`;
const KINDS_N = `${numCount(model.kinds.length)} 갈래`;      // 열 갈래
const kindsNav = (root, cur) => `<nav aria-label="${KINDS_N}"><ul class="kc">${model.kinds.map((k) => (k === cur ? `<li><span aria-current="page">${esc(k.k)}</span></li>` : `<li><a href="${root}k/${k.key}/">${esc(k.k)}</a></li>`)).join('')}</ul></nav>`;
const SITE_NAV = [['home', '첫 화면', ''], ['read', '나이테 읽기', '#read'], ['kinds', '갈래', '#kinds'], ['pith', `고갱이(${model.Y0}년 전)`, 'pith/'], ['find', '이름 찾기', 'find/'], ['found', '발견', 'found/'], ['about', '만든 방법', 'about/']];
// o.rings: [[words, year or null, address]] for the rings next to this page · o.cur: which entry of the site's own list this page is · o.index: carry the year index (o.year marks the ring the page is)
function footer(root, o = {}) {
  const rings = (o.rings || []).map(([words, y, href]) => `<a class="cap" href="${href}">${words}${y != null ? ` <span class="n">${y}</span>` : ''}</a>`).join('');
  const site = SITE_NAV.map(([key, words, to]) => (key === o.cur ? `<span aria-current="page">${words}</span>` : `<a href="${root}${to}">${words}</a>`)).join('');
  const html = `<footer class="foot"><div class="doc"><div class="w"><div class="bar"><a href="${root}">${MARK}<b><span class="hj">同甲</span> 동갑내기</b></a></div>
${rings ? `<nav class="rn" aria-label="곁의 나이테">${rings}</nav>\n` : ''}<nav class="sn" aria-label="사이트">${site}</nav>
${o.index ? `<details class="fold"><summary>다른 해 보기</summary>${yearIndex(root, o.year)}</details>\n` : ''}${STALE ? `<p><b>새 주의 측정을 아직 받지 못했어요.</b> ${WEEK} 자료를 그대로 보여 드려요.</p>\n` : ''}<p>출처: <a href="${SRC}" target="_blank" rel="noopener">GenRank.com</a> · ${WEEK} 측정. AI가 답에서 추천한 이름이에요. 곁의 순위는 AI 추천 순위이며 품질이나 판매 순위가 아니에요.</p>
<p>태어난 해의 근거는 이름마다 달아 둔 링크에서 볼 수 있어요(Wikidata, 위키백과, 공식 사이트 등). 간지는 양력 해를 따랐어요.${model.sample ? ' 지금은 견본 자료로 지은 미리보기예요.' : ''}</p></div></div></footer>`;
  collectDoc(html); return html;
}
const ringNav = (y) => [...(y < Y1 ? [['다음 해', y + 1, null]] : []), ...(y > model.Y0 ? [['앞선 해', y - 1, null]] : [['고갱이로', null, 'pith']])];      // the rings on either side of a year; under the first ring lies the pith
const ringLinks = (root, y) => ringNav(y).map(([w, n, to]) => [w, n, to === 'pith' ? `${root}pith/` : `${root}y/${n}/`]);

// ---------- what a search engine is told beside the words (schema.org)
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(abs(p) ? { item: abs(p) } : {}) })) });
const ldOf = (...nodes) => ({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });
const SITE_LD = { '@type': 'WebSite', ...(SITE ? { '@id': SITE + '#site', url: SITE } : {}), name: '동갑내기', alternateName: '同甲', inLanguage: 'ko' };

// ---------- the names born on each day of the year: the first page shows today's, and the script changes the day (js/days.js holds every day)
const DAYS = {}; for (const x of model.names) if (/^\d\d-\d\d$/.test(x.d || '') && x.y >= model.Y0 && x.y <= Y1) (DAYS[x.d] = DAYS[x.d] || []).push(x);
for (const d of Object.keys(DAYS)) DAYS[d].sort((p, q) => p.r - q.r || byGanada(p, q));
const DAYS_N = Object.values(DAYS).reduce((a, l) => a + l.length, 0), DAY_ROWS = 5;
const KST_NOW = new Date(Date.now() + 9 * 3600000), TODAY = `${String(KST_NOW.getUTCMonth() + 1).padStart(2, '0')}-${String(KST_NOW.getUTCDate()).padStart(2, '0')}`, THIS_YEAR = KST_NOW.getUTCFullYear();      // the day the build runs, Korean time: the nightly build keeps it current, and the script corrects it where the visitor's day differs
const TODAY_ISO = `${THIS_YEAR}-${TODAY}`;
const sayDay = { today: '오늘 {m}월 {d}일에 태어난 이름', other: '{m}월 {d}일에 태어난 이름', none: '{m}월 {d}일에 태어난 이름은 아직 나무에 없어요. 전날이나 다음 날을 눌러 보세요.', more: '이날 태어난 이름은 모두 {n}개예요. AI 추천 순위가 앞선 다섯 이름을 적었어요.', all: '이날 태어난 이름은 {n}개예요.', lead: '{y}년 {b} · {a}번째 생일', born: '{y}년 {b} · 올해 태어남', ring: '{y}년 나이테 · 이름 {k}개', wait: '그날 태어난 이름을 불러오는 중이에요.', slow: '이름이 느리게 오고 있어요. 조금만 기다려 주세요.', fail: '그날 태어난 이름을 불러오지 못했어요.', again: '다시 불러오기', rec: 'AI 추천 ', rank: '{r}위', cat: 'GenRank에서 {c} 분야 순위 보기', name: 'GenRank에서 {n} 보기' };
const dayRow = (root, x) => `<li><span class="k">${numY(x.y)}년 ${esc(x.b)} · ${THIS_YEAR > x.y ? `<span class="n">${THIS_YEAR - x.y}</span>번째 생일` : '올해 태어남'}</span><a class="nm" href="${root}n/${x.id}/">${nameHtml(x.n)}</a><span class="mt">${rankHtml(x)}<span><a href="${root}y/${x.y}/"><span class="n">${x.y}</span>년 나이테 · 이름 <span class="n">${N(L.cnt(x.y))}</span>개</a></span></span></li>`;
function daysFile() {
  const bs = [...new Set(Object.values(DAYS).flat().map((x) => x.b))], catName = {}, catKeyOf = {};
  for (const x of Object.values(DAYS).flat()) { const c = x.catKey || x.cat; catName[c] = x.cat; if (x.catKey) catKeyOf[c] = x.catKey; use('pk', `${x.n}${x.b}`); use('ps', x.cat); }
  const cats = Object.keys(catName).sort();
  use('pk', '년 · 번째 생일올해 태어남오늘 월 일에 태어난 이름전날다음 날오늘로' + sayDay.again);
  const days = Object.fromEntries(Object.keys(DAYS).sort().map((d) => [d, DAYS[d].map((x) => [x.n, x.id, x.y, bs.indexOf(x.b), cats.indexOf(x.catKey || x.cat), x.r, x.slug && x.slug !== x.id ? x.slug : '', L.cnt(x.y)])]));
  write('js/days.js', `self.DG_DAYS&&DG_DAYS(${JSON.stringify({ days, bs, cats: cats.map((c) => [catName[c], catKeyOf[c] || '']), src: SRC + '/' })});\n`);
}

// ---------- what only this tree shows: three findings counted from this week's names, each with the names behind it (found/)
// 1. how old the first-ranked names are  2. how old the names are that AI began to recommend this week  3. how much room each kind leaves for names of the last three years
const WORKS_K = new Set(['영화', '방송', '책', '만화', '게임', '음악']);
const FOUND = (() => {
  const inTree = model.names, firsts = inTree.filter((x) => x.r === 1), yMax = firsts.length ? Math.max(...firsts.map((x) => x.y)) : null;
  const younger = yMax == null ? [] : inTree.filter((x) => x.y > yMax).sort((p, q) => p.r - q.r || q.y - p.y || byGanada(p, q));
  const firstsUndated = (S.undated || []).filter((x) => x.r === 1);      // first-ranked names whose year was not found: they are left out of the count, and the page says so
  const fresh = inTree.filter((x) => x.new), med = fresh.length ? lowerMedian(fresh.map((x) => x.y)) : null, RECENT = Y1 - 2;
  const share = model.kinds.map((k) => { const all = inTree.filter((x) => x.k === k.k), late = all.filter((x) => x.y >= RECENT); return { k, n: all.length, late }; }).sort((p, q) => q.late.length / q.n - p.late.length / p.n || q.n - p.n);
  // the kind with the least room: among kinds whose names are made things (a person cannot be three years old and recommended; a book can)
  const lowest = share.filter((x) => x.n >= 50 && (WORKS_K.has(x.k.k) || x.k.k === '소프트웨어')).slice(-1)[0] || share[share.length - 1];
  // 4. 뜻밖의 동갑: first-ranked names of different kinds that stand on one ring. Each such year with its names, and three to say out loud:
  //    a film, show, book, comic, game or act beside a person; two such works of different kinds; and the ring with the most first-ranked names.
  const hanShort = (x) => /^[가-힣0-9 ]+$/.test(x.n) && [...x.n].length <= 8, kindNo = (k) => model.kinds.findIndex((q) => q.k === k);
  const byRing = new Map(); for (const x of firsts) if (x.y >= model.Y0) { if (!byRing.has(x.y)) byRing.set(x.y, []); byRing.get(x.y).push(x); }
  const mates = [...byRing].filter(([, xs]) => new Set(xs.map((x) => x.k)).size >= 2).sort((p, q) => p[0] - q[0]).map(([y, xs]) => ({ y, names: xs.slice().sort((p, q) => kindNo(p.k) - kindNo(q.k) || byGanada(p, q)) }));
  const shortFirst = (p, q) => [...p.n].length - [...q.n].length || kindNo(p.k) - kindNo(q.k) || byGanada(p, q);
  const works = (m) => m.names.filter((x) => WORKS_K.has(x.k) && hanShort(x)).sort(shortFirst), person = (m) => m.names.find((x) => x.k === '사람' && hanShort(x));
  const pairOf = (m) => { const w = works(m), p = person(m), other = w.find((x) => x.k !== (w[0] || {}).k) || m.names.slice().sort(shortFirst).find((x) => x !== w[0] && x.k !== (w[0] || m.names[0]).k && hanShort(x)) || m.names.find((x) => x.k !== (w[0] || m.names[0]).k); const a = w[0] || m.names[0]; return [a, p && p !== a ? p : other || m.names.find((x) => x !== a)]; };      // the two names of a ring that are said first
  const withPerson = mates.find((m) => works(m).length && person(m)) || null, twoWorks = mates.find((m) => m !== withPerson && new Set(works(m).map((x) => x.k)).size >= 2) || null;
  const kindsOn = (m) => new Set(m.names.map((x) => x.k)).size, mixed = mates.slice().sort((p, q) => kindsOn(q) - kindsOn(p) || q.names.length - p.names.length || q.y - p.y)[0] || null;      // the ring where the most kinds meet
  // 5. the twelve animals: how many names each holds, and its best-ranked names
  const tti = ANIMALS.map((animal, b) => ({ animal, b, all: inTree.filter((x) => x.y >= model.Y0 && gz(x.y).b === b).sort((p, q) => p.r - q.r || byGanada(p, q)) })).sort((p, q) => q.all.length - p.all.length || p.b - q.b);
  // 6. how old the people are that AI recommends: how many are in their teens, and what they do. A person is a name whose year is a birth (actors, players, scholars, singers); a group stands on the year it was formed.
  const people = inTree.filter((x) => x.b === '출생'), teens = people.filter((x) => x.y >= Y1 - 19).sort((p, q) => q.y - p.y || p.r - q.r), teenCats = new Map(); for (const x of teens) teenCats.set(x.cat, (teenCats.get(x.cat) || 0) + 1);
  const [teenCat, teenTop] = [...teenCats].sort((p, q) => q[1] - p[1])[0] || [null, 0], idols = people.filter((x) => x.catKey === 'content-music-kpop' || x.cat === 'K-Pop').sort((p, q) => q.y - p.y);
  // four kinds of work people grow into: is anybody in them still in their twenties?
  const GROWN = ['정치인 및 공직자', '과학 및 학계', '예술가 및 문화 인물', '기업인 및 창업가'], grown = people.filter((x) => GROWN.includes(x.cat)), grown20 = grown.filter((x) => x.y >= Y1 - 29);
  // 7. the year of birth from which more than half of all names are younger
  const after = (y) => inTree.filter((x) => x.y > y).length; let halfY = Y1; while (halfY > model.Y0 && after(halfY) * 2 <= inTree.length) halfY--;
  const old100 = people.filter((x) => x.y < Y1 - 100);      // born more than a hundred years ago: the other end of the row the teens close
  return { old100, people, teens, teenCat, teenTop, idols, grown, grown20, halfY, halfN: after(halfY), after, firsts, yMax, younger, firstsUndated, fresh, med, RECENT, share, lowest, thisYear: fresh.filter((x) => x.y === Y1), before2000: fresh.filter((x) => x.y < 2000), mates, pairOf, withPerson, twoWorks, mixed, kindsOn, tti };
})();
// 8. the people AI recommends, field by field: each GenRank category of people with at least twenty dated names, most of them inside the tree's years
//    (so 역사적 인물, whose names stand in the pith, is left out). In order of the youngest person: the field whose youngest is oldest comes first.
const PF = (() => { const by = new Map(); for (const x of FOUND.people) { if (!by.has(x.cat)) by.set(x.cat, []); by.get(x.cat).push(x); }
  return [...by].map(([cat, list]) => { list.sort((p, q) => p.y - q.y || p.r - q.r); const top = Math.max(...list.map((x) => x.y)), his = list.filter((x) => x.y === top).sort((p, q) => p.r - q.r);
    return { cat, catKey: (list.find((x) => x.catKey) || {}).catKey || null, list, n: list.length, med: lowerMedian(list.map((x) => x.y)), lo: list[0], hi: his[0], his }; })
    .filter((f) => f.n >= 20 && f.list.filter((x) => x.y >= model.Y0).length >= f.n * 0.6).sort((p, q) => p.hi.y - q.hi.y || q.n - p.n || (p.cat < q.cat ? -1 : 1)); })();
// the one said out loud: a field of thirty or more whose youngest person is forty or older
const PF_LEAD = PF.find((f) => f.n >= 30 && Y1 - f.hi.y >= 40) || null;
const pfLeadSay = PF_LEAD ? `AI가 추천한 ${PF_LEAD.cat} 분야 ${N(PF_LEAD.n)}명 가운데 ${ageCount(Y1 - PF_LEAD.hi.y)} 살 아래는 0명` : null;
// people and everything else, each set in order of age: the year in the middle of each
const OTHERS = model.names.filter((x) => x.b !== '출생'), MED_P = lowerMedian(FOUND.people.map((x) => x.y)), MED_T = lowerMedian(OTHERS.map((x) => x.y));
// the findings, each in one line of plain words (a page's title, its description, the headings and the link picture say the same line)
const WHO_OF = { 트로트: '트로트 가수', 'K-Pop': 'K-Pop 가수' }, teenWho = WHO_OF[FOUND.teenCat] || `${FOUND.teenCat} 분야`;
const teenOn = FOUND.teens.length >= 3 && FOUND.teenTop * 2 > FOUND.teens.length;      // said only while it is so: some teens, and more than half of them of one kind
const FOUND_SAYS = [teenOn ? `AI가 추천한 사람 ${N(FOUND.people.length)}명 가운데 십 대는 ${numCount(FOUND.teens.length)} 명, 그중 ${numCount(FOUND.teenTop)} 명이 ${teenWho}` : null,
  `${ageCount(Y1 - FOUND.halfY)} 살이면 이미 AI가 추천하는 이름 절반보다 어른`,
  pfLeadSay || (FOUND.grown.length && !FOUND.grown20.length ? `정치인, 과학자, 예술가, 기업인 ${N(FOUND.grown.length)}명 가운데 이십 대는 0명` : null)].filter(Boolean);
const nb = (t) => t.replace(/십 대/g, '십\u00a0대').replace(/([가-힣\d,]+) 명/g, '$1\u00a0명').replace(/트로트 가수/g, '트로트\u00a0가수').replace(/백 년/g, '백\u00a0년');      // on the page a count stays on one line with what it counts (the title and the link card keep plain spaces)
const fieldSay = () => `나이순으로 세운 ${N(FOUND.people.length)}명. ${FOUND.old100.length ? `짙은 ${N(FOUND.old100.length)}명은 태어난 지 백 년이 넘었고, ` : ''}맨 끝의 큰 점 ${numCount(FOUND.teens.length)} 명이 십 대예요. 그 가운데 흰 ${numCount(FOUND.teenTop)} 명이 ${teenWho}예요.`;
const digits = (t) => esc(t).replace(/(\d[\d,]*)/g, '<span class="n">$1</span>');
// who the teens are, and what stands beside them in K-Pop; what the count leaves out is said with it
const teenText = () => { const F = FOUND, y0 = F.teens[0], i0 = F.idols[0]; return digits(nb(`${F.teens[0].y}년생 ${F.teens[0].n}${/[가-힣]$/.test(y0.n) ? ga(y0.n).slice(y0.n.length) : '이(가)'} 가장 어려요.${F.teenCat !== 'K-Pop' && i0 ? ` K-Pop 분야에 사람으로 오른 ${numCount(F.idols.length)} 명 가운데 가장 어린 사람은 ${i0.y}년생이에요(그룹은 결성한 해의 나이테에 서요).` : ''}`)); };
// everybody in one field, oldest first, a dot each: the teens are the last dots. The page draws it as an SVG (a pattern, so 853 dots cost a line), the link picture on a canvas.
const FIELD = (least) => { const n = FOUND.people.length; let cols = least; while (cols < least + 9 && n % cols && n % cols < FOUND.teens.length) cols++;      // wide enough that the last row holds every teen
  const at = (i) => [i % cols, Math.floor(i / cols)], t = FOUND.teens.length; return { cols, rowsN: Math.ceil(n / cols), full: Math.floor(n / cols), rest: n % cols, teens: FOUND.teens.map((x, i) => ({ x, at: at(n - 1 - i), main: x.cat === FOUND.teenCat })) }; };
function peopleField() {
  const F = FIELD(43), u = 10, w = F.cols * u, h = F.rowsN * u, n = FOUND.people.length, o = FOUND.old100.length, say = fieldSay();
  // the dots from one place in the row to another, as up to three rectangles filled with a pattern of dots (so 853 dots cost a few lines)
  const span = (a, b, id) => { const out = [], r0 = Math.floor(a / F.cols), r1 = Math.floor(b / F.cols), c0 = a % F.cols, c1 = b % F.cols, rect = (x, y, ww, hh) => { if (ww > 0 && hh > 0) out.push(`<rect x="${x * u}" y="${y * u}" width="${ww * u}" height="${hh * u}" fill="url(#${id})"/>`); };
    if (r0 === r1) rect(c0, r0, c1 - c0, 1); else { rect(c0, r0, F.cols - c0, 1); rect(0, r0 + 1, F.cols, r1 - r0 - 1); rect(0, r1, c1, 1); } return out.join(''); };
  const dots = (id, r, op) => `<pattern id="${id}" width="${u}" height="${u}" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="${r}" fill="currentColor" opacity="${op}"/></pattern>`;
  return `<figure class="field"><svg viewBox="0 -4 ${w} ${h + 8}" role="img" aria-label="${esc(say)}" data-cols="${F.cols}" data-u="${u}"><defs>${dots('pfo', 2.9, '.92')}${dots('pf', 2.1, '.42')}<pattern id="pfy" width="${u}" height="${u}" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3" fill="${BONE}"/></pattern></defs>${span(0, o, 'pfo')}${span(o, n, 'pf')}${F.teens.map((t) => `<circle cx="${t.at[0] * u + 5}" cy="${t.at[1] * u + 5}" r="4.6" fill="${t.main ? BONE : 'currentColor'}"/>`).join('')}</svg><figcaption>${digits(nb(say))}</figcaption></figure>`;
}

const nameLink = (root, x) => `<a href="${root}n/${x.id}/">${esc(x.n)}</a>`;
// 대부와 유재석이 / 넷플릭스와 원피스가: the two names of a ring, each a link, with the particles their last letters ask for
const pairSay = (root, m, end) => { const [a, b] = FOUND.pairOf(m); return `${nameLink(root, a)}${wa(a.n).slice(a.n.length)} ${nameLink(root, b)}${end ? ga(b.n).slice(b.n.length) : ''}`; };
const pct = (a, b) => (b ? (Math.round(1000 * a / b) / 10).toString() : '0');
// a field's name, as a link to its ranks on GenRank
const pfCat = (f) => (f.catKey ? `<a class="x" href="${esc(grCat(f.catKey))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(f.cat)} 분야 순위 보기">${esc(f.cat)}</a>` : esc(f.cat));
// one field's people on one line: a mark for each person at the year of birth, between the tree's first ring and its last (whoever was born before the first ring is not drawn)
const pfStrip = (f) => { const W = 340, H = 15, cw = W / (Y1 - model.Y0 + 1), w = Math.max(cw - 0.5, 0.8).toFixed(2), cnt = new Map(); let d = '';
  for (const x of f.list) if (x.y >= model.Y0 && x.y <= Y1) { const k = (cnt.get(x.y) || 0) + 1; cnt.set(x.y, k); if (k <= 4) d += `M${((x.y - model.Y0) * cw).toFixed(2)} ${(H - 1 - k * 3.3).toFixed(2)}h${w}v2.7h-${w}z`; }
  return `<svg class="pfs" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(f.cat)} 분야 ${f.n}명이 태어난 해"><path d="M0 ${H - 0.5}h${W}" stroke="currentColor" stroke-opacity=".3" stroke-width=".6" fill="none"/><path d="${d}" fill="currentColor"/></svg>`; };
function foundPage() {
  const root = '../', g0 = gz(Y1), F = FOUND, top = (list, n = 10) => list.slice(0, n);
  const decade = (y) => (y < 1900 ? '1900년 전' : `${Math.floor(y / 10) * 10}년대`), byDec = new Map(); for (const x of F.fresh.slice().sort((p, q) => p.y - q.y)) byDec.set(decade(x.y), (byDec.get(decade(x.y)) || 0) + 1);
  const lowest = F.lowest, highest = F.share[0];
  const inner = `<div class="bar"><a href="${root}">${MARK}<b><span class="hj">同甲</span> 동갑내기</b></a><span>출처: GenRank.com · ${WM}월 ${WD}일 주</span></div>
<h1>이 나무에서만 보이는 것</h1><p class="lead">GenRank의 AI 추천 순위에 이름마다 태어난 해를 붙이면 순위만으로는 보이지 않던 것이 보여요. ${WEEK}에 나무에 선 이름 <span class="n">${N(model.total)}</span>개로 센 것과, 그 숫자를 이루는 이름들이에요. 주마다 다시 세어요.</p>
${teenOn ? `<h2 id="teens">${digits(nb(FOUND_SAYS[0]))}</h2>${peopleField()}
<p>${teenText()} <span class="n">${Y1 - 19}</span>년 이후에 태어난 사람을 십 대로 셌어요. 사람은 태어난 해를 찾은 가수, 배우, 운동선수, 학자, 정치인, 기업인을 모두 더한 수예요. 태어난 해를 찾지 못한 이름 가운데 십 대가 더 있을 수 있어요.</p>${rows(root, F.teens)}` : ''}
<h2 id="older">${digits(`${ageCount(Y1 - F.halfY)} 살이면 이미 AI가 추천하는 이름 절반보다 어른`)}</h2>
<p>올해 ${ageCount(Y1 - F.halfY)} 살이 된 <span class="n">${F.halfY}</span>년생보다 나중에 태어난 이름이 <span class="n">${N(F.halfN)}</span>개로, 나무에 선 이름의 절반을 넘어요. 영화는 개봉한 해, 앱은 나온 해, 사람은 태어난 해로 셌어요. </p>
<p>사람만 세면 반대예요. 사람 <span class="n">${N(F.people.length)}</span>명을 나이순으로 세우면 한가운데가 <span class="n">${MED_P}</span>년생(올해 ${ageCount(Y1 - MED_P)} 살)이고, 영화, 책, 게임, 제품, 회사, 그룹처럼 사람이 아닌 이름 <span class="n">${N(OTHERS.length)}</span>개는 한가운데가 <span class="n">${MED_T}</span>년(${ageCount(Y1 - MED_T)} 살)이에요. <span class="n">${F.halfY}</span>년생보다 어린 사람은 <span class="n">${N(F.people.length)}</span>명 가운데 <span class="n">${N(F.people.filter((x) => x.y > F.halfY).length)}</span>명이에요. 첫 화면에 태어난 해를 넣으면 그 해가 두 무리 사이 어디에 서는지 그림으로 나와요.</p>
<ul class="cats">${[1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010].map((y) => `<li><a href="${root}y/${y}/"><span class="n">${y}</span>년생</a>보다 어린 이름 <span class="n">${N(F.after(y))}</span>개 · <span class="n">${pct(F.after(y), model.total)}</span>% (사람 <span class="n">${N(F.people.filter((x) => x.y > y).length)}</span>명 · <span class="n">${pct(F.people.filter((x) => x.y > y).length, F.people.length)}</span>%, 사람이 아닌 이름 <span class="n">${N(OTHERS.filter((x) => x.y > y).length)}</span>개 · <span class="n">${pct(OTHERS.filter((x) => x.y > y).length, OTHERS.length)}</span>%)</li>`).join('')}</ul>
${PF_LEAD ? `<h2 id="fields"><a id="grown"></a>${digits(pfLeadSay)}</h2>
<p>GenRank의 ${pfCat(PF_LEAD)} 분야에 올랐고 태어난 해를 찾은 사람 <span class="n">${N(PF_LEAD.n)}</span>명 가운데 가장 어린 사람이 <span class="n">${PF_LEAD.hi.y}</span>년생(올해 ${ageCount(Y1 - PF_LEAD.hi.y)} 살)이에요: ${PF_LEAD.his.map((x) => nameLink(root, x)).join(', ')}. 세상을 떠난 사람도 들어 있어요. 사람이 오른 분야 <span class="n">${PF.length}</span>개를, 가장 어린 사람의 나이가 많은 분야부터 적었어요. 줄 위의 점 하나가 한 사람이고 왼쪽 끝이 <span class="n">${model.Y0}</span>년, 오른쪽 끝이 <span class="n">${Y1}</span>년이에요. 그 전에 태어난 사람은 줄에 그리지 않았어요. 태어난 해를 찾은 사람이 스무 명 이상인 분야만 적었어요. 첫 화면에 태어난 해를 넣으면 분야마다 나보다 어린 사람이 몇 명인지 나와요.</p>
<ol class="pfl">${PF.map((f) => `<li><p><b>${pfCat(f)}</b> <span class="n">${N(f.n)}</span>명 · 가운데 ${numY(f.med)}년생 · 가장 어린 사람 <span class="n">${f.hi.y}</span>년생 ${nameLink(root, f.hi)}${f.his.length > 1 ? ` 외 <span class="n">${f.his.length - 1}</span>명` : ''} · 가장 먼저 태어난 사람 ${numY(f.lo.y)}년생 ${nameLink(root, f.lo)}</p>${pfStrip(f)}</li>`).join('')}</ol>` : F.grown.length ? `<h2 id="grown">정치인, 과학자, 예술가, 기업인 <span class="n">${N(F.grown.length)}</span>명 가운데 이십 대는 <span class="n">${F.grown20.length}</span>명</h2>
<p>GenRank의 네 분야(정치인 및 공직자, 과학 및 학계, 예술가 및 문화 인물, 기업인 및 창업가)에 올랐고 태어난 해를 찾은 사람이에요. 세상을 떠난 사람도 들어 있어요. <span class="n">${Y1 - 29}</span>년 이후에 태어난 사람을 이십 대로 셌어요.</p><h3>네 분야에서 가장 어린 사람</h3>${rows(root, F.grown.slice().sort((p, q) => q.y - p.y || p.r - q.r).slice(0, 5))}` : ''}
${F.mates.length ? `<h2 id="mates">갈래가 다른 <span class="n">1</span>위끼리 동갑인 해가 <span class="n">${N(F.mates.length)}</span>해</h2>
<p>GenRank의 순위표는 분야마다 따로 있어서, 영화의 <span class="n">1</span>위와 사람의 <span class="n">1</span>위가 몇 살 차이인지는 보이지 않아요. 분야 <span class="n">1</span>위 이름을 태어난 해의 나이테에 세우면, 갈래가 다른 <span class="n">1</span>위가 한 나이테에 함께 서는 해가 <span class="n">${N(F.mates.length)}</span>해 나와요. 그 나이테들에 선 <span class="n">1</span>위 이름은 모두 <span class="n">${N(F.mates.reduce((a, m) => a + m.names.length, 0))}</span>개예요.${F.withPerson ? ` <a href="${root}y/${F.withPerson.y}/"><span class="n">${F.withPerson.y}</span>년</a> 나이테에는 ${pairSay(root, F.withPerson, true)} 함께 섰어요.` : ''}${F.twoWorks ? ` <a href="${root}y/${F.twoWorks.y}/"><span class="n">${F.twoWorks.y}</span>년</a> 나이테에는 ${pairSay(root, F.twoWorks, true)} 함께 섰어요.` : ''}${F.mixed ? ` 가장 여러 갈래가 만난 나이테는 <a href="${root}y/${F.mixed.y}/"><span class="n">${F.mixed.y}</span>년</a>으로, ${numCount(F.kindsOn(F.mixed))} 갈래의 <span class="n">1</span>위 <span class="n">${N(F.mixed.names.length)}</span>개가 함께 섰어요.` : ''} 태어난 해를 찾은 <span class="n">1</span>위 이름만 셌어요.</p>
<ol class="yrs">${F.mates.map((m) => { const g = gz(m.y); return `<li><a class="yr" href="${root}y/${m.y}/"><b><span class="n">${m.y}</span>년</b> <span class="hj">${g.stem}${g.branch}</span></a> ${m.names.map((x) => `${nameLink(root, x)} <span class="kd">${esc(x.k)}</span>`).join(' · ')}</li>`; }).join('')}</ol>` : ''}
${F.yMax != null ? `<h2 id="first">분야 <span class="n">1</span>위 <span class="n">${N(F.firsts.length)}</span>개 가운데 <span class="n">${F.yMax + 1}</span>년 이후에 태어난 이름은 <span class="n">0</span>개</h2>
<p>GenRank 분야에서 AI 추천 <span class="n">1</span>위에 올랐고 태어난 해를 찾은 이름은 <span class="n">${N(F.firsts.length)}</span>개예요. 그 가운데 가장 어린 이름이 <span class="n">${F.yMax}</span>년생이에요.${F.younger.length ? ` <span class="n">${F.yMax + 1}</span>년 이후에 태어난 이름도 나무에 <span class="n">${N(F.younger.length)}</span>개 섰지만, 가장 앞선 자리가 <span class="n">${F.younger[0].r}</span>위예요.` : ''}${Y1 - F.yMax >= 2 ? ` 이번 주 AI의 첫손가락에 꼽힌 이름은 모두 적어도 ${numCount(Y1 - F.yMax)} 해를 묵었어요.` : ''}${F.firstsUndated.length ? ` 태어난 해를 찾지 못한 <span class="n">1</span>위 이름 <span class="n">${N(F.firstsUndated.length)}</span>개(${F.firstsUndated.map((x) => esc(x.n)).join(', ')})는 이 셈에서 뺐어요.` : ''}</p>
<h3>가장 어린 <span class="n">1</span>위 이름</h3>${rows(root, top(F.firsts.slice().sort((p, q) => q.y - p.y || byGanada(p, q))))}
${F.younger.length ? `<h3><span class="n">${F.yMax + 1}</span>년 이후에 태어난 이름 가운데 순위가 가장 앞선 이름</h3>${rows(root, top(F.younger))}` : ''}` : ''}
${F.fresh.length ? `<h2 id="new">이번 주에 새로 추천된 이름 <span class="n">${N(F.fresh.length)}</span>개 가운데 올해 태어난 이름은 <span class="n">${N(F.thisYear.length)}</span>개</h2>
<p>${PREV_WEEK}에는 GenRank 순위에 없다가 이번 주에 새로 선 이름이 <span class="n">${N(F.fresh.length)}</span>개예요. 새로 추천된 이름이 새로 태어난 이름은 아니에요. 절반은 <span class="n">${F.med}</span>년까지 태어났고, <span class="n">${N(F.before2000.length)}</span>개(<span class="n">${pct(F.before2000.length, F.fresh.length)}</span>%)는 <span class="n">2000</span>년이 되기 전에 태어났어요. 올해 <span class="n">${Y1}</span>년에 태어난 이름은 <span class="n">${N(F.thisYear.length)}</span>개예요. 태어난 해를 찾은 이름만 셌어요. 갓 나온 이름일수록 공개 자료에 해가 아직 없어 이 셈에서 빠졌을 수 있어요.</p>
<h3>새로 선 이름이 태어난 때</h3><ul class="cats">${[...byDec].map(([d, n]) => `<li>${d.replace(/(\d+)/, '<span class="n">$1</span>')} <span class="n">${N(n)}</span></li>`).join('')}</ul>
${F.thisYear.length ? `<h3>올해 태어나 이번 주에 새로 선 이름</h3>${rows(root, F.thisYear.slice().sort((p, q) => p.r - q.r || byGanada(p, q)))}` : ''}
<h3>새로 선 이름 가운데 가장 오래된 이름</h3>${rows(root, top(F.fresh.slice().sort((p, q) => p.y - q.y || byGanada(p, q)), 5), { year: 'link' })}` : ''}
<h2 id="recent">최근 세 해에 태어난 이름의 몫: ${esc(highest.k.k)} <span class="n">${pct(highest.late.length, highest.n)}</span>%, ${esc(lowest.k.k)} <span class="n">${pct(lowest.late.length, lowest.n)}</span>%</h2>
<p><span class="n">${F.RECENT}</span>년부터 <span class="n">${Y1}</span>년 사이에 태어난 이름이 갈래마다 얼마나 되는지 셌어요. AI가 추천하는 ${esc(lowest.k.k)} <span class="n">${N(lowest.n)}</span>개 가운데 최근 세 해에 태어난 것은 <span class="n">${N(lowest.late.length)}</span>개이고, ${esc(highest.k.k)}에서는 <span class="n">${N(highest.n)}</span>개 가운데 <span class="n">${N(highest.late.length)}</span>개예요. 새 이름이 설 자리는 갈래마다 달라요. 여기에서도 태어난 해를 찾은 이름만 셌고, 갓 나온 이름은 해를 찾지 못해 빠졌을 수 있어요.</p>
<ul class="cats">${F.share.map((x) => `<li><a href="${root}k/${x.k.key}/">${esc(x.k.k)}</a> <span class="n">${N(x.late.length)}</span>/<span class="n">${N(x.n)}</span> · <span class="n">${pct(x.late.length, x.n)}</span>%</li>`).join('')}</ul>
${lowest.late.length ? `<h3>최근 세 해에 태어난 ${esc(lowest.k.k)}</h3>${rows(root, top(lowest.late.slice().sort((p, q) => p.r - q.r || byGanada(p, q))), { kind: false })}` : ''}
<h2 id="tti">열두 띠로 나누면: ${esc(F.tti[0].animal)}띠 <span class="n">${N(F.tti[0].all.length)}</span>개, ${esc(F.tti[F.tti.length - 1].animal)}띠 <span class="n">${N(F.tti[F.tti.length - 1].all.length)}</span>개</h2>
<p>나이테는 열두 해마다 같은 띠로 돌아와요. <span class="n">${model.Y0}</span>년부터 선 이름을 띠로 나누면 ${esc(F.tti[0].animal)}띠가 <span class="n">${N(F.tti[0].all.length)}</span>개로 가장 많고 ${esc(F.tti[F.tti.length - 1].animal)}띠가 <span class="n">${N(F.tti[F.tti.length - 1].all.length)}</span>개로 가장 적어요. 띠마다 AI 추천 순위가 가장 앞선 이름을 곁에 적었어요. 띠가 같은 두 사람은 첫 화면의 나무에서 띠동갑이라고 알려 줘요.</p>
<ol class="yrs">${F.tti.map((t) => `<li><b>${esc(t.animal)}띠</b> <span class="n">${N(t.all.length)}</span>개 · ${t.all.slice(0, 3).map((x) => `${nameLink(root, x)} <a class="kd" href="${root}y/${x.y}/"><span class="n">${x.y}</span></a>`).join(' · ')}</li>`).join('')}</ol>
<p class="small" style="margin-top:1.6em">세는 법: 나무에 선 이름은 GenRank ${WEEK} 순위에 오른 이름 가운데 태어난 해(개봉, 출간, 출생, 설립, 출시)를 공개 자료에서 찾은 이름이에요. 해를 찾지 못한 이름 <span class="n">${N(UNDATED)}</span>개는 어느 숫자에도 들어 있지 않아요. 순위는 AI가 답에서 추천한 순위이며 품질이나 판매 순위가 아니에요.</p>`;
  const { title, desc } = PAGE_KINDS.found({ says: FOUND_SAYS, tail: DESC_TAIL });
  const body = `<main data-page="이 나무에서만 보이는 것">\n${doc(inner, { cls: 'find', style: 'padding-top:1.25em' })}\n</main>\n${footer(root, { cur: 'found' })}`;
  write('found/index.html', page({ root, pathname: 'found/', title, desc, bg: g0.pal.bg, fg: g0.pal.fg, body, og: 'found/og.png', css: ['rows', 'kinds', 'yx', 'find'], ld: ldOf(crumbs([['동갑내기', ''], ['이 나무에서만 보이는 것', 'found/']])) }));
}

// ---------- 우리 나이테: the first block of the first page. One tree at night; a visitor puts people on it, one year each (src/core/we-app.js).
// The first HTML carries the tree in its colours and one example family with what the tree says about it; the script takes both over.
const WE_ROLES = ['나', '엄마', '아빠', '짝', '아이', '친구'], WE_EX = [['아빠', 1958], ['엄마', 1960], ['나', 1984], ['짝', 1988], ['아이', 2016]];
const WE_SAY = {
  me: '나',
  // my place: where a year stands among the people AI recommends, and among everything else it recommends (works, products, companies, groups)
  pl2: 'AI가 추천한 사람은 {t}명 가운데 {n}명, 사람이 아닌 이름은 {u}개 가운데 {m}개가 {who}보다 어려요.', pl1: 'AI가 추천한 사람 {t}명 가운데 {n}명이 {who}보다 어려요.', pl10: 'AI가 추천한 사람 {t}명 가운데 {who}보다 어린 사람은 없어요.', ph: '1984', mMed: 'AI가 추천하는 사람은 가운데가 {p}년생이고, 사람이 아닌 이름은 가운데가 {t}년에 나왔어요.',
  my: '내', bdBtn: '식구 생일 넣기', bdBtn1: '생일 넣기와 고치기', bdCal: '달력에 넣기', bdHow: '월과 일을 네 자리로 넣어요. 3월 14일이면 0314예요. 생일은 이 기기에만 두고, 보내는 링크에는 넣지 않아요.', bdBad: '없는 날이에요. 3월 14일이면 0314처럼 넣어 주세요.', bdPh: '0314', bdLab: '{who} 생일, 월과 일 네 자리',
  bdN: '{who} 생일 {m}월 {d}일까지 {n}일 남았어요.', bd1: '내일이 {who} 생일이에요.', bd0: '오늘이 {who} 생일이에요.', bdAge: '그날 만 {age} 돼요.', bdAge0: '만 {age} 됐어요.', bdRow: '생일 {m}월 {d}일 · {n}일 남았어요.', bdRow0: '생일 {m}월 {d}일 · 오늘이에요.', bdLeap: '2월 29일이 없는 해라 2월 28일로 셌어요.', bdMate: '같은 날 태어난 이름:', bdMateY: '({y}년)', bdCard: '{y}년 나이테에서 동갑 카드 고르기', icsT: '{who} 생일', icsD: '동갑내기에서 {who} 나이테 보기', bdCalA: '식구 생일을 달력 파일로 받기. 해마다 생일 전날 아침에 알려 줘요.',
  pfH: '분야로 나누면', pfName: '{cat} 분야', pf0: '{cat} {n}명 가운데 {who}보다 어린 사람은 0명이에요.', pfN: '{cat} {n}명 가운데 {m}명이 {who}보다 어려요.', pfAll: '{cat} {n}명은 모두 {who}보다 어려요.', pfHi: '가장 어린 사람 · {y}년생', pfLo: '가장 먼저 태어난 사람 · {y}년생', pfMore: ' 외 {k}명', pfBC: '기원전 {y}', pfAlt: '{cat} 분야 {n}명이 태어난 해. {who}보다 어린 사람 {m}명.', pfGr: 'GenRank에서 {cat} 분야 순위 보기', pfAllA: '분야 {k}개 모두 보기',
  mH: 'AI가 추천한 이름들 사이, {who} 자리', mP: '사람 {t}명', mT: '사람이 아닌 이름 {t}개', mPB: '먼저 태어난 {n}명', mPA: '더 어린 {n}명', mTB: '먼저 나온 {n}개', mTA: '더 어린 {n}개',
  mAlt: '해마다 센 두 그림. 위는 AI가 추천한 사람 {p}명, 아래는 사람이 아닌 이름 {t}개. {y}년에 선 금의 오른쪽이 {who}보다 어린 이름: 사람 {pa}명, 사람이 아닌 이름 {ta}개.',
  fMe: '흰 금이 {my} 자리예요. 금 뒤의 {n}명이 {who}보다 어려요.', fMe0: '흰 금이 {my} 자리예요. {who}보다 어린 사람은 여기에 없어요.',
  gr: 'AI 추천 {r}위', grA: 'GenRank에서 {n} 순위 보기', next: '{who}에게 보내기',
  h0: '몇 년생이세요?', s0: '엄마 자리를 비워 보내면, 엄마가 해를 넣는 순간 내 나이테와 이어져요.',
  h1: '{y}년, {adj} {animal}의 해', ageY: 'AI가 추천한 이름 {t}개 가운데 {n}개가 {who}보다 어려요.', ageO: 'AI가 추천한 이름 {t}개 가운데 {n}개가 {who}보다 먼저 태어났어요.', s1j: '{who}의 나이테가 켜졌어요.',
  // 이어 심는 나무: the line about two people, the place a link keeps empty, the tree handed on and come back
  th: '{p}, {gap}', th0: '{p}, 동갑', t1: '{o} 만 {age} 되던 해에 {y} 태어났어요.', t0: '{p} 같은 해에 태어난 동갑이에요.',
  seat: '{who} 자리', seatMe: '내 자리', seatH: '{who} 자리가 비어 있어요', seatS: '보낸 사람이 {who} 자리를 비워 두었어요. 태어난 해를 넣으면 이 나무에 나이테가 켜지고, 먼저 선 나이테와 이어져요.',
  gotSeat: '링크로 받은 나무예요. {n}명이 먼저 서 있고 {who} 자리가 비어 있어요. 호칭은 보낸 사람이 부르는 그대로예요.', gotOwn: '이 기기에는 내 나무가 따로 있어요({m}명).',
  peek: '받는 사람에게 보일 화면이에요. 여기에서 넣는 해는 간직하지 않아요.', aside: '받은 나무에 이어 심었어요. 전에 이 기기에 있던 나무는 따로 간직해 두었어요.',
  pass: '{who} 자리를 비워 보내기', passText: '{who} 자리를 비워 둔 우리 나이테예요. 태어난 해를 넣으면 두 나이테가 이어져요.',
  passed: '보냈어요. 받은 사람이 해를 넣으면 그 화면에서 두 나이테가 이어져요. 돌려받은 링크를 열면 이 기기의 나무에도 그 나이테가 켜져요.',
  passCopied: '{who} 자리를 비운 링크를 복사했어요. 받은 사람이 해를 넣으면 그 화면에서 두 나이테가 이어져요. 돌려받은 링크를 열면 이 기기의 나무에도 그 나이테가 켜져요.',
  passLink: '이 주소를 복사해 보내세요. {who} 자리가 비어 있는 나무예요. {url}',
  shareBtn: '이 나무 링크로 보내기', backBtn: '이어 심은 나무 돌려보내기', backText: '나이테를 이어 심었어요. 열면 우리 나무에 새 나이테가 켜져요.',
  sentBack: '보냈어요. 받은 사람이 열면 그 기기의 나무에 새 나이테가 켜져요.', copiedBack: '링크를 복사했어요. 받은 사람이 열면 그 기기의 나무에 새 나이테가 켜져요.',
  grown: '돌아온 나무예요. {names}의 나이테가 새로 켜졌어요.', merged: '두 나무를 합쳤어요. {names}의 나이테가 새로 켜졌어요.', mergedNone: '두 나무에 선 사람이 같아요.',
  over: '한 나무에는 {n}명까지 설 수 있어서 {names} 올리지 못했어요.', twice: '{who} 두 번 서 있어요. 같은 사람이면 한쪽을 내려 주세요.',
  sameOf: '{who} 동갑인 이름:',
  h2: '우리 나이테', s2: '한 나무에 {n}명이 섰어요. 켜진 나이테마다 그 해에 태어난 이름이 적혀 있어요.',
  q0: '태어난 해 네 자리', q1: '{who} 몇 년생이에요?',
  f0: '{p} 동갑이에요. 같은 나이테에 섰어요.',
  f60: '{p} 예순 해 차이예요. 같은 {ko}년에 태어났어요.',
  f12: '{p} 띠동갑이에요. {d}해 차이, 같은 {animal}띠예요.',
  f10: '{p} 같은 {stem}의 해에 태어났어요. 나이테 색이 같은 {color}이에요.',
  hwan: '올해 {now}년은 {who}의 환갑이에요. 태어난 {ko}년이 예순 해 만에 돌아왔어요.',
  gap: '{p} 사이에는 나이테 {d}개가 있고, 그 사이에 태어난 이름이 {m}개예요.',
  same: '동갑', more: ' 외 {n}개', none: '이 나이테에는 아직 이름이 없어요', week: '이번 주 새로 선 이름 {a}개, 빠진 이름 {b}개', open: '나이테 열기', openAll: '{y}년 나이테 열기', rm: '내리기',
  wk: '이번 주 우리 나이테에 새로 선 이름이 {a}개, 빠진 이름이 {b}개 있어요.',
  got: '링크로 받은 나무예요. {n}명이 서 있어요. 아래에 내 해를 넣으면 이 나무에 이어 심어요.', exb: '보기로 다섯 식구를 세워 두었어요. 태어난 해를 넣으면 이 자리에서 내 나무가 시작돼요.',
  full: '한 나무에는 {n}명까지 설 수 있어요. 한 명을 내리면 다시 올릴 수 있어요.', need: '태어난 해 네 자리를 넣어 주세요.', old: '이 나무는 {y0}년부터 자라요. 그보다 앞선 해는 넣을 수 없어요.', young: '{y1}년까지 넣을 수 있어요. 그 뒤의 나이테는 아직 자라지 않았어요.',
  // the card a link arrives as (a chat writes the title and the line under the picture), and the days a tree is good to send before
  cardAskH: '{who}에게 이렇게 도착해요', cardBackH: '보낸 사람에게 이렇게 돌아가요', cardBackS: '받은 사람이 열면 그 기기의 나무에 새 나이테가 켜져요.',
  cardAsk0: '한 자리가 비어 있어요', cardAskD: '{y}년 나이테가 켜진 나무예요. {seat}에 태어난 해를 넣으면 두 나이테가 이어져요.', cardAskT: '{t}: {y}년 나이테 옆',
  cardAskL1: '나이테가 켜져 있어요', cardAskL2: '옆에 한 자리가 비어 있어요', cardSeat: '빈자리',
  cardTieX: '두 나이테, {gap}', cardTieXD: '{gap}를 사이에 둔 두 나이테가 이어졌어요. 열면 우리 나무에 새 나이테가 켜져요.', cardTieXD0: '두 사람이 같은 나이테에 섰어요. 열면 우리 나무에 새 나이테가 켜져요.', cardTieL1: '두 나이테가 이어졌어요', cardTieL0: '같은 나이테에 섰어요', cardTieL2: '그 사이에 나이테 {n}개',
  cardAltA: '링크와 함께 도착할 그림: {y}년 나이테가 켜진 밤의 나무와 그 옆의 빈자리', cardAltB: '링크와 함께 돌아갈 그림: {t}',
  day: '{name} {n}일 남았어요. {why}', dayDate: '{name}({m}월 {d}일)', dayEve: '내일은 {name}이에요. {why}', dayOn: '오늘은 {name}이에요. {why}', dayNone: '생신이나 명절을 앞두고 보내기 좋아요.',
  shareTitle: '우리 나이테', shareText: '우리 {n}명을 한 나무의 나이테에 세웠어요.', copied: '링크를 복사했어요. 받은 사람이 열면 이 나무가 그대로 보여요.', sent: '보냈어요. 받은 사람이 열면 이 나무가 그대로 보여요.', link: '이 주소를 복사해 보내세요. {url}',
  alt: '밤의 나무 한 그루. 켜진 나이테: {list}', alt0: '다섯 색 나이테로 선 나무 한 그루',
  // the needle: a finger on the tree moves it, and it reads the ring it rests on
  pk: '{ko}년 {animal}띠 · 이 해에 태어난 이름 {k}개', pk0: '{ko}년 {animal}띠', pstand: '이 해에 {who} 세우기', plift: '바늘 올리기', pprev: '전해', pnext: '다음 해',
  pup: '바늘이 올라가 있어요. 화살표 키로 바늘을 옮겨요.', pval: '{y}년 {ko}년 {animal}띠, 이 해에 태어난 이름 {k}개', phint: '나무를 짚거나 쓸어 보세요. 바늘이 그 해를 읽어요.',
  // 하루 한 문제
  qk: '{k} · 몇 년생일까요?', qd: '{m}월 {d}일', qring: '오늘의 이름', qname: '이 이름 보기',
  qnew: '네 해 가운데 하나를 고르세요. 날마다 새 이름이 하나씩 놓여요.', qgo: '어제까지 {s}일을 이어서 풀었어요. 오늘도 고르면 이어져요.',
  qright: '맞았어요.', qwrong: '아까워요.', qans: '답은 {y}년({b})이에요.',
  'b:출생': '{y}년에 태어났어요.', 'b:개봉': '{y}년에 개봉했어요.', 'b:출간': '{y}년에 나왔어요.', 'b:출시': '{y}년에 나왔어요.', 'b:발매': '{y}년에 나왔어요.', 'b:설립': '{y}년에 세워졌어요.', 'b:창단': '{y}년에 창단됐어요.',
  'b:시작': '{y}년에 시작했어요.', 'b:첫 방송': '{y}년에 첫 방송을 했어요.', 'b:연재 시작': '{y}년에 연재를 시작했어요.', 'b:결성': '{y}년에 결성됐어요.', 'b:활동 시작': '{y}년에 활동을 시작했어요.',
  qmate: '{names} 동갑이에요.',
  // 오늘의 뜻밖의 동갑
  oring: '{y}년 나이테', odd: '{ka} 1위와 {kb} 1위가 같은 나이테에 섰어요. 갈래가 다른 AI 추천 1위끼리 동갑인 해는 모두 {n}해예요.', otap: '바늘로 짚어 보기', oall: '1위끼리 동갑인 해 모두 보기',
  qsame: '우리 나무의 {who} 동갑이에요.', qlater: '우리 나무에서는 {who}의 나이테와 가장 가까워요. {d}해 나중이에요.', qearlier: '우리 나무에서는 {who}의 나이테와 가장 가까워요. {d}해 먼저예요.', qnone: '나무에 사람을 올리면 누구의 나이테와 가까운지도 알려 드려요.',
  qfirst: '내일 새 이름이 와요.', qrun: '{s}일째 이어서 풀었어요. 내일 새 이름이 와요.',
};
// the line the first page's link picture says, in a headline's plain form (the page itself says: 엄마가 만 스물네 살이 되던 해에 내가 태어났어요.)
const OG_LINES = ['엄마가 만', '스물네 살이', '되던 해에', '내가 태어났다'];
// The days a tree is good to send before. 설날 and 추석 follow the moon, so their dates are written out for the year they are known:
// 2027년 설날 2월 7일, 추석 9월 15일 (한국천문연구원 월력요항). lead: how many days before it is named; tail: how many days after; show: the date is said with the name.
const WE_DAYS = [{ on: '01-01', name: '새해 첫날', lead: 7, tail: 1, why: '새해 인사로 보내기 좋아요.' }, { on: '2027-02-07', name: '설날', lead: 36, tail: 1, show: 1, why: '모이기 전에 보내 두기 좋아요.' },
  { on: '05-08', name: '어버이날', lead: 10, tail: 0, why: '부모님께 보내기 좋아요.' }, { on: '2027-09-15', name: '추석', lead: 21, tail: 1, show: 1, why: '모이기 전에 보내 두기 좋아요.' }];
const WE_BRAND = ['동갑내기', '同甲'];      // the mark on a link's picture
const WE_SRC = () => `출처: GenRank.com · ${WEEK}`;      // under a link's picture: the ring in it carries names from GenRank
let WE_DATA = null;
function weBlock(root, chg) {
  const V = WE_VIEW, Y0 = model.Y0, by = Array.from({ length: Y1 - Y0 + 1 }, (_, i) => L.cnt(Y0 + i)), r2 = (v) => +v.toFixed(2);
  // on each ring's band: two of its best-ranked names that are short enough to be written there (works before people, as on the cards)
  const top = {}; for (let y = Y0; y <= Y1; y++) { const P = pickOf(y); if (!P) continue; const short = P.pool.slice(0, 12).filter((x) => [...x.n].length <= 12).slice(0, 2); top[y] = (short.length ? short : P.pool.slice(0, 1)).map((x) => [x.n, x.id, x.k, x.r, x.slug ? 'e/' + encodeURIComponent(x.slug) : 'c/' + x.catKey]); }
  // 하루 한 문제: names at the top of this week's ranks. Films, shows, books, comics, games, music and people down to rank 3; companies, software and channels
  // only at rank 1 with a name written in 한글. The order is shuffled by each name's id, so it stays put from week to week and the days walk along it.
  const hashOf = (t) => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const CULTURE = new Set(['영화', '방송', '책', '만화', '게임', '음악', '사람']);
  const quiz = model.names.filter((x) => x.y >= 1930 && x.y <= Y1 && [...x.n].length <= 14 && (CULTURE.has(x.k) ? x.r <= 3 : x.r === 1 && /^[가-힣0-9 ]+$/.test(x.n))).sort((p, q) => hashOf(p.id) - hashOf(q.id) || (p.id < q.id ? -1 : 1)).map((x) => [x.n, x.id, x.y, x.k, x.b]);
  for (const [n, , , k, b] of quiz) { use('pk', n); use('ps', k + b); }
  // 오늘의 뜻밖의 동갑: the rings where first-ranked names of different kinds meet, with the two names each one says first
  // The days walk along the rings whose two names are both written in 한글 and short enough to be said (대부 · 유재석); with too few of those, along all of them.
  const sayable = (x) => /^[가-힣0-9 ]+$/.test(x.n) && [...x.n].length <= 10, pairs = FOUND.mates.map((m) => [m.y, ...FOUND.pairOf(m)]), told = (x) => WORKS_K.has(x.k) || x.k === '사람', good = pairs.filter(([, a, b]) => sayable(a) && sayable(b) && (told(a) || told(b)));      // and one of the two is a film, show, book, comic, game, act or person
  const odd = (good.length >= 5 ? good : pairs).map(([y, a, b]) => [y, [a.n, a.id, a.k], [b.n, b.id, b.k]]);
  for (const [, a, b] of odd) { use('pk', a[0] + b[0]); use('ps', a[0] + b[0] + a[2] + b[2]); }
  // 식구 생일: the best-ranked name born on each day of the year (a film on the day it opened, a person on the day of birth)
  const BD_TOP = Object.fromEntries(Object.entries(DAYS).map(([d, xs]) => { const x = xs.slice().sort((p, q) => p.r - q.r || byGanada(p, q))[0]; return [d, [x.n, x.id, x.y]]; }));
  for (const k of ['bdBtn', 'bdBtn1', 'bdCal', 'bdN', 'bd1', 'bd0', 'bdAge', 'bdAge0', 'bdLeap', 'bdCard', 'my']) use('pk', WE_SAY[k]);
  use('ps', [WE_SAY.bdHow, WE_SAY.bdBad, WE_SAY.bdRow, WE_SAY.bdRow0, WE_SAY.bdLeap, WE_SAY.bdMate, WE_SAY.bdMateY, WE_SAY.bdCard, '월일', Object.values(BD_TOP).map((t) => t[0]).join('')].join('')); use('pk', WE_SAY.bdBad);
  WE_DATA = { Y0, Y1, by, top, chg, quiz, odd, py: Array.from({ length: Y1 - Y0 + 1 }, (_, i) => FOUND.people.filter((x) => x.y === Y0 + i).length), pold: FOUND.people.filter((x) => x.y < Y0).length, mates: FOUND.mates.length, old: model.old.length, src: SRC + '/', medP: MED_P, medT: MED_T, bd: BD_TOP, pf: PF.map((f) => [f.cat, f.catKey, f.list.map((x) => x.y), [f.hi.n, f.hi.id, f.his.length], [f.lo.n, f.lo.id]]), site: SITE_HOST || arg('share-site', ''), short: !!SITE_HOST || has('short-links'), days: WE_DAYS, week: WE_SRC(), brand: WE_BRAND };      // short: a tree's link goes by the short addresses this build writes (to/1998/eomma/); a preview's links lead to the public site, which may not have them yet      // --share-site: where a tree's link should lead when this build has no address of its own (the preview)
  // the faces the script and the canvas write in
  use('pk', [WE_SAY.h0, WE_SAY.h1, WE_SAY.h2, WE_SAY.q0, WE_SAY.q1, WE_SAY.open, WE_SAY.rm, WE_ROLES.join(''), ANIMALS.join(''), ELEMENTS.map((e) => e.adj).join(''), '은는년띠 ·동갑', WE_SAY.qring, WE_SAY.qname, WE_SAY.openAll, WE_SAY.pstand, WE_SAY.plift, WE_SAY.pprev, WE_SAY.pnext, WE_SAY.oring, WE_SAY.otap, WE_SAY.oall].join(''));
  for (const [k, v] of Object.entries(WE_SAY)) if (/^(q(right|wrong|ans|mate|same|later|earlier|none)|b:.*)$/.test(k)) use('pk', v + '와과,');      // the quiz's answer is set in the heaviest face
  use('pk', [WE_SAY.seatH, WE_SAY.th, WE_SAY.th0, WE_SAY.seat, WE_SAY.seatMe, WE_SAY.pass, WE_SAY.shareBtn, WE_SAY.backBtn, NUMERALS, '해와과,'].join(''));      // 엄마 자리가 비어 있어요 · 엄마와 나, 스물네 해 · 엄마 자리
  use('pk', [WE_SAY.mH, WE_SAY.mP, WE_SAY.mT, WE_SAY.mPB, WE_SAY.mPA, WE_SAY.mTB, WE_SAY.mTA, WE_SAY.mMed, WE_SAY.next, '내0123456789,'].join(''));
  use('pk', WE_SAY.pfH); use('ps', [WE_SAY.pfName, WE_SAY.pf0, WE_SAY.pfN, WE_SAY.pfAll, WE_SAY.pfHi, WE_SAY.pfLo, WE_SAY.pfMore, WE_SAY.pfBC, WE_SAY.pfAllA, PF.map((f) => f.cat + f.hi.n + f.lo.n).join('')].join(''));      // 분야마다 내 자리: the field's name and its youngest and oldest person
  use('pk', '이름이 없어요.');      // the card with no name (src/core/screens/card.js)
  use('ps', NUMERALS + '살이세가내제네만해');      // 엄마가 만 스물네 살이 되던 해에 내가 태어났어요.
  // the card a link arrives as: its picture's words (drawn on a canvas), the title and line a chat writes under it, and the line that names the day
  { const roles = Object.keys(ROLE_KEYS).join('');
    use('pk', [WE_BRAND[0], '년', WE_SAY.cardAskL1, WE_SAY.cardTieL1, WE_SAY.cardTieL0, WE_SAY.cardSeat, WE_SAY.same, '0123456789', roles, WE_SAY.cardAskH, WE_SAY.cardBackH, WE_SAY.cardAsk0, WE_SAY.cardTieX, WE_SAY.shareTitle].join(''));
    use('ps', [WE_SAY.cardAskL2, WE_SAY.cardTieL2, WE_SRC(), '0123456789', roles, '와과이가은는', WE_SAY.cardAskD, WE_SAY.cardTieXD, WE_SAY.cardTieXD0, WE_SAY.seat, WE_SAY.cardSeat, WE_SAY.cardBackS, WE_SAY.backText, WE_SAY.shareText, WE_SAY.day, WE_SAY.dayDate, WE_SAY.dayEve, WE_SAY.dayOn, WE_SAY.dayNone, WE_DAYS.map((d) => d.name + d.why).join(''), '월일()', SITE_HOST || arg('share-site', '') || 'abcdefghijklmnopqrstuvwxyz0123456789.-:'].join(''));
    use('sb', WE_BRAND[1]); }
  for (const y of Object.keys(top)) for (const [n] of top[y]) { use('pk', n); use('ps', n); }      // the names the needle reads, on the ring and under the heading
  use('ps', [ANIMALS.join(''), ELEMENTS.map((e) => e.color).join(''), STEMS_KO, BRANCHES_KO, WE_ROLES.join(''), '와과은는,호칭'].join(''));
  use('sb', STEMS + BRANCHES); use('n9', '0123456789,');
  // the tree in its colours, before the script paints the canvas (and for a reader without scripts)
  const G = ringsOf({ Y0, Y1, by, R: V.R, people: [] }); let rings = '';
  for (let y = Y0; y <= Y1; y++) rings += `<circle r="${r2(G.mid(y))}" stroke="${gz(y).pal.bg}" stroke-width="${r2(G.top[y] - G.bot[y] + 0.35)}"/>`;
  const still = `<svg class="we-still" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V.W} ${V.H}" aria-hidden="true"><rect width="${V.W}" height="${V.H}" fill="${NIGHT}"/><g fill="none" transform="translate(${V.cx} ${V.cy})">${rings}<circle r="${r2(G.pith)}" fill="${BONE}"/><circle r="${V.R}" stroke="${BONE}" stroke-width="1.1"/></g></svg>`;
  // the example, as the script would write it
  const marked = (t) => esc(t).replace(/(\d[\d,]*)|([\u4e00-\u9fff]+)/g, (m, d) => (d ? `<span class="n">${d}</span>` : `<span class="hj">${m}</span>`));
  const dot = (y) => { const w = swatch(y); return `<i class="sw${w.rim ? ' rim' : ''}" style="background:${w.bg}"></i>`; };
  const ex = WE_EX.map(([who, y]) => ({ who, y }));
  const hub = ex.find((p) => p.who === WE_SAY.me) || ex[0];
  const exRow = (p) => { const { who, y } = p, g = gz(y), k = by[y - Y0], t = (top[y] || []).slice(0, 2), c = chg[y]; return `<li><span class="k">${dot(y)}${esc(who)}</span><span class="ln"><b class="nm"><span class="n">${y}</span>년 <span class="hj">${g.stem}${g.branch}</span> · ${g.animal}띠</b><span class="ac"><a class="cap" href="${root}y/${y}/" aria-label="${y}년 나이테 열기">${WE_SAY.open}</a></span></span>${p !== hub ? `<span class="tie">${marked(tieOf(p, hub, WE_SAY))}</span>` : ''}<span class="age">${marked(rowSay(p, WE_DATA, WE_SAY))}</span><span class="mt">${k ? `${esc(WE_SAY.sameOf.replace('{who}', wa(who)))} ${t.map(([n, id, kind, r, gp]) => `${esc(kind)} <a href="${root}n/${id}/">${esc(n)}</a> <a class="x" href="${SRC}/${gp}" target="_blank" rel="noopener" aria-label="${esc(WE_SAY.grA.replace('{n}', n))}">${marked(WE_SAY.gr.replace('{r}', r))}</a>`).join(' · ')}${k > t.length ? marked(WE_SAY.more.replace('{n}', k - t.length)) : ''}` : WE_SAY.none}${c ? ' · ' + marked(WE_SAY.week.replace('{a}', c[0]).replace('{b}', c[1])) : ''}</span></li>`; };
  const exFinds = findsOf(ex, WE_SAY, by, Y0, Y1).map(([, a, b, text]) => `<li>${dot(a)}${dot(b)}<span>${marked(text)}</span></li>`).join('');
  // the year field stands right under the question while the page asks it (nobody on the tree yet); once a ring is lit the form goes under the tree, where the next person is added, and the line about the tree takes its place
  const askForm = `<form id="wef" novalidate><label id="weq" for="wey">${WE_SAY.q0}</label>
<p class="we-chips">${WE_ROLES.map((r, i) => `<button type="button" class="cap" data-who="${r}" aria-pressed="${i === 0}"${i ? ' hidden' : ''}>${r}</button>`).join('')}<button type="button" class="cap" data-other aria-label="호칭 직접 쓰기" hidden>직접</button><input id="wen" class="we-n" type="text" maxlength="6" placeholder="호칭" aria-label="호칭 직접 쓰기" autocomplete="off" hidden></p>
<p class="we-in"><input id="wey" class="we-y" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="1984" autocomplete="off" enterkeyhint="done" aria-describedby="wer"><span class="we-u">년생</span><button type="submit" class="cap">나이테 켜기</button></p><p class="st" id="wer" role="status" aria-live="polite" hidden></p></form>`;
  const top0 = doc(`<p class="we-b"><b>동갑내기 <span class="hj">同甲</span></b><a href="#home">나무 전체 보기</a></p><h2 id="weh">${WE_SAY.h0}</h2><div class="we-slot"><p class="small" id="wes">${WE_SAY.s0}</p><div class="we-ask" id="wea">${askForm}</div></div>`, { cls: 'we-top' });
  const one = ex.filter((p) => p === hub), seatWho = WE_ROLES[1];      // the tree the 'what the receiver sees' example opens: 나 alone, with 엄마's place kept empty
  const sheet = doc(`<p class="keep we-probe" id="wep" hidden><button type="button" class="cap" data-act="prev">${WE_SAY.pprev}</button><button type="button" class="cap" data-act="next">${WE_SAY.pnext}</button><a class="cap" id="wepo" href="${root}y/${Y1}/"><span class="n">${Y1}</span>년 나이테 열기</a><button type="button" class="cap" data-act="stand">${WE_SAY.pstand.replace('{who}', WE_SAY.me)}</button><button type="button" class="cap" data-act="lift">${WE_SAY.plift}</button></p>
<div id="wefs"></div>
<p class="small we-pitch" id="wepi">${WE_SAY.s0}</p>
<p class="small we-hint" id="wei">${WE_SAY.phint}</p>
<p class="we-ban" id="web" hidden><span id="webt"></span><span class="keep"><button type="button" class="cap" data-act="merge" hidden>두 나무 합치기</button><button type="button" class="cap" data-act="keep" hidden>이 기기에 간직하기</button><button type="button" class="cap" data-act="new" hidden>내 나무 새로 만들기</button><button type="button" class="cap" data-act="mine" hidden>돌아가기</button><button type="button" class="cap" data-act="old" hidden>전에 있던 나무로 바꾸기</button></span></p>
<ul class="we-finds" id="wed" hidden></ul>
<div class="we-mine" id="wmi" hidden><p class="we-mh"><b id="wmh">${WE_SAY.mH.replace('{who}', '내')}</b><span>출처 <a class="x" href="${SRC}/" target="_blank" rel="noopener">GenRank.com</a> · ${WEEK}</span></p>
<p class="we-mr"><b id="wmp"></b><span id="wmpb"></span><span class="on" id="wmpa"></span></p>
<div class="we-mc"><svg id="wmc" viewBox="0 0 340 96" preserveAspectRatio="none" role="img" aria-label=""></svg><i id="wmk" aria-hidden="true"></i><span class="a0 n" aria-hidden="true">${Y0}</span><span class="a1 n" aria-hidden="true">${Y1}</span></div>
<p class="we-mr"><b id="wmt"></b><span id="wmtb"></span><span class="on" id="wmta"></span></p>
<p class="we-ml" id="wml"></p>
<div class="we-pf" id="wpf" hidden></div>
<p class="small we-ms">태어난 해를 찾은 이름 <span class="n">${N(model.total)}</span>개를 해마다 센 값이에요. 그림은 <span class="n">${Y0}</span>년부터이고, 위와 아래는 눈금이 따로예요. <a href="${root}found/#older">해마다 센 표 보기</a></p></div>
<div class="we-send" id="wgo" hidden><p class="we-sh"><b id="wsh">${WE_SAY.cardAskH.replace('{who}', seatWho)}</b><span id="wsw">${marked(momentSay(momentOf(TODAY_ISO, WE_DAYS), WE_SAY))}</span></p>
<div class="we-card"><canvas id="wsc" width="${CARD_W}" height="${CARD_H}" role="img" aria-label="${esc(WE_SAY.cardAltA.replace('{y}', hub.y))}"></canvas><p class="we-ct"><b id="wst">${WE_SAY.seatH.replace('{who}', seatWho)}</b></p><p class="we-cd" id="wsd">${marked(askCard(seatWho, hub.y, WE_SAY).desc)}</p><p class="we-cu" id="wsu">${esc((SITE_HOST || arg('share-site', '')).replace(/\/.*$/, ''))}</p></div>
<p class="keep we-or"><button type="button" class="cap" data-act="back" hidden>${WE_SAY.backBtn}</button><button type="button" class="cap go" data-act="pass">${WE_SAY.pass.replace('{who}', seatWho)}</button><button type="button" class="cap" data-act="peek">받는 화면 미리 보기</button></p></div>
<p class="st" id="wgm" role="status" aria-live="polite" hidden></p>
<ol class="we-list" id="wel" hidden></ol>
<p class="we-wk" id="wew" hidden></p>
<div class="we-bd" id="wbd" hidden><p class="we-bdl" id="wbdl" hidden></p><p class="keep"><button type="button" class="cap" id="wbdb" aria-expanded="false" aria-controls="wbde">${WE_SAY.bdBtn}</button><a class="cap" id="wbdc" download="donggap-birthdays.ics" aria-label="${WE_SAY.bdCalA}" hidden>${WE_SAY.bdCal}</a></p>
<div class="we-bde" id="wbde" hidden><ul class="we-bdr" id="wbdr"></ul><p class="st" id="wbdn" role="status" aria-live="polite" hidden></p><p class="we-bdh">${WE_SAY.bdHow}</p></div></div>
<p class="keep" id="wek"><button type="button" class="cap" data-act="share" hidden>${WE_SAY.shareBtn}</button><button type="button" class="cap" data-act="ex">다섯 식구 보기로 세워 보기</button><button type="button" class="cap" data-act="peek0">자리가 빈 나무를 받으면: 보기</button><button type="button" class="cap" data-act="clear" hidden>나무 비우기</button></p>
<p class="st" id="wem" role="status" aria-live="polite" hidden></p>
<div id="wex"><h3>보기: 다섯 식구를 한 나무에 세우면</h3><ul class="we-finds">${exFinds}</ul><ol class="we-list">${ex.map(exRow).join('')}</ol></div>
<details class="fold we-how" id="how"><summary>이어 심는 나무는 이렇게 자라요</summary><p>내 나이테를 켠 뒤 다음 사람의 자리를 비워 링크로 보내요. 받은 사람이 제 태어난 해를 넣는 순간 그 나이테가 켜지고, 빛이 먼저 선 나이테까지 번져 둘이 이어져요. 그리고 두 사람에 대한 한 줄이 나와요. ${marked(tieOf(ex.find((p) => p.who === seatWho) || ex[0], hub, WE_SAY))} 생일이 언제든 맞는 문장이에요.</p><p class="small">받은 사람은 그 나무를 돌려보내거나, 또 다음 사람의 자리를 비워 넘길 수 있어요. 서버가 없어서 나무는 링크에 담겨 다녀요. 돌아온 링크를 열면 이 기기의 나무에 새 나이테가 켜지고, 두 사람이 따로 심어 보낸 나무는 합쳐져요. 한 나무에는 ${numCount(8)} 명까지 서요.</p></details>
${(() => { const Q = quizOf(TODAY_ISO, quiz, Y1); return Q ? `<div class="we-quiz" id="wq" data-day="${TODAY_ISO}"><p class="we-qh"><b>오늘의 한 문제</b><span id="wqd">${marked(WE_SAY.qd.replace('{m}', +TODAY_ISO.slice(5, 7)).replace('{d}', +TODAY_ISO.slice(8)))}</span></p>
<p class="we-qn"><b class="nm" id="wqn">${esc(Q.n)}</b><span id="wqk">${esc(WE_SAY.qk.replace('{k}', Q.k))}</span></p>
<p class="we-chips" id="wqo">${Q.opts.map((y) => `<button type="button" class="cap" data-y="${y}"><span class="n">${y}</span>년</button>`).join('')}</p>
<p class="st" id="wqr" role="status" aria-live="polite" hidden></p>
<p class="keep" id="wqa" hidden></p>
<p class="small" id="wqs">${WE_SAY.qnew}</p></div>` : ''; })()}

<p class="small we-priv">나무는 이 기기에만 둬요. 보내는 링크에는 호칭과 태어난 해가 그대로 들어가므로, 보아도 되는 사람에게만 보내세요. 생일은 링크에 넣지 않아요. 이름과 순위의 출처는 <a class="x" href="${SRC}/" target="_blank" rel="noopener">GenRank.com</a>, ${WEEK}예요.</p>`, { cls: 'we-sheet' });
  return `<section class="we" id="we" aria-labelledby="weh" data-root="${root}" data-ex="${esc(WE_EX.map(([who, y]) => `${encodeURIComponent(who)}.${y}`).join('-'))}" data-one="${esc(one.map((p) => `${encodeURIComponent(p.who)}.${p.y}`).join('-'))}" data-seat="${seatWho}" data-ask="1" data-say="${sayAttr(WE_SAY)}">\n${top0}<div class="we-cv">${still}<canvas width="${V.W * 2}" height="${V.H * 2}" role="slider" tabindex="0" aria-roledescription="나이테 바늘" aria-label="${WE_SAY.alt0}" aria-valuemin="${Y0}" aria-valuemax="${Y1}" aria-valuenow="${Y1}" aria-valuetext="${WE_SAY.pup}"></canvas><a class="we-next" id="wnx" href="#wgo" hidden>${WE_SAY.next.replace('{who}', seatWho)}</a></div>\n${sheet}</section>\n`;
}

// ---------- pages
const DESC_TAIL = `출처: GenRank.com, ${WEEK}.`;
function homePage() {
  const root = './', U = { ...urls(root), kinds: '#kinds' }, g = gz(Y1);
  const marked = (t) => esc(t).replace(/(\d[\d,]*)/g, '<span class="n">$1</span>');      // digits in the digits' face, as the pages set them
  const a = new SvgCtx(mc); Home.drawHome(a, U);
  const b = new SvgCtx(mc), r = Reading.drawReading(b, U);
  const mom = WE_EX.map(([who, y]) => ({ who, y })), line = tieOf(mom.find((p) => p.who === WE_ROLES[1]), mom.find((p) => p.who === WE_SAY.me), WE_SAY);      // 엄마가 만 스물네 살이 되던 해에 내가 태어났어요.
  const { title, desc } = PAGE_KINDS.home({ line, total: model.total, tail: DESC_TAIL });
  const young = [...model.kinds].sort((p, q) => q.median - p.median || q.count - p.count);
  const chg = {}; if (SINCE) { for (const x of model.names) if (x.new && x.y >= model.Y0) (chg[x.y] = chg[x.y] || [0, 0])[0]++; for (const x of LEFT) if (x.y >= model.Y0 && x.y <= Y1) (chg[x.y] = chg[x.y] || [0, 0])[1]++; }      // on each ring: names new this week, names that left
  // beside each kind: its best-ranked name this week (among equals, the one from the kind's fullest GenRank category), with the page on GenRank that the rank comes from
  const catSize = {}; for (const x of model.names) catSize[x.catKey || x.cat] = (catSize[x.catKey || x.cat] || 0) + 1;
  const frontOf = (k) => model.names.filter((x) => x.k === k.k).sort((p, q) => p.r - q.r || catSize[q.catKey || q.cat] - catSize[p.catKey || p.cat] || byGanada(p, q))[0];
  const front = (k) => { const x = frontOf(k); return `<p class="fr"><a href="${root}n/${x.id}/"><b>${nameHtml(x.n)}</b></a> <a href="${x.y >= model.Y0 ? `${root}y/${x.y}/` : `${root}pith/`}">${numY(x.y)}년</a> ${esc(x.b)} · AI 추천 ${x.catKey ? `<a class="x" href="${esc(grCat(x.catKey))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(x.cat)} 분야 순위 보기"><span class="e">${esc(x.cat)}</span></a>` : esc(x.cat)} <a class="x" href="${esc(grName(x))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(x.n)} 보기"><span class="e"><span class="n">${x.r}</span>위</span></a></p>`; };
  const kinds = doc(`<h2>${KINDS_N}의 중간 나이테</h2><p class="small">갈래마다 이름의 절반은 이 해까지, 절반은 이 해부터 태어났어요. 어린 갈래부터 적고, 갈래마다 이번 주 AI 추천 순위가 가장 앞선 이름을 곁에 두었어요.</p><ol class="kn">${young.map((k) => `<li><a href="${root}k/${k.key}/"><b>${esc(k.k)}</b><span>중간 해 <span class="n">${k.median}</span>년 · 이름 <span class="n">${N(k.count)}</span>개</span></a>${front(k)}</li>`).join('')}</ol>`, { id: 'kinds' });
  // what only this tree shows: three findings, each with the page that holds its evidence
  const oldK = young[young.length - 1], newK = young[0], thick = Array.from({ length: Y1 - model.Y0 + 1 }, (_, i) => model.Y0 + i).reduce((m, y) => (L.cnt(y) > L.cnt(m) ? y : m), model.Y0), eldest = model.old[0] || model.names.reduce((m, x) => (x.y < m.y ? x : m));
  const hwan = Y1 - 60, gh = gz(Y1);      // 환갑: sixty years on, a year's 간지 comes round again
  const FD = FOUND, lowK = FD.lowest, highK = FD.share[0];
  const teenLi = (x) => `<li><a href="${root}n/${x.id}/"><b>${nameHtml(x.n)}</b></a> <span class="n">${x.y}</span>년생 · AI 추천 ${x.catKey ? `<a class="x" href="${esc(grCat(x.catKey))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(x.cat)} 분야 순위 보기">${esc(x.cat)}</a>` : esc(x.cat)} <a class="x" href="${esc(grName(x))}" target="_blank" rel="noopener" aria-label="GenRank에서 ${esc(x.n)} 순위 보기"><span class="n">${x.r}</span>위</a></li>`;
  const found = doc(`${teenOn ? `<h2>${digits(nb(FOUND_SAYS[0]))}</h2>${peopleField()}<p class="small" id="fme" hidden></p><ol class="teens">${FD.teens.map(teenLi).join('')}</ol>` : '<h2>이 나무에서만 보이는 것</h2>'}
<ul class="facts">
<li><b>${digits(`${ageCount(Y1 - FD.halfY)} 살이면 이미 AI가 추천하는 이름 절반보다 어른이에요.`)}</b> <span class="n">${FD.halfY}</span>년생보다 어린 이름이 <span class="n">${N(model.total)}</span>개 가운데 <span class="n">${N(FD.halfN)}</span>개예요. <a href="${root}found/#older">태어난 해마다 보기</a></li>
${PF_LEAD ? `<li><b>${digits(`${pfLeadSay}이에요.`)}</b> 가장 어린 사람: <span class="n">${PF_LEAD.hi.y}</span>년생 ${PF_LEAD.his.slice(0, 2).map((x) => `<a href="${root}n/${x.id}/">${nameHtml(x.n)}</a>`).join(', ')}. <a href="${root}found/#fields">분야마다 보기</a></li>` : FD.grown.length ? `<li><b>정치인, 과학자, 예술가, 기업인 <span class="n">${N(FD.grown.length)}</span>명 가운데 이십 대는 <span class="n">${FD.grown20.length}</span>명이에요.</b> <a href="${root}found/#grown">가장 어린 사람 보기</a></li>` : ''}
</ul><p class="small">태어난 해를 찾은 이름만 셌어요. 해를 찾지 못한 이름 가운데 십 대가 더 있을 수 있어요. 순위는 <a class="x" href="${SRC}/" target="_blank" rel="noopener">GenRank.com</a>의 ${WEEK} AI 추천 순위예요. <a href="${root}found/">센 것과 그 이름 모두 보기</a></p>`, { id: 'facts', style: 'padding-top:1.3em' });
  const when = doc(`<h2>새해 인사와 생신 전날에 열어요</h2><p>안부를 전하고 싶은데 할 말이 마땅치 않은 사람이 열어요. 내 나이테를 켜고 받을 사람의 자리를 비워 보내면, 받은 사람이 제 태어난 해를 넣어야 나무가 이어지므로 답장이 돌아와요. <span id="whn">${marked(momentSay(momentOf(TODAY_ISO, WE_DAYS), WE_SAY))}</span></p><p>생일이라면 그 사람이 몇 년생인지 넣고, 동갑인 영화나 책, 앱을 하나 골라 카드에 담아 보내요. 환갑도 같아요. 올해 <span class="n">${Y1}</span>년 ${gh.ko}년은 <span class="n">${hwan}</span>년생이 예순 해를 돌아 제 해를 다시 맞는 해예요.</p><p class="keep"><a class="cap" href="#we">내 나이테 켜고 자리 비워 보내기</a><a class="cap" href="#home">생일인 사람의 해 넣기</a><a class="cap" href="${root}y/${hwan}/">환갑을 맞은 <span class="n">${hwan}</span>년 나이테</a></p>`, { id: 'when', style: 'padding-top:0' });
  // why come back: the tree is built again every week, and the year typed here is kept on this device
  const sayMine = { kept: '기억해 둔 해는 {y}년이에요.', chg: '그 나이테에 이번 주 새로 선 이름 {a}개, 빠진 이름 {b}개가 있어요.', same: '그 나이테는 지난주와 같아요.', open: '{y}년 나이테 열기' };
  use('pk', sayMine.open);
  const back = doc(`<h2>일요일마다 나무가 새로 자라요</h2><p>GenRank가 일요일마다 새로 측정하면 나무를 새로 짓고, 나이테마다 새로 선 이름과 빠진 이름을 적어요. ${SINCE ? `${PREV_WEEK}와 견주어 이번 주에 새로 선 이름은 <span class="n">${N(SINCE.new)}</span>개, 빠진 이름은 <span class="n">${N(SINCE.left)}</span>개예요. ` : `${WM}월 ${WD}일 주가 이 나무의 첫 측정이라 아직 견줄 지난주가 없어요. `}다음 측정은 ${NEXT_WEEK}예요.</p><p id="mine" hidden data-say="${sayAttr(sayMine)}" data-chg="${esc(JSON.stringify(chg))}" data-since="${SINCE ? 1 : 0}" data-y0="${model.Y0}" data-y1="${Y1}"></p><p class="small">위에서 해를 넣으면 이 기기에 기억해 둬요. 다음에 열면 그 해가 첫 화면에 먼저 놓이고, 그 나이테의 달라진 이름을 여기에서 알려 드려요.</p>
<h2>이름으로 찾기</h2><p class="small">나무에 선 이름 <span class="n">${N(model.total)}</span>개 가운데 찾는 이름이 어느 나이테에 섰는지 볼 수 있어요.</p><p><a class="cap" href="${root}find/">이름 찾기</a></p>`, { id: 'back', style: 'padding-top:0' });
  // Right under the first screen, with nothing typed: a ring's own result (one name of the same age, on the card it can be sent with), and the names born today.
  // The ring is the example year the first screen shows; a visitor who has typed or kept a year gets that ring here instead (the script asks for its file).
  const EX = model.namesOf[1998] ? 1998 : thick, sayNow = { head: '{y}년생이라면, 동갑은 이런 이름이에요', kept: '기억해 둔 {y}년 나이테예요.', chg: '이번 주에 새로 선 이름 {a}개, 빠진 이름 {b}개가 있어요.', same: '이번 주에는 지난주와 달라진 이름이 없어요.', open: '{y}년 나이테 열기 · 동갑 {k}개', bare: '{y}년 나이테 열기', none: '{y}년 나이테에는 아직 이름이 없어요. 곁의 나이테로 건너갈 수 있어요.', wait: '{y}년 나이테를 불러오는 중이에요.', slow: '나이테가 느리게 오고 있어요. 조금만 기다려 주세요.', fail: '{y}년 나이테를 불러오지 못했어요.', again: '다시 불러오기' };
  use('pk', `년생이라면, 동갑은 이런 이름이에요년 나이테 열기 · 동갑 개${sayNow.again}`);
  const now = doc(`<h2 id="nwh"><span class="n">${EX}</span>년생이라면, 동갑은 이런 이름이에요</h2><p class="small" id="nwl">보기로 <span class="n">${EX}</span>년 나이테를 열어 두었어요. 위에 태어난 해를 넣으면 그 해의 나이테가 열리고, 다음에 올 때는 이 자리에 그 해가 먼저 놓여요.</p><p class="st" id="nws" role="status" aria-live="polite" hidden></p>
<ol class="rows acts" id="nwr">${pickLi(root, EX, { pre: 'n' })}</ol>
<p class="keep"><a class="cap" id="nwo" href="${root}y/${EX}/"><span class="n">${EX}</span>년 나이테 열기 · 동갑 <span class="n">${N(L.cnt(EX))}</span>개</a><a class="cap" href="#home">다른 해 넣기</a></p>`, { id: 'now', style: 'padding-top:1.3em' }).replace('<div class="doc" id="now">', `<div class="doc" id="now" data-year="${EX}" data-y0="${model.Y0}" data-y1="${Y1}" data-src="y/{y}/pick.js" data-since="${SINCE ? 1 : 0}" data-chg="${esc(JSON.stringify(chg))}" data-say="${sayAttr(sayNow)}">`);
  const born = DAYS[TODAY] || [], [TM, TD] = TODAY.split('-').map(Number);
  const today = doc(`<h2 id="tdh">오늘 <span class="n">${TM}</span>월 <span class="n">${TD}</span>일에 태어난 이름</h2><p class="small">생일까지 찾은 이름 <span class="n">${N(DAYS_N)}</span>개 가운데 오늘 태어난 이름이에요. 날마다 바뀌어요. 이름을 누르면 그 이름을 담은 동갑 카드를 보낼 수 있어요.</p><p class="st" id="tds" role="status" aria-live="polite" hidden></p>
<ol class="rows" id="tdr">${born.slice(0, DAY_ROWS).map((x) => dayRow(root, x)).join('')}</ol>
<p class="small" id="tdm" style="margin-top:1em">${born.length ? (born.length > DAY_ROWS ? `이날 태어난 이름은 모두 <span class="n">${N(born.length)}</span>개예요. AI 추천 순위가 앞선 다섯 이름을 적었어요.` : `이날 태어난 이름은 <span class="n">${N(born.length)}</span>개예요.`) : `<span class="n">${TM}</span>월 <span class="n">${TD}</span>일에 태어난 이름은 아직 나무에 없어요. 전날이나 다음 날을 눌러 보세요.`}</p>
<p class="keep" id="tdb"><button type="button" class="cap" data-step="-1" hidden>전날</button><button type="button" class="cap" data-step="1" hidden>다음 날</button><button type="button" class="cap" data-step="0" hidden>오늘로</button></p>`, { id: 'today', style: 'padding-top:.4em' }).replace('<div class="doc" id="today">', `<div class="doc" id="today" data-day="${TODAY}" data-year="${THIS_YEAR}" data-src="js/days.js" data-rows="${DAY_ROWS}" data-say="${sayAttr(sayDay)}">`);
  const we = weBlock(root, chg);
  // the two blocks that are not the family tree stand folded at the end of the page: a card with one name of the same age, and the names born today
  const foldSay = ['동갑 이름 하나 골라 카드 보내기', '오늘 태어난 이름 보기']; use('pk', foldSay.join(''));
  const more = `<div class="more" id="more"><details class="fold sec" id="nowf"><summary>${foldSay[0]}</summary>${now}</details>\n<details class="fold sec" id="todayf"><summary>${foldSay[1]}</summary>${today}</details></div>`;
  const body = `<main>\n${h1('식구가 링크로 이어 심는 나이테 한 그루. AI가 이번 주에 추천한 영화, 책, 사람, 앱 가운데 누가 우리와 동갑인지 보여요')}${we}${found}\n${slice(a.toString(), H, '동갑내기: 올해의 나이테와 나무 전체', 'home', g.pal.bg)}${slice(b.toString(), r.h, '나이테 읽기: 갈래마다 중간 나이테', 'read', g.pal.bg)}${kinds}\n${when}\n${back}\n${more}\n</main>\n${footer(root, { cur: 'home', index: true })}`;
  const ld = ldOf({ ...SITE_LD, description: desc }, { '@type': 'Dataset', name: `동갑내기: AI가 추천한 이름의 태어난 해 (${WEEK})`, description: `GenRank.com이 ${WEEK}에 집계한 AI 추천 이름 ${N(model.total + UNDATED)}개 가운데 태어난 해(개봉, 출간, 출생, 설립, 출시)를 공개 자료에서 찾은 ${N(model.total)}개를 해마다 묶은 자료예요.`, ...(SITE ? { url: SITE } : {}), inLanguage: 'ko', dateModified: model.week.start, isBasedOn: SRC, keywords: ['AI 추천', 'GenRank', '동갑', '나이테', '간지'] });
  write('index.html', page({ root, pathname: '', title, desc, bg: g.pal.bg, fg: g.pal.fg, body, og: 'og.png', css: ['home', 'rows', 'kinds', 'yx', 'acts', 'we'], ld, theme: NIGHT, head: `<script src="${root}js/we.js" defer></script>\n` }));
}
function yearPage(year) {
  const g = gz(year), k = L.cnt(year), names = model.namesOf[year] || [], root = '../../';
  const dated = names.filter((x) => /^\d\d-\d\d$/.test(x.d || '')), icsName = `donggap-${year}.ics`;
  if (dated.length) write(`y/${year}/${icsName}`, ics(year, dated));
  const U = { ...urls(root), names: k ? '#names' : null, card: 'card.png', ray: '#ddi', ics: dated.length ? icsName : null, icsCount: dated.length };
  const a = new SvgCtx(mc); Yr.drawHero(a, year, U);
  let body = `<main data-year="${year}">\n${h1(k ? `${year}년 ${g.ko}년, ${g.el.adj} ${g.animal}의 해에 태어나 AI가 아직 추천하는 이름 ${N(k)}개` : `${year}년 ${g.ko}년, ${g.el.adj} ${g.animal}의 해`)}${slice(a.toString(), H, `${year}년 ${g.ko}년의 나이테`, 'ring', g.pal.bg)}`;
  if (k) { const b = new SvgCtx(mc), r = Yr.drawNames(b, year, U); body += slice(b.toString(), r.h, `${year}년에 태어나 AI가 아직 추천하는 이름 ${k}개`, 'names', g.pal.bg); }
  body += yearNext(root, year, names, U) + '\n';
  const rest = names.filter((x) => !model.showOf[year].includes(x));
  if (rest.length) body += doc(`<h2>같은 나이테에 선 나머지 이름 <span class="n">${N(rest.length)}</span>개</h2>${rows(root, rest, { year: 'none' })}`, { id: 'rest', style: 'padding-top:.5em' }) + '\n';
  { const c = new SvgCtx(mc), r = Ray.drawRay(c, year, U); body += slice(c.toString(), r.h, `${year}년생의 띠동갑과 환갑`, 'ddi', g.pal.bg); }
  body += `</main>\n${footer(root, { rings: ringLinks(root, year), index: true, year })}`;
  const { title, desc } = PAGE_KINDS.year({ year, g, names, tail: DESC_TAIL });
  const ld = ldOf(crumbs([['동갑내기', ''], [`${year}년`, `y/${year}/`]]), k ? { '@type': 'ItemList', name: `${year}년에 태어나 이번 주에 AI가 추천한 이름`, numberOfItems: k, itemListOrder: 'https://schema.org/ItemListUnordered', itemListElement: names.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.n, ...(abs(`n/${x.id}/`) ? { url: abs(`n/${x.id}/`) } : {}) })) } : null);
  write(`y/${year}/index.html`, page({ root, pathname: `y/${year}/`, title, desc, bg: g.pal.bg, fg: g.pal.fg, body, og: `y/${year}/og.png`, css: ['rows', 'kinds', 'yx', 'acts'], ld }));
}
// Under a year's names: what to do with them, and what the week changed on this ring.
// The first is for the evening before a birthday: pick one name of the same age, put the ring on a card, set another year beside it, look the ranks up at their source.
// A card of one picked name: a frame in the ring's colours that the page's script fills with a canvas (src/core/browser-card.js draws it,
// with the code that draws the static card). Without the script the frame holds the ring's static card, and the button opens that picture.
// The words the script may put under the card: where the drawing stands (waiting, slow after three seconds, failed with a button that tries again), and what a press did.
const sayCard = { wait: '카드를 그리는 중이에요.', slow: '카드가 느리게 오고 있어요. 조금만 기다려 주세요.', fail: '카드를 그리지 못했어요.', again: '다시 그리기', send: '이 카드 보내기', save: '이 카드 저장하기', sent: '카드를 공유 창으로 넘겼어요.', saved: '카드를 그림 파일로 저장했어요.', frame: '미리보기에서는 카드를 여기까지 그려요. 실제 사이트에서는 휴대폰의 공유 창이 열려요.', alt: '{y}년생과 동갑 카드. {n}, {y}년 {b}, AI 추천 {cat} {r}위.', title: '{y}년생과 동갑: {n}', text: '{n}, {y}년 {b}. {y}년생과 동갑이에요.' };
const SITE_SAID = SITE ? SITE.replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
function cardFig(root, it, k, o = {}) {
  const g = gz(it.y), data = { y: it.y, n: it.n, b: it.b, cat: it.cat, r: it.r, k };
  // the letters the canvas sets, face by face (src/core/screens/card.js): the web fonts hold only letters the build has seen
  use('pk', `${it.n}년생과 동갑동갑이니까, 위아래 없이.${g.ko}년${SITE_SAID}/y/0123456789${sayCard.send}${sayCard.save}${sayCard.again}`);
  use('pb', `동갑내기${g.el.adj} ${g.animal}같은 나이테에서 고른 동갑년 ${it.b}같은 나이테에 개 더`);
  use('ps', `에 AI가 추천한 이름월 일 주출처: GenRank.com  ·  태어난 해: Wikidata, 위키백과 등AI 추천 ${it.cat} 위`);
  use('sb', `同甲${g.stem}${g.branch}`);
  const still = `${root}y/${it.y}/card.png`;
  return `<div class="cardf" data-card="${esc(JSON.stringify(data))}" data-say="${sayAttr(sayCard)}" data-js="${root}js/card.js"${SITE ? ` data-url="${esc(SITE)}y/${it.y}/"` : ''} style="--cb:${g.pal.bg};--cf:${g.pal.fg}"><div class="cv"><noscript><img src="${still}" width="360" height="640" alt="${it.y}년생과 동갑 카드"></noscript></div><div class="ca"><p class="t">${o.line || ''}</p><p class="cb">${o.before || ''}<a class="cap" data-send href="${still}">${sayCard.send}</a></p><p class="st" role="status" aria-live="polite" hidden></p></div></div>`;
}
const VERB = { 영화: '볼', 방송: '볼', 채널: '볼', 책: '읽을', 만화: '읽을', 게임: '해 볼', 음악: '들을' }, verbOf = (k) => VERB[k] || '알아볼';
const WORKS = new Set(['영화', '방송', '책', '만화', '게임', '음악']);
// One name of a ring to start with, and the others it can be changed for (다른 동갑 뽑기): the ring's works (a film, a book, a game ...) best ranked first,
// or all its names where it has no works. The same data stands in the year's page and, as a file of its own (y/{year}/pick.js), is what the first page
// asks for when it shows a ring that is not the one it was built with.
const sayPick = { lead: '오늘 {v} 동갑', born: '{y}년 {b}', rec: 'AI 추천 ', rank: '{r}위', cat: 'GenRank에서 {c} 분야 순위 보기', name: 'GenRank에서 {n} 보기' };
function pickOf(year) {
  const names = model.namesOf[year] || []; if (!names.length) return null;
  const pool = (names.some((x) => WORKS.has(x.k)) ? names.filter((x) => WORKS.has(x.k)) : names).slice().sort((p, q) => p.r - q.r || byGanada(p, q)), kinds = [...new Set(pool.map((x) => x.k))];
  for (const x of pool) { use('ps', `${x.b}${x.cat}`); use('pk', x.n); } for (const kk of kinds) use('pk', `오늘 ${verbOf(kk)} 동갑`);
  return { pool, first: pool[0], data: { year, k: names.length, kinds: kinds.map((kk) => [kk, verbOf(kk)]), src: SRC + '/', names: pool.map((x) => [x.n, x.id, kinds.indexOf(x.k), x.b, x.cat, x.r, x.slug ? 'e/' + encodeURIComponent(x.slug) : 'c/' + x.catKey, x.catKey || '']) } };
}
// the list item that shows the pick, with the card that carries it. o.pre: put before its ids (the first page's pick is "npick": a host page that shows
// the site inside one document keeps the first page beside the page on show)
function pickLi(root, year, o = {}) {
  const P = pickOf(year), first = P.first, more = P.pool.length > 1;
  return `<li id="${o.pre || ''}pick" data-pick="${esc(JSON.stringify(P.data))}" data-say="${sayAttr(sayPick)}" data-root="${root}"><span class="k">오늘 ${verbOf(first.k)} 동갑</span><a class="nm" href="${root}n/${first.id}/">${nameHtml(first.n)}</a><span class="mt"><span>${numY(first.y)}년 ${esc(first.b)}</span>${rankHtml(first)}</span>${cardFig(root, first, P.data.k, { line: `뽑은 이름이 <span class="n" data-y>${year}</span>년생에게 보낼 카드에 실려요. 다른 이름을 뽑으면 카드도 그 이름으로 바뀌어요. 휴대폰에서는 공유 창이 열리고, 컴퓨터에서는 그림으로 저장돼요.`, before: `<button type="button" class="cap" id="${o.pre || ''}pk" data-pk hidden>다른 동갑 뽑기</button>` })}</li>`;
}
function yearNext(root, year, names, U) {
  const g = gz(year), k = names.length, fresh = newOf(year), gone = leftOf[year] || [];
  let acts = '';
  if (k) {
    const cats = new Map();
    for (const it of names) { const c = cats.get(it.catKey || it.cat) || cats.set(it.catKey || it.cat, { name: it.cat, key: it.catKey, n: 0 }).get(it.catKey || it.cat); c.n++; }
    const sayCmp = { same: '같은 나이테예요. 둘은 동갑이에요.', older: '{y}년생이 {d}해 먼저 태어났어요.', younger: '{y}년생이 {d}해 나중에 태어났어요.', ddi: '띠동갑이에요. 둘 다 {a}띠예요.', hwan: '{o}년생이 환갑을 맞은 해에 {n}년생이 태어났어요.', ring: '{y}년 나이테에는 이름이 {k}개 섰어요.', none: '{y}년 나이테에는 아직 이름이 없어요.', range: `${model.Y0}년부터 ${Y1}년까지 넣을 수 있어요.`, open: '{y}년 나이테 열기', animals: '쥐 소 호랑이 토끼 용 뱀 말 양 원숭이 닭 개 돼지' };
    use('pk', sayCmp.open);
    const eg = year - 60 >= model.Y0 ? year - 60 : year + 12 <= Y1 ? year + 12 : year - 12;      // the year shown in the empty field: this ring's 환갑 or 띠동갑
    acts = `<h2>동갑을 찾았으면, 이제 할 일</h2><p class="small">생일 전날 밤이라면 하나를 골라 카드에 담아 보내요. 이름을 누르면 그 이름의 쪽이 열리고, 거기에서도 그 이름을 카드에 담을 수 있어요.</p>
<ol class="rows acts">
${pickLi(root, year)}
<li id="cmp" data-year="${year}" data-y0="${model.Y0}" data-y1="${Y1}" data-cnt="${Array.from({ length: Y1 - model.Y0 + 1 }, (_, i) => L.cnt(model.Y0 + i)).join(',')}" data-say="${sayAttr(sayCmp)}"><span class="k">다른 해와 견주기</span><form action="./"><input id="ci" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="go" placeholder="${eg}" aria-label="견줄 해 네 자리"><label for="ci">년생과 견주기</label></form><span class="mt"><output id="co" class="t" for="ci" aria-live="polite">견줄 사람이 몇 년생인지 넣으면 두 나이테가 몇 해 떨어져 있는지 알려 드려요.</output></span><noscript><span class="mt"><span class="t">견주기는 스크립트가 켜져 있어야 해요. 아래 띠동갑과 환갑에서 곁의 나이테를 열 수 있어요.</span></span></noscript></li>
<li><span class="k">순위의 출처</span><a class="nm x" href="${SRC}" target="_blank" rel="noopener">GenRank에서 순위 보기</a><span class="mt"><span class="t">이 나이테의 이름이 오른 GenRank 분야 <span class="n">${cats.size}</span>곳이에요. 분야를 누르면 그 순위가 나온 GenRank 페이지가 열려요.</span></span><details class="fold"${cats.size <= 8 ? ' open' : ''}><summary>GenRank 분야 <span class="n">${cats.size}</span>곳</summary><ul class="cats">${[...cats.values()].sort((p, q) => q.n - p.n || p.name.localeCompare(q.name, 'ko')).map((c) => `<li>${c.key ? `<a class="x" href="${esc(grCat(c.key))}" target="_blank" rel="noopener">${esc(c.name)}</a>` : esc(c.name)} <span class="n">${N(c.n)}</span></li>`).join('')}</ul></details></li>
</ol>
`;
  } else {
    // an empty ring is not a dead end: the nearest rings that hold names, on either side
    const near = []; for (let y = year + 1; y <= Y1; y++) if (L.cnt(y)) { near.push(y); break; } for (let y = year - 1; y >= model.Y0; y--) if (L.cnt(y)) { near.push(y); break; }
    acts = `<h2>이 나이테에는 이름이 없어요</h2><p>${year}년에 태어나 이번 주에 AI가 추천한 이름을 찾지 못했어요. 태어난 해를 찾지 못한 이름 <span class="n">${N(UNDATED)}</span>개는 어느 나이테에도 서지 못했어요.</p><p class="keep">${near.map((y) => `<a class="cap" href="${root}y/${y}/">가까운 <span class="n">${y}</span>년 나이테 · 이름 <span class="n">${N(L.cnt(y))}</span>개</a>`).join('')}<a class="cap" href="${root}find/">이름 찾기</a></p>
`;
  }
  // the week on this ring
  const sayKeep = { keep: '이 해 기억해 두기', kept: '이 해를 기억해 두었어요' }; for (const v of Object.values(sayKeep)) use('pk', v);
  const week = `<h2>이 나이테의 이번 주</h2>${SINCE
    ? (fresh.length || gone.length
      ? `<p>${PREV_WEEK}와 견주어 새로 선 이름 <span class="n">${N(fresh.length)}</span>개, 빠진 이름 <span class="n">${N(gone.length)}</span>개예요.</p>${fresh.length ? `<h3>새로 선 이름 <span class="n">${N(fresh.length)}</span>개</h3>${rows(root, fresh.slice().sort((p, q) => p.r - q.r || byGanada(p, q)), { year: 'none' })}` : ''}${gone.length ? `<h3>빠진 이름 <span class="n">${N(gone.length)}</span>개</h3>${goneRows(gone)}` : ''}`
      : `<p>${PREV_WEEK}와 견주어 달라진 이름이 없어요. 나무 전체에서는 새로 선 이름 <span class="n">${N(SINCE.new)}</span>개, 빠진 이름 <span class="n">${N(SINCE.left)}</span>개예요.</p>`)
    : `<p>${WM}월 ${WD}일 주가 이 나무의 첫 측정이라 아직 견줄 지난주가 없어요. ${NEXT_WEEK}가 나오면 이 나이테에 새로 선 이름과 빠진 이름을 여기에 적어요.</p>`}
<p class="keep"><button type="button" class="cap" id="keep" data-year="${year}" data-say="${esc(JSON.stringify(sayKeep))}" hidden>${sayKeep.keep}</button>${U.ics ? `<a class="cap" href="${U.ics}">동갑 생일 달력 받기</a>` : ''}</p><p class="small">해를 기억해 두면 다음에 첫 화면을 열 때 이 해가 먼저 놓여요.${U.ics ? ` 달력에는 이 나이테 이름 <span class="n">${N(U.icsCount)}</span>개의 생일이 해마다 돌아와요.` : ''}</p>`;
  return doc(acts + week, { id: 'next', style: 'padding-top:.5em' });
}
function kindPage(kind) {
  const root = '../../', U = urls(root), a = new SvgCtx(mc), r = Kind.drawKind(a, kind, U), g0 = gz(Y1);
  const list = model.names.filter((x) => x.k === kind.k), byY = new Map(), cats = new Map();
  for (const it of list) { (byY.get(it.y) || byY.set(it.y, []).get(it.y)).push(it); const c = cats.get(it.catKey || it.cat) || cats.set(it.catKey || it.cat, { name: it.cat, key: it.catKey, n: 0 }).get(it.catKey || it.cat); c.n++; }
  const yrs = [...byY.keys()].filter((y) => y >= model.Y0).sort((p, q) => q - p), old = list.filter((x) => x.y < model.Y0).sort((p, q) => q.y - p.y || byGanada(p, q));
  const top = yrs.length ? yrs[0] : null, nTop = top != null ? byY.get(top).length : 0, o = kind.oldest, y = kind.youngest;
  const lead = `<h2>${esc(kind.k)}, 어린 이름부터</h2><p class="lead">GenRank ${esc(kind.k)} 분야 <span class="n">${cats.size}</span>곳에서 태어난 해를 찾은 이름 <span class="n">${N(list.length)}</span>개예요. 껍질 쪽 어린 이름에서 고갱이 쪽 오래된 이름으로 내려가요.</p>
<p>${nTop > 1 ? `가장 어린 나이테는 <span class="n">${top}</span>년으로, ${esc(y.n)} 등 이름 <span class="n">${N(nTop)}</span>개가 섰어요.` : `가장 어린 이름: ${esc(y.n)}(${esc(whenText(y))}).`} 가장 오래된 이름: ${esc(o.n)}(${esc(whenText(o))}).</p>
<details class="fold"${cats.size <= 12 ? ' open' : ''}><summary>GenRank ${esc(kind.k)} 분야 <span class="n">${cats.size}</span>곳</summary><ul class="cats">${[...cats.values()].sort((p, q) => q.n - p.n || p.name.localeCompare(q.name, 'ko')).map((c) => `<li>${c.key ? `<a class="x" href="${esc(grCat(c.key))}" target="_blank" rel="noopener">${esc(c.name)}</a>` : esc(c.name)} <span class="n">${N(c.n)}</span></li>`).join('')}</ul></details>
<h2>다른 갈래</h2>${kindsNav(root, kind)}`;
  const groups = yrs.map((yy) => { const g = gz(yy), ns = byY.get(yy).slice().sort(byGanada); return `<section class="yg" style="--yb:${g.pal.bg};--yf:${g.pal.fg}"><h3 class="yh"><a href="${root}y/${yy}/"><span class="n">${yy}</span><span class="hj">${g.stem}${g.branch}</span>${g.ko}년</a><span class="c">${esc(kind.k)} <span class="n">${N(ns.length)}</span>개</span></h3>${rows(root, ns, { year: 'none', kind: false })}</section>`; }).join('')
    + (old.length ? `<section class="yg" style="--yb:${INK};--yf:${BONE}"><h3 class="yh"><a href="${root}pith/">고갱이: ${model.Y0 - 1}년과 그 전</a><span class="c">${esc(kind.k)} <span class="n">${N(old.length)}</span>개</span></h3>${rows(root, old, { year: 'text', kind: false })}</section>` : '');
  const head = `${esc(kind.k)} 이름의 절반은 ${kind.median}년 이후에 태어났어요`;
  const body = `<main data-page="${esc(kind.k)}">\n${h1(head)}${slice(a.toString(), r.h, `${kind.k}의 나이테 읽기`, 'read', g0.pal.bg)}${band(BONE, INK, doc(lead, { id: 'about-kind' }) + doc(groups, { id: 'list', style: 'padding-top:0' }))}\n</main>\n${footer(root, { index: true })}`;
  const { title, desc } = PAGE_KINDS.kind({ key: kind.key, k: kind.k, count: list.length, median: kind.median, oldest: { n: o.n, when: yearText(o.y) }, youngest: top != null ? { y: top, k: nTop } : null, tail: DESC_TAIL });
  const ld = ldOf(crumbs([['동갑내기', ''], [kind.k, `k/${kind.key}/`]]), { '@type': 'CollectionPage', name: head, description: desc, inLanguage: 'ko', ...(SITE ? { url: abs(`k/${kind.key}/`), isPartOf: { '@id': SITE + '#site' } } : {}) });
  write(`k/${kind.key}/index.html`, page({ root, pathname: `k/${kind.key}/`, title, desc, bg: g0.pal.bg, fg: g0.pal.fg, body, og: `k/${kind.key}/og.png`, css: ['rows', 'kinds', 'yx'], ld }));
}
function namePage(it) {
  const root = '../../', inTree = it.y >= model.Y0, g = gz(it.y), pal = inTree ? g.pal : PAL[4], mates = (inTree ? model.namesOf[it.y] : model.old).filter((x) => x !== it);
  // a full ring can hold hundreds of names: a name's own page lists the twelve best ranked of them, in the ring's order
  const best = new Set(mates.slice().sort((p, q) => p.r - q.r).slice(0, 12)), shown = mates.filter((x) => best.has(x)), countWord = (n) => ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'][n] || String(n);
  const hero = Nm.drawName(mk, it, { ...urls(root), mates: mates.length ? '#mates' : null });
  const where = inTree ? `<a href="${root}y/${it.y}/">${it.y}년 나이테</a>` : `<a href="${root}pith/">고갱이</a>`;
  const card = inTree ? `<h2>이 이름을 동갑 카드에 담기</h2>${cardFig(root, it, mates.length + 1, { line: `<span class="n">${it.y}</span>년생에게 보내는 카드예요. 휴대폰에서는 공유 창이 열리고, 컴퓨터에서는 그림으로 저장돼요.` })}` : '';
  const inner = `${card}<h2>${mates.length ? `같은 ${inTree ? '나이테에 선 동갑' : '고갱이에 선 이름'} <span class="n">${N(mates.length)}</span>개` : `같은 나이테에 선 이름은 없어요`}</h2>${mates.length ? rows(root, shown, { year: inTree ? 'none' : 'text' }) : ''}${mates.length > shown.length ? `<p class="small" style="margin-top:1.1em">AI 추천 순위가 앞선 ${countWord(shown.length)} 이름만 ${inTree ? '가나다순으로' : '오래된 순으로'} 적었어요. 나머지 <span class="n">${N(mates.length - shown.length)}</span>개는 ${where}에 있어요.</p>` : ''}`;
  const { title, desc } = PAGE_KINDS.name({ id: it.id, n: it.n, born: it.c ? whenText(it) : `${yearText(it.y)}생, ${g.ko}년 ${g.animal}띠`, when: whenText(it), cat: it.cat, r: it.r, mates, onRing: inTree, tail: DESC_TAIL });
  const same = [it.qid ? `https://www.wikidata.org/wiki/${it.qid}` : null, grName(it)].filter(Boolean);
  const ld = ldOf(crumbs([['동갑내기', ''], inTree ? [`${it.y}년`, `y/${it.y}/`] : ['고갱이', 'pith/'], [it.n, `n/${it.id}/`]]), { '@type': 'Thing', name: it.n, description: `${whenText(it)}. 이번 주 AI 추천 ${it.cat} ${it.r}위.`, ...(abs(`n/${it.id}/`) ? { url: abs(`n/${it.id}/`) } : {}), sameAs: same });
  const body = `<main data-page="${esc(it.n)}">\n${h1(`${it.n}: ${whenText(it)}`)}${slice(hero.ctx.toString(), hero.h, `${it.n}: ${whenText(it)}`, 'name', pal.bg)}${doc(inner, { id: 'mates', style: 'padding-top:.2em' })}\n</main>\n${footer(root, inTree ? { rings: ringLinks(root, it.y) } : { rings: [[`${model.Y0}년 나이테로`, null, `${root}y/${model.Y0}/`]] })}`;
  write(`n/${it.id}/index.html`, page({ root, pathname: `n/${it.id}/`, title, desc, bg: pal.bg, fg: pal.fg, body, og: inTree ? `y/${it.y}/og.png` : 'og.png', css: ['rows', 'acts'], ld }));
}
function pithPage() {
  const root = '../', hero = Nm.drawPith(mk, { ...urls(root), list: '#list' });
  // the pith holds twenty-five centuries: its names stand in eras, oldest first
  const ERAS = [[-Infinity, 0, '기원전'], [1, 999, '1년부터 999년'], [1000, 1499, '1000년부터 1499년'], ...Array.from({ length: Math.max(0, Math.ceil((model.Y0 - 1500) / 100)) }, (_, i) => [1500 + 100 * i, Math.min(1599 + 100 * i, model.Y0 - 1), `${1500 + 100 * i}년대`])];
  const groups = ERAS.map(([lo, hi, words]) => { const ns = model.old.filter((x) => x.y >= lo && x.y <= hi); return ns.length ? `<section class="yg" style="--yb:${BONE};--yf:${INK}"><h3 class="yh"><span>${words}</span><span class="c">이름 <span class="n">${N(ns.length)}</span>개</span></h3>${rows(root, ns, { year: 'text' })}</section>` : ''; }).join('');
  const inner = `<h2>고갱이에 선 이름 <span class="n">${N(model.old.length)}</span>개, 오래된 이름부터</h2>`;
  const title = `고갱이: ${model.Y0 - 1}년과 그 전에 태어난 이름 | 동갑내기`, desc = `${model.Y0}년보다 먼저 태어나 이번 주에도 AI가 추천하는 이름 ${N(model.old.length)}개: ${model.old.slice(0, 4).map((x) => x.n).join(', ')} 외. ${DESC_TAIL}`;
  const body = `<main data-page="고갱이">\n${h1(`고갱이: ${model.Y0 - 1}년과 그 전에 태어나 AI가 아직 추천하는 이름 ${N(model.old.length)}개`)}${slice(hero.ctx.toString(), hero.h, `고갱이: ${model.Y0 - 1}년과 그 전에 태어난 이름`, 'pith', INK)}${doc(inner + groups, { id: 'list', style: 'padding-top:.2em' })}\n</main>\n${footer(root, { cur: 'pith', rings: [[`${model.Y0}년 나이테로`, null, `${root}y/${model.Y0}/`]], index: true })}`;
  write('pith/index.html', page({ root, pathname: 'pith/', title, desc, bg: INK, fg: BONE, body, og: 'og.png', css: ['rows', 'kinds', 'yx'], ld: ldOf(crumbs([['동갑내기', ''], ['고갱이', 'pith/']]), { '@type': 'CollectionPage', name: title, description: desc, inLanguage: 'ko', ...(SITE ? { url: abs('pith/'), isPartOf: { '@id': SITE + '#site' } } : {}) }) }));
}
function aboutPage() {
  const root = '../', hero = Nm.drawAbout(mk, { ...urls(root), text: '#text' }), g0 = gz(Y1);
  const wd = model.names.filter((x) => x.qid && !x.srcUrl).length, box = model.names.filter((x) => x.qid && x.srcUrl).length, opened = model.names.filter((x) => x.srcUrl && !x.qid), wiki = opened.filter((x) => /(^|\.)wikipedia\.org$/.test((() => { try { return new URL(x.srcUrl).hostname; } catch { return ''; } })())).length;
  const title = '만든 방법: 무엇을 어떻게 세웠나 | 동갑내기';
  const vals = {
    week: WEEK, total: N(model.total), read: N(model.total + UNDATED), cats: N(S.categories_read ?? 0), kinds: model.kinds.length, undated: N(UNDATED), y0: model.Y0, y1: Y1, pith: N(model.old.length),
    since: SINCE ? `이번 주는 ${PREV_WEEK}와 견주었어요. 새로 선 이름이 <span class="n">${N(SINCE.new)}</span>개, 빠진 이름이 <span class="n">${N(SINCE.left)}</span>개예요.` : `${WM}월 ${WD}일 주가 이 나무의 첫 측정이라 아직 견줄 지난주가 없어요.`,
    nWd: N(wd), nBox: N(box), nPage: N(opened.length), nPageWiki: N(wiki), circa: N(model.names.filter((x) => x.c).length),
    issue: REPO ? ` 틀린 해를 보시면 <a class="x" href="${esc(REPO)}/issues" target="_blank" rel="noopener">GitHub 이슈</a>로 알려 주세요. 근거를 확인해 고칠게요.` : ' 틀린 해를 보시면 이름 옆 근거 링크에서 원문을 확인해 주세요.',
    repo: REPO ? `<p>코드와 자료는 <a class="x" href="${esc(REPO)}" target="_blank" rel="noopener">GitHub 저장소</a>에 있어요.</p>` : '',
    ...(() => {      // the pages of this site, as they were written: how many of each kind, and one of each with its title and link picture
      const P = (at) => PAGES.find((x) => x.pathname === at), kind0 = model.kinds[0], nm = (FOUND.withPerson && FOUND.pairOf(FOUND.withPerson)[0]) || model.names[0];
      const exY = model.namesOf[1998] ? 1998 : Y1, emptyY = Array.from({ length: Y1 - model.Y0 + 1 }, (_, i) => model.Y0 + i).find((y) => !L.cnt(y));
      const row = (at, words, n) => { const x = P(at); return x ? `<li><a href="${root}${at}">${esc(words)}</a>${n ? ` <span class="n">${N(n)}</span>쪽` : ''}<span class="tt">${esc(x.title)}</span></li>` : ''; };
      const pic = (at, alt) => { const x = P(at); return x && x.og && !has('no-images') ? `<figure><img src="${root}${x.og}" width="1200" height="630" loading="lazy" decoding="async" alt="${esc(alt)}"><figcaption>${esc(alt)}</figcaption></figure>` : ''; };
      return {
        pages: N(PAGES.filter((x) => !x.noindex).length + 1), titles: N(new Set([...PAGES.filter((x) => !x.noindex).map((x) => x.title), title]).size), pics: N(new Set([...PAGES.filter((x) => x.og).map((x) => x.og), 'og.png']).size),      // this page is written after the count: its own title and picture are counted in
        pgList: [row('', '첫 화면 /', 0), row(`y/${exY}/`, `해마다 /y/${exY}/`, Y1 - model.Y0 + 1), row(`k/${kind0.key}/`, `갈래마다 /k/${kind0.key}/`, model.kinds.length), row(`n/${nm.id}/`, `이름마다 /n/${nm.id}/`, model.names.length), row('found/', '발견 /found/', 0), row('find/', '이름 찾기 /find/', 0), row('pith/', '고갱이 /pith/', 0)].join(''),
        pgPics: [pic('', '첫 화면의 공유 그림'), pic(`y/${exY}/`, `${exY}년 나이테의 공유 그림`), pic(`k/${kind0.key}/`, `${kind0.k} 갈래의 공유 그림`), pic('found/', '발견 쪽의 공유 그림')].join(''),
        emptyRing: emptyY ? `<a id="er" href="${root}y/${emptyY}/"><span class="n">${emptyY}</span>년 나이테</a>처럼 이름이 없는 나이테는 "이 나이테에는 이름이 없어요"라고 적고, 이름이 선 가까운 나이테를 권해요.` : '이름이 없는 나이테가 생기면 "이 나이테에는 이름이 없어요"라고 적고, 이름이 선 가까운 나이테를 권해요.',
        sitemap: SITE ? ` 모든 주소는 <a href="${root}sitemap.xml">sitemap.xml</a>에 있어요.` : '',
      };
    })(),
  };
  const src = fs.readFileSync(path.join(ROOT, 'src/pages/about.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => vals[k] ?? '');
  const desc = '동갑내기가 GenRank의 주간 AI 추천 데이터에 Wikidata, 위키백과, 공개 자료에서 읽은 태어난 해를 어떻게 맞추고, 나이테의 두께와 색을 어떻게 정했는지, 어디까지 확인했는지 적었어요.';
  const body = `<main data-page="만든 방법">\n${h1('만든 방법: 동갑내기는 무엇을 어떻게 세웠나')}${slice(hero.ctx.toString(), hero.h, '만든 방법: 나이테 한 테가 말하는 것', 'about', g0.pal.bg)}${band(BONE, INK, doc(src, { id: 'text' }))}\n</main>\n${footer(root, { cur: 'about', index: true })}`;
  write('about/index.html', page({ root, pathname: 'about/', title, desc, bg: g0.pal.bg, fg: g0.pal.fg, body, og: 'og.png', css: ['yx', 'about'], ld: ldOf(crumbs([['동갑내기', ''], ['만든 방법', 'about/']]), { '@type': 'AboutPage', name: title, description: desc, inLanguage: 'ko', isBasedOn: SRC, ...(SITE ? { url: abs('about/'), isPartOf: { '@id': SITE + '#site' } } : {}) }) }));
}
// 이름 찾기: one field over every name on the tree, the year index, the ten kinds. The names come in one small file, fetched when the field is first touched.
function findPage() {
  const root = '../', g0 = gz(Y1), kinds = model.kinds.map((k) => k.k);
  const slug = (n) => n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');      // most addresses are the name itself, written this way: those are left out of the file (src/client/app.js has the same line)
  const catName = {}, catKeyOf = {}; for (const x of model.names) { const c = x.catKey || x.cat; catName[c] = x.cat; if (x.catKey) catKeyOf[c] = x.catKey; }
  const cats = Object.keys(catName).sort();
  const ix = model.names.slice().sort((p, q) => p.r - q.r || byGanada(p, q)).map((x) => { const n = x.n.replace(/[\t\n]/g, ' '); return [n, slug(n) === x.id ? '' : x.id, x.y, kinds.indexOf(x.k), x.slug && x.slug !== x.id ? x.slug : '', cats.indexOf(x.catKey || x.cat), x.r].join('\t'); }).join('\n');      // the fifth: its GenRank address, where that is not the name's address here; then its GenRank category (a number into the list below) and its rank there
  write('find/names.js', `self.DG_IX&&DG_IX(${JSON.stringify(ix)},${JSON.stringify(cats.map((c) => [catName[c], catKeyOf[c] || '']))});\n`);
  const eg = (model.names.filter((x) => x.r === 1 && /^[가-힣 ]+$/.test(x.n) && x.n.length <= 6).sort((p, q) => (p.k === '영화' ? 0 : 1) - (q.k === '영화' ? 0 : 1) || byGanada(p, q))[0] || model.names[0]).n;
  // what the script says while someone types: kept in the page so the words are set in the page's own letters
  const say = { none: '찾는 이름이 나무에 없어요. 태어난 해를 찾지 못했거나 이번 주에 추천되지 않은 이름이에요.', some: '개를 찾았어요.', more: '개를 찾았어요. 앞선 서른 개만 적었어요.', wait: '이름을 불러오는 중이에요.', slow: '이름이 느리게 오고 있어요. 조금만 기다려 주세요.', fail: '이름을 불러오지 못했어요.', again: '다시 불러오기', ring: '년 나이테 열기', pith: '고갱이 열기', born: '년', bce: '기원전 ', rec: 'AI 추천 ', rank: '위', cat: 'GenRank에서 {c} 분야 순위 보기', name: 'GenRank에서 {n} 보기' };
  for (const v of Object.values(say)) use('ps', v); for (const k of kinds) use('ps', k); for (const c of cats) use('ps', catName[c]); use('pk', `예: ${eg}${say.again}`);
  const inner = `<div class="bar"><a href="${root}">${MARK}<b><span class="hj">同甲</span> 동갑내기</b></a><span>출처: GenRank.com · ${WM}월 ${WD}일 주</span></div>
<h1>이름 찾기</h1><p class="lead">이번 주에 AI가 추천한 영화, 책, 사람, 앱 가운데 태어난 해를 찾은 이름 <span class="n">${N(model.total)}</span>개가 나무에 서 있어요. 이름을 넣으면 그 이름이 선 나이테를 찾아 줘요.</p>
<form id="fq" role="search" action="./" data-ix="names.js" data-src="${SRC}" data-kinds="${esc(kinds.join('|'))}" data-say="${esc(JSON.stringify(say))}" data-y0="${model.Y0}" data-y1="${Y1}"><label for="fi">이름 또는 태어난 해</label><input id="fi" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="예: ${esc(eg)}"><output id="fs" for="fi" aria-live="polite"></output></form>
<p class="st" id="fl" role="status" aria-live="polite" hidden></p>
<ol class="rows" id="fr"></ol>
<noscript><p>이름 찾기는 스크립트가 켜져 있어야 해요. 아래에서 해나 갈래를 골라 주세요.</p></noscript>
<h2>해로 찾기</h2>${yearIndex(root, null)}
<h2>갈래로 찾기</h2>${kindsNav(root, null)}`;
  const title = `이름 찾기: AI가 추천한 이름 ${N(model.total)}개 | 동갑내기`, desc = `이번 주에 AI가 추천한 영화, 책, 사람, 앱 가운데 태어난 해를 찾은 이름 ${N(model.total)}개에서 이름이나 해로 나이테를 찾아요. ${DESC_TAIL}`;
  const body = `<main data-page="이름 찾기">\n${doc(inner, { cls: 'find', style: 'padding-top:1.25em' })}\n</main>\n${footer(root, { cur: 'find' })}`;
  write('find/index.html', page({ root, pathname: 'find/', title, desc, bg: g0.pal.bg, fg: g0.pal.fg, body, og: 'og.png', css: ['rows', 'kinds', 'yx', 'find'], ld: ldOf(crumbs([['동갑내기', ''], ['이름 찾기', 'find/']])) }));
}
function notFound() {
  const root = SITE || '/', hero = Nm.drawLost(mk, urls(root));
  write('404.html', page({ root, pathname: '404.html', title: '아직 자라지 않은 나이테 | 동갑내기', desc: `찾으시는 페이지가 없어요. 동갑내기의 나이테는 ${model.Y0}년부터 ${Y1}년까지 있어요.`, bg: BONE, fg: INK, noindex: true, css: ['yx'], body: `<main data-page="아직 자라지 않은 나이테">\n${h1('아직 자라지 않은 나이테예요. 찾으시는 페이지가 없어요.')}${slice(hero.ctx.toString(), hero.h, '아직 자라지 않은 나이테: 찾으시는 페이지가 없어요', 'lost', BONE)}</main>\n${footer(root, { index: true })}` }));
}

// a calendar file: each name of the ring that has a full birth date comes back once a year
function ics(year, list) {
  // lines of at most 75 octets, as the format asks: Korean letters take three each
  const fold = (l) => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = Buffer.byteLength(ch); if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); };
  const escT = (t) => String(t).replace(/[\\;,]/g, (c) => '\\' + c);
  const ev = list.map((it) => ['BEGIN:VEVENT', `UID:${it.id}-${year}@donggap`, `DTSTAMP:${model.week.start.replace(/-/g, '')}T000000Z`, `DTSTART;VALUE=DATE:${Y1}${it.d.replace('-', '')}`, 'RRULE:FREQ=YEARLY', fold(`SUMMARY:${escT(`${it.n}의 생일 (${year}년생 동갑)`)}`), fold(`DESCRIPTION:${escT(`${it.n}: ${year}년 ${+it.d.slice(0, 2)}월 ${+it.d.slice(3)}일 ${it.b}. AI 추천 ${it.cat} ${it.r}위(${WEEK}). 출처: GenRank.com. 동갑내기${SITE ? ' ' + SITE + 'y/' + year + '/' : ''}`)}`), 'TRANSP:TRANSPARENT', 'END:VEVENT'].join('\r\n')).join('\r\n');
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//donggap//KO\r\nCALSCALE:GREGORIAN\r\n${fold(`X-WR-CALNAME:${year}년생 동갑내기 생일 ${list.length}개`)}\r\n${ev}\r\nEND:VCALENDAR\r\n`;
}

// ---------- images
function png(w, h, scale, draw) { const cv = createCanvas(w, h), ctx = cv.getContext('2d'); ctx.scale(scale, scale); draw(ctx); return cv.toBuffer('image/png'); }
// A link picture is 1200 by 630: a window onto a slice, the column in the middle and the rings running off both sides, as a wide screen shows it.
// The window starts just above the brand row and is as tall as `want` units, moved and resized a little so that its edges cut through no line of words.
function windowOn(svg, want, lead = 20, until = null, plain = false) {
  const spans = [];      // every line of words: where it starts and ends, top to bottom (and every small mark set by a transform: an arrow beside a line)
  for (const m of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    let lo = Infinity, hi = -Infinity, fs = 0; const words = m[2].replace(/<[^>]+>/g, '');
    const take = (a) => { const y = attr(a, 'y'), f = +(attr(a, 'font-size') || 0); if (y == null || !f) return; fs = Math.max(fs, f); for (const v of listOf(y)) { lo = Math.min(lo, v - f * 0.95); hi = Math.max(hi, v + f * 0.28); } };
    take(m[1]); for (const t of m[2].matchAll(/<tspan\b([^>]*)>/g)) take(t[1]);
    if (hi > lo) spans.push({ lo, hi, fs, words, brand: /同甲/.test(words) });
  }
  for (const m of svg.matchAll(/<path d="([ML\d\s.-]+)"[^>]*? transform="matrix\(([^)]+)\)"[^>]*\/>/g)) {
    const [a, b, c, d, e, f] = m[2].split(/[\s,]+/).map(Number), pts = [...m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)], ys = pts.map((q) => b * +q[1] + d * +q[2] + f), xs = pts.map((q) => a * +q[1] + c * +q[2] + e);
    if (ys.length) spans.push({ lo: Math.min(...ys) - 2, hi: Math.max(...ys) + 2, x0: Math.min(...xs) - 2, x1: Math.max(...xs) + 2, fs: 0, words: '', down: (m[1].match(/M/g) || []).length === 2 });      // down: an arrow with a stem (two strokes), the page's "read on below"
  }
  // an edge may not run through a line of words: it keeps clear of the words inside the picture (pin) and of the words left outside (pout), less where lines stand close
  const b = spans.find((s) => s.brand), ok = (y, top, pin, pout) => spans.every((s) => (s.hi <= y ? y - s.hi >= (top ? pout : pin) : s.lo >= y ? s.lo - y >= (top ? pin : pout) : false));
  const edge = (target, up, down, top, steps = [[5, 1], [3, 1], [1.5, 0.5]]) => { for (const [pin, pout] of steps) for (let d = 0; d <= Math.max(up, down); d += 0.5) for (const y of [target + d, target - d]) if (y >= 0 && y - target <= down && target - y <= up && ok(y, top, pin, pout)) return y; cutLines++; return target; };
  const top = edge(Math.max(0, (b ? b.lo : 60) - lead), 14, 14, true);
  // until: the picture ends under the line that says this (a year's picture ends under "AI가 아직 추천하는 이름 41개"), with air below it
  const last = until ? spans.filter((s) => s.fs >= 15 && s.lo > top && until.test(s.words)).sort((p, q) => q.hi - p.hi)[0] : null;
  // a picture has nothing below it, so the arrow that says "read on below" beside or under that line is left out of it (plain: unless it could not be taken out cleanly)
  const drop = last && !plain ? spans.filter((s) => s.down && s.lo >= last.lo - 2 && s.lo < last.hi + 24) : [];
  for (const s of drop) spans.splice(spans.indexOf(s), 1);
  // where curved lines stand so close that no level edge passes between them (thirteen rings near 1980), the picture takes in the next group of lines as well
  const bottom = last ? edge(last.hi + 20, 12, 16, false, [[12, 2], [12, 1], [9, 2], [9, 1], [6, 1], [3, 1], [1.5, 0.5]]) : edge(top + want, 44, 110, false);
  return { top, h: bottom - top, drop };
}
let cutLines = 0;      // link pictures whose edge had to run through a line after all
let keptArrows = 0;      // link pictures that kept their arrow: the ground round it was not one flat colour
function linkPicture(svg, want, bg, draw, lead, until) {
  const paint = (win) => {
    const z = 630 / win.h, dx = (1200 - W * z) / 2; let clean = true;
    const buf = png(1200, 630, 1, (ctx) => {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 1200, 630); ctx.save(); ctx.translate(dx, -win.top * z); ctx.scale(z, z); draw(ctx); ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const d of win.drop) {      // the arrow is painted over with the colour it stands on, if a rim of three pixels round its box is that one colour and nothing else
        const X0 = Math.max(0, Math.floor(d.x0 * z + dx)), Y0 = Math.max(0, Math.floor((d.lo - win.top) * z)), X1 = Math.min(1200, Math.ceil(d.x1 * z + dx)), Yb = Math.min(630, Math.ceil((d.hi - win.top) * z));
        if (X1 <= X0 || Yb <= Y0) continue;      // it fell outside the picture anyway
        const RX0 = Math.max(0, X0 - 3), RY0 = Math.max(0, Y0 - 3), RX1 = Math.min(1200, X1 + 3), RY1 = Math.min(630, Yb + 3), w = RX1 - RX0, px = ctx.getImageData(RX0, RY0, w, RY1 - RY0).data;
        let c = null, flat = true;
        for (let y = RY0; y < RY1 && flat; y++) for (let x = RX0; x < RX1; x++) {
          if (x >= X0 && x < X1 && y >= Y0 && y < Yb) continue;
          const i = ((y - RY0) * w + (x - RX0)) * 4; if (!c) c = [px[i], px[i + 1], px[i + 2]];
          else if (Math.abs(px[i] - c[0]) > 2 || Math.abs(px[i + 1] - c[1]) > 2 || Math.abs(px[i + 2] - c[2]) > 2) { flat = false; break; }
        }
        if (!flat || !c) { clean = false; break; }
        ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(X0, Y0, X1 - X0, Yb - Y0);
      }
    });
    return clean ? buf : null;
  };
  const made = paint(windowOn(svg, want, lead, until)); if (made) return made;
  keptArrows++; return paint(windowOn(svg, want, lead, until, true));
}
function images() {
  // the first page's link picture: one line about two people, large and straight (it is read at a few hundred pixels wide in a list), beside the night tree
  // with the example family on it, the years between them softly in their colours
  write('og.png', png(1200, 630, 1, (ctx) => {
    const V = WE_WIDE, k = 700 / V.H, ex = WE_EX.map(([who, y]) => ({ who, y })), ys = ex.map((p) => p.y);
    ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, 1200, 630);
    ctx.save(); ctx.translate(930 - V.cx * k, 315 - V.cy * k); ctx.scale(k, k);
    drawWe(ctx, { ...V, Y0: WE_DATA.Y0, Y1: WE_DATA.Y1, by: WE_DATA.by, people: ex.map(({ who, y }) => ({ who, y, w: 1, names: (WE_DATA.top[y] || []).slice(0, 2).map((t) => t[0]) })), colour: 0, armOn: 1, armYear: ys[ys.length - 1], sheen: 3, spans: [[Math.min(...ys), Math.max(...ys)]] });
    ctx.restore();
    ctx.fillStyle = BONE; ctx.textBaseline = 'alphabetic';
    ctx.font = '34px "Pretendard 900"'; ctx.fillText('동갑내기', 64, 88); const bw = ctx.measureText('동갑내기').width; ctx.font = '36px "Noto Serif KR 900"'; ctx.fillText('同甲', 64 + bw + 12, 89);
    ctx.font = '84px "Pretendard 900"'; OG_LINES.forEach((t, i) => ctx.fillText(t, 60, 204 + i * 96));
    ctx.font = '27px "Pretendard 600"'; ctx.globalAlpha = 0.92; ctx.fillText('식구가 링크로 이어 심는 나이테', 64, 548);
    ctx.font = '21px "Pretendard 600"'; ctx.globalAlpha = 0.7; ctx.fillText(`출처: GenRank.com · ${WEEK}`, 64, 590); ctx.globalAlpha = 1;
  }));
  // found/: the count that only this tree shows, with the names behind it
  write('found/og.png', png(1200, 630, 1, (ctx) => {
    const g0 = gz(Y1), F = FOUND, big = teenOn ? F.teens.length : Y1 - F.halfY, of = F.teens.filter((x) => x.cat === F.teenCat);
    ctx.fillStyle = g0.pal.bg; ctx.fillRect(0, 0, 1200, 630); ctx.fillStyle = g0.pal.fg; ctx.textBaseline = 'alphabetic';
    ctx.font = '34px "Pretendard 900"'; ctx.fillText('동갑내기', 64, 96); const bw = ctx.measureText('동갑내기').width; ctx.font = '36px "Noto Serif KR 900"'; ctx.fillText('同甲', 64 + bw + 12, 97);
    ctx.font = '46px "Pretendard 900"'; ctx.fillText(teenOn ? `AI가 추천한 사람 ${N(F.people.length)}명 가운데` : 'AI가 추천하는 이름 절반보다', 64, 200);
    ctx.font = '118px "Pretendard 900"'; const lead = teenOn ? '십 대는' : '어른은', lw = ctx.measureText(lead).width; ctx.fillText(lead, 58, 388);
    ctx.font = '250px "Sofia Sans Extra Condensed 900"'; ctx.fillText(String(big), 58 + lw + 24, 392); const nw = ctx.measureText(String(big)).width; ctx.font = '118px "Pretendard 900"'; ctx.fillText(teenOn ? '명' : '살부터', 58 + lw + 32 + nw, 388);
    if (teenOn) { ctx.font = '50px "Pretendard 900"'; ctx.fillText(`그중 ${numCount(F.teenTop)} 명이 ${teenWho}`, 64, 486);
      const G = FIELD(22), u = 14.6, X = 1200 - 64 - G.cols * u, Y = (630 - G.rowsN * u) / 2 + 4; 
      for (let k = 0; k < F.people.length; k++) { const old = k < F.old100.length; ctx.globalAlpha = old ? 0.92 : 0.42; ctx.beginPath(); ctx.arc(X + (k % G.cols + 0.5) * u, Y + (Math.floor(k / G.cols) + 0.5) * u, old ? 4.2 : 3.1, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      for (const t of G.teens) { ctx.beginPath(); ctx.arc(X + (t.at[0] + 0.5) * u, Y + (t.at[1] + 0.5) * u, 7.2, 0, 7); ctx.fillStyle = t.main ? BONE : g0.pal.fg; ctx.fill(); } ctx.fillStyle = g0.pal.fg; }
    ctx.font = '22px "Pretendard 600"'; ctx.globalAlpha = 0.8; ctx.fillText(`${teenOn ? of.map((x) => x.n).join(' · ') + ' · ' : ''}출처: GenRank.com · ${WEEK}`, 64, 580); ctx.globalAlpha = 1;
  }));
  for (const kind of model.kinds) { const a = new SvgCtx(mc); Kind.drawKind(a, kind, {}); write(`k/${kind.key}/og.png`, linkPicture(a.toString(), 400, gz(Y1).pal.bg, (ctx) => Kind.drawKind(ctx, kind, {}), 16)); }
  for (let y = model.Y0; y <= Y1; y++) {
    const a = new SvgCtx(mc); Yr.drawHero(a, y, {});
    write(`y/${y}/og.png`, linkPicture(a.toString(), 440, gz(y).pal.bg, (ctx) => Yr.drawHero(ctx, y, {}), 14, /추천하는 이름|이름이 없어요/));      // from under the neighbour's label to under the line that says how many names AI still recommends
    write(`y/${y}/card.png`, png(CW * 3, CH * 3, 3, (ctx) => Card.drawCard(ctx, y, { site: SITE ? SITE.replace(/^https?:\/\//, '').replace(/\/$/, '') + `/y/${y}` : null })));
  }
  // 묻는 카드와 답하는 카드: the picture a tree's link arrives with. One per ring (the sender's year) and one per gap between two rings.
  { const by = WE_DATA.by, brand = { brand: WE_BRAND[0], hj: WE_BRAND[1] };
    for (let y = model.Y0; y <= Y1; y++) write(`to/${y}/og.png`, png(CARD_W, CARD_H, 1, (ctx) => drawAsk(ctx, { ...brand, y, Y0: model.Y0, Y1, by, names: (WE_DATA.top[y] || []).slice(0, 2).map((t) => t[0]), who: WE_SAY.me, seat: WE_SAY.cardSeat, lines: [WE_SAY.cardAskL1, WE_SAY.cardAskL2], src: WE_DATA.week })));
    for (let g = 0; g <= Y1 - model.Y0; g++) write(`tie/og/${g}.png`, png(CARD_W, CARD_H, 1, (ctx) => drawTie(ctx, { ...brand, gap: g, big: gapWords(g, WE_SAY.same), lines: [g ? WE_SAY.cardTieL1 : WE_SAY.cardTieL0, g > 1 ? WE_SAY.cardTieL2.replace('{n}', g - 1) : ''] }))); }
  // the mark for a phone's home screen: the five rings on bone
  write('apple-touch-icon.png', png(180, 180, 1, (ctx) => { ctx.fillStyle = BONE; ctx.fillRect(0, 0, 180, 180); for (const [r, c] of [[72, PAL[1].bg], [58, PAL[0].bg], [45, PAL[2].bg], [31, PAL[3].bg], [16, PAL[4].bg]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(90, 90, r, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = PAL[4].bg; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(90, 90, 31, 0, Math.PI * 2); ctx.stroke(); }));
  if (cutLines) console.log(`link pictures with an edge through a line of words: ${cutLines}`);
  if (keptArrows) console.log(`link pictures that kept their arrow: ${keptArrows}`);
  // flat colours keep well in a 256-colour picture: the cards and link pictures come out a third as heavy. Left as they are where Pillow is not installed.
  try {
    const out = execFileSync('python3', ['-c', `
import sys, os
from PIL import Image
n = 0
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGB'); a = os.path.getsize(p)
    im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(p + '.q', format='PNG', optimize=True)
    if os.path.getsize(p + '.q') < a: os.replace(p + '.q', p); n += 1
    else: os.remove(p + '.q')
print(n)
`, ...files.filter((f) => /(?:^|\/)(?:og|card)\.png$|^tie\/og\/\d+\.png$/.test(f)).map((f) => path.join(OUT, f))], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 20 }).trim();
    console.log(`pictures made lighter: ${out}`);
  } catch { console.log('pictures left at full weight (Pillow is not installed)'); }
}

// ---------- 링크가 도착하는 쪽: the small page a tree's short link opens. A chat reads this page's title, line and picture and shows them over the link:
// to/1998/eomma/ says "엄마 자리가 비어 있어요" over the picture of the 1998 ring; tie/eomma/24/ says "엄마와 나, 스물네 해" on the way back.
// The page itself hands the visitor on to the first page with the tree in the address. The words come from askCard and tieCard, as the first page's own card does.
const LINK_PAGES = { ask: 0, tie: 0 };
function linkPages() {
  const stub = (rel, { title, desc, og, hash, name }) => {      // name: the page's own <title>, where the title a chat shows would stand on more than one page
    const up = '../'.repeat(rel.split('/').filter(Boolean).length), img = SITE ? SITE + og : up + og, to = up + (hash || '');
    write(`${rel}index.html`, `<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${esc(name || title)} | 동갑내기</title>\n<meta name="description" content="${esc(desc)}">\n<meta name="robots" content="noindex">\n${SITE ? `<link rel="canonical" href="${esc(SITE + rel)}">\n<meta property="og:url" content="${esc(SITE + rel)}">\n` : ''}<meta property="og:type" content="website">\n<meta property="og:site_name" content="동갑내기">\n<meta property="og:locale" content="ko_KR">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(desc)}">\n<meta property="og:image" content="${esc(img)}">\n<meta property="og:image:width" content="${CARD_W}">\n<meta property="og:image:height" content="${CARD_H}">\n<meta property="og:image:alt" content="${esc(title)}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="theme-color" content="${NIGHT}">\n<style>html{background:${NIGHT};color:${BONE};font:16px/1.6 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}body{margin:0;padding:2.2em 1.25em}h1{font-size:1.5em;line-height:1.3;margin:0 0 .4em}p{margin:0 0 1em}a{color:inherit}</style>\n<script>location.replace(${JSON.stringify(to)}.replace(/#.*$/,"")+(location.hash||${JSON.stringify(hash || '')}))</script>\n</head>\n<body>\n<h1>${esc(title)}</h1>\n<p>${esc(desc)}</p>\n<p><a href="${esc(to)}">나무 열기</a></p>\n<p>출처: GenRank.com</p>\n</body>\n</html>\n`);
  };
  const roles = Object.keys(ROLE_KEYS), me = WE_SAY.me, span = Y1 - model.Y0, MID = model.Y0 + span;
  for (let y = model.Y0; y <= Y1; y++) for (const seat of [null, ...roles]) {
    const A = askCard(seat || ' ', y, WE_SAY);      // a place whose role has no key: 한 자리가 비어 있어요
    stub(A.path, { title: A.title, name: WE_SAY.cardAskT.replace('{t}', A.title).replace('{y}', y), desc: A.desc, og: `to/${y}/og.png`, hash: `#we=_${ROLE_KEYS[me]}.${y}${seat ? `&to=_${ROLE_KEYS[seat]}` : ''}` }); LINK_PAGES.ask++;
  }
  const tie = (other, hub) => { const A = tieCard(other, hub, WE_SAY); stub(A.path, { title: A.title, desc: A.desc, og: `tie/og/${A.gap}.png`, hash: '' }); LINK_PAGES.tie++; };
  for (const r of roles) if (r !== me) for (let d = -span; d <= span; d++) tie({ who: r, y: d >= 0 ? MID - d : model.Y0 - d }, { who: me, y: d >= 0 ? MID : model.Y0 });      // d: how many rings the other one lies inside 나's (m30: outside)
  for (let g = 0; g <= span; g++) tie({ who: ' ', y: MID - g }, { who: ' ', y: MID });      // roles without a key: 두 나이테, 스물네 해
}

// Drawing code for the browser: the files the build itself draws with, joined into one plain script that a page asks for with a script tag.
// Each file keeps its own names (it is wrapped), and hands on only what another file imports from it.
// what: a line for the script's head; mods: files under src/core, in the order they depend on each other; swap: [mark, value] put in place of the mark.
function bundle(what, mods, swap) {
  const id = (f) => '__' + path.basename(f, '.js').replace(/\W/g, '_'), asked = {};
  const depOf = (from) => mods.find((m) => path.basename(m) === path.basename(from));
  const parts = mods.map((f) => {
    let body = fs.readFileSync(path.join(ROOT, 'src/core', f), 'utf8');
    if (/^import (?!\{[^}]+\} from '[^']+';\s*$)/m.test(body) || /^export (?!const |function )/m.test(body)) throw new Error(`bundle: ${f} imports or exports in a form this joiner does not read`);
    body = body.replace(/^import \{([^}]+)\} from '([^']+)';\s*$/gm, (_, list, from) => { const dep = depOf(from); if (!dep) throw new Error(`bundle: ${f} imports ${from}, which is not part of it`); const names = list.split(',').map((x) => x.trim()).filter(Boolean); (asked[dep] = asked[dep] || new Set()); for (const n of names) asked[dep].add(n); return `const { ${names.join(', ')} } = ${id(dep)};`; }).replace(/^export (const|function) /gm, '$1 ');
    if (!body.includes(swap[0]) && f === mods[mods.length - 1]) throw new Error(`bundle: ${f} has no ${swap[0]}`);
    return [f, body];
  });
  const code = parts.map(([f, body]) => `const ${id(f)} = (() => {\n${body.replace(swap[0], () => swap[1])}\nreturn { ${[...(asked[f] || [])].join(', ')} };\n})();`).join('\n');
  const out = `// ${what} Joined by scripts/build.mjs from src/core/{${mods.join(', ')}}.\n(() => {\n'use strict';\n${code}\n})();\n`;
  new Function(out);      // it must at least be a script: a name declared twice or a stray import stops the build here
  return out;
}
const SITE_HOST = SITE ? SITE.replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
// the card (js/card.js): asked for when a card is first wanted
const cardBundle = () => bundle('The share card, drawn in the browser.', ['ganzhi.js', 'kit.js', 'screens/card.js', 'browser-card.js'], ['/*TREE*/null', JSON.stringify({ Y0: model.Y0, Y1, by: Array.from({ length: Y1 - model.Y0 + 1 }, (_, i) => L.cnt(model.Y0 + i)), week: model.week, site: SITE_HOST })]);
// 우리 나이테 (js/we.js): the first page's tree, with all it needs to answer without asking for another file
const weBundle = () => bundle('우리 나이테: the tree on the first page.', ['ganzhi.js', 'kit.js', 'we-draw.js', 'we-card.js', 'we-finds.js', 'we-app.js'], ['/*WE*/null', JSON.stringify(WE_DATA).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')]);

fs.rmSync(OUT, { recursive: true, force: true });
// static/: files that go to the site's root as they are (a search engine's verification file, for one)
{ const st = path.join(ROOT, 'static'); if (fs.existsSync(st)) { const walk = (d, rel) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.name.startsWith('.')) continue; if (f.isDirectory()) walk(path.join(d, f.name), rel + f.name + '/'); else write(rel + f.name, fs.readFileSync(path.join(d, f.name))); } }; walk(st, ''); } }
homePage();
for (let y = model.Y0; y <= Y1; y++) yearPage(y);
for (const kind of model.kinds) kindPage(kind);
for (const it of model.names) namePage(it);
pithPage(); findPage(); foundPage(); linkPages(); aboutPage(); notFound();
if (!has('no-images')) images();
for (const f of fs.readdirSync(path.join(ROOT, 'src/client'))) write(`js/${f}`, fs.readFileSync(path.join(ROOT, 'src/client', f)));
write('js/card.js', cardBundle());
write('js/we.js', weBundle());
daysFile();
for (let y = model.Y0; y <= Y1; y++) { const P = pickOf(y); write(`y/${y}/pick.js`, `self.DG_PICK&&DG_PICK(${JSON.stringify(P ? P.data : { year: y, k: 0, names: [] })});\n`); }      // what the first page asks for when it shows this ring
// the mark as an app's icon (the five rings on bone, with room round them for a round mask), and the manifest that lets a phone keep the site on its home screen
{ const mark = (size) => png(size, size, 1, (ctx) => { const k = size / 180 * 0.86, c = size / 2; ctx.fillStyle = BONE; ctx.fillRect(0, 0, size, size); for (const [r, col] of [[72, PAL[1].bg], [58, PAL[0].bg], [45, PAL[2].bg], [31, PAL[3].bg], [16, PAL[4].bg]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c, c, r * k, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = PAL[4].bg; ctx.lineWidth = 2.5 * k; ctx.beginPath(); ctx.arc(c, c, 31 * k, 0, Math.PI * 2); ctx.stroke(); });
  write('icon-192.png', mark(192)); write('icon-512.png', mark(512));
  write('manifest.webmanifest', JSON.stringify({ name: '동갑내기 同甲', short_name: '동갑내기', description: '식구가 링크로 이어 심는 나이테. AI가 추천한 이름 가운데 누가 우리와 동갑인지 봐요. 출처: GenRank.com', lang: 'ko', start_url: './', scope: './', display: 'standalone', background_color: NIGHT, theme_color: NIGHT, icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }) + '\n'); }
write('icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${RINGS}</svg>`);
write('robots.txt', `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}sitemap.xml\n` : ''}`);
if (SITE) write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.filter((f) => f.endsWith('index.html') && !/^(to|tie)\//.test(f)).map((f) => `<url><loc>${esc(SITE + encodeURI(f.replace(/index\.html$/, '')))}</loc><lastmod>${model.week.start}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('.nojekyll', '');
const usedPath = path.join(OUT, 'used-chars.json');
fs.writeFileSync(usedPath, JSON.stringify(Object.fromEntries(Object.entries(used).map(([k, v]) => [k, [...v].sort().join('')]))));
const rep = execFileSync('python3', [path.join(ROOT, 'scripts/fonts.py'), usedPath, path.join(OUT, 'fonts'), ...(has('ttf') ? ['--ttf'] : [])], { encoding: 'utf8' }).trim();
fs.rmSync(usedPath);
fs.rmSync(path.join(OUT, 'fonts/fonts.json'), { force: true });      // the subsetter's own report: not a file of the site
{       // a face no page set a letter in is not part of the site: its file goes, and so does the rule that names it
  const idle = FONT_FILES.filter(([, , , cls]) => !(used[cls] && used[cls].size) && !/^n/.test(cls));
  if (idle.length) {
    for (const [, , f] of idle) for (const ext of ['woff2', 'ttf']) fs.rmSync(path.join(OUT, `fonts/${f}.${ext}`), { force: true });
    const cut = idle.map(([fam, w, , cls]) => [new RegExp(`@font-face\\{font-family:"${fam}";font-weight:${w};[^}]*\\}`), `.${cls}{font-family:"${fam}",${/Serif/.test(fam) ? 'serif' : 'sans-serif'};font-weight:${w}}`]);
    for (const f of files) if (f.endsWith('.html')) {
      const at = path.join(OUT, f); const was = fs.readFileSync(at, 'utf8'); const end = was.indexOf('</style>'); if (end < 0) continue;
      let head = was.slice(0, end); for (const [rule, cls] of cut) head = head.replace(rule, '').replace(cls, '');
      if (head.length !== end) fs.writeFileSync(at, head + was.slice(end));
    }
  }
}
if (/MISSING/.test(rep)) console.log(rep.split('\n').filter((l) => /MISSING/.test(l)).join('\n'));
console.log(`built ${files.length} files into ${OUT}: ${model.total} names, ${Y1 - model.Y0 + 1} rings, week ${model.week.start}${SITE ? '' : ' (SITE_URL not set: no canonical links, no sitemap)'}`);
