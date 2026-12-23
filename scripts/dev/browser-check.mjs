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
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

// ---------- which pages: the ones every visitor meets, and the odd ones (a very old ring, a ring with no name, the bark, before the common era)
const site = JSON.parse(fs.readFileSync(path.resolve('data/site.json'), 'utf8'));
const perYear = new Map(); for (const n of site.names) perYear.set(n.y, (perYear.get(n.y) || 0) + 1);
const Y1 = site.bark, empty = []; for (let y = 1900; y <= Y1; y++) if (!perYear.get(y)) empty.push(y);
let old = 1905; while (old < 1930 && !perYear.get(old)) old++;
const slugOf = (name, fallback) => (site.names.find((n) => n.n === name) || site.names.find(fallback) || site.names[0]).slug;
const korApp = slugOf('당근', (n) => n.k === '소프트웨어'), bce = slugOf('붓다', (n) => n.y < 0);
const PAGES = [
  ['home', '/', ['#read']], ['y1998', '/y/1998/', ['#names', '#rest', '#ddi']], ['y2015', '/y/2015/', ['#names', '#rest', '#ddi']], ['y1984', '/y/1984/', ['#names', '#ddi']],
  [`y${old}-old`, `/y/${old}/`, ['#names', '#ddi']], ...(empty.length ? [[`y${empty[0]}-empty`, `/y/${empty[0]}/`, ['#ddi']]] : []), [`y${Y1}-bark`, `/y/${Y1}/`, ['#names']],
  ['pith', '/pith/', []], ['k-film', '/k/content-film/', []], ['n-app', `/n/${korApp}/`, []], ['n-bce', `/n/${bce}/`, []], ['about', '/about/', []],
  ['404', `/y/${Y1 + 5}/`, []], ['card1998', '/y/1998/card.png', []],
];
const FEW = new Set(['home', 'y1998', 'k-film']);
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const PAD_UA = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const DROID_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const DEVICES = {
  iphone: { browser: 'webkit', all: true, hands: true, mobile: true, reach: true, cap: 7000, ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PHONE_UA } },
  desk1440: { browser: 'chromium', all: true, hands: true, cap: 12000, ctx: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
  desk1920: { browser: 'chromium', cap: 8000, ctx: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } },
  ff1280: { browser: 'firefox', hands: true, cap: 8000, ctx: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } },
  ipad: { browser: 'webkit', mobile: true, cap: 8000, cssFull: true, ctx: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PAD_UA } },
  se320: { browser: 'webkit', mobile: true, reach: true, more: ['pith', 'n-app', 'n-bce', 'about', '404'], cap: 8000, cssFull: true, ctx: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PHONE_UA } },
  desk1024: { browser: 'chromium', cap: 8000, ctx: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 } },
  android: { browser: 'chromium', hands: true, mobile: true, reach: true, cap: 8000, cssFull: true, ctx: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: DROID_UA } },
};
if (DRY) { console.log(BASE, PAGES.map((p) => p.join(' ')).join('\n')); for (const [, p] of PAGES) { const r = await fetch(BASE + encodeURI(p)); console.log(r.status, r.headers.get('content-type'), p); } server.close(); process.exit(0); }

