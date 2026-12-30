// Dev check, meant for GitHub Actions (.github/workflows/check.yml): opens the built site in real browsers, takes pictures of
// the pages at phone, tablet and desktop sizes, and tries the year field and the links between rings the way a person would.
// usage: node scripts/dev/browser-check.mjs [dist] [out/shots] [--dry]
// It serves the build on localhost itself, so nothing leaves the machine. Needs `playwright`, which is not a dependency of the site.
// A failed check does not fail the run: it is written to report.json and shown as a warning. Only a crash fails the run.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), DRY = process.argv.includes('--dry');
const DIST = path.resolve(args[0] || 'dist'), OUT = path.resolve(args[1] || 'out/shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- the build, served the way GitHub Pages serves it: folders answer with index.html, unknown addresses with 404.html
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg',
  woff2: 'font/woff2', ics: 'text/calendar; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8' };
let served = [];                                                     // what the page in hand has asked for
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname).normalize('NFC'); } catch { p = '/'; }
  let file = path.join(DIST, p), status = 200;
  if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
  if (p.endsWith('/')) file = path.join(file, 'index.html');
  else if (fs.existsSync(file) && fs.statSync(file).isDirectory()) { res.writeHead(301, { location: encodeURI(p) + '/' }); res.end(); served.push({ path: p, status: 301, bytes: 0 }); return; }
  if (!fs.existsSync(file)) { file = path.join(DIST, '404.html'); status = 404; }
  const body = fs.readFileSync(file);
  res.writeHead(status, { 'content-type': MIME[path.extname(file).slice(1)] || 'application/octet-stream', 'content-length': body.length, 'cache-control': 'max-age=600' });
  res.end(body); served.push({ path: p, status, bytes: body.length });
});
// LIVE_URL=https://… opens the pages at that address instead (the public site, as visitors get it); ONLY=iphone,se320 keeps to those devices.
const LIVE = (process.env.LIVE_URL || '').trim().replace(/\/+$/, ''), ONLY = (process.env.ONLY || '').split(',').map((x) => x.trim()).filter(Boolean);
if (!LIVE) await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = LIVE || `http://127.0.0.1:${server.address().port}`, BASE_PATH = new URL(BASE + '/').pathname.replace(/\/$/, '');      // '' on this machine, '/donggap' at the public address

// ---------- which pages: the ones every visitor meets, and the odd ones (a very old ring, a ring with no name, the bark, before the common era)
const site = JSON.parse(fs.readFileSync(path.resolve('data/site.json'), 'utf8'));
const perYear = new Map(); for (const n of site.names) perYear.set(n.y, (perYear.get(n.y) || 0) + 1);
const Y1 = site.bark, empty = []; for (let y = 1900; y <= Y1; y++) if (!perYear.get(y)) empty.push(y);
let old = 1905; while (old < 1930 && !perYear.get(old)) old++;
const slugOf = (name, fallback) => (site.names.find((n) => n.n === name) || site.names.find(fallback) || site.names[0]).slug;
const korApp = slugOf('당근', (n) => n.k === '소프트웨어'), bce = slugOf('붓다', (n) => n.y < 0);
const PAGES = [
  ['home', '/', ['#read', '#kinds']], ['y1998', '/y/1998/', ['#names', '#rest', '#ddi']], ['y2015', '/y/2015/', ['#names', '#rest', '#ddi']], ['y1984', '/y/1984/', ['#names', '#ddi']],
  [`y${old}-old`, `/y/${old}/`, ['#names', '#ddi']], ...(empty.length ? [[`y${empty[0]}-empty`, `/y/${empty[0]}/`, ['#ddi']]] : []), [`y${Y1}-bark`, `/y/${Y1}/`, ['#names']],
  ['pith', '/pith/', ['#list']], ['k-film', '/k/film/', ['#about-kind', '#list']], ['find', '/find/', []], ['n-app', `/n/${korApp}/`, []], ['n-bce', `/n/${bce}/`, []], ['about', '/about/', []],
  ['404', `/y/${Y1 + 5}/`, []], ['card1998', '/y/1998/card.png', []],
];
const FEW = new Set(['home', 'y1998', 'k-film', 'find']);
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const PAD_UA = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const DROID_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const DEVICES = {
  iphone: { browser: 'webkit', all: true, hands: true, mobile: true, reach: true, cap: 7000, ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PHONE_UA } },
  desk1440: { browser: 'chromium', all: true, hands: true, cap: 12000, ctx: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
  desk1920: { browser: 'chromium', cap: 8000, ctx: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } },
  ff1280: { browser: 'firefox', hands: true, cap: 8000, ctx: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } },
  ipad: { browser: 'webkit', mobile: true, cap: 8000, cssFull: true, ctx: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PAD_UA } },
  se320: { browser: 'webkit', mobile: true, reach: true, more: ['pith', 'n-app', 'n-bce', 'about', '404', 'find'], cap: 8000, cssFull: true, ctx: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PHONE_UA } },
  desk1024: { browser: 'chromium', cap: 8000, ctx: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 } },
  android: { browser: 'chromium', hands: true, mobile: true, reach: true, cap: 8000, cssFull: true, ctx: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: DROID_UA } },
};
if (DRY) { console.log(BASE, PAGES.map((p) => p.join(' ')).join('\n')); for (const [, p] of PAGES) { const r = await fetch(BASE + encodeURI(p)); console.log(r.status, r.headers.get('content-type'), p); } server.close(); process.exit(0); }

const { chromium, webkit, firefox } = await import('playwright');
const ENGINES = { chromium, webkit, firefox };
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const report = { focus: {}, reach: {}, when: new Date().toISOString(), address: LIVE || 'the build, served from this machine', commit: process.env.GITHUB_SHA || null, run: process.env.GITHUB_RUN_ID || null, names: site.names.length, emptyYears: empty, browsers: {}, pages: {}, checks: {}, tabs: {}, notes: [] };
const save = () => fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));

// one picture, kept under about 600 KB where it can be: lower the quality before giving up
async function shoot(page, file, opt = {}) {
  let buf;
  for (const q of [82, 66, 50, 36]) { buf = await page.screenshot({ type: 'jpeg', quality: q, ...opt }); if (buf.length <= 600e3) break; }
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); return Math.round(buf.length / 1024);
}
// what a page says about itself: fonts, widths, where the first things to press sit against the fold
const FACTS = () => {
  const de = document.documentElement, nav = performance.getEntriesByType('navigation')[0], box = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const links = [...document.querySelectorAll('a[href]')].map((a) => { const r = a.getBoundingClientRect(); return { l: a.getAttribute('aria-label') || (a.textContent || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((l) => l.w && l.h);
  const small = links.filter((l) => Math.min(l.w, l.h) < 24);
  return { title: document.title, inner: [innerWidth, innerHeight], scroll: [de.scrollWidth, de.scrollHeight], sideways: de.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth,
    fonts: [...document.fonts].map((f) => `${f.family.replace(/"/g, '')} ${f.weight} ${f.status}`),
    fontsOk: { gothic: document.fonts.check('900 16px "DG Gothic"'), serif: document.fonts.check('900 16px "DG Serif"'), digits: document.fonts.check('900 16px "DG Digits"') },
    screens: document.querySelectorAll('.screen').length, firstSvg: box('.screen svg'), doc: box('.doc'), foot: box('.foot'),
    // the drawing and the HTML parts share one column: every .doc should start and end where the drawing does
    cols: (() => { const sv = document.querySelector('.screen svg')?.getBoundingClientRect(), ds = [...document.querySelectorAll('.doc')].map((e) => e.getBoundingClientRect()).filter((r) => r.width); const off = sv ? ds.map((r) => Math.max(Math.abs(r.left - sv.left), Math.abs(r.right - sv.right))) : []; return { cap: getComputedStyle(de).getPropertyValue('--cap').trim(), svg: sv ? [Math.round(sv.left), Math.round(sv.width)] : null, docs: ds.length, worstEdgeGap: off.length ? +Math.max(...off).toFixed(1) : null, base: (() => { const w = document.querySelector('.doc .w'); return w ? getComputedStyle(w).fontSize : null; })() }; })(),
    heads: { h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length, ld: document.querySelectorAll('script[type="application/ld+json"]').length, listsInMain: document.querySelectorAll('.rows').length === document.querySelectorAll('main .rows').length },
    aboveFold: (() => { const bot = (sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().bottom) : null; }; return { go: bot('#go'), toNames: bot('a[href="#names"]'), fold: innerHeight }; })(),
    fold: { yi: box('#yi'), go: box('#go'), toNames: box('a[href="#names"]'), h1: box('h1') },
    links: links.length, smallLinks: small.length, smallSample: small.slice(0, 6),
    load: nav ? Math.round(nav.loadEventEnd) : null, dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
    can: { viewTransition: 'onpagereveal' in window, share: typeof navigator.share, canShare: typeof navigator.canShare } };
};
const watch = (page, log) => {
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => log.errors.push(`pageerror at ${decodeURI(page.url().replace(BASE, ''))}: ` + String(e.message || e).slice(0, 300)));
  // a request the browser itself gave up because the test moved on to the next address (ERR_ABORTED) is not a failure of the site: it is kept apart and not counted
  page.on('requestfailed', (r) => { const t = `${r.url().replace(BASE, '')} ${r.failure()?.errorText || ''}`; if (/ERR_ABORTED/.test(t)) (log.aborted ||= []).push(t); else log.failed.push(t); });
  page.on('response', (r) => { if (r.status() >= 400) log.failed.push(`${r.url().replace(BASE, '')} ${r.status()}`); });
};
// The slide between two pages (a view transition) covers the page for a moment, and a press during it goes nowhere. Wait until it is over.
const settle = async (page) => {
  const t0 = Date.now(); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))).catch(() => {});
  for (;;) {
    const busy = await page.evaluate(() => { try { return document.documentElement.matches(':active-view-transition'); } catch { return null; } }).catch(() => null);
    if (busy === false) break; if (busy === null) { await sleep(650); break; } if (Date.now() - t0 > 3000) break; await sleep(40);
  }
  return Date.now() - t0;
};
const ready = async (page) => { await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {}); const ms = await settle(page); await sleep(120); return ms; };

// ---------- pictures of the pages
async function pictures(dev, d, browser) {
  report.pages[dev] = {};
  for (const [name, addr, anchors] of PAGES) {
    if (!d.all && !FEW.has(name) && !(d.more || []).includes(name)) continue;
    const rec = { addr, errors: [], failed: [], shots: {} }; report.pages[dev][name] = rec;
    const ctx = await browser.newContext(d.ctx), page = await ctx.newPage(); watch(page, rec);       // a new context each time: nothing is in the cache
    try {
      served = []; const t0 = Date.now();
      const resp = await page.goto(BASE + encodeURI(addr), { waitUntil: 'load', timeout: 30000 }); await ready(page);
      rec.status = resp?.status(); rec.ms = Date.now() - t0; rec.requests = served.length; rec.bytes = served.reduce((s, x) => s + x.bytes, 0);
      if (!addr.endsWith('.png')) Object.assign(rec, await page.evaluate(FACTS));
      rec.shots[`${name}.jpg`] = await shoot(page, path.join(OUT, dev, `${name}.jpg`));
      if (!addr.endsWith('.png')) {
        const h = rec.scroll[1], w = rec.inner[0], cut = Math.min(h, d.cap); if (h > d.cap) rec.fullCutAt = d.cap;
        try { rec.shots[`${name}-full.jpg`] = await shoot(page, path.join(OUT, dev, `${name}-full.jpg`), { fullPage: true, clip: { x: 0, y: 0, width: w, height: cut }, ...(d.cssFull ? { scale: 'css' } : {}) }); }
        catch (e) { rec.fullFailed = String(e.message || e).split('\n')[0].slice(0, 200); }
        if (d.all) {
          for (const a of anchors) {
            const found = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; e.scrollIntoView({ block: 'start' }); return true; }, a);
            if (found) { await sleep(150); rec.shots[`${name}-${a.slice(1)}.jpg`] = await shoot(page, path.join(OUT, dev, `${name}-${a.slice(1)}.jpg`)); }
          }
        }
        if (h > rec.inner[1] * 1.3) { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await sleep(150); rec.shots[`${name}-end.jpg`] = await shoot(page, path.join(OUT, dev, `${name}-end.jpg`)); }
      }
    } catch (e) { rec.crash = String(e.message || e).slice(0, 400); console.log(`::warning::${dev} ${name}: ${rec.crash.split('\n')[0]}`); }
    await ctx.close(); save();
  }
}

