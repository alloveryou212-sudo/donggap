// 한류 나이테, 생일 자정: at 0:00 Korean time on a birthday a ring of the tree lights up.
// Two kinds of tree. A star's own tree: the ring of the new year closes round it. A group's tree: each member stands on the ring of the year
// they were born, that ring takes the light on their birthday, and on the day the group began the whole tree grows a ring.
// Everything happens on this device: the people and the trees come in two files, a fan's nickname and birth year stay in localStorage
// (or travel in the link a fan chooses to send), and the moment is told by the clock. Nothing is asked of a server at midnight, so it does
// not matter how many people are watching.
import { famOf, scaleOf, specOf, drawTree, drawCard, REACH } from './draw.js';
import { LANGS } from './lang.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } } };
const reduced = Q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const DAY = 86400e3, KST = 9 * 3600e3, WRAP = reduced ? 500 : 7000, COUNT = 10e3, FANLIGHT = reduced ? 300 : 1600;
let LANG = [Q.get('lang'), store.get('dg-lang'), ...(navigator.languages || [navigator.language || 'ko']).map((l) => l.toLowerCase().split('-')[0].replace(/^in$/, 'id'))].find((l) => l && LANGS[l]) || 'en';
const t = () => LANGS[LANG];

// ---------- time: Korean midnight, told by the server's clock when it can be read
let skew = 0, shift = 0, pv = null;      // pv: a preview of a midnight { at, t0, from }
const realNow = () => Date.now() + skew + shift;
const clock = () => (pv ? pv.from + (performance.now() - pv.t0) : realNow());
const kst = (ms) => { const d = new Date(ms + KST); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const instOf = (md, Y) => { let m = +md.slice(0, 2), d = +md.slice(3); if (m === 2 && d === 29 && !leap(Y)) { m = 3; d = 1; } return Date.UTC(Y, m - 1, d) - KST; };      // born on Feb 29: Mar 1 in a common year
const nextOf = (md, now) => { const Y = kst(now).y; const a = instOf(md, Y); return now >= a + DAY ? instOf(md, Y + 1) : a; };
if (Q.get('now')) { const v = Date.parse(Q.get('now')); if (!Number.isNaN(v)) shift = v - Date.now(); }
const VIRTUAL = shift !== 0;      // a clock that was set by hand shows only previews

// ---------- data
// D: the file. A = whose tree is on the screen { kind 's' | 'g', id, r (star row) | g (group row), ms (member rows) }.
// E = the midnight it waits for { at, who (star row, or null for the day the group began), n (which birthday or ring), y (the ring that lights; null = the ring of that year) }
let lastPhase = '', lastSec = -1;
let D = null, A = null, E = null, fam = null, me = null, planted = [], fontsReady = false, rest = 'wait';
const F = { gothic: "'DG Gothic', 'Apple SD Gothic Neo', 'Hiragino Sans', 'Yu Gothic', 'Malgun Gothic', 'Noto Sans JP', sans-serif", serif: "'DG Serif', serif", digits: "'DG Digits', 'DG Gothic', sans-serif" };
const KO = () => LANG === 'ko';
const nm = (r) => (KO() ? r[0] : r[1] || r[0]), other = (r) => (KO() ? r[1] || '' : r[1] ? r[0] : ''), grp = (r) => (KO() ? r[4] || '' : r[5] || r[4] || '');
const gnm = (g) => (KO() ? g[1] : g[2] || g[1]), gother = (g) => (KO() ? g[2] || '' : g[2] ? g[1] : '');
const called = (r) => r[9] & 7, weight = (r) => (r[9] & 1 ? 4 : 0) + (r[9] & 4 ? 2 : 0) + (r[9] & 2 ? 1 : 0);
const num = (n) => n.toLocaleString(t().loc);
const cleanNick = (s) => Array.from(String(s || '').replace(/[<>&"'#=,\s]+/g, ' ').trim()).slice(0, 12).join('');
const parseFans = (s) => String(s || '').split(',').map((x) => { const i = x.lastIndexOf('.'); let n = ''; try { n = decodeURIComponent(x.slice(0, i)); } catch { n = ''; } return { n: cleanNick(n), y: +x.slice(i + 1) }; }).filter((p) => p.n && Number.isInteger(p.y) && p.y >= 1900 && p.y <= 2100).slice(0, 8);
const param = (k) => new URLSearchParams(location.hash.replace(/^#/, '')).get(k) || Q.get(k);
const treeOf = (g) => ({ kind: 'g', id: g[0], g, ms: g[11].map((i) => D.stars[i]) });

async function get(url) {
  const t0 = Date.now(), res = await fetch(url, { cache: 'no-cache' }); if (!res.ok) throw new Error(String(res.status));
  // a device clock more than a minute and a half off is set right by the server's. A cache on the way may have kept the answer for `age` seconds,
  // so the true time lies between the date it carries and that date plus its age.
  const lo = Date.parse(res.headers.get('date') || ''), hi = lo + 1000 * (+res.headers.get('age') || 0), dev = (t0 + Date.now()) / 2;
  if (!Number.isNaN(lo)) { const off = dev < lo - 90e3 ? lo + 500 - dev : dev > hi + 90e3 ? hi + 500 - dev : 0; if (Boolean(off) !== Boolean(skew) || Math.abs(off - skew) > 5000) { skew = off; if (A && !pv) { E = nextEvent(A, realNow()); lastPhase = ''; } } }
  return res.json();
}
// a clock that is moved while the page is open (or a phone that slept) is asked about once more
let d0 = Date.now(), p0 = performance.now(), asking = false;
function watchClock() { if (asking || Math.abs((Date.now() - d0) - (performance.now() - p0)) < 90e3) return; asking = true; get('./first.json').catch(() => {}).then(() => { d0 = Date.now(); p0 = performance.now(); asking = false; }); }
let started = false;
function begin() {
  if (started) return; started = true;
  try { me = JSON.parse(store.get('dg-fan') || 'null'); if (me && !(me.n && me.y >= 1900)) me = null; } catch { me = null; }
  addEventListener('hashchange', () => { pv = null; route(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fontsReady = true; paint(true); }); else fontsReady = true;
  setInterval(tick, 250);
}
// the first tree comes in a small file of its own, so the first screen stands at once; everyone else follows
async function load() {
  const st = $('state'), say = (text, again) => { st.textContent = text; if (again) { st.append(' '); const b = document.createElement('button'); b.type = 'button'; b.textContent = t().retry; b.onclick = load; st.append(b); } };
  say(''); rest = 'wait'; const s1 = setTimeout(() => { if (!A) say(t().loading); }, 500), s2 = setTimeout(() => { if (!A) say(t().slow); }, 4000);
  const first = !D && !param('s') && (!param('g')) ? get('./first.json').then((d) => { if (!D) { D = d; begin(); route(); tick(); } }).catch(() => {}) : null;
  try { const all = await get('./data.json'); if (first) await first; D = all; rest = 'done'; begin(); route(true); tick(); say(''); } catch { rest = 'fail'; if (first) await first; if (A) say(t().failRest, true); else { say(t().fail, true); $('app').dataset.phase = 'fail'; } }
  clearTimeout(s1); clearTimeout(s2);
}

// the nearest birthday among the names AI called (one that is today comes first)
function nearest(now) {
  let best = null;
  for (const r of D.stars) { if (!called(r)) continue; const a = nextOf(r[3], now); if (!best || a < best.a || (a === best.a && (weight(r) > weight(best.r) || (weight(r) === weight(best.r) && r[8] > best.r[8])))) best = { r, a }; }
  return best;
}
// the next midnight of a tree
function nextEvent(T, now) {
  if (T.kind === 's') { const a = nextOf(T.r[3], now); return { at: a, who: T.r, n: kst(a).y - T.r[2], y: null }; }
  const list = T.ms.map((r) => { const a = nextOf(r[3], now); return { at: a, who: r, n: kst(a).y - r[2], y: r[2] }; });
  if (T.g[4] && T.g[3]) { const a = nextOf(T.g[4], now); list.push({ at: a, who: null, n: kst(a).y - T.g[3], y: null }); }
  return list.sort((p, q) => p.at - q.at || (p.who ? 0 : 1) - (q.who ? 0 : 1))[0];
}
const famFor = () => famOf(E.who ? E.who[2] : A.g[3]);
function route(keep) {
  const sid = param('s'), gid = param('g');
  const r = sid && D.stars.find((x) => x[11] === sid), g = gid && D.groups.find((x) => x[0] === gid);
  const next = r ? { kind: 's', id: r[11], r, ms: [] } : g ? treeOf(g) : D.top >= 0 ? treeOf(D.groups[D.top]) : (() => { const b = nearest(realNow()); return { kind: 's', id: b.r[11], r: b.r, ms: [] }; })();
  const same = A && A.id === next.id; A = next; planted = parseFans(param('f'));
  if (!(keep && same && pv)) { E = nextEvent(A, realNow()); color(); if (Q.has('preview') && !(keep && same)) startPreview(+Q.get('preview') || 5); }
  words(); paint(true);
}
function color() {
  fam = famFor(); const root = document.documentElement.style;
  for (const [k, v] of [['--field', fam.field], ['--fg', fam.fg], ['--dim', fam.dim], ['--hi', fam.hi], ['--hiText', fam.hiText], ['--line', fam.line], ['--deep', fam.tones[0]]]) root.setProperty(k, v);
  document.querySelector('meta[name=theme-color]').setAttribute('content', fam.field);
}

// ---------- the words on the page
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const setRow = (id, text) => { $(id).firstElementChild.textContent = text; };
const link = (href, text) => { const a = el('a', '', text); a.href = href; return a; };
const treeName = () => (A.kind === 'g' ? gnm(A.g) : nm(A.r));
const sizeOf = (s) => Array.from(s).reduce((a, c) => a + (/[\u3131-\uD79D\u3040-\u30FF\u4E00-\u9FFF]/.test(c) ? 1 : 0.58), 0);
function words() {
  const L = t(), b = kst(E.at);
  document.documentElement.lang = LANG; document.title = `${treeName()} · ${L.title}`;
  const sel = $('lang'); sel.value = LANG; sel.setAttribute('aria-label', L.pick);
  const when = $('when'); when.textContent = ''; if (A.kind === 'g') when.append(el('b', '', E.who ? nm(E.who) : L.began), ' · '); when.append(L.when(b.m, b.d));
  const loc = new Date(E.at); if (loc.getTimezoneOffset() !== -540) when.append(el('small', '', L.local(new Intl.DateTimeFormat(L.loc, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(loc))));
  // what AI said of the name this week, with the link right beside it
  const ai = $('ai'); ai.textContent = ''; const see = (slug) => { const a = link(slug ? D.src + 'e/' + encodeURIComponent(slug) : D.src, L.see + ' ↗'); a.target = '_blank'; a.rel = 'noopener'; return a; };
  const row = A.kind === 'g' ? A.g : A.r, slug = A.kind === 'g' ? A.g[5] : A.r[6], cnt = row[7], ais = row[8], flag = A.kind === 'g' ? (cnt ? 4 : 0) | (A.g[6] ? 1 : 0) : A.r[9];
  if (flag & 4 && D.answers) ai.append(L.ai(D.answers.n, cnt, ais, D.answers.ais) + ' ', see(slug)); else if (flag & 1) ai.append(L.aiRank + ' ', see(slug)); else if (flag & 2) ai.append(L.aiGroup(grp(A.r)) + ' ', see(0)); else ai.append(L.aiNone);
  setRow('bMe', me ? L.bMeEdit : L.bMe); setRow('bFind', L.bFind);
  // the nearest midnight of all, when it is not this tree's
  const so = $('bSoon'), nb = D.partial ? null : nearest(realNow()); so.hidden = !nb || nb.r === A.r || A.ms.includes(nb.r);
  if (!so.hidden) { const bb = kst(nb.a); so.href = '#s=' + nb.r[11]; so.firstElementChild.textContent = ''; so.firstElementChild.append(nm(nb.r), el('small', '', (nb.a <= realNow() ? L.soonToday : L.soon) + ' · ' + L.md(bb.m, bb.d))); }
  // the names on a group's tree, or the others born the same day
  const o = $('others'); o.textContent = '';
  const put = (rows, max, head) => { o.append(head + ': '); rows.slice(0, max).forEach((r, i) => { if (i) o.append(', '); o.append(link('#s=' + r[11], nm(r))); }); if (rows.length > max) o.append(L.more(rows.length - max)); };
  if (A.kind === 'g') put(A.ms, 24, L.onTree);
  else if (!D.partial) {
    const at = D.stars.indexOf(A.r), g = D.groups.filter((x) => x[11].includes(at)).sort((p, q) => q[6] - p[6] || q[11].length - p[11].length)[0];
    if (g) { o.append(L.groupTree + ': ', link('#g=' + g[0], gnm(g))); }
    const sameDay = D.stars.filter((r) => r[3] === A.r[3] && r !== A.r).sort((p, q) => weight(q) - weight(p) || p[2] - q[2]); if (sameDay.length) { if (g) o.append(el('br')); put(sameDay, 4, L.same); }
  }
  const wk = /^\d{4}-(\d\d)-(\d\d)/.exec(D.week || ''); $('src').textContent = L.src(wk ? L.md(+wk[1], +wk[2]) : D.week); $('note').textContent = L.note;
  phaseWords(true);
}
function phaseNow() {
  const dt = clock() - E.at;
  if (dt < -COUNT) return { p: 'wait', dt }; if (dt < 0) return { p: 'count', dt }; if (dt < WRAP) return { p: 'wrap', dt }; if (dt < DAY) return { p: 'after', dt }; return { p: 'past', dt };
}
// the large name: the tree's own, and from the midnight on the name of whose birthday it is
function heroWords(on) {
  const g = A.kind === 'g', star = g && on && E.who, main = star ? nm(E.who) : treeName(), L = t();
  const h1 = $('name'), big = Math.max(sizeOf(treeName()), g && E.who ? sizeOf(nm(E.who)) : 0), rings = g ? new Set(A.ms.map((r) => r[2])).size : 0;
  h1.className = big > 9 ? 'longest' : big > 6.5 ? 'longer' : big > 4.2 ? 'long' : ''; h1.textContent = main;
  $('sub').textContent = (star ? [other(E.who), gnm(A.g)] : g ? [gother(A.g), L.members(A.ms.length, rings, A.g[12] || 0)] : [other(A.r), grp(A.r), KO() && D.occ[A.r[10]] ? D.occ[A.r[10]] : '']).filter(Boolean).join(' · ');
}
function phaseWords(force) {
  const L = t(), ph = phaseNow(), app = $('app'), g = A.kind === 'g';
  if (ph.p === 'past') { pv = null; E = nextEvent(A, realNow()); color(); lastPhase = ''; words(); paint(true); return; }      // the day is over: on to the next midnight
  const preview = !!pv || VIRTUAL, on = ph.p === 'wrap' || ph.p === 'after', n = E.n;
  if (force || ph.p !== lastPhase) {
    app.dataset.phase = ph.p; app.dataset.preview = preview ? '1' : '';
    $('kicker').textContent = preview ? L.kPrev : ph.p === 'after' ? (E.who ? L.kToday : L.kTodayG) : ph.p === 'wait' ? (E.who ? L.kNext : L.kNextG) : L.kNow;
    const cnt = $('count'), say = on ? (g && E.who ? L.gAfter(nm(E.who), E.y) : L.after(n)) : g ? (E.who ? L.gBefore(nm(E.who), n, E.y) : L.dBefore(n)) : L.before(n - 1, n);
    const turn = !force && lastPhase && ph.p === 'wrap' && !reduced;
    if (turn) { const h1 = $('name'); h1.classList.add('swap'); setTimeout(() => { heroWords(true); h1.classList.add('swap'); requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.remove('swap'))); }, 600); setTimeout(() => { cnt.classList.add('swap'); setTimeout(() => { cnt.textContent = say; cnt.classList.remove('swap'); }, 650); }, WRAP - 900); } else { if (!(lastPhase === 'wrap' && ph.p === 'after' && !force)) heroWords(on); cnt.textContent = say; }
    $('bCard').hidden = ph.p !== 'after'; setRow('bCard', preview ? L.bCardPrev : L.bCard);
    setRow('bPrev', pv ? L.bBack : ph.p === 'after' ? L.bAgain : L.bPrev); $('bPrev').setAttribute('aria-label', pv ? L.bBackLong : ph.p === 'after' ? L.bAgainLong : L.bPrevLong);
    const mine = $('mine'); mine.hidden = !me;
    if (me) {
      if (!g) mine.textContent = L.mine(me.n, me.y, A.r[2] - me.y, nm(A.r));
      else { const same = A.ms.filter((r) => r[2] === me.y); if (same.length) mine.textContent = L.mineG(me.n, me.y, same.map(nm).join(', ')); else { const near = [...A.ms].sort((p, q) => Math.abs(p[2] - me.y) - Math.abs(q[2] - me.y))[0]; mine.textContent = L.mine(me.n, me.y, near[2] - me.y, nm(near)); } }
    }
    $('cv').setAttribute('aria-label', g ? L.treeG(gnm(A.g), A.ms.map((r) => `${nm(r)} ${r[2]}`).join(', ')) : L.tree(nm(A.r), A.r[2], on ? n : n - 1));
    lastPhase = ph.p;
  }
  // the clock
  const c = $('clock'), big = $('big');
  if (ph.p === 'wait' || ph.p === 'count') {
    const left = Math.max(0, Math.ceil(-ph.dt / 1000));
    if (left !== lastSec || force) {
      lastSec = left; const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60), s = left % 60, p2 = (x) => String(x).padStart(2, '0');
      c.className = 'clock' + (d ? ' days' : ''); c.textContent = ''; if (d) c.append(String(d), el('span', 'u', L.day)); c.append(`${p2(h)}:${p2(m)}:${p2(s)}`, el('small', '', L.left));
      if (ph.p === 'count' && !reduced) { big.textContent = String(left); big.classList.add('on'); } else big.classList.remove('on');
    }
  } else { if (lastSec !== -2 || force) { lastSec = -2; c.className = 'clock said'; c.textContent = E.who && g ? L.sayB(n) : L.said(n); } big.classList.remove('on'); }
}

// ---------- the tree
const fansNow = () => { const seen = new Set(); return [...planted, ...(me ? [me] : [])].filter((f) => { const k = f.n + '.' + f.y; if (seen.has(k)) return false; seen.add(k); return true; }); };
const byYear = () => { const by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0]; return by; };
const spec = (fans, fanA) => specOf({ kind: A.kind, star: A.kind === 's' ? { y: A.r[2], label: nm(A.r) } : null, members: A.ms.map((r) => ({ y: r[2], label: nm(r) })), fans: fans.map((f) => ({ y: f.y, label: f.n })), ny: kst(E.at).y, evY: E.y, Y0: D.Y0, by: byYear(), fanA });
const evWord = () => t().ringNth(E.n);
const cv = $('cv'), ctx = cv.getContext('2d'), under = document.createElement('canvas'), uctx = under.getContext('2d');
let raf = 0, painted = '', laid = '', sp = null, sc = null;
function paint(force) {
  if (!D || !A) return;
  const ph = phaseNow(), w = Math.max(200, Math.round(cv.getBoundingClientRect().width)), dpr = Math.min(3, window.devicePixelRatio || 1), px = Math.round(w * dpr);
  if (cv.width !== px) { cv.width = cv.height = px; force = true; }
  const wrap = ph.p === 'wrap' ? ph.dt / WRAP : ph.p === 'after' ? 1 : 0, fanA = ph.p === 'after' ? Math.round(50 * Math.max(0, Math.min(1, (ph.dt - WRAP) / FANLIGHT))) / 50 : 0;      // once the ring is lit, the rings fans stand on take the light too
  const key = [w, dpr, A.id, E.at, LANG, ph.p, wrap.toFixed(4), fanA, fontsReady].join('|'); if (!force && key === painted) return; painted = key;
  const o = { cx: w / 2, cy: w / 2, id: A.id, fam, fonts: F, fanA };
  // the still part of the tree is painted once and kept; while the light moves only its own ring is drawn
  const ukey = [w, dpr, A.id, E.at, LANG, fanA, fontsReady].join('|');
  if (force || ukey !== laid) { laid = ukey; sp = spec(fansNow(), fanA); sc = scaleOf({ ...sp.scale, R: (w / 2 - 2) / REACH }); if (under.width !== px) under.width = under.height = px; uctx.setTransform(dpr, 0, 0, dpr, 0, 0); uctx.clearRect(0, 0, w, w); drawTree(uctx, { ...o, sc, rings: sp.rings, layer: 'base' }); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, px, px); ctx.drawImage(under, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTree(ctx, { ...o, sc, rings: sp.rings, wrap, ghost: ph.p === 'wait' || ph.p === 'count', evLabel: evWord(), layer: 'ev' });
}
const moving = () => { const ph = phaseNow(); return ph.p === 'wrap' || ph.p === 'count' || (ph.p === 'after' && ph.dt < WRAP + FANLIGHT + 400); };
function tick() { if (!A) return; watchClock(); phaseWords(false); if (moving()) { if (!raf) loop(); } else paint(false); }
function loop() { raf = requestAnimationFrame(() => { raf = 0; phaseWords(false); paint(false); if (moving()) loop(); }); }
addEventListener('resize', () => paint(true));

// ---------- a preview of the midnight, for those who cannot wait for it
function startPreview(sec = 5) {
  E = nextEvent(A, realNow()); pv = { at: E.at, t0: performance.now(), from: E.at - sec * 1000 }; lastPhase = ''; lastSec = -1; phaseWords(true); tick();
  const r = cv.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) cv.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });      // the whole tree in view for the moment
}
function stopPreview() { pv = null; E = nextEvent(A, realNow()); lastPhase = ''; lastSec = -1; words(); paint(true); }
$('bPrev').onclick = () => { if (pv) stopPreview(); else startPreview(reduced ? 1 : 5); };
for (const [k, L] of Object.entries(LANGS)) { const o = el('option', '', L.name); o.value = k; $('lang').append(o); } $('lang').value = LANG;
$('lang').onchange = (e) => { LANG = e.target.value; store.set('dg-lang', LANG); if (!A) return; lastPhase = ''; words(); paint(true); };

// ---------- sheets
const sheet = $('sheet'), shT = $('shT'), shB = $('shB'); let opener = null;
function openSheet(title, build) { opener = document.activeElement; shT.textContent = title; shB.textContent = ''; build(shB); setRow('shX', t().close); sheet.hidden = false; const f = shB.querySelector('input, button'); if (f) f.focus(); }
function closeSheet() { sheet.hidden = true; if (opener && opener.focus) opener.focus(); }
$('shX').onclick = closeSheet; sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
const rowBtn = (text, on, cls = '') => { const b = el('button', 'row ' + cls); b.type = 'button'; b.append(el('span', '', text), el('i', '', '→')); b.onclick = on; return b; };
const field = (label, attrs) => { const l = el('label', 'field'); l.append(el('span', '', label)); const i = document.createElement('input'); Object.assign(i, attrs); l.append(i); return [l, i]; };

// my place: a nickname and a birth year, kept on this device
$('bMe').onclick = () => A && openSheet(t().bMe, (box) => {
  const L = t(), thisYear = kst(realNow()).y; box.append(el('p', '', L.meP));
  const [l1, nick] = field(L.nick, { type: 'text', maxLength: 12, placeholder: L.nickPh, value: me ? me.n : '', autocomplete: 'off', enterKeyHint: 'next' });
  const [l2, year] = field(L.year, { type: 'text', inputMode: 'numeric', maxLength: 4, placeholder: '1998', value: me ? String(me.y) : '', className: 'n', autocomplete: 'off', enterKeyHint: 'done' });
  const msg = el('p', '', ''); msg.setAttribute('role', 'alert');
  const done = () => { closeSheet(); lastPhase = ''; words(); paint(true); };
  const save = () => { const n = cleanNick(nick.value), y = +String(year.value).replace(/\D/g, ''); if (!n) { msg.textContent = L.needNick; nick.focus(); return; } if (!(y >= 1900 && y <= thisYear)) { msg.textContent = L.bad(thisYear); year.focus(); return; } me = { n, y }; store.set('dg-fan', JSON.stringify(me)); done(); };
  year.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); }); nick.addEventListener('keydown', (e) => { if (e.key === 'Enter') year.focus(); });
  box.append(l1, l2, msg, rowBtn(L.save, save, 'strong'));
  if (me) box.append(rowBtn(L.remove, () => { me = null; store.set('dg-fan', null); done(); }, 'quiet'));
});

