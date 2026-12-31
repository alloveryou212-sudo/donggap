// 「등짝」: telling what a capture shows from the words read on it. No picture leaves the device: this works on the words alone.
// tell(words, size) → { name, entry, sure, price, others, why }.  words: [{ t, c, x0, y0, x1, y1, h }] with places as fractions of the picture.
(function (g) {
  const LEX = g.DJLEX || [];
  // Hangul syllables into their letters, so that one misread letter is one small slip and not a whole wrong syllable
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const jamo = (s) => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0) - 0xac00; if (c >= 0 && c < 11172) { o += CHO[Math.floor(c / 588)] + JUNG[Math.floor(c % 588 / 28)] + (c % 28 ? JONG[c % 28] : ''); } else o += ch.toLowerCase(); } return o; };
  const dist = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return max + 1; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < lo) lo = q[j]; } if (lo > max) return max + 1; p = q; } return p[b.length]; };
  const KEYS = []; LEX.forEach((e, i) => e[2].forEach((k) => KEYS.push({ k, kk: k.replace(/\s+/g, ''), j: jamo(k.replace(/\s+/g, '')), i, n: [...k.replace(/\s+/g, '')].length })));
  KEYS.sort((a, b) => b.n - a.n);
  // words that say the page sells something FOR the thing, not the thing itself
  const FOR = ['전용', '호환', '부품', '액세서리', '악세사리', '악세서리'];
  // words of the shop itself, never of the thing
  const SHOP = ['장바구니', '바로구매', '구매하기', '선물하기', '쿠폰', '배송', '리뷰', '후기', '스토어', '공식', '혜택', '적립', '카드', '회원', '검색', '홈', '찜', '문의', '상품정보', '옵션', '수량', '결제', '주문', '무료배송', '오늘출발', '카테고리', '브랜드', '랭킹', '세일', '타임딜', '특가'];
  const clean = (t) => t.replace(/[^0-9A-Za-z가-힣+]/g, '');
  function matchToken(tok, strict) {      // → [{ i, k, q }] q: how good (1 whole word or its end, .7 inside, .6 one letter off). strict: whole word or its end only
    const out = [], n = [...tok].length; if (!n) return out; const tj = jamo(tok);
    for (const K of KEYS) {
      if (K.n > n + 1) continue;
      if (tok === K.kk) out.push({ i: K.i, k: K.k, q: 1, n: K.n });
      else if (K.n >= 2 && tok.endsWith(K.kk)) out.push({ i: K.i, k: K.k, q: 0.95, n: K.n });
      else if (strict) continue;
      else if (K.n >= 3 && tok.includes(K.kk)) out.push({ i: K.i, k: K.k, q: 0.7, n: K.n });
      else if (K.n >= 4 && n >= K.n) {      // one letter misread, long words only: compare the end of the word, letter by letter
        const tail = jamo([...tok].slice(-K.n).join('')); if (dist(tail, K.j, 1) <= 1) out.push({ i: K.i, k: K.k, q: 0.6, n: K.n });
      }
    }
    if (!out.length) return out; const best = Math.max(...out.map((o) => o.q * (1 + o.n * 0.05))); return out.filter((o) => o.q * (1 + o.n * 0.05) >= best - 1e-9).slice(0, 1);
  }
  function priceOf(words) {      // the amount in the biggest letters that ends in 원
    let best = null; const txt = (w) => w.t.replace(/\s/g, '');
    for (let i = 0; i < words.length; i++) {
      const w = words[i], t = txt(w) + (words[i + 1] && Math.abs(words[i + 1].y0 - w.y0) < w.h * 0.6 && /^원/.test(txt(words[i + 1])) ? '원' : '');
      const m = t.match(/(\d{1,3}(?:[,.]\d{3})+|\d{4,7})원/); if (!m) continue; const v = +m[1].replace(/[,.]/g, ''); if (v < 500 || v > 30000000) continue;
      if (!best || w.h > best.h * 1.08) best = { v, h: w.h };
    }
    return best ? best.v : null;
  }
  function tell(words, size) {
    const score = new Map(), seen = new Map(); let forWord = false;
    const hs = words.map((w) => w.h).filter((h) => h > 0).sort((a, b) => a - b), hMed = hs[hs.length >> 1] || 0.02;
    // lines: the words of one line stand together, and the last thing named on a line is what the line is about
    const lines = new Map(); for (const w of words) { const key = w.ln != null ? 'l' + w.ln : Math.round(w.y0 / Math.max(0.004, w.h * 0.7)); if (!lines.has(key)) lines.set(key, []); lines.get(key).push(w); }
    const asp = size && size.w && size.h ? size.h / size.w : 2;      // places are fractions of the picture: a gap across is measured against the height of the letters
    for (const raw of lines.values()) {
      // the reader often cuts one Korean word into pieces: pieces that stand close together are put back into one word
      raw.sort((a, b) => a.x0 - b.x0); const lh = raw.map((w) => w.h).sort((a, b) => a - b)[raw.length >> 1] || 0.02, ws = [];
      for (const w of raw) { const p = ws[ws.length - 1]; if (p && (w.x0 - p.x1) < lh * asp * 0.22 && !/[)(\]\[>]/.test(p.t.slice(-1) + w.t[0])) { p.t += w.t; p.x1 = w.x1; p.c = Math.min(p.c, w.c); p.h = Math.max(Math.min(p.h, w.h), lh); } else ws.push({ ...w }); }
      const toks = ws.map((w) => clean(w.t)), hits = [];
      const isFor = toks.some((t) => FOR.some((f) => t.includes(f))), isShop = toks.filter((t) => SHOP.some((f) => t === f || t.startsWith(f))).length >= Math.max(1, toks.length * 0.5);
      const plus = ws.findIndex((w, i) => i > 0 && (/^\+/.test(w.t.trim()) || /증정|사은품|덤/.test(toks[i])));      // what comes after a plus sign is thrown in, not what is bought
      // a word may still lie in two or three pieces: try the pieces joined too, and let the longest sure word win its place
      const cands = []; for (let i = 0; i < toks.length; i++) for (let len = 1; len <= 4 && i + len <= toks.length; len++) { const t = toks.slice(i, i + len).join(''); for (const m of matchToken(t, len > 1)) cands.push({ ...m, q: len > 1 ? m.q * 0.92 : m.q, a: i, b: i + len - 1 }); }
      cands.sort((x, y) => y.q * y.n - x.q * x.n); const used = new Set();
      for (const c of cands) { let free = true; for (let i = c.a; i <= c.b; i++) if (used.has(i)) free = false; if (!free) continue; for (let i = c.a; i <= c.b; i++) used.add(i); hits.push({ ...c, w: ws[c.b], pos: c.b }); }
      hits.sort((x, y) => x.pos - y.pos);
      if (!hits.length) {      // still nothing: look for a long word of a thing anywhere in the line with the spaces taken out
        const all = toks.join(''); for (const K of KEYS) if (K.n >= 3 && all.includes(K.kk)) { hits.push({ i: K.i, k: K.k, q: 0.7, n: K.n, w: ws[0], pos: 0, a: 0, b: 0 }); break; }
      }
      if (!hits.length) continue;
      const long = Math.min(1.6, 0.7 + toks.filter((t) => [...t].length >= 2).length * 0.15);      // a product name is a line of several words
      hits.forEach((hgt, j) => {
        const acc = !!(LEX[hgt.i][3] && LEX[hgt.i][3].acc), prev = hits[j - 1], next = hits[j + 1];
        // "vacuum filter": the thing named right after another thing is what is sold. "air purifier ... H13 filter ...": a part named further on is only a feature.
        const head = acc ? (prev && hgt.a - prev.b <= 1 ? 1.7 : 0.45) : (next && LEX[next.i][3] && LEX[next.i][3].acc && next.a - hgt.b <= 1 ? 0.45 : j === hits.length - 1 ? 1.35 : 1);
        const big = Math.min(2.2, Math.max(0.6, hgt.w.h / hMed)), conf = Math.max(0.3, (hgt.w.c || 60) / 100), after = plus > 0 && hgt.a >= plus ? 0.3 : 1;
        let s = hgt.q * big * head * conf * long * after * (isShop ? 0.25 : 1); if (isFor && !acc) { s *= 0.5; forWord = true; }
        score.set(hgt.i, (score.get(hgt.i) || 0) + s); if (!seen.has(hgt.i) || seen.get(hgt.i).s < s) seen.set(hgt.i, { s, k: hgt.k, q: hgt.q });
      });
    }
    const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]), price = priceOf(words);
    if (!ranked.length) return { name: null, entry: null, sure: false, price, others: [], why: 'no word of a thing' };
    const [i, s] = ranked[0], second = ranked[1] ? ranked[1][1] : 0, e = LEX[i], q = seen.get(i).q;
    const sure = s >= 0.75 && s >= second * 1.45 && !(forWord && s < 2.2) && q >= 0.6;
    return { name: e[0], entry: e, sure, price, others: ranked.slice(1, 4).map(([j]) => LEX[j][0]), why: `${seen.get(i).k} ${s.toFixed(2)} vs ${second.toFixed(2)}${forWord ? ' for' : ''}` };
  }
  g.DJTELL = { tell, jamo, dist, matchToken, priceOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
