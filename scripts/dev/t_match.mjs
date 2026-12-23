// Dev: run the year matcher on a small made-up week against canned Wikidata answers (mock-wdqs.mjs) and print what it chose.
// It copies the scripts to a scratch folder, so the real data/cache is not touched.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'dg-match-'));
for (const d of ['scripts/lib', 'scripts/dev', 'data/cache/weeks']) fs.mkdirSync(path.join(T, d), { recursive: true });
for (const f of ['scripts/match-years.mjs', 'scripts/lib/http.mjs', 'scripts/lib/paths.mjs', 'scripts/dev/mock-wdqs.mjs', 'data/kinds.json']) fs.copyFileSync(path.join(ROOT, f), path.join(T, f));
const rk = (names) => names.map((name, i) => ({ id: 'e-' + name, slug: name.replace(/\s+/g, '-'), name, rank: i + 1 }));
const week = { week_start: '2026-12-20', complete: true, fetched: {}, categories: {
  'content-film': { key: 'content-film', name: '영화 및 시네마', rankings: rk(['기생충', '러브레터 (1995년 영화)', '로마 (Roma, 2018)', '없는 영화', '스타워즈: 새로운 희망', '손으로 찾은 영화']) },
  'content-books': { key: 'content-books', name: '도서 및 문학', rankings: rk(['오만과 편견 (제인 오스틴 소설)']) },
  'content-music': { key: 'content-music', name: '음악 아티스트', rankings: rk(['임영웅']) },
  'content-gaming': { key: 'content-gaming', name: '게임', rankings: rk(['Stardew Valley']) },
  'content-tv': { key: 'content-tv', name: 'TV 및 스트리밍', rankings: rk(['핑계고', '나는 SOLO']) },
  'software-design': { key: 'software-design', name: '디자인 도구', rankings: rk(['캔바 (Canva)', '플렉스 (flex)', '스팀', 'Linear', 'Lever', 'Front', 'Datadog', 'BambooHR', 'Klap', 'Zendesk', 'Domo', 'Tableau', '당근알바', 'Google Calendar', '네이버 지도']) },
  'content-music-latin': { key: 'content-music-latin', name: '라틴 음악', rankings: rk(['시엘로 (Ximena Sarinana)']) },
  'people-business': { key: 'people-business', name: '기업인', rankings: rk(['이승건']) },
  'content-tv-anime': { key: 'content-tv-anime', name: '애니메이션', rankings: rk(['하이큐!!']) },
  'people-historical': { key: 'people-historical', name: '역사 인물', rankings: rk(['칭기즈칸', '〈없는 사람〉', '붓다', '루트비히 반 베토벤']) } } };
fs.writeFileSync(path.join(T, 'data/cache/weeks/2026-12-20.json'), JSON.stringify(week)); fs.writeFileSync(path.join(T, 'data/cache/entities.json'), JSON.stringify({ 'e-Linear': { host: 'linear.app' }, 'e-Lever': { host: 'lever.co' }, 'e-Front': { host: 'front.com' }, 'e-Zendesk': { host: 'zendesk.kr' } }));
// looked up by hand: one name nothing automatic finds, and one the automatic way dates differently (the automatic year stays, the difference is listed)
fs.writeFileSync(path.join(T, 'data/curated.json'), JSON.stringify({ 'e-손으로 찾은 영화': { name: '손으로 찾은 영화', year: 1999, b: '개봉', source: 'https://www.kmdb.or.kr/db/kor/detail/movie/K/00001' }, 'e-기생충': { name: '기생충', year: 2012, b: '개봉', source: 'https://example.org/wrong' }, 'e-없는 영화': { name: '없는 영화', year: -4, b: '개봉', source: 'https://ko.wikipedia.org/wiki/%EC%97%86%EB%8A%94', circa: true } }));
fs.writeFileSync(path.join(T, 'data/cache/latest.json'), JSON.stringify({ week_start: '2026-12-20', complete: true }));
console.log(execFileSync('node', ['--import', './scripts/dev/mock-wdqs.mjs', 'scripts/match-years.mjs', ...process.argv.slice(2)], { cwd: T, encoding: 'utf8' }));
const site = JSON.parse(fs.readFileSync(path.join(T, 'data/site.json'), 'utf8'));
const want = { '기생충': 2019, '러브레터': 1995, '로마': 2018, '오만과 편견': 1813, '임영웅': 1991, 'Stardew Valley': 2016, '캔바': 2013, '하이큐!!': 2012, 'Lever': 2012, 'Datadog': 2010, 'BambooHR': 2008, 'Zendesk': 2007,
  '칭기즈칸': 1162, '붓다': -563, '루트비히 반 베토벤': 1770, 'Google Calendar': 2006, '스타워즈: 새로운 희망': 1977, '나는 SOLO': 2021, '손으로 찾은 영화': 1999, '없는 영화': -4 };
let bad = 0;
for (const x of site.names) { const ok = want[x.n] === x.y; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', x.n, x.y, x.b, x.qid || '-', x.d || '', x.src ? `[근거 ${x.src}: ${x.srcUrl}]` : '', x.c ? '(무렵)' : '', x.full ? `(full: ${x.full})` : ''); }
for (const n of Object.keys(want)) if (!site.names.some((x) => x.n === n)) { bad++; console.log('FAIL missing', n); }
console.log('without a year:', site.undated.map((u) => `${u.n} [${u.why}]`).join(' | '));
fs.rmSync(T, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