const { chromium, webkit, firefox } = await import('playwright');
const ENGINES = { chromium, webkit, firefox };
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const report = { focus: {}, reach: {}, when: new Date().toISOString(), commit: process.env.GITHUB_SHA || null, run: process.env.GITHUB_RUN_ID || null, names: site.names.length, emptyYears: empty, browsers: {}, pages: {}, checks: {}, tabs: {}, notes: [] };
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
    fold: { yi: box('#yi'), go: box('#go'), toNames: box('a[href="#names"]'), h1: box('h1') },
    links: links.length, smallLinks: small.length, smallSample: small.slice(0, 6),
    load: nav ? Math.round(nav.loadEventEnd) : null, dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
    can: { viewTransition: 'onpagereveal' in window, share: typeof navigator.share, canShare: typeof navigator.canShare } };
};
const watch = (page, log) => {
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => log.errors.push(`pageerror at ${decodeURI(page.url().replace(BASE, ''))}: ` + String(e.message || e).slice(0, 300)));
  page.on('requestfailed', (r) => log.failed.push(`${r.url().replace(BASE, '')} ${r.failure()?.errorText || ''}`));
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
  const here = () => decodeURI(new URL(page.url()).pathname + new URL(page.url()).hash);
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
    return { pass: here() === '/' && /2031/.test(s.note || '') && /아직 자라지 않았어요/.test(s.note || '') && s3.note === null, got: { at: here(), note: s.note, classAtOnce: s.yi, digitsAfterReset: t2, noteAfter1s: s2.note, noteAfter4s: s3.note, askAfter4s: s3.ask } };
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
    const c = await centre('a[href$="card.png"]'); if (!c) return { pass: false, got: 'no card link' }; await sleep(120); const c2 = await centre('a[href$="card.png"]'); await press(c2.x, c2.y); await sleep(1500);
    await shoot(page, path.join(OUT, dev, 'go-card.jpg'));
    return { pass: here().endsWith('/card.png') || can.canShare === 'function', got: { at: here(), ...can, link: `${c.w}x${c.h}`, hits: c.at } };
  });
  await step('1998, the birthday calendar file', async () => {
    const r = await ctx.request.get(BASE + '/y/1998/dongap.ics'), body = await r.text();
    return { pass: r.status() === 200 && body.startsWith('BEGIN:VCALENDAR'), got: { status: r.status(), type: r.headers()['content-type'], events: (body.match(/BEGIN:VEVENT/g) || []).length, bytes: body.length } };
  });
  await step('foot of a page: the link to the about page', async () => {
    await page.goto(BASE + '/y/1998/', { waitUntil: 'load' }); await ready(page);
    const c = await centre('.foot a[href$="about/"]'); if (!c) return { pass: false, got: 'no link' }; await sleep(120); const c2 = await centre('.foot a[href$="about/"]'); await press(c2.x, c2.y);
    const r = await arrive(/\/about\/$/); return { pass: r.pass, got: `${r.got}; link ${c.w}x${c.h}` };
  });
  await step('a missing address answers with the 404 page, and its link leads home', async () => {
    const resp = await page.goto(BASE + `/y/${Y1 + 5}/`, { waitUntil: 'load' }); await ready(page);
    const c = await centre('main a[href="/"]'); if (!c) return { pass: false, got: `status ${resp.status()}, no link home` }; await sleep(120); await press(c.x, c.y); const r = await arrive(/127\.0\.0\.1:\d+\/$/);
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
    ['/', 'input.yi-input', 'home-field'], ['/', '#go', 'home-capsule'], ['/', '#home a[target="_blank"]', 'home-source'], ['/', '#read a[href*="/k/"]', 'home-kind-ring'], ['/', '.foot nav a', 'home-footer'],
    ['/y/1998/', '#ring a[href$="/y/1999/"]', 'y1998-ring-up'], ['/y/1998/', '#ring a[href="#names"]', 'y1998-names-capsule'], ['/y/1998/', '#names a[href*="/n/"]', 'y1998-name'], ['/y/1998/', '#names a[aria-label^="GenRank"]', 'y1998-rank'], ['/y/1998/', '#names a[href$="card.png"]', 'y1998-card-capsule'],
    ['/y/1998/', '#rest .nm', 'y1998-rest-name'], ['/y/1998/', '#rest .mt a', 'y1998-rest-rank'], ['/y/1998/', '#ddi a[href*="/y/1986/"]', 'y1998-ddi-ring'], ['/y/1998/', '.foot nav a', 'y1998-footer'], ['/about/', '.doc p a', 'about-link'], ['/about/', '.bar a', 'about-brand'],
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
  const KINDS = { '/': { capsule: '#go', 'source (drawn)': '#home a[target="_blank"]', 'kind ring': '#read a[href*="/k/"]', 'footer link': '.foot nav a', 'footer text link': '.foot p a' },
    '/y/1998/': { 'ring link': '#ring a[href$="/y/1999/"]', 'brand (drawn)': '#ring a[aria-label="동갑내기 첫 화면"]', 'name (drawn)': '#names a[href*="/n/"]', 'rank (drawn)': '#names a[aria-label^="GenRank"]', 'source (drawn)': '#names a[aria-label$="근거 보기"]', 'capsule': '#names a[href$="card.png"]', 'name (list)': '#rest .nm', 'rank (list)': '#rest .mt > a', 'year (list)': '#rest .yr a:first-child', 'source (list)': '#rest .yr a:last-child', 'footer link': '.foot nav a' },
    '/pith/': { 'brand (bar)': '.bar a', 'name (list)': '.rows .nm', 'rank (list)': '.rows .mt > a', 'source (list)': '.rows .yr a:last-child' } };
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

for (const [dev, d] of Object.entries(DEVICES)) {
  const browser = await ENGINES[d.browser].launch(); report.browsers[dev] = `${d.browser} ${browser.version()}, ${d.ctx.viewport.width}x${d.ctx.viewport.height} @${d.ctx.deviceScaleFactor}${d.mobile ? ', touch' : ''}`;
  console.log(`--- ${dev}: ${report.browsers[dev]}`);
  await pictures(dev, d, browser);
  if (d.hands) await hands(dev, d, browser);
  if (dev === 'desk1440' || dev === 'ff1280') { await tabs(dev, d, browser); await focusLooks(dev, d, browser); }
  if (d.reach) await reach(dev, d, browser);
  await browser.close();
}
report.notes.push('WebKit here is the Linux build with a phone-sized window and touch: close to iPhone Safari, but there is no on-screen keyboard and no iOS share sheet.',
  'The runner has no Korean system font. Any Korean text that looks pixelled or boxed is text the web fonts did not cover.');
save(); server.close();
const all = Object.values(report.checks).flat(), bad = all.filter((c) => !c.pass);
console.log(`\n${all.length - bad.length} of ${all.length} checks passed; ${Object.values(report.pages).reduce((s, p) => s + Object.values(p).reduce((t, r) => t + Object.keys(r.shots).length, 0), 0)} page pictures in ${OUT}`);
process.exit(0);
