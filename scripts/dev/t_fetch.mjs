// Dev: the floor of scripts/fetch-genrank.mjs, against canned API answers (mock-net.mjs). A new week far smaller than the last whole one must not replace it.
// It copies the scripts to a scratch folder, so the real data/cache is not touched.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'dg-fetch-'));
for (const d of ['scripts/lib', 'scripts/dev', 'data/cache/weeks']) fs.mkdirSync(path.join(T, d), { recursive: true });
for (const f of ['scripts/fetch-genrank.mjs', 'scripts/lib/http.mjs', 'scripts/lib/paths.mjs', 'scripts/lib/env.mjs', 'scripts/dev/mock-net.mjs', 'data/kinds.json']) fs.copyFileSync(path.join(ROOT, f), path.join(T, f));
// last week: whole, 100 categories and 5,000 names
const cats = {}; for (let i = 0; i < 100; i++) cats['content-x' + i] = { key: 'content-x' + i, name: 'x', rankings: [...Array(50)].map((_, j) => ({ id: `p${i}-${j}`, slug: 's', name: 'n', rank: j + 1 })) };
fs.writeFileSync(path.join(T, 'data/cache/weeks/2026-12-13.json'), JSON.stringify({ week_start: '2026-12-13', fetched: {}, categories: cats, complete: true }));
const latest = path.join(T, 'data/cache/latest.json'); fs.writeFileSync(latest, JSON.stringify({ week_start: '2026-12-13', complete: true, categories: 100 }));
const run = (...args) => spawnSync('node', ['--import', './scripts/dev/mock-net.mjs', 'scripts/fetch-genrank.mjs', ...args], { cwd: T, encoding: 'utf8', env: { ...process.env, GENRANK_API_KEY: 'test' } });
let bad = 0; const ok = (cond, what) => { console.log(cond ? 'ok  ' : 'FAIL', what); if (!cond) bad++; };
// the mock's new week has a handful of names: far under the floor
let r = run();
ok(r.status === 3, `a week far smaller than the last one stops the run (exit ${r.status})`);
ok(/too small to trust/.test(r.stderr), 'and says why');
ok(JSON.parse(fs.readFileSync(latest, 'utf8')).week_start === '2026-12-13', 'the site stays on the last whole week');
ok(fs.existsSync(path.join(T, 'data/cache/weeks/2026-12-13.json')), 'whose file is still there');
ok(JSON.parse(fs.readFileSync(path.join(T, 'data/cache/weeks/2026-12-20.json'), 'utf8')).complete === false, 'the small week is kept as unfinished');
r = run('--allow-small');
ok(r.status === 0 && JSON.parse(fs.readFileSync(latest, 'utf8')).week_start === '2026-12-20', `with --allow-small the small week takes over (exit ${r.status})`);
ok(!fs.existsSync(path.join(T, 'data/cache/weeks/2026-12-13.json')), 'and the earlier week goes');
ok(fs.readFileSync(path.join(T, 'data/cache/weeks/2026-12-20.json'), 'utf8').split('\n').length > 5, 'the week file is written one category a line');
fs.rmSync(T, { recursive: true, force: true }); console.log(bad ? `${bad} FAILED` : 'all as wanted'); process.exit(bad ? 1 : 0);
