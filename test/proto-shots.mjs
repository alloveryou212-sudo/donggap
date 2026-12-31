// Opens the concept preview (proto/) in real browsers at four sizes, presses what a person would press,
// keeps pictures of each state and measures what a phone needs
// (nothing off the side, type no smaller than 12px, things to press at least 44px high).
//
// usage: node test/proto-shots.mjs out/proto      (run by .github/workflows/check.yml with what=proto)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { serve } from '../serve.mjs';

const OUT = path.resolve(process.argv[2] || 'out/proto');
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'proto');
const { url: BASE, close } = await serve(0, DIR);
const DEVICES = [
  { id: 'iphone', engine: webkit, w: 390, h: 844, scale: 2, touch: true },
  { id: 'se320', engine: webkit, w: 320, h: 568, scale: 2, touch: true },
  { id: 'android', engine: chromium, w: 360, h: 780, scale: 3, touch: true },
  { id: 'desk1440', engine: chromium, w: 1440, h: 900, scale: 1, touch: false },
];
const report = { commit: process.env.GITHUB_SHA || '', run: process.env.GITHUB_RUN_ID || '', when: new Date().toISOString(), checks: {}, sizes: {} };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (const d of DEVICES) {
  const dir = path.join(OUT, d.id);
  fs.mkdirSync(dir, { recursive: true });
  const browser = await d.engine.launch();
  const context = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.scale, hasTouch: d.touch, isMobile: d.touch && d.engine === chromium, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const checks = [];
  const check = (name, pass, got) => { checks.push({ name, pass: !!pass, got }); console.log(`${d.id} ${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(got)}`); };
  const snap = (name, options = {}) => page.screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 86, ...options });
  const text = (q) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, q);
  const board = () => page.evaluate(() => [...document.querySelectorAll('#need .flap')].map((f) => f.dataset.ch).join(''));
  const into = async (q, name) => { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start' }), q); await sleep(450); await snap(name); };
  const measure = () => page.evaluate(() => {
    const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const texts = [...document.querySelectorAll('body *')].filter((e) => visible(e) && !e.closest('.sr') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const size = (e) => { const r = e.getBoundingClientRect(); return { what: (e.id || e.className || e.tagName) + ':' + (e.textContent || e.value || '').trim().slice(0, 8), w: Math.round(r.width), h: Math.round(r.height) }; };
    const presses = [...document.querySelectorAll('button, select, input[type=range]')].filter(visible).map(size);
    const wide = [...document.querySelectorAll('body *')].filter((e) => visible(e) && !e.closest('.chips') && e.getBoundingClientRect().right > innerWidth + 1).map(size).slice(0, 5);
    const first = document.querySelector('.board').getBoundingClientRect();
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      wide,
      smallest: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
      low: presses.filter((t) => t.h < 44),
      boardBottom: Math.round(first.bottom), fold: innerHeight,
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight),
    };
  });

  await page.goto(BASE);
  await page.waitForFunction(() => window.BONJEON && document.querySelectorAll('#need .flap').length > 0);
  await page.evaluate(() => document.fonts.ready);
  await sleep(700);
  const m = await measure();
  report.sizes[d.id] = m;
  await snap('01-first.jpg');
  await snap('00-whole.jpg', { fullPage: true });
  check('nothing runs off the side', m.sideways <= 0 && m.wide.length === 0, { sideways: m.sideways, wide: m.wide });
  check('type is 12px or larger', m.smallest >= 12, m.smallest);
  check('things to press are 44px high or more', m.low.length === 0, m.low);
  check('the board is on the first screen', m.boardBottom <= m.fold, { bottom: m.boardBottom, fold: m.fold });
  check('the faces loaded', m.fonts.some((f) => /Digits/.test(f)) && m.fonts.some((f) => /Gothic/.test(f)), m.fonts);
  check('first example: 169,000 by 15,000 is 12 visits', (await board()) === '12', await board());
  check('the verdict says when it breaks even and how much is saved', /6주째에 본전을 넘기고.*덜 들어요/.test(await text('#verdict')), await text('#verdict'));
  check('a day costs 1,857 won', /1,857원/.test(await text('#tick')), await text('#tick'));
  check('the source names the AI, the week and links to GenRank', await page.evaluate(() => { const a = document.querySelector('#src a'); return !!a && a.href.startsWith('https://www.genrank.com/ko-kr/e/') && /12월 27일 주/.test(document.querySelector('#src').textContent); }), await text('#src'));

  // another example, then a lazier week
  await page.click('#chips .chip:nth-child(2)');
  await sleep(600);
  check('second example: 300,000 by 10,000 is 30 visits', (await board()) === '30', await board());
  await snap('02-jeonju.jpg');
  await page.click('#chips .chip:nth-child(1)');
  await page.evaluate(() => { const r = document.querySelector('#freq'); r.value = '0.5'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await sleep(500);
  check('once in two weeks: the day ticket is cheaper', /일일권으로 다니는 쪽이/.test(await text('#verdict')), await text('#verdict'));
  await snap('03-lazy.jpg');
  await page.evaluate(() => { const r = document.querySelector('#freq'); r.value = '2'; r.dispatchEvent(new Event('input', { bubbles: true })); });

  // typed values
  await page.fill('#price', '250000');
  await page.fill('#day', '12000');
  await sleep(500);
  check('typed 250,000 by 12,000 is 21 visits', (await board()) === '21', await board());
  check('typed values are named as typed', /직접 넣은 값/.test(await text('#src')), await text('#src'));
  await page.click('#chips .chip:nth-child(1)');

  // the wall
  await into('section:nth-of-type(1)', '04-wall-zero.jpg');
  check('the wall has 1,373 cells and none is filled for the guarantee', await page.evaluate(() => document.querySelectorAll('#wall i').length === 1373 && document.querySelectorAll('#wall i.on').length === 0), null);
  await page.click('#tabs .chip:nth-child(4)');
  await sleep(300);
  check('prices: 341 cells filled', await page.evaluate(() => document.querySelectorAll('#wall i.on').length === 341 && document.querySelector('#zero').textContent === '341'), await text('#zero'));
  await into('section:nth-of-type(1)', '05-wall-price.jpg');
  await page.click('#tabs .chip:nth-child(1)');
  await page.selectOption('#region', 'busan-haeundae');
  await sleep(200);
  check('my neighbourhood: Haeundae has 24 answers and none on the guarantee', /부산 해운대구에서 물은 답 24편/.test(await text('#regline')) && /보증보험은 0편/.test(await text('#regline')), await text('#regline'));
  await into('.reg', '06-region.jpg');

  // the three questions
  await into('section:nth-of-type(2)', '07-ask.jpg');
  await page.click('#showbig');
  await sleep(300);
  await snap('08-ask-large.jpg');
  check('the question fills the screen', await page.evaluate(() => { const r = document.querySelector('#showtext').getBoundingClientRect(); return document.querySelector('#show').classList.contains('on') && r.right <= innerWidth && r.bottom <= innerHeight; }), await text('#showtext'));
  await page.click('#next');
  await page.click('#close');

  // stamps
  await into('section:nth-of-type(3)', '09-stamp-none.jpg');
  for (let i = 0; i < 5; i++) { await page.click('#stamp'); await sleep(120); }
  await sleep(500);
  check('five visits: 33,800 won a visit', (await text('#persr')) === '33,800원', await text('#persr'));
  await into('section:nth-of-type(3)', '10-stamp-five.jpg');
  for (let i = 0; i < 7; i++) { await page.click('#stamp'); await sleep(120); }
  await sleep(500);
  check('twelve visits: break-even', /본전이에요/.test(await text('#said')), await text('#said'));
  await into('section:nth-of-type(3)', '11-stamp-even.jpg');
  await snap('12-whole-after.jpg', { fullPage: true });
  check('no errors in the page', errors.length === 0, errors.slice(0, 5));

  report.checks[d.id] = checks;
  await browser.close();
}
await close();
const all = Object.values(report.checks).flat();
report.passed = all.filter((c) => c.pass).length;
report.total = all.length;
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
console.log(`${report.passed} of ${report.total} checks passed`);