// find another name: groups first, then people; the names AI called come first, and nobody is given a place
const fold = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s.·\-']/g, '').normalize('NFC');
$('bFind').onclick = () => A && openSheet(t().bFind, (box) => {
  const L = t(); const [l, inp] = field(L.bFind, { type: 'search', placeholder: L.findPh, autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'search' }); l.firstElementChild.hidden = true;
  const hint = el('p', '', rest === 'fail' ? L.failRest : L.findHint(num(D.count || D.stars.length))), list = el('ul', 'hits'); box.append(l, hint, list);
  const now = realNow(), go = (h) => { closeSheet(); pv = null; location.hash = h + (planted.length ? '&f=' + planted.map((p) => encodeURIComponent(p.n) + '.' + p.y).join(',') : ''); };
  const item = (dot, name, right, under2, on) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('b', dot ? 'called' : '', name), el('span', 'd', right), el('em', '', under2)); b.onclick = on; li.append(b); list.append(li); };
  const show = () => {
    const qv = fold(inp.value); list.textContent = ''; const has = (...c) => c.some((x) => x && fold(x).includes(qv));
    const gs = D.groups.filter((g) => (qv ? has(g[1], g[2]) : g[6] && g[7])).sort((p, q) => (qv ? (fold(q[1]) === qv || fold(q[2]) === qv ? 1 : 0) - (fold(p[1]) === qv || fold(p[2]) === qv ? 1 : 0) || q[6] - p[6] : 0) || nextEvent(treeOf(p), now).at - nextEvent(treeOf(q), now).at).slice(0, qv ? 12 : 6);
    for (const g of gs) { const e = nextEvent(treeOf(g), now), b = kst(e.at); item(g[6], gnm(g), L.md(b.m, b.d), [gother(g), L.people(g[11].length), e.who ? nm(e.who) : L.began].filter(Boolean).join(' · '), () => go('g=' + g[0])); }
    const rows = (qv ? D.stars.filter((r) => has(r[0], r[1], r[4], r[5])) : D.stars.filter(called)).map((r) => [r, nextOf(r[3], now)]).sort((p, q) => (qv ? (called(q[0]) ? 1 : 0) - (called(p[0]) ? 1 : 0) : 0) || p[1] - q[1]).slice(0, 40);
    for (const [r] of rows) item(called(r), nm(r), L.md(+r[3].slice(0, 2), +r[3].slice(3)), [other(r), grp(r), String(r[2])].filter(Boolean).join(' · '), () => go('s=' + r[11]));
    if (!gs.length && !rows.length) { const li = el('li'); li.append(el('p', '', L.none)); list.append(li); }
  };
  inp.addEventListener('input', show); show();
});

