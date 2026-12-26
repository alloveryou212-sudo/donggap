// The pages work without this file. It adds: typing your year on the first screen, sharing the card as a picture,
// finding a name on the 이름 찾기 page, and under a year's names drawing another name of the same age, setting another year beside this one and keeping the year.
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const go2 = (href) => { if (self.DG_GO) self.DG_GO(href); else location.href = href; };      // DG_GO: a host page that shows the site inside one document
// words with numbers in them: every run of digits is set in the digits' own face (.n), as the pages set them
const fill = (el, text) => { el.textContent = ''; for (const part of String(text).split(/(\d[\d,]*)/)) { if (!part) continue; if (/^\d/.test(part)) { const n = document.createElement('span'); n.className = 'n'; n.textContent = part; el.append(n); } else el.append(part); } return el; };
const tpl = (text, o) => text.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const digits = (v) => v.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '').slice(0, 4);
const warm = (href) => { if (self.DG_WARM) return self.DG_WARM(href); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l); };

// ---------- first screen: the four digits are a field
// Tapping it starts a fresh entry. The year that was there stays as a pale ghost until the first key, and the fourth digit opens the ring,
// because a phone's number pad has no Enter. The field starts empty and has no maxlength: a full field refuses every new key on iPhone.
// Until a visitor has typed a year of their own the digits are only an example: a line beside the question says they can be changed,
// and the capsule next to them asks for a year instead of opening the example's ring.
const yi = document.getElementById('yi');
if (yi) {
  const NS = 'http://www.w3.org/2000/svg', svg = yi.ownerSVGElement, screen = svg.parentElement, txt = yi.querySelector('text.n9'), go = document.getElementById('go'), ask = document.getElementById('yq'), hint = document.getElementById('yh'), boxes = [...yi.querySelectorAll('rect')];
  const rot = +yi.dataset.rot * Math.PI / 180, sw = +yi.dataset.sw, adv = yi.dataset.adv.split(' ').map(Number), slots = yi.dataset.slots.split(' ').map((p) => p.split(',').map(Number));
  const Y0 = +yi.dataset.y0, Y1 = +yi.dataset.y1, base = (go.getAttribute('href') || 'y/1998/').replace(/\d{4}\/$/, '');
  const hrefOf = (y) => (y >= Y0 ? `${base}${y}/` : base.replace(/y\/$/, 'pith/'));       // before the first ring: the pith
  let last = txt.textContent, timer = 0, said = null, saidTimer = 0, example = true;      // example: the year on show is the page's own, not one the visitor typed
  const LATE_MS = 2200;      // how long a year that has not grown stays on show, with the line that says so
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', inputMode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', className: 'yi-input', value: '' });
  input.setAttribute('aria-label', '태어난 해 네 자리. 네 자리를 넣으면 바로 열립니다');
  input.setAttribute('enterkeyhint', 'go');
  screen.insertBefore(input, svg);      // ahead of the drawing in the page, so the Tab key reaches the field before the capsule beside it
  const told = document.createElement('p'); told.className = 'vh'; told.setAttribute('role', 'status'); screen.insertBefore(told, svg);      // there from the start and empty: a reader announces what is put into it later
  const hintOn = () => { if (hint) hint.setAttribute('visibility', example && !said ? 'visible' : 'hidden'); };
  const mark = (n) => boxes.forEach((b, i) => b.classList.toggle('cur', i === n));      // the box the next digit goes into
  const place = () => { const a = yi.getBoundingClientRect(), b = screen.getBoundingClientRect(); if (!a.width) return; Object.assign(input.style, { left: a.left - b.left - 8 + 'px', top: a.top - b.top - 8 + 'px', width: a.width + 16 + 'px', height: a.height + 16 + 'px' }); };
  const show = (v) => {
    const xs = [], ys = [];
    [...v].forEach((d, i) => { const off = (sw - adv[+d]) / 2; xs.push((slots[i][0] + off * Math.cos(rot)).toFixed(2)); ys.push((slots[i][1] + off * Math.sin(rot)).toFixed(2)); });
    txt.setAttribute('x', xs.join(' ')); txt.setAttribute('y', ys.join(' ')); txt.textContent = v;
  };
  const setGo = (v) => { const ok = /^\d{4}$/.test(v) && +v <= Y1; go.classList.toggle('off', !ok); if (ok) { go.setAttribute('href', hrefOf(+v)); go.setAttribute('aria-label', `${v}년생의 나이테 보기`); } return ok; };
  // a year that has not grown yet: the question above the digits gives way to one line saying so, on the same curve
  const unsay = () => { clearTimeout(saidTimer); said?.remove(); said = null; told.textContent = ''; ask?.classList.remove('out'); hintOn(); };
  const say = (v) => {
    const arc = (yi.dataset.arc || '').split(' '), tail = yi.dataset.late; if (arc.length < 5 || !tail) return;
    unsay();
    if (!svg.querySelector('#yn-arc')) { const p = document.createElementNS(NS, 'path'); p.id = 'yn-arc'; p.setAttribute('d', `M${arc[0]} ${arc[1]}A${arc[2]} ${arc[2]} 0 0 1 ${arc[3]} ${arc[4]}`); p.setAttribute('fill', 'none'); svg.appendChild(p); }
    said = document.createElementNS(NS, 'text'); said.id = 'yn'; said.setAttribute('class', 'pb'); said.setAttribute('font-size', '12.5'); said.setAttribute('fill', txt.getAttribute('fill') || 'currentColor'); said.setAttribute('aria-hidden', 'true');
    const tp = document.createElementNS(NS, 'textPath'), num = document.createElementNS(NS, 'tspan');
    tp.setAttribute('href', '#yn-arc'); tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#yn-arc');
    num.setAttribute('class', 'n9'); num.setAttribute('font-size', '15'); num.textContent = v;
    tp.append(num, tail); said.appendChild(tp); svg.appendChild(said); ask?.classList.add('out'); hintOn(); told.textContent = v + tail;
    saidTimer = setTimeout(unsay, LATE_MS + 200);      // goes when the refused digits go (the timer below takes it down a moment sooner)
  };
  const reset = () => { input.value = ''; yi.classList.remove('bad'); show(last); setGo(last); mark(document.activeElement === input ? 0 : -1); };
  input.addEventListener('focus', () => { clearTimeout(timer); input.value = ''; yi.classList.add('on', 'ghost'); mark(0); });
  input.addEventListener('input', () => {
    const v = input.value.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '').slice(0, 4); if (input.value !== v) input.value = v;
    clearTimeout(timer); yi.classList.remove('bad');
    if (!v) { yi.classList.add('ghost'); show(last); setGo(last); mark(0); return; }
    unsay(); yi.classList.remove('ghost'); show(v); mark(v.length);
    if (v.length < 4) { go.classList.add('off'); return; }
    if (setGo(v)) { last = v; example = false; hintOn(); store.set('dg-year', v); dispatchEvent(new Event('dg-year')); const href = go.getAttribute('href'); warm(href); timer = setTimeout(() => { input.blur(); go2(href); }, 320); }   // long enough to see the fourth digit land
    else { yi.classList.add('bad'); mark(0); say(v); input.value = ''; timer = setTimeout(() => { unsay(); reset(); if (document.activeElement === input) yi.classList.add('ghost'); }, LATE_MS); }      // the field is emptied at once, so the next key starts a new year; the refused digits and their line leave together
  });
  input.addEventListener('blur', () => { clearTimeout(timer); yi.classList.remove('on', 'ghost'); reset(); mark(-1); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.length === 4 && !go.classList.contains('off')) { e.preventDefault(); clearTimeout(timer); const href = go.getAttribute('href'); input.blur(); go2(href); } });
  addEventListener('resize', place); addEventListener('pageshow', place); place(); document.fonts?.ready.then(place);
  // the capsule beside an example year asks for the visitor's own: it puts the cursor in the field (a remembered or typed year opens its ring)
  go.addEventListener('click', (e) => { if (example && !e.defaultPrevented && !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); input.focus(); } });
  const recall = () => { const saved = store.get('dg-year'); if (/^\d{4}$/.test(saved || '') && +saved <= Y1 && document.activeElement !== input) { last = saved; example = false; show(saved); setGo(saved); hintOn(); } };      // a year typed before, or kept with the button under a year's names
  recall(); addEventListener('dg-year', recall);
  hintOn();
}

