// 동갑내기: the page-making code.
//
// site/ is the site exactly as it is served. Four files in it are written by hand:
//   site/index.html, site/style.css, site/app.js, site/record.js
// Everything else in site/ is written by this file, from the week's data (data/site.json):
//
//   1. site/data.json            this week's names, one row a name
//   2. site/fonts/               the fonts, cut down to the characters the pages set (scripts/make-fonts.py)
//   3. site/y/1984/index.html    one page for every birth year: its own address, title, description and link picture
//   4. site/ask/1960/index.html  the page a person lands on when somebody asks about their twenty
//   5. site/og/1984.png          the picture a chat shows for a link, one for every birth year
//   6. site/about/index.html, site/404.html, site/sitemap.xml, site/robots.txt
//
// usage: node build.mjs            (or: npm run build)
//        SITE_URL=https://example.com/ node build.mjs     when the site lives somewhere else
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import './site/record.js';      // the same drawing and row code the page uses

const R = globalThis.DG_RECORD;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(ROOT, 'site');
const SITE_URL = (process.env.SITE_URL || 'https://alloveryou212-sudo.github.io/donggap/').replace(/\/?$/, '/');
const REPO_URL = process.env.REPO_URL || 'https://github.com/alloveryou212-sudo/donggap';
const FIRST_YEAR = 1900;

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')); } catch (e) { if (fallback !== undefined) return fallback; throw e; } };
const write = (file, text) => { const full = path.join(SITE, file); fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, text); };
const num = (n) => n.toLocaleString('en-US');
const esc = R.esc;

// ---------------------------------------------------------------------------- 1. site/data.json
// One row a name: [name, year, kind, category, rank this week, how it began (개봉, 발매, 출생 ...),
//                  GenRank slug, new this week (1/0), rank last week (0: not known), Wikidata id]
const week = readJson('data/site.json');
const before = readJson('data/week-prev.json', null);      // the week before, for "지난주 34위"
const lastRank = new Map();
if (before && Array.isArray(before.names)) for (const n of before.names) lastRank.set(n.i + '|' + n.cat, n.r);

const cats = [];
const catIndex = new Map();
function cat(name, key) {
  const id = name + '|' + key;
  if (!catIndex.has(id)) { catIndex.set(id, cats.length); cats.push([name, key]); }
  return catIndex.get(id);
}
const sorted = week.names.slice().sort((a, b) => a.y - b.y || a.r - b.r || a.n.localeCompare(b.n, 'ko'));
const rows = sorted.map((n) => [n.n, n.y, n.k, cat(n.cat, n.catKey), n.r, n.b, n.slug || '', n.new ? 1 : 0, lastRank.get(n.i + '|' + n.cat) || 0, n.qid || '']);
const left = (week.left || []).map((n) => [n.n, n.y, n.k, cat(n.cat, n.catKey || ''), n.b]);
const WEEK = week.week.start;
// The year of the last ring: the year of the data's week, or the next one once the calendar in Korea has turned
// (the first days of January, before the first week of the year is measured). The page does the same with the visitor's clock.
// TODAY=2027-01-01 node build.mjs builds as on that day (for trying a new year ahead of time).
const WEEK_YEAR = +WEEK.slice(0, 4);
const today = process.env.TODAY ? new Date(process.env.TODAY + 'T09:00:00+09:00') : new Date();
const NOW = Math.max(WEEK_YEAR, Math.min(WEEK_YEAR + 1, new Date(today.getTime() + 9 * 3600e3).getUTCFullYear()));

const line = (list) => '[\n' + list.map((row) => JSON.stringify(row)).join(',\n') + '\n]';
write('data.json', `{"source":"GenRank.com (names and ranks), Wikidata (years)","week":${JSON.stringify(WEEK)},"cats":${JSON.stringify(cats)},\n"names":${line(rows)},\n"left":${line(left)}}\n`);

