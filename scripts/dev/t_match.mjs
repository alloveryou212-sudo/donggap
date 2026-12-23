// Dev: run the year matcher on a small made-up week against canned Wikidata answers (mock-wdqs.mjs) and print what it chose.
// It copies the scripts to a scratch folder, so the real data/cache is not touched.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'dg-match-'));
for (const d of ['scripts/lib', 'scripts/dev', 'data/cache/weeks']) fs.mkdirSync(path.join(T, d), { recursive: true });
for (const f of ['scripts/match-years.mjs', 'scripts/lib/http.mjs', 'scripts/lib/paths.mjs', 'scripts/dev/mock-wdqs.mjs', 'data/kinds.json']) fs.copyFileSync(path.join(ROOT, f), path.join(T, f));
const rk = (names) => names.map((name, i) => ({ id: 'e-' + name, slug: name.replace(/\s+/g, '-'), name, rank: i + 1 }));
const week = { week_start: '2026-12-20', complete: true, fetched: {}, categories: {
  'content-film': { key: 'content-film', name: '영화 및 시네마', rankings: rk(['기생충', '러브레터 (1995년 영화)', '로마 (Roma, 2018)', '없는 영화', '스타워즈: 새로운 희망', '손으로 찾은 영화', '따로 둔 영화', '같은 쪽의 다른 영화']) },
  'content-books': { key: 'content-books', name: '도서 및 문학', rankings: rk(['오만과 편견 (제인 오스틴 소설)']) },
  'content-music': { key: 'content-music', name: '음악 아티스트', rankings: rk(['임영웅']) },
  // the cold review's cases (12-23)
  'people-sports': { key: 'people-sports', name: '운동선수', rankings: rk(['톰 브래디']) }, 'content-music-rock': { key: 'content-music-rock', name: '록', rankings: rk(['퀸']) }, 'content-music-trot': { key: 'content-music-trot', name: '트로트', rankings: rk(['김다현']) },
  'people-educators': { key: 'people-educators', name: '강사', rankings: rk(['조정식']) }, 'content-film-korean': { key: 'content-film-korean', name: '한국 영화', rankings: rk(['괴물']) }, 'content-film-japanese': { key: 'content-film-japanese', name: '일본 영화', rankings: rk(['리틀 포레스트 (2014년 일본 영화)']) },
  'software-analytics': { key: 'software-analytics', name: '분석 도구', rankings: rk(['GA4', 'Adobe Premiere Rush', 'DALL-E 3', 'Spotify', 'Figma']) }, 'content-books-thriller': { key: 'content-books-thriller', name: '미스터리 및 스릴러', rankings: rk(['종의 기원']) },
  'content-books-children': { key: 'content-books-children', name: '아동 도서', rankings: rk(['이상한 나라의 앨리스']) }, 'orgs-government': { key: 'orgs-government', name: '정부 및 공공 부문', rankings: rk(['일본', 'PMI', '코레일']) }, 'content-youtube': { key: 'content-youtube', name: '유튜브 채널', rankings: rk(['침착맨']) },
  'people-entertainment': { key: 'people-entertainment', name: '엔터테인먼트', rankings: rk(['박보검', '이민호']) }, 'content-music-kpop': { key: 'content-music-kpop', name: 'K-Pop', rankings: rk(['Big Bang', '아이브']) }, 'people-health': { key: 'people-health', name: '건강 및 웰빙', rankings: rk(['Dr. Mark Hyman']) }, 'content-tv-variety': { key: 'content-tv-variety', name: '예능', rankings: rk(['크라임씬 리턴즈 (시즌 4)']) },
  'content-webtoons': { key: 'content-webtoons', name: '웹툰', rankings: rk(['전지적 독자 시점 (웹툰)']) },
  'content-gaming': { key: 'content-gaming', name: '게임', rankings: rk(['Stardew Valley']) },
  'content-tv': { key: 'content-tv', name: 'TV 및 스트리밍', rankings: rk(['핑계고', '나는 SOLO']) },
  'software-design': { key: 'software-design', name: '디자인 도구', rankings: rk(['캔바 (Canva)', '플렉스 (flex)', '스팀', 'Linear', 'Lever', 'Front', 'Datadog', 'BambooHR', 'Klap', 'Zendesk', 'Domo', 'Tableau', '당근알바', 'Google Calendar', '네이버 지도', 'Apple Calendar', 'VLC', '네이버 (웹소설 플랫폼)', '구글 (검색 엔진)']) },
  'content-music-latin': { key: 'content-music-latin', name: '라틴 음악', rankings: rk(['시엘로 (Ximena Sarinana)']) },
  'people-business': { key: 'people-business', name: '기업인', rankings: rk(['이승건', '포스코']) },
  'content-tv-anime': { key: 'content-tv-anime', name: '애니메이션', rankings: rk(['하이큐!!']) },
  'people-historical': { key: 'people-historical', name: '역사 인물', rankings: rk(['칭기즈칸', '〈없는 사람〉', '붓다', '루트비히 반 베토벤', '소크라테스']) } } };
