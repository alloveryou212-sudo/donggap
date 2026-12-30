// 우리 나이테 on the first page, in the browser: people are put on one tree, one year at a time.
// The tree lives on this device (localStorage) and in the link (#we=호칭.해-호칭.해); nothing is sent anywhere.
// 이어 심는 나무: a link may keep one place empty (&to=호칭). Whoever opens it puts their own year there; the new ring and the ring it joins are tied by a
// light that runs between them and by one line about the two. A tree that comes back with more rings is joined to the tree kept here.
// Everything it shows comes with this script: names per year, the best-ranked names of each year, what the week changed.
import { gz } from './ganzhi.js';
import { drawWe, yearAt, WE_VIEW, WE_WIDE, swatch } from './we-draw.js';
import { findsOf, quizOf, matesOf, oddOf, nearest, tieOf, tieHead, tpl, eun, wa, ga, ROLE_KEYS, roleOfKey, momentOf, momentSay, askCard, tieCard, gapWords, ageSay, placeSay, rowSay, ghostYear, placeOf, fieldPicks, dayOfDigits, nextBirthday, birthdaySay, icsOf } from './we-finds.js';
import { drawAsk, drawTie, CARD_W, CARD_H } from './we-card.js';

const D = /*WE*/null;      // { Y0, Y1, by, top: { year: [[name, id], ..] }, chg: { year: [new, left] }, quiz: [[name, id, year, kind, born-word], ..], odd: [[year, [name, id, kind], [name, id, kind]], ..], mates: how many such years, site,
                           //   short: links go by the short addresses (to/1998/eomma/), days: the days a tree is good to send before, week: the source line of a link's picture, brand: the mark on it }
