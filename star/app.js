// 한류 나이테, 생일 자정: at 0:00 Korean time on a birthday a ring of the tree lights up.
// Everyone you love stands on one tree: the stars, and the mother, friend or partner you plant beside them. The same midnight comes to each.
// Two kinds of tree. A star's own tree: the ring of the new year closes round it. A group's tree: each member stands on the ring of the year
// they were born, that ring takes the light on their birthday, and on the day the group began the whole tree grows a ring.
// Everything happens on this device: the people and the trees come in two files, a fan's nickname and birth year stay in localStorage
// (or travel in the link a fan chooses to send), and the moment is told by the clock. Nothing is asked of a server at midnight, so it does
// not matter how many people are watching.
import { MOST, ROOM, cleanWord, cleanName, fromOk, callsOk, lengthOf, tooLong, pack, unpack, packGift, unpackGift, join as weave, folkKey, folkOf } from './letter.js';
import { famOf, scaleOf, specOf, drawTree, drawAura, drawCard, lightOf, longOf, AURA, LASTS, REACH, GATHER, LETGO, ENOUGH, drawCall, giveOf, footAt, showAt, duskOf, setWood, NIGHT } from './draw.js';
import { woodshop } from './plate.js';
import { ears } from './sound.js';
import { AURAS, ORDER, rank, GRAND, HIDDEN, MARKS, markOf, kindOf, onlySeen, drawOne, SETS, STEP, AGAIN, stepsOf, restOf } from './aura.js';
import { DAY, COUNT, kst, nextOf, eventsOf, choose, besides, idOf, folkEvent } from './night.js';
import { LANGS } from './lang.js';

let shapeInk = '#fff';      // what the shapes of pieces to come are cut from, black on the light fields
const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
// what is kept on this device. Where the browser keeps nothing (storage blocked or full) this page remembers it until it is closed, and says so (`lost`)
const held = new Map(); let lost = false;
const store = { get: (k) => { if (held.has(k)) return held.get(k); try { return localStorage.getItem(k); } catch { lost = true; return null; } }, set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); held.delete(k); } catch { lost = true; held.set(k, v); } } };
const reduced = Q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const WRAP = reduced ? 500 : 7000, FANLIGHT = reduced ? 300 : 1600;
let LANG = [Q.get('lang'), store.get('dg-lang'), ...(navigator.languages || [navigator.language || 'ko']).map((l) => l.toLowerCase().split('-')[0].replace(/^in$/, 'id'))].find((l) => l && LANGS[l]) || 'en';
const t = () => LANGS[LANG];
const ear = ears(store.get('dg-ear') !== '0');      // what is heard, and only after a touch (sound.js)

// ---------- time: Korean midnight, told by the server's clock when it can be read
let skew = 0, shift = 0, sure = false, pv = null;      // sure: the server has told the time since the clock last jumped
let pick = null;      // of several days that are on at once, the one the visitor is looking at      // pv: a preview of a midnight { at, t0, from }
const realNow = () => Date.now() + skew + shift;
const clock = () => (pv ? pv.from + (performance.now() - pv.t0) : realNow());
if (Q.get('now')) { const v = Date.parse(Q.get('now')); if (!Number.isNaN(v)) shift = v - Date.now(); }
const VIRTUAL = shift !== 0;      // a clock that was set by hand shows only previews

