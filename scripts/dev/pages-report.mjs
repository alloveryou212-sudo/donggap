// Dev: what every page of a built site says about itself. Reads each index.html under <dist> and writes a Markdown report:
// how many pages there are, how many different titles, descriptions and link pictures, and one page of each kind with its own.
// usage: node scripts/dev/pages-report.mjs <dist> <out.md> [site address for the links]
import fs from 'node:fs';
import path from 'node:path';
const DIST = path.resolve(process.argv[2] || 'dist'), OUT = process.argv[3] || 'docs/pages.md', SITE = (process.argv[4] || '').replace(/\/*$/, '/');
const pages = []; const walk = (d, rel) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.isDirectory()) walk(path.join(d, f.name), rel + f.name + '/'); else if (f.name === 'index.html') pages.push(rel); } }; walk(DIST, '');
// 링크가 도착하는 쪽 (to/, tie/): the small pages a tree's link opens. They are not in the sitemap (noindex), so they are counted on their own.
const isLink = (at) => /^(to|tie)\//.test(at), linkPages = pages.filter(isLink); for (let i = pages.length - 1; i >= 0; i--) if (isLink(pages[i])) pages.splice(i, 1);
const gifts = pages.filter((at) => at.startsWith('gift/')); for (let i = pages.length - 1; i >= 0; i--) if (gifts.includes(pages[i])) pages.splice(i, 1);      // the envelopes, one for each colour: not searched, not counted
const un = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const rows = pages.map((at) => { const h = fs.readFileSync(path.join(DIST, at, 'index.html'), 'utf8').slice(0, 6000), g = (re) => un((re.exec(h) || [, ''])[1]); return { at, title: g(/<title>([^<]*)<\/title>/), desc: g(/<meta name="description" content="([^"]*)"/), og: g(/<meta property="og:image" content="([^"]*)"/), canonical: g(/<link rel="canonical" href="([^"]*)"/) }; });
const ogFile = (r) => decodeURI(r.og.replace(/^https?:\/\/[^/]+\/(donggap\/)?/, '').replace(/^(\.\.\/)+|^\.\//, ''));
const kindOf = (at) => (at === '' ? '첫 화면' : at.startsWith('g/') ? '그룹마다 (/g/그룹/)' : at.startsWith('s/') ? '스타마다 (/s/스타/)' : at.startsWith('y/') ? '해마다 (/y/해/)' : at.startsWith('k/') ? '갈래마다 (/k/갈래/)' : at.startsWith('n/') ? '이름마다 (/n/이름/)' : `그 밖 (/${at})`);
const groups = new Map(); for (const r of rows) { const k = /^그 밖/.test(kindOf(r.at)) ? '그 밖 (생년월일까지 같은 스타, 모든 이름, 모든 이름의 나무, 발견, 이름 찾기, 만든 방법, 고갱이)' : kindOf(r.at); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const count = (xs, f) => new Set(xs.map(f)).size, N = (n) => n.toLocaleString('en-US');
const missingPic = rows.filter((r) => !fs.existsSync(path.join(DIST, ogFile(r)))).length, noCanon = rows.filter((r) => !r.canonical).length;
const sitemap = fs.existsSync(path.join(DIST, 'sitemap.xml')) ? [...fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]) : [];
const sameTitle = rows.length - count(rows, (r) => r.title);
const pick = (at) => rows.find((r) => r.at === at);
const sample = ['', 'g/bts/', 'g/rescene/', 's/jisoo/', 'twins/', 'all/', 'y/1998/', 'y/1972/', 'k/film/', 'k/books/', 'n/기생충/', 'n/대부/', 'found/', 'find/', 'about/', 'pith/'].map(pick).filter(Boolean);
const link = (r) => (SITE ? `[/${r.at}](${SITE}${encodeURI(r.at)})` : `/${r.at}`), cell = (t) => t.replace(/\|/g, '\\|');
const week = (/(\d{4}년 \d+월 \d+일 주)/.exec(rows[0] ? pick('').desc : '') || [, ''])[1];
let md = `# 쪽마다 다른 주소, 제목, 설명, 공유 그림\n\n`;
md += `지은 사이트(\`dist/\`)의 쪽을 하나씩 읽어 적은 표입니다. \`node scripts/dev/pages-report.mjs dist docs/pages.md\`로 다시 만듭니다.${week ? ` 자료는 ${week}입니다.` : ''}\n\n`;
md += `- 쪽은 ${N(rows.length)}개이고, 쪽마다 \`index.html\` 파일이 따로 있어 주소를 바로 열 수 있습니다.${sitemap.length ? ` \`sitemap.xml\`에 적힌 주소도 ${N(sitemap.length)}개입니다.` : ''}\n`;
md += `- 제목(\`<title>\`)은 ${N(count(rows, (r) => r.title))}가지입니다.${sameTitle ? ` 제목이 같은 쪽이 ${N(sameTitle)}개 있습니다.` : ' 제목이 같은 쪽은 없습니다.'}\n`;
md += `- 설명(\`meta description\`)은 ${N(count(rows, (r) => r.desc))}가지입니다.\n`;
md += `- 공유 그림(\`og:image\`)은 ${N(count(rows, ogFile))}가지이고, 그림 파일이 없는 쪽은 ${N(missingPic)}개입니다. 그룹과 스타의 쪽은 저마다 제 나무를 그린 그림을, 이름 쪽은 그 이름이 선 해의 나이테 그림을 씁니다.\n`;
if (gifts.length) md += `- 나눠 주는 별조각의 링크가 도착하는 봉투 쪽 ${gifts.length}개(/gift/빛깔/)는 검색에 올리지 않아(\`noindex\`) 위의 수와 \`sitemap.xml\`에 들어 있지 않습니다.\n`;
if (SITE) md += `- \`link rel="canonical"\`이 없는 쪽은 ${N(noCanon)}개입니다.\n`;
md += `\n| 쪽의 갈래 | 쪽 수 | 제목 가짓수 | 설명 가짓수 | 공유 그림 가짓수 |\n|---|---:|---:|---:|---:|\n`;
for (const [k, xs] of groups) md += `| ${k} | ${N(xs.length)} | ${N(count(xs, (r) => r.title))} | ${N(count(xs, (r) => r.desc))} | ${N(count(xs, ogFile))} |\n`;
md += `\n## 쪽마다 하나씩\n\n| 주소 | 제목 | 설명의 앞머리 | 공유 그림 |\n|---|---|---|---|\n`;
for (const r of sample) md += `| ${link(r)} | ${cell(r.title)} | ${cell(r.desc.slice(0, 60))}… | \`${ogFile(r)}\` |\n`;
if (linkPages.length) {
  const L = linkPages.map((at) => { const h = fs.readFileSync(path.join(DIST, at, 'index.html'), 'utf8').slice(0, 4000), g = (re) => un((re.exec(h) || [, ''])[1]); return { at, title: g(/<title>([^<]*)<\/title>/), chat: g(/<meta property="og:title" content="([^"]*)"/), desc: g(/<meta name="description" content="([^"]*)"/), og: g(/<meta property="og:image" content="([^"]*)"/) }; });
  const ask = L.filter((r) => r.at.startsWith('to/')), tie = L.filter((r) => r.at.startsWith('tie/')), noPic = L.filter((r) => !fs.existsSync(path.join(DIST, ogFile(r)))).length, one = (at) => L.find((r) => r.at === at);
  md += `\n## 링크가 도착하는 쪽\n\n나무를 담은 링크는 저마다 제 쪽을 엽니다. 대화방이 이 쪽의 제목, 한 줄, 그림을 읽어 링크 위에 보여 주고, 쪽은 방문자를 나무가 담긴 첫 화면으로 넘깁니다. 사람이 주고받는 링크의 문이라 검색에는 올리지 않았고(\`noindex\`), 위의 쪽 수와 \`sitemap.xml\`에는 들어 있지 않습니다.\n\n`;
  md += `| 쪽의 갈래 | 쪽 수 | 제목 가짓수 | 대화방에 뜨는 제목 가짓수 | 설명 가짓수 | 그림 가짓수 |\n|---|---:|---:|---:|---:|---:|\n`;
  for (const [k, xs] of [['자리를 비워 보내는 링크 (/to/해/호칭/)', ask], ['이어 심어 돌려보내는 링크 (/tie/호칭/사이/)', tie]]) md += `| ${k} | ${N(xs.length)} | ${N(count(xs, (r) => r.title))} | ${N(count(xs, (r) => r.chat))} | ${N(count(xs, (r) => r.desc))} | ${N(count(xs, ogFile))} |\n`;
  md += `\n그림 파일이 없는 쪽은 ${N(noPic)}개입니다. 그림은 보낸 사람의 해마다 한 장(\`to/1998/og.png\`), 두 나이테의 사이마다 한 장(\`tie/og/24.png\`)입니다.\n\n| 주소 | 대화방에 뜨는 제목 | 그 아래 한 줄 | 그림 |\n|---|---|---|---|\n`;
  for (const r of ['to/1998/eomma/', 'to/1984/appa/', 'to/1998/', 'tie/eomma/24/', 'tie/ai/m30/', 'tie/x/40/'].map(one).filter(Boolean)) md += `| ${link(r)} | ${cell(r.chat)} | ${cell(r.desc)} | \`${ogFile(r)}\` |\n`;
  md += `\n제목과 한 줄은 \`src/core/we-finds.js\`의 \`askCard\`와 \`tieCard\`가 쓰고, 그림은 \`src/core/we-card.js\`의 \`drawAsk\`와 \`drawTie\`가 그립니다. 첫 화면도 보내기 전에 같은 함수로 같은 카드를 보여 줍니다.\n`;
}
// 지은 쪽의 <head> 그대로: three of the files, as they were written, so the claim can be read off the page itself
{ const heads = ['g/bts/', 's/jisoo/', 'k/film/', 'n/기생충/'].filter((at) => fs.existsSync(path.join(DIST, at, 'index.html')));
  if (heads.length) { md += `\n## 지은 쪽의 \`<head>\` 그대로\n\n주소마다 파일이 하나씩 있고, 그 파일의 \`<head>\`에 그 쪽만의 제목, 설명, 공유 그림, 제 주소(\`canonical\`)가 적혀 있습니다. 아래는 지은 파일 네 개에서 그대로 옮긴 줄입니다.\n`;
    for (const at of heads) { const h = fs.readFileSync(path.join(DIST, at, 'index.html'), 'utf8').slice(0, 8000), pick = [/<title>[^<]*<\/title>/, /<meta name="description" content="[^"]*">/, /<meta property="og:title" content="[^"]*">/, /<meta property="og:image" content="[^"]*">/, /<link rel="canonical" href="[^"]*">/].map((re) => (re.exec(h) || [''])[0]).filter(Boolean);
      md += `\n\`dist/${at}index.html\` (주소 \`/${at}\`)\n\n\`\`\`html\n${pick.join('\n')}\n\`\`\`\n`; } } }
md += `\n제목, 설명, 공유 그림은 \`scripts/build.mjs\`의 \`page({ title, desc, og })\`에 쪽마다 넘깁니다. 쪽마다의 주소, 제목, 설명을 짓는 코드는 \`scripts/lib-site/pages.mjs\`의 \`PAGE_KINDS\` 한곳에 있습니다. 첫 화면은 \`homePage\`, 해는 \`yearPage\`, 갈래는 \`kindPage\`, 이름은 \`namePage\`, 발견은 \`foundPage\`가, 그룹과 스타의 쪽은 \`scripts/star/site.mjs\`의 \`page\`가 만듭니다.\n`;
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, md);
console.log(`link pages ${linkPages.length}; pages ${rows.length}, titles ${count(rows, (r) => r.title)}, descriptions ${count(rows, (r) => r.desc)}, pictures ${count(rows, ogFile)}, missing pictures ${missingPic}, sitemap ${sitemap.length}`);
