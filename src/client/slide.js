// Crossing rings: the new page slides in from the side of the tree it lies on (browsers with view transitions).
// Loaded in the head as a plain script, not with the rest: a browser tells a page about its slide once, just before the first draw,
// and a script that runs after the page is read can be too late to hear it.
(() => {
  const html = document.documentElement;
  const yearOf = (url) => { const m = /\/y\/(\d{4})\//.exec(url || ''); return m ? +m[1] : null; };
  // A slide that cannot run (the next address is a picture or a calendar file, or the browser gives up) rejects its promises: nobody is
  // waiting for them, so they are answered here and nothing lands in the console.
  const quiet = (vt) => { for (const k of ['ready', 'finished', 'updateCallbackDone']) vt[k]?.catch(() => {}); };
  let slide = null;      // the slide that brought this page in, while it runs
  addEventListener('pagereveal', (e) => {
    const vt = e.viewTransition; if (!vt) return;
    quiet(vt); slide = vt;
    const from = yearOf(self.navigation?.activation?.from?.url), to = yearOf(location.href);
    if (from != null && to != null && from !== to) html.dataset.dir = to < from ? 'down' : 'up';
    vt.finished.catch(() => {}).finally(() => { if (slide === vt) slide = null; delete html.dataset.dir; });
  });
  addEventListener('pageswap', (e) => {
    if (!e.viewTransition) return;
    quiet(e.viewTransition);
    const next = e.activation?.entry?.url || '';
    if (!/\/(?:index\.html)?(?:[?#].*)?$/.test(next)) { e.viewTransition.skipTransition(); return; }      // not a page of the site: nothing to slide to
    const from = yearOf(location.href), to = yearOf(next);
    if (from != null && to != null && from !== to) html.dataset.dir = to < from ? 'down' : 'up';
  });

  // While a slide runs, Chromium and WebKit let nothing on the new page be pressed: a press lands on the page itself and would be lost.
  // People hop from ring to ring quickly. So the first touch ends the slide, and a press that fell on the page itself is kept for a
  // moment and goes to the link that turns up under it. It does not wait on the browser's word that the slide is over: engines differ there.
  const bare = (t) => t === html || t === document.body || t === document, pt = (ev) => (ev.changedTouches ? ev.changedTouches[0] : ev);
  let down = null, held = null, tries = 0, went = 0, shown = performance.now();
  addEventListener('pageshow', (e) => { if (e.persisted) { shown = performance.now(); went = 0; } });      // a page brought back by the back button may slide in too
  const give = () => {
    if (!held) return;
    const el = document.elementFromPoint(held[0], held[1]);
    if (!el || bare(el)) { if (++tries < 40) setTimeout(give, 30); else held = null; return; }      // nothing there yet: look again, for a little over a second
    const a = el.closest('a[href]'); held = null;
    if (a && !a.getAttribute('target')) { went = performance.now(); location.href = new URL(a.getAttribute('href'), location.href).href; }      // links that open another site wait for a press of their own
  };
  const onDown = (ev) => { const p = pt(ev); held = null; down = p && bare(ev.target) ? [p.clientX, p.clientY, performance.now()] : null; if (down && slide) slide.skipTransition(); };
  const onUp = (ev) => {
    if (went && performance.now() - went < 400) { if (ev.type === 'click') ev.preventDefault(); return; }      // this press has already gone to its link
    if (ev.type === 'click' && !bare(ev.target)) { held = null; return; }      // the click reached something by itself
    if (!slide && performance.now() - shown > 2000) return;      // long after the page came in: no slide is in the way
    const p = pt(ev); if (held || !p || !bare(ev.target)) return;
    if (down ? Math.hypot(p.clientX - down[0], p.clientY - down[1]) > 12 || performance.now() - down[2] > 700 : ev.type !== 'click') return;      // a drag or a long hold is not a press
    held = [p.clientX, p.clientY]; tries = 0; give();
  };
  for (const t of ['pointerdown', 'touchstart']) addEventListener(t, onDown, { capture: true, passive: true });      // engines differ in which of these reach the page under a slide
  for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, onUp, true);
  addEventListener('scroll', () => { held = null; }, { capture: true, passive: true });      // the page moved: what is under the finger now is not what was pressed
})();
