// 우리 나이테: what one tree says about the people standing on it. Shared by the page's script and by the build (the example in the first HTML).
import { gz } from './ganzhi.js';

export const tpl = (text, o) => text.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const closed = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678]$/.test(w); };      // ends in a consonant: 짝과, 엄마와
export const wa = (w) => w + (closed(w) ? '과' : '와');
export const eun = (w) => w + (closed(w) ? '은' : '는');
export const ga = (w) => w + (closed(w) ? '이' : '가');
const subj = (w) => ({ 나: '내가', 저: '제가', 너: '네가' })[w] || ga(w);      // 나 + 가 is 내가
// the numerals said before a counter: 한 살, 스무 해, 스물네 살, 쉰여덟 해 (1 to 99; beyond that, digits)
const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
export const count = (n) => (n >= 1 && n <= 99 ? (n === 20 ? '스무' : TENS[Math.floor(n / 10)] + ONES[n % 10]) : String(n));
export const NUMERALS = [...ONES, ...TENS, '스무'].join('');
// The one line about two people. In the year the younger one was born, the older one turned as many years old as their rings lie apart:
// true whatever their birthdays are (counted in full years, 만 나이). say.t1: '{o} 만 {age} 되던 해에 {y} 태어났어요.', say.t0: '{p} 같은 해에 태어난 동갑이에요.'
export function tieOf(a, b, say) {
  const [o, y] = a.y <= b.y ? [a, b] : [b, a], d = y.y - o.y;
  return d === 0 ? tpl(say.t0, { p: eun(`${wa(o.who)} ${y.who}`) }) : tpl(say.t1, { o: subj(o.who), age: d <= 99 ? `${count(d)} 살이` : `${d}세가`, y: subj(y.who) });
}
// the same two in a headline: 엄마와 나, 스물네 해. say.th: '{p}, {gap}', say.th0: '{p}, 동갑'
export function tieHead(a, b, say) {
  const [o, y] = a.y <= b.y ? [a, b] : [b, a], d = y.y - o.y, p = `${wa(o.who)} ${y.who}`;
  return d === 0 ? tpl(say.th0, { p }) : tpl(say.th, { p, gap: d <= 99 ? `${count(d)} 해` : `${d}해` });
}
// 링크가 도착하는 쪽: the roles the page offers have a short Latin key, so a tree's link reads .../to/1998/eomma/ and carries no percent signs.
// In the link's own list of people a key is written with an underscore before it (_na.1998-_eomma.1974); a role typed by hand travels as it is.
export const ROLE_KEYS = {
  나: 'na', 엄마: 'eomma', 아빠: 'appa', 짝: 'jjak', 아이: 'ai', 친구: 'chingu',      // the roles the page offers
  // roles a visitor is likely to type by hand: their links get a title of their own as well
  어머니: 'eomeoni', 아버지: 'abeoji', 할머니: 'halmeoni', 할아버지: 'harabeoji', 외할머니: 'oehalmeoni', 외할아버지: 'oeharabeoji',
  언니: 'eonni', 누나: 'nuna', 오빠: 'oppa', 형: 'hyeong', 동생: 'dongsaeng', 딸: 'ttal', 아들: 'adeul', 남편: 'nampyeon', 아내: 'anae',
  이모: 'imo', 고모: 'gomo', 삼촌: 'samchon', 사촌: 'sachon', 조카: 'joka', 선배: 'seonbae', 후배: 'hubae', 동료: 'dongnyo', 선생님: 'seonsaengnim',
};
export const roleOfKey = (k) => Object.keys(ROLE_KEYS).find((r) => ROLE_KEYS[r] === k) || null;
// how far the other one's ring lies from 나's, as a link's path says it: 24 (older than 나), m30 (younger), 0 (the same ring)
export const gapSeg = (d) => (d < 0 ? `m${-d}` : String(d));
// the words of a gap as the headline says them: 스물네 해, 126해, 동갑
export const gapWords = (d, same) => (d === 0 ? same : d <= 99 ? `${count(d)} 해` : `${d}해`);
// the line that names the day: 설날(2월 7일)이 36일 남았어요. 모이기 전에 보내 두기 좋아요. (M: what momentOf returned)
export const momentSay = (M, say) => (!M ? say.dayNone : M.left > 1 ? tpl(say.day, { name: (M.show ? tpl(say.dayDate, M) : M.name) + ga(M.name).slice(M.name.length), n: M.left, why: M.why }) : M.left === 1 ? tpl(say.dayEve, M) : M.left === 0 ? tpl(say.dayOn, M) : M.why);
// What a chat writes under a tree's link, and the short address that says it. The build writes these same words into the page each address opens.
// 묻는 카드: seat is the place kept empty, y the year of the ring the tree began with. say.seatH: '{who} 자리가 비어 있어요'
export function askCard(seat, y, say) { const k = ROLE_KEYS[seat]; return { path: `to/${y}/${k ? k + '/' : ''}`, title: k ? tpl(say.seatH, { who: seat }) : say.cardAsk0, desc: tpl(say.cardAskD, { y, seat: k ? tpl(say.seat, { who: seat }) : say.cardSeat }) }; }
// 답하는 카드: other is the one who came on, hub the ring they joined. A role without a key is not named: 두 나이테, 스물네 해
export function tieCard(other, hub, say) {
  const d = hub.y - other.y, k = hub.who === say.me && other.who !== say.me ? ROLE_KEYS[other.who] : null;
  return k ? { path: `tie/${k}/${gapSeg(d)}/`, title: tieHead(other, hub, say), desc: tieOf(other, hub, say), gap: Math.abs(d) } : { path: `tie/x/${Math.abs(d)}/`, title: tpl(say.cardTieX, { gap: gapWords(Math.abs(d), say.same) }), desc: d ? tpl(say.cardTieXD, { gap: gapWords(Math.abs(d), say.same) }) : say.cardTieXD0, gap: Math.abs(d) };
}
// The day a tree is good to send before. days: [{ on: 'MM-DD' (every year) or 'YYYY-MM-DD' (that year only), name, lead: days before it is named, tail: days after, why }]
// Returns the nearest such day whose window holds `iso` (today), with how many days are left (0 on the day, negative after), or null.
export function momentOf(iso, days) {
  const [Y, M, D] = iso.split('-').map(Number), t0 = Date.UTC(Y, M - 1, D); let best = null;
  for (const d of days || []) {
    const p = d.on.split('-').map(Number), fixed = p.length === 3;
    for (const y of fixed ? [p[0]] : [Y, Y + 1]) {
      const [m, dd] = fixed ? [p[1], p[2]] : p, left = Math.round((Date.UTC(y, m - 1, dd) - t0) / 86400000);
      if (left <= d.lead && left >= -(d.tail || 0) && (!best || Math.abs(left) < Math.abs(best.left))) best = { name: d.name, why: d.why, show: d.show, left, m, d: dd };
    }
  }
  return best;
}
// people: [{ who, y }]; say: the sentences; by: names on each ring from Y0 on; now: this year. Returns [[weight, year, year, sentence]]: the three closest ties, then how far the tree's ends stand apart.
export function findsOf(people, say, by, Y0, now) {
  const out = [];
  for (const a of people) if (now - a.y === 60) out.push([3.5, a.y, a.y, tpl(say.hwan, { who: a.who, ko: gz(a.y).ko, now })]);      // 환갑: the year's own 간지 has come round
  for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
    const a = people[i], b = people[j], d = Math.abs(a.y - b.y), g = gz(a.y), p = eun(`${wa(a.who)} ${b.who}`);
    if (d === 0) out.push([4, a.y, b.y, tpl(say.f0, { p })]);
    else if (d === 60) out.push([3, a.y, b.y, tpl(say.f60, { p, ko: g.ko })]);
    else if (d % 12 === 0) out.push([2, a.y, b.y, tpl(say.f12, { p, animal: g.animal, d })]);
    else if (d % 10 === 0) out.push([1, a.y, b.y, tpl(say.f10, { p, stem: g.stem, color: g.el.color })]);
  }
  out.sort((x, y) => y[0] - x[0]); const res = out.slice(0, 3);
  if (people.length >= 2) {
    const s = [...people].sort((x, y) => x.y - y.y), a = s[0], b = s[s.length - 1], d = b.y - a.y;
    if (d >= 2) { let m = 0; for (let y = a.y + 1; y < b.y; y++) m += by[y - Y0] || 0; res.push([0, a.y, b.y, tpl(say.gap, { p: `${wa(a.who)} ${b.who}`, d: d - 1, m: m.toLocaleString('en-US') })]); }
  }
  return res;
}

