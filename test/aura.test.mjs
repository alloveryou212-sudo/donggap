// Are the odds on the page the odds of the draw? usage: node test/aura.test.mjs [how many draws]
import assert from 'node:assert/strict'; import { AURAS, drawOne } from '../star/aura.js';
assert.equal(AURAS.reduce((a, x) => a + x.pct, 0), 100);
// every one of the hundred numbers once: exactly as many of each as the page says
const each = [0, 0, 0, 0]; for (let u = 0; u < 100; u++) each[drawOne(() => u)]++; assert.deepEqual(each, AURAS.map((a) => a.pct));
// the few numbers at the very top of 2^32, which would favour the first of the hundred, are thrown back and drawn again
{ const q = [4294967295, 4294967200, 7]; assert.equal(drawOne(() => q.shift()), 0); assert.equal(q.length, 0); let n = 0; assert.equal(drawOne(() => (n++, 4294967199)), 3); assert.equal(n, 1); }
// and a great many real draws, with the browser's own source of chance
const N = +(process.argv[2] || 2e6), got = [0, 0, 0, 0]; { const pool = new Uint32Array(16384); let i = pool.length; const next = () => { if (i >= pool.length) { crypto.getRandomValues(pool); i = 0; } return pool[i++]; }; for (let k = 0; k < N; k++) got[drawOne(next)]++; }
const chi = got.reduce((a, g, k) => a + (g - N * AURAS[k].pct / 100) ** 2 / (N * AURAS[k].pct / 100), 0); console.log(`${N.toLocaleString('en-US')} draws: ${AURAS.map((a, k) => `${a.id} ${(100 * got[k] / N).toFixed(3)}% (said ${a.pct}%)`).join(', ')}; chi-square ${chi.toFixed(2)} (over 21.1 happens once in ten thousand)`); assert.ok(chi < 21.1);
