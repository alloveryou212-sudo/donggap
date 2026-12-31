// 「등짝」 초안: opens the page in real browsers (WebKit as an iPhone, Chromium as an Android phone), walks through it,
// takes pictures and writes what it checked to report.json.  usage: node test/dj-shots.mjs <out dir>
import { chromium, webkit, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || 'out/dj-shots';
fs.mkdirSync(out, { recursive: true });
const root = path.resolve('dj');
const TYPES = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json; charset=utf-8' };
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
  while (walker.nextNode()) { const n = walker.currentNode; if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || el.closest('script,style,[hidden],#hap') || !vis(el)) continue; const f = parseFloat(getComputedStyle(el).fontSize); if (f < minFont) { minFont = f; minEl = (el.id || el.className || el.tagName) + ':' + n.textContent.trim().slice(0, 12); } }
  const small = []; for (const el of document.querySelectorAll('#replies button, #snd, #sheet .acts button, #sheet .chip')) { if (el.closest('[hidden]') || !vis(el)) continue; const r = el.getBoundingClientRect(); if (r.height < 43.5) small.push(`${el.textContent.trim().slice(0, 10)} ${Math.round(r.height)}`); }
  const app = document.querySelector('#app').getBoundingClientRect(), nav = document.querySelector('.foot').getBoundingClientRect();
  return { minFont, minEl, small, overflow: document.documentElement.scrollWidth - window.innerWidth, footIn: nav.bottom <= window.innerHeight + 0.5, card: document.querySelector('#slot').getBoundingClientRect().height };
});

