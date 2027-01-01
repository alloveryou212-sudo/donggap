// Real browsers open the star page: the group's tree and the wait, the midnight (as a preview and as the clock really passing it), a fan's ring,
// the picture, another star, six languages, a clock set ahead, a slow phone on a slow line, and a line that breaks.
// usage: node test/star-shots.mjs <out-dir>    (serves star/ itself; pictures and report.json go to the out-dir)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import { chromium, webkit, devices } from 'playwright';
const OUT = process.argv[2] || 'out/star-shots'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = path.resolve(process.env.SITE_DIR || 'dist'), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
let hold = null, dated = true, asked = [];
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith(path.sep)) f += 'index.html'; if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (!dated) res.sendDate = false; asked.push(path.basename(f));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  if (hold && hold.test(f)) { res.writeHead(503); res.end('held'); return; }
  const ext = path.extname(f), zip = /\.(html|js|css|json)$/.test(f) && /gzip/.test(req.headers['accept-encoding'] || ''), body = fs.readFileSync(f);      // text goes compressed, as hosts send it
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store', ...(zip ? { 'Content-Encoding': 'gzip' } : {}) }); res.end(zip ? zlib.gzipSync(body) : body);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}/`;
const checks = [], notes = [], check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: String(detail).slice(0, 700) }); if (!ok) console.log('FAIL', name, '|', String(detail).slice(0, 300)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.env.ONLY ? process.env.ONLY.split(',') : null, want = (n) => !only || only.includes(n);
const DEV = [
  ['iphone', webkit, { ...devices['iPhone 14'] }],
  ['android', chromium, { ...devices['Pixel 7'] }],
  ['se', webkit, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ['desktop', chromium, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
  ['still', chromium, { ...devices['Pixel 7'], reducedMotion: 'reduce' }],
].filter(([n]) => want(n));
const reduce = (o) => o.reducedMotion === 'reduce';
const measure = (page) => page.evaluate(() => ({ tree: Math.round(document.querySelector('#cv').getBoundingClientRect().bottom), treeW: Math.round(document.querySelector('#cv').getBoundingClientRect().width), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, vh: innerHeight, pill: Math.round(document.querySelector('#bPrev').getBoundingClientRect().bottom), small: Math.min(...[...document.querySelectorAll('p, button, a, small, select')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))), tap: [...document.querySelectorAll('button, select, a.row')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.id || e.textContent.slice(0, 20)), fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight).join(', '), cv: (() => { const c = document.querySelector('#cv'), x = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return [c.width, c.height, x[3]]; })() }));
const tools = (page, label) => {
  const txt = (sel) => page.locator(sel).first().textContent(), phase = () => page.locator('#app').getAttribute('data-phase');
  const ready = () => page.waitForFunction(() => document.querySelector('#name') && document.querySelector('#name').textContent.length > 0, null, { timeout: 20000 });
  const open = async (q, h = '') => { await page.goto(BASE + '?' + q + h); await ready(); await page.evaluate(() => document.fonts.ready); await page.waitForLoadState('networkidle'); await sleep(350); };
  return { txt, phase, ready, open, shot: (name) => page.screenshot({ path: path.join(OUT, `${label}-${name}.png`) }), top: () => page.evaluate(() => scrollTo(0, 0)) };
};
const keepCard = async (page, name) => { const data = await page.evaluate(() => document.querySelector('canvas.card').toDataURL('image/png')); fs.writeFileSync(path.join(OUT, name), Buffer.from(data.split(',')[1], 'base64')); };
const WAIT = 'now=2027-01-02T10:00:00%2B09:00&lang=ko', BTS = '#g=Q13580495', JISOO = '#s=Q27655361';
for (const [label, engine, opts] of DEV) {
  const browser = await engine.launch(), context = await browser.newContext({ ...opts, locale: 'ko-KR', timezoneId: label === 'desktop' ? 'America/Sao_Paulo' : 'Asia/Seoul' }), page = await context.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const { txt, phase, open, shot, top } = tools(page, label);
  try {
    // 0. the door: two names fill the screen, and a tap plays the midnight, asks who was there, and gives the picture
    const doorReady = async (q) => { await page.goto(BASE + '?' + q); await page.waitForSelector('.gate b', { timeout: 20000 }); await page.evaluate(() => document.fonts.ready); await sleep(700); };
    await doorReady(WAIT); const gate = await page.evaluate(() => ({ vh: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, names: [...document.querySelectorAll('.gate')].map((g) => { const b = g.querySelector('b'), r = document.createRange(); r.selectNodeContents(b); const q = r.getBoundingClientRect(); return [b.textContent, Math.round(parseFloat(getComputedStyle(b).fontSize)), Math.round(q.left), Math.round(q.right), Math.round(g.getBoundingClientRect().bottom), g.querySelector('span').textContent]; }), note: Math.round(document.querySelector('#doorNote').getBoundingClientRect().bottom), text: document.querySelector('#doorNote').textContent, tag: document.querySelector('#doorTag').textContent }));
    check(`${label}: two names open the page, each as large as its field`, gate.names.length === 2 && gate.names[0][0] === 'BTS' && gate.names[1][0] === '리센느' && gate.names.every((n) => n[1] >= 90 && n[2] >= 0), JSON.stringify(gate));
    check(`${label}: both names and the line that says it is unofficial are on the first screen`, gate.note <= gate.vh + 1 && /비공식/.test(gate.text) && gate.sw <= gate.cw + 1, JSON.stringify(gate)); await shot('00-door');
    await page.locator('.gate').nth(1).click(); await sleep(reduce(opts) ? 500 : 1500);
    check(`${label}: a tap plays that group's midnight at once, as a preview that says when the real one is`, /^미리 보기 · 진짜 자정까지 \d+일$/.test(await txt('#kicker')) && ['count', 'wrap', 'after'].includes(await phase()), (await txt('#kicker')) + ' | ' + (await phase()) + ' | ' + (await txt('#when'))); await sleep(reduce(opts) ? 2500 : 3.4e3 + 7000 - 1500 + 4300 + 1100);
    check(`${label}: after the scene the page asks who was there`, await page.locator('#sheet').isVisible() && (await txt('#shT')) === '리센느에게' && (await page.locator('.panel textarea').count()) === 1, await txt('#shT')); await shot('00b-join');
    await page.locator('.field input').nth(0).fill('포동'); await page.locator('.field input').nth(1).fill('1998'); await page.locator('.panel .row.strong').click(); await sleep(700);
    check(`${label}: and gives the picture`, await page.locator('canvas.card').isVisible(), await txt('#shT')); await shot('00c-picture'); if (label === 'iphone') await keepCard(page, 'iphone-card-rescene.png');
    await page.locator('#shX').click(); await page.goBack(); await sleep(500); check(`${label}: going back returns to the two names`, await page.locator('.gate').first().isVisible());
    { const back = await txt('#doorBack span'), run1 = await txt('#doorSoon .run'), at = await page.locator('#doorBack').getAttribute('href'); await sleep(1300); const run2 = await txt('#doorSoon .run').catch(() => '');
      check(`${label}: the first screen now leads back to one's own tree`, await page.locator('#doorBack').isVisible() && back.startsWith('포동') && /리센느/.test(back) && at.startsWith('#g='), back + ' ' + at);
      check(`${label}: and the nearest real midnight's clock runs on it`, await page.locator('#doorSoon').isVisible() && (run1 === '' || (/^\d\d:\d\d:\d\d$/.test(run1) && run1 !== run2)), (await txt('#doorSoon span')) + ' | ' + run1 + ' ' + run2); await shot('00e-door-again'); }
    await page.evaluate(() => localStorage.clear());
    for (const l of ['en', 'es', 'ja', 'id', 'pt']) { await page.goto('about:blank'); await doorReady(WAIT.replace('lang=ko', 'lang=' + l)); const g2 = await page.evaluate(() => ({ vh: innerHeight, n: Math.round(document.querySelector('#doorNote').getBoundingClientRect().bottom), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, names: [...document.querySelectorAll('.gate b')].map((b) => b.textContent + ' ' + getComputedStyle(b).fontSize) })); check(`${label}: ${l}: the two names fit`, g2.sw <= g2.cw + 1 && g2.n <= g2.vh + 1, JSON.stringify(g2)); if (label === 'iphone' && l === 'en') await shot('00d-door-en'); }
    { const asked = []; const on = (r) => asked.push(r.url().split('/').pop()); page.on('request', on); await page.goto('about:blank'); await open(WAIT, BTS + '&f=' + encodeURIComponent('뽀뽀쟁') + '.1998'); await sleep(900); const got = asked.filter((f) => /-more/.test(f)).length; asked.length = 0; await page.goto('about:blank'); await open(WAIT, BTS + '&f=' + encodeURIComponent('지민') + '.1998'); await sleep(600);
      check(`${label}: a nickname with a rare letter brings the rest of the letters, and only then`, got === 2 && !asked.some((f) => /-more/.test(f)), got + ' ' + asked.filter((f) => /more|have/.test(f)).join(',')); page.off('request', on); }
    await page.goto('about:blank');
    // 1. a group's tree: BTS, seven people on five rings, and the next birthday midnight of theirs
    await open(WAIT, BTS);
    check(`${label}: the tree is BTS's, seven on five rings`, (await txt('#name')) === '방탄소년단' && /7명, 나이테 5줄/.test(await txt('#sub')), (await txt('#name')) + ' | ' + (await txt('#sub')));
    check(`${label}: it says whose birthday comes next, when, in Korean time, and how long is left`, /^제이홉 · 2월 18일 0시 \(한국 시각\)/.test(await txt('#when')) && /^46일1[34]:\d\d:\d\d/.test(await txt('#clock')), (await txt('#when')) + ' | ' + (await txt('#clock')));
    if (label === 'desktop') check(`${label}: a viewer elsewhere also reads it in their own time`, /내 시각으로는/.test(await txt('#when')), await txt('#when'));
    check(`${label}: what AI said of the name stands beside a link to GenRank`, /AI 답 635편 가운데 57편/.test(await txt('#ai')) && (await page.locator('#ai a').getAttribute('href')).startsWith('https://www.genrank.com/ko-kr/e/'), await txt('#ai'));
    check(`${label}: the nearest midnight of all is one tap away`, /(오늘 생일|가장 가까운 자정) · 1월 \d일/.test(await txt('#bSoon')), await txt('#bSoon'));
    const fit = await measure(page);
    check(`${label}: nothing runs off the side`, fit.sw <= fit.cw + 1, JSON.stringify(fit));
    check(`${label}: the preview of the midnight is on the first screen`, fit.pill <= fit.vh, JSON.stringify(fit));
    check(`${label}: the whole tree is on the first screen`, fit.tree <= fit.vh + 1, `${fit.tree} of ${fit.vh}, ${fit.treeW} wide`);
    check(`${label}: the web fonts are in use and the smallest type is 13px or more`, /DG Gothic/.test(fit.fonts) && fit.small >= 13, JSON.stringify(fit));
    check(`${label}: everything to tap is 44px tall or more`, fit.tap.length === 0, fit.tap.join(', '));
    check(`${label}: the tree is drawn`, fit.cv[2] === 255, JSON.stringify(fit.cv));
    await shot('01-wait');
    // 2. those who stand here too: me (a name and a year), then mother (with a birthday). All kept on this device
    const plant = async (n, y, d) => { await page.locator('.field input').nth(0).fill(n); await page.locator('.field input').nth(1).fill(y); if (d) await page.locator('.field input').nth(2).fill(d); await page.locator('.panel .row.strong').click(); await sleep(350); };
    await page.locator('#bMe').scrollIntoViewIfNeeded(); await page.locator('#bMe').click(); await sleep(500); await plant('포동', '1995'); await page.locator('#shX').click(); await sleep(250);
    check(`${label}: a fan born the same year as a member is told so`, (await txt('#mine')) === '포동의 자리는 1995년 테. 같은 테에 선 동갑: 지민, 뷔.', await txt('#mine'));
    await top(); await sleep(200); await shot('03-with-me');
    // 3. the midnight, as a preview
    await page.locator('#bPrev').click(); await sleep(reduce(opts) ? 300 : 2500);
    check(`${label}: before the midnight the picture is not offered yet`, !(await page.locator('#bCard').isVisible()));
    if (!reduce(opts)) { check(`${label}: the last seconds are counted large`, /^[1-5]$/.test(await txt('#big')) && await page.evaluate(() => document.querySelector('#big').classList.contains('on')), await txt('#big')); await shot('04-count'); await sleep(2500 + 3000); await shot('05-wrap'); check(`${label}: as the light goes round, the large name is the one whose birthday it is`, (await txt('#name')) === '제이홉', await txt('#name')); await sleep(4000 + 2300); } else await sleep(2200);
    check(`${label}: after the midnight the member's ring is lit`, (await txt('#count')) === '제이홉의 1994년 나이테가 밝아졌어요.' && (await txt('#clock')) === '서른세 번째 생일' && (await phase()) === 'after' && await page.locator('#bCard').isVisible(), (await txt('#count')) + ' | ' + (await txt('#clock')) + ' | ' + (await phase()));
    check(`${label}: a preview says it is a preview`, /^미리 보기/.test(await txt('#kicker')), await txt('#kicker'));
    await shot('06-after');
    // 4. the picture
    await page.locator('#bCard').scrollIntoViewIfNeeded(); await page.locator('#bCard').click(); await sleep(700);
    const card = await page.evaluate(() => { const c = document.querySelector('canvas.card'); return { w: c.width, h: c.height, bytes: c.toDataURL('image/png').length, note: document.querySelector('.panel p').textContent }; });
    check(`${label}: the picture is drawn at 1080 by 1350 and says it is a preview`, card.w === 1080 && card.h === 1350 && card.bytes > 40000 && /미리 본 그림/.test(card.note), JSON.stringify(card));
    await shot('07-card'); if (label === 'iphone' || label === 'android') await keepCard(page, `${label}-card.png`);
    await page.locator('#shX').click(); await sleep(300); await top(); await page.locator('#bPrev').click(); await sleep(400);
    check(`${label}: back to now, the time left is shown again`, (await phase()) === 'wait' && (await txt('#name')) === '방탄소년단' && /^46일/.test(await txt('#clock')), (await phase()) + ' | ' + (await txt('#clock')));
    // 4b. mother stands on the same tree, and her midnight is the same scene
    await page.locator('#bMe').scrollIntoViewIfNeeded(); await page.locator('#bMe').click(); await sleep(400); await plant('엄마', '1969', '1350'); const bad = await page.locator('.msg').textContent(); await plant('엄마', '1969', '0127'); await shot('02-folks-sheet');
    check(`${label}: a date that does not exist is turned back with a word`, /네 자리로/.test(bad), bad);
    check(`${label}: names and birthdays stay on the device`, await page.evaluate(() => localStorage.getItem('dg-folks') === JSON.stringify([{ n: '포동', y: 1995 }, { n: '엄마', y: 1969, d: '01-27' }])), await page.evaluate(() => localStorage.getItem('dg-folks')));
    const says = await page.locator('.panel p').allTextContents(); await page.locator('.tick input').check(); const says2 = await page.locator('.panel p').allTextContents(); await page.locator('.tick input').uncheck();
    check(`${label}: the page says what the link carries, with and without birthdays`, says.some((x) => /생일 날짜는 빼고/.test(x)) && says2.some((x) => /생일 날짜가 들어가요/.test(x)), says2.at(-1));
    await page.locator('.folks .who', { hasText: '엄마' }).click(); await sleep(reduce(opts) ? 2600 : 5000 + 7000 + 2300);
    check(`${label}: mother's midnight is the same scene`, (await txt('#name')) === '엄마' && (await txt('#count')) === '엄마의 1969년 나이테가 밝아졌어요.' && (await txt('#clock')) === '쉰여덟 번째 생일' && /^엄마 · 1월 27일 0시/.test(await txt('#when')) && !/한국 시각/.test(await txt('#when')), [await txt('#name'), await txt('#when'), await txt('#clock'), await txt('#count'), await txt('#mine')].join(' | '));
    await shot('06b-mother'); await page.locator('#bCard').scrollIntoViewIfNeeded(); await page.locator('#bCard').click(); await sleep(600); if (label === 'iphone') await keepCard(page, 'iphone-card-mother.png'); await page.locator('#shX').click(); await sleep(250);
    await top(); await page.locator('#bPrev').click(); await sleep(400); check(`${label}: then mother's birthday is the next midnight of this tree`, /^엄마 · 1월 27일/.test(await txt('#when')), await txt('#when'));
    // 5. another name: found by typing, and the page takes the colour of that star's year
    await page.locator('#bFind').scrollIntoViewIfNeeded(); await page.locator('#bFind').click(); await sleep(400); await page.locator('.field input').fill('에스파'); await sleep(200); notes.push(`${label}: typing 에스파 finds: ${(await page.locator('.hits b').allTextContents()).join(', ')}`); await page.locator('.field input').fill('winter'); await sleep(300); await shot('08-find');
    const hits = await page.locator('.hits b').allTextContents(); check(`${label}: a name is found by typing, in Latin letters too`, hits.includes('윈터'), hits.join(','));
    await page.locator('.hits button', { hasText: '윈터' }).first().click(); await sleep(1300);
    const colour = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    check(`${label}: another star, another single colour`, (await txt('#name')) === '윈터' && colour !== 'rgb(42, 68, 150)', (await txt('#name')) + ' ' + colour);
    check(`${label}: a star's tree leads to the group's`, /그룹 나무: /.test(await txt('#others')), await txt('#others'));
    await top(); await shot('09-winter');
    // 6. a star's own tree: the ring of the new year closes round it. The clock really passes midnight while the page is open
    if (label === 'iphone' || label === 'still') {
      await page.goto('about:blank'); await open('now=2027-01-02T23:59:53%2B09:00&lang=ko', JISOO); await sleep(reduce(opts) ? 9000 : 7000 + 7000 + 2600);
      check(`${label}: when the clock passes midnight the ring closes by itself`, (await phase()) === 'after' && (await txt('#count')) === '서른두 번째 나이테가 둘러졌어요.', (await txt('#count')));
      await shot('10-crossed');
    }
    // 7. the day a group began: the whole tree grows a ring
    await page.goto('about:blank'); await open('now=2027-06-13T09:00:00%2B09:00&lang=ko', BTS);
    check(`${label}: on the day the group began the tree has grown a ring`, (await phase()) === 'after' && (await txt('#count')) === '열네 번째 나이테가 둘러졌어요.' && /그룹이 시작한 날 · 6월 13일/.test(await txt('#when')), (await txt('#count')) + ' | ' + (await txt('#when')));
    await shot('11-began');
    // 8. the same page in the other five languages: nothing runs off the side, the tree stays on the first screen
    for (const [l, name, zone] of [['en', 'BTS', /Korean time/], ['es', 'BTS', /hora de Corea/], ['ja', 'BTS', /韓国時間/], ['id', 'BTS', /waktu Korea/], ['pt', 'BTS', /horário da Coreia/]]) {
      await page.goto('about:blank'); await open(`now=2027-02-18T09:00:00%2B09:00&lang=${l}`, BTS); const m2 = await measure(page);
      check(`${label}: ${l}: the birthday reads in that language and fits`, (await page.evaluate(() => document.documentElement.lang)) === l && zone.test(await txt('#when')) && (await txt('#name')) === 'J-Hope' && m2.sw <= m2.cw + 1 && m2.pill <= m2.vh, [await txt('#kicker'), await txt('#when'), await txt('#clock'), await txt('#count'), m2.sw + '/' + m2.cw, m2.tree + '/' + m2.vh].join(' | '));
      if (label === 'iphone' || label === 'se') await shot(`12-${l}`);
      if (label === 'iphone') { await page.locator('#bCard').scrollIntoViewIfNeeded(); await page.locator('#bCard').click(); await sleep(500); await keepCard(page, `card-${l}.png`); await page.locator('#shX').click(); await sleep(200); }
      await page.goto('about:blank'); await open(`now=2027-01-02T10:00:00%2B09:00&lang=${l}`, BTS); const m3 = await measure(page);
      check(`${label}: ${l}: the wait fits`, m3.sw <= m3.cw + 1 && m3.pill <= m3.vh && m3.tree <= m3.vh + 1, [await txt('#when'), await txt('#clock'), m3.sw + '/' + m3.cw, m3.tree + '/' + m3.vh].join(' | '));
      if (label === 'iphone') await shot(`13-${l}-wait`);
    }
    // 8b. a tree that came by a link: those on it stand there before anything is typed
    await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await open(WAIT, BTS + '&f=%EB%AF%BC%EC%88%98.1994,Ana.1997.0301');
    check(`${label}: those who came with the link stand on the tree`, /민수, Ana/.test(await txt('#mine')) && (await txt('#name')) === '방탄소년단', await txt('#mine')); if (label === 'iphone') await shot('14-link');
    // 8c. pages with addresses of their own, and a link of the family tree that stood here before
    await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await page.goto(BASE + 'g/rescene/?' + WAIT); await page.waitForFunction(() => document.querySelector('#clock').textContent.length > 0); await sleep(900);
    check(`${label}: a group's own address opens its tree`, (await txt('#name')) === '리센느' && /리센느 멤버 생일과 나이테/.test(await page.title()) === false && (await phase()) === 'wait', (await txt('#name')) + ' | ' + (await page.title())); if (label === 'iphone' || label === 'desktop') await shot('15-rescene-page');
    await page.goto('about:blank'); await page.goto(BASE + 's/jisoo/?' + WAIT); await page.waitForFunction(() => document.querySelector('#clock').textContent.length > 0); await sleep(900); check(`${label}: a star's own address opens their tree`, (await txt('#name')) === '지수' && /블랙핑크/.test(await txt('#others')), (await txt('#name')) + ' | ' + (await txt('#others')));
    await page.goto('about:blank'); await page.goto(BASE + '?' + WAIT + '#we=_na.1998-_eomma.1974'); await page.waitForFunction(() => document.querySelector('#clock').textContent.length > 0); await sleep(700); check(`${label}: a link of the earlier family tree stands on this one`, /나, 엄마/.test(await txt('#mine')), await txt('#mine'));
    await page.goto('about:blank'); await page.goto(BASE + 'all/'); await sleep(500); const all = await page.evaluate(() => ({ n: document.querySelectorAll('.list a').length, w: document.querySelector('.list p').getBoundingClientRect().width, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })); check(`${label}: the page of every name`, all.n > 1200 && all.w >= Math.min(560, all.cw - 50) && all.sw <= all.cw + 1, JSON.stringify(all)); if (['iphone', 'desktop'].includes(label)) await shot('16-all');
    await page.goto(BASE + 'twins/'); await sleep(500); const tw = await page.evaluate(() => ({ n: document.querySelectorAll('.twins section').length, h: document.querySelector('.twins h1').textContent, gr: document.querySelectorAll('.twins a[href*="genrank.com"]').length, w: document.querySelector('.twins .lead').getBoundingClientRect().width, h1: document.querySelector('.twins h1').getBoundingClientRect().height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })); check(`${label}: the page of stars born the very same day`, tw.n >= 20 && tw.gr >= 20 && tw.w >= Math.min(560, tw.cw - 50) && tw.h1 < 260 && tw.sw <= tw.cw + 1, JSON.stringify(tw)); if (['iphone', 'desktop'].includes(label)) await shot('17-twins');
    // 9. the line breaks: the first tree stands while the others are asked for again; with nothing at all the page says so
    hold = /data\.json$/; await page.goto('about:blank'); await page.goto(BASE + '?' + WAIT + BTS); await sleep(1800);
    check(`${label}: when only the first tree has come, it stands and the page says the others have not`, (await txt('#name')) === '방탄소년단' && /다른 이름들은 아직/.test(await txt('#state')), (await txt('#name')) + ' | ' + (await txt('#state')));
    hold = /\.json$/; await page.goto('about:blank'); await page.goto(BASE + '?' + WAIT + BTS); await sleep(1800);
    check(`${label}: when nothing comes the page says so and offers to try again`, /불러오지 못했어요/.test(await txt('#state')) && (await page.locator('#state button').count()) === 1, await txt('#state'));
    hold = null; await page.locator('#state button').click(); await sleep(1500);
    check(`${label}: trying again brings the tree`, (await txt('#name')) === '방탄소년단' && (await txt('#state')) === '', (await txt('#name')) + ' | ' + (await txt('#state')));
    check(`${label}: no script error`, errors.filter((e) => !/503|Failed to load resource/.test(e)).length === 0, errors.join(' | '));
  } catch (e) { check(`${label}: the walk finished`, false, e.stack || e); hold = null; try { await shot('99-broke'); } catch { /* closed */ } }
  await browser.close();
}
// 9b. without a script: the words are there
if (want('plain')) { const browser = await webkit.launch(), context = await browser.newContext({ ...devices['iPhone 14'], javaScriptEnabled: false }), page = await context.newPage(); for (const [u, re] of [['', /BTS[\s\S]*리센느/], ['g/bts/', /방탄소년단[\s\S]*제이홉 1994년 2월 18일/], ['s/jisoo/', /지수[\s\S]*1월 3일/]]) { await page.goto(BASE + u); const body = await page.locator('body').innerText(); check(`plain: /${u} reads without a script`, re.test(body.replace(/\s+/g, ' ')), body.replace(/\s+/g, ' ').slice(0, 300)); await page.screenshot({ path: path.join(OUT, `plain-${u.split('/')[1] || 'home'}.png`) }); } await browser.close(); }
// 9c. 한마디: words for the one whose birthday it is, on the picture, in the link, and from hand to hand
for (const [label, engine, opts] of [['iphone', webkit, { ...devices['iPhone 14'] }], ['android', chromium, { ...devices['Pixel 7'] }], ['se', webkit, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['desktop', chromium, { viewport: { width: 1440, height: 900 } }]].filter(([l]) => want('words') || want('words-' + l))) {
  const browser = await engine.launch(), tag = `words ${label}`, AFTER = 'now=2027-02-18T00:00:20%2B09:00&lang=', errors = [], posted = [], outside = [];
  // another person: a browser of their own, with nothing in it
  const person = async () => { const context = await browser.newContext({ ...opts, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), page = await context.newPage(); await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__link = t; } }, configurable: true }); window.alert = () => { window.__ran = true; }; }); page.on('pageerror', (e) => errors.push(String(e))); page.on('request', (q) => { if (q.method() !== 'GET') posted.push(q.url()); if (!q.url().startsWith(BASE) && !/^(data|blob):/.test(q.url())) outside.push(q.url()); }); return { context, page, ...tools(page, 'words-' + label) }; };
  const write = async (page, w, n, y) => { if (w != null) await page.locator('.panel textarea').fill(w); if (n) { await page.locator('.field input').nth(0).fill(n); await page.locator('.field input').nth(1).fill(y); } await page.locator('.panel .row.strong').click(); await sleep(700); };
  const link = async (page) => { await page.evaluate(() => { window.__link = ''; }); await page.locator('.panel .row', { hasText: '이어 쓰는 링크 보내기' }).click(); await sleep(250); return page.evaluate(() => window.__link); };
  const fit = (page) => page.evaluate(() => { const p = document.querySelector('.panel'); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, pw: p.scrollWidth, pc: p.clientWidth, low: [...p.querySelectorAll('button, textarea, input')].filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.className + ':' + e.textContent.slice(0, 12)) }; }), fits = (f) => f.sw <= f.cw + 1 && f.pw <= f.pc + 1 && !f.low.length;
  const arrive = (url, q = AFTER + 'ko') => url.replace(/#/, '?' + q + '#');
  try {
    const a = await person(); await a.open(AFTER + 'ko', BTS);
    check(`${tag}: after the midnight one tap leads to writing to them`, (await a.txt('#bWord span')) === '제이홉에게 한마디', await a.txt('#bWord')); await a.page.locator('#bWord').click(); await sleep(400); await a.shot('1-write'); const f1 = await fit(a.page); check(`${tag}: the page to write on fits`, fits(f1), JSON.stringify(f1));
    await a.page.locator('.panel textarea').fill('가'.repeat(41)); await a.page.locator('.field input').nth(0).fill('포동'); await a.page.locator('.field input').nth(1).fill('1995'); await a.page.locator('.panel .row.strong').click(); check(`${tag}: words that are too long are turned back, not cut`, /40자까지/.test(await a.txt('.msg')) && (await a.page.locator('.panel textarea').inputValue()).length === 41, await a.txt('.msg'));
    await write(a.page, '태어나 줘서 고마워 💜', '포동', '1995'); check(`${tag}: the picture comes, with the words on it`, await a.page.locator('canvas.card').isVisible(), await a.txt('#shT')); await keepCard(a.page, `words-${label}-card.png`); await a.shot('2-picture');
    const l1 = await link(a.page), g1 = await a.page.evaluate(() => ({ note: document.querySelector('.panel').innerText, me: localStorage.getItem('dg-me'), w: localStorage.getItem('dg-words') })); check(`${tag}: the page says what the link carries and that it is not sent to the star`, /별명, 태어난 해, 한마디가 담겨요/.test(g1.note) && /직접 보내지지는 않아요/.test(g1.note), g1.note.slice(-200)); check(`${tag}: the link is the group's own address with the letter in it`, /\/g\/bts\/#w=[ab][\w-]+$/.test(l1) && l1.length < 300, l1);
    // the mother on this tree is nobody else's business
    await a.page.locator('#shX').click(); await a.page.evaluate(() => { const f = JSON.parse(localStorage.getItem('dg-folks')); f.push({ n: '엄마', y: 1969, d: '05-18' }); localStorage.setItem('dg-folks', JSON.stringify(f)); }); await a.page.reload(); await a.ready(); await sleep(500); check(`${tag}: the words are still there when the page is opened again`, (await a.txt('#bWord span')).startsWith('제이홉에게 쓴 한마디 1') && /태어나 줘서 고마워/.test(await a.txt('#bWord span')), await a.txt('#bWord span'));
    await a.page.locator('#bWord').click(); await sleep(300); const l1b = await link(a.page), inside = await a.page.evaluate(async (u) => { const m = await import(new URL('app/letter.js', document.querySelector('meta[name=root]').content === './' ? location.href.split(/[?#]/)[0] : new URL(document.querySelector('meta[name=root]').content, location.href)).href); return m.unpack(u.split('w=')[1]); }, l1b); check(`${tag}: a letter to a star never carries the family who stand on the same tree`, inside.list.length === 1 && !JSON.stringify(inside).includes('엄마'), JSON.stringify(inside));
    check(`${tag}: a rare letter in the words brings the rest of the page's letters`, await (async () => { const z = await person(); const got = []; z.page.on('request', (q) => { if (/-more\.woff2/.test(q.url())) got.push(q.url()); }); await z.open(AFTER + 'ko', BTS); await z.page.locator('#bWord').click(); await sleep(300); const before = got.length; await z.page.locator('.panel textarea').fill('낳'); await sleep(900); const typed = got.length === 2 && await z.page.evaluate(() => document.fonts.check("900 20px 'DG Gothic'", '낳')); await write(z.page, '엄마가 낳아 주신 뽀뽀쟁이', '포동', '1995'); await sleep(500); const ok = before === 0 && typed && got.length === 2 && await z.page.evaluate(() => document.fonts.check("900 20px 'DG Gothic'", '낳뽀쟁')); await z.context.close(); return ok; })());
    // the next fan
    const b = await person(); await b.page.goto(arrive(l1)); await b.page.waitForSelector('.letter .w', { timeout: 20000 }); await sleep(500); check(`${tag}: whoever gets the link reads the words first`, (await b.txt('#shT')) === '제이홉에게' && (await b.txt('.letter .w')) === '태어나 줘서 고마워 💜' && /포동 · 1995/.test(await b.txt('.letter span')), (await b.txt('#shT')) + ' | ' + (await b.txt('.letter'))); check(`${tag}: nothing that takes words away is pressed by an Enter on arrival`, await b.page.evaluate(() => !document.activeElement.classList.contains('x'))); await b.shot('3-letter'); const f2 = await fit(b.page); check(`${tag}: the letter fits`, fits(f2), JSON.stringify(f2));
    await b.page.locator('.panel .row.strong').click(); await sleep(300); await write(b.page, '오래오래 건강하게 노래해 줘요', '하루', '2001'); check(`${tag}: and adds their own, on a picture that names who wrote before`, await b.page.locator('canvas.card').isVisible()); await keepCard(b.page, `words-${label}-card-2.png`); const l2 = await link(b.page);
    const c = await person(); await c.page.goto(arrive(l2)); await c.page.waitForSelector('.letter .w', { timeout: 20000 }); await sleep(400); const w2 = await c.page.locator('.letter .w').allTextContents(); check(`${tag}: the third person reads both, in the order they were written`, w2.join('|') === '태어나 줘서 고마워 💜|오래오래 건강하게 노래해 줘요', w2.join('|')); await c.shot('4-letter-two');
    { const q = await person(); await q.page.goto(arrive(l2)); await q.page.waitForSelector('.letter .w', { timeout: 20000 }); await q.page.locator('#shX').click(); await q.page.evaluate(() => localStorage.setItem('dg-folks', JSON.stringify([{ n: '엄마', y: 1969, d: '05-18' }]))); await q.page.goto('about:blank'); await q.page.goto(l2.replace(/#/, '?now=2027-05-18T00:00:20%2B09:00&lang=ko#')); await q.page.waitForSelector('.letter .w', { timeout: 20000 }); await q.page.locator('#shX').click(); await sleep(300); const who = await q.txt('#mine'); check(`${tag}: on mother's night the fans of that letter do not stand on her tree`, (await q.txt('#name')) === '엄마' && !/하루|포동/.test(who), (await q.txt('#name')) + ' | ' + who); await q.context.close(); }
    await c.page.locator('.panel .row', { hasText: '이 자정 보기' }).click(); await sleep(1500); check(`${tag}: from the letter the midnight itself can be seen`, !(await c.page.locator('#sheet').isVisible()) && ['count', 'wrap', 'after'].includes(await c.phase()), await c.phase());
    // eight, then a ninth
    const many = await c.page.evaluate(async () => { const m = await import(new URL('app/letter.js', new URL(document.querySelector('meta[name=root]').content, location.href)).href); return m.pack({ k: 'Q21062263', Y: 2027, list: Array.from({ length: 8 }, (_, i) => ({ n: '팬' + (i + 1), y: 1990 + i, t: '축하해요 ' + (i + 1) })) }); }), jk = inside.k, d = await person(); const u8 = BASE + 'g/bts/?' + AFTER + 'ko#w=' + (jk === 'Q21062263' ? many : await c.page.evaluate(async ([t, k]) => { const m = await import(new URL('app/letter.js', new URL(document.querySelector('meta[name=root]').content, location.href)).href), L = m.unpack(t); return m.pack({ ...L, k }); }, [many, jk]));
    await d.page.goto(u8); await d.page.waitForSelector('.letter .w', { timeout: 20000 }); const f8 = await fit(d.page); check(`${tag}: eight people's words stand and can be scrolled through`, (await d.page.locator('.letter .w').count()) === 8 && fits(f8), JSON.stringify(f8)); await d.page.locator('.panel .row.strong').first().click(); await sleep(300); await write(d.page, '아홉 번째 축하', '아홉째', '1999'); const say9 = await d.page.locator('.panel').innerText(), l9 = await link(d.page); check(`${tag}: a ninth is told whose words the link leaves behind`, /먼저 쓴 팬1의 말은 빠져요/.test(say9), say9.slice(-240)); const e = await person(); await e.page.goto(arrive(l9)); await e.page.waitForSelector('.letter .w', { timeout: 20000 }); const w9 = await e.page.locator('.letter .w').allTextContents(); check(`${tag}: and the link carries the last eight`, w9.length === 8 && w9[0] === '축하해요 2' && w9[7] === '아홉 번째 축하', w9.join('|')); notes.push(`words ${label}: link with one person ${l1.length} characters, with nine written ${l9.length}`);
    // words that try to be something else
    const evil = '<img src=x onerror=alert(1)>', h = await person(); const ue = await c.page.evaluate(async ([t, k]) => { const m = await import(new URL('app/letter.js', new URL(document.querySelector('meta[name=root]').content, location.href)).href); return m.pack({ k, Y: 2027, list: [{ n: 'x"><b>', y: 1999, t }, { n: '둘', y: 2000, t: 'https://example.com 여기로' }] }); }, [evil, jk]); await h.page.goto(BASE + 'g/bts/?' + AFTER + 'ko#w=' + ue); await h.page.waitForSelector('.letter .w', { timeout: 20000 }); await sleep(500); const ev = await h.page.evaluate(() => ({ t: document.querySelector('.letter .w').textContent, img: document.querySelectorAll('.letter img, .letter b, .letter a').length, ran: !!window.__ran })); check(`${tag}: words written as code stay words, and an address in them is not a link`, ev.t === evil && ev.img === 0 && !ev.ran, JSON.stringify(ev));
    await h.page.goto('about:blank'); await h.page.goto(BASE + 'g/bts/?' + AFTER + 'ko#w=bAAAABBBBCCCC'); await h.ready(); await sleep(500); check(`${tag}: a broken link still opens the tree`, (await h.txt('#name')).length > 0 && !(await h.page.locator('#sheet').isVisible()), await h.txt('#name'));
    // the mother's own letter
    // a mother on a group's tree must never read as one of the group, in any of the six languages
    { const q = await person(); await q.open(AFTER + 'ko', BTS); await q.page.evaluate(() => { localStorage.setItem('dg-folks', JSON.stringify([{ n: '엄마', y: 1969, d: '05-18' }])); }); const bad = [], seen = [];
      await q.page.addInitScript(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__drawn = []; CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { if (this.canvas.className === 'card') window.__drawn.push(String(t)); return f.call(this, t, ...r); }; });
      for (const [lg, at] of [['ko', /^방탄소년단 나무에서$/], ['en', /^On the BTS tree$/], ['es', /^En el árbol de BTS$/], ['ja', /の木で$/], ['id', /^Di pohon BTS$/], ['pt', /^Na árvore de BTS$/]]) {
        await q.page.goto('about:blank'); await q.page.goto(BASE + '?now=2027-05-18T00:00:20%2B09:00&lang=' + lg + BTS); await q.ready(); await sleep(400); const sub = await q.txt('#sub'), ai = await q.page.locator('#ai').isVisible(); if (lg === 'ko' || lg === 'en') await q.shot('8-mother-page-' + lg);
        await q.page.locator('#bCard').click(); await sleep(500); const drawn = await q.page.evaluate(() => window.__drawn), said = drawn.filter((x) => /635|57/.test(x)); if (!at.test(sub) || ai || !drawn.some((x) => at.test(x)) || said.length || drawn.some((x) => /본인|the person|la persona|本人|terkait orang|a pessoa/.test(x))) bad.push(lg + ': ' + [sub, ai, ...drawn].join(' / ')); seen.push(sub); }
      check(`${tag}: on mother's night the group is only the tree she stands on, in six languages`, !bad.length, bad.join(' || ') || seen.join(' | '));
      await q.page.goto('about:blank'); await q.page.goto(BASE + '?' + AFTER + 'ko' + BTS); await q.ready(); await sleep(400); const star = await q.page.locator('#ai').innerText(); check(`${tag}: on a star's night the count says whose it is`, /^방탄소년단: 이번 주 AI 답/.test(star), star); await q.context.close(); }
    await a.page.locator('#shX').click(); await a.page.goto('about:blank'); await a.page.goto(BASE + 'g/bts/?now=2027-05-18T00:00:20%2B09:00&lang=ko'); await a.ready(); await sleep(500); check(`${tag}: on mother's birthday the words are for her`, (await a.txt('#bWord span')) === '엄마에게 한마디', await a.txt('#bWord span')); await a.page.locator('#bWord').click(); await sleep(300); check(`${tag}: and who is writing is remembered`, (await a.page.locator('.field input').nth(0).inputValue()) === '포동' && (await a.page.locator('.field input').nth(1).inputValue()) === '1995'); await write(a.page, '엄마, 나 낳아 줘서 고마워'); await keepCard(a.page, `words-${label}-card-mother.png`); await a.shot('5-mother'); const lm = await link(a.page), g = await person(); await g.page.goto(arrive(lm)); await g.page.waitForSelector('.letter .w', { timeout: 20000 }); check(`${tag}: mother reads it under her own name`, (await g.txt('#shT')) === '엄마에게' && /엄마, 나 낳아/.test(await g.txt('.letter .w')) && !/0518|05-18/.test(decodeURIComponent(lm)), await g.txt('#shT')); await g.shot('6-mother-reads');
    // other languages, with what their keyboards write
    for (const [l, w, n] of [['en', 'Thank you for being born, see you in Seoul 💜', 'Purple'], ['es', '¡Feliz cumpleaños! Gracias por existir', 'Inés'], ['ja', '生まれてきてくれてありがとう。ずっと応援しています🎂', 'さくら'], ['id', 'Selamat ulang tahun, sehat selalu ya 🇮🇩', 'Bulan'], ['pt', 'Feliz aniversário! Que bom que você nasceu', 'João']]) { const x = await person(); await x.open(AFTER + l, BTS); await x.page.locator('#bWord').click(); await sleep(300); const fw = await fit(x.page); if (label === 'iphone') await x.shot('7-write-' + l); await write(x.page, w, n, '2001'); const ok = await x.page.locator('canvas.card').isVisible(), fc = await fit(x.page); check(`${tag}: ${l}: writing and the picture fit`, ok && fits(fw) && fits(fc), JSON.stringify([fw, fc])); if (ok) await keepCard(x.page, `words-${label}-card-${l}.png`); await x.context.close(); }
    check(`${tag}: nothing was sent anywhere`, posted.length === 0 && outside.length === 0, [...posted, ...outside].join(' ')); check(`${tag}: no script error`, errors.length === 0, errors.join(' | '));
  } catch (e) { check(`${tag}: the walk finished`, false, e.stack || e); }
  await browser.close();
}
// the light of the midnight, moment by moment: the page's clock is held, so each picture is of exactly that moment
for (const [label, engine, opts] of [['iphone', webkit, { ...devices['iPhone 14'] }], ['android', chromium, { ...devices['Pixel 7'] }], ['desktop', chromium, { viewport: { width: 1440, height: 900 } }], ['still', chromium, { ...devices['Pixel 7'], reducedMotion: 'reduce' }]].filter(([l]) => want('light') || want('light-' + l))) {
  const browser = await engine.launch(), tag = `light ${label}`;
  for (const [who, url, folks] of [['hope', BTS, null], ['mother', BTS, [{ n: '포동', y: 1995 }, { n: '엄마', y: 1969, d: '05-18' }]], ['jisoo', JISOO, null]]) {
    const context = await browser.newContext({ ...opts, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.clock.install({ time: new Date('2027-01-02T09:59:00+09:00') }); await page.clock.pauseAt(new Date('2027-01-02T10:00:00+09:00')); await page.goto(BASE); if (folks) await page.evaluate((f) => localStorage.setItem('dg-folks', JSON.stringify(f)), folks);
      await page.goto('about:blank'); await page.goto(BASE + '?lang=ko' + url); for (let i = 0; i < 80; i++) { await sleep(50); await page.clock.runFor(50); if (i > 10 && await page.evaluate(() => document.querySelector('#name').textContent.length > 0 && !document.querySelector('#bSoon').hidden)) break; } await page.clock.runFor(1200); await page.evaluate(() => document.fonts.ready); await page.clock.runFor(300);
      const idle = await page.evaluate(() => document.querySelector('#aura').width); if (folks) { await page.locator('#bMe').click(); await page.clock.runFor(300); await page.locator('.folks .who', { hasText: '엄마' }).click(); } else await page.locator('#bPrev').click();
      const still = label === 'still', marks = still ? [[1300, 'wrap'], [1000, 'lit'], [2000, 'later']] : [[4600, 'a-count'], [1400, 'b-sets-out'], [3600, 'c-halfway'], [2250, 'd-meets'], [300, 'e-closes'], [350, 'f-bursts'], [400, 'g-aura'], [600, 'h-wave'], [1000, 'i-sinks'], [2500, 'j-calm'], [15000, 'k-rest']], sums = {};
      for (const [ms, name] of marks) { await page.clock.runFor(ms); if (!still && who === 'jisoo' && !/^[fgk]/.test(name)) continue; await page.screenshot({ path: path.join(OUT, `${tag.replace(' ', '-')}-${who}-${name}.png`) }); sums[name] = await page.evaluate(() => { const a = document.querySelector('#aura'), r = a.getBoundingClientRect(); return { w: a.width, left: Math.round(r.left), right: Math.round(r.right), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, pic: a.width > 1 ? a.toDataURL().length + ':' + a.toDataURL().slice(-400) : '' }; }); }
      const all = Object.values(sums); check(`${tag} ${who}: the light never widens the page`, all.every((m) => m.sw <= m.cw && m.left >= 0 && m.right <= m.cw + 1), JSON.stringify(all.map(({ pic, ...m }) => m)));
      if (still) check(`${tag} ${who}: for those who ask for less motion the light stands and does not move`, idle <= 1 && sums.lit.w > 1 && sums.lit.pic === sums.later.pic); else check(`${tag} ${who}: no light before the midnight, a burst when the ring closes`, idle <= 1 && (sums['f-bursts'] || {}).w > 1, String(idle));
      check(`${tag} ${who}: no script error`, !errors.length, errors.join(' | '));
    } catch (e) { check(`${tag} ${who}: walked to the end`, false, e.stack || e); }
    await context.close();
  }
  await browser.close();
}
// 10. whose clock: a phone whose clock is set to the birthday
if (want('clock')) {
  const browser = await chromium.launch(), ahead = new Date('2027-02-18T03:00:00Z');
  for (const [name, withDate] of [['the host tells the time', true], ['the host tells no time', false]]) {
    const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), page = await context.newPage(), { txt, phase, shot } = tools(page, 'clock');
    try {
      dated = withDate; await page.clock.install({ time: ahead }); await page.goto(BASE + '?lang=ko' + BTS); await page.waitForFunction(() => document.querySelector('#name').textContent.length > 0); await page.clock.runFor(1500);
      if (withDate) check(`clock: ${name}: a phone set ahead to the birthday still waits, and no picture is given`, (await phase()) === 'wait' && !(await page.locator('#bCard').isVisible()), (await phase()) + ' | ' + (await txt('#clock')));
      else { check(`clock: ${name}: on the day the page speaks of today, not of a preview`, (await phase()) === 'after' && (await txt('#kicker')) === '오늘의 생일' && (await txt('#bCard')).startsWith('오늘의 그림 받기'), (await txt('#kicker')) + ' | ' + (await txt('#bCard'))); await page.locator('#bCard').click(); await page.clock.runFor(600); await keepCard(page, 'card-real.png'); await shot('real-day'); }
    } catch (e) { check(`clock: ${name}`, false, e.stack || e); }
    dated = true; await context.close();
  }
  await browser.close();
}
// how long one frame of the light takes to draw, on the two engines, without any graphics card (these machines have none)
if (want('pace')) for (const [label, engine, opts] of [['iphone', webkit, { ...devices['iPhone 14'] }], ['android', chromium, { ...devices['Pixel 7'] }]]) {
  const browser = await engine.launch(), context = await browser.newContext({ ...opts, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), page = await context.newPage();
  try {
    await page.goto(BASE + '?' + WAIT + BTS); await page.waitForFunction(() => document.querySelector('#name').textContent.length > 0); await sleep(1500);
    await page.evaluate(() => { window.__f = []; let p = performance.now(); const go = (n) => { window.__f.push([n, n - p]); p = n; requestAnimationFrame(go); }; requestAnimationFrame(go); window.__t = performance.now(); document.querySelector('#bPrev').click(); });
    await sleep(5000 + 7000 + 4200); const g = await page.evaluate(() => ({ t: window.__t, f: window.__f, w: document.querySelector('#aura').width })), part = (a, b) => { const q = g.f.filter(([n]) => n - g.t > a && n - g.t < b).map(([, d]) => d).sort((x, y) => x - y); return q.length ? `${q[q.length >> 1].toFixed(0)} / ${q[Math.floor(q.length * 0.95)].toFixed(0)} ms` : 'none'; };
    notes.push(`pace ${label}: a frame (middle / 95 of 100) while counting ${part(500, 2000)}, as the light goes round ${part(5200, 11800)}, in the burst ${part(12000, 14500)}; soft light ${g.w} wide`); check(`pace ${label}: the burst is drawn in full`, g.f.filter(([n]) => n - g.t > 12000 && n - g.t < 14500).length > 12, notes[notes.length - 1]);
  } catch (e) { check(`pace ${label}`, false, e.stack || e); }
  await browser.close();
}
// what in a frame of the light costs how much (milliseconds, the middle of twelve): only when asked for by name
if (only && want('cost')) for (const [label, engine, opts] of [['iphone', webkit, { ...devices['iPhone 14'] }], ['android', chromium, { ...devices['Pixel 7'] }]]) {
  const browser = await engine.launch(), context = await browser.newContext({ ...opts }), page = await context.newPage(); await page.goto(BASE + 'app/style.css');
  const r = await page.evaluate(async (base) => {
    const d = await import(base + 'app/draw.js'), D = await (await fetch(base + 'app/data.json')).json(), by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0];
    const w = 346, px = w * 3, mk = (W, H = W) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, fam = d.famOf(1994), sp = d.specOf({ kind: 'g', members: [[1992, '진'], [1993, '슈가'], [1994, '제이홉'], [1994, 'RM'], [1995, '지민'], [1995, '뷔'], [1997, '정국']].map(([y, label]) => ({ y, label })), fans: [], ny: 2027, evY: 1994, Y0: D.Y0, by, fanA: 1 }), sc = d.scaleOf({ ...sp.scale, R: (w / 2 - 2) / d.REACH }), ext = sc.R * d.AURA, c = mk(px), x = c.getContext('2d'), u = mk(px), ux = u.getContext('2d'), out = {};
    const o = { cx: w / 2, cy: w / 2, id: 'Q1', fam, sc, rings: sp.rings, wrap: 1, evLabel: '', fonts: { gothic: 'sans-serif' }, fanA: 1, alone: true }; ux.scale(3, 3); d.drawTree(ux, { ...o, layer: 'base' });
    const time = (name, ctx, fn) => { const t = []; for (let i = 0; i < 12; i++) { const s = performance.now(); fn(i); ctx.getImageData(1, 1, 1, 1); t.push(performance.now() - s); } out[name] = +t.sort((p, q) => p - q)[6].toFixed(1); };
    const base = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, px, px); x.drawImage(u, 0, 0); x.setTransform(3, 0, 0, 3, 0, 0); };
    time('read', x, () => {}); time('base', x, base);
    for (const [n, side, few] of [['aura620', 620, false], ['aura300', 300, true]]) { const a = mk(Math.round(side * 390 / (2 * ext)), side), ax = a.getContext('2d'), k = side / (2 * ext), L = d.lightOf({ wrap: 1, t: 0.7 }); time(n, ax, () => { ax.setTransform(1, 0, 0, 1, 0, 0); ax.clearRect(0, 0, a.width, a.height); ax.setTransform(k, 0, 0, k, 0, 0); d.drawAura(ax, { cx: 195, cy: ext, id: 'Q1', fam, sc, rings: sp.rings, L, few }); });
      const lay = (q) => q.drawImage(a, w / 2 - 195, w / 2 - ext, 390, 2 * ext); base(); time(n + ' laid', x, () => lay(x)); base(); time(n + ' laid atop', x, () => { x.globalCompositeOperation = 'source-atop'; lay(x); x.globalCompositeOperation = 'source-over'; }); base(); time(n + ' frame', x, () => { base(); d.drawTree(x, { ...o, L, aura: lay, layer: 'ev', over: true, few }); }); base(); time(n + ' frame, no soft light', x, () => { base(); d.drawTree(x, { ...o, L, layer: 'ev', over: true, few }); }); base(); time(n + ' frame, clipped', x, () => { base(); d.drawTree(x, { ...o, alone: false, L, aura: lay, layer: 'ev', over: true, few }); }); }
    base(); time('frame as it was', x, () => { base(); d.drawTree(x, { ...o, layer: 'ev', over: true }); }); return out;
  }, BASE); notes.push(`cost ${label}: ${JSON.stringify(r)}`); await browser.close();
}
// 11. a slow phone on a slow line: how soon the first tree stands, and how even the light moves
if (want('slow')) {
  const browser = await chromium.launch();
  for (const [name, down, latency, cpu] of [['slow 4G, a phone four times slower', 1.6e6 / 8, 150, 4], ['3G, a phone six times slower', 4e5 / 8, 400, 6]]) {
    const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), page = await context.newPage(), cdp = await context.newCDPSession(page);
    try {
      await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: down, uploadThroughput: down / 2, latency }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      const t0 = Date.now(); asked = []; await page.goto(BASE + '?' + WAIT + BTS, { waitUntil: 'commit' });
      await page.waitForFunction(() => { const c = document.querySelector('#cv'); return c && c.width > 300 && document.querySelector('#name').textContent && c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 255; }, null, { timeout: 60000, polling: 50 }); const tree = Date.now() - t0;
      await page.screenshot({ path: path.join(OUT, `slow-${cpu}x-first.png`) }); await page.waitForFunction(() => !document.querySelector('#bSoon').hidden, null, { timeout: 90000, polling: 100 }); const all = Date.now() - t0;
      const before = asked.length; await page.evaluate(() => { window.__f = []; let p = performance.now(); const go = (n) => { window.__f.push(n - p); p = n; if (window.__f.length < 4000) requestAnimationFrame(go); }; requestAnimationFrame(go); document.querySelector('#bPrev').click(); });
      await sleep(5600); await page.evaluate(() => { window.__f.length = 0; }); await sleep(6000); const f = await page.evaluate(() => window.__f.slice().sort((a, b) => a - b)), med = f[f.length >> 1], p95 = f[Math.floor(f.length * 0.95)];
      notes.push(`slow: ${name}: first tree after ${tree} ms, everyone after ${all} ms; while the light moves a frame takes ${med.toFixed(1)} ms (middle), ${p95.toFixed(1)} ms (95 of 100), ${f.length} frames in 6 s; files asked of the server during the midnight: ${asked.length - before}`);
      check(`slow: ${name}: the first tree stands within ${cpu === 4 ? 5 : 12} seconds`, tree < (cpu === 4 ? 5000 : 12000), `${tree} ms, all ${all} ms`);
      check(`slow: ${name}: the light moves evenly`, p95 < 70, `${med} / ${p95}`);
      check(`slow: ${name}: nothing is asked of the server at midnight`, asked.length === before, asked.slice(before).join(', '));
    } catch (e) { check(`slow: ${name}`, false, e.stack || e); }
    await context.close();
  }
  await browser.close();
}
server.close();
const ok = checks.filter((c) => c.ok).length;
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ summary: `${ok} of ${checks.length} checks passed`, checks, notes }, null, 1));
console.log(`${ok} of ${checks.length} checks passed`); for (const n of notes) console.log(n);
