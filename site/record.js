// 동갑내기: what a record looks like, and how a year's names are shown.
//
// The centre is the year a person was born. Each ring outward is one more year of age.
// The ring under the needle is drawn as a wide band in that year's colour, with words on it.
//
// These are pure functions: they take numbers and words and give back numbers and markup.
// The page (app.js) draws with them, and build.mjs uses the very same ones for the link pictures
// (site/og/1984.png) and for what each year's page shows before the script runs, so all three always agree.
//
//   gz, ageWord           간지, the five colours, ages in words
//   radii, ringAt, inner  where the rings sit, and the record as SVG
//   order, rowInner       which names of a year come first, and one name as a row with its links
(function (root) {
  'use strict';

  // ---- 간지 and the five colours: 甲乙 blue, 丙丁 red, 戊己 yellow, 庚辛 white, 壬癸 black
  const STEMS = '甲乙丙丁戊己庚辛壬癸';
  const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const PALETTE = [
    { bg: '#1F3FCB', fg: '#F4F1E8', thin: '#3F5FF0' },
    { bg: '#F0431E', fg: '#0D0C0A', thin: '#F0431E' },
    { bg: '#FBBE12', fg: '#0D0C0A', thin: '#FBBE12' },
    { bg: '#F2EEE4', fg: '#0D0C0A', thin: '#F2EEE4' },
    { bg: '#17150F', fg: '#F2EEE4', thin: '#7A7468' },
  ];
  const mod = (n, m) => ((n % m) + m) % m;

  /** 1984 -> { han: '甲子', animal: '쥐', pal: blue, ink: false } */
  function gz(year) {
    const stem = mod(year - 4, 10);
    const branch = mod(year - 4, 12);
    return { han: STEMS[stem] + BRANCHES[branch], animal: ANIMALS[branch], pal: PALETTE[stem >> 1], ink: stem >> 1 === 4 };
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

  // ---- geometry, in the units of the viewBox (-500 -500 1000 1000)
  const R_LABEL = 80;      // the paper label in the middle ends here
  const R_EDGE = 468;      // the last ring
  const BAND = 62;         // width of the ring under the needle
  const FONT = 31;         // size of the words on the band
  const PIVOT = [398, 486];
  const NEEDLE_AT = 38 * Math.PI / 180;

  /** Where ring i sits when the needle is on `age` of a record that holds `max` years. */
  function radii(max, age) {
    const step = (R_EDGE - R_LABEL - BAND) / Math.max(1, max);
    const r = (i) => {
      if (i < age) return R_LABEL + (i + 0.5) * step;
      if (i === age) return R_LABEL + age * step + BAND / 2;
      return R_LABEL + BAND + (i - 0.5) * step;
    };
    return { step, r };
  }

  /** The ring nearest to a distance from the centre (for a finger on the record). */
  function ringAt(distance, max, age) {
    const { r } = radii(max, age);
    let best = 0;
    let gap = Infinity;
    for (let i = 0; i <= max; i++) {
      const d = Math.abs(r(i) - distance);
      if (d < gap) { gap = d; best = i; }
    }
    return best;
  }

  /** The words on the band, cut to what that ring can hold: "스무 살 · 2004 甲申 · 내 머리 속의 지우개". */
  function bandWords(birth, age, extra, radius) {
    const g = gz(birth + age);
    const room = Math.floor(2 * Math.PI * radius * 0.72 / FONT);
    const lead = `${ageWord(age)} · ${birth + age} ${g.han}`;
    if (extra && (lead + ' · ' + extra).length <= room) return lead + ' · ' + extra;
    if (extra && lead.length + 6 <= room) return lead + ' · ' + extra.slice(0, room - lead.length - 4) + '…';
    if (lead.length <= room) return lead;
    return `${birth + age} ${g.han}`;
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = (n) => n.toFixed(1);
  const GOTHIC = '"DG Gothic", "DG Serif", sans-serif';

  /**
   * The inside of the <svg>: disc, rings, band with its words, paper label, needle.
   *   birth  year of birth, or null for nobody's record yet (sixty rings and a question mark)
   *   age    where the needle is
   *   max    how many years the record holds (this year minus birth)
   *   extra  words after the year on the band (a name from that year, or what somebody wrote)
   */
  function inner({ birth, age = 0, max = 0, extra = '' }) {
    const out = [`<circle r="482" fill="#11100d" stroke="#f2eee4" stroke-opacity=".5" stroke-width="2"/>`];

    if (birth == null) {
      for (let i = 0; i < 60; i++) {
        out.push(`<circle r="${f1(R_LABEL + (i + 0.5) * (R_EDGE - R_LABEL) / 60)}" fill="none" stroke="${gz(1984 + i).pal.thin}" stroke-width="2.2" stroke-opacity=".5"/>`);
      }
      out.push(`<circle r="${R_LABEL - 8}" fill="#F2EEE4"/>`);
      out.push(`<text y="12" text-anchor="middle" font-family='"DG Digits", ${GOTHIC}' font-weight="900" font-size="46" fill="#0D0C0A">?</text>`);
      return out.join('');
    }

    const { step, r } = radii(max, age);
    const width = f1(Math.max(1.2, Math.min(9, step * 0.5)));
    for (let i = 0; i <= max; i++) {
      if (i === age) continue;
      const young = i >= 15 && i <= 25;      // the years around twenty stand out a little
      out.push(`<circle r="${f1(r(i))}" fill="none" stroke="${gz(birth + i).pal.thin}" stroke-width="${width}" stroke-opacity="${young ? '.72' : '.3'}"/>`);
    }

    const here = gz(birth + age);
    const rb = r(age);
    out.push(`<circle id="band" r="${f1(rb)}" fill="none" stroke="${here.pal.bg}" stroke-width="${BAND}"/>`);
    if (here.ink) {      // a black year: bone edges, so the band is seen on the dark disc
      out.push(`<circle r="${f1(rb - BAND / 2)}" fill="none" stroke="#f2eee4" stroke-width="1.5" stroke-opacity=".85"/>`);
      out.push(`<circle r="${f1(rb + BAND / 2)}" fill="none" stroke="#f2eee4" stroke-width="1.5" stroke-opacity=".85"/>`);
    }
    const ra = rb - 11;      // the words run on a whole circle that starts at the bottom: its middle is the top
    const arc = `M0 ${f1(ra)}A${f1(ra)} ${f1(ra)} 0 1 1 0 ${f1(-ra)}A${f1(ra)} ${f1(ra)} 0 1 1 0 ${f1(ra)}`;
    out.push(`<defs><path id="arc" d="${arc}"/></defs>`);
    out.push(`<text id="bt" font-family='${GOTHIC}' font-weight="700" font-size="${FONT}" fill="${here.pal.fg}"><textPath id="btp" href="#arc" startOffset="50%" text-anchor="middle">${esc(bandWords(birth, age, extra, ra))}</textPath></text>`);

    const born = gz(birth);
    out.push(`<circle r="${R_LABEL - 8}" fill="${born.pal.bg}" stroke="${born.ink ? '#F2EEE4' : 'none'}" stroke-width="1.5"/>`);
    out.push(`<text y="4" text-anchor="middle" font-family='"DG Digits", ${GOTHIC}' font-weight="900" font-size="46" fill="${born.pal.fg}">${birth}</text>`);
    out.push(`<text y="36" text-anchor="middle" font-family='"DG Serif", serif' font-weight="900" font-size="24" fill="${born.pal.fg}">${born.han}</text>`);

    const x = Math.cos(NEEDLE_AT) * rb;
    const y = Math.sin(NEEDLE_AT) * rb;
    out.push(`<line x1="${PIVOT[0]}" y1="${PIVOT[1]}" x2="${f1(x)}" y2="${f1(y)}" stroke="#f2eee4" stroke-width="7" stroke-linecap="round"/>`);
    out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="13" fill="#f2eee4" stroke="#0b0a09" stroke-width="3"/>`);
    out.push(`<circle cx="${PIVOT[0]}" cy="${PIVOT[1]}" r="20" fill="#2a2723" stroke="#f2eee4" stroke-width="3"/>`);
    return out.join('');
  }

  // ---- which names of a year come first: one of each kind in turn
  const KIND_ORDER = ['영화', '음악', '방송', '게임', '만화', '책', '채널', '소프트웨어', '회사와 단체'];
  // Within a kind, the categories a visitor here is likeliest to have met come first (한국 영화 before 볼리우드), then the rank.
  function nearness(category) {
    if (/^(한국|K-)|예능|웹툰|웹소설|발라드|인디 음악|트로트|OST/.test(category)) return 0;
    if (/할리우드|애니메이션|PC 게임|모바일 게임|콘솔 게임|드라마 시리즈|유튜브|순문학|아동 도서|앱|플랫폼|브라우저|검색 엔진|운영체제|J팝|록 및|팝 아티스트|브랜드|기업 및 회사/.test(category)) return 1;
    return 2;
  }
  /** works: the things of one year, each { k: kind, cat: category, r: rank, ... }. Returns them in the order they are shown. */
  function order(works) {
    const groups = new Map();
    for (const x of works) {
      if (!groups.has(x.k)) groups.set(x.k, []);
      groups.get(x.k).push(x);
    }
    const place = (kind) => (KIND_ORDER.indexOf(kind) + 99) % 99;
    const kinds = [...groups.keys()].sort((a, b) => place(a) - place(b));
    for (const kind of kinds) groups.get(kind).sort((a, b) => nearness(a.cat) - nearness(b.cat) || a.r - b.r);
    const out = [];
    for (let i = 0; out.length < works.length; i++) {
      for (const kind of kinds) { const x = groups.get(kind)[i]; if (x) out.push(x); }
    }
    return out;
  }

  // ---- one name as a row. Every figure has its source next to it:
  //      the name opens its GenRank page, the rank opens that category's ranking on GenRank, the year opens its Wikidata entry.
  const GENRANK = 'https://www.genrank.com/ko-kr';
  const WIKIDATA = 'https://www.wikidata.org/wiki/';
  const kindWord = (kind) => (kind === '회사와 단체' ? '회사·단체' : kind);
  const out = ' target="_blank" rel="noopener"';
  /** x: { n: name, y: year, k: kind, cat, key, r: rank, b: how it began, slug, isNew, last: rank last week, qid }. lead: words for the left column. */
  function rowInner(x, lead) {
    const page = x.slug ? `${GENRANK}/e/${encodeURIComponent(x.slug)}` : `${GENRANK}/c/${x.key}`;
    const change = x.isNew ? ' · 이번 주 새로 듦' : x.last && x.last !== x.r ? ` · 지난주 ${x.last}위` : '';
    const source = x.qid ? ` · <a href="${WIKIDATA}${esc(x.qid)}"${out}>해의 근거</a>` : '';
    return `<span class="k">${esc(lead || kindWord(x.k))}</span><a class="n" href="${esc(page)}"${out}>${esc(x.n)}</a>`
      + `<span class="m"><a href="${GENRANK}/c/${esc(x.key)}"${out}>AI 추천 ${esc(x.cat)} ${x.r}위</a>${change}</span>`
      + `<span class="m">${x.y}년 ${esc(x.b)}${source}</span>`;
  }

  root.DG_RECORD = { gz, count, ageWord, radii, ringAt, bandWords, inner, order, rowInner, esc, R_EDGE, PALETTE, GENRANK };
})(typeof window !== 'undefined' ? window : globalThis);
