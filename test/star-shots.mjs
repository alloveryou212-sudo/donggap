// Real browsers open the star page: the wait, the midnight (as a preview and as the clock really passing it), a fan's ring, the picture, another star, English.
// usage: node test/star-shots.mjs <out-dir>    (serves star/ itself; pictures and report.json go to the out-dir)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium, webkit, devices } from 'playwright';
const OUT = process.argv[2] || 'out/star-shots'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = path.resolve('star'), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
let hold = false;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith(path.sep)) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  if (hold && f.endsWith('data.json')) { res.writeHead(503); res.end('held'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}/`;
const checks = [], notes = [], check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: String(detail).slice(0, 700) }); if (!ok) console.log('FAIL', name, '|', String(detail).slice(0, 300)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEV = [
  ['iphone', webkit, { ...devices['iPhone 14'] }],
  ['android', chromium, { ...devices['Pixel 7'] }],
  ['se', webkit, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ['desktop', chromium, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
  ['still', chromium, { ...devices['Pixel 7'], reducedMotion: 'reduce' }],
].filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n));
for (const [label, engine, opts] of DEV) {
  const browser = await engine.launch(), context = await browser.newContext({ ...opts, locale: 'ko-KR', timezoneId: label === 'desktop' ? 'America/Sao_Paulo' : 'Asia/Seoul' }), page = await context.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (name) => { await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`) }); };
  const txt = (sel) => page.locator(sel).first().textContent();
  const open = async (q, h = '') => { await page.goto(BASE + '?' + q + h); await page.waitForFunction(() => document.querySelector('#name') && document.querySelector('#name').textContent.length > 0, null, { timeout: 15000 }); await page.evaluate(() => document.fonts.ready); await sleep(350); };
  try {
    // 1. two days before: the next birthday among the names AI called stands large, with the time left
    await open('now=2027-01-02T10:00:00%2B09:00&lang=ko');
    check(`${label}: the next birthday among the names AI called stands large`, (await txt('#name')) === '지수', await txt('#name'));
    check(`${label}: it says when, in Korean time, and how long is left`, /1월 3일 0시 \(한국 시각\)/.test(await txt('#when')) && /(13:5\d|14:00):\d\d/.test(await txt('#clock')), (await txt('#when')) + ' | ' + (await txt('#clock')));
    if (label === 'desktop') check(`${label}: a viewer elsewhere also reads it in their own time`, /내 시각으로는/.test(await txt('#when')), await txt('#when'));
    check(`${label}: what AI said of the name stands beside a link to GenRank`, /AI 답 635편 가운데 \d+편/.test(await txt('#ai')) && (await page.locator('#ai a').getAttribute('href')).startsWith('https://www.genrank.com/'), await txt('#ai'));
    const fit = await page.evaluate(() => ({ tree: document.querySelector('#cv').getBoundingClientRect().bottom, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, vh: innerHeight, pill: document.querySelector('#bPrev').getBoundingClientRect().bottom, h1: parseFloat(getComputedStyle(document.querySelector('#name')).fontSize), small: Math.min(...[...document.querySelectorAll('p, button, a, small')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))), fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight).join(', '), cv: (() => { const c = document.querySelector('#cv'), x = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return [c.width, c.height, x[3]]; })() }));
    check(`${label}: nothing runs off the side`, fit.sw <= fit.cw + 1, JSON.stringify(fit));
    check(`${label}: the preview of the midnight is on the first screen`, fit.pill <= fit.vh, JSON.stringify(fit));
    check(`${label}: the whole tree is on the first screen`, fit.tree <= fit.vh + 1, `${fit.tree} of ${fit.vh}`);
    check(`${label}: the web fonts are in use and the smallest type is 13px or more`, /DG Gothic/.test(fit.fonts) && fit.small >= 13, JSON.stringify(fit));
    check(`${label}: the tree is drawn`, fit.cv[2] === 255, JSON.stringify(fit.cv));
    await shot('01-wait');
    // 2. a fan's ring: a nickname and a birth year, kept on this device
    await page.locator('#bMe').scrollIntoViewIfNeeded(); await page.locator('#bMe').click(); await sleep(500);
    await page.locator('.field input').nth(0).fill('포동'); await page.locator('.field input').nth(1).fill('1988'); await shot('02-me-sheet');
    await page.locator('.panel .row.strong').click(); await sleep(400);
    check(`${label}: the fan stands on a ring of their own`, /포동의 자리는 1988년 테/.test(await txt('#mine')) && /일곱 테 안쪽/.test(await txt('#mine')), await txt('#mine'));
    check(`${label}: the nickname and year stay on the device`, await page.evaluate(() => localStorage.getItem('dg-fan') === JSON.stringify({ n: '포동', y: 1988 })));
    await page.evaluate(() => scrollTo(0, 0)); await sleep(200); await shot('03-with-me');
    // 3. the midnight, as a preview
    await page.locator('#bPrev').click(); await sleep(reduce(opts) ? 300 : 2500);
    check(`${label}: before the midnight the picture is not offered yet`, !(await page.locator('#bCard').isVisible()));
    if (!reduce(opts)) { check(`${label}: the last seconds are counted large`, /^[1-5]$/.test(await txt('#big')) && await page.evaluate(() => document.querySelector('#big').classList.contains('on')), await txt('#big')); await shot('04-count'); await sleep(2500 + 3400); await shot('05-wrap'); await sleep(3600 + 2300); } else await sleep(1200);
    check(`${label}: after the midnight the ring has closed and the count has gone up by one`, (await txt('#count')) === '서른두 번째 나이테가 둘러졌어요.' && (await txt('#clock')) === '서른두 번째 나이테' && (await page.locator('#app').getAttribute('data-phase')) === 'after' && await page.locator('#bCard').isVisible(), (await txt('#count')) + ' | ' + (await page.locator('#app').getAttribute('data-phase')));
    check(`${label}: a preview says it is a preview`, (await txt('#kicker')) === '미리 보기', await txt('#kicker'));
    await shot('06-after');
    // 4. the picture
    await page.locator('#bCard').scrollIntoViewIfNeeded(); await page.locator('#bCard').click(); await sleep(700);
    const card = await page.evaluate(() => { const c = document.querySelector('canvas.card'), x = c.getContext('2d'); const px = x.getImageData(540, 40, 1, 1).data; return { w: c.width, h: c.height, px: [...px], bytes: c.toDataURL('image/png').length, note: document.querySelector('.panel p').textContent }; });
    check(`${label}: the picture is drawn at 1080 by 1350 and says it is a preview`, card.w === 1080 && card.h === 1350 && card.bytes > 40000 && /미리 본 그림/.test(card.note), JSON.stringify({ ...card, px: card.px.join(',') }));
    await shot('07-card');
    if (label === 'iphone' || label === 'android') { const data = await page.evaluate(() => document.querySelector('canvas.card').toDataURL('image/png')); fs.writeFileSync(path.join(OUT, `${label}-card.png`), Buffer.from(data.split(',')[1], 'base64')); }
    await page.locator('#shX').click(); await sleep(300);
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('#bPrev').click(); await sleep(400);
    check(`${label}: back to now, the time left is shown again`, (await page.locator('#app').getAttribute('data-phase')) === 'wait' && /13:5\d/.test(await txt('#clock')), (await page.locator('#app').getAttribute('data-phase')) + ' | ' + (await txt('#clock')));
    // 5. another name: found by typing, and the page takes the colour of that star's year
    await page.locator('#bFind').scrollIntoViewIfNeeded(); await page.locator('#bFind').click(); await sleep(400); await page.locator('.field input').fill('윈터'); await sleep(300); await shot('08-find');
    const hits = await page.locator('.hits b').allTextContents(); check(`${label}: a name is found by typing`, hits.includes('윈터'), hits.join(','));
    await page.locator('.hits button', { hasText: '윈터' }).first().click(); await sleep(1300);
    const colour = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    check(`${label}: another star, another single colour`, (await txt('#name')) === '윈터' && colour !== 'rgb(42, 68, 150)', (await txt('#name')) + ' ' + colour);
    await page.evaluate(() => scrollTo(0, 0)); await shot('09-winter');
    // 6. English
    await page.locator('#lang').click(); await sleep(400);
    check(`${label}: the page reads in English, names in Latin letters`, (await txt('#name')) === 'Winter' && /Korean time/.test(await txt('#when')), (await txt('#name')) + ' | ' + (await txt('#when')));
    await shot('10-english'); await page.locator('#lang').click(); await sleep(200);
    // 7. on the birthday itself: the ring is already closed, and today's picture can be had
    await open('now=2027-01-01T10:55:00%2B09:00&lang=ko');
    check(`${label}: on a birthday the day's star stands large, the ring closed`, (await txt('#kicker')) === '미리 보기' && (await page.locator('#app').getAttribute('data-phase')) === 'after' && /번째 나이테가 둘러졌어요/.test(await txt('#count')), (await txt('#name')) + ' | ' + (await txt('#count')));
    notes.push(`${label}: the star of 1 January: ${await txt('#name')}, ${await txt('#sub')}, ${await txt('#ai')}`);
    await shot('11-today');
    // 8. the clock really passes midnight while the page is open
    if (label === 'iphone' || label === 'still') {
      await open('now=2027-01-02T23:59:53%2B09:00&lang=ko', '#s=Q27655361'); await sleep(reduce(opts) ? 9000 : 7000 + 7000 + 2600);
      check(`${label}: when the clock passes midnight the ring closes by itself`, (await page.locator('#app').getAttribute('data-phase')) === 'after' && (await txt('#count')) === '서른두 번째 나이테가 둘러졌어요.', (await txt('#count')));
      await shot('12-crossed');
    }
    // 9. the data does not come: the page says so and offers to try again
    hold = true; await page.goto(BASE + '?now=2027-01-02T10:00:00%2B09:00&lang=ko'); await sleep(1500);
    check(`${label}: when the tree does not load the page says so and offers to try again`, /불러오지 못했어요/.test(await txt('#state')) && (await page.locator('#state button').count()) === 1, await txt('#state'));
    hold = false; await page.locator('#state button').click(); await sleep(1200);
    check(`${label}: trying again brings the tree`, (await txt('#name')) === '지수', await txt('#name'));
    check(`${label}: no script error`, errors.filter((e) => !/503|Failed to load resource/.test(e)).length === 0, errors.join(' | '));
  } catch (e) { check(`${label}: the walk finished`, false, e.stack || e); try { await shot('99-broke'); } catch { /* closed */ } }
  await browser.close();
}
function reduce(o) { return o.reducedMotion === 'reduce'; }
server.close();
const ok = checks.filter((c) => c.ok).length;
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ summary: `${ok} of ${checks.length} checks passed`, checks, notes }, null, 1));
console.log(`${ok} of ${checks.length} checks passed`);