// the same names, in the shape the page and record.js use
const NAMES = rows.map((row) => ({ n: row[0], y: row[1], k: row[2], cat: cats[row[3]][0], key: cats[row[3]][1], r: row[4], b: row[5], slug: row[6], isNew: !!row[7], last: row[8], qid: row[9] }));
const WORKS = NAMES.filter((x) => x.b !== '출생');
const worksOf = (year) => R.order(WORKS.filter((x) => x.y === year));
const youth = (birth) => WORKS.filter((x) => x.y >= birth + 15 && x.y <= Math.min(NOW, birth + 25)).length;

// ---------------------------------------------------------------------------- 2. the fonts
// Python with fonttools does the cutting. Without it the build still finishes: the fonts already in site/fonts/ stay,
// and the link pictures are not drawn again (they need the fonts as .ttf).
const TTF = path.join(ROOT, 'out', 'fonts-ttf');
const fonts = spawnSync('python3', [path.join(ROOT, 'scripts', 'make-fonts.py'), TTF], { stdio: 'inherit' });
const haveFonts = fonts.status === 0;
if (!haveFonts) console.warn('fonts were not cut again (python3 with fonttools is needed for that); the ones in site/fonts/ stay');

// ---------------------------------------------------------------------------- 3 and 4. a page for every birth year
const template = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');

/** Put new text between <!--name--> and <!--/name-->. */
function fill(html, name, text) {
  const open = new RegExp(`<!--${name}(:.*?)?-->`).exec(html);      // the opening mark may carry a note: <!--head: ...-->
  const close = html.indexOf(`<!--/${name}-->`);
  if (!open || close < 0) throw new Error(`site/index.html has no <!--${name}--> part`);
  return html.slice(0, open.index + open[0].length) + text + html.slice(close);
}

/**
 * One page, made from site/index.html: the same markup and scripts, with its own head and with the record,
 * the headline and the names already in the page, so it reads before the script runs (and without it).
 */
/** The names of a page as a list a search engine can read (schema.org ItemList): every name with its page on GenRank. */
function listForSearch(name, url, names) {
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    url,
    isBasedOn: R.GENRANK,
    numberOfItems: names.length,
    itemListElement: names.slice(0, 6).map((x, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: x.n,
      url: x.slug ? `${R.GENRANK}/e/${encodeURIComponent(x.slug)}` : `${R.GENRANK}/c/${x.key}`,
    })),
  };
  return JSON.stringify(list).replace(/</g, '\\u003c');
}

function page({ folder, view, year, title, description, ogTitle, eyebrow, headline, sub, names }) {
  const url = `${SITE_URL}${folder}/${year}/`;
  const head = `
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE_URL}og/${year}.png">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${listForSearch(ogTitle, url, names)}</script>
`;
  const stop = Math.min(20, NOW - year);
  const first = names[0] ? names[0].n : '';
  let html = template;
  html = fill(html, 'head', head);
  html = fill(html, 'eb', esc(eyebrow));
  html = fill(html, 'h', esc(headline));
  html = fill(html, 's', esc(sub));
  html = fill(html, 'art', R.inner({ birth: year, age: stop, max: NOW - year, extra: first }));
  html = fill(html, 'names', names.slice(0, 6).map((x) => `<li>${R.rowInner(x)}</li>`).join(''));
  return html
    .replace('<body>', `<body class="on" data-base="../../" data-view="${view}" data-year="${year}">`)
    .replace('id="eb" hidden>', 'id="eb">')
    .replace('id="f" novalidate>', 'id="f" novalidate hidden>')
    .replace('id="now" hidden>', 'id="now">')
    .replace('href="style.css"', 'href="../../style.css"')
    .replace('src="record.js"', 'src="../../record.js"')
    .replace('src="app.js"', 'src="../../app.js"')
    .replace('class="brand" href="./"', 'class="brand" href="../../"')
    .replace('href="about/"', 'href="../../about/"');
}

