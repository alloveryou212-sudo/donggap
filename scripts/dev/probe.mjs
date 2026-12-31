// Looks at what the GenRank API (v2) returns, so that a new idea starts from the data as it is.
// It reads a list of calls (scripts/dev/probe-plan.json), makes them one after another within the key's limits,
// and writes each answer to <out>/<name>.json. The key comes from the environment (GENRANK_API_KEY, a repository secret)
// and is sent only in the Authorization header: it is never printed or written.
// usage: node scripts/dev/probe.mjs out/probe
import fs from 'node:fs';
import path from 'node:path';
import { getJson, sleep } from '../lib/http.mjs';

const API = 'https://www.genrank.com/api/v2', KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY is not set.'); process.exit(2); }
const out = process.argv[2] || 'out/probe'; fs.mkdirSync(out, { recursive: true });
const plan = JSON.parse(fs.readFileSync(new URL('./probe-plan.json', import.meta.url), 'utf8'));
const FLOOR = plan.floor ?? 150;      // leave this much of the day's allowance for the nightly job
let gap = 6500, last = 0, dayLeft = Infinity, monthLeft = null; const log = [];

async function call(c) {
  const cost = c.cost || 1;
  if (dayLeft - cost < FLOOR) { log.push({ name: c.name, skipped: 'the day\'s allowance is nearly used', dayLeft }); return null; }
  const wait = gap - (Date.now() - last); if (wait > 0) await sleep(wait);
  const url = `${API}${c.path}?${new URLSearchParams(c.params || {})}`;
  try {
    const res = await getJson(url, { headers: { Authorization: `Bearer ${KEY}` }, label: c.path });
    last = Date.now();
    const h = (k) => res.headers.get(k);
    if (h('x-quota-remaining') != null) dayLeft = +h('x-quota-remaining');
    if (h('x-quota-month-remaining') != null) monthLeft = +h('x-quota-month-remaining');
    const lim = +h('x-ratelimit-limit'); if (lim > 0) gap = Math.ceil(60000 / lim) + 250;
    fs.writeFileSync(path.join(out, c.name + '.json'), JSON.stringify(res.json));
    log.push({ name: c.name, path: c.path, params: c.params, ok: true, bytes: JSON.stringify(res.json).length, perMinute: lim || null, dayLimit: h('x-quota-limit'), dayLeft, monthLimit: h('x-quota-month-limit'), monthLeft, stale: h('x-genrank-stale') || undefined });
    return res.json;
  } catch (e) {
    last = Date.now();
    log.push({ name: c.name, path: c.path, params: c.params, ok: false, status: e.status || null, error: String(e.body || e.message).slice(0, 300) });
    return null;
  }
}

const answers = {};
for (const c of plan.calls) {
  // a call can take its question slugs from an earlier answer in the same run: { from: '<name>', take: 3 }
  if (c.from) {
    const qs = (answers[c.from]?.questions || []).filter((q) => q.status !== 'retired').slice(0, c.take || 3).map((q) => q.slug);
    if (!qs.length) { log.push({ name: c.name, skipped: 'no questions in ' + c.from }); continue; }
    c.params = { ...c.params, slugs: qs.join(',') }; c.cost = qs.length;
  }
  const j = await call(c); answers[c.name] = j;
  console.log(`${c.name}: ${j ? 'ok' : 'no answer'} (day left ${dayLeft}, month left ${monthLeft})`);
}
fs.writeFileSync(path.join(out, '_log.json'), JSON.stringify(log, null, 1));
console.log(`${log.filter((l) => l.ok).length} of ${plan.calls.length} calls answered`);