// 하루 한 문제: one name a day, the same for everyone on that day, with three other years beside its own.
// date: 'YYYY-MM-DD'; list: [[name, id, year, kind, born-word], ..] in a fixed, shuffled order (the days walk along it, so no name returns
// until the list has gone round); Y1: the newest ring. Returns { n, id, y, k, b, opts: four years, ascending }.
export function quizOf(date, list, Y1) {
  if (!list.length) return null;
  const [yy, mm, dd] = date.split('-').map(Number), dayNo = Math.floor(Date.UTC(yy, mm - 1, dd) / 86400000);
  const [n, id, y, k, b] = list[((dayNo % list.length) + list.length) % list.length], opts = [y];
  let s = 2166136261; for (const ch of date) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619) >>> 0; }      // the other three years follow from the date as well
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
  const steps = [-21, -13, -8, -5, -3, 3, 5, 8, 13, 21];
  for (let guard = 0; opts.length < 4 && guard < 200; guard++) { const v = y + steps[next() % steps.length]; if (v >= 1900 && v <= Y1 && !opts.includes(v)) opts.push(v); }
  for (let v = y - 1; opts.length < 4 && v >= 1900; v--) if (!opts.includes(v)) opts.push(v);      // a year so near an end of the tree that the steps ran out
  return { n, id, y, k, b, opts: opts.sort((p, q) => p - q) };
}
// which of the people on the tree a year stands nearest to: { who, y, d } with d > 0 when the year is later than the person's
export function nearest(people, year) {
  let best = null; for (const p of people) { const d = year - p.y; if (!best || Math.abs(d) < Math.abs(best.d)) best = { who: p.who, y: p.y, d }; }
  return best;
}
// 뜻밖의 동갑: other names on the quiz list born the same year as today's name, one of each other kind first (a film beside a person, not two films)
export function matesOf(list, q, max = 2) {
  const same = list.filter((x) => x[2] === q.y && x[1] !== q.id), out = [], kinds = new Set([q.k]);
  for (const x of same) if (!kinds.has(x[3])) { kinds.add(x[3]); out.push(x); }
  for (const x of same) if (out.length < max && !out.includes(x) && x[3] !== q.k) out.push(x);
  return out.slice(0, max).map((x) => x[0]);
}
// 오늘의 뜻밖의 동갑: one ring a day where first-ranked names of different kinds stand together. list: [[year, [name, id, kind], [name, id, kind]], ..]
export function oddOf(date, list) {
  if (!list || !list.length) return null;
  const [yy, mm, dd] = date.split('-').map(Number), dayNo = Math.floor(Date.UTC(yy, mm - 1, dd) / 86400000);
  const [y, a, b] = list[((dayNo % list.length) + list.length) % list.length]; return { y, a, b };
}
// how a person's year stands among all the names of the week: how many were born after it and how many before. D: { by, old (names from before the first ring), Y0, Y1 }
export function agesOf(y, D) {
  let before = D.old || 0, after = 0; D.by.forEach((n, i) => { if (D.Y0 + i < y) before += n; else if (D.Y0 + i > y) after += n; });
  return { total: (D.old || 0) + D.by.reduce((a, n) => a + n, 0), before, after };
}
// Where a year stands among the people AI recommends (a name whose year is a birth) and among everything else it recommends (works, products, companies, groups).
// pb, pa: people born before and after that year; tb, ta: the other names that came before and after it.
export function placeOf(y, D) {
  let pb = D.pold || 0, pa = 0, ps = 0, tb = (D.old || 0) - (D.pold || 0), ta = 0, ts = 0;
  D.by.forEach((n, i) => { const yy = D.Y0 + i, p = (D.py && D.py[i]) || 0, t = n - p; if (yy < y) { pb += p; tb += t; } else if (yy > y) { pa += p; ta += t; } else { ps = p; ts = t; } });
  return { people: pb + pa + ps, pb, pa, ps, things: tb + ta + ts, tb, ta, ts };
}
// 식구 생일. A birthday is typed as four digits (0314); it is kept as 'MM-DD'. Returns null when there is no such day (February 29 is a day).
export const dayOfDigits = (v) => { if (!/^\d{4}$/.test(v)) return null; const m = +v.slice(0, 2), d = +v.slice(2), max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; return m >= 1 && m <= 12 && d >= 1 && d <= max ? `${v.slice(0, 2)}-${v.slice(2)}` : null; };
// The next time a birthday comes round, seen from today (iso: 'YYYY-MM-DD'): how many days are left (0 on the day), the year it falls in, and the day.
// In a year without February 29 that birthday is kept on February 28.
export function nextBirthday(md, iso) {
  const [Y, M, D] = iso.split('-').map(Number), [m, d] = md.split('-').map(Number), t0 = Date.UTC(Y, M - 1, D);
  const dayIn = (y) => (m === 2 && d === 29 && !((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 28 : d);
  let y = Y, t = Date.UTC(y, m - 1, dayIn(y)); if (t < t0) { y = Y + 1; t = Date.UTC(y, m - 1, dayIn(y)); }
  return { left: Math.round((t - t0) / 86400000), year: y, m, d: dayIn(y), shift: dayIn(y) !== d };
}
// 엄마 생일 3월 14일까지 74일 남았어요. 그날 만 예순일곱 살이 돼요. (p: { who, y }, md: 'MM-DD'; the age is the full years that birthday completes)
export function birthdaySay(p, md, iso, say) {
  const n = nextBirthday(md, iso), age = n.year - p.y, o = { who: p.who === say.me ? say.my : p.who, m: n.m, d: n.d, n: n.left, age: age <= 99 ? `${count(age)} 살이` : `${age}세가` };
  return tpl(n.left === 0 ? say.bd0 : n.left === 1 ? say.bd1 : say.bdN, o) + (age >= 1 ? ' ' + tpl(n.left === 0 ? say.bdAge0 : say.bdAge, o) : '') + (n.shift && say.bdLeap ? ' ' + say.bdLeap : '');
}
// A calendar file of the birthdays: one event a year each, with a reminder the morning before. list: [{ who, y, md }]; iso: today; url: the page the event leads back to.
export function icsOf(list, iso, url, say) {
  const pad = (v) => String(v).padStart(2, '0'), ymd = (t) => `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`, esc = (t) => String(t).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//donggap//birthdays//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const b of list) {
    const n = nextBirthday(b.md, iso), day = new Date(Date.UTC(n.year, n.m - 1, n.d)), next = new Date(Date.UTC(n.year, n.m - 1, n.d + 1)), title = esc(tpl(say.icsT, { who: b.who }));
    out.push('BEGIN:VEVENT', `UID:${b.y}-${b.md}-${[...b.who].map((c) => c.codePointAt(0).toString(16)).join('')}@donggap`, `DTSTAMP:${iso.replace(/-/g, '')}T000000Z`, `DTSTART;VALUE=DATE:${ymd(day)}`, `DTEND;VALUE=DATE:${ymd(next)}`,
      b.md === '02-29' ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY', `SUMMARY:${title}`, `DESCRIPTION:${esc(tpl(say.icsD, { who: b.who }))} ${url}`, `URL:${url}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT');
  }
  // a line of a calendar file holds 75 octets at most: a longer one goes on in the next line after one space, and no letter is cut in two
  const bytes = (c) => { const n = c.codePointAt(0); return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4; };
  const fold = (line) => { let o = '', n = 0; for (const c of line) { const k = bytes(c); if (n + k > 75) { o += '\r\n '; n = 1; } o += c; n += k; } return o; };
  out.push('END:VCALENDAR'); return out.map(fold).join('\r\n') + '\r\n';
}
// 분야마다 내 자리: the people AI recommends, field by field (fields: [[GenRank category, its key, years ascending, [youngest name, id, how many share that year], [oldest name, id]], ..]).
// For one year of birth: the field where the smallest share is younger than that year, and the field where the largest share is.
// Returns one or two of { f, n, m: how many are younger, s: how many were born that same year, kind: 'none' | 'all' | 'some' }.
export function fieldPicks(y, fields) {
  const rows = (fields || []).map((f) => { let m = 0, s = 0; for (const v of f[2]) { if (v > y) m++; else if (v === y) s++; } const n = f[2].length; return { f, n, m, s, kind: m === 0 ? 'none' : m === n ? 'all' : 'some' }; });
  if (!rows.length) return [];
  const less = (a, b) => a.m * b.n - b.m * a.n;      // a's share of younger people against b's, without dividing
  const elder = rows.reduce((a, b) => (less(b, a) < 0 || (less(b, a) === 0 && b.n > a.n) ? b : a)), young = rows.reduce((a, b) => (less(b, a) > 0 || (less(b, a) === 0 && b.n > a.n) ? b : a));
  return elder === young || young.m === 0 ? [elder] : elder.m === elder.n ? [young] : [elder, young];
}
// AI가 추천한 사람은 853명 가운데 45명, 사람이 아닌 이름은 3,330개 가운데 2,606개가 나보다 어려요. Both counts in one line: the two together are the finding.
// In a person's own row the count is told short, with the people only (the tree's own person has the two rows of the chart above the list).
export function rowSay(p, D, say) {
  const a = placeOf(p.y, D), n = (v) => v.toLocaleString('en-US');
  if (!a.people || !say.pl1) return ageSay(p, D, say);
  return tpl(a.pa ? say.pl1 : say.pl10, { t: n(a.people), n: n(a.pa), who: p.who });
}
// The year that stands faintly in the field as an example, for the person asked next: a mother's some thirty years before the tree's own person, a child's thirty after, a friend's the same.
const GHOST = { 엄마: -28, 아빠: -30, 어머니: -28, 아버지: -30, 할머니: -56, 할아버지: -58, 외할머니: -56, 외할아버지: -58, 이모: -26, 고모: -26, 삼촌: -24, 선생님: -20, 언니: -3, 누나: -3, 오빠: -3, 형: -3, 선배: -2, 남편: -2, 아내: 2, 짝: 2, 동생: 3, 후배: 2, 아이: 30, 딸: 30, 아들: 30, 조카: 26 };
export const ghostYear = (role, y, Y0, Y1) => Math.min(Y1, Math.max(Y0, y + (GHOST[role] || 0)));
export function placeSay(p, D, say) {
  const a = placeOf(p.y, D), n = (v) => v.toLocaleString('en-US');
  if (!a.people || !say.pl2) return ageSay(p, D, say);
  return tpl(say.pl2, { t: n(a.people), n: n(a.pa), u: n(a.things), m: n(a.ta), who: p.who });
}
// AI가 추천한 이름 4,183개 가운데 3,618개가 엄마보다 어려요. A child is told the other side: how many came first.
export function ageSay(p, D, say) { const a = agesOf(p.y, D), young = a.after >= a.before, n = (v) => v.toLocaleString('en-US'); return tpl(young ? say.ageY : say.ageO, { who: p.who, t: n(a.total), n: n(young ? a.after : a.before) }); }