fs.writeFileSync(path.join(T, 'data/cache/weeks/2026-12-20.json'), JSON.stringify(week)); fs.writeFileSync(path.join(T, 'data/cache/entities.json'), JSON.stringify({ 'e-Linear': { host: 'linear.app' }, 'e-Lever': { host: 'lever.co' }, 'e-Front': { host: 'front.com' }, 'e-Zendesk': { host: 'zendesk.kr' } }));
// looked up by hand: one name nothing automatic finds, and one the automatic way dates differently (the automatic year stays, the difference is listed)
fs.writeFileSync(path.join(T, 'data/curated.json'), JSON.stringify({ 'e-손으로 찾은 영화': { name: '손으로 찾은 영화', year: 1999, b: '개봉', source: 'https://www.kmdb.or.kr/db/kor/detail/movie/K/00001' }, 'e-기생충': { name: '기생충', year: 2012, b: '개봉', source: 'https://example.org/wrong' }, 'e-같은 쪽의 다른 영화': { name: '같은 쪽의 다른 영화', year: 2005, b: '개봉', source: 'https://www.kmdb.or.kr/db/kor/detail/movie/K/00001' }, 'e-따로 둔 영화': { name: '따로 둔 영화', year: 2001, b: '개봉', source: 'https://example.org/set-aside', prefer: true }, 'e-없는 영화': { name: '없는 영화', year: -4, b: '개봉', source: 'https://ko.wikipedia.org/wiki/%EC%97%86%EB%8A%94', circa: true },
  'e-종의 기원': { name: '종의 기원', year: 2016, b: '출간', source: 'https://library.ltikorea.or.kr/ebooks/405660', prefer: true } }));      // prefer: a year read on a page beats the automatic one (Darwin's book of the same title)
// set aside by hand: it stands without a year even though a page was looked up for it
fs.writeFileSync(path.join(T, 'data/overrides.json'), JSON.stringify({ 'e-따로 둔 영화': { name: '따로 둔 영화', skip: true, why: '어느 영화인지 알 수 없다' } }));
fs.writeFileSync(path.join(T, 'data/cache/latest.json'), JSON.stringify({ week_start: '2026-12-20', complete: true }));
console.log(execFileSync('node', ['--import', './scripts/dev/mock-wdqs.mjs', 'scripts/match-years.mjs', '--dump-cands', ...process.argv.slice(2)], { cwd: T, encoding: 'utf8' }));
const site = JSON.parse(fs.readFileSync(path.join(T, 'data/site.json'), 'utf8'));
// the same choosing again from the dump, asking nothing (no mock loaded: any request would fail): it must give the same tree
fs.rmSync(path.join(T, 'data/cache/years.json')); execFileSync('node', ['scripts/match-years.mjs', '--replay'], { cwd: T, encoding: 'utf8', env: { ...process.env, HTTPS_PROXY: 'http://127.0.0.1:9', HTTP_PROXY: 'http://127.0.0.1:9' } });
const again = JSON.parse(fs.readFileSync(path.join(T, 'data/site.json'), 'utf8')), flat = (x) => JSON.stringify(x.names.map((n) => [n.n, n.y, n.b, n.k]).sort());
const replayOk = flat(site) === flat(again); console.log(replayOk ? 'ok   replay from the dump gives the same tree' : 'FAIL replay differs from the live run');
const want = { '기생충': 2019, '러브레터': 1995, '로마': 2018, '오만과 편견': 1813, '임영웅': 1991, 'Stardew Valley': 2016, '캔바': 2013, 'Lever': 2012,
  '톰 브래디': 1977, '퀸': 1970, '괴물': 2006, 'Spotify': 2008, 'Figma': 2012, '종의 기원': 2016, '이상한 나라의 앨리스': 1865, '포스코': 1968, 'Big Bang': 2006, '소크라테스': -470, 'Datadog': 2010, 'BambooHR': 2008, 'Zendesk': 2007,
  '칭기즈칸': 1162, '붓다': -563, '루트비히 반 베토벤': 1770, 'Google Calendar': 2006, '스타워즈: 새로운 희망': 1977, '나는 SOLO': 2021, '손으로 찾은 영화': 1999, '없는 영화': -4,
  '같은 쪽의 다른 영화': 2005, '코레일': 2005, '이민호': 1987, '아이브': 2021, 'Dr. Mark Hyman': 1959, 'Apple Calendar': 2002, 'VLC': 1996, '구글': 1998 };
