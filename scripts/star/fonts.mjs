// The web fonts of the star page: subsets of Pretendard, Noto Serif KR and Sofia Sans Extra Condensed holding the page's own words and every name on the tree.
// usage: node scripts/star/fonts.mjs   (after scripts/star/build.mjs; needs python3 with fonttools and brotli)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
// Japanese words are set whole in the reader's own system font (Pretendard has the kana and not the kanji, and a line in two faces reads badly)
const names = fs.readFileSync('star/names.chars.txt', 'utf8'), own = ['star/index.html', 'star/app.js', 'star/draw.js', 'star/lang.js'].map((f) => fs.readFileSync(f, 'utf8')).join('').replace(/[\u3000-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/g, '');
const text = names + own + ' 0123456789·,.:()…↗→▶×';
const all = [...new Set(text)].filter((c) => c >= ' ').join(''), latin = [...all].filter((c) => c < '\u0250').join('');
const used = { pk: all, pb: all, ps: ' ', pm: all, sb: '同甲甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥', n9: latin, n8: '0123456789:. ' };
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/star-used.json', JSON.stringify(used));
console.log(execFileSync('python3', ['scripts/fonts.py', 'out/star-used.json', 'star/fonts'], { encoding: 'utf8' }));
for (const f of ['dg-gothic-600.woff2', 'fonts.json']) fs.rmSync('star/fonts/' + f, { force: true });