// ---------- the year field and the ways between pages, tried by hand
async function hands(dev, d, browser) {
  const out = []; report.checks[dev] = out;
  const log = { errors: [], failed: [] };
  const ctx = await browser.newContext(d.ctx);
  await ctx.addInitScript(() => {
    addEventListener('pageshow', (e) => { window.__persisted = e.persisted; });
    addEventListener('pagereveal', (e) => { window.__vt = !!e.viewTransition; if (e.viewTransition) { const t0 = performance.now(); e.viewTransition.finished.then(() => { window.__slide = Math.round(performance.now() - t0); }, () => { window.__slide = -Math.round(performance.now() - t0); }); } });
    window.__ev = []; for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) addEventListener(t, (e) => { if (window.__ev.length < 24) window.__ev.push(`${t} on ${(e.target && e.target.tagName) || 'document'} at ${Math.round(performance.now())}`); }, true);      // what reaches the page, and when
  });
  const page = await ctx.newPage(); watch(page, log); page.setDefaultTimeout(8000);
  const here = () => { const u = new URL(page.url()); return decodeURI((u.pathname.startsWith(BASE_PATH) ? u.pathname.slice(BASE_PATH.length) || '/' : u.pathname) + u.hash); };      // the address within the site, wherever the site is served
  const press = async (x, y) => { if (d.mobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const centre = async (sel) => page.evaluate((s) => {
    const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, inside = (a) => !!a && (a === e || e.contains(a)), at = document.elementFromPoint(cx, cy);
    let hit = 0, best = null;
    for (let iy = 0; iy < 5; iy++) for (let ix = 0; ix < 7; ix++) { const px = r.left + r.width * (ix + 0.5) / 7, py = r.top + r.height * (iy + 0.5) / 5; if (inside(document.elementFromPoint(px, py))) { hit++; const dd = Math.hypot(px - cx, py - cy); if (!best || dd < best.d) best = { x: px, y: py, d: dd }; } }
    const hits = inside(at);
    return { x: hits || !best ? cx : best.x, y: hits || !best ? cy : best.y, w: Math.round(r.width), h: Math.round(r.height), hits, share: Math.round(hit / 35 * 100),
      at: (at ? at.tagName.toLowerCase() + (at.id ? '#' + at.id : '') + (at.getAttribute('class') ? '.' + at.getAttribute('class') : '') : 'nothing') + `, ${Math.round(hit / 35 * 100)}% of its box answers` };
  }, sel);
  const digits = () => page.evaluate(() => document.querySelector('#yi text.n9')?.textContent ?? null);
  const state = () => page.evaluate(() => ({ active: document.activeElement?.className || document.activeElement?.tagName, yi: document.querySelector('#yi')?.getAttribute('class'), go: document.querySelector('#go')?.getAttribute('href'), goOff: document.querySelector('#go')?.classList.contains('off'), note: document.querySelector('#yn')?.textContent ?? null, ask: document.querySelector('#yq')?.getAttribute('class') ?? '' }));
  const step = async (name, fn) => { const t0 = Date.now(); let r; try { r = await fn(); } catch (e) { r = { pass: false, got: 'error: ' + String(e.message || e).split('\n')[0].slice(0, 200) }; } r = { name, ...r, ms: Date.now() - t0 }; out.push(r); console.log(`${r.pass ? 'ok  ' : 'FAIL'} ${dev} ${name}: ${typeof r.got === 'string' ? r.got : JSON.stringify(r.got)}`); if (!r.pass) console.log(`::warning::${dev}: ${name}: ${typeof r.got === 'string' ? r.got : JSON.stringify(r.got)}`); save(); return r; };
  const home = async () => { await page.goto(BASE + '/', { waitUntil: 'load' }); await ready(page); await page.waitForSelector('input.yi-input', { state: 'attached', timeout: 5000 }); };
  const focusField = async () => { const c = await centre('#yi'); await press(c.x, c.y); await sleep(250); return c; };
  const type = async (s, delay = 140) => { for (const ch of s) { await page.keyboard.type(ch); if (delay) await sleep(delay); } };
  const arrive = async (re, ms = 3000) => { const t0 = Date.now(); try { await page.waitForURL(re, { timeout: ms, waitUntil: 'commit' }); await page.waitForLoadState('load'); return { pass: true, got: `${here()} after ${Date.now() - t0} ms` }; } catch { return { pass: false, got: `still at ${here()} after ${ms} ms` }; } };

  await step('home opens and the script lays the field over the digits', async () => {
    await home();
    const r = await page.evaluate(() => { const a = document.querySelector('#yi').getBoundingClientRect(), b = document.querySelector('input.yi-input').getBoundingClientRect(); return { digits: [a.left, a.top, a.width, a.height].map(Math.round), field: [b.left, b.top, b.width, b.height].map(Math.round), covers: b.left <= a.left + 1 && b.top <= a.top + 1 && b.right >= a.right - 1 && b.bottom >= a.bottom - 1 }; });
    return { pass: r.covers, got: r };
  });
  await step('first visit: the year is an example, a line says it can be changed, and the capsule asks for a year instead of opening the example', async () => {
    const before = await page.evaluate(() => ({ hint: document.querySelector('#yh')?.getAttribute('visibility') ?? 'no hint drawn', boxes: document.querySelectorAll('#yi rect').length }));
    await shoot(page, path.join(OUT, dev, 'field-0-first-visit.jpg'));
    const c = await centre('#go'); await sleep(100); await press(c.x, c.y); await sleep(350);
    const s = await state(), cur = await page.evaluate(() => [...document.querySelectorAll('#yi rect')].findIndex((r) => r.classList.contains('cur')));
    await page.evaluate(() => document.activeElement?.blur()); await sleep(150);
    return { pass: here() === '/' && String(s.active).includes('yi-input') && before.hint === 'visible' && (before.boxes ? cur === 0 : true), got: { at: here(), ...before, boxInTurn: cur, ...s } };
  });
  await step('pressing the digits puts the caret in the field', async () => { const c = await focusField(), s = await state(); await shoot(page, path.join(OUT, dev, 'field-1-pressed.jpg')); return { pass: String(s.active).includes('yi-input'), got: { hitAtCentre: c.at, ...s } }; });
  await step('two keys, 1 and 9: the digits follow', async () => { await type('19'); const t = await digits(), s = await state(); await shoot(page, path.join(OUT, dev, 'field-2-half-19.jpg')); return { pass: t === '19', got: { digits: t, ...s } }; });
  await step('1984: the fourth key opens the ring of 1984', async () => { await type('84'); return arrive(/\/y\/1984\/$/); });
  await step('back to the first screen: it remembers 1984', async () => {
    await page.goBack({ waitUntil: 'load' }); await ready(page);
    const t = await digits(), s = await state(), how = await page.evaluate(() => ({ fromBfcache: window.__persisted ?? null, stored: (() => { try { return localStorage.getItem('dg-year'); } catch { return 'no storage'; } })() }));
    await shoot(page, path.join(OUT, dev, 'field-3-back-home.jpg'));
    return { pass: here() === '/' && t === '1984' && /1984\/$/.test(s.go || ''), got: { at: here(), digits: t, ...s, ...how } };
  });
  await step('2031, a year that has not grown: stays, and says so', async () => {
    await focusField(); await type('2031', 120); await sleep(350);
    const s = await state(); await shoot(page, path.join(OUT, dev, 'field-4-late-2031.jpg'));
    await sleep(900); const s2 = await state(), t2 = await digits(); await shoot(page, path.join(OUT, dev, 'field-5-late-2031-after.jpg'));
    await sleep(2400); const s3 = await state();
    return { pass: here() === '/' && /2031/.test(s.note || '') && /아직 자라지 않았(어요|습니다)/.test(s.note || '') && s3.note === null && s3.ask !== 'out', got: { at: here(), note: s.note, classAtOnce: s.yi, digitsAfterReset: t2, noteAfter1s: s2.note, noteAfter4s: s3.note, askAfter4s: s3.ask } };
  });
  await step('1850, before the first ring: opens the pith', async () => { await focusField(); await type('1850'); return arrive(/\/pith\/$/); });
  await step('back, type 19 and leave the field: the digits come back', async () => {
    await page.goBack({ waitUntil: 'load' }); await ready(page);
    const before = await digits(); await focusField(); await type('19'); const mid = await digits();
    if (d.mobile) await page.evaluate(() => document.activeElement?.blur()); else await page.keyboard.press('Tab');
    await sleep(250); const after = await digits(), s = await state();
    return { pass: mid === '19' && after === before, got: { before, mid, after, ...s } };
  });
  if (!d.mobile) await step('2001 and Enter at once: Enter opens the ring without waiting', async () => { await focusField(); await type('2001', 0); await page.keyboard.press('Enter'); return arrive(/\/y\/2001\/$/, 2500); });
  await step('the capsule beside the digits opens the ring it names', async () => {
    await home(); const want = await page.evaluate(() => document.querySelector('#go').getAttribute('href')), c = await centre('#go');
    await sleep(100); await press(c.x, c.y); const r = await arrive(new RegExp(want.replace(/^\.\//, '/').replace(/[/.]/g, '\\$&') + '$'));
    return { pass: r.pass, got: `${r.got}; capsule ${c.w}x${c.h}, centre hits ${c.at}` };
  });
  // between rings
  // a point on the link's own label, where a person presses: the middle glyph of its first run of text
  const glyph = async (sel) => page.evaluate((s) => {
    const e = document.querySelector(s); if (!e) return null; const t = e.querySelector('tspan[x]') || e.querySelector('text[x]'); if (!t) return null;
    const xs = t.getAttribute('x').trim().split(/\s+/).map(Number), ys = t.getAttribute('y').trim().split(/\s+/).map(Number), i = Math.floor(xs.length / 2), fs = +(t.getAttribute('font-size') || 12);
    const svg = e.ownerSVGElement, pt = svg.createSVGPoint(); pt.x = xs[i] + fs * 0.25; pt.y = (ys[i] ?? ys[0]) - fs * 0.3; const q = pt.matrixTransform(svg.getScreenCTM()), at = document.elementFromPoint(q.x, q.y);
    return { x: q.x, y: q.y, on: at ? at.tagName.toLowerCase() + (at.getAttribute('class') ? '.' + at.getAttribute('class') : '') : 'nothing', inLink: !!at && e.contains(at) };
  }, sel);
  const follow = async (sel, re) => {
    const c0 = await centre(sel); if (!c0) return { pass: false, got: `no link ${sel}` };
    await sleep(120); const c = await centre(sel);
    const before = await page.evaluate(([x, y]) => { const a = document.elementFromPoint(x, y); return (a ? a.tagName.toLowerCase() + (a.getAttribute('class') ? '.' + a.getAttribute('class') : '') : 'nothing') + ` at ${Math.round(x)},${Math.round(y)} of ${innerWidth}x${innerHeight}, scrolled ${Math.round(scrollY)}`; }, [c.x, c.y]);
    await press(c.x, c.y); let r = await arrive(re, 1500), how = 'a press inside its box';
    if (!r.pass) { const g = await glyph(sel); if (g) { await press(g.x, g.y); r = await arrive(re, 2500); how = `a press inside its box (${before}) went nowhere; a press on its label (${g.on} at ${Math.round(g.x)},${Math.round(g.y)}) ${r.pass ? 'opened it' : 'went nowhere too'}`; } }
    const slide = await ready(page), vt = await page.evaluate(() => window.__vt ?? null);
    return { pass: r.pass, got: `${r.got} by ${how}; link box ${c.w}x${c.h}, its centre hits ${c.at}; slide between pages: ${vt ? `yes, over ${slide} ms after the page loaded` : 'no'}` };
  };
  // what a link is made of and how large the browser says each part is (browsers differ on rotated text and wide invisible strokes)
  const anatomy = async (sel) => page.evaluate((s) => {
    const e = document.querySelector(s); if (!e) return null; const rr = (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
    return { box: rr(e), scale: +e.ownerSVGElement.getScreenCTM().a.toFixed(3), parts: [...e.children].map((k) => ({ tag: k.tagName.toLowerCase(), cls: k.getAttribute('class'), box: rr(k), strokeWidth: k.getAttribute('stroke-width'), pointerEvents: k.getAttribute('pointer-events') })) };
  }, sel);
  if (!d.mobile) {
    report.anatomy ??= {}; const an = report.anatomy[dev] = {};
    try {
      await page.goto(BASE + '/y/1999/', { waitUntil: 'load' }); await ready(page);
      an['1999, link down to 1998'] = await anatomy('a[href$="/y/1998/"]'); an['1999, link up to 2000'] = await anatomy('a[href$="/y/2000/"]'); an['1999, names capsule'] = await anatomy('a[href="#names"]');
      await page.goto(BASE + '/', { waitUntil: 'load' }); await ready(page); an['home, capsule'] = await anatomy('#go');
    } catch (e) { an.error = String(e.message || e).slice(0, 200); }
    save();
  }
  await step('1998, link to the next ring: 1999', async () => { await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page); return follow('a[href$="/y/1999/"]', /\/y\/1999\/$/); });
  await step('1999, link to the ring before: 1998', async () => follow('a[href$="/y/1998/"]', /\/y\/1998\/$/));
  await step('1998, link to the ring before: 1997', async () => follow('a[href$="/y/1997/"]', /\/y\/1997\/$/));
  await step('two rings in a row, the second press 150 ms after the new page loaded', async () => {
    await page.goto(BASE + '/y/1991/', { waitUntil: 'load' }); await ready(page); const p2 = await centre('a[href$="/y/1992/"]');   // where the link answers, found on the page at rest
    await page.goto(BASE + '/y/1990/', { waitUntil: 'load' }); await ready(page);
    const c1 = await centre('a[href$="/y/1991/"]'); await sleep(100); await press(c1.x, c1.y);
    await page.waitForURL(/\/y\/1991\/$/, { timeout: 3000, waitUntil: 'load' }); await sleep(150);
    const at = await page.evaluate(([x, y]) => { const a = document.elementFromPoint(x, y); return a ? a.tagName.toLowerCase() : 'nothing'; }, [p2.x, p2.y]);
    const before = await page.evaluate(() => Math.round(performance.now())); await press(p2.x, p2.y);
    // what is under the press from then on, every 100 ms, until the page leaves: shows when the new page starts to answer
    const t0 = Date.now(), trail = []; let seen = null;
    while (Date.now() - t0 < 1400) {
      const s = await page.evaluate(([x, y]) => ({ at: (document.elementFromPoint(x, y)?.tagName || 'nothing').toLowerCase(), slide: window.__slide ?? null, vt: window.__vt ?? null, dir: document.documentElement.dataset.dir || null, ev: window.__ev, path: location.pathname }), [p2.x, p2.y]).catch(() => null);
      if (!s || /\/y\/1992\/$/.test(s.path)) break;
      seen = s; trail.push(`${Date.now() - t0} ms ${s.at}${s.dir ? ` dir=${s.dir}` : ''}${s.slide == null ? '' : ` slide over at ${s.slide}`}`); await sleep(100);
    }
    const r = await arrive(/\/y\/1992\/$/, 1500); await ready(page);
    return { pass: r.pass, got: `${r.got}; at the press (${before} ms into the page), the point where the link answers held: ${at}; ${seen ? `the page was told of its slide: ${seen.vt}; it received: ${seen.ev.join(', ') || 'nothing'}; under the press afterwards: ${trail.join(', ')}` : 'the page had left before the first look'}` };
  });
  await step('1997, back button: 1998 again', async () => { await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page); const c = await centre('a[href$="/y/1997/"]'); await press(c.x, c.y); await arrive(/\/y\/1997\/$/); await ready(page); await page.goBack({ waitUntil: 'load' }); await ready(page); return { pass: here() === '/y/1998/', got: here() }; });
  await step('1998, "names" capsule: the page moves to the names', async () => {
    await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page); const c = await centre('a[href="#names"]'); await sleep(120); const c2 = await centre('a[href="#names"]'); await press(c2.x, c2.y); await sleep(900);
    const r = await page.evaluate(() => ({ hash: location.hash, y: Math.round(scrollY), top: Math.round(document.querySelector('#names').getBoundingClientRect().top) }));
    await shoot(page, path.join(OUT, dev, 'go-names.jpg'));
    return { pass: r.hash === '#names' && Math.abs(r.top) < 40, got: { ...r, link: `${c.w}x${c.h}`, hits: c.at } };
  });
  await step('1998, link to 띠동갑·환갑', async () => {
    const c = await centre('a[href="#ddi"]'); if (!c) return { pass: false, got: 'no link' }; await sleep(120); const c2 = await centre('a[href="#ddi"]'); await press(c2.x, c2.y); await sleep(900);
    const r = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.querySelector('#ddi').getBoundingClientRect().top) }));
    await shoot(page, path.join(OUT, dev, 'go-ddi.jpg'));
    return { pass: r.hash === '#ddi' && Math.abs(r.top) < 40, got: { ...r, link: `${c.w}x${c.h}`, hits: c.at } };
  });
  await step('1998, a name opens its own page and Back returns', async () => {
    const href = await page.evaluate(() => document.querySelector('#names a[href*="/n/"]')?.getAttribute('href') ?? null); if (!href) return { pass: false, got: 'no name link' };
    const sel = `#names a[href="${href}"]`, c = await centre(sel); await sleep(120); const c2 = await centre(sel); await press(c2.x, c2.y); const r = await arrive(/\/n\/[^/]+\/$/); await ready(page);
    await shoot(page, path.join(OUT, dev, 'go-name.jpg')); await page.goBack({ waitUntil: 'load' }); await ready(page);
    return { pass: r.pass && here().startsWith('/y/1998/'), got: `${r.got}; back at ${here()}; link ${c.w}x${c.h}, centre hits ${c.at}` };
  });
  await step('1998, the card link', async () => {
    await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page); await sleep(900);
    const can = await page.evaluate(() => ({ share: typeof navigator.share, canShare: typeof navigator.canShare }));
    // where the browser cannot share a picture, the press saves it under a name of its own: the page stays, and a download starts
    const saved = page.waitForEvent('download', { timeout: 5000 }).then((d) => d.suggestedFilename()).catch(() => null);
    const c = await centre('a[href$="card.png"]'); if (!c) return { pass: false, got: 'no card link' }; await sleep(120); const c2 = await centre('a[href$="card.png"]'); await press(c2.x, c2.y); await sleep(1500);
    await shoot(page, path.join(OUT, dev, 'go-card.jpg'));
    const file = await saved;
    return { pass: here().endsWith('/card.png') || can.canShare === 'function' || /1998\.png$/.test(file || ''), got: { at: here(), ...can, saved: file, link: `${c.w}x${c.h}`, hits: c.at } };
  });
  await step('1998, the birthday calendar file', async () => {
    const r = await ctx.request.get(BASE + '/y/1998/donggap-1998.ics'), buf = await r.body(), body = buf.toString('utf8');
    const longest = Math.max(...body.split('\r\n').map((l) => Buffer.byteLength(l)));      // the format allows 75 octets a line
    return { pass: r.status() === 200 && body.startsWith('BEGIN:VCALENDAR') && longest <= 75 && body.replace(/\r\n /g, '').includes('출처: GenRank.com'), got: { status: r.status(), type: r.headers()['content-type'], events: (body.match(/BEGIN:VEVENT/g) || []).length, bytes: buf.length, longestLine: longest } };
  });
  await step('foot of a page: the link to the about page', async () => {
    await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page);
    const c = await centre('.foot a[href$="about/"]'); if (!c) return { pass: false, got: 'no link' }; await sleep(120); const c2 = await centre('.foot a[href$="about/"]'); await press(c2.x, c2.y);
    const r = await arrive(/\/about\/$/); return { pass: r.pass, got: `${r.got}; link ${c.w}x${c.h}` };
  });
  await step('first screen, the list of ten kinds under the reading slice: a kind opens its page', async () => {
    await page.goto(BASE + '/', { waitUntil: 'load' }); await ready(page);
    const n = await page.evaluate(() => document.querySelectorAll('#kinds .kn a[href*="k/"]').length); if (n !== 10) return { pass: false, got: `${n} kinds listed` };
    const r = await follow('#kinds .kn li:nth-child(3) a', /\/k\/[a-z]+\/$/); return { pass: r.pass, got: `ten kinds listed; ${r.got}` };
  });
  await step('a kind page: its GenRank categories, its sibling kinds, and a year heading that stays while its names scroll', async () => {
    await page.goto(BASE + '/k/film/', { waitUntil: 'load' }); await ready(page);
    const r = await page.evaluate(async () => {
      const g = [...document.querySelectorAll('.yg')].find((x) => x.querySelectorAll('li').length >= 6), h = g?.querySelector('.yh'); if (!h) return null;
      g.scrollIntoView({ block: 'start' }); scrollBy(0, Math.round(g.getBoundingClientRect().height / 2)); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      const b = h.getBoundingClientRect(), cs = getComputedStyle(h);
      return { cats: document.querySelectorAll('.cats a').length, siblings: document.querySelectorAll('.kc a').length, here: document.querySelectorAll('.kc [aria-current]').length, groups: document.querySelectorAll('.yg').length, headingTop: Math.round(b.top), position: cs.position, band: cs.backgroundColor, selfLinks: document.querySelectorAll('.rows a[href$="/k/film/"]').length };
    });
    await shoot(page, path.join(OUT, dev, 'kind-heading-stuck.jpg'));
    return { pass: !!r && r.cats > 0 && r.siblings === 9 && r.here === 1 && r.selfLinks === 0 && Math.abs(r.headingTop) <= 1, got: r };
  });
  await step('이름 찾기: a typed name is found and opens its page', async () => {
    await page.goto(BASE + '/find/', { waitUntil: 'load' }); await ready(page);
    const c = await centre('#fi'); await press(c.x, c.y); await sleep(200); await type('스타크', 90);
    await page.waitForSelector('#fr li a.nm', { timeout: 5000 }); await sleep(200);
    const got = await page.evaluate(() => ({ results: document.querySelectorAll('#fr li').length, first: document.querySelector('#fr li a.nm')?.textContent, gr: [...document.querySelectorAll('#fr li:first-child .mt a.x')].map((a) => a.getAttribute('href')), says: document.querySelector('#fs')?.textContent, index: performance.getEntriesByType('resource').filter((e) => /names\.js/.test(e.name)).map((e) => Math.round(e.transferSize / 1024) + ' KB')[0] ?? null }));
    await shoot(page, path.join(OUT, dev, 'find-typed.jpg'));
    const r = await follow('#fr li a.nm', /\/n\/[^/]+\/$/);
    return { pass: got.results > 0 && r.pass && got.gr.some((h) => /^https:\/\/www\.genrank\.com\/ko-kr\/e\/.+/.test(h)) && got.gr.some((h) => /^https:\/\/www\.genrank\.com\/ko-kr\/c\/.+/.test(h)), got: { ...got, opened: r.got } };      // a found name's rank links its category's list and its own page at GenRank
  });
  await step('이름 찾기: a year offers its ring', async () => {
    await page.goto(BASE + '/find/', { waitUntil: 'load' }); await ready(page);
    const c = await centre('#fi'); await press(c.x, c.y); await sleep(200); await type('1998', 90); await page.waitForSelector('#fr li a', { timeout: 5000 }); await sleep(150);
    const first = await page.evaluate(() => document.querySelector('#fr li a')?.getAttribute('href') ?? null);
    return { pass: /y\/1998\/$/.test(first || ''), got: { first } };
  });
  await step('foot of a page: the year index opens and leads to a ring', async () => {
    await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page);
    const c = await centre('.foot details.fold summary'); if (!c) return { pass: false, got: 'no year index' }; await sleep(120); const c2 = await centre('.foot details.fold summary'); await press(c2.x, c2.y); await sleep(300);
    const open = await page.evaluate(() => ({ open: document.querySelector('.foot details.fold').open, years: document.querySelectorAll('.foot .yx a').length, current: document.querySelector('.foot .yx [aria-current]')?.textContent ?? null, selfLinks: document.querySelectorAll('.foot a[href$="/y/1998/"]').length }));
    await shoot(page, path.join(OUT, dev, 'foot-year-index.jpg'));
    const r = await follow('.foot .yx a[href$="/y/1964/"]', /\/y\/1964\/$/);
    return { pass: open.open && open.current === '1998' && open.selfLinks === 0 && r.pass, got: { ...open, opened: r.got } };
  });
  await step('a missing address answers with the 404 page, and its link leads home', async () => {
    const resp = await page.goto(BASE + `/y/${Y1 + 5}/`, { waitUntil: 'load' }); await ready(page);
    const c = await centre(`main a[href="/"], main a[href="${BASE}/"]`); if (!c) return { pass: false, got: `status ${resp.status()}, no link home` }; await sleep(120); await press(c.x, c.y); const r = await arrive(new RegExp('^' + (BASE + '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
    return { pass: resp.status() === 404 && r.pass, got: `status ${resp.status()}; ${r.got}` };
  });
  // the one address that is missing on purpose leaves one line in the console: that line is expected
  out.push({ name: 'console errors and failed requests while trying', pass: !log.errors.filter((e) => !/status of 404/.test(e)).length && !log.failed.filter((f) => !/ 404$/.test(f) && !(/ABORTED/.test(f) && /\.(svg|png|jpe?g|woff2|js|css|ics)\b/.test(f))).length, got: log });      // a picture or font dropped because the page was left in a hurry is not a fault; a page dropped is
  await ctx.close(); save();
}

// ---------- the Tab key on a desktop
async function tabs(dev, d, browser) {
  report.tabs[dev] = {};
  for (const [name, addr] of [['home', '/'], ['y1998', '/y/1998/']]) {
    const ctx = await browser.newContext(d.ctx), page = await ctx.newPage(), seen = []; report.tabs[dev][name] = seen;
    try {
      await page.goto(BASE + addr, { waitUntil: 'load' }); await ready(page); await sleep(400);
      let shotField = false;
      for (let i = 1; i <= 10; i++) {
        await page.keyboard.press('Tab'); await sleep(120);
        const f = await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), cs = getComputedStyle(a); return { tag: a.tagName.toLowerCase(), cls: a.getAttribute('class'), label: a.getAttribute('aria-label') || (a.textContent || '').trim().slice(0, 40), href: a.getAttribute('href'), box: [r.left, r.top, r.width, r.height].map(Math.round), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, yi: document.querySelector('#yi')?.getAttribute('class') ?? null }; });
        seen.push({ n: i, ...f });
        if (i === 1) await shoot(page, path.join(OUT, dev, `tab-${name}-1.jpg`));
        if (!shotField && String(f.cls).includes('yi-input')) { shotField = true; await shoot(page, path.join(OUT, dev, `tab-${name}-field.jpg`)); }
        if (i === 4) await shoot(page, path.join(OUT, dev, `tab-${name}-4.jpg`));
      }
    } catch (e) { seen.push({ crash: String(e.message || e).slice(0, 300) }); }
    await ctx.close(); save();
  }
}


