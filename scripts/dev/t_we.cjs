// Dev: drive 우리 나이테 on the built first page in a simulated DOM (no layout, no canvas): the example that shows itself,
// a visitor's own tree, what the tree says, keeping, a tree that came by link. usage: node scripts/dev/t_we.cjs [dist]
const { JSDOM, ResourceLoader } = require('jsdom'); const fs = require('fs'); const path = require('path');
const DIR = path.resolve(process.argv[2] || 'dist'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), BASE = 'https://site.invalid/donggap/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHORT = /"short":true/.test(fs.readFileSync(path.join(DIR, 'js/we.js'), 'utf8'));      // this build's links go by the short addresses (to/1984/eomma/)
const metaOf = (rel, prop) => { const f = path.join(DIR, rel, 'index.html'); if (!fs.existsSync(f)) return null; const m = new RegExp(`<meta property="og:${prop}" content="([^"]*)"`).exec(fs.readFileSync(f, 'utf8')); return m ? m[1].replace(/&amp;/g, '&') : null; };
class Files extends ResourceLoader { fetch(url) { if (!url.startsWith(BASE)) return Promise.reject(new Error('outside: ' + url)); const p = path.join(DIR, decodeURIComponent(url.slice(BASE.length).split(/[?#]/)[0])); return fs.existsSync(p) ? Promise.resolve(fs.readFileSync(p)) : Promise.reject(new Error('missing ' + p)); } }
const errs = []; const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!cond) errs.push('FAIL ' + name); };
async function open(hash = '', store = {}, opt = {}) {
  const dom = new JSDOM(html, { runScripts: 'dangerously', resources: new Files(), url: BASE + hash, pretendToBeVisual: true,
    beforeParse(w) { w.scrollTo = () => {}; w.matchMedia = () => ({ matches: !!opt.still }); w.HTMLCanvasElement.prototype.getContext = () => null; for (const [k, v] of Object.entries(store)) w.localStorage.setItem(k, v); w.addEventListener('error', (e) => errs.push('page error: ' + e.message)); } });
  const w = dom.window, d = w.document; await new Promise((r) => (d.readyState === 'complete' ? r() : w.addEventListener('load', r)));
  const $ = (s) => d.querySelector(s), text = (s) => ($(s) ? $(s).textContent.replace(/\s+/g, ' ').trim() : null), shown = (s) => !!$(s) && !$(s).hidden;
  const type = async (v) => { const i = $('#wey'); let t = ''; for (const ch of v) { t += ch; i.value = t; i.dispatchEvent(new w.Event('input', { bubbles: true })); await sleep(10); } await sleep(40); };
  const click = async (e) => { (typeof e === 'string' ? $(e) : e).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await sleep(40); };
  return { w, d, $, text, shown, type, click, state: () => w.DG_WE.state(), rows: () => [...d.querySelectorAll('#wel li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()), finds: () => [...d.querySelectorAll('#wed li')].map((li) => li.textContent.trim()), chips: () => [...d.querySelectorAll('#wef [data-who]')].filter((c) => !c.hidden).map((c) => c.textContent + (c.getAttribute('aria-pressed') === 'true' ? '*' : '')) };
}
(async () => {
  // the first HTML, before any script: the tree in its colours and the example with what the tree says about it
  { const dom = new JSDOM(html), d = dom.window.document;
    ok('first HTML: the tree is drawn (one circle a ring) and the example stands in words', d.querySelectorAll('.we-still circle').length >= 127 && d.querySelectorAll('#wex .we-list li').length === 5 && d.querySelectorAll('#wex .we-finds li').length >= 2, `${d.querySelectorAll('.we-still circle').length} circles, finds: ${[...d.querySelectorAll('#wex .we-finds li')].map((x) => x.textContent).join(' | ')}`);
    { const f = d.querySelector('#wef'), cvs = d.querySelector('.we-cv'), h = d.querySelector('#weh'); ok('first HTML: the year field stands right under the question, before the tree, and the line about the page is under the tree', d.querySelector('#we').dataset.ask === '1' && f.parentNode.id === 'wea' && !!(h.compareDocumentPosition(f) & 4) && !!(f.compareDocumentPosition(cvs) & 4) && !!(cvs.compareDocumentPosition(d.querySelector('#wepi')) & 4) && /엄마 자리를 비워 보내면/.test(d.querySelector('#wepi').textContent) && !!f.querySelector('#wer')); }
    ok('first HTML: every example ring links its year and its names', [...d.querySelectorAll('#wex .we-list li')].every((li) => li.querySelector('a[href^="./y/"]') && li.querySelector('a[href^="./n/"]')));
    ok('first HTML: the note says where the tree is kept and what the link carries, and names the source', /이 기기에만/.test(d.querySelector('.we-priv').textContent) && /호칭과 태어난 해가 그대로/.test(d.querySelector('.we-priv').textContent) && !!d.querySelector('.we-priv a[href*="genrank.com"]'));
    for (const a of d.querySelectorAll('#wex a[href^="./"]')) { const p = path.join(DIR, decodeURIComponent(a.getAttribute('href')), 'index.html'); if (!fs.existsSync(p)) { ok('example link exists: ' + a.getAttribute('href'), false); } } }
  // 1. a first visit: the example comes on by itself and is nobody's tree
  { const P = await open(); ok('first visit: the page asks its question and the tree is empty at first', P.text('#weh') === '몇 년생이세요?' && P.state().people.length === 0 && P.$('#we').classList.contains('on'));
    await sleep(1300 + 5 * 460 + 300); const s = P.state();
    ok('first visit: the example family comes on, five rings', s.mode === 'ex' && s.people.length === 5, JSON.stringify(s.people));
    ok('example: the headline still asks, the line under it says it is an example, no box is put in the way, and nothing is kept', P.text('#weh') === '몇 년생이세요?' && /보기로 다섯 식구/.test(P.text('#wes')) && !P.shown('#web') && P.w.localStorage.getItem('dg-we') === null && P.w.localStorage.getItem('dg-year') === null, P.text('#wes'));
    ok('example: the field still stands under the question, and the line about the example is written under the tree', P.$('#we').dataset.ask === '1' && P.$('#wef').parentNode.id === 'wea' && P.shown('#wepi') && /보기로 다섯 식구/.test(P.text('#wepi')), P.text('#wepi'));
    ok('example: its rows have no 내리기, and the tree says something about the family', P.rows().length === 5 && !P.d.querySelector('#wel [data-rm]') && P.finds().length >= 2, P.finds().join(' | '));
    console.log('     rows: ' + P.rows().join('\n           '));
    // 2. the visitor's own year: the example gives way
    await P.type('1984'); const t = P.state();
    ok('typing 1984: the example gives way to one ring, 나 1984', t.mode === '' && t.people.length === 1 && t.people[0].who === '나' && t.people[0].y === 1984, JSON.stringify(t));
    ok('1984: the headline names the year, the field is empty, and it is kept on this device', P.text('#weh') === '1984년, 푸른 쥐의 해' && P.$('#wey').value === '' && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984' && P.w.localStorage.getItem('dg-year') === '1984', `${P.text('#weh')} / ${P.w.localStorage.getItem('dg-we')}`);
    ok('1984: the form has gone under the tree (the next person is added there), and the line under the heading is back', P.$('#we').dataset.ask === '' && P.$('#wef').parentNode.id === 'wefs' && !!(P.$('.we-cv').compareDocumentPosition(P.$('#wef')) & 4) && !P.shown('#wepi'), P.$('#wef').parentNode.id);
    { const num = (q) => +((P.text(q).match(/[\d,]+/) || ['0'])[0].replace(/,/g, '')), [pp, pb, pa, tt, tb, ta] = ['#wmp', '#wmpb', '#wmpa', '#wmt', '#wmtb', '#wmta'].map(num), line = P.text('#wes'), cv = P.$('.we-cv'), mine = P.$('#wmi'), send = P.$('#wgo'), form = P.$('#wef');
      ok('1984: the line under the heading says where that year stands among the people AI recommends', /^AI가 추천한 사람은 [\d,]+명 가운데 [\d,]+명, 사람이 아닌 이름은 [\d,]+개 가운데 [\d,]+개가 나보다 어려요\.$/.test(line) && line.includes(pp.toLocaleString('en-US')), line);
      ok('1984: my place stands right under the tree: both rows counted (before, after and the same year make the whole), a line at 1984, the source and the table', P.shown('#wmi') && P.text('#wmh') === 'AI가 추천한 이름들 사이, 내 자리' && P.text('#wmk') === '나 1984' && pp > 0 && tt > 0 && pb > 0 && pa > 0 && pb + pa <= pp && pp - pb - pa < 40 && tb + ta <= tt && pp + tt === 4183 && P.d.querySelectorAll('#wmc path').length === 3 && /1984년에 선 금/.test(P.$('#wmc').getAttribute('aria-label')) && !!P.d.querySelector('#wmi a[href*="genrank.com"]') && !!P.d.querySelector('#wmi a[href$="found/#older"]'), `${P.text('#wmp')} / ${P.text('#wmpb')} / ${P.text('#wmpa')} / ${P.text('#wmt')} / ${P.text('#wmtb')} / ${P.text('#wmta')}`);
      ok('1984: under it one line says why the two rows lean apart: the year in the middle of each', /^AI가 추천하는 사람은 가운데가 \d{4}년생이고, 사람이 아닌 이름은 가운데가 \d{4}년에 나왔어요\.$/.test(P.text('#wml')), P.text('#wml'));
      ok('1984: the order under the tree is the form for the next person (so the tree stays in view while a year is typed), my place, then the card to send', !!(cv.compareDocumentPosition(form) & 4) && !!(form.compareDocumentPosition(mine) & 4) && !!(mine.compareDocumentPosition(send) & 4) && P.shown('#wgo'));
      { const box = P.$('#wpf'), told = [...box.querySelectorAll('.we-pl')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()), we = fs.readFileSync(path.join(DIR, 'js/we.js'), 'utf8'), pf = JSON.parse(/"pf":(\[\[.*?\]\]\]),"/.exec(we)[1]);
        const count = (f, y) => f[2].filter((v) => v > y).length, none = pf.filter((f) => count(f, 1984) === 0).sort((a, b) => b[2].length - a[2].length)[0], most = pf.slice().sort((a, b) => count(b, 1984) / b[2].length - count(a, 1984) / a[2].length || b[2].length - a[2].length)[0];
        ok('1984: under my place two fields of people are told, the one where nobody is younger and the one where the most are, with the counts of this week', P.shown('#wpf') && told.length === 2 && told[0] === `${none[0]} 분야 ${none[2].length}명 가운데 나보다 어린 사람은 0명이에요.` && told[1] === (count(most, 1984) === most[2].length ? `${most[0]} 분야 ${most[2].length}명은 모두 나보다 어려요.` : `${most[0]} 분야 ${most[2].length}명 가운데 ${count(most, 1984)}명이 나보다 어려요.`), told.join(' | '));
        const strips = [...box.querySelectorAll('svg.we-ps')], marks = (sv) => [...sv.querySelectorAll('path')].map((x) => (x.getAttribute('d').match(/M/g) || []).length);
        ok('1984: each field has its people on a line (a mark a person inside the tree\'s years, a white line at 1984) and links its ranks on GenRank', strips.length === 2 && strips.every((sv) => sv.querySelectorAll('line').length === 2 && /나보다 어린 사람 \d+명/.test(sv.getAttribute('aria-label'))) && marks(strips[0])[1] === 0 && marks(strips[0])[0] > 10 && marks(strips[1])[1] > 10 && [...box.querySelectorAll('.we-pl a.x')].length === 2 && [...box.querySelectorAll('.we-pl a.x')].every((a) => /^https:\/\/www\.genrank\.com\/ko-kr\/c\/[\w-]+$/.test(a.getAttribute('href')) && a.target === '_blank'), strips.map((sv) => marks(sv).join('/')).join(' '));
        const pn = box.querySelector('.we-pn'), ya = pn && pn.querySelector('a');
        ok('1984: the youngest person of the field where nobody is younger is named, with a link to that name, and all the fields are one press away', !!pn && pn.textContent.replace(/\s+/g, ' ').trim().startsWith(`가장 어린 사람 · ${none[2][none[2].length - 1]}년생 ${none[3][0]}`) && fs.existsSync(path.join(DIR, ya.getAttribute('href'), 'index.html')) && box.querySelector('.we-pa a').getAttribute('href') === './found/#fields' && /id="fields"/.test(fs.readFileSync(path.join(DIR, 'found/index.html'), 'utf8')), pn && pn.textContent); }
      ok('1984: on the tree stands the next step, named for the next person', P.shown('#wnx') && P.text('#wnx') === '엄마에게 보내기' && P.$('#wnx').getAttribute('href') === '#wgo', P.text('#wnx'));
      const f = P.d.querySelector('#facts .field svg'), me = P.d.getElementById('fme');
      ok('1984: the field of people under the first screen marks the same place and says so', !!f && f.querySelectorAll('line.me').length === 1 && f.querySelectorAll('rect.me').length >= 1 && f.querySelectorAll(':scope > circle').length >= 3 && !me.hidden && me.textContent === `흰 금이 내 자리예요. 금 뒤의 ${pa.toLocaleString('en-US')}명이 나보다 어려요.`, me.textContent);
      ok('1984: each name of my ring carries its rank with the GenRank page it comes from', [...P.d.querySelectorAll('#wel li .mt a.x')].length >= 1 && [...P.d.querySelectorAll('#wel li .mt a.x')].every((a) => /^https:\/\/www\.genrank\.com\/ko-kr\/(e|c)\//.test(a.getAttribute('href')) && /^AI 추천 \d+위$/.test(a.textContent)), [...P.d.querySelectorAll('#wel li .mt a.x')].map((a) => a.textContent + ' ' + a.getAttribute('href')).join(' | ')); }
    ok('1984: the address carries the tree', /#we=%EB%82%98\.1984$/.test(P.w.location.href), P.w.location.href);
    ok('1984: the next question is about the next person, with the roles to pick', P.text('#weq') === '엄마는 몇 년생이에요?' && P.chips().join(' ') === '나 엄마* 아빠 짝 아이 친구', `${P.text('#weq')} [${P.chips().join(' ')}]`);
    ok('1984: the row links the ring and its names, and can be taken off', /1984년 甲子 · 쥐띠/.test(P.rows()[0]) && !!P.d.querySelector('#wel a[href="./y/1984/"]') && !!P.d.querySelector('#wel a[href^="./n/"]') && !!P.d.querySelector('#wel [data-rm]'), P.rows()[0]);
    // 3. more people: a chip, the default role, a role typed
    await P.click(P.d.querySelector('[data-who="짝"]')); ok('pressing 짝 changes the question', P.text('#weq') === '짝은 몇 년생이에요?', P.text('#weq'));
    await P.type('1988'); await P.type('1960');
    ok('짝 1988, then the next free role 엄마 1960', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1988 }, { who: '엄마', y: 1960 }]), JSON.stringify(P.state().people));
    ok('엄마 1960 and 나 1984: 띠동갑, 24 years, 쥐띠', P.finds().some((x) => /엄마는 띠동갑이에요\. 24해 차이, 같은 쥐띠예요\./.test(x)), P.finds().join(' | '));
    ok('the ends of the tree: rings and names between them', P.finds().some((x) => /^엄마와 짝 사이에는 나이테 27개가 있고, 그 사이에 태어난 이름이 [\d,]+개예요\.$/.test(x)), P.finds().join(' | '));
    ok('while the light is on its way the headline reads the new ring', P.text('#weh') === '1960년, 흰 쥐의 해' && P.text('#wes') === '엄마의 나이테가 켜졌어요.' && P.state().lights >= 1, `${P.text('#weh')} / ${P.text('#wes')} / lights ${P.state().lights}`);
    await sleep(1700);
    ok('headline with three people, and under it the line about the newcomer and 나', P.text('#weh') === '우리 나이테' && P.text('#wes') === '엄마가 만 스물네 살이 되던 해에 내가 태어났어요.' && P.state().lights === 0, P.text('#wes'));
    ok('each row but 나 has its line with 나, and the names read by their tie to the person', /내가 만 네 살이 되던 해에 짝이 태어났어요\./.test(P.rows()[1]) && /엄마가 만 스물네 살이 되던 해에 내가 태어났어요\./.test(P.rows()[2]) && /엄마와 동갑인 이름: \S+ /.test(P.rows()[2]) && /나와 동갑인 이름: /.test(P.rows()[0]) && !/되던 해에/.test(P.rows()[0]), P.rows().join(' | '));
    await P.click('[data-other]'); ok('직접 쓰기 puts a field in its place', P.shown('#wen') && !P.shown('[data-other]'));
    P.$('#wen').value = '할머니'; P.$('#wen').dispatchEvent(new P.w.Event('input', { bubbles: true })); ok('a typed role changes the question', P.text('#weq') === '할머니는 몇 년생이에요?', P.text('#weq'));
    await P.type('1966'); ok('할머니 1966: 환갑 this year is told first among the ties, and the role field gives its place back', P.state().people.length === 4 && P.state().people[3].who === '할머니' && P.finds().some((x) => /올해 2026년은 할머니의 환갑이에요/.test(x)) && !P.shown('#wen') && P.shown('[data-other]'), P.finds().join(' | '));
    await P.type('1984'); ok('a second 1984 (아빠 by default): 동갑', P.finds().some((x) => /나와 아빠는 동갑이에요/.test(x)), P.finds().join(' | '));
    // 4. years the tree does not have
    await P.type('1850'); ok('1850 is refused with a reason', P.shown('#wer') && /1900년부터/.test(P.text('#wer')) && P.state().people.length === 5, P.text('#wer'));
    await P.type('2031'); ok('2031 is refused with a reason', /2026년까지/.test(P.text('#wer')), P.text('#wer'));
    // 5. eight at most
    for (const y of ['1990', '1991', '1992']) await P.type(y); ok('eight people stand', P.state().people.length === 8);
    await P.type('1993'); ok('a ninth is refused, with what to do', P.state().people.length === 8 && /8명까지/.test(P.text('#wer')), P.text('#wer'));
    // 6. taking one off, sending, emptying
    await P.click(P.d.querySelectorAll('#wel [data-rm]')[7]); ok('내리기 takes the last one off and the kept tree follows', P.state().people.length === 7 && P.w.localStorage.getItem('dg-we').split('-').length === 7);
    await P.click('[data-act="share"]'); await sleep(30); ok('보내기 with no share sheet and no clipboard writes the address out', P.shown('#wem') && /https:\/\/(alloveryou212-sudo\.github\.io|site\.invalid)\/donggap\/#we=/.test(P.text('#wem')), P.text('#wem').slice(0, 120));
    await P.click('[data-act="clear"]'); ok('나무 비우기 empties it and remembers that it was emptied', P.state().people.length === 0 && P.w.localStorage.getItem('dg-we') === '0' && P.text('#weh') === '몇 년생이세요?' && P.shown('[data-act="ex"]'));
    await sleep(1800); ok('an emptied tree stays empty (the example does not come back by itself)', P.state().people.length === 0 && P.state().mode === '');
    await P.click('[data-act="ex"]'); await sleep(5 * 460 + 200); ok('the example can be asked for', P.state().mode === 'ex' && P.state().people.length === 5);
    P.w.close(); }
  // 7. coming back: the kept tree stands at once, with the week's changes on its rings
  { const P = await open('', { 'dg-we': '%EB%82%98.1984-%EC%A7%9D.1988', 'dg-year': '1984' });
    ok('a kept tree stands at once', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1988 }]) && P.state().mode === '' && P.text('#weh') === '나와 짝, 네 해' && P.text('#wes') === '내가 만 네 살이 되던 해에 짝이 태어났어요.', `${P.text('#weh')} / ${P.text('#wes')}`);
    ok('the week on our rings is told when it changed them', P.shown('#wew') ? /이번 주 우리 나이테에 새로 선 이름이 \d+개, 빠진 이름이 \d+개 있어요\./.test(P.text('#wew')) : true, P.text('#wew') || '(no change on these rings this week)');
    await sleep(1800); ok('the example does not cover a kept tree', P.state().mode === '' && P.state().people.length === 2); P.w.close(); }
  // 8. a year kept on a ring's page is 나
  { const P = await open('', { 'dg-year': '1967' }); ok('a year kept elsewhere stands as 나', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1967 }]) && P.text('#weh') === '1967년, 붉은 양의 해', P.text('#weh')); P.w.close(); }
  // 9. a tree that came by link
  { const P = await open('#we=%EC%97%84%EB%A7%88.1960-%EB%82%98.1984-%EC%95%84%EC%9D%B4.2016', { 'dg-we': '%EB%82%98.1990' });
    ok('a link shows its tree and says it came by link; the own tree is untouched and named', P.state().mode === 'got' && P.state().people.length === 3 && /링크로 받은 나무예요\. 3명이 서 있어요\..*이 기기에는 내 나무가 따로 있어요\(1명\)\./.test(P.text('#webt')) && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1990' && P.shown('[data-act="merge"]') && P.shown('[data-act="mine"]') && !P.shown('[data-act="new"]') && !P.shown('[data-act="keep"]'), P.text('#webt'));
    await P.click('[data-act="mine"]'); ok('돌아가기 shows the own tree again and writes nothing', P.state().mode === '' && JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1990 }]) && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1990' && !P.shown('#web'), JSON.stringify(P.state().people)); P.w.close(); }
  { const P = await open('#we=%EC%97%84%EB%A7%88.1960-%EB%82%98.1984-%EC%95%84%EC%9D%B4.2016');
    ok('with no tree of one\'s own the box offers to keep it or to start anew', P.shown('[data-act="keep"]') && P.shown('[data-act="new"]') && !P.shown('[data-act="merge"]') && /아래에 내 해를 넣으면 이 나무에 이어 심어요/.test(P.text('#webt')), P.text('#webt'));
    await P.click('[data-act="new"]'); ok('내 나무 새로 만들기 starts an empty tree of one\'s own', P.state().people.length === 0 && P.state().mode === ''); P.w.close(); }
  // 9b. 이어 심는 나무: a link that keeps a place empty. The receiver's year lights a ring, a light runs to the ring that stood first, and one line is said about the two.
  { const P = await open('#we=%EB%82%98.1984&to=%EC%97%84%EB%A7%88');
    ok('a kept place: the needle\'s hint steps aside, and the box stands under the question', !P.shown('#wei') && !!(P.$('#wef').compareDocumentPosition(P.$('#web')) & 4));
    ok('a kept place: the page says whose place is empty and asks for that year', P.state().mode === 'got' && P.state().seat === '엄마' && P.text('#weh') === '엄마 자리가 비어 있어요' && /보낸 사람이 엄마 자리를 비워 두었어요/.test(P.text('#wes')) && P.text('#weq') === '엄마는 몇 년생이에요?' && /1명이 먼저 서 있고 엄마 자리가 비어 있어요\. 호칭은 보낸 사람이 부르는 그대로예요\./.test(P.text('#webt')) && P.chips().join(' ') === '나 엄마* 아빠 짝 아이 친구', `${P.text('#weh')} / ${P.text('#weq')} / ${P.text('#webt')}`);
    await sleep(400); ok('a dotted ring wanders over the tree while the place is empty', P.state().band && P.state().band[0] === P.state().band[1], JSON.stringify(P.state().band));
    const i = P.$('#wey'); for (const v of ['1', '19', '196']) { i.value = v; i.dispatchEvent(new P.w.Event('input', { bubbles: true })); await sleep(700); if (v === '19') ok('two digits: the place may be anywhere in that century', JSON.stringify(P.state().band) === '[1900,1999]', JSON.stringify(P.state().band)); }
    ok('three digits: the place narrows to ten years', JSON.stringify(P.state().band) === '[1960,1969]', JSON.stringify(P.state().band));
    i.value = '1960'; i.dispatchEvent(new P.w.Event('input', { bubbles: true })); await sleep(60);
    ok('the fourth digit puts the ring on: the tree is the receiver\'s now, and a light sets off', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '엄마', y: 1960 }]) && P.state().mode === '' && P.state().seat === null && P.state().lights === 1 && P.text('#weh') === '1960년, 흰 쥐의 해', JSON.stringify(P.state()).slice(0, 200));
    await sleep(1700);
    ok('the light arrives: the headline and the line are about the two', P.text('#weh') === '엄마와 나, 스물네 해' && P.text('#wes') === '엄마가 만 스물네 살이 되던 해에 내가 태어났어요.' && P.$('#we').dataset.tie === '1' && P.state().lights === 0 && P.state().band === null, `${P.text('#weh')} / ${P.text('#wes')}`);
    ok('it is kept on this device, the address drops the kept place, and the box is gone', P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960' && /#we=%EB%82%98\.1984-%EC%97%84%EB%A7%88\.1960$/.test(P.w.location.href) && !P.shown('#web'), P.w.location.href);
    ok('the tree can be sent back (the first button under the question), or handed on with the next place kept empty', P.text('[data-act="share"]') === '이어 심은 나무 돌려보내기' && P.shown('#wgo') && P.shown('[data-act="back"]') && P.text('[data-act="back"]') === '이어 심은 나무 돌려보내기' && P.text('[data-act="pass"]') === '아빠 자리를 비워 보내기' && !P.shown('#wei') === false, `${P.text('[data-act="share"]')} / ${P.text('[data-act="pass"]')}`);
    await P.click('[data-act="back"]'); await sleep(30); ok('돌려보내기 writes the address of the tree with the new ring on it, with no place kept', P.shown('#wgm') && (SHORT ? /\/tie\/eomma\/24\/#we=_na\.1984-_eomma\.1960(?!&)/ : /#we=%EB%82%98\.1984-%EC%97%84%EB%A7%88\.1960(?!&)/).test(P.text('#wgm')), P.text('#wgm'));
    await P.click('[data-act="pass"]'); await sleep(30); ok('보내기 with a kept place writes an address that carries the tree and the place', P.shown('#wgm') && (SHORT ? /\/to\/1984\/appa\/#we=_na\.1984-_eomma\.1960&to=_appa/ : /#we=%EB%82%98\.1984-%EC%97%84%EB%A7%88\.1960&to=%EC%95%84%EB%B9%A0/).test(P.text('#wgm')) && /아빠 자리가 비어 있는 나무예요/.test(P.text('#wgm')), P.text('#wgm'));
    P.w.close(); }
  // 9c. the tree comes back with one more ring: it is put on this device's tree, with the light
  { const P = await open('#we=%EB%82%98.1984-%EC%97%84%EB%A7%88.1960', { 'dg-we': '%EB%82%98.1984' });
    ok('a tree that comes back is this device\'s tree, and the page says whose ring is new', P.state().mode === '' && /돌아온 나무예요\. 엄마의 나이테가 새로 켜졌어요\./.test(P.text('#wer')) && !P.shown('#web'), P.text('#wer'));
    await sleep(2600); ok('the new ring is on, tied to 나, and kept', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '엄마', y: 1960 }]) && P.text('#weh') === '엄마와 나, 스물네 해' && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960', `${JSON.stringify(P.state().people)} / ${P.text('#weh')}`); P.w.close(); }
  // 9d. two people put a ring on separately: the second tree to come back is joined to the first
  { const P = await open('#we=%EB%82%98.1984-%EC%95%84%EB%B9%A0.1958', { 'dg-we': '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960' });
    ok('a tree that differs from the one kept here is shown as received, with both counted', P.state().mode === 'got' && /2명이 서 있어요.*이 기기에는 내 나무가 따로 있어요\(2명\)/.test(P.text('#webt')) && P.shown('[data-act="merge"]'), P.text('#webt'));
    await P.click('[data-act="merge"]'); await sleep(1900);
    ok('두 나무 합치기: everyone stands on one tree, and the page says who is new', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '엄마', y: 1960 }, { who: '아빠', y: 1958 }]) && P.state().mode === '' && /두 나무를 합쳤어요\. 아빠의 나이테가 새로 켜졌어요\./.test(P.text('#wer')) && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960-%EC%95%84%EB%B9%A0.1958', `${JSON.stringify(P.state().people)} / ${P.text('#wer')}`); P.w.close(); }
  { const full = ['나.1984', '엄마.1960', '아빠.1958', '짝.1988', '아이.2016', '친구.1984', '동생.1990'].map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-');
    const P = await open('#we=%EB%82%98.1984-%ED%98%95.1980-%EB%88%84%EB%82%98.1978-%EC%97%84%EB%A7%88.1961', { 'dg-we': full });
    await P.click('[data-act="merge"]'); await sleep(200);
    ok('합치기 with no room for everyone: eight stand, and the page names who could not be put on and who stands twice', P.state().people.length === 8 && /한 나무에는 8명까지 설 수 있어서 누나, 엄마는 올리지 못했어요\./.test(P.text('#wer')), P.text('#wer')); P.w.close(); }
  { const P = await open('#we=%EB%82%98.1984-%EC%97%84%EB%A7%88.1961', { 'dg-we': '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960' });
    await P.click('[data-act="merge"]'); await sleep(200);
    ok('합치기 when the same 호칭 stands on two years: both stay and the page says so', P.state().people.length === 3 && /엄마가 두 번 서 있어요\. 같은 사람이면 한쪽을 내려 주세요\./.test(P.text('#wer')), P.text('#wer')); P.w.close(); }
  // 9e. a ring put on a received tree while another tree is kept here: that tree is put aside, and can be brought back
  { const P = await open('#we=%EB%82%98.1984&to=%EC%97%84%EB%A7%88', { 'dg-we': '%EC%B9%9C%EA%B5%AC.1990' });
    await P.type('1960'); await sleep(100);
    ok('the tree that stood here is put aside, and the page says so', P.w.localStorage.getItem('dg-we-old') === '%EC%B9%9C%EA%B5%AC.1990' && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960' && P.shown('#web') && /전에 이 기기에 있던 나무는 따로 간직해 두었어요/.test(P.text('#webt')) && P.shown('[data-act="old"]'), P.text('#webt'));
    await P.click('[data-act="old"]'); ok('전에 있던 나무로 바꾸기: the two trees change places', JSON.stringify(P.state().people) === JSON.stringify([{ who: '친구', y: 1990 }]) && P.w.localStorage.getItem('dg-we') === '%EC%B9%9C%EA%B5%AC.1990' && P.w.localStorage.getItem('dg-we-old') === '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960', JSON.stringify(P.state().people)); P.w.close(); }
  // 9f. a full tree with a kept place: the ninth ring is refused with what to do
  { const P = await open('#we=' + ['나.1984', '아빠.1958', '짝.1988', '아이.2016', '친구.1984', '동생.1990', '형.1980', '누나.1978'].map((x) => encodeURIComponent(x.split('.')[0]) + '.' + x.split('.')[1]).join('-') + '&to=%EC%97%84%EB%A7%88');
    await P.type('1960'); ok('a full tree: the ring for the kept place is refused, with what to do', P.state().people.length === 8 && /8명까지/.test(P.text('#wer')) && P.state().mode === 'got', P.text('#wer')); P.w.close(); }
  // 9g. a look at what the receiver will see: nothing put in there is kept
  { const P = await open('', { 'dg-we': '%EB%82%98.1984' });
    ok('with one ring on, the next person can be asked by link, and the screen they get can be looked at', P.shown('#wgo') && P.text('[data-act="pass"]') === '엄마 자리를 비워 보내기' && P.shown('[data-act="peek"]') && !P.shown('[data-act="back"]'));
    await P.click('[data-act="peek"]');
    ok('받는 화면 미리 보기: the tree with the place empty, and a box that says nothing here is kept', P.state().mode === 'peek' && P.state().seat === '엄마' && P.text('#weh') === '엄마 자리가 비어 있어요' && /받는 사람에게 보일 화면이에요\. 여기에서 넣는 해는 간직하지 않아요\./.test(P.text('#webt')) && P.shown('[data-act="mine"]') && !P.shown('#wgo'), P.text('#webt'));
    await P.type('1960'); await sleep(1700);
    ok('a year put in there joins the rings and says the line, and this device still keeps only its own tree', P.text('#weh') === '엄마와 나, 스물네 해' && P.state().mode === 'peek' && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984', `${P.text('#weh')} / ${P.w.localStorage.getItem('dg-we')}`);
    await P.click('[data-act="mine"]'); ok('돌아가기 from there: the own tree as it was', P.state().mode === '' && JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }]) && !P.shown('#web')); P.w.close(); }
  { const P = await open(); await P.click('[data-act="peek0"]');
    ok('a first visitor can see what a tree with a kept place looks like', P.state().mode === 'peek' && JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }]) && P.state().seat === '엄마');
    await P.click('[data-act="mine"]'); ok('and go back with nothing written', P.state().people.length === 0 && P.state().mode === '' && P.w.localStorage.getItem('dg-we') === null && P.text('#weh') === '몇 년생이세요?'); P.w.close(); }
  { const P = await open('#we=%EB%82%98.1984&to=%EC%97%84%EB%A7%88', {}, { still: true }); await sleep(100);
    ok('reduced motion: the kept place is a still band over the whole tree', JSON.stringify(P.state().band) === '[1900,2026]', JSON.stringify(P.state().band));
    await P.type('1960'); ok('reduced motion: the line stands at once, with no light on its way', P.text('#weh') === '엄마와 나, 스물네 해' && P.state().lights === 0, P.text('#weh')); P.w.close(); }
  { const P = await open('#we=%EC%97%84%EB%A7%88.1960-%EB%82%98.1984');
    await P.click('[data-act="keep"]'); ok('이 기기에 간직하기 keeps the received tree', P.state().mode === '' && P.w.localStorage.getItem('dg-we') === '%EC%97%84%EB%A7%88.1960-%EB%82%98.1984'); P.w.close(); }
  { const P = await open('#we=%3Cb%3E.1984-x.1700-..-%EC%95%84.20a6-' + 'a.1990-'.repeat(12)); ok('a broken or stuffed link is cut down to what a tree can hold', P.state().people.length <= 8 && P.state().people.every((p) => p.y >= 1900 && p.y <= 2026 && !/[<>]/.test(p.who)), JSON.stringify(P.state().people)); P.w.close(); }
  // 10. reduced motion: the example stands at once
  { const P = await open('', {}, { still: true }); await sleep(120); ok('reduced motion: the example stands without moving', P.state().mode === 'ex' && P.state().people.length === 5); P.w.close(); }
  // 10a. nobody on the tree yet and the needle set down: the field stays under the question, and what the needle reads is written under the tree
  { const P = await open('', { 'dg-we': '0' }); await sleep(120);
    ok('an emptied tree: the field stands under the question', P.state().people.length === 0 && P.$('#we').dataset.ask === '1' && P.$('#wef').parentNode.id === 'wea' && /엄마 자리를 비워 보내면/.test(P.text('#wepi')), P.text('#wepi'));
    P.w.DG_WE.read(1994);
    ok('an emptied tree, needle on 1994: the reading is written under the tree with its links, and the field stays', /^갑술년 개띠 · 이 해에 태어난 이름 \d+개/.test(P.text('#wepi')) && !!P.d.querySelector('#wepi a[href^="./n/"]') && P.$('#wef').parentNode.id === 'wea' && P.text('#weh') === '1994년, 푸른 개의 해', P.text('#wepi'));
    await P.click('[data-act="lift"]');
    ok('an emptied tree, needle lifted: the line about the page is back under the tree', /엄마 자리를 비워 보내면/.test(P.text('#wepi')) && P.text('#weh') === '몇 년생이세요?', P.text('#wepi'));
    await P.type('19'); await P.type('1998'); ok('an emptied tree: a year typed in the field under the question lights the ring, and the form goes under the tree', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1998 }]) && P.$('#wef').parentNode.id === 'wefs' && !P.shown('#wepi'), JSON.stringify(P.state().people));
    await P.click('[data-act="clear"]'); ok('나무 비우기: the field goes back under the question', P.$('#wef').parentNode.id === 'wea' && P.$('#we').dataset.ask === '1' && P.shown('#wepi'));
    P.w.close(); }
  // 10b. the needle: set down on a ring it reads that year; the ring can be opened, made somebody's, or left
  { const P = await open('', { 'dg-we': '%EB%82%98.1984' });
    ok('first HTML: the canvas is the needle (a slider over the years) and a line says the tree can be touched', P.$('#we canvas').getAttribute('role') === 'slider' && P.$('#we canvas').getAttribute('tabindex') === '0' && /짚거나 쓸어/.test(P.text('#wei')) && P.shown('#wei') && !P.shown('#wep'), P.text('#wei'));
    P.w.DG_WE.read(1994); const s = P.state();
    ok('needle on 1994: the heading reads the year and its animal, the line under it how many names were born then and the first of them', s.probe === 1994 && P.text('#weh') === '1994년, 푸른 개의 해' && /^갑술년 개띠 · 이 해에 태어난 이름 \d+개.+외 \d+개$/.test(P.text('#wes')) && !!P.d.querySelector('#wes a[href^="./n/"]') && P.$('#we').dataset.read === '1994', `${P.text('#weh')} / ${P.text('#wes')}`);
    ok('needle on 1994: the ring can be opened or made the next person\'s, and the hint steps aside', P.shown('#wep') && P.$('#wepo').getAttribute('href') === './y/1994/' && P.text('#wepo') === '1994년 나이테 열기' && P.text('[data-act="stand"]') === '이 해에 엄마 세우기' && !P.shown('#wei'), P.text('#wep'));
    ok('needle on 1994: the canvas says where it rests, in words', /^1994년 갑술년 개띠, 이 해에 태어난 이름 \d+개$/.test(P.$('#we canvas').getAttribute('aria-valuetext')) && P.$('#we canvas').getAttribute('aria-valuenow') === '1994', P.$('#we canvas').getAttribute('aria-valuetext'));
    await P.click(P.d.querySelector('[data-who="짝"]')); ok('another role: the button follows', P.text('[data-act="stand"]') === '이 해에 짝 세우기', P.text('[data-act="stand"]'));
    P.$('#we canvas').dispatchEvent(new P.w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); await sleep(20);
    ok('→ on the canvas: the needle moves one ring out', P.state().probe === 1995 && /^1995년, /.test(P.text('#weh')), P.text('#weh'));
    P.$('#we canvas').dispatchEvent(new P.w.KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true })); await sleep(20);
    ok('PageDown: ten rings in', P.state().probe === 1985, String(P.state().probe));
    await P.click('[data-act="next"]'); await P.click('[data-act="next"]'); await P.click('[data-act="prev"]');
    ok('다음 해, 다음 해, 전해: one ring out in all', P.state().probe === 1986 && P.text('#wepo') === '1986년 나이테 열기', String(P.state().probe));
    P.w.DG_WE.read(1985);
    await P.click('[data-act="stand"]');
    ok('세우기: 짝 stands on that ring, the needle stops reading, and the tree is kept', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1985 }]) && P.state().probe === null && P.text('#weh') === '1985년, 푸른 소의 해' && !P.shown('#wep') && P.shown('#wei') && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%A7%9D.1985', JSON.stringify(P.state()));
    let empty = 0; for (let y = 1900; y <= 2026 && !empty; y++) { P.w.DG_WE.read(y); if (!/이 해에 태어난 이름/.test(P.text('#wes'))) empty = y; }
    ok('a ring without a name: the needle says so', !empty || /띠이 나이테에는 아직 이름이 없어요$/.test(P.text('#wes').replace(/ /g, '').replace('띠이나이테에는아직이름이없어요', '띠이 나이테에는 아직 이름이 없어요')), `${empty}: ${P.text('#wes')}`);
    await P.click('[data-act="lift"]'); ok('바늘 올리기: the heading is the tree\'s again', P.state().probe === null && /^(나와 짝, 한 해|1985년, 푸른 소의 해)$/.test(P.text('#weh')) && !P.shown('#wep'), P.text('#weh'));
    P.w.DG_WE.read(2000); P.$('#we canvas').dispatchEvent(new P.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(20); ok('Esc lifts the needle too', P.state().probe === null); }
  // 11. 하루 한 문제
  { const P = await open('', { 'dg-we': '%EB%82%98.1984-%EC%A7%9D.1988' }); const q0 = P.state().quiz, opts = [...P.d.querySelectorAll('#wqo [data-y]')];
    ok('today\'s question stands with a name and four years, one of them its own', !!q0 && opts.length === 4 && q0.opts.includes(q0.y) && q0.done === null && P.text('#wqn') === q0.n && new Set(q0.opts).size === 4, JSON.stringify(q0));
    ok('before an answer: no result yet, and the line says what to do', !P.shown('#wqr') && /네 해 가운데 하나/.test(P.text('#wqs')));
    const wrong = opts.find((b) => +b.dataset.y !== q0.y); await P.click(wrong); const q1 = P.state().quiz, kept = JSON.parse(P.w.localStorage.getItem('dg-q'));
    ok('a wrong year: it says so with the right one, tells whose ring is nearest, and keeps the answer', q1.done === +wrong.dataset.y && /^아까워요\. \d{4}년에 [^.]+요\. ([^.]+ 동갑이에요\. )?우리 나무/.test(P.text('#wqr')) && kept.p === +wrong.dataset.y && kept.s === 1, P.text('#wqr'));
    ok('after the answer: the years no longer take a press, the right one is marked, and there are two things to open', [...P.d.querySelectorAll('#wqo [data-y]')].every((b) => b.disabled) && P.d.querySelector('#wqo .on').dataset.y === String(q0.y) && P.d.querySelectorAll('#wqa a').length === 2 && !!P.d.querySelector(`#wqa a[href="./y/${q0.y}/"]`) && fs.existsSync(path.join(DIR, decodeURIComponent(P.d.querySelector('#wqa a').getAttribute('href')), 'index.html')), P.text('#wqa'));
    ok('first day: the line says a new name comes tomorrow', /^내일 새 이름이 와요\.$/.test(P.text('#wqs')), P.text('#wqs'));
    await P.click(opts[0]); ok('a second press changes nothing', P.state().quiz.done === +wrong.dataset.y); P.w.close(); }
  { const t = new Date(), iso = (add) => { const x = new Date(t); x.setDate(x.getDate() + add); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const P = await open('', { 'dg-q': JSON.stringify({ d: iso(-1), p: 1990, s: 3 }) }); ok('answered yesterday (3 days running): today is open and the line says the run goes on', P.state().quiz.done === null && /어제까지 3일을 이어서/.test(P.text('#wqs')), P.text('#wqs'));
    const right = [...P.d.querySelectorAll('#wqo [data-y]')].find((b) => +b.dataset.y === P.state().quiz.y); await P.click(right);
    ok('the right year: 맞았어요, the run is 4 days, and with nobody on the tree it says how to get more', /^맞았어요\./.test(P.text('#wqr')) && /나무에 사람을 올리면/.test(P.text('#wqr')) && /^4일째 이어서 풀었어요/.test(P.text('#wqs')) && JSON.parse(P.w.localStorage.getItem('dg-q')).s === 4, `${P.text('#wqr')} / ${P.text('#wqs')}`); P.w.close();
    const Q = await open('', { 'dg-q': JSON.stringify({ d: iso(-3), p: 1990, s: 9 }) }); ok('a run broken by a missed day starts again', !/이어서/.test(Q.text('#wqs'))); await Q.click(Q.d.querySelector('#wqo [data-y]')); ok('and counts from one', JSON.parse(Q.w.localStorage.getItem('dg-q')).s === 1); Q.w.close();
    const R = await open('', { 'dg-q': '{broken' }); ok('a spoiled record is ignored', R.state().quiz.done === null); R.w.close(); }
  { const dom = new JSDOM(html), d = dom.window.document; ok('first HTML: the question of the build\'s day stands in words, with four years', !!d.querySelector('#wqn').textContent && d.querySelectorAll('#wqo [data-y]').length === 4, d.querySelector('#wq').textContent.replace(/\s+/g, ' ').slice(0, 90)); }
  // 10. the card a link arrives as: what the sender is shown is what the page the link opens says
  { const P = await open('', { 'dg-we': '%EB%82%98.1984' });
    ok('one ring on: the card that will arrive is shown, with whose place is kept, the ring it is lit on, and a line about the day', P.shown('#wgo') && P.text('#wsh') === '엄마에게 이렇게 도착해요' && P.text('#wst') === '엄마 자리가 비어 있어요' && /^1984년 나이테가 켜진 나무예요\./.test(P.text('#wsd')) && P.text('#wsw').length > 8, `${P.text('#wsh')} / ${P.text('#wst')} / ${P.text('#wsd')} / ${P.text('#wsw')}`);
    ok('sending is the one filled button; looking at the receiver\'s screen is not', P.$('[data-act="pass"]').classList.contains('go') && !P.$('[data-act="peek"]').classList.contains('go') && !P.$('[data-act="back"]').classList.contains('go'));
    ok('the page that link opens says the same title and line, over the picture of that ring', metaOf('to/1984/eomma', 'title') === P.text('#wst') && metaOf('to/1984/eomma', 'description') === P.text('#wsd') && /to\/1984\/og\.png$/.test(metaOf('to/1984/eomma', 'image') || ''), `${metaOf('to/1984/eomma', 'title')} / ${metaOf('to/1984/eomma', 'image')}`);
    await P.click(P.d.querySelector('[data-who="아빠"]'));
    ok('another place: the card follows the chip', P.text('#wsh') === '아빠에게 이렇게 도착해요' && P.text('#wst') === '아빠 자리가 비어 있어요' && P.text('[data-act="pass"]') === '아빠 자리를 비워 보내기' && metaOf('to/1984/appa', 'title') === P.text('#wst'), `${P.text('#wsh')} / ${P.text('#wst')}`);
    await P.click('[data-act="pass"]'); await sleep(30);
    ok('보내기: the address', P.shown('#wgm') && (SHORT ? /\/donggap\/to\/1984\/appa\/(?!#)/ : /#we=%EB%82%98\.1984&to=%EC%95%84%EB%B9%A0/).test(P.text('#wgm')), P.text('#wgm'));
    await P.click('[data-other]'); P.$('#wen').value = '사돈'; P.$('#wen').dispatchEvent(new P.w.Event('input', { bubbles: true })); await sleep(40);
    ok('a role typed by hand that has no page of its own: the card says a place is kept without naming it', P.text('#wsh') === '사돈에게 이렇게 도착해요' && P.text('#wst') === '한 자리가 비어 있어요' && metaOf('to/1984', 'title') === P.text('#wst'), `${P.text('#wsh')} / ${P.text('#wst')}`);
    P.$('#wen').value = '할머니'; P.$('#wen').dispatchEvent(new P.w.Event('input', { bubbles: true })); await sleep(40);
    ok('a family role typed by hand has its page: 할머니 자리가 비어 있어요', P.text('#wst') === '할머니 자리가 비어 있어요' && metaOf('to/1984/halmeoni', 'title') === P.text('#wst'), P.text('#wst'));
    P.w.close(); }
  { const P = await open('#we=_na.1984&to=_eomma');
    ok('a short link is read: 나 1984 stands, 엄마\'s place is kept', P.state().mode === 'got' && P.state().seat === '엄마' && P.state().people.length === 1 && P.state().people[0].who === '나' && P.text('#weh') === '엄마 자리가 비어 있어요', JSON.stringify(P.state().people));
    await P.type('1960'); await sleep(1700);
    ok('on the way back the card is about the two: the headline, the line, and sending back is the filled button', P.text('#wsh') === '보낸 사람에게 이렇게 돌아가요' && P.text('#wst') === '엄마와 나, 스물네 해' && P.text('#wsd') === '엄마가 만 스물네 살이 되던 해에 내가 태어났어요.' && P.$('[data-act="back"]').classList.contains('go') && !P.$('[data-act="pass"]').classList.contains('go'), `${P.text('#wsh')} / ${P.text('#wst')} / ${P.text('#wsd')}`);
    ok('the page that link opens says the same, over the picture of twenty-four rings', metaOf('tie/eomma/24', 'title') === P.text('#wst') && metaOf('tie/eomma/24', 'description') === P.text('#wsd') && /tie\/og\/24\.png$/.test(metaOf('tie/eomma/24', 'image') || ''), `${metaOf('tie/eomma/24', 'title')} / ${metaOf('tie/eomma/24', 'image')}`);
    P.w.close(); }
  { const P = await open('#we=_na.1990&to=_ai'); await P.type('2020'); await sleep(1700);
    ok('a younger one: 나와 아이, 서른 해, and its page', P.text('#wst') === '나와 아이, 서른 해' && metaOf('tie/ai/m30', 'title') === P.text('#wst') && metaOf('tie/ai/m30', 'description') === P.text('#wsd'), `${P.text('#wst')} / ${P.text('#wsd')}`); P.w.close(); }
  { const P = await open('#we=' + encodeURIComponent('나') + '.1990&to=' + encodeURIComponent('사돈')); await P.type('1950'); await sleep(1700);
    ok('a role without a page on the way back: the card counts the rings without naming it', P.text('#wst') === '두 나이테, 마흔 해' && metaOf('tie/x/40', 'title') === P.text('#wst'), `${P.text('#wst')} / ${P.text('#wsd')}`); P.w.close(); }
  { let n = 0, bad = 0; for (const d of ['to', 'tie']) { const walk = (dir) => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { if (f.isDirectory()) walk(path.join(dir, f.name)); else if (f.name === 'index.html') { n++; const h = fs.readFileSync(path.join(dir, f.name), 'utf8'); if (!/<meta property="og:title" content="[^"]+">/.test(h) || !/<meta property="og:image" content="[^"]+\.png">/.test(h) || !/location\.replace\(/.test(h) || !/<meta name="robots" content="noindex">/.test(h)) bad++; } } }; walk(path.join(DIR, d)); }
    ok('every page a link opens has a title, a picture and the way on to the tree', n > 10000 && bad === 0, `${n} pages, ${bad} incomplete`); }
  // 식구 생일: kept on this device only, never in a link; the tree counts the days, names what was born that day, and hands out a calendar file
  { const F = await import(require('url').pathToFileURL(path.resolve(__dirname, '../../src/core/we-finds.js')).href), P = await open('', { 'dg-we': '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960' });
    const now = new P.w.Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, say = JSON.parse(P.$('#we').dataset.say);
    ok('birthdays: unit: the day typed, the days left (a leap day, the turn of the year) and the sentence', F.dayOfDigits('0314') === '03-14' && F.dayOfDigits('0230') === null && F.dayOfDigits('0229') === '02-29' && F.dayOfDigits('1301') === null && F.nextBirthday('02-29', '2026-12-30').left === 60 && F.nextBirthday('02-29', '2026-12-30').d === 28 && F.nextBirthday('02-29', '2026-12-30').shift === true && F.nextBirthday('02-29', '2027-12-30').shift === false && F.nextBirthday('02-29', '2027-12-30').left === 61 && F.nextBirthday('03-14', '2026-12-30').shift === false && F.birthdaySay({ who: '나', y: 1984 }, '02-29', '2026-12-30', say).endsWith('2월 29일이 없는 해라 2월 28일로 셌어요.') && !/2월 29일이 없는/.test(F.birthdaySay({ who: '엄마', y: 1960 }, '03-14', '2026-12-30', say)) && F.nextBirthday('12-30', '2026-12-30').left === 0 && F.nextBirthday('12-29', '2026-12-30').left === 364 && F.nextBirthday('01-01', '2026-12-30').left === 2
      && F.birthdaySay({ who: '엄마', y: 1960 }, '03-14', '2026-12-30', say) === '엄마 생일 3월 14일까지 74일 남았어요. 그날 만 예순일곱 살이 돼요.' && F.birthdaySay({ who: '나', y: 1984 }, '12-30', '2026-12-30', say) === '오늘이 내 생일이에요. 만 마흔두 살이 됐어요.' && F.birthdaySay({ who: '아이', y: 2016 }, '12-31', '2026-12-30', say) === '내일이 아이 생일이에요. 그날 만 열 살이 돼요.');
    ok('birthdays: a tree of this device offers to keep birthdays; nothing is set, so no line and no calendar file yet', P.shown('#wbd') && P.text('#wbdb') === '식구 생일 넣기' && !P.shown('#wbdl') && !P.shown('#wbdc') && !P.shown('#wbde') && !P.d.querySelector('#wel .bd'));
    await P.click('#wbdb'); const boxes = () => [...P.d.querySelectorAll('#wbdr input')], put = async (i, v) => { const b = boxes()[i]; b.value = v; b.dispatchEvent(new P.w.Event('input', { bubbles: true })); await sleep(40); };
    ok('birthdays: the button opens one box a person, each named, with how to type a day and where it is kept', P.shown('#wbde') && boxes().length === 2 && boxes()[0].getAttribute('aria-label') === '나 생일, 월과 일 네 자리' && boxes()[1].getAttribute('aria-label') === '엄마 생일, 월과 일 네 자리' && boxes().every((b) => b.getAttribute('inputmode') === 'numeric' && b.getAttribute('maxlength') === '4') && /이 기기에만 두고, 보내는 링크에는 넣지 않아요/.test(P.text('.we-bdh')) && P.$('#wbdb').getAttribute('aria-expanded') === 'true');
    await put(1, '0230'); ok('birthdays: a day that does not exist is refused in words and nothing is kept', P.shown('#wbdn') && /없는 날이에요/.test(P.text('#wbdn')) && !P.w.localStorage.getItem('dg-we-bd'));
    await put(1, '0314'); const kept = JSON.parse(P.w.localStorage.getItem('dg-we-bd') || '{}'), want = F.birthdaySay({ who: '엄마', y: 1960 }, '03-14', today, say), n = F.nextBirthday('03-14', today), rowBd = [...P.d.querySelectorAll('#wel li')].map((li) => (li.querySelector('.bd') || {}).textContent || '');
    ok('birthdays: 0314 for 엄마 is kept on this device, the nearest birthday is told with the age it brings, and the box stays as typed', kept['엄마.1960'] === '03-14' && Object.keys(kept).length === 1 && !P.shown('#wbdn') && P.shown('#wbdl') && P.text('#wbdl').startsWith(want) && boxes()[1].value === '0314' && P.shown('#wbde') && P.text('#wbdb') === '생일 넣기와 고치기', P.text('#wbdl'));
    ok('birthdays: 엄마\'s row tells the day and how many days are left, with a name born on that day where there is one; 나\'s row has no such line', rowBd[0] === '' && rowBd[1].replace(/\s+/g, ' ').startsWith(`생일 3월 14일 · ${n.left}일 남았어요.`), rowBd.join(' | '));
    const mate = P.d.querySelector('#wel li:nth-child(2) .bd a'); ok('birthdays: the name born on that day links its own page', !mate || fs.existsSync(path.join(DIR, mate.getAttribute('href'), 'index.html')), mate ? mate.textContent : 'no name on that day');
    const ics = decodeURIComponent((P.$('#wbdc').getAttribute('href') || '').replace(/^data:text\/calendar;charset=utf-8,/, ''));
    ok('birthdays: the calendar file holds the birthday once a year with a reminder the morning before, and leads back to the site', P.shown('#wbdc') && /^data:text\/calendar/.test(P.$('#wbdc').getAttribute('href')) && P.$('#wbdc').getAttribute('download') === 'donggap-birthdays.ics' && /BEGIN:VCALENDAR\r\n/.test(ics) && /SUMMARY:엄마 생일\r\n/.test(ics) && /RRULE:FREQ=YEARLY\r\n/.test(ics) && new RegExp(`DTSTART;VALUE=DATE:${n.year}0314\r\n`).test(ics) && /TRIGGER:-PT15H\r\n/.test(ics) && /URL:https:\/\//.test(ics) && (ics.match(/BEGIN:VEVENT/g) || []).length === 1);
    ok('birthdays: the link of the tree carries no birthday', !/03-?14/.test(decodeURIComponent(P.w.location.href)) && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960' && !/03-?14/.test(P.w.localStorage.getItem('dg-we')), P.w.location.href);
    await put(0, '0229'); const k2 = JSON.parse(P.w.localStorage.getItem('dg-we-bd')), n2 = F.nextBirthday('02-29', today), i2 = decodeURIComponent(P.$('#wbdc').getAttribute('href').replace(/^data:text\/calendar;charset=utf-8,/, ''));
    ok('birthdays: a second birthday (February 29) is kept too; the nearer of the two is told, and the file holds both (the leap day on the last day of February)', k2['나.1984'] === '02-29' && Object.keys(k2).length === 2 && P.text('#wbdl').startsWith(F.birthdaySay({ who: '나', y: 1984 }, '02-29', today, say)) === (n2.left <= n.left) && (i2.match(/BEGIN:VEVENT/g) || []).length === 2 && /RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1\r\n/.test(i2) && /SUMMARY:내 생일\r\n/.test(i2), P.text('#wbdl'));
    await put(1, ''); const k3 = JSON.parse(P.w.localStorage.getItem('dg-we-bd'));
    ok('birthdays: an emptied box forgets that birthday', !('엄마.1960' in k3) && k3['나.1984'] === '02-29' && !P.d.querySelector('#wel li:nth-child(2) .bd') && !!P.d.querySelector('#wel li:nth-child(1) .bd'));
    await P.click('#wbdb'); ok('birthdays: the button closes the boxes again', !P.shown('#wbde') && P.$('#wbdb').getAttribute('aria-expanded') === 'false');
    P.w.close();
    const Q = await open('', { 'dg-we': '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960', 'dg-we-bd': JSON.stringify({ '엄마.1960': '03-14' }) });
    ok('birthdays: the next visit finds the birthday again (line, row and file) without opening the boxes', Q.shown('#wbdl') && Q.text('#wbdl').startsWith(want) && !!Q.d.querySelector('#wel li:nth-child(2) .bd') && Q.shown('#wbdc') && !Q.shown('#wbde'));
    await Q.click('[data-act="clear"]'); ok('birthdays: emptying the tree forgets the birthdays', !Q.w.localStorage.getItem('dg-we-bd') && !Q.shown('#wbd')); Q.w.close();
    const R = await open('#we=%EC%97%84%EB%A7%88.1960-%EB%82%98.1990', { 'dg-we': '%EB%82%98.1984-%EC%97%84%EB%A7%88.1960', 'dg-we-bd': JSON.stringify({ '엄마.1960': '03-14' }) });
    ok('birthdays: a tree that came by link shows no birthdays and offers none (they belong to this device\'s own tree)', R.state().mode === 'got' && !R.shown('#wbd') && !R.d.querySelector('#wel .bd') && JSON.parse(R.w.localStorage.getItem('dg-we-bd'))['엄마.1960'] === '03-14'); R.w.close(); }
  console.log(errs.length ? `\n${errs.length} problem(s):\n` + errs.join('\n') : '\nall ok'); process.exit(errs.length ? 1 : 0);
})();
