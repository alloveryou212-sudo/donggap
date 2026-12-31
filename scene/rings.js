// 동갑내기: a person's tree, drawn from data.
//
// The heart is the year a person was born. Each ring outward is one more year of age, and its width is the number of
// names AI recommends now that came out in that year. Nothing else decides a width: a year with 6 names is a thread,
// a year with 156 is a broad band, and a life that began in 1960 keeps its first twenty years in a dot at the heart.
//
// What a family member writes about a year is not data and is never counted with it. It is drawn as light:
// a band of its own, opened at that year's ring, with the words set along it.
//
// These are pure functions: numbers in, numbers and path strings out. scene.js draws with them in the page,
// and scripts/dev/scene-still.mjs draws the same tree as a still picture.
//
//   gz, count, ageWord     간지 and the five colours, ages in words
//   layout                 where each year's ring begins and ends
//   lobe, seat, point      the outline every ring shares, and how a ring of a given radius sits
//   outline, place, arc    the outline as a path, a ring as a transform, a stretch of a ring as a path
(function (root) {
  'use strict';

  // ---- 간지 and the five colours: 甲乙 blue, 丙丁 red, 戊己 yellow, 庚辛 white, 壬癸 black
  const STEMS = '甲乙丙丁戊己庚辛壬癸';
  const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  const PALETTE = ['#1F3FCB', '#F0431E', '#FBBE12', '#F2EEE4', '#7A7468'];
  const GROUND = '#0b0a09';
  const WOOD = '#15110c';                        // a ring with its light off is dark wood with a breath of its colour
  const UNLIT = [0.74, 0.8, 0.83, 0.88, 0.8];
  const mod = (n, m) => ((n % m) + m) % m;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

  /** 1980 -> { han: '庚申', paint: the year's colour, unlit: the same colour with the light off } */
  function gz(year) {
    const stem = mod(year - 4, 10);
    const paint = PALETTE[stem >> 1];
    return { han: STEMS[stem] + BRANCHES[mod(year - 4, 12)], paint, unlit: mix(paint, WOOD, UNLIT[stem >> 1]) };
  }

  // ---- ages in words: 한 살, 스무 살, 스물한 살, 백두 살
  const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
  function count(n) {
    if (n >= 100) return '백' + (n > 100 ? count(n - 100) : '');
    if (n === 20) return '스무';
    return TENS[Math.floor(n / 10)] + ONES[n % 10];
  }
  const ageWord = (age) => (age <= 0 ? '태어난 해' : count(age) + ' 살');

  // ---- sizes, in the units of the picture (viewBox -468 -468 936 936)
  const STAGE = 468;     // half the side of the picture
  const PITH = 10;       // the heart: the year of birth, before any ring
  const UNIT = 0.129;    // the width one name adds. Every dated name together (3,330 this week) is then 430 wide: the oldest tree still fits.

  /** The rings of someone born in `birth`, up to the year `now`: [{ year, age, n, r0, r1 }], the heart outward. */
  function layout(perYear, birth, now) {
    const rings = [];
    let r = PITH;
    for (let year = birth; year <= now; year++) {
      const n = perYear[year] || 0;
      rings.push({ year, age: year - birth, n, r0: r, r1: (r += n * UNIT) });
    }
    return rings;
  }

  // ---- one outline for every ring: a circle with a few slow lobes, as no trunk is round
  const LOBES = [[2, 0.020, 0.6], [3, 0.014, 2.1], [5, 0.008, 4.0], [7, 0.004, 1.3]];
  const BARK = [[23, 0.0050, 1.0], [37, 0.0034, 2.2], [61, 0.0022, 0.5]];
  const lobe = (t, rough) => 1 + LOBES.concat(rough ? BARK : []).reduce((s, [k, a, p]) => s + a * Math.cos(k * t + p), 0);

  /** How the ring of radius r sits: the heart is off-centre, and the outline turns and flattens a little as the trunk widens. */
  function seat(r) {
    const k = (r - PITH) / 430;
    return { x: 20 * k, y: -12 * k, turn: 9 * k, sx: 1 + 0.018 * k, sy: 1 - 0.018 * k };
  }
  /** The point of the ring of radius r at angle t (radians; 0 is to the right, and angles grow clockwise on the screen). */
  function point(r, t) {
    const s = seat(r), f = r * lobe(t), a = s.turn * Math.PI / 180;
    const x = f * Math.cos(t) * s.sx, y = f * Math.sin(t) * s.sy;
    return [s.x + x * Math.cos(a) - y * Math.sin(a), s.y + x * Math.sin(a) + y * Math.cos(a)];
  }

  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const f3 = (v) => (Math.round(v * 1000) / 1000).toString();
  const f5 = (v) => (Math.round(v * 100000) / 100000).toString();

  /** The shared outline at radius 1, as a closed smooth path. `rough` adds the small teeth of bark. */
  function outline(rough) {
    const n = rough ? 360 : 120;
    const p = Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, f = lobe(t, rough); return [f * Math.cos(t), f * Math.sin(t)]; });
    const at = (i) => p[mod(i, n)];
    let d = `M${f5(p[0][0])} ${f5(p[0][1])}`;
    for (let i = 0; i < n; i++) {      // Catmull-Rom through the points, written as cubic curves
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += `C${f5(b[0] + (c[0] - a[0]) / 6)} ${f5(b[1] + (c[1] - a[1]) / 6)} ${f5(c[0] - (e[0] - b[0]) / 6)} ${f5(c[1] - (e[1] - b[1]) / 6)} ${f5(c[0])} ${f5(c[1])}`;
    }
    return d + 'Z';
  }
  /** The ring of radius r as a transform of the shared outline: <use href="#outline" transform="…">. */
  function place(r) {
    const s = seat(r);
    return `translate(${f3(s.x)} ${f3(s.y)}) rotate(${f3(s.turn)}) scale(${f3(r * s.sx)} ${f3(r * s.sy)})`;
  }
  /**
   * A stretch of the ring of radius r, from angle t0 to t1, as a path of short lines.
   * `map` turns a point of the tree into a point of the picture (the camera); `lift` moves the line outward by that much, after the camera.
   */
  function arc(r, t0, t1, map, lift, closed) {
    const n = Math.max(24, Math.ceil(Math.abs(t1 - t0) / (Math.PI * 2) * 240));
    const c = map([seat(r).x, seat(r).y]);
    let d = '';
    for (let i = 0; i <= n; i++) {
      const p = map(point(r, t0 + (t1 - t0) * i / n));
      const dx = p[0] - c[0], dy = p[1] - c[1], len = Math.hypot(dx, dy) || 1;
      d += (i ? 'L' : 'M') + f1(p[0] + dx / len * (lift || 0)) + ' ' + f1(p[1] + dy / len * (lift || 0));
    }
    return d + (closed ? 'Z' : '');
  }

  root.DG_RINGS = { gz, count, ageWord, layout, lobe, seat, point, outline, place, arc, mix, STAGE, PITH, UNIT, GROUND };
})(typeof window !== 'undefined' ? window : globalThis);
