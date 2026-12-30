// 동갑내기: the page.
//
// A visitor gives the year they were born. The record then holds one ring for each year they have lived,
// and the needle runs from the centre out to twenty. On the ring under the needle stand the things that
// came out that year and that AI still recommends this week (names and ranks: GenRank.com).
//
// What is in this file, in order:
//   1. this week's data: fetched, with words for "still coming", "slow" and "did not come"
//   2. choosing what to show from one year
//   3. the record and the words under it
//   4. somebody else's twenty, asking them, and what they write back
//   5. what this device keeps (my year, records I was sent, the last day I came)
//   6. addresses: which record an address opens
(function () {
  'use strict';

  const R = window.DG_RECORD;
  const $ = (selector) => document.querySelector(selector);
  const FIRST_YEAR = 1900;

  // Every page of the site says where the site's own files are (data.json, the other pages) and what it is:
  // the first screen, the page of one birth year (y/1984/), or the page a person is asked on (ask/1960/).
  const BASE = new URL(document.body.dataset.base || './', document.baseURI.split('#')[0]).href;
  const PAGE = { view: document.body.dataset.view || '', year: +document.body.dataset.year || null };
  // Inside a frame (a preview) this page's address is not one anybody else can open.
  const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  // ------------------------------------------------------------------ small helpers for Korean
  const num = (n) => n.toLocaleString('en-US');
  const hasFinalConsonant = (word) => {
    const c = word.charCodeAt(word.length - 1);
    return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false;
  };
  const iga = (word) => (hasFinalConsonant(word) ? '이' : '가');
  const eun = (word) => (hasFinalConsonant(word) ? '은' : '는');
  const ui = (word) => word + '의';
  const clean = (text, length) => String(text || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, length);
  const make = (tag, className, text) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  };
  const still = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------ 1. this week's data
  let NOW = new Date().getFullYear();      // the last ring of every record
  let WEEK = '';
  let NAMES = [];        // everything AI recommends this week that has a year
  let WORKS = [];        // of those, the things that came out (films, songs, games, apps ...)
  let PEOPLE = [];       // and the people, by the year they were born
  let LEFT = [];         // what was in last week's ranking and is not in this week's
  const worksByYear = new Map();
  let ready = false;

  const stateBox = $('#st');
  function showState(kind) {
    document.body.dataset.state = kind;
    stateBox.textContent = '';
    stateBox.hidden = kind === 'ready' || kind === 'quiet';
    if (kind === 'loading') stateBox.textContent = '이번 주 순위를 받아 오는 중이에요.';
    if (kind === 'slow') stateBox.textContent = '평소보다 오래 걸려요. 조금만 기다려 주세요.';
    if (kind === 'error') {
      stateBox.append('이번 주 순위를 받아 오지 못했어요. 연결을 확인하고 다시 받아 보세요. ');
      const again = make('button', 'line', '다시 받기');
      again.type = 'button';
      again.id = 'retry';
      again.addEventListener('click', load);
      stateBox.append(again);
    }
  }

  function load() {
    showState('quiet');
    const soon = setTimeout(() => showState('loading'), 500);       // no flash of a message when the data is quick
    const slow = setTimeout(() => showState('slow'), 4000);
    const control = window.AbortController ? new AbortController() : null;
    const giveUp = setTimeout(() => control && control.abort(), 20000);
    const done = () => { clearTimeout(soon); clearTimeout(slow); clearTimeout(giveUp); };
    return fetch(BASE + 'data.json', control ? { signal: control.signal } : undefined)
      .then((response) => { if (!response.ok) throw new Error('data.json: ' + response.status); return response.json(); })
      .then((json) => { done(); read(json); showState('ready'); begin(); })
      .catch(() => { done(); showState('error'); });
  }

  // One row a name: [name, year, kind, category, rank this week, how it began (개봉, 발매, 출생 ...),
  //                  GenRank slug, new this week (1/0), rank last week (0: not known), Wikidata id]
  function read(json) {
    WEEK = json.week;
    const weekYear = +WEEK.slice(0, 4);
    NOW = Math.max(weekYear, Math.min(weekYear + 1, new Date().getFullYear()));
    NAMES = json.names.map((row) => ({
      n: row[0], y: row[1], k: row[2], cat: json.cats[row[3]][0], key: json.cats[row[3]][1],
      r: row[4], b: row[5], slug: row[6], isNew: !!row[7], last: row[8] || 0, qid: row[9] || '',
    }));
    WORKS = NAMES.filter((x) => x.b !== '출생');
    PEOPLE = NAMES.filter((x) => x.b === '출생');
    LEFT = json.left.map((row) => ({ n: row[0], y: row[1], k: row[2], b: row[4] }));
    worksByYear.clear();
    for (const x of WORKS) {
      if (!worksByYear.has(x.y)) worksByYear.set(x.y, []);
      worksByYear.get(x.y).push(x);
    }
    ready = true;
    const [, month, day] = WEEK.split('-').map(Number);      // from the date's own digits: the same day in every time zone
    const year = make('span', 'yr', `${weekYear}년 `);
    $('#wk').textContent = '';
    $('#wk').append(year, `${month}월 ${day}일 주`);
  }

  // ------------------------------------------------------------------ 2. what to show from one year
  const worksOf = (year) => worksByYear.get(year) || [];
  const countBetween = (list, from, to) => list.reduce((sum, x) => sum + (x.y >= from && x.y <= to ? 1 : 0), 0);
  /** How much of the years around twenty (fifteen to twenty-five) AI still recommends. */
  const youth = (birth) => countBetween(WORKS, birth + 15, Math.min(NOW, birth + 25));

  /** The names of a year in the order they are shown (one of each kind in turn: record.js). */
  const pick = (year) => R.order(worksOf(year));
  /** One name as a row; its links to GenRank and Wikidata are written by record.js. */
  function row(x, lead) {
    const li = make('li');
    li.innerHTML = R.rowInner(x, lead);
    return li;
  }

  // ------------------------------------------------------------------ 3. the record and the words under it
  // birth: whose record. age: where the needle is. max: how many years it holds.
  // mode: 'me' (my record), 'ask' (a person was asked about their twenty), 're' (their record, with what they wrote).
  const S = { birth: null, age: 0, max: 0, mode: 'me', who: null, from: null, mem: [], all: false, daily: false, timer: 0, other: null };
  const art = $('#art');
  const stopAge = () => Math.min(20, S.max);

  function draw() {
    const memo = S.mem.length && S.age === stopAge() ? S.mem.join(' · ') : '';
    const first = ready && S.birth != null ? (pick(S.birth + S.age)[0] || {}).n || '' : '';
    art.innerHTML = R.inner({ birth: S.birth, age: S.age, max: S.max, extra: memo || first });
  }

  function say() {
    const year = S.birth + S.age;
    const list = pick(year);
    const who = S.mode === 'me' ? '' : S.who || '';
    const g = R.gz(year);
    const atStop = S.age === stopAge();
    const ageW = R.ageWord(S.age);

    let headline;
    if (S.mode === 'ask' && atStop) headline = year === NOW ? `${ageW}인 올해, 뭐가 좋아요?` : `${ageW}이던 ${year}년, 뭐가 기억나세요?`;
    else if (S.mode === 're' && atStop) headline = `${ui(who)} ${ageW}, ${year}년`;
    else if (S.age === 0) headline = `${who ? ui(who) + ' ' : ''}태어난 ${year}년`;
    else if (year === NOW) headline = `올해, ${who ? who + eun(who) + ' ' : ''}${ageW}`;
    else headline = `${who ? who + iga(who) + ' ' : ''}${ageW}이던 ${year}년`;
    $('#h').textContent = headline;

    const eyebrow = $('#eb');
    eyebrow.hidden = false;
    eyebrow.textContent = `${S.daily && S.age === S.dailyAge ? '오늘 틀어 드리는 해 · ' : ''}${year}년 ${g.han} · ${g.animal}띠 해`;

    const few = list.length <= 9 && S.mode !== 'me';
    const line = list.length
      ? `AI가 지금도 추천하는 그해의 이름은 ${num(list.length)}개${few ? '뿐이에요' : '예요'}.`
      : 'AI가 지금 추천하는 이름 가운데 그해에 나온 것은 없어요.';
    if (S.mode === 'ask' && atStop) $('#s').textContent = `보낸 사람이 ${ui(who)} ${R.ageWord(stopAge())}을 물었어요. ${line}`;
    else if (S.mode === 're' && atStop && S.mem.length) $('#s').textContent = `${who}${iga(who)} 적어 보낸 것이 판 위에 올라갔어요. ${line}`;
    else $('#s').textContent = line;

    // the names of that year
    const ol = $('#nm');
    ol.textContent = '';
    for (const x of S.all ? list : list.slice(0, 6)) ol.append(row(x));
    if (S.age === 0) {
      const peers = PEOPLE.filter((x) => x.y === S.birth).sort((a, b) => a.r - b.r);
      if (peers.length) ol.append(make('li', 'peer', `같은 해에 태어난 사람 ${peers.length}명: ${peers.slice(0, 4).map((x) => x.n).join(', ')}${peers.length > 4 ? ' 외' : ''}`));
    }
    const more = $('#more');
    more.hidden = S.all || list.length <= 6;
    more.textContent = `나머지 ${num(list.length - 6)}개 보기`;

    // a year with nothing on it: the way to the nearest year that has names
    const near = $('#near');
    near.hidden = list.length > 0;
    if (!list.length) {
      let best = null;
      for (let a = 0; a <= S.max; a++) if (worksOf(S.birth + a).length && (best == null || Math.abs(a - S.age) < Math.abs(best - S.age))) best = a;
      near.hidden = best == null;
      if (best != null) { near.dataset.a = best; near.textContent = `이름이 있는 가장 가까운 해로: ${R.ageWord(best)}, ${S.birth + best}년`; }
    }

    // what the person wrote about that year
    const memoBox = $('#mem');
    memoBox.hidden = !(S.mem.length && atStop);
    if (!memoBox.hidden) {
      memoBox.textContent = '';
      memoBox.append(make('b', '', `${who}${iga(who)} 기억하는 ${S.birth + stopAge()}년`));
      for (const text of S.mem) memoBox.append(make('p', '', text));
    }

    // the years around twenty, and what this week changed on this record
    const from = S.birth + 15;
    const to = Math.min(NOW, S.birth + 25);
    $('#yo').textContent = S.max >= 15
      ? `${who ? ui(who) : '내'} 스무 살 무렵(열다섯에서 스물다섯, ${from}년부터 ${to}년)에 나온 것 가운데 AI가 지금도 추천하는 이름은 ${num(youth(S.birth))}개예요.`
      : '';
    const fresh = WORKS.filter((x) => x.isNew && x.y >= S.birth);
    const gone = LEFT.filter((x) => x.b !== '출생' && x.y >= S.birth);
    const weekButton = $('#wkb');
    weekButton.hidden = !fresh.length;
    weekButton.textContent = `이번 주 이 판에 새로 선 이름 ${num(fresh.length)}개 보기`;
    $('#wkn').textContent = `이번 주 순위가 바뀌면서 이 판에 ${num(fresh.length)}개가 새로 서고 ${num(gone.length)}개가 내려갔어요.`;

    const slider = $('#sl');
    slider.max = S.max;
    slider.value = S.age;
    slider.setAttribute('aria-valuetext', `${ageW}, ${year}년`);
    for (const b of document.querySelectorAll('#jump button')) b.setAttribute('aria-pressed', String(+b.dataset.a === S.age));
  }

  /** The names that entered the ranking this week, on the rings of this record, the nearest to twenty first. */
  function showWeek() {
    const ol = $('#wkl');
    ol.hidden = !ol.hidden;
    $('#wkb').setAttribute('aria-expanded', String(!ol.hidden));
    if (ol.hidden) return;
    ol.textContent = '';
    const fresh = WORKS.filter((x) => x.isNew && x.y >= S.birth).sort((a, b) => Math.abs(a.y - S.birth - 20) - Math.abs(b.y - S.birth - 20) || a.r - b.r);
    for (const x of fresh.slice(0, 12)) ol.append(row(x, R.ageWord(x.y - S.birth)));
    if (fresh.length > 12) ol.append(make('li', 'peer', `외 ${num(fresh.length - 12)}개. 판을 짚어 그 해로 가면 볼 수 있어요.`));
  }

  function stop() {
    if (S.timer) { cancelAnimationFrame(S.timer); S.timer = 0; }
    document.body.classList.remove('playing');
  }
  /** Put the needle on an age. `quiet` is for the needle's own run: it does not stop itself. */
  function to(age, quiet) {
    S.age = Math.max(0, Math.min(S.max, Math.round(age)));
    if (!quiet) { stop(); S.all = false; $('#wkl').hidden = true; }
    draw();
    say();
  }
  /** The needle runs from the birth year out to the target, about a fifth of a second a year. */
  function play(target) {
    stop();
    if (still() || !window.requestAnimationFrame) return to(target, true);
    const started = performance.now();
    const duration = 900 + 190 * target;
    document.body.classList.add('playing');
    to(0, true);
    const step = (time) => {
      const p = Math.min(1, (time - started) / duration);
      const age = Math.round(target * (1 - Math.pow(1 - p, 2.2)));
      if (age !== S.age) to(age, true);
      if (p < 1) { S.timer = requestAnimationFrame(step); return; }
      S.timer = 0;
      document.body.classList.remove('playing');
      to(target, true);
    };
    S.timer = requestAnimationFrame(step);
  }

  /** A different year of one's life every day: the day picks one of the ages that have names on them. */
  function ageOfTheDay(birth, max) {
    const d = new Date();
    const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    const ages = [];
    for (let a = 0; a <= max; a++) if (a !== 20 && worksOf(birth + a).length) ages.push(a);
    return ages.length ? ages[(day * 7 + birth) % ages.length] : Math.min(20, max);
  }

  function jumps() {
    const box = $('#jump');
    box.textContent = '';
    const chips = [[S.dailyAge, '오늘의 테'], [0, '태어난 해'], [10, '열 살'], [20, '스무 살'], [30, '서른 살'], [40, '마흔 살'], [60, '예순 살'], [S.max, '올해']];
    const seen = new Set();
    for (const [age, text] of chips) {
      if (age > S.max || (age === S.max && text !== '올해' && text !== '오늘의 테' && age !== 0)) continue;
      if (text !== '오늘의 테' && seen.has(age)) continue;
      seen.add(age);
      const b = make('button', text === '오늘의 테' ? 'chip day' : 'chip', text);
      b.type = 'button';
      b.dataset.a = age;
      box.append(b);
    }
  }

  /** Open a record: mine, somebody's who is asked about it, or one that came back with words on it. */
  function open(birth, options) {
    Object.assign(S, { birth, max: NOW - birth, mode: 'me', who: null, from: null, mem: [], all: false, daily: false }, options || {});
    S.dailyAge = ageOfTheDay(birth, S.max);
    document.body.dataset.mode = S.mode;
    document.body.classList.add('on');
    jumps();
    $('#now').hidden = false;
    $('#f').hidden = true;
    $('#again').hidden = false;
    $('#again').textContent = S.mode === 'me' ? '다른 해 넣기' : '내 판 틀기';
    $('#ask').hidden = S.mode !== 'me';
    $('#wr').hidden = S.mode !== 'ask';
    $('#sheet').hidden = true;
    $('#wkl').hidden = true;
    if (S.mode === 'me') $('#y').value = birth;
    if (S.mode === 're') keepRecord({ who: S.who, y: birth, m: S.mem });
    showKept();
    play(S.daily ? S.dailyAge : stopAge());
  }

  /** Nobody's record yet: the question, the field, sixty rings in five colours. */
  function empty() {
    stop();
    Object.assign(S, { birth: null, mode: 'me', mem: [] });
    delete document.body.dataset.mode;
    document.body.classList.remove('on');
    draw();
    $('#now').hidden = true; $('#ask').hidden = true; $('#wr').hidden = true; $('#again').hidden = true; $('#eb').hidden = true;
    $('#f').hidden = false;
    $('#h').textContent = QUESTION;
    $('#s').textContent = INVITATION;
  }

  const validYear = (v) => /^\d{4}$/.test(v) && +v >= FIRST_YEAR && +v <= NOW;
  /** Say what is wrong with a year that cannot be used; true when there was something to say. */
  function complain(box, value, onSubmit) {
    const wrong = value && value.length === 4 && !validYear(value);
    const missing = onSubmit && !validYear(value) && !wrong;
    box.hidden = !(wrong || missing);
    box.textContent = wrong ? `${FIRST_YEAR}년부터 ${NOW}년까지 넣을 수 있어요.` : missing ? '태어난 해 네 자리를 넣어 주세요.' : '';
    return !box.hidden;
  }

  // ------------------------------------------------------------------ 4. somebody else's twenty
  const WHO = ['엄마', '아빠', '짝', '친구', '아이'];
  const USUAL_GAP = { 엄마: -28, 아빠: -30, 짝: 2, 친구: 0, 아이: 30 };      // only for the grey example in the field
  let whoNow = WHO[0];

  function setWho(who) {
    whoNow = who;
    for (const b of $('#who').children) b.setAttribute('aria-pressed', String(b.textContent === who));
    $('#al').textContent = `${ui(who)} 태어난 해`;
    $('#ay').placeholder = String(Math.max(FIRST_YEAR, Math.min(NOW, (S.birth || 1984) + USUAL_GAP[who])));
  }

  /** Their twenty next to mine: the names of that year, two numbers, and the button that asks them. */
  function other(who, birth) {
    S.other = { who, y: birth };
    const at = birth + 20;
    const list = pick(at);
    const mine = youth(S.birth);
    const theirs = youth(birth);
    const box = $('#vs');
    box.hidden = false;
    box.textContent = '';
    const add = (tag, className, text) => { const e = make(tag, className, text); box.append(e); return e; };

    if (at > NOW) {      // twenty is still ahead: nothing to ask yet, but the record can be played
      add('h3', '', `${who}${eun(who)} ${at}년에 스무 살이 돼요`);
      add('p', 'sub', `${ui(who)} 판에는 아직 ${num(NOW - birth + 1)}개의 테가 있어요.`);
      const openTheirs = add('button', 'big', `${ui(who)} 판 틀기`);
      openTheirs.type = 'button';
      openTheirs.id = 'peek';
      openTheirs.dataset.kind = 're';
      return;
    }
    add('h3', '', at === NOW ? `${who}${iga(who)} 스무 살인 올해, ${at}년` : `${who}${iga(who)} 스무 살이던 ${at}년`);
    add('p', 'sub', list.length ? `AI가 지금도 추천하는 그해의 이름은 ${num(list.length)}개${list.length <= 9 ? '뿐이에요' : '예요'}.` : 'AI가 지금 추천하는 이름 가운데 그해에 나온 것은 없어요.');
    const ol = add('ol', 'names');
    for (const x of list.slice(0, 6)) ol.append(row(x));

    const pair = add('div', 'pair');
    const cell = (label, n) => { const p = make('p'); p.append(make('b', '', num(n)), make('span', '', label)); pair.append(p); };
    cell(`${ui(who)} 스무 살 무렵`, theirs);
    cell('내 스무 살 무렵', mine);
    const ratio = theirs && mine ? Math.max(mine, theirs) / Math.min(mine, theirs) : 0;
    let gap = '열다섯에서 스물다섯 사이에 나온 것 가운데 AI가 지금도 추천하는 이름이에요.';
    if (ratio >= 1.5) {
      gap += ` ${mine > theirs ? '내 쪽이' : ui(who) + ' 쪽이'} ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}배 많아요.`;
      if (mine > theirs) gap += ` AI가 덜 아는 ${ui(who)} 스무 살은 ${who}${iga(who)} 알아요.`;
    }
    add('p', 'gap', gap);
    const send = add('button', 'big', `${who}에게 스무 살 묻기`);
    send.type = 'button';
    send.id = 'send';
    const peek = add('button', 'line', '받는 화면 미리 보기');
    peek.type = 'button';
    peek.id = 'peek';
    peek.dataset.kind = 'ask';
  }

  /**
   * The address of a record, two ways: as a page of the site (what is sent to people),
   * and as the short form this page itself understands (for moving inside the page).
   *   kind 'ask': the page a person is asked on.   kind 're': their record, with what they wrote.   kind 'y': a record.
   */
  function addressOf(kind, o) {
    const rest = Object.entries({ who: o.who, from: o.from, m: o.m })
      .filter(([, value]) => value != null && value !== '')
      .map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
    const folder = kind === 'ask' ? 'ask' : 'y';
    return { url: `${BASE}${folder}/${o.y}/${rest ? '#' + rest : ''}`, route: `${kind}=${o.y}${rest ? '&' + rest : ''}` };
  }

  function sheet(text, address, peek) {
    const box = $('#sheet');
    box.hidden = false;
    box.textContent = '';
    box.append(make('p', '', text));
    if (peek) {
      const b = make('button', 'line', peek[0]);
      b.type = 'button';
      b.addEventListener('click', () => { box.hidden = true; go(peek[1]); });
      box.append(b);
    } else if (address) {
      const field = make('input');
      field.readOnly = true;
      field.value = address;
      field.setAttribute('aria-label', '보낼 주소');
      field.addEventListener('focus', () => field.select());
      box.append(field);
    }
    if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  }

  /** Hand the address to the phone's share sheet; where there is none, copy it; where that fails, show it. */
  async function send(text, address, peekLabel) {
    if (FRAMED) return sheet('미리보기 안에서는 주소가 밖으로 나가지 않아요. 공개 사이트에서는 이 버튼이 대화방으로 주소를 보내요.', '', [peekLabel, address.route]);
    if (navigator.share) {
      try { await navigator.share({ text, url: address.url }); return sheet('보냈어요. 같은 주소를 아래에 적어 둘게요.', address.url); } catch (e) { /* closed without sending: show the address instead */ }
    }
    try { await navigator.clipboard.writeText(`${text}\n${address.url}`); sheet('주소를 복사했어요. 대화방에 붙여 넣으세요.', address.url); } catch (e) { sheet('아래 주소를 길게 눌러 복사해 보내세요.', address.url); }
  }

  // ------------------------------------------------------------------ 5. what this device keeps
  // Nothing leaves the device from here. A browser in private mode may refuse: then nothing is kept and the page still works.
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* nothing is kept */ } },
    drop(key) { try { localStorage.removeItem(key); } catch (e) { /* nothing was kept */ } },
  };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  /** Records I was sent or asked about stay next to mine: 엄마 1960, with what she wrote. At most eight. */
  function keptRecords() {
    try {
      const list = JSON.parse(store.get('dg-got') || '[]');
      return Array.isArray(list) ? list.filter((x) => x && validYear(String(x.y))).slice(0, 8) : [];
    } catch (e) { return []; }
  }
  function keepRecord(record) {
    const who = clean(record.who, 6);
    const memos = (record.m || []).map((t) => clean(t, 24)).filter(Boolean).slice(0, 3);
    const list = keptRecords();
    const old = list.find((x) => x.who === who && x.y === record.y);
    if (old && !memos.length) return;      // asking again does not wipe what they already wrote
    const rest = list.filter((x) => !(x.who === who && x.y === record.y));
    store.set('dg-got', JSON.stringify([{ who, y: record.y, m: memos }, ...rest].slice(0, 8)));
  }
  function showKept() {
    const box = $('#got');
    const list = keptRecords();
    box.hidden = S.mode !== 'me' || !list.length;
    if (box.hidden) return;
    const chips = $('#gotl');
    chips.textContent = '';
    for (const x of list) {
      const b = make('button', 'chip', `${x.who} ${x.y}${x.m && x.m.length ? ' · ' + x.m[0] : ''}`);
      b.type = 'button';
      b.dataset.route = addressOf('re', { y: x.y, who: x.who, from: S.birth, m: (x.m || []).join('|') }).route;
      chips.append(b);
    }
  }

  // ------------------------------------------------------------------ 6. addresses
  let opened = null;      // what is open now, in the short form: "y=1984", "ask=1960&who=엄마&from=1984"

  /** What this page's own address asks for. A year's page opens that year; the asking page opens the question. */
  function fromAddress() {
    const hash = location.hash.slice(1);
    if (PAGE.view === 'ask') return `ask=${PAGE.year}&${hash}`;
    if (PAGE.view === 'y') return /(^|&)(who|m)=/.test(hash) ? `re=${PAGE.year}&${hash}` : `y=${PAGE.year}`;
    return hash;
  }

  function route(text) {
    opened = text;
    const q = new URLSearchParams(text);
    const who = clean(q.get('who'), 6) || '엄마';
    const from = validYear(q.get('from') || '') ? +q.get('from') : null;
    const ask = q.get('ask') || '';
    const re = q.get('re') || '';
    const y = q.get('y') || '';
    if (validYear(ask)) return open(+ask, { mode: 'ask', who, from });
    if (validYear(re)) {
      const memos = (q.get('m') || '').split('|').map((t) => clean(t, 24)).filter(Boolean).slice(0, 3);
      return open(+re, { mode: 're', who, from, mem: memos });
    }
    if (validYear(y)) return open(+y, { daily: q.get('day') === '1' });
    const kept = store.get('dg-rec') || '';
    if (validYear(kept)) {      // I have been here before: my record, and on a later day another year of it
      const cameOnAnotherDay = !!store.get('dg-day') && store.get('dg-day') !== today();
      store.set('dg-day', today());
      return open(+kept, { daily: cameOnAnotherDay });
    }
    empty();
  }

  /** Move inside the page: open the record at once, then write the address where the browser lets us. */
  function go(text) {
    route(text);
    try { if (!PAGE.view && location.hash.slice(1) !== text) location.hash = text; } catch (e) { /* a frame that keeps its address: the page still moved */ }
    if (window.scrollTo) window.scrollTo(0, 0);
  }
  /** Leave a year's page for the first screen (where my own record is, or the question). */
  function home() {
    if (PAGE.view && !FRAMED) { location.href = BASE; return; }
    go('');
  }

  // ------------------------------------------------------------------ wiring
  const QUESTION = '몇 년생이세요?';
  const INVITATION = '태어난 해를 넣으면 살아온 해만큼 나이테가 선 판이 돌아요. 바늘은 스무 살에서 멈춰요.';
  let wanted = null;      // a year typed before the data came

  function mine(value) {
    store.set('dg-rec', value);
    store.set('dg-day', today());
    if (!ready) { wanted = value; return; }
    go('y=' + value);
  }
  $('#y').addEventListener('input', (e) => {
    const v = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (!complain($('#ye'), v) && validYear(v)) { e.target.blur(); mine(v); }
  });
  $('#f').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#y').value;
    if (!complain($('#ye'), v, true)) mine(v);
  });
  $('#sl').addEventListener('input', (e) => to(+e.target.value));
  $('#dn').addEventListener('click', () => to(S.age - 1));
  $('#up').addEventListener('click', () => to(S.age + 1));
  $('#jump').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) to(+b.dataset.a); });
  $('#more').addEventListener('click', () => { S.all = true; say(); });
  $('#near').addEventListener('click', (e) => to(+e.currentTarget.dataset.a));
  $('#wkb').addEventListener('click', showWeek);
  $('#gotl').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.route); });
  $('#again').addEventListener('click', () => {
    if (S.mode === 'me') { store.drop('dg-rec'); $('#y').value = ''; }
    home();
    if (S.birth == null) $('#y').focus();
  });
  // a finger on the record: the needle goes to the ring under it
  $('#rec').addEventListener('pointerdown', (e) => {
    if (S.birth == null) return $('#y').focus();
    const m = e.currentTarget.getScreenCTM && e.currentTarget.getScreenCTM();
    if (!m) return;
    const distance = Math.hypot((e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d);
    if (distance <= R.R_EDGE + 20) to(R.ringAt(distance, S.max, S.age));
  });

  for (const who of WHO) { const b = make('button', 'chip', who); b.type = 'button'; $('#who').append(b); }
  $('#who').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setWho(b.textContent);
    if (validYear($('#ay').value)) other(whoNow, +$('#ay').value);
  });
  $('#ay').addEventListener('input', (e) => {
    const v = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (!complain($('#ae'), v) && validYear(v)) { e.target.blur(); other(whoNow, +v); }
  });
  $('#af').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!complain($('#ae'), $('#ay').value, true)) other(whoNow, +$('#ay').value);
  });
  $('#vs').addEventListener('click', (e) => {
    if (!S.other) return;
    const o = S.other;
    const address = addressOf(e.target.dataset.kind || 'ask', { y: o.y, who: o.who, from: S.birth });
    if (e.target.id === 'send') {
      keepRecord({ who: o.who, y: o.y, m: [] });
      const asking = o.y + 20 === NOW ? `${o.who}, 스무 살인 올해 뭐가 좋아요?` : `${o.who}, 스무 살이던 ${o.y + 20}년에 뭐가 좋았어요?`;
      send(`${asking} AI는 그해를 잘 몰라서 ${o.who}한테 물어봐요.`, address, `${o.who}${iga(o.who)} 받는 화면 보기`);
    }
    if (e.target.id === 'peek') go(address.route);
  });

  const memos = [...document.querySelectorAll('.memo')];
  for (const field of memos) {
    field.addEventListener('input', () => {
      S.mem = memos.map((x) => clean(x.value, 24)).filter(Boolean);
      draw();
      say();
    });
  }
  $('#wf').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!S.mem.length) return sheet('한 가지만 적어도 돼요. 적은 말이 판 위에 올라가요.');
    const address = addressOf('re', { y: S.birth, who: S.who, from: S.from, m: S.mem.join('|') });
    send(S.birth + stopAge() === NOW ? '스무 살인 올해 좋아하는 것을 적었어.' : `스무 살이던 ${S.birth + stopAge()}년에 좋아한 것을 적었어.`, address, '보낸 사람이 받는 화면 보기');
  });
  window.addEventListener('hashchange', () => {
    const text = fromAddress();
    if (ready && text !== opened) { route(text); if (window.scrollTo) window.scrollTo(0, 0); }
  });

  /** Things only this record shows, counted from this week's data. */
  function facts() {
    const ul = $('#fl');
    const add = (text) => ul.append(make('li', '', text));
    const koreanFilms = NAMES.filter((x) => x.cat === '한국 영화').sort((a, b) => a.y - b.y);
    if (koreanFilms.length > 3) {
      const second = koreanFilms[1].y;
      const early = koreanFilms.filter((x) => x.y < second);
      add(`AI가 지금 추천하는 한국 영화 ${koreanFilms.length}편 가운데 ${second}년보다 앞선 영화는 ${early.length}편이에요(${early.map((x) => `${x.n}, ${x.y}년`).join(' · ')}). ${second - 20}년보다 먼저 태어난 사람이 스무 살 무렵 본 한국 영화는 거의 남아 있지 않아요.`);
    }
    let best = [0, 0];
    for (let birth = 1930; birth <= NOW - 25; birth++) { const c = youth(birth); if (c > best[1]) best = [birth, c]; }
    add(`스무 살 무렵이 가장 많이 남은 사람은 ${best[0]}년생이에요. 열다섯에서 스물다섯 사이에 나온 이름 ${num(best[1])}개를 AI가 지금도 추천해요. 1960년생은 ${num(youth(1960))}개예요.`);
    add(`이번 주 순위에 새로 든 이름은 ${num(NAMES.filter((x) => x.isNew).length)}개, 빠진 이름은 ${num(LEFT.length)}개예요. 판은 일요일마다 새 주의 순위로 바뀌어요.`);
  }

  /** The data is here: open what the address asks for (or what was typed while waiting). */
  let begun = false;
  function begin() {
    if (!begun) { facts(); begun = true; }
    setWho(whoNow);
    const hot = window.claude && window.claude.hot;      // a viewer that reloads the page on a new version gives back what was open
    const start = (kept) => {
      if (wanted) { const v = wanted; wanted = null; return go('y=' + v); }
      if (kept && kept.route != null) { route(kept.route); if (S.birth != null && kept.age != null) to(kept.age); return; }
      route(fromAddress());
    };
    if (hot && hot.snapshot) hot.snapshot(() => ({ route: opened || '', age: S.age }));
    if (hot && hot.ready) hot.ready(start); else start(null);
  }

  window.DG_REC = {      // for the tests
    state: () => ({ birth: S.birth, age: S.age, max: S.max, mode: S.mode, who: S.who, mem: S.mem.slice(), other: S.other, daily: S.daily, dailyAge: S.dailyAge, ready }),
    to, open, pick, youth, load, keptRecords,
  };

  if (FRAMED) $('.foot').hidden = true;      // a preview frame shows this one page only
  if (!art.querySelector('circle')) draw();      // a year's page arrives with its record already drawn; the first screen draws the empty one
  load();
})();
