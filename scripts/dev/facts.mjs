// The numbers that the README, docs/rules.md and the entry text say, counted from the data and the built site as they stand now.
// usage: node scripts/dev/facts.mjs [dist] [text files to compare]   (a number that a text no longer says is marked)
import fs from 'node:fs';
const [dist = 'dist', ...texts] = process.argv.slice(2), J = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), W = J('data/answers-week.json'), A = J('star/data.json');
const plain = (f) => fs.readFileSync(f, 'utf8').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const found = plain(dist + '/found/index.html'), twins = plain(dist + '/twins/index.html'), all = plain(dist + '/all/index.html'), m = (s, r) => (r.exec(s) || [])[1] || '?', N = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ',');
const [, mo, da] = W.week.split('-').map(Number), facts = {
  '측정 주': `${mo}월 ${da}일 주`, 'AI 답': W.n + '편', '질문': W.nq + '개', 'AI': W.ais,
  '추천한 사람': m(found, /AI가 추천한 사람 (\d+) ?명/) + '명', '십 대 문장': m(found, /AI가 추천한 (사람 \d+ ?명 가운데 [^|]+?) \|/), '분야 1위': m(found, /(분야 1위 \d+ ?개 가운데 \d+년 이후에 태어난 이름은 \d+ ?개)/),
  '같은 쌍': m(twins, /스타 (\d+)쌍/) + '쌍', '순위와 답에 나온 이름': m(all, /이름 (\d+)개의/) + '명', '그룹': m(all, /그룹 (\d+)그루/) + '그루', '나무에 서는 사람': N(A.stars.length) + '명',
  '주소': N((fs.readFileSync(dist + '/sitemap.xml', 'utf8').match(/<loc>/g) || []).length) + '쪽' };
facts['이름을 부른 답'] = Object.fromEntries(['방탄소년단', '제이홉', '임영웅', '리센느', '블랙핑크', '아이유', '뷔', '정국'].map((n) => { const r = [...A.groups, ...A.stars].find((x) => x[1] === n || x[0] === n); return [n, r ? r[7] : '?']; }));
facts['열흘 안의 생일'] = A.stars.filter((r) => r[8] && ['01-04', '01-05', '01-06', '01-07', '01-08', '01-09', '01-10', '01-11'].includes(r[3])).map((r) => r[3] + ' ' + r[0] + ' ' + r[7]).join(', ');
console.log(JSON.stringify(facts, null, 1));
for (const t of texts) { const s = fs.readFileSync(t, 'utf8'); for (const [k, v] of Object.entries(facts)) if (typeof v === 'string' && /\d/.test(v) && v.length < 14 && !s.includes(v) && !s.includes(v.replace('개', ''))) console.log(t + ': does not say', k, v); }
