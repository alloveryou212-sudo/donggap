// 한마디: short words written to the one whose birthday it is, carried from hand to hand inside the link itself.
// Nothing is sent to a server and nothing here ever becomes markup: the page sets these words with textContent and fillText only.
import { onlySeen } from './aura.js';
export const MOST = 8, ROOM = 40;      // how many people's words one link carries; how long one may be (a Korean letter or an emoji counts 1, a Latin letter a half)
const MUCH = 6;      // and never more than this many marks for each letter of it: a family emoji alone is eleven
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
export const letters = (s) => (SEG ? [...SEG.segment(String(s))].map((x) => x.segment) : Array.from(String(s)));
const wideOne = (c) => /[\u1100-\u11FF\u2E80-\uD7A3\uF900-\uFAFF\uFF00-\uFFEF]|\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(c);
export const lengthOf = (s) => letters(s).reduce((a, c) => a + (wideOne(c) ? 1 : 0.5), 0);
// one line of plain words: no line breaks, no control marks, nothing that turns the reading direction, no towers of accents
const whole = (s) => Array.from(String(s == null ? '' : s)).filter((c) => !(c.length === 1 && c >= '\uD800' && c <= '\uDFFF')).join('');
const plain = (s) => whole(s).normalize('NFC').replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]+/g, ' ').replace(/[\u061C\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\u{E0000}-\u{E001F}]/gu, '').replace(/(\p{M}{3})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
const cut = (s, room) => { let n = 0, out = ''; for (const c of letters(s)) { n += wideOne(c) ? 1 : 0.5; if (n > room || out.length + c.length > room * MUCH) break; out += c; } return out.trim(); };
export const cleanWord = (s) => cut(plain(s), ROOM);
export const tooLong = (s) => (lengthOf(plain(s)) > ROOM || plain(s).length > ROOM * MUCH);
export const fromOk = (f) => typeof f === 'string' && /^(g\.)?Q\d{1,12}\.(19|20)\d\d$/.test(f);      // at whose birthday, and of which year, a piece was drawn that is now given to somebody else
export const cleanName = (s) => letters(plain(String(s == null ? '' : s).replace(/[<>&"'#=,]+/g, ' ').replace(/\.(?=\d)/g, ' '))).slice(0, 12).join('').slice(0, 48).trim();

// what AI had said of a star in the week a piece was given: [answers that called the name, answers in all, the week]. It goes with the piece, so that a card kept for years
// keeps the numbers of its own week. Written as 45.635.20261227, and left out where nothing can be said
const dayOk = (d) => { const m = /^(20\d\d)(\d\d)(\d\d)$/.exec(d || ''); return !!m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= new Date(+m[1], +m[2], 0).getDate(); };
export const callsOk = (c) => (Array.isArray(c) && c.length === 3 && Number.isInteger(c[0]) && Number.isInteger(c[1]) && c[0] >= 1 && c[0] <= c[1] && c[1] < 1e5 && dayOk(c[2]) ? [c[0], c[1], c[2]] : null);
const callsIn = (s) => { const m = /^(\d{1,5})\.(\d{1,5})\.(\d{8})$/.exec(s || ''); return m ? callsOk([+m[1], +m[2], m[3]]) : null; }, callsOut = (c) => (callsOk(c) || []).join('.');

// ---------- in the link
// A letter: { k: who it is to (a star's Wikidata item, 'g' for the group itself, 'f.1969.엄마' for someone a person planted), Y: which year's birthday,
// list: [{ n, y, t, a, r, f }] }, where f is the birthday a given piece came from, and r counts how often they changed their words (the higher one is the newer), a is the light that person drew (0..15, star/aura.js says how) and t may then be empty. Written as lines, in whichever of UTF-8 and UTF-16 comes out shorter, in the base64 that an address can hold.
const b64 = (bytes) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
// Three marks at the end tell whether the whole of it arrived: an app that cuts a long address must not leave half a sentence under somebody's name.
// They are no lock. Whoever wants to can write a letter of their own, and the page says so where a letter is sent.
const tail = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; h ^= h >>> 15; return [0, 6, 12].map((k) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[(h >>> k) & 63]).join(''); };
const sum = (t) => t + tail(t), code = (s) => { const u8 = new TextEncoder().encode(s); if (u8.length <= s.length * 2) return sum('c' + b64(u8)); const u16 = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); u16[2 * i] = c >> 8; u16[2 * i + 1] = c & 255; } return sum('d' + b64(u16)); };
function decode(t) {
  if (!/^[cd][\w-]{4,8000}$/.test(t || '')) return null; const all = t.slice(0, -3); if (tail(all) !== t.slice(-3)) return null; const b = unb64(all.slice(1)); if (t[0] === 'c') return new TextDecoder('utf-8', { fatal: true }).decode(b); let s = ''; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] * 256 + b[i + 1]); return s;
}
export const pack = (L) => code([L.k, L.Y, ...L.list.slice(-MOST).flatMap((p) => [p.n, p.y + (p.a == null ? '' : 'abcdefghijklmnop'[p.a]) + (p.r > 0 ? Math.min(99, p.r) : ''), p.t + (p.a != null && p.f ? `\t${callsOut(p.c)}\t${p.f}` : '')])].join('\n'));
export function unpack(t) {
  try {
    const s = decode(t); if (s == null) return null;
    const r = s.split('\n'), f = /^f\.(\d{4})\.(.+)$/.exec(r[0]), Y = +r[1], k = f ? folkKey(cleanName(f[2]), +f[1]) : r[0]; if (!(f ? yearOk(+f[1]) && cleanName(f[2]) : /^(g|Q\d{1,12})$/.test(k)) || !yearOk(Y)) return null;
    const list = []; for (let i = 2; i + 2 < r.length && list.length < MOST; i += 3) { const m = /^(\d{4})([a-p]?)(\d{0,2})$/.exec(r[i + 1]) || [], [w, said, from] = r[i + 2].split('\t'), c = callsIn(said), p = { n: cleanName(r[i]), y: +m[1], t: cleanWord(w), ...(m[2] && fromOk(from) ? { f: from, ...(c ? { c } : {}) } : {}), ...(m[2] ? { a: m[2].charCodeAt(0) - 97 } : {}), ...(+m[3] ? { r: +m[3] } : {}) }; if (p.n && (p.t || m[2]) && yearOk(p.y)) list.push(p); }
    return list.length ? { k, Y, list } : null;
  } catch { return null; }
}
// A piece and a few words for somebody: who sends it, to whom (to; empty: to everybody they love), on which day (d, as 20270218), which piece (a) and at whose birthday it came (f);
// w: on the card the words are the large thing; c: what AI had said of the star that week. Nothing else is in it: no year of birth, no birthday, no count of draws. The first links had neither to nor d, and open all the same.
export const packGift = (G) => code(['p', cleanName(G.n), G.a == null || !fromOk(G.f) ? '' : 'abcdefghijklmnop'[G.a] + G.f, cleanWord(G.t), ...(G.to == null ? [] : [cleanName(G.to), (dayOk(G.d) ? G.d : '') + (G.w ? 'w' : '') + (callsOk(G.c) ? '.' + callsOut(G.c) : '')])].join('\n'));
export function unpackGift(t) { try { const s = decode(t); if (s == null) return null; const r = s.split('\n'), m = /^([a-p])(.+)$/.exec(r[2] || ''), n = cleanName(r[1]), w = cleanWord(r[3]); if (r[0] !== 'p' || (r.length !== 4 && r.length !== 6) || !n) return null; const d = r.length === 6 ? /^(\d{8})?(w?)(?:\.([\d.]+))?$/.exec(r[5]) || [] : [], G = { n, t: w, ...(r.length === 6 ? { to: cleanName(r[4]), ...(dayOk(d[1]) ? { d: d[1] } : {}), ...(d[2] ? { w: 1 } : {}), ...(callsIn(d[3]) ? { c: callsIn(d[3]) } : {}) } : {}), ...(m && fromOk(m[2]) ? { a: m[1].charCodeAt(0) - 97, f: m[2] } : {}) }; return G.t || (G.a != null && !onlySeen(G.a)) ? G : null; } catch { return null; } }
const yearOk = (y) => Number.isInteger(y) && y >= 1900 && y <= 2100;
export const folkKey = (n, y) => `f.${y}.${n}`;
export const folkOf = (k) => { const m = /^f\.(\d{4})\.(.+)$/.exec(k || ''); return m ? { y: +m[1], n: m[2] } : null; };
const same = (p, q) => p.n === q.n && p.y === q.y;
// two lists of one letter laid together: the order they were written in, one word a person (the later one stands)
export const join = (a, b) => b.reduce((l, p) => { const i = l.findIndex((x) => same(x, p)); if (i < 0) return [...l, p]; const c = [...l]; c[i] = p; return c; }, a);

// ---------- on the picture: words broken into lines, between words where there are spaces and never before a closing mark
export function lines(text, width, measure) {
  const out = []; let now = '';
  const push = (w, gap) => { const t = now ? now + gap + w : w; if (measure(t) <= width) { now = t; return true; } return false; };
  for (const w of text.split(' ')) {
    if (push(w, ' ')) continue; if (measure(w) <= width) { if (now) out.push(now); now = w; continue; }
    let gap = ' '; for (const c of letters(w)) { if (!push(c, gap)) { if (/^[.,!?~。、！？」』）)…ー]/.test(c) && letters(now).length > 1) { const l = letters(now), last = l.pop(); out.push(l.join('')); now = last + c; } else { if (now) out.push(now); now = c; } } gap = ''; }
  }
  if (now) out.push(now); return out;
}
