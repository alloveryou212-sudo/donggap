// Puts the star pages into the finished site: the first page, one page for every group (/g/), one for everyone GenRank or the week's answers
// name (/s/), and the list of them all (/all/). Every page is a whole HTML file with its own title, description, address and picture, readable
// without a script; app/app.js then takes the same page over.
// usage: node scripts/star/site.mjs [dist]      env SITE_URL: the site's full address, for canonical links, og:image and the sitemap
// (after scripts/build.mjs, scripts/star/build.mjs and scripts/star/fonts.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { famOf, scaleOf, specOf, drawTree, drawAura, lightOf, AURA, REACH, FAM } from '../../star/draw.js';
import { LANGS } from '../../star/lang.js';
const OUT = process.argv[2] || 'dist', SITE = (process.env.SITE_URL || '').replace(/\/?$/, '/').replace(/^\/$/, ''), L = LANGS.ko;
const D = JSON.parse(fs.readFileSync('star/data.json', 'utf8')), S = D.stars, tpl = fs.readFileSync('star/index.html', 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), N = (n) => n.toLocaleString('ko-KR');
const PICS = !process.argv.includes('--no-images');
const put = (rel, body) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
const wk = /^\d{4}-(\d\d)-(\d\d)/, wa = wk.exec((D.answers && D.answers.week) || D.week), week = L.md(+wa[1], +wa[2]), md = (x) => L.md(+x.slice(0, 2), +x.slice(3)), TAIL = '출처: GenRank.com';

// ---------- the files the pages share
// the notes in the code stay in the repository: a phone is not made to fetch them. Only whole lines of notes, and those set off by six spaces, as they are written everywhere in star/
const said = (s) => s.replace(/^[ \t]*\/\/.*\n/gm, '').replace(/ {6}\/\/ .*$/gm, '');
for (const f of ['app.js', 'draw.js', 'aura.js', 'night.js', 'shard.js', 'boast.js', 'lang.js', 'letter.js', 'style.css', 'data.json', 'first.json']) put('app/' + f, f.endsWith('.js') ? said(fs.readFileSync('star/' + f, 'utf8')) : fs.readFileSync('star/' + f));
for (const f of fs.readdirSync('star/shard')) put('app/shard/' + f, fs.readFileSync('star/shard/' + f));
for (const f of fs.readdirSync('star/fonts')) put('app/fonts/' + f, fs.readFileSync('star/fonts/' + f));

