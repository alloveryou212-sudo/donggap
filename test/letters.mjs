// Every Korean letter on the star pages must be in the page's own fonts: a letter that is not falls back to the phone's own face in the middle of a word.
// usage: node test/letters.mjs [dist]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const D = process.argv[2] || 'dist', has = (f) => new Set(Array.from(execFileSync('python3', ['-c', `import sys\nfrom fontTools.ttLib import TTFont\nprint(''.join(chr(c) for c in TTFont(sys.argv[1]).getBestCmap()))`, path.join(D, 'app/fonts', f)], { encoding: 'utf8' })));
const strip = (h) => h.replace(/<(script|style|head)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' '), files = ['index.html', 'twins/index.html', 'all/index.html', ...['g', 's'].flatMap((k) => fs.readdirSync(path.join(D, k)).map((x) => `${k}/${x}/index.html`))], used = new Map();
for (const f of files) for (const c of strip(fs.readFileSync(path.join(D, f), 'utf8'))) if (/[가-힣ㄱ-ㅣ]/.test(c) && !used.has(c)) used.set(c, f);
let bad = 0; for (const f of ['dg-gothic-500.woff2', 'dg-gothic-700.woff2', 'dg-gothic-900.woff2']) { const s = has(f), miss = [...used].filter(([c]) => !s.has(c)); bad += miss.length; console.log(f, miss.length ? 'MISSING ' + miss.slice(0, 20).map(([c, p]) => `${c} (${p})`).join(', ') : `all ${used.size} letters`); }
process.exit(bad ? 1 : 0);
