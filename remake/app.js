// 동갑내기: the record of one's own years.
// The centre is the year one was born; each ring outward is one more year of age. The needle starts at 0 and stops at twenty.
// On the ring under the needle stand the things that came out that year and that AI still recommends this week (GenRank.com).
(function () {
  'use strict';
  const D = window.DG_DATA, $ = (s) => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
  const NOW = +D.week.slice(0, 4), FIRST = 1900, SRC = 'https://www.genrank.com/ko-kr';
  const N = D.names.map((r) => ({ n: r[0], y: r[1], k: r[2], cat: D.cats[r[3]][0], key: D.cats[r[3]][1], r: r[4], b: r[5], slug: r[6], nw: r[7] }));
  const LEFT = D.left.map((r) => ({ n: r[0], y: r[1], k: r[2], b: r[4] }));
  const isWork = (x) => x.b !== '출생';
  const WORKS = N.filter(isWork), PEOPLE = N.filter((x) => !isWork(x));
  const byYear = new Map(); for (const x of WORKS) { if (!byYear.has(x.y)) byYear.set(x.y, []); byYear.get(x.y).push(x); }
  const worksOf = (y) => byYear.get(y) || [];
  const between = (list, a, b) => list.reduce((s, x) => s + (x.y >= a && x.y <= b ? 1 : 0), 0);

  // --- 간지 and the five colours (甲乙 blue, 丙丁 red, 戊己 yellow, 庚辛 white, 壬癸 black)
  const STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥', ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const PAL = [{ bg: '#1F3FCB', fg: '#F4F1E8', thin: '#3F5FF0' }, { bg: '#F0431E', fg: '#0D0C0A', thin: '#F0431E' }, { bg: '#FBBE12', fg: '#0D0C0A', thin: '#FBBE12' }, { bg: '#F2EEE4', fg: '#0D0C0A', thin: '#F2EEE4' }, { bg: '#17150F', fg: '#F2EEE4', thin: '#7A7468' }];
  const mod = (n, m) => ((n % m) + m) % m;
  const gz = (y) => { const s = mod(y - 4, 10), b = mod(y - 4, 12); return { han: STEMS[s] + BRANCHES[b], animal: ANIMALS[b], pal: PAL[s >> 1], ink: s >> 1 === 4 }; };

  // --- ages in words: 한 살, 스무 살, 스물한 살
  const TEN = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'], ONE = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
  const count = (n) => (n >= 100 ? '백' + (n > 100 ? count(n - 100) : '') : n === 20 ? '스무' : TEN[Math.floor(n / 10)] + ONE[n % 10]);
  const ageWord = (a) => (a <= 0 ? '태어난 해' : count(a) + ' 살');
  const num = (n) => n.toLocaleString('en-US');
  const batchim = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false; };
  const iga = (w) => (batchim(w) ? '이' : '가'), eun = (w) => (batchim(w) ? '은' : '는'), ui = (w) => w + '의';
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

  // --- what to show first from a year: one of each kind in turn, the best rank of each first
  const ORDER = ['영화', '음악', '방송', '게임', '만화', '책', '채널', '소프트웨어', '회사와 단체'];
  // within a kind, the categories a visitor here is likeliest to have met come first (한국 영화 before 볼리우드), then the rank
  const near = (cat) => (/^(한국|K-)|예능|웹툰|웹소설|발라드|인디 음악|트로트|OST/.test(cat) ? 0 : /할리우드|애니메이션|PC 게임|모바일 게임|콘솔 게임|드라마 시리즈|유튜브|순문학|아동 도서|앱|플랫폼|브라우저|검색 엔진|운영체제|J팝|록 및|팝 아티스트|브랜드|기업 및 회사/.test(cat) ? 1 : 2);
  function pick(y) {
    const groups = new Map(); for (const x of worksOf(y)) { if (!groups.has(x.k)) groups.set(x.k, []); groups.get(x.k).push(x); }
    const keys = [...groups.keys()].sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99); for (const k of keys) groups.get(k).sort((a, b) => near(a.cat) - near(b.cat) || a.r - b.r);
    const out = []; for (let i = 0; out.length < worksOf(y).length; i++) for (const k of keys) { const x = groups.get(k)[i]; if (x) out.push(x); }
    return out;
  }
  const youth = (b) => between(WORKS, b + 15, Math.min(NOW, b + 25));

  // --- state
  const S = { birth: null, who: null, age: 0, max: 0, mode: 'me', from: null, mem: [], all: false, timer: 0, other: null };
  const still = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };

  // --- the record
  const R0 = 80, R1 = 468, BAND = 62, FS = 31, svg = $('#rec');
  const PIVOT = [398, 486];
  const geo = () => { const A = Math.max(1, S.max), s = (R1 - R0 - BAND) / A; return { s, r: (i) => (i < S.age ? R0 + (i + 0.5) * s : i === S.age ? R0 + S.age * s + BAND / 2 : R0 + BAND + (i - 0.5) * s) }; };
  function build() {
    while (svg.lastChild && svg.lastChild.nodeName !== 'title') svg.removeChild(svg.lastChild);
    svg.append(el('circle', { r: 482, class: 'disc' }));
    const sheen = el('g', { class: 'sheen' }); for (const a of [20, 200]) { const t = (d) => [Math.cos(d * Math.PI / 180) * 482, Math.sin(d * Math.PI / 180) * 482].map((v) => v.toFixed(1)).join(' '); sheen.append(el('path', { d: `M0 0L${t(a)}A482 482 0 0 1 ${t(a + 22)}Z` })); } svg.append(sheen);
    const rings = el('g', { id: 'rings' }); svg.append(rings);
    if (S.birth == null) {      // before a year is given: the five colours, sixty rings, nobody's yet
      for (let i = 0; i < 60; i++) rings.append(el('circle', { r: (R0 + (i + 0.5) * (R1 - R0) / 60).toFixed(1), class: 'ring', stroke: gz(1984 + i).pal.thin, 'stroke-width': 2.2, 'stroke-opacity': 0.5 }));
      svg.append(el('circle', { r: R0 - 8, class: 'label', fill: '#F2EEE4' }), el('text', { class: 'ly', y: 12, fill: '#0D0C0A' }, '?'));
    } else {
      for (let i = 0; i <= S.max; i++) rings.append(el('circle', { class: 'ring', 'data-i': i }));
      svg.append(el('circle', { id: 'band', class: 'band' }), el('circle', { id: 'be1', class: 'edge' }), el('circle', { id: 'be2', class: 'edge' }));
      const defs = el('defs'); defs.append(el('path', { id: 'arc' })); svg.append(defs);
      const t = el('text', { class: 'bt', id: 'bt' }); t.append(el('textPath', { href: '#arc', startOffset: '50%', 'text-anchor': 'middle', id: 'btp' })); svg.append(t);
      const g = gz(S.birth); svg.append(el('circle', { r: R0 - 8, class: 'label', fill: g.pal.bg, stroke: g.ink ? '#F2EEE4' : 'none' }), el('text', { class: 'ly', y: 4, fill: g.pal.fg }, String(S.birth)), el('text', { class: 'lh', y: 36, fill: g.pal.fg }, g.han));
      svg.append(el('line', { id: 'arm', class: 'arm' }), el('circle', { id: 'head', class: 'head', r: 13 }), el('circle', { cx: PIVOT[0], cy: PIVOT[1], r: 20, class: 'pivot' }));
    }
  }
  function draw() {
    if (S.birth == null) return;
    const G = geo(), rings = svg.querySelectorAll('#rings .ring');
    rings.forEach((c, i) => { const g = gz(S.birth + i), young = i >= 15 && i <= 25; c.setAttribute('r', G.r(i).toFixed(1)); c.setAttribute('stroke', g.pal.thin); c.setAttribute('stroke-width', Math.max(1.2, Math.min(9, G.s * 0.5)).toFixed(1)); c.setAttribute('stroke-opacity', i === S.age ? 0 : young ? 0.72 : 0.3); });
    const g = gz(S.birth + S.age), r = G.r(S.age), band = $('#band');
    band.setAttribute('r', r.toFixed(1)); band.setAttribute('stroke', g.pal.bg); band.setAttribute('stroke-width', BAND);
    for (const [id, d] of [['#be1', -BAND / 2], ['#be2', BAND / 2]]) { const e = $(id); e.setAttribute('r', (r + d).toFixed(1)); e.setAttribute('stroke-opacity', g.ink ? 0.85 : 0); }
    const ar = r - 11; $('#arc').setAttribute('d', `M0 ${ar}A${ar} ${ar} 0 1 1 0 ${-ar}A${ar} ${ar} 0 1 1 0 ${ar}`);      // from the bottom, round by the left, over the top: the middle of the path is the top
    const first = S.mem[0] && S.age === Math.min(20, S.max) ? S.mem.join(' · ') : (pick(S.birth + S.age)[0] || {}).n || '';
    const room = Math.floor(2 * Math.PI * ar * 0.72 / FS), lead = `${ageWord(S.age)} · ${S.birth + S.age} ${g.han}`, label = first && (lead + ' · ' + first).length <= room ? lead + ' · ' + first : first && lead.length + 6 <= room ? lead + ' · ' + first.slice(0, room - lead.length - 4) + '…' : lead.length <= room ? lead : `${S.birth + S.age} ${g.han}`;
    $('#btp').textContent = label; $('#bt').setAttribute('fill', g.pal.fg);
    const th = 38 * Math.PI / 180, x = Math.cos(th) * r, y = Math.sin(th) * r, arm = $('#arm'), head = $('#head');
    arm.setAttribute('x1', PIVOT[0]); arm.setAttribute('y1', PIVOT[1]); arm.setAttribute('x2', x.toFixed(1)); arm.setAttribute('y2', y.toFixed(1)); head.setAttribute('cx', x.toFixed(1)); head.setAttribute('cy', y.toFixed(1));
  }

  // --- the words under the record
  const whoIs = () => (S.mode === 'me' ? '' : S.who || '');
  function say() {
    const y = S.birth + S.age, list = pick(y), n = list.length, who = whoIs(), g = gz(y), stop = Math.min(20, S.max);
    const head = S.age === 0 ? `${who ? ui(who) + ' ' : ''}태어난 ${y}년` : y === NOW ? `올해, ${who ? who + eun(who) + ' ' : ''}${ageWord(S.age)}` : `${who ? who + iga(who) + ' ' : ''}${ageWord(S.age)}이던 ${y}년`;
    $('#h').textContent = S.mode === 'ask' && S.age === stop ? `${ageWord(S.age)}이던 ${y}년, 뭐가 기억나세요?` : S.mode === 're' && S.age === stop ? `${ui(who)} ${ageWord(S.age)}, ${y}년` : head;
    const eb = $('#eb'); eb.hidden = false; eb.textContent = `${y}년 ${g.han} · ${g.animal}띠 해`;
    const line = n ? `AI가 지금도 추천하는 그해의 이름은 ${num(n)}개${n <= 9 && S.mode !== 'me' ? '뿐이에요' : '예요'}.` : 'AI가 지금 추천하는 이름 가운데 그해에 나온 것은 없어요.';
    $('#s').textContent = S.mode === 'ask' && S.age === stop ? `보낸 사람이 ${ui(who)} ${ageWord(stop)}을 물었어요. ${line}` : S.mode === 're' && S.age === stop && S.mem.length ? `${who}${iga(who)} 적어 보낸 것이 판 위에 올라갔어요. ${line}` : line;
    const ol = $('#nm'); ol.textContent = ''; const show = S.all ? list : list.slice(0, 6);
    for (const x of show) {
      const li = document.createElement('li'), k = document.createElement('span'), a = document.createElement('a'), m = document.createElement('span');
      k.className = 'k'; k.textContent = kindWord(x.k); a.textContent = x.n; a.href = x.slug ? `${SRC}/e/${encodeURIComponent(x.slug)}` : `${SRC}/c/${x.key}`; a.target = '_blank'; a.rel = 'noopener';
      m.className = 'm'; m.textContent = `${y}년 ${x.b} · AI 추천 ${x.cat} ${x.r}위${x.nw ? ' · 이번 주 새로 듦' : ''}`; li.append(k, a, m); ol.append(li);
    }
    if (S.age === 0) { const p = PEOPLE.filter((x) => x.y === S.birth).sort((a, b) => a.r - b.r); if (p.length) { const li = document.createElement('li'); li.className = 'peer'; li.textContent = `같은 해에 태어난 사람 ${p.length}명: ${p.slice(0, 4).map((x) => x.n).join(', ')}${p.length > 4 ? ' 외' : ''}`; ol.append(li); } }
    const more = $('#more'); more.hidden = S.all || n <= 6; more.textContent = `나머지 ${num(n - 6)}개 보기`;
    const mem = $('#mem'); mem.hidden = !(S.mem.length && S.age === stop); if (!mem.hidden) { mem.textContent = ''; const b = document.createElement('b'); b.textContent = `${who}${iga(who)} 기억하는 ${S.birth + stop}년`; mem.append(b); for (const t of S.mem) { const p = document.createElement('p'); p.textContent = t; mem.append(p); } }
    const lo = S.birth + 15, hi = Math.min(NOW, S.birth + 25), nw = WORKS.filter((x) => x.nw && x.y >= lo && x.y <= hi).length, lf = LEFT.filter((x) => x.b !== '출생' && x.y >= lo && x.y <= hi).length;
    $('#yo').textContent = S.max >= 15 ? `${who ? ui(who) : '내'} 스무 살 무렵(열다섯에서 스물다섯, ${lo}년부터 ${hi}년)에 나온 것 가운데 AI가 지금도 추천하는 이름은 ${num(youth(S.birth))}개예요. 이번 주에 ${num(nw)}개가 새로 들고 ${num(lf)}개가 빠졌어요.` : '';
    const sl = $('#sl'); sl.max = S.max; sl.value = S.age; sl.setAttribute('aria-valuetext', `${ageWord(S.age)}, ${y}년`);
    for (const b of document.querySelectorAll('#jump button')) b.setAttribute('aria-pressed', String(+b.dataset.a === S.age));
  }
  function to(age, quiet) { S.age = Math.max(0, Math.min(S.max, Math.round(age))); if (!quiet) { stop(); S.all = false; } draw(); say(); }
  function stop() { if (S.timer) { cancelAnimationFrame(S.timer); clearTimeout(S.timer); S.timer = 0; } document.body.classList.remove('playing'); }
  function play(target) {      // the needle runs from the birth year out to twenty, about a quarter of a second a year
    stop(); if (still() || !window.requestAnimationFrame) return to(target, true);
    const t0 = performance.now(), dur = 900 + 190 * target; document.body.classList.add('playing'); to(0, true);
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), a = Math.round(target * (1 - Math.pow(1 - p, 2.2))); if (a !== S.age) to(a, true); if (p < 1) S.timer = requestAnimationFrame(step); else { S.timer = 0; document.body.classList.remove('playing'); to(target, true); } };
    S.timer = requestAnimationFrame(step);
  }
  function jumps() {
    const box = $('#jump'); box.textContent = '';
    for (const [a, t] of [[0, '태어난 해'], [10, '열 살'], [20, '스무 살'], [30, '서른 살'], [40, '마흔 살'], [60, '예순 살'], [S.max, '올해']]) { if (a > S.max || (a === S.max && t !== '올해' && a !== 0)) continue; const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.a = a; b.textContent = t; box.append(b); }
  }

  // --- opening a record: mine, somebody's I ask about, one that came back
  function open(birth, opt) {
    Object.assign(S, { birth, max: NOW - birth, mode: 'me', who: null, from: null, mem: [], all: false }, opt || {});
    document.body.dataset.mode = S.mode; document.body.classList.add('on'); build(); jumps();
    $('#now').hidden = false; $('#f').hidden = true; $('#again').hidden = false; $('#again').textContent = S.mode === 'me' ? '다른 해 넣기' : '내 판 틀기'; $('#ask').hidden = S.mode !== 'me'; $('#wr').hidden = S.mode !== 'ask'; $('#sheet').hidden = true;
    if (S.mode === 'me') { $('#y').value = birth; try { localStorage.setItem('dg-rec', String(birth)); } catch (e) { /* private mode: nothing is kept */ } }
    play(Math.min(20, S.max));
  }
  const valid = (v) => /^\d{4}$/.test(v) && +v >= FIRST && +v <= NOW;
  const complain = (box, v) => { box.hidden = !v || valid(v) || v.length < 4; box.textContent = box.hidden ? '' : `${FIRST}년부터 ${NOW}년까지 넣을 수 있어요.`; return !box.hidden; };

  // --- somebody else's twenty, next to mine
  const WHO = ['엄마', '아빠', '짝', '친구', '아이'];
  function other(who, y) {
    S.other = { who, y }; const at = y + 20, list = pick(at), mine = youth(S.birth), theirs = youth(y), box = $('#vs'); box.hidden = false; box.textContent = '';
    const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; box.append(e); return e; };
    add('h3', '', at > NOW ? `${who}${eun(who)} ${at}년에 스무 살이 돼요` : `${who}${iga(who)} 스무 살이던 ${at}년`);
    add('p', 'sub', list.length ? `AI가 지금도 추천하는 그해의 이름은 ${num(list.length)}개${list.length <= 9 ? '뿐이에요' : '예요'}.` : 'AI가 지금 추천하는 이름 가운데 그해에 나온 것은 없어요.');
    const ol = add('ol', 'names'); for (const x of list.slice(0, 6)) { const li = document.createElement('li'), k = document.createElement('span'), a = document.createElement('a'), m = document.createElement('span'); k.className = 'k'; k.textContent = kindWord(x.k); a.textContent = x.n; a.href = x.slug ? `${SRC}/e/${encodeURIComponent(x.slug)}` : `${SRC}/c/${x.key}`; a.target = '_blank'; a.rel = 'noopener'; m.className = 'm'; m.textContent = `AI 추천 ${x.cat} ${x.r}위`; li.append(k, a, m); ol.append(li); }
    const pair = add('div', 'pair'), cell = (label, n) => { const d = document.createElement('p'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = num(n); s.textContent = label; d.append(b, s); pair.append(d); };
    cell(`${ui(who)} 스무 살 무렵`, theirs); cell('내 스무 살 무렵', mine);
    const ratio = theirs && mine ? Math.max(mine, theirs) / Math.min(mine, theirs) : 0;
    add('p', 'gap', ratio >= 1.5 ? `열다섯에서 스물다섯 사이에 나온 것 가운데 AI가 지금도 추천하는 이름이에요. ${mine > theirs ? '내 쪽이' : ui(who) + ' 쪽이'} ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}배 많아요. ${mine > theirs ? `AI가 덜 아는 ${ui(who)} 스무 살은 ${who}${iga(who)} 알아요.` : ''}` : '열다섯에서 스물다섯 사이에 나온 것 가운데 AI가 지금도 추천하는 이름이에요.');
    const send = add('button', 'big', `${who}에게 스무 살 묻기`); send.type = 'button'; send.id = 'send';
    const peek = add('button', 'line', '받는 화면 미리 보기'); peek.type = 'button'; peek.id = 'peek';
  }
  const kindWord = (k) => (k === '회사와 단체' ? '회사·단체' : k);
  const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const linkOf = (o) => location.href.split('#')[0] + '#' + Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  function sheet(text, url, go) {
    const box = $('#sheet'); box.hidden = false; box.textContent = ''; const p = document.createElement('p'); p.textContent = text; box.append(p);
    if (go) { const b = document.createElement('button'); b.type = 'button'; b.className = 'line'; b.textContent = go[0]; b.addEventListener('click', () => { box.hidden = true; nav(go[1]); }); box.append(b); }
    else if (url) { const i = document.createElement('input'); i.readOnly = true; i.value = url; i.setAttribute('aria-label', '보낼 주소'); box.append(i); i.addEventListener('focus', () => i.select()); } box.scrollIntoView && box.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  }
  async function send(text, url, see) {
    if (FRAMED) return sheet('미리보기 안에서는 주소가 밖으로 나가지 않아요. 공개 사이트에서는 이 버튼이 대화방으로 주소를 보내요.', url, [see, url.split('#')[1]]);
    if (navigator.share) { try { await navigator.share({ text, url }); return sheet('보냈어요. 같은 주소를 아래에 적어 둘게요.', url); } catch (e) { /* closed without sending: show the address instead */ } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); sheet('주소를 복사했어요. 대화방에 붙여 넣으세요.', url); } catch (e) { sheet('아래 주소를 길게 눌러 복사해 보내세요.', url); }
  }

  // --- what the address says
  let last = null;      // what was opened last, written the way an address writes it
  function route(str) {
    if (str == null) str = location.hash.slice(1); last = str;
    const q = new URLSearchParams(str), ask = q.get('ask'), re = q.get('re'), y = q.get('y'), who = clean(q.get('who'), 6) || '엄마', from = valid(q.get('from') || '') ? +q.get('from') : null;
    if (valid(ask || '')) return open(+ask, { mode: 'ask', who, from });
    if (valid(re || '')) return open(+re, { mode: 're', who, from, mem: (q.get('m') || '').split('|').map((t) => clean(t, 24)).filter(Boolean).slice(0, 3) });
    if (valid(y || '')) return open(+y);
    let kept = null; try { kept = localStorage.getItem('dg-rec'); } catch (e) { kept = null; }
    if (valid(kept || '')) return open(+kept);
    stop(); S.birth = null; S.mode = 'me'; delete document.body.dataset.mode; document.body.classList.remove('on'); build();      // nobody's record yet: the question, the field, sixty rings in five colours
    $('#now').hidden = true; $('#ask').hidden = true; $('#wr').hidden = true; $('#f').hidden = false; $('#again').hidden = true; $('#eb').hidden = true; $('#h').textContent = H0; $('#s').textContent = S0;
  }

  // --- wiring
  const H0 = $('#h').textContent, S0 = $('#s').textContent;
  { const [wy, wm, wd] = D.week.split('-').map(Number), yr = document.createElement('span'); yr.className = 'yr'; yr.textContent = `${wy}년 `; $('#wk').textContent = ''; $('#wk').append(yr, `${wm}월 ${wd}일 주`); }      // read from the date's own digits, so it says the same day in every time zone
  $('#y').addEventListener('input', (e) => { const v = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); if (!complain($('#ye'), v) && valid(v)) { e.target.blur(); nav('y=' + v); } });
  $('#f').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#y').value; if (valid(v)) nav('y=' + v); else { const b = $('#ye'); b.hidden = false; b.textContent = v ? `${FIRST}년부터 ${NOW}년까지 넣을 수 있어요.` : '태어난 해 네 자리를 넣어 주세요.'; } });
  $('#sl').addEventListener('input', (e) => to(+e.target.value));
  $('#dn').addEventListener('click', () => to(S.age - 1)); $('#up').addEventListener('click', () => to(S.age + 1));
  $('#jump').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) to(+b.dataset.a); });
  $('#more').addEventListener('click', () => { S.all = true; say(); });
  $('#again').addEventListener('click', () => { try { localStorage.removeItem('dg-rec'); } catch (e) { /* nothing was kept */ } $('#y').value = ''; nav(''); $('#y').focus(); });
  svg.addEventListener('pointerdown', (e) => { if (S.birth == null) return $('#y').focus(); const m = svg.getScreenCTM && svg.getScreenCTM(); if (!m) return; const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, r = Math.hypot(x, y), G = geo(); let best = 0, d = 1e9; for (let i = 0; i <= S.max; i++) { const k = Math.abs(G.r(i) - r); if (k < d) { d = k; best = i; } } if (r <= R1 + 20) to(best); });
  const whoBox = $('#who'); let whoNow = WHO[0];
  for (const w of WHO) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = w; b.setAttribute('aria-pressed', String(w === whoNow)); whoBox.append(b); }
  const GUESS = { 엄마: -28, 아빠: -30, 짝: 2, 친구: 0, 아이: 30 };
  const setWho = (w) => { whoNow = w; for (const b of whoBox.children) b.setAttribute('aria-pressed', String(b.textContent === w)); $('#al').textContent = `${ui(w)} 태어난 해`; $('#ay').placeholder = String(Math.max(FIRST, Math.min(NOW, (S.birth || 1984) + GUESS[w]))); };
  whoBox.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setWho(b.textContent); const v = $('#ay').value; if (valid(v)) other(whoNow, +v); } });
  $('#ay').addEventListener('input', (e) => { const v = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); if (!complain($('#ae'), v) && valid(v)) { e.target.blur(); other(whoNow, +v); } });
  $('#af').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#ay').value; if (valid(v)) other(whoNow, +v); });
  $('#vs').addEventListener('click', (e) => { if (!S.other) return; const o = S.other, url = linkOf({ ask: o.y, who: o.who, from: S.birth }); if (e.target.id === 'send') send(`${o.who}, 스무 살이던 ${o.y + 20}년에 뭐가 좋았어요? AI는 그해를 잘 몰라서 ${o.who}한테 물어봐요.`, url, `${o.who}${iga(o.who)} 받는 화면 보기`); if (e.target.id === 'peek') nav(url.split('#')[1]); });
  const memos = [...document.querySelectorAll('.memo')];
  for (const m of memos) m.addEventListener('input', () => { S.mem = memos.map((x) => clean(x.value, 24)).filter(Boolean); draw(); say(); });
  $('#wf').addEventListener('submit', (e) => { e.preventDefault(); const who = S.who, url = linkOf({ re: S.birth, who, from: S.from, m: S.mem.join('|') }); if (!S.mem.length) return sheet('한 가지만 적어도 돼요. 적은 말이 판 위에 올라가요.'); send(`스무 살이던 ${S.birth + Math.min(20, S.max)}년에 좋아한 것을 적었어.`, url, '보낸 사람이 받는 화면 보기'); });
  // moving inside the page does not wait for the address: it opens the record at once, then writes the address where the browser lets it
  function nav(str) { route(str); try { if (location.hash.slice(1) !== str) location.hash = str; } catch (e) { /* a frame that keeps its address: the page still moved */ } if (window.scrollTo) window.scrollTo(0, 0); }
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== last) { route(h); if (window.scrollTo) window.scrollTo(0, 0); } });

  // --- two things only this record shows, counted from this week's data
  (function facts() {
    const ul = $('#fl'), li = (t) => { const e = document.createElement('li'); e.textContent = t; ul.append(e); };
    const kf = N.filter((x) => x.cat === '한국 영화').sort((a, b) => a.y - b.y);
    if (kf.length > 3) { const second = kf[1].y, early = kf.filter((x) => x.y < second); li(`AI가 지금 추천하는 한국 영화 ${kf.length}편 가운데 ${second}년보다 앞선 영화는 ${early.length}편이에요(${early.map((x) => `${x.n}, ${x.y}년`).join(' · ')}). ${second - 20}년보다 먼저 태어난 사람이 스무 살 무렵 본 한국 영화는 거의 남아 있지 않아요.`); }
    let best = [0, 0]; for (let b = 1930; b <= NOW - 25; b++) { const c = youth(b); if (c > best[1]) best = [b, c]; }
    li(`스무 살 무렵이 가장 많이 남은 사람은 ${best[0]}년생이에요. 열다섯에서 스물다섯 사이에 나온 이름 ${num(best[1])}개를 AI가 지금도 추천해요. 1960년생은 ${num(youth(1960))}개예요.`);
    li(`이번 주 순위에 새로 든 이름은 ${num(N.filter((x) => x.nw).length)}개, 빠진 이름은 ${num(LEFT.length)}개예요. 판은 일요일마다 새 주의 순위로 바뀌어요.`);
  })();

  setWho(whoNow);
  // where the page is shown inside a viewer that reloads it on a new version, what was open comes back (window.claude.hot); elsewhere it just starts
  const hot = window.claude && window.claude.hot, start = (d) => { if (d && d.route) { route(d.route); if (S.birth != null && d.age != null) { stop(); to(d.age, true); } } else route(); };
  if (hot && hot.snapshot) hot.snapshot(() => ({ route: last || '', age: S.age }));
  if (hot && hot.ready) hot.ready(start); else start({});
  window.DG_REC = { state: () => ({ birth: S.birth, age: S.age, max: S.max, mode: S.mode, who: S.who, mem: S.mem.slice(), other: S.other }), to, open, pick, youth };
})();
