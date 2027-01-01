// 한류 나이테, 생일 자정: at 0:00 Korean time on a star's birthday this year's ring closes round the tree and becomes theirs.
// Everything happens on this device: the people and the tree come in one file, a fan's nickname and birth year stay in localStorage
// (or travel in the link a fan chooses to send), and the moment is told by the clock, so no record has to be gathered anywhere.
import { famOf, gz, scaleOf, drawTree, drawCard } from './draw.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } } };
const reduced = Q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const DAY = 86400e3, KST = 9 * 3600e3, WRAP = reduced ? 500 : 7000, COUNT = 10e3, FANLIGHT = reduced ? 300 : 1600;
let LANG = Q.get('lang') || store.get('dg-lang') || ((navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en');

// ---------- words
const KOR_NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], KOR_TEN = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
const adj99 = (n) => (n === 20 ? '스무' : KOR_TEN[Math.floor(n / 10)] + KOR_NUM[n % 10]);
const numAdj = (n) => (n <= 0 ? '' : n === 1 ? '첫' : n >= 100 ? '백' + (n > 100 ? adj99(n - 100) : '') : adj99(n));      // 서른두 (번째)
const numCount = (n) => (n === 1 ? '한' : numAdj(n));                                                                     // 서른한 (테)
const ordEn = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const T = {
  ko: {
    title: '동갑내기: 생일 자정에 나이테가 한 줄 둘러지는 나무', langBtn: 'EN', langLabel: 'Show this page in English',
    kNext: '다음 생일 자정', kToday: '오늘, 나이테가 한 줄 는 이름', kPrev: '미리 보기', kNow: '지금',
    when: (m, d) => `${m}월 ${d}일 0시 (한국 시각)`, local: (t) => `내 시각으로는 ${t}`, left: '남음', day: '일',
    before: (a, b) => `지금은 ${numCount(a)} 테. 자정에 ${numAdj(b)} 번째 나이테가 둘러져요.`, after: (b) => `${numAdj(b)} 번째 나이테가 둘러졌어요.`, ringNth: (b) => `${numAdj(b)} 번째`,
    mine: (fan, y, k, star) => (k === 0 ? `${fan}의 자리는 ${y}년 테. ${star}의 테와 같은 테예요.` : k > 0 ? `${fan}의 자리는 ${y}년 테. ${star}의 테에서 ${numCount(k)} 테 안쪽이에요.` : `${fan}의 자리는 ${y}년 테. ${star}의 테에서 ${numCount(-k)} 테 바깥이에요.`),
    ai: (n, k, m, six) => `이번 주 AI 답 ${n}편 가운데 ${k}편이 부른 이름이에요. AI ${six}곳 중 ${m}곳.`, aiRank: '이번 주 GenRank 순위에 오른 이름이에요.', aiGroup: (g) => `${g} 멤버예요. 이번 주 GenRank에 오른 그룹이에요.`, aiNone: '이번 주 AI 답에 나온 이름은 아니에요. 생일은 공개 자료에서 확인했어요.', see: 'GenRank에서 보기',
    bPrev: '미리 보기', bAgain: '다시 보기', bBack: '돌아가기', bPrevLong: '자정 미리 보기', bAgainLong: '자정 다시 보기', bBackLong: '지금으로 돌아가기', said: (b) => `${numAdj(b)} 번째 나이테`, bMe: '내 자리 넣기', bMeEdit: '내 자리 고치기', bFind: '다른 이름 찾기', bCard: '오늘의 그림 받기', bCardPrev: '그림 미리 보기',
    same: '같은 날', more: (n) => ` 외 ${n}명`, src: (w) => `부른 횟수의 출처: GenRank.com · ${w} 주 측정. 이름과 생일: Wikidata.`,
    note: '비공식 팬 나무예요. 본인이나 소속사와는 관계없어요. 별명과 태어난 해는 이 기기에만 둬요. 자정은 한국 시각이에요.',
    loading: '나무를 불러오는 중이에요.', slow: '조금 오래 걸리고 있어요.', fail: '나무를 불러오지 못했어요.', retry: '다시 받기', close: '닫기',
    meT: '내 자리 넣기', meP: '별명과 태어난 해만 받아요. 이 기기에만 두고 어디로도 보내지 않아요.', nick: '별명', nickPh: '열두 자까지', year: '태어난 해', save: '이 테에 서기', remove: '내 자리 지우기', bad: (y) => `1900년부터 ${y}년 사이로 적어 주세요.`, needNick: '별명을 적어 주세요.',
    findT: '이름 찾기', findPh: '이름, 그룹, 로마자', findHint: (n) => `${n.toLocaleString('ko-KR')}명이 나무에 서 있어요. 점이 붙은 이름은 이번 주 AI 답이나 GenRank 순위에 나온 이름이에요.`, none: '찾는 이름이 없어요. 생일이 날짜까지 확인된 사람만 서 있어요.', bd: (m, d) => `${m}월 ${d}일`,
    cardT: (s, b) => `${s}, ${numAdj(b)} 번째 나이테`, cardReal: '오늘(한국 시각) 하루만 받을 수 있는 그림이에요.', cardPrev: '미리 본 그림이에요. 진짜 그림은 생일 당일(한국 시각)에만 받을 수 있어요.', cardSave: '그림 저장', cardShare: '그림 보내기', cardLink: '이어 심는 링크 복사', copied: '복사했어요', linkNote: '링크에는 별명과 태어난 해가 그대로 들어가요.',
    cKicker: (b) => `${numAdj(b)} 번째 나이테`, cDate: (y, m, d) => `${y}. ${m}. ${d}. 0시`, cZone: '한국 시각', cFan: (fan, y) => `${fan} · ${y}년 테에 서 있었음`, cAi: (n, k) => `이번 주 AI 답 ${n}편 가운데 ${k}편이 부른 이름`, cSrc: (w) => `출처: GenRank.com · ${w} 주 · 이름과 생일: Wikidata`, cNote: '비공식 팬 그림 · 본인, 소속사와 관계없음', stamp: '미리 보기',
    tree: (s, y, a) => `${s}의 나무. ${y}년 테에 서 있고 지금 ${a}테예요.`, week: (m, d) => `${m}월 ${d}일`,
  },
  en: {
    title: 'Donggap: the ring that closes at birthday midnight', langBtn: '한국어', langLabel: '이 화면을 한국어로 보기',
    kNext: 'Next birthday midnight', kToday: 'Today, one more ring', kPrev: 'Preview', kNow: 'Now',
    when: (m, d) => `${MON[m - 1]} ${d}, 0:00 Korean time`, local: (t) => `${t} where you are`, left: 'to go', day: 'd',
    before: (a, b) => `${a} rings now. At midnight the ${ordEn(b)} ring closes.`, after: (b) => `The ${ordEn(b)} ring has closed.`, ringNth: (b) => `${ordEn(b)} ring`,
    mine: (fan, y, k, star) => (k === 0 ? `${fan} stands on the ${y} ring, the same ring as ${star}.` : k > 0 ? `${fan} stands on the ${y} ring, ${k} ${k === 1 ? 'ring' : 'rings'} inside ${star}'s.` : `${fan} stands on the ${y} ring, ${-k} ${k === -1 ? 'ring' : 'rings'} outside ${star}'s.`),
    ai: (n, k, m, six) => `Named in ${k} of ${n} AI answers this week, by ${m} of ${six} AI services (Korean questions).`, aiRank: 'In this week\'s GenRank rankings.', aiGroup: (g) => `A member of ${g}, a group in this week's GenRank rankings.`, aiNone: 'Not named in this week\'s AI answers. The birthday is from public data.', see: 'See on GenRank',
    bPrev: 'Preview', bAgain: 'Again', bBack: 'Back', bPrevLong: 'Preview the midnight', bAgainLong: 'Watch the midnight again', bBackLong: 'Back to now', said: (b) => `The ${ordEn(b)} ring`, bMe: 'Add my ring', bMeEdit: 'Change my ring', bFind: 'Find another name', bCard: 'Get today\'s picture', bCardPrev: 'Preview the picture',
    same: 'Same day', more: (n) => ` and ${n} more`, src: (w) => `Counts: GenRank.com, week of ${w}. Names and birthdays: Wikidata.`,
    note: 'An unofficial fan tree, not connected to the people named or their agencies. Your nickname and birth year stay on this device. Midnight is Korean time.',
    loading: 'Loading the tree.', slow: 'This is taking a while.', fail: 'The tree did not load.', retry: 'Try again', close: 'Close',
    meT: 'Add my ring', meP: 'Only a nickname and a birth year. They stay on this device and are sent nowhere.', nick: 'Nickname', nickPh: 'up to 12 letters', year: 'Birth year', save: 'Stand on this ring', remove: 'Remove my ring', bad: (y) => `A year from 1900 to ${y}, please.`, needNick: 'Please write a nickname.',
    findT: 'Find a name', findPh: 'name or group', findHint: (n) => `${n.toLocaleString('en-US')} people stand on the tree. A dot marks a name in this week's AI answers or GenRank rankings.`, none: 'No such name. Only people whose birthday is known to the day stand here.', bd: (m, d) => `${MON[m - 1]} ${d}`,
    cardT: (s, b) => `${s}, the ${ordEn(b)} ring`, cardReal: 'This picture can be had today only (Korean time).', cardPrev: 'A preview. The real picture can be had only on the birthday (Korean time).', cardSave: 'Save the picture', cardShare: 'Send the picture', cardLink: 'Copy a link to plant on', copied: 'Copied', linkNote: 'The link carries the nickname and birth year as they are.',
    cKicker: (b) => `The ${ordEn(b)} ring`, cDate: (y, m, d) => `${MON[m - 1]} ${d}, ${y}, 0:00`, cZone: 'Korean time', cFan: (fan, y) => `${fan} stood on the ${y} ring`, cAi: (n, k) => `Named in ${k} of ${n} AI answers this week`, cSrc: (w) => `Source: GenRank.com, week of ${w} · Names and birthdays: Wikidata`, cNote: 'Unofficial fan picture · not connected to the person or agency', stamp: 'PREVIEW',
    tree: (s, y, a) => `${s}'s tree: standing on the ${y} ring, ${a} rings now.`, week: (m, d) => `${MON[m - 1]} ${d}`,
  },
};
const t = () => T[LANG];

// ---------- time: Korean midnight, told by the server's clock when it can be read
let skew = 0, shift = 0, pv = null;      // pv: a preview of a midnight { at, t0, from }
const realNow = () => Date.now() + skew + shift;
const clock = () => (pv ? pv.from + (performance.now() - pv.t0) : realNow());
const kst = (ms) => { const d = new Date(ms + KST); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const instOf = (md, Y) => { let m = +md.slice(0, 2), d = +md.slice(3); if (m === 2 && d === 29 && !leap(Y)) { m = 3; d = 1; } return Date.UTC(Y, m - 1, d) - KST; };      // born on Feb 29: Mar 1 in a common year
const nextOf = (md, now) => { const Y = kst(now).y; const at = instOf(md, Y); return now >= at + DAY ? instOf(md, Y + 1) : at; };
if (Q.get('now')) { const v = Date.parse(Q.get('now')); if (!Number.isNaN(v)) shift = v - Date.now(); }
const VIRTUAL = shift !== 0;      // a clock that was set by hand shows only previews

// ---------- data
let D = null, S = null, at = 0, fam = null, me = null, planted = [], fontsReady = false;
const F = { gothic: "'DG Gothic', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif", serif: "'DG Serif', serif", digits: "'DG Digits', 'DG Gothic', sans-serif" };
const nm = (r) => (LANG === 'en' ? r[1] || r[0] : r[0]), other = (r) => (LANG === 'en' ? (r[1] ? r[0] : '') : r[1] || ''), grp = (r) => (LANG === 'en' ? r[5] || r[4] || '' : r[4] || '');
const called = (r) => r[9] & 7, weight = (r) => (r[9] & 1 ? 4 : 0) + (r[9] & 4 ? 2 : 0) + (r[9] & 2 ? 1 : 0);
const cleanNick = (s) => Array.from(String(s || '').replace(/[<>&"'#=,\s]+/g, ' ').trim()).slice(0, 12).join('');
const parseFans = (s) => String(s || '').split(',').map((x) => { const i = x.lastIndexOf('.'); let n = ''; try { n = decodeURIComponent(x.slice(0, i)); } catch { n = ''; } return { n: cleanNick(n), y: +x.slice(i + 1) }; }).filter((p) => p.n && Number.isInteger(p.y) && p.y >= 1900 && p.y <= 2100).slice(0, 8);
const hash = () => new URLSearchParams(location.hash.replace(/^#/, ''));

async function load() {
  const st = $('state'); st.textContent = ''; const slow1 = setTimeout(() => { st.textContent = t().loading; }, 500), slow2 = setTimeout(() => { st.textContent = t().slow; }, 4000);
  try {
    const t0 = Date.now(), res = await fetch('./data.json', { cache: 'no-cache' }); if (!res.ok) throw new Error(String(res.status));
    const date = res.headers.get('date'); if (date && !Number.isNaN(Date.parse(date)) && res.headers.get('age') == null) { const mid = (t0 + Date.now()) / 2, off = Date.parse(date) + 500 - mid; if (Math.abs(off) > 90e3) skew = off; }      // a device clock more than a minute and a half off is set right
    D = await res.json();
  } catch (e) {
    clearTimeout(slow1); clearTimeout(slow2); st.textContent = t().fail + ' '; const b = document.createElement('button'); b.type = 'button'; b.textContent = t().retry; b.onclick = load; st.append(b); $('app').dataset.phase = 'fail'; return;
  }
  clearTimeout(slow1); clearTimeout(slow2); st.textContent = '';
  try { me = JSON.parse(store.get('dg-fan') || 'null'); if (me && !(me.n && me.y >= 1900)) me = null; } catch { me = null; }
  route(); addEventListener('hashchange', () => { pv = null; route(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fontsReady = true; paint(true); }); else fontsReady = true;
  tick(); setInterval(tick, 250);
}

// who stands large: the star in the link, or the next birthday among the names AI called (a birthday that is today comes first)
function pick(now) {
  let best = null;
  for (const r of D.stars) { if (!called(r)) continue; const a = nextOf(r[3], now); if (!best || a < best.a || (a === best.a && (weight(r) > weight(best.r) || (weight(r) === weight(best.r) && r[8] > best.r[8])))) best = { r, a }; }
  return best ? best.r : D.stars[0];
}
function route() {
  const h = hash(), id = h.get('s') || Q.get('s');
  S = (id && D.stars.find((r) => r[11] === id)) || pick(realNow());
  planted = parseFans(h.get('f') || Q.get('f'));
  at = nextOf(S[3], realNow()); fam = famOf(S[2]);
  const root = document.documentElement.style; root.setProperty('--field', fam.field); root.setProperty('--fg', fam.fg); root.setProperty('--dim', fam.dim); root.setProperty('--hi', fam.hi); root.setProperty('--hiText', fam.hiText); root.setProperty('--line', fam.line); root.setProperty('--deep', fam.tones[0]);
  document.querySelector('meta[name=theme-color]').setAttribute('content', fam.field);
  if (Q.has('preview')) startPreview(+Q.get('preview') || 5);
  words(); paint(true);
}

// ---------- the words on the page
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const setRow = (id, text) => { $(id).firstElementChild.textContent = text; };
function words() {
  const L = t(), b = kst(at), nth = b.y - S[2], name = nm(S);
  document.documentElement.lang = LANG; document.title = `${name} · ${L.title}`;
  $('lang').textContent = L.langBtn; $('lang').setAttribute('aria-label', L.langLabel);
  const h1 = $('name'); h1.textContent = name; const len = Array.from(name).reduce((a, c) => a + (/[\u3131-\uD79D]/.test(c) ? 1 : 0.56), 0); h1.className = len > 6.5 ? 'longer' : len > 4.2 ? 'long' : '';
  $('sub').textContent = [other(S), grp(S), D.occ[S[10]] && LANG === 'ko' ? D.occ[S[10]] : ''].filter(Boolean).join(' · ');
  const when = $('when'); when.textContent = L.when(b.m, b.d);
  const loc = new Date(at), same = loc.getTimezoneOffset() === -540;
  if (!same) { const f = new Intl.DateTimeFormat(LANG === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(loc); when.append(el('small', '', L.local(f))); }
  // what AI said of the name this week, with the link right beside it
  const ai = $('ai'); ai.textContent = '';
  const link = (href) => { const a = el('a', '', L.see + ' ↗'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  if (S[9] & 4 && D.answers) ai.append(L.ai(D.answers.n, S[7], S[8], D.answers.ais) + ' ', link(S[6] ? D.src + 'e/' + encodeURIComponent(S[6]) : D.src));
  else if (S[9] & 1) ai.append(L.aiRank + ' ', link(S[6] ? D.src + 'e/' + encodeURIComponent(S[6]) : D.src));
  else if (S[9] & 2) ai.append(L.aiGroup(grp(S)) + ' ', link(D.src));
  else ai.append(L.aiNone);
  setRow('bMe', me ? L.bMeEdit : L.bMe); setRow('bFind', L.bFind);
  // others born the same day, the names AI called first
  const o = $('others'); o.textContent = ''; const sameDay = D.stars.filter((r) => r[3] === S[3] && r !== S).sort((p, q) => weight(q) - weight(p) || p[2] - q[2]);
  if (sameDay.length) { o.append(L.same + ': '); sameDay.slice(0, 4).forEach((r, i) => { if (i) o.append(', '); const a = el('a', '', nm(r)); a.href = '#s=' + r[11]; o.append(a); }); if (sameDay.length > 4) o.append(L.more(sameDay.length - 4)); }
  const wk = /^\d{4}-(\d\d)-(\d\d)/.exec(D.week || ''); $('src').textContent = L.src(wk ? L.week(+wk[1], +wk[2]) : D.week); $('note').textContent = L.note;
  phaseWords(true);
}
let lastPhase = '', lastSec = -1;
function phaseNow() {
  const dt = clock() - at;
  if (dt < -COUNT) return { p: 'wait', dt }; if (dt < 0) return { p: 'count', dt }; if (dt < WRAP) return { p: 'wrap', dt }; if (dt < DAY) return { p: 'after', dt }; return { p: 'past', dt };
}
function phaseWords(force) {
  const L = t(), ph = phaseNow(), b = kst(at), nth = b.y - S[2], app = $('app');
  if (ph.p === 'past' && !pv) { at = nextOf(S[3], realNow()); return phaseWords(true); }      // the birthday is over: on to next year's
  const preview = !!pv || VIRTUAL;
  if (force || ph.p !== lastPhase) {
    app.dataset.phase = ph.p; app.dataset.preview = preview ? '1' : '';
    $('kicker').textContent = preview ? L.kPrev : ph.p === 'after' ? L.kToday : ph.p === 'wait' ? L.kNext : L.kNow;
    const cnt = $('count'), say = ph.p === 'after' || ph.p === 'wrap' ? L.after(nth) : L.before(nth - 1, nth);
    if (!force && lastPhase && ph.p === 'wrap' && !reduced) { setTimeout(() => { cnt.classList.add('swap'); setTimeout(() => { cnt.textContent = say; cnt.classList.remove('swap'); }, 650); }, WRAP - 900); } else cnt.textContent = say;
    const card = $('bCard'); card.hidden = ph.p !== 'after'; setRow('bCard', preview ? L.bCardPrev : L.bCard);
    setRow('bPrev', pv ? L.bBack : ph.p === 'after' ? L.bAgain : L.bPrev); $('bPrev').setAttribute('aria-label', pv ? L.bBackLong : ph.p === 'after' ? L.bAgainLong : L.bPrevLong);
    const mine = $('mine'); if (me) { mine.hidden = false; mine.textContent = L.mine(me.n, me.y, S[2] - me.y, nm(S)); } else mine.hidden = true;
    $('cv').setAttribute('aria-label', L.tree(nm(S), S[2], ph.p === 'after' || ph.p === 'wrap' ? nth : nth - 1));
    lastPhase = ph.p;
  }
  // the clock
  const c = $('clock'), big = $('big');
  if (ph.p === 'wait' || ph.p === 'count') {
    const left = Math.max(0, Math.ceil(-ph.dt / 1000));
    if (left !== lastSec || force) {
      lastSec = left; const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60), s = left % 60, p2 = (n) => String(n).padStart(2, '0');
      c.className = 'clock' + (d ? ' days' : ''); c.textContent = ''; if (d) c.append(String(d), el('span', 'u', L.day)); c.append(`${p2(h)}:${p2(m)}:${p2(s)}`, el('small', '', L.left));
      if (ph.p === 'count' && !reduced) { big.textContent = String(left); big.classList.add('on'); } else big.classList.remove('on');
    }
  } else { if (lastSec !== -2 || force) { lastSec = -2; c.className = 'clock said'; c.textContent = L.said(nth); } big.classList.remove('on'); }
}

// ---------- the tree
const cv = $('cv'), ctx = cv.getContext('2d');
let raf = 0, painted = '';
function paint(force) {
  if (!D || !S) return;
  const ph = phaseNow(), rect = cv.getBoundingClientRect(), w = Math.max(200, Math.round(rect.width)), dpr = Math.min(3, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); force = true; }
  const wrap = ph.p === 'wrap' ? ph.dt / WRAP : ph.p === 'after' ? 1 : 0, fanA = ph.p === 'after' ? Math.max(0, Math.min(1, (ph.dt - WRAP) / FANLIGHT)) : 0;      // after the ring has closed, the rings fans stand on take the light too
  const key = [w, dpr, S[11], LANG, ph.p, wrap.toFixed(4), fanA.toFixed(3), me ? me.n + me.y : '', planted.length, fontsReady].join('|'); if (!force && key === painted) return; painted = key;
  const b = kst(at), ny = b.y, fans = [...planted, ...(me ? [me] : [])].filter((f) => f.y <= ny), from = Math.min(S[2], ...fans.map((f) => f.y)), by = {};
  for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0];
  const open = { [S[2]]: 0.135, [ny]: 0.11 }; for (const f of fans) if (f.y !== S[2] && f.y !== ny) open[f.y] = 0.125;
  const R = w / 2 - 6, sc = scaleOf({ Y0: D.Y0, Y1: ny, from, by, open, R });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, w);
  const starLabel = nm(S), own = fans.filter((f) => f.y === S[2]).map((f) => f.n);
  drawTree(ctx, { cx: w / 2, cy: w / 2, fam, sc, star: { y: S[2], label: starLabel, sub: own.join(' · ') || null }, fans: fans.filter((f) => f.y !== S[2] && f.y !== ny).map((f) => ({ y: f.y, label: f.n, a: ph.p === 'after' ? fanA : 0 })), now: ny, wrap, ghost: ph.p === 'wait' || ph.p === 'count', nowLabel: t().ringNth(ny - S[2]), fonts: F });
}
function tick() { if (!D) return; phaseWords(false); const p = lastPhase; if ((p === 'wrap' || p === 'count' || (p === 'after' && phaseNow().dt < WRAP + FANLIGHT + 400)) && !raf) loop(); else paint(false); }
function loop() { raf = requestAnimationFrame(() => { raf = 0; phaseWords(false); paint(false); const ph = phaseNow(); if (ph.p === 'wrap' || ph.p === 'count' || (ph.p === 'after' && ph.dt < WRAP + FANLIGHT + 400)) loop(); }); }
addEventListener('resize', () => paint(true));

// ---------- a preview of the midnight, for those who cannot wait for it
function startPreview(sec = 5) {
  const a = nextOf(S[3], realNow()); at = a; pv = { at: a, t0: performance.now(), from: a - sec * 1000 }; lastPhase = ''; lastSec = -1; phaseWords(true); tick();
  const r = cv.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) cv.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });      // the whole tree in view for the moment
}
function stopPreview() { pv = null; at = nextOf(S[3], realNow()); lastPhase = ''; lastSec = -1; phaseWords(true); paint(true); }
$('bPrev').onclick = () => { if (pv) stopPreview(); else startPreview(reduced ? 1 : 5); };
$('lang').onclick = () => { LANG = LANG === 'ko' ? 'en' : 'ko'; store.set('dg-lang', LANG); lastPhase = ''; words(); paint(true); };

// ---------- sheets
const sheet = $('sheet'), shT = $('shT'), shB = $('shB'); let opener = null;
function openSheet(title, build) { opener = document.activeElement; shT.textContent = title; shB.textContent = ''; build(shB); setRow('shX', t().close); sheet.hidden = false; const f = shB.querySelector('input, button'); if (f) f.focus(); }
function closeSheet() { sheet.hidden = true; if (opener && opener.focus) opener.focus(); }
$('shX').onclick = closeSheet; sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
const rowBtn = (text, on, cls = '') => { const b = el('button', 'row ' + cls); b.type = 'button'; b.append(el('span', '', text), el('i', '', '→')); b.onclick = on; return b; };
const field = (label, attrs) => { const l = el('label', 'field'); l.append(el('span', '', label)); const i = document.createElement('input'); Object.assign(i, attrs); l.append(i); return [l, i]; };

// my place: a nickname and a birth year, kept on this device
$('bMe').onclick = () => openSheet(t().meT, (box) => {
  const L = t(), thisYear = kst(realNow()).y; box.append(el('p', '', L.meP));
  const [l1, nick] = field(L.nick, { type: 'text', maxLength: 12, placeholder: L.nickPh, value: me ? me.n : '', autocomplete: 'off', enterKeyHint: 'next' });
  const [l2, year] = field(L.year, { type: 'text', inputMode: 'numeric', maxLength: 4, placeholder: '1998', value: me ? String(me.y) : '', className: 'n', autocomplete: 'off', enterKeyHint: 'done' });
  const msg = el('p', '', ''); msg.setAttribute('role', 'alert');
  const save = () => { const n = cleanNick(nick.value), y = +String(year.value).replace(/\D/g, ''); if (!n) { msg.textContent = L.needNick; nick.focus(); return; } if (!(y >= 1900 && y <= thisYear)) { msg.textContent = L.bad(thisYear); year.focus(); return; } me = { n, y }; store.set('dg-fan', JSON.stringify(me)); closeSheet(); lastPhase = ''; words(); paint(true); };
  year.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); }); nick.addEventListener('keydown', (e) => { if (e.key === 'Enter') year.focus(); });
  box.append(l1, l2, msg, rowBtn(L.save, save, 'strong'));
  if (me) box.append(rowBtn(L.remove, () => { me = null; store.set('dg-fan', null); closeSheet(); lastPhase = ''; words(); paint(true); }, 'quiet'));
});

// find another name: the names AI called come first; nobody is ranked
$('bFind').onclick = () => openSheet(t().findT, (box) => {
  const L = t(); const [l, inp] = field(L.findT, { type: 'search', placeholder: L.findPh, autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'search' }); l.firstElementChild.hidden = true;
  const hint = el('p', '', L.findHint(D.stars.length)), list = el('ul', 'hits'); box.append(l, hint, list);
  const now = realNow();
  const show = () => {
    const qv = inp.value.trim().toLowerCase(); list.textContent = '';
    let rows = qv ? D.stars.filter((r) => r[0].toLowerCase().includes(qv) || (r[1] && r[1].toLowerCase().includes(qv)) || (r[4] && r[4].toLowerCase().includes(qv)) || (r[5] && r[5].toLowerCase().includes(qv))) : D.stars.filter(called);
    rows = rows.map((r) => [r, nextOf(r[3], now)]).sort((p, q2) => (qv ? (called(q2[0]) ? 1 : 0) - (called(p[0]) ? 1 : 0) : 0) || p[1] - q2[1]).slice(0, 40);
    if (!rows.length) { list.append(el('li', '', '')); list.firstChild.append(el('p', '', L.none)); return; }
    for (const [r] of rows) { const li = el('li'), b = el('button'); b.type = 'button'; const m = +r[3].slice(0, 2), d = +r[3].slice(3);
      b.append(el('b', called(r) ? 'called' : '', nm(r)), el('span', 'd', L.bd(m, d)), el('em', '', [other(r), grp(r), String(r[2])].filter(Boolean).join(' · ')));
      b.onclick = () => { closeSheet(); pv = null; location.hash = 's=' + r[11] + (planted.length ? '&f=' + planted.map((p) => encodeURIComponent(p.n) + '.' + p.y).join(',') : ''); }; li.append(b); list.append(li); }
  };
  inp.addEventListener('input', show); show();
});

// the picture: real on the birthday (Korean time), a preview at any other time
$('bCard').onclick = () => {
  const L = t(), b = kst(at), nth = b.y - S[2], preview = !!pv || VIRTUAL, name = nm(S);
  openSheet(L.cardT(name, nth), (box) => {
    const c = el('canvas', 'card'); c.width = 1080; c.height = 1350; c.setAttribute('role', 'img'); c.setAttribute('aria-label', L.cardT(name, nth));
    const by = {}; for (let y = D.Y0; y <= D.bark; y++) by[y] = D.by[y - D.Y0];
    const fan = me && me.y <= b.y ? me : null, open = { [S[2]]: 0.135, [b.y]: 0.11 }; if (fan && fan.y !== S[2] && fan.y !== b.y) open[fan.y] = 0.125;
    const wk = /^\d{4}-(\d\d)-(\d\d)/.exec(D.week || ''), week = wk ? L.week(+wk[1], +wk[2]) : D.week;
    drawCard(c.getContext('2d'), { fam, fonts: F, star: { name, en: other(S) || null, y: S[2] }, date: L.cDate(b.y, b.m, b.d), zone: L.cZone, fan: fan ? { name: fan.n, y: fan.y } : null,
      scale: { Y0: D.Y0, Y1: b.y, from: Math.min(S[2], fan ? fan.y : S[2]), by, open },
      lines: { brand: '동갑내기', kicker: L.cKicker(nth), nowLabel: L.ringNth(nth), fanLine: fan ? L.cFan(fan.n, fan.y) : '', ai: S[9] & 4 && D.answers ? L.cAi(D.answers.n, S[7]) : '', source: L.cSrc(week), note: L.cNote, stamp: preview ? L.stamp : '' } });
    box.append(c, el('p', '', preview ? L.cardPrev : L.cardReal));
    const file = () => new Promise((ok) => c.toBlob((bl) => ok(new File([bl], `donggap-${S[11]}-${b.y}${preview ? '-preview' : ''}.png`, { type: 'image/png' })), 'image/png'));
    box.append(rowBtn(L.cardSave, async () => { const f = await file(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'strong'));
    if (navigator.canShare) box.append(rowBtn(L.cardShare, async () => { try { const f = await file(); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: document.title }); } catch { /* closed */ } }));
    const lk = rowBtn(L.cardLink, async () => { const fans = [...planted, ...(me ? [me] : [])].slice(-8), url = location.origin + location.pathname + '#s=' + S[11] + (fans.length ? '&f=' + fans.map((p) => encodeURIComponent(p.n) + '.' + p.y).join(',') : ''); try { await navigator.clipboard.writeText(url); lk.firstElementChild.textContent = L.copied; } catch { const [l, i] = field(L.cardLink, { type: 'text', readOnly: true, value: url }); i.style.fontSize = '15px'; lk.replaceWith(l); i.focus(); i.select(); } });
    box.append(lk, el('p', '', L.linkNote));
  });
};

load();