// ---------- the card: where the device can share a picture, share it with the page's address; elsewhere the press saves the picture
// The picture is fetched ahead, because a phone only lets a page open the share sheet straight from the tap: when the card's slice comes into view.
// A year's page links its card twice (the capsule on the drawing, the row under the names): both share the same picture.
for (const cardLink of document.querySelectorAll('a[href$="card.png"]')) {
  const year = document.querySelector('main')?.dataset.year || '', fname = `동갑내기-${year || '카드'}.png`, inFrame = !!self.DG_GO;      // inFrame: a host page shows the site inside one document and answers the link itself
  const save = () => cardLink.setAttribute('download', fname);
  if (inFrame) { /* the host shows the card on a page of its own */ }
  else if (!navigator.canShare) save();
  else {
    let file = null, asked = false;
    const get = async () => { const blob = await (await fetch(cardLink.getAttribute('href'))).blob(), f = new File([blob], fname, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) file = f; else save(); };
    const start = () => { if (asked) return; asked = true; get().catch(() => {}); };
    const near = cardLink.closest('.screen');
    if (near && 'IntersectionObserver' in self) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' }); io.observe(near); }
    else if (document.readyState === 'complete') start(); else addEventListener('load', start);
    cardLink.addEventListener('pointerdown', start, { passive: true });
    cardLink.addEventListener('click', (e) => {
      if (e.defaultPrevented || !file) return;
      e.preventDefault();
      navigator.share({ files: [file], title: document.title, text: document.title, url: location.href.split('#')[0] }).catch((err) => { if (err?.name !== 'AbortError') location.href = cardLink.getAttribute('href'); });
    });
  }
}

