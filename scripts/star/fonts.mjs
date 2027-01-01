// The web fonts of the star page: subsets of Pretendard, Noto Serif KR and Sofia Sans Extra Condensed holding the page's own words and every name on the tree.
// usage: node scripts/star/fonts.mjs   (after scripts/star/build.mjs; needs python3 with fonttools and brotli)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
// Japanese words are set whole in the reader's own system font (Pretendard has the kana and not the kanji, and a line in two faces reads badly)
const names = fs.readFileSync('star/names.chars.txt', 'utf8'), own = ['star/index.html', 'star/app.js', 'star/draw.js', 'star/lang.js', 'scripts/star/site.mjs'].map((f) => fs.readFileSync(f, 'utf8')).join('').concat(fs.existsSync('dist/found/index.html') ? (/<title>([^<]*)/.exec(fs.readFileSync('dist/found/index.html', 'utf8')) || [])[1] : '', '십 대는 한 두 세 네 다섯 여섯 일곱 여덟 아홉 열 명 모두 그중 트로트 가수 분야').replace(/[\u3000-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/g, '');
const text = names + own + ' 0123456789·,.:()…↗→▶×';
const all = [...new Set(text)].filter((c) => c >= ' ').join(''), latin = [...all].filter((c) => c < '\u0250').join('');
const used = { pk: all, pb: all, ps: ' ', pm: all, sb: '同甲甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥', n9: latin, n8: '0123456789:. ' };
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/star-used.json', JSON.stringify(used));
console.log(execFileSync('python3', ['scripts/fonts.py', 'out/star-used.json', 'star/fonts'], { encoding: 'utf8' }));
for (const f of ['dg-gothic-600.woff2', 'fonts.json']) fs.rmSync('star/fonts/' + f, { force: true });
// A nickname can hold a letter that none of the page's words has. The rest of the 2,350 everyday Korean letters wait in two more files,
// and star/app.js asks for them only when a nickname needs one. have.txt: the Korean letters the first files hold.
const ko = [...all].filter((c) => /[가-힣]/.test(c)), had = new Set(ko), every = execFileSync('python3', ['-c', "print(''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)))"], { encoding: 'utf8' }).trim(), more = [...every].filter((c) => !had.has(c)).join('');
fs.writeFileSync('out/star-more.json', JSON.stringify({ pk: more, pb: more })); console.log(execFileSync('python3', ['scripts/fonts.py', 'out/star-more.json', 'out/star-more'], { encoding: 'utf8' }));
for (const w of [900, 700]) fs.copyFileSync(`out/star-more/dg-gothic-${w}.woff2`, `star/fonts/dg-gothic-${w}-more.woff2`);
fs.writeFileSync('star/fonts/have.txt', ko.join(''));