// ---------- data
// D: the file. A = whose tree is on the screen { kind 's' | 'g', id, r (star row) | g (group row), ms (member rows) }.
// E = the midnight it waits for { at, who (star row, or null for the day the group began), n (which birthday or ring), y (the ring that lights; null = the ring of that year) }
let lastPhase = '', lastSec = -1;
let D = null, A = null, E = null, fam = null, folks = [], planted = [], came = null, read = '', readP = '', fontsReady = false, rest = 'wait';
const F = { gothic: "'DG Gothic', 'Apple SD Gothic Neo', 'Hiragino Sans', 'Yu Gothic', 'Malgun Gothic', 'Noto Sans JP', sans-serif", serif: "'DG Serif', serif", digits: "'DG Digits', 'DG Gothic', sans-serif" };
const KO = () => LANG === 'ko';
const nm = (r) => (KO() ? r[0] : r[1] || r[0]), other = (r) => (KO() ? r[1] || '' : r[1] ? r[0] : ''), grp = (r) => (KO() ? r[4] || '' : r[5] || r[4] || '');
const gnm = (g) => (KO() ? g[1] : g[2] || g[1]), gother = (g) => (KO() ? g[2] || '' : g[2] ? g[1] : '');
const called = (r) => r[9] & 7, weight = (r) => (r[9] & 1 ? 4 : 0) + (r[9] & 4 ? 2 : 0) + (r[9] & 2 ? 1 : 0);
const num = (n) => n.toLocaleString(t().loc);
const cleanNick = cleanName;
const parseFans = (s) => String(s || '').split(',').map((x) => { const m = /^(.+?)\.(\d{4})(?:\.(\d\d)(\d\d))?$/.exec(x); if (!m) return {}; let n = ''; try { n = decodeURIComponent(m[1]); } catch { n = ''; } return { n: cleanNick(n), y: +m[2], ...(m[3] && +m[3] >= 1 && +m[3] <= 12 && +m[4] >= 1 && +m[4] <= 31 ? { d: m[3] + '-' + m[4] } : {}) }; }).filter((p) => p.n && Number.isInteger(p.y) && p.y >= 1900 && p.y <= 2100).slice(0, 8);
// where the site begins, and whose tree this page is: written into the head of each page
const meta = (n) => (document.querySelector(`meta[name="${n}"]`) || {}).content || '', ROOT = new URL(meta('root') || './', location.href.split(/[?#]/)[0]), FIRST = new URL('first.json', import.meta.url), ALL = new URL('data.json', import.meta.url);
const param = (k) => { const own = meta('tree'), h = new URLSearchParams(location.hash.replace(/^#/, '')), any = h.get('s') || h.get('g') || Q.get('s') || Q.get('g'); return !any && own.startsWith(k + '=') ? own.slice(2) : asked1(k); };
const asked1 = (k) => { const h = new URLSearchParams(location.hash.replace(/^#/, '')); return h.has(k) ? h.get(k) : Q.get(k); };
// 나랑 생일 같은 스타: everyone here who was born on one day of the year. Seven of them stand on the tree, and the page says by what rule: who was born on
// the very same day of the same year, then the names AI answers and GenRank's rankings hold this week, then those nearest in age. The rest are in a list.
const ON = 7, dayRows = (md, y) => D.stars.filter((r) => r[3] === md).sort((p, q) => (y ? (q[2] === y) - (p[2] === y) : 0) || weight(q) - weight(p) || (called(p) ? q[7] - p[7] : 0) || (y ? Math.abs(p[2] - y) - Math.abs(q[2] - y) : q[2] - p[2]) || p[0].localeCompare(q[0], 'ko'));
const dayTree = (md, y) => { const all = dayRows(md, y), ms = all.slice(0, ON).sort((p, q) => p[2] - q[2]), L = t(), name = L.md(+md.slice(0, 2), +md.slice(3)); return { kind: 'g', id: 'd' + md.replace('-', ''), md, all, ms, g: ['d' + md.replace('-', ''), name, name, 0, 0, 0, 0, 0, 0, 0, 0, ms.map((r) => D.stars.indexOf(r)), all.length, 0, 0] }; };
const myDay = () => { const m = whoAmI(), f = m && folks.find((x) => x.n === m.n && x.y === m.y && x.d); return f || null; };      // me, if I have said when I was born
const treeOf = (g) => ({ kind: 'g', id: g[0], g, ms: g[11].map((i) => D.stars[i]) });

let span = null;      // how far the device's clock may be off: [at least, at most]
async function get(url) {
  const t0 = Date.now(), res = await fetch(url, { cache: 'no-cache' }); if (!res.ok) throw new Error(String(res.status));
  // a device clock that is off by more than a few seconds is set right by the server's. A cache on the way may have kept the answer for `age` seconds,
  // so the true time lies between the date it carries and that date plus its age.
  const lo = Date.parse(res.headers.get('date') || ''), hi = lo + 1000 * (+res.headers.get('age') || 0), t1 = Date.now(), dev = (t0 + t1) / 2, room = 4000 + Math.max(0, t1 - t0) / 2;
  // of several answers the narrowest stands: one that lay long in a cache never loosens what a fresh one has settled
  if (!Number.isNaN(lo)) { const a = lo - room - dev, b = hi + room - dev, n = span && sure ? [Math.max(span[0], a), Math.min(span[1], b)] : null; span = n && n[0] <= n[1] ? n : [a, b]; const off = span[0] > 0 ? span[0] + room + 500 : span[1] < 0 ? span[1] - room + 500 : 0; sure = true; if (Boolean(off) !== Boolean(skew) || Math.abs(off - skew) > 5000) { skew = off; if (A && !pv) { E = nextEvent(A, realNow()); color(); lastPhase = ''; words(); } } }
  sure = true; return res.json();
}
// a clock that is moved while the page is open (or a phone that slept) is asked about once more
// Until the answer is there nothing real can be drawn: the time it shows may be made up. With no answer it is asked again every few seconds.
let d0 = Date.now(), p0 = performance.now(), asking = false, askAt = 0;
function watchClock() {
  if (Math.abs((Date.now() - d0) - (performance.now() - p0)) >= 20e3) sure = false; if (sure || asking || !A && !atDoor || performance.now() < askAt) return;
  asking = true; const d1 = Date.now(), p1 = performance.now(); get(FIRST).then(() => { d0 = d1; p0 = p1; }, () => { askAt = performance.now() + 4000; }).then(() => { asking = false; if (A) { lastPhase = ''; phaseWords(true); } });
}
const readFolks = () => { try { folks = (JSON.parse(store.get('dg-folks') || '[]') || []).filter((f) => f && f.n && f.y >= 1900).slice(0, 8); } catch { folks = []; } };
let started = false, arrived = () => {};      // arrived: what is open and waits for the second file
function begin() {
  if (started) return; started = true;
  readFolks();
  addEventListener('hashchange', () => { hash0 = location.hash; over = !!(history.state && history.state.sheet); pv = null; readP = ''; hideSheet(); route(); });
  addEventListener('pageshow', (e) => { if (!e.persisted) return; readFolks(); S = { key: '' }; if (A) { lastPhase = ''; words(); paint(true); } });      // a page that was put away and taken out again
  // A sheet lays one entry of its own over the page, so Back closes it. Where it was closed by its button that entry is passed over: one Back is always one step
  addEventListener('popstate', () => { const same = location.hash === hash0; hash0 = location.hash; if (!sheet.hidden) { hideSheet(); over = false; } else if (over && same) { over = false; history.back(); } else over = !!(history.state && history.state.sheet); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fontsReady = true; if (A) seat(); if (atDoor) gateFit(); paint(true); }); else fontsReady = true;
  setInterval(tick, 250);
}
// the first tree comes in a small file of its own, so the first screen stands at once; everyone else follows
async function load() {
  const st = $('state'), say = (text, again) => { st.textContent = text; if (again) { st.append(' '); const b = document.createElement('button'); b.type = 'button'; b.textContent = t().retry; b.onclick = load; st.append(b); } };
  say(''); rest = 'wait'; const s1 = setTimeout(() => { if (!D) say(t().loading); }, 500), s2 = setTimeout(() => { if (!D) say(t().slow); }, 4000);
  const first = !D && !param('s') ? get(FIRST).then((d) => { if (!D && (!param('g') || d.groups.some((g) => g[0] === param('g')))) { D = d; begin(); route(); tick(); soonGrow(); } }).catch(() => {}) : null;
  try { const all = await get(ALL); if (first) await first; D = all; rest = 'done'; say(''); arrived(); begin(); (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(ahead, { timeout: 3000 }); soonGrow(); if (atDoor && param('day') == null) { doorRows(); gateFit(); } else route(true); tick(); if (span && span[1] - span[0] > 60e3) get(new URL('?t=' + Math.floor(Date.now() / 60e3), FIRST)).catch(() => {}); } catch { rest = 'fail'; if (first) await first; if (D && param('day') != null) route(true); if (A || atDoor) say(t().failRest, true); else { say(t().fail, true); $('app').dataset.phase = 'fail'; } }
  clearTimeout(s1); clearTimeout(s2);
}

// the nearest birthday among the names AI called (one that is today comes first)
function nearest(now) {
  let best = null;
  for (const r of D.stars) { if (!called(r)) continue; const a = nextOf(r[3], now); if (!best || a < best.a || (a === best.a && (weight(r) > weight(best.r) || (weight(r) === weight(best.r) && r[8] > best.r[8])))) best = { r, a }; }
  return best;
}
// the midnight a tree waits for, or whose day is on (star/night.js). own: only the tree's own midnights, not those of the people planted on it
const nights = (T, now, own = false) => eventsOf(T, own ? [] : T.md ? fansNow().filter((f) => f.d === T.md) : fansNow(), now);
// what the door shows of a group, and plays: the next birthday of somebody in it. The day it began is shown there only while it is on
const birthday = (T, now) => { const l = nights(T, now, true), on = l.filter((e) => e.who || (e.at <= now && now < e.end)); return choose(on.length ? on : l, now); };
const nextEvent = (T, now, own = false) => choose(nights(T, now, own), now, A && T.id === A.id ? pick : null);
// whose midnight it is, and its date where it is counted
const whose = () => (E.folk ? E.folk.n : E.who ? nm(E.who) : ''), dayOf = () => E.day || kst(E.at);
const famFor = () => famOf(E.folk ? E.folk.y : E.who ? E.who[2] : A.g[3]);
// the door: nobody is named in the address, so the three names the page opens with stand as large as they can. A tap plays the next midnight of that tree.
let play = false, atDoor = false;
const doorGroups = () => (D.door || []).map((i) => D.groups[i]);
function door() {
  const L = t(), box = $('gates'), gs = [...doorGroups().map((g) => ({ T: treeOf(g), name: g[2] && g[2].length <= 3 ? g[2] : gnm(g), href: '#g=' + g[0], y: g[3] })), ...(D.doorS || []).map((i) => D.stars[i]).map((r) => ({ T: { kind: 's', id: r[11], r, ms: [] }, name: nm(r), href: '#s=' + r[11], y: r[2], solo: r }))].map((x) => ({ ...x, e: birthday(x.T, realNow()) })), fams = doorFams(gs.map((x) => famOf(x.e.who ? x.e.who[2] : x.y))); if (rest !== 'fail') $('state').textContent = ''; atDoor = true; A = null; pv = null; untold(); $('app').dataset.view = 'door'; $('app').dataset.phase = 'door'; $('door').hidden = false;
  document.documentElement.lang = LANG; document.title = L.title; $('lang').value = LANG; $('lang').setAttribute('aria-label', L.pick);
  $('doorTag').textContent = L.doorTag; $('doorHint').textContent = L.doorHint; $('doorNote').textContent = L.unoff; setRow('doorFind', L.bFind); setRow('doorDay', L.dayRow); $('doorMore').hidden = !KO() || !$('doorMore').children.length; box.textContent = '';
  gs.forEach(({ T, e, name, href, solo }, k) => {
    const b = e.day || kst(e.at), f = fams[k], a = el('a', 'gate'), c = el('canvas'), span = el('span'), i = el('i', '', '▶');
    a.href = href; a.style.background = f.field; a.style.setProperty('--g', f.tones[0]); a.dataset.f = f.key; a.style.color = f.fg; i.style.background = f.fg; i.style.color = f.field; c.setAttribute('aria-hidden', 'true'); i.setAttribute('aria-hidden', 'true');
    span.append(L.doorNext(e.who ? nm(e.who) : solo ? name : '', L.md(b.m, b.d)), i); a.append(c, el('b', '', name), span); a.onclick = () => { play = true; }; box.append(a); a._ = { T, e, f, c };
  });
  doorRows(); paintField(fams[0]); gateFit();
}
function doorRows() {
  const L = t();
  // what a second visit opens with: the tree one's own people stand on, and the nearest real midnight with its clock running
  const last = /^([gs])=(.+)$/.exec(store.get('dg-last') || ''), lg = last && last[1] === 'g' && D.groups.find((x) => x[0] === last[2]), ls = last && last[1] === 's' && D.stars.find((x) => x[11] === last[2]), back = $('doorBack'); back.hidden = !folks.length || !(lg || ls);
  if (!back.hidden) { const T = lg ? treeOf(lg) : { kind: 's', id: ls[11], r: ls, ms: [] }, e = nextEvent(T, realNow()), b = e.day || kst(e.at); back.href = '#' + last[0]; back.firstElementChild.textContent = ''; back.firstElementChild.append(folks.map((f) => f.n).join(', '), el('small', '', [e.folk ? L.atTree(lg ? gnm(lg) : nm(ls)) : lg ? gnm(lg) : nm(ls), e.folk ? e.folk.n : e.who ? (lg ? nm(e.who) : '') : L.began, L.md(b.m, b.d)].filter(Boolean).join(' · '))); }
  const nb = D.partial ? null : nearest(realNow()), so = $('doorSoon'); so.hidden = !nb && !D.partial; so.style.visibility = nb ? '' : 'hidden'; so._ = nb;      // its place is kept while the second file is on its way, so nothing moves under a finger
 
  if (nb) { const b = kst(nb.a); so.href = '#s=' + nb.r[11]; so.firstElementChild.textContent = ''; so.firstElementChild.append(nm(nb.r), el('small', '', (nb.a <= realNow() ? L.soonToday : L.soon) + ' · ' + L.md(b.m, b.d)), el('b', 'run', '')); doorClock(); }
}
function doorClock() {
  const so = $('doorSoon'); if (!atDoor || so.hidden || !so._) return; const ms = so._.a - realNow(), run = so.querySelector('.run'); if (!run) return;
  if (ms <= 0) { if (run.textContent) doorRows(); return; } const s = Math.ceil(ms / 1000), p = (x) => String(x).padStart(2, '0'), h = Math.floor(s / 3600); run.textContent = `${p(h)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
// each name on a field of its own: the colour of the year whose midnight it plays, and where two would have the same, the later one takes a colour that nobody has
const doorFams = (own) => own.map((f, k) => (own.findIndex((x) => x.key === f.key) === k ? f : [1986, 1988, 1992, 1990, 1984].map(famOf).filter((x) => !own.some((o) => o.key === x.key))[own.slice(0, k).filter((x, i) => own.findIndex((y) => y.key === x.key) !== i).length] || f));
const GATES = [[0.56, 0.24, -0.42], [0.60, 0.30, -0.10], [0.54, -0.06, -0.38]];      // which part of each tree the field shows, and how near
function gateFit() {
  if (!atDoor) return;
  // the three fields take what the words leave of the first screen, so the line that says it is unofficial is always on it
  const gs = $('gates'); gs.classList.remove('low'); const room = document.documentElement.clientHeight - (gs.getBoundingClientRect().top + scrollY) - ($('doorNote').getBoundingClientRect().bottom - gs.getBoundingClientRect().bottom) - 8; gs.style.height = Math.round(Math.max(innerWidth >= 900 ? 380 : 264, Math.min(innerWidth >= 900 ? 760 : 640, room))) + 'px'; gs.classList.toggle('low', innerWidth < 900 && gs.clientHeight < 378);
  let k2 = 0; for (const a of gs.children) {
    const w = a.clientWidth, h = a.clientHeight, cs = getComputedStyle(a), room = w - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), b = a.querySelector('b'); b.style.fontSize = '100px'; b.style.alignSelf = 'flex-start'; const k = b.getBoundingClientRect().width / 100;
    const size = Math.min(room / k, (h - (innerWidth >= 900 ? 110 : h < 126 ? 41 : 56)) / 0.98); b.style.fontSize = size.toFixed(1) + 'px'; b.style.marginLeft = (-size * 0.045).toFixed(1) + 'px';
    // the group's own tree behind the name, larger than the field, without words and in the field's own tones
    const { T, e, f, c } = a._, side = Math.round(Math.max(w, h) * 1.35), dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = Math.round(side * dpr); c.style.width = c.style.height = side + 'px'; c.style.margin = `${-side / 2}px 0 0 ${-side / 2}px`;
    const s = specOf({ kind: T.kind, star: T.kind === 's' ? { y: T.r[2], label: '' } : null, members: T.ms.map((r) => ({ y: r[2], label: '' })), ny: kst(e.at).y, evY: e.y, Y0: D.Y0, by: byYear() }); for (const r of s.rings) r.st = 'plain'; const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
const ring = scaleOf({ ...s.scale, R: 400 }), [half, ox, oy] = GATES[k2++ % 3], slab = grown && shop({ id: T.id, fam: f, sc: ring, rings: s.rings.map((q) => ({ ...q, st: 'stand' })), px: w * dpr, pxh: h * dpr, half, off: [ox, oy] }, { A: [0.06, 0] }, 'gate');
    if (slab) { c.width = slab.width; c.height = slab.height; c.style.cssText = 'left:0;top:0;width:100%;height:100%'; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(slab, 0, 0); a.classList.add('cut'); continue; }
    drawTree(x, { cx: side / 2, cy: side / 2, id: T.id, fam: f, sc: scaleOf({ ...s.scale, R: side / 2 / REACH }), rings: s.rings, labels: false, fonts: F });
  }
}
function paintField(f) {
  const ink = f.key === 'yellow' || f.key === 'bone' ? '#000' : '#fff'; if (ink !== shapeInk) { shapeInk = ink; for (const c of document.querySelectorAll('.none')) if (c.paint) c.paint(); }
  const root = document.documentElement.style;
  for (const [k, v] of [['--field', f.field], ['--fg', f.fg], ['--dim', f.dim], ['--hi', f.hi], ['--hiText', f.hiText], ['--line', f.line], ['--deep', f.tones[0]], ['--night', NIGHT[f.key]]]) root.setProperty(k, v);
  document.querySelector('meta[name=theme-color]').setAttribute('content', f.field);
}
const known = (k) => k === 'g' || (/^g\./.test(k) && D.groups.some((x) => 'g.' + x[0] === k)) || !!folkOf(k) || D.stars.some((r) => r[11] === k);      // somebody a letter can be for
function route(keep) {
  const old = /[#&]we=([^&]+)/.exec(location.hash);      // a link of the family tree that stood here before: its people stand on this one
  if (old && (D.door || []).length) { const W = { na: '나', eomma: '엄마', appa: '아빠', jjak: '짝', ai: '아이', chingu: '친구' }, f = old[1].split('-').map((x) => /^(.+)\.(\d{4})$/.exec(x)).filter(Boolean).map((m) => { let n = m[1]; try { n = decodeURIComponent(n); } catch { /* as it is */ } return encodeURIComponent(n[0] === '_' ? W[n.slice(1)] || n.slice(1) : n) + '.' + m[2]; }); history.replaceState(null, '', '#g=' + D.groups[D.door[0]][0] + (f.length ? '&f=' + f.join(',') : '')); }
  let sid = param('s'), gid = param('g'); const go = play; play = false; if (!sid && !gid && param('day') == null && param('p') != null && (D.door || []).length) { const G = unpackGift(param('p')), k = G && G.f ? G.f.slice(0, -5) : ''; if (/^g\./.test(k)) gid = k.slice(2); else if (k) sid = k; else gid = D.groups[D.door[0]][0]; }      // a gift whose link lost the name of its tree
  if (!sid && !gid && param('day') == null && (D.door || []).length) { door(); return; } if (param('day') != null && D.partial) { if (rest === 'fail') { if ((D.door || []).length) door(); return; } play = go; $('state').textContent = t().loading; if (atDoor) setRow('doorDay', t().loading); return; }      // the people of a day are in the second file
  atDoor = false; $('door').hidden = true; $('app').dataset.view = 'tree'; sunT = performance.now(); setTimeout(sunny, 30); if (param('day') == null && (sid || gid)) /* a day is not kept as the last tree: coming back leads to people */ store.set('dg-last', gid ? 'g=' + gid : 's=' + sid);
  const r = sid && D.stars.find((x) => x[11] === sid), g = gid && D.groups.find((x) => x[0] === gid);
  const dq = param('day'), dm = dq != null ? readMd(dq) || (dq === '' || dq === 'me' ? store.get('dg-day') : null) : null, mine = dm && myDay(), bad = dq != null && dq !== '' && !dm; if ((bad || (dq != null && !dm)) && (D.door || []).length) { history.replaceState(null, '', location.pathname + location.search); play = false; door(); if (D.partial) return; openSheet(t().dayRow, (b) => daySheet(b)); return; }      // a day that does not exist, or none said: it is asked for
  const next = dm && D.stars.some((x) => x[3] === dm) ? dayTree(dm, mine && mine.d === dm ? mine.y : 0) : r ? { kind: 's', id: r[11], r, ms: [] } : g ? treeOf(g) : D.top >= 0 ? treeOf(D.groups[D.top]) : (() => { const b = nearest(realNow()); return { kind: 's', id: b.r[11], r: b.r, ms: [] }; })();
  const same = A && A.id === next.id; if (!same) { pick = null; asked = false; eyes = Infinity; } A = next; if (A.md && mine && mine.d === A.md) pick = `f.${mine.y}.${mine.n}`; came = unpack(param('w')); if (came && read !== pack(came) && known(came.k)) takeIn(came); const torn = !came && param('w') != null, gone = rest === 'done' && ((sid && !r) || (gid && !g) || (came && came.k !== 'g' && !folkOf(came.k) && !D.stars.some((x) => x[11] === came.k))); if (rest !== 'fail') $('state').textContent = torn ? t().torn : gone ? t().none : ''; planted = parseFans(param('f')); letters();
  if (came) { const f = folkOf(came.k), all = letterOf(came.k, came.Y).list; for (const p of f ? [f, ...all] : all) if (!planted.some((x) => x.n === p.n && x.y === p.y)) planted.push({ n: p.n, y: p.y, w: 1 }); }
  if (!(keep && same && pv)) { E = nextEvent(A, realNow()); color(); if (go) {
      scrollTo(0, 0); const e = nights(A, realNow()).find((x) => x.folk && x.at <= realNow() && realNow() < x.end && !VIRTUAL) || (A.kind === 'g' && !A.md ? birthday(A, realNow()) : nextEvent(A, realNow(), !A.md));      // on the day of somebody of one's own nobody else's midnight is played
      if (!(e.at <= realNow() && !VIRTUAL)) { startPreview(reduced ? 1 : 3.4, e, true); return; }
      // it is the day: no preview, the real one. Who comes later than 0:00 sees the light go round once before they press
      E = e; pick = idOf(e); color(); if (scene().kind == null) { S.rush = E.at - realNow(); if (!folks.length) asked = 'soon'; } words(); toTree(); paint(true); return;
    } if (Q.has('preview') && !(keep && same)) startPreview(+Q.get('preview') || 5); }
  words(); paint(true);
  const P = param('p'), G = P != null ? unpackGift(P) : null; if (P != null && !go && readP !== P) { if (!G) { readP = P; openSheet(t().giftRow, (box) => box.append(el('p', '', t().torn)), true); } else if (!G.f || known(G.f.slice(0, -5)) || rest === 'done') { readP = P; scrollTo(0, 0); openGift(G); } }
  if (torn && !go) openSheet(t().word0, (box) => box.append(el('p', '', t().torn)), true);
  // whoever comes with a letter reads it first
  if (came && !go) { const mark = pack(came); if (read !== mark && known(came.k)) { read = mark; scrollTo(0, 0); openSheet(t().to(toWhom(came.k)), (box) => letterSheet(box, came.k, came.Y), true); } }
}
function color() {
  finger = null;      // a finger that rests on one tree does not draw for the next
  fam = famFor();
  paintField(fam);
}

// ---------- the words on the page
const chip = (k) => { const i = new Image(); i.className = 'chip'; i.alt = ''; i.width = i.height = 160; i.src = new URL(`shard/${AURAS[k].id}-s.webp`, import.meta.url).href; return i; };      // the piece, small
const GLOW = ['#F3DFFF', '#FF8FB4', '#6FF0D2', '#FFE27A', '#BFEAFF', '#DCE4FF', '#B59BFF', '#FFE3AE'], shape = (k) => { const i = k === HIDDEN ? null : chip(k), c = el('canvas', k === HIDDEN ? 'chip none seat' : 'chip none'), g = c.getContext('2d'); c.width = c.height = 176; if (!i) { const b = g.createRadialGradient(88, 88, 40, 88, 88, 70); b.addColorStop(0, '#05060E'); b.addColorStop(0.62, '#05060E'); b.addColorStop(0.66, 'rgba(255,236,200,.55)'); b.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = b; g.fillRect(0, 0, 176, 176); c.setAttribute('aria-hidden', 'true'); return c; } c.paint = () => { if (!i.naturalWidth) return; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 176, 176); g.shadowColor = GLOW[k]; g.shadowBlur = 20; g.drawImage(i, 8, 8, 160, 160); g.shadowBlur = 0; g.shadowColor = 'transparent'; const t = cutOut(i); if (t) g.drawImage(t, 8, 8); }; i.onload = c.paint; c.setAttribute('aria-hidden', 'true'); return c; }, cutOut = (i) => { const t = el('canvas'), x = t.getContext('2d'); t.width = t.height = 160; x.drawImage(i, 0, 0, 160, 160); x.globalCompositeOperation = 'source-in'; x.fillStyle = shapeInk; x.fillRect(0, 0, 160, 160); return t; };      // and one that has not come yet: its shape alone, with a breath of its own colour round it
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const seeAt = (slug) => { const a = link(slug ? D.src + 'e/' + encodeURIComponent(slug) : D.src, t().see + ' ↗'); a.target = '_blank'; a.rel = 'noopener'; return a; };      // the name's own page on GenRank
const weekSaid = () => { const w = /^\d{4}-(\d\d)-(\d\d)/.exec((D.answers && D.answers.week) || D.week || ''); return w ? t().md(+w[1], +w[2]) : undefined; };
const setRow = (id, text) => { $(id).firstElementChild.textContent = text; };
const link = (href, text) => { const a = el('a', '', text); a.href = href; return a; };
const treeName = () => (A.kind === 'g' ? gnm(A.g) : nm(A.r));
const sizeOf = (s) => Array.from(s).reduce((a, c) => a + (/[\u3131-\uD79D\u3040-\u30FF\u4E00-\u9FFF]/.test(c) ? 1 : 0.58), 0);
function words() {
  const L = t(), b = dayOf();
  document.documentElement.lang = LANG; document.title = `${treeName()} · ${L.title}`;
  const sel = $('lang'); sel.value = LANG; sel.setAttribute('aria-label', L.pick);
  const when = $('when'); when.textContent = ''; if (A.kind === 'g' || E.folk) when.append(el('b', '', whose() || L.began), ' · '); when.append(E.folk ? L.whenL(b.m, b.d) : L.when(b.m, b.d));
  const loc = new Date(E.at); if (!E.folk && loc.getTimezoneOffset() !== -540) when.append(el('small', '', L.local(new Intl.DateTimeFormat(L.loc, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(loc))));
  const md = E.folk ? E.folk.d : E.who ? E.who[3] : ''; if (md === '02-29' && b.m === 3) when.append(el('small', '', L.leap(b.y)));      // born on a leap day, in a year without one
  // what AI said of the name this week, with the link right beside it
  const ai = $('ai'); ai.textContent = ''; const see = seeAt;
  if (A.md) ai.append(L.dayRule(Math.min(ON, A.all.length), !!(myDay() && myDay().d === A.md)) + ' ', see(0));
  const row = A.kind === 'g' ? A.g : A.r, slug = A.kind === 'g' ? A.g[5] : A.r[6] || A.r[13], cnt = row[7], ais = row[8], flag = A.kind === 'g' ? (cnt ? 4 : 0) | (A.g[6] ? 1 : 0) : A.r[9];
  if (A.md) { /* said above */ } else if (flag & 4 && D.answers) ai.append(L.ai(D.answers.n, cnt, ais, D.answers.ais, weekSaid()) + ' ', see(slug)); else if (flag & 1) ai.append(L.aiRank + ' ', see(slug)); else if (flag & 2) ai.append(L.aiGroup(grp(A.r)) + ' ', see(((g) => g && g[5])(D.groups.find((g) => g[6] && gnm(g) === grp(A.r))))); else ai.append(L.aiNone);
  if (A.kind === 'g' && !A.md && ai.firstChild) ai.prepend(el('span', 'of', treeName() + ': '));      // whose count it is, once the large name is somebody else's
  setRow('bMe', L.bMe); setRow('bFind', L.bFind); { const wl = letterOf(wordKey(), wordYear()).list.filter((p) => p.t), last = wl[wl.length - 1], who = toWhom(wordKey()); setRow('bWord', wl.length ? L.wordsRow(who, wl.length) : L.wordRow(who)); if (last) $('bWord').firstElementChild.append(el('small', '', `${last.t} · ${last.n}`)); }
  // another birthday of the same day on this tree: a tap goes over to it
  tooRow();
  $('bWord').hidden = !!(E.folk && isMe(E.folk));      // nobody is asked to write to themselves
  setRow('bDay', A.md ? L.dayAll(A.all.length) : L.dayRow);
  // the nearest midnight of all, when it is not this tree's
  const so = $('bSoon'), nb = D.partial ? null : nearest(realNow()); so.hidden = !nb || nb.r === A.r || A.ms.includes(nb.r);
  if (!so.hidden) { const bb = kst(nb.a); so.href = '#s=' + nb.r[11]; so.firstElementChild.textContent = ''; so.firstElementChild.append(nm(nb.r), el('small', '', (nb.a <= realNow() ? L.soonToday : L.soon) + ' · ' + L.md(bb.m, bb.d))); }
  // the names on a group's tree, or the others born the same day
  const o = $('others'); o.textContent = '';
  const put = (rows, max, head) => { o.append(head + ': '); rows.slice(0, max).forEach((r, i) => { if (i) o.append(', '); o.append(link('#s=' + r[11], nm(r))); }); if (rows.length > max) o.append(L.more(rows.length - max)); };
  if (A.kind === 'g') put(A.ms, 24, L.onTree);
  else if (!D.partial) {
    const same1 = D.stars.filter((r) => r !== A.r && r[2] === A.r[2] && r[3] === A.r[3] && (called(r) || called(A.r))).slice(0, 3); if (same1.length) { put(same1, 3, L.twin); o.append(el('br')); }
    const at = D.stars.indexOf(A.r), g = D.groups.filter((x) => x[11].includes(at)).sort((p, q) => q[6] - p[6] || q[11].length - p[11].length)[0];
    if (g) { o.append(L.groupTree + ': ', link('#g=' + g[0], gnm(g))); }
    const sameDay = D.stars.filter((r) => r[3] === A.r[3] && r !== A.r && !same1.includes(r)).sort((p, q) => weight(q) - weight(p) || p[2] - q[2]); if (sameDay.length) { if (g) o.append(el('br')); put(sameDay, 4, L.same); }
  }
  const wk = /^\d{4}-(\d\d)-(\d\d)/.exec((D.answers && D.answers.week) || D.week || ''); $('src').textContent = L.src(wk ? L.md(+wk[1], +wk[2]) : ''); $('note').textContent = L.note;
  phaseWords(true); seat();
}
function phaseNow() {
  const raw = clock() - E.at, dt = raw + hurry(); if (raw >= E.end - E.at && !playing()) return { p: 'past', dt: raw };      // (a piece that came in the last seconds of the day is shown to its end first)
  if (dt < -COUNT) return { p: 'wait', dt }; if (dt < 0) return { p: 'count', dt }; if (dt < WRAP) return { p: 'wrap', dt }; return { p: 'after', dt };
}
function tooRow() { const now = realNow(), list = pv ? [] : besides(nights(A, now), E, now), row = $('bToo'), L = t(); let e = list[0]; if (list.length > 1) { const l = [E, ...list].map((x) => [idOf(x), x]).sort((p, q) => (p[0] < q[0] ? -1 : 1)), i = l.findIndex((x) => x[0] === idOf(E)); e = l[(i + 1) % l.length][1]; }      // of three or more each is reached in turn
  row.hidden = !e; if (e) { setRow('bToo', L.too(e.folk ? e.folk.n : e.who ? nm(e.who) : '')); row.onclick = () => { pick = idOf(e); E = e; color(); lastPhase = ''; lastSec = -1; words(); paint(true); toTree(); }; } }
// the large name: the tree's own, and from the midnight on the name of whose birthday it is
function heroWords(on) {
  const g = A.kind === 'g', star = on && E.y != null, main = star ? whose() : treeName(), L = t();
  const h1 = $('name'), big = Math.max(sizeOf(treeName()), E.y != null ? sizeOf(whose()) : 0), rings = g ? new Set(A.ms.map((r) => r[2])).size : 0;
  h1.className = big > 9 ? 'longest' : big > 6.5 ? 'longer' : big > 4.2 ? 'long' : ''; h1.textContent = main;
  $('sub').textContent = (star ? [L.sayB(E.n), E.folk ? L.atTree(treeName()) : treeName()] : A.md ? [L.daySub(A.all.length)] : g ? [gother(A.g), L.members(A.ms.length, rings, A.g[12] || 0)] : [on ? L.sayB(E.n) : other(A.r), grp(A.r), KO() && D.occ[A.r[10]] ? D.occ[A.r[10]] : '']).filter(Boolean).join(' · ');
}
const turnT = [];
function phaseWords(force) {
  const L = t(), ph = phaseNow(), app = $('app'), g = A.kind === 'g';
  if (ph.p === 'past') { pv = null; pick = null; E = nextEvent(A, realNow()); color(); lastPhase = ''; words(); paint(true); return; }      // the day is over: on to the next midnight
  const preview = isPreview(), on = ph.p === 'wrap' || ph.p === 'after', n = E.n;
  if (force || ph.p !== lastPhase) {
    if (force) { for (const x of turnT.splice(0)) clearTimeout(x); $('name').classList.remove('swap'); $('count').classList.remove('swap'); }      // words that were about to change belong to a midnight that is no longer on the screen
    { const ai = $('ai'), of = ai.querySelector('.of'); ai.hidden = on && !!E.folk; if (of) of.hidden = !(on && E.who); const c = saidOf(), r = $('ray'); r.hidden = !on || !c || !!(c.folk && isMe(E.folk)); r.textContent = r.hidden ? '' : c.folk ? L.rayMine : L.rays(whose() || treeName(), c.n, c.of, weekSaid()); }      // on the night of somebody the fan planted nothing may read as if AI had named them
    tooRow(); app.dataset.phase = ph.p; app.dataset.preview = preview ? '1' : ''; app.dataset.pv = pv ? '1' : '';
    $('kicker').textContent = preview ? L.kPrev + (pv && pv.at > realNow() ? ' · ' + L.realOn(L.md((pv.day || kst(pv.at)).m, (pv.day || kst(pv.at)).d)) : '') : ph.p === 'after' ? (E.who || E.folk ? L.kToday : L.kTodayG) : ph.p === 'wait' ? L.tag : L.kNow;
    const cnt = $('count'), say = on ? (E.y != null ? L.gAfter(whose(), E.y) : L.after(n)) : E.y != null ? L.gBefore(whose(), n, E.y) : g ? L.dBefore(n) : L.before(n - 1, n);
    const turn = !force && lastPhase && ph.p === 'wrap' && !reduced;
    if (turn) { const h1 = $('name'); h1.classList.add('swap'); turnT.push(setTimeout(() => { if (!A || !E || !['wrap', 'after'].includes(phaseNow().p)) { h1.classList.remove('swap'); return; } heroWords(true); h1.classList.add('swap'); requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.remove('swap'))); }, 600), setTimeout(() => { cnt.classList.add('swap'); turnT.push(setTimeout(() => { cnt.textContent = say; cnt.classList.remove('swap'); }, 650)); }, WRAP - 900)); } else { if (!(lastPhase === 'wrap' && ph.p === 'after' && !force)) heroWords(on); cnt.textContent = say; }
    $('bShare').hidden = on || !toGive(); setRow('bShare', L.giftRow);      // on the other days of the year a piece one has can still be given
    $('bCard').hidden = ph.p !== 'after' || (!preview && !sure);      // no picture of a day before the time is known
    const wrote = letterOf(wordKey(), wordYear()).list.some((p) => isMe(p) && p.t); const first = on && !wrote && !$('bWord').hidden; $('bWord').classList.toggle('strong', first); $('bCard').classList.toggle('strong', !first); setRow('bCard', preview ? L.bCardPrev : L.bCard);
    setRow('bPrev', pv ? L.bBack : ph.p === 'after' ? L.bAgain : L.bPrev); $('bPrev').setAttribute('aria-label', pv ? L.bBackLong : ph.p === 'after' ? L.bAgainLong : L.bPrevLong);
    // one person: which ring, and who was born the same year. More than one: that they stand here together, and the first who shares a year
    const mine = $('mine'), fs = fansNow(); mine.hidden = !fs.length;
    if (fs.length) {
      const pool = g ? A.ms : [A.r], twin = fs.map((f) => [f, pool.filter((r) => r[2] === f.y)]).find(([, r]) => r.length), f = twin ? twin[0] : fs[0];
      const one = twin && g ? L.mineG(f.n, f.y, twin[1].map(nm).join(', ')) : (() => { const near = [...pool].sort((p, q) => Math.abs(p[2] - f.y) - Math.abs(q[2] - f.y))[0]; return L.mine(f.n, f.y, near[2] - f.y, nm(near)); })();
      const born = A.md ? A.all.filter((q) => fs.some((f) => f.d === A.md && f.y === q[2])) : []; mine.classList.toggle('same', born.length > 0);      // born on the very same day of the same year
      mine.textContent = born.length ? L.dayExact(born.map(nm).join(', ')) : fs.length === 1 ? one : L.many(fs.map((x) => x.n).join(', ')) + (twin ? ' ' + one : '');
    }
    $('cv').setAttribute('aria-label', g ? L.treeG(gnm(A.g), A.ms.map((r) => `${nm(r)} ${r[2]}`).join(', ')) : L.tree(nm(A.r), A.r[2], on ? n : n - 1));
    if (!force && lastPhase && ph.p === 'wrap' && !reduced) ear.play('round', 0, WRAP / 1000 - 0.4); if (lastPhase === 'wrap' && ph.p === 'after') { ear.play('cut'); ear.play('close', 0.01); }
    lastPhase = ph.p;
  }
  // the clock
  const c = $('clock'), big = $('big');
  if (ph.p === 'wait' || ph.p === 'count') {
    const left = Math.max(0, Math.ceil(-ph.dt / 1000));
    if (left !== lastSec || force) {
      lastSec = left; const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60), s = left % 60, p2 = (x) => String(x).padStart(2, '0');
      c.className = 'clock' + (d ? ' days' : ''); c.textContent = ''; if (d) c.append(String(d), el('span', 'u', L.day)); c.append(`${p2(h)}:${p2(m)}:${p2(s)}`, el('small', '', L.left));
      if (ph.p === 'count' && left > 0 && left < 4) ear.play('tick'); if (ph.p === 'count' && !reduced) { big.textContent = String(left); big.classList.add('on'); } else big.classList.remove('on');
    }
  } else { lastSec = -2; big.classList.remove('on'); }
  drawWords(ph, force);
}

// ---------- 별조각 뽑기: from the midnight on, a finger pressed on the tree gathers the light, and when it lets go it bursts, runs together again and sets into one of eight pieces (shard.js).
// Which one is chance (aura.js). On the day itself one draws as often as one likes; the rarest of that day stands on the tree, in the picture and in the links by itself (of two alike the first),
// and with it how many draws it took. In a preview nothing is counted or kept.
// dg-aura: the rarest of each day, dg-aura-at: when it came, dg-tries: [how many draws, which of them it was], dg-had: every kind that ever came on this device.
// S: the draw of the midnight on the screen { best: the rarest so far, null = not drawn yet, n, at: how many draws and which one brought it, kind: the piece that is on show, quick: a short draw, known: its scene has been seen before, born: when this page first stood before it, t0: when it burst, c: how much light is gathered, rush: how far a press has hurried the light round }
let S = { key: '' };
const isPreview = () => !!pv || VIRTUAL, drawKey = () => shelf(wordKey()) + '|' + wordYear(), nowS = () => performance.now() / 1000;
const drawnAll = () => { try { const x = JSON.parse(store.get('dg-aura') || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } };
const drawnFor = (key) => { const k = drawnAll()[key]; return Number.isInteger(k) && AURAS[k] ? k : null; };
const triesFor = (key) => { const x = readAll('dg-tries')[key]; return Array.isArray(x) && x.length === 2 && x.every((v) => Number.isInteger(v) && v > 0) && x[1] <= x[0] ? x : drawnFor(key) != null ? [1, 1] : [0, 0]; };
const hadAll = () => { let x; try { x = JSON.parse(store.get('dg-had') || '[]'); } catch { x = []; } return new Set([...(Array.isArray(x) ? x : []), ...Object.values(drawnAll())].filter((k) => Number.isInteger(k) && AURAS[k])); };
// one draw of a real day, written down: it is counted, and it takes the place of the one that stands only if it is rarer
function countDraw(key, kind) { const best = drawnFor(key), [n, at] = triesFor(key), better = best == null || rank(kind) > rank(best), had = hadAll(); had.add(kind); if (better) keepDrawn(key, kind); keepIn('dg-tries', key, [n + 1, better ? n + 1 : at]); store.set('dg-had', JSON.stringify([...had])); return better; }
const keepDrawn = (key, kind) => { const all = drawnAll(); all[key] = kind; const ks = Object.keys(all); for (const x of ks.slice(0, Math.max(0, ks.length - 200))) delete all[x]; store.set('dg-aura', JSON.stringify(all)); const at = drawnAt(); at[key] = realNow(); for (const x of Object.keys(at)) if (!(x in all)) delete at[x]; store.set('dg-aura-at', JSON.stringify(at)); };
const drawnAt = () => { try { const x = JSON.parse(store.get('dg-aura-at') || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } };
const scene = () => { const key = drawKey() + (pv ? '|' + pv.t0 : VIRTUAL ? '|v' : ''); if (S.key !== key) { const best = isPreview() ? null : drawnFor(key), [n, no] = best == null ? [0, 0] : triesFor(key); S = { key, kind: best, best, n, at: no, quick: false, known: true, re: -1e6, born: nowS(), t0: -1e6, fan: best == null ? 0 : -1e6, c: 0, rush: 0, hold: 0, auto: false, full: false, told: '' }; } return S; };
const hurry = () => (A && E && S.rush && S.key === drawKey() + (pv ? '|' + pv.t0 : VIRTUAL ? '|v' : '') ? S.rush : 0);
// the light one drew for a midnight, as a letter carries it (aura.js: markOf)
const auraFor = (k, Y) => { const key = shelf(k) + '|' + Y, real = drawnFor(key); return real != null ? markOf(real) : E && isPreview() && S.best != null && S.key.startsWith(key + '|') ? markOf(S.best, true) : null; };
// ---------- a piece drawn on a star's day can be handed on, with the words, to somebody one loves (dg-gift). Until their own midnight has come it is the piece that lies with the words to them.
const readAll = (key) => { try { const x = JSON.parse(store.get(key) || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } }, keepIn = (name, key, v, most = 200) => { const all = readAll(name); delete all[key]; if (v != null) all[key] = v; const ks = Object.keys(all); for (const x of ks.slice(0, Math.max(0, ks.length - most))) delete all[x]; store.set(name, JSON.stringify(all)); };
const giftFor = (k, Y) => { const x = folkOf(k) ? readAll('dg-gift')[k + '|' + Y] : null; return x && Number.isInteger(x.a) && x.a >= 0 && x.a < MARKS && !onlySeen(x.a) && fromOk(x.f) ? { a: drawnFor(x.f.slice(0, -5) + '|' + x.f.slice(-4)) != null ? markOf(drawnFor(x.f.slice(0, -5) + '|' + x.f.slice(-4))) : x.a, f: x.f, ...(callsOk(x.c) ? { c: callsOk(x.c) } : {}) } : null; };      // if a rarer one came on the star's day after that, it is the one that goes
const mineFor = (k, Y) => { const a = auraFor(k, Y); return a == null ? giftFor(k, Y) : { a }; };
const fromName = (f) => { const k = f.slice(0, -5), r = D.stars.find((x) => x[11] === k), g = r ? null : D.groups.find((x) => 'g.' + x[0] === k); return r ? nm(r) : g ? gnm(g) : ''; };
const giftSay = (p) => { const w = p.f && !onlySeen(p.a) && fromName(p.f); return w ? t().gift(p.n, w, t().auras[kindOf(p.a)]) : ''; };
const gemEl = (k, size = 76) => { const i = new Image(); i.src = pieceAt(k); i.alt = t().piece(t().auras[k]); i.className = 'gem'; i.width = i.height = size; return i; };
const auraSay = (a) => `${t().auras[kindOf(a)]} ${AURAS[kindOf(a)].pct}%${onlySeen(a) ? ` (${t().kPrev})` : ''}`;
function burst(kind) {
  const s = scene(), pre = isPreview(); if (!pre) watchClock(); if (!pre && (!sure || phaseNow().p !== 'after' || realNow() >= E.end)) { s.hold = 0; s.auto = false; phaseWords(true); return; }
  // what comes is settled here, as the finger lifts, and written down before anything is shown: closing or reloading the page while it bursts changes nothing
  const wish = Q.get('see'), first = s.best == null, k = !pre ? drawOne() : kind != null ? kind : first && /^[0-7]$/.test(wish || '') ? +wish : drawOne();      // ?see=0..7: which one the first draw of a preview brings (for trying the page out; on a real day it does nothing)
  if (!s.seen) s.seen = new Set(); s.known = s.seen.has(k) || hadAll().has(k); s.seen.add(k); const more = !first && kind == null; s.quick = more && !GRAND.includes(k) && (reduced || (!!s.hasty && s.known)); s.again = more && !GRAND.includes(k) && !s.quick; s.steps = more && !reduced && !s.hasty ? stepsOf(k) : 0; s.was = s.kind; s.hasty = false; s.kind = k;
  const wait = restOf(s.steps), loud = s.quick ? 0.45 : s.again ? 0.8 : GRAND.includes(k) ? 1.3 : 1;
  if (pre) { s.n++; if (first || kind != null || rank(k) > rank(s.best)) { s.best = k; s.at = s.n; } } else { countDraw(s.key, k); s.best = drawnFor(s.key); [s.n, s.at] = triesFor(s.key); }
  $('shard').classList.add('snap'); $('shard').classList.remove('rest'); s.re = -1e6; s.t0 = nowS() + wait; s.given = s.c > 0; if (!s.fan) s.fan = s.t0; s.hold = 0; s.auto = false; s.full = false; { const [a, b] = setsOf(s); ear.play('gather', 0, -1); for (let i = 0; i < s.steps; i++) ear.play('climb', i * STEP, i); ear.play('burst', wait, k, loud); ear.play('set', wait + (k === HIDDEN ? 2.95 : a + b * (GRAND.includes(k) ? 0.15 : 0.35)), k); } const hum = Array.from({ length: s.steps }, () => [8, STEP * 1000 - 8]).flat(); if (navigator.vibrate && !reduced) navigator.vibrate(s.quick ? 14 : [...(hum.length ? [...hum.slice(0, -1), hum[hum.length - 1] + 70] : []), ...[[24], [24, 60, 30], [24, 60, 30, 60, 40], [30, 50, 30, 50, 30, 50, 70], [24, 40, 16], [24, 60, 30, 60, 30], [30, 50, 30, 50, 60], [10, 2900, 40, 60, 40, 60, 90]][s.kind]]); if (s.quick) { lastPhase = ''; phaseWords(true); } else words(); if (!raf) loop();
}
// how long a piece takes to set, when the next draw can be made, and when the rarest of the day takes its place again
const playing = () => S.kind != null && !S.quick && nowS() - S.t0 < (reduced ? 1.6 : freeAt(S) + 1.6);
const crossing = (s = S) => s.kind != null && nowS() < s.t0;
const setsOf = (s) => (s.quick ? [0.06, 0.34] : s.again ? SETS[s.kind].map((x) => x / AGAIN) : SETS[s.kind]), freeAt = (s) => (reduced ? 0.75 : s.quick ? 0.75 : setsOf(s)[0] + setsOf(s)[1] + 0.2), isFree = (s) => s.kind == null || nowS() - s.t0 >= freeAt(s), backAt = (s) => (reduced ? 1.6 : s.quick ? 1.7 : freeAt(s) + 2.6);
// a scene that has been seen before can be passed over with a tap
const passOver = () => { const s = S; if (!A || !E || s.kind == null || s.quick || reduced || !s.known || isFree(s) || phaseNow().p !== 'after' || (!s.again && nowS() - s.t0 < 0.5 && !crossing(s))) return false; ear.play('cut'); ear.play('set', 0.02, s.kind); s.t0 = nowS() - freeAt(s); s.told = ''; phaseWords(false); return true; };
function goBack(s) { if (s.kind === s.best || s.kind == null || nowS() - s.t0 < backAt(s)) return; s.kind = s.best; s.quick = s.again = false; s.known = true; s.t0 = nowS() - 20; s.re = nowS(); phaseWords(false); }
// one step of the press. On its way round the light runs faster while a finger is on it; once the ring has closed it gathers
function step(dt, ph) {
  if (finger != null && !S.hold && canDraw()) press(); const s = scene(), on = s.hold || s.auto; if (ph.p === 'wrap') { if (on) s.rush += dt * 2400; return; } if (ph.p !== 'after') return; if (!s.shut) s.shut = nowS(); if (!on) goBack(s);      // what counts of a press is what comes after the ring has closed
  if (on && !reduced) { ear.play('gather', 0, s.c); s.rang = true; } else if (s.rang) { s.rang = false; ear.play('gather', 0, -1); }
  s.c = on || crossing(s) ? (reduced ? 1 : Math.min(1, s.c + dt / (s.best == null ? GATHER : 0.7))) : Math.max(0, reduced ? 0 : s.c - dt / LETGO); const full = !!on && s.c >= ENOUGH; if (full !== s.full) { s.full = full; if (full && navigator.vibrate && !reduced) navigator.vibrate(12); } if (s.auto && s.c >= 1) burst();
}
const canDraw = () => !!(A && E) && !atDoor && (isPreview() || realNow() < E.end) && sheet.hidden && (isPreview() || sure) && ['count', 'wrap', 'after'].includes(phaseNow().p) && isFree(scene());
// one more, from a mere tap: the light gathers by itself. In the last second and a half of the day there is no time for that, and what comes, comes at once
const another = () => { if (reduced || (!isPreview() && realNow() > E.end - 1500)) { burst(); return; } S.auto = true; phaseWords(false); if (!raf) loop(); };
let finger = null;      // the pointer that rests on the tree: one that was there before the midnight takes the light as soon as there is any
const press = () => { const s = scene(); s.hold = nowS(); if (!raf) loop(); phaseWords(false); };
function letGo(e) {
  if (e && finger !== e.pointerId) return; finger = null; const s = S; if (!s.hold) return; if (e && e.type === 'pointercancel') { s.hold = 0; phaseWords(false); return; }      // a call, a gesture of the phone: the light sinks back and nothing is drawn
  const long = nowS() - Math.max(s.hold, s.shut || 0); s.hold = 0; if (phaseNow().p === 'after' && s.best != null && !reduced && s.c < ENOUGH) { another(); return; }      // from the second draw on a tap is enough: the light goes on gathering by itself
  if (phaseNow().p === 'after' && (s.best != null || (reduced ? long >= 0.3 : s.c >= ENOUGH || long >= ENOUGH * GATHER))) burst(); else phaseWords(false);
}
{
  const f = $('cv').parentElement, off = (e) => { if (S.hold) e.preventDefault(); };
  for (const spot of [f, $('clock')]) { spot.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary || e.target.closest('button')) return; if (passOver()) return; if (S.auto && S.best != null) { S.hasty = true; return; } if (S.kind != null && !canDraw()) return; finger = e.pointerId; if (canDraw()) press(); }); for (const k of ['contextmenu', 'selectstart', 'dragstart']) spot.addEventListener(k, off); spot.addEventListener('touchmove', (e) => { if (S.hold && nowS() - S.hold > 0.18 && e.cancelable) e.preventDefault(); }, { passive: false }); }      // a resting finger that trembles neither scrolls the page nor selects its words
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, letGo);
  const drop = () => { finger = null; if (S.hold) { S.hold = 0; if (A && E) phaseWords(false); } }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); else { last = 0; tick(); } });
  addEventListener('storage', (e) => { if (!A || !E) return; if ((e.key === 'dg-aura' || e.key === 'dg-tries' || e.key === null) && !isPreview() && !S.hold && !S.auto && S.key) { const b = drawnFor(S.key); if (S.kind != null && b != null) { S.best = b; [S.n, S.at] = triesFor(S.key); S.told = ''; } else { const { rush, born, shut } = S; S = { key: '' }; Object.assign(scene(), { rush, born, shut }); } } if (e.key === 'dg-folks') readFolks(); words(); paint(true); });      // the same birthday open in another tab: what was drawn there stands here, too
}
$('bDraw').onclick = () => { if (passOver()) return; if (S.auto && S.best != null) { S.hasty = true; return; } if (!canDraw() || S.auto || S.hold) return; if (S.best != null) { toTree(); another(); return; } scene().auto = true; $('clock').tabIndex = -1; $('clock').focus({ preventScroll: true }); toTree(); if (!raf) loop(); };
$('bDraw').addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });      // a key that is held down is one draw
$('shard').addEventListener('tapped', () => { if (passOver()) return; if (S.auto && S.best != null) { S.hasty = true; return; } if (!canDraw() || S.best == null || S.hold || S.auto) return; another(); });
// the tree in view, with room above it for the light to rise into
const toTree = () => { const r = cv.getBoundingClientRect(), air = Math.min(96, Math.max(0, innerHeight - r.height - 20)); if (r.bottom > innerHeight || r.top < air - 2) scrollTo({ top: Math.max(0, scrollY + (r.bottom > innerHeight ? Math.min(r.bottom - innerHeight + 6, r.top - air) : r.top - air)), behavior: reduced ? 'auto' : 'smooth' }); };
// Once the piece is here the button beside its name leads on: to one's words, and when they are written, to the picture. The way back goes down to the other rows
function nextStep(hush = false) {
  const L = t(), on = !hush && A && E && phaseNow().p === 'after' && scene().kind != null, me = on && E.folk && isMe(E.folk), wrote = on && (me || letterOf(wordKey(), wordYear()).list.some((p) => isMe(p) && p.t)), b = $('bSay');
  b.hidden = !on; $('bPrev').hidden = on; $('bBack').hidden = !on; if (!on) return; b.firstElementChild.textContent = wrote ? L.joinGo : L.say0; b.setAttribute('aria-label', wrote ? L.joinGo : L.wordRow(toWhom(wordKey()))); b.onclick = () => (wrote ? $('bCard') : $('bWord')).onclick(); setRow('bBack', pv ? L.bBackLong : L.bAgainLong); $('bBack').onclick = () => { $('bPrev').onclick(); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); };
}
// what the page says of it: above the tree what to do, or what came out; below it the eight, the commonest first: those ever drawn on this device are bright, the others a shape.
// Of the rarest only how often it comes is told, until it has come (or is looked at in a preview). And while it gets dark nothing says yet what is happening.
// over the large "press": how many answers called the name, and that now it is one's own turn
const callLine = () => { const L = t(), c = saidOf(); return !c || (c.folk && isMe(E.folk)) ? L.lead[0] : c.n ? L.callBy(c.n) : L.callMe; };
const untold = () => { if ($('aloud').textContent) $('aloud').textContent = ''; if ($('drawHow').textContent) $('drawHow').textContent = ''; $('piece').setAttribute('aria-label', ''); $('flat').alt = ''; };      // what is no longer on the page is not left where only a screen reader finds it
function drawWords(ph, force) {
  const s = scene(), box = $('draw'), c = $('clock'), L = t(), on = ph.p === 'wrap' || ph.p === 'after', ready = ph.p === 'after'; $('app').dataset.draw = !on ? '' : s.kind == null ? 'wait' : 'got'; box.hidden = !on; giftShelf(); if (!on) { s.told = ''; untold(); nextStep(); return; }
  const dim = s.kind === HIDDEN && !reduced && nowS() - s.t0 < 3.6, hush = dim || crossing(s), busy = s.hold || s.auto, line = hush ? '…' : s.full && !s.auto ? L.letGo : busy ? L.gather : s.kind == null ? L.press : null, fresh = s.kind != null && s.kind !== s.best, wroteIt = letterOf(wordKey(), wordYear()).list.some((p) => isMe(p) && p.t) || (!isPreview() && s.kind != null && sentOf(s.key)), mark = [LANG, line, s.kind, s.best, s.n, fresh, wroteIt, isPreview(), ready, sure, lost, hush, s.known].join('|'); if (!force && mark === s.told) return; s.told = mark;
  $('app').dataset.hush = dim ? '1' : ''; $('lead').textContent = hush ? '\u00a0' : !isPreview() && !sure ? L.timing : s.kind == null && !busy && !s.full ? callLine() : s.auto && s.best != null ? '\u00a0' : L.lead[s.full && !s.auto ? 2 : busy ? 1 : 3]; if (s.kind != null && !busy && !hush && (isPreview() || sure)) $('lead').textContent = !s.known && s.n > 1 ? L.firstMet : fresh ? L.nowIs : !isPreview() && s.at > 1 ? L.tookN(s.at) : L.lead[3];
  c.className = 'clock said'; c.textContent = ''; if (line) c.append(line); else c.append(L.auras[s.kind], el('small', 'pct', AURAS[s.kind].pct + '%')); if (sizeOf(c.textContent) > 7.2) c.classList.add('small');
  const all = isPreview(); const gotIt = s.kind == null ? '' : hush ? '…' : L.drawGot(L.auras[s.kind], AURAS[s.kind].pct); $('drawHow').textContent = s.kind == null ? L.drawHow : hush ? '…' : all || s.n < 2 ? gotIt + ' ' + L.again : L.tally(s.n, L.auras[s.best], s.at) + ' ' + L.again; $('drawNote').textContent = (all ? L.drawAll : lost ? L.drawLost : L.drawDay) + (!all && wroteIt && s.n > 1 ? ' ' + L.sentStays : ''); $('shelfNote').textContent = lost && !all ? '' : L.shelfNote; $('bDraw').hidden = false; nextStep(dim); const aloud = s.kind == null || hush ? '' : `${L.piece(L.auras[s.kind])}. ${gotIt}${!all && s.n > 1 ? ' ' + L.tally(s.n, L.auras[s.best], s.at) : ''}`; if ($('aloud').textContent !== aloud) $('aloud').textContent = aloud; $('bDraw').firstElementChild.textContent = s.best == null ? L.drawTap : L.drawMore;
  const ul = $('odds'), had = ul.contains(document.activeElement) ? [...ul.querySelectorAll('button')].indexOf(document.activeElement) : -1; ul.textContent = '';
  const mine = hadAll(); ORDER.forEach((k) => { const a = AURAS[k], has = mine.has(k) && !(hush && k === s.kind && !s.known), li = el('li', (k === s.kind && !hush ? 'on' : '') + (has ? ' has' : '')), b = el(all ? 'button' : 'span', 'aura ' + a.id); li.dataset.kind = k; const secret = k === HIDDEN && !has; b.append(secret ? shape(k) : has || (k === s.kind && !hush) ? chip(k) : shape(k)); if (secret) { const q = el('b', '', '???'); q.setAttribute('aria-hidden', 'true'); b.append(q, el('span', 'sr', L.unseen + ' ')); } else b.append(el('b', '', L.auras[k])); b.append(el('em', '', a.pct + '%')); if (all && secret) { const p = el('span', 'aura ' + a.id); p.append(...b.childNodes); li.append(p); ul.append(li); return; } if (all) { b.type = 'button'; b.setAttribute('aria-label', `${L.drawSee(L.auras[k])}, ${a.pct}%${has ? `, ${L.owned}` : ''}`); b.onclick = () => { if (phaseNow().p === 'wrap') S.rush += WRAP; toTree(); burst(k); }; } li.append(b); ul.append(li); });
  if (had >= 0) ul.querySelectorAll('button')[had].focus({ preventScroll: true });
  $('bGift').hidden = all || hush || (!!E.folk && s.kind != null) || !toGive(); $('bGift').firstElementChild.textContent = L.giftRow;
}
// what friends have given stands apart from what was drawn here, on every day of the year: a tap opens one again, with its words
function giftShelf() {
  const L = t(), raw = LANG + (store.get('dg-got') || ''), gb = $('gifts'); if (gb._ === raw) return; gb._ = raw; const gl = gotAll(), gu = gb.querySelector('ul'); gb.hidden = !gl.length; gb.querySelector('h3').textContent = L.gotH; gu.textContent = '';
  for (const p of gl.slice().reverse()) { const li = el('li'), b = el('button'), c = chip(kindOf(p.a)); b.type = 'button'; b.append(c, el('b', '', L.auras[kindOf(p.a)]), el('span', '', p.n)); b.onclick = () => openGift(p, true); li.append(b); gu.append(li); }
}

// ---------- the tree
// one person once, whether a link brought them or they stand here already. The birthday written on this device stands; a link may only add one that is missing
const fansNow = () => { const all = new Map(), family = E && E.folk && !(came && came.k === wordKey()); for (const [l, own] of [[planted.filter((f) => !(f.w && family)), false], [folks, true]]) for (const f of l) { const k = f.n + '.' + f.y, p = all.get(k); if (!p) all.set(k, f); else if (f.d && (own || !p.d)) all.set(k, { ...p, d: f.d }); } return [...all.values()]; };
// a nickname with a letter that the page's own fonts do not hold: the two files with the rest are asked for then, and the names are drawn again
let more = null;
const letters = (typed = '') => { const txt = (typed + [...planted, ...folks].map((f) => f.n).join('') + (came ? came.list.map((p) => p.t).join('') : '') + (store.get('dg-words') || '')).replace(/[^가-힣]/g, ''); if (!txt || !window.FontFace) return Promise.resolve(false); return (more = more || fetch(new URL('fonts/have.txt', import.meta.url)).then((r) => (r.ok ? r.text() : '')).then((t) => ({ have: t, on: null })).catch(() => { more = null; return { have: '', on: null }; })).then((m) => { if (!m.have || ![...txt].some((c) => !m.have.includes(c))) return false; m.on = m.on || Promise.all([900, 700].map((w) => new FontFace('DG Gothic', `url(${new URL(`fonts/dg-gothic-${w}-more.woff2`, import.meta.url)})`, { weight: String(w), unicodeRange: 'U+AC00-D7A3' }).load().then((f) => document.fonts.add(f)))).then(() => { laid = ''; paint(true); return true; }, () => { m.on = null; return false; }); return m.on; }); };
// who called this name: of the week's answers as many rays come in as named whoever's birthday it is, and one's own. Of somebody the fan planted AI was never asked, so there are no grains.
// Where two people bear one name and the answers do not say which (flag 8), nothing is counted and nothing is drawn.
const saidOf = () => { if (!D || !E || !A) return null; if (E.folk) return { n: 0, of: 0, folk: true }; return askedOf(E.who || (A.kind === 'g' ? A.g : A.r), !E.who && A.kind === 'g'); }, askedOf = (r, group) => (!r || !D.answers || (!group && r[9] & 8) || (!r[7] && namesake(r)) ? null : { n: r[7] || 0, of: D.answers.n });
const twinNames = new Map(), namesake = (r) => { if (!twinNames.has(r)) twinNames.set(r, D.stars.some((x) => x !== r && x[7] && x[0] === r[0])); return twinNames.get(r); };      // nobody called this one, but somebody of the same name was: then nothing is said, rather than that there was no answer
const byYear = () => { const by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0]; return by; };
const spec = (fans, fanA) => specOf({ kind: A.md ? 'd' : A.kind, star: A.kind === 's' ? { y: A.r[2], label: nm(A.r) } : null, members: A.ms.map((r) => ({ y: r[2], label: nm(r) })), fans: fans.map((f) => ({ y: f.y, label: f.n })), ny: dayOf().y, evY: E.y, Y0: D.Y0, by: byYear(), fanA });
const evWord = () => t().ringNth(E.n);
const cv = $('cv'), ctx = cv.getContext('2d'), au = $('aura'), actx = au.getContext('2d'), under = document.createElement('canvas'), uctx = under.getContext('2d');
// The wood (plate.js) is drawn by the telephone's graphics once the first screen stands; until it is there the flat tones hold its place. The light on it has a place of its own, `sun`,
// that moves a little with the finger, with the scroll and, when a tree first stands, by itself
const shop = Q.get('wood') === '0' ? () => null : woodshop({ force: Q.has('wood') }); let grown = false, stood = false, stalls = 0, sun = [0, 0], sunT = 0, sunKey = '';
const soonGrow = () => { if (!grown) (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(() => { if (busy()) setTimeout(soonGrow, 900); else grow(); }, { timeout: 1200 }); }, busy = () => !atDoor && !!A && (finger != null || !!(S.hold || S.auto) || S.c > 0 || crossing(S) || (S.kind != null && nowS() - S.t0 < LASTS));      // never under a finger that presses, nor in the middle of a burst
const grow = () => { if (grown) return; grown = true; setWood((o, px, lit) => { if (stalls > 1) { stood = false; return null; } if (lit === 'here') return stood; const k = lit ? 'lit' + lit.kind + '.' + lit.ring.toFixed(3) : o.live ? '' : 'rest'; const got = shop({ id: o.id, fam: o.fam, sc: o.sc, rings: o.rings, px }, lit ? { ...lit, A: [0.10, 0.06], t: lit.kind } : { A: o.live ? sun : [0, 0] }, k); stood = !!got; return got; }); if (atDoor) gateFit(); else if (A) { laid = ''; sunT = performance.now(); paint(true); sunny(); } };
// where the light stands: it comes in from the left as a tree appears, and then follows what the visitor does
const sunAt = () => { const s = reduced ? 1 : Math.min(1, (performance.now() - sunT) / 2600), e = 1 - (1 - s) ** 3; return [-0.62 * (1 - e) + 0.16 * Math.sin(scrollY / 260) + lean[0], -0.30 * (1 - e) + 0.10 * Math.cos(scrollY / 200) - 0.10 + lean[1]]; };
let lean = [0, 0], sunRaf = 0, heavy = 0;      // heavy: how many steps in a row took too long. After four the light goes straight to where it ends (5) and stays there (6)
function sunny() {
  if (sunRaf || !grown || few || heavy > 5) return;
  sunRaf = requestAnimationFrame(() => {
    sunRaf = 0; if (!A || atDoor || !['wait', 'count'].includes(phaseNow().p)) return; const [x, y] = sunAt(), k = x.toFixed(3) + y.toFixed(3);
    if (k !== sunKey) { sunKey = k; sun = [x, y]; laid = ''; const t0 = performance.now(); paint(true); heavy = heavy === 5 ? 6 : performance.now() - t0 > 30 ? heavy + 1 : 0; }
    if (heavy === 4) { heavy = 5; sunT = -1e9; lean = [0, 0]; } if (heavy === 5 || (!reduced && performance.now() - sunT < 2600)) sunny();
  });
}
addEventListener('scroll', () => sunny(), { passive: true });
addEventListener('pointermove', (e) => { if (reduced || heavy > 4) return; lean = [(e.clientX / innerWidth - 0.5) * 0.44, (e.clientY / innerHeight - 0.5) * 0.30]; sunny(); }, { passive: true });
let few = false, raf = 0, painted = '', laid = '', sp = null, sc = null;
// The piece stands in the heart of its tree. What draws it is fetched while the light is still on its way round, and nothing waits for it: without it the light alone is there.
let maker = null, piece = null, tried = 0, held1 = 0; for (const k of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) $('piece').addEventListener(k, (e) => { if (k !== 'pointermove' || e.buttons) held1 = nowS(); });
const pieceAt = (k) => new URL(`shard/${AURAS[k].id}.webp`, import.meta.url).href;
// Everything of it is asked for while the page is idle, long before a midnight, so that nothing is asked of a server at that moment
const keptPics = [], making = () => import('./shard.js'), ahead = () => { if (keptPics.length) return; making().catch(() => {}); for (const a of AURAS) for (const s of (navigator.connection && navigator.connection.saveData ? ['-s'] : ['-s', ''])) { const i = new Image(); i.src = new URL(`shard/${a.id}${s}.webp`, import.meta.url).href; keptPics.push(i); } };
function gem(ph) {
  const q = scene(), on = ph.p === 'after' && q.kind != null, box = $('shard'); if ((ph.p === 'count' || ph.p === 'wrap' || ph.p === 'after') && !maker && performance.now() > tried) { tried = performance.now() + 8000; maker = making().then((m) => { piece = m.mountShard(box, $('piece'), $('flat'), { at: pieceAt, quiet: reduced, soft: Q.has('soft') }); paint(true); }, () => { maker = null; }); }
  if (!piece) return; const since = nowS() - q.t0, [a, b] = q.kind == null ? SETS[0] : setsOf(q), f = (!on ? 0 : reduced ? 1 : Math.max(0, Math.min(1, (since - a) / b))) * (q.re > 0 ? Math.min(1, (nowS() - q.re) / 0.3) : 1) * (q.kind !== q.best && !reduced ? Math.max(0, Math.min(1, (backAt(q) - since) / 0.22)) : 1) * Math.max(0, 1 - q.c * 2.2); if (f <= 0) { if (!box.hidden) { box.hidden = true; piece.hide(); $('piece').setAttribute('aria-label', ''); $('flat').alt = ''; } return; }
  const w = cv.clientWidth, [wide, mid] = sp ? showAt({ id: A.id, w, sc, rings: sp.rings }) : [Math.round(w * 0.54), Math.round(w * 0.55)], spotted = `${w}.${wide}.${mid}`; if (box.hidden || box.dataset.w !== spotted) { box.hidden = false; box.dataset.w = spotted; box.style.width = box.style.height = wide + 'px'; box.style.top = cv.offsetTop + mid + 'px'; }      // below the names, so that whose day it is stays to be read
  const k = AURAS[q.kind].id; if (box.dataset.kind !== k) box.dataset.kind = k; const say = `${t().piece(t().auras[q.kind])}. ${t().pieceTurn}`; if ($('piece').getAttribute('aria-label') !== say) { $('piece').setAttribute('aria-label', say); $('flat').alt = t().piece(t().auras[q.kind]); } box.style.setProperty('--s', (w * 0.3 / wide).toFixed(3)); const rest = q.kind === q.best && since > a + b + (q.quick || q.again ? 1.9 : 3.2), [fx, fy] = sp ? footAt({ id: A.id, cx: w / 2, cy: w / 2, sc, rings: sp.rings }) : [w / 2, w / 2], go = `${(fx - w / 2).toFixed(1)}px ${(fy - mid).toFixed(1)}px`; box.style.setProperty('--f', Math.min(1, f * 1.4).toFixed(2)); if (box.dataset.go !== go) { box.dataset.go = go; box.style.setProperty('--x', go.split(' ')[0]); box.style.setProperty('--y', go.split(' ')[1]); } if (since > 0.08 && box.classList.contains('snap')) box.classList.remove('snap'); box.classList.toggle('rest', rest); piece.show(q.kind, f);
}
function paint(force) {
  if (!D || !A) return;
  const ph = phaseNow(); gem(ph); const w = Math.max(200, Math.round(cv.getBoundingClientRect().width)), dpr = Math.min(3, window.devicePixelRatio || 1), px = Math.round(w * dpr);
  if (cv.width !== px) { cv.width = cv.height = px; force = true; }
  const q = scene(), at = nowS(), wrap = ph.p === 'wrap' ? Math.min(0.9999, ph.dt / WRAP) : ph.p === 'after' ? 1 : 0, age = wrap >= 1 ? Math.min((ph.dt - WRAP) / 1000, Math.max(0, at - q.born)) : -1, over = wrap >= 1 && crossing(q), since = wrap >= 1 && q.kind != null && !over ? at - q.t0 : -1;
  const live = !reduced && (since >= 0 ? since < LASTS : age >= 0) || q.c > 0, fanA = wrap >= 1 && q.fan ? Math.max(0, Math.min(1, (at - q.fan) * 1000 / FANLIGHT)) : 0;      // once the light has burst, the rings fans stand on take it too
  const before = ph.p === 'count' ? Math.max(0, Math.min(1, (ph.dt + 3000) / 900)) : 0, lit = ph.p === 'wrap' || ph.p === 'after' || before > 0;
  const key = [w, dpr, A.id, E.at, LANG, ph.p, wrap.toFixed(4), fanA.toFixed(2), before.toFixed(2), q.kind, q.c.toFixed(3), live ? at.toFixed(2) : '', fontsReady].join('|'); if (!force && key === painted) return; painted = key;
  const call = saidOf(), o = { cx: w / 2, cy: w / 2, id: A.id, fam, fonts: F, fanA, said: call && { ...call, mine: q.kind != null ? 1 : reduced ? 0 : q.c } };
  // the still part of the tree is painted once and kept; while the light moves only the light, the names and the midnight's ring are drawn
  const ukey = [w, dpr, A.id, E.at, LANG, fontsReady].join('|');
  if (force || ukey !== laid) { laid = ukey; sp = spec(fansNow(), fanA); sc = scaleOf({ ...sp.scale, R: (w / 2 - 2) / REACH }); if (under.width !== px) under.width = under.height = px; uctx.setTransform(dpr, 0, 0, dpr, 0, 0); uctx.clearRect(0, 0, w, w); drawTree(uctx, { ...o, sc, rings: sp.rings, layer: 'base', live: true }); }
  for (const k of sp.rings) if (k.st === 'fan') k.a = fanA;
  const L = lit ? lightOf({ wrap, t: over && q.was != null ? Infinity : since < 0 ? -1 : live && since < LASTS ? since * (q.again ? AGAIN : 1) : Infinity, before, still: reduced && wrap >= 1, kind: (over ? q.was : q.kind) || 0, charge: reduced ? 0 : q.c, age: Math.min(age, LASTS), now: at % 1000, quick: q.quick, again: !!q.again }) : null, set0 = L && over ? (L.cross = { at: (at - q.t0 + restOf(q.steps)) / STEP, n: q.steps, kind: q.kind }) : L && q.kind != null && !reduced ? (L.set = (since - setsOf(q)[0] + 0.9) / (setsOf(q)[1] + 0.3)) : 0, z = reduced || wrap < 1 ? 1 : giveOf(q.c, q.given ? since : -1), lay = L && L.halo > 0 ? aura(w, L, z, q.kind == null && age >= LASTS && !q.c ? ukey0([w, A.id, E.at]) : '') : null; if (!lay && au.width > 1) au.width = au.height = 1; { const d = reduced ? 0 : duskOf(L), v = d > 0.004 ? d.toFixed(3) : ''; if ($('dusk').dataset.v !== v) { $('dusk').dataset.v = v; $('dusk').style.opacity = v || 0; $('app').dataset.dusk = v ? '1' : ''; } }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, px, px); ctx.setTransform(z, 0, 0, z, px * (1 - z) / 2, px * (1 - z) / 2); ctx.drawImage(under, 0, 0); ctx.setTransform(dpr * z, 0, 0, dpr * z, px * (1 - z) / 2, px * (1 - z) / 2);      // z: the whole tree gives a little under the finger
  const now = { ...o, sc, rings: sp.rings, wrap, ghost: ph.p === 'wait' || ph.p === 'count', evLabel: evWord(), L, aura: lay, alone: true, few };
  if (!L) drawTree(ctx, { ...now, layer: 'names' }); drawTree(ctx, { ...now, layer: 'ev', over: !!L }); if (L && L.calls > 0) drawCall(ctx, now);
}
// the soft light stands on a small canvas of its own behind the tree, as wide as the screen lets it be (data-whole: all of it, for the film of the page), and the tree takes the same picture over its rings
const ukey0 = (a) => a.join('|');
function aura(w, L, z = 1, rested = '') {      // rested: the light waits and no longer changes, so what was drawn of it stays
  const ext = sc.R * AURA, c = cv.getBoundingClientRect(), f = au.parentElement.getBoundingClientRect(), vw = document.documentElement.clientWidth, cx = c.left + w / 2, all = au.dataset.whole, x0 = all ? cx - ext : Math.max(0, cx - ext), x1 = all ? cx + ext : Math.min(vw, cx + ext), W = x1 - x0, H = 2 * ext, k = Math.min(1, (few ? 300 : vw >= 900 ? 860 : 620) / H), pw = Math.round(W * k), phh = Math.round(H * k);
  if (au.width !== pw || au.height !== phh) { au.width = pw; au.height = phh; }
  const css = `left:${(x0 - f.left).toFixed(1)}px;top:${(c.top + w / 2 - ext - f.top).toFixed(1)}px;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px`; if (au.dataset.at !== css) { au.dataset.at = css; au.style.cssText = css; }
  if (rested && au.dataset.rested === rested + pw + css) return (q) => q.drawImage(au, 0, 0, pw, phh, w / 2 - (cx - x0) / z, w / 2 - ext / z, W / z, H / z); au.dataset.rested = rested ? rested + pw + css : '';
  actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, pw, phh); actx.setTransform(k, 0, 0, k, 0, 0); if (z !== 1) { actx.translate(cx - x0, ext); actx.scale(z, z); actx.translate(x0 - cx, -ext); } drawAura(actx, { cx: cx - x0, cy: ext, id: A.id, fam, sc, rings: sp.rings, L, few });
  return (q) => q.drawImage(au, 0, 0, pw, phh, w / 2 - (cx - x0) / z, w / 2 - ext / z, W / z, H / z);
}
const moving = () => { const ph = phaseNow(); if (ph.p === 'wrap' || ph.p === 'count') return true; if (ph.p !== 'after') return false; const q = scene(); if (q.hold || q.auto || q.c > 0) return true; if (q.kind == null ? !reduced : q.kind !== q.best) return true; const s = q.kind == null ? (ph.dt - WRAP) / 1000 : nowS() - q.t0; return s < (reduced ? 1 : LASTS + 0.3); };
// (the page asks for a word once the piece lies in its ring, and never while somebody is still turning it)
function tick() { if (atDoor) doorClock(); if (!A) { watchClock(); return; } watchClock(); follow(); if (asked === 'soon' && S.n > 1) asked = true; if (asked === 'soon' && S.kind != null && !S.hold && nowS() - Math.max(S.t0 + (reduced ? 0 : SETS[S.kind][0] + SETS[S.kind][1] + 2.4), held1) > (reduced ? 1.2 : 2.6)) { asked = true; if (sheet.hidden) join(); } phaseWords(false); if (moving()) { if (!raf) loop(); } else paint(false); }
// A real midnight of this tree never goes by unseen: ten seconds before it strikes a preview ends, or the page leaves somebody whose day is already on
let eyes = Infinity;      // when it last looked: a midnight that struck while a sheet lay over the tree is shown as soon as the sheet is gone
function follow() {
  if (VIRTUAL || !sheet.hidden || S.hold || S.auto || (!pv && playing())) return; const now = realNow(), from = eyes; eyes = now; const e = nextEvent(A, now); if (!(e.at > now && e.at - now <= COUNT) && !(e.at > from && e.at <= now && sure) || (!pv && idOf(e) === idOf(E) && e.at === E.at)) return;
  pv = null; pick = idOf(e); E = e; color(); lastPhase = ''; lastSec = -1; words(); paint(true); toTree();
}
// while the light moves every frame is drawn; once it has burst and only the sheen still turns, twenty a second are enough. A phone that cannot keep up gets a simpler light.
let last = 0, pace = 16;
function loop() { raf = requestAnimationFrame((at) => { if (!A || !E) { raf = 0; return; } const ph = phaseNow(), q = scene(), calm = ph.p === 'after' && !q.hold && !q.auto && !(q.c > 0) && (q.kind == null ? nowS() - q.born > 1.5 && ph.dt > WRAP + 1500 : nowS() - q.t0 > 6 * longOf(q.kind)); if (calm && at - last < 48) { raf = 0; loop(); return; } if (stood && last && at - last > 600 && at - last < 5000 && !Q.has('wood') && ++stalls === 2) laid = '';      // the picture stood still twice: this machine is better off with the flat tones
  if (!calm && last && at - last < 400) { pace += (at - last - pace) * 0.08; if (pace > 34) few = true; } step(last ? Math.min(0.25, (at - last) / 1000) : 0.016, ph); last = at; raf = 0; if (!A || !E) return; phaseWords(false); paint(false); if (moving()) loop(); }); }
// the whole tree on the first screen: as wide as the page, or as tall as what the words above leave. Measured once for a tree, so nothing moves at midnight.
function seat() { const r = cv.parentElement.getBoundingClientRect(), room = document.documentElement.clientHeight - (r.top + scrollY) - 10; cv.style.width = innerWidth >= 900 ? '' : Math.round(Math.max(200, Math.min(r.width, room))) + 'px'; }
let wide = innerWidth; addEventListener('resize', () => { if (A && innerWidth !== wide) { wide = innerWidth; seat(); } if (atDoor) gateFit(); paint(true); });

// ---------- a preview of the midnight, for those who cannot wait for it
let asked = false;      // after the first midnight a visitor sees, the page asks once who was standing there
function startPreview(sec = 5, ev = null, own = false) {
  if (!ev && !pv && !VIRTUAL && sure && E.at <= realNow() && realNow() < E.end) { const s = scene(); s.rush = E.at - realNow(); s.shut = 0; s.c = 0; lastPhase = ''; lastSec = -1; words(); paint(true); toTree(); return; }      // on the day the light goes round once more, and it is still the real one: what is drawn then counts
  if (ev && !VIRTUAL && ev.at <= realNow() && realNow() < ev.end) { pv = null; E = ev; pick = idOf(ev); color(); lastPhase = ''; lastSec = -1; words(); paint(true); toTree(); return; }      // it is the day itself: no preview of it, the real one
  E = ev || (pv ? E : nextEvent(A, realNow(), own)); if (own && !folks.length) asked = 'soon'; color(); pv = { at: E.at, t0: performance.now(), from: E.at - sec * 1000 }; lastPhase = ''; lastSec = -1; words(); tick();
  toTree();      // the whole tree in view for the moment
}
function stopPreview() { pv = null; E = nextEvent(A, realNow()); color(); lastPhase = ''; lastSec = -1; words(); paint(true); }
$('bPrev').onclick = () => { if (pv) stopPreview(); else startPreview(reduced ? 1 : 5); };
for (const [k, L] of Object.entries(LANGS)) { const o = el('option', '', L.name); o.value = k; $('lang').append(o); } $('lang').value = LANG;
// the sound can be switched off wherever it is heard, and stays off
const hearing = () => { for (const b of document.querySelectorAll('.ear')) { b.hidden = !ear.can; b.setAttribute('aria-pressed', String(ear.on)); b.setAttribute('aria-label', t().ear); } }, earOn = () => { const v = !ear.on; store.set('dg-ear', v ? null : '0'); ear.set(v); hearing(); if (v) ear.play('tick'); };
for (const b of document.querySelectorAll('.ear')) b.onclick = earOn; hearing();
$('lang').onchange = (e) => { LANG = e.target.value; store.set('dg-lang', LANG); hearing(); if (atDoor) { door(); return; } if (!A) return; if (A.md) { route(true); return; } lastPhase = ''; words(); paint(true); };

// ---------- sheets
const sheet = $('sheet'), shT = $('shT'), shB = $('shB'); let opener = null;
let over = false, hash0 = location.hash;      // over: the entry a sheet has laid is the one we stand on
// the page behind a sheet can neither be reached by a finger nor by a key, and Back closes the sheet before it leaves the page
function openSheet(title, build, quiet = false) { if (sheet.hidden) opener = document.activeElement; $('app').inert = true; if (!(history.state && history.state.sheet)) { try { history.pushState({ sheet: 1 }, ''); over = true; hash0 = location.hash; } catch { /* a frame that keeps no history */ } } shT.textContent = title; shB.textContent = ''; build(shB); setRow('shX', t().close); sheet.hidden = false; const f = shB.querySelector('input, button'); if (quiet) { shT.tabIndex = -1; shT.focus({ preventScroll: true }); } else if (f) f.focus(); }
let stage = null;      // the piece that turns inside an opened gift: it goes when the sheet does
function hideSheet() { if (stage) { const s = stage; stage = null; s(); } sheet.hidden = true; $('app').inert = false; }
function closeSheet() { const was = sheet.hidden; hideSheet(); if (!was && opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true }); }
sheet.addEventListener('input', (e) => letters(e.target.value || ''));      // a rare letter stands in the page's own type while it is being written, too
$('shX').onclick = closeSheet; sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
const rowBtn = (text, on, cls = '') => { const b = el('button', 'row ' + cls); b.type = 'button'; b.append(el('span', '', text), el('i', '', '→')); b.onclick = on; return b; };
// a picture or a film handed to the telephone: kept as a file, or given straight to somebody
const saveFile = async (f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const canGive = (f) => !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })), giveFile = async (f) => { try { await navigator.share({ files: [f] }); } catch (e) { if (!e || e.name !== 'AbortError') await saveFile(f); } };
const field = (label, attrs) => { const l = el('label', 'field'); l.append(el('span', '', label)); const i = document.createElement('input'); Object.assign(i, attrs); l.append(i); return [l, i]; };

// ---------- 한마디: what people wrote to the one whose birthday it is. Kept on this device, and carried on only inside a link somebody sends.
const wordKey = () => (E.folk ? folkKey(E.folk.n, E.folk.y) : E.who ? E.who[11] : 'g'), wordYear = () => dayOf().y, shelf = (k) => (k === 'g' ? 'g.' + A.id : k);
const allWords = () => { try { const x = JSON.parse(store.get('dg-words') || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } };
const sane = (l) => (Array.isArray(l) ? l : []).map((p) => ({ n: cleanName(p && p.n), y: +(p && p.y), t: cleanWord(p && p.t), ...(p && Number.isInteger(p.a) && p.a >= 0 && p.a < MARKS ? { a: p.a, ...(fromOk(p.f) ? { f: p.f, ...(callsOk(p.c) ? { c: callsOk(p.c) } : {}) } : {}) } : {}), ...(p && Number.isInteger(p.r) && p.r > 0 && p.r < 100 ? { r: p.r } : {}) })).filter((p) => p.n && (p.t || p.a != null) && p.y >= 1900 && p.y <= 2100);
// What a link brings is laid together with what is here as soon as it is opened. My own words stand as they are here; of somebody else's the ones changed last stand (r),
// and what was deleted here, or replaced by later words, does not come back with an old link (dg-gone)
const letterOf = (k, Y) => ({ k, Y, list: withMine(k, Y, sane(allWords()[shelf(k) + '|' + Y])) });
const goneAll = () => { try { const x = JSON.parse(store.get('dg-gone') || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } }, sign = (p) => [p.n, p.y, p.t].join('\n');
const letGone = (k, Y, ps) => { if (!ps.length) return; const all = goneAll(), key = shelf(k) + '|' + Y, l = [...new Set([...(Array.isArray(all[key]) ? all[key] : []), ...ps.map(sign)])].slice(-48); delete all[key]; all[key] = l; const ks = Object.keys(all); for (const x of ks.slice(0, Math.max(0, ks.length - 60))) delete all[x]; store.set('dg-gone', JSON.stringify(all)); };
function takeIn(L) {
  const key = shelf(L.k) + '|' + L.Y, own = sane(allWords()[key]), gone = new Set(Array.isArray(goneAll()[key]) ? goneAll()[key] : []), inc = L.list.filter((p) => !gone.has(sign(p)) && !own.some((q) => sameOne(q, p) && (isMe(p) || (q.r || 0) > (p.r || 0))));
  const passed = own.filter((q) => inc.some((p) => sameOne(p, q) && p.t !== q.t)); letGone(L.k, L.Y, passed); keepWords(L.k, L.Y, weave(own, inc).sort((p, q) => place(L.list, p) - place(L.list, q)));
}
const place = (l, p) => { const i = l.findIndex((q) => sameOne(q, p)); return i < 0 ? l.length : i; };
// one's own line always carries the light one drew, also when it was drawn after the words were written, and even without words
const withMine = (k, Y, list) => { const a = mineFor(k, Y), me = whoAmI(); if (a == null || !me) return list; const i = list.findIndex((p) => p.n === me.n && p.y === me.y), bareOf = ({ a: _a, f: _f, ...p }) => p; return i < 0 ? [...list, { ...me, t: '', ...a }] : list.map((p, j) => (j === i ? { ...bareOf(p), ...a } : p)); };
const keepWords = (k, Y, list) => { const all = allWords(); delete all[shelf(k) + '|' + Y]; all[shelf(k) + '|' + Y] = list.slice(-24); const ks = Object.keys(all); for (const x of ks.slice(0, Math.max(0, ks.length - 60))) delete all[x]; store.set('dg-words', JSON.stringify(all)); letters(); };
const toWhom = (k) => { const f = folkOf(k), r = f || k === 'g' ? null : D.stars.find((x) => x[11] === k); return f ? f.n : r ? nm(r) : treeName(); };
const whoAmI = () => { try { const m = JSON.parse(store.get('dg-me') || 'null'); return m && cleanName(m.n) && m.y >= 1900 ? { n: cleanName(m.n), y: +m.y } : null; } catch { return null; } };
// who I am is changed in one place: my entry keeps its birthday, and the words I wrote here go on being mine
function setMe(n, y, d) {
  readFolks(); const was = whoAmI(), me = { n, y }, moved = was && !sameOne(was, me), i = folks.findIndex((f) => sameOne(f, moved ? was : me)), old = i >= 0 ? folks[i] : null, rest = folks.filter((f) => !sameOne(f, me) && !(moved && sameOne(f, was))), twin = folks.find((f) => sameOne(f, me)), day = d || (old && old.d) || (twin && twin.d);
  if (!old && !twin && rest.length >= 8) { store.set('dg-me', JSON.stringify(me)); return false; } rest.splice(i >= 0 ? Math.min(i, rest.length) : rest.length, 0, day ? { ...me, d: day } : me); folks = rest; store.set('dg-me', JSON.stringify(me)); keep();
  if (moved) { const all = allWords(); let hit = false; for (const k of Object.keys(all)) { const l = sane(all[k]); if (l.some((p) => sameOne(p, was)) && !l.some((p) => sameOne(p, me))) { all[k] = l.map((p) => (sameOne(p, was) ? { ...p, ...me } : p)); hit = true; } } if (hit) store.set('dg-words', JSON.stringify(all)); }
  return true;
}
const isMe = (p) => { const m = whoAmI(); return !!m && m.n === p.n && m.y === p.y; };
const nth = (k, Y) => { const L = t(), f = folkOf(k), r = D.stars.find((x) => x[11] === k); return f ? (Y > f.y ? L.sayB(Y - f.y) : '') : r ? L.sayB(Y - r[2]) : A.kind === 'g' && A.g[3] ? L.said(Y - A.g[3]) : ''; };
const pastOf = (k, Y) => Object.keys(allWords()).filter((x) => x.startsWith(shelf(k) + '|') && sane(allWords()[x]).some((p) => p.t)).map((x) => +x.slice(x.lastIndexOf('|') + 1)).filter((y) => y < Y).sort((a, b) => b - a).slice(0, 3);
// the letter as it is read: every word large, in the order they were written
function letterSheet(box, k, Y) {
  const L = t(), all = letterOf(k, Y).list, mine = all.find(isMe), again = () => { box.textContent = ''; letterSheet(box, k, Y); lastPhase = ''; words(); paint(true); };
  const ev = eventOf(k, Y); box.append(el('p', '', [nth(k, Y), String(Y)].filter(Boolean).join(' · ')));
  const ul = el('ul', 'letter');
  for (const p of all) { const li = el('li'), x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', L.remove(p.n)); x.onclick = () => { if (isMe(p)) keepIn('dg-gift', k + '|' + Y, null); letGone(k, Y, [p]); keepWords(k, Y, sane(allWords()[shelf(k) + '|' + Y]).filter((q) => !sameOne(q, p))); planted = planted.filter((q) => !(q.n === p.n && q.y === p.y)); again(); }; const by = el('span', '', `${p.n} · ${p.y}${p.a == null || !p.t ? '' : ' · ' + auraSay(p.a)}`); li.append(el('p', 'w', p.t || auraSay(p.a)), by); if (p.a != null) { li.className = 'has'; const say = giftSay(p); if (say) by.append(el('small', '', say)); li.append(gemEl(kindOf(p.a))); if (folkOf(k) && p.f && !onlySeen(p.a) && fromName(p.f)) { const c = el('button', 'pill', L.giftSee), d = ev ? ev.day || kst(ev.at) : null, day = d ? `${d.y}${String(d.m).padStart(2, '0')}${String(d.d).padStart(2, '0')}` : ''; c.type = 'button'; c.onclick = () => openGift({ n: p.n, t: p.t, a: p.a, f: p.f, to: folkOf(k).n, w: 1, ...(p.c ? { c: p.c } : {}), ...(day ? { d: day } : {}) }, 'play'); li.append(c); } } if (p.t || p.f || !isMe(p)) li.append(x); ul.append(li); }
  if (all.length) box.append(ul);
  box.append(rowBtn(mine && mine.t ? L.wordEdit : all.some((p) => p.t) ? L.wordToo : L.wordRow(toWhom(k)), () => { closeSheet(); join(k, Y); }, mine && mine.t ? '' : 'strong'));
  if (all.length) sendRow(box, k, Y, mine && mine.t ? 'strong' : '');
  for (const y of pastOf(k, Y)) box.append(rowBtn(L.past(y), () => { shB.textContent = ''; letterSheet(shB, k, y); shT.focus({ preventScroll: true }); }));      // what was written for the birthdays before
  if (ev) box.append(rowBtn(L.seeNight, () => { closeSheet(); scrollTo(0, 0); startPreview(reduced ? 1 : 3.4, ev); }));
}
// the midnight a letter is about, when it is still to come or is today
const eventOf = (k, Y) => { const now = realNow(), e = nights(A, now).find((x) => idOf(x) === k); return e && (e.day || kst(e.at)).y === Y ? e : null; };
// a day gives away somebody's birthday, so a link from that tree leads to the first tree of the door, unless they choose to send the day
const firstTree = () => gnm(doorGroups()[0] || D.groups[D.top]);
const baseUrl = () => { if (A.md) { const g = doorGroups()[0] || D.groups[D.top]; return (meta('root') && g[14] ? new URL(`g/${encodeURIComponent(g[14])}/`, ROOT).href + '#' : location.origin + location.pathname + '#g=' + g[0] + '&'); } const slug = A.kind === 'g' ? A.g[14] : A.r[12], own = meta('root') && slug; return own ? new URL(`${A.kind}/${encodeURIComponent(slug)}/`, ROOT).href + '#' : location.origin + location.pathname + '#' + (A.kind === 'g' ? 'g=' : 's=') + A.id + '&'; };
// 이 말, 또 누구에게 해 주고 싶어요? Once words to a star have been handed on, the same words can go to somebody one loves
function alsoRow(box, k, Y) {
  const L = t(), mine = letterOf(k, Y).list.find(isMe); if (folkOf(k) || !mine || !mine.t || box.querySelector('.also')) return; const b = el('div', 'also'), others = folks.filter((f) => !isMe(f)), to = (f) => { closeSheet(); const ev = f.d ? folkEvent(f, realNow()) : null; join(folkKey(f.n, f.y), ev ? ev.day.y : kst(realNow()).y, mine.t, mine.a != null && !onlySeen(mine.a) ? { a: mine.a, f: mine.f || `${shelf(k)}.${Y}` } : null); };
  b.append(el('h3', '', L.also)); for (const f of others.slice(0, 4)) b.append(rowBtn(L.to(f.n), () => to(f), 'strong'));
  b.append(rowBtn(others.length ? L.alsoNew : L.alsoGo, () => { closeSheet(); openSheet(L.also, (q) => { q.append(el('p', 'quote', mine.t)); folkSheet(q, to); }); }, others.length ? '' : 'strong')); if (mine.a != null && !onlySeen(mine.a)) b.append(rowBtn(L.giftRow, () => giftSheet(mine.t))); box.append(b); b.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
}
function sendRow(box, k, Y, cls) {
  const L = t(), all = letterOf(k, Y).list, url = () => baseUrl() + 'w=' + pack({ k, Y, list: all }), out = all.slice(0, Math.max(0, all.length - MOST));
  box.append(copyRow(L.wordSend, url, cls, () => alsoRow(box, k, Y)), el('p', '', (out.length ? L.wordFull(out.map((p) => p.n).join(', ')) + ' ' : '') + L.wordNote(toWhom(k))));
}
// a row that hands a link on: the phone's own share window where there is one, and the clipboard everywhere else
function copyRow(label, url, cls, sent = null) {
  const L = t(), lk = rowBtn(label, async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: t().title, url: url() }); if (sent) sent(); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url()); lk.firstElementChild.textContent = L.copied; if (sent) sent(); } catch { const [l, i] = field(label, { type: 'text', readOnly: true, value: url() }); i.style.fontSize = '15px'; if (lk._) { lk._.value = i.value; } else { lk._ = i; const hold = el('div'); lk.replaceWith(hold); hold.append(lk, l); } lk._.focus(); lk._.select(); }
  }, cls); return lk;
}

// ---------- 나눠 주기: a piece one has drawn goes to a friend with a few words, in a message. It is a likeness of it that goes, not the only one there is: one's own stays, and the same link opens for everybody who has it.
// Only what was drawn on a real birthday can be given, never a preview. What one has been given is kept apart (dg-got) and counts for nothing one has drawn.
const dotted = (key) => key.slice(0, key.lastIndexOf('|')) + '.' + key.slice(key.lastIndexOf('|') + 1);
const toGive = () => { const all = drawnAll(), when = drawnAt(), ks = Object.keys(all).filter((k) => k.includes('|') && fromOk(dotted(k)) && AURAS[all[k]] && D.stars.length && fromName(dotted(k))), here = A && E ? drawKey() : '', key = ks.includes(here) ? here : ks.sort((p, q) => (when[q] || 0) - (when[p] || 0))[0]; return key ? { a: markOf(all[key]), f: dotted(key) } : null; };
// the links one has handed on oneself: opened again they are not a gift, and who sent one is told when something rarer has come
const sentAll = () => { try { const x = JSON.parse(store.get('dg-sent') || '[]'); return Array.isArray(x) ? x.filter((p) => typeof p === 'string') : []; } catch { return []; } }, sentOf = (key) => sentAll().some((p) => { const G = unpackGift(p); return !!G && G.f === dotted(key); });
const gotAll = () => { try { const x = JSON.parse(store.get('dg-got') || '[]'); return (Array.isArray(x) ? x : []).map((p) => ({ n: cleanName(p && p.n), a: p && p.a, f: p && p.f, t: cleanWord(p && p.t), ...(p && p.to != null ? { to: cleanName(p.to) } : {}), ...(p && /^20\d{6}$/.test(p.d) ? { d: p.d } : {}), ...(p && p.w ? { w: 1 } : {}), ...(p && callsOk(p.c) ? { c: callsOk(p.c) } : {}) })).filter((p) => p.n && Number.isInteger(p.a) && p.a >= 0 && p.a < MARKS && !onlySeen(p.a) && fromOk(p.f)); } catch { return []; } };
// the address of the site as a picture carries it: only where the page itself says its own
const siteAt = () => { const c = document.querySelector('link[rel="canonical"]'); try { const u = new URL(meta('root') || './', c.href); return (u.host + u.pathname).replace(/\/$/, ''); } catch { return ''; } };
// A gift goes by a page of its own colour, whose picture in a chat is the shut envelope (never the piece, never a name); without the built site it goes by its tree
const giftTree = (f) => { const k = f ? f.slice(0, -5) : '', r = k && D.stars.find((x) => x[11] === k), g = k && !r && D.groups.find((x) => 'g.' + x[0] === k); return { r, g, y: r ? r[2] : g ? g[3] || D.stars[g[11][0]][2] : 0 }; };
const giftUrl = (G) => { const { r, g, y } = giftTree(G.f); return (!r && !g ? baseUrl() : meta('root') ? new URL(`gift/${famOf(y).key}/`, ROOT).href + '#' : location.origin + location.pathname + '#' + (r ? 's=' + r[11] : 'g=' + g[0]) + '&') + 'p=' + packGift(G); };
const today8 = () => { const d = kst(realNow()); return `${d.y}${String(d.m).padStart(2, '0')}${String(d.d).padStart(2, '0')}`; };
// to somebody of one's own family the words are the large thing on the card: to those who stand on this device, and to whoever is called by one of these names
const KIN = /^(우리 )?(엄마|어머니|아빠|아버지|부모님|할머니|할아버지|외할머니|외할아버지|이모|고모|삼촌|mom|mum|mommy|dad|daddy|grandma|grandpa|mamá|mama|mami|papá|papa|papi|abuela|abuelo|mãe|mamãe|pai|papai|vó|vovó|vô|vovô|ibu|ayah|bunda|bapak|nenek|kakek|お母さん|お父さん|母|父|ママ|パパ|おばあちゃん|おじいちゃん)$/i;
const sentNow = (G) => { const p = packGift(G); store.set('dg-sent', JSON.stringify([...sentAll().filter((x) => x !== p), p].slice(-40))); S.told = ''; };
function giftSheet(say = '', dear = '') {
  const L = t(), got = toGive(), me = whoAmI(), lw = el('label', 'field word'), word = document.createElement('textarea'), msg = el('p', 'msg', ''); let G = null;
  openSheet(L.giftRow, (box) => {
    if (got) { const d = el('div', 'gift'); d.append(gemEl(kindOf(got.a), 92), el('p', '', L.gift(me ? me.n : L.giftMe, fromName(got.f), L.auras[kindOf(got.a)]))); box.append(d); } else box.append(el('p', '', L.giftNone));
    Object.assign(word, { rows: 2, placeholder: L.giftNeed, autocomplete: 'off', value: say }); lw.append(el('span', '', got ? L.word : L.word.replace(/\s*[(（].*$/, '')), word); const [ln, nick] = field(L.nick, { type: 'text', maxLength: 24, placeholder: L.nickPh, autocomplete: 'off', enterKeyHint: 'next', value: me ? me.n : '' }), [lt, to] = field(L.giftTo, { type: 'text', maxLength: 24, placeholder: L.giftAll, autocomplete: 'off', enterKeyHint: 'done', value: dear }), two = el('div', 'two'); msg.setAttribute('role', 'alert'); two.append(ln, ...(got ? [lt] : []));
    // what is written here as a gift, or nothing and a word about what is missing
    const made = () => { const n = cleanName(nick.value), w = cleanWord(word.value), x = cleanName(to.value); msg.textContent = tooLong(word.value) ? L.wordLong(ROOM) : !n ? L.needNick : !got && !w ? L.giftNeed : ''; if (msg.textContent) { (tooLong(word.value) || (n && !w) ? word : nick).focus(); return null; } return { n, t: w, ...(got ? { to: x, d: today8(), ...(KIN.test(x) || folks.some((f) => f.n === x && !isMe(f)) ? { w: 1 } : {}), ...got, ...((c) => (c ? { c } : {}))(callsFor(got.f)) } : {}) }; };
    const row = copyRow(L.giftGo, () => giftUrl(G), 'strong', () => sentNow(G)), go = row.onclick; row.onclick = (e) => { G = made(); return G ? go(e) : undefined; };
    box.append(lw, two, msg, row); if (got) box.append(rowBtn(L.giftSee, () => { const g = made(); if (g) openGift(g, false, true); })); box.append(el('p', '', L.giftNote));
  }, true);
}
// What AI said of the star whose birthday a piece came from, as it goes with the piece. Nothing where no answer called the name or nobody can tell whom one meant: on a card that is kept
// it is not written that a name was missing. Where a link speaks of the very week this page holds, the page's own count stands, not the link's
const weekKey = () => String((D.answers && D.answers.week) || '').replace(/\D/g, '').slice(0, 8), callsFor = (f) => { const { r, g } = giftTree(f), c = askedOf(r || g, !r); return c && c.n ? callsOk([c.n, c.of, weekKey()]) : null; };
const callsAt = (G) => { const c = callsOk(G.c); return c && c[2] === weekKey() ? callsFor(G.f) : c; };
// the card that a gift turns into (star/keep.js): who gave it to whom, on which day, the words, and where the piece came from
function keepCard(G) {
  const L = t(), k = kindOf(G.a), Y = +G.f.slice(-4), { r, g, y } = giftTree(G.f), from = fromName(G.f), born = r ? r[3] : g ? g[4] : '01-01', d = G.d ? [+G.d.slice(0, 4), +G.d.slice(4, 6), +G.d.slice(6)] : [Y, +born.slice(0, 2), +born.slice(3)], to = G.to == null ? null : G.to || L.giftAll, date = L.cDate(...d).replace(/,? ?0(시|h|[:.]00)$/, ''), c = callsAt(G);
  return { star: from, kind: k, fam: famOf(y || 1994), n: Y - y, lead: G.w ? 'word' : 'piece', head: to == null ? L.giftFrom(G.n) : L.giftHead(G.n, to), toLine: to == null ? L.giftFrom(G.n) : L.giftDear(to), by: to == null ? '' : G.n, word: G.t, md: ['es', 'pt', 'id'].includes(LANG) ? [d[2], d[1]] : [d[1], d[2]], date, call: L.cardCall(c ? c[0] : 0, G.n, from), ...(c ? { calls: c, src: L.cardSrc(c[0], c[1], +c[2].slice(0, 4), L.md(+c[2].slice(4, 6), +c[2].slice(6))) } : {}), from: L.cardFrom(from, L.auras[k], r ? Y - y : 0), brand: '동갑내기', key: [G.n, G.to, G.t, G.a, G.f, G.d].join('|') };
}
// the envelope is shut with a cut of the star's own tree, and lined with the same wood
const sealOf = (f, fam) => { grow(); const { r, g, y } = giftTree(f), by = byYear(), ys = r ? [r[2]] : g ? g[11].map((i) => D.stars[i][2]) : [y || 1994], id = r ? r[11] : g ? g[0] : 'g', s = specOf({ kind: r ? 's' : 'g', star: r ? { y: r[2], label: '' } : null, members: r ? [] : ys.map((v) => ({ y: v, label: '' })), ny: +f.slice(-4) || 2027, evY: null, Y0: D.Y0, by }), sc = scaleOf({ ...s.scale, R: 200 }), o = { id, fam, sc, rings: s.rings.map((q) => ({ ...q, st: 'stand' })) }; return { seal: shop({ ...o, px: 260 }, { A: [0.05, 0] }, 'seal'), lining: shop({ ...o, px: 640, pxh: 460, half: 0.62, off: [0.05, -0.25] }, { A: [0.2, 0.1] }, 'lining') }; };
// what somebody was sent: an envelope first, and only their own finger opens it. first: the one who gives looks at it before it goes
function openGift(G, seen = false, first = false) {      // seen: one that lies on the shelf stands open at once ('play': it was given with a letter, and its envelope is still shut)
  const L = t(), own = first || (!seen && sentAll().includes(packGift(G))), has = G.a != null && !onlySeen(G.a), k = has ? kindOf(G.a) : null;
  if (stage) { const s = stage; stage = null; s(); }
  openSheet(own ? L.giftOwn : L.giftFrom(G.n), (box) => {
    let K = null, on = true, asked = false, film = null; const c = has ? keepCard(G) : null, say = el('div', 'unwrapped'), pills = el('div', 'pills');
    const show = () => {
      if (has) { const from = fromName(G.f); say.append(el('p', 'name', `${L.auras[k]} ${AURAS[k].pct}%`), el('p', '', from ? L.gift(G.n, from, L.auras[k]) : ''), el('p', '', `${c.head} · ${c.date}`), el('p', '', c.call)); const l = gotAll(), same = (p) => ['n', 'a', 'f', 't', 'to', 'd'].every((x) => p[x] === G[x]); if (!own && !seen && !l.some(same)) store.set('dg-got', JSON.stringify([...l, { n: G.n, a: G.a, f: G.f, t: G.t, ...(G.to != null ? { to: G.to } : {}), ...(G.d ? { d: G.d } : {}), ...(G.w ? { w: 1 } : {}), ...(G.c ? { c: G.c } : {}) }].slice(-200))); if (A && E) { S.told = ''; drawWords(phaseNow(), true); } }
      if (G.t) { const q = el('p', 'w', G.t); say.append(q, el('p', 'by', G.n)); }
      if (has) say.append(pills); if (first) say.append(copyRow(L.giftGo, () => giftUrl(G), 'strong', () => sentNow(G)));
      if (!own) say.append(rowBtn(L.giftBack(G.n), () => { closeSheet(); giftSheet('', G.n); }, 'strong')); if (has) { const { r, g } = giftTree(G.f), slug = r ? r[6] || r[13] : g && g[5]; if (c.src || slug) { const p = el('p', 'of', (c.src || c.star) + ' '); p.append(seeAt(slug)); say.append(p); } } if (!own) say.append(el('p', 'note', L.giftNote)); box.append(say);
    };
    if (!has) { show(); return; }
    const seat = el('div', 'seat'), wrap = el('button', 'wrap'), pic = new Image(), cvs = ['dusk', 'env', 'kv'].map((x) => el(x === 'dusk' ? 'div' : 'canvas', x)), hint = el('p', 'tilt', L.giftTilt), put = (o) => { for (const [n, v] of Object.entries(o)) sheet.style.setProperty(n, v); };
    wrap.type = 'button'; wrap.append(el('span', 'hold'), el('b', '', L.unwrap)); pic.alt = ''; seat.append(wrap); box.append(...cvs, seat); sheet.classList.add('keep'); if (k === HIDDEN) sheet.classList.add('dark'); put({ '--field': c.fam.tones[0], '--fg': c.fam.fg, '--dim': c.fam.dim, '--line': c.fam.line, '--stage': c.fam.tones[0] });
    const plain = () => { if (!on) return; sheet.classList.remove('keep', 'busy', 'open'); for (const x of cvs) x.remove(); hint.remove(); pills.remove(); put({ '--field': c.fam.field }); if (asked) { const d = el('div', 'opened'); d.dataset.show = 'still'; pic.src = pieceAt(k); pic.alt = L.piece(L.auras[k]); d.append(pic); seat.replaceWith(d); } };      // without what draws the card: the piece as a picture, and the words
    stage = () => { on = false; sheet.classList.remove('keep', 'busy', 'open', 'dark'); for (const n of ['--field', '--fg', '--dim', '--line', '--stage']) sheet.style.setProperty(n, ''); ear.play('cut'); if (K) K.destroy(); };
    const file = async (b, x) => new File([b], `donggap-card-${Math.round(seed * 9973)}.${x}`, { type: b.type }); let seed = 0;
    const buttons = (m) => {
      const pill = (text, cls, f) => { const b = el('button', 'pill ' + cls, text); b.type = 'button'; b.onclick = () => f(b); pills.append(b); return b; }, touch = matchMedia('(pointer: coarse)').matches;
      if (touch && navigator.canShare && navigator.share) pill(L.cardShare, 'strong', async () => { const f = await file(await K.picture(), 'png'); if (canGive(f)) await giveFile(f); else await saveFile(f); }); pill(L.cardSave, pills.children.length ? '' : 'strong', async () => saveFile(await file(await K.picture(), 'png')));
      if (m.canFilm()) pill(L.giftFilm, '', async (b) => { if (film) { if (touch && canGive(film)) await giveFile(film); else await saveFile(film); return; } b.disabled = true; let x = null; try { x = await K.moving((q) => { b.textContent = L.giftFilming(Math.round(q * 100)); }); } catch { /* none, then */ } b.disabled = false; if (!on) return; if (x) { film = await file(x, 'mp4'); b.textContent = L.giftFilmed; } else b.remove(); });      // a second touch hands it on: a telephone lets a page share only right after one
    };
    const open = () => { if (seen === true || reduced) { sheet.classList.add('open'); return; } sheet.classList.add('busy'); K.open(); ear.play('paper'); ear.play('burst', k === HIDDEN ? 0.5 : 1.15, k, 0.95); ear.play('set', k === HIDDEN ? 3.5 : 3.7, k); if (navigator.vibrate) navigator.vibrate([12, 880, 8, 60, 8, 50, 8, 40, 8]); };
    const hasten = () => { ear.play('cut'); ear.play('set', 0.02, k); K.open(); };
    wrap.onclick = () => { if (asked) { if (K) hasten(); return; } asked = true; wrap.remove(); seat.tabIndex = 0; seat.setAttribute('role', 'img'); seat.setAttribute('aria-label', [c.head, c.word, c.call, c.from, c.src, c.date, L.pieceTurn].filter(Boolean).join('. ')); seat.append(hint); show(); shT.focus({ preventScroll: true }); if (K) open(); else if (!on || K === false) plain(); };
    seat.addEventListener('click', () => { if (asked && K && !K.isOpen) hasten(); });      // once more: straight to the card
    Promise.all([import('./keep.js'), making(), letters(c.key)]).then(([m, s]) => { if (!on) return; seed = m.seedOf(c.key); put({ '--stage': m.STAGE[c.fam.key] }); K = m.mountKeep({ cv: cvs[2], env: cvs[1], dusk: cvs[0], stage: seat, card: { ...c, seed, ...sealOf(G.f, c.fam) }, F, shardGL: s.shardGL, quiet: reduced, opened: seen === true, steady: !!$('aura').dataset.whole, ratio: $('aura').dataset.whole ? 3 : Q.has('soft') ? 1 : 2, onLast: () => sheet.classList.remove('busy'), onOpen: () => { sheet.classList.remove('busy'); sheet.classList.add('open'); } }) || false; if (!K) { plain(); return; } buttons(m); window.__K = Q.has('soft') ? K : null; if (asked) open(); }).catch(() => { K = false; plain(); });
    if (seen === true) wrap.onclick();
  }, true);
}
$('bGift').onclick = () => giftSheet(); $('bShare').onclick = () => giftSheet();
// those who stand here with the star: a name, a birth year and, if it is given, a birthday. All of it stays on this device.
const sameOne = (p, q) => p.n === q.n && p.y === q.y;
const keep = () => { store.set('dg-folks', folks.length ? JSON.stringify(folks) : null); letters(); };
const digits = (v) => String(v).normalize('NFKC').replace(/\D/g, '');      // also the wide figures of a Japanese or Korean keyboard
const readMd = (v) => { const x = digits(v); if (!x) return 0; const m = +x.slice(0, 2), d = +x.slice(2); return x.length === 4 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(2024, m, 0).getDate() ? x.slice(0, 2) + '-' + x.slice(2) : null; };
$('bMe').onclick = () => A && openSheet(t().bMe, folkSheet);
function folkSheet(box, then = null) {      // then: what follows once somebody new stands here
  const L = t(), thisYear = kst(realNow()).y, again = () => { pv = null; lastPhase = ''; route(); box.textContent = ''; folkSheet(box); };
  box.append(el('p', '', L.meP)); if (lost) box.append(el('p', 'msg', L.lostNote)); readFolks();
  if (folks.length && !then) {
    const ul = el('ul', 'hits folks');
    for (const f of folks) {
      const li = el('li'), on = el('button', 'who'), x = el('button', 'x', '×'), m = f.d ? [+f.d.slice(0, 2), +f.d.slice(3)] : null; on.type = x.type = 'button'; const wrote = pastOf(folkKey(f.n, f.y), 9999)[0]; on.disabled = !f.d && !wrote;
      on.append(el('b', '', f.n), el('span', 'd', m ? `${L.bPrev} ▶` : wrote ? L.wordsRow(f.n, letterOf(folkKey(f.n, f.y), wrote).list.filter((p) => p.t).length) + ' →' : ''), el('em', '', [f.y, m ? L.md(...m) : ''].filter(Boolean).join(' · '))); if (m) on.setAttribute('aria-label', `${f.n}, ${L.bPrevLong}`);
      on.onclick = () => { closeSheet(); if (!m) { const k = folkKey(f.n, f.y); openSheet(L.to(f.n), (q) => letterSheet(q, k, wrote), true); return; } scrollTo(0, 0); startPreview(reduced ? 1 : 5, folkEvent(f, realNow())); };
      // by who it is, never by place: another tab may have changed the list
      x.setAttribute('aria-label', L.remove(f.n)); x.onclick = () => { readFolks(); folks = folks.filter((q) => !sameOne(q, f)); keep(); again(); }; li.append(on, x); ul.append(li);
    }
    box.append(ul);
  }
  if (folks.length < 8) {
    const [l1, nick] = field(L.nick, { type: 'text', maxLength: 12, placeholder: L.nickPh, autocomplete: 'off', enterKeyHint: 'next' });
    const [l2, year] = field(L.year, { type: 'text', inputMode: 'numeric', maxLength: 4, placeholder: '1969', className: 'n', autocomplete: 'off', enterKeyHint: 'next' });
    const [l3, day] = field(L.bday, { type: 'text', inputMode: 'numeric', maxLength: 5, placeholder: L.bdayPh, className: 'n', autocomplete: 'off', enterKeyHint: 'done' });
    const msg = el('p', 'msg', ''), two = el('div', 'two'); msg.setAttribute('role', 'alert'); two.append(l2, l3);
    const save = () => {
      const n = cleanNick(nick.value), y = +digits(year.value), d = readMd(day.value);
      if (!n) { msg.textContent = L.needNick; nick.focus(); return; } if (!(y >= 1900 && y <= thisYear)) { msg.textContent = L.bad(thisYear); year.focus(); return; } if (d === null) { msg.textContent = L.badDay; day.focus(); return; }
      readFolks(); const was = folks.find((f) => f.n === n && f.y === y); if (was) { if (d) was.d = d; } else if (folks.length >= 8) { msg.textContent = L.full; return; } else folks.push(d ? { n, y, d } : { n, y }); keep(); if (then) { lastPhase = ''; words(); paint(true); then(folks.find((f) => f.n === n && f.y === y)); return; } again();      // the same name and year again is the same person: a birthday is added to them
    };
    nick.addEventListener('keydown', (e) => { if (e.key === 'Enter') year.focus(); }); year.addEventListener('keydown', (e) => { if (e.key === 'Enter') day.focus(); }); day.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    box.append(l1, two, el('p', '', L.bdayP), msg, rowBtn(L.save, save, 'strong'));
  } else box.append(el('p', '', L.full));
  if (folks.length && !then) linkRows(box);
}
// the link a person chooses to send: what goes in it is said beside it, and birthdays go only when they say so
function linkRows(box) {
  const L = t(), note = el('p', ''), dated = A.md || fansNow().some((f) => f.d), over = fansNow().slice(0, -8); let days = false; const tell = () => { note.textContent = [over.length ? L.outOf(over.map((f) => f.n).join(', ')) : '', A.md && !days ? L.linkDay(firstTree()) : '', days ? L.linkNoteD : L.linkNote].filter(Boolean).join(' '); }; tell();
  const url = () => {
    const f = fansNow().slice(-8).map((p) => encodeURIComponent(p.n) + '.' + p.y + (days && p.d ? '.' + p.d.replace('-', '') : '')).join(','), here = location.origin + location.pathname, slug = A.md ? '' : A.kind === 'g' ? A.g[14] : A.r[12];
    const at = A.md ? (days ? (meta('root') ? ROOT.href : here) + '#day=' + A.md.replace('-', '') + '&' : baseUrl()) : meta('root') && slug ? new URL(`${A.kind}/${encodeURIComponent(slug)}/`, ROOT).href + '#' : here + '#' + (A.kind === 'g' ? 'g=' : 's=') + A.id + '&'; return f ? at + 'f=' + f : at.replace(/[#&]$/, '');
  };
  if (dated) { const l = el('label', 'tick'), c = document.createElement('input'); c.type = 'checkbox'; c.onchange = () => { days = c.checked; tell(); }; l.append(c, el('span', '', L.withDays)); box.append(l); }
  const lk = copyRow(L.cardLink, url);
  box.append(lk, note);
}

// my birthday: a day is enough to see who shares it; with the year and a name I stand among them
$('doorDay').onclick = () => D && openSheet(t().dayRow, (b) => daySheet(b));
$('bDay').onclick = () => A && (A.md ? openSheet(t().dayAll(A.all.length), dayList) : openSheet(t().dayRow, (b) => daySheet(b)));
// Once my birthday stands here, another day is only looked at: nothing of mine is changed by it. To change it is a step of its own.
const showDay = (d) => { closeSheet(); play = true; pv = null; const h = d ? 'day=' + d.replace('-', '') : 'day'; if (location.hash === '#' + h) route(); else location.hash = h; };
function daySheet(box, edit = false) {
  readFolks(); if (myDay() && edit !== true) { dayLook(box); return; }
  const L = t(), thisYear = kst(realNow()).y, me = whoAmI(), was = myDay(), [l1, day] = field(L.dayAsk, { type: 'text', inputMode: 'numeric', maxLength: 5, placeholder: '0218', className: 'n huge', autocomplete: 'off', enterKeyHint: 'next', value: was ? was.d.replace('-', '') : '' });
  const [l2, year] = field(L.dayYear, { type: 'text', inputMode: 'numeric', maxLength: 4, placeholder: '1998', className: 'n', autocomplete: 'off', enterKeyHint: 'next', value: me ? String(me.y) : '' }), [l3, nick] = field(L.nick, { type: 'text', maxLength: 24, placeholder: L.nickPh, autocomplete: 'off', enterKeyHint: 'done', value: me ? me.n : '' }), msg = el('p', 'msg', ''), two = el('div', 'two'); msg.setAttribute('role', 'alert'); two.append(l2, l3);
  const go = () => {
    const d = readMd(day.value), yv = digits(year.value), y = +yv, n = cleanName(nick.value); if (!d) { msg.textContent = L.badDay; day.focus(); return; } if (yv && !(y >= 1900 && y <= thisYear)) { msg.textContent = L.bad(thisYear); year.focus(); return; }
    if (yv && !n) { msg.textContent = L.needNick; nick.focus(); return; }      // without a name of their own two friends of one year would be one person in a link
    if (yv) { const old = whoAmI(); readFolks(); if (folks.length >= 8 && !folks.some((f) => sameOne(f, { n, y }) || (old && sameOne(f, old)))) { msg.textContent = L.full; return; } setMe(n, y, d); }
    store.set('dg-day', d); showDay('');
  };
  for (const [a, b] of [[day, year], [year, nick]]) a.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) b.focus(); }); nick.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) go(); });
  box.append(l1, two, msg, rowBtn(L.dayGo, go, 'strong'), el('p', '', L.dayP));
}
function dayLook(box) {
  const L = t(), m = myDay(), [l1, day] = field(L.dayLook, { type: 'text', inputMode: 'numeric', maxLength: 5, placeholder: '0518', className: 'n huge', autocomplete: 'off', enterKeyHint: 'done' }), msg = el('p', 'msg', ''); msg.setAttribute('role', 'alert');
  const go = () => { const d = readMd(day.value); if (!d) { msg.textContent = L.badDay; day.focus(); return; } if (d === m.d) { store.set('dg-day', d); showDay(''); } else showDay(d); }; day.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) go(); });
  box.append(rowBtn(L.dayMine(L.md(+m.d.slice(0, 2), +m.d.slice(3))), () => { store.set('dg-day', m.d); showDay(''); }, 'strong'), l1, msg, rowBtn(L.dayGo, go), rowBtn(L.dayFix, () => { box.textContent = ''; daySheet(box, true); box.querySelector('input').focus(); }));
}
function dayList(box) {
  const L = t(), m = myDay(), y = m && m.d === A.md ? m.y : 0, ul = el('ul', 'hits'); box.append(el('p', '', L.dayRule(Math.min(ON, A.all.length), !!y)));
  for (const r of A.all) { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('b', called(r) ? 'called' : '', nm(r)), el('span', 'd', r[2] === y ? L.daySame : String(r[2])), el('em', '', [other(r), grp(r), KO() && D.occ[r[10]] ? D.occ[r[10]] : ''].filter(Boolean).join(' · '))); b.onclick = () => { closeSheet(); pv = null; location.hash = 's=' + r[11]; }; li.append(b); ul.append(li); }
  box.append(ul, rowBtn(L.dayOther, () => { closeSheet(); openSheet(L.dayRow, (b) => daySheet(b)); }));
  if (D.twins && meta('root')) { const a = el('a', 'row'); a.href = new URL('twins/', ROOT).href; a.append(el('span', '', L.twins(D.twins)), el('i', '', '→')); box.append(a); }
}

// find another name: groups first, then people; the names AI called come first, and nobody is given a place
const fold = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s.·\-'’!&()（）\[\]]/g, '').normalize('NFC');
$('doorFind').onclick = $('bFind').onclick = () => D && openSheet(t().bFind, (box) => {
  const L = t(); const [l, inp] = field(L.bFind, { type: 'search', placeholder: L.findPh, autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'search' }); l.firstElementChild.hidden = true;
  const hint = el('p', '', rest === 'fail' ? L.failRest : L.findHint(num(D.count || D.stars.length))), list = el('ul', 'hits'); box.append(l, hint, list);
  const now = realNow(), go = (h) => { closeSheet(); pv = null; const pf = parseFans(param('f')); location.hash = h + (pf.length ? '&f=' + pf.map((p) => encodeURIComponent(p.n) + '.' + p.y + (p.d ? '.' + p.d.replace('-', '') : '')).join(',') : ''); };
  const item = (dot, name, right, under2, on) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('b', dot ? 'called' : '', name), el('span', 'd', right), el('em', '', under2)); b.onclick = on; li.append(b); list.append(li); };
  const show = () => {
    const qv = fold(inp.value), each = inp.value.trim().split(/\s+/).map(fold).filter(Boolean); list.textContent = ''; hint.textContent = rest === 'fail' ? L.failRest : rest === 'wait' ? L.findMore : L.findHint(num(D.count || D.stars.length));
    const has = (...c) => { const f = c.flatMap((x) => (x ? String(x).split('|') : [])).map(fold); return f.some((x) => x.includes(qv)) || (each.length > 1 && each.every((q) => f.some((x) => x.includes(q)))); };      // a name and a group written together find the one who is both
    const gs = D.groups.filter((g) => (qv ? has(g[1], g[2], g[13]) : g[6] && g[7])).sort((p, q) => (qv ? (fold(q[1]) === qv || fold(q[2]) === qv ? 1 : 0) - (fold(p[1]) === qv || fold(p[2]) === qv ? 1 : 0) || q[6] - p[6] : 0) || nextEvent(treeOf(p), now).at - nextEvent(treeOf(q), now).at).slice(0, qv ? 12 : 6);
    for (const g of gs) { const e = nextEvent(treeOf(g), now), b = kst(e.at); item(g[6], gnm(g), L.md(b.m, b.d), [gother(g), L.people(g[11].length), e.who ? nm(e.who) : L.began].filter(Boolean).join(' · '), () => go('g=' + g[0])); }
    const rows = (qv ? D.stars.filter((r) => has(r[0], r[1], r[4], r[5])) : D.stars.filter(called)).map((r) => [r, nextOf(r[3], now)]).sort((p, q) => (qv ? (called(q[0]) ? 1 : 0) - (called(p[0]) ? 1 : 0) : 0) || p[1] - q[1]).slice(0, 40);
    for (const [r] of rows) item(called(r), nm(r), L.md(+r[3].slice(0, 2), +r[3].slice(3)), [other(r), grp(r), String(r[2])].filter(Boolean).join(' · '), () => go('s=' + r[11]));
    if (!gs.length && !rows.length) { const li = el('li'); li.append(el('p', '', rest === 'done' ? L.none : rest === 'fail' ? L.failRest : L.findMore)); list.append(li); }
  };
  inp.addEventListener('input', show); show(); arrived = () => { if (shB.contains(inp) && !sheet.hidden) show(); };
});

// the picture: real on the day (Korean time), a preview at any other time
// after the midnight a visitor has just watched: a nickname and a year, then the picture of having stood there
function join(k = wordKey(), Y = wordYear(), say = '', gift = null) {      // say: words to begin with, carried over from another letter; gift: the piece that goes with them
  const me = whoAmI(), had = letterOf(k, Y).list.find(isMe), own = auraFor(k, Y), got = own != null ? { a: own } : gift || giftFor(k, Y);
  openSheet(t().to(toWhom(k)), (box) => {
    const L = t(), thisYear = kst(realNow()).y, lw = el('label', 'field word'), word = document.createElement('textarea'), left = el('i', 'left', '');
    Object.assign(word, { rows: 2, placeholder: L.wordPh, autocomplete: 'off', enterKeyHint: 'next', value: say || (had && had.t) || '' }); lw.append(el('span', '', L.word), word, left);
    const [l1, nick] = field(L.nick, { type: 'text', maxLength: 24, placeholder: L.nickPh, autocomplete: 'off', enterKeyHint: 'next', value: me ? me.n : '' }), [l2, year] = field(L.year, { type: 'text', inputMode: 'numeric', maxLength: 4, placeholder: '1998', className: 'n', autocomplete: 'off', enterKeyHint: 'done', value: me ? String(me.y) : '' }), msg = el('p', 'msg', ''), two = el('div', 'two'); msg.setAttribute('role', 'alert'); two.append(l1, l2);
    const count = () => { const n = Math.ceil(lengthOf(word.value.trim())); left.textContent = n ? `${n} / ${ROOM}` : ''; left.classList.toggle('over', n > ROOM); word.style.height = 'auto'; word.style.height = word.scrollHeight + 4 + 'px'; };
    // a piece that goes with the words, and whose day it came from
    const gift1 = el('div', 'gift'); if (got && got.f) gift1.append(gemEl(kindOf(got.a), 92), el('p', '', L.giftP(fromName(got.f), L.auras[kindOf(got.a)])));
    const save = () => {
      const n = cleanName(nick.value), y = +digits(year.value), w = cleanWord(word.value);
      if (tooLong(word.value)) { msg.textContent = L.wordLong(ROOM); word.focus(); return; } if (!n) { msg.textContent = L.needNick; nick.focus(); return; } if (!(y >= 1900 && y <= thisYear)) { msg.textContent = L.bad(thisYear); year.focus(); return; }
      setMe(n, y); if (got && got.f) keepIn('dg-gift', k + '|' + Y, { a: got.a, f: got.f, ...((c) => (c ? { c } : {}))(got.c || callsFor(got.f)) }); if (had && had.t && had.t !== w) letGone(k, Y, [{ ...had, n, y }, had]); const rest = letterOf(k, Y).list.filter((p) => !(p.n === n && p.y === y)); if (w || had || rest.length) keepWords(k, Y, w ? [...rest, { n, y, t: w, ...((g) => (g && !onlySeen(g.a) ? g : {}))(mineFor(k, Y)), ...(had && had.t && had.t !== w ? { r: Math.min(99, (had.r || 0) + 1) } : had && had.r ? { r: had.r } : {}) }] : rest);
      keep(); closeSheet(); lastPhase = ''; words(); paint(true); picture(k, Y);
    };
    word.addEventListener('input', count); word.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); nick.focus(); } });
    nick.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) year.focus(); }); year.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    if (lost) box.append(el('p', 'msg', L.lostNote)); box.append(lw, two, ...(got && got.f ? [gift1] : []), msg, rowBtn(L.joinGo, save, 'strong'), el('p', '', L.joinP)); setTimeout(count, 0);
  }, true);
}
$('bWord').onclick = () => { if (!A) return; const k = wordKey(), Y = wordYear(); if (letterOf(k, Y).list.some((p) => p.t)) openSheet(t().to(toWhom(k)), (box) => letterSheet(box, k, Y), true); else join(k, Y); };
// after writing: the picture, where there is one to give (the day itself, or a preview); before the midnight, the letter as it stands
const picture = (k, Y) => { const p = phaseNow().p; if ((p === 'after' || p === 'wrap') && k === wordKey() && Y === wordYear()) $('bCard').onclick(); else openSheet(t().to(toWhom(k)), (box) => letterSheet(box, k, Y), true); };
// when the piece came: the minute, if it was in the hour that begins with the midnight; else the day. In a preview nothing came
function gotLine(name, preview) {
  const L = t(), who = E.y == null && !E.who && !E.folk ? '' : name; if (preview) return L.gotSeen; const at = drawnAt()[drawKey()], d = at ? new Date(E.folk ? at : at + 9 * 3600e3) : null, h = d ? (E.folk ? d.getHours() : d.getUTCHours()) : 99, m = d ? (E.folk ? d.getMinutes() : d.getUTCMinutes()) : 0;
  const n = triesFor(drawKey())[1]; return L.got(who, h === 0 ? m : null) + (n > 1 ? ' · ' + L.took(n) : '');
}
$('bCard').onclick = () => {
  const L = t(), b = dayOf(), g = A.kind === 'g', preview = isPreview(), kind = scene().best, n = E.n, name = E.y != null ? whose() : treeName();
  const kick = E.y != null ? L.sayB(n) : L.said(n), head = `${name}, ${kick}`;
  openSheet(head, (box) => {
    const c = el('canvas', 'card'); c.width = 1080; c.height = 1350; c.setAttribute('role', 'img'); c.setAttribute('aria-label', head);
    const fans = fansNow().filter((f) => f.y <= b.y), wk = /^\d{4}-(\d\d)-(\d\d)/.exec((D.answers && D.answers.week) || D.week || ''), week = wk ? L.md(+wk[1], +wk[2]) : D.week, s1 = spec(fans, 1), K = wordKey(), YR = wordYear(), all = letterOf(K, YR).list, own = all.find(isMe), cnt = g ? A.g[7] : A.r[9] & 4 ? A.r[7] : 0;
    let stone = null; const star1 = A.md ? A.all[0] : null, en = (A.md && E.folk ? [L.dayAlso(A.all.length)] : E.folk ? [L.atTree(treeName())] : g ? (E.who ? [other(E.who), gnm(A.g)] : [gother(A.g)]) : [other(A.r), grp(A.r)]).filter(Boolean).join(' · ');
    const E0 = E, A0 = A, flat = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; }; let boast = null, show = 'word';
    const draw = () => { if (A !== A0 || E !== E0) return; if (show === 'piece' && boast) { c.width = boast.BW; c.height = boast.BH; boast.drawBoast(c.getContext('2d'), { fam: kind === HIDDEN ? famOf(1992) : fam, fonts: F, kind, img: stone, piece: L.piece(L.auras[kind]), rare: L.rare[kind], got: gotLine(name, preview), word: own && own.t ? own.t : '', by: own ? own.n : '', brand: '동갑내기', at: siteAt(), note: E.folk && !A.md ? L.cNoteL(treeName()) : L.cNote, stamp: preview ? L.stamp : '', tree: { id: A.id, scale: s1.scale, rings: s1.rings }, canvas: flat }); return; } c.width = 1080; c.height = 1350; drawCard(c.getContext('2d'), { aura: kind == null ? null : { kind, text: `${L.piece(L.auras[kind])} ${AURAS[kind].pct}%`, img: stone }, word: !(own && own.t) && A.md && E.folk ? { text: L.daySay(nm(star1), star1[2] === E.folk.y), by: E.folk.n, head, more: '' } : own && own.t ? { text: own.t, by: own.n, head, more: all.length > 1 ? L.wordWith(all.filter((p) => p !== own).slice(-3).map((p) => p.n).join(', '), Math.max(0, all.length - 4)) : '' } : null, fam, fonts: F, name, en: en || null, date: L.cDate(b.y, b.m, b.d), zone: E.folk ? '' : L.cZone, tree: { id: A.id, scale: s1.scale, rings: s1.rings, evLabel: evWord(), said: saidOf() && { ...saidOf(), mine: kind == null ? 0 : 1 } },
      canvas: flat,
      lines: { brand: '동갑내기', at: siteAt(), kicker: kick, fanLine: fans.length === 1 ? L.cFan(fans[0].n, fans[0].y) : fans.length ? L.cMany(fans.map((f) => f.n).join(', ')) : '', ai: cnt && D.answers && !E.folk ? (g ? treeName() + ': ' : '') + L.cAi(D.answers.n, cnt, weekSaid()) : '', source: L.cSrc(week), note: E.folk && !A.md ? L.cNoteL(treeName()) : L.cNote, stamp: preview ? L.stamp : '' } }); };
    draw(); letters().then((more) => { if (more) draw(); }); if (kind != null) { const i = new Image(); i.onload = () => { stone = i; draw(); c.dataset.stone = '1'; }; i.src = pieceAt(kind); }
    // the words come first; who wants to show the piece around takes the other one, as tall as a phone
    if (kind != null) { const two = el('div', 'pick'), b = [['word', L.picWord], ['piece', L.picPiece]].map(([k, text]) => { const x = el('button', k === 'word' ? 'on' : '', text); x.type = 'button'; x.setAttribute('aria-pressed', String(k === 'word')); x.onclick = () => { show = k; for (const q of b) { q.classList.toggle('on', q === x); q.setAttribute('aria-pressed', String(q === x)); } if (k === 'piece' && !boast) import('./boast.js').then((m) => { boast = m; draw(); }, () => {}); else draw(); c.dataset.show = k; }; return x; }); two.append(...b); box.append(two); }
    box.append(c, el('p', '', preview ? (E.folk ? L.prevL : L.cardPrev) : E.folk ? L.realL : L.cardReal));
    const file = () => new Promise((ok) => c.toBlob((bl) => ok(new File([bl], `donggap-${E.folk ? 'family' : A.id}-${b.y}${String(b.m).padStart(2, '0')}${String(b.d).padStart(2, '0')}${show === 'piece' ? '-piece' : ''}${preview ? '-preview' : ''}.png`, { type: 'image/png' })), 'image/png'));
    box.append(rowBtn(L.cardSave, async () => saveFile(await file()), 'strong'));
    if (navigator.canShare) box.append(rowBtn(L.cardShare, async () => { try { const f = await file(); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: t().title }); } catch { /* closed */ } }));
    if (all.length && !(E.folk && isMe(E.folk))) sendRow(box, K, YR, ''); else linkRows(box);      // on my own day there is no letter to hand on, but a tree to show
  });
};

load();
