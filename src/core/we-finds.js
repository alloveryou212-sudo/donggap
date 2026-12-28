// 우리 나이테: what one tree says about the people standing on it. Shared by the page's script and by the build (the example in the first HTML).
import { gz } from './ganzhi.js';

export const tpl = (text, o) => text.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const closed = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678]$/.test(w); };      // ends in a consonant: 짝과, 엄마와
export const wa = (w) => w + (closed(w) ? '과' : '와');
export const eun = (w) => w + (closed(w) ? '은' : '는');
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
