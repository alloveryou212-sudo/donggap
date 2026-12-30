// Records the demo video from the real site in a real browser (Chromium, a 432 x 768 phone screen, 1080 x 1920 frames).
// The page's clock is stepped one frame at a time, so the needle and every scroll land the same in every run.
// A line of caption sits under the page (it is put there only for the recording; the site has none).
// The pages are the files of site/ in this repository, answered at the site's public address,
// so the addresses the page hands out to send read as they do for a visitor.
//
// usage: node test/video.mjs out/video      then: ffmpeg -framerate 25 -i out/video/f%05d.jpg -c:v libx264 -pix_fmt yuv420p out/video/donggap.mp4
//        (.github/workflows/check.yml does both when it is started with what=video, and keeps the video on the branch `demo-video`)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(process.argv[2] || 'out/video');
fs.mkdirSync(OUT, { recursive: true });
const FPS = 25, TICK = 1000 / FPS;      // 40 ms of the page's clock for every frame
const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const BASE = 'https://alloveryou212-sudo.github.io/donggap/';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true, isMobile: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
await context.route('**/*', (route) => {      // nothing is read from the network: every request is answered from site/
  const url = new URL(route.request().url());
  if (!url.href.startsWith(BASE)) return route.abort();
  let file = path.join(SITE, decodeURIComponent(url.pathname.slice(new URL(BASE).pathname.length)));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (!file.startsWith(SITE) || !fs.existsSync(file)) return route.fulfill({ status: 404, path: path.join(SITE, '404.html') });
  return route.fulfill({ path: file });
});
const page = await context.newPage();
await page.clock.install({ time: new Date('2026-12-31T08:59:59+09:00') });
await page.clock.pauseAt(new Date('2026-12-31T09:00:00+09:00'));      // from here the page's time moves only when a frame is taken

// the caption bar, the mark of a tap, and the turning light, put into every page for the recording
await page.addInitScript(() => {
  window.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `
      .sheen { animation: none !important; }
      body { padding-bottom: 104px; }
      #vcap { position: fixed; left: 0; right: 0; bottom: 0; height: 104px; z-index: 99; display: flex; align-items: center; padding: 0 22px;
              background: #0b0a09; border-top: 1px solid #5a554c; color: #f2eee4; font: 700 17px/1.42 "DG Gothic", "DG Serif", sans-serif; word-break: keep-all; letter-spacing: -.01em; }
      #vdot { position: fixed; left: 0; top: 0; width: 48px; height: 48px; margin: -24px 0 0 -24px; border-radius: 50%; z-index: 100; pointer-events: none;
              background: rgba(251, 190, 18, .45); border: 2px solid #fbbe12; opacity: 0; }`;
    document.head.append(style);
    const bar = document.createElement('div'); bar.id = 'vcap'; bar.textContent = sessionStorage.getItem('vcap') || '';
    const dot = document.createElement('div'); dot.id = 'vdot';
    document.body.append(bar, dot);
    window.vcap = (text) => { bar.textContent = text; sessionStorage.setItem('vcap', text); };
    window.vdot = (x, y, opacity) => { dot.style.transform = `translate(${x}px, ${y}px)`; dot.style.opacity = opacity; };
    const sheen = document.querySelector('.sheen');
    const turn = () => { if (sheen) sheen.style.transform = `rotate(${(performance.now() / 9000 * 360) % 360}deg)`; requestAnimationFrame(turn); };
    turn();
  });
});