// ---------- 이름 찾기: one field over every name on the tree
// The names come as one file (name, address, year, kind), asked for when the field is first touched. A year typed in the field offers its ring.
// A host page that shows the site inside one document puts this page in after the script has run: it says so with a 'dg-page' event.
const find = () => {
  const fq = document.getElementById('fq'); if (!fq || fq.dataset.on) return; fq.dataset.on = '1';
  const input = document.getElementById('fi'), out = document.getElementById('fs'), list = document.getElementById('fr');
  const kinds = fq.dataset.kinds.split('|'), say = JSON.parse(fq.dataset.say), Y0 = +fq.dataset.y0, Y1 = +fq.dataset.y1, MAX = 30;
  const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
  const slug = (n) => n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');      // a name's address, where the file leaves it out (scripts/build.mjs writes it only when it differs)
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let ix = null, loading = null, timer = 0;
  const load = () => loading || (loading = new Promise((res, rej) => {
    self.DG_IX = (text) => { ix = text.split('\n').map((l) => { const [n, id, y, k, g] = l.split('\t'), at = id || slug(n); return { n, id: at, gr: g || at, y: +y, k: kinds[+k] || '', key: norm(n) }; }); res(ix); };
    const s = document.createElement('script'); s.async = true; s.src = fq.dataset.ix; s.onerror = () => { loading = null; s.remove(); rej(new Error('load')); }; document.head.appendChild(s);
  }));
  const yearOf = (y) => (y < 0 ? `${say.bce}${-y}${say.born}` : `${y}${say.born}`);
  const item = (href, name, meta, gr) => { const li = el('li'), a = el('a', 'nm', name); a.setAttribute('href', href); li.append(a); if (meta) { const m = el('span', 'mt'), s = el('span', '', meta); if (gr && say.gr && fq.dataset.src) { const x = el('a', 'x', say.gr); x.setAttribute('href', `${fq.dataset.src}/e/${encodeURIComponent(gr)}`); x.target = '_blank'; x.rel = 'noopener'; s.append(' · ', x); } m.append(s); li.append(m); } return li; };      // a name found: its year and kind, and its page at GenRank
  const render = () => {
    const raw = input.value.trim(), q = norm(raw); list.textContent = '';
    if (!q) { out.textContent = ''; return; }
    if (!ix) { out.textContent = say.wait; return; }
    const rowsOut = [];
    if (/^\d{4}$/.test(raw)) { const y = +raw; if (y >= Y0 && y <= Y1) rowsOut.push(item(`../y/${y}/`, `${y}${say.ring}`, '')); else if (y < Y0) rowsOut.push(item('../pith/', say.pith, '')); }
    const exact = [], head = [], rest = [];
    for (const x of ix) { const at = x.key.indexOf(q); if (at < 0) continue; (x.key === q ? exact : at === 0 ? head : rest).push(x); }
    const hits = [...exact, ...head, ...rest];
    for (const x of hits.slice(0, MAX)) rowsOut.push(item(`../n/${x.id}/`, x.n, `${yearOf(x.y)} · ${x.k}`, x.gr));
    list.append(...rowsOut);
    out.textContent = hits.length ? `${hits.length.toLocaleString('en-US')}${hits.length > MAX ? say.more : say.some}` : rowsOut.length ? '' : say.none;
  };
  const ask = () => { clearTimeout(timer); timer = setTimeout(render, 70); if (!ix) load().then(render, () => { out.textContent = say.fail; }); };
  input.addEventListener('focus', () => { load().catch(() => {}); });
  input.addEventListener('input', ask);
  fq.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); render(); const first = list.querySelector('a'); if (first) go2(first.getAttribute('href')); });
  const q0 = new URLSearchParams(location.search).get('q'); if (q0) { input.value = q0; ask(); }
};
find(); addEventListener('dg-page', find);