// ---------- what the Tab key shows: the site draws its own focus marks, so each kind of link is brought into focus and photographed
async function focusLooks(dev, d, browser) {
  const out = report.focus[dev] = [];
  const WANT = [
    ['/', 'input.yi-input', 'home-field'], ['/', '#go', 'home-capsule'], ['/', '#home a[target="_blank"]', 'home-source'], ['/', '#read a[href*="/k/"]', 'home-kind-ring'], ['/', '#kinds .kn a', 'home-kinds-list'], ['/', '.foot .sn a', 'home-footer'],
    ['/y/1998/', '#ring a[href$="/y/1999/"]', 'y1998-ring-up'], ['/y/1998/', '#ring a[href="#names"]', 'y1998-names-capsule'], ['/y/1998/', '#names a[href*="/n/"]', 'y1998-name'], ['/y/1998/', '#names a[aria-label^="GenRank"]', 'y1998-rank'], ['/y/1998/', '#names a[href$="card.png"]', 'y1998-card-capsule'],
    ['/y/1998/', '#rest .nm', 'y1998-rest-name'], ['/y/1998/', '#rest .mt a', 'y1998-rest-rank'], ['/y/1998/', '#ddi a[href*="/y/1986/"]', 'y1998-ddi-ring'], ['/y/1998/', '#rest .k', 'y1998-rest-kind'], ['/y/1998/', '.foot .rn a', 'y1998-footer-ring'], ['/y/1998/', '.foot .sn a', 'y1998-footer'], ['/y/1998/', '.foot summary', 'y1998-year-index'], ['/about/', '#text p a', 'about-link'], ['/about/', '.bar a', 'about-brand'],
    ['/k/film/', '.cats a', 'kind-category'], ['/k/film/', '.kc a', 'kind-chip'], ['/k/film/', '.yh a', 'kind-year-heading'], ['/k/film/', '#list .nm', 'kind-name'], ['/find/', '#fi', 'find-field'], ['/find/', '.yx a', 'find-year'],
  ];
  const ctx = await browser.newContext(d.ctx), page = await ctx.newPage(); let at = null;
  for (const [addr, sel, name] of WANT) {
    try {
      if (at !== addr) { await page.goto(BASE + addr, { waitUntil: 'load' }); await ready(page); at = addr; }
      await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur(); }); await page.keyboard.press('Tab'); await sleep(80);      // a real key first: a focus set by script then counts as keyboard focus
      const r = await page.evaluate((s) => {
        const e = document.querySelector(s); if (!e) return null; const t = e.querySelector('text') || e; t.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true });
        const b = t.getBoundingClientRect(), cs = getComputedStyle(e), fo = e.querySelector('.fo');
        return { box: [b.left, b.top, b.width, b.height].map(Math.round), focused: document.activeElement === e, visible: e.matches(':focus-visible'), outline: `${cs.outlineStyle} ${cs.outlineWidth}`, mark: fo ? +getComputedStyle(fo).opacity : null, tabindex: e.getAttribute('tabindex'), yi: document.querySelector('#yi')?.getAttribute('class') ?? null };
      }, sel);
      if (!r) { out.push({ name, sel, got: 'no such element' }); continue; }
      await sleep(250);
      const W = d.ctx.viewport.width, H = d.ctx.viewport.height, cx = r.box[0] + r.box[2] / 2, cy = r.box[1] + r.box[3] / 2, w = Math.min(W, 760), h = Math.min(H, 420), clip = { x: Math.max(0, Math.min(W - w, cx - w / 2)), y: Math.max(0, Math.min(H - h, cy - h / 2)), width: w, height: h };
      await shoot(page, path.join(OUT, dev, `focus-${name}.jpg`), { clip }); out.push({ name, sel, ...r });
    } catch (e) { out.push({ name, sel, got: 'error: ' + String(e.message || e).split('\n')[0].slice(0, 200) }); }
    save();
  }
  await ctx.close();
}

// ---------- how tall the place to press is, measured the way a finger meets it: straight up and down from the middle of each link
async function reach(dev, d, browser) {
  const out = report.reach[dev] = {};
  const KINDS = { '/': { capsule: '#go', 'source (drawn)': '#home a[target="_blank"]', 'kind ring': '#read a[href*="/k/"]', 'kinds list': '#kinds .kn a', 'footer link': '.foot .sn a', 'footer text link': '.foot p a' },
    '/y/1998/': { 'ring link': '#ring a[href$="/y/1999/"]', 'brand (drawn)': '#ring a[aria-label="동갑내기 첫 화면"]', 'name (drawn)': '#names a[href*="/n/"]', 'rank (drawn)': '#names a[aria-label^="GenRank"]', 'source (drawn)': '#names a[aria-label$="근거 보기"]', 'capsule': '#names a[href$="card.png"]', 'kind (list)': '#rest .k', 'name (list)': '#rest .nm', 'rank (list)': '#rest .mt > a', 'source (list)': '#rest .mt span a', 'ring capsule (footer)': '.foot .rn a', 'footer link': '.foot .sn a' },
    '/pith/': { 'brand (bar)': '.bar a', 'kind (list)': '.rows .k', 'name (list)': '.rows .nm', 'rank (list)': '.rows .mt > a', 'source (list)': '.rows .mt span a' },
    '/k/film/': { 'category': '.cats a', 'chip': '.kc a', 'year heading': '.yh a', 'name (list)': '#list .nm', 'rank (list)': '#list .mt > a' },
    '/find/': { 'year (index)': '.yx a', 'chip': '.kc a', 'footer link': '.foot .sn a' } };
  const ctx = await browser.newContext(d.ctx), page = await ctx.newPage();
  for (const [addr, kinds] of Object.entries(KINDS)) {
    try {
      await page.goto(BASE + addr, { waitUntil: 'load' }); await ready(page);
      out[addr] = await page.evaluate((kinds) => {
        const res = {};
        for (const [k, sel] of Object.entries(kinds)) {
          const hs = [];
          for (const e of [...document.querySelectorAll(sel)].slice(0, 14)) {
            const t = e.querySelector('tspan[x]') || e.querySelector('text[x]'); let x, y;
            if (t) { const xs = t.getAttribute('x').trim().split(/\s+/).map(Number), ys = t.getAttribute('y').trim().split(/\s+/).map(Number), i = Math.floor(xs.length / 2), fs = +(t.getAttribute('font-size') || 12), svg = e.ownerSVGElement, pt = svg.createSVGPoint(); pt.x = xs[i] + fs * 0.3; pt.y = (ys[i] ?? ys[0]) - fs * 0.3; svg.parentElement.scrollIntoView({ block: 'nearest' }); const q0 = pt.matrixTransform(svg.getScreenCTM()); scrollBy(0, q0.y - innerHeight / 2); const q = pt.matrixTransform(svg.getScreenCTM()); x = q.x; y = q.y; }
            else { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); x = r.left + Math.min(r.width / 2, 40); y = r.top + r.height / 2; }
            const mine = (yy) => { const a = document.elementFromPoint(x, yy); return !!a && (a === e || e.contains(a)); };
            if (!mine(y)) { hs.push(0); continue; }
            let up = 0, down = 0; while (up < 60 && mine(y - up - 1)) up++; while (down < 60 && mine(y + down + 1)) down++;
            hs.push(up + down + 1);
          }
          hs.sort((a, b) => a - b); res[k] = hs.length ? { n: hs.length, least: hs[0], middle: hs[Math.floor(hs.length / 2)], most: hs[hs.length - 1] } : null;
        }
        return res;
      }, kinds);
    } catch (e) { out[addr] = { error: String(e.message || e).split('\n')[0].slice(0, 200) }; }
    save();
  }
  await ctx.close();
}

