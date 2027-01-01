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
  page.on('console', (m) => { if (m.type() === 'error' && !/^(Estimating resolution as \d+|Detected \d+ diacritics)$/.test(m.text())) errors.push('console: ' + m.text()); });      // the reading engine notes the size of letters it guessed, and marks it saw, on the error channel; those are not errors
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.push(r.url()); });
  try {
    const shot = (name) => page.screenshot({ path: path.join(out, `${label}-${name}.png`) });
    const settled = async (ms = 11000) => { await page.waitForFunction(() => window.DJ.S.step === 'because' && !window.DJ.S.busy, null, { timeout: ms }); await sleep(reduced ? 250 : 1250); };
    const lineUp = (ms = 9000) => page.waitForFunction(() => window.DJ.S.step === 'said', null, { timeout: ms });
    const row = (text) => page.locator('#replies button', { hasText: text }).first();
    const st = () => page.evaluate(() => ({ v: DJ.S.verdict, line: DJ.S.line, step: DJ.S.step, key: DJ.S.key, snd: DJ.snd(), rows: document.querySelectorAll('#because > div').length, fact: (document.querySelector('#because dd.fact') || {}).textContent || '', href: (document.querySelector('#because a') || {}).href || '', over: document.querySelector('#verdict').scrollHeight - document.querySelector('#verdict').clientHeight }));
    const home = (si = 0) => page.evaluate((si) => { DJ.S.usedSample = false; DJ.S.si = si; DJ.idle(); }, si);
    const two = async (a, b) => { await row(a).click(); await sleep(300); await row(b).click(); };
    const named = (ms = 90000) => page.waitForFunction(() => ['name', 'kind', 'momhand'].includes(window.DJ.S.step), null, { timeout: ms });
    const into = async (mine = '제가') => { await row('이거요').click(); await named(); await sleep(150); await row(mine).click(); await sleep(300); };
    const readNote = async (what) => { const r = await page.evaluate(() => { const r = DJ.S.read; return r ? { name: r.name, sure: r.sure, list: r.list, word: r.word, price: r.price, ms: r.ms, second: r.second, why: r.why } : null; }); report.notes.push(`${label}: read ${what} ${JSON.stringify(r)}`); return r; };
    const momq = () => page.locator('#momq').textContent();
    const reduced = !!extra.reducedMotion;
    await page.goto(base + '/'); await page.evaluate(() => document.fonts.ready); await sleep(500);
    await shot('01-first');
    const q = await quality(page);
    check(`${label}: the smallest type on the first screen is 11.5px or more`, q.minFont >= 11.4, `${q.minFont}px at ${q.minEl}`);
    check(`${label}: every answer on the first screen is 44px tall or more`, q.small.length === 0, q.small.join(', '));
    check(`${label}: nothing scrolls sideways and the foot is on the screen`, q.overflow <= 0 && q.footIn, `overflow ${q.overflow}, card ${Math.round(q.card)}px`);
    check(`${label}: the first words are mom's, and one line under them says what this is`, (await page.locator('#momq').textContent()) === '뭐 사려고?' && /엄마가 두 가지를 물어요/.test(await page.locator('#hint').textContent()));
    const palNow = () => page.evaluate(() => { const c = document.querySelector('#pal'), on = document.querySelector('#slot').classList.contains('pal'), r = c.getBoundingClientRect(); let ink = 0; if (on && c.width) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) ink++; } return { on, ink, right: Math.round(window.innerWidth - r.right), w: Math.round(r.width), h: Math.round(r.height) }; });
    { const pl = await palNow(); check(`${label}: the little mom stands by the capture on the first screen, glove up, inside the screen`, pl.on && pl.ink > 20 && pl.right >= 0, JSON.stringify(pl)); }
    const fonts = await page.evaluate(() => [document.fonts.check('700 20px "DJ Serif"', '등짝'), document.fonts.check('900 20px "DJ Sans"', '찰싹'), document.fonts.check('500 20px "DJ Sans"', '이거요')]);
    check(`${label}: the page's own fonts are in use`, fonts.every(Boolean), fonts.join(','));
    const tap = await page.evaluate(() => { const out = []; for (const b of document.querySelectorAll('#replies button')) { const r = b.getBoundingClientRect(); for (const f of [0.15, 0.5, 0.85]) { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f); if (!e || !(e === b || b.contains(e))) out.push(`${b.textContent.trim().slice(0, 8)}@${f}: ${e ? e.id || e.tagName : 'none'}`); } } return out; });
    check(`${label}: nothing invisible lies over the answers`, tap.length === 0, tap.join(', '));
    // mom reads the capture herself: the first sample is a trainer
    await row('이거요').click(); await sleep(120);
    { const lk = await page.evaluate(() => [document.querySelector('#momq').textContent, document.querySelector('#hint').textContent, document.querySelector('#slot').className]); check(`${label}: while she reads, she says so, promises the capture stays here, and leans in to look`, lk[0] === '어디 보자.' && /어디로도 안 보내요/.test(lk[1]) && /pal/.test(lk[2]) && /reading/.test(lk[2]), lk.join(' / ')); }
    await sleep(280); await shot('02-look');
    await named(); await sleep(250); await shot('02a-named-shoes');
    const r0 = await readNote('the sample trainer'), q0 = await momq(), h0 = await page.locator('#hint').textContent();
    check(`${label}: mom says what the first sample is before I do`, /^(스니커즈|운동화)네\? 또\?$/.test(q0) && (await page.locator('#replies button').count()) === 3, q0);
    check(`${label}: she read it off the capture, the word and the price`, !!r0 && r0.sure && /읽었어요/.test(h0) && /89,000원/.test(h0), `${h0} ${JSON.stringify(r0)}`);
    const q1 = await quality(page); check(`${label}: the three answers under her guess are 44px tall or more and on the screen`, q1.small.length === 0 && q1.footIn && q1.overflow <= 0, q1.small.join(', '));
    await row('제가 신을 거예요').click(); await sleep(300); await shot('02b-ask-shoes');
    check(`${label}: for shoes mom asks how many like it there are`, (await momq()) === '비슷한 거, 지금 몇 개 있어?');
    { const pl = await palNow(); check(`${label}: she is still there while she asks`, pl.on, JSON.stringify(pl)); }
    await two('셋은 넘어요', '몇 번 못 신고 나갔어요'); await settled(); await shot('02c-because-shoes');
    { const pl = await palNow(); check(`${label}: once she has struck, the little figure by the capture is gone (her face stays by her name)`, !pl.on, JSON.stringify(pl)); }
    { const s0 = await st(); check(`${label}: more than three and the last pair hardly worn is a slap, with three lines of reason and no made-up fact`, s0.v === 'slap' && s0.key === 'w3.wrare' && s0.rows === 3 && s0.href === '' && s0.over <= 1, `${s0.v} / ${s0.key} / ${s0.rows} / over ${s0.over}`); }
    if (full) {
      await row('친구도 한 대').click(); await sleep(600); await page.locator('#sheet .acts button', { hasText: '친구가 받을 화면 보기' }).click(); await sleep(500); const hq = await page.locator('#hint').textContent();
      await row('…네').click(); await settled(); const sf = await st(); check(`${label}: a friend who opens the link for the trainer gets the same hand`, sf.v === 'slap' && sf.key === 'w3.wrare' && /사려던 걸 들켰대요/.test(hq), `${sf.v} ${sf.key} ${hq}`);
      // the same trainer with other answers: a set day is patted, "the use is different" is only tapped
      for (const [a, b, want, name] of [['없어요', '날 잡힌 자리가 있어요', 'pet', '02d-shoes-pet'], ['한두 개요', '쓰임이 달라요', 'tok', '02e-shoes-tok'], ['한두 개요', '안 맞거나 해졌어요', 'pet', '02f-shoes-fit'], ['한두 개요', '신고 갈 날이 잡혀 있어요', 'pet', '02i-shoes-date'], ['셋은 넘어요', '지금은 다 안 맞아요', 'pet', '02j-shoes-size']]) {
        await home(0); await sleep(200); await into('제가 신을'); await two(a, b); await settled(); await shot(name); const sx = await st(); check(`${label}: shoes, "${a}" then "${b}" gives ${want}`, sx.v === want && sx.over <= 1, `${sx.v} / ${sx.line} / over ${sx.over}`);
      }
      // a present goes its own way
      await home(0); await sleep(200); await row('이거요').click(); await named(); await row('선물할 거예요').click(); await sleep(300); await shot('02g-gift-ask');
      check(`${label}: for a present mom asks what the one who gets it wants`, (await momq()) === '받을 사람이 갖고 싶다고 한 거야?');
      await two('사실 저도 갖고 싶어요', '…제 거 맞아요'); await settled(); await shot('02h-gift-because'); { const sg = await st(); check(`${label}: a present that is really for me is struck`, sg.v === 'slap' && sg.key === 'gself.gmine', `${sg.v} / ${sg.line}`); }
      // she was wrong: one tap says no, one tap says what it is
      await home(0); await sleep(200); await row('이거요').click(); await named(); await page.locator('#replies button', { hasText: '아니에요' }).click(); await sleep(300); await shot('02i-not-that');
      check(`${label}: told she is wrong, mom asks what it is and offers things to tap`, (await momq()) === '그럼 뭔데?' && (await page.locator('#replies .chip').count()) >= 8 && (await page.locator('.name input').count()) === 1, await momq());
      await page.locator('#replies .chip', { hasText: '화장품' }).click(); await sleep(300); await row('제가 쓸 거예요').click(); await sleep(300);
      check(`${label}: a thing that is used up is asked how much is left`, (await momq()) === '지금 쓰는 건 얼마나 남았어?', await momq());
    }
    await home(1); await sleep(250); await into(); await shot('02-ask');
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
      const logic2 = await page.evaluate(() => { const out = { missing: [], flat: [], n: 0, things: DJ.LEX.length }; DJ.LEX.forEach((e) => { for (const gift of [false, true]) { const K = DJ.kindOf(e, e[0], gift); if (K.safe) continue; const T = DJ.TREE[K.tree]; out.n++;
        for (const id of T.q1[1]) { const q2 = T.q2[id], vs = new Set(); for (const id2 of q2[1]) { const r = DJ.RULES[id + '.' + id2]; if (!r) out.missing.push(e[0] + ':' + id + '.' + id2); else vs.add(({ ...r, ...((K.r && K.r[id + '.' + id2]) || {}) }).v); } if (vs.size < 2) out.flat.push(e[0] + ':' + id); } } }); return out; });
      check(`${label}: every thing of the list, as mine and as a present, has a verdict for every pair of answers, and no question is for show`, logic2.missing.length === 0 && logic2.flat.length === 0 && logic2.things >= 200, `${logic2.things} things, ${logic2.n} walks, ${logic2.missing.slice(0, 3).join(' ')} ${logic2.flat.slice(0, 3).join(' ')}`);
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
      check(`${label}: the "왜요?" sheet is on the screen, not only in the page`, seen.op === '1' && seen.rect[3] > 200 && seen.rect[1] >= 0 && seen.rect[1] + seen.rect[3] <= seen.vh + 1 && seen.top.endsWith('in sheet'), JSON.stringify(seen)); check(`${label}: "왜요?" tells the joke, the questions, the count and the fact apart, and says how captures are read and what she remembers`, (await page.locator('#sheet dt').count()) === 6, String(await page.locator('#sheet dt').count()));
      await page.locator('#sheet .acts button', { hasText: '닫기' }).click(); await sleep(200);
      await row('친구도 한 대').click(); await sleep(600); await shot('07-share');
      const png = await page.evaluate(() => document.querySelector('#sheet canvas.pic').toDataURL('image/png')); fs.writeFileSync(path.join(out, `${label}-share-slap.png`), Buffer.from(png.split(',')[1], 'base64'));
      check(`${label}: the picture to send is drawn`, png.length > 40000, `${Math.round(png.length / 1024)} KB`);
      await page.locator('#sheet .acts button', { hasText: '친구가 받을 화면 보기' }).click(); await sleep(500); await shot('08-recv');
      check(`${label}: the friend's screen opens on "잠깐 이리 와 봐."`, (await page.locator('#momq').textContent()) === '잠깐 이리 와 봐.');
      await row('…네').click(); await settled(); await shot('09-recv-because'); s = await st(); check(`${label}: the friend gets the same hand, line and reason`, s.v === 'slap' && s.line === '에어프라이어가 둘이면 닦을 바구니도 둘이야.' && s.rows === 4, `${s.v} / ${s.line} / ${s.rows}`);
      // changing an answer changes the hand
      for (const [a, b, want, name] of [['있고 잘 돼요', '모자란 게 하나 있어요', 'tok', '10-because-tok'], ['있는데 이걸론 안 돼요', '못 쓰게 됐어요', 'pet', '11-because-pet'], ['있는데 이걸론 안 돼요', '크기나 용량이 모자라요', 'mine', '12-because-mine'], ['없어요', '없이도 잘 지냈어요', 'slap', '13-because-someday'], ['없어요', '그 일을 아예 못 하고 있어요', 'mine', '14-because-dated'], ['없어요', '다른 걸로 하고 있어요', 'tok', '14b-because-other']]) {
        await home(1); await sleep(200); await into(); await two(a, b); await settled(); await shot(name); s = await st();
        check(`${label}: "${a}" then "${b}" gives ${want}`, s.v === want && s.over <= 1, `${s.v} / ${s.line} / over ${s.over}`);
      }
      // the same answers a second time give another joke
      await home(1); await sleep(200); await into(); await two('있고 잘 돼요', '새것이 갖고 싶어서요'); await settled(); s = await st();
      check(`${label}: the same answers again give a different line`, s.line === '집에 있는 애가 들으면 서운해.', s.line);
      // the two other ways to strike, run for real
      for (const [v, actor] of [[3, 'kkoma'], [1, 'glove'], [2, 'glove'], [3, 'glove']]) { await home(1); await page.evaluate(([v, actor]) => { DJ.S.variant = v; DJ.S.actor = actor; DJ.setActor(actor); }, [v, actor]); await sleep(200); await into(); await two('있고 잘 돼요', '새것이 갖고 싶어서요'); await lineUp(); await sleep(420); await shot(`15-line-slap-${actor}-way${v}`); await settled(); }
      await page.evaluate(() => { DJ.S.actor = 'kkoma'; DJ.setActor('kkoma'); });
      await row('친구도 한 대').click(); await sleep(600); const png3 = await page.evaluate(() => document.querySelector('#sheet canvas.pic').toDataURL('image/png')); fs.writeFileSync(path.join(out, `${label}-share-way3.png`), Buffer.from(png3.split(',')[1], 'base64'));
      await page.locator('#sheet .acts button', { hasText: '닫기' }).click(); await page.evaluate(() => { DJ.S.variant = 1; }); await home(1); await sleep(200);
      check(`${label}: left to mom, the ways to strike take turns, the screen first`, await page.evaluate(() => { DJ.S.variant = 0; DJ.S.slaps = 0; const a = []; for (let i = 0; i < 4; i++) { a.push(DJ.way()); DJ.S.slaps++; } DJ.S.variant = 1; return a.join(''); }) === '3131');
      // gear for something you do: the questions are about doing it
      await home(3); await sleep(250); await shot('16-first-treadmill'); await into(); await shot('17-ask-treadmill');
      check(`${label}: for gear mom asks how it is done now`, (await page.locator('#momq').textContent()) === '운동은 지금 어떻게 하고 있는데?');
      await two('지금은 안 하고 있어요', '정했어요'); await lineUp(); await sleep(420); await shot('18-line-tok'); await settled(); await shot('19-because-tok-treadmill'); s = await st();
      check(`${label}: not doing it yet, but a day is set: a tap and something to try first`, s.v === 'tok' && s.key === 'notyet.set' && s.rows === 4 && s.over <= 1, `${s.v} / ${s.key} / over ${s.over}`);
      // a broken one is replaced with a pat, and the fact is a public one
      await home(5); await sleep(250); await shot('20-first-stick'); await into(); await two('있는데 이걸론 안 돼요', '못 쓰게 됐어요'); await lineUp(); await sleep(900); await shot('21-line-pet'); await settled(); await shot('22-because-pet-stick'); s = await st();
      check(`${label}: a broken one gets a pat, with the agency's figure and its source`, s.v === 'pet' && /2만 9천 원/.test(s.fact) && /korea\.kr/.test(s.href) && s.over <= 1, `${s.v} / ${s.fact} / ${s.href}`);
      for (const [si, name] of [[6, '23-first-purifier'], [7, '24-first-coffee'], [8, '25-first-tumbler'], [2, '25b-first-padding'], [4, '25c-first-sunscreen']]) { await home(si); await sleep(250); await shot(name); }
      // my own captures, of several shapes. Mom reads them herself, and nothing leaves the device.
      const before = outside.length;
      const mkCapture = (o) => page.evaluate(async (o) => { const A = window.DJART, F = { sans: '"DJ Sans", system-ui, sans-serif', serif: '"DJ Serif", serif' }, it = { photo: o.photo || 'box', store: '보기상점 공식스토어', title: o.title, rate: '4.8', reviews: 5120, price: o.price || 68000, was: Math.round((o.price || 68000) * 1.2 / 1000) * 1000 };
        const c = document.createElement('canvas'), x = c.getContext('2d'), kind = o.kind;
        if (kind === 'tall') { c.width = 780; c.height = 2860; A.drawShotTall(x, 780, F, it); } else if (kind === 'dark') { c.width = 1170; c.height = 2532; x.fillStyle = '#121213'; x.fillRect(0, 0, 1170, 2532); x.save(); x.scale(3.9, 3.9); A.drawShot(x, 300, 400, it, F, { dark: true }); x.restore(); }
        else if (kind === 'order') { c.width = 900; c.height = 1200; x.save(); x.scale(3, 3); A.drawShot(x, 300, 400, it, F, { kind: 'order' }); x.restore(); }
        else if (kind === 'grid') { c.width = 1170; c.height = 1560; x.fillStyle = '#fff'; x.fillRect(0, 0, 1170, 1560); [['운동화 러닝화 화이트', 79000, 'sneaker'], ['경량 숏패딩 블랙', 159000, 'padding'], ['선크림 50ml', 18900, 'sunscreen'], ['에어프라이어 5.5L', 129000, 'airfryer']].forEach(([t, p, ph], i) => { x.save(); x.translate((i % 2) * 585, Math.floor(i / 2) * 780); x.scale(1.95, 1.95); A.drawShot(x, 300, 400, { ...it, title: t, price: p, was: 0, photo: ph }, F); x.restore(); }); }
        else if (kind === 'photo') { c.width = 900; c.height = 1200; x.fillStyle = '#e9e4d8'; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#c9b089'; x.beginPath(); x.arc(450, 560, 260, 0, 7); x.fill(); x.fillStyle = '#8a6f4d'; x.fillRect(300, 760, 300, 180); }
        else if (kind === 'wide') { c.width = 1600; c.height = 900; x.fillStyle = '#fff'; x.fillRect(0, 0, 1600, 900); x.save(); x.translate(500, 0); x.scale(2, 2); A.drawShot(x, 300, 400, it, F); x.restore(); }
        else { c.width = 1170; c.height = 1560; x.save(); x.scale(3.9, 3.9); A.drawShot(x, 300, 400, it, F); x.restore(); }
        return c.toDataURL('image/png'); }, o);
      const feed = async (o, name) => { const url = await mkCapture(o); await home(1); await page.setInputFiles('#file', { name: name + '.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') }); await named(); await sleep(350); await shot(`26-own-${name}`); const r = await readNote('own ' + name); return { r, q: await momq(), hint: await page.locator('#hint').textContent(), step: await page.evaluate(() => DJ.S.step) }; };
      let g = await feed({ kind: 'light', photo: 'sneaker', title: '남성 쿠션 러닝화 화이트 270', price: 79000 }, 'shoes');
      check(`${label}: my capture of running shoes: mom names them herself`, g.step === 'name' && /^(러닝화|운동화)네\? 또\?$/.test(g.q) && /읽었어요/.test(g.hint), `${g.q} / ${g.hint}`);
      await row('제가 신을 거예요').click(); await sleep(300); check(`${label}: and goes on to the question for things worn`, (await momq()) === '비슷한 거, 지금 몇 개 있어?', await momq());
      g = await feed({ kind: 'dark', photo: 'padding', title: '여성 경량 숏패딩 블랙 M', price: 159000 }, 'clothes-dark');
      check(`${label}: my capture of a puffer jacket on a dark screen: mom names it herself`, g.step === 'name' && /^(숏패딩|패딩|경량패딩)이네\? 또\?$/.test(g.q), `${g.q} / ${g.hint}`);
      g = await feed({ kind: 'order', title: 'WOOL HALF COAT CHARCOAL', price: 189000 }, 'english');
      check(`${label}: a thing named in English only: she reads the English too and names it`, g.step === 'name' && /^코트네\? 또\?$/.test(g.q), `${g.q} / ${g.hint} / ${JSON.stringify(g.r)}`);
      g = await feed({ kind: 'grid' }, 'several');
      check(`${label}: several things with prices of their own: she does not pick one, she asks which`, g.step === 'kind' && g.q === '여러 개네. 그중에 뭘 살 건데?' && (await page.locator('#replies .chip').count()) >= 8, `${g.q} / ${JSON.stringify(g.r)}`);
      g = await feed({ kind: 'photo' }, 'no-words');
      check(`${label}: a picture with no words: she does not pretend, she asks`, g.step === 'kind' && g.q === '이게 뭔데?', `${g.q} / ${g.hint}`);
      g = await feed({ kind: 'tall', photo: 'purifier', title: '공기청정기 18평형 H13 필터 저소음', price: 219000 }, 'tall');
      check(`${label}: a long capture: the thing is read near its top, not the filter named after it`, g.step === 'name' && /^공기청정기네\?$/.test(g.q), `${g.q} / ${g.hint}`);
      await page.locator('#replies button', { hasText: '아니에요' }).click(); await sleep(300); await page.locator('.name input').fill('로청'); await page.locator('.name button').click(); await sleep(300); await row('제가 쓸 거예요').click(); await sleep(300);
      { const got = await page.evaluate(() => ({ k: DJ.S.kind, q: document.querySelector('#momq').textContent })); check(`${label}: when I say no and type "로청", it is taken as a robot vacuum`, got.k === 'robot' && got.q === '지금 쓰는 게 있어?', `${got.k} / ${got.q}`); }
      g = await feed({ kind: 'wide', title: '대형 원목 캣타워 캣폴', price: 99000 }, 'wide');
      check(`${label}: a thing that is not on her list: she says she could not tell`, g.step === 'kind' && g.q === '이게 뭔데?', `${g.q} / ${g.hint} / ${JSON.stringify(g.r)}`);
      await page.locator('.name input').fill('캣타워'); await page.locator('.name button').click(); await sleep(350);
      { const got = await page.evaluate(() => ({ k: DJ.S.kind, q: document.querySelector('#momq').textContent, named: DJ.S.named })); check(`${label}: a typed name she does not know is kept as typed and asked the plain questions`, got.k === 'etc' && got.named === '캣타워' && got.q === '지금 쓰는 게 있어?', `${got.k} / ${got.q} / ${got.named}`); }
      await shot('27-own-ask'); await two('있고 잘 돼요', '새것이 갖고 싶어서요'); await settled(); await shot('28-own-because'); s = await st();
      check(`${label}: for a thing with no sourced fact, no fact is made up: three lines of reason`, s.v === 'slap' && s.fact === '' && s.href === '' && s.rows === 3, `${s.v} / ${s.fact} / ${s.rows}`);
      check(`${label}: the captures caused no request to anywhere`, outside.length === before && outside.length === 0, outside.slice(0, 3).join(' '));
      // holding off, three days later, the money that stayed
      await row('참을게요').click(); await sleep(300); await page.locator('.price input').fill('89000'); await page.locator('.price button').click(); await sleep(200); await shot('29-hold');
      await page.locator('#draft').click(); await sleep(300); await shot('30-draft-panel'); await page.locator('#sheet .acts button', { hasText: '사흘 뒤로 넘겨 보기' }).click(); await sleep(400); await shot('31-three-days');
      check(`${label}: three days later mom asks first, by the name I typed, about the very condition she set`, (await page.locator('#momq').textContent()) === '그 캣타워, 엄마가 뭐랬지?' && /지금 것을 못 쓰게 되면 사/.test(await page.locator('#hint').textContent()), `${await page.locator('#momq').textContent()} / ${await page.locator('#hint').textContent()}`);
      await row('아직이에요').click(); await sleep(250); check(`${label}: "not yet" keeps the thing waiting three more days`, (await page.locator('#momq').textContent()) === '그럼 아직이야. 사흘 뒤에 또 물어볼게.' && (await page.evaluate(() => JSON.parse(localStorage.getItem('dj.wait') || '[]').filter((w) => !w.done).length)) === 1, await page.locator('#momq').textContent());
      await page.locator('#draft').click(); await sleep(300); await page.locator('#sheet .acts button', { hasText: '사흘 뒤로 넘겨 보기' }).click(); await sleep(400);
      await row('이제 안 사도 돼요').click(); await sleep(300); await shot('32-kept'); check(`${label}: the money that stayed is counted`, (await page.locator('#fnote').textContent()).includes('89,000원'), await page.locator('#fnote').textContent());
      // she remembers what she let me buy: the same thing twice in a week is only tapped, three days on she asks how it is doing, and a thing still untouched costs the next pat
      await home(0); await sleep(200); await into('제가 신을'); await two('없어요', '날 잡힌 자리가 있어요'); await settled(); s = await st();
      check(`${label}: a trainer for a set day is patted the first time`, s.v === 'pet', `${s.v} / ${s.line}`);
      await row('살게요').click(); await sleep(300); check(`${label}: "I'll buy it" is remembered, and she says she will ask in three days`, (await momq()) === '그래. 영수증은 챙겨 둬.' && /사흘 뒤에 열면 엄마가 잘 쓰는지 물어봐요/.test(await page.locator('#hint').textContent()), `${await momq()} / ${await page.locator('#hint').textContent()}`);
      await home(0); await sleep(200); await into('제가 신을'); await two('없어요', '날 잡힌 자리가 있어요'); await settled(); await shot('40-again'); s = await st();
      check(`${label}: the same thing again within a week, with the same good answers, is only tapped`, s.v === 'tok' && s.line === '그거 엊그제도 샀잖아.' && s.rows === 3, `${s.v} / ${s.line} / ${s.rows}`);
      await row('참을게요').click(); await sleep(250); await page.locator('#replies button', { hasText: '처음으로' }).click(); await sleep(250);
      await page.evaluate(() => localStorage.setItem('dj.wait', JSON.stringify(JSON.parse(localStorage.getItem('dj.wait') || '[]').map((w) => ({ ...w, done: true })))));
      await page.locator('#draft').click(); await sleep(300); await page.locator('#sheet .acts button', { hasText: '사흘 뒤로 넘겨 보기' }).click(); await sleep(400); await shot('41-how-is-it');
      check(`${label}: three days after a pat she asks how the thing is doing, by its name and its verb`, /^그 (스니커즈|운동화), 사서 잘 신고 있어\?$/.test(await momq()), await momq());
      await row('아직 그대로예요').click(); await sleep(250); check(`${label}: "still untouched" is remembered`, (await momq()) === '그럴 줄 알았다. 다음엔 엄마가 한 번 더 따진다.', await momq());
      await home(2); await sleep(200); await into('제가 입을'); await two('없어요', '날 잡힌 자리가 있어요'); await settled(); await shot('42-debt'); s = await st();
      check(`${label}: the next pat, for another thing, becomes a tap that names the untouched one`, s.v === 'tok' && /^지난번에 산 (스니커즈|운동화), 아직 그대로라며\.$/.test(s.line), `${s.v} / ${s.line}`);
      await home(2); await sleep(200); await into('제가 입을'); await two('없어요', '날 잡힌 자리가 있어요'); await settled(); s = await st();
      check(`${label}: that is said once: the same answers are patted again`, s.v === 'pet', `${s.v} / ${s.line}`);
      // being the mom for a friend's capture
      await home(1); await sleep(200); await page.evaluate(() => { DJ.S.wantMode = 'mom'; }); await page.setInputFiles('#file', { name: 'friend.png', mimeType: 'image/png', buffer: await page.screenshot() });
      await page.waitForFunction(() => window.DJ.S.step === 'momhand', null, { timeout: 90000 }); await sleep(300); await shot('33-mom-hand'); await row('찰싹 때리기').click(); await settled(); await shot('34-mom-because'); s = await st();
      check(`${label}: as the mom I choose the hand, and a line of that kind comes`, s.v === 'slap' && s.line === '안 돼. 내려놔.' && s.rows === 0, `${s.v} / ${s.line}`);
      // a thing mom must not talk anyone out of
      await page.evaluate(() => { DJ.idle(); DJ.S.kind = 'care'; DJ.ask(); }); await sleep(300); await shot('35-care'); await row('그럼 살게요').click(); await settled(); s = await st();
      check(`${label}: medicine and safety things are never struck`, s.v === 'pet', `${s.v} / ${s.line}`);
      // medicine told by name or by its form is never struck either
      { const m = await page.evaluate(() => ['두통약', '타이레놀 500mg 10정', '무좀약', '예약'].map((t) => { const r = DJTELL.named(t); return r ? r.entry[1] : '-'; }).join(' ')); check(`${label}: a typed name that is medicine goes to the things mom never strikes`, m === 'S S S -', m); }
      { const m = await page.evaluate(() => { const line = (t) => { const h = 0.016, cw = h * 2.167 * 0.9, out = []; let x = 0.03; for (const w of t.split(' ')) { const ww = [...w].reduce((n, ch) => n + (/[가-힣]/.test(ch) ? 1 : 0.55), 0) * cw; out.push({ t: w, c: 92, x0: x, y0: 0.5, x1: x + ww, y1: 0.5 + h, h, ln: 1 }); x += ww + cw * 0.45; } return out.concat([{ t: '89,000원', c: 92, x0: 0.03, y0: 0.53, x1: 0.2, y1: 0.546, h: 0.016, ln: 2 }]); };
          return ['시디즈 T50 메쉬 사무용 의자 헤드레스트형', '싸이버거 세트 (감자튀김+콜라)', '미밴드 스마트밴드', '육각 덤벨 5kg', 'ELDEN RING Shadow of the Erdtree PS5', '타이레놀 500mg 10정'].map((t) => { const r = DJTELL.tell(line(t), { w: 720, h: 1560 }); return (r.name || '-') + (r.sure ? '!' : '?'); }).join(' | '); });
        check(`${label}: letters inside another word, things in brackets and look-alike words no longer name the wrong thing`, m === '의자! | 햄버거! | 스마트워치! | 덤벨! | -? | 약?', m); }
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