// ---------- the picture a link shows: 1200 x 630, the name large on the left, the tree standing in from the right
for (const [f, fam] of [['Pretendard-Black', 'G900'], ['Pretendard-Bold', 'G700'], ['NotoSerifKR-Black.hanja', 'S900']]) GlobalFonts.registerFromPath(`fonts-src/${f}.woff2`, fam);
const patch = (ctx) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'font'); Object.defineProperty(ctx, 'font', { set(v) { d.set.call(this, v.replace(/^(\d+) ([\d.]+px) .*$/, (m, w, s) => `${s} ${w >= 800 ? 'G900' : 'G700'}`)); }, get() { return d.get.call(this); } }); return ctx; };
const by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0];
const NY = +D.made.slice(0, 4) + (D.made.slice(5) > '12-31T14:59' ? 1 : 0);
const putPic = (rel, o, kind) => { if (PICS) put(rel, picture(o, kind)); };
function picture({ id, name, line, sub, year, spec }, kind = 'jpg') {
  const W = 1200, H = 630, c = createCanvas(W, H), x = patch(c.getContext('2d')), fam = famOf(year), side = 700, cx = 905, cy = 330; x.fillStyle = fam.field; x.fillRect(0, 0, W, H);
  const s = specOf({ ...spec, ny: NY, Y0: D.Y0, by, fanA: 0 }), sc = scaleOf({ ...s.scale, R: side / 2 / REACH });
  // the moment after the ring has closed: the light stands in the picture a link shows, too
  const L = lightOf({ wrap: 1, t: 1 }), ext = sc.R * AURA, a = createCanvas(560, 560), ax = a.getContext('2d'), lay = (q) => q.drawImage(a, cx - ext, cy - ext, 2 * ext, 2 * ext); ax.scale(280 / ext, 280 / ext); drawAura(ax, { cx: ext, cy: ext, id, fam, sc, rings: s.rings, L });
  x.save(); x.globalAlpha = 0.85; lay(x); x.restore(); drawTree(x, { cx, cy, id, fam, sc, rings: s.rings, wrap: 1, evLabel: '', fonts: { gothic: 'G900' }, L, aura: lay });
  x.textBaseline = 'alphabetic'; x.fillStyle = fam.fg; x.font = '900 30px x'; x.fillText('동갑내기', 60, 88);
  let size = 170; const room = 470; for (; size > 52; size -= 2) { x.font = `900 ${size}px x`; if (x.measureText(name).width <= room) break; }
  const words = size <= 60 && / /.test(name) ? (() => { const a = name.split(' '), k = Math.ceil(a.length / 2); return [a.slice(0, k).join(' '), a.slice(k).join(' ')]; })() : [name]; if (words.length > 1) for (size = 110; size > 40; size -= 2) { x.font = `900 ${size}px x`; if (words.every((w) => x.measureText(w).width <= room)) break; }
  x.font = `900 ${size}px x`; let yy = 330 + size * 0.36 - (words.length - 1) * size * 0.5; for (const w of words) { x.fillText(w, 60 - size * 0.03, yy); yy += size * 1.02; }
  x.font = '900 34px x'; x.fillText(line, 60, yy - size * 1.02 + 66); if (sub) { x.globalAlpha = 0.72; x.font = '700 24px x'; x.fillText(sub, 60, yy - size * 1.02 + 104); x.globalAlpha = 1; }
  x.globalAlpha = 0.72; x.font = '700 20px x'; x.fillText('팬이 만든 비공식 나무', 60, H - 50); x.globalAlpha = 1; return kind === 'png' ? c.toBuffer('image/png') : c.toBuffer('image/jpeg', 87);      // a picture of light is a photograph, not a drawing: as a JPEG it is a sixth of the size
}

// ---------- a page
const pages = [], up = (rel) => '../'.repeat(rel.split('/').filter(Boolean).length) || './';
function page(rel, { title, desc, og, body, tree = '', field = FAM[0], ld, view = 'tree' }) {
  const root = up(rel), abs = (p) => (SITE ? SITE + encodeURI(p) : root + encodeURI(p)); pages.push([rel, title, desc, og]);
  let h = tpl.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`).replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(desc)}">`).replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${field.field}">
