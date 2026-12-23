// The pages work without this file. It adds three things: typing your year on the first screen,
// the direction of the slide when you cross from one ring to the next, and sharing the card as a picture.
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const go2 = (href) => { if (self.DG_GO) self.DG_GO(href); else location.href = href; };      // DG_GO: a host page that shows the site inside one document
const warm = (href) => { if (self.DG_WARM) return self.DG_WARM(href); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l); };

// ---------- first screen: the four digits are a field
// Tapping it starts a fresh entry. The year that was there stays as a pale ghost until the first key, and the fourth digit opens the ring,
// because a phone's number pad has no Enter. The field starts empty and has no maxlength: a full field refuses every new key on iPhone.
const yi = document.getElementById('yi');
if (yi) {
  const NS = 'http://www.w3.org/2000/svg', svg = yi.ownerSVGElement, screen = svg.parentElement, txt = yi.querySelector('text.n9'), go = document.getElementById('go'), ask = document.getElementById('yq');
  const rot = +yi.dataset.rot * Math.PI / 180, sw = +yi.dataset.sw, adv = yi.dataset.adv.split(' ').map(Number), slots = yi.dataset.slots.split(' ').map((p) => p.split(',').map(Number));
  const Y0 = +yi.dataset.y0, Y1 = +yi.dataset.y1, base = (go.getAttribute('href') || 'y/1998/').replace(/\d{4}\/$/, '');
  const hrefOf = (y) => (y >= Y0 ? `${base}${y}/` : base.replace(/y\/$/, 'pith/'));       // before the first ring: the pith
  let last = txt.textContent, timer = 0, said = null, saidTimer = 0;
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', inputMode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', className: 'yi-input', value: '' });
  input.setAttribute('aria-label', '태어난 해 네 자리');
  input.setAttribute('enterkeyhint', 'go');
  screen.insertBefore(input, svg);      // ahead of the drawing in the page, so the Tab key reaches the field before the capsule beside it
  const place = () => { const a = yi.getBoundingClientRect(), b = screen.getBoundingClientRect(); if (!a.width) return; Object.assign(input.style, { left: a.left - b.left - 8 + 'px', top: a.top - b.top - 8 + 'px', width: a.width + 16 + 'px', height: a.height + 16 + 'px' }); };
  const show = (v) => {
    const xs = [], ys = [];
    [...v].forEach((d, i) => { const off = (sw - adv[+d]) / 2; xs.push((slots[i][0] + off * Math.cos(rot)).toFixed(2)); ys.push((slots[i][1] + off * Math.sin(rot)).toFixed(2)); });
    txt.setAttribute('x', xs.join(' ')); txt.setAttribute('y', ys.join(' ')); txt.textContent = v;
  };
  const setGo = (v) => { const ok = /^\d{4}$/.test(v) && +v <= Y1; go.classList.toggle('off', !ok); if (ok) { go.setAttribute('href', hrefOf(+v)); go.setAttribute('aria-label', `${v}년생의 나이테 보기`); } return ok; };
  // a year that has not grown yet: the question above the digits gives way to one line saying so, on the same curve
  const unsay = () => { clearTimeout(saidTimer); said?.remove(); said = null; ask?.classList.remove('out'); };
  const say = (v) => {
    const arc = (yi.dataset.arc || '').split(' '), tail = yi.dataset.late; if (arc.length < 5 || !tail) return;
    unsay();
    if (!svg.querySelector('#yn-arc')) { const p = document.createElementNS(NS, 'path'); p.id = 'yn-arc'; p.setAttribute('d', `M${arc[0]} ${arc[1]}A${arc[2]} ${arc[2]} 0 0 1 ${arc[3]} ${arc[4]}`); p.setAttribute('fill', 'none'); svg.appendChild(p); }
    said = document.createElementNS(NS, 'text'); said.id = 'yn'; said.setAttribute('class', 'pb'); said.setAttribute('font-size', '12.5'); said.setAttribute('fill', txt.getAttribute('fill') || 'currentColor'); said.setAttribute('role', 'status');
    const tp = document.createElementNS(NS, 'textPath'), num = document.createElementNS(NS, 'tspan');
    tp.setAttribute('href', '#yn-arc'); tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#yn-arc');
    num.setAttribute('class', 'n9'); num.setAttribute('font-size', '15'); num.textContent = v;
    tp.append(num, tail); said.appendChild(tp); svg.appendChild(said); ask?.classList.add('out');
    saidTimer = setTimeout(unsay, 3200);
  };
  const reset = () => { input.value = ''; yi.classList.remove('bad'); show(last); setGo(last); };
  input.addEventListener('focus', () => { clearTimeout(timer); input.value = ''; yi.classList.add('on', 'ghost'); });
  input.addEventListener('input', () => {
    const v = input.value.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '').slice(0, 4); if (input.value !== v) input.value = v;
    clearTimeout(timer); yi.classList.remove('bad');
    if (!v) { yi.classList.add('ghost'); show(last); setGo(last); return; }
    unsay(); yi.classList.remove('ghost'); show(v);
    if (v.length < 4) { go.classList.add('off'); return; }
    if (setGo(v)) { last = v; store.set('dg-year', v); const href = go.getAttribute('href'); warm(href); timer = setTimeout(() => { input.blur(); go2(href); }, 320); }   // long enough to see the fourth digit land
    else { yi.classList.add('bad'); say(v); timer = setTimeout(() => { reset(); if (document.activeElement === input) yi.classList.add('ghost'); }, 900); }
  });
  input.addEventListener('blur', () => { clearTimeout(timer); yi.classList.remove('on', 'ghost'); reset(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.length === 4 && !go.classList.contains('off')) { e.preventDefault(); clearTimeout(timer); const href = go.getAttribute('href'); input.blur(); go2(href); } });
  addEventListener('resize', place); addEventListener('pageshow', place); place(); document.fonts?.ready.then(place);
  const saved = store.get('dg-year'); if (/^\d{4}$/.test(saved || '') && +saved <= Y1) { last = saved; show(saved); setGo(saved); }
}