// ---------- the parts under the drawings: what to do with a ring's names, another year set beside it, the year kept, what a week changed
// With a second build under /_week/ (scripts/dev/fake-week.mjs: a made-up next week), also the pages of a week in which names came and went.
async function under(dev, d, browser) {
  const out = report.checks[dev] = report.checks[dev] || [];
  const step = async (name, fn) => { try { const r = await fn(); out.push({ name, pass: !!(r === true || r?.pass), ...(r && r !== true && 'got' in r ? { got: r.got } : {}) }); } catch (e) { out.push({ name, pass: false, error: String(e.message || e).split('\n')[0].slice(0, 200) }); } save(); };
  const ctx = await browser.newContext(d.ctx), page = await ctx.newPage(), log = { errors: [], failed: [] }; watch(page, log);
  const open = async (addr) => { await page.goto(BASE + encodeURI(addr), { waitUntil: 'load', timeout: 30000 }); await ready(page); };
  const el = async (sel, file) => { const loc = page.locator(sel).first(); await loc.scrollIntoViewIfNeeded(); await sleep(200); let buf; for (const q of [82, 66, 50, 36]) { buf = await loc.screenshot({ type: 'jpeg', quality: q }); if (buf.length <= 600e3) break; } fs.mkdirSync(path.join(OUT, dev), { recursive: true }); fs.writeFileSync(path.join(OUT, dev, file), buf); };
  const text = async (sel) => ((await page.locator(sel).first().textContent()) || '').replace(/\s+/g, ' ').trim();
  await step('first page: each kind has its front name with its GenRank page, and nothing is kept yet', async () => {
    await open('/'); await el('#kinds', 'under-home-kinds.jpg'); await el('#when', 'under-home-when.jpg'); await el('#back', 'under-home-back.jpg');
    const got = await page.evaluate(() => ({ deep: document.querySelectorAll('#kinds a[href^="https://www.genrank.com/ko-kr/e/"],#kinds a[href^="https://www.genrank.com/ko-kr/c/"]').length, kinds: document.querySelectorAll('#kinds .kn>li').length, mineHidden: document.getElementById('mine').hidden }));
    return { pass: got.deep === 2 * got.kinds && got.kinds >= 5 && got.mineHidden, got };      // each front name's rank links two GenRank pages: its category's list and its own
  });
  await step('1998: under the names, the things to do', async () => { await open('/y/1998/'); await el('#next', 'under-y1998-next.jpg'); return page.evaluate(() => !document.getElementById('pk').hidden && !document.getElementById('keep').hidden && document.querySelectorAll('#next .acts>li').length === 3); });
  await step('다른 동갑 뽑기 puts another name of the ring there, with its GenRank page', async () => {
    const a = await text('#pick .nm'); await page.locator('#pk').click(); await sleep(400); const b = await text('#pick .nm'); await page.locator('#pk').click(); await sleep(400); const c = await text('#pick .nm');
    await el('#pick', 'under-y1998-pick.jpg'); const href = await page.locator('#pick .mt a').first().getAttribute('href'), page2 = await page.locator('#pick .nm').getAttribute('href');
    return { pass: a !== b && b !== c && /^https:\/\/www\.genrank\.com\/ko-kr\/[ec]\//.test(href) && /^\.\.\/\.\.\/n\//.test(page2), got: [a, b, c, href, page2] };
  });
  // the card under the pick: drawn on a canvas with the picked name, drawn again when another name is picked, and handed over as a picture
  const cardOf = (sel) => page.evaluate((q) => { const f = document.querySelector(q), c = f?.querySelector('canvas'), st = f?.querySelector('.st'); if (!f) return null; let ink = null; try { const x = c?.getContext('2d'); if (x) { const px = (u, v) => [...x.getImageData(Math.round(c.width * u), Math.round(c.height * v), 1, 1).data].join(','); ink = [px(0.5, 0.05), px(0.5, 0.5), px(0.5, 0.95)]; } } catch { ink = 'unreadable'; } return { ready: f.dataset.ready || null, size: c ? `${c.width}x${c.height}` : null, shown: c ? Math.round(c.getBoundingClientRect().width) : 0, state: st?.dataset.state || '', says: (st?.textContent || '').trim(), send: f.querySelector('[data-send]')?.textContent, ink }; }, sel);
  const cardReady = (sel, name) => page.waitForFunction(([q, n]) => { const f = document.querySelector(q); return f && f.dataset.ready && (!n || f.dataset.ready === n); }, [sel, name || ''], { timeout: 12000 });
  await step('카드: the picked name is on the card under it, and another pick draws the card again', async () => {
    await page.locator('#pick .cardf').scrollIntoViewIfNeeded(); const a = await text('#pick .nm'); await cardReady('#pick .cardf', a); const c1 = await cardOf('#pick .cardf'); await el('#pick', 'card-y1998-pick.jpg');
    await page.locator('#pk').click(); await sleep(300); const b = await text('#pick .nm'); await cardReady('#pick .cardf', b); await sleep(350); const c2 = await cardOf('#pick .cardf'); await el('#pick', 'card-y1998-pick-2.jpg'); await el('#pick .cv', 'card-y1998-canvas.jpg');
    return { pass: a !== b && c1.ready === a && c2.ready === b && c2.size === '1080x1920' && c2.shown > 100 && c2.state === 'done' && Array.isArray(c2.ink) && new Set(c2.ink).size > 1, got: { a, b, c1, c2 } };
  });
  await step('카드: the button hands the picture over (a saved file where the browser cannot share a file)', async () => {
    const c = await cardOf('#pick .cardf'); if (!/저장/.test(c.send || '')) return { pass: /보내기/.test(c.send || ''), got: { shares: true, send: c.send } };      // a browser that shares files: the share sheet cannot be pressed from here
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('#pick [data-send]').click()]); const to = path.join(OUT, dev, 'card-picked.png'); await dl.saveAs(to); await sleep(200);
    const after = await cardOf('#pick .cardf');
    return { pass: fs.statSync(to).size > 20000 && /\.png$/.test(dl.suggestedFilename()) && /저장했어요/.test(after.says), got: { file: dl.suggestedFilename(), bytes: fs.statSync(to).size, says: after.says } };
  });
  // where a load stands: the card's drawing code is held back four seconds (the frame says it is slow, then draws), then refused once (the frame says so and the button tries again)
  await step('상태: a card whose code comes slowly says so after three seconds, then draws', async () => {
    const p2 = await ctx.newPage(); let held = 0;
    await p2.route('**/js/card.js*', async (r) => { held++; await sleep(4200); await r.continue(); });
    await p2.goto(BASE + '/y/1998/', { waitUntil: 'load', timeout: 30000 }); await p2.locator('#pick .cardf').scrollIntoViewIfNeeded();
    const seen = []; const t0 = Date.now(); while (Date.now() - t0 < 9000) { const st = await p2.evaluate(() => { const b = document.querySelector('#pick .cardf .st'); return `${b.dataset.state || ''}|${b.hidden ? '' : b.textContent.trim()}`; }); if (seen[seen.length - 1] !== st) { seen.push(st); if (/^slow/.test(st)) { const buf = await p2.locator('#pick').screenshot({ type: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(OUT, dev, 'state-card-slow.jpg'), buf); } } if (/^done/.test(st)) break; await sleep(150); }
    const ready = await p2.evaluate(() => document.querySelector('#pick .cardf').dataset.ready || null); await p2.close();
    return { pass: held >= 1 && seen.some((x) => /^wait\|카드를 그리는 중/.test(x)) && seen.some((x) => /^slow\|카드가 느리게/.test(x)) && /^done/.test(seen[seen.length - 1]) && !!ready, got: seen };
  });
  await step('상태: a card whose code does not come says so, and 다시 그리기 draws it', async () => {
    const p2 = await ctx.newPage(); let n = 0;
    await p2.route('**/js/card.js*', async (r) => { n++; if (n === 1) await r.abort(); else await r.continue(); });
    await p2.goto(BASE + '/y/1998/', { waitUntil: 'load', timeout: 30000 }); await p2.locator('#pick .cardf').scrollIntoViewIfNeeded();
    await p2.waitForFunction(() => document.querySelector('#pick .cardf .st').dataset.state === 'fail', null, { timeout: 8000 });
    const said = await p2.evaluate(() => document.querySelector('#pick .cardf .st').textContent.trim()); fs.writeFileSync(path.join(OUT, dev, 'state-card-fail.jpg'), await p2.locator('#pick').screenshot({ type: 'jpeg', quality: 80 }));
    const still = await p2.evaluate(() => document.querySelector('#pick [data-send]').getAttribute('href'));
    await p2.locator('#pick .st button.again').click(); await p2.waitForFunction(() => !!document.querySelector('#pick .cardf').dataset.ready, null, { timeout: 12000 });
    const end = await p2.evaluate(() => document.querySelector('#pick .cardf .st').dataset.state); await p2.close();
    return { pass: /그리지 못했어요/.test(said) && /다시 그리기/.test(said) && /card\.png$/.test(still) && end === 'done' && n >= 2, got: { said, still, end, asked: n } };
  });
  await step('a name\'s own page carries its card', async () => {
    const href = await page.evaluate(() => document.querySelector('#pick .nm').getAttribute('href')), name = await text('#pick .nm');
    await page.goto(new URL(href, page.url()).href, { waitUntil: 'load', timeout: 30000 }); await ready(page); await page.locator('#mates .cardf').scrollIntoViewIfNeeded(); await cardReady('#mates .cardf', name); await sleep(350); await el('#mates .cardf', 'card-name-page.jpg');
    const c = await cardOf('#mates .cardf'); await open('/y/1998/');
    return { pass: c.ready === name && c.state === 'done' && c.size === '1080x1920', got: { name, c } };
  });
  const cmp = async (y) => { const f = page.locator('#ci'); await f.fill(''); await f.pressSequentially(String(y), { delay: 60 }); await sleep(300); return text('#co'); };
  await step('견주기 1938: sixty years on, 환갑', async () => { const t = await cmp(1938); await el('#cmp', 'under-y1998-cmp-1938.jpg'); return { pass: /1938년생이 60해 먼저/.test(t) && /환갑/.test(t) && /1938년 나이테 열기/.test(t), got: t }; });
  await step('견주기 1986: twelve years, 띠동갑', async () => { const t = await cmp(1986); await el('#cmp', 'under-y1998-cmp-1986.jpg'); return { pass: /1986년생이 12해 먼저/.test(t) && /호랑이띠/.test(t), got: t }; });
  await step('견주기 2010: born later', async () => { const t = await cmp(2010); return { pass: /2010년생이 12해 나중에/.test(t) && /띠동갑/.test(t), got: t }; });
  await step('견주기 1998: the same ring', async () => { const t = await cmp(1998); return { pass: /동갑이에요/.test(t) && !/나이테 열기/.test(t), got: t }; });
  await step('견주기 2031: a year the tree has not grown says what can be typed', async () => { const t = await cmp(2031); await el('#cmp', 'under-y1998-cmp-2031.jpg'); return { pass: /넣을 수 있어요/.test(t), got: t }; });
  await step('견주기 19: half a year puts the first line back', async () => { const t = await cmp(19); return { pass: /몇 년생인지 넣으면/.test(t), got: t }; });
  await step('견주기 1967, then its capsule: the other ring opens', async () => { await cmp(1967); await page.locator('#co a.cap').click(); await page.waitForURL(/\/y\/1967\/$/, { timeout: 8000 }); await ready(page); return true; });
  await step('이 해 기억해 두기 keeps 1967, and the first page opens on it and says so', async () => {
    await page.locator('#keep').scrollIntoViewIfNeeded(); await page.locator('#keep').click(); await sleep(250); const said = await text('#keep'); await el('#next .keep', 'under-y1967-keep.jpg');
    await open('/'); const mine = await text('#mine'), field = await text('#yi text.n9'), hidden = await page.evaluate(() => document.getElementById('mine').hidden); await el('#back', 'under-home-back-kept.jpg'); await shoot(page, path.join(OUT, dev, 'under-home-kept.jpg'));
    return { pass: /기억해 두었어요/.test(said) && !hidden && /1967년/.test(mine) && /1967년 나이테 열기/.test(mine) && field === '1967', got: { said, mine, field } };
  });
  // the first page, under the first screen: the kept ring in place of the example ring, and the names born today with the days either side
  await step('first page: the kept ring (1967) stands under the first screen with its pick and its card', async () => {
    await page.waitForFunction(() => /1967년생이라면/.test(document.getElementById('nwh').textContent), null, { timeout: 8000 });
    const folded = await page.evaluate(() => !document.getElementById('nowf').open && !document.getElementById('todayf').open); await page.locator('#nowf > summary').scrollIntoViewIfNeeded(); await shoot(page, path.join(OUT, dev, 'home-folds.jpg')); await page.locator('#nowf > summary').click(); await sleep(250);      // the block stands folded at the end of the page: a press opens it
    await page.locator('#npick .cardf').scrollIntoViewIfNeeded(); const name = await text('#npick .nm'); await cardReady('#npick .cardf', name); await sleep(350);
    await el('#now', 'home-now-kept.jpg'); const c = await cardOf('#npick .cardf'), line = await text('#nwl'), to = await page.locator('#nwo').getAttribute('href');
    const a = name; if (!(await page.locator('#npk').isHidden())) { await page.locator('#npk').click(); await sleep(300); }
    const b = await text('#npick .nm');
    return { pass: folded && c.ready === name && /기억해 둔 1967년/.test(line) && /y\/1967\/$/.test(to) && (a !== b || await page.locator('#npk').isHidden()), got: { name, b, line, to, c } };
  });
  await step('first page: the names born today, then the next day and back', async () => {
    await page.locator('#todayf > summary').scrollIntoViewIfNeeded(); await page.locator('#todayf > summary').click(); await sleep(250);
    await el('#today', 'home-today.jpg'); const h0 = await text('#tdh'), n0 = await page.locator('#tdr li').count();
    await page.locator('#tdb [data-step="1"]').click(); await page.waitForFunction((h) => document.getElementById('tdh').textContent.replace(/\s+/g, ' ').trim() !== h, h0, { timeout: 8000 }); await sleep(200);
    const h1 = await text('#tdh'), n1 = await page.locator('#tdr li').count(), more = await text('#tdm'); await el('#today', 'home-today-next.jpg');
    const links = await page.evaluate(() => { const li = document.querySelector('#tdr li'); return li ? { name: li.querySelector('.nm').getAttribute('href'), ring: li.querySelector('.mt > span:last-child a').getAttribute('href'), gr: [...li.querySelectorAll('.gr a')].map((a) => a.getAttribute('href')) } : null; });
    await page.locator('#tdb [data-step="0"]').click(); await sleep(200); const h2 = await text('#tdh');
    return { pass: /^오늘/.test(h0) && !/^오늘/.test(h1) && h2 === h0 && (!links || (/^(\.\/)?n\//.test(links.name) && /^(\.\/)?y\/\d{4}\/$/.test(links.ring) && links.gr.some((h) => /\/ko-kr\/c\//.test(h)) && links.gr.some((h) => /\/ko-kr\/e\//.test(h)))), got: { h0, n0, h1, n1, more, links } };
  });
  await step('상태: the days file held back says it is slow, and refused it says so with 다시 불러오기', async () => {
    const p2 = await ctx.newPage(); let n = 0;
    await p2.route('**/js/days.js*', async (r) => { n++; if (n === 1) { await sleep(3600); await r.abort(); } else await r.continue(); });
    await p2.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await p2.locator('#todayf > summary').scrollIntoViewIfNeeded(); await p2.locator('#todayf > summary').click(); await p2.locator('#tdb').scrollIntoViewIfNeeded(); await p2.locator('#tdb [data-step="1"]').click();
    const seen = []; const t0 = Date.now(); while (Date.now() - t0 < 9000) { const st = await p2.evaluate(() => { const b = document.getElementById('tds'); return `${b.dataset.state || ''}|${b.hidden ? '' : b.textContent.trim()}`; }); if (seen[seen.length - 1] !== st) { seen.push(st); if (/^(slow|fail)/.test(st)) fs.writeFileSync(path.join(OUT, dev, `state-days-${st.slice(0, 4)}.jpg`), await p2.locator('#today').screenshot({ type: 'jpeg', quality: 80 })); } if (/^fail/.test(st)) break; await sleep(150); }
    await p2.locator('#tds button.again').click(); await p2.waitForFunction(() => document.getElementById('tds').dataset.state === 'done', null, { timeout: 8000 }); const h = ((await p2.locator('#tdh').textContent()) || '').trim(); await p2.close();
    return { pass: seen.some((x) => /^wait\|그날 태어난 이름을 불러오는 중/.test(x)) && seen.some((x) => /^slow\|/.test(x)) && seen.some((x) => /^fail\|.*불러오지 못했어요.*다시 불러오기/.test(x)) && !/^오늘/.test(h), got: { seen, h } };
  });
  await step('상태: 이름 찾기 whose names come slowly says so, and refused says so with 다시 불러오기', async () => {
    const p2 = await ctx.newPage(); let n = 0;
    await p2.route('**/find/names.js*', async (r) => { n++; if (n === 1) { await sleep(3600); await r.abort(); } else await r.continue(); });
    await p2.goto(BASE + '/find/', { waitUntil: 'load', timeout: 30000 }); await p2.locator('#fi').click(); await p2.locator('#fi').pressSequentially('스타', { delay: 60 });
    const seen = []; const t0 = Date.now(); while (Date.now() - t0 < 9000) { const st = await p2.evaluate(() => { const b = document.getElementById('fl'); return `${b.dataset.state || ''}|${b.hidden ? '' : b.textContent.trim()}`; }); if (seen[seen.length - 1] !== st) { seen.push(st); if (/^(slow|fail)/.test(st)) fs.writeFileSync(path.join(OUT, dev, `state-find-${st.slice(0, 4)}.jpg`), await p2.screenshot({ type: 'jpeg', quality: 70 })); } if (/^fail/.test(st)) break; await sleep(150); }
    await p2.locator('#fl button.again').click(); await p2.waitForSelector('#fr li a.nm', { timeout: 8000 }); const found = await p2.locator('#fr li').count();
    await p2.locator('#fi').fill('zzzzqqq'); await sleep(400); const none = ((await p2.locator('#fs').textContent()) || '').trim(); fs.writeFileSync(path.join(OUT, dev, 'state-find-none.jpg'), await p2.screenshot({ type: 'jpeg', quality: 70 })); await p2.close();
    return { pass: seen.some((x) => /^wait\|이름을 불러오는 중/.test(x)) && seen.some((x) => /^slow\|/.test(x)) && seen.some((x) => /^fail\|.*불러오지 못했어요.*다시 불러오기/.test(x)) && found > 0 && /없어요/.test(none), got: { seen, found, none } };
  });
  if (empty.length) await step(`${empty[0]}, a ring with no name: says so and offers the nearest rings that hold names`, async () => { await open(`/y/${empty[0]}/`); await el('#next', `under-y${empty[0]}-empty.jpg`); const t = await text('#next'); return { pass: /이름이 없어요/.test(t) && /가까운/.test(t) && !(await page.locator('#pick').count()), got: t.slice(0, 160) }; });
  if (dev === 'iphone') { await videoNext(dev, d, browser, step); await videoTree(dev, d, browser, step); }      // the pictures the demo video is made of
  // a week in which names came and went
  const weekFile = path.resolve('out/site-week.json');
  if (!LIVE && fs.existsSync(path.join(DIST, '_week/index.html')) && fs.existsSync(weekFile)) {      // the made-up week is never on the public site
    const W = JSON.parse(fs.readFileSync(weekFile, 'utf8')), nw = {}, lf = {}; for (const x of W.names) if (x.new) nw[x.y] = (nw[x.y] || 0) + 1; for (const x of W.left) lf[x.y] = (lf[x.y] || 0) + 1;
    const both = Object.keys(nw).filter((y) => lf[y] && +y >= 1950).sort((a, b) => (nw[a] + lf[a]) - (nw[b] + lf[b]))[0], quiet = Object.keys(Object.fromEntries(W.names.map((x) => [x.y, 1]))).find((y) => +y >= 1950 && !nw[y] && !lf[y]);
    if (both) await step(`a changed week, ${both}: the ring names its ${nw[both]} new and ${lf[both]} left`, async () => { await open(`/_week/y/${both}/`); await el('#next', `under-week-y${both}.jpg`); const t = await text('#next'); return { pass: new RegExp(`새로 선 이름 ${nw[both]}개, 빠진 이름 ${lf[both]}개`).test(t) && (await page.locator('#next h3').count()) === 2, got: t.slice(t.indexOf('이 나이테의 이번 주'), t.indexOf('이 나이테의 이번 주') + 200) }; });
    if (quiet) await step(`a changed week, ${quiet}: a ring where nothing changed says so`, async () => { await open(`/_week/y/${quiet}/`); await el('#next', `under-week-y${quiet}-same.jpg`); const t = await text('#next'); return { pass: /달라진 이름이 없어요/.test(t), got: t.slice(t.indexOf('이 나이테의 이번 주'), t.indexOf('이 나이테의 이번 주') + 160) }; });
    if (both) await step('a changed week: the first page counts the week and tells the kept ring what changed on it', async () => {
      await open(`/_week/y/${both}/`); await page.locator('#keep').click(); await sleep(200); await open('/_week/'); await el('#back', 'under-week-home-back.jpg'); const t = await text('#back');
      return { pass: new RegExp(`새로 선 이름은 ${W.since.new}개, 빠진 이름은 ${W.since.left}개`).test(t.replace(/,(\d)/g, '$1')) && new RegExp(`새로 선 이름 ${nw[both]}개, 빠진 이름 ${lf[both]}개`).test(t), got: t.slice(0, 330) };
    });
  }
  log.failed = log.failed.filter((f) => !/^\/_week\/.*\.png /.test(f));      // the made-up week is built without its pictures
  out.push({ name: 'the pages above ran without a script error or a failed request', pass: !log.errors.length && !log.failed.length, ...(log.errors.length || log.failed.length ? { got: [...log.errors, ...log.failed].slice(0, 8) } : {}) }); save();
  await ctx.close();
}

// ---------- 우리 나이테: the tree that opens the first page. Each step starts from the state the one before left, in one context with empty storage.
// pictures for the demo video (scripts/dev/video.mjs --shots): the things to do under 1998 as a visitor changes them, at three device pixels to a point
async function videoNext(dev, d, browser, step) {
  await step('for the demo video: the block under 1998 as it is first shown, after two picks and as 1986 is typed', async () => {
    const c3 = await browser.newContext({ ...d.ctx, deviceScaleFactor: 3 }), p3 = await c3.newPage();
    try {
      await p3.goto(BASE + '/y/1998/', { waitUntil: 'load', timeout: 30000 }); await ready(p3);
      const next = p3.locator('#next'), dir = path.join(OUT, dev); fs.mkdirSync(dir, { recursive: true }); await next.scrollIntoViewIfNeeded(); await sleep(400);
      const tx = async (sel) => ((await p3.locator(sel).first().textContent()) || '').replace(/\s+/g, ' ').trim();
      const box = async (sel) => { const a = await next.boundingBox(), b = await p3.locator(sel).first().boundingBox(); return { x: b.x - a.x, y: b.y - a.y, w: b.width, h: b.height }; };
      const v = { scale: 3, h: [], names: [], typed: ['1', '19', '198', '1986'] };
      const snap = async () => { fs.writeFileSync(path.join(dir, `vid-next-${v.h.length}.png`), await next.screenshot({ type: 'png' })); v.h.push((await next.boundingBox()).height); };
      await snap(); v.names.push(await tx('#pick .nm')); v.pk = await box('#pk'); v.w = (await next.boundingBox()).width;
      await p3.locator('#pk').click(); await sleep(450); await snap(); v.names.push(await tx('#pick .nm')); v.pk1 = await box('#pk');
      await p3.locator('#pk').click(); await sleep(450); await snap(); v.names.push(await tx('#pick .nm')); v.ci = await box('#ci');
      const f = p3.locator('#ci');
      for (const part of v.typed) { await f.fill(''); await f.pressSequentially(part, { delay: 40 }); await sleep(350); await snap(); }
      v.co = await tx('#co'); fs.writeFileSync(path.join(dir, 'vid.json'), JSON.stringify(v));
      return { pass: v.names[0] !== v.names[1] && v.names[1] !== v.names[2] && /1986년생이 12해 먼저/.test(v.co) && v.h.length === 7, got: { names: v.names, h: v.h } };
    } finally { await c3.close(); }
  });
}
// Pictures for the demo video (scripts/dev/video.mjs --shots), iPhone size at three device pixels to a point: 우리 나이테 as a visitor puts four people on the tree,
// answers the day's question, sends the link, and as the link opens on another phone. The canvas is not pictured: the video draws it with the page's own drawing code
// (src/core/we-draw.js). The page's day is moved to VID_DAY, in Seoul's time, so that the day's question is the one of the day the video is dated.
const VID_FAMILY = [['나', 1998], ['엄마', 1974], ['아빠', 1966], ['할머니', 1938]], VID_DAY = '2026-12-29T12:00:00+09:00';
async function videoTree(dev, d, browser, step) {
  await step('for the demo video: 나 puts a ring on and sends the tree with 엄마\'s place kept empty; on another phone 엄마 puts her year in and the two rings are joined; the tree comes back, two more people are put on, the day\'s question is answered', async () => {
    const off = Date.parse(VID_DAY) - Date.now(), dir = path.join(OUT, dev); fs.mkdirSync(dir, { recursive: true });
    const mk = async () => { const c = await browser.newContext({ ...d.ctx, deviceScaleFactor: 3, timezoneId: 'Asia/Seoul' }); await c.addInitScript((o) => { const D0 = Date; self.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + o); } static now() { return D0.now() + o; } }; }, off); return c; };
    const enc = (list) => list.map(([who, y]) => `${encodeURIComponent(who)}.${y}`).join('-');
    const v = { scale: 3, day: VID_DAY.slice(0, 10), family: VID_FAMILY, top: {}, sheet: {}, form: [], box: {} };
    // what one phone can be asked for
    const on = (p) => {
      const open = async (url) => { await p.goto(url, { waitUntil: 'load', timeout: 30000 }); await p.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); await p.evaluate(() => document.fonts.ready.then(() => true)); };
      const state = () => p.evaluate(() => self.DG_WE.state());
      const text = async (sel) => ((await p.locator(sel).first().textContent()) || '').replace(/\s+/g, ' ').trim();
      const rect = (sel) => p.evaluate((q) => { const a = document.querySelector('#we .we-sheet').getBoundingClientRect(), e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { x: +(b.left - a.left).toFixed(1), y: +(b.top - a.top).toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; }, sel);
      const hOf = (sel) => p.evaluate((q) => +document.querySelector(q).getBoundingClientRect().height.toFixed(2), sel);
      const top = async (key) => { fs.writeFileSync(path.join(dir, `vid-we-top-${key}.png`), await p.locator('#we .we-top').screenshot({ type: 'png' })); v.top[key] = await hOf('#we .we-top'); };
      // a state the page rests in: its words above the tree, and everything under the tree
      const keep = async (key) => {
        await p.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); scrollTo(0, 0); }); await sleep(1000); await top(key);
        fs.writeFileSync(path.join(dir, `vid-we-sheet-${key}.png`), await p.locator('#we .we-sheet').screenshot({ type: 'png' })); v.sheet[key] = { h: await hOf('#we .we-sheet'), form: await rect('#wef') };
      };
      // the form alone, as something is typed into it
      const form = async (at, what) => { await sleep(260); const name = `vid-we-form-${v.form.length}.png`; fs.writeFileSync(path.join(dir, name), await p.locator('#wef').screenshot({ type: 'png' })); v.form.push({ at, what, file: name, h: await hOf('#wef'), ask: (await p.locator('#weq').textContent() || '').trim() }); };
      const tap = async (sel) => { const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded(); await e.tap(); };
      const digits = async (at, y, pre = '') => { await tap('#wey'); const ds = String(y); for (let i = 0; i < 4; i++) { await p.keyboard.type(ds[i], { delay: 30 }); if (i < 3) await form(at, pre + ds.slice(0, i + 1)); } };
      const year = async (at, y, pre = '', mid = null) => { await digits(at, y, pre); if (mid) { await sleep(330); await top(mid); await sleep(2700); } else await sleep(3000); };      // mid: the lines above the tree while the light is on its way
      // 보내기: a phone opens its share sheet, which no picture can show; here the link is taken as copied, and the page says so
      const copies = () => p.evaluate(() => { for (const [k, val] of [['share', undefined], ['clipboard', { writeText: () => Promise.resolve() }]]) { try { Object.defineProperty(navigator, k, { value: val, configurable: true }); } catch { /* left as it is */ } } });
      return { open, state, text, rect, hOf, top, keep, form, tap, digits, year, copies };
    };
    const c3 = await mk(), p = await c3.newPage(), A = on(p), c4 = await mk(), p4 = await c4.newPage(), B = on(p4);
    try {
      // the first screen as it is before anything happens: a tree emptied on purpose shows the same page and plays no example
      await p.addInitScript(() => { try { if (!sessionStorage.getItem('vid0')) { sessionStorage.setItem('vid0', '1'); localStorage.setItem('dg-we', '0'); } } catch { /* no storage */ } });
      await A.open(BASE + '/'); await sleep(600); await A.keep('first'); v.cv = await p.evaluate(() => { const a = document.querySelector('#we').getBoundingClientRect(), b = document.querySelector('#we canvas').getBoundingClientRect(); return { y: +(b.top - a.top).toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) }; });
      // a first visit: the example family comes on
      await p.evaluate(() => localStorage.removeItem('dg-we')); await A.open(BASE + '/');
      await p.waitForFunction(() => self.DG_WE.state().mode === 'ex' && self.DG_WE.state().people.length === 5, null, { timeout: 9000 }); await sleep(2600); v.example = (await A.state()).people; await A.keep('ex');
      // 나 puts a ring on, then sends the tree with 엄마's place kept empty
      await A.year('ex', VID_FAMILY[0][1]); await A.keep('p1'); v.box.wey = await A.rect('#wey'); v.box.pass = await A.rect('#we [data-act="pass"]'); v.box.mine = await A.rect('#wmi'); v.passLabel = await A.text('#we [data-act="pass"]');
      await A.copies(); await A.tap('#we [data-act="pass"]'); await sleep(400); v.passTold = await p.evaluate(() => { const e = document.querySelector('#wgm'); return e.hidden ? '' : e.textContent; }); await A.keep('pass'); v.box.passTold = await A.rect('#wgm');
      // the other phone: the tree with the place empty; 엄마's year goes in, digit by digit; the light is on its way; the two rings are joined
      await B.open(BASE + '/#we=' + enc([VID_FAMILY[0]]) + '&to=' + encodeURIComponent(VID_FAMILY[1][0])); await sleep(700); await B.keep('seat');
      v.seat = { state: await B.state(), head: await B.text('#weh'), line: await B.text('#wes'), ask: await B.text('#weq'), banner: await B.text('#webt') }; v.boxB = { wey: await B.rect('#wey') };
      await B.digits('seat', VID_FAMILY[1][1]); await sleep(330); await B.top('joining'); v.joining = { head: await B.text('#weh'), line: await B.text('#wes') };
      await p4.waitForFunction(() => self.DG_WE.state().lights === 0, null, { timeout: 6000 }); await sleep(1500); await B.keep('joined');
      v.joined = { state: await B.state(), head: await B.text('#weh'), line: await B.text('#wes'), kept: await p4.evaluate(() => decodeURIComponent(localStorage.getItem('dg-we') || '')), rows: await p4.evaluate(() => [...document.querySelectorAll('#wel li')].map((x) => x.textContent.replace(/\s+/g, ' ').trim())), share: await B.text('#we [data-act="share"]') };
      v.boxB.back = await B.rect('#we [data-act="back"]'); v.boxB.list = await B.rect('#wel'); v.boxB.finds = await B.rect('#wed'); v.joined.back = await B.text('#we [data-act="back"]');
      await B.copies(); await B.tap('#we [data-act="back"]'); await sleep(400); v.backTold = await p4.evaluate(() => { const e = document.querySelector('#wgm'); return e.hidden ? '' : e.textContent; }); await B.keep('back'); v.boxB.told = await B.rect('#wgm');
      // the tree comes back to the first phone: 엄마's ring is put on it
      await p.goto('about:blank'); await A.open(BASE + '/#we=' + enc(VID_FAMILY.slice(0, 2))); v.grown = await A.text('#wer');
      await p.waitForFunction(() => self.DG_WE.state().people.length === 2 && self.DG_WE.state().lights === 0, null, { timeout: 9000 }); await sleep(1200); await A.keep('p2'); v.returned = { head: await A.text('#weh'), line: await A.text('#wes'), kept: await p.evaluate(() => decodeURIComponent(localStorage.getItem('dg-we') || '')) };
      // 아빠 by the role the page offers; 할머니 by a role typed in
      await A.year('p2', VID_FAMILY[2][1], '', 'p3j'); await A.keep('p3'); v.box.other = await A.rect('#wef [data-other]'); v.box.wey2 = await A.rect('#wey');
      await A.tap('#wef [data-other]'); await A.form('p3', 'role:'); v.box.wen = await A.rect('#wen');
      { const who = VID_FAMILY[3][0]; for (let i = 0; i < who.length; i++) { await p.keyboard.insertText(who[i]); await A.form('p3', 'role:' + who.slice(0, i + 1)); } }
      v.box.weyRole = await A.rect('#wey'); await A.year('p3', VID_FAMILY[3][1], 'role:' + VID_FAMILY[3][0] + ' ', 'p4j'); await A.keep('p4');
      v.people = (await A.state()).people; v.finds = await p.evaluate(() => [...document.querySelectorAll('#wed li')].map((x) => x.textContent)); v.week = await p.evaluate(() => { const e = document.querySelector('#wew'); return e.hidden ? '' : e.textContent; });
      v.rows = await p.evaluate(() => [...document.querySelectorAll('#wel li')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
      v.box.wq = await A.rect('#wq'); v.box.finds = await A.rect('#wed'); v.box.list = await A.rect('#wel'); v.box.acts = await A.rect('#wek'); v.box.share = await A.rect('#we [data-act="share"]'); v.box.open = await A.rect('#wel li a.cap');
      // the day's question, answered right
      v.quiz = (await A.state()).quiz; v.box.pick = await A.rect(`#wqo [data-y="${v.quiz.y}"]`);
      await A.tap(`#wqo [data-y="${v.quiz.y}"]`); await sleep(1800); await A.keep('q'); v.answer = await p.evaluate(() => ({ res: document.querySelector('#wqr').textContent, next: document.querySelector('#wqs').textContent }));
      v.boxQ = { finds: await A.rect('#wed'), list: await A.rect('#wel'), acts: await A.rect('#wek'), share: await A.rect('#we [data-act="share"]'), open: await A.rect('#wel li a.cap'), wq: await A.rect('#wq') };
      await p.evaluate(() => scrollTo(0, 0)); await sleep(300); fs.writeFileSync(path.join(dir, 'vid-we-canvas-q.jpg'), await p.locator('#we canvas').first().screenshot({ type: 'jpeg', quality: 86 }));      // to hold the video's own drawing of the tree against
      await p4.evaluate(() => scrollTo(0, 0)); await sleep(200); fs.writeFileSync(path.join(dir, 'vid-we-canvas-joined.jpg'), await p4.locator('#we canvas').first().screenshot({ type: 'jpeg', quality: 86 }));
      fs.writeFileSync(path.join(dir, 'vid-we.json'), JSON.stringify(v));
      const want = JSON.stringify(VID_FAMILY.map(([who, y]) => ({ who, y })));
      return { pass: JSON.stringify(v.people) === want && v.example.length === 5 && /복사했어요/.test(v.passTold) && v.seat.state.mode === 'got' && v.seat.state.seat === VID_FAMILY[1][0] && v.seat.head === '엄마 자리가 비어 있어요' && v.joined.head === '엄마와 나, 스물네 해' && v.joined.line === '엄마가 만 스물네 살이 되던 해에 내가 태어났어요.' && v.joined.kept === '나.1998-엄마.1974' && /복사했어요/.test(v.backTold) && /돌아온 나무예요\. 엄마의 나이테가 새로 켜졌어요\./.test(v.grown) && v.returned.kept === '나.1998-엄마.1974' && v.finds.some((x) => /환갑/.test(x)) && v.finds.some((x) => /예순 해 차이/.test(x)) && /^맞았어요/.test(v.answer.res) && v.form.length === 16,
        got: { people: v.people, passLabel: v.passLabel, passTold: v.passTold, seat: v.seat, joining: v.joining, joined: v.joined, backTold: v.backTold, grown: v.grown, returned: v.returned, finds: v.finds, rows: v.rows, quiz: v.quiz, answer: v.answer, forms: v.form.map((f) => `${f.at} ${f.what} ${f.h} ${f.ask}`), tops: v.top, sheets: Object.fromEntries(Object.entries(v.sheet).map(([k, x]) => [k, x.h])), cv: v.cv } };
    } finally { await c3.close(); await c4.close(); }
  });
}