<meta name="root" content="${root}">${tree ? `\n<meta name="tree" content="${tree}">` : ''}
<meta property="og:type" content="website">\n<meta property="og:site_name" content="동갑내기">\n<meta property="og:locale" content="ko_KR">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(desc)}">\n<meta property="og:image" content="${esc(abs(og))}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">${SITE ? `\n<link rel="canonical" href="${esc(abs(rel))}">\n<meta property="og:url" content="${esc(abs(rel))}">` : ''}
<noscript><style>#cv,#bPrev,.rows,.lang,#doorFind,#doorDay{display:none!important}.now{min-height:0}</style></noscript>
<link rel="icon" href="${root}icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="${root}apple-touch-icon.png">\n<link rel="manifest" href="${root}manifest.webmanifest">
<style>:root{--field:${field.field};--fg:${field.fg};--dim:${field.dim};--hi:${field.hi};--hiText:${field.hiText};--line:${field.line}}</style>${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}`);
  h = h.replace(/href="(fonts\/|style\.css|draw\.js|aura\.js|night\.js|lang\.js|letter\.js)/g, `href="${root}app/$1`).replace('src="app.js"', `src="${root}app/app.js"`).replace('href="./" aria-label', `href="${root}" aria-label`).replace('href="twins/" hidden', root === './' ? 'href="twins/" hidden' : `href="${root}twins/" hidden`).replace('<main id="app" data-phase="load">', `<main id="app" data-phase="load" data-view="${view}">`);
  if (view === 'tree' && PICS) h = h.replace('</figure>', `<noscript><img src="${root + encodeURI(og)}" alt="${esc(title)}" width="1200" height="630" style="width:100%;height:auto"></noscript></figure>`);
  put(rel + 'index.html', body(h, root));
}
const fill = (h, id, html) => h.replace(new RegExp(`(<(\\w+) id="${id}"[^>]*>)(</\\2>)`), (m, a, t, z) => a.replace(' hidden', '') + html + z);
const gpage = (g, root) => `<a href="${root}g/${encodeURIComponent(g[14])}/">${esc(g[1])}</a>`, spage = (r, root) => (r[12] ? `<a href="${root}s/${encodeURIComponent(r[12])}/">${esc(r[0])}</a>` : esc(r[0]));
const gr = (slug) => `<a href="${esc(D.src + (slug ? 'e/' + encodeURIComponent(slug) : ''))}" rel="noopener">GenRank에서 보기 ↗</a>`, src = `부른 횟수의 출처: <a href="${D.src}" rel="noopener">GenRank.com</a> · ${week} 주 측정. 이름과 생일: <a href="https://www.wikidata.org/" rel="noopener">Wikidata</a>.`;