let count = 0;
const marks = [];
async function frame() {
  await page.clock.runFor(TICK);
  await page.evaluate(() => document.fonts.ready);      // a letter that needed the large font face is drawn in it, not in a stand-in
  await page.screenshot({ path: path.join(OUT, `f${String(count++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
}
async function hold(seconds) { for (let i = 0; i < Math.round(seconds * FPS); i++) await frame(); }
async function caption(text) { marks.push({ at: +(count / FPS).toFixed(1), text }); await page.evaluate((t) => window.vcap(t), text); }
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
async function scrollTo(target, seconds = 1.2) {
  const from = await page.evaluate(() => scrollY);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const to = Math.max(0, Math.min(max, target));
  const frames = Math.max(1, Math.round(seconds * FPS));
  for (let i = 1; i <= frames; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), from + (to - from) * ease(i / frames));
    await frame();
  }
}
/** Bring an element to a height on the screen (pixels from the top). */
async function show(selector, fromTop = 90, seconds = 1.2) {
  const y = await page.evaluate((q) => document.querySelector(q).getBoundingClientRect().top + scrollY, selector);
  await scrollTo(y - fromTop, seconds);
}
async function tapAt(x, y) {
  for (const opacity of [0.35, 0.7, 1, 1]) { await page.evaluate(([a, b, o]) => window.vdot(a, b, o), [x, y, opacity]); await frame(); }
  await page.mouse.click(x, y);
  for (const opacity of [0.8, 0.5, 0.2, 0]) { await page.evaluate(([a, b, o]) => window.vdot(a, b, o), [x, y, opacity]); await frame(); }
}
async function tap(selector) {
  const box = await page.locator(selector).first().boundingBox();
  await tapAt(box.x + box.width / 2, box.y + box.height / 2);
}
async function type(text, pause = 0.16) {
  for (const letter of text) { await page.keyboard.type(letter); await hold(pause); }
}
async function open(address) {
  await page.goto(BASE + address, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
const MOM = encodeURIComponent('엄마');

const TOP = ['#eb', 16];      // the line above the headline at the top: the whole record is on the screen

async function scenes() {
  // ---- 1. the question
  await open('');
  await caption('몇 년생이세요? 태어난 해를 넣으면 판이 돌아요.');
  await hold(2.6);
  await tap('#y');
  await type('1984', 0.3);

  // ---- 2. the needle runs to twenty
  await caption('가운데가 태어난 해, 한 테가 한 살. 바늘은 스무 살에서 멈춰요.');
  await show(...TOP, 0.8);
  await hold(6.2);
  await caption('스무 살이던 2004년에 나온 것 가운데 AI가 지금도 추천하는 이름이에요.');
  await hold(1.4);
  await show('#nm', 60, 1.6);
  await hold(3.2);
  await caption('이름은 GenRank의 그 이름 쪽으로, 순위는 GenRank의 분야 순위로 이어져요.');
  await hold(3.0);

  // ---- 3. moving on the record
  await show(...TOP, 1.4);
  await caption('판을 짚으면 그 나이로 가요.');
  const record = await page.locator('#rec').boundingBox();
  await tapAt(record.x + record.width * 0.86, record.y + record.height * 0.43);
  await hold(2.4);
  await show('#rec', 8, 0.8);      // the record and the buttons under it together
  await caption('오늘의 테: 날마다 내 판의 다른 해를 틀어 줘요.');
  await tap('#jump .day');
  await hold(2.8);
  await tap('#jump button[data-a="20"]:not(.day)');
  await hold(0.8);

  // ---- 4. this week on my record
  await caption('일요일마다 순위가 바뀌면, 내 판에 새로 선 이름을 알려 줘요.');
  await show('#wkn', 120, 1.6);
  await hold(1.2);
  await tap('#wkb');
  await hold(0.6);
  await show('#wkl', 150, 1.0);
  await hold(3.0);

  // ---- 5. mother's twenty next to mine
  await caption('엄마의 태어난 해를 넣어 봐요.');
  await show('#ask', 40, 1.6);
  await hold(0.8);
  await tap('#ay');
  await type('1960', 0.3);
  await hold(0.8);
  await caption('엄마의 스무 살인 1980년에 나온 이름은 6개뿐이에요.');
  await show('#vs', 40, 1.2);
  await hold(3.0);
  await caption('스무 살 무렵 열한 해로 넓혀도 엄마는 103개, 나는 709개. AI는 엄마의 청춘을 덜 알아요.');
  await show('#vs .pair', 170, 1.4);
  await hold(4.0);
  await caption('그래서 엄마에게 물어요. 엄마의 판이 링크로 가요.');
  await tap('#send');
  await hold(3.0);

  // ---- 6. what mother sees, and writes
  await open(`ask/1960/#who=${MOM}&from=1984`);
  await caption('엄마가 받은 화면이에요. 스무 살이던 1980년, 뭐가 기억나세요?');
  await hold(1.0);
  await show(...TOP, 0.8);
  await hold(5.2);
  await show('#wr', 60, 1.6);
  await hold(0.6);
  await tap('.memo');
  await caption('엄마가 그때 좋아한 것을 적어요.');
  await type('조용필 창밖의 여자', 0.12);
  await hold(0.4);
  await page.locator('.memo').nth(1).click();
  await type('명동 음악다방', 0.12);
  await hold(0.6);
  await show(...TOP, 1.4);
  await caption('적은 말이 엄마의 판 위에 올라가요.');
  await hold(3.4);
  await show('#wr', 200, 1.4);
  await tap('#wf .big');
  await hold(0.4);
  await show('#sheet', 330, 0.8);
  await hold(2.0);

  // ---- 7. the answer comes back and stays next to my record
  const answer = await page.evaluate(() => { const S = window.DG_REC.state(); return `y/${S.birth}/#who=${encodeURIComponent(S.who)}&from=1984&m=${encodeURIComponent(S.mem.join('|'))}`; });
  await open(answer);
  await caption('돌아온 엄마의 판이에요. 엄마가 기억하는 1980년이 적혀 있어요.');
  await hold(1.0);
  await show(...TOP, 0.8);
  await hold(4.6);
  await show('#mem', 200, 1.4);
  await hold(2.6);
  await open('');
  await caption('엄마의 판은 내 판 아래에 남아요. 아빠, 친구의 판도 모을 수 있어요.');
  await hold(1.0);
  await show(...TOP, 0.8);
  await hold(3.8);
  await show('#got', 260, 1.6);
  await hold(3.4);

  // ---- 8. the end
  await show(...TOP, 1.4);
  await caption('동갑내기 同甲 · 출처 GenRank.com · AI 도구 Claude Duet(Anthropic)으로 만들었어요.');
  await hold(4.0);
}

// If a scene fails, what was recorded so far is kept, with the reason and a picture of the page at that moment.
let failure = null;
try { await scenes(); } catch (error) {
  failure = String(error && error.stack || error).slice(0, 2000);
  await page.screenshot({ path: path.join(OUT, 'failed.jpg'), type: 'jpeg', quality: 80 }).catch(() => {});
}

await browser.close();
fs.writeFileSync(path.join(OUT, 'video.json'), JSON.stringify({ fps: FPS, frames: count, seconds: +(count / FPS).toFixed(1), captions: marks, ...(failure ? { failure } : {}) }, null, 1));
console.log(`${count} frames, ${(count / FPS).toFixed(1)} seconds`);
if (failure) { console.error(failure); process.exit(1); }
