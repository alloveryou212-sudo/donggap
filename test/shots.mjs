// Opens the site in real browsers (WebKit and Chromium) at five sizes, walks through it the way a person would,
// keeps a picture of each state, and measures what a phone needs:
//   nothing runs off the side, type no smaller than 12px, everything to press at least 44px.
//
// usage: node test/shots.mjs out/shots      (run by .github/workflows/check.yml; needs `npx playwright install chromium webkit`)
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright';
import { serve } from '../serve.mjs';

const OUT = path.resolve(process.argv[2] || 'out/shots');
const { url: BASE, close } = await serve(0);
const DEVICES = [
  { id: 'iphone', engine: webkit, w: 390, h: 844, scale: 2, touch: true },
  { id: 'se320', engine: webkit, w: 320, h: 568, scale: 2, touch: true },
  { id: 'android', engine: chromium, w: 360, h: 780, scale: 3, touch: true },
  { id: 'tablet', engine: webkit, w: 768, h: 1024, scale: 2, touch: true },
  { id: 'desk1440', engine: chromium, w: 1440, h: 900, scale: 1, touch: false },
];
const report = { commit: process.env.GITHUB_SHA || '', run: process.env.GITHUB_RUN_ID || '', when: new Date().toISOString(), checks: {}, sizes: {} };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MOM = '%EC%97%84%EB%A7%88';

