// Dev: what every page of a built site says about itself. Reads each index.html under <dist> and writes a Markdown report:
// how many pages there are, how many different titles, descriptions and link pictures, and one page of each kind with its own.
// usage: node scripts/dev/pages-report.mjs <dist> <out.md> [site address for the links]
import fs from 'node:fs';
import path from 'node:path';
const DIST = path.resolve(process.argv[2] || 'dist'), OUT = process.argv[3] || 'docs/pages.md', SITE = (process.argv[4] || '').replace(/\/*$/, '/');
const pages = []; const walk = (d, rel) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.isDirectory()) walk(path.join(d, f.name), rel + f.name + '/'); else if (f.name === 'index.html') pages.push(rel); } }; walk(DIST, '');
const un = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const rows = pages.map((at) => { const h = fs.readFileSync(path.join(DIST, at, 'index.html'), 'utf8').slice(0, 6000), g = (re) => un((re.exec(h) || [, ''])[1]); return { at, title: g(/<title>([^<]*)<\/title>/), desc: g(/<meta name="description" content="([^"]*)"/), og: g(/<meta property="og:image" content="([^"]*)"/), canonical: g(/<link rel="canonical" href="([^"]*)"/) }; });
const ogFile = (r) => r.og.replace(/^https?:\/\/[^/]+\/(donggap\/)?/, '').replace(/^(\.\.\/)+|^\.\//, '');
const kindOf = (at) => (at === '' ? '첫 화면' : at.startsWith('y/') ? '해마다 (/y/해/)' : at.startsWith('k/') ? '갈래마다 (/k/갈래/)' : at.startsWith('n/') ? '이름마다 (/n/이름/)' : `그 밖 (/${at})`);
const groups = new Map(); for (const r of rows) { const k = /^그 밖/.test(kindOf(r.at)) ? '그 밖 (발견, 이름 찾기, 만든 방법, 고갱이)' : kindOf(r.at); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const count = (xs, f) => new Set(xs.map(f)).size, N = (n) => n.toLocaleString('en-US');
const missingPic = rows.filter((r) => !fs.existsSync(path.join(DIST, ogFile(r)))).length, noCanon = rows.filter((r) => !r.canonical).length;
const sitemap = fs.existsSync(path.join(DIST, 'sitemap.xml')) ? [...fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]) : [];
const sameTitle = rows.length - count(rows, (r) => r.title);
const pick = (at) => rows.find((r) => r.at === at);
const sample = ['', 'y/1998/', 'y/1972/', 'k/film/', 'k/books/', 'n/기생충/', 'n/대부/', 'found/', 'find/', 'about/', 'pith/'].map(pick).filter(Boolean);
const link = (r) => (SITE ? `[/${r.at}](${SITE}${encodeURI(r.at)})` : `/${r.at}`), cell = (t) => t.replace(/\|/g, '\\|');
const week = (/(\d{4}년 \d+월 \d+일 주)/.exec(rows[0] ? pick('').desc : '') || [, ''])[1];
let md = `# 쪽마다 다른 주소, 제목, 설명, 공유 그림\n\n`;
md += `지은 사이트(\`dist/\`)의 쪽을 하나씩 읽어 적은 표입니다. \`node scripts/dev/pages-report.mjs dist docs/pages.md\`로 다시 만듭니다.${week ? ` 자료는 ${week}입니다.` : ''}\n\n`;
md += `- 쪽은 ${N(rows.length)}개이고, 쪽마다 \`index.html\` 파일이 따로 있어 주소를 바로 열 수 있습니다.${sitemap.length ? ` \`sitemap.xml\`에 적힌 주소도 ${N(sitemap.length)}개입니다.` : ''}\n`;
md += `- 제목(\`<title>\`)은 ${N(count(rows, (r) => r.title))}가지입니다.${sameTitle ? ` 제목이 같은 쪽이 ${N(sameTitle)}개 있습니다.` : ' 제목이 같은 쪽은 없습니다.'}\n`;
md += `- 설명(\`meta description\`)은 ${N(count(rows, (r) => r.desc))}가지입니다.\n`;
md += `- 공유 그림(\`og:image\`)은 ${N(count(rows, ogFile))}가지이고, 그림 파일이 없는 쪽은 ${N(missingPic)}개입니다. 이름 쪽은 그 이름이 선 해의 나이테 그림을 씁니다.\n`;
if (SITE) md += `- \`link rel="canonical"\`이 없는 쪽은 ${N(noCanon)}개입니다.\n`;
md += `\n| 쪽의 갈래 | 쪽 수 | 제목 가짓수 | 설명 가짓수 | 공유 그림 가짓수 |\n|---|---:|---:|---:|---:|\n`;
for (const [k, xs] of groups) md += `| ${k} | ${N(xs.length)} | ${N(count(xs, (r) => r.title))} | ${N(count(xs, (r) => r.desc))} | ${N(count(xs, ogFile))} |\n`;
md += `\n## 쪽마다 하나씩\n\n| 주소 | 제목 | 설명의 앞머리 | 공유 그림 |\n|---|---|---|---|\n`;
for (const r of sample) md += `| ${link(r)} | ${cell(r.title)} | ${cell(r.desc.slice(0, 60))}… | \`${ogFile(r)}\` |\n`;
md += `\n제목, 설명, 공유 그림은 \`scripts/build.mjs\`의 \`page({ title, desc, og })\`에 쪽마다 넘깁니다. 첫 화면은 \`homePage\`, 해는 \`yearPage\`, 갈래는 \`kindPage\`, 이름은 \`namePage\`, 발견은 \`foundPage\`가 만듭니다.\n`;
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, md);
console.log(`pages ${rows.length}, titles ${count(rows, (r) => r.title)}, descriptions ${count(rows, (r) => r.desc)}, pictures ${count(rows, ogFile)}, missing pictures ${missingPic}, sitemap ${sitemap.length}`);