const MAX = 8;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* private mode */ } } };
// words with numbers or 한자 in them: digits go in the digits' face (.n), 한자 in the serif (.hj), as the pages set them
const fill = (el, text) => { el.textContent = ''; for (const part of String(text).split(/(\d[\d,]*|[\u4e00-\u9fff]+)/)) { if (!part) continue; if (/^\d/.test(part) || /^[\u4e00-\u9fff]/.test(part)) { const n = document.createElement('span'); n.className = /^\d/.test(part) ? 'n' : 'hj'; n.textContent = part; el.append(n); } else el.append(part); } return el; };
const digits = (v) => v.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)).replace(/\D/g, '').slice(0, 4);
const clean = (who) => String(who || '').replace(/[.\-\s#&=<>"'_]+/g, '').slice(0, 6);
// a role in a link: _eomma is 엄마 (a short link's key); anything else is the role as it was typed
const roleIn = (raw) => { let t = ''; try { t = decodeURIComponent(raw); } catch { return ''; } return (/^_[a-z]+$/.test(t) && roleOfKey(t.slice(1))) || clean(t); };
const roleOut = (who) => (ROLE_KEYS[who] ? '_' + ROLE_KEYS[who] : encodeURIComponent(who));
const parse = (s) => String(s || '').split('-').map((x) => { const i = x.lastIndexOf('.'); return { who: roleIn(x.slice(0, i)), y: +x.slice(i + 1), w: 1 }; }).filter((p) => p.who && Number.isInteger(p.y) && p.y >= D.Y0 && p.y <= D.Y1).slice(0, MAX);
const pack = (people) => people.map((p) => `${encodeURIComponent(p.who)}.${p.y}`).join('-');
const packShort = (people) => people.map((p) => `${roleOut(p.who)}.${p.y}`).join('-');
const fromHash = () => { const m = /[#&]we=([^&]*)/.exec(location.hash || ''); return m ? parse(m[1]) : []; };
const seatFromHash = () => { const m = /[#&]to=([^&]*)/.exec(location.hash || ''); return m ? roleIn(m[1]) || null : null; };      // the place the link keeps empty
const todayISO = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const same = (a, b) => a.who === b.who && a.y === b.y, has = (list, p) => list.some((x) => same(x, p));

function mount(el) {
  if (el.dgWe) return; el.dgWe = true;
  const say = JSON.parse(el.dataset.say), root = el.dataset.root || './', q = (s) => el.querySelector(s);
  const cv = q('canvas'), ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  const head = q('#weh'), sub = q('#wes'), week = q('#wew'), banner = q('#web'), bannerText = q('#webt'), ask = q('#weq'), form = q('#wef'), yIn = q('#wey'), nIn = q('#wen'), status = q('#wer');
  const list = q('#wel'), finds = q('#wed'), acts = q('#wek'), told = q('#wem'), passRow = q('#wgo'), passBtn = q('[data-act=pass]'), peekBtn = q('[data-act=peek]'), backBtn = q('[data-act=back]'), passTold = q('#wgm'), sendHead = q('#wsh'), sendWhen = q('#wsw'), sendCv = q('#wsc'), sendTitle = q('#wst'), sendDesc = q('#wsd'), sendUrl = q('#wsu'), shareBtn = q('[data-act=share]'), chips = [...el.querySelectorAll('[data-who]')], ROLES = chips.map((c) => c.dataset.who), other = q('[data-other]');
  const still = !!(self.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let people = [], mode = '', pick = null, colour = 1, armOn = 0, sheen = 0.6, spin = 0, raf = 0, last = 0, queue = [], inked = false, quiz = null, done = null, gw = 0;
  // the needle: probe is the ring it was set down on (its band opens: pw), fading are the rings it left, hot is the ring under a finger or the pointer right now
  let probe = null, pw = 0, fading = [], hot = null, hotY = D.Y1, ha = 0, armY = null, lastG = null, lastV = WE_VIEW, down = null, dragG = null;
  // 이어 심는 나무: seat is the place a link keeps empty; fronts are the lights on their way from a new ring to the ring it joins; pulses the rings just reached;
  // joined is the pair the last new ring made; typed is what stands in the year box (the kept place narrows with every digit: sa..sb)
  let seat = null, fronts = [], pulses = [], joined = null, typed = '', sa = D.Y0, sb = D.Y1, sAl = 0, sweep = 0, turned = false, aside = false;
  // who the next year is for: the chip the visitor pressed, or the first role nobody on the tree has yet
  const mine = () => (mode === 'ex' ? [] : people);
  const waiting = () => (mode === 'got' || mode === 'peek') && !!seat && !people.some((p) => p.who === seat);      // a place is kept on this tree and nobody has taken it
  const role = () => clean(nIn.value) || pick || (waiting() ? seat : mine().length ? ROLES.find((r) => !people.some((p) => p.who === r)) || ROLES[ROLES.length - 1] : say.me);
  // the ring a new ring is tied to: 나 when 나 stands on the tree, otherwise the nearest ring
  const anchorFor = (p) => { const others = people.filter((x) => x !== p); return others.length ? others.find((x) => x.who === say.me) || others.reduce((m, x) => (Math.abs(x.y - p.y) < Math.abs(m.y - p.y) ? x : m)) : null; };
  const join = (p) => { const to = anchorFor(p); if (!to) { joined = null; return; } joined = { p, to }; if (!still) { p.j = true; fronts.push({ p, from: p.y, to: to.y, f: p.y, t: -0.45, dur: Math.max(640, Math.min(1300, 540 + Math.abs(to.y - p.y) * 14)) }); } };
  const unjoin = () => { fronts = []; pulses = []; joined = null; for (const p of people) p.j = false; };
  const band = () => {      // the years the next ring may still be: every year before a digit is typed (a dotted ring wanders), a century, ten years, then the ring itself
    if (typed && typed.length < 4) { const lo = Math.max(D.Y0, +typed.padEnd(4, '0')), hi = Math.min(D.Y1, +typed.padEnd(4, '9')); return lo <= hi ? [lo, hi] : null; }
    if (!typed && waiting()) { if (still) return [D.Y0, D.Y1]; const y = D.Y0 + (D.Y1 - D.Y0) * (0.5 - 0.5 * Math.cos(sweep / 20000 * 2 * Math.PI + 1.02)); return [y, y]; }      // it sets off near 1930 and takes twenty seconds there and back
    return null;
  };

  // ---------- the drawing
  const paint = () => {
    if (!ctx) return;
    const w = cv.clientWidth || WE_VIEW.W, h = cv.clientHeight || WE_VIEW.H, V = w / h > 0.9 ? WE_WIDE : WE_VIEW;      // a square box (a wide screen) holds the whole tree
    const dpr = Math.min(3, self.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(w * V.H / V.W * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.setTransform(W / V.W, 0, 0, W / V.W, 0, 0);
    const on = people.map((p) => ({ who: p.who, y: p.y, w: p.w, names: (D.top[p.y] || []).slice(0, 2).map((t) => t[0]) }));
    if (quiz && gw > 0.004 && people.length && !people.some((p) => p.y === quiz.y)) on.push({ who: '', y: quiz.y, w: gw, ghost: true, names: [quiz.n] });      // today's name, once answered: a dotted ring of its own
    const thin = (y, w, names) => { if (w > 0.004 && !on.some((p) => p.y === y)) on.push({ who: '', y, w, ghost: true, probe: true, names: (names || D.top[y] || []).slice(0, 2).map((t) => t[0]) }); };
    if (probe) thin(probe.y, pw, probe.names); for (const f of fading) thin(f.y, f.w, f.names);      // the ring the needle rests on, and the rings it has just left
    const stood = people.filter((p) => !p.j && p.w > 0.5).map((p) => p.y), spans = stood.length > 1 ? [[Math.min(...stood), Math.max(...stood)]] : [];      // the years the people stand across
    for (const f of fronts) if (f.t > 0) spans.push([f.from, f.f]);
    const who = role();
    lastV = V; lastG = drawWe(ctx, { ...V, Y0: D.Y0, Y1: D.Y1, by: D.by, text: inked, people: on, colour, armOn, armYear: armY, hot: ha > 0.01 ? { y: hotY, a: ha } : null, sheen, todayWord: say.qring,
      spans, fronts: fronts.filter((f) => f.t > 0 && f.t < 1).map((f) => ({ f: f.f, al: Math.min(1, f.t * 8, (1 - f.t) * 8) })), pulse: pulses, seat: sAl > 0.01 ? { a: sa, b: sb, al: sAl, label: who === say.me ? say.seatMe : tpl(say.seat, { who }) } : null });
  };
  const needleAt = () => (hot != null ? hot : probe ? probe.y : people.length ? people[people.length - 1].y : null);
  const frame = (now) => {
    raf = 0; const dt = Math.min(64, now - (last || now)); last = now; let busy = false;
    const ease = (v, to, tau) => { if (still) return to; const n = v + (to - v) * (1 - Math.exp(-dt / tau)); if (Math.abs(to - n) < 0.002) return to; busy = true; return n; };
    const to = needleAt();
    colour = ease(colour, people.length ? 0 : 1, 420); armOn = ease(armOn, to != null ? 1 : 0, 520);
    if (to != null) armY = armY == null || armOn < 0.02 ? to : ease(armY, to, hot != null ? 70 : 150);
    for (const p of people) p.w = ease(p.w, 1, 360);
    pw = ease(pw, probe ? 1 : 0, 300); for (const f of fading) f.w = ease(f.w, 0, 240); fading = fading.filter((f) => f.w > 0.004);
    ha = ease(ha, hot != null ? 1 : 0, hot != null ? 60 : 260);
    gw = ease(gw, done ? 1 : 0, 360);
    // the light runs from the new ring to the ring it joins; when it arrives both rings shine once and the line about the two is written
    let arrived = false;
    for (const f of fronts) { f.t += dt / f.dur; const u = Math.max(0, Math.min(1, f.t)), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; f.f = f.from + (f.to - f.from) * e; busy = true; if (f.t >= 1) { f.p.j = false; pulses.push({ y: f.to, a: 1 }, { y: f.from, a: 1 }); arrived = true; } }
    if (arrived) { fronts = fronts.filter((f) => f.t < 1); spin = Math.max(spin, 1500); heading(); }
    for (const p of pulses) p.a = ease(p.a, 0, 520); pulses = pulses.filter((p) => p.a > 0.012);
    const want = band(); sAl = ease(sAl, want ? 1 : 0, want ? 150 : 220);
    if (want) { if (sAl < 0.03) { sa = want[0]; sb = want[1]; } else { sa = ease(sa, want[0], 110); sb = ease(sb, want[1], 110); } if (want[0] === want[1] && !still && waiting()) { sweep += dt; busy = true; } }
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
    if (k) { mt.append(tpl(say.sameOf, { who: wa(p.who) }) + ' '); tops.forEach(([n, id, kind, r, gp], j) => { if (j) mt.append(' · '); if (kind) mt.append(kind + ' '); const a = document.createElement('a'); a.setAttribute('href', `${root}n/${id}/`); a.textContent = n; mt.append(a); if (r && gp && D.src) { const g = fill(document.createElement('a'), tpl(say.gr, { r })); g.className = 'x'; g.setAttribute('href', D.src + gp); g.setAttribute('target', '_blank'); g.setAttribute('rel', 'noopener'); g.setAttribute('aria-label', tpl(say.grA, { n })); mt.append(' ', g); } }); if (k > tops.length) mt.append(fill(document.createElement('span'), tpl(say.more, { n: k - tops.length }))); } else mt.append(say.none);      // 엄마와 동갑인 이름: 영화 싸이코
    const hub = people.find((x) => x.who === say.me) || people[0], tie = hub && hub !== p ? fill(document.createElement('span'), tieOf(p, hub, say)) : null; if (tie) tie.className = 'tie';      // 엄마가 만 스물네 살이 되던 해에 내가 태어났어요.
    if (chg) mt.append(fill(document.createElement('span'), ' · ' + tpl(say.week, { a: chg[0], b: chg[1] })));
    const ac = document.createElement('span'); ac.className = 'ac';
    const open = document.createElement('a'); open.className = 'cap'; open.setAttribute('href', `${root}y/${p.y}/`); open.setAttribute('aria-label', tpl(say.openAll, { y: p.y })); open.textContent = say.open;
    const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'cap'; rm.dataset.rm = i; rm.textContent = say.rm; rm.setAttribute('aria-label', `${p.who} ${say.rm}`);
    const ln = document.createElement('span'); ln.className = 'ln';
    ac.append(open); if (!fixed) ac.append(rm); ln.append(yr, ac); li.append(who, ln); if (tie) li.append(tie); const told = !fixed && mode === '' && mineBox && p === ownOf();      // the tree's own person is told above the list, with the chart: the row does not say it again
    if (!told) { const age = fill(document.createElement('span'), rowSay(p, D, say)); age.className = 'age'; li.append(age); } li.append(mt);
    const md = !fixed && mode === '' ? bdOf(p) : null;      // 생일 3월 14일 · 74일 남았어요. 같은 날 태어난 이름: 알베르트 아인슈타인 (1879년)
    if (md) { const n = nextBirthday(md, todayISO()), mate = D.bd && D.bd[md], b = document.createElement('span'); b.className = 'bd'; b.append(fill(document.createElement('span'), tpl(n.left ? say.bdRow : say.bdRow0, { m: n.m, d: n.d, n: n.left }) + (n.shift ? ' ' + say.bdLeap : '')));
      if (mate) { const a = document.createElement('a'); a.setAttribute('href', `${root}n/${mate[1]}/`); a.textContent = mate[0]; b.append(` ${say.bdMate} `, a, ' ', fill(document.createElement('span'), tpl(say.bdMateY, { y: mate[2] }))); } li.append(b); }
    return li;
  };
  // ---------- 식구 생일: a birthday (month and day) may be kept beside each ring. It stays on this device and never goes into a link.
  // The tree counts the days to the nearest one, names what was born on that same day, and hands out a calendar file, so that the day itself brings its owner back.
  const bdBox = q('#wbd'), bdLine = q('#wbdl'), bdBtn = q('#wbdb'), bdCal = q('#wbdc'), bdEd = q('#wbde'), bdRows = q('#wbdr'), bdNote = q('#wbdn');
  const bdKey = (p) => `${p.who}.${p.y}`;
  let bds = (() => { try { const v = JSON.parse(store.get('dg-we-bd') || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })(), bdOpen = false, bdFor = '';
  const bdOf = (p) => { const v = bds[bdKey(p)]; return typeof v === 'string' && /^\d\d-\d\d$/.test(v) ? v : null; };
  const bdSave = () => { const keep = {}; for (const p of people) { const v = bdOf(p); if (v) keep[bdKey(p)] = v; } bds = keep; store.set('dg-we-bd', Object.keys(keep).length ? JSON.stringify(keep) : ''); };      // only the people on the tree keep a birthday
  const birthdays = () => {
    if (!bdBox) return; const own = mode === '' && people.length > 0; bdBox.hidden = !own; if (!own) { bdOpen = false; bdFor = ''; return; }
    const today = todayISO(), set = people.filter((p) => bdOf(p)).map((p) => ({ p, md: bdOf(p), n: nextBirthday(bdOf(p), today) })).sort((a, b) => a.n.left - b.n.left);
    bdLine.hidden = !set.length; bdLine.textContent = '';
    if (set.length) { const s = set[0]; bdLine.append(fill(document.createElement('b'), birthdaySay(s.p, s.md, today, say)));      // the nearest birthday, and within thirty days the ring to pick a card from
      if (s.n.left <= 30) { const a = fill(document.createElement('a'), tpl(say.bdCard, { y: s.p.y })); a.setAttribute('href', `${root}y/${s.p.y}/`); bdLine.append(' ', a); } }
    fill(bdBtn, set.length ? say.bdBtn1 : say.bdBtn); bdBtn.setAttribute('aria-expanded', String(bdOpen));
    bdCal.hidden = !set.length;      // the calendar file: every birthday once a year, with a reminder the morning before
    if (set.length) bdCal.setAttribute('href', 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsOf(set.map((s) => ({ who: s.p.who === say.me ? say.my : s.p.who, y: s.p.y, md: s.md })), today, D.site ? `https://${D.site}/` : location.origin + location.pathname, say))); else bdCal.removeAttribute('href');
    bdEd.hidden = !bdOpen; if (!bdOpen) { bdFor = ''; bdNote.hidden = true; return; }
    const key = people.map(bdKey).join('|'); if (bdFor === key) return; bdFor = key; bdRows.textContent = '';      // one box a person; the boxes stay as they are while a day is typed
    people.forEach((p, i) => { const li = document.createElement('li'), lab = document.createElement('label'), nm = document.createElement('span'), inp = document.createElement('input');
      nm.textContent = p.who; inp.className = 'we-bdi'; inp.type = 'text'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('pattern', '[0-9]*'); inp.setAttribute('maxlength', '4'); inp.setAttribute('placeholder', say.bdPh); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('enterkeyhint', 'done');
      inp.dataset.bdi = i; inp.setAttribute('aria-label', tpl(say.bdLab, { who: p.who })); inp.value = (bdOf(p) || '').replace('-', ''); lab.append(nm, inp); li.append(lab); bdRows.append(li); });
  };
  if (bdBtn) bdBtn.addEventListener('click', () => { bdOpen = !bdOpen; birthdays(); if (bdOpen) { const f = [...bdRows.querySelectorAll('input')].find((x) => !x.value) || bdRows.querySelector('input'); if (f) f.focus(); } });
  if (bdRows) bdRows.addEventListener('input', (e) => {
    const inp = e.target.closest ? e.target.closest('[data-bdi]') : null, p = inp ? people[+inp.dataset.bdi] : null; if (!p || mode) return;
    const v = digits(inp.value); if (inp.value !== v) inp.value = v; bdNote.hidden = true;
    if (v.length === 4) { const md = dayOfDigits(v); if (!md) { fill(bdNote, say.bdBad); bdNote.hidden = false; return; } bds[bdKey(p)] = md; bdSave(); render(); }      // the fourth digit keeps the day
    else if (!v.length && bdOf(p)) { delete bds[bdKey(p)]; bdSave(); render(); }      // an emptied box forgets it
  });
  const note = (text) => { fill(status, text || ''); status.hidden = !text; };
  // ---------- the card a tree's link arrives as: the picture a chat shows above the link, and the two lines it writes under it.
  // The build draws its picture files with this same code and writes these same words into the page the link opens, so what stands here is what arrives.
  const sctx = sendCv && sendCv.getContext ? sendCv.getContext('2d') : null; let cardKey = '';
  const hubOf = () => people.find((p) => p.who === say.me) || people[0];
  // on the way back: the one who came on, and the ring they joined (나 where 나 stands on the tree)
  const pairBack = () => { const hub = hubOf(), j = joined && people.includes(joined.p) && people.includes(joined.to) ? joined : null, o = j ? (j.p === hub ? j.to : j.p) : people[people.length - 1] === hub ? people[people.length - 2] : people[people.length - 1]; return o && o !== hub ? [o, hub] : null; };
  const arrive = (to, back) => { if (to) return askCard(to, hubOf().y, say); const pr = back ? pairBack() : null; return pr ? tieCard(pr[0], pr[1], say) : null; };
  const card = () => {
    if (!passRow || passRow.hidden || !sendCv) return;
    const room = people.length < MAX, back = turned || !room, r = role(), A = arrive(back ? null : r, back);
    passBtn.classList.toggle('go', !back); backBtn.classList.toggle('go', back);
    const key = [back ? 'b' : 'a', A ? A.path : '', inked ? 1 : 0, todayISO()].join('|'); if (key === cardKey) return; cardKey = key;
    const M = back ? null : momentOf(todayISO(), D.days);
    fill(sendHead, back ? say.cardBackH : tpl(say.cardAskH, { who: r }));
    fill(sendWhen, back ? say.cardBackS : momentSay(M, say));
    fill(sendTitle, A ? A.title : say.shareTitle); fill(sendDesc, A ? A.desc : tpl(say.shareText, { n: people.length })); if (sendUrl) sendUrl.textContent = (D.site || location.host || '').replace(/\/.*$/, '');
    if (sctx) {
      sctx.setTransform(sendCv.width / CARD_W, 0, 0, sendCv.height / CARD_H, 0, 0);
      const brand = { brand: D.brand[0], hj: D.brand[1], text: inked };
      if (back) { const g = A ? A.gap : 0; drawTie(sctx, { ...brand, gap: g, big: gapWords(g, say.same), lines: [g ? say.cardTieL1 : say.cardTieL0, g > 1 ? tpl(say.cardTieL2, { n: g - 1 }) : ''] }); }
      else { const y = hubOf().y; drawAsk(sctx, { ...brand, y, Y0: D.Y0, Y1: D.Y1, by: D.by, names: (D.top[y] || []).slice(0, 2).map((t) => t[0]), who: hubOf().who, seat: say.cardSeat, lines: [say.cardAskL1, say.cardAskL2], src: D.week }); }
    }
    sendCv.setAttribute('aria-label', back ? tpl(say.cardAltB, { t: A ? A.title : '' }) : tpl(say.cardAltA, { y: hubOf().y }));
  };
  const asking = () => {
    const r = role(); fill(ask, mine().length || r !== say.me ? tpl(say.q1, { who: eun(r) }) : say.q0); { const h = mine().length ? hubOf() : null; yIn.setAttribute('placeholder', h && r !== say.me ? String(ghostYear(r, h.y, D.Y0, D.Y1)) : say.ph || '1984'); } /* the faint example in the field is a year this person might have */ for (const c of chips) c.setAttribute('aria-pressed', String(!nIn.value && c.dataset.who === r));
    // or the next person puts their own ring on: the tree goes to them by link with their place kept empty
    // (a tree that came by link and got a ring here can first of all be sent back)
    if (passRow) { const room = people.length < MAX; passRow.hidden = !(mode === '' && people.length > 0 && (room || turned)); passBtn.hidden = peekBtn.hidden = !room; backBtn.hidden = !turned; if (room) fill(passBtn, tpl(say.pass, { who: r })); card();
      if (nextBtn) { nextBtn.hidden = passRow.hidden || !room; if (!nextBtn.hidden) nextBtn.textContent = tpl(say.next, { who: r }); } }      // on a phone the same step stands on the tree, where the thumb is: it brings the card to send into view
  };
  // ---------- my place: every year as a column, the people AI recommends above the line and its other names below it, and a line at the year of the tree's own person.
  // Left of the line was born first, right of it is younger. The same person's place is marked in the field of people further down the page.
  const nextBtn = q('#wnx'); if (nextBtn) nextBtn.addEventListener('click', (e) => { e.preventDefault(); if (passRow && passRow.scrollIntoView) passRow.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); if (passBtn && passBtn.focus) passBtn.focus({ preventScroll: true }); });
  const mineBox = q('#wmi'), mineSvg = q('#wmc'), mineKey = q('#wmk'), pfBox = q('#wpf'), NS = 'http://www.w3.org/2000/svg';
  const field = document.querySelector('#facts .field svg'), fieldMe = document.getElementById('fme');
  const svgEl = (name, at) => { const n = document.createElementNS(NS, name); for (const k in at) n.setAttribute(k, at[k]); return n; };
  const ownOf = () => { const me = store.get('dg-we-me'); return (me && people.find((x) => x.who === me)) || hubOf() || null; };      // the person this device's tree belongs to
  const place = () => {
    const hub = mode === '' ? ownOf() : null, my = hub ? (hub.who === say.me ? '내' : hub.who) : '', n = (v) => v.toLocaleString('en-US');
    const key = hub ? `${hub.who}.${hub.y}.${people.map((x) => x.y).join('.')}` : '';
    if (mineBox) { mineBox.hidden = !hub; if (hub && mineBox.dataset.k !== key && D.py) {
      mineBox.dataset.k = key;
      const a = placeOf(hub.y, D), W = 340, H = 96, lead = 0, cw = (W - lead) / D.by.length, PH = 40, mid = H / 2, gap = 4;
      const pmax = Math.max(1, ...D.py), tmax = Math.max(1, ...D.by.map((v, i) => v - (D.py[i] || 0))), xOf = (y) => lead + (y - D.Y0) * cw;
      let po = '', pa = '', to = '', ta = '', me = '';
      D.by.forEach((v, i) => { const y = D.Y0 + i, pp = D.py[i] || 0, t = v - pp, x = xOf(y).toFixed(2), w = Math.max(cw - 0.5, 0.8).toFixed(2);
        if (pp) { const h = Math.max(1.4, pp / pmax * PH).toFixed(2), d = `M${x} ${(mid - gap - h).toFixed(2)}h${w}v${h}h-${w}z`; if (y > hub.y) pa += d; else if (y < hub.y) po += d; else me += d; }
        if (t) { const h = Math.max(1.4, t / tmax * PH).toFixed(2), d = `M${x} ${mid + gap}h${w}v${h}h-${w}z`; if (y > hub.y) ta += d; else if (y < hub.y) to += d; else me += d; } });
      const s = swatch(hub.y), lit = s.rim ? '#F4EFE6' : s.bg;      // the younger side takes the colour of that person's ring (a black ring: the paper's white)
      mineSvg.textContent = '';
      mineSvg.append(svgEl('path', { d: po + to, fill: 'currentColor', 'fill-opacity': 0.34 }), svgEl('path', { d: pa + ta, fill: lit }), svgEl('path', { d: me, fill: '#F4EFE6' }));
      mineSvg.append(svgEl('line', { x1: 0, x2: W, y1: mid, y2: mid, stroke: 'currentColor', 'stroke-opacity': 0.28, 'stroke-width': 0.6 }));
      for (const x of people) { const at = (xOf(x.y) + cw / 2).toFixed(2), own = x === hub; mineSvg.append(svgEl('line', { x1: at, x2: at, y1: own ? 0 : mid - gap - PH * 0.5, y2: own ? H : mid + gap + PH * 0.5, stroke: '#F4EFE6', 'stroke-opacity': own ? 1 : 0.55, 'stroke-width': own ? 1.3 : 0.8 })); }
      mineSvg.setAttribute('aria-label', tpl(say.mAlt, { p: n(a.people), t: n(a.things), y: hub.y, who: hub.who, pa: n(a.pa), ta: n(a.ta) }));
      const pct = (xOf(hub.y) + cw / 2) / W * 100; fill(mineKey, `${hub.who} ${hub.y}`); mineKey.style.left = pct.toFixed(2) + '%'; mineKey.className = pct > 80 ? 'r' : pct < 14 ? 'l' : '';
      fill(q('#wmh'), tpl(say.mH, { who: my }));
      fill(q('#wmp'), tpl(say.mP, { t: n(a.people) })); fill(q('#wmpb'), tpl(say.mPB, { n: n(a.pb) })); fill(q('#wmpa'), tpl(say.mPA, { n: n(a.pa) }));
      fill(q('#wmt'), tpl(say.mT, { t: n(a.things) })); fill(q('#wmtb'), tpl(say.mTB, { n: n(a.tb) })); fill(q('#wmta'), tpl(say.mTA, { n: n(a.ta) }));
      fill(q('#wml'), tpl(say.mMed, { p: D.medP, t: D.medT }));      // why the two rows lean apart: the year in the middle of each
      // 분야마다 내 자리: the field of people where the fewest are younger than this person and the field where the most are, each with its people on one line (a mark a person)
      if (pfBox) { const picks = D.pf ? fieldPicks(hub.y, D.pf) : []; pfBox.textContent = ''; pfBox.hidden = !picks.length;
        if (picks.length) { const h = document.createElement('b'); h.textContent = say.pfH; pfBox.append(h); }
        const yr = (v) => (v < 0 ? tpl(say.pfBC, { y: -v }) : String(v)), sw = Math.max(cw - 0.5, 0.8).toFixed(2), SH = 20;
        for (const r of picks) {
          const [cat, ck, ys, hi, lo] = r.f, line = document.createElement('p'), [pre, post] = tpl(r.kind === 'none' ? say.pf0 : r.kind === 'all' ? say.pfAll : say.pfN, { cat: '\u0001', n: r.n, m: r.m, who: hub.who }).split('\u0001');
          const c = document.createElement(ck ? 'a' : 'span'); c.textContent = tpl(say.pfName, { cat }); if (ck) { c.className = 'x'; c.setAttribute('href', `${D.src}c/${ck}`); c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); c.setAttribute('aria-label', tpl(say.pfGr, { cat })); }
          line.className = 'we-pl'; if (pre) line.append(fill(document.createElement('span'), pre)); line.append(c, fill(document.createElement('span'), post));
          const sv = svgEl('svg', { class: 'we-ps', viewBox: `0 0 ${W} ${SH}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': tpl(say.pfAlt, { cat, n: r.n, m: r.m, who: hub.who }) }), cnt = {}; let o = '', yg = '', sm = '';
          for (const v of ys) { if (v < D.Y0 || v > D.Y1) continue; const k = cnt[v] = (cnt[v] || 0) + 1; if (k > 5) continue; const d = `M${xOf(v).toFixed(2)} ${(SH - 1 - k * 3.4).toFixed(2)}h${sw}v2.8h-${sw}z`; if (v > hub.y) yg += d; else if (v < hub.y) o += d; else sm += d; }
          const at = (xOf(hub.y) + cw / 2).toFixed(2);
          sv.append(svgEl('line', { x1: 0, x2: W, y1: SH - 0.5, y2: SH - 0.5, stroke: 'currentColor', 'stroke-opacity': 0.28, 'stroke-width': 0.6 }), svgEl('path', { d: o, fill: 'currentColor', 'fill-opacity': 0.5 }), svgEl('path', { d: yg, fill: lit }), svgEl('path', { d: sm, fill: '#F4EFE6' }), svgEl('line', { x1: at, x2: at, y1: 0, y2: SH, stroke: '#F4EFE6', 'stroke-width': 1.3 }));
          pfBox.append(line, sv);
          const edge = r.kind === 'none' ? [say.pfHi, ys[ys.length - 1], hi] : r.kind === 'all' ? [say.pfLo, ys[0], lo] : null;      // who stands nearest this person's side of the line
          if (edge) { const nt = document.createElement('p'), a = document.createElement('a'); nt.className = 'we-pn'; a.setAttribute('href', `${root}n/${edge[2][1]}/`); a.textContent = edge[2][0]; nt.append(fill(document.createElement('span'), tpl(edge[0], { y: yr(edge[1]) }) + ' '), a); if (r.kind === 'none' && hi[2] > 1) nt.append(fill(document.createElement('span'), tpl(say.pfMore, { k: hi[2] - 1 }))); pfBox.append(nt); }
        }
        if (picks.length) { const more = document.createElement('p'), a = fill(document.createElement('a'), tpl(say.pfAllA, { k: D.pf.length })); more.className = 'we-pa'; a.setAttribute('href', `${root}found/#fields`); more.append(a); pfBox.append(more); }
      }
      if (!still) { mineBox.classList.remove('in'); void mineBox.offsetWidth; mineBox.classList.add('in'); }
    } if (!hub) mineBox.dataset.k = ''; }
    // the field of people under the first screen: a white line at that person's place, and everybody younger in brighter dots
    if (field && field.dataset.cols && field.dataset.k !== key) {
      field.dataset.k = key; for (const x of [...field.querySelectorAll('.me')]) x.remove(); if (fieldMe) fieldMe.hidden = !hub;
      if (hub) { const a = placeOf(hub.y, D), cols = +field.dataset.cols, u = +field.dataset.u || 10, tot = a.people, from = a.pb + a.ps, first = field.querySelector(':scope > circle');
        const rect = (x, y, w, h) => { if (w > 0 && h > 0) field.insertBefore(svgEl('rect', { class: 'me', x: x * u, y: y * u, width: w * u, height: h * u, fill: 'url(#pfy)' }), first); };
        if (from < tot) { const r0 = Math.floor(from / cols), r1 = Math.floor(tot / cols), c0 = from % cols, c1 = tot % cols; if (r0 === r1) rect(c0, r0, c1 - c0, 1); else { rect(c0, r0, cols - c0, 1); rect(0, r0 + 1, cols, r1 - r0 - 1); rect(0, r1, c1, 1); } }
        const i = Math.min(from, tot - 1), lx = (i % cols) * u + (from >= tot ? u : 0), ly = Math.floor(i / cols) * u; field.insertBefore(svgEl('line', { class: 'me', x1: lx, x2: lx, y1: ly - 3, y2: ly + u + 3, stroke: '#F4EFE6', 'stroke-width': 2.6, 'stroke-linecap': 'round' }), first);
        if (fieldMe) fill(fieldMe, tpl(a.pa ? say.fMe : say.fMe0, { my, who: hub.who, n: n(a.pa) })); }
    }
  };
  // ---------- the needle reads the ring it rests on: the year and its animal in the heading, how many names were born that year and the first two under it
  const askBox = q('#wea'), formHome = q('#wefs'), pitch = q('#wepi');
  const pRow = q('#wep'), pOpen = q('#wepo'), pStand = q('[data-act=stand]'), hint = q('#wei');
  const read = (y) => {
    const g = gz(y), k = D.by[y - D.Y0] || 0, tops = ((hot == null && probe && probe.y === y && probe.names) || D.top[y] || []).slice(0, 2);
    fill(head, tpl(say.h1, { y, adj: g.el.adj, animal: g.animal }));
    const l1 = fill(document.createElement('span'), tpl(k ? say.pk : say.pk0, { ko: g.ko, animal: g.animal, k })), l2 = document.createElement('span'); l1.className = l2.className = 'pl';
    if (k) { tops.forEach(([n, id], j) => { if (j) l2.append(' · '); const a = document.createElement('a'); a.setAttribute('href', `${root}n/${id}/`); a.textContent = n; l2.append(a); }); if (k > tops.length) l2.append(fill(document.createElement('span'), tpl(say.more, { n: k - tops.length }))); } else l2.append(say.none);
    sub.textContent = ''; sub.append(l1, l2);
  };
  // the heading and the line under it: written anew (and let in softly) only when their words change
  const put = (node, text) => { if (node.dataset.t === text) return; const first = node.dataset.t == null; node.dataset.t = text; fill(node, text); if (!still && !first) { node.classList.remove('in'); void node.offsetWidth; node.classList.add('in'); } };
  // while the year field stands under the question it holds the place of the line under the heading: that line (what the page is for, or what the needle reads) is written under the tree
  const under = () => { if (!pitch) return; const top = el.dataset.ask === '1'; pitch.hidden = !top; if (!top) return; if (el.dataset.read) { pitch.dataset.t = ''; pitch.textContent = ''; for (const c of sub.childNodes) pitch.append(c.cloneNode(true)); } else { const t = mode === 'ex' ? say.exb : say.s0; if (pitch.dataset.t !== t) { pitch.dataset.t = t; fill(pitch, t); } } };
  const heading = () => { headingOf(); under(); };
  const headingOf = () => {
    const y = hot != null ? hot : probe ? probe.y : null; el.dataset.read = y == null ? '' : y; if (y != null) { head.dataset.t = sub.dataset.t = ''; read(y); return; }
    const ex = mode === 'ex', n = ex ? 0 : people.length, lp = people[people.length - 1];      // the example is nobody's tree: the page still asks its first question
    const pair = joined && people.includes(joined.p) && people.includes(joined.to) ? joined : null;
    if (waiting()) { put(head, tpl(say.seatH, { who: seat })); put(sub, tpl(say.seatS, { who: seat })); }      // a place is kept: the page asks for that ring before anything else
    else if (!n) { put(head, say.h0); put(sub, ex ? say.exb : say.s0); }
    else if (pair && pair.p.j) { const g = gz(pair.p.y); put(head, tpl(say.h1, { y: pair.p.y, adj: g.el.adj, animal: g.animal })); put(sub, tpl(say.s1j, { who: pair.p.who })); }      // the new ring opens; the light is on its way
    else if (n === 1) { const g = gz(lp.y); put(head, tpl(say.h1, { y: lp.y, adj: g.el.adj, animal: g.animal })); put(sub, placeSay(lp, D, say)); }      // AI가 추천한 사람은 853명 가운데 45명, 사람이 아닌 이름은 3,330개 가운데 2,606개가 나보다 어려요.
    else if (n === 2) { put(head, tieHead(people[0], people[1], say)); put(sub, tieOf(people[0], people[1], say)); }      // two rings: the line about the two
    else { put(head, say.h2); put(sub, pair ? tieOf(pair.p, pair.to, say) : tpl(say.s2, { n })); }
    el.dataset.tie = pair && !pair.p.j ? '1' : '';
  };
  const row = () => {
    if (pRow) { pRow.hidden = !probe; if (probe) { pOpen.setAttribute('href', `${root}y/${probe.y}/`); fill(pOpen, tpl(say.openAll, { y: probe.y })); pStand.hidden = mine().length >= MAX || mine().some((p) => p.y === probe.y && p.who === role()); fill(pStand, tpl(say.pstand, { who: role() })); } }
    if (hint) hint.hidden = !!probe || waiting();      // while a place waits for its year, the page asks only for that
    if (cv) { const y = needleAt(); cv.setAttribute('aria-valuenow', y == null ? D.Y1 : y); if (y == null) cv.setAttribute('aria-valuetext', say.pup); else { const g = gz(y); cv.setAttribute('aria-valuetext', tpl(say.pval, { y, ko: g.ko, animal: g.animal, k: D.by[y - D.Y0] || 0 })); } }
  };
  const setHot = (y, buzz) => {
    if (y === hot) return;
    if (y != null) { if (buzz && hot != null && Math.floor(y / 10) !== Math.floor(hot / 10) && navigator.vibrate && !still) { try { navigator.vibrate(4); } catch { /* not allowed here */ } } hotY = y; }
    hot = y; heading(); row(); kick();
  };
  const drop = (y, names) => {      // the needle is set down: that ring opens, the one it left closes. names: two names to write on the ring in place of its best-ranked two
    if (y == null) return;
    if (!probe || probe.y !== y) {
      if (probe) fading.push({ y: probe.y, w: pw, names: probe.names });
      const f = fading.findIndex((p) => p.y === y); pw = f >= 0 ? fading.splice(f, 1)[0].w : 0;
      while (fading.length > 3) fading.shift();
      probe = { y, names: names || null }; hotY = y;
    } else probe.names = names || null;
    hot = null; spin = 1400; heading(); row(); kick();
  };
  const lift = () => { if (probe) { fading.push({ y: probe.y, w: pw, names: probe.names }); probe = null; pw = 0; } hot = null; heading(); row(); kick(); };
  const unprobe = () => { probe = null; pw = 0; fading = []; hot = null; };      // the people on the tree changed: the needle goes back to the newest of them
  const render = () => {
    const ex = mode === 'ex', n = ex ? 0 : people.length;
    // while the page asks its first question the year field stands right under it, above the tree; once somebody stands on the tree the form goes under the tree (where the next person is added)
    { const top = n === 0 && !waiting(); el.dataset.ask = top ? '1' : ''; const to = top ? askBox : formHome; if (to && form.parentNode !== to) to.append(form); }
    heading(); place();
    el.dataset.n = n; el.dataset.mode = mode;
    // the box above the question: a tree that came by link (and what this device holds beside it), a look at what the receiver will see, or the tree that was put aside
    const own = mode === 'got' ? parse(store.get('dg-we')) : [], bt = mode === 'got' ? (waiting() ? tpl(say.gotSeat, { who: seat, n: people.length }) : tpl(say.got, { n: people.length })) + (own.length ? ' ' + tpl(say.gotOwn, { m: own.length }) : '') : mode === 'peek' ? say.peek : aside ? say.aside : '';
    banner.hidden = !bt; if (bt) fill(bannerText, bt);
    for (const b of banner.querySelectorAll('[data-act]')) { const a = b.dataset.act; b.hidden = !(a === 'keep' || a === 'new' ? mode === 'got' && !own.length : a === 'merge' ? mode === 'got' && own.length > 0 : a === 'mine' ? (mode === 'got' && own.length > 0) || mode === 'peek' : a === 'old' ? mode === '' && aside : false); }
    list.textContent = ''; people.forEach((p, i) => list.append(rowOf(p, i, ex))); list.hidden = !people.length;
    finds.textContent = ''; for (const [, a, b, text] of findsOf(people, say, D.by, D.Y0, D.Y1)) { const li = document.createElement('li'), t = document.createElement('span'); li.append(dotOf(a), dotOf(b), fill(t, text)); finds.append(li); } finds.hidden = !finds.children.length;
    { const seen = new Set(); let a = 0, b = 0; for (const p of people) { if (seen.has(p.y)) continue; seen.add(p.y); const c = D.chg[p.y]; if (c) { a += c[0]; b += c[1]; } } week.hidden = !(n > 1 && (a || b)); /* one ring: its own row has just said it */ if (!week.hidden) fill(week, tpl(say.wk, { a, b })); }
    for (const b of acts.querySelectorAll('[data-act]')) b.hidden = b.dataset.act === 'ex' || b.dataset.act === 'peek0' ? n > 0 || ex : !n;
    acts.hidden = ex || mode === 'peek'; if (shareBtn) fill(shareBtn, turned ? say.backBtn : say.shareBtn);
    if (passTold && mode !== '') passTold.hidden = true;
    { const kept = waiting(); for (const c of chips) c.hidden = kept || (!n && c.dataset.who !== say.me);      // a place is kept for the one who opened the link: the page asks for that year only, with no other role to pick
      if (!n || kept) nIn.value = ''; nIn.hidden = !n || kept || !nIn.value; other.hidden = !n || kept || !nIn.hidden; }
    told.hidden = true; asking();
    if (cv) cv.setAttribute('aria-label', people.length ? tpl(say.alt, { list: people.map((p) => `${p.who} ${p.y}`).join(', ') }) : say.alt0);
    birthdays(); row();
  };
  const save = () => {
    if (mode) return;      // a tree that came by link, or the example, is not this device's tree until its visitor keeps or changes it
    store.set('dg-we', people.length ? pack(people) : '0');      // '0': emptied on purpose, so the year kept on a ring's page does not put 나 back
    const me = people.find((p) => p.who === say.me); if (me) { store.set('dg-year', String(me.y)); dispatchEvent(new Event('dg-year')); }
    if (!self.DG_GO && self.history && history.replaceState) history.replaceState(null, '', people.length ? `#we=${pack(people)}` : location.pathname + location.search);
  };
  const add = (who, y) => {
    if (mode === 'ex') { people = []; unjoin(); }      // the example makes room for the visitor's own tree
    if (people.length >= MAX) { note(tpl(say.full, { n: MAX })); return false; }
    if (!people.length) colour = 1;      // the first ring: the whole tree shows its colours once more, then the lights go off
    if (mode === 'got') {      // a ring put on a tree that came by link: that tree, with the new ring, is this device's tree from now on. The tree that stood here is put aside once.
      const raw = store.get('dg-we'), old = parse(raw); if (old.length && pack(old) !== pack(people)) { store.set('dg-we-old', raw); aside = true; }
      turned = true; mode = ''; store.set('dg-we-me', who === say.me ? '' : who);      // on this device the tree's own person is the one who put this ring on (the roles are the sender's words)
    } else if (mode !== 'peek') mode = '';      // a look at the receiver's screen keeps nothing
    seat = null; queue = []; unprobe();
    const p = { who, y, w: still ? 1 : 0 }; people.push(p); join(p); spin = 2600; save(); render(); kick(); return true;
  };
  const submit = () => {
    const v = digits(yIn.value); if (v.length !== 4) { note(say.need); return; }
    const y = +v; if (y < D.Y0) { note(tpl(say.old, { y0: D.Y0 })); yIn.value = ''; typed = ''; kick(); return; } if (y > D.Y1) { note(tpl(say.young, { y1: D.Y1 })); yIn.value = ''; typed = ''; kick(); return; }
    const who = role();
    yIn.value = ''; typed = ''; nIn.value = ''; pick = null; note('');
    if (add(who, y)) {      // the keys go away, and the heading and the whole tree come into view while the ring opens and the line about the two is written
      yIn.blur(); nIn.blur();
      setTimeout(() => { const r = head.getBoundingClientRect ? head.getBoundingClientRect() : null; if (r && (r.top < 0 || r.bottom > (self.innerHeight || 0)) && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); }, 90);
    }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  yIn.addEventListener('input', () => { const v = digits(yIn.value); if (yIn.value !== v) yIn.value = v; note(''); typed = v.length < 4 ? v : ''; kick(); if (v.length === 4) submit(); });      // a phone's number pad has no Enter: the fourth digit puts the ring on
  for (const c of chips) c.addEventListener('click', () => { pick = c.dataset.who; nIn.value = ''; nIn.hidden = true; other.hidden = false; asking(); row(); kick(); if (!probe) yIn.focus(); });
  nIn.addEventListener('input', () => { const v = clean(nIn.value); if (nIn.value !== v) nIn.value = v; pick = null; asking(); row(); kick(); });
  other.addEventListener('click', () => { other.hidden = true; nIn.hidden = false; nIn.focus(); });
  nIn.addEventListener('blur', () => { if (!nIn.value) { nIn.hidden = true; other.hidden = mine().length === 0; } });
  nIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); yIn.focus(); } });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (!b || mode === 'ex') return; if (mode === 'got') turned = true; if (mode !== 'peek') mode = ''; unprobe(); unjoin(); people.splice(+b.dataset.rm, 1); save(); render(); kick(); });
  const example = () => { queue = parse(el.dataset.ex); people = []; mode = 'ex'; pick = null; seat = null; unprobe(); unjoin(); if (still) { people = queue.splice(0); colour = 0; armOn = 1; armY = people[people.length - 1].y; render(); paint(); return; } const step = () => { const p0 = queue.shift(); if (!p0 || mode !== 'ex') return; const p = { ...p0, w: 0 }; people.push(p); join(p); spin = 2200; render(); kick(); if (queue.length) setTimeout(step, 460); }; step(); };
  // A link's address. With short links (D.short) it opens a small page of its own, so that a chat shows this tree's own title and picture over it:
  // to/1998/eomma/ for 나 alone with 엄마's place kept, tie/eomma/24/#we=.. on the way back; the people ride in the address only where the path cannot say them.
  const linkOf = (base, to, back) => {
    if (!D.short) return `${base}#we=${pack(people)}${to ? `&to=${encodeURIComponent(to)}` : ''}`;
    const A = arrive(to, back), tail = `#we=${packShort(people)}${to ? `&to=${roleOut(to)}` : ''}`, alone = to && ROLE_KEYS[to] && people.length === 1 && people[0].who === say.me;
    return `${base}${A ? A.path : ''}${alone ? '' : tail}`;
  };
  // to: the place kept empty for whoever gets the link (their own year is theirs to put in). Without it the tree goes as it stands.
  const share = (to, near) => {
    const base = D.site ? `https://${D.site}/` : location.origin + location.pathname, url = linkOf(base, to, near), text = to ? tpl(say.passText, { who: to }) : turned ? say.backText : tpl(say.shareText, { n: people.length }), out = to || near ? passTold : told;
    const done = (t) => { fill(out, t); out.hidden = false; };
    const sent = to ? say.passed : turned ? say.sentBack : say.sent, copied = to ? tpl(say.passCopied, { who: to }) : turned ? say.copiedBack : say.copied, plain = tpl(to ? say.passLink : say.link, { url, who: to });
    const copy = () => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url).then(() => done(copied), () => done(plain)) : done(plain));
    if (navigator.share && !self.DG_GO) navigator.share({ title: say.shareTitle, text, url }).then(() => done(sent), (err) => { if (!err || err.name !== 'AbortError') copy(); }); else copy();
  };
  const toTree = () => { if (cv && cv.scrollIntoView) cv.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); };
  // what whoever gets the link will see: this tree with one place kept empty. Nothing put in here is kept.
  const peek = (list, who) => { people = list.map((p) => ({ who: p.who, y: p.y, w: 1 })); seat = who; mode = 'peek'; pick = null; nIn.value = ''; yIn.value = ''; typed = ''; queue = []; unprobe(); unjoin(); colour = 0; armOn = 1; armY = people[people.length - 1].y; note(''); render(); kick(); toTree(); };
  // two trees made into one: everyone on this device's tree, then whoever the received tree has beside them, as far as there is room
  const merge = () => {
    const own = parse(store.get('dg-we')), extra = people.filter((p) => !has(own, p)), on = extra.slice(0, Math.max(0, MAX - own.length)), off = extra.slice(on.length);
    people = own; mode = ''; seat = null; turned = true; queue = []; unprobe(); unjoin();
    for (const p of on) { const q = { who: p.who, y: p.y, w: still ? 1 : 0 }; people.push(q); join(q); }
    spin = 2600; save(); render(); kick();
    const twice = [...new Set(people.filter((p, i) => people.findIndex((x) => x.who === p.who) !== i).map((p) => p.who))];
    note([on.length ? tpl(say.merged, { names: on.map((p) => p.who).join(', ') }) : say.mergedNone, off.length ? tpl(say.over, { n: MAX, names: eun(off.map((p) => p.who).join(', ')) }) : '', twice.length ? tpl(say.twice, { who: ga(twice.join(', ')) }) : ''].filter(Boolean).join(' '));
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'share') share();
    else if (act === 'back') share(null, true);      // the tree goes back to whoever sent it, with the new ring on it
    else if (act === 'pass') share(role());      // the tree goes on with the next person's place kept empty
    else if (act === 'peek' && people.length) peek(people, role());
    else if (act === 'peek0') peek(parse(el.dataset.one), el.dataset.seat);
    else if (act === 'merge') merge();
    else if (act === 'mine') { load(true); note(''); if (!self.DG_GO && self.history && history.replaceState) history.replaceState(null, '', people.length ? `#we=${pack(people)}` : location.pathname + location.search); kick(); }      // back to what this device holds; nothing is written
    else if (act === 'old') { const old = store.get('dg-we-old'); if (old) { store.set('dg-we-old', pack(people)); people = parse(old); mode = ''; unprobe(); unjoin(); save(); render(); kick(); } }      // the two trees change places: the other one is put aside
    else if (act === 'clear' || act === 'new') { store.set('dg-we-me', ''); bds = {}; store.set('dg-we-bd', ''); queue = []; mode = ''; people = []; pick = null; seat = null; turned = false; aside = false; unprobe(); unjoin(); save(); render(); kick(); if (act === 'new') yIn.focus(); }
    else if (act === 'keep') { mode = ''; seat = null; turned = true; save(); render(); }
    else if (act === 'ex') example();
    else if (act === 'stand') { if (probe) { yIn.value = String(probe.y); submit(); } }      // the ring the needle rests on becomes somebody's ring
    else if (act === 'lift') lift();
    else if ((act === 'prev' || act === 'next') && probe) drop(Math.max(D.Y0, Math.min(D.Y1, probe.y + (act === 'next' ? 1 : -1))));      // one ring in or out: a finger cannot pick one hair-thin ring
    else if (act === 'odd' && odd) { drop(odd.y, [odd.a, odd.b]); toTree(); }      // today's pair: the needle goes to their ring
  });
  // a finger (or the pointer) on the tree moves the needle; lifting the finger sets it down. Sideways strokes move it, up and down still scrolls the page (touch-action: pan-y).
  if (cv && cv.addEventListener) {
    const at = (e) => { const b = cv.getBoundingClientRect(); if (!b.width || !(dragG || lastG)) return null; const k = lastV.W / b.width, r = Math.hypot((e.clientX - b.left) * k - lastV.cx, (e.clientY - b.top) * k - lastV.cy); return yearAt(dragG || lastG, r, D.Y0, D.Y1, lastV.R + 4); };
    cv.addEventListener('pointerdown', (e) => {
      if (e.button) return; const y = at(e);
      if (y == null) { if (probe) lift(); else yIn.focus(); return; }      // beside the tree: the needle goes up, or the year box is asked
      down = e.pointerId; dragG = lastG; if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch { /* an old browser */ } } setHot(y, false);
    });
    // A pointer that only rests while the page scrolls under it is not pointing: the needle follows a hover only when the pointer itself has moved, on a device that hovers.
    let px = -1, py = -1, moved = false; const hovers = !!(self.matchMedia && matchMedia('(hover: hover)').matches);
    const seen = (e) => { moved = e.clientX !== px || e.clientY !== py; px = e.clientX; py = e.clientY; };
    for (const t of ['pointermove', 'pointerdown', 'mousemove', 'mousedown']) document.addEventListener(t, seen, true);
    cv.addEventListener('pointermove', (e) => { if (down === e.pointerId) { const y = at(e); if (y != null) setHot(y, e.pointerType === 'touch'); } else if (down == null && e.pointerType === 'mouse' && hovers && moved) setHot(at(e), false); });
    cv.addEventListener('pointerup', (e) => { if (down !== e.pointerId) return; const y = hot != null ? hot : at(e); down = null; dragG = null; drop(y); });
    cv.addEventListener('pointercancel', (e) => { if (down !== e.pointerId) return; down = null; dragG = null; setHot(null, false); });      // the page took the stroke for a scroll
    cv.addEventListener('pointerleave', () => { if (down == null) setHot(null, false); });
    cv.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key], cur = needleAt() ?? D.Y1;
      if (step) { e.preventDefault(); drop(Math.max(D.Y0, Math.min(D.Y1, cur + step))); }
      else if (e.key === 'Home') { e.preventDefault(); drop(D.Y0); } else if (e.key === 'End') { e.preventDefault(); drop(D.Y1); }
      else if (e.key === 'Escape' && probe) lift();
    });
  }

  // ---------- 하루 한 문제: one name a day; which of four years is it of? The answer is kept on this device, with how many days in a row.
  const qBox = q('#wq'), qName = q('#wqn'), qKind = q('#wqk'), qDate = q('#wqd'), qOpts = q('#wqo'), qRes = q('#wqr'), qActs = q('#wqa'), qNext = q('#wqs');
  const day = (add = 0) => { const t = new Date(); t.setDate(t.getDate() + add); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const readQ = () => { try { const v = JSON.parse(store.get('dg-q') || 'null'); return v && typeof v.d === 'string' ? v : null; } catch { return null; } };
  const drawQuiz = () => {
    if (!qBox || !D.quiz || !D.quiz.length) return;
    const today = day(), kept = readQ(); quiz = quizOf(today, D.quiz, D.Y1);
    done = kept && kept.d === today && quiz.opts.includes(kept.p) ? kept : null;
    qBox.dataset.day = today; qName.textContent = quiz.n; fill(qKind, tpl(say.qk, { k: quiz.k })); fill(qDate, tpl(say.qd, { m: +today.slice(5, 7), d: +today.slice(8) }));
    qOpts.textContent = '';
    for (const y of quiz.opts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cap'; b.dataset.y = y; fill(b, `${y}년`); if (done) { b.disabled = true; if (y === quiz.y) b.classList.add('on'); else if (y === done.p) b.classList.add('off'); } qOpts.append(b); }
    if (!done) { qRes.hidden = true; qActs.hidden = true; fill(qNext, kept && kept.d === day(-1) && kept.s ? tpl(say.qgo, { s: kept.s }) : say.qnew); return; }
    const near = nearest(mine(), quiz.y), rel = !near ? say.qnone : near.d === 0 ? tpl(say.qsame, { who: wa(near.who) }) : tpl(near.d > 0 ? say.qlater : say.qearlier, { who: near.who, d: Math.abs(near.d) });
    const mates = matesOf(D.quiz, quiz), mate = mates.length ? ` ${tpl(say.qmate, { names: wa(mates.join(', ')) })}` : '';      // 뜻밖의 동갑: the names of other kinds on the same ring
    fill(qRes, `${done.p === quiz.y ? say.qright : say.qwrong} ${tpl(say[`b:${quiz.b}`] || say.qans, { y: quiz.y, b: quiz.b })}${mate} ${rel}`); qRes.hidden = false;
    qActs.textContent = '';
    const a1 = document.createElement('a'); a1.className = 'cap'; a1.setAttribute('href', `${root}n/${quiz.id}/`); a1.textContent = say.qname;
    const a2 = fill(document.createElement('a'), tpl(say.openAll, { y: quiz.y })); a2.className = 'cap'; a2.setAttribute('href', `${root}y/${quiz.y}/`);
    qActs.append(a1, a2); qActs.hidden = false;
    fill(qNext, tpl(done.s > 1 ? say.qrun : say.qfirst, { s: done.s }));
  };
  if (qOpts) qOpts.addEventListener('click', (e) => {
    const b = e.target.closest('[data-y]'); if (!b || done || !quiz) return;
    const kept = readQ(), s0 = kept && kept.d === day(-1) ? (kept.s || 0) + 1 : 1;
    store.set('dg-q', JSON.stringify({ d: day(), p: +b.dataset.y, s: s0 })); drawQuiz(); spin = 2000; kick();
  });

  // ---------- 오늘의 뜻밖의 동갑: one ring a day where first-ranked names of different kinds stand together
  const oBox = q('#weo'); let odd = null;
  const drawOdd = () => {
    if (!oBox || !D.odd || !D.odd.length) return; const today = day(); odd = oddOf(today, D.odd); oBox.dataset.day = today;
    const yr = q('#weoy'), nm = q('#weon'), kd = q('#weok'), link = (t) => { const a = document.createElement('a'); a.setAttribute('href', `${root}n/${t[1]}/`); a.textContent = t[0]; return a; };
    yr.textContent = ''; const ya = fill(document.createElement('a'), tpl(say.oring, { y: odd.y })); ya.setAttribute('href', `${root}y/${odd.y}/`); yr.append(ya);
    nm.textContent = ''; nm.append(link(odd.a), ' · ', link(odd.b));
    fill(kd, tpl(say.odd, { ka: odd.a[2], kb: odd.b[2], n: D.mates || D.odd.length }));
  };
  // ---------- where the tree comes from: the link, this device, or the year kept earlier
  const load = (own) => {      // own: only what this device holds, whatever the address says
    const got = own ? [] : fromHash(), to = own ? null : seatFromHash(), raw = store.get('dg-we'), mine0 = parse(raw), kept = raw === '0' ? 0 : +(store.get('dg-year') || 0);
    queue = []; seat = null; unprobe(); unjoin(); let grown = [];
    if (got.length && pack(got) !== pack(mine0)) {
      if (mine0.length && mine0.every((p) => has(got, p))) { people = mine0; mode = ''; grown = got.filter((p) => !has(mine0, p)); }      // this device's tree has come back with more rings on it: they are put on here
      else if (mine0.length && got.every((p) => has(mine0, p)) && !to) { people = mine0; mode = ''; }      // everyone on the received tree already stands on this one
      else { people = got; mode = 'got'; seat = to; }
    }
    else if (mine0.length) { people = mine0; mode = ''; }
    else if (kept >= D.Y0 && kept <= D.Y1) { people = [{ who: say.me, y: kept, w: 1 }]; mode = ''; }
    else { people = []; mode = ''; }
    colour = people.length ? 0 : 1; armOn = people.length ? 1 : 0; armY = people.length ? people[people.length - 1].y : null; render(); paint();
    if (grown.length) {
      note(tpl(say.grown, { names: grown.map((p) => p.who).join(', ') }));
      const step = () => { const p0 = grown.shift(); if (!p0 || mode || has(people, p0) || people.length >= MAX) return; const p = { who: p0.who, y: p0.y, w: still ? 1 : 0 }; people.push(p); join(p); spin = 2400; save(); render(); kick(); if (grown.length) setTimeout(step, still ? 0 : 620); };
      setTimeout(step, still ? 0 : 520);
    }
    if (waiting()) kick();
    return raw === null && !people.length;      // nothing was ever put here: the example may show itself
  };
  el.classList.add('on');
  const fresh = load();
  drawQuiz(); gw = done ? 1 : 0; drawOdd();
  addEventListener('visibilitychange', () => { if (!document.hidden && qBox && qBox.dataset.day !== day()) { drawQuiz(); drawOdd(); if (Object.keys(bds).length) render(); kick(); } });      // a page left open overnight asks the new day's question
  addEventListener('hashchange', () => { if (fromHash().length) { load(); kick(); } });
  addEventListener('resize', paint);
  // a canvas does not wait for a font: the names are written once the page's faces have come (or have failed to)
  const ink = () => { inked = true; paint(); card(); };
  if (document.fonts && document.fonts.load) Promise.all(['900 16px "DG Gothic"', '900 16px "DG Serif"', '900 16px "DG Digits"'].map((f) => document.fonts.load(f, '가1甲'))).then(ink, ink); else ink();
  if (!people.length && !still) { spin = 1800; kick(); }
  // a first visit: the tree stands in its colours for a moment, then the example comes on ring by ring (unless the visitor is already typing)
  if (fresh) setTimeout(() => { if (!people.length && !mode && document.activeElement !== yIn && !yIn.value) example(); }, still ? 0 : 1300);
  el.dgWePaint = paint;
  self.DG_WE = { state: () => ({ people: people.map((p) => ({ who: p.who, y: p.y })), mode, seat: waiting() ? seat : null, lights: fronts.length, band: sAl > 0.01 ? [Math.round(sa), Math.round(sb)] : null, inked, probe: probe ? probe.y : null, hot, arm: armY, odd: odd ? { y: odd.y, a: odd.a[0], b: odd.b[0] } : null, quiz: quiz ? { n: quiz.n, y: quiz.y, opts: quiz.opts, done: done ? done.p : null, days: done ? done.s : 0 } : null }), read: drop, lift, ring: (y) => (lastG && lastG.top[y] != null ? { r: lastG.mid(y), cx: lastV.cx, cy: lastV.cy, W: lastV.W } : null) };      // for the checks
}
const boot = () => { const el = document.getElementById('we'); if (!el || !D) return; if (el.dgWe) { if (el.dgWePaint) el.dgWePaint(); } else mount(el); };      // a page that comes back into view is painted again: its width may have changed while it was away
boot(); addEventListener('dg-page', boot);
