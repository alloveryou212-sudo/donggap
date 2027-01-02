// The mock-up of the card to keep, as a small page of its own: node scripts/dev/card/build.mjs out/card
import fs from 'node:fs'; import path from 'node:path';
const out = process.argv[2] || 'out/card', R = path.resolve(import.meta.dirname, '../../..'); fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
for (const f of ['keep.js', 'shard.js', 'draw.js', 'letter.js', 'aura.js']) fs.copyFileSync(path.join(R, 'star', f), path.join(out, f));
for (const [a, b] of [['dg-gothic-900', 'g900'], ['dg-gothic-700', 'g700'], ['dg-gothic-900-more', 'g900m'], ['dg-gothic-700-more', 'g700m'], ['dg-digits-900', 'd900']]) fs.copyFileSync(path.join(R, 'star/fonts', a + '.woff2'), path.join(out, 'fonts', b + '.woff2'));
fs.copyFileSync(path.join(import.meta.dirname, 'index.html'), path.join(out, 'index.html'));
