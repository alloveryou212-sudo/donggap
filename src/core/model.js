// The model every screen is drawn from. names: [{ n, y, r, k, cat, catKey, b, slug, qid, src }]
//   n name, y birth year, r best rank this week, k kind, cat GenRank category (Korean), b what "born" means for it (개봉, 출간, 출생 ...)
const hangul = (s) => /^[가-힣]/.test(s);
export const byGanada = (a, b) => { const ha = hangul(a.n), hb = hangul(b.n); if (ha !== hb) return ha ? -1 : 1; return a.n.localeCompare(b.n, 'ko'); };   // 가나다, then 로마자와 숫자
// a kind's own address on the site: one plain word, the same every week (its names come from many GenRank categories)
const KIND_KEY = { 영화: 'film', 음악: 'music', 책: 'books', 게임: 'games', 방송: 'tv', 만화: 'comics', 사람: 'people', '회사와 단체': 'orgs', 소프트웨어: 'software', 채널: 'channels', 서비스: 'services', 제품: 'products', 행사: 'events', 장소: 'places' };
// undated: how many names of the week have no year (they are not in `names` when the site's data keeps them apart); left out, it is counted from `names`
export function buildModel({ names, week, Y0 = 1900, Y1, sample = false, cap = 12, undated = null }) {
  const byYear = {}, namesOf = {}, old = [];
  for (const it of names) {
    if (!(it.y >= Y0)) { if (it.y != null) old.push(it); continue; }
    if (it.y > Y1) continue;
    byYear[it.y] = (byYear[it.y] || 0) + 1; (namesOf[it.y] = namesOf[it.y] || []).push(it);
  }
  const showOf = {};
  for (const y of Object.keys(namesOf)) { namesOf[y].sort(byGanada); showOf[y] = namesOf[y].length > cap ? namesOf[y].slice().sort((p, q) => p.r - q.r || byGanada(p, q)).slice(0, cap).sort(byGanada) : namesOf[y]; }
  old.sort((a, b) => a.y - b.y || byGanada(a, b));
  const dated = names.filter((x) => x.y != null && x.y <= Y1);
  // kinds, largest first; the middle ring of a kind is the year by which half of its names had arrived. A kind gathers names from several GenRank categories (cats says how many)
  const groups = {}; for (const it of dated) (groups[it.k] = groups[it.k] || []).push(it);
  const kinds = Object.entries(groups).map(([k, a]) => ({ k, key: KIND_KEY[k] || a[0].catKey, catKey: a[0].catKey, cat: a[0].cat, cats: new Set(a.map((x) => x.catKey || x.cat)).size, count: a.length, median: lowerMedian(a.map((x) => x.y)), oldest: a.reduce((m, x) => (x.y < m.y ? x : m)), youngest: a.reduce((m, x) => (x.y > m.y ? x : m)) })).sort((a, b) => b.count - a.count || a.k.localeCompare(b.k, 'ko'));
  return { Y0, Y1, week, names: dated, byYear, namesOf, showOf, old, kinds, median: dated.length ? lowerMedian(dated.map((x) => x.y)) : null, total: dated.length, undated: undated ?? names.length - dated.length, sample };
}
export function lowerMedian(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; }
