// 우리 나이테 on the first page, in the browser: people are put on one tree, one year at a time.
// The tree lives on this device (localStorage) and in the link (#we=호칭.해-호칭.해); nothing is sent anywhere.
// Everything it shows comes with this script: names per year, the best-ranked names of each year, what the week changed.
import { gz } from './ganzhi.js';
import { drawWe, WE_VIEW, WE_WIDE, swatch } from './we-draw.js';
import { findsOf, tpl, eun } from './we-finds.js';

const D = /*WE*/null;      // { Y0, Y1, by, top: { year: [[name, id], ..] }, chg: { year: [new, left] }, site }
const MAX = 8;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* private mode */ } } };
// words with numbers or 한자 in them: digits go in the digits' face (.n), 한자 in the serif (.hj), as the pages set them
const fill = (el, text) => { el.textContent = ''; for (const part of String(text).split(/(\d[\d,]*|[\u4e00-\u9fff]+)/)) { if (!part) continue; if (/^\d/.test(part) || /^[\u4e00-\u9fff]/.test(part)) { const n = document.createElement('span'); n.className = /^\d/.test(part) ? 'n' : 'hj'; n.textContent = part; el.append(n); } else el.append(part); } return el; };
const digits = (v) => v.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '').slice(0, 4);
const clean = (who) => String(who || '').replace(/[.\-\s#&=<>"']+/g, '').slice(0, 6);
const parse = (s) => String(s || '').split('-').map((x) => { const i = x.lastIndexOf('.'); let who = ''; try { who = clean(decodeURIComponent(x.slice(0, i))); } catch { /* a broken link */ } return { who, y: +x.slice(i + 1), w: 1 }; }).filter((p) => p.who && Number.isInteger(p.y) && p.y >= D.Y0 && p.y <= D.Y1).slice(0, MAX);
const pack = (people) => people.map((p) => `${encodeURIComponent(p.who)}.${p.y}`).join('-');
const fromHash = () => { const m = /[#&]we=([^&]*)/.exec(location.hash || ''); return m ? parse(m[1]) : []; };

function mount(el) {
  if (el.dgWe) return; el.dgWe = true;
  const say = JSON.parse(el.dataset.say), root = el.dataset.root || './', q = (s) => el.querySelector(s);
  const cv = q('canvas'), ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  const head = q('#weh'), sub = q('#wes'), week = q('#wew'), banner = q('#web'), bannerText = q('#webt'), ask = q('#weq'), form = q('#wef'), yIn = q('#wey'), nIn = q('#wen'), status = q('#wer');
  const list = q('#wel'), finds = q('#wed'), acts = q('#wek'), told = q('#wem'), chips = [...el.querySelectorAll('[data-who]')], ROLES = chips.map((c) => c.dataset.who), other = q('[data-other]');
  const still = !!(self.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let people = [], mode = '', pick = null, colour = 1, armOn = 0, sheen = 0.6, spin = 0, raf = 0, last = 0, queue = [], inked = false;
  // who the next year is for: the chip the visitor pressed, or the first role nobody on the tree has yet
  const mine = () => (mode === 'ex' ? [] : people);
  const role = () => clean(nIn.value) || pick || (mine().length ? ROLES.find((r) => !people.some((p) => p.who === r)) || ROLES[ROLES.length - 1] : say.me);

  // ---------- the drawing
  const paint = () => {
    if (!ctx) return;
    const w = cv.clientWidth || WE_VIEW.W, h = cv.clientHeight || WE_VIEW.H, V = w / h > 0.9 ? WE_WIDE : WE_VIEW;      // a square box (a wide screen) holds the whole tree
    const dpr = Math.min(3, self.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(w * V.H / V.W * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.setTransform(W / V.W, 0, 0, W / V.W, 0, 0);
    drawWe(ctx, { ...V, Y0: D.Y0, Y1: D.Y1, by: D.by, text: inked, people: people.map((p) => ({ who: p.who, y: p.y, w: p.w, names: (D.top[p.y] || []).slice(0, 2).map((t) => t[0]) })), colour, armOn, armYear: people.length ? people[people.length - 1].y : null, sheen });
  };
  const frame = (now) => {
    raf = 0; const dt = Math.min(64, now - (last || now)); last = now; let busy = false;
    const ease = (v, to, tau) => { if (still) return to; const n = v + (to - v) * (1 - Math.exp(-dt / tau)); if (Math.abs(to - n) < 0.002) return to; busy = true; return n; };
    colour = ease(colour, people.length ? 0 : 1, 420); armOn = ease(armOn, people.length ? 1 : 0, 520);
    for (const p of people) p.w = ease(p.w, 1, 360);
    if (spin > 0 && !still) { spin -= dt; sheen += dt * 0.0019 * Math.min(1, spin / 900 + 0.2); busy = true; }
    paint(); if (busy) kick(); else last = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  // ---------- what the tree says about the people on it
  const dotOf = (y) => { const s = swatch(y), i = document.createElement('i'); i.className = 'sw'; i.style.background = s.bg; if (s.rim) i.classList.add('rim'); return i; };
  const rowOf = (p, i, fixed) => {
    const g = gz(p.y), li = document.createElement('li'), k = D.by[p.y - D.Y0] || 0, tops = (D.top[p.y] || []).slice(0, 2), chg = D.chg[p.y];
    const who = document.createElement('span'); who.className = 'k'; who.append(dotOf(p.y), p.who);
    const yr = fill(document.createElement('b'), `${p.y}년 ${g.stem}${g.branch} · ${g.animal}띠`); yr.className = 'nm';
    const mt = document.createElement('span'); mt.className = 'mt';
    if (k) { mt.append(say.same + ' '); tops.forEach(([n, id], j) => { if (j) mt.append(' · '); const a = document.createElement('a'); a.setAttribute('href', `${root}n/${id}/`); a.textContent = n; mt.append(a); }); if (k > tops.length) mt.append(fill(document.createElement('span'), tpl(say.more, { n: k - tops.length }))); } else mt.append(say.none);
    if (chg) mt.append(fill(document.createElement('span'), ' · ' + tpl(say.week, { a: chg[0], b: chg[1] })));
    const ac = document.createElement('span'); ac.className = 'ac';
    const open = document.createElement('a'); open.className = 'cap'; open.setAttribute('href', `${root}y/${p.y}/`); open.setAttribute('aria-label', tpl(say.openAll, { y: p.y })); open.textContent = say.open;
    const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'cap'; rm.dataset.rm = i; rm.textContent = say.rm; rm.setAttribute('aria-label', `${p.who} ${say.rm}`);
    const ln = document.createElement('span'); ln.className = 'ln';
    ac.append(open); if (!fixed) ac.append(rm); ln.append(yr, ac); li.append(who, ln, mt); return li;
  };
  const note = (text) => { fill(status, text || ''); status.hidden = !text; };
  const asking = () => { const r = role(); fill(ask, mine().length || r !== say.me ? tpl(say.q1, { who: eun(r) }) : say.q0); for (const c of chips) c.setAttribute('aria-pressed', String(!nIn.value && c.dataset.who === r)); };
  const render = () => {
    const ex = mode === 'ex', n = ex ? 0 : people.length, lp = people[people.length - 1];      // the example is nobody's tree: the page still asks its first question
    if (!n) { fill(head, say.h0); fill(sub, ex ? say.exb : say.s0); }
    else if (n === 1) { const g = gz(lp.y); fill(head, tpl(say.h1, { y: lp.y, adj: g.el.adj, animal: g.animal })); fill(sub, lp.who === say.me ? say.s1me : tpl(say.s1, { who: lp.who })); }
    else { fill(head, say.h2); fill(sub, tpl(say.s2, { n })); }
    el.dataset.n = n; el.dataset.mode = mode;
    banner.hidden = mode !== 'got'; if (!banner.hidden) fill(bannerText, tpl(say.got, { n: people.length }));
    list.textContent = ''; people.forEach((p, i) => list.append(rowOf(p, i, ex))); list.hidden = !people.length;
    finds.textContent = ''; for (const [, a, b, text] of findsOf(people, say, D.by, D.Y0, D.Y1)) { const li = document.createElement('li'), t = document.createElement('span'); li.append(dotOf(a), dotOf(b), fill(t, text)); finds.append(li); } finds.hidden = !finds.children.length;
    { const seen = new Set(); let a = 0, b = 0; for (const p of people) { if (seen.has(p.y)) continue; seen.add(p.y); const c = D.chg[p.y]; if (c) { a += c[0]; b += c[1]; } } week.hidden = !(n && (a || b)); if (!week.hidden) fill(week, tpl(say.wk, { a, b })); }
    for (const b of acts.querySelectorAll('[data-act]')) b.hidden = b.dataset.act === 'ex' ? n > 0 || ex : !n;
    acts.hidden = ex;
    for (const c of chips) c.hidden = !n && c.dataset.who !== say.me;
    if (!n) nIn.value = ''; nIn.hidden = !n || !nIn.value; other.hidden = !n || !nIn.hidden; told.hidden = true; asking();
    if (cv) cv.setAttribute('aria-label', people.length ? tpl(say.alt, { list: people.map((p) => `${p.who} ${p.y}`).join(', ') }) : say.alt0);
  };
  const save = () => {
    if (mode) return;      // a tree that came by link, or the example, is not this device's tree until its visitor keeps or changes it
    store.set('dg-we', people.length ? pack(people) : '0');      // '0': emptied on purpose, so the year kept on a ring's page does not put 나 back
    const me = people.find((p) => p.who === say.me); if (me) { store.set('dg-year', String(me.y)); dispatchEvent(new Event('dg-year')); }
    if (!self.DG_GO && self.history && history.replaceState) history.replaceState(null, '', people.length ? `#we=${pack(people)}` : location.pathname + location.search);
  };
  const add = (who, y) => {
    if (mode === 'ex') people = [];      // the example makes room for the visitor's own tree
    if (people.length >= MAX) { note(tpl(say.full, { n: MAX })); return false; }
    if (!people.length) colour = 1;      // the first ring: the whole tree shows its colours once more, then the lights go off
    mode = ''; queue = [];
    people.push({ who, y, w: still ? 1 : 0 }); spin = 2600; save(); render(); kick(); return true;
  };
  const submit = () => {
    const v = digits(yIn.value); if (v.length !== 4) { note(say.need); return; }
    const y = +v; if (y < D.Y0) { note(tpl(say.old, { y0: D.Y0 })); yIn.value = ''; return; } if (y > D.Y1) { note(tpl(say.young, { y1: D.Y1 })); yIn.value = ''; return; }
    const who = role();
    yIn.value = ''; nIn.value = ''; pick = null; note('');
    if (add(who, y)) { yIn.blur(); nIn.blur(); }      // the keys go away, and the whole tree is in view while the ring opens
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  yIn.addEventListener('input', () => { const v = digits(yIn.value); if (yIn.value !== v) yIn.value = v; note(''); if (v.length === 4) submit(); });      // a phone's number pad has no Enter: the fourth digit puts the ring on
  for (const c of chips) c.addEventListener('click', () => { pick = c.dataset.who; nIn.value = ''; nIn.hidden = true; other.hidden = false; asking(); yIn.focus(); });
  nIn.addEventListener('input', () => { const v = clean(nIn.value); if (nIn.value !== v) nIn.value = v; pick = null; asking(); });
  other.addEventListener('click', () => { other.hidden = true; nIn.hidden = false; nIn.focus(); });
  nIn.addEventListener('blur', () => { if (!nIn.value) { nIn.hidden = true; other.hidden = mine().length === 0; } });
  nIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); yIn.focus(); } });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (!b || mode === 'ex') return; mode = ''; people.splice(+b.dataset.rm, 1); save(); render(); kick(); });
  const example = () => { queue = parse(el.dataset.ex); people = []; mode = 'ex'; pick = null; if (still) { people = queue.splice(0); colour = 0; armOn = 1; render(); paint(); return; } const step = () => { const p = queue.shift(); if (!p || mode !== 'ex') return; people.push({ ...p, w: still ? 1 : 0 }); spin = 2200; render(); kick(); if (queue.length) setTimeout(step, still ? 0 : 460); }; step(); };
  const share = () => {
    const base = D.site ? `https://${D.site}/` : location.origin + location.pathname, url = `${base}#we=${pack(people)}`, text = tpl(say.shareText, { n: people.length });
    const done = (t) => { fill(told, t); told.hidden = false; };
    const copy = () => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url).then(() => done(say.copied), () => done(tpl(say.link, { url }))) : done(tpl(say.link, { url })));
    if (navigator.share && !self.DG_GO) navigator.share({ title: say.shareTitle, text, url }).then(() => done(say.sent), (err) => { if (!err || err.name !== 'AbortError') copy(); }); else copy();
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'share') share();
    else if (act === 'clear' || act === 'new') { queue = []; mode = ''; people = []; pick = null; save(); render(); kick(); if (act === 'new') yIn.focus(); }
    else if (act === 'keep') { mode = ''; save(); render(); }
    else if (act === 'ex') example();
  });
  if (cv) cv.addEventListener('click', () => yIn.focus());

  // ---------- where the tree comes from: the link, this device, or the year kept earlier
  const load = () => {
    const got = fromHash(), raw = store.get('dg-we'), mine0 = parse(raw), kept = raw === '0' ? 0 : +(store.get('dg-year') || 0);
    queue = [];
    if (got.length && pack(got) !== pack(mine0)) { people = got; mode = 'got'; }
    else if (mine0.length) { people = mine0; mode = ''; }
    else if (kept >= D.Y0 && kept <= D.Y1) { people = [{ who: say.me, y: kept, w: 1 }]; mode = ''; }
    else { people = []; mode = ''; }
    colour = people.length ? 0 : 1; armOn = people.length ? 1 : 0; render(); paint();
    return raw === null && !people.length;      // nothing was ever put here: the example may show itself
  };
  el.classList.add('on');
  const fresh = load();
  addEventListener('hashchange', () => { if (fromHash().length) load(); });
  addEventListener('resize', paint);
  // a canvas does not wait for a font: the names are written once the page's faces have come (or have failed to)
  const ink = () => { inked = true; paint(); };
  if (document.fonts && document.fonts.load) Promise.all(['900 16px "DG Gothic"', '900 16px "DG Serif"', '900 16px "DG Digits"'].map((f) => document.fonts.load(f, '가1甲'))).then(ink, ink); else ink();
  if (!people.length && !still) { spin = 1800; kick(); }
  // a first visit: the tree stands in its colours for a moment, then the example comes on ring by ring (unless the visitor is already typing)
  if (fresh) setTimeout(() => { if (!people.length && !mode && document.activeElement !== yIn && !yIn.value) example(); }, still ? 0 : 1300);
  el.dgWePaint = paint;
  self.DG_WE = { state: () => ({ people: people.map((p) => ({ who: p.who, y: p.y })), mode, inked }) };      // for the checks
}
const boot = () => { const el = document.getElementById('we'); if (!el || !D) return; if (el.dgWe) { if (el.dgWePaint) el.dgWePaint(); } else mount(el); };      // a page that comes back into view is painted again: its width may have changed while it was away
boot(); addEventListener('dg-page', boot);
