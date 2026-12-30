// Writes remake/data.js from the data the weekly job already keeps (data/site.json, read from the GenRank API and dated with Wikidata).
// One row a name: what it is called, the year it came out or was born, its kind, its category, its rank in AI recommendations this week,
// the word for how it began (개봉, 발매, 출생 ...), its GenRank slug, and whether it is new in the ranking this week.
// usage: node remake/make-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8'));
const weeks = fs.readdirSync(path.join(ROOT, 'data/cache/weeks')).filter((f) => f.endsWith('.json')).sort();
const prevWeek = weeks.filter((f) => f.slice(0, 10) < S.week.start).pop();
const prev = new Set();
if (prevWeek) { const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cache/weeks', prevWeek), 'utf8')); for (const c of Object.values(W.categories)) for (const r of c.rankings || []) prev.add(c.key + '|' + r.id.replace(/-/g, '').slice(0, 12)); }

const cats = [], catIx = new Map();
const cat = (name, key) => { const k = name + '|' + key; if (!catIx.has(k)) { catIx.set(k, cats.length); cats.push([name, key]); } return catIx.get(k); };
const rows = S.names.slice().sort((a, b) => a.y - b.y || a.r - b.r || a.n.localeCompare(b.n, 'ko'))
  .map((n) => [n.n, n.y, n.k, cat(n.cat, n.catKey), n.r, n.b, n.slug || '', prevWeek && !prev.has(n.catKey + '|' + n.i) ? 1 : 0]);
const left = (S.left || []).map((n) => [n.n, n.y, n.k, cat(n.cat, n.catKey || ''), n.b]);

const out = `// made by remake/make-data.mjs from data/site.json. Source of names and ranks: GenRank.com, week of ${S.week.start}. Years: Wikidata.
window.DG_DATA = ${JSON.stringify({ week: S.week.start, prevWeek: prevWeek ? prevWeek.slice(0, 10) : null, cats, names: rows, left })};
`;
fs.writeFileSync(path.join(HERE, 'data.js'), out);
console.log(`remake/data.js: ${rows.length} names, ${left.length} that left this week, ${cats.length} categories, ${(out.length / 1024).toFixed(0)} KB`);