const countLine = (n, few) => (n ? `AI가 지금도 추천하는 그해의 이름은 ${num(n)}개${few && n <= 9 ? '뿐이에요' : '예요'}.` : 'AI가 지금 추천하는 이름 가운데 그해에 나온 것은 없어요.');
const pages = [];      // every address the site has, for the sitemap

for (let birth = FIRST_YEAR; birth <= NOW; birth++) {
  const stop = Math.min(20, NOW - birth);
  const at = birth + stop;
  const names = worksOf(at);
  const born = R.gz(birth);
  const there = R.gz(at);
  const shown = names.slice(0, 3).map((x) => x.n).join(', ');
  const twenty = stop === 20;

  // y/1984/: that year's record
  write(`y/${birth}/index.html`, page({
    folder: 'y', view: 'y', year: birth, names,
    title: twenty ? `${birth}년생의 스무 살은 ${at}년 · 동갑내기 同甲` : `${birth}년생의 판, ${R.ageWord(stop)}까지 · 동갑내기 同甲`,
    ogTitle: twenty ? `${birth}년생의 스무 살, ${at}년` : `${birth}년생의 판`,
    description: `${birth}년생(${born.han}, ${born.animal}띠)${twenty ? `이 스무 살${at === NOW ? '인' : '이던'} ${at}년` : `의 ${at}년`}에 나온 것 가운데 AI가 지금도 추천하는 이름은 ${num(names.length)}개예요.${shown ? ` ${shown} 등.` : ''} 스무 살 무렵 열한 해에는 ${num(youth(birth))}개. 출처: GenRank.com`,
    eyebrow: `${at}년 ${there.han} · ${there.animal}띠 해`,
    headline: stop === 0 ? `태어난 ${at}년` : at === NOW ? `올해, ${R.ageWord(stop)}` : `${R.ageWord(stop)}이던 ${at}년`,
    sub: countLine(names.length, false),
  }));
  pages.push(`y/${birth}/`);

  // ask/1960/: the page a person is asked on (only when their twenty has come)
  if (twenty) {
    const question = at === NOW ? '스무 살인 올해, 뭐가 좋아요?' : `스무 살이던 ${at}년, 뭐가 기억나세요?`;      // twenty this year: asked in the present
    write(`ask/${birth}/index.html`, page({
      folder: 'ask', view: 'ask', year: birth, names,
      title: `${question} · 동갑내기 同甲`,
      ogTitle: question,
      description: `${birth}년생의 스무 살을 묻는 판이에요. ${countLine(names.length, true)} 그때 좋아한 것을 적으면 판 위에 올라가요. 출처: GenRank.com`,
      eyebrow: `${at}년 ${there.han} · ${there.animal}띠 해`,
      headline: question,
      sub: countLine(names.length, true),
    }));
    pages.push(`ask/${birth}/`);
  }
}