async function run(label, engine, device, extra = {}, full = true) {
  const browser = await engine.launch();
  const ctx = await browser.newContext({ ...device, locale: 'ko-KR', ...extra });
  const page = await ctx.newPage(); const errors = [], bad = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.push(r.url()); });
  try {
    const shot = (name) => page.screenshot({ path: path.join(out, `${label}-${name}.png`) });
    const said = async (ms = 9000) => { await page.waitForFunction(() => window.DJ.S.step === 'said' && !window.DJ.S.busy, null, { timeout: ms }); await sleep(450); };
    const row = (text) => page.locator('#replies button', { hasText: text }).first();
    const st = () => page.evaluate(() => ({ v: DJ.S.verdict, line: DJ.S.line, step: DJ.S.step, snd: DJ.snd() }));
    await page.goto(base + '/'); await page.evaluate(() => document.fonts.ready); await sleep(500);
    await shot('01-first');
    const q = await quality(page);
    check(`${label}: the smallest type on the first screen is 11.5px or more`, q.minFont >= 11.4, `${q.minFont}px at ${q.minEl}`);
    check(`${label}: every answer on the first screen is 44px tall or more`, q.small.length === 0, q.small.join(', '));
    check(`${label}: nothing scrolls sideways and the foot is on the screen`, q.overflow <= 0 && q.footIn, `overflow ${q.overflow}, card ${Math.round(q.card)}px`);
    check(`${label}: the first words are mom's`, (await page.locator('#momq').textContent()) === '뭐 사려고?');
    const fonts = await page.evaluate(() => [document.fonts.check('700 20px "DJ Serif"', '등짝'), document.fonts.check('900 20px "DJ Sans"', '찰싹'), document.fonts.check('500 20px "DJ Sans"', '이거요')]);
    check(`${label}: the page's own fonts are in use`, fonts.every(Boolean), fonts.join(','));
    await row('이거요').click(); await sleep(450); await shot('02-ask');
    check(`${label}: mom asks one question about the thing`, (await page.locator('#momq').textContent()) === '집에 있는 건 어쩌고?' && (await page.locator('#replies button').count()) === 3);
    if (full) {
      // the moments of the three ways to strike, each drawn at a fixed time
      for (const [v, variant, moments] of [['slap', 1, [['rise', 1300], ['hold', 'wind+-200'], ['wind', 'strike+-2'], ['fall', 'strike+48'], ['flash-a', 'C+10'], ['flash-b', 'C+60'], ['c150', 'C+150'], ['c330', 'C+330']]], ['slap', 2, [['hold', 'wind+-200'], ['fall', 'strike+48'], ['c150', 'C+150'], ['c330', 'C+330']]], ['slap', 3, [['hold', 'wind+-200'], ['c150', 'C+150'], ['c330', 'C+330']]], ['tok', 1, [['touch', 'C+20'], ['c300', 'C+300']]], ['pet', 1, [['c400', 'C+400'], ['c1000', 'C+1000']]], ['mine', 1, [['c200', 'C+200']]]]) {
        for (const [name, at] of moments) { await page.evaluate(([v, variant, at]) => { DJ.clear(); DJ.still(v, variant, at); }, [v, variant, at]); await sleep(120); await shot(`03-${v}${variant}-${name}`); }
      }
      await page.evaluate(() => { DJ.clear(); });
    }
    // a real strike, from the answer to mom's line
    await page.evaluate(() => { DJ.S.variant = 1; }); const t0 = Date.now(); await row('있는데 작아요').click(); await said(); const took = Date.now() - t0; await shot('04-said-slap');
    let s = await st();
    check(`${label}: "있는데 작아요" ends in a slap and her line`, s.v === 'slap' && s.line === '작은 게 아니라 네가 안 닦는 거야.', `${s.v} / ${s.line} / ${took} ms`);
    check(`${label}: sound runs after the first tap`, s.snd === 'running', s.snd);
    check(`${label}: the page stands straight again after the shake`, (await page.evaluate(() => document.querySelector('#app').style.transform)) === '');
    const q2 = await quality(page); check(`${label}: after the strike the three next steps are on the screen`, q2.footIn && q2.small.length === 0 && (await page.locator('#replies button').count()) === 3, q2.small.join(', '));
    if (full) {
      await page.locator('#why').click(); await sleep(400); await shot('05-why'); check(`${label}: "왜요?" shows the joke, the counted fact and the public data apart`, (await page.locator('#sheet dt').count()) === 3);
      await page.locator('#sheet .acts button', { hasText: '닫기' }).click(); await sleep(200);
      await row('친구도 한 대').click(); await sleep(600); await shot('06-share');
      const png = await page.evaluate(() => document.querySelector('#sheet canvas.pic').toDataURL('image/png')); fs.writeFileSync(path.join(out, `${label}-share-slap.png`), Buffer.from(png.split(',')[1], 'base64'));
      check(`${label}: the picture to send is drawn`, png.length > 40000, `${Math.round(png.length / 1024)} KB`);
      await page.locator('#sheet .acts button', { hasText: '친구가 받을 화면 보기' }).click(); await sleep(500); await shot('07-recv');
      check(`${label}: the friend's screen opens on "잠깐 이리 와 봐."`, (await page.locator('#momq').textContent()) === '잠깐 이리 와 봐.');
      await row('…네').click(); await said(); await shot('08-recv-said'); s = await st(); check(`${label}: the friend gets the same hand and line`, s.v === 'slap' && s.line === '작은 게 아니라 네가 안 닦는 거야.', `${s.v} / ${s.line}`);
      // the other hands
      for (const [ans, want, name] of [['집에 없어요', 'tok', '09-said-tok'], ['고장 났어요', 'pet', '10-said-pet'], ['고장 났어요', 'mine', '11-said-mine']]) {
        await page.evaluate(() => DJ.idle()); await sleep(200); await row('이거요').click(); await sleep(250); await row(ans).click(); await said(); await shot(name); s = await st();
        check(`${label}: "${ans}" gives ${want}`, s.v === want, `${s.v} / ${s.line}`);
      }
      // the same answer a second time gives another line
      await page.evaluate(() => DJ.idle()); await sleep(200); await row('이거요').click(); await sleep(250); await row('있는데 작아요').click(); await said(); s = await st();
      check(`${label}: the same answer again gives a different line`, s.line === '큰 걸 사면 큰 걸 안 닦겠지.', s.line);
      // the two other ways to strike, run for real
      for (const v of [2, 3]) { await page.evaluate((v) => { DJ.idle(); DJ.S.variant = v; }, v); await sleep(200); await row('이거요').click(); await sleep(250); await row('있는데 작아요').click(); await said(); await shot(`12-said-slap-way${v}`); }
      await row('친구도 한 대').click(); await sleep(600); const png3 = await page.evaluate(() => document.querySelector('#sheet canvas.pic').toDataURL('image/png')); fs.writeFileSync(path.join(out, `${label}-share-way3.png`), Buffer.from(png3.split(',')[1], 'base64'));
      await page.locator('#sheet .acts button', { hasText: '닫기' }).click(); await page.evaluate(() => { DJ.S.variant = 1; DJ.idle(); }); await sleep(200);
      // left to mom, the first slap of a visit cracks the screen too
      check(`${label}: left to mom, the ways to strike take turns, the screen first`, await page.evaluate(() => { DJ.S.variant = 0; DJ.S.slaps = 0; const a = []; for (let i = 0; i < 4; i++) { a.push(DJ.way()); DJ.S.slaps++; } DJ.S.variant = 1; return a.join(''); }) === '3123');
      // my own capture: a picture file goes in, and nothing leaves the device
      const before = outside.length, buf = await page.screenshot();
      await page.setInputFiles('#file', { name: 'cart.png', mimeType: 'image/png', buffer: buf }); await sleep(700); await shot('13-own-kind');
      check(`${label}: after my capture mom asks what it is, with the kinds to pick`, (await page.locator('#momq').textContent()) === '이게 뭔데?' && (await page.locator('#replies .chip').count()) === 12);
      await page.locator('#replies .chip', { hasText: '로봇청소기' }).click(); await sleep(300); await row('그건 로봇이 알아서').click(); await said(); await shot('14-own-said'); s = await st();
      check(`${label}: my capture is struck with the robot vacuum line`, s.v === 'slap' && s.line === '걔는 양말 못 줍는다.', `${s.v} / ${s.line}`);
      check(`${label}: the capture caused no request to anywhere`, outside.length === before && outside.length === 0, outside.slice(0, 3).join(' '));
      // holding off, three days later, the money that stayed
      await row('참을게요').click(); await sleep(300); await page.locator('.price input').fill('899000'); await page.locator('.price button').click(); await sleep(200); await shot('15-hold');
      await page.locator('#draft').click(); await sleep(300); await shot('16-draft-panel'); await page.locator('#sheet .acts button', { hasText: '사흘 뒤로 넘겨 보기' }).click(); await sleep(400); await shot('17-three-days');
      check(`${label}: three days later mom asks first`, (await page.locator('#momq').textContent()) === '그 로봇청소기, 아직도 사고 싶어?');
      await row('아니요, 이제 됐어요').click(); await sleep(300); await shot('18-kept'); check(`${label}: the money that stayed is counted`, (await page.locator('#fnote').textContent()).includes('899,000원'), await page.locator('#fnote').textContent());
      await page.evaluate(() => DJ.idle()); await sleep(200);
      // being the mom for a friend's capture
      await page.evaluate(() => { DJ.S.wantMode = 'mom'; }); await page.setInputFiles('#file', { name: 'friend.png', mimeType: 'image/png', buffer: buf }); await sleep(600);
      await page.locator('#replies .chip', { hasText: '캠핑 장비' }).click(); await sleep(300); await shot('19-mom-hand'); await row('찰싹 때리기').click(); await said(); await shot('20-mom-said'); s = await st();
      check(`${label}: as the mom I choose the hand, and a line of that kind comes`, s.v === 'slap' && s.line === '가 보고 사. 장비가 먼저 가는 캠핑은 없어.', `${s.v} / ${s.line}`);
      // a thing mom must not talk anyone out of
      await page.evaluate(() => { DJ.idle(); DJ.S.kind = 'care'; DJ.ask(); }); await sleep(300); await shot('21-care'); await row('그럼 살게요').click(); await said(); s = await st();
      check(`${label}: medicine and safety things are never struck`, s.v === 'pet', `${s.v} / ${s.line}`);
      // a thing she does not know
      await page.evaluate(() => { DJ.idle(); DJ.S.kind = 'etc'; DJ.ask(); }); await sleep(300); await row('네, 꼭 필요해요').click(); await said(); await shot('22-etc'); s = await st();
      check(`${label}: for a thing she does not know mom says so`, s.v === 'tok' && s.line.includes('잘 몰라서'), s.line);
    }
    check(`${label}: no script error`, errors.length === 0, errors.slice(0, 3).join(' | '));
    check(`${label}: every file loads and nothing is asked of another site`, bad.length === 0 && outside.length === 0, [...bad, ...outside].slice(0, 3).join(' '));
    report.notes.push(`${label}: vibrate ${await page.evaluate(() => typeof navigator.vibrate)}, share ${await page.evaluate(() => typeof navigator.share)}, canShare ${await page.evaluate(() => typeof navigator.canShare)}`);
  } catch (e) { check(`${label}: the walk finished`, false, String(e && e.message).slice(0, 300)); try { await page.screenshot({ path: path.join(out, `${label}-zz-where-it-stopped.png`) }); } catch (e2) {} }
  finally { await browser.close(); }
}

try {
  await run('iphone', webkit, devices['iPhone 14']);
  await run('android', chromium, devices['Pixel 7'], {}, false);
  await run('se', webkit, devices['iPhone SE'], {}, false);
  await run('kakao', webkit, devices['iPhone 14'], { userAgent: devices['iPhone 14'].userAgent + ' KAKAOTALK 10.4.5' }, false);
  await run('still', chromium, devices['Pixel 7'], { reducedMotion: 'reduce' }, false);
  await run('desktop', chromium, { viewport: { width: 1280, height: 800 } }, {}, false);
} finally {
  const fail = report.checks.filter((c) => !c.ok).length; report.summary = `${report.checks.length - fail} of ${report.checks.length} checks passed`;
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1)); console.log(report.summary); server.close();
}
process.exit(0);
