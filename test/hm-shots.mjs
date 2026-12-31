// 「호명」: opens the scene in real browsers (WebKit as an iPhone, Chromium as an Android phone), upright and on its side,
// takes pictures and writes what it checked to report.json.  usage: node test/hm-shots.mjs <out dir>
import { chromium, webkit, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || 'out/hm-shots';
fs.mkdirSync(out, { recursive: true });
const root = path.resolve('hm');
const TYPES = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(root, decodeURIComponent(u.pathname)); if (f.endsWith(path.sep) || u.pathname === '/') f = path.join(root, 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const report = { when: new Date().toISOString(), checks: [], notes: [] };
const check = (name, ok, detail = '') => { report.checks.push({ name, ok: !!ok, detail: String(detail) }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${detail}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const quality = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01; };
  let minFont = 99, minEl = ''; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const n = walker.currentNode; if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || el.closest('script,style,#led,[hidden]') || !vis(el)) continue; const f = parseFloat(getComputedStyle(el).fontSize); if (f < minFont) { minFont = f; minEl = el.tagName + '#' + el.id + '.' + el.className + ' ' + n.textContent.trim().slice(0, 30); } }
  const small = []; for (const el of document.querySelectorAll('button,input[type=text],a.btn,a.txtbtn')) { if (el.closest('#led,[hidden],#hap') || !vis(el)) continue; const r = el.getBoundingClientRect(); if (r.height < 43.5) small.push(`${el.id || el.className || el.textContent.trim().slice(0, 12)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
  return { minFont, minEl, small, overflow: document.documentElement.scrollWidth - window.innerWidth };
});

async function run(label, engine, device, extra = {}) {
  const browser = await engine.launch();
  const ctx = await browser.newContext({ ...device, locale: 'ko-KR', ...extra });
  const page = await ctx.newPage(); const errors = []; const bad = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  try {
  const shot = (name, opt = {}) => page.screenshot({ path: path.join(out, `${label}-${name}.png`), ...opt });
  const open = async (q) => { await page.goto(`${base}/?${q}`); await page.evaluate(() => document.fonts.ready); await sleep(500); };
  const vp = page.viewportSize();

  // 1. first screen
  await open('u=ko'); await sleep(700); await shot('01-idle-ko');
  const q0 = await quality(page); check(`${label} idle: smallest type`, q0.minFont >= 12, `${q0.minFont}px ${q0.minEl}`); check(`${label} idle: touch targets 44px`, q0.small.length === 0, q0.small.join(', ')); check(`${label} idle: no sideways scroll`, q0.overflow <= 0, q0.overflow);

  // 2. the roll call, typed and tapped the way a person would
  await page.locator('#name').tap(); await page.locator('#name').fill('방탄소년단'); await page.locator('#go').tap();
  await sleep(1300); await shot('02-count-mid');
  await page.waitForFunction(() => !document.querySelector('#acts').classList.contains('wait'), null, { timeout: 12000 }); await sleep(900);
  await shot('03-result-ko-bts');
  const r1 = await page.evaluate(() => ({ num: document.querySelector('#num').textContent, lit: window.HMTEST.hall.on.length, snd: window.HMTEST.snd(), fold: document.querySelector('#acts').getBoundingClientRect().bottom, h: window.innerHeight }));
  check(`${label} fonts drawn`, await page.evaluate(() => document.fonts.check('900 20px "HM Sans"', '호명') && document.fonts.check('900 20px "HM Num"', '57')), ''); check(`${label} 방탄소년단: number`, r1.num === '57', r1.num); check(`${label} 방탄소년단: lights`, r1.lit === 57, r1.lit); check(`${label} buttons inside the first screen`, r1.fold <= r1.h + 1, `${Math.round(r1.fold)} of ${r1.h}`);
  report.notes.push(`${label}: audio after a tap = ${r1.snd}`);
  const q1 = await quality(page); check(`${label} result: smallest type`, q1.minFont >= 12, `${q1.minFont}px ${q1.minEl}`); check(`${label} result: touch targets 44px`, q1.small.length === 0, q1.small.join(', ')); check(`${label} result: no sideways scroll`, q1.overflow <= 0, q1.overflow);
  await shot('04-result-ko-bts-full', { fullPage: true, scale: 'css' });

  // 3. a light, tapped
  const seat = await page.evaluate(() => { const H = window.HMTEST.hall, r = H.c.getBoundingClientRect(), L = H.on.slice().sort((a, b) => a.v - b.v), s = L[Math.floor(L.length / 2)]; return { x: r.left + s.u * H.w, y: r.top + H.top + s.v * H.span }; });
  await page.touchscreen.tap(seat.x, seat.y); await sleep(500);
  check(`${label} tapping a light opens its answer`, await page.evaluate(() => !document.querySelector('#sheet').hidden), ''); await shot('05-seat-sheet');
  await page.evaluate(() => { document.querySelector('#sheet').hidden = true; });

  // 4. the board, by button while the phone stays upright
  await page.locator('#bled').tap(); await sleep(900); await shot('06-led-upright-name'); await sleep(1700); await shot('06-led-upright-number');
  const lit = () => page.evaluate(() => { const c = document.querySelector('#ledc'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] > 200 && d[i + 1] > 120) n++; return n; });
  check(`${label} board by button: dots lit`, (await lit()) > 50, await lit());
  await page.evaluate(() => window.HMTEST.ledShow(1)); await sleep(2600); await shot('07-led-upright-quote');
  await page.evaluate(() => window.HMTEST.ledClose());

  // 5. the phone on its side
  await page.setViewportSize({ width: Math.max(vp.width, vp.height) + (label === 'android' ? 0 : 0), height: Math.min(vp.width, vp.height) - (label === 'android' ? 22 : 50) }); await sleep(1000);
  const side = await page.evaluate(() => ({ open: window.HMTEST.led.open, auto: window.HMTEST.led.auto })); check(`${label} on its side: board opens by itself`, side.open && side.auto, JSON.stringify(side));
  await shot('08-led-landscape-name'); check(`${label} on its side: dots lit`, (await lit()) > 50, await lit()); await sleep(1500); await shot('08-led-landscape-number'); await sleep(2100); await shot('08-led-landscape-tail');
  await page.evaluate(() => window.HMTEST.ledShow(1)); await sleep(2600); await shot('09-led-landscape-quote');
  await page.evaluate(() => window.HMTEST.ledShow(3)); await sleep(2600); await shot('10-led-landscape-quote2');
  await page.setViewportSize(vp); await sleep(700);
  check(`${label} upright again: board closes`, await page.evaluate(() => !window.HMTEST.led.open), '');

  // 6. one picture to send
  await page.locator('#bcard').tap(); await page.waitForSelector('#cardimg', { timeout: 8000 }); await sleep(600); await shot('11-card-sheet');
  const saveCard = async (name) => { const url = await page.evaluate(async () => { const c = await window.HMTEST.makeCard(); return c ? c.toDataURL('image/png') : ''; }); if (url) fs.writeFileSync(path.join(out, `${label}-card-${name}.png`), Buffer.from(url.split(',')[1], 'base64')); check(`${label} card ${name}`, url.length > 20000, `${Math.round(url.length / 1024)} KB`); };
  await saveCard('ko-bts');
  report.notes.push(`${label}: can share a file = ${await page.evaluate(() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (e) { return 'error'; } })}, navigator.share = ${await page.evaluate(() => typeof navigator.share)}, vibrate = ${await page.evaluate(() => typeof navigator.vibrate)}`);

  // 7. other languages and other names
  const cases = [['en-bts', 'u=en&n=BTS&i=1', '38'], ['ja-bts', 'u=ja&n=BTS&i=1', '12'], ['ko-trot', 'u=ko&n=' + encodeURIComponent('임영웅') + '&i=1', '45'], ['ko-band', 'u=ko&n=' + encodeURIComponent('자우림') + '&i=1', '11'], ['ko-few', 'u=ko&n=' + encodeURIComponent('데이식스') + '&i=1', '3'], ['en-member', 'u=en&n=Jungkook&i=1', '9'], ['ko-zero', 'u=ko&n=' + encodeURIComponent('우리동네가수') + '&i=1', '0']];
  let n = 12;
  for (const [name, q, want] of cases) {
    await open(q); await sleep(600); const got = await page.evaluate(() => document.querySelector('#num').textContent); check(`${label} ${name}: number`, got === want, got);
    await shot(`${n}-result-${name}`); await shot(`${n}-result-${name}-full`, { fullPage: true, scale: 'css' }); n++;
    const qq = await quality(page); check(`${label} ${name}: type, targets, width`, qq.minFont >= 12 && qq.small.length === 0 && qq.overflow <= 0, `${qq.minFont}px ${qq.minEl} | ${qq.small.join(', ')} | ${qq.overflow}`);
    if (label === 'iphone' && name !== 'ko-few') await saveCard(name);
    if (name === 'ko-zero') { await page.locator('#own').tap(); await sleep(700); check(`${label} zero: one light of my own`, await page.evaluate(() => window.HMTEST.hall.on.length === 1), ''); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(300); await shot(`${n}-zero-own-light`); n++;
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.locator('#ownled').tap(); await sleep(400); await page.locator('#lown').fill('오늘도 고마워'); await sleep(1500); await shot(`${n}-zero-own-cheer`); n++; await page.evaluate(() => window.HMTEST.ledClose()); }
  }
  // 8. the three first screens
  for (const ui of ['en', 'ja']) { await open('u=' + ui); await sleep(600); await shot(`${n}-idle-${ui}`); n++; const qq = await quality(page); check(`${label} idle ${ui}: type, targets, width`, qq.minFont >= 12 && qq.small.length === 0 && qq.overflow <= 0, `${qq.minFont}px ${qq.minEl} | ${qq.small.join(', ')} | ${qq.overflow}`); }
  check(`${label} no script errors`, errors.length === 0, errors.slice(0, 4).join(' | ')); check(`${label} every file loads`, bad.length === 0, bad.slice(0, 4).join(' | '));
  } finally { await browser.close(); }
}

async function quick(label, engine, device, extra) {
  const browser = await engine.launch(); try { const ctx = await browser.newContext({ ...device, locale: 'ko-KR', ...extra }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(`${base}/?u=ko`); await page.evaluate(() => document.fonts.ready); await sleep(600);
  await page.locator('#name').tap(); await page.locator('#name').fill('BTS'); await page.locator('#go').tap(); const t0 = Date.now();
  await page.waitForFunction(() => !document.querySelector('#acts').classList.contains('wait'), null, { timeout: 12000 }); const took = Date.now() - t0; await sleep(500);
  const num = await page.evaluate(() => document.querySelector('#num').textContent); check(`${label}: number`, num === '57', `${num} after ${took} ms`);
  await page.screenshot({ path: path.join(out, `${label}-result.png`) });
  await page.locator('#bled').tap(); await sleep(2800); await page.screenshot({ path: path.join(out, `${label}-led.png`) });
  check(`${label}: board opens by button`, await page.evaluate(() => window.HMTEST.led.open), ''); check(`${label}: no script errors`, errors.length === 0, errors.join(' | '));
  return took; } finally { await browser.close(); }
}

const iphone = devices['iPhone 14'], pixel = devices['Pixel 7'];
for (const [label, fn] of [['iphone', () => run('iphone', webkit, iphone)], ['android', () => run('android', chromium, pixel)],
  ['kakao-ios', () => quick('kakao-ios', webkit, iphone, { userAgent: iphone.userAgent + ' KAKAOTALK 11.3.5' })],
  ['still', async () => { const ms = await quick('still', webkit, iphone, { reducedMotion: 'reduce' }); check('still: with motion reduced the number comes at once', ms < 1200, `${ms} ms`); }],
  ['desktop', () => quick('desktop', chromium, { viewport: { width: 1280, height: 800 }, hasTouch: true })]]) {
  try { await fn(); } catch (e) { check(`${label} ran to the end`, false, String(e.message).slice(0, 300)); }
}
report.passed = report.checks.filter((c) => c.ok).length; report.total = report.checks.length;
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(`${report.passed} of ${report.total} passed`);
server.close(); process.exit(0);
