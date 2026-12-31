// The scene (scene/) draws a person's tree from one small file: how many names AI recommends now came out in each year,
// and those names. This writes it from site/data.json, which build.mjs wrote from GenRank's API.
//
//   node scripts/scene-data.mjs
//
// Only names that are not people are counted (a person's year is a birth, not something that came out that year),
// the same count the site has used all along: 3,330 names this week.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const d = JSON.parse(readFileSync(new URL('site/data.json', root), 'utf8'));
const works = d.names.filter((r) => r[5] !== '출생');
const count = {};
const names = {};
for (const [name, year, kind, cat, rank, began, slug] of works) {
  count[year] = (count[year] || 0) + 1;
  (names[year] ||= []).push([name, kind, cat, rank, began, slug]);
}
for (const y of Object.keys(names)) names[y].sort((a, b) => a[3] - b[3] || a[0].localeCompare(b[0], 'ko'));
const out = { week: d.week, total: works.length, cats: d.cats, count, names };
writeFileSync(new URL('scene/data.json', root), JSON.stringify(out));
console.log('scene/data.json', works.length, 'names,', Object.keys(count).length, 'years, week', d.week);
