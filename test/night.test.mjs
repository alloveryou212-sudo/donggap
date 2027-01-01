// The clock's rules, tried at their edges. usage: node test/night.test.mjs (it starts itself again in other time zones)
import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { DAY, kst, nextOf, folkEvent, eventsOf, choose, besides, idOf, starEvent } from '../star/night.js';
const at = (s) => Date.parse(s), HOPE = ['제이홉', 'J-Hope', 1994, '02-18', 0, 0, 0, 0, 0, 1, 0, 'Q1'], DK = ['도겸', 'DK', 1997, '02-18', 0, 0, 0, 0, 0, 1, 0, 'Q2'], VER = ['버논', 'Vernon', 1998, '02-18', 0, 0, 0, 0, 0, 1, 0, 'Q3'], LEAP = ['윤일', '', 1996, '02-29', 0, 0, 0, 0, 0, 1, 0, 'Q4'], NY = ['윈터', '', 2001, '01-01', 0, 0, 0, 0, 0, 1, 0, 'Q5'], NYE = ['뷔', '', 1995, '12-30', 0, 0, 0, 0, 0, 1, 0, 'Q6'];
const G = (ms, y = 0, d = 0) => ({ kind: 'g', g: ['Qg', '', '', y, d], ms });
if (!process.env.NIGHT_TZ) for (const tz of ['Asia/Seoul', 'America/New_York', 'Europe/London', 'America/Santiago', 'Asia/Kolkata', 'Pacific/Kiritimati', 'Africa/Cairo']) execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, TZ: tz, NIGHT_TZ: tz }, stdio: 'inherit' });
else {
  // a star's day is the same twenty-four hours everywhere
  const a = at('2027-02-18T00:00:00+09:00'); assert.equal(nextOf('02-18', a - 1), a); assert.equal(nextOf('02-18', a), a); assert.equal(nextOf('02-18', a + DAY - 1), a); assert.equal(nextOf('02-18', a + DAY), at('2028-02-18T00:00:00+09:00'));
  assert.equal(starEvent(HOPE, a).n, 33); assert.equal(starEvent(HOPE, a + DAY).n, 34);
  // over the new year, and on a leap day
  assert.equal(nextOf('01-01', at('2026-12-31T23:59:59+09:00')), at('2027-01-01T00:00:00+09:00')); assert.equal(nextOf('12-31', at('2027-01-01T00:00:00+09:00')), at('2027-12-31T00:00:00+09:00')); assert.equal(starEvent(NY, at('2026-12-31T23:59:59+09:00')).n, 26); assert.equal(starEvent(NYE, at('2026-12-31T00:00:00+09:00')).n, 32);
  assert.equal(nextOf('02-29', at('2027-02-10T00:00:00+09:00')), at('2027-03-01T00:00:00+09:00')); assert.equal(nextOf('02-29', at('2027-03-01T23:59:59+09:00')), at('2027-03-01T00:00:00+09:00')); assert.equal(nextOf('02-29', at('2027-03-02T00:00:00+09:00')), at('2028-02-29T00:00:00+09:00')); assert.deepEqual(kst(nextOf('02-29', at('2028-02-29T10:00:00+09:00'))), { y: 2028, m: 2, d: 29 }); assert.equal(starEvent(LEAP, at('2027-03-01T05:00:00+09:00')).n, 31);
  // one's own people: from midnight to midnight where the device is, on every day of four years, whatever the clocks do there
  for (let Y = 2026; Y < 2030; Y++) for (let i = 0; i < 366; i++) {
    const D0 = new Date(Y, 0, 1 + i), d = `${String(D0.getMonth() + 1).padStart(2, '0')}-${String(D0.getDate()).padStart(2, '0')}`, f = { n: '엄마', y: 1969, d }, e = folkEvent(f, D0.getTime()); if (d === '02-29') continue;
    assert.equal(e.at, D0.getTime()); assert.equal(e.n, D0.getFullYear() - 1969); assert.equal(folkEvent(f, e.end - 1).at, e.at, d); assert.ok(folkEvent(f, e.end).at > e.end); assert.ok(e.end - e.at >= 23 * 3600e3 && e.end - e.at <= 25 * 3600e3); const last = new Date(e.end - 1); assert.equal(last.getDate(), D0.getDate()); assert.equal(folkEvent(f, D0.getTime() - 1).at, e.at);
  }
  // two born on one day: neither is lost, and the one picked stays
  const T = G([DK, VER], 2015, '05-26'), ev = eventsOf(T, [], a + 5000), first = choose(ev, a + 5000); assert.equal(idOf(first), 'Q2'); assert.deepEqual(besides(ev, first, a + 5000).map(idOf), ['Q3']); assert.equal(idOf(choose(ev, a + 5000, 'Q3')), 'Q3'); assert.deepEqual(besides(eventsOf(T, [], a - 9e6), first, a - 9e6).map(idOf), ['Q3']); assert.equal(idOf(choose(eventsOf(T, [], a + DAY), a + DAY, 'Q3')), 'g');
  // my birthday on the star's: mine first, and the star's beside it; a midnight about to strike goes before a day that is on
  const mine = { n: '포동', y: 1995, d: '02-18' }, both = (now) => eventsOf({ kind: 's', r: HOPE, ms: [] }, [mine], now), m0 = new Date(2027, 1, 18).getTime();
  assert.equal(idOf(choose(both(m0 - 5000), m0 - 5000)), 'f.1995.포동'); assert.equal(idOf(choose(both(a - 5000), a - 5000)), m0 === a ? 'f.1995.포동' : 'Q1'); for (const now of [Math.max(a, m0) + 1000, Math.min(a + DAY, m0 + DAY) - 1000]) if (a <= now && now < a + DAY && m0 <= now && now < m0 + DAY) { const c = choose(both(now), now); assert.equal(idOf(c), 'f.1995.포동'); assert.deepEqual(besides(both(now), c, now).map(idOf), ['Q1']); assert.equal(idOf(choose(both(now), now, 'Q1')), 'Q1'); }
  // nobody has a birthday before they were born
  assert.equal(eventsOf({ kind: 's', r: HOPE, ms: [] }, [{ n: '아기', y: 2027, d: '05-05' }], at('2027-01-10T00:00:00Z')).length, 1); assert.equal(eventsOf({ kind: 's', r: HOPE, ms: [] }, [{ n: '아기', y: 2026, d: '01-05' }], at('2027-01-20T00:00:00Z')).find((e) => e.folk).n, 2);
  console.log(`night: every rule holds in ${process.env.NIGHT_TZ}`);
}
