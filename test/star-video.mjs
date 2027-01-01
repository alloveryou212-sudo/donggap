// The demo video: the real site in a real browser, one frame at a time. The browser's clock is moved by hand (1/30 s a frame), so the light
// goes round exactly as it does on a phone, however slow this machine is. 1920 x 1080, 30 frames a second, no sound (added afterwards).
// usage: node test/star-video.mjs out/star-video      (after the site is built into dist/; needs playwright and ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const OUT = process.argv[2] || 'out/star-video', ROOT = path.resolve('dist'), FPS = 30; fs.mkdirSync(OUT, { recursive: true });
const FACE = Object.fromEntries([['900', 'Black'], ['700', 'Bold'], ['500', 'Medium']].map(([w, n]) => [w, path.resolve(`fonts-src/Pretendard-${n}.woff2`)]));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const STAGE = `<!doctype html><html lang="ko"><meta charset="utf-8"><style>@font-face{font-family:'V';font-weight:900;src:url(v900)}@font-face{font-family:'V';font-weight:700;src:url(v700)}@font-face{font-family:'V';font-weight:500;src:url(v500)}
html,body{margin:0;width:960px;height:540px;overflow:hidden;background:#2A4496;color:#F3EFE6;transition:none}
#cam{position:absolute;inset:0;transform-origin:0 0}#end{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:#2A4496;text-align:center}#end b{font:900 92px/1.1 'V';letter-spacing:-.05em}#end i{font:700 21px 'V';font-style:normal;letter-spacing:-.01em;margin-top:26px}#end span{font:500 14px 'V';opacity:.7;margin-top:14px}#end.on{display:flex}
#phone{position:absolute;left:600px;top:19px;width:232px;height:502px;border-radius:30px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,calc(.3*var(--o,1))),0 0 0 5px rgba(0,0,0,calc(.28*var(--o,1)))}
#phone iframe{width:390px;height:844px;border:0;transform:scale(.5949);transform-origin:0 0;display:block}
#say{position:absolute;left:72px;top:0;width:470px;height:540px;display:flex;flex-direction:column;justify-content:center}
#say b{font:900 46px/1.18 'V';letter-spacing:-.045em;word-break:keep-all;white-space:pre-line} #say span{font:700 18px/1.55 'V';letter-spacing:-.02em;margin-top:16px;opacity:.74;white-space:pre-line}
#mark{position:absolute;left:72px;top:36px;font:900 15px 'V';letter-spacing:-.03em} #src{position:absolute;left:72px;bottom:32px;font:500 12px 'V';opacity:.66}
#dot{position:absolute;width:26px;height:26px;margin:-13px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 2px rgba(0,0,0,.25);opacity:0}</style>
<div id="mark">동갑내기</div><div id="say"><b></b><span></span></div><div id="cam"><div id="phone"><iframe id="f"></iframe></div><div id="dot"></div></div><div id="src">출처: GenRank.com · 생일: Wikidata · 팬이 만든 비공식 작품</div><div id="end"><b>사랑하는 모든 사람이<br>한 나무에</b><i>동갑내기 · alloveryou212-sudo.github.io/donggap</i><span>출처: GenRank.com · 팬이 만든 비공식 작품이에요</span></div></html>`;
const server = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); if (u.pathname === '/stage.html') { res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(STAGE); return; } const v = /^\/v(900|700|500)$/.exec(u.pathname); if (v) { res.writeHead(200, { 'Content-Type': 'font/woff2' }); fs.createReadStream(FACE[v[1]]).pipe(res); return; } let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.sendDate = false; res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), page = await context.newPage();
await page.addInitScript(() => { if (window !== window.top) Object.defineProperty(window, 'devicePixelRatio', { get: () => 3 }); });
await page.clock.install({ time: new Date('2027-01-02T11:59:00Z') }); await page.clock.pauseAt(new Date('2027-01-02T12:00:00Z')); await page.goto(BASE + 'stage.html');
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'silent.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
let n = 0; const marks = [], mark = (name) => marks.push([name, +(n / FPS).toFixed(2)]);
// the stage takes the phone's own colour on every frame; what is round the tree fades while the camera is close to it
let around = 1;
const match = () => page.evaluate((o) => { const d = document.querySelector('#f').contentDocument; if (!d || !d.body || !d.querySelector('#app')) return; if (!d.querySelector('#film')) { const st = d.createElement('style'); st.id = 'film'; st.textContent = '#app > :not(.tree) { opacity: var(--film, 1); } *:focus { outline: 0 !important; }'; d.head.append(st); } d.documentElement.style.setProperty('--film', o); document.querySelector('#phone').style.setProperty('--o', o); const c = getComputedStyle(d.body); document.body.style.background = document.documentElement.style.background = c.backgroundColor; document.body.style.color = c.color; }, around).catch(() => {});
const frame = async () => { await page.clock.runFor(1000 / FPS); await match(); const b = await page.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once('drain', ok)); n++; };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await frame(); };
const say = (b, s = '') => page.evaluate(([b, s]) => { document.querySelector('#say b').textContent = b; document.querySelector('#say span').textContent = s; }, [b, s]);
const inner = () => page.frames().find((f) => f !== page.mainFrame());
const tint = match;
const go = async (u) => { await page.evaluate((u) => { document.querySelector('#f').src = u; }, u); for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 60)); await page.clock.runFor(60); const ok = await inner()?.evaluate(() => document.readyState === 'complete' && (document.querySelector('.gate i') || document.querySelector('.list') || (document.querySelector('#clock') && document.querySelector('#clock').textContent))).catch(() => false); if (ok && i > 8) break; } await inner().evaluate(() => document.fonts.ready); await tint(); };
// the camera: one still frame, or closer to the thing that happens. cx, cy: what stands at tx, ty of the frame.
let view = [1, 0, 0]; const ease = (k) => k * k * k * (k * (6 * k - 15) + 10);
const cam = async (k, x, y, sec, o = 1) => { const o0 = around, from = view, to = [k, x, y], m = Math.round(sec * FPS); for (let i = 1; i <= m; i++) { const q = ease(i / m); around = +(o0 + (o - o0) * q).toFixed(3); view = from.map((a, j) => a + (to[j] - a) * q); await page.evaluate(([k, x, y]) => { document.querySelector('#cam').style.transform = `translate(${x}px,${y}px) scale(${k})`; }, view); await frame(); } view = to; };
const near = async (sel, k, tx, ty, sec, o = 0) => { const r = await inner().locator(sel).first().evaluate((e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); const x = 600 + r[0] * .5949, y = 19 + r[1] * .5949; await cam(k, tx - x * k, ty - y * k, sec, o); };
const wide = (sec) => cam(1, 0, 0, sec);
const until = async (fn, max) => { for (let i = 0; i < max * FPS; i++) { if (await inner().evaluate(fn)) return; await frame(); } throw new Error('waited in vain: ' + fn); };
const lights = () => !/\d:\d/.test(document.querySelector('#clock').textContent);
// a finger: a soft dot glides to the thing, presses, and the page is pressed
const finger = async (sel, nth = 0, press = true) => { const r = await inner().locator(sel).nth(nth).evaluate((e) => { e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); const x = 600 + r[0] * .5949, y = 19 + r[1] * .5949; for (let i = 0; i <= 12; i++) { const k = i / 12, e = k * k * (3 - 2 * k); await page.evaluate(([x, y, o]) => { const d = document.querySelector('#dot').style; d.left = x + 'px'; d.top = y + 'px'; d.opacity = o; }, [x + (1 - e) * 46, y + (1 - e) * 60, Math.min(1, k * 1.6)]); await frame(); } await hold(.15); if (press) await inner().locator(sel).nth(nth).evaluate((e) => e.click()); for (let i = 0; i < 6; i++) { await page.evaluate((o) => { document.querySelector('#dot').style.opacity = o; }, 1 - (i + 1) / 6); await frame(); } };
const type = async (i, text) => { for (let k = 1; k <= text.length; k++) { await inner().locator('.field input').nth(i).evaluate((e, v) => { e.value = v; }, text.slice(0, k)); await hold(.13); } };

await page.evaluate(() => Promise.all(['900', '700', '500'].map((w) => document.fonts.load(`${w} 40px V`, '가'))));
await go(BASE); await say('사랑하는 모든 사람이\n한 나무에', '좋아하는 스타도, 엄마도, 친구도, 나도.'); mark('door'); await hold(2.8);
await say('이름을 누르면\n생일 자정이 벌어져요', '설명도, 입력도 없어요.'); await hold(1); await finger('.gate', 0); await tint(); mark('count');
await say('제이홉의 생일 0시', ''); await near('#cv', 2.25, 696, 270, 1.5); await until(lights, 9); mark('light'); await hold(1); await say('제이홉의 생일 0시', '1994년 나이테에\n빛이 둘러져요.'); await hold(6); mark('lit'); await say('제이홉의 생일 0시', 'RM도 같은 해에 태어난\n동갑이에요.'); await hold(1.9);
await say('그 순간에 서 있던 그림', '별명과 태어난 해를 적으면 받아요.\n진짜 자정의 그림은 그날 하루만 받을 수 있어요.'); await wide(1); await until(() => !!document.querySelector('.field input'), 4); await hold(.5); await type(0, '포동'); await type(1, '1995'); await hold(.2); await finger('.panel .row.strong'); await hold(.5); mark('picture'); await near('.panel img, .panel canvas', 1.75, 716, 270, 1.1, 1); await hold(3.2); await wide(.9);
await finger('#shX'); await say('1995년에 태어났다면\n지민, 뷔와 동갑', '같은 해에 태어난 사람은 같은 나이테에 서요.'); await near('#cv', 2.25, 724, 270, 1.1); await hold(2.6); await wide(.9);
await say('엄마도 같은 나무에', '태어난 해와 생일을 적어요.\n적은 것은 이 기기에만 둬요.'); await finger('#bMe'); await hold(.5); await type(0, '엄마'); await type(1, '1969'); await type(2, '0518'); await hold(.3); await finger('.panel .row.strong'); await hold(.8);
await finger('.folks .who', 1); await tint(); await say('엄마의 생일 0시에도', '같은 장면이 켜져요.'); mark('mother'); await near('#cv', 2.25, 696, 270, 1.4); await until(lights, 9); mark('light2'); await hold(7); mark('lit2'); await hold(2.4); await wide(.9); await hold(.6);
await go(BASE + '?lang=en#g=Q124856415'); await say('어느 나라에서 보든\n같은 순간', '0시는 한국 시각이고, 여섯 말로 볼 수 있어요.\n자정은 저마다의 화면에서 벌어져서\n몰려도 느려지지 않아요.'); mark('world'); await hold(4.4);
await go(BASE + 'twins/'); await say('이름을 생일에 세우면\n보이는 것', 'GenRank.com이 모은 이번 주 AI 답의 스타와\n그룹 멤버 가운데 31쌍이 생년월일까지 같아요.'); mark('twins'); await cam(1.45, 716 - 716 * 1.45, 60 - 19 * 1.45, 1); await hold(.8); for (let i = 0; i < 120; i++) { await inner().evaluate((y) => scrollTo(0, y), 1150 * ease(i / 119)); await frame(); } await hold(1); await wide(.01);
await page.evaluate(() => { document.querySelector('#end').classList.add('on'); }); mark('end'); await hold(3.8);
ff.stdin.end(); await new Promise((ok) => ff.on('close', ok)); fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify({ seconds: n / FPS, marks })); console.log(n, 'frames', n / FPS, 's', JSON.stringify(marks)); await browser.close(); server.close();
