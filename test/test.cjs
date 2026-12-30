// Walks the pages in a simulated browser (jsdom: the real markup and scripts, no layout or pictures).
// It checks what a visitor is told at each step: a year, the needle, another person's twenty, the question sent,
// the answer back, a slow or failed download, an empty year, and what the built pages say before the script runs.
//
// usage: node build.mjs && node test/test.cjs       (or: npm test)
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

const SITE = path.join(__dirname, '..', 'site');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');
const DATA = read('data.json');
// Every number below is counted from the data as it is, and the page's clock is set to a day in the data's week:
// the tests hold in any week and any year, so a new week (or a new year) is never held back by a stale expectation.
const WEEK = JSON.parse(DATA).week;      // '2026-12-27'
const WEEK_YEAR = +WEEK.slice(0, 4);
// The year the pages were built for: the week's year, or the next one when they were built after the new year began (build.mjs).
const YEAR = Math.max(...fs.readdirSync(path.join(SITE, 'y')).map(Number));
const TODAY = YEAR > WEEK_YEAR ? `${YEAR}-01-01` : WEEK;
require('vm').runInThisContext(read('record.js'));      // the page's own words for an age (DG_RECORD.ageWord)
const R = globalThis.DG_RECORD;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failed = 0;
let passed = 0;
function ok(name, condition, detail = '') {
  if (condition) passed++; else failed++;
  console.log((condition ? 'ok   ' : 'FAIL ') + name + (condition || !detail ? '' : '\n       ' + String(detail).slice(0, 400)));
}

/** Open one page of the site. options: file, hash, store (what the browser kept), data ('ok' | 'slow' | 'fail' | 'fail-once'), today ('2027-01-01': the page's clock). */
function open(options = {}) {
  const file = options.file || 'index.html';
  const depth = file.split('/').length - 1;
  const inline = (html, name) => html.replace(new RegExp(`<script src="(\\.\\./)*${name}"></script>`), () => `<script>${read(name)}</script>`);
  const html = inline(inline(read(file), 'record.js'), 'app.js');
  const errors = [];
  let calls = 0;
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    ...(options.url ? { virtualConsole: new VirtualConsole() } : {}),      // a page that sends the visitor on: jsdom does not follow, and need not say so
    url: options.url || 'https://site.invalid/donggap/' + file.replace(/index\.html$/, '') + (options.hash || ''),
    pretendToBeVisual: true,
    beforeParse(w) {
      const RealDate = w.Date;
      const now = new RealDate((options.today || TODAY) + 'T09:00:00+09:00').getTime();
      w.Date = class extends RealDate { constructor(...args) { if (args.length) super(...args); else super(now); } static now() { return now; } };
      w.matchMedia = () => ({ matches: true });      // reduced motion: the needle goes straight to its place
      w.scrollTo = () => {};
      for (const [key, value] of Object.entries(options.store || {})) w.localStorage.setItem(key, value);
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.fetch = (url) => {
        calls++;
        const wanted = String(url) === 'https://site.invalid/donggap/data.json';
        const mode = options.data || 'ok';
        if (!wanted) return Promise.reject(new Error('asked for ' + url));
        if (mode === 'fail' || (mode === 'fail-once' && calls === 1)) return Promise.reject(new Error('offline'));
        const answer = { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(DATA)) };
        return mode === 'slow' ? new Promise((resolve) => setTimeout(() => resolve(answer), 900)) : Promise.resolve(answer);
      };
    },
  });
  const w = dom.window;
  const d = w.document;
  const $ = (s) => d.querySelector(s);
  return {
    w, d, $, errors, depth,
    text: (s) => ($(s) ? $(s).textContent.replace(/\s+/g, ' ').trim() : null),
    shown: (s) => !!$(s) && !$(s).closest('[hidden]'),
    type(selector, value) { const field = $(selector); field.value = value; field.dispatchEvent(new w.Event('input', { bubbles: true })); },
    click(target) { (typeof target === 'string' ? $(target) : target).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); },
    submit(selector) { $(selector).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); },
    state: () => w.DG_REC.state(),
    rings: () => d.querySelectorAll('#art circle[stroke-opacity=".3"], #art circle[stroke-opacity=".72"], #art circle[stroke-opacity=".5"][fill="none"]').length,
  };
}

