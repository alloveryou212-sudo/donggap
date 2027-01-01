// 별조각 뽑기: which piece of the light a person draws on a birthday ("aura" in the code, as it was called at first). Four of them, drawn by chance, once for each birthday.
// The odds are the numbers written here, and the page prints these same numbers. Nothing is bought or won: there is no money in it anywhere.
export const AURAS = [{ id: 'pearl', pct: 60 }, { id: 'sunset', pct: 27 }, { id: 'aurora', pct: 12 }, { id: 'rainbow', pct: 1 }];
const any32 = () => crypto.getRandomValues(new Uint32Array(1))[0], EVEN = 4294967200;      // the last 96 numbers of the 2^32 are thrown back, so each of the hundred is equally likely
export function drawOne(next = any32) { let u; do u = next(); while (u >= EVEN); u %= 100; let k = 0; while (u >= AURAS[k].pct) u -= AURAS[k++].pct; return k; }
