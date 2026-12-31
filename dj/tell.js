// 「등짝」: telling what a capture shows from the words read on it. No picture leaves the device: this works on the words alone.
// tell(words, size) → { name, entry, sure, list, price, others, why }
//   words: [{ t, c, x0, y0, x1, y1, h, ln }] places as fractions of the picture, ln the line the reader put the word on.
//   sure false means: do not pretend, ask. list true means: several things with prices of their own are on the capture.
(function (g) {
  const LEX = g.DJLEX || [], EN = g.DJLEX_EN || {};
  // Hangul syllables into their letters, so that one misread letter is one small slip and not a whole wrong syllable
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const jamo = (s) => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0) - 0xac00; if (c >= 0 && c < 11172) { o += CHO[Math.floor(c / 588)] + JUNG[Math.floor(c % 588 / 28)] + (c % 28 ? JONG[c % 28] : ''); } else o += ch.toLowerCase(); } return o; };
  const dist = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return max + 1; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < lo) lo = q[j]; } if (lo > max) return max + 1; p = q; } return p[b.length]; };
  const KEYS = []; LEX.forEach((e, i) => e[2].forEach((k) => KEYS.push({ k, kk: k.replace(/\s+/g, ''), j: jamo(k.replace(/\s+/g, '')), i, n: [...k.replace(/\s+/g, '')].length })));
  KEYS.sort((a, b) => b.n - a.n);
  const NAMEI = new Map(LEX.map((e, i) => [e[0], i])), ENI = new Map(Object.entries(EN).map(([k, n]) => [k, NAMEI.get(n)]).filter(([, i]) => i != null));
  // words that say the page sells something FOR the thing, not the thing itself
  const FOR = ['전용', '호환', '부품'];
  // words of the shop itself, never of the thing
  const SHOP = ['장바구니', '바로구매', '구매하기', '선물하기', '쿠폰', '배송', '리뷰', '후기', '스토어', '공식', '혜택', '적립', '카드', '회원', '검색', '홈', '찜', '문의', '상품정보', '옵션', '수량', '결제', '주문', '무료배송', '오늘출발', '카테고리', '브랜드', '랭킹', '세일', '타임딜', '특가', '로그인', '가입', '이벤트', '기획전', '추천', '인기'];
  // words that look like a thing and are not one: grammar ("처음이라면"), delivery small print ("도서산간"), the shop's own menus and coupons
  const NOT = [/(이|아니|더|보|하|였|었|다|시|으)라면/g, /(쿠폰|폰|혜택|웰컴)팩/g, /도서.?산간|도서지역|제주.?도서|산간지역/g, /멤버십|멤버쉽/g, /선물하기|선물포장/g, /카드(사|결제|할인|혜택)/g];
  // what stands right after the word of a thing: "…스니커즈입니다" says what this is, "양말을 신은 듯" only mentions it
  const TAIL = [[/^(입니다|이에요|예요|이다|입니다만)/, 1.6], [/^(을|를|처럼|같은|같이|과|와|에|에서|으로|로|의|도|만|보다|이나|나)$/, 0.55]];
  const split = (t) => t.split(/[\/·|_()\[\]<>~:;!?"'`*=]+|,(?!\d{3})|-(?=\D)|(?<=\D)-/).map((x) => x.replace(/[^0-9A-Za-z가-힣+.%,-]/g, '').replace(/^,+|,+$/g, '')).filter(Boolean);
  function matchToken(tok, strict) {      // → [{ i, k, q, n, tail }] q: how good (1 whole word, .95 its end, .7 inside, .6 one letter off). strict (pieces joined): the join itself must be the word
    const out = [], n = [...tok].length; if (!n) return out;
    if (/^[A-Za-z][A-Za-z.-]*$/.test(tok)) {      // an English word: whole words only
      const w = tok.toLowerCase().replace(/\.+$/, ''); for (const v of [w, w.replace(/s$/, ''), w.replace(/es$/, '')]) if (ENI.has(v)) { out.push({ i: ENI.get(v), k: v, q: 0.95, n: Math.min(4, v.length / 2), tail: 1 }); break; }
      return out;
    }
    for (const K of KEYS) {
      if (K.n > n + 1) continue;
      if (tok === K.kk) out.push({ i: K.i, k: K.k, q: K.n === 1 ? 0.7 : 1, n: K.n, tail: 1 });
      else if (!strict && K.n >= 2 && tok.endsWith(K.kk)) out.push({ i: K.i, k: K.k, q: 0.95, n: K.n, tail: 1 });
      else if (K.n >= 2 && tok.startsWith(K.kk) && TAIL.some(([r]) => r.test(tok.slice(K.kk.length)))) { const rest = tok.slice(K.kk.length); out.push({ i: K.i, k: K.k, q: 0.95, n: K.n, tail: TAIL.find(([r]) => r.test(rest))[1] }); }
      else if (strict) continue;
      else if (K.n >= 3 && tok.includes(K.kk)) out.push({ i: K.i, k: K.k, q: 0.7, n: K.n, tail: 1 });
      else if (K.n >= 4 && n >= K.n) {      // one letter misread, long words only: compare the end of the word, letter by letter
        const tail = jamo([...tok].slice(-K.n).join('')); if (dist(tail, K.j, 1) <= 1) out.push({ i: K.i, k: K.k, q: 0.6, n: K.n, tail: 1 });
      }
    }
    if (!out.length) return out; const best = Math.max(...out.map((o) => o.q * (1 + o.n * 0.05))); return out.filter((o) => o.q * (1 + o.n * 0.05) >= best - 1e-9).slice(0, 1);
  }
  // the lines of the capture, with the pieces of one word put back together
  function linesOf(words, asp) {
    const by = new Map(); for (const w of words) { const key = w.ln != null ? 'l' + w.ln : Math.round(w.y0 / Math.max(0.004, w.h * 0.7)); if (!by.has(key)) by.set(key, []); by.get(key).push(w); }
    const out = [];
    for (const raw of by.values()) {
      raw.sort((a, b) => a.x0 - b.x0); const lh = raw.map((w) => w.h).sort((a, b) => a - b)[raw.length >> 1] || 0.02, ws = [];
      for (const w of raw) { const p = ws[ws.length - 1]; if (p && (w.x0 - p.x1) < lh * asp * 0.22 && /[가-힣]$/.test(p.t) && /^[가-힣]/.test(w.t)) { p.t += w.t; p.x1 = w.x1; p.c = Math.min(p.c, w.c); p.h = Math.max(Math.min(p.h, w.h), lh); } else ws.push({ ...w }); }
      const toks = []; let crumbs = 0;
      ws.forEach((w) => { if (/>/.test(w.t)) crumbs++; split(w.t).forEach((t) => toks.push({ t, w })); });
      out.push({ y: raw.map((w) => w.y0).sort((a, b) => a - b)[raw.length >> 1], h: lh, ws, toks, crumb: crumbs > 0 && toks.length >= 2, text: ws.map((w) => w.t).join(' ') });
    }
    return out.sort((a, b) => a.y - b.y);
  }
  // every amount of money on the capture. side: small print about points, delivery, coupons — not what the thing costs
  function amounts(lines) {
    const out = [];
    for (const L of lines) L.toks.forEach((tk, i) => {
      const t = tk.t.replace(/^\d{1,2}%/, ''), nx = L.toks[i + 1] ? L.toks[i + 1].t : '', pv = L.toks.slice(Math.max(0, i - 2), i).map((x) => x.t).join(' ');
      const m = t.match(/(\d{1,3}(?:,\d{3})+)(원?)(.*)$/) || t.match(/^(\d{1,3}(?:\.\d{3})+|\d{4,8})(원)(.*)$/) || (/^원/.test(nx) ? t.match(/^(\d{1,3}(?:\.\d{3})+|\d{4,8})()()$/) : null); if (!m) return;
      const comma = /,/.test(m[1]), won = !!m[2] || /^원/.test(nx);
      const v = +m[1].replace(/[,.]/g, ''); if (v < 500 || v > 30000000) return;
      const after = m[3] + ' ' + nx + ' ' + (L.toks[i + 2] ? L.toks[i + 2].t : '');
      if (!won && /^(회|개|명|건|점|매|장|일|년|번|위|kg|g|ml|L|cm|mm)/.test((m[3] || '') + nx)) return;      // "2,000회": a count, not money
      const side = /적립|추가|이상|할인쿠폰/.test(after) || /최대|산간|제주|배송비|추가|적립|머니|이상구매/.test(pv) || /이상|배송비/.test(L.text);
      out.push({ v, won, comma, h: tk.w.h, y: tk.w.y0, x: (tk.w.x0 + tk.w.x1) / 2, side });
    });
    return out;
  }
  function priceOf(words, size) {      // the amount in the biggest letters; of two that stand together in such letters, the lower one is what is paid
    const lines = linesOf(words, size && size.w && size.h ? size.h / size.w : 2), am = amounts(lines).filter((a) => !a.side);
    return pick(am);
  }
  function pick(am) {
    if (!am.length) return null; const hmax = Math.max(...am.map((a) => a.h)), top = am.filter((a) => a.h >= hmax * 0.8), lead = top.reduce((b, a) => (a.h > b.h ? a : b), top[0]);
    const near = top.filter((a) => Math.abs(a.y - lead.y) < 0.06); return near.reduce((b, a) => (a.v < b.v ? a : b), near[0]);
  }
  function isList(am) {      // several things with prices of their own: two rows of prices side by side, or four prices in a column a row apart
    const rows = []; for (const a of am) { if (!a.comma && !a.won) continue; let r = rows.find((q) => Math.abs(q.y - a.y) < 0.014); if (!r) rows.push(r = { y: a.y, xs: [] }); r.xs.push(a.x); }
    const grid = rows.filter((r) => r.xs.some((x) => x < 0.47) && r.xs.some((x) => x > 0.53)).length;
    if (grid >= 2 || rows.some((r) => r.xs.length >= 3 && Math.max(...r.xs) - Math.min(...r.xs) > 0.5)) return true;
    const main = am.filter((a) => !a.side); if (main.length < 4) return false; const h = main.map((a) => a.h).sort((a, b) => a - b)[main.length >> 1];
    const ys = main.filter((a) => Math.abs(a.h - h) < h * 0.18).map((a) => a.y).sort((a, b) => a - b); let n = ys.length ? 1 : 0, last = ys[0];
    for (const y of ys) if (y - last >= 0.085) { n++; last = y; }
    return n >= 4;
  }
  function tell(words, size) {
    const asp = size && size.w && size.h ? size.h / size.w : 2, lines = linesOf(words, asp), am = amounts(lines), paid = pick(am.filter((a) => !a.side)), list = isList(am);
    const score = new Map(), seen = new Map(), pairs = new Set(); let forWord = false;
    const hs = words.map((w) => w.h).filter((h) => h > 0).sort((a, b) => a - b), hMed = hs[hs.length >> 1] || 0.02;
    for (const L of lines) {
      const toks = L.toks.map((x) => x.t), hits = [];
      { const at = []; let all = ''; toks.forEach((t, i) => { for (const ch of t) { at.push(i); all += ch; } }); for (const r of NOT) { r.lastIndex = 0; let m; while ((m = r.exec(all))) { for (let c = m.index; c < m.index + m[0].length; c++) toks[at[c]] = ''; if (!m[0].length) r.lastIndex++; } } }
      const isFor = toks.some((t) => FOR.some((f) => t.includes(f))), isShop = toks.filter((t) => SHOP.some((f) => t === f || t.startsWith(f))).length >= Math.max(1, toks.length * 0.5);
      const plus = L.toks.findIndex((x, i) => i > 0 && (/^\+/.test(x.t) || /증정|사은품|덤/.test(x.t)));      // what comes after a plus sign is thrown in, not what is bought
      // a word may still lie in two or three pieces: try the pieces joined too, and let the longest sure word win its place
      const cands = []; for (let i = 0; i < toks.length; i++) for (let len = 1; len <= 4 && i + len <= toks.length; len++) { const t = toks.slice(i, i + len).join(''); if (len > 1 && /[A-Za-z]/.test(t)) continue; for (const m of matchToken(t, len > 1)) cands.push({ ...m, q: len > 1 ? m.q * 0.92 : m.q, a: i, b: i + len - 1 }); }
      cands.sort((x, y) => y.q * y.n - x.q * x.n); const used = new Set();
      for (const c of cands) { let free = true; for (let i = c.a; i <= c.b; i++) if (used.has(i)) free = false; if (!free) continue; for (let i = c.a; i <= c.b; i++) used.add(i); hits.push({ ...c, w: L.toks[c.b].w, pos: c.b }); }
      hits.sort((x, y) => x.pos - y.pos);
      if (!hits.length) continue;
      const long = Math.min(1.5, 0.75 + toks.filter((t) => [...t].length >= 2).length * 0.12);      // a product name is a line of several words
      const edge = L.y < 0.065 || L.y > 0.93 ? 0.35 : 1;      // the shop's own bars at the top and the bottom
      const up = paid ? paid.y - L.y : -1, byPrice = up >= -0.012 && up <= 0.12 ? 1.8 : up > 0.12 && up <= 0.26 ? 1.2 : 1;      // the name stands just above what it costs; words in the picture above it count less
      const perk = /포인트|적립|혜택|카드사|무이자|웹툰/.test(L.text) ? 0.45 : 1;      // a line about points and perks is not about the thing
      hits.forEach((hgt, j) => {
        if (hgt.n === 1 && byPrice === 1) return;      // a word of one syllable ("팩", "책") counts only where the name stands
        const E = LEX[hgt.i], acc = !!(E[3] && E[3].acc), prev = hits[j - 1], next = hits[j + 1];
        // "vacuum filter": the thing named right after another thing is what is sold. "air purifier ... H13 filter ...": a part named further on is only a feature.
        let head;
        if (acc) head = prev && hgt.a - prev.b <= 1 ? 1.7 : 0.45;
        else if (next && LEX[next.i][3] && LEX[next.i][3].acc && next.a - hgt.b <= 1) head = 0.45;
        else if (next && !L.crumb && next.i !== hgt.i && !(LEX[next.i][3] && LEX[next.i][3].acc) && next.a - hgt.b <= 2 && !(plus > 0 && next.a >= plus)) { head = 0.45; pairs.add(Math.min(hgt.i, next.i) + '-' + Math.max(hgt.i, next.i)); }      // "padding coat", "matte lipstick", "camping chair": in Korean the last word is the thing, the one before only says what kind
        else head = j === hits.length - 1 ? 1.35 : 1;
        const big = Math.min(1.6, Math.max(0.6, hgt.w.h / hMed)), conf = Math.max(0.3, (hgt.w.c || 60) / 100), after = plus > 0 && hgt.a >= plus ? 0.3 : 1;
        const like = L.toks[hgt.b + 1] && /^(같|처럼|대신|보다|느낌)/.test(L.toks[hgt.b + 1].t) ? 0.5 : 1;      // "…크림 같은 선크림": only a likeness
        let s = hgt.q * big * head * conf * long * after * edge * byPrice * perk * like * (hgt.tail || 1) * (isShop ? 0.25 : 1) * (L.crumb ? 1.4 : 1); if (isFor && !acc) { s *= 0.5; forWord = true; }
        score.set(hgt.i, (score.get(hgt.i) || 0) + s); if (!seen.has(hgt.i) || seen.get(hgt.i).s < s) { const wa = L.toks[hgt.a].w, wb = L.toks[hgt.b].w; seen.set(hgt.i, { s, k: hgt.k, q: hgt.q, box: { x0: Math.min(wa.x0, wb.x0), y0: Math.min(wa.y0, wb.y0), x1: Math.max(wa.x1, wb.x1), y1: Math.max(wa.y1, wb.y1) } }); }
      });
    }
    const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]), price = paid ? paid.v : null;
    if (!ranked.length) return { name: null, entry: null, sure: false, list, price: list ? null : price, others: [], why: 'no word of a thing' };
    const [i, s] = ranked[0], e = LEX[i], q = seen.get(i).q;
    // "롱 패딩 코트": two words for one thing on one line do not argue with each other
    const rival = ranked.slice(1).find(([j]) => !pairs.has(Math.min(i, j) + '-' + Math.max(i, j))), second = rival ? rival[1] : 0;
    const sure = !list && s >= (paid ? 1.2 : 1.8) && s >= second * 1.45 && !(forWord && s < 2.2) && q >= 0.6;
    return { name: e[0], entry: e, sure, list, price: list ? null : price, others: ranked.slice(1, 4).map(([j]) => LEX[j][0]), otherIndex: ranked.slice(1, 4).map(([j]) => j), index: i, word: seen.get(i).k, exact: q >= 0.95, box: seen.get(i).box, why: `${seen.get(i).k} ${s.toFixed(2)} vs ${second.toFixed(2)}${forWord ? ' for' : ''}${list ? ' list' : ''} [${ranked.slice(1, 4).map(([j, v]) => LEX[j][0] + ' ' + v.toFixed(1)).join(', ')}]` };
  }
  // a name I typed myself: which thing of the list is it, if any
  function named(text) {
    const ts = String(text).trim().split(/\s+/).filter(Boolean); if (!ts.length) return null;
    const words = ts.map((t, i) => ({ t, c: 95, x0: i * 0.1, y0: 0.5, x1: i * 0.1 + 0.09, y1: 0.52, h: 0.02, ln: 1 })), r = tell(words, { w: 1, h: 1 });
    return r.name ? { index: r.index, entry: r.entry } : null;
  }
  g.DJTELL = { tell, named, jamo, dist, matchToken, priceOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