(async () => {
  // ------------------------------------------------------------ the first screen
  {
    const P = open();
    await sleep(20);
    ok('first visit: the question, the field, sixty idle rings and nothing else', P.text('#h') === '몇 년생이세요?' && P.shown('#y') && !P.shown('#now') && !P.shown('#ask') && P.rings() === 60 && !P.shown('#st'), `${P.text('#h')} rings ${P.rings()}`);
    ok('first visit: facts counted from this week\'s data stand in words', P.d.querySelectorAll('#fl li').length === 4 && /한국 영화 \d+편 가운데 \d{4}년보다 앞선 영화는 \d+편/.test(P.text('#fl')) && /스무 살 무렵이 가장 많이 남은 사람은 \d{4}년생/.test(P.text('#fl')), P.text('#fl'));
    ok('first visit: the week of the data is named next to the source', /출처 GenRank\.com · \d{4}년 \d+월 \d+일 주/.test(P.text('.src')), P.text('.src'));

    P.type('#y', '1984');
    await sleep(20);
    const s = P.state();
    const MAX = YEAR - 1984;      // the age of the last ring: 42 in 2026
    ok(`1984: a record of ${MAX + 1} rings, the needle at twenty`, s.birth === 1984 && s.max === MAX && s.age === 20 && P.rings() === MAX, JSON.stringify(s) + ' rings ' + P.rings());
    ok('1984: the headline names the year of twenty, the line counts its names', P.text('#h') === '스무 살이던 2004년' && /^AI가 지금도 추천하는 그해의 이름은 \d+개예요\.$/.test(P.text('#s')), `${P.text('#h')} / ${P.text('#s')}`);
    const rows = [...P.d.querySelectorAll('#nm li')];
    ok('1984: six names of 2004', rows.length === 6 && new Set(rows.map((li) => li.querySelector('.k').textContent)).size >= 4, rows.length);
    ok('each name opens its GenRank page, each rank opens that category\'s ranking on GenRank',
      rows.every((li) => /^https:\/\/www\.genrank\.com\/ko-kr\/e\//.test(li.querySelector('a.n').href) && /^https:\/\/www\.genrank\.com\/ko-kr\/c\//.test(li.querySelector('.m a').href) && /AI 추천 .+ \d+위/.test(li.querySelector('.m a').textContent)), rows[0].innerHTML);
    ok('a year read from Wikidata links to its entry', rows.some((li) => [...li.querySelectorAll('.m a')].some((a) => /^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/.test(a.href) && a.textContent === '해의 근거')));
    ok('1984: the band says the age, the year and a name', /^스무 살 · 2004 甲申 · .+/.test(P.text('#btp')), P.text('#btp'));
    ok('1984: the years around twenty are counted', /내 스무 살 무렵\(열다섯에서 스물다섯, 1999년부터 2009년\)에 나온 것 가운데 AI가 지금도 추천하는 이름은 [\d,]+개예요\./.test(P.text('#yo')), P.text('#yo'));
    ok('the year typed is kept on this device, nowhere else', P.w.localStorage.getItem('dg-rec') === '1984');
    ok('with a record on, the large field makes way and a small button brings it back', !P.shown('#f') && P.shown('#again') && P.text('#again') === '다른 해 넣기');

    P.click('#jump button[data-a="0"]:not(.day)');
    ok('태어난 해: the names of the birth year, and the people born then', P.state().age === 0 && P.text('#h') === '태어난 1984년' && /같은 해에 태어난 사람 \d+명/.test(P.text('#nm')), P.text('#h'));
    P.click('#up');
    ok('+ moves one year', P.state().age === 1 && P.text('#h') === '한 살이던 1985년');
    P.click(`#jump button[data-a="${MAX}"]:not(.day)`);
    ok('올해: the last ring', P.state().age === MAX && P.text('#h') === `올해, ${R.ageWord(MAX)}`, P.text('#h'));
    P.click('#jump button[data-a="20"]:not(.day)');
    P.click('#more');
    ok('나머지 보기 shows every name of the year', P.d.querySelectorAll('#nm li').length > 6 && !P.shown('#more'));

    // the day's ring
    const day = P.$('#jump .day');
    ok('오늘의 테: a chip for today\'s year of this record, never twenty', !!day && +day.dataset.a !== 20 && +day.dataset.a === s.dailyAge, day && day.dataset.a);
    P.click(day);
    ok('오늘의 테 moves the needle there', P.state().age === s.dailyAge);

    // this week on this record: counted from the data, so a quiet week (nothing new on this record) passes too
    let newOnRecord = 0;
    for (let year = 1984; year <= YEAR; year++) newOnRecord += P.w.DG_REC.pick(year).filter((x) => x.isNew).length;
    const said = /이 판에 ([\d,]+)개가 새로 서고 [\d,]+개가 내려갔어요/.exec(P.text('#wkn'));
    ok('this week: the line says how many names newly stand on this record and how many left it', !!said && +said[1].replace(/,/g, '') === newOnRecord, `${P.text('#wkn')} / counted ${newOnRecord}`);
    if (newOnRecord) {
      ok('this week: a button offers the new names', P.shown('#wkb') && /이번 주 이 판에 새로 선 이름 [\d,]+개 보기/.test(P.text('#wkb')), P.text('#wkb'));
      P.click('#wkb');
      const fresh = [...P.d.querySelectorAll('#wkl li')];
      ok('this week: the new names are listed with the age they stand at', P.shown('#wkl') && fresh.length === Math.min(12, newOnRecord) + (newOnRecord > 12 ? 1 : 0) && /살|태어난 해/.test(fresh[0].querySelector('.k').textContent) && /이번 주 새로 듦/.test(fresh[0].textContent), `${fresh.length} rows, shown ${P.shown('#wkl')}: ${fresh[0] && fresh[0].textContent}`);
    } else {
      ok('this week: with nothing new on this record there is no button for it', !P.shown('#wkb'));
    }

    // a year with nothing on it: the first birth year in which nothing AI recommends this week came out (1900 in the week of 2026-12-27)
    let empty = null;
    for (let year = 1900; year <= YEAR - 30 && empty === null; year++) if (!P.w.DG_REC.pick(year).length) empty = year;
    if (empty !== null) {
      const Old = open({ hash: '#y=' + empty });
      await sleep(20);
      Old.w.DG_REC.to(0);
      ok(`${empty}: an empty year says so and offers the nearest year that has names`, /그해에 나온 것은 없어요/.test(Old.text('#s')) && Old.shown('#near') && /이름이 있는 가장 가까운 해로/.test(Old.text('#near')), Old.text('#s'));
      Old.click('#near');
      ok(`${empty}: that button goes to a year with names`, Old.w.DG_REC.pick(empty + Old.state().age).length > 0 && !Old.shown('#near'), Old.text('#h'));
      ok(`${empty}: the record holds a ring for every year since, and nothing threw`, Old.state().max === YEAR - empty && Old.errors.length === 0, Old.errors.join('|'));
    } else {
      ok('this week no year is without a name: nothing to say about an empty year', true);
    }

    // somebody who is twenty this year is asked in the present, on the page and on the built page alike
    {
      const K = open({ hash: `#ask=${YEAR - 20}&who=%EC%95%84%EC%9D%B4&from=1984` });
      await sleep(20);
      const built = read(`ask/${YEAR - 20}/index.html`);
      ok(`${YEAR - 20}년생, twenty this year: the question is about this year`, K.text('#h') === '스무 살인 올해, 뭐가 좋아요?' && /<title>스무 살인 올해, 뭐가 좋아요\? · 동갑내기 同甲<\/title>/.test(built) && K.errors.length === 0, K.text('#h') + K.errors.join('|'));
    }

    // new year's day, before the first week of the new year has been measured: the record already has its new ring
    if (YEAR === WEEK_YEAR) {
      const N = open({ hash: '#y=1984', today: `${WEEK_YEAR + 1}-01-01` });
      await sleep(20);
      const n = N.state();
      N.click(`#jump button[data-a="${MAX + 1}"]:not(.day)`);
      ok(`on 1 January ${WEEK_YEAR + 1} the 1984 record has one ring more, and 올해 is ${WEEK_YEAR + 1}`, n.max === MAX + 1 && n.age === 20 && N.state().age === MAX + 1 && N.text('#h') === `올해, ${R.ageWord(MAX + 1)}` && N.errors.length === 0, `${JSON.stringify(n)} ${N.text('#h')} ${N.errors.join('|')}`);
    }

    // ---------------------------------------------------------- another person's twenty
    P.click('#jump button[data-a="20"]');
    ok('the question about another person stands under my record, with a likely year as the grey example', P.shown('#ask') && P.$('#ay').placeholder === '1956');
    P.type('#ay', '1960');
    await sleep(10);
    ok('엄마 1960: her twenty, its few names, two numbers side by side', /엄마가 스무 살이던 1980년/.test(P.text('#vs')) && /그해의 이름은 [\d,]+개(뿐이에요|예요)\.|그해에 나온 것은 없어요\./.test(P.text('#vs')) && P.d.querySelectorAll('#vs .pair p').length === 2 && /내 쪽이 [\d.]+배 많아요\. AI가 덜 아는 엄마의 스무 살은 엄마가 알아요\./.test(P.text('#vs')), P.text('#vs'));
    P.click('#send');
    await sleep(20);
    const asked = P.$('#sheet input') ? P.$('#sheet input').value : '';
    ok('엄마에게 스무 살 묻기 writes the address of her asking page', asked === 'https://site.invalid/donggap/ask/1960/#who=%EC%97%84%EB%A7%88&from=1984', asked);
    ok('the record I asked about is kept next to mine', JSON.stringify(P.w.DG_REC.keptRecords()) === JSON.stringify([{ who: '엄마', y: 1960, m: [] }]), JSON.stringify(P.w.DG_REC.keptRecords()));
    P.click(P.d.querySelector('#who button:nth-child(5)'));
    P.type('#ay', '2015');
    await sleep(10);
    ok('아이 2015: twenty is still ahead, so there is nothing to ask: the record can be played', /아이는 2035년에 스무 살이 돼요/.test(P.text('#vs')) && !P.$('#send') && P.text('#peek') === '아이의 판 틀기', P.text('#vs'));
    P.click(P.d.querySelector('#who button:nth-child(1)'));
    P.type('#ay', '1960');
    await sleep(10);
    P.click('#peek');
    await sleep(20);
    const a = P.state();
    ok('받는 화면 미리 보기: her record, the needle at twenty, the question to her', a.mode === 'ask' && a.birth === 1960 && a.age === 20 && a.who === '엄마' && P.text('#h') === '스무 살이던 1980년, 뭐가 기억나세요?' && /보낸 사람이 엄마의 스무 살을 물었어요/.test(P.text('#s')) && P.shown('#wr') && !P.shown('#ask'), `${JSON.stringify(a)} ${P.text('#h')}`);
    P.submit('#wf');
    ok('돌려보내기 with nothing written asks for one thing', /한 가지만 적어도 돼요/.test(P.text('#sheet')));
    P.type('.memo', '조용필 창밖의 여자');
    ok('what she types goes onto the record and under it', /조용필 창밖의 여자/.test(P.text('#btp')) && /엄마가 기억하는 1980년\s*조용필 창밖의 여자/.test(P.text('#mem')), P.text('#btp') + ' / ' + P.text('#mem'));
    P.submit('#wf');
    await sleep(20);
    const back = P.$('#sheet input') ? P.$('#sheet input').value : '';
    ok('적어서 돌려보내기 writes the address of her record with her words in it', /^https:\/\/site\.invalid\/donggap\/y\/1960\/#who=%EC%97%84%EB%A7%88&from=1984&m=/.test(back), back);
    ok('nothing threw along the way', P.errors.length === 0, P.errors.join('|'));

    // ---------------------------------------------------------- the built pages those addresses open
    const Q = open({ file: 'y/1960/index.html', hash: '#' + back.split('#')[1], store: { 'dg-rec': '1984' } });
    await sleep(20);
    const q = Q.state();
    ok('her answer opens her record with her words on it', q.mode === 're' && q.birth === 1960 && q.age === 20 && q.mem[0] === '조용필 창밖의 여자' && Q.text('#h') === '엄마의 스무 살, 1980년' && /엄마가 적어 보낸 것이 판 위에 올라갔어요/.test(Q.text('#s')) && /조용필 창밖의 여자/.test(Q.text('#btp')), `${JSON.stringify(q)} ${Q.text('#h')}`);
    ok('her record, with her words, is kept on this device', JSON.stringify(Q.w.DG_REC.keptRecords()) === JSON.stringify([{ who: '엄마', y: 1960, m: ['조용필 창밖의 여자'] }]) && Q.w.localStorage.getItem('dg-rec') === '1984', JSON.stringify(Q.w.DG_REC.keptRecords()));
    ok('from her record a button leads back to mine', Q.text('#again') === '내 판 틀기' && Q.errors.length === 0, Q.errors.join('|'));

    const A = open({ file: 'ask/1960/index.html', hash: '#who=%EC%97%84%EB%A7%88&from=1984' });
    await sleep(20);
    ok('the asking page opens the question to her', A.state().mode === 'ask' && A.state().birth === 1960 && A.text('#h') === '스무 살이던 1980년, 뭐가 기억나세요?' && A.shown('#wr') && A.errors.length === 0, A.text('#h') + A.errors.join('|'));

    const Y = open({ file: 'y/1984/index.html' });
    await sleep(20);
    ok('a year\'s page opens that year without making it mine', Y.state().mode === 'me' && Y.state().birth === 1984 && Y.state().age === 20 && Y.w.localStorage.getItem('dg-rec') === null && Y.errors.length === 0, JSON.stringify(Y.state()));

    // what I kept shows next to my record
    const M = open({ store: { 'dg-rec': '1984', 'dg-day': 'earlier', 'dg-got': JSON.stringify([{ who: '엄마', y: 1960, m: ['조용필 창밖의 여자'] }]) } });
    await sleep(20);
    const m = M.state();
    ok('coming back on another day: my record opens on today\'s ring, and says so', m.birth === 1984 && m.daily === true && m.age === m.dailyAge && /^오늘 틀어 드리는 해 · /.test(M.text('#eb')), `${JSON.stringify(m)} ${M.text('#eb')}`);
    ok('받아 둔 판: her record stands under mine as a chip', M.shown('#got') && M.text('#gotl') === '엄마 1960 · 조용필 창밖의 여자', M.text('#gotl'));
    M.click('#gotl button');
    await sleep(20);
    ok('that chip opens her record with her words', M.state().mode === 're' && M.state().birth === 1960 && M.state().mem[0] === '조용필 창밖의 여자' && M.errors.length === 0, JSON.stringify(M.state()));
    const T = open({ store: { 'dg-rec': '1984' } });
    await sleep(20);
    ok('coming back the same day (or the first time back): the needle stops at twenty', T.state().birth === 1984 && T.state().age === 20 && T.state().daily === false);
  }

  // ------------------------------------------------------------ slow, failed, empty
  {
    const P = open({ data: 'slow' });
    await sleep(20);
    ok('before the data comes: the question and the idle record are there, no message yet', P.text('#h') === '몇 년생이세요?' && P.rings() === 60 && !P.shown('#st') && P.state().ready === false);
    P.type('#y', '1984');
    await sleep(620);
    ok('after half a second without data: a line says it is on its way', P.shown('#st') && /받아 오는 중이에요/.test(P.text('#st')), P.text('#st'));
    await sleep(500);
    ok('when the data comes: the message goes and the year typed meanwhile opens', !P.shown('#st') && P.state().birth === 1984 && P.state().age === 20 && P.errors.length === 0, JSON.stringify(P.state()) + P.errors.join('|'));

    const F = open({ data: 'fail-once' });
    await sleep(40);
    ok('when the data does not come: a line says so, with a button to try again', F.shown('#st') && /이번 주 순위를 받아 오지 못했어요/.test(F.text('#st')) && !!F.$('#retry'), F.text('#st'));
    F.click('#retry');
    await sleep(40);
    ok('다시 받기 fetches again and the page goes on', !F.shown('#st') && F.state().ready === true && F.d.querySelectorAll('#fl li').length === 4 && F.errors.length === 0, F.text('#st') + F.errors.join('|'));

    const B = open();
    await sleep(20);
    B.type('#y', '1899');
    ok('a year out of range says which years can be given', B.shown('#ye') && /1900년부터 \d{4}년까지 넣을 수 있어요/.test(B.text('#ye')) && B.state().birth === null, B.text('#ye'));
    B.type('#y', '19');
    B.submit('#f');
    ok('an unfinished year asks for four digits', /네 자리를 넣어 주세요/.test(B.text('#ye')) && B.state().birth === null, B.text('#ye'));
    const H = open({ hash: '#ask=1960&who=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&from=1984' });
    await sleep(20);
    ok('markup in an address is shown as words, never run', H.state().mode === 'ask' && !H.d.querySelector('main img') && H.errors.length === 0, H.text('#s'));
    const Z = open({ hash: '#y=2500' });
    await sleep(20);
    ok('an address with an impossible year opens the question', Z.state().birth === null && Z.text('#h') === '몇 년생이세요?');
  }

  // ------------------------------------------------------------ what the built pages say before any script runs
  {
    const years = fs.readdirSync(path.join(SITE, 'y')).sort();
    const asks = fs.readdirSync(path.join(SITE, 'ask')).sort();
    const pages = [...years.map((y) => `y/${y}/index.html`), ...asks.map((y) => `ask/${y}/index.html`)];
    const titles = new Set();
    const descriptions = new Set();
    let whole = 0;
    for (const file of pages) {
      const html = read(file);
      const title = (/<title>([^<]+)<\/title>/.exec(html) || [])[1];
      const description = (/<meta name="description" content="([^"]+)"/.exec(html) || [])[1];
      titles.add(title);
      descriptions.add(description);
      const year = file.split('/')[1];
      const good = title && description && html.includes(`<link rel="canonical" href="https://alloveryou212-sudo.github.io/donggap/${file.replace('index.html', '')}">`)
        && html.includes(`og/${year}.png`) && /<h1 id="h"><!--h-->[^<]+<!--\/h--><\/h1>/.test(html) && html.includes('id="band"') && html.includes('출처');
      if (good) whole++;
    }
    ok(`${pages.length} built pages: every one has its own title and description`, titles.size === pages.length && descriptions.size === pages.length, `${titles.size} titles, ${descriptions.size} descriptions`);
    ok('every built page has its address, its link picture, its headline and its record in the markup', whole === pages.length, `${whole} of ${pages.length}`);
    const y1984 = read('y/1984/index.html');
    ok('y/1984/ reads without the script: title, headline, six names with their links', /<title>1984년생의 스무 살은 2004년 · 동갑내기 同甲<\/title>/.test(y1984) && /<!--h-->스무 살이던 2004년<!--\/h-->/.test(y1984) && (y1984.match(/<li><span class="k">/g) || []).length === 6 && /genrank\.com\/ko-kr\/e\//.test(y1984));
    {
      // the list of names that search engines read: valid JSON, the same names and GenRank addresses as the rows on the page
      const list = JSON.parse((/<script type="application\/ld\+json">(.+?)<\/script>/.exec(y1984) || [, 'null'])[1]);
      const rows = [...y1984.matchAll(/<a class="n" href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].slice(0, 6);
      ok('y/1984/ carries its names as a list for search engines, the same six as on the page',
        list && list['@type'] === 'ItemList' && list.numberOfItems === +((/그해의 이름은 ([\d,]+)개/.exec(y1984) || [])[1] || '').replace(/,/g, '') && list.itemListElement.length === 6
        && rows.length === 6 && list.itemListElement.every((item, i) => item.url === rows[i][1] && item.position === i + 1), list && list.itemListElement.length);
    }
    ok('every birth year has a link picture', years.every((y) => fs.existsSync(path.join(SITE, 'og', `${y}.png`))) && fs.existsSync(path.join(SITE, 'og', 'home.png')));
    const sitemap = read('sitemap.xml');
    ok('the sitemap lists every page', (sitemap.match(/<loc>/g) || []).length === pages.length + 2, (sitemap.match(/<loc>/g) || []).length);
    {
      // an address of a year whose page is not there (yet) is handed on to the first screen by the 404 page
      const lost = open({ file: '404.html', url: 'https://alloveryou212-sudo.github.io/donggap/ask/2031/#who=%EC%97%84%EB%A7%88&from=1984' });
      ok('the 404 page hands a year\'s address on to the first screen', lost.$('#go').href === 'https://alloveryou212-sudo.github.io/donggap/#ask=2031&who=%EC%97%84%EB%A7%88&from=1984', lost.$('#go').href);
      const gone = open({ file: '404.html', url: 'https://alloveryou212-sudo.github.io/donggap/nothing/here' });
      ok('any other missing address gets the plain 404 page with the way home', gone.$('#go').href === 'https://alloveryou212-sudo.github.io/donggap/' && /없는 쪽이에요/.test(gone.text('h1')), gone.$('#go').href);
    }
    ok('the first screen, the about page and the 404 page are there', /몇 년생이세요/.test(read('index.html')) && /위키데이터/.test(read('about/index.html')) && /없는 쪽/.test(read('404.html')));
  }

  console.log(failed ? `${failed} failed, ${passed} passed` : `all ok (${passed})`);
  process.exit(failed ? 1 : 0);
})();
