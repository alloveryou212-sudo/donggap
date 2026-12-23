// Dev: canned answers of the Wikidata query service for the four questions scripts/match-years.mjs asks, so its choosing can be tested offline.
// usage: node --import ./scripts/dev/mock-wdqs.mjs scripts/match-years.mjs   (with a small week in data/cache; see t_match.mjs)
const E = 'http://www.wikidata.org/entity/', uri = (q) => ({ type: 'uri', value: E + q }), num = (n) => ({ type: 'literal', value: String(n) }), l = (v, lang) => ({ type: 'literal', 'xml:lang': lang, value: v });
const TITLES = { '러브레터 (1995년 영화)': ['Q1', 60], '기생충': ['Q2', 120], '오만과 편견': ['Q7', 150] };
const LABELS = { '기생충@ko': [['Q2', 120], ['Q3', 83]], '러브레터@ko': [['Q1', 60], ['Q4', 12]], 'Canva@en': [['Q5', 40]], '캔바@ko': [['Q5', 40]], 'flex@en': [['Q60', 80]], 'flex@mul': [['Q60', 80]], 'Ximena Sarinana@en': [['Q70', 18]], '이승건@ko': [['Q71', 11]], '하이큐!!@ko': [['Q72', 39]], '스팀@ko': [['Q73', 5]], 'Linear@en': [['Q80', 1]], 'Lever@en': [['Q81', 1]], 'Front@en': [['Q82', 2]], 'linear@en': [['Q90', 40]], 'front@en': [['Q91', 60]], 'Datadog@en': [['Q83', 14]], 'BambooHR@en': [['Q84', 1]], 'Klap@en': [['Q85', 1]], 'Zendesk@en': [['Q86', 15]], 'Domo@en': [['Q87', 1], ['Q88', 9]], '로마@ko': [['Q10', 300], ['Q11', 70], ['Q12', 30]], 'Roma@en': [['Q10', 300], ['Q11', 70], ['Q12', 30], ['Q13', 90]], '오만과 편견@ko': [['Q7', 150], ['Q8', 40]], '임영웅@ko': [['Q20', 11], ['Q21', 3]], 'Stardew Valley@mul': [['Q30', 50]], '핑계고@ko': [['Q40', 4]] };
const FACTS = {
  Q1: { C: ['Q11424'], P577: ['1995-03-25T00:00:00Z/11'] }, Q2: { C: ['Q16521'] }, Q3: { C: ['Q11424'], P577: ['2019-05-21T00:00:00Z/11', '2019-05-30T00:00:00Z/11'] }, Q4: { C: ['Q482994'], P577: ['2001-01-01T00:00:00Z/9'] },
  Q5: { C: ['Q4830453x'], P571: ['2013-01-01T00:00:00Z/9'] }, Q7: { C: ['Q7725634'], P577: ['1813-01-28T00:00:00Z/11'] }, Q8: { C: ['Q11424'], P577: ['2005-09-11T00:00:00Z/11'] },
  Q10: { C: ['Q515'], P571: ['-0753-04-21T00:00:00Z/11'] }, Q11: { C: ['Q11424'], P577: ['2018-08-30T00:00:00Z/11'] }, Q12: { C: ['Q11424'], P577: ['1972-03-14T00:00:00Z/11'] }, Q13: { C: ['Q476028'], P571: ['1927-06-07T00:00:00Z/11'] },
  Q20: { C: ['Q5'], P569: ['1991-06-16T00:00:00Z/11'] }, Q21: { C: ['Q5'], P569: ['1936-10-13T00:00:00Z/11'] }, Q30: { C: ['Q7889'], P577: ['2016-02-26T00:00:00Z/11'] }, Q40: { C: ['Q999'] }, Q50: { C: ['Q5'], P569: ['1162-01-01T00:00:00Z/9'] }, Q60: { C: ['Q4830453'], P571: ['1969-01-01T00:00:00Z/9'] }, Q70: { C: ['Q5'], P569: ['1985-10-29T00:00:00Z/11'] }, Q71: { C: ['Q5'], P569: ['0619-01-01T00:00:00Z/9'] }, Q72: { C: ['Q21198342'], P580: ['2012-02-20T00:00:00Z/11'] }, Q73: { C: ['Q215380'], P571: ['1969-01-01T00:00:00Z/9'] }, Q80: { C: ['Q4830453'], P571: ['1996-01-01T00:00:00Z/9'], W: ['https://www.linear.com/'] }, Q81: { C: ['Q4830453'], P571: ['2012-01-01T00:00:00Z/9'], W: ['https://www.lever.co/'] }, Q82: { C: ['Q4830453'], P571: ['2003-01-01T00:00:00Z/9'] }, Q83: { C: ['Q4830453'], P571: ['2010-01-01T00:00:00Z/9'] }, Q84: { C: ['Q4830453'], P571: ['2008-01-01T00:00:00Z/9'] }, Q85: { C: ['Q4830453'], P571: ['2007-01-01T00:00:00Z/9'] }, Q86: { C: ['Q4830453'], P571: ['2007-01-01T00:00:00Z/9'], W: ['https://www.zendesk.com/'] }, Q87: { C: ['Q7397'], P577: ['1994-01-01T00:00:00Z/9'] }, Q88: { C: ['Q4167410'] },
};
const SEARCH = { '칭기즈칸': [{ id: 'Q50', label: '칭기즈 칸', match: { type: 'label', text: '칭기즈 칸' } }] }, LINKS = { Q50: 240 };
const KINDS = { Q4830453x: ['Q4830453', 'Q43229'], Q215380: ['Q43229'] };      // a subclass of business; a band is an organisation      // a subclass of business
const real = globalThis.fetch;
globalThis.fetch = async (url, opt = {}) => {
  if (String(url).startsWith('https://www.wikidata.org/w/api.php')) return new Response(JSON.stringify({ search: SEARCH[new URL(url).searchParams.get('search')] || [] }), { status: 200 });
  if (!String(url).startsWith('https://query.wikidata.org/sparql')) return real(url, opt);
  const q = new URLSearchParams(opt.body).get('query'), rows = [];
  const vals = (re) => [...q.matchAll(re)];
  if (q.includes('schema:isPartOf')) { for (const m of vals(/"((?:[^"\\]|\\.)*)"@ko/g)) { const t = TITLES[m[1]]; if (t) rows.push({ t: l(m[1], 'ko'), item: uri(t[0]), links: num(t[1]) }); } }
  else if (q.includes('skos:altLabel')) { for (const m of vals(/"((?:[^"\\]|\\.)*)"@(\w+)/g)) for (const [id, n] of LABELS[`${m[1]}@${m[2]}`] || []) rows.push({ l: l(m[1], m[2]), p: { type: 'uri', value: 'http://www.w3.org/2000/01/rdf-schema#label' }, item: uri(id), links: num(n) }); }
  else if (q.includes('wikibase:BestRank')) { for (const m of vals(/wd:(Q\w+)/g)) for (const [k, vs] of Object.entries(FACTS[m[1]] || {})) for (const v of vs) rows.push({ item: uri(m[1]), k: { type: 'literal', value: k }, v: k === 'C' ? uri(v) : k === 'W' ? { type: 'uri', value: v } : { type: 'literal', value: v } }); }
  else if (q.includes('wdt:P279*')) { const cs = [...q.split('VALUES ?r')[0].matchAll(/wd:(Q\w+)/g)].map((m) => m[1]); for (const c of cs) for (const r of KINDS[c] || []) rows.push({ c: uri(c), r: uri(r) }); }
  else if (q.includes('wikibase:sitelinks')) { for (const m of vals(/wd:(Q\w+)/g)) if (LINKS[m[1]]) rows.push({ item: uri(m[1]), links: num(LINKS[m[1]]) }); }
  else return new Response('unknown question', { status: 400 });
  return new Response(JSON.stringify({ results: { bindings: rows } }), { status: 200, headers: { 'content-type': 'application/sparql-results+json' } });
};
