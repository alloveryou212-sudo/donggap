// A small fetch with a clear client name, waits and retries. No dependency.
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const repo = process.env.GITHUB_REPOSITORY ? `https://github.com/${process.env.GITHUB_REPOSITORY}` : 'local run';
export const UA = `donggap-site/1.0 (${repo})`;
export async function getJson(url, { headers = {}, tries = 4, label = '' } = {}) {
  for (let i = 0; ; i++) {
    let res;
    try { res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers } }); } catch (e) { if (i + 1 >= tries) throw e; await sleep(2000 * (i + 1)); continue; }
    if (res.ok) return { json: await res.json(), headers: res.headers, status: res.status };
    const retryAfter = +res.headers.get('retry-after') || 0, body = await res.text().catch(() => '');
    if ((res.status === 429 || res.status >= 500) && i + 1 < tries) { await sleep(Math.min(120, Math.max(retryAfter, 5 * (i + 1))) * 1000); continue; }
    const err = new Error(`${label || url.split('?')[0]}: HTTP ${res.status} ${body.slice(0, 200)}`); err.status = res.status; err.body = body; err.headers = res.headers; throw err;
  }
}
