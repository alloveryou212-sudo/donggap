// 별조각 뽑기: which piece of the light a person draws on a birthday ("aura" in the code, as it was called at first). Seven of them, drawn by chance, once for each birthday.
// The odds are the numbers written here, and the page prints these same numbers. Nothing is bought or won: there is no money in it anywhere.
// A piece is kept and sent by its place in this list, so a place never changes: new ones are added at the end. ORDER is how they are shown, the commonest first.
export const AURAS = [{ id: 'pearl', pct: 35 }, { id: 'sunset', pct: 18 }, { id: 'aurora', pct: 7 }, { id: 'rainbow', pct: 1 }, { id: 'dew', pct: 25 }, { id: 'halo', pct: 11 }, { id: 'galaxy', pct: 3 }];
export const ORDER = [0, 4, 1, 5, 2, 6, 3];
const any32 = () => crypto.getRandomValues(new Uint32Array(1))[0], EVEN = 4294967200;      // the last 96 numbers of the 2^32 are thrown back, so each of the hundred is equally likely
export function drawOne(next = any32) { let u; do u = next(); while (u >= EVEN); u %= 100; for (const k of ORDER) { if (u < AURAS[k].pct) return k; u -= AURAS[k].pct; } return ORDER[0]; }
// How a letter carries it: 0..3 the first four, 4..7 the same four when they were only a preview, 8..10 the three that came later, 11..13 those as a preview. Links sent when there were four read as they always did.
export const MARKS = 14, markOf = (kind, pre = false) => (kind < 4 ? kind + (pre ? 4 : 0) : kind + (pre ? 7 : 4)), kindOf = (a) => (a < 8 ? a % 4 : 4 + (a - 8) % 3), onlySeen = (a) => (a < 8 ? a > 3 : a > 10);
