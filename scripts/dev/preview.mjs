// Dev: the built site as one private page, for looking at it on a phone before anything is public.
// The home screen is in the page itself. Every other page of the build becomes a small file that preview-shell.js swaps in,
// so every year, kind, name and link can be opened the way it will open on the real site.
// usage: node scripts/dev/preview.mjs [dist] [preview]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { siteCss } from '../lib-site/css.mjs';
import { PAL, INK, BONE } from '../../src/core/ganzhi.js';
const [dist = 'dist', out = 'preview'] = process.argv.slice(2), HERE = path.dirname(new URL(import.meta.url).pathname);
const read = (p) => fs.readFileSync(path.join(dist, p), 'utf8');
const part = (html) => {
  const t = /<title>([^<]*)<\/title>/.exec(html)[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  const c = /html\{background:(#[0-9A-Fa-f]{6});color:(#[0-9A-Fa-f]{6})[^}]*\}<\/style>/.exec(html);
  // files a page's script asks for stand beside the preview's one document: the card's drawing code, the days, every ring's pick in one file
  const h = /<body>\n(.*)\n<script type="module"[^>]*><\/script>\n<\/body>/s.exec(html)[1].replace(/ data-js="[^"]*js\/card\.js"/g, ' data-js="card.js"').replace(' data-src="y/{y}/pick.js"', ' data-src="p/picks.js"').replace(' data-src="js/days.js"', ' data-src="days.js"');
  return { t, bg: c[1], fg: c[2], h };
};
fs.rmSync(out, { recursive: true, force: true });
for (const d of ['p', 'c', 'fonts']) fs.mkdirSync(path.join(out, d), { recursive: true });
const put = (rel, body) => fs.writeFileSync(path.join(out, rel), body);

const years = fs.readdirSync(path.join(dist, 'y')).map(Number).sort((a, b) => a - b), y0 = years[0], y1 = years[years.length - 1], names = fs.readdirSync(path.join(dist, 'n')).sort(), kinds = fs.readdirSync(path.join(dist, 'k'));
const PER = Math.max(24, Math.ceil(names.length / 150));      // name pages to a file: at most 150 files of about half a megabyte, since each name page now opens on a drawn slice
const homeHtml = read('index.html'), home = part(homeHtml);
const hand = (name, data) => put(`p/${name}.js`, `DG_P(${JSON.stringify(name)},${JSON.stringify(data).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')});\n`);
const cards = [];      // only a ring with names offers a card
for (let y = y0; y <= y1; y++) { const pg = part(read(`y/${y}/index.html`)); if (/ href="card\.png"/.test(pg.h) && fs.existsSync(path.join(dist, `y/${y}/card.png`))) cards.push(y); hand(`y${y}`, pg); }
for (const k of kinds) hand(`k-${k}`, part(read(`k/${k}/index.html`)));
for (let i = 0; i < names.length; i += PER) hand(`n-${i / PER}`, names.slice(i, i + PER).map((id) => part(read(`n/${id}/index.html`))));
hand('pith', part(read('pith/index.html')));
// 만든 방법 shows four link pictures: they come along beside the cards, under names of their own
{ const pg = part(read('about/index.html')); pg.h = pg.h.replace(/(<img src=")\.\.\/([^"]+\.png)"/g, (m, lead, rel) => { const to = `c/pic-${rel.replace(/\.png$/, '').replace(/[^a-z0-9]+/gi, '-')}.png`; if (!fs.existsSync(path.join(dist, rel))) return m; fs.copyFileSync(path.join(dist, rel), path.join(out, to)); return `${lead}${to}"`; }); hand('about', pg); }
hand('found', part(read('found/index.html')));
// 이름 찾기: its page, and the file of names its field asks for (beside the page files, where a script tag may load it)
{ const pg = part(read('find/index.html')); pg.h = pg.h.replace(' data-ix="names.js"', ' data-ix="p/find-names.js"'); hand('find', pg); fs.copyFileSync(path.join(dist, 'find/names.js'), path.join(out, 'p/find-names.js')); }

// the fonts and faces as the home page has them, then every part of the site's CSS: this one document shows every kind of page
const style = /<style>(.*?)\/\*site\*\//s.exec(homeHtml)[1].replace(/url\(\.\/fonts\//g, 'url(fonts/') + siteCss({ PAL, INK, BONE })() + `html{background:${home.bg};color:${home.fg};--b:${home.bg};--f:${home.fg}}`;
const PV_CSS = `
[hidden]{display:none!important}
.pv-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9;box-sizing:border-box;max-width:calc(100% - 40px);padding:10px 16px;border-radius:999px;background:#0E0D0B;color:#F2EEE4;font:600 13px/1.4 system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 0 0 1.1px #F2EEE4}
.pv-card{max-width:520px;margin:0 auto;padding:22px 20px 44px;font:600 13.5px/1.6 system-ui,-apple-system,sans-serif;text-align:center}.pv-card a{color:inherit;text-underline-offset:3px}.pv-card img{display:block;width:min(100%,360px);height:auto;margin:16px auto}.pv-card p{margin:0}
html.pv-busy::after{content:"";position:fixed;left:0;top:0;z-index:9;width:38%;height:3px;background:currentColor;animation:pv-run 1s ease-in-out infinite alternate}@keyframes pv-run{to{transform:translateX(163%)}}
`;
const search = `동갑내기 미리보기. AI가 이번 주에 추천한 이름을 태어난 해의 나이테에 세운 사이트를 한 페이지 안에서 그대로 눌러 볼 수 있다. 첫 화면에서 태어난 해 네 자리를 넣으면 그 해의 나이테가 열리고, 위아래 해, 띠동갑과 환갑, 갈래별 읽기, 이름마다의 페이지, 이름 찾기, 공유 카드로 넘어간다. 색면과 굵은 글자, 나이테 결을 따라 휜 글자로 놓여 있다.`;
const page = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>동갑내기 미리보기</title>
<meta name="claude:search" content="${search}">
<meta name="theme-color" content="${home.bg}">
<link rel="preload" href="fonts/dg-gothic-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/dg-serif-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/dg-digits-900.woff2" as="font" type="font/woff2" crossorigin>
<style>${style}${PV_CSS}</style>
</head>
<body>
<div id="v-home">
${home.h}
</div>
<div id="v-page" hidden></div>
<script type="application/json" id="pv-data">${JSON.stringify({ y0, y1, kinds, names, cards, per: PER, home: { t: home.t, bg: home.bg, fg: home.fg } }).replace(/</g, '\\u003c')}</script>
<script src="shell.js"></script>
<script src="we.js" defer></script>
<script src="app.js" defer></script>
</body>
</html>
`;
put('index.html', page);
put('shell.js', fs.readFileSync(path.join(HERE, 'preview-shell.js')));
put('app.js', read('js/app.js'));
put('card.js', read('js/card.js')); put('days.js', read('js/days.js')); put('we.js', read('js/we.js'));
put('p/picks.js', years.map((y) => read(`y/${y}/pick.js`)).join(''));      // each line hands one ring's pick over; the first page keeps them all
for (const f of fs.readdirSync(path.join(dist, 'fonts'))) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(dist, 'fonts', f), path.join(out, 'fonts', f));
// the cards, lighter: flat colours keep well in a 256-colour picture
if (cards.length) execFileSync('python3', ['-c', `
import sys
from PIL import Image
dist, out = sys.argv[1], sys.argv[2]
for y in sys.argv[3:]:
    im = Image.open(f'{dist}/y/{y}/card.png').convert('RGB')
    im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f'{out}/c/{y}.png', optimize=True)
`, dist, out, ...cards.map(String)]);
const all = []; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name)) : all.push(path.join(d, f.name)); }; walk(out);
console.log(`preview: ${all.length} files, ${(all.reduce((s, f) => s + fs.statSync(f).size, 0) / 1e6).toFixed(1)} MB; index.html ${(fs.statSync(path.join(out, 'index.html')).size / 1024).toFixed(0)} KB; years ${y0}..${y1}, cards ${cards.length}, kinds ${kinds.length}, names ${names.length}`);
