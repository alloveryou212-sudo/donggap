// Drives the first screen in a simulated DOM (no layout): a year, the needle, another person's twenty, the question sent, the answer back.
// usage: node remake/test.cjs
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const DIR = __dirname, html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').replace('<script src="data.js"></script>', `<script>${fs.readFileSync(path.join(DIR, 'data.js'), 'utf8')}</script>`).replace('<script src="app.js"></script>', `<script>${fs.readFileSync(path.join(DIR, 'app.js'), 'utf8')}</script>`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!cond) bad++; };
function open(hash = '', store = {}) {
  const errs = []; const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://site.invalid/donggap/' + hash, pretendToBeVisual: true,
    beforeParse(w) { w.matchMedia = () => ({ matches: true }); w.scrollTo = () => {}; for (const [k, v] of Object.entries(store)) w.localStorage.setItem(k, v); w.addEventListener('error', (e) => errs.push(String(e.error || e.message))); } });
  const w = dom.window, d = w.document, $ = (s) => d.querySelector(s), text = (s) => ($(s) ? $(s).textContent.replace(/\s+/g, ' ').trim() : null);
  const type = (sel, v) => { const i = $(sel); i.value = v; i.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const click = (sel) => (typeof sel === 'string' ? $(sel) : sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  return { w, d, $, text, type, click, errs, st: () => w.DG_REC.state(), shown: (s) => !!$(s) && !$(s).closest('[hidden]') };
}
(async () => {
  { const P = open(); ok('first visit: the question, the field, sixty idle rings, nothing else', P.text('#h') === '몇 년생이세요?' && P.shown('#y') && !P.shown('#now') && !P.shown('#ask') && P.d.querySelectorAll('#rings .ring').length === 60 && P.errs.length === 0, P.errs.join('|'));
    ok('first visit: three facts counted from the data stand in words', P.d.querySelectorAll('#fl li').length === 4 && /한국 영화 \d+편 가운데 \d{4}년보다 앞선 영화는 \d+편/.test(P.text('#fl')) && /스무 살 무렵이 가장 많이 남은 사람은 \d{4}년생/.test(P.text('#fl')), P.text('#fl').slice(0, 200));
    P.type('#y', '1984'); await sleep(30);
    const s = P.st(); ok('1984: the record has 43 rings and the needle stands at twenty', s.birth === 1984 && s.max === 42 && s.age === 20 && P.d.querySelectorAll('#rings .ring').length === 43, JSON.stringify(s));
    ok('1984: the headline names the year of twenty and the line counts its names', P.text('#h') === '스무 살이던 2004년' && /^AI가 지금도 추천하는 그해의 이름은 \d+개예요\.$/.test(P.text('#s')), `${P.text('#h')} / ${P.text('#s')}`);
    const rows = [...P.d.querySelectorAll('#nm li')]; ok('1984: six names of 2004, each linked to its GenRank page with its rank beside it', rows.length === 6 && rows.every((li) => /^https:\/\/www\.genrank\.com\/ko-kr\/(e|c)\//.test(li.querySelector('a').href) && /2004년 .+ · AI 추천 .+ \d+위/.test(li.querySelector('.m').textContent)), rows.map((li) => li.textContent).join(' | ').slice(0, 300));
    ok('1984: the names shown first are of different kinds', new Set(rows.map((li) => li.querySelector('.k').textContent)).size >= 4);
    ok('1984: the band on the record says the age, the year and a name', /^스무 살 · 2004 甲申 · .+/.test(P.text('#btp')), P.text('#btp'));
    ok('1984: the line about the years around twenty counts them and this week\'s comings and goings', /내 스무 살 무렵\(열다섯에서 스물다섯, 1999년부터 2009년\)에 나온 것 가운데 AI가 지금도 추천하는 이름은 [\d,]+개예요\. 이번 주에 \d+개가 새로 들고 \d+개가 빠졌어요\./.test(P.text('#yo')), P.text('#yo'));
    P.click('#jump button[data-a="0"]'); ok('태어난 해: the names born the same year, and the people', P.st().age === 0 && P.text('#h') === '태어난 1984년' && /같은 해에 태어난 사람 \d+명/.test(P.text('#nm')), P.text('#h'));
    P.click('#up'); ok('+ moves one year', P.st().age === 1 && P.text('#h') === '한 살이던 1985년');
    P.click('#jump button[data-a="42"]'); ok('올해: the last ring', P.st().age === 42 && /^올해, 마흔두 살$/.test(P.text('#h')), P.text('#h'));
    P.click('#jump button[data-a="20"]'); P.click('#more'); ok('나머지 보기 shows every name of the year', P.d.querySelectorAll('#nm li').length > 6 && !P.shown('#more'));
    // another person's twenty
    ok('the question about another person stands under my record', P.shown('#ask') && P.$('#ay').placeholder === '1956');
    P.type('#ay', '1960'); await sleep(10);
    ok('엄마 1960: her twenty, the count, and the two numbers side by side', /엄마가 스무 살이던 1980년/.test(P.text('#vs')) && /뿐이에요/.test(P.text('#vs')) && P.d.querySelectorAll('#vs .pair p').length === 2 && /내 쪽이 [\d.]+배 많아요\. AI가 덜 아는 엄마의 스무 살은 엄마가 알아요\./.test(P.text('#vs')), P.text('#vs').slice(0, 400));
    P.click('#peek'); await sleep(30);
    const a = P.st(); ok('받는 화면 미리 보기: her record, the needle at twenty, the question to her', a.mode === 'ask' && a.birth === 1960 && a.age === 20 && a.who === '엄마' && P.text('#h') === '스무 살이던 1980년, 뭐가 기억나세요?' && /보낸 사람이 엄마의 스무 살을 물었어요/.test(P.text('#s')) && P.shown('#wr') && !P.shown('#f') && !P.shown('#ask'), `${JSON.stringify(a)} ${P.text('#h')} / ${P.text('#s')}`);
    const m = P.d.querySelectorAll('.memo'); m[0].value = '조용필 창밖의 여자'; m[0].dispatchEvent(new P.w.Event('input', { bubbles: true }));
    ok('what she types goes onto the record and under it', /조용필 창밖의 여자/.test(P.text('#btp')) && /엄마가 기억하는 1980년\s*조용필 창밖의 여자/.test(P.text('#mem')), P.text('#btp') + ' / ' + P.text('#mem'));
    P.$('#wf').dispatchEvent(new P.w.Event('submit', { bubbles: true, cancelable: true })); await sleep(30);
    ok('돌려보내기 writes an address that carries the year, the name she is called by and her words', P.shown('#sheet') && /#re=1960&who=%EC%97%84%EB%A7%88&from=1984&m=/.test(P.$('#sheet input').value), P.$('#sheet input') && P.$('#sheet input').value);
    const back = P.$('#sheet input').value.split('#')[1]; ok('nothing threw along the way', P.errs.length === 0, P.errs.join('|'));
    const Q = open('#' + back); await sleep(30);
    ok('the answer that came back: her words on her record', Q.st().mode === 're' && Q.st().mem[0] === '조용필 창밖의 여자' && Q.text('#h') === '엄마의 스무 살, 1980년' && /엄마가 적어 보낸 것이 판 위에 올라갔어요/.test(Q.text('#s')) && /조용필 창밖의 여자/.test(Q.text('#mem')) && Q.errs.length === 0, `${Q.text('#h')} / ${Q.text('#s')} ${Q.errs.join('|')}`); }
  { const P = open('#y=1984'); await sleep(30); ok('with a record on, the large field has made way and a small button brings it back', !P.shown('#f') && P.shown('#again') && P.text('#again') === '다른 해 넣기'); P.click('#again'); await sleep(20); ok('다른 해 넣기: the question and the empty field again, nothing kept', P.st().birth === null && P.shown('#f') && P.text('#h') === '몇 년생이세요?' && P.w.localStorage.getItem('dg-rec') === null && !P.shown('#now'), P.text('#h')); }
  { const P = open('#y=2015'); await sleep(30); ok('a child of eleven: the needle stops at this year, not at twenty', P.st().age === 11 && P.text('#h') === '올해, 열한 살' && P.errs.length === 0, P.text('#h') + P.errs.join('|')); }
  { const P = open('#y=1931'); await sleep(30); ok('1931: ninety-five rings, twenty was 1951, an empty year says so', P.st().max === 95 && P.text('#h') === '스무 살이던 1951년' && /개예요\.|없어요\./.test(P.text('#s')) && P.errs.length === 0, P.text('#s')); }
  { const P = open(); P.type('#y', '1850'); ok('a year out of range says what can be typed', P.shown('#ye') && /1900년부터 2026년까지/.test(P.text('#ye')) && P.st().birth === null); }
  { const P = open('', { 'dg-rec': '1990' }); await sleep(30); ok('a second visit opens the record that was kept on this device', P.st().birth === 1990 && P.st().age === 20 && P.text('#h') === '스무 살이던 2010년'); }
  { const P = open('#ask=1960&who=%3Cb%3Ex&from=1984'); await sleep(20); ok('a name in the address is plain text, never markup', !P.d.querySelector('#h b') && P.errs.length === 0, P.text('#h')); }
  console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0);
})();