// ---------- under a year's names: one name to start with, another year beside this one, the year kept
// A host page that shows the site inside one document puts the page in after this script has run: each part looks again on 'dg-page'.
const ring = () => {
  // 다른 동갑 뽑기: another name of the ring, no name twice until all have had their turn
  const pick = document.getElementById('pick'), pk = document.getElementById('pk');
  if (pick && pk && pick.dataset.pick && !pick.dataset.on) {
    pick.dataset.on = '1';
    const D = JSON.parse(pick.dataset.pick), say = JSON.parse(pick.dataset.say), year = document.querySelector('main')?.dataset.year || '', lead = pick.querySelector('.k'), nm = pick.querySelector('.nm'), mt = pick.querySelector('.mt');
    let cur = 0, bag = [];
    const show = (i) => {
      const [n, id, ki, b, cat, r, g] = D.names[i];
      lead.textContent = tpl(say.lead, { v: D.kinds[ki][1] }); nm.textContent = n; nm.setAttribute('href', `../../n/${id}/`);
      const when = fill(document.createElement('span'), tpl(say.born, { y: year, b })), a = fill(document.createElement('a'), tpl(say.rank, { c: cat, r }));
      a.className = 'x'; a.href = D.src + g; a.target = '_blank'; a.rel = 'noopener'; mt.textContent = ''; mt.append(when, a);
      pick.classList.remove('go'); void pick.offsetWidth; pick.classList.add('go');
    };
    pk.hidden = false;
    pk.addEventListener('click', () => {
      if (!bag.length) { bag = D.names.map((_, i) => i).filter((i) => i !== cur); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      cur = bag.pop(); show(cur);
    });
  }
  // 다른 해와 견주기: how far apart two rings are, whether they share an animal (띠동갑) or a whole name of the year (환갑), and what stands on the other ring
  const cmp = document.getElementById('cmp');
  if (cmp && !cmp.dataset.on) {
    cmp.dataset.on = '1';
    const input = document.getElementById('ci'), out = document.getElementById('co'), form = cmp.querySelector('form'), say = JSON.parse(cmp.dataset.say), A = +cmp.dataset.year, Y0 = +cmp.dataset.y0, Y1 = +cmp.dataset.y1, cnt = cmp.dataset.cnt.split(',').map(Number), animals = say.animals.split(' '), first = out.textContent;
    const line = (text) => fill(document.createElement('span'), text);
    const render = () => {
      const v = digits(input.value); if (input.value !== v) input.value = v;
      out.textContent = '';
      if (v.length < 4) { out.textContent = first; return; }
      const B = +v;
      if (B < Y0 || B > Y1) { out.append(line(say.range)); return; }
      const d = Math.abs(A - B), k = cnt[B - Y0], parts = [];
      if (!d) parts.push(say.same);
      else {
        parts.push(tpl(B < A ? say.older : say.younger, { y: B, d }));
        if (d === 60) parts.push(tpl(say.hwan, { o: Math.min(A, B), n: Math.max(A, B) })); else if (d % 12 === 0) parts.push(tpl(say.ddi, { a: animals[(((B - 4) % 12) + 12) % 12] }));
        parts.push(tpl(k ? say.ring : say.none, { y: B, k }));
      }
      out.append(line(parts.join(' ')));
      if (d) { const a = fill(document.createElement('a'), tpl(say.open, { y: B })); a.className = 'cap'; a.setAttribute('href', `../${B}/`); out.append(a); warm(`../${B}/`); }
    };
    input.addEventListener('input', render);
    form.addEventListener('submit', (e) => { e.preventDefault(); render(); const a = out.querySelector('a.cap'); if (a) go2(a.getAttribute('href')); });
  }
  // 이 해 기억해 두기: the year the first screen opens on next time
  const keep = document.getElementById('keep');
  if (keep && !keep.dataset.on) {
    keep.dataset.on = '1';
    const say = JSON.parse(keep.dataset.say), y = keep.dataset.year, mark = () => { const on = store.get('dg-year') === y; keep.textContent = on ? say.kept : say.keep; keep.classList.toggle('on', on); keep.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    keep.hidden = false; mark();
    keep.addEventListener('click', () => { store.set('dg-year', y); mark(); dispatchEvent(new Event('dg-year')); });
  }
};
ring(); addEventListener('dg-page', ring);

// ---------- first page: the year kept on this device, and what the week changed on its ring
const mine = () => {
  const el = document.getElementById('mine'); if (!el) return;
  const y = store.get('dg-year') || '';
  if (!/^\d{4}$/.test(y) || +y < +el.dataset.y0 || +y > +el.dataset.y1) { el.hidden = true; return; }
  const say = JSON.parse(el.dataset.say), chg = JSON.parse(el.dataset.chg)[y], parts = [tpl(say.kept, { y })];
  if (el.dataset.since === '1') parts.push(chg ? tpl(say.chg, { a: chg[0], b: chg[1] }) : say.same);
  fill(el, parts.join(' '));
  const a = fill(document.createElement('a'), tpl(say.open, { y })); a.className = 'cap'; a.setAttribute('href', `y/${y}/`); el.append(' ', a); el.hidden = false;
};
mine(); addEventListener('dg-year', mine); addEventListener('pageshow', mine);
