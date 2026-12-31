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
    const settled = async (ms = 11000) => { await page.waitForFunction(() => window.DJ.S.step === 'because' && !window.DJ.S.busy, null, { timeout: ms }); await sleep(reduced ? 250 : 1250); };
    const lineUp = (ms = 9000) => page.waitForFunction(() => window.DJ.S.step === 'said', null, { timeout: ms });
    const row = (text) => page.locator('#replies button', { hasText: text }).first();
    const st = () => page.evaluate(() => ({ v: DJ.S.verdict, line: DJ.S.line, step: DJ.S.step, key: DJ.S.key, snd: DJ.snd(), rows: document.querySelectorAll('#because > div').length, fact: (document.querySelector('#because dd.fact') || {}).textContent || '', href: (document.querySelector('#because a') || {}).href || '', over: document.querySelector('#verdict').scrollHeight - document.querySelector('#verdict').clientHeight }));
    const home = (si = 0) => page.evaluate((si) => { DJ.S.si = si; DJ.idle(); }, si);
    const two = async (a, b) => { await row(a).click(); await sleep(300); await row(b).click(); };
    const reduced = !!extra.reducedMotion;
    await page.goto(base + '/'); await page.evaluate(() => document.fonts.ready); await sleep(500);
    await shot('01-first');
    const q = await quality(page);
    check(`${label}: the smallest type on the first screen is 11.5px or more`, q.minFont >= 11.4, `${q.minFont}px at ${q.minEl}`);
    check(`${label}: every answer on the first screen is 44px tall or more`, q.small.length === 0, q.small.join(', '));
    check(`${label}: nothing scrolls sideways and the foot is on the screen`, q.overflow <= 0 && q.footIn, `overflow ${q.overflow}, card ${Math.round(q.card)}px`);
    check(`${label}: the first words are mom's`, (await page.locator('#momq').textContent()) === '뭐 사려고?');
    const fonts = await page.evaluate(() => [document.fonts.check('700 20px "DJ Serif"', '등짝'), document.fonts.check('900 20px "DJ Sans"', '찰싹'), document.fonts.check('500 20px "DJ Sans"', '이거요')]);
    check(`${label}: the page's own fonts are in use`, fonts.every(Boolean), fonts.join(','));
    const tap = await page.evaluate(() => { const out = []; for (const b of document.querySelectorAll('#replies button')) { const r = b.getBoundingClientRect(); for (const f of [0.15, 0.5, 0.85]) { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f); if (!e || !(e === b || b.contains(e))) out.push(`${b.textContent.trim().slice(0, 8)}@${f}: ${e ? e.id || e.tagName : 'none'}`); } } return out; });
    check(`${label}: nothing invisible lies over the answers`, tap.length === 0, tap.join(', '));
    await row('이거요').click(); await sleep(450); await shot('02-ask');
    const faceOn = () => page.evaluate(() => [...document.querySelectorAll('.face')].filter((c) => { if (c.closest('[hidden]') || !c.offsetWidth) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n > c.width * c.height * 0.3; }).length);
    check(`${label}: the little mom's face is beside her name while she asks`, (await faceOn()) === 1);
    check(`${label}: mom's first question is about what is already there`, (await page.locator('#momq').textContent()) === '지금 쓰는 게 있어?' && (await page.locator('#replies button').count()) === 3);
    if (full) {
      // the logic, checked as data: every pair of answers has a rule, and no question is there for show
      const logic = await page.evaluate(() => { const out = { missing: [], flat: [] };
        for (const [k, K] of Object.entries(DJ.KINDS)) { if (K.safe) continue; const T = DJ.TREE[K.tree || 'R'];
          for (const id of T.q1[1]) { const q2 = T.q2[id]; if (!q2) { out.missing.push(k + ':' + id); continue; } const vs = new Set(); for (const id2 of q2[1]) { const r = DJ.RULES[id + '.' + id2] && DJ.ruleOf(k, id + '.' + id2); if (!r) out.missing.push(k + ':' + id + '.' + id2); else vs.add(r.v); } if (vs.size < 2) out.flat.push(k + ':' + id); } }
        return out; });
      check(`${label}: every pair of answers leads to a verdict`, logic.missing.length === 0, logic.missing.join(' '));
      check(`${label}: no second question gives the same verdict whatever is answered`, logic.flat.length === 0, logic.flat.join(' '));
      // the moments of the three ways to strike, each drawn at a fixed time
      for (const [v, variant, moments] of [['slap', 1, [['rise', 1300], ['hold', 'wind+-200'], ['wind', 'strike+-2'], ['fall', 'strike+48'], ['flash-a', 'C+10'], ['flash-b', 'C+60'], ['c150', 'C+150'], ['c330', 'C+330']]], ['slap', 2, [['hold', 'wind+-200'], ['fall', 'strike+48'], ['c150', 'C+150'], ['c330', 'C+330']]], ['slap', 3, [['hold', 'wind+-200'], ['c150', 'C+150'], ['c330', 'C+330']]], ['tok', 1, [['touch', 'C+20'], ['c300', 'C+300']]], ['pet', 1, [['c400', 'C+400'], ['c1000', 'C+1000']]], ['mine', 1, [['c200', 'C+200']]]]) {
        for (const [name, at] of moments) { await page.evaluate(([v, variant, at]) => { DJ.clear(); DJ.still(v, variant, at); }, [v, variant, at]); await sleep(120); await shot(`03-${v}${variant}-${name}`); }
      }
      await page.evaluate(() => { DJ.clear(); });
    }
    // a real strike: two answers, the hand, her line, then the reason
    await page.evaluate(() => { DJ.S.variant = 1; }); const t0 = Date.now(); await row('있고 잘 돼요').click(); await sleep(350);
    check(`${label}: the second question follows from the first answer`, (await page.locator('#momq').textContent()) === '잘 되는데 왜 또 사?');
    if (full) await shot('02b-ask2');
    await row('새것이 갖고 싶어서요').click(); await lineUp(); await sleep(reduced ? 20 : 420); await shot('04-line-slap'); await settled(); const took = Date.now() - t0; await shot('05-because-slap');
    let s = await st();
    check(`${label}: one that works well and only wanting a new one ends in a slap`, s.v === 'slap' && s.key === 'fine.want' && s.line === '에어프라이어가 둘이면 닦을 바구니도 둘이야.', `${s.v} / ${s.line} / ${took} ms`);
    check(`${label}: under her line the reason has four parts, and what comes with the thing carries its source`, s.rows === 4 && /genrank\.com\/ko-kr\/q\//.test(s.href), `${s.rows} rows, ${s.href}`);
    check(`${label}: the reason fits the screen without scrolling`, s.over <= 1, `over by ${s.over}px`);
    check(`${label}: sound runs after the first tap`, s.snd === 'running', s.snd);
    check(`${label}: the page stands straight again after the shake`, (await page.evaluate(() => document.querySelector('#app').style.transform)) === '');
    check(`${label}: her face stays beside her name on the reason screen`, (await faceOn()) === 1);
    const q2 = await quality(page); check(`${label}: after the strike the three next steps are on the screen`, q2.footIn && q2.small.length === 0 && (await page.locator('#replies button').count()) === 3, q2.small.join(', '));
    check(`${label}: the smallest type on the reason screen is 11.5px or more`, q2.minFont >= 11.4, `${q2.minFont}px at ${q2.minEl}`);
    if (full) {
      await page.locator('#why2').click(); await sleep(400); await shot('06-why');
      const seen = await page.evaluate(() => { const s = document.querySelector('#sheet'), c = getComputedStyle(s), r = s.getBoundingClientRect(), top = document.elementFromPoint(innerWidth / 2, Math.min(innerHeight - 30, r.top + 40)); return { op: c.opacity, tf: c.transform, vis: c.visibility, disp: c.display, z: c.zIndex, rect: [r.left, r.top, r.width, r.height].map(Math.round), vh: innerHeight, top: top ? (top.id || top.tagName) + (top.closest('#sheet') ? ' in sheet' : '') : 'none', anim: s.getAnimations().map((a) => a.playState + '@' + Math.round(a.currentTime)).join(','), appTf: getComputedStyle(document.querySelector('#app')).transform, bg: c.backgroundColor }; });
      report.notes.push(`${label}: why sheet ${JSON.stringify(seen)}`); await sleep(900); await shot('06b-why-late');
      check(`${label}: the "왜요?" sheet is on the screen, not only in the page`, seen.op === '1' && seen.rect[3] > 200 && seen.rect[1] >= 0 && seen.rect[1] + seen.rect[3] <= seen.vh + 1 && seen.top.endsWith('in sheet'), JSON.stringify(seen)); check(`${label}: "왜요?" tells the joke, the questions, the count and the fact apart`, (await page.locator('#sheet dt').count()) === 4);
      await page.locator('#sheet .acts button', { hasText: '닫기' }).click(); await sleep(200);
      await row('친구도 한 대').click(); await sleep(600); await shot('07-share');
      const png = await page.evaluate(() => document.querySelector('#sheet canvas.pic').toDataURL('image/png')); fs.writeFileSync(path.join(out, `${label}-share-slap.png`), Buffer.from(png.split(',')[1], 'base64'));
      check(`${label}: the picture to send is drawn`, png.length > 40000, `${Math.round(png.length / 1024)} KB`);
      await page.locator('#sheet .acts button', { hasText: '친구가 받을 화면 보기' }).click(); await sleep(500); await shot('08-recv');
      check(`${label}: the friend's screen opens on "잠깐 이리 와 봐."`, (await page.locator('#momq').textContent()) === '잠깐 이리 와 봐.');
      await row('…네').click(); await settled(); await shot('09-recv-because'); s = await st(); check(`${label}: the friend gets the same hand, line and reason`, s.v === 'slap' && s.line === '에어프라이어가 둘이면 닦을 바구니도 둘이야.' && s.rows === 4, `${s.v} / ${s.line} / ${s.rows}`);
      // changing an answer changes the hand
      for (const [a, b, want, name] of [['있고 잘 돼요', '모자란 게 하나 있어요', 'tok', '10-because-tok'], ['있는데 이걸론 안 돼요', '못 쓰게 됐어요', 'pet', '11-because-pet'], ['있는데 이걸론 안 돼요', '작아서 모자라요', 'mine', '12-because-mine'], ['없어요', '언제 쓸지는 모르겠어요', 'slap', '13-because-someday'], ['없어요', '선물이에요', 'tok', '14-because-gift']]) {
        await home(0); await sleep(200); await row('이거요').click(); await sleep(250); await two(a, b); await settled(); await shot(name); s = await st();
        check(`${label}: "${a}" then "${b}" gives ${want}`, s.v === want && s.over <= 1, `${s.v} / ${s.line} / over ${s.over}`);
      }
      // the same answers a second time give another joke
      await home(0); await sleep(200); await row('이거요').click(); await sleep(250); await two('있고 잘 돼요', '새것이 갖고 싶어서요'); await settled(); s = await st();
      check(`${label}: the same answers again give a different line`, s.line === '집에 있는 애가 들으면 서운해.', s.line);
      // the two other ways to strike, run for real
      for (const [v, actor] of [[3, 'kkoma'], [1, 'glove'], [2, 'glove'], [3, 'glove']]) { await home(0); await page.evaluate(([v, actor]) => { DJ.S.variant = v; DJ.S.actor = actor; DJ.setActor(actor); }, [v, actor]); await sleep(200); await row('이거요').click(); await sleep(250); await two('있고 잘 돼요', '새것이 갖고 싶어서요'); await lineUp(); await sleep(420); await shot(`15-line-slap-${actor}-way${v}`); await settled(); }
      await page.evaluate(() => { DJ.S.actor = 'kkoma'; DJ.setActor('kkoma'); });
      await row('친구도 한 대').click(); await sleep(600); const png3 = await page.evaluate(() => document.querySelector('#sheet canvas.pic').toDataURL('image/png')); fs.writeFileSync(path.join(out, `${label}-share-way3.png`), Buffer.from(png3.split(',')[1], 'base64'));
      await page.locator('#sheet .acts button', { hasText: '닫기' }).click(); await page.evaluate(() => { DJ.S.variant = 1; }); await home(0); await sleep(200);
      check(`${label}: left to mom, the ways to strike take turns, the screen first`, await page.evaluate(() => { DJ.S.variant = 0; DJ.S.slaps = 0; const a = []; for (let i = 0; i < 4; i++) { a.push(DJ.way()); DJ.S.slaps++; } DJ.S.variant = 1; return a.join(''); }) === '3131');
      // gear for something you do: the questions are about doing it
      await home(1); await sleep(250); await shot('16-first-treadmill'); await row('이거요').click(); await sleep(300); await shot('17-ask-treadmill');
      check(`${label}: for gear mom asks how it is done now`, (await page.locator('#momq').textContent()) === '그거, 지금은 어떻게 하고 있는데?');
      await two('지금은 안 하고 있어요', '정했어요'); await lineUp(); await sleep(420); await shot('18-line-tok'); await settled(); await shot('19-because-tok-treadmill'); s = await st();
      check(`${label}: not doing it yet, but a day is set: a tap and something to try first`, s.v === 'tok' && s.key === 'notyet.set' && s.rows === 4 && s.over <= 1, `${s.v} / ${s.key} / over ${s.over}`);
      // a broken one is replaced with a pat, and the fact is a public one
      await home(2); await sleep(250); await shot('20-first-stick'); await row('이거요').click(); await sleep(300); await two('있는데 이걸론 안 돼요', '못 쓰게 됐어요'); await lineUp(); await sleep(900); await shot('21-line-pet'); await settled(); await shot('22-because-pet-stick'); s = await st();
      check(`${label}: a broken one gets a pat, with the agency's figure and its source`, s.v === 'pet' && /2만 9천 원/.test(s.fact) && /korea\.kr/.test(s.href) && s.over <= 1, `${s.v} / ${s.fact} / ${s.href}`);
      for (const [si, name] of [[3, '23-first-purifier'], [4, '24-first-coffee'], [5, '25-first-tumbler']]) { await home(si); await sleep(250); await shot(name); }
      // my own captures, of several shapes. Nothing leaves the device, and the thing is named by typing or by a tap.
      const before = outside.length;
      const mkCapture = (kind) => page.evaluate(async (kind) => { const A = window.DJART, F = { sans: '"DJ Sans", system-ui, sans-serif', serif: '"DJ Serif", serif' }, it = { photo: 'purifier', store: '보기에어 공식스토어', title: '공기청정기 18평형 H13 필터 저소음', rate: '4.8', reviews: 5120, price: 219000, was: 279000 };
        const c = document.createElement('canvas'), x = c.getContext('2d');
        if (kind === 'tall') { c.width = 780; c.height = 2860; A.drawShotTall(x, 780, F, it); } else if (kind === 'dark') { c.width = 1170; c.height = 2532; x.fillStyle = '#121213'; x.fillRect(0, 0, 1170, 2532); A.drawShot(x, 1170, 1560, it, F, { dark: true }); }
        else if (kind === 'order') { c.width = 900; c.height = 1200; A.drawShot(x, 900, 1200, it, F, { kind: 'order' }); } else { c.width = 1600; c.height = 900; x.fillStyle = '#fff'; x.fillRect(0, 0, 1600, 900); x.save(); x.translate(500, 0); A.drawShot(x, 600, 800, it, F); x.restore(); }
        return c.toDataURL('image/png'); }, kind);
      for (const [kind, typed, want] of [['tall', '공기청정기', 'purifier'], ['dark', '공청기', 'purifier'], ['order', '로청', 'robot'], ['wide', '캣타워', 'etc']]) {
        const url = await mkCapture(kind); await home(0); await page.setInputFiles('#file', { name: kind + '.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') }); await sleep(700); await shot(`26-own-${kind}`);
        const okAsk = (await page.locator('#momq').textContent()) === '이게 뭔데?' && (await page.locator('.name input').count()) === 1 && (await page.locator('#replies .chip').count()) === 10;
        await page.locator('.name input').fill(typed); await page.locator('.name button').click(); await sleep(350);
        const got = await page.evaluate(() => ({ k: DJ.S.kind, q: document.querySelector('#momq').textContent, named: DJ.S.named }));
        check(`${label}: a ${kind} capture goes in, and "${typed}" is taken as ${want}`, okAsk && got.k === want && got.q === '지금 쓰는 게 있어?', `${got.k} / ${got.q} / ${got.named}`);
      }
      await shot('27-own-ask'); await two('있고 잘 돼요', '새것이 갖고 싶어서요'); await settled(); await shot('28-own-because'); s = await st();
      check(`${label}: for a thing she does not know, mom says so and judges by the answers alone`, s.v === 'slap' && s.fact.includes('엄마는 몰라') && s.href === '' && s.rows === 4, `${s.v} / ${s.fact}`);
      check(`${label}: the captures caused no request to anywhere`, outside.length === before && outside.length === 0, outside.slice(0, 3).join(' '));
      // holding off, three days later, the money that stayed
      await row('참을게요').click(); await sleep(300); await page.locator('.price input').fill('89000'); await page.locator('.price button').click(); await sleep(200); await shot('29-hold');
      await page.locator('#draft').click(); await sleep(300); await shot('30-draft-panel'); await page.locator('#sheet .acts button', { hasText: '사흘 뒤로 넘겨 보기' }).click(); await sleep(400); await shot('31-three-days');
      check(`${label}: three days later mom asks first, by the name I typed`, (await page.locator('#momq').textContent()) === '그 캣타워, 아직도 사고 싶어?', await page.locator('#momq').textContent());
      await row('아니요, 이제 됐어요').click(); await sleep(300); await shot('32-kept'); check(`${label}: the money that stayed is counted`, (await page.locator('#fnote').textContent()).includes('89,000원'), await page.locator('#fnote').textContent());
      // being the mom for a friend's capture
      await home(0); await sleep(200); await page.evaluate(() => { DJ.S.wantMode = 'mom'; }); await page.setInputFiles('#file', { name: 'friend.png', mimeType: 'image/png', buffer: await page.screenshot() }); await sleep(600);
      await page.locator('#replies .chip', { hasText: '캠핑 장비' }).click(); await sleep(300); await shot('33-mom-hand'); await row('찰싹 때리기').click(); await settled(); await shot('34-mom-because'); s = await st();
      check(`${label}: as the mom I choose the hand, and a line of that kind comes`, s.v === 'slap' && s.line === '안 돼. 내려놔.' && s.rows === 0, `${s.v} / ${s.line}`);
      // a thing mom must not talk anyone out of
      await page.evaluate(() => { DJ.idle(); DJ.S.kind = 'care'; DJ.ask(); }); await sleep(300); await shot('35-care'); await row('그럼 살게요').click(); await settled(); s = await st();
      check(`${label}: medicine and safety things are never struck`, s.v === 'pet', `${s.v} / ${s.line}`);
    }
    check(`${label}: no script error`, errors.length === 0, errors.slice(0, 3).join(' | '));
    check(`${label}: every file loads and nothing is asked of another site`, bad.length === 0 && outside.length === 0, [...bad, ...outside].slice(0, 3).join(' '));
    report.notes.push(`${label}: vibrate ${await page.evaluate(() => typeof navigator.vibrate)}, share ${await page.evaluate(() => typeof navigator.share)}, canShare ${await page.evaluate(() => typeof navigator.canShare)}`);
  } catch (e) { check(`${label}: the walk finished`, false, String(e && e.message).slice(0, 1400)); try { await page.screenshot({ path: path.join(out, `${label}-zz-where-it-stopped.png`) }); } catch (e2) {} }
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
