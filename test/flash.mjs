// Does the light of the midnight ever blink? The scene is drawn in steps of a thirtieth of a second on each of the five colours, and round the tree of one who stands alone,, the picture is cut
// into small squares, and for every square the swings of its brightness are counted as WCAG 2.3.1 counts them: a flash is a pair of opposite
// (the whole press is in it: the light waiting, gathering under a finger, and each of the eight bursts)
// changes of a tenth of full brightness or more, with the darker side under 0.8, and no second may hold more than three of them.
import { createCanvas } from '@napi-rs/canvas'; import { drawTree, drawAura, lightOf, GATHER, LETGO, AURA, REACH, scaleOf, specOf, famOf, duskOf, DUSK } from '../star/draw.js';
const W = 390, H = 560, w = 358, N = 26, M = 38, by = {}; for (let y = 1940; y <= 2027; y++) by[y] = (y * 7) % 11;
const mem = [1992, 1993, 1994, 1994, 1995, 1995, 1997].map((y) => ({ y, label: '' })), lin = new Float64Array(256).map((_, v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
let bad = 0;
const only = process.argv[2], kinds = process.argv[3] ? [+process.argv[3]] : [0, 1, 2, 3, 4, 5, 6, 7, 8], ALL = ['pearl', 'sunset', 'aurora', 'rainbow', 'dew', 'halo', 'galaxy', 'the rarest', 'one after the other, as fast as the page lets one draw']; for (const kind of kinds) for (const [name, evY] of [['blue', 1994], ['yellow', 1969], ['red', 1996], ['white', 2001], ['black', 1992], ['bone', 1991]].filter(([n]) => !only || n === only)) {
  const fam = famOf(evY), solo = name === 'bone', sp = solo ? specOf({ kind: 's', star: { y: evY, label: '' }, ny: 2027, Y0: 1940, by }) : specOf({ kind: 'g', members: mem, fans: [{ y: evY, label: '' }], ny: 2027, evY, Y0: 1940, by, fanA: 1 }), sc = scaleOf({ ...sp.scale, R: (w / 2 - 2) / REACH }), ext = sc.R * AURA, a = createCanvas(300, 300), ax = a.getContext('2d'), c = createCanvas(W, H), x = c.getContext('2d'), runs = Array.from({ length: N * M }, () => []);
  for (let f = kind === 8 ? -60 : -105; f < (kind === 7 ? 390 : 165); f++) {
    const t = f / 30, age = t + 2, turn = Math.floor((f + 60) / 23), L = kind === 8 ? lightOf({ wrap: 1, t: ((f + 60) % 23) / 30, kind: [0, 4, 1, 5, 3, 1, 0, 3][turn % 8], age: 99, now: t + 9, quick: true }) : lightOf({ wrap: age < 0 ? 1 + age / 7 : 1, t: t < 0 ? -1 : t, kind, age, now: t + 9, charge: t < 0 ? Math.max(0, Math.min(1, (t + GATHER + 0.2) / GATHER)) : Math.max(0, 1 - t / LETGO) }); ax.setTransform(1, 0, 0, 1, 0, 0); ax.clearRect(0, 0, 300, 300); ax.setTransform(150 / ext, 0, 0, 150 / ext, 0, 0); drawAura(ax, { cx: ext, cy: ext, id: 'Q1', fam, sc, rings: sp.rings, L });
    const lay = (q) => q.drawImage(a, W / 2 - ext, H / 2 - ext, 2 * ext, 2 * ext); x.fillStyle = fam.field; x.fillRect(0, 0, W, H); if (L.dark) { x.globalAlpha = duskOf(L); x.fillStyle = DUSK; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } lay(x); drawTree(x, { cx: W / 2, cy: H / 2, id: 'Q1', fam, sc, rings: sp.rings, wrap: L.wrap, L, aura: lay, labels: false, said: { n: solo ? 45 : 57, of: 635, mine: L.wrap < 1 ? 0 : L.lit ? 1 : L.charge } });
    const d = x.getImageData(0, 0, W, H).data; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { let s = 0, n = 0; for (let v = 0; v < 14; v += 3) for (let u = 0; u < 15; u += 3) { const p = ((j * 14 + v) * W + i * 15 + u) * 4; s += 0.2126 * lin[d[p]] + 0.7152 * lin[d[p + 1]] + 0.0722 * lin[d[p + 2]]; n++; } runs[j * N + i].push(s / n); }
  }
  let most = 0, lit = 0, twice = 0;
  for (const r of runs) {
    // the turning points of a brightness that has to swing by a tenth to count
    const turns = []; let dir = 0, top = r[0], low = r[0], at = 0;
    r.forEach((v, k) => { if (dir >= 0) { if (v > top) { top = v; at = k; } else if (top - v >= 0.1 && v < 0.8) { turns.push(at); dir = -1; low = v; at = k; } } if (dir <= 0) { if (v < low) { low = v; at = k; } else if (v - low >= 0.1 && low < 0.8) { turns.push(at); dir = 1; top = v; at = k; } } });
    const back = Math.abs(r[r.length - 1] - (dir > 0 ? top : low)); let q = 0; for (let k = 0; k < turns.length; k++) { let m = k; while (m < turns.length && turns[m] - turns[k] < 30) m++; q = Math.max(q, Math.ceil((m - k - 1 + (back >= 0.1 && m === turns.length ? 1 : 0)) / 2)); } most = Math.max(most, q); if (q >= 1) lit++; if (q >= 2) twice++;
  }
  console.log(`${name}, ${ALL[kind]}: at most ${most} flashes in any second in any square; ${Math.round(100 * lit / runs.length)}% of the picture sees one, ${Math.round(100 * twice / runs.length)}% two`); if (most > 3) bad++;
}
if (bad) { console.log('FAIL the light blinks'); process.exit(1); }
