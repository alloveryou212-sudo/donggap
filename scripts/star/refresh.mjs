// After a new week: the week's answer counts, and who stands on the trees. Nothing is replaced by less than it was: if a source answers
// badly, last week's file stays and the page says which week it is of.   usage: node scripts/star/refresh.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }, run = (...a) => execFileSync('node', a, { stdio: 'inherit' });
run('scripts/star/answers.mjs');
const week = read('data/site.json').week.start, had = read('data/stars.json');
if (had && had.week && had.week.start === week) console.log(`the people are of this week already (${week})`);
else {
  try {
    run('scripts/idol/pull.mjs', 'out/idol'); const now = read('out/idol/data.json'), n = now?.stars?.length || 0, was = had?.stars?.length || 0, in0 = (d) => (d?.stars || []).filter((s) => s.g).length;
    if (n < was * 0.95 || in0(now) < in0(had) * 0.9) console.log(`::notice::${n} people against ${was}: not taken, last week's list stays`);
    else { fs.copyFileSync('out/idol/data.json', 'data/stars.json'); fs.copyFileSync('out/idol/report.json', 'data/stars.report.json'); console.log(`${n} people (${was} before)`); 
      // the second look: each date against the person's own pages. If it does not come back whole, last week's stays, and a person it has not seen is not held to it
      try { run('scripts/idol/verify.mjs', 'out/verify'); const v = read('out/verify/verify.json'), k = Object.values(v?.people || {}).filter((x) => x.ok).length; if (k > n * 0.5) { fs.copyFileSync('out/verify/verify.json', 'data/verify.json'); run('scripts/idol/verify-rest.mjs', 'data/verify.json', 'out/verify'); const w = read('out/verify/rest.json'); if (w?.out?.length && Object.keys(w.found || {}).length) fs.copyFileSync('out/verify/rest.json', 'data/verify-rest.json'); } else console.log(`::notice::the second look confirmed only ${k}: not taken`); } catch (e) { console.log(`::notice::no second look (${e.message.split('\n')[0]})`); } }
  } catch (e) { console.log(`::notice::the people were not read (${e.message.split('\n')[0]}): last week's list stays`); }
}