async function tree(dev, d, browser) {
  const out = report.checks[dev] = report.checks[dev] || [];
  const step = async (name, fn) => { try { const r = await fn(); out.push({ name, pass: !!(r === true || r?.pass), ...(r && r !== true && 'got' in r ? { got: r.got } : {}) }); } catch (e) { out.push({ name, pass: false, error: String(e.message || e).split('\n')[0].slice(0, 200) }); } save(); };
  const ctx = await browser.newContext(d.ctx), page = await ctx.newPage(), log = { errors: [], failed: [] }; watch(page, log);
  const pic = (file) => shoot(page, path.join(OUT, dev, file));
  const state = () => page.evaluate(() => (self.DG_WE ? self.DG_WE.state() : null));
  const text = async (sel) => ((await page.locator(sel).first().textContent()) || '').replace(/\s+/g, ' ').trim();
  // how much of the canvas each colour holds, on a coarse grid: night and wood, blue, red, yellow, bone
  const tones = () => page.evaluate(() => {
    const c = document.querySelector('#we canvas'), g = c.getContext('2d'), W = c.width, H = c.height, P = [[11, 10, 9], [31, 63, 203], [240, 67, 30], [251, 190, 18], [242, 238, 228]], n = [0, 0, 0, 0, 0]; let all = 0;
    for (let y = 4; y < H; y += Math.max(4, Math.round(H / 90))) { const row = g.getImageData(0, y, W, 1).data; for (let x = 4; x < W; x += Math.max(4, Math.round(W / 70))) { const i = x * 4; let best = 0, bd = 1e9; P.forEach((p, k) => { const dd = (row[i] - p[0]) ** 2 + (row[i + 1] - p[1]) ** 2 + (row[i + 2] - p[2]) ** 2; if (dd < bd) { bd = dd; best = k; } }); n[best]++; all++; } }
    return { night: +(n[0] / all).toFixed(3), blue: +(n[1] / all).toFixed(3), red: +(n[2] / all).toFixed(3), yellow: +(n[3] / all).toFixed(3), bone: +(n[4] / all).toFixed(3), size: [W, H] };
  });
  const typeYear = async (y) => { const f = page.locator('#wey'); await f.scrollIntoViewIfNeeded(); if (d.mobile) await f.tap(); else await f.click(); await page.keyboard.type(String(y), { delay: 70 }); };
  let treeTop0 = null;
  await step('우리 나이테: the first page opens on the tree in its five colours, with the question and the year field in the first screen', async () => {
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && document.querySelector('#we').classList.contains('on'), null, { timeout: 8000 });
    const t = await tones(); await pic('we-0-first.jpg');
    const got = await page.evaluate(() => { const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; }; return { head: document.querySelector('#weh').textContent, canvas: r('#we canvas'), field: r('#wey'), fold: innerHeight, wide: innerWidth >= 1000, askOnTop: document.querySelector('#wef').parentNode.id === 'wea', pitch: document.querySelector('#wepi').textContent, sideways: document.documentElement.scrollWidth > innerWidth }; }); treeTop0 = got.canvas[0];
    return { pass: got.head === '몇 년생이세요?' && t.blue > 0.08 && t.red > 0.08 && t.yellow > 0.08 && t.bone > 0.08 && !got.sideways && got.canvas[0] < got.fold * 0.5 && got.askOnTop && got.field[1] <= got.fold && (got.wide || got.field[1] <= got.canvas[0] + 2) && /엄마 자리를 비워 보내면/.test(got.pitch), got: { ...got, fieldInFirstScreen: got.field[1] <= got.fold, tones: t } };      // on every screen the year field stands in the first screen, right under the question; on a phone the tree comes after it
  });
  await step('우리 나이테: left alone, the example family comes on ring by ring, the lights go off, and nothing is kept', async () => {
    await page.waitForFunction(() => self.DG_WE.state().mode === 'ex' && self.DG_WE.state().people.length === 5, null, { timeout: 9000 }); await sleep(450); await pic('we-1-example-coming.jpg'); await sleep(2600);
    await page.evaluate(() => document.fonts.ready.then(() => true)); const t = await tones(), s = await state(); await pic('we-1-example.jpg');
    const got = await page.evaluate(() => ({ head: document.querySelector('#weh').textContent, line: document.querySelector('#wes').textContent, box: !document.querySelector('#web').hidden, field: (() => { const b = document.querySelector('#wey').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), innerHeight]; })(), rows: document.querySelectorAll('#wel li').length, finds: [...document.querySelectorAll('#wed li')].map((x) => x.textContent), kept: [localStorage.getItem('dg-we'), localStorage.getItem('dg-year')], inked: self.DG_WE.state().inked }));
    return { pass: s.mode === 'ex' && got.head === '몇 년생이세요?' && /보기로 다섯 식구/.test(got.line) && !got.box && got.rows === 5 && got.finds.length >= 2 && got.kept[0] === null && got.kept[1] === null && got.inked && t.night > 0.3 && t.blue > 0.02 && t.red > 0.02, got: { ...got, tones: t } };
  });
  await step('우리 나이테: the whole block with the example, as a picture', async () => { const loc = page.locator('#we'); let buf; for (const q of [80, 62, 46]) { buf = await loc.screenshot({ type: 'jpeg', quality: q }); if (buf.length <= 700e3) break; } fs.writeFileSync(path.join(OUT, dev, 'we-1-example-block.jpg'), buf); return true; });
  await step('우리 나이테: typing 1984 clears the example; the tree shows its colours once more, the lights go off and one blue ring stays lit', async () => {
    await typeYear(1984); await sleep(260); const mid = await tones(); await pic('we-2-1984-going.jpg'); await sleep(2600); const t = await tones(), s = await state(); await page.evaluate(() => scrollTo(0, 0)); await sleep(150); await pic('we-2-1984.jpg');
    const got = await page.evaluate(() => ({ treeTop: Math.round(document.querySelector('#we canvas').getBoundingClientRect().top), formUnderTree: document.querySelector('#wef').parentNode.id === 'wefs', head: document.querySelector('#weh').textContent, ask: document.querySelector('#weq').textContent, field: document.querySelector('#wey').value, focused: document.activeElement && document.activeElement.id, kept: [localStorage.getItem('dg-we'), localStorage.getItem('dg-year')], hash: decodeURIComponent(location.hash), row: document.querySelector('#wel li') && document.querySelector('#wel li').textContent.replace(/\s+/g, ' ').slice(0, 90), now: document.querySelector('#nwh') ? document.querySelector('#nwh').textContent : null }));
    got.treeTop0 = treeTop0;      // the tree stands where it stood before the ring was lit: the field under the question gave its place to the line about the ring
    return { pass: Math.abs(got.treeTop - treeTop0) <= 1 && got.formUnderTree && JSON.stringify(s.people) === JSON.stringify([{ who: '나', y: 1984 }]) && s.mode === '' && got.head === '1984년, 푸른 쥐의 해' && got.ask === '엄마는 몇 년생이에요?' && got.field === '' && got.kept[1] === '1984' && got.hash === '#we=나.1984' && t.night > 0.6 && t.blue > 0.03 && t.red < 0.02 && t.yellow < 0.02 && /1984년생이라면/.test(got.now || ''), got: { ...got, tonesGoing: mid, tones: t } };
  });
  await step('우리 나이테: with one ring lit the page says where that year stands among the people AI recommends, draws both rows of years under the tree (after the question for the next person) with a line at 1984, and the card to send follows', async () => {
    const got = await page.evaluate(() => { const r = (q) => { const e = document.querySelector(q); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top + scrollY), Math.round(b.bottom + scrollY)]; }, t = (q) => ((document.querySelector(q) || {}).textContent || '').replace(/\s+/g, ' ').trim(), num = (x) => +((x.match(/[\d,]+/) || ['0'])[0].replace(/,/g, ''));
      const svg = document.querySelector('#wmc'), field = document.querySelector('#facts .field svg'), me = document.getElementById('fme');
      return { sub: t('#wes'), head: t('#wmh'), key: t('#wmk'), line: t('#wml'), paths: svg ? svg.querySelectorAll('path').length : 0, alt: svg ? svg.getAttribute('aria-label') : '', tree: r('#we canvas'), mine: r('#wmi'), send: r('#wgo'), form: r('#wef'), src: !!document.querySelector('#wmi a[href*="genrank.com"]'), table: !!document.querySelector('#wmi a[href$="found/#older"]'),
        marks: field ? field.querySelectorAll('.me').length : -1, fme: me && !me.hidden ? me.textContent : null, rowLinks: [...document.querySelectorAll('#wel li .mt a.x')].map((a) => a.getAttribute('href')), sideways: document.documentElement.scrollWidth > innerWidth, nums: ['#wmp', '#wmpb', '#wmpa', '#wmt', '#wmtb', '#wmta'].map((q) => num(t(q))) }; });
    await page.evaluate(() => scrollTo(0, document.querySelector('#wmi').getBoundingClientRect().top + scrollY - 140)); await sleep(1100); await pic('we-2b-place.jpg'); await page.evaluate(() => scrollTo(0, 0)); await sleep(120);
    const [P, pb, pa, T, tb, ta] = got.nums;
    // on a phone the next step stands on the tree, bottom left, the size of a thumb: a press brings the card to send into view
    const pill = await page.evaluate(() => { const e = document.querySelector('#wnx'), c = document.querySelector('#we canvas').getBoundingClientRect(); if (!e) return null; const b = e.getBoundingClientRect(); return { shown: !e.hidden && getComputedStyle(e).display !== 'none', w: Math.round(b.width), h: Math.round(b.height), left: Math.round(b.left - c.left), below: Math.round(c.bottom - b.bottom), cw: Math.round(c.width), text: e.textContent.trim() }; });
    let jumped = null; if (pill && pill.shown) { const b = page.locator('#wnx'); if (d.mobile) await b.tap(); else await b.click(); await sleep(1100); jumped = await page.evaluate(() => { const r = document.querySelector('#wgo').getBoundingClientRect(); return { top: Math.round(r.top), vh: innerHeight }; }); await pic('we-2c-next-pressed.jpg'); await page.evaluate(() => scrollTo(0, 0)); await sleep(350); }
    got.pill = pill; got.jumped = jumped;
    const pillOk = !!pill && (d.mobile ? pill.shown && pill.h >= 44 && pill.h <= 64 && pill.w <= pill.cw * 0.55 && pill.below >= 6 && pill.below <= 48 && pill.left >= 8 && pill.text === '엄마에게 보내기' && !!jumped && jumped.top > -8 && jumped.top < jumped.vh * 0.6 : !pill.shown);
    return { pass: /^AI가 추천한 사람은 [\d,]+명 가운데 [\d,]+명, 사람이 아닌 이름은 [\d,]+개 가운데 [\d,]+개가 나보다 어려요\.$/.test(got.sub) && got.head === 'AI가 추천한 이름들 사이, 내 자리' && got.key === '나 1984' && P > 0 && pb > 0 && pa > 0 && pb + pa <= P && T > 0 && tb + ta <= T && got.paths >= 3 && /1984년에 선 금/.test(got.alt || '') && /^AI가 추천하는 사람은 가운데가 \d{4}년생이고, 사람이 아닌 이름은 가운데가 \d{4}년에 나왔어요\.$/.test(got.line) && !!got.mine && !!got.send && !!got.form && (!d.mobile || got.form[0] >= got.tree[1] - 2) && got.mine[0] >= got.form[1] - 2 && got.send[0] >= got.mine[1] - 2 && got.src && got.table && got.marks >= 1 && /흰 금이 내 자리예요/.test(got.fme || '') && got.rowLinks.length >= 1 && got.rowLinks.every((h) => /genrank\.com\/ko-kr\/(e|c)\//.test(h)) && pillOk && !got.sideways, got };
  });
  await step('우리 나이테: under my place the people are told field by field: the field where nobody is younger than 1984 and the field where the most are, each with its people on a line and a link to its ranks on GenRank', async () => {
    const got = await page.evaluate(() => { const box = document.querySelector('#wpf'); if (!box || box.hidden) return { shown: false }; const px = (e) => parseFloat(getComputedStyle(e).fontSize), rect = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), Math.round(b.height)]; };
      const strips = [...box.querySelectorAll('svg.we-ps')], chart = document.querySelector('#wmc').getBoundingClientRect(), all = box.querySelector('.we-pa a');
      return { shown: true, head: box.querySelector('b').textContent, lines: [...box.querySelectorAll('.we-pl')].map((p) => p.textContent.replace(/\s+/g, ' ').trim()), font: Math.min(...[...box.querySelectorAll('p,b,a,span')].map(px)), strips: strips.map(rect), chart: [Math.round(chart.left), Math.round(chart.width)], marks: strips.map((sv) => [...sv.querySelectorAll('path')].map((x) => (x.getAttribute('d').match(/M/g) || []).length)),
        links: [...box.querySelectorAll('.we-pl a.x')].map((a) => a.getAttribute('href')), note: ((box.querySelector('.we-pn') || {}).textContent || '').replace(/\s+/g, ' ').trim(), all: all ? all.getAttribute('href') : null, sideways: document.documentElement.scrollWidth > innerWidth }; });
    if (got.shown) { await page.evaluate(() => scrollTo(0, document.querySelector('#wmi').getBoundingClientRect().top + scrollY - 70)); await sleep(1100); await pic('we-2d-fields.jpg'); await page.evaluate(() => scrollTo(0, 0)); await sleep(120); }
    return { pass: !!got.shown && got.head === '분야로 나누면' && got.lines.length === 2 && /^.+ 분야 [\d,]+명 가운데 나보다 어린 사람은 0명이에요\.$/.test(got.lines[0]) && /^.+ 분야 [\d,]+명(은 모두 나보다 어려요|.* 가운데 [\d,]+명이 나보다 어려요)\.$/.test(got.lines[1]) && got.font >= 12 && got.strips.length === 2 && got.strips.every(([l, w, h]) => h >= 18 && Math.abs(l - got.chart[0]) <= 1 && Math.abs(w - got.chart[1]) <= 1) && got.marks[0][1] === 0 && got.marks[0][0] > 10 && got.marks[1][1] > 10 && got.links.length === 2 && got.links.every((h) => /^https:\/\/www\.genrank\.com\/ko-kr\/c\/[\w-]+$/.test(h)) && /^가장 어린 사람 · \d{4}년생 /.test(got.note) && /found\/#fields$/.test(got.all || '') && !got.sideways, got };
  });
  await step('우리 나이테: with one ring on, what the heading and the chart tell is not said again in the row or in a line about the week, and the faint example in the field is a year a mother might have', async () => {
    const got = await page.evaluate(() => { const rows = [...document.querySelectorAll('#wel li')], wk = document.querySelector('#wew'), y = document.querySelector('#wey'), st = self.DG_WE.state();
      return { people: st.people, rows: rows.length, age: rows.map((r) => ((r.querySelector('.age') || {}).textContent || '').trim()), row: rows[0] ? rows[0].textContent.replace(/\s+/g, ' ').trim() : '', week: wk && !wk.hidden ? wk.textContent : '', ghost: y.getAttribute('placeholder'), ask: document.querySelector('#weq').textContent, sub: document.querySelector('#wes').textContent.replace(/\s+/g, ' ').trim() }; });
    return { pass: got.rows === 1 && got.people.length === 1 && got.age[0] === '' && got.week === '' && /가운데 [\d,]+명, 사람이 아닌 이름은/.test(got.sub) && got.ghost === String(got.people[0].y - 28) && /엄마/.test(got.ask), got };
  });
  await step('우리 나이테: a birthday can be kept beside a ring (four digits, on this device only): the tree counts the days to it, tells the age it brings and offers a calendar file; an emptied box forgets it', async () => {
    const press = async (sel) => { const b = page.locator(sel); await b.scrollIntoViewIfNeeded(); await sleep(150); if (d.mobile) await b.tap(); else await b.click(); await sleep(400); };
    const hitJs = `(el) => { const r = el.getBoundingClientRect(), b = getComputedStyle(el, '::before'); return Math.round(r.height + (b.content !== 'none' ? Math.max(0, -parseFloat(b.top) || 0) + Math.max(0, -parseFloat(b.bottom) || 0) : 0)); }`;
    const before = await page.evaluate((hitSrc) => { const hit = eval(hitSrc), e = document.querySelector('#wbdb'); if (!e || e.closest('[hidden]')) return { btn: null }; return { btn: { text: e.textContent.trim(), h: hit(e) }, line: !document.querySelector('#wbdl').hidden, cal: !document.querySelector('#wbdc').hidden }; }, hitJs);
    if (!before.btn) return { pass: false, got: before };
    await press('#wbdb');
    const open = await page.evaluate(() => { const i = document.querySelector('#wbdr input'), b = i ? i.getBoundingClientRect() : null, how = document.querySelector('.we-bdh'); return { boxes: document.querySelectorAll('#wbdr input').length, h: b ? Math.round(b.height) : 0, w: b ? Math.round(b.width) : 0, font: i ? parseFloat(getComputedStyle(i).fontSize) : 0, focused: document.activeElement === i, label: i ? i.getAttribute('aria-label') : '', how: how ? how.textContent : '', howFont: how ? parseFloat(getComputedStyle(how).fontSize) : 0 }; });
    await page.locator('#wbdr input').first().fill(''); await page.locator('#wbdr input').first().pressSequentially('0314', { delay: 70 }); await sleep(600);
    const got = await page.evaluate((hitSrc) => { const hit = eval(hitSrc), t = (q) => ((document.querySelector(q) || {}).textContent || '').replace(/\s+/g, ' ').trim(), cal = document.querySelector('#wbdc'), row = document.querySelector('#wel li .bd');
      return { line: t('#wbdl'), row: row ? row.textContent.replace(/\s+/g, ' ').trim() : null, rowFont: row ? parseFloat(getComputedStyle(row).fontSize) : 0, kept: localStorage.getItem('dg-we-bd'), hash: decodeURIComponent(location.hash), cal: { shown: !cal.hidden, href: (cal.getAttribute('href') || '').slice(0, 34), name: cal.getAttribute('download'), h: hit(cal) }, box: document.querySelector('#wbdr input').value, sideways: document.documentElement.scrollWidth > innerWidth }; }, hitJs);
    await page.evaluate(() => scrollTo(0, document.querySelector('#wel').getBoundingClientRect().top + scrollY - 90)); await sleep(700); await pic('we-2e-birthday.jpg');
    // the box is emptied and closed again, so that the steps after this one find the tree as it was
    await page.locator('#wbdr input').first().fill(''); await sleep(450); await press('#wbdb'); await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); scrollTo(0, 0); }); await sleep(250);
    const after = await page.evaluate(() => ({ kept: localStorage.getItem('dg-we-bd'), row: !!document.querySelector('#wel li .bd'), open: !document.querySelector('#wbde').hidden, line: !document.querySelector('#wbdl').hidden }));
    return { pass: before.btn.text === '식구 생일 넣기' && before.btn.h >= 44 && !before.line && !before.cal && open.boxes === 1 && open.h >= 44 && open.font >= 16 && open.howFont >= 12 && open.label === '나 생일, 월과 일 네 자리' && /이 기기에만 두고/.test(open.how) && /^내 생일 3월 14일까지 \d+일 남았어요\. 그날 만 \S+ 살이 돼요\./.test(got.line) && /^생일 3월 14일 · \d+일 남았어요\./.test(got.row || '') && got.rowFont >= 12 && got.kept === '{"나.1984":"03-14"}' && got.hash === '#we=나.1984' && got.cal.shown && /^data:text\/calendar/.test(got.cal.href) && got.cal.name === 'donggap-birthdays.ics' && got.cal.h >= 44 && got.box === '0314' && !got.sideways && !after.kept && !after.row && !after.open && !after.line, got: { before, open, ...got, after } };
  });
  await step('우리 나이테: 짝 1988 by its chip, then 엄마 1960: the tree says 띠동갑 and counts the names between its ends', async () => {
    const chip = page.locator('#wef [data-who="짝"]'); await chip.scrollIntoViewIfNeeded(); if (d.mobile) await chip.tap(); else await chip.click(); await sleep(150); const ask = await text('#weq');
    await page.keyboard.type('1988', { delay: 70 }); await sleep(900); await typeYear(1960); await sleep(2600);
    const s = await state(), finds = await page.evaluate(() => [...document.querySelectorAll('#wed li')].map((x) => x.textContent)); await page.evaluate(() => scrollTo(0, 0)); await sleep(150); await pic('we-3-three.jpg');
    const loc = page.locator('#we .we-sheet'); await loc.scrollIntoViewIfNeeded(); await sleep(150); fs.writeFileSync(path.join(OUT, dev, 'we-3-three-sheet.jpg'), await loc.screenshot({ type: 'jpeg', quality: 80 }));
    return { pass: ask === '짝은 몇 년생이에요?' && JSON.stringify(s.people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1988 }, { who: '엄마', y: 1960 }]) && finds.some((x) => /띠동갑이에요\. 24해 차이, 같은 쥐띠/.test(x)) && finds.some((x) => /사이에는 나이테 27개/.test(x)), got: { ask, people: s.people, finds } };
  });
  await step('우리 나이테: a ring\'s row opens that ring, and Back returns to the tree as it stood', async () => {
    const a = page.locator('#wel a[href$="/y/1988/"]').first(); await a.scrollIntoViewIfNeeded(); await Promise.all([page.waitForURL(/\/y\/1988\/$/, { timeout: 8000 }), d.mobile ? a.tap() : a.click()]); await ready(page);
    await page.goBack({ waitUntil: 'load' }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().people.length === 3, null, { timeout: 8000 }); const s = await state();
    return { pass: s.mode === '' && s.people.length === 3, got: s };
  });
  await step('우리 나이테: the page opened again shows the kept tree at once, and 보내기 gives an address that carries it', async () => {
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); const s = await state(); await sleep(400); await pic('we-4-kept.jpg');
    await page.evaluate(() => { navigator.share = undefined; try { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); } catch { /* the address is then copied, and the line says so */ } });
    const b = page.locator('#we [data-act="share"]'); await b.scrollIntoViewIfNeeded(); if (d.mobile) await b.tap(); else await b.click(); await sleep(300); const told = await text('#wem');
    return { pass: s.people.length === 3 && s.mode === '' && (/#we=/.test(told) || /복사했어요/.test(told)), got: { people: s.people, told: told.slice(0, 160) } };
  });
  await step('우리 나이테: a link from someone else shows their tree, says so, and leaves one\'s own alone', async () => {
    await page.goto(BASE + '/#we=' + ['할머니.1941', '엄마.1966', '나.1990', '동생.1994', '조카.2021'].map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-'), { waitUntil: 'load', timeout: 30000 }); await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); await sleep(500); const s = await state(), got = await page.evaluate(() => ({ banner: document.querySelector('#webt').textContent, kept: localStorage.getItem('dg-we'), finds: [...document.querySelectorAll('#wed li')].map((x) => x.textContent) })); await pic('we-5-received.jpg');
    const loc = page.locator('#we'); let buf; for (const q of [80, 62, 46]) { buf = await loc.screenshot({ type: 'jpeg', quality: q }); if (buf.length <= 700e3) break; } fs.writeFileSync(path.join(OUT, dev, 'we-5-received-block.jpg'), buf);
    return { pass: s.mode === 'got' && s.people.length === 5 && /링크로 받은 나무예요\. 5명/.test(got.banner) && decodeURIComponent(got.kept || '') === '나.1984-짝.1988-엄마.1960' && got.finds.some((x) => /환갑/.test(x)), got };
  });
  await step('우리 나이테: eight people on one tree, as a picture', async () => {
    await page.evaluate(() => { localStorage.setItem('dg-we', ['할아버지.1938', '할머니.1941', '아빠.1963', '엄마.1966', '나.1990', '짝.1992', '동생.1994', '아이.2021'].map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-')); });
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); await sleep(500); await pic('we-6-eight.jpg'); const s = await state();
    return { pass: s.people.length === 8 && !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), got: s.people.length };
  });
  // ---------- 이어 심는 나무: a tree handed on by link with one place kept empty; whoever opens it puts their own ring there
  const enc = (list) => list.map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-');
  const openTree = async (hash) => { await page.goto('about:blank'); await page.goto(BASE + '/' + (hash || ''), { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); };      // a whole new load, as a tapped link gives
  const press = async (sel) => { const b = page.locator(sel).first(); await b.scrollIntoViewIfNeeded(); if (d.mobile) await b.tap(); else await b.click(); };
  // ---------- the card a link arrives as: the sender sees the picture, title and line a chat will show over the link, and sending is the one filled button
  await step('보내는 카드: with one ring on, the card that will arrive is drawn (the ring lit, the year, a kept place) with its title and line, and sending is the widest, filled button', async () => {
    await page.evaluate((v) => { localStorage.setItem('dg-we', v); localStorage.removeItem('dg-we-old'); }, enc(['나.1984'])); await openTree(''); await page.evaluate(() => document.fonts.ready.then(() => true)); await sleep(500);
    await page.locator('#wgo').scrollIntoViewIfNeeded(); await page.evaluate(() => { const b = document.querySelector('#wsh').getBoundingClientRect(); scrollBy(0, b.top - 16); }); await sleep(250); await pic('send-1-card.jpg');
    await page.locator('#wgo').screenshot({ type: 'jpeg', quality: 88, path: path.join(OUT, dev, 'send-1-card-block.jpg') });
    const m = await page.evaluate(() => {
      const q = (x) => document.querySelector(x), box = (x) => { const b = q(x).getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), left: Math.round(b.left) }; }, cv = q('#wsc'), c = cv.getContext('2d');
      const px = (x, y) => [...c.getImageData(x, y, 1, 1).data].slice(0, 3), lit = []; for (let x = 600; x < 1200; x += 3) { const [r, g, b] = px(x, 315); if (Math.max(r, g, b) - Math.min(r, g, b) > 90) lit.push(x); }      // the lit ring crosses the middle row in its colour
      const digits = []; for (let x = 56; x < 520; x += 4) { const [r, g, b] = px(x, 260); if (r > 200 && g > 200 && b > 180) digits.push(x); }      // the year, in bone, on the left
      const fs = (x) => parseFloat(getComputedStyle(q(x)).fontSize), go = q('#wgo [data-act="pass"]'), cs = getComputedStyle(go);
      return { head: q('#wsh').textContent, when: q('#wsw').textContent, whenShape: [...q('#wsw').querySelectorAll('*')].some((e) => getComputedStyle(e).display === 'block') ? 'a block inside\nthe line' : 'one run', title: q('#wst').textContent, desc: q('#wsd').textContent, host: q('#wsu').textContent, inset: Math.round(q('#wst').getBoundingClientRect().left - q('.we-card').getBoundingClientRect().left), card: box('.we-card'), canvas: box('#wsc'), send: box('#wgo [data-act="pass"]'), peek: box('#wgo [data-act="peek"]'), peekReach: (() => { const el = q('#wgo [data-act="peek"]'), b = getComputedStyle(el, '::before'); return Math.round(el.getBoundingClientRect().height + (b.content !== 'none' ? Math.max(0, -parseFloat(b.top) || 0) + Math.max(0, -parseFloat(b.bottom) || 0) : 0)); })(), sendFilled: cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent', litPixels: lit.length, yearPixels: digits.length, fonts: { head: fs('#wsh'), when: fs('#wsw'), title: fs('#wst'), desc: fs('#wsd'), host: fs('#wsu') }, sideways: document.documentElement.scrollWidth > innerWidth, wide: innerWidth };
    });
    return { pass: m.head === '엄마에게 이렇게 도착해요' && m.title === '엄마 자리가 비어 있어요' && /^1984년 나이테가 켜진 나무예요/.test(m.desc) && m.when.length > 8 && m.litPixels > 8 && m.yearPixels > 12 && Math.abs(m.canvas.w / m.canvas.h - 1200 / 630) < 0.03 && m.sendFilled && m.send.h >= 44 && m.peekReach >= 44 && m.inset >= 12 && !/\n/.test(m.whenShape) && m.send.w >= m.card.w - 2 && Math.min(...Object.values(m.fonts)) >= 12 && !m.sideways, got: m };
  });
  await step('보내는 카드: another chip changes whose place the card keeps; a role typed by hand that has a page of its own is named, any other is not', async () => {
    const tapChip = async (who) => { const b = page.locator(`#wef [data-who="${who}"]`); await b.scrollIntoViewIfNeeded(); if (d.mobile) await b.tap(); else await b.click(); await sleep(200); };
    await tapChip('아빠'); const a = { head: await text('#wsh'), title: await text('#wst'), btn: await text('#wgo [data-act="pass"]') };
    await tapChip('나'); await tapChip('엄마'); const b = { head: await text('#wsh'), title: await text('#wst') };
    return { pass: a.head === '아빠에게 이렇게 도착해요' && a.title === '아빠 자리가 비어 있어요' && a.btn === '아빠 자리를 비워 보내기' && b.title === '엄마 자리가 비어 있어요', got: { a, b } };
  });
  await step('링크가 도착하는 쪽: the short address a chat reads (to/1984/eomma/) has its own title, line and picture, and hands the visitor on to the tree with the place kept', async () => {
    const res = await page.request.get(BASE + '/to/1984/eomma/'), html = await res.text(), meta = (k) => (new RegExp(`<meta property="og:${k}" content="([^"]*)"`).exec(html) || [])[1] || '';
    const img = await page.request.get(new URL(meta('image'), BASE + '/to/1984/eomma/').href), tie = await page.request.get(BASE + '/tie/eomma/24/'), tieHtml = await tie.text(), tieImg = await page.request.get(new URL((/<meta property="og:image" content="([^"]*)"/.exec(tieHtml) || [])[1] || 'x', BASE + '/tie/eomma/24/').href);
    const c2 = await browser.newContext(d.ctx), p2 = await c2.newPage();
    try {
      await p2.goto(BASE + '/to/1984/eomma/', { waitUntil: 'load', timeout: 30000 }); await p2.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 9000 }); await sleep(400);
      const s = await p2.evaluate(() => self.DG_WE.state()), head = ((await p2.locator('#weh').textContent()) || '').trim(), at = await p2.evaluate(() => location.pathname + decodeURIComponent(location.hash)); await shoot(p2, path.join(OUT, dev, 'send-3-arrived.jpg'));
      await p2.goto(BASE + '/tie/eomma/24/#we=_na.1984-_eomma.1960', { waitUntil: 'load', timeout: 30000 }); await p2.waitForFunction(() => self.DG_WE && self.DG_WE.state().people.length === 2, null, { timeout: 9000 }); const s2 = await p2.evaluate(() => self.DG_WE.state());
      return { pass: res.status() === 200 && meta('title') === '엄마 자리가 비어 있어요' && /^1984년 나이테가 켜진 나무예요/.test(meta('description')) && img.status() === 200 && /image\/png/.test(img.headers()['content-type'] || '') && tie.status() === 200 && /<meta property="og:title" content="엄마와 나, 스물네 해">/.test(tieHtml) && /엄마가 만 스물네 살이 되던 해에 내가 태어났어요\./.test(tieHtml) && tieImg.status() === 200 && s.mode === 'got' && s.seat === '엄마' && s.people.length === 1 && s.people[0].y === 1984 && head === '엄마 자리가 비어 있어요' && s2.people.map((x) => x.who + x.y).join() === '나1984,엄마1960',
        got: { title: meta('title'), desc: meta('description'), image: meta('image'), imageStatus: img.status(), tieStatus: tie.status(), tieImage: tieImg.status(), landed: at, state: { mode: s.mode, seat: s.seat, people: s.people }, back: s2.people } };
    } finally { await c2.close(); }
  });
  await step('이어 심는 나무: with one ring on, the next person\'s place can be kept empty and sent; the address carries the tree and the place', async () => {
    await page.evaluate((v) => { localStorage.setItem('dg-we', v); localStorage.removeItem('dg-we-old'); }, enc(['나.1984'])); await openTree('');
    await page.evaluate(() => { navigator.share = undefined; try { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); } catch { /* the address is then copied, and the line says so */ } });
    const label = await text('#we [data-act="pass"]'); await press('#we [data-act="pass"]'); await sleep(300); const told = await text('#wgm'); await pic('pass-1-sent.jpg');
    return { pass: label === '엄마 자리를 비워 보내기' && (/#we=%EB%82%98\.1984&to=%EC%97%84%EB%A7%88/.test(told) || /\/to\/1984\/eomma\/(?![#\w])/.test(told) || /엄마 자리를 비운 링크를 복사했어요/.test(told)), got: { label, told: told.slice(0, 240) } };
  });
  await step('이어 심는 나무: on another phone the link shows whose place is empty; the year typed there narrows the place, lights the ring, a light runs to the ring that stood first, and one line is said about the two', async () => {
    const c2 = await browser.newContext(d.ctx), p2 = await c2.newPage();
    try {
      await p2.goto(BASE + '/#we=' + enc(['나.1984']) + '&to=' + encodeURIComponent('엄마'), { waitUntil: 'load', timeout: 30000 }); await p2.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); await p2.evaluate(() => document.fonts.ready.then(() => true)); await sleep(800);
      const st = () => p2.evaluate(() => self.DG_WE.state()), tx = async (q) => ((await p2.locator(q).first().textContent()) || '').replace(/\s+/g, ' ').trim(), snap = (file) => shoot(p2, path.join(OUT, dev, file));
      const s0 = await st(), head0 = await tx('#weh'), ask = await tx('#weq'), banner = await tx('#webt'); await snap('pass-2-seat.jpg');
      const first = await p2.evaluate(() => { const r = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; }; return { head: r('#weh'), tree: r('#we canvas'), ask: r('#weq'), field: r('#wey'), fold: innerHeight }; });
      const f = p2.locator('#wey'); await f.scrollIntoViewIfNeeded(); if (d.mobile) await f.tap(); else await f.click();
      await p2.keyboard.type('196', { delay: 120 }); await sleep(600); const s3 = await st(); await snap('pass-3-decade-at-field.jpg'); await p2.evaluate(() => scrollTo(0, 0)); await sleep(200); await snap('pass-3-decade.jpg');
      await p2.keyboard.type('0'); await sleep(560); const s4 = await st(), head4 = await tx('#weh'); await snap('pass-4-light.jpg');
      await p2.waitForFunction(() => self.DG_WE.state().lights === 0, null, { timeout: 6000 }); await sleep(900); const s5 = await st(), head5 = await tx('#weh'), line5 = await tx('#wes'); await snap('pass-5-joined.jpg');
      const view = await p2.evaluate(() => { const r = document.querySelector('#weh').getBoundingClientRect(), c = document.querySelector('#we canvas').getBoundingClientRect(); return { headTop: Math.round(r.top), headBottom: Math.round(r.bottom), treeTop: Math.round(c.top), treeBottom: Math.round(c.bottom), fold: innerHeight }; });
      { const loc = p2.locator('#we'); let buf; for (const q of [80, 62, 46]) { buf = await loc.screenshot({ type: 'jpeg', quality: q }); if (buf.length <= 700e3) break; } fs.writeFileSync(path.join(OUT, dev, 'pass-5-joined-block.jpg'), buf); }
      const backCard = { head: await tx('#wsh'), title: await tx('#wst'), desc: await tx('#wsd'), filled: await p2.evaluate(() => { const b = document.querySelector('#wgo [data-act="back"]'); return !b.hidden && b.classList.contains('go') && !document.querySelector('#wgo [data-act="pass"]').classList.contains('go'); }) };
      await p2.locator('#wgo').scrollIntoViewIfNeeded(); await p2.evaluate(() => { const b = document.querySelector('#wsh').getBoundingClientRect(); scrollBy(0, b.top - 16); }); await sleep(250); await snap('send-2-back.jpg'); await p2.locator('#wgo').screenshot({ type: 'jpeg', quality: 88, path: path.join(OUT, dev, 'send-2-back-block.jpg') });
      const kept = await p2.evaluate(() => [decodeURIComponent(localStorage.getItem('dg-we') || ''), decodeURIComponent(location.hash)]), rowsTxt = await p2.evaluate(() => [...document.querySelectorAll('#wel li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim().slice(0, 150))), back = await tx('#we [data-act="share"]'), sideways = await p2.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      return { pass: s0.mode === 'got' && s0.seat === '엄마' && head0 === '엄마 자리가 비어 있어요' && ask === '엄마는 몇 년생이에요?' && /엄마 자리가 비어 있어요/.test(banner) && JSON.stringify(s3.band) === '[1960,1969]' && s4.people.length === 2 && s4.lights === 1 && head4 === '1960년, 흰 쥐의 해' && head5 === '엄마와 나, 스물네 해' && line5 === '엄마가 만 스물네 살이 되던 해에 내가 태어났어요.' && s5.lights === 0 && kept[0] === '나.1984-엄마.1960' && kept[1] === '#we=나.1984-엄마.1960' && view.headTop >= 0 && view.headBottom <= view.fold && /엄마가 만 스물네 살이 되던 해에 내가 태어났어요\./.test(rowsTxt[1] || '') && /엄마와 동갑인 이름:/.test(rowsTxt[1] || '') && back === '이어 심은 나무 돌려보내기' && backCard.head === '보낸 사람에게 이렇게 돌아가요' && backCard.title === '엄마와 나, 스물네 해' && backCard.desc === '엄마가 만 스물네 살이 되던 해에 내가 태어났어요.' && backCard.filled && !sideways && (!d.mobile || first.fold < 700 || first.field[1] <= first.fold),      // on a phone of ordinary height the question and its field stand in the first screen
        got: { before: { mode: s0.mode, seat: s0.seat, band: s0.band, head: head0, ask, banner, firstScreen: first }, typed196: s3.band, afterFourth: { people: s4.people, lights: s4.lights, head: head4 }, joined: { head: head5, line: line5, view }, kept, rows: rowsTxt, back, backCard } };
    } finally { await c2.close(); }
  });
  await step('이어 심는 나무: the tree that comes back with one more ring is put on this device\'s tree, and the page says whose ring is new', async () => {
    await openTree('#we=' + enc(['나.1984', '엄마.1960'])); const told = await text('#wer');
    await page.waitForFunction(() => self.DG_WE.state().people.length === 2 && self.DG_WE.state().lights === 0, null, { timeout: 9000 }); await sleep(700);
    const s = await state(), head = await text('#weh'), kept = decodeURIComponent(await page.evaluate(() => localStorage.getItem('dg-we') || '')); await page.evaluate(() => scrollTo(0, 0)); await sleep(150); await pic('pass-6-returned.jpg');
    return { pass: s.mode === '' && /돌아온 나무예요\. 엄마의 나이테가 새로 켜졌어요\./.test(told) && head === '엄마와 나, 스물네 해' && kept === '나.1984-엄마.1960', got: { told, head, kept, people: s.people } };
  });
  await step('이어 심는 나무: a tree somebody else put a ring on separately differs from the one kept here; the two are made one, and the page says who is new', async () => {
    await openTree('#we=' + enc(['나.1984', '아빠.1958'])); await sleep(300); const s0 = await state(), banner = await text('#webt'); await pic('pass-7-differs.jpg');
    await press('#we [data-act="merge"]'); await page.waitForFunction(() => self.DG_WE.state().people.length === 3 && self.DG_WE.state().lights === 0, null, { timeout: 9000 }); await sleep(500);
    const s = await state(), told = await text('#wer'), kept = decodeURIComponent(await page.evaluate(() => localStorage.getItem('dg-we') || '')); await page.evaluate(() => scrollTo(0, 0)); await sleep(150); await pic('pass-7-merged.jpg');
    return { pass: s0.mode === 'got' && /이 기기에는 내 나무가 따로 있어요\(2명\)/.test(banner) && JSON.stringify(s.people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '엄마', y: 1960 }, { who: '아빠', y: 1958 }]) && s.mode === '' && /두 나무를 합쳤어요\. 아빠의 나이테가 새로 켜졌어요\./.test(told) && kept === '나.1984-엄마.1960-아빠.1958', got: { banner, told, kept } };
  });
  await step('이어 심는 나무: the screen the receiver will get can be looked at first, and nothing put in there is kept', async () => {
    await press('#we [data-act="peek"]'); await sleep(500); const s0 = await state(), banner = await text('#webt'), head = await text('#weh'); await pic('pass-8-peek.jpg');
    await typeYear(1988); await page.waitForFunction(() => self.DG_WE.state().people.length === 4 && self.DG_WE.state().lights === 0, null, { timeout: 9000 }); await sleep(300); const line = await text('#wes'), kept = decodeURIComponent(await page.evaluate(() => localStorage.getItem('dg-we') || ''));
    await press('#we [data-act="mine"]'); await sleep(300); const s = await state();
    return { pass: s0.mode === 'peek' && s0.seat === '짝' && head === '짝 자리가 비어 있어요' && /받는 사람에게 보일 화면이에요\. 여기에서 넣는 해는 간직하지 않아요\./.test(banner) && line === '내가 만 네 살이 되던 해에 짝이 태어났어요.' && kept === '나.1984-엄마.1960-아빠.1958' && s.mode === '' && s.people.length === 3, got: { banner, head, line, kept, after: s.people } };
  });
  await step('하루 한 문제: today\'s name with four years; a pick answers it, the name stands on the tree as a dotted ring, and the answer is still there after a reload', async () => {
    await page.evaluate(() => { localStorage.setItem('dg-we', ['나.1984', '짝.1988', '엄마.1960'].map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-')); localStorage.removeItem('dg-q'); });
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); const q0 = (await state()).quiz;
    const box = page.locator('#wq'); await box.scrollIntoViewIfNeeded(); await sleep(200); fs.writeFileSync(path.join(OUT, dev, 'we-7-question.jpg'), await box.screenshot({ type: 'jpeg', quality: 82 }));
    const b = page.locator(`#wqo [data-y="${q0.opts.find((y) => y !== q0.y)}"]`); if (d.mobile) await b.tap(); else await b.click(); await sleep(1600);
    const got = await page.evaluate(() => ({ res: document.querySelector('#wqr').textContent, next: document.querySelector('#wqs').textContent, links: [...document.querySelectorAll('#wqa a')].map((a) => a.getAttribute('href')), marked: document.querySelector('#wqo .on') && document.querySelector('#wqo .on').dataset.y, off: document.querySelectorAll('#wqo [data-y]:disabled').length }));
    fs.writeFileSync(path.join(OUT, dev, 'we-7-question-answered.jpg'), await box.screenshot({ type: 'jpeg', quality: 82 })); await page.evaluate(() => scrollTo(0, 0)); await sleep(200); await pic('we-7-tree-with-todays-name.jpg');
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); const q1 = (await state()).quiz;
    return { pass: q0.opts.length === 4 && /^아까워요\. \d{4}년에 [^.]+요\. ([^.]+ 동갑이에요\. )?우리 나무/.test(got.res) && got.marked === String(q0.y) && got.off === 4 && got.links.length === 2 && q1.done !== null && q1.days === 1, got: { name: q0.n, opts: q0.opts, ...got, afterReload: q1 } };
  });
  // ---------- the needle: a finger (or the pointer) on the tree moves it, and it reads the ring it rests on
  const ringPoint = (y, deg = 90) => page.evaluate(([yy, a]) => { const g = self.DG_WE.ring(yy), b = document.querySelector('#we canvas').getBoundingClientRect(), k = b.width / g.W; return { x: b.left + (g.cx + g.r * Math.cos(a * Math.PI / 180)) * k, y: b.top + (g.cy + g.r * Math.sin(a * Math.PI / 180)) * k, inView: b.top >= 0 && b.bottom <= innerHeight + 1 }; }, [y, deg]);
  await step('바늘: a tap on the tree sets the needle on that ring; the heading reads the year, the line under it the names born then, and the ring opens', async () => {
    await page.evaluate(() => { localStorage.setItem('dg-we', ['나.1984', '짝.1988', '엄마.1960'].map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-')); });
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); await page.evaluate(() => scrollTo(0, 0)); await sleep(300);
    const hint = await page.evaluate(() => ({ text: document.querySelector('#wei').textContent, shown: !document.querySelector('#wei').hidden, role: document.querySelector('#we canvas').getAttribute('role'), touch: getComputedStyle(document.querySelector('#we canvas')).touchAction }));
    const at = await ringPoint(1994); if (d.mobile) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y); await sleep(1200);
    const s = await state(), got = await page.evaluate(() => ({ head: document.querySelector('#weh').textContent, line: document.querySelector('#wes').textContent, row: !document.querySelector('#wep').hidden, open: document.querySelector('#wepo').getAttribute('href'), stand: document.querySelector('[data-act="stand"]').textContent, hint: !document.querySelector('#wei').hidden, value: document.querySelector('#we canvas').getAttribute('aria-valuetext'), sideways: document.documentElement.scrollWidth > innerWidth }));
    await pic('we-8-needle.jpg');
    return { pass: hint.shown && hint.role === 'slider' && hint.touch === 'pan-y' && s.probe != null && Math.abs(s.probe - 1994) <= 2 && new RegExp(`^${s.probe}년, `).test(got.head) && /이 해에 태어난 이름 \d+개/.test(got.line) && got.row && new RegExp(`/y/${s.probe}/$`).test(got.open) && /^이 해에 아빠 세우기$/.test(got.stand) && !got.hint && !got.sideways, got: { hint, probe: s.probe, ...got, tapInView: at.inView } };
  });
  await step('바늘: dragging across the rings moves it with the pointer, and letting go sets it down there', async () => {
    const a = await ringPoint(1950), b = await ringPoint(2005); await page.mouse.move(a.x, a.y); await page.mouse.down(); await sleep(120); const h1 = (await state()).hot, head1 = await text('#weh');
    await page.mouse.move(b.x, b.y, { steps: 12 }); await sleep(160); const h2 = (await state()).hot, head2 = await text('#weh'); await pic('we-8-needle-moving.jpg'); await page.mouse.up(); await sleep(900); const s = await state();
    return { pass: h1 != null && Math.abs(h1 - 1950) <= 2 && h2 != null && Math.abs(h2 - 2005) <= 2 && new RegExp(`^${h1}년, `).test(head1) && new RegExp(`^${h2}년, `).test(head2) && s.hot === null && s.probe === h2 && Math.abs(s.arm - h2) < 1.5, got: { h1, head1, h2, head2, probe: s.probe, arm: s.arm } };
  });
  await step('바늘: the arrow keys move it a ring at a time, and 세우기 makes that ring the next person\'s', async () => {
    await page.locator('#we canvas').first().focus(); const p0 = (await state()).probe; await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('PageDown'); await sleep(200); const p1 = (await state()).probe;
    const nx = page.locator('#we [data-act="next"]'), pv = page.locator('#we [data-act="prev"]'); await nx.scrollIntoViewIfNeeded(); if (d.mobile) { await nx.tap(); await nx.tap(); await pv.tap(); } else { await nx.click(); await nx.click(); await pv.click(); } await sleep(200); const p2 = (await state()).probe;
    const b = page.locator('#we [data-act="stand"]'); await b.scrollIntoViewIfNeeded(); if (d.mobile) await b.tap(); else await b.click(); await page.waitForFunction(() => self.DG_WE.state().lights === 0, null, { timeout: 9000 }); await sleep(400); const s = await state(), head = await text('#weh');      // the light from the new ring has arrived
    await page.evaluate(() => scrollTo(0, 0)); await sleep(200); await pic('we-8-needle-stood.jpg');
    return { pass: p1 === p0 - 8 && p2 === p1 + 1 && s.people[3] && s.people[3].y === p2 && s.people.length === 4 && s.people[3].who === '아빠' && s.probe === null && head === '우리 나이테', got: { p0, p1, p2, people: s.people, head } };
  });
  await step('이 나무에서만 보이는 사실: right under the tree, the teens among everybody AI recommends, a dot each, with their names and their ranks on GenRank; the visitor\'s own place is marked in that field, and each person on the tree is told how many people are younger', async () => {
    const box = page.locator('#facts'); await box.scrollIntoViewIfNeeded(); await page.evaluate(() => { const b = document.querySelector('#facts').getBoundingClientRect(); scrollBy(0, b.top - 8); }); await sleep(250); await pic('facts-1.jpg');
    const got = await page.evaluate(() => { const f = document.querySelector('#facts'), h = f.querySelector('h2').textContent.replace(/\u00a0/g, ' '), svg = f.querySelector('.field svg'), r = svg.getBoundingClientRect(), li = [...f.querySelectorAll('.teens li')], prev = f.previousElementSibling, me = document.getElementById('fme'); return { h, dots: svg.querySelectorAll(':scope > circle').length, field: [Math.round(r.width), Math.round(r.height)], rows: li.length, linked: li.every((x) => x.querySelector('a[href*="/ko-kr/"]') && x.querySelector('a[href^="n/"],a[href^="./n/"]') && /\d{4}년생/.test(x.textContent)), after: prev && prev.id, marks: svg.querySelectorAll('.me').length, me: me && !me.hidden ? me.textContent : null, facts: [...f.querySelectorAll('.facts li b')].map((x) => x.textContent), height: Math.round(f.getBoundingClientRect().height), ages: [...document.querySelectorAll('#wel .age')].map((x) => x.textContent), sideways: document.documentElement.scrollWidth > innerWidth }; });
    return { pass: /^AI가 추천한 사람 [\d,]+명 가운데 십 대는 .+ 명, 그중 .+ 명이 /.test(got.h) && got.rows >= 3 && got.dots === got.rows && got.field[0] > 200 && got.linked && got.after === 'we' && got.marks >= 1 && /^흰 금이 .+ 자리예요/.test(got.me || '') && got.facts.length >= 1 && /살이면 이미 AI가 추천하는 이름 절반보다 어른이에요\.$/.test(got.facts[0]) && got.ages.length > 0 && got.ages.every((t) => /^AI가 추천한 사람은 [\d,]+명 가운데 [\d,]+명, 사람이 아닌 이름은 [\d,]+개 가운데 [\d,]+개가 .+보다 어려요\.$/.test(t)) && !got.sideways, got };
  });
  // ---------- what a phone shows: the smallest letters, the smallest things to press, nothing sideways, and the home-screen manifest
  await step('휴대폰 마감: the smallest letters and the smallest things to press on the first page, measured', async () => {
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 }); await sleep(300);
    const got = await page.evaluate(async () => {
      const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
      let minFont = 1e9, minText = ''; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) { const t = n.nodeValue.trim(); if (!t) continue; const el = n.parentElement; if (!el || el.closest('svg, script, style, noscript, [hidden]') || !seen(el)) continue; const f = parseFloat(getComputedStyle(el).fontSize); if (f < minFont) { minFont = f; minText = t.slice(0, 30); } }
      const base = parseFloat(getComputedStyle(document.querySelector('.we .w')).fontSize);
      const press = [...document.querySelectorAll('.cap, #wey, #wen, summary')].filter(seen).map((el) => { const r = el.getBoundingClientRect(), b = getComputedStyle(el, '::before'), pad = el.classList.contains('cap') && b.content !== 'none' ? Math.max(0, -parseFloat(b.top) || 0) + Math.max(0, -parseFloat(b.bottom) || 0) : 0; return { h: Math.round((r.height + pad) * 10) / 10, w: Math.round(r.width), t: (el.textContent || el.id).trim().slice(0, 16) }; }).sort((a, b) => a.h - b.h);
      const man = document.querySelector('link[rel="manifest"]'); let manifest = null; if (man) { try { const j = await (await fetch(man.href)).json(); manifest = { display: j.display, icons: j.icons.length, name: j.name }; } catch (e) { manifest = { error: String(e) }; } }
      return { width: innerWidth, base, minFont, minText, pressed: press.length, smallestPress: press.slice(0, 3), narrowestPress: press.slice().sort((a, b) => a.w - b.w).slice(0, 3), sideways: document.documentElement.scrollWidth > innerWidth, viewport: document.querySelector('meta[name="viewport"]').content, manifest, theme: document.querySelector('meta[name="theme-color"]').content };
    });
    return { pass: got.minFont >= 11.9 && got.smallestPress.length > 0 && got.smallestPress[0].h >= 44 && !got.sideways && got.manifest && got.manifest.display === 'standalone' && got.manifest.icons === 2, got };
  });
  // ---------- every kind of page opens at its own address, with a title, a description and a link picture of its own
  await step('주소: six kinds of page open directly at their own addresses, each with its own title, description and link picture', async () => {
    const name = await page.evaluate(() => { const a = document.querySelector('a[href^="./n/"]'); return a ? a.getAttribute('href').replace(/^\.\//, '') : null; });
    const kind = await page.evaluate(() => { const a = document.querySelector('a[href^="./k/"]'); return a ? a.getAttribute('href').replace(/^\.\//, '') : null; });
    const list = ['y/1998/', kind, name, 'found/', 'find/?q=' + encodeURIComponent('기생충'), 'about/'], seen = [];
    for (const at of list) { const res = await page.goto(BASE + '/' + at, { waitUntil: 'load', timeout: 30000 }); seen.push(await page.evaluate(([at, status]) => ({ at, status, title: document.title, desc: (document.querySelector('meta[name="description"]') || {}).content || '', og: (document.querySelector('meta[property="og:image"]') || {}).content || '', h1: (document.querySelector('h1') || {}).textContent || '' }), [at, res ? res.status() : 0])); }
    const ogOk = []; for (const x of seen) { const u = new URL(x.og, BASE + '/' + x.at).href, r = await page.request.get(u); ogOk.push(r.status()); }
    const titles = new Set(seen.map((x) => x.title)), descs = new Set(seen.map((x) => x.desc)), ogs = new Set(seen.map((x) => x.og.replace(/^(\.\.\/)+|^\.\//, '').replace(/^https?:\/\/[^/]+\/(donggap\/)?/, '')));
    return { pass: seen.every((x) => x.status === 200 && x.title && x.desc.length > 40 && x.og) && titles.size === seen.length && descs.size === seen.length && ogs.size >= 4 && ogOk.every((c) => c === 200), got: { pages: seen.map((x) => ({ at: decodeURIComponent(x.at), status: x.status, title: x.title, og: x.og.split('/').slice(-3).join('/') })), distinctTitles: titles.size, distinctDescriptions: descs.size, distinctPictures: ogs.size, pictureStatus: ogOk } };
  });
  await step('빈 결과: a ring with no names, a name that is not on the tree and an address that does not exist each say so in words', async () => {
    await page.goto(BASE + '/about/', { waitUntil: 'load', timeout: 30000 }); await ready(page);
    const about = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.pg li')].map((li) => li.textContent.trim().slice(0, 70)), pics: [...document.querySelectorAll('.pgp img')].length, ring: (document.querySelector('#er') || {}).href || null }));
    const sec = page.locator('#pages'); await sec.scrollIntoViewIfNeeded(); await sleep(500); await pic('about-pages.jpg');
    const picsLoaded = await page.evaluate(async () => { const im = [...document.querySelectorAll('.pgp img')]; for (const i of im) { i.loading = 'eager'; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 6000); }); } return im.map((i) => i.naturalWidth); });
    let ring = null; if (about.ring) { await page.goto(about.ring, { waitUntil: 'load', timeout: 30000 }); await ready(page); ring = await page.evaluate(() => ({ at: location.pathname, says: /이 나이테에는 이름이 없어요/.test(document.body.textContent), near: [...document.querySelectorAll('a[href*="/y/"]')].length })); await pic('empty-ring.jpg'); }
    await page.goto(BASE + '/find/?q=' + encodeURIComponent('없는이름'), { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => /없어요|찾았어요/.test((document.querySelector('#fs') || {}).textContent || ''), null, { timeout: 9000 }).catch(() => {}); const find = await text('#fs'); await pic('empty-find.jpg');
    const lost = await page.request.get(BASE + '/y/1800/').catch(() => null), lostSays = lost ? (await lost.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') : '';      // asked for beside the page, so that the expected 404 is not counted as a failed request of the page
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 30000 }); await page.waitForFunction(() => self.DG_WE && self.DG_WE.state().inked, null, { timeout: 8000 });
    const emptyY = ring ? +ring.at.match(/y\/(\d+)\//)[1] : null; let needle = null; if (emptyY) { await page.evaluate((y) => self.DG_WE.read(y), emptyY); await sleep(200); needle = await text('#wes'); }
    return { pass: about.rows.length >= 6 && about.pics === 4 && picsLoaded.every((w) => w === 1200) && (!ring || (ring.says && ring.near > 0)) && /찾는 이름이 나무에 없어요/.test(find) && (!needle || /이 나이테에는 아직 이름이 없어요/.test(needle)) && (LIVE ? (lost && lost.status() === 404 && /아직 자라지 않은 나이테/.test(lostSays)) : true), got: { about: about.rows, picsLoaded, ring, find, needle, lost: lost ? lost.status() : null, lostSays: (/아직 자라지 않은 나이테[^.]*\./.exec(lostSays) || [''])[0] } };
  });
  out.push({ name: '우리 나이테: the steps above ran without a script error or a failed request', pass: !log.errors.length && !log.failed.length, ...(log.errors.length || log.failed.length ? { got: [...log.errors, ...log.failed].slice(0, 8) } : {}) }); save();
  await ctx.close();
}

if (ONLY.includes('video')) {      // ONLY=video: nothing but the pictures the demo video is made of
  const dev = 'iphone', d = DEVICES[dev], browser = await ENGINES[d.browser].launch(), out = report.checks[dev] = [];
  report.browsers[dev] = `${d.browser} ${browser.version()}, ${d.ctx.viewport.width}x${d.ctx.viewport.height} @3, touch`;
  const step = async (name, fn) => { try { const r = await fn(); out.push({ name, pass: !!(r === true || r?.pass), ...(r && r !== true && 'got' in r ? { got: r.got } : {}) }); } catch (e) { out.push({ name, pass: false, error: String(e.message || e).split('\n')[0].slice(0, 300) }); } save(); };
  await videoNext(dev, d, browser, step); await videoTree(dev, d, browser, step); await browser.close();
}
for (const d of Object.values(DEVICES)) d.ctx = { timezoneId: 'Asia/Seoul', locale: 'ko-KR', ...d.ctx };      // the site speaks of today in Korean time, and so do its visitors
for (const [dev, d] of Object.entries(DEVICES)) {
  if (ONLY.length && !ONLY.includes(dev)) continue;
  const browser = await ENGINES[d.browser].launch(); report.browsers[dev] = `${d.browser} ${browser.version()}, ${d.ctx.viewport.width}x${d.ctx.viewport.height} @${d.ctx.deviceScaleFactor}${d.mobile ? ', touch' : ''}`;
  console.log(`--- ${dev}: ${report.browsers[dev]}`);
  await pictures(dev, d, browser);
  if (d.hands) await hands(dev, d, browser);
  if (d.hands || dev === 'se320') await under(dev, d, browser);
  if (d.hands || dev === 'se320') await tree(dev, d, browser);
  if (dev === 'desk1440' || dev === 'ff1280') { await tabs(dev, d, browser); await focusLooks(dev, d, browser); }
  if (d.reach) await reach(dev, d, browser);
  await browser.close();
}
report.notes.push('WebKit here is the Linux build with a phone-sized window and touch: close to iPhone Safari, but there is no on-screen keyboard and no iOS share sheet.',
  'The runner has no Korean system font. Any Korean text that looks pixelled or boxed is text the web fonts did not cover.');
save(); if (!LIVE) server.close();
const all = Object.values(report.checks).flat(), bad = all.filter((c) => !c.pass);
console.log(`\n${all.length - bad.length} of ${all.length} checks passed; ${Object.values(report.pages).reduce((s, p) => s + Object.values(p).reduce((t, r) => t + Object.keys(r.shots).length, 0), 0)} page pictures in ${OUT}`);
process.exit(0);