// ---------- crossing rings: the new page slides in from the side of the tree it lies on (browsers with view transitions)
// A slide that cannot run (the next address is a picture or a calendar file, or the browser gives up) rejects its promises: nobody is
// waiting for them, so they are answered here and nothing lands in the console.
const yearOf = (url) => { const m = /\/y\/(\d{4})\//.exec(url || ''); return m ? +m[1] : null; };
const quiet = (vt) => { for (const k of ['ready', 'finished', 'updateCallbackDone']) vt[k]?.catch(() => {}); };
addEventListener('pagereveal', (e) => {
  if (!e.viewTransition) return;
  quiet(e.viewTransition);
  const from = yearOf(self.navigation?.activation?.from?.url), to = yearOf(location.href);
  if (from != null && to != null && from !== to) document.documentElement.dataset.dir = to < from ? 'down' : 'up';
  // While the slide runs, Chromium and WebKit let nothing on the new page be pressed: a press lands on the page itself and would be lost.
  // People hop from ring to ring quickly. So the first touch ends the slide, and a press that fell on the page itself goes to the link under it.
  const vt = e.viewTransition, root = (t) => t === document.documentElement || t === document.body || t === document, pt = (ev) => (ev.changedTouches ? ev.changedTouches[0] : ev);
  let down = null, held = null, over = false, given = false;
  const give = (n = 0) => {
    const el = document.elementFromPoint(held[0], held[1]);
    if (root(el) && n < 12) { requestAnimationFrame(() => give(n + 1)); return; }      // the page under the slide answers a frame or two after the slide ends
    const a = el?.closest?.('a[href]');
    if (a && !a.getAttribute('target')) go2(new URL(a.getAttribute('href'), location.href).href);      // links that open another site wait for a press of their own
  };
  const onDown = (ev) => { const p = pt(ev); if (!p || !root(ev.target)) return; down = [p.clientX, p.clientY, ev.timeStamp]; if (!over) vt.skipTransition(); };
  const onUp = (ev) => {
    const p = pt(ev); if (given || !p || !root(ev.target)) return;
    if (down ? Math.hypot(p.clientX - down[0], p.clientY - down[1]) > 12 || ev.timeStamp - down[2] > 700 : ev.type !== 'click') return;      // a drag or a long hold is not a press
    given = true; held = [p.clientX, p.clientY]; if (over) give();
  };
  const DOWN = ['pointerdown', 'touchstart'], UP = ['pointerup', 'touchend', 'click'];      // engines differ in which of these still reaches the page under a slide
  for (const t of DOWN) addEventListener(t, onDown, { capture: true, passive: true }); for (const t of UP) addEventListener(t, onUp, true);
  vt.finished.catch(() => {}).finally(() => {
    over = true; delete document.documentElement.dataset.dir; if (held) give();
    setTimeout(() => { for (const t of DOWN) removeEventListener(t, onDown, true); for (const t of UP) removeEventListener(t, onUp, true); }, 900);      // a press begun under the slide may end after it
  });
});
addEventListener('pageswap', (e) => {
  if (!e.viewTransition) return;
  quiet(e.viewTransition);
  const next = e.activation?.entry?.url || '';
  if (!/\/(?:index\.html)?(?:[?#].*)?$/.test(next)) { e.viewTransition.skipTransition(); return; }      // not a page of the site: nothing to slide to
  const from = yearOf(location.href), to = yearOf(next);
  if (from != null && to != null && from !== to) document.documentElement.dataset.dir = to < from ? 'down' : 'up';
});

// ---------- the card: where the device can share a picture, share it; elsewhere the link simply opens the picture
// The picture is fetched ahead, because a phone only lets a page open the share sheet straight from the tap.
const cardLink = document.querySelector('a[href$="card.png"]');
if (cardLink && navigator.canShare) {
  let file = null;
  const get = async () => { const blob = await (await fetch(cardLink.getAttribute('href'))).blob(), f = new File([blob], 'donggap.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) file = f; };
  const idle = self.requestIdleCallback || ((fn) => setTimeout(fn, 600));
  const start = () => idle(() => { get().catch(() => {}); });
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
  cardLink.addEventListener('click', (e) => {
    if (e.defaultPrevented || !file) return;
    e.preventDefault();
    navigator.share({ files: [file], title: document.title }).catch((err) => { if (err?.name !== 'AbortError') location.href = cardLink.getAttribute('href'); });
  });
}