for (const d of DEVICES) {
  const dir = path.join(OUT, d.id);
  fs.mkdirSync(dir, { recursive: true });
  const browser = await d.engine.launch();
  const context = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.scale, hasTouch: d.touch, isMobile: d.touch && d.engine === chromium, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED|data\.json/.test(m.text())) errors.push(m.text()); });

  const checks = [];
  const check = (name, pass, got) => { checks.push({ name, pass: !!pass, got }); console.log(`${d.id} ${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(got)}`); };
  const snap = (name, options = {}) => page.screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 82, ...options });
  const state = () => page.evaluate(() => window.DG_REC.state());
  const text = (selector) => page.evaluate((q) => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, selector);
  const shown = (selector) => page.evaluate((q) => { const e = document.querySelector(q); return !!e && !e.closest('[hidden]') && e.getBoundingClientRect().height > 0; }, selector);
  const top = () => page.evaluate(() => window.scrollTo(0, 0));
  const measure = () => page.evaluate(() => {
    const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
    const texts = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg') && visible(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const size = (e) => { const r = e.getBoundingClientRect(); return { what: (e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 8), w: Math.round(r.width), h: Math.round(r.height) }; };
    const presses = [...document.querySelectorAll('button, input, a.brand, .foot a')].filter(visible).map(size);
    const rowLinks = [...document.querySelectorAll('.names a')].filter(visible).map(size);
    const record = document.querySelector('#rec').getBoundingClientRect();
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      smallest: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
      low: presses.filter((t) => t.h < 44 || t.w < 44),
      lowRowLinks: rowLinks.filter((t) => t.h < 24),
      record: [Math.round(record.left), Math.round(record.top), Math.round(record.width)],
      fold: innerHeight,
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight),
    };
  });
  const fits = (m) => m.sideways <= 0 && m.smallest >= 12 && m.low.length === 0 && m.lowRowLinks.length === 0;
  const less = (m) => ({ sideways: m.sideways, smallest: m.smallest, low: m.low, lowRowLinks: m.lowRowLinks.slice(0, 3) });

  // ---- 1. the first screen
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  await snap('01-first.jpg');
  let m = await measure();
  const field = await page.evaluate(() => { const r = document.querySelector('#y').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
  check('first visit: the question and the year field are in the first screen', await text('#h') === '몇 년생이세요?' && field[1] < m.fold, { field, fold: m.fold });
  check('first visit: nothing runs off the side, type 12px or larger, everything to press 44px or more', fits(m), less(m));
  check('the page\'s own fonts are loaded', m.fonts.some((f) => /DG Gothic/.test(f)) && m.fonts.some((f) => /DG Digits/.test(f)), m.fonts);
  report.sizes[d.id] = { viewport: [d.w, d.h], field, record: m.record, smallest: m.smallest };

  // ---- 2. a year: the needle runs out and stops at twenty
  await page.locator('#y').click();
  await page.keyboard.type('1984', { delay: 60 });
  await sleep(900);
  await snap('02-playing.jpg');
  const mid = await state();
  await sleep(5200);
  const end = await state();
  await snap('03-twenty.jpg');
  await snap('03-twenty-full.jpg', { fullPage: true });
  m = await measure();
  check('1984: the needle runs outward and stops at twenty', mid.age > 0 && mid.age < 20 && end.age === 20 && await text('#h') === '스무 살이던 2004년', { mid: mid.age, end: end.age, h: await text('#h') });
  check('1984: with the record on, nothing runs off the side, type 12px or larger, everything to press 44px or more', fits(m), less(m));
  const band = await page.evaluate(() => { const scale = document.querySelector('#rec').getBoundingClientRect().width / 1000; return { px: +(31 * scale).toFixed(1), text: document.querySelector('#btp').textContent }; });
  check('1984: the words on the band read at 10px or larger', band.px >= 10 && /^스무 살 · 2004 甲申/.test(band.text), band);
  check('1984: the record is whole on a wide screen, and bleeds off both edges of a phone', d.w >= 600 ? m.record[0] >= 0 && m.record[0] + m.record[2] <= d.w : m.record[0] < 0 && m.record[0] + m.record[2] > d.w, m.record);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#nm li')].map((li) => ({ name: li.querySelector('a.n').href, links: [...li.querySelectorAll('.m a')].map((a) => a.href) })));
  check('1984: six names, each with its GenRank page and that category\'s ranking next to it', rows.length === 6 && rows.every((r) => /genrank\.com\/ko-kr\/e\//.test(r.name) && /genrank\.com\/ko-kr\/c\//.test(r.links[0])), rows[0]);

  // ---- 3. moving on the record
  await page.locator('#jump button:not(.day)', { hasText: '태어난 해' }).click();
  await sleep(250);
  await snap('04-born.jpg');
  check('태어난 해: the centre ring, the names of the birth year', (await state()).age === 0 && await text('#h') === '태어난 1984년', await text('#h'));
  const daily = (await state()).dailyAge;
  await page.locator('#jump .day').click();
  await sleep(250);
  await snap('05-day.jpg');
  check('오늘의 테: another year of this record every day', (await state()).age === daily && daily !== 20, { daily, h: await text('#h') });
  await top();
  await sleep(150);
  const box = await page.locator('#rec').boundingBox();
  await page.mouse.click(box.x + box.width / 2 + box.width * 0.43, box.y + box.height / 2);
  await sleep(250);
  check('pressing a ring near the rim moves the needle there', (await state()).age >= 36, await state());
  await page.locator('#jump button', { hasText: '스무 살' }).click();
  if (await shown('#wkb')) {
    await page.locator('#wkb').scrollIntoViewIfNeeded();
    await page.locator('#wkb').click();
    await sleep(200);
    await page.locator('#wkl').screenshot({ path: path.join(dir, '06-this-week.jpg'), type: 'jpeg', quality: 82 });
    m = await measure();
    check('이번 주: the names that newly stand on this record open in a list, each with the age it stands at', await shown('#wkl') && /이번 주 새로 듦/.test(await text('#wkl')) && fits(m), less(m));
  } else {      // a quiet week: nothing new stands on this record, and the page offers no list
    m = await measure();
    check('이번 주: nothing new stands on this record this week, and the line says so', /이 판에 0개가 새로 서고/.test(await text('#wkn')) && fits(m), { said: await text('#wkn'), ...less(m) });
  }

  // ---- 4. somebody else's twenty, asking, and what they write
  await page.locator('#ay').scrollIntoViewIfNeeded();
  await page.locator('#ay').click();
  await page.keyboard.type('1960', { delay: 60 });
  await sleep(400);
  await page.locator('#ask').screenshot({ path: path.join(dir, '07-mother.jpg'), type: 'jpeg', quality: 82 });
  m = await measure();
  check('엄마 1960: her twenty, two numbers side by side, the button that asks her', /엄마가 스무 살이던 1980년/.test(await text('#vs')) && /AI가 덜 아는 엄마의 스무 살은 엄마가 알아요/.test(await text('#vs')) && fits(m), less(m));
  await page.locator('#send').click();
  await sleep(500);
  const sent = await page.evaluate(() => { const i = document.querySelector('#sheet input'); return i ? i.value : document.querySelector('#sheet').textContent; });
  check('엄마에게 스무 살 묻기: the address of her asking page is handed over', sent.endsWith(`ask/1960/#who=${MOM}&from=1984`) || /보냈어요|복사/.test(sent), sent);

  // the page she lands on, with the data held back for a moment: what is there before it comes
  await page.route('**/data.json', async (route) => { await sleep(1600); try { await route.continue(); } catch (e) { /* the page moved on meanwhile */ } });
  await page.goto(`${BASE}ask/1960/#who=${MOM}&from=1984`, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await snap('08-asked-waiting.jpg');
  check('her page before the data comes: the question, her record and a line that the ranking is on its way', await text('#h') === '스무 살이던 1980년, 뭐가 기억나세요?' && await page.evaluate(() => !!document.querySelector('#art #band')) && /받아 오는 중이에요/.test(await text('#st') || ''), { h: await text('#h'), st: await text('#st') });
  await sleep(7500);
  await page.unroute('**/data.json');
  await snap('09-asked.jpg');
  check('her page: her record, the needle at twenty, the place to write', (await state()).mode === 'ask' && (await state()).age === 20 && await shown('#wr') && !(await shown('#st')), await state());
  const allFace = () => page.evaluate(async () => { await document.fonts.ready; const f = [...document.fonts].find((x) => /AC00/i.test(x.unicodeRange)); return f ? f.status : 'none'; });
  const before = await allFace();
  await page.locator('.memo').first().scrollIntoViewIfNeeded();
  await page.locator('.memo').first().click();
  await page.keyboard.type('조용필 창밖의 여자', { delay: 30 });
  await page.locator('.memo').nth(1).click();
  await page.keyboard.type('떡볶이와 통기타', { delay: 30 });
  await page.keyboard.press('Tab');
  await sleep(900);
  const after = await allFace();
  check('letters she types that the small font does not hold: the fuller face is fetched only then', before === 'unloaded' && after === 'loaded', { before, after });
  await top();
  await sleep(200);
  await snap('10-written.jpg');
  await snap('10-written-full.jpg', { fullPage: true });
  m = await measure();
  check('what she writes stands on the record', /조용필 창밖의 여자/.test(await text('#btp')) && fits(m), { band: await text('#btp'), ...less(m) });

  // ---- 5. her answer comes back, and stays next to my record
  const answer = await page.evaluate(() => { const S = window.DG_REC.state(); return `y/${S.birth}/#who=${encodeURIComponent(S.who)}&from=1984&m=${encodeURIComponent(S.mem.join('|'))}`; });
  await page.goto(BASE + answer, { waitUntil: 'networkidle' });
  await sleep(6200);
  await snap('11-back.jpg');
  await snap('11-back-full.jpg', { fullPage: true });
  check('the answer that came back: her words on her record', (await state()).mode === 're' && await text('#h') === '엄마의 스무 살, 1980년' && /조용필 창밖의 여자/.test(await text('#mem')), await text('#h'));
  await page.evaluate(() => localStorage.setItem('dg-day', 'an earlier day'));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await sleep(7000);
  await page.locator('#got').scrollIntoViewIfNeeded();
  await snap('12-kept.jpg');
  m = await measure();
  check('back on the first screen another day: my year is remembered and the needle is on today\'s ring', (await state()).birth === 1984 && (await state()).daily === true && /^오늘 틀어 드리는 해/.test(await text('#eb')), { s: await state(), eb: await text('#eb') });
  check('받아 둔 판: her record stands under mine', await shown('#got') && /엄마 1960 · 조용필 창밖의 여자/.test(await text('#gotl')) && fits(m), { got: await text('#gotl'), ...less(m) });

  // ---- 6. when the data does not come, and a year with nothing on it
  await page.route('**/data.json', (route) => route.abort());
  await page.goto(`${BASE}y/1984/`, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await top();
  await snap('13-no-data.jpg');
  check('when the data does not come: the built page still shows its year, and a line offers to try again', await text('#h') === '스무 살이던 2004년' && /받아 오지 못했어요/.test(await text('#st') || '') && await shown('#retry') && (await page.evaluate(() => document.querySelectorAll('#nm li').length)) === 6, { h: await text('#h'), st: await text('#st') });
  await page.unroute('**/data.json');
  await page.locator('#retry').click();
  await sleep(6500);
  check('다시 받기: the data comes and the record plays', (await state()).ready === true && (await state()).age === 20 && !(await shown('#st')), await state());
  // the first birth year in which nothing AI recommends this week came out (1900 in the week of 2026-12-27)
  const empty = await page.evaluate(() => { for (let year = 1900; year <= 1990; year++) if (!window.DG_REC.pick(year).length) return year; return null; });
  if (empty !== null) {
    await page.goto(`${BASE}y/${empty}/`, { waitUntil: 'networkidle' });
    await sleep(5200);
    await page.locator('#jump button:not(.day)', { hasText: '태어난 해' }).click();
    await sleep(300);
    await top();
    await snap('14-empty-year.jpg');
    m = await measure();
    check('a year with nothing on it says so and offers the nearest year that has names', /그해에 나온 것은 없어요/.test(await text('#s')) && await shown('#near') && fits(m), { year: empty, s: await text('#s'), ...less(m) });
  }

  // ---- 7. the other pages
  await page.goto(`${BASE}about/`, { waitUntil: 'networkidle' });
  await snap('15-about.jpg');
  m = await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth - innerWidth, h: document.querySelector('h1').textContent }));
  check('만든 방법: the page that names the sources opens and fits', m.h === '만든 방법과 자료의 출처' && m.sideways <= 0, m);
  // a year's address that has no page: the server answers 404, and the 404 page hands the address on to the first screen
  const missing = await page.goto(`${BASE}y/3000/`, { waitUntil: 'commit' });
  await page.waitForURL(/#y=3000$/, { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  await sleep(400);
  check('a year\'s address with no page answers 404 and is handed on to the first screen (an impossible year: the question)', missing.status() === 404 && /#y=3000$/.test(page.url()) && await text('#h') === '몇 년생이세요?', { status: missing.status(), url: page.url().replace(BASE, ''), h: await text('#h') });
  const nowhere = await page.goto(`${BASE}nothing/here`, { waitUntil: 'networkidle' });
  check('any other address that does not exist gets the 404 page with a way home', nowhere.status() === 404 && /없는 쪽이에요/.test(await text('h1')), nowhere.status());
  check('nothing was thrown in any page', errors.length === 0, errors.slice(0, 4));

  report.checks[d.id] = checks;
  await browser.close();
}
close();
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
const failed = Object.values(report.checks).flat().filter((c) => !c.pass).length;
console.log(failed ? `${failed} checks failed` : 'all checks passed');
