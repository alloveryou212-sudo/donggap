// Dev: drive 우리 나이테 on the built first page in a simulated DOM (no layout, no canvas): the example that shows itself,
// a visitor's own tree, what the tree says, keeping, a tree that came by link. usage: node scripts/dev/t_we.cjs [dist]
const { JSDOM, ResourceLoader } = require('jsdom'); const fs = require('fs'); const path = require('path');
const DIR = path.resolve(process.argv[2] || 'dist'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), BASE = 'https://site.invalid/donggap/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
    ok('first HTML: every example ring links its year and its names', [...d.querySelectorAll('#wex .we-list li')].every((li) => li.querySelector('a[href^="./y/"]') && li.querySelector('a[href^="./n/"]')));
    ok('first HTML: the note says where the tree is kept and what the link carries, and names the source', /이 기기에만/.test(d.querySelector('.we-priv').textContent) && /호칭과 태어난 해가 그대로/.test(d.querySelector('.we-priv').textContent) && !!d.querySelector('.we-priv a[href*="genrank.com"]'));
    for (const a of d.querySelectorAll('#wex a[href^="./"]')) { const p = path.join(DIR, decodeURIComponent(a.getAttribute('href')), 'index.html'); if (!fs.existsSync(p)) { ok('example link exists: ' + a.getAttribute('href'), false); } } }
  // 1. a first visit: the example comes on by itself and is nobody's tree
  { const P = await open(); ok('first visit: the page asks its question and the tree is empty at first', P.text('#weh') === '몇 년생이세요?' && P.state().people.length === 0 && P.$('#we').classList.contains('on'));
    await sleep(1300 + 5 * 460 + 300); const s = P.state();
    ok('first visit: the example family comes on, five rings', s.mode === 'ex' && s.people.length === 5, JSON.stringify(s.people));
    ok('example: the headline still asks, the line under it says it is an example, no box is put in the way, and nothing is kept', P.text('#weh') === '몇 년생이세요?' && /보기로 다섯 식구/.test(P.text('#wes')) && !P.shown('#web') && P.w.localStorage.getItem('dg-we') === null && P.w.localStorage.getItem('dg-year') === null, P.text('#wes'));
    ok('example: its rows have no 내리기, and the tree says something about the family', P.rows().length === 5 && !P.d.querySelector('#wel [data-rm]') && P.finds().length >= 2, P.finds().join(' | '));
    console.log('     rows: ' + P.rows().join('\n           '));
    // 2. the visitor's own year: the example gives way
    await P.type('1984'); const t = P.state();
    ok('typing 1984: the example gives way to one ring, 나 1984', t.mode === '' && t.people.length === 1 && t.people[0].who === '나' && t.people[0].y === 1984, JSON.stringify(t));
    ok('1984: the headline names the year, the field is empty, and it is kept on this device', P.text('#weh') === '1984년, 푸른 쥐의 해' && P.$('#wey').value === '' && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984' && P.w.localStorage.getItem('dg-year') === '1984', `${P.text('#weh')} / ${P.w.localStorage.getItem('dg-we')}`);
    ok('1984: the address carries the tree', /#we=%EB%82%98\.1984$/.test(P.w.location.href), P.w.location.href);
    ok('1984: the next question is about the next person, with the roles to pick', P.text('#weq') === '엄마는 몇 년생이에요?' && P.chips().join(' ') === '나 엄마* 아빠 짝 아이 친구', `${P.text('#weq')} [${P.chips().join(' ')}]`);
    ok('1984: the row links the ring and its names, and can be taken off', /1984년 甲子 · 쥐띠/.test(P.rows()[0]) && !!P.d.querySelector('#wel a[href="./y/1984/"]') && !!P.d.querySelector('#wel a[href^="./n/"]') && !!P.d.querySelector('#wel [data-rm]'), P.rows()[0]);
    // 3. more people: a chip, the default role, a role typed
    await P.click(P.d.querySelector('[data-who="짝"]')); ok('pressing 짝 changes the question', P.text('#weq') === '짝은 몇 년생이에요?', P.text('#weq'));
    await P.type('1988'); await P.type('1960');
    ok('짝 1988, then the next free role 엄마 1960', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1988 }, { who: '엄마', y: 1960 }]), JSON.stringify(P.state().people));
    ok('엄마 1960 and 나 1984: 띠동갑, 24 years, 쥐띠', P.finds().some((x) => /엄마는 띠동갑입니다\. 24해 차이, 같은 쥐띠입니다\./.test(x)), P.finds().join(' | '));
    ok('the ends of the tree: rings and names between them', P.finds().some((x) => /^엄마와 짝 사이에는 나이테 27개가 있고, 그 사이에 태어난 이름이 [\d,]+개입니다\.$/.test(x)), P.finds().join(' | '));
    ok('headline with three people', P.text('#weh') === '우리 나이테' && /3명/.test(P.text('#wes')), P.text('#wes'));
    await P.click('[data-other]'); ok('직접 쓰기 puts a field in its place', P.shown('#wen') && !P.shown('[data-other]'));
    P.$('#wen').value = '할머니'; P.$('#wen').dispatchEvent(new P.w.Event('input', { bubbles: true })); ok('a typed role changes the question', P.text('#weq') === '할머니는 몇 년생이에요?', P.text('#weq'));
    await P.type('1966'); ok('할머니 1966: 환갑 this year is told first among the ties, and the role field gives its place back', P.state().people.length === 4 && P.state().people[3].who === '할머니' && P.finds().some((x) => /올해 2026년은 할머니의 환갑입니다/.test(x)) && !P.shown('#wen') && P.shown('[data-other]'), P.finds().join(' | '));
    await P.type('1984'); ok('a second 1984 (아빠 by default): 동갑', P.finds().some((x) => /나와 아빠는 동갑입니다/.test(x)), P.finds().join(' | '));
    // 4. years the tree does not have
    await P.type('1850'); ok('1850 is refused with a reason', P.shown('#wer') && /1900년부터/.test(P.text('#wer')) && P.state().people.length === 5, P.text('#wer'));
    await P.type('2031'); ok('2031 is refused with a reason', /2026년까지/.test(P.text('#wer')), P.text('#wer'));
    // 5. eight at most
    for (const y of ['1990', '1991', '1992']) await P.type(y); ok('eight people stand', P.state().people.length === 8);
    await P.type('1993'); ok('a ninth is refused, with what to do', P.state().people.length === 8 && /8명까지/.test(P.text('#wer')), P.text('#wer'));
    // 6. taking one off, sending, emptying
    await P.click(P.d.querySelectorAll('#wel [data-rm]')[7]); ok('내리기 takes the last one off and the kept tree follows', P.state().people.length === 7 && P.w.localStorage.getItem('dg-we').split('-').length === 7);
    await P.click('[data-act="share"]'); await sleep(30); ok('보내기 with no share sheet and no clipboard writes the address out', P.shown('#wem') && /https:\/\/alloveryou212-sudo\.github\.io\/donggap\/#we=/.test(P.text('#wem')), P.text('#wem').slice(0, 120));
    await P.click('[data-act="clear"]'); ok('나무 비우기 empties it and remembers that it was emptied', P.state().people.length === 0 && P.w.localStorage.getItem('dg-we') === '0' && P.text('#weh') === '몇 년생이세요?' && P.shown('[data-act="ex"]'));
    await sleep(1800); ok('an emptied tree stays empty (the example does not come back by itself)', P.state().people.length === 0 && P.state().mode === '');
    await P.click('[data-act="ex"]'); await sleep(5 * 460 + 200); ok('the example can be asked for', P.state().mode === 'ex' && P.state().people.length === 5);
    P.w.close(); }
  // 7. coming back: the kept tree stands at once, with the week's changes on its rings
  { const P = await open('', { 'dg-we': '%EB%82%98.1984-%EC%A7%9D.1988', 'dg-year': '1984' });
    ok('a kept tree stands at once', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1988 }]) && P.state().mode === '' && P.text('#weh') === '우리 나이테');
    ok('the week on our rings is told when it changed them', P.shown('#wew') ? /이번 주 우리 나이테에 새로 선 이름이 \d+개, 빠진 이름이 \d+개 있습니다\./.test(P.text('#wew')) : true, P.text('#wew') || '(no change on these rings this week)');
    await sleep(1800); ok('the example does not cover a kept tree', P.state().mode === '' && P.state().people.length === 2); P.w.close(); }
  // 8. a year kept on a ring's page is 나
  { const P = await open('', { 'dg-year': '1967' }); ok('a year kept elsewhere stands as 나', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1967 }]) && P.text('#weh') === '1967년, 붉은 양의 해', P.text('#weh')); P.w.close(); }
  // 9. a tree that came by link
  { const P = await open('#we=%EC%97%84%EB%A7%88.1960-%EB%82%98.1984-%EC%95%84%EC%9D%B4.2016', { 'dg-we': '%EB%82%98.1990' });
    ok('a link shows its tree and says it came by link; the own tree is untouched', P.state().mode === 'got' && P.state().people.length === 3 && /링크로 받은 나무입니다\. 3명/.test(P.text('#webt')) && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1990', P.text('#webt'));
    await P.click('[data-act="new"]'); ok('내 나무 새로 만들기 starts an empty tree of one\'s own', P.state().people.length === 0 && P.state().mode === ''); P.w.close(); }
  { const P = await open('#we=%EC%97%84%EB%A7%88.1960-%EB%82%98.1984');
    await P.click('[data-act="keep"]'); ok('이 기기에 간직하기 keeps the received tree', P.state().mode === '' && P.w.localStorage.getItem('dg-we') === '%EC%97%84%EB%A7%88.1960-%EB%82%98.1984'); P.w.close(); }
  { const P = await open('#we=%3Cb%3E.1984-x.1700-..-%EC%95%84.20a6-' + 'a.1990-'.repeat(12)); ok('a broken or stuffed link is cut down to what a tree can hold', P.state().people.length <= 8 && P.state().people.every((p) => p.y >= 1900 && p.y <= 2026 && !/[<>]/.test(p.who)), JSON.stringify(P.state().people)); P.w.close(); }
  // 10. reduced motion: the example stands at once
  { const P = await open('', {}, { still: true }); await sleep(120); ok('reduced motion: the example stands without moving', P.state().mode === 'ex' && P.state().people.length === 5); P.w.close(); }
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
    ok('세우기: 짝 stands on that ring, the needle stops reading, and the tree is kept', JSON.stringify(P.state().people) === JSON.stringify([{ who: '나', y: 1984 }, { who: '짝', y: 1985 }]) && P.state().probe === null && P.text('#weh') === '우리 나이테' && !P.shown('#wep') && P.shown('#wei') && P.w.localStorage.getItem('dg-we') === '%EB%82%98.1984-%EC%A7%9D.1985', JSON.stringify(P.state()));
    let empty = 0; for (let y = 1900; y <= 2026 && !empty; y++) { P.w.DG_WE.read(y); if (!/이 해에 태어난 이름/.test(P.text('#wes'))) empty = y; }
    ok('a ring without a name: the needle says so', !empty || /띠이 나이테에는 아직 이름이 없습니다$/.test(P.text('#wes').replace(/ /g, '').replace('띠이나이테에는아직이름이없습니다', '띠이 나이테에는 아직 이름이 없습니다')), `${empty}: ${P.text('#wes')}`);
    await P.click('[data-act="lift"]'); ok('바늘 올리기: the heading is the tree\'s again', P.state().probe === null && P.text('#weh') === '우리 나이테' && !P.shown('#wep'), P.text('#weh'));
    P.w.DG_WE.read(2000); P.$('#we canvas').dispatchEvent(new P.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(20); ok('Esc lifts the needle too', P.state().probe === null); }
  // 11. 하루 한 문제
  { const P = await open('', { 'dg-we': '%EB%82%98.1984-%EC%A7%9D.1988' }); const q0 = P.state().quiz, opts = [...P.d.querySelectorAll('#wqo [data-y]')];
    ok('today\'s question stands with a name and four years, one of them its own', !!q0 && opts.length === 4 && q0.opts.includes(q0.y) && q0.done === null && P.text('#wqn') === q0.n && new Set(q0.opts).size === 4, JSON.stringify(q0));
    ok('before an answer: no result yet, and the line says what to do', !P.shown('#wqr') && /네 해 가운데 하나/.test(P.text('#wqs')));
    const wrong = opts.find((b) => +b.dataset.y !== q0.y); await P.click(wrong); const q1 = P.state().quiz, kept = JSON.parse(P.w.localStorage.getItem('dg-q'));
    ok('a wrong year: it says so with the right one, tells whose ring is nearest, and keeps the answer', q1.done === +wrong.dataset.y && /^아깝습니다\. \d{4}년에 [^.]+니다\. ([^.]+ 동갑입니다\. )?우리 나무/.test(P.text('#wqr')) && kept.p === +wrong.dataset.y && kept.s === 1, P.text('#wqr'));
    ok('after the answer: the years no longer take a press, the right one is marked, and there are two things to open', [...P.d.querySelectorAll('#wqo [data-y]')].every((b) => b.disabled) && P.d.querySelector('#wqo .on').dataset.y === String(q0.y) && P.d.querySelectorAll('#wqa a').length === 2 && !!P.d.querySelector(`#wqa a[href="./y/${q0.y}/"]`) && fs.existsSync(path.join(DIR, decodeURIComponent(P.d.querySelector('#wqa a').getAttribute('href')), 'index.html')), P.text('#wqa'));
    ok('first day: the line says a new name comes tomorrow', /^내일 새 이름이 옵니다\.$/.test(P.text('#wqs')), P.text('#wqs'));
    await P.click(opts[0]); ok('a second press changes nothing', P.state().quiz.done === +wrong.dataset.y); P.w.close(); }
  { const t = new Date(), iso = (add) => { const x = new Date(t); x.setDate(x.getDate() + add); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const P = await open('', { 'dg-q': JSON.stringify({ d: iso(-1), p: 1990, s: 3 }) }); ok('answered yesterday (3 days running): today is open and the line says the run goes on', P.state().quiz.done === null && /어제까지 3일을 이어서/.test(P.text('#wqs')), P.text('#wqs'));
    const right = [...P.d.querySelectorAll('#wqo [data-y]')].find((b) => +b.dataset.y === P.state().quiz.y); await P.click(right);
    ok('the right year: 맞았습니다, the run is 4 days, and with nobody on the tree it says how to get more', /^맞았습니다\./.test(P.text('#wqr')) && /나무에 사람을 올리면/.test(P.text('#wqr')) && /^4일째 이어서 풀었습니다/.test(P.text('#wqs')) && JSON.parse(P.w.localStorage.getItem('dg-q')).s === 4, `${P.text('#wqr')} / ${P.text('#wqs')}`); P.w.close();
    const Q = await open('', { 'dg-q': JSON.stringify({ d: iso(-3), p: 1990, s: 9 }) }); ok('a run broken by a missed day starts again', !/이어서/.test(Q.text('#wqs'))); await Q.click(Q.d.querySelector('#wqo [data-y]')); ok('and counts from one', JSON.parse(Q.w.localStorage.getItem('dg-q')).s === 1); Q.w.close();
    const R = await open('', { 'dg-q': '{broken' }); ok('a spoiled record is ignored', R.state().quiz.done === null); R.w.close(); }
  { const dom = new JSDOM(html), d = dom.window.document; ok('first HTML: the question of the build\'s day stands in words, with four years', !!d.querySelector('#wqn').textContent && d.querySelectorAll('#wqo [data-y]').length === 4, d.querySelector('#wq').textContent.replace(/\s+/g, ' ').slice(0, 90)); }
  console.log(errs.length ? `\n${errs.length} problem(s):\n` + errs.join('\n') : '\nall ok'); process.exit(errs.length ? 1 : 0);
})();