const groupsOf = new Map(); for (const g of D.groups) for (const i of g[11]) (groupsOf.get(i) || groupsOf.set(i, []).get(i)).push(g);
for (const g of D.groups) {
  const ms = g[11].map((i) => S[i]), rings = new Set(ms.map((r) => r[2])).size, same = [...new Set(ms.map((r) => r[2]))].map((y) => ms.filter((r) => r[2] === y)).filter((a) => a.length > 1);
  const first = ms[0], year = g[3] || first[2], rel = `g/${g[14]}/`, og = `g/${g[14]}/og.jpg`, sayAi = g[7] && D.answers ? `${week} 주 AI 답 ${D.answers.n}편 가운데 ${g[7]}편이 부른 이름이에요.` : g[6] ? `${week} 주 GenRank 순위에 오른 이름이에요.` : '';
  const days = ms.slice(0, 7).map((r) => `${r[0]} ${md(r[3])}`).join(', '), pair = same.length ? ` 같은 나이테의 동갑: ${same.slice(0, 2).map((a) => `${a.map((r) => r[0]).join('·')}(${a[0][2]}년)`).join(', ')}.` : '';
  page(rel, { title: `${g[1]} 멤버 생일과 나이테 | 동갑내기`, desc: `${g[1]} ${ms.length}명의 생일 0시가 되면 그 멤버의 나이테가 밝아져요. ${days}${ms.length > 7 ? ` 외 ${ms.length - 7}명` : ''}.${pair} ${TAIL}`, og, tree: 'g=' + g[0], field: famOf(year),
    ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: `${g[1]} 멤버 생일과 나이테`, inLanguage: 'ko', about: { '@type': 'MusicGroup', name: g[1], ...(g[2] ? { alternateName: g[2] } : {}), sameAs: D.wd + g[0], member: ms.map((r) => ({ '@type': 'Person', name: r[0], birthDate: `${r[2]}-${r[3]}` })) } },
    body: (h, root) => [['name', esc(g[1])], ['sub', esc([g[2], L.members(ms.length, rings, g[12] || 0)].filter(Boolean).join(' · '))], ['count', `${esc(g[1])} 멤버의 생일 0시(한국 시각)에 그 멤버의 나이테가 밝아져요.`], ['ai', sayAi ? `${sayAi} ${gr(g[5])}` : ''], ['others', '이 나무의 이름: ' + ms.map((r) => `${spage(r, root)} ${r[2]}년 ${md(r[3])}`).join(', ')], ['src', src], ['note', esc(L.note)]].reduce((a, [id, t]) => (t ? fill(a, id, t) : a), h).replace('<h1 id="doorTag" class="tag"></h1>', '<p id="doorTag" class="tag"></p>').replace(/<h2 id="name">([\s\S]*?)<\/h2>/, '<h1 id="name">$1</h1>') });
  putPic(og, ({ id: g[0], name: g[1], line: `생일 0시에 나이테가 밝아져요`, sub: `${ms.length}명, 나이테 ${rings}줄`, year, spec: { kind: 'g', members: ms.map((r) => ({ y: r[2], label: r[0] })), evY: null } }));
}
const called = S.map((r, i) => [r, i]).filter(([r]) => r[12]);
for (const [r, i] of called) {
  const gs = groupsOf.get(i) || [], rel = `s/${r[12]}/`, og = `s/${r[12]}/og.jpg`, occ = D.occ[r[10]] || '', age = NY - r[2], twins = called.filter(([x]) => x[2] === r[2] && x !== r).sort((a, b) => b[0][7] - a[0][7]).slice(0, 6).map(([x]) => x), day = S.filter((x) => x[3] === r[3] && x !== r).sort((a, b) => (b[9] & 7 ? 1 : 0) - (a[9] & 7 ? 1 : 0)).slice(0, 5);
  const sayAi = r[9] & 4 && D.answers ? `${week} 주 AI 답 ${D.answers.n}편 가운데 ${r[7]}편이 부른 이름이에요.` : r[9] & 1 ? `${week} 주 GenRank 순위에 오른 이름이에요.` : gs.length ? `${gs[0][1]} 멤버예요.` : '';
  page(rel, { title: `${r[0]} 생일 ${md(r[3])}, ${r[2]}년 나이테${gs.length ? ` (${gs[0][1]})` : ''} | 동갑내기`, desc: `${[gs[0] && gs[0][1], occ].filter(Boolean).join(' ')} ${r[0]}의 생일 ${md(r[3])} 0시가 되면 ${r[2]}년 나이테를 품은 나무에 새 나이테가 둘러져요.${twins.length ? ` 동갑은 ${twins.slice(0, 4).map((x) => x[0]).join(', ')}.` : ''} ${TAIL}`.trim(), og, tree: 's=' + r[11], field: famOf(r[2]),
    ld: { '@context': 'https://schema.org', '@type': 'ProfilePage', name: `${r[0]} 생일 ${md(r[3])}`, inLanguage: 'ko', mainEntity: { '@type': 'Person', name: r[0], ...(r[1] ? { alternateName: r[1] } : {}), birthDate: `${r[2]}-${r[3]}`, sameAs: D.wd + r[11] } },
    body: (h, root) => [['name', esc(r[0])], ['sub', esc([r[1], gs[0] && gs[0][1], occ].filter(Boolean).join(' · '))], ['count', `${md(r[3])} 0시(한국 시각)에 새 나이테가 둘러져요.`], ['ai', sayAi ? `${sayAi} ${gr(r[6] || r[13])}` : ''], ['others', [gs.length ? `그룹 나무: ${gs.map((g) => gpage(g, root)).join(', ')}` : '', twins.length ? `${r[2]}년생 동갑: ${twins.map((x) => spage(x, root)).join(', ')}` : '', day.length ? `같은 날: ${day.map((x) => spage(x, root)).join(', ')}` : ''].filter(Boolean).join('<br>')], ['src', src], ['note', esc(L.note)]].reduce((a, [id, t]) => (t ? fill(a, id, t) : a), h).replace('<h1 id="doorTag" class="tag"></h1>', '<p id="doorTag" class="tag"></p>').replace(/<h2 id="name">([\s\S]*?)<\/h2>/, '<h1 id="name">$1</h1>') });
  putPic(og, ({ id: r[11], name: r[0], line: `${md(r[3])} 0시`, sub: gs.length ? gs[0][1] : occ, year: r[2], spec: { kind: 's', star: { y: r[2], label: r[0] } } }));
}
// ---------- the first page: the names, already standing there before any script
// what only this tree shows, one tap from the door: each line is the finding itself, as the page it leads to says it
const foundSays = (() => { const f = path.join(OUT, 'found/index.html'); const m = fs.existsSync(f) && /<title>([^|<]+?)\s*\|/.exec(fs.readFileSync(f, 'utf8')); return m ? m[1] : ''; })(), nTwins = D.twins;
const doorMore = (root) => [[`twins/`, `생년월일까지 같은 스타 ${nTwins}쌍`, '순위에는 없고, 생일에 세워야 보이는 것'], ...(foundSays ? [[`found/`, foundSays.replace(/십 대/g, '십\u00a0대').replace(/([가-힣\d,]+) 명/g, '$1\u00a0명'), '제 이름으로 순위에 오른 사람만 센 것']] : []), [`all/`, '모든 이름의 생일 달력', `스타 ${N(called.length)}명, 그룹 ${D.groups.length}그루`]].map(([u, t, s]) => `<a class="row" href="${root}${u}"><span>${t}<small>${s}</small></span><i aria-hidden="true">→</i></a>`).join('');
const doors = D.door.map((i) => D.groups[i]), solo = (D.doorS || []).map((i) => S[i]), nm = (g) => (g[2] && g[2].length <= 3 ? g[2] : g[1]);
page('', { title: '동갑내기: 스타도 엄마도, 생일 0시에 켜지는 나무', desc: `가족, 연인, 친구, ${[...doors.map(nm), ...solo.map((r) => r[0])].join(', ')} 같은 스타까지 태어난 해의 나이테에 함께 세워요. 누구든 생일 0시가 되면 그 사람의 나이테가 밝아지고, 그 순간에 서 있던 그림을 받아요. ${TAIL}`, og: 'og.jpg', view: 'door',
  ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '동갑내기 同甲', applicationCategory: 'EntertainmentApplication', operatingSystem: 'Any', inLanguage: Object.keys(LANGS), description: L.tag, ...(SITE ? { url: SITE } : {}), isBasedOn: D.src },
  body: (h, root) => { for (const [id, t] of [['doorTag', L.tag], ['doorHint', L.doorHint], ['doorNote', L.unoff]]) h = fill(h, id, esc(t)); h = h.replace('<button id="doorDay" class="row strong" type="button"><span></span>', `<button id="doorDay" class="row strong" type="button"><span>${esc(L.dayRow)}</span>`); h = h.replace(/<nav id="doorMore"([^>]*) hidden><\/nav>/, (m, a) => `<nav id="doorMore"${a}>${doorMore(root)}</nav>`); return h.replace('<section id="door" class="door" hidden>', '<section id="door" class="door">').replace('<div id="gates" class="gates"></div>', `<div id="gates" class="gates">${doors.map((g, k) => `<a class="gate" href="${root}g/${encodeURIComponent(g[14])}/"><b style="font-size:min(${k ? 27 : 30}vw,150px)">${esc(nm(g))}</b><span>${esc(g[1])} 멤버의 생일 자정</span></a>`).join('')}${solo.map((r) => `<a class="gate" href="${root}s/${encodeURIComponent(r[12])}/"><b style="font-size:min(27vw,150px)">${esc(r[0])}</b><span>${esc(r[0])} 생일 자정</span></a>`).join('')}</div>`); } });
{ const g = doors[0], ms = g[11].map((i) => S[i]); const home = ({ id: g[0], name: '스타도 엄마도, 생일 0시에 켜지는 나무', line: 'AI가 부른 이름, 이제 내가 불러요', sub: '', year: 1994, spec: { kind: 'g', members: ms.map((r) => ({ y: r[2], label: r[0] })), fans: [{ y: 1969, label: '엄마' }, { y: 1988, label: '나' }], evY: 1994 } }); putPic('og.jpg', home); putPic('og.png', home, 'png'); }
// ---------- born on the very same day: a finding of its own, with the week's count and the page on GenRank beside every name
const born = new Map(); for (const [r, i] of called) (born.get(r[2] + r[3]) || born.set(r[2] + r[3], []).get(r[2] + r[3])).push([r, i]);
// the pair both of whom AI named most comes first: a member counts with the answers their group stands in
const known = ([r, i]) => r[7] + Math.max(0, ...(groupsOf.get(i) || []).map((g) => g[7])), w8 = (a) => Math.min(...a.map(known)) * 3 + a.reduce((s, x) => s + known(x), 0), twins = [...born.values()].filter((a) => a.length > 1).sort((a, b) => w8(b) - w8(a)), glink = (slug, n) => `<a href="${esc(D.src + (slug ? 'e/' + encodeURIComponent(slug) : ''))}" rel="noopener" aria-label="GenRank에서 ${esc(n)} 보기">GenRank ↗</a>`, who = ([r, i]) => { const g = (groupsOf.get(i) || []).slice().sort((a, b) => b[7] - a[7])[0]; return [g ? g[1] : D.occ[r[10]] || '', r[7] ? `AI 답 ${r[7]}편 ${glink(r[6] || r[13], r[0])}` : g && g[7] ? `그룹이 AI 답 ${g[7]}편에 ${glink(g[5], g[1])}` : r[9] & 1 ? `${week} 주 순위에 오름 ${glink(r[6] || r[13], r[0])}` : g ? `${week} 주 순위에 오른 그룹 ${glink(g[5], g[1])}` : ''].filter(Boolean).join(' · '); };
const pairOf = (a) => a.map(([r]) => r[0]).join('와 ').replace(/([가-힣])와 /g, (m, c) => c + ((c.charCodeAt(0) - 0xAC00) % 28 ? '과 ' : '와 '));
page('twins/', { title: `생년월일까지 같은 스타 ${twins.length}쌍: ${twins.slice(0, 3).map(pairOf).join(', ')} | 동갑내기`, desc: `${week} 주 AI 답이나 GenRank 순위에 나온 스타와 그룹 멤버 ${N(called.length)}명을 생일에 세웠더니 ${twins.length}쌍이 같은 해 같은 날에 태어났어요. ${twins.slice(0, 5).map((a) => `${pairOf(a)}(${a[0][0][2]}년 ${md(a[0][0][3])})`).join(', ')}. ${TAIL}`, og: 'twins/og.jpg', view: 'list',
  body: (h, root) => h.replace(/<section id="door"[\s\S]*?<\/footer>/, `<article class="list twins"><h1>생년월일까지<br>같은 스타</h1><p class="lead">${week} 주 AI 답이나 GenRank 순위에 나온 스타와 그룹 멤버 ${N(called.length)}명을 태어난 날에 세웠더니, ${twins.length}쌍이 같은 해 같은 날에 태어났어요.${twins.some((a) => a.length > 2) ? ' 그중에는 셋이 같은 날도 있어요.' : ''} 순위에는 생일이 없어서, 이름을 생일에 세워야 보여요.</p>${twins.map((a) => `<section><p class="day">${a[0][0][2]}년 ${md(a[0][0][3])}</p><h2>${a.map(([r]) => spage(r, root)).join(' <i>=</i> ')}</h2><p class="small">${a.map(([r, i]) => `${esc(r[0])}: ${who([r, i])}`).join('<br>')}</p></section>`).join('')}<p class="small">${src} 생일은 ${esc(D.made.slice(0, 10))}에 받은 자료예요.</p><p class="small">${esc(L.note)}</p></article>`).replace(/<script type="module"[^>]*><\/script>/, '').replace(/<label class="lang">[\s\S]*?<\/label>/, '').replace(/<div id="sheet"[\s\S]*?<\/div>\s*<\/div>/, '').replace(/<p id="state"[^>]*><\/p>/, '') });
{ const a = twins[0], r = a[0][0]; putPic('twins/og.jpg', { id: r[11], name: pairOf(a).replace(/([와과]) /, '$1 '), line: '생년월일이 같은 동갑', sub: `같은 스타가 ${twins.length}쌍`, year: r[2], spec: { kind: 's', star: { y: r[2], label: a.map(([x]) => x[0]).join(' · ') } } }); }
// ---------- everyone, on one page
const months = Array.from({ length: 12 }, (_, m) => called.filter(([r]) => +r[3].slice(0, 2) === m + 1).map(([r]) => r)), named = D.groups.filter((g) => g[6]), rest = D.groups.filter((g) => !g[6]);
page('all/', { title: `이름 ${N(called.length)}개의 생일 달력과 그룹 ${D.groups.length}그루 | 동갑내기`, desc: `${week} 주 AI 답이나 GenRank 순위에 나온 스타와 그룹 멤버 ${N(called.length)}명의 생일을 달마다, 그룹 ${D.groups.length}곳의 나무를 가나다순으로 적었어요. ${TAIL}`, og: 'og.jpg', view: 'list',
  body: (h, root) => h.replace(/<section id="door"[\s\S]*?<\/footer>/, `<article class="list"><h1>모든 이름</h1><p>${week} 주 AI 답이나 GenRank 순위에 나온 스타와, 그 그룹의 멤버예요. 가나다와 날짜 순서이고, 순위가 아니에요.</p><h2>${week} 주 AI 답이나 순위에 나온 그룹 ${named.length}</h2><p class="small">${src}</p><p>${named.map((g) => gpage(g, root)).join(' · ')}</p>${months.map((a, m) => `<h2>${m + 1}월 생일 ${a.length}</h2><p>${a.map((r) => `<span>${+r[3].slice(3)}일 ${spage(r, root)}</span>`).join(' ')}</p>`).join('')}<h2>그 밖의 그룹 ${rest.length}</h2><p>${rest.map((g) => gpage(g, root)).join(' · ')}</p><h2>영화, 책, 게임까지</h2><p><a href="${root}twins/">생년월일까지 같은 스타</a> · <a href="${root}tree/">AI가 이번 주에 추천한 모든 이름의 나무</a> · <a href="${root}found/">이 나무에서만 보이는 것</a> · <a href="${root}about/">만든 방법</a></p><p class="small">${src}</p><p class="small">${esc(L.note)}</p></article>`).replace(/<script type="module"[^>]*><\/script>/, '').replace(/<label class="lang">[\s\S]*?<\/label>/, '').replace(/<div id="sheet"[\s\S]*?<\/div>\s*<\/div>/, '').replace(/<p id="state"[^>]*><\/p>/, '') });
// links sent from the tree this page had before: /#we=_na.1998-_eomma.1974 is read by app.js and stands on the new tree
if (SITE && fs.existsSync(path.join(OUT, 'sitemap.xml'))) { const at = path.join(OUT, 'sitemap.xml'), was = fs.readFileSync(at, 'utf8'), more = pages.map(([rel]) => `<url><loc>${esc(SITE + encodeURI(rel))}</loc><lastmod>${D.week}</lastmod></url>`).filter((u) => !was.includes(u.slice(0, u.indexOf('</loc>')) + '</loc>')).join('\n'); fs.writeFileSync(at, was.replace('</urlset>', more + '\n</urlset>')); }
// flat colours need no more than 64 tones: the pictures weigh a quarter
const uniq = (k) => new Set(pages.map((p) => p[k])).size;
fs.writeFileSync(path.join(OUT, 'app/pages.json'), JSON.stringify({ pages: pages.length, titles: uniq(1), descriptions: uniq(2), pictures: uniq(3), groups: D.groups.length, stars: called.length, week: D.week }));
console.log(`star pages: ${pages.length} (${D.groups.length} groups, ${called.length} stars), ${uniq(1)} titles, ${uniq(2)} descriptions, ${uniq(3)} pictures`);
