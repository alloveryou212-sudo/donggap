// Opens the new first screen in real browsers (WebKit and Chromium) at phone and desktop sizes, walks through it the way a person would,
// keeps pictures of each state and measures what a phone needs: no sideways scroll, type no smaller than 12px, buttons at least 44px.
// usage: node remake/shots.mjs <out-dir>     (run by .github/workflows/check.yml on this branch)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(process.argv[2] || 'out/shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => { const p = path.join(HERE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(HERE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('not here'); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}/`;
const DEVICES = [
  { id: 'iphone', engine: webkit, w: 390, h: 844, scale: 2, touch: true },
  { id: 'se320', engine: webkit, w: 320, h: 568, scale: 2, touch: true },
  { id: 'android', engine: chromium, w: 360, h: 780, scale: 3, touch: true },
  { id: 'desk1440', engine: chromium, w: 1440, h: 900, scale: 1, touch: false },
];
const report = { commit: process.env.GITHUB_SHA || '', run: process.env.GITHUB_RUN_ID || '', when: new Date().toISOString(), checks: {}, browsers: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const d of DEVICES) {
  const dir = path.join(OUT, d.id); fs.mkdirSync(dir, { recursive: true });
  const browser = await d.engine.launch(), ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.scale, hasTouch: d.touch, isMobile: d.touch && d.engine === chromium, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const checks = [], check = (name, pass, got) => { checks.push({ name, pass: !!pass, got }); console.log(`${d.id} ${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(got)}`); };
  const snap = (name, opt = {}) => page.screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 82, ...opt });
  const measure = () => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('[hidden]'); };
    const texts = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg') && vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const taps = [...document.querySelectorAll('button, input, a.brand')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { what: (e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 8), w: Math.round(r.width), h: Math.round(r.height) }; });
    const rec = document.querySelector('#rec').getBoundingClientRect(), y = document.querySelector('#y').getBoundingClientRect();
    return { sideways: document.documentElement.scrollWidth - innerWidth, smallest: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), lowTap: taps.filter((t) => t.h < 44 || t.w < 44), taps: taps.length, rec: [Math.round(rec.left), Math.round(rec.top), Math.round(rec.width)], field: [Math.round(y.top), Math.round(y.bottom)], fold: innerHeight, fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight) };
  });
  const st = () => page.evaluate(() => window.DG_REC.state()), text = (s) => page.evaluate((q) => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);

  await page.goto(BASE, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await sleep(300);
  await snap('1-first.jpg'); let m = await measure();
  check('first visit: the question and the year field are in the first screen, nothing runs off the side', await text('#h') === '몇 년생이세요?' && m.field[1] < m.fold && m.sideways <= 0, m);
  report.first = report.first || {}; report.first[d.id] = { field: m.field, fold: m.fold, rec: m.rec, smallest: m.smallest };
  check('first visit: type is 12px or larger and everything to press is 44px or more', m.smallest >= 12 && m.lowTap.length === 0, { smallest: m.smallest, low: m.lowTap });
  check('the page\'s own fonts are loaded', m.fonts.some((f) => /DG Gothic/.test(f)) && m.fonts.some((f) => /DG Digits/.test(f)), m.fonts);

  await page.locator('#y').click(); await page.keyboard.type('1984', { delay: 60 }); await sleep(900); await snap('2-playing.jpg');
  const mid = await st(); await sleep(5200); const end = await st(); await snap('3-twenty.jpg'); await snap('3-twenty-full.jpg', { fullPage: true }); m = await measure();
  check('1984: the needle runs outward and stops at twenty', mid.age > 0 && mid.age < 20 && end.age === 20 && await text('#h') === '스무 살이던 2004년', { mid: mid.age, end: end.age, h: await text('#h') });
  check('1984: with the record on, nothing runs off the side, type 12px or larger, buttons 44px or more', m.sideways <= 0 && m.smallest >= 12 && m.lowTap.length === 0, { sideways: m.sideways, smallest: m.smallest, low: m.lowTap });
  const band = await page.evaluate(() => { const b = document.querySelector('#bt').getBoundingClientRect(), fs = parseFloat(getComputedStyle(document.querySelector('#bt')).fontSize) * document.querySelector('#rec').getBoundingClientRect().width / 1000; return { w: Math.round(b.width), px: +fs.toFixed(1), text: document.querySelector('#btp').textContent }; });
  check('1984: the words on the band are large enough to read', band.px >= 11 && band.w > 120, band);

  await page.locator('#jump button[data-a="0"]').click(); await sleep(250); await snap('4-born.jpg');
  check('태어난 해: the centre ring, and the people born the same year', (await st()).age === 0 && /같은 해에 태어난 사람/.test(await text('#nm')), await text('#h'));
  await page.locator('#sl').focus(); for (let i = 0; i < 17; i++) await page.keyboard.press('ArrowRight'); await sleep(200);
  check('the slider moves the needle a year at a time', (await st()).age === 17 && await text('#h') === '열일곱 살이던 2001년', await text('#h')); await snap('5-seventeen.jpg');
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(150); const box = await page.locator('#rec').boundingBox(); await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5 - box.width * 0.44); await sleep(200);
  check('pressing a ring near the rim goes to a late year', (await st()).age >= 38, (await st()).age);
  await page.locator('#jump button[data-a="20"]').click(); await sleep(150);

  await page.locator('#ay').scrollIntoViewIfNeeded(); await page.locator('#ay').click(); await page.keyboard.type('1960', { delay: 50 }); await sleep(400);
  await page.locator('#vs').scrollIntoViewIfNeeded(); await page.locator('#ask').screenshot({ path: path.join(dir, '6-mother.jpg'), type: 'jpeg', quality: 82 }); m = await measure();
  check('엄마 1960: her twenty, two numbers side by side, the button that asks her', /엄마가 스무 살이던 1980년/.test(await text('#vs')) && /AI가 덜 아는 엄마의 스무 살은 엄마가 알아요/.test(await text('#vs')) && m.sideways <= 0 && m.lowTap.length === 0, { t: (await text('#vs')).slice(0, 160), low: m.lowTap, sideways: m.sideways });
  await page.locator('#peek').click(); await sleep(6200); await snap('7-asked.jpg');
  check('the screen she gets: her record, the needle at twenty, the question', (await st()).mode === 'ask' && (await st()).age === 20 && await text('#h') === '스무 살이던 1980년, 뭐가 기억나세요?', await text('#h'));
  const allFace = () => page.evaluate(async () => { await document.fonts.ready; const f = [...document.fonts].find((x) => /AC00/i.test(x.unicodeRange)); return f ? f.status : 'none'; }); const before = await allFace();
  await page.locator('.memo').first().scrollIntoViewIfNeeded(); await page.locator('.memo').first().click(); await page.keyboard.type('조용필 창밖의 여자', { delay: 30 }); await page.locator('.memo').nth(1).click(); await page.keyboard.type('떡볶이와 통기타', { delay: 30 }); await page.keyboard.press('Tab'); await sleep(900);
  const after = await allFace(); check('letters she types that the small font does not hold: the fuller face is fetched only then', before === 'unloaded' && after === 'loaded', { before, after });
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200); await snap('8-written.jpg'); await snap('8-written-full.jpg', { fullPage: true }); m = await measure();
  check('what she writes stands on the record', /조용필 창밖의 여자/.test(await text('#btp')) && m.sideways <= 0, await text('#btp'));
  const back = await page.evaluate(() => { const S = window.DG_REC.state(); return '#re=' + S.birth + '&who=' + encodeURIComponent(S.who) + '&from=1984&m=' + encodeURIComponent(S.mem.join('|')); });
  await page.goto(BASE + back); await page.reload({ waitUntil: 'networkidle' }); await sleep(6200); await snap('9-back.jpg'); await snap('9-back-full.jpg', { fullPage: true });
  check('the answer that came back: her words on her record', (await st()).mode === 're' && await text('#h') === '엄마의 스무 살, 1980년' && /조용필 창밖의 여자/.test(await text('#mem')), await text('#h'));
  check('nothing was thrown in the page', errs.length === 0, errs.slice(0, 4));
  report.checks[d.id] = checks; report.browsers[d.id] = `${d.engine.name()} ${browser.version()}, ${d.w}x${d.h} @${d.scale}${d.touch ? ', touch' : ''}`;
  await browser.close();
}
server.close(); fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
const all = Object.values(report.checks).flat(); console.log(`${all.filter((c) => c.pass).length} of ${all.length} passed`);
