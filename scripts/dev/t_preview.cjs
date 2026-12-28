// Dev: drive the assembled preview in a simulated DOM. It types years into the first screen, follows links,
// and then opens every page and checks that every link on it leads somewhere the preview holds.
// A simulated DOM is not a browser: it has no layout, no keyboard and no touch. This checks the logic, not the feel.
const { JSDOM, ResourceLoader } = require('jsdom'); const fs = require('fs'); const path = require('path');
const DIR = path.resolve(process.argv[2] || 'preview'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), BASE = 'https://preview.invalid/a/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fetched = [];
// the page's own files, served from the folder; nothing else is reachable
class Files extends ResourceLoader { fetch(url) { if (!url.startsWith(BASE)) return Promise.reject(new Error('outside: ' + url)); const rel = decodeURIComponent(url.slice(BASE.length).split('?')[0]) /* a second try asks under a fresh address (?again=...): the same file */; fetched.push(rel); const p = path.join(DIR, rel); return fs.existsSync(p) ? Promise.resolve(fs.readFileSync(p)) : Promise.reject(new Error('404 ' + rel)); } }
(async () => {
  const errs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', resources: new Files(), url: BASE + 'index.html', pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = function () { w.__into = this.id; };
      if (!w.CSS) w.CSS = {}; if (!w.CSS.escape) w.CSS.escape = (s) => s.replace(/[^\w-]/g, (c) => '\\' + c);
      w.matchMedia = () => ({ matches: false });
      w.addEventListener('error', (e) => errs.push(e.message));
    },
  });
  const w = dom.window, d = w.document;
  await new Promise((r) => (d.readyState === 'complete' ? r() : w.addEventListener('load', r)));
  const PV = w.DG_PV, home = d.getElementById('v-home'), view = d.getElementById('v-page'), input = d.querySelector('.yi-input'), go = d.getElementById('go'), yi = d.getElementById('yi'), txt = yi.querySelector('text.n9');
  const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!cond) errs.push('FAIL ' + name); };
  const type = async (digits, gap = 30) => { input.dispatchEvent(new w.Event('focus')); let v = ''; for (const ch of digits) { v += ch; input.value = v; input.dispatchEvent(new w.Event('input')); await sleep(gap); } };
  const shown = () => (home.hidden ? view.querySelector('main')?.dataset.year || view.querySelector('main')?.dataset.page || view.querySelector('h1')?.textContent || 'page' : 'home');
  const click = async (a) => { a.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await sleep(80); };

  ok('field starts empty, no maxlength', input.value === '' && !input.hasAttribute('maxlength'));
  // 0. a first visit: the digits are an example. The line beside the question says so, and the capsule asks for a year instead of opening 1998
  { const hint = d.getElementById('yh'), boxes = [...yi.querySelectorAll('rect')]; let focused = 0; input.addEventListener('focus', () => { focused++; });
    ok('first visit: the hint beside the question shows', !hint || hint.getAttribute('visibility') === 'visible', hint ? hint.getAttribute('visibility') : 'no hint drawn');
    await click(go); ok('first visit: the capsule puts the cursor in the field and stays on the first screen', shown() === 'home' && focused === 1 && (!boxes.length || boxes[0].classList.contains('cur')), `shown=${shown()} focused=${focused}`);
    input.dispatchEvent(new w.Event('blur')); ok('leaving the field takes the mark off the boxes', !boxes.some((b) => b.classList.contains('cur'))); }
  // 1. the reported case: 1984 on the first screen
  await type('1984'); ok('fourth digit shows 1984', txt.textContent === '1984' && !go.classList.contains('off'));
  await sleep(520);
  ok('typing 1984 opens the 1984 ring', shown() === '1984', `shown=${shown()} hash=${w.location.hash} bg=${d.documentElement.style.background}`);
  ok('home is hidden, not removed', home.hidden && !!d.getElementById('yi'));
  // 2. cross to a neighbour ring by its link, then to the 띠동갑 slice, then home
  await click(view.querySelector('a[href="../../y/1985/"]')); await sleep(60); ok('link to 1985 opens 1985', shown() === '1985' && w.location.hash === '#y1985');
  await PV.open('y/1998/'); await click(view.querySelector('a[href="#ddi"]')); ok('#ddi jumps inside the page', shown() === '1998' && w.__into === 'ddi');
  await click(view.querySelector('a[href="card.png"]')); ok('the card link shows the card', PV.at() === 'y/1998/card.png' && view.querySelector('img')?.getAttribute('src') === 'c/1998.png');
  await click(view.querySelector('.pv-card a')); ok('and leads back to its ring', shown() === '1998');
  await click(view.querySelector('a[href="../../"]')); ok('첫 화면 goes home', shown() === 'home' && w.location.hash === '#home' && view.innerHTML === '');
  ok('home remembers 1984 in the field', txt.textContent === '1984' && /y\/1984\/$/.test(go.getAttribute('href')));
  ok('and the hint has gone: the year is the visitor\'s own now', d.getElementById('yh')?.getAttribute('visibility') !== 'visible');
  // 3. the capsule alone, a year before the first ring, a year that has not grown, a half-typed year
  await click(go); ok('capsule opens the remembered year', shown() === '1984'); await PV.open('');
  await type('1850'); await sleep(520); ok('1850 opens the pith', /고갱이/.test(shown()), shown()); await PV.open('');
  await type('2031'); ok('2031 is refused and says why', yi.classList.contains('bad') && go.classList.contains('off') && /2031년은 아직 자라지 않았(어요|습니다)/.test(d.getElementById('yn')?.textContent || '') && d.getElementById('yq').classList.contains('out'), d.getElementById('yn')?.textContent);
  ok('the refused year empties the field at once, so the next key starts afresh', input.value === '');
  await sleep(2500); ok('then the field goes back to the last good year, and the line goes with it', txt.textContent === '1850' && !go.classList.contains('off') && shown() === 'home' && !d.getElementById('yn') && !d.getElementById('yq').classList.contains('out'));
  await type('20'); ok('two digits: capsule is off', txt.textContent === '20' && go.classList.contains('off')); input.dispatchEvent(new w.Event('blur')); ok('leaving the field restores the year', txt.textContent === '1850' && !go.classList.contains('off'));
  await type('１９９８'); await sleep(520); ok('full-width digits count', shown() === '1998', shown()); 
  // 4. back by the address hash
  w.location.hash = '#y2021'; await sleep(120); ok('hash change opens that page', shown() === '2021');
  // a page file that is missing: the preview says so and stays where it was
  fs.renameSync(path.join(DIR, 'p/y1901.js'), path.join(DIR, 'p/y1901.js.off')); await PV.open('y/1901/'); fs.renameSync(path.join(DIR, 'p/y1901.js.off'), path.join(DIR, 'p/y1901.js'));
  ok('a page that fails to load leaves the old page and says so', shown() === '2021' && /불러오지 못했습니다/.test(d.querySelector('.pv-toast')?.textContent || ''));
  await PV.open('y/1901/'); ok('and a second try works', shown() === '1901');
  // 이름 찾기 inside the preview: the page comes in after the script ran, and its names come from a file beside the page files
  await PV.open('find/'); { const fi = view.querySelector('#fi'), one = JSON.parse(d.getElementById('pv-data').textContent).names[0];
    fi.dispatchEvent(new w.Event('focus')); fi.value = '1998'; fi.dispatchEvent(new w.Event('input')); await sleep(500);
    ok('이름 찾기: a year offers its ring', /y\/1998\/$/.test(view.querySelector('#fr li a')?.getAttribute('href') || ''), view.querySelector('#fs')?.textContent);
    fi.value = '스타크'; fi.dispatchEvent(new w.Event('input')); await sleep(300);
    const n = view.querySelectorAll('#fr li').length, first = view.querySelector('#fr li a.nm');
    ok('이름 찾기: a typed name is found', n > 0 && /스타크/.test(first?.textContent || ''), `${n} results, first ${first?.textContent}; ${view.querySelector('#fs')?.textContent}`);
    { const gr = [...view.querySelectorAll('#fr li:first-child .mt a.x')].map((a) => a.getAttribute('href') || ''); ok('이름 찾기: a found name has its GenRank page and its category page there', gr.some((h) => /^https:\/\/www\.genrank\.com\/ko-kr\/e\/.+/.test(h)) && gr.some((h) => /^https:\/\/www\.genrank\.com\/ko-kr\/c\/.+/.test(h)), gr.join(' ').slice(0, 160)); }
    ok('이름 찾기: the line under the field is quiet once the names are in', view.querySelector('#fl').hidden && view.querySelector('#fl').dataset.state === 'done', view.querySelector('#fl').dataset.state);
    fi.value = 'zzzzqqq'; fi.dispatchEvent(new w.Event('input')); await sleep(300); ok('이름 찾기: a name that is not on the tree says so', view.querySelectorAll('#fr li').length === 0 && /없습니다/.test(view.querySelector('#fs')?.textContent || ''));
    fi.value = '스타크'; fi.dispatchEvent(new w.Event('input')); await sleep(300); await click(view.querySelector('#fr li a.nm')); await sleep(80); ok('이름 찾기: a result opens its name page', /^n\//.test(PV.at()) && !!one, PV.at()); }
  // under a year's names: another name of the ring, another year set beside this one, the year kept, and the first screen saying so
  await PV.open('y/1998/'); {
    const pick = view.querySelector('#pick'), pk = view.querySelector('#pk'), a0 = pick.querySelector('.nm').textContent;
    ok('뽑기: the button shows once the script has looked at the page', !pk.hidden);
    await click(pk); const a1 = pick.querySelector('.nm').textContent; await click(pk); const a2 = pick.querySelector('.nm').textContent;
    ok('뽑기: another name each time, with its page here and its page on GenRank', a0 !== a1 && a1 !== a2 && /^\.\.\/\.\.\/n\//.test(pick.querySelector('.nm').getAttribute('href')) && /^https:\/\/www\.genrank\.com\/ko-kr\/[ec]\//.test(pick.querySelector('.mt a').getAttribute('href')), `${a0} > ${a1} > ${a2}`);
    // the card under the pick: this DOM has no canvas, so the card cannot be drawn. The frame says so and offers to try again, and its button still opens the ring's static card
    { const fig = pick.querySelector('.cardf'), st = fig.querySelector('.st'); await sleep(200);
      ok('카드: a card that cannot be drawn says so, with a button that tries again', st.dataset.state === 'fail' && !st.hidden && /그리지 못했습니다/.test(st.textContent) && /다시 그리기/.test(st.querySelector('button.again')?.textContent || ''), `${st.dataset.state}: ${st.textContent}`);
      await click(st.querySelector('button.again')); await sleep(120); ok('카드: the button tries again (and says so again when it fails again)', st.dataset.state === 'fail' && !!st.querySelector('button.again'), st.dataset.state);
      ok('카드: the pick names both of its GenRank pages', /\/ko-kr\/c\//.test(pick.querySelector('.mt .gr a')?.getAttribute('href') || '') && /\/ko-kr\/[ec]\//.test(pick.querySelectorAll('.mt .gr a')[1]?.getAttribute('href') || '')); }
    const ci = view.querySelector('#ci'), co = view.querySelector('#co'), cmp = (v) => { ci.value = v; ci.dispatchEvent(new w.Event('input')); return co.textContent.replace(/\s+/g, ' '); };
    ok('견주기 1938: sixty years on, 환갑', /1938년생이 60해 먼저 태어났습니다/.test(cmp('1938')) && /환갑/.test(co.textContent), co.textContent);
    ok('견주기 1986: twelve years, 띠동갑', /12해 먼저/.test(cmp('1986')) && /호랑이띠/.test(co.textContent), co.textContent);
    ok('견주기 2031: says which years can be typed', /넣을 수 있습니다/.test(cmp('2031')), co.textContent);
    ok('견주기 19: half a year puts the first line back', /몇 년생인지 넣으면/.test(cmp('19')));
    cmp('1967'); await click(co.querySelector('a.cap')); ok('견주기: the capsule opens the other ring', shown() === '1967', shown());
    const keep = view.querySelector('#keep'); await click(keep); ok('기억해 두기: the button says the year is kept', /기억해 두었습니다/.test(keep.textContent) && w.localStorage.getItem('dg-year') === '1967', keep.textContent);
    await PV.open(''); const mine = d.getElementById('mine'); ok('the first screen opens on the kept year and says so', !mine.hidden && /1967년/.test(mine.textContent) && txt.textContent === '1967' && /y\/1967\/$/.test(mine.querySelector('a.cap')?.getAttribute('href') || ''), mine.textContent);
    await click(mine.querySelector('a.cap')); ok('and its capsule opens that ring', shown() === '1967', shown()); await PV.open('');
    // under the first screen: the kept ring takes the example ring's place (its names come from a file), with its own pick and its own way in
    await sleep(400); const np = d.getElementById('npick'), nwh = d.getElementById('nwh'), nwo = d.getElementById('nwo'), want = JSON.parse(fs.readFileSync(path.join(DIR, 'p/picks.js'), 'utf8').split('\n').find((l) => l.includes('"year":1967')).replace(/^self\.DG_PICK&&DG_PICK\(|\);$/g, ''));
    ok('first page: the kept ring stands under the first screen', /1967년생이라면/.test(nwh.textContent) && np.querySelector('.nm').textContent === want.names[0][0] && /y\/1967\/$/.test(nwo.getAttribute('href')) && /기억해 둔 1967년/.test(d.getElementById('nwl').textContent) && d.getElementById('nws').hidden, `${nwh.textContent} | ${np.querySelector('.nm').textContent} | ${d.getElementById('nwl').textContent}`);
    if (want.names.length > 1) { const a0 = np.querySelector('.nm').textContent; await click(d.getElementById('npk')); ok('first page: 다른 동갑 뽑기 draws another name of that ring', np.querySelector('.nm').textContent !== a0 && want.names.some((x) => x[0] === np.querySelector('.nm').textContent), `${a0} > ${np.querySelector('.nm').textContent}`); }
    // the names born today, and the day's buttons: the file of every day fails once, says so, and comes on the second try
    const tdh = d.getElementById('tdh'), tds = d.getElementById('tds'), next = d.querySelector('#tdb [data-step="1"]'), back = d.querySelector('#tdb [data-step="0"]'), h0 = tdh.textContent;
    ok('first page: the day buttons show once the script has looked', !next.hidden && back.hidden, `next hidden=${next.hidden}`);
    if (h0 === d.getElementById('tdh').textContent && tds.dataset.state !== 'done') {      // the test runs on the day of the build: nothing has been fetched yet
      fs.renameSync(path.join(DIR, 'days.js'), path.join(DIR, 'days.js.off')); await click(next); await sleep(300); fs.renameSync(path.join(DIR, 'days.js.off'), path.join(DIR, 'days.js'));
      ok('오늘 태어난 이름: a file that does not come says so, with a button that tries again', tds.dataset.state === 'fail' && /불러오지 못했습니다/.test(tds.textContent) && !!tds.querySelector('button.again'), `${tds.dataset.state}: ${tds.textContent}`);
      await click(tds.querySelector('button.again')); await sleep(300);
    } else { await click(next); await sleep(300); }
    ok('오늘 태어난 이름: the next day comes, with its own heading', tds.dataset.state === 'done' && tds.hidden && tdh.textContent !== h0 && !/^오늘/.test(tdh.textContent) && !back.hidden, `${tds.dataset.state}: ${h0} > ${tdh.textContent}`);
    { const li = d.querySelector('#tdr li'); ok('오늘 태어난 이름: a name of that day has its page, its ring and both GenRank pages', !li || (/^(\.\/)?n\//.test(li.querySelector('.nm').getAttribute('href')) && /^(\.\/)?y\/\d{4}\/$/.test(li.querySelector('.mt > span:last-child a').getAttribute('href')) && /\/ko-kr\/[ce]\//.test(li.querySelector('.gr a')?.getAttribute('href') || '')), li ? li.textContent.slice(0, 80) : d.getElementById('tdm').textContent); }
    await click(back); await sleep(100); ok('오늘 태어난 이름: 오늘로 comes back to today', /^오늘/.test(tdh.textContent) && back.hidden, tdh.textContent);
  }
  // 5. every page, every link
  const keys = ['home', ...Array.from({ length: 127 }, (_, i) => 'y' + (1900 + i)), ...fs.readdirSync(path.join(DIR, 'p')).filter((f) => /^k-/.test(f)).map((f) => f.replace('.js', '')), 'pith', 'about', 'find', 'found'];
  const data = JSON.parse(d.getElementById('pv-data').textContent); data.names.forEach((_, i) => keys.push('n' + i)); data.cards.forEach((y) => keys.push('c' + y));
  let links = 0, inner = 0, ics = 0; const ext = new Map(), bad = [], idsOf = new Map();
  const ids = async (key) => { if (!idsOf.has(key)) { await PV.open(PV.pathOf(key)); idsOf.set(key, new Set([...(home.hidden ? view : home).querySelectorAll('[id]')].map((e) => e.id))); } return idsOf.get(key); };
  for (const key of keys) {
    await PV.open(PV.pathOf(key)); if (PV.at() !== PV.pathOf(key)) { bad.push(`${key}: did not open`); continue; }
    const scope = home.hidden ? view : home;
    for (const img of scope.querySelectorAll('img')) if (!fs.existsSync(path.join(DIR, img.getAttribute('src')))) bad.push(`${key}: picture ${img.getAttribute('src')} missing`);
    const todo = [...scope.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const href of todo) {
      links++; const to = PV.resolve(href);
      if (!to) { const h = new URL(href).host; ext.set(h, (ext.get(h) || 0) + 1); continue; }
      inner++; const k = PV.keyOf(to.path); if (!k) { if (/\.ics$/.test(to.path)) { ics++; continue; } bad.push(`${key}: ${href} leads nowhere`); continue; }      // the calendar file is not in the preview: the shell says so in a toast
      if (to.hash && !(await ids(k)).has(to.hash)) bad.push(`${key}: ${href} has no #${to.hash}`);
      if (PV.at() !== PV.pathOf(key)) await PV.open(PV.pathOf(key));
    }
  }
  ok(`all ${keys.length} pages open; ${links} links, ${inner} inside the site, none broken`, bad.length === 0, bad.slice(0, 12).join(' | '));
  console.log(`calendar files, which the preview does not carry: ${ics} links`);
  console.log('links to other sites:', [...ext].map(([h, n]) => `${h} ${n}`).join(', '));
  console.log('files fetched:', new Set(fetched).size, '| errors:', errs.length ? errs : 'none');
  process.exit(errs.length ? 1 : 0);
})();
