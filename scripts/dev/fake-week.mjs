// Dev: a made-up next week, to look at the pages when a week has changed (names that are new on the tree, names that have left it).
// It takes the site's data as it stands and pretends that some of its names were not ranked the week before and that some others have left since.
// usage: node scripts/dev/fake-week.mjs [data/site.json] [out/site-week.json]   then   node scripts/build.mjs --data out/site-week.json --out dist/_week --no-images
import fs from 'node:fs';
import path from 'node:path';
const [src = 'data/site.json', out = 'out/site-week.json'] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync(src, 'utf8')), names = [], left = [];
S.names.forEach((x, i) => { if (i % 29 === 7) left.push({ n: x.n, y: x.y, k: x.k, cat: x.cat, r: x.r, b: x.b, slug: x.slug, ...(x.c ? { c: 1 } : {}) }); else names.push(i % 23 === 3 ? { ...x, new: 1 } : x); });
const next = new Date(Date.parse(S.week.start + 'T00:00:00Z') + 7 * 86400000).toISOString().slice(0, 10);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ ...S, week: { ...S.week, start: next }, since: { start: S.week.start, new: names.filter((x) => x.new).length, left: left.length }, names, left }));
console.log(`made-up week ${next}: ${names.length} names, ${names.filter((x) => x.new).length} new, ${left.length} left -> ${out}`);
