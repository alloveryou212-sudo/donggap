// 동갑내기: the scene. A tree grows a ring a year, the ring of twenty is a thread, and what mother writes lights it.
//
// The page keeps a small state (how many rings have grown, where the camera is, which rings are painted,
// how far the band of light has opened) and one function, render(), that puts that state on the screen.
// Every animation only changes numbers in the state and calls render(), so any moment of the scene can also be shown
// at once without the animation: ?at=near, ?at=ask, ?at=lit, ?at=out (and ?still to stop all movement).
//
//   plant(birth)   lays out the rings of someone born that year, from scene/data.json, and makes their elements
//   render()       state -> screen
//   intro()        the tree grows, the thickest ring, the first twenty years, then the camera goes to the ring of twenty
//   ask()          the question to mother and the box she answers in
//   light()        the band of light opens at twenty, the words are set along it, and the camera steps back
(function () {
  'use strict';

  const R = window.DG_RINGS;
  const TAU = Math.PI * 2;
  const NS = 'http://www.w3.org/2000/svg';
  const GENRANK = 'https://www.genrank.com/ko-kr';
  const WHO = '엄마';
  const EXAMPLE = '조용필 창밖의 여자, 명동 음악다방';
  const BAND = 52;        // how wide the band of light is on the screen when the camera is near, in units of the picture
  const WORDS = 36;       // the size of the words on it
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => n.toLocaleString('en-US');
  const make = (name, attrs, parent, before) => {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.insertBefore(e, before || null);
    return e;
  };
  // write an attribute only when it changes: render() runs on every frame of an animation
  const put = (e, k, v) => {
    const memo = e._put || (e._put = {});
    if (memo[k] === v) return;
    memo[k] = v;
    if (v === null) e.removeAttribute(k); else e.setAttribute(k, v);
  };

  const query = new URLSearchParams(location.search);
  const still = query.has('still') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const scene = $('scene'), stage = $('stage'), camG = $('cam'), ringsG = $('rings'), cracksG = $('cracks');
  const cap = $('cap'), panel = $('panel'), go = $('go'), again = $('again'), born = $('born'), key = $('key');
  $('o').setAttribute('d', R.outline(false));
  $('ob').setAttribute('d', R.outline(true));

  let data = null, NOW = 0, tree = null, els = [], lamp = null, pith = null, cracksOut = null;
  let stagePx = 390, fit = 1;      // the width of the picture on the screen, and how much of its height shows (1 when it is a full square)
  const cam = { z: 1, x: 0, y: 0 };
  const view = { grown: 0, paint: new Set(), band: 0, words: 0, heart: 0, mark: 0 };

  // ---------- the tree of one person

  function plant(birth) {
    const rings = R.layout(data.count, birth, NOW);
    const tw = rings[20];
    const thick = rings.reduce((a, b) => (b.n > a.n ? b : a));
    const youth = rings.slice(0, 21).reduce((s, r) => s + r.n, 0);
    // the year to ask about next: the thinnest ring of the years people tend to remember, five to thirty
    const next = rings.filter((r) => r.age >= 5 && r.age <= 30 && r.age !== 20).reduce((a, b) => (b.n < a.n ? b : a));
    tree = { birth, rings, tw, near: 1, W: BAND, thick, youth, next, paints: rings.map((r) => R.gz(r.year)) };
    frame();

    ringsG.textContent = '';
    els = new Array(rings.length);
    for (let i = rings.length - 1; i >= 0; i--) {      // the widest first, so each ring covers the ones outside it up to its own edge
      if (i === 20) {      // between the rings after twenty and the ring of twenty: the cracks of the outer wood, then the band of light over them
        cracksOut = make('g', { class: 'cracks' }, ringsG);
        lamp = make('use', { href: '#o', class: 'lamp', display: 'none' }, ringsG);
      }
      els[i] = make('use', { href: '#o' }, ringsG);
    }
    pith = make('use', { href: '#o', class: 'pith', transform: R.place(R.PITH) }, ringsG);

    // a few drying cracks from near the heart outward, as a cut trunk has. They are drawn twice: over the wood outside twenty
    // (under the band of light, so light is never cracked) and over the wood inside it (#cracks, clipped to the ring of twenty).
    cracksG.textContent = '';
    $('insideBy').setAttribute('transform', R.place(tw.r1));
    const Rout = rings[rings.length - 1].r1;
    [[0.42, 0.22, 0.74], [2.63, 0.3, 0.93], [4.31, 0.16, 0.6]].forEach(([t, from, to], k) => {
      let d = '';
      for (let i = 0; i <= 14; i++) {
        const r = Rout * (from + (to - from) * i / 14);
        const p = R.point(r, t + 0.035 * Math.sin(i * 1.7 + k * 2.1) + 0.02 * Math.sin(i * 0.6 + k));
        d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      }
      make('path', { d }, cracksG);
      make('path', { d }, cracksOut);
    });

    const g = R.gz(birth);
    $('heartHan').textContent = g.han;
    $('heartYear').textContent = String(birth);
    $('n20').textContent = num(tw.n);
    born.value = String(birth);
    document.title = `동갑내기 同甲: AI가 아는 ${birth}년생 ${WHO}의 스무 살은 ${num(tw.n)}개`;
  }

  // how close the camera goes: the ring of twenty and its band of light fill the picture, whatever its shape on this screen
  function frame() {
    if (!tree) return;
    tree.near = clamp((384 * fit - BAND) / tree.tw.r1, 1, 12);
    tree.W = BAND / tree.near;
  }
  const outer = () => {      // the radius of the tree as it stands now
    const shown = Math.floor(view.grown), { rings, W } = tree;
    return (shown ? rings[Math.min(shown, rings.length) - 1].r1 : R.PITH) + (shown > 20 ? W * view.band : 0);
  };
  const farCam = () => { const r = tree.rings[tree.rings.length - 1].r1 + tree.W * view.band, s = R.seat(r); return { z: Math.min(1, (R.STAGE * fit - 12) / (r + 8)), x: s.x, y: s.y }; };
  const nearCam = () => { const s = R.seat(tree.tw.r1); return { z: tree.near, x: s.x, y: s.y }; };
  const map = (p) => [(p[0] - cam.x) * cam.z, (p[1] - cam.y) * cam.z];

  // ---------- state -> screen

  function render() {
    if (!tree) return;
    const { rings, tw, W, paints } = tree;
    const px = stagePx / 936;                // screen pixels in one unit of the picture
    const shown = clamp(Math.floor(view.grown), 0, rings.length);
    const open = W * view.band;

    for (let i = 0; i < rings.length; i++) {
      const e = els[i], r = rings[i];
      if (i >= shown) { put(e, 'display', 'none'); continue; }
      put(e, 'display', null);
      put(e, 'fill', view.paint.has(i) ? paints[i].paint : paints[i].unlit);
      put(e, 'transform', R.place(r.r1 + (i > 20 ? open : 0)));
      if (i === 20 && view.band > 0) {      // where the light meets the ring of twenty, a dark line keeps data and light apart
        put(e, 'stroke', R.GROUND); put(e, 'stroke-opacity', '0.9');
        continue;
      }
      put(e, 'stroke', null);
      // a ring thinner than its own outline is drawn fainter, so the crowded heart does not turn into one white knot
      put(e, 'stroke-opacity', clamp((r.r1 - r.r0) * cam.z * px / 4, 0.07, 0.26).toFixed(2));
    }
    put(lamp, 'display', view.band > 0 ? null : 'none');
    put(lamp, 'transform', R.place(tw.r1 + open));
    put($('bark'), 'transform', R.place(outer() + 6));
    put(cracksG, 'display', shown === rings.length ? null : 'none');
    put(cracksOut, 'display', shown === rings.length ? null : 'none');
    put(camG, 'transform', `scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(3)} ${(-cam.y).toFixed(3)})`);

    // what lies over the tree, in the units of the picture: the glow, the words, the label at the heart, the dotted mark
    const bloom = $('bloom');
    if (view.band > 0) {
      put(bloom, 'display', null);
      put(bloom, 'd', R.arc(tw.r1 + open / 2, 0, TAU, map, 0, true));
      put(bloom, 'stroke-width', (open * cam.z + clamp(cam.z * 1.6, 5, 14)).toFixed(1));
      put(bloom, 'opacity', (0.78 * view.band).toFixed(2));
      put($('blurBy'), 'stdDeviation', clamp(cam.z * 1.5, 4.5, 16).toFixed(1));
    } else put(bloom, 'display', 'none');

    const words = $('words');
    if (view.band > 0) {      // kept in the page while unseen, so the words can be measured before they appear
      put(words, 'display', null);
      put(words, 'opacity', view.words.toFixed(2));
      put($('wp'), 'd', R.arc(tw.r1, -250 / 360 * TAU, 70 / 360 * TAU, map, (open * cam.z - WORDS * 0.72) / 2));
    } else put(words, 'display', 'none');

    const heart = $('heart');
    if (view.heart > 0.01 && cam.z * R.PITH > 70) {
      const c = map([0, 0]);
      put(heart, 'display', null);
      put(heart, 'opacity', view.heart.toFixed(2));
      put($('heartHan'), 'x', c[0].toFixed(1)); put($('heartHan'), 'y', (c[1] - 4).toFixed(1));
      put($('heartYear'), 'x', c[0].toFixed(1)); put($('heartYear'), 'y', (c[1] + 46).toFixed(1));
    } else put(heart, 'display', 'none');

    const mark = $('mark');
    if (view.mark > 0.01 && shown > 20) {
      put(mark, 'display', null);
      put(mark, 'opacity', view.mark.toFixed(2));
      put(mark, 'd', R.arc(tw.r1, 0, TAU, map, 9, true));
    } else put(mark, 'display', 'none');

    if (scene.dataset.step === 'grow') {
      const r = rings[clamp(shown - 1, 0, rings.length - 1)];
      $('tickY').textContent = r.year;
      $('tickA').textContent = R.ageWord(r.age);
    }
  }

  // ---------- movement

  let token = 0, settled = -1;      // `settled` is the token of the last movement that came to rest
  const STOP = { stop: true };
  const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const out = (k) => 1 - Math.pow(1 - k, 3);
  const line = (k) => k;
  function tween(ms, step, ease) {
    const mine = token;
    if (still || ms <= 0) { step(1); render(); return Promise.resolve(); }
    return new Promise((done, stop) => {
      const t0 = performance.now();
      const frame = (t) => {
        if (mine !== token) return stop(STOP);
        const k = clamp((t - t0) / ms, 0, 1);
        step((ease || inOut)(k));
        render();
        if (k < 1) requestAnimationFrame(frame); else done();
      };
      frame(t0);
    });
  }
  const wait = (ms) => { const mine = token; return new Promise((done, stop) => setTimeout(() => (mine === token ? done() : stop(STOP)), still ? 0 : ms)); };
  const fly = (to, ms, more) => {
    const from = { z: cam.z, x: cam.x, y: cam.y };
    return tween(ms, (k) => {
      cam.z = Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * k);      // equal steps of closeness, not of size
      cam.x = from.x + (to.x - from.x) * k; cam.y = from.y + (to.y - from.y) * k;
      if (more) more(k);
    });
  };
  const run = (f) => { const mine = ++token; f().then(() => { if (mine === token) settled = mine; }, (e) => { if (e !== STOP) throw e; }); };

  // ---------- the words under the tree

  const step = (name) => { scene.dataset.step = name; };
  const say = (html) => { cap.innerHTML = html; };
  const button = (label, lit) => { go.hidden = !label; if (label) go.textContent = label; go.classList.toggle('lamp', !!lit); };
  const only = (n) => (n <= 12 ? `<b>${num(n)}</b>개뿐이라 실처럼 가늘어요` : n < 40 ? `<b>${num(n)}</b>개라 가늘어요` : `<b>${num(n)}</b>개예요`);

  function names() {
    const { tw } = tree;
    const list = data.names[tw.year] || [];
    if (!list.length) return '';
    const links = list.slice(0, 8).map(([name, , cat, rank, , slug]) => {
      const href = slug ? `${GENRANK}/e/${encodeURIComponent(slug)}` : `${GENRANK}/c/${data.cats[cat][1]}`;
      return `<a href="${esc(href)}" rel="noopener" title="AI 추천 ${esc(data.cats[cat][0])} ${rank}위">${esc(name)}</a>`;
    }).join('');
    const more = list.length > 8 ? `<span class="more">외 ${num(list.length - 8)}개</span>` : '';
    return `<p class="names"><span class="lead">AI가 지금 추천하는 이름 가운데 ${tw.year}년에 나온 것. 누르면 GenRank.com에서 순위를 볼 수 있어요.</span>${links}${more}</p>`;
  }
  function lines() {      // what was typed, as at most three short lines
    const say = $('say');
    const raw = (say ? say.value : EXAMPLE) || EXAMPLE;
    return raw.split(/[,\n·]/).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  }
  function setWords(list) {
    const on = $('wordsOn'), words = $('words');
    on.textContent = list.join(' · ');
    words.style.fontSize = '';
    render();
    const room = $('wp').getTotalLength ? $('wp').getTotalLength() * 0.94 : 0;
    const need = on.getComputedTextLength ? on.getComputedTextLength() : 0;
    if (room && need > room) words.style.fontSize = Math.max(18, Math.floor(WORDS * room / need)) + 'px';
  }

  // ---------- the scene

  function reset() {
    view.grown = 0; view.paint = new Set(); view.band = 0; view.words = 0; view.heart = 0; view.mark = 0;
    Object.assign(cam, farCam());
    panel.innerHTML = ''; key.hidden = true; again.hidden = true;
  }

  async function intro() {
    const { birth, rings, tw, thick, youth } = tree;
    reset(); step('grow');
    button('스무 살의 테로 바로 가기');
    say(`${WHO}가 태어난 ${birth}년부터 한 해에 한 테씩 자라요. 테의 굵기는 AI가 지금 추천하는 이름 가운데 그해에 나온 것의 수예요.`);
    render();
    await wait(500);
    await tween(21 * 70, (k) => { view.grown = 21 * k; }, line);
    say(`스무 살이던 ${tw.year}년까지 왔어요. 나무는 아직 이만해요.`);
    await tween(300, (k) => { view.mark = k; });
    await wait(1500);
    await tween(200, (k) => { view.mark = 1 - k; });
    await tween((rings.length - 21) * 48, (k) => { view.grown = 21 + (rings.length - 21) * k; }, line);
    view.grown = rings.length; render();
    await wait(300);

    if (thick.age !== 20 && thick.n > tw.n) {
      step('thick');
      view.paint = new Set([thick.age]); render();
      say(`가장 굵은 테는 ${R.ageWord(thick.age)}이던 ${thick.year}년이에요. 그해에 나온 이름만 <b>${num(thick.n)}</b>개예요.`);
      await wait(2600);
    }
    step('youth');
    view.paint = new Set(rings.slice(0, 21).map((r) => r.age));
    say(youth < thick.n && thick.age > 20
      ? `태어나 스무 살까지 스물한 해는 가운데 이 점이에요. 다 합쳐 <b>${num(youth)}</b>개라, ${thick.year}년 한 해보다 적어요.`
      : `태어나 스무 살까지 스물한 해는 가운데 이만큼이에요. 다 합쳐 <b>${num(youth)}</b>개예요.`);
    await tween(300, (k) => { view.mark = k; });
    await wait(3000);
    await toNear(1600);
  }

  async function toNear(ms) {
    const { tw } = tree;
    step('near');
    view.grown = tree.rings.length; view.paint = new Set([20]); view.band = 0; view.words = 0;
    button(`${WHO}에게 물어보기`);
    panel.innerHTML = names(); key.hidden = true; again.hidden = true;
    say(tw.n ? `스무 살이던 ${tw.year}년의 테예요. AI가 아는 건 ${only(tw.n)}.` : `스무 살이던 ${tw.year}년의 테예요. AI가 아는 이름이 하나도 없어 금만 남았어요.`);
    const m0 = view.mark, h0 = view.heart;
    await fly(nearCam(), ms, (k) => { view.mark = m0 * (1 - k); view.heart = h0 + (1 - h0) * k; });
  }

  async function ask() {
    const { tw } = tree;
    step('ask');
    say(`AI가 모르는 해는 ${WHO}가 알아요. 이렇게 여쭤봐요.`);
    panel.innerHTML = `<div class="ask">
      <p class="q"><span class="who">내가 보내는 말</span>${WHO}, 스무 살이던 ${tw.year}년에 뭐가 좋았어? AI는 ${num(tw.n)}개밖에 모른대.</p>
      <label class="a"><span class="who">${WHO}의 답<em>예시예요. 바꿔 적어 보세요.</em></span><input id="say" type="text" maxlength="40" enterkeyhint="done" autocomplete="off" placeholder="그때 좋아한 것을 쉼표로 나눠 적어요"></label>
    </div>`;
    button('나이테에 새기기', true);
    const box = $('say');
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); run(light); } });
    if (still) { box.value = EXAMPLE; return; }
    await wait(500);
    for (let i = 1; i <= EXAMPLE.length; i++) {      // the example answer writes itself; it stays a box to type in
      if (document.activeElement === box) return;
      box.value = EXAMPLE.slice(0, i);
      await wait(48);
    }
  }

  async function light() {
    const { rings, tw, next } = tree;
    const list = lines();
    step('lit');
    panel.innerHTML = ''; button(''); key.hidden = false;
    Object.assign(cam, nearCam()); view.heart = 1; view.paint = new Set([20]); view.grown = rings.length;
    say(`${WHO}가 적은 말은 세지 않고 빛으로 새겨요. AI가 아는 것 <b>${num(tw.n)}</b>개, ${WHO}가 채운 것 <b>${list.length}</b>줄.`);
    view.band = 0.001; view.words = 0; setWords(list);
    await tween(1300, (k) => { view.band = Math.max(0.001, k); }, out);
    setWords(list);
    await tween(700, (k) => { view.words = k; });
    await wait(3400);
    step('out');
    await fly(farCam(), 1700, (k) => { view.words = 1 - k; view.heart = 1 - k; });
    say(`테 ${num(rings.length)}개 가운데 하나에 불이 켜졌어요. 다음에 여쭤볼 해는 ${R.ageWord(next.age)}이던 ${next.year}년이에요. AI가 아는 건 <b>${num(next.n)}</b>개예요.`);
    again.hidden = false;
  }

  /** Show a moment of the scene at once, without the movement before it. */
  function show(at) {
    token++;
    reset();
    const { rings, tw, next } = tree;
    view.grown = rings.length;
    if (at === 'near' || at === 'ask') { run(() => toNear(0).then(() => (at === 'ask' ? ask() : null))); return; }
    if (at === 'lit' || at === 'out') {
      const list = lines();
      view.paint = new Set([20]); view.band = 1; key.hidden = false; button('');
      Object.assign(cam, at === 'lit' ? nearCam() : farCam());
      view.heart = at === 'lit' ? 1 : 0; view.words = at === 'lit' ? 1 : 0;
      step(at);
      say(at === 'lit'
        ? `${WHO}가 적은 말은 세지 않고 빛으로 새겨요. AI가 아는 것 <b>${num(tw.n)}</b>개, ${WHO}가 채운 것 <b>${list.length}</b>줄.`
        : `테 ${num(rings.length)}개 가운데 하나에 불이 켜졌어요. 다음에 여쭤볼 해는 ${R.ageWord(next.age)}이던 ${next.year}년이에요. AI가 아는 건 <b>${num(next.n)}</b>개예요.`);
      if (at === 'lit') { view.words = 1; setWords(list); } else again.hidden = false;
      render();
      settled = token;
      return;
    }
    run(intro);
  }

  // ---------- buttons, the year, the size of the screen

  go.addEventListener('click', () => {
    const at = scene.dataset.step;
    if (at === 'error') load();
    else if (!tree) return;
    else if (at === 'near') run(ask);
    else if (at === 'ask') run(light);
    else run(() => toNear(still ? 0 : 900));       // while the tree is still growing: straight to the ring of twenty
  });
  again.addEventListener('click', () => run(intro));

  born.addEventListener('input', () => {
    const v = born.value.replace(/\D/g, '').slice(0, 4);
    if (v !== born.value) born.value = v;
    if (v.length < 4 || !data) return;
    const y = Number(v);
    if (y < 1900 || y > NOW - 20) {
      token++;
      say(`1900년부터 ${NOW - 20}년 사이에 태어난 해를 넣어 주세요. 스무 살을 지난 분의 나무를 그려요.`);
      return;
    }
    if (tree && y === tree.birth) return;
    born.blur();
    plant(y);
    run(intro);
  });
  born.addEventListener('focus', () => born.select());

  const measure = () => {
    stagePx = stage.clientWidth || 390;
    fit = Math.min(1, (stage.clientHeight || stagePx) / stagePx);
    frame();
    if (tree && token === settled) Object.assign(cam, scene.dataset.step === 'out' ? farCam() : cam.z > 1.01 ? nearCam() : farCam());      // only when nothing is moving
    render();
  };
  addEventListener('resize', measure);

  async function load() {
    step('load');
    say('자료를 받아 오는 중이에요.');
    button('');
    try {
      const res = await fetch('data.json');
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (e) {
      step('error');
      say('자료를 받지 못했어요. 인터넷 연결을 확인하고 다시 받아 주세요.');
      button('다시 받기');
      return;
    }
    const [wy, wm, wd] = data.week.split('-').map(Number);
    const korea = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(new Date()));
    NOW = Math.max(wy, Math.min(wy + 1, korea));
    $('week').textContent = `${wy}년 ${wm}월 ${wd}일 주`;
    $('total').textContent = num(data.total);
    const asked = Number(query.get('y'));
    plant(asked >= 1900 && asked <= NOW - 20 ? asked : 1960);
    measure();
    show(query.get('at') || '');
  }

  window.DG_SCENE = { show, view, cam, get tree() { return tree; } };
  load();
})();