// the picture: real on the day (Korean time), a preview at any other time
$('bCard').onclick = () => {
  const L = t(), b = kst(E.at), g = A.kind === 'g', preview = !!pv || VIRTUAL, n = E.n, name = g ? (E.who ? nm(E.who) : gnm(A.g)) : nm(A.r);
  const kick = g && E.who ? L.sayB(n) : L.said(n), head = `${name}, ${kick}`;
  openSheet(head, (box) => {
    const c = el('canvas', 'card'); c.width = 1080; c.height = 1350; c.setAttribute('role', 'img'); c.setAttribute('aria-label', head);
    const fans = fansNow().filter((f) => f.y <= b.y), wk = /^\d{4}-(\d\d)-(\d\d)/.exec(D.week || ''), week = wk ? L.md(+wk[1], +wk[2]) : D.week, s1 = spec(fans, 1), cnt = g ? A.g[7] : A.r[9] & 4 ? A.r[7] : 0;
    const en = (g ? (E.who ? [other(E.who), gnm(A.g)] : [gother(A.g)]) : [other(A.r), grp(A.r)]).filter(Boolean).join(' · ');
    drawCard(c.getContext('2d'), { fam, fonts: F, name, en: en || null, date: L.cDate(b.y, b.m, b.d), zone: L.cZone, tree: { id: A.id, scale: s1.scale, rings: s1.rings, evLabel: evWord() },
      lines: { brand: '동갑내기', kicker: kick, fanLine: me ? L.cFan(me.n, me.y) : '', ai: cnt && D.answers ? (g ? gnm(A.g) + ': ' : '') + L.cAi(D.answers.n, cnt) : '', source: L.cSrc(week), note: L.cNote, stamp: preview ? L.stamp : '' } });
    box.append(c, el('p', '', preview ? L.cardPrev : L.cardReal));
    const file = () => new Promise((ok) => c.toBlob((bl) => ok(new File([bl], `donggap-${A.id}-${b.y}${String(b.m).padStart(2, '0')}${String(b.d).padStart(2, '0')}${preview ? '-preview' : ''}.png`, { type: 'image/png' })), 'image/png'));
    box.append(rowBtn(L.cardSave, async () => { const f = await file(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'strong'));
    if (navigator.canShare) box.append(rowBtn(L.cardShare, async () => { try { const f = await file(); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: document.title }); } catch { /* closed */ } }));
    const lk = rowBtn(L.cardLink, async () => { const fs = fansNow().slice(-8), url = location.origin + location.pathname + '#' + (g ? 'g=' : 's=') + A.id + (fs.length ? '&f=' + fs.map((p) => encodeURIComponent(p.n) + '.' + p.y).join(',') : ''); try { await navigator.clipboard.writeText(url); lk.firstElementChild.textContent = L.copied; } catch { const [l, i] = field(L.cardLink, { type: 'text', readOnly: true, value: url }); i.style.fontSize = '15px'; lk.replaceWith(l); i.focus(); i.select(); } });
    box.append(lk, el('p', '', L.linkNote));
  });
};

load();
