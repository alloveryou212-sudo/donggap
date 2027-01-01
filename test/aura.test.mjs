// Are the odds on the page the odds of the draw? usage: node test/aura.test.mjs [how many draws]
import assert from 'node:assert/strict'; import { AURAS, ORDER, MARKS, markOf, kindOf, onlySeen, drawOne } from '../star/aura.js';
assert.equal(AURAS.reduce((a, x) => a + Math.round(x.pct * 10), 0), 1000); assert.ok(AURAS.every((x) => Number.isInteger(+(x.pct * 10).toFixed(6))));
// shown the commonest first; each place in the list keeps its meaning, and what was sent when there were four reads as it did
assert.deepEqual(ORDER.map((k) => AURAS[k].pct), [34.9, 25, 18, 11, 7, 3, 1, 0.1]); assert.deepEqual([...ORDER].sort(), [0, 1, 2, 3, 4, 5, 6, 7]); assert.deepEqual(AURAS.slice(0, 4).map((a) => a.id), ['pearl', 'sunset', 'aurora', 'rainbow']);
{ const seen = new Set(); for (let k = 0; k < 8; k++) for (const pre of [false, true]) { const a = markOf(k, pre); assert.equal(kindOf(a), k); assert.equal(onlySeen(a), pre); assert.ok(a >= 0 && a < MARKS); seen.add(a); } assert.equal(seen.size, MARKS); } for (let a = 0; a < 8; a++) { assert.equal(kindOf(a), a % 4); assert.equal(onlySeen(a), a > 3); } for (let a = 8; a < 14; a++) { assert.equal(kindOf(a), 4 + (a - 8) % 3); assert.equal(onlySeen(a), a > 10); }
// every one of the thousand numbers once: exactly as many of each as the page says
const each = AURAS.map(() => 0); for (let u = 0; u < 1000; u++) each[drawOne(() => u)]++; assert.deepEqual(each, AURAS.map((a) => Math.round(a.pct * 10)));
// the few numbers at the very top of 2^32, which would favour the first of the thousand, are thrown back and drawn again
{ const q = [4294967295, 4294967000, 7]; assert.equal(drawOne(() => q.shift()), 0); assert.equal(q.length, 0); let n = 0; assert.equal(drawOne(() => (n++, 4294966999)), 7); assert.equal(n, 1); }
// and a great many real draws, with the browser's own source of chance
const N = +(process.argv[2] || 2e7), got = AURAS.map(() => 0); { const pool = new Uint32Array(16384); let i = pool.length; const next = () => { if (i >= pool.length) { crypto.getRandomValues(pool); i = 0; } return pool[i++]; }; for (let k = 0; k < N; k++) got[drawOne(next)]++; }
const chi = got.reduce((a, g, k) => a + (g - N * AURAS[k].pct / 100) ** 2 / (N * AURAS[k].pct / 100), 0); console.log(`${N.toLocaleString('en-US')} draws: ${AURAS.map((a, k) => `${a.id} ${(100 * got[k] / N).toFixed(3)}% (said ${a.pct}%)`).join(', ')}; chi-square ${chi.toFixed(2)} (over 29.9 happens once in ten thousand)`); assert.ok(chi < 29.9);
