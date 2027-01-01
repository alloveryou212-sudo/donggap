// When a midnight is, whose it is, and which one a tree waits for. Only reckoning: no page, no clock of its own, so every rule here can be tried in
// node (test/night.test.mjs). The rules in words: docs/rules.md
// - a star's day, and the day a group began: 0:00 to 24:00 in Korea, for everyone in the world
// - the day of somebody a person planted: 0:00 to 24:00 where the device is, also on a day that has 23 or 25 hours
// - born on Feb 29: in a year without one, Mar 1
export const DAY = 86400e3, KST = 9 * 3600e3, COUNT = 10e3;
export const kst = (ms) => { const d = new Date(ms + KST); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
export const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const instOf = (md, Y) => { let m = +md.slice(0, 2), d = +md.slice(3); if (m === 2 && d === 29 && !leap(Y)) { m = 3; d = 1; } return Date.UTC(Y, m - 1, d) - KST; };
export const nextOf = (md, now) => { const Y = kst(now).y, a = instOf(md, Y); return now >= a + DAY ? instOf(md, Y + 1) : a; };      // the day that is on, or the next one
// { at: when it strikes, end: when its day is over, who, folk, n: which birthday, y: the ring that lights (null = the ring of that year), day: its date where it is counted }
export function folkEvent(f, now) {
  const m = +f.d.slice(0, 2) - 1, d = +f.d.slice(3), at = (Y, k = 0) => new Date(Y, m, d + k).getTime(), Y0 = new Date(now).getFullYear(), Y = now >= at(Y0, 1) ? Y0 + 1 : Y0, a = at(Y), b = new Date(a);
  return { at: a, end: at(Y, 1), who: null, folk: f, n: b.getFullYear() - f.y, y: f.y, day: { y: b.getFullYear(), m: b.getMonth() + 1, d: b.getDate() } };
}
export const starEvent = (r, now, own) => { const a = nextOf(r[3], now); return { at: a, end: a + DAY, who: r, n: kst(a).y - r[2], y: own ? null : r[2] }; };      // own: on the star's own tree the ring of the new year closes
export const beganEvent = (g, now) => { const a = nextOf(g[4], now); return { at: a, end: a + DAY, who: null, n: kst(a).y - g[3], y: null }; };
// every midnight of a tree, each once: the day that is on, or the next one
export function eventsOf(T, folks, now) {
  const list = folks.filter((f) => f.d).map((f) => folkEvent(f, now)).filter((e) => e.n > 0);
  if (T.kind === 's') list.push(starEvent(T.r, now, true)); else { list.push(...T.ms.map((r) => starEvent(r, now))); if (T.g && T.g[4] && T.g[3]) list.push(beganEvent(T.g, now)); }
  return list.filter((e) => e.n > 0);
}
export const idOf = (e) => (e.folk ? `f.${e.folk.y}.${e.folk.n}` : e.who ? e.who[11] : 'g');
const rank = (e) => (e.folk ? 0 : e.who ? 1 : 2), order = (p, q) => p.at - q.at || rank(p) - rank(q);
// which of them stands on the page. A midnight about to strike goes before a day that is already on, so nobody's 0:00 is missed because somebody else's
// day is not over yet. Of several days that are on, the one that was picked; else one's own people first, then a star, then the group; of two alike, the later to strike.
export function choose(list, now, pick = null) {
  const on = list.filter((e) => e.at <= now && now < e.end), soon = list.filter((e) => e.at > now).sort(order), same = (l) => l.find((e) => idOf(e) === pick);
  if (soon.length && soon[0].at - now <= COUNT) return same(soon.filter((e) => e.at === soon[0].at)) || soon[0];
  if (on.length) return same(on) || on.sort((p, q) => rank(p) - rank(q) || q.at - p.at)[0];
  return same(soon.filter((e) => e.at === soon[0].at)) || soon[0];
}
// the others whose day it is too: on at this moment, or striking together with the one that is waited for
export const besides = (list, e, now) => list.filter((x) => idOf(x) !== idOf(e) && (e.at <= now ? x.at <= now && now < x.end : x.at === e.at)).sort((p, q) => rank(p) - rank(q) || p.at - q.at);