// ---------------------------------------------------------------------------- 5. the link pictures
// 1200 x 630: the words on the left, that year's record on the right, running off the edge.
function picture(birth) {
  const words = (y, size, weight, fill, text) => `<text x="64" y="${y}" font-family="DG Gothic, DG Serif" font-weight="${weight}" font-size="${size}" fill="${fill}">${esc(text)}</text>`;
  let record;
  let lines;
  if (birth == null) {
    record = R.inner({ birth: null });
    lines = words(286, 88, 900, '#f2eee4', '몇 년생이세요?') + words(392, 88, 900, '#f2eee4', '스무 살을 틀어요');
  } else {
    const stop = Math.min(20, NOW - birth);
    record = R.inner({ birth, age: stop, max: NOW - birth });
    lines = words(286, 88, 900, '#f2eee4', `${birth}년생의`) + words(392, 88, 900, '#f2eee4', stop === 20 ? `스무 살, ${birth + 20}년` : `판, ${R.ageWord(stop)}까지`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#0b0a09"/>
<g transform="translate(985 338) scale(.7)">${record}</g>
${words(110, 30, 700, '#f2eee4', '동갑내기 同甲')}
${lines}
${words(540, 27, 500, '#cfc8ba', 'AI가 지금도 추천하는 그해의 이름')}
${words(580, 27, 500, '#9d968a', '출처 GenRank.com')}
</svg>`;
}

// A picture depends only on the birth year and on how many rings the record holds this year, so the pictures are drawn
// again only when the year turns (or when this drawing changes: then raise the number in the stamp).
const stamp = `${NOW} drawing 1`;
const stampFile = path.join(SITE, 'og', 'made.txt');
const drawn = fs.existsSync(stampFile) && fs.readFileSync(stampFile, 'utf8').trim() === stamp && fs.existsSync(path.join(SITE, 'og', `${NOW}.png`));
if (haveFonts && !drawn) {
  const { Resvg } = await import('@resvg/resvg-js');
  const fontFiles = fs.readdirSync(TTF).filter((f) => f.endsWith('.ttf')).map((f) => path.join(TTF, f));
  const png = (svg) => new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'DG Gothic' } }).render().asPng();
  fs.mkdirSync(path.join(SITE, 'og'), { recursive: true });
  fs.writeFileSync(path.join(SITE, 'og', 'home.png'), png(picture(null)));
  for (let birth = FIRST_YEAR; birth <= NOW; birth++) fs.writeFileSync(path.join(SITE, 'og', `${birth}.png`), png(picture(birth)));
  const shrink = spawnSync('python3', [path.join(ROOT, 'scripts', 'shrink-png.py'), path.join(SITE, 'og')], { stdio: 'inherit' });
  if (shrink.status !== 0) console.warn('the link pictures were kept in full colour (python3 with pillow makes them a tenth of the weight)');
  else fs.writeFileSync(stampFile, stamp + '\n');
}

// ---------------------------------------------------------------------------- 6. the rest
const people = NAMES.length - WORKS.length;
const shell = (title, description, base, body) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0b0a09">
<link rel="stylesheet" href="${base}style.css">
</head>
<body>
<header class="top">
  <a class="brand" href="${base}">동갑내기 <span class="han">同甲</span></a>
  <p class="src">출처 <a href="${R.GENRANK}" target="_blank" rel="noopener">GenRank.com</a></p>
</header>
<main class="doc">
${body}
</main>
</body>
</html>
`;

write('about/index.html', shell('만든 방법과 자료의 출처 · 동갑내기 同甲', '동갑내기가 무엇을 보여 주는지, 이름과 순위와 해가 어디서 왔는지, 무엇을 이 기기에만 두는지 적었어요.', '../', `<h1>만든 방법과 자료의 출처</h1>
<p>동갑내기는 태어난 해를 넣으면 살아온 해만큼 나이테가 선 판을 틀어 주는 곳이에요. 바늘은 스무 살에서 멈추고, 그 테 위에는 그해에 나온 것 가운데 AI가 지금도 추천하는 이름이 서요.</p>

<h2>이름과 순위: GenRank.com</h2>
<p>이름과 순위는 <a href="${R.GENRANK}" target="_blank" rel="noopener">GenRank.com</a>이 매주 재는 AI 추천 순위에서 왔어요. ${WEEK.slice(0, 4)}년 ${+WEEK.slice(5, 7)}월 ${+WEEK.slice(8)}일 주에는 분야 ${num(week.categories_read)}개의 순위를 읽었고, 그 가운데 나온 해나 태어난 해를 찾은 이름이 ${num(NAMES.length)}개예요(작품과 서비스와 단체 ${num(WORKS.length)}개, 사람 ${num(people)}명). 지난주 순위에 있다가 이번 주에 빠진 이름은 ${num(left.length)}개예요.</p>
<p>AI 추천 순위는 AI가 물음에 답하며 그 이름을 얼마나 앞세우는지를 잰 것이에요. 품질이나 판매 순위가 아니에요.</p>
<p>화면의 이름을 누르면 GenRank의 그 이름 쪽이, 순위를 누르면 GenRank의 그 분야 순위가 열려요.</p>

<h2>나온 해: 위키데이터</h2>
<p>이름마다 나온 해(영화의 개봉, 노래의 발매, 서비스의 출시, 회사의 설립)는 <a href="https://www.wikidata.org/" target="_blank" rel="noopener">위키데이터</a>와 위키백과에서 찾았어요. 같은 이름이 여럿이면 GenRank가 적어 둔 소개와 맞는 것을 골라요. 해를 찾지 못한 이름은 판에 올리지 않아요. 줄 끝의 "해의 근거"를 누르면 그 해를 읽어 온 위키데이터 항목이 열려요.</p>
<p>틀린 해를 보셨다면 <a href="${REPO_URL}/issues" target="_blank" rel="noopener">저장소의 이슈</a>에 알려 주세요.</p>

<h2>이 기기에만 두는 것</h2>
<ul>
<li>넣은 태어난 해, 받아 둔 판(호칭과 태어난 해, 적어 준 말), 마지막으로 온 날은 이 브라우저에만 저장해요. 서버로 보내지 않아요.</li>
<li>보내는 링크에는 호칭, 태어난 해, 적은 말만 들어가요. 링크를 가진 사람은 그 내용을 볼 수 있어요.</li>
<li>방문 기록을 모으는 도구는 쓰지 않아요.</li>
</ul>

<h2>판이 바뀌는 때</h2>
<p>일요일마다 새 주의 순위를 받아 와서 판을 다시 지어요. 해가 바뀌면 판마다 테가 하나씩 늘어요.</p>

<h2>만든 사람과 도구</h2>
<p>GenRank.com 개발·영상 공모전 2027(개발 트랙)에 낸 작품이에요. 화면과 코드와 글은 AI 도구 Claude Duet(Anthropic)과 함께 만들었어요. 글꼴은 Pretendard, Noto Serif KR, Sofia Sans Extra Condensed를 SIL Open Font License 1.1에 따라 쓰는 글자만 잘라 이름을 바꿔 실었어요. 코드는 <a href="${REPO_URL}" target="_blank" rel="noopener">저장소</a>에 있어요.</p>
<p><a href="../">판으로 돌아가기</a></p>`));

write('404.html', shell('없는 쪽이에요 · 동갑내기 同甲', '찾는 쪽이 없어요. 첫 화면에서 태어난 해를 넣어 보세요.', SITE_URL, `<h1>없는 쪽이에요</h1>
<p>주소가 바뀌었거나 잘못 적힌 것 같아요. 태어난 해는 ${FIRST_YEAR}년부터 ${NOW}년까지 넣을 수 있어요.</p>
<p><a id="go" href="${SITE_URL}">첫 화면에서 판 틀기</a></p>
<script>
// A year's address whose page has not been made yet (the first days of a new year) still opens:
// it is handed on to the first screen, which reads the same address in its short form (#y=, #ask=, #re=).
(function () {
  var m = /\\/(y|ask)\\/(\\d{4})\\/?$/.exec(location.pathname);
  if (!m) return;
  var rest = location.hash.slice(1);
  var kind = m[1] === 'ask' ? 'ask' : /(^|&)(who|m)=/.test(rest) ? 're' : 'y';
  var target = location.pathname.slice(0, m.index + 1) + '#' + kind + '=' + m[2] + (rest ? '&' + rest : '');      // the site's own root, wherever it is served
  document.getElementById('go').href = target;
  location.replace(target);
})();
</script>`));

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', 'about/', ...pages].map((p) => `<url><loc>${SITE_URL}${p}</loc><lastmod>${WEEK}</lastmod></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`);

console.log(`site/: week ${WEEK}, ${num(NAMES.length)} names in data.json, ${pages.length + 2} pages (${pages.filter((p) => p.startsWith('y/')).length} birth years, ${pages.filter((p) => p.startsWith('ask/')).length} asking pages), ${drawn ? 'link pictures kept as they were' : haveFonts ? `${NOW - FIRST_YEAR + 2} link pictures drawn` : 'link pictures not drawn'}`);
