// Opens the scene (scene/) in real browsers at four sizes and keeps pictures of it:
//   each step shown at once (?still&at=…), then the whole scene as it moves, a frame every 350ms,
//   pressing the two buttons a person would press. It also measures what a phone needs
//   (nothing off the side, type no smaller than 12px, buttons at least 44px, the button on the first screen).
//
// usage: node test/scene-shots.mjs out/scene      (run by .github/workflows/check.yml with what=scene)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { serve } from '../serve.mjs';

const OUT = path.resolve(process.argv[2] || 'out/scene');
const SCENE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scene');
const { url: BASE, close } = await serve(0, SCENE);
const DEVICES = [
  { id: 'iphone', engine: webkit, w: 390, h: 844, scale: 2, touch: true },
  { id: 'se320', engine: webkit, w: 320, h: 568, scale: 2, touch: true },
  { id: 'android', engine: chromium, w: 360, h: 780, scale: 3, touch: true },
  { id: 'desk1440', engine: chromium, w: 1440, h: 900, scale: 1, touch: false },
];
const report = { commit: process.env.GITHUB_SHA || '', run: process.env.GITHUB_RUN_ID || '', when: new Date().toISOString(), checks: {}, sizes: {}, frames: {} };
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
  const snap = (name, options = {}) => page.screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 84, ...options });
  const text = (selector) => page.evaluate((q) => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, selector);
  const measure = () => page.evaluate(() => {
    const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
    const texts = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg') && visible(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const size = (e) => { const r = e.getBoundingClientRect(); return { what: (e.id || e.className || e.tagName) + ':' + (e.textContent || e.value || '').trim().slice(0, 8), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; };
    const presses = [...document.querySelectorAll('button, input')].filter(visible).map(size);
    const links = [...document.querySelectorAll('.names a')].filter(visible).map(size);
    const stage = document.querySelector('#stage').getBoundingClientRect();
    const go = document.querySelector('#go');
    const svgText = [...document.querySelectorAll('#over text')].filter((e) => e.getAttribute('display') !== 'none').map((e) => Math.round(parseFloat(getComputedStyle(e).fontSize) * stage.width / 936 * 10) / 10);
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      smallest: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
      low: presses.filter((t) => t.h < 44 || t.w < 44),
      lowLinks: links.filter((t) => t.h < 24),
      stage: [Math.round(stage.left), Math.round(stage.top), Math.round(stage.width), Math.round(stage.height)],
      go: go && !go.hidden ? size(go) : null,
      fold: innerHeight,
      svgTextPx: svgText,
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight),
    };
  });
  const fits = (m) => m.sideways <= 0 && m.smallest >= 12 && m.low.length === 0 && m.lowLinks.length === 0;
  const less = (m) => ({ sideways: m.sideways, smallest: m.smallest, low: m.low, lowLinks: m.lowLinks.slice(0, 3) });

  // ---- each step at once
  report.sizes[d.id] = {};
  for (const [name, q] of [['near', 'at=near'], ['ask', 'at=ask'], ['lit', 'at=lit'], ['out', 'at=out'], ['me-near', 'y=1984&at=near'], ['me-lit', 'y=1984&at=lit'], ['young-lit', 'y=2000&at=lit'], ['old-near', 'y=1935&at=near']]) {
    await page.goto(`${BASE}?still&${q}`);
    await page.waitForFunction(() => window.DG_SCENE && window.DG_SCENE.tree && document.querySelector('#scene').dataset.step !== 'load');
    await page.evaluate(() => document.fonts.ready);
    await sleep(350);
    const m = await measure();
    report.sizes[d.id][name] = m;
    await snap(`still-${name}.jpg`);
    check(`${name}: fits the screen`, fits(m), less(m));
    if (name === 'near' || name === 'ask') check(`${name}: the button is on the first screen`, m.go && m.go.bottom <= m.fold + 1, m.go);
    if (name === 'lit') {
      const fit = await page.evaluate(() => { const on = document.querySelector('#wordsOn'), wp = document.querySelector('#wp'); return { need: Math.round(on.getComputedTextLength()), room: Math.round(wp.getTotalLength()), text: on.textContent, family: getComputedStyle(document.querySelector('#words')).fontFamily.slice(0, 20) }; });
      check('lit: the words fit on the band of light', fit.need > 100 && fit.need <= fit.room, fit);
      check('lit: the words are set in the serif face', m.fonts.some((f) => /Myeongjo/.test(f)), m.fonts);
      await snap('still-lit-tree.jpg', { clip: { x: m.stage[0], y: m.stage[1], width: m.stage[2], height: m.stage[3] } });
    }
    if (name === 'near') {
      check('near: six names of 1980, each a link to GenRank', (await page.evaluate(() => [...document.querySelectorAll('.names a')].filter((a) => /^https:\/\/www\.genrank\.com\/ko-kr\//.test(a.href)).length)) === 6, await text('.names'));
      check('near: the headline counts 6', /스무 살은 6개예요/.test(await text('h1')), await text('h1'));
    }
  }

  // ---- the scene as it moves: a frame every 350ms, pressing the buttons a person would
  await page.goto(BASE);
  await page.waitForFunction(() => window.DG_SCENE && window.DG_SCENE.tree);
  const t0 = Date.now();
  let n = 0;
  const steps = [];
  const frame = async () => { steps.push([Date.now() - t0, await page.evaluate(() => document.querySelector('#scene').dataset.step)]); await snap(`f${String(n++).padStart(3, '0')}.jpg`, { quality: 72 }); };
  const until = async (step, max) => { const end = Date.now() + max; while (Date.now() < end) { await frame(); if ((await page.evaluate(() => document.querySelector('#scene').dataset.step)) === step) return true; await sleep(350); } return false; };
  check('moving: the tree grows and the camera reaches the ring of twenty', await until('near', 22000), steps.slice(-3));
  for (let i = 0; i < 6; i++) { await sleep(350); await frame(); }
  await page.click('#go');
  check('moving: the question and the answer box appear', await until('ask', 4000), steps.slice(-3));
  for (let i = 0; i < 6; i++) { await sleep(350); await frame(); }
  check('moving: the example answer wrote itself', (await page.inputValue('#say')).length >= 10, await page.inputValue('#say'));
  await page.click('#go');
  check('moving: the band of light opens', await until('lit', 3000), steps.slice(-3));
  check('moving: the camera steps back with one ring lit', await until('out', 12000), steps.slice(-3));
  for (let i = 0; i < 8; i++) { await sleep(350); await frame(); }
  check('moving: after the scene, the caption names the next year to ask', /다음에 여쭤볼 해는 여섯 살이던 1966년/.test(await text('#cap')), await text('#cap'));
  // how smooth the opening of the band is: time between frames while it opens (a second pass)
  const pace = await page.evaluate(async () => {
    window.DG_SCENE.show('ask');
    await new Promise((r) => setTimeout(r, 300));
    const gaps = []; let last = performance.now(), on = true;
    const tick = (t) => { gaps.push(t - last); last = t; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    document.querySelector('#go').click();
    await new Promise((r) => setTimeout(r, 2300));
    on = false;
    gaps.sort((a, b) => a - b);
    return { frames: gaps.length, median: Math.round(gaps[gaps.length >> 1] * 10) / 10, worst: Math.round(gaps[gaps.length - 1]) };
  });
  report.frames[d.id] = { count: n, steps: steps.filter((s, i) => !i || s[1] !== steps[i - 1][1]), pace };
  check('no errors in the page', errors.length === 0, errors.slice(0, 5));
  report.checks[d.id] = checks;
  await browser.close();
}
close();
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
const all = Object.values(report.checks).flat();
console.log(`${all.filter((c) => c.pass).length} of ${all.length} checks passed`);
process.exit(0);
