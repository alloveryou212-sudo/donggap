// 쪽마다의 주소, 제목, 설명, 공유 그림. Every address of the site and what stands in that page's <head>, in one place.
// scripts/build.mjs calls PAGE_KINDS.<kind>(data) once for each year, kind and name, hands the answer to page(), and page() writes
// headTags() into that address's own index.html. So /y/1998/ and /n/기생충/ are two files with two titles, two descriptions and their own link picture.
//
//   address           files   title                                             og:image
//   /                 1       동갑내기 同甲: 식구가 이어 심는 나이테 …          /og.png
//   /y/{해}/          127     1998년생 호랑이띠와 동갑인 이름 43개: 무인년       /y/{해}/og.png
//   /k/{갈래}/        10      영화의 나이: 이름의 절반은 2007년 이후에 …        /k/{갈래}/og.png
//   /n/{이름}/        4,183   대부: 1972년생, 임자년 쥐띠                        /y/{그 이름이 선 해}/og.png
//   /found/ /find/ /pith/ /about/   1 each
//   /to/{해}/{호칭}/ and /tie/{호칭}/{사이}/: the pages a sent link opens; their titles are askCard() and tieCard() in src/core/we-finds.js
// The files, counted from a finished build: docs/pages.md
const N = (n) => Number(n).toLocaleString('en-US'), BRAND = ' | 동갑내기';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const PAGE_KINDS = {
  // line: 엄마가 만 스물네 살이 되던 해에 내가 태어났습니다.
  home: ({ line, total, tail }) => ({ pathname: '', og: 'og.png',
    title: '동갑내기 同甲: 식구가 이어 심는 나이테, 우리와 동갑인 AI 추천 이름',
    desc: `내 나이테를 켜고 엄마 자리를 비워 링크로 보내면, 엄마가 제 해를 넣는 순간 두 나이테가 이어지고 "${line}" 같은 한 줄이 나옵니다. 이번 주에 AI가 추천한 이름 ${N(total)}개 가운데 누가 우리와 동갑이고 몇 개가 우리보다 어린지도 함께 보입니다. ${tail}` }),
  year: ({ year, g, names, tail }) => { const k = names.length; return { pathname: `y/${year}/`, og: `y/${year}/og.png`,
    title: k ? `${year}년생 ${g.animal}띠와 동갑인 이름 ${N(k)}개: ${g.ko}년${BRAND}` : `${year}년 ${g.ko}년, ${g.el.adj} ${g.animal}의 해${BRAND}`,
    desc: k ? `${year}년(${g.ko}년, ${g.el.adj} ${g.animal}의 해)에 태어나 이번 주에도 AI가 추천하는 이름 ${N(k)}개: ${names.slice(0, 4).map((x) => x.n).join(', ')}${k > 4 ? ' 외' : ''}. 같은 나이테에 선 이름이 동갑입니다. ${tail}`
      : `${year}년(${g.ko}년), ${g.el.adj} ${g.animal}의 해. 이 해에 태어나 이번 주에 AI가 추천하는 이름은 없습니다. ${tail}` }; },
  // oldest: { n, when }; youngest: { y, k } or null
  kind: ({ key, k, count, median, oldest, youngest, tail }) => ({ pathname: `k/${key}/`, og: `k/${key}/og.png`,
    title: `${k}의 나이: 이름의 절반은 ${median}년 이후에 태어났습니다${BRAND}`,
    desc: `AI가 이번 주에 추천한 ${k} 이름 ${N(count)}개를 나이순으로 세웠습니다. 중간 나이테는 ${median}년, 가장 오래된 이름은 ${oldest.n}(${oldest.when})${youngest ? `, 가장 어린 나이테는 ${youngest.y}년(이름 ${N(youngest.k)}개)` : ''}입니다. ${tail}` }),
  // born: '1972년생, 임자년 쥐띠'; when: '1972년 개봉'; mates: the names on the same ring
  name: ({ id, n, born, when, cat, r, mates, onRing, tail }) => ({ pathname: `n/${id}/`,
    title: `${n}: ${born}${BRAND}`,
    desc: `${n}: ${when}. 이번 주 AI 추천 ${cat} ${r}위.${mates.length ? ` ${onRing ? '동갑은' : '같은 고갱이에는'} ${mates.slice(0, 3).map((x) => x.n).join(', ')}${mates.length > 3 ? ' 외' : ''}.` : ''} ${tail}` }),
  // says: the findings in a line each, the most surprising first
  found: ({ says, tail }) => ({ pathname: 'found/', og: 'found/og.png', title: `${says[0]}${BRAND}`, desc: `AI 추천 순위에 태어난 해를 붙여 세면 보이는 것. ${says.join('. ')}. ${tail}` }),
};

// what page() writes into <head>: the title, the description and the link picture of this one address
export function headTags({ title, desc, theme, noindex, canonical, ogUrl }) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta name="theme-color" content="${theme}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="동갑내기">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${ogUrl ? `<meta property="og:image" content="${esc(ogUrl)}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${esc(title)}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:url" content="${esc(canonical)}">\n` : ''}`;
}