// names that must stand without a year, and why each is a trap
const never = { '김다현': 'three singers of this name', '조정식': 'the politician is not the lecturer', '리틀 포레스트': 'the name says 2014, the item is the film of 2018', 'GA4': 'an alias of Google Analytics', 'Adobe Premiere Rush': 'an alias of Adobe Premiere Pro',
  'DALL-E 3': 'a redirect to DALL-E', '일본': 'a country is not an organisation', 'PMI': 'an acronym matched by an alias', '침착맨': 'a channel is not given its maker\'s birthday', '박보검': 'the item says 1990, the article 1993',
  '크라임씬 리턴즈': 'season 4 is not the show of 2014', '전지적 독자 시점': 'the web novel is not the webtoon', '하이큐!!': 'a series is not dated by its source manga', '네이버': 'the portal is not its web novel service', '따로 둔 영화': 'set aside by hand, whatever a page says', '당근알바': 'a service of the article it redirects to: its name is not what the article opens with' };
const kindOf = { '포스코': '회사와 단체', '톰 브래디': '사람' }, bornAs = { 'Figma': '시작', 'Spotify': '출시', '퀸': '결성', 'Big Bang': '결성', '아이브': '결성', 'VLC': '시작', '구글': '시작' }, about = ['소크라테스', '붓다', '없는 영화'];
let bad = 0;
for (const x of site.names) { const ok = want[x.n] === x.y; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', x.n, x.y, x.b, x.qid || '-', x.d || '', x.src ? `[근거 ${x.src}: ${x.srcUrl}]` : '', x.c ? '(무렵)' : '', x.full ? `(full: ${x.full})` : ''); }
for (const n of Object.keys(want)) if (!site.names.some((x) => x.n === n)) { bad++; console.log('FAIL missing', n); }
for (const [n, why] of Object.entries(never)) if (site.names.some((x) => x.n === n)) { bad++; console.log('FAIL should have no year:', n, `(${why})`); }
for (const [n, k] of Object.entries(kindOf)) if (site.names.find((x) => x.n === n)?.k !== k) { bad++; console.log('FAIL kind of', n, 'should be', k); }
for (const [n, b] of Object.entries(bornAs)) if (site.names.find((x) => x.n === n)?.b !== b) { bad++; console.log('FAIL', n, 'should say', b); }
for (const n of about) if (!site.names.find((x) => x.n === n)?.c) { bad++; console.log('FAIL', n, 'should carry the 무렵 flag'); }
console.log('without a year:', site.undated.map((u) => `${u.n} [${u.why}]`).join(' | '));
if (!replayOk) bad++;
fs.rmSync(T, { recursive: true, force: true }); console.log(bad ? `${bad} FAILED` : 'all as wanted'); process.exit(bad ? 1 : 0);
