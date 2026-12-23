// Dev: canned answers in the documented shapes, so both data scripts can be run end to end without the network.
const J = (o, headers = {}) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json', 'x-quota-remaining': '900', 'x-ratelimit-limit': '600', ...headers } });
const t = (time, precision = 11) => ({ mainsnak: { datavalue: { value: { time, precision } } }, rank: 'normal' }), q = (id) => ({ mainsnak: { datavalue: { value: { id } } }, rank: 'normal' });
const WD = {
  Q6664894: { claims: { P31: [q('Q5398426')], P580: [t('+1998-03-02T00:00:00Z')] }, sitelinks: { kowiki: {}, enwiki: {}, jawiki: {} } },
  Q90872620: { claims: { P31: [q('Q5')], P569: [t('+1991-06-16T00:00:00Z')] }, sitelinks: Object.fromEntries([...Array(11)].map((_, i) => ['w' + i, {}])) },
  Q16091365: { claims: { P31: [q('Q5')], P569: [t('+1936-10-13T00:00:00Z')] }, sitelinks: { kowiki: {} } },
  Q482740: { claims: { P31: [q('Q277759'), q('Q1667921')] }, sitelinks: { kowiki: {}, enwiki: {} } },
  Q23013817: { claims: { P31: [q('Q7889')], P571: [t('+2012-00-00T00:00:00Z', 9)], P577: [t('+2016-07-29T00:00:00Z'), t('+2016-02-26T00:00:00Z')] }, sitelinks: { a: {}, b: {} } },
  Q61448040: { claims: { P31: [q('Q11424')], P577: [t('+2019-05-21T00:00:00Z')] }, sitelinks: { a: {}, b: {}, c: {} } },
  Q3129936: { claims: { P31: [q('Q2612572')] }, sitelinks: Object.fromEntries([...Array(39)].map((_, i) => ['w' + i, {}])) },
};
const SEARCH = { '순풍산부인과': ['Q6664894'], '임영웅': ['Q90872620', 'Q16091365'], '드래곤라자': ['Q482740'], 'Stardew Valley': ['Q23013817'], '기생충': ['Q3129936', 'Q61448040'] };
const SUB = { 'Q5398426>Q15416': true };
const RANK = { 'content-tv': [['e1', '순풍산부인과', 16]], 'content-music': [['e2', '임영웅', 2]], 'content-books': [['e3', '드래곤라자', 20], ['e6', '없는 이름', 21]], 'content-gaming': [['e4', 'Stardew Valley', 1]], 'content-film': [['e5', '기생충', 2]] };
globalThis.fetch = async (url) => {
  const u = new URL(url), p = u.searchParams;
  if (u.hostname === 'www.genrank.com') {
    if (u.pathname.endsWith('/runs')) return J({ runs: [{ id: 'r2', week_start: '2026-12-20', status: 'completed' }, { id: 'r3', week_start: '2026-12-27', status: 'running' }] });
    if (u.pathname.endsWith('/categories')) return J({ categories: [...Object.keys(RANK), 'animals-pets', 'content'].map((key) => ({ key, name_ko: { 'content-tv': 'TV 및 스트리밍', 'content-music': '음악 아티스트', 'content-books': '도서 및 문학', 'content-gaming': '게임', 'content-film': '영화 및 시네마' }[key] || key, level: 2 })) });
    const m = /categories\/([^/]+)\/rankings/.exec(u.pathname); if (m) return J({ meta: {}, week_start: p.get('week'), total: 1, rankings: (RANK[decodeURIComponent(m[1])] || []).map(([id, name, rank]) => ({ id, slug: name.toLowerCase().replace(/ /g, '-'), name, rank, score: 50, previous_rank: rank })) });
    const e = /entities\/([^/]+)$/.exec(u.pathname); if (e) return J({ entity: { id: e[1], name: 'x', type: 'work', aliases: ['드래곤 라자'], website: null, description: null } });
  }
  if (u.hostname === 'www.wikidata.org') {
    if (p.get('action') === 'wbsearchentities') return J({ search: (SEARCH[p.get('search')] || []).map((id) => ({ id, label: p.get('search'), match: { type: 'label', text: p.get('search') } })) });
    if (p.get('action') === 'wbgetentities') return J({ entities: Object.fromEntries(p.get('ids').split('|').map((id) => [id, WD[id] || { missing: '' }])) });
  }
  if (u.hostname === 'query.wikidata.org') { const m = /wd:(Q\d+) wdt:P279\* wd:(Q\d+)/.exec(p.get('query')); return J({ boolean: !!SUB[`${m[1]}>${m[2]}`] }); }
  return new Response('not mocked: ' + url, { status: 404 });
};
