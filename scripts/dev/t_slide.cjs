// Dev check: a jsdom rehearsal of src/client/slide.js. Synthetic presses, a stubbed "what is under this point", and the address as the witness.
// usage: node scripts/dev/t_slide.cjs
const { JSDOM } = require('jsdom');
const fs = require('fs'); const code = fs.readFileSync(require('path').join(__dirname, '../../src/client/slide.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function scene(name, run) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><svg><a id="l" href="#names"><path id="p"/></a></svg><p id="t">text</p></body></html>', { url: 'https://example.test/y/1991/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document; let under = d.documentElement, hops = 0;
  d.elementFromPoint = () => under;
  w.addEventListener('hashchange', () => { hops++; });
  w.eval(code);
  const ev = (type, target, x = 100, y = 100, touch = false) => { const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }); if (touch) Object.defineProperty(e, 'changedTouches', { value: [{ clientX: x, clientY: y }] }); target.dispatchEvent(e); return e; };
  const res = await run({ w, d, ev, html: d.documentElement, link: d.getElementById('p'), text: d.getElementById('t'), setUnder: (el) => { under = el; } });
  await sleep(60);
  const ok = res.ok(w, hops); if (!ok) process.exitCode = 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: hash ${w.location.hash || '(none)'}, moves ${hops}${res.note ? ', ' + res.note : ''}`);
  w.close();
}
(async () => {
  await scene('WebKit-like: touch on the covered page, the link turns up 200 ms later', async ({ ev, html, link, setUnder }) => {
    ev('pointerdown', html); ev('touchstart', html, 100, 100, true); ev('pointerup', html); ev('touchend', html, 100, 100, true);
    await sleep(200); setUnder(link); await sleep(120);
    return { ok: (w, hops) => w.location.hash === '#names' && hops === 1 };
  });
  await scene('Chromium touch: the page answers at once, then the click arrives on the link', async ({ ev, html, link, setUnder }) => {
    ev('pointerdown', html); ev('touchstart', html, 100, 100, true); setUnder(link); ev('pointerup', html); ev('touchend', html, 100, 100, true);
    const c = ev('click', link);
    return { ok: (w, hops) => w.location.hash === '#names' && hops === 1 && c.defaultPrevented, note: `click held back: ${c.defaultPrevented}` };
  });
  await scene('Chromium touch: still covered at the lift, the click then lands on the link by itself', async ({ ev, html, link, setUnder }) => {
    ev('pointerdown', html); ev('touchstart', html, 100, 100, true); ev('pointerup', html); ev('touchend', html, 100, 100, true);
    setUnder(link); const c = ev('click', link); await sleep(150);
    return { ok: (w, hops) => !c.defaultPrevented && hops === 0, note: `click left alone: ${!c.defaultPrevented} (the browser follows the link)` };
  });
  await scene('mouse: down on the covered page, up on the link, click reported on the page', async ({ ev, html, link, setUnder }) => {
    ev('pointerdown', html); setUnder(link); ev('pointerup', link); ev('click', html);
    return { ok: (w, hops) => w.location.hash === '#names' && hops === 1 };
  });
  await scene('mouse: all three on the covered page, the link turns up 90 ms later', async ({ ev, html, link, setUnder }) => {
    ev('pointerdown', html); ev('pointerup', html); ev('click', html); await sleep(90); setUnder(link); await sleep(80);
    return { ok: (w, hops) => w.location.hash === '#names' && hops === 1 };
  });
  await scene('a drag is not a press', async ({ ev, html, link, setUnder }) => {
    ev('pointerdown', html, 100, 100); ev('touchstart', html, 100, 100, true); setUnder(link); ev('pointerup', html, 100, 180); ev('touchend', html, 100, 180, true);
    return { ok: (w, hops) => hops === 0 };
  });
  await scene('a press on bare page, then the page scrolls and a link slides under it', async ({ w, d, ev, html, link, setUnder }) => {
    ev('pointerdown', html); ev('pointerup', html); await sleep(60); d.dispatchEvent(new w.Event('scroll')); setUnder(link); await sleep(120);
    return { ok: (ww, hops) => hops === 0 };
  });
  await scene('a press on bare page with nothing under it gives up', async ({ ev, html }) => {
    ev('pointerdown', html); ev('pointerup', html); ev('click', html); await sleep(1400);
    return { ok: (w, hops) => hops === 0 };
  });
  await scene('a press that lands on text is left alone', async ({ ev, html, text, setUnder }) => {
    setUnder(text); ev('pointerdown', text); ev('pointerup', text); const c = ev('click', text);
    return { ok: (w, hops) => hops === 0 && !c.defaultPrevented };
  });
  await scene('a normal press on a link is left to the browser', async ({ ev, link, setUnder }) => {
    setUnder(link); ev('pointerdown', link); ev('pointerup', link); const c = ev('click', link);
    return { ok: (w, hops) => !c.defaultPrevented, note: 'jsdom does not follow links in an svg, so only the click is watched' };
  });
})();
