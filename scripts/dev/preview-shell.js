// Preview only. It shows the whole built site inside one document, because the preview is one page and cannot hold folders of pages.
// Every page of the site is a small file beside this one (p/….js: title, colours, the page's own body). Links keep the addresses
// they have on the real site; this file resolves them, swaps the body in and keeps the place in the address hash.
(() => {
  const D = JSON.parse(document.getElementById('pv-data').textContent);      // { y0, y1, kinds, names, cards, per, home }
  const ORIGIN = 'https://site.invalid', home = document.getElementById('v-home'), view = document.getElementById('v-page'), root = document.documentElement;
  const theme = document.querySelector('meta[name="theme-color"]'), reduced = !!(self.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const nameIx = new Map(D.names.map((id, i) => [id, i]));
  let cur = '', want = '', seq = 0, busy = 0;

  // ---------- addresses of the real site <-> short names for the hash
  const keyOf = (path) => {
    let m;
    if (path === '') return 'home';
    if ((m = /^y\/(\d{4})\/$/.exec(path))) return +m[1] >= D.y0 && +m[1] <= D.y1 ? 'y' + m[1] : null;
    if ((m = /^y\/(\d{4})\/card\.png$/.exec(path))) return D.cards.includes(+m[1]) ? 'c' + m[1] : null;
    if ((m = /^k\/([a-z0-9-]+)\/$/.exec(path))) return D.kinds.includes(m[1]) ? 'k-' + m[1] : null;
    if ((m = /^n\/([^/]+)\/$/.exec(path))) return nameIx.has(m[1]) ? 'n' + nameIx.get(m[1]) : null;
    return path === 'pith/' || path === 'about/' || path === 'find/' || path === 'found/' ? path.slice(0, -1) : null;
  };
  const pathOf = (key) => {
    let m;
    if (key === 'home') return '';
    if ((m = /^([yc])(\d{4})$/.exec(key))) return m[1] === 'y' ? `y/${m[2]}/` : `y/${m[2]}/card.png`;
    if ((m = /^k-([a-z0-9-]+)$/.exec(key))) return `k/${m[1]}/`;
    if ((m = /^n(\d+)$/.exec(key))) return D.names[+m[1]] != null ? `n/${D.names[+m[1]]}/` : null;
    return key === 'pith' || key === 'about' || key === 'find' || key === 'found' ? key + '/' : null;
  };
  const resolve = (href) => {
    try { const u = new URL(href, `${ORIGIN}/${cur}`); return u.origin === ORIGIN ? { path: decodeURIComponent(u.pathname.slice(1)), hash: decodeURIComponent(u.hash.slice(1)) } : null; } catch { return null; }
  };

  // ---------- pages
  // A page file is a script that hands its page over (DG_P). A script tag loads from the page's own folder in any frame,
  // where fetch() may be held to stricter rules.
  const files = new Map(), waiting = new Map();
  self.DG_P = (name, data) => { const got = waiting.get(name); if (got) { waiting.delete(name); got(data); } };
  const file = (name) => {
    if (!files.has(name)) files.set(name, new Promise((res, rej) => {
      const s = document.createElement('script'), fail = (why) => { clearTimeout(t); waiting.delete(name); s.remove(); rej(new Error(why)); };
      const t = setTimeout(() => fail('timeout'), 15000);
      waiting.set(name, (data) => { clearTimeout(t); s.remove(); res(data); });
      s.onerror = () => fail('load'); s.onload = () => { if (waiting.has(name)) fail('empty'); };
      s.async = true; s.src = `p/${name}.js`; document.head.appendChild(s);
    }).catch((e) => { files.delete(name); throw e; }));
    return files.get(name);
  };
  const cardHtml = (y) => `<div class="pv-card"><p><a href="./">${y}년 나이테로 돌아가기</a></p><img src="c/${y}.png" width="360" height="640" alt="${y}년생 동갑내기 공유 카드"><p>실제 사이트에서는 이 카드가 휴대폰의 공유 창으로 넘어가요. 미리보기에서는 모양만 보여 드려요.</p></div>`;
  const pageFor = async (key) => {
    if (key === 'home') return D.home;
    if (key[0] === 'c') { const y = key.slice(1), pg = await file('y' + y); return { t: `${y}년생 공유 카드`, bg: pg.bg, fg: pg.fg, h: cardHtml(y) }; }
    if (key[0] === 'n') { const i = +key.slice(1), list = await file('n-' + Math.floor(i / D.per)); return list[i % D.per]; }   // name pages come a handful to a file
    return file(key);
  };
  const warm = (key) => { if (key && key !== 'home' && key[0] !== 'c' && key[0] !== 'n') file(key).catch(() => {}); };

  // ---------- small things the preview says itself (in the system font, so they do not pass for the site's own words)
  let toastEl, toastTimer;
  const toast = (msg) => {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'pv-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2800);
  };
  const idle = () => { clearTimeout(busy); root.classList.remove('pv-busy'); };

  // ---------- moving
  const jump = (hash, smooth) => {
    const scope = home.hidden ? view : home, behavior = smooth && !reduced ? 'smooth' : 'auto';
    let el = null; if (hash) { try { el = scope.querySelector('#' + CSS.escape(hash)); } catch { el = null; } }
    if (el) el.scrollIntoView({ behavior, block: 'start' }); else scrollTo({ top: 0, left: 0, behavior });
  };
  const setHash = (key) => { try { if (location.hash.slice(1) !== key) location.hash = key; } catch { /* a frame that keeps its address to itself */ } };
  async function open(path, hash = '', { push = true } = {}) {
    const key = keyOf(path);
    if (!key) { toast(/\.ics$/.test(path) ? '달력 파일은 실제 사이트에서 받을 수 있어요' : '미리보기에는 없는 페이지예요'); return; }
    if (path === want) { if (path === cur) jump(hash, true); return; }
    const my = ++seq; want = path;
    clearTimeout(busy); busy = setTimeout(() => root.classList.add('pv-busy'), 220);
    let pg;
    try { pg = await pageFor(key); } catch { if (my === seq) { idle(); want = cur; toast('불러오지 못했어요. 한 번 더 눌러 주세요'); } return; }
    if (my !== seq) return;
    idle();
    const from = /^y\/(\d{4})\/$/.exec(cur), to = /^y\/(\d{4})\/$/.exec(path);
    const swap = () => {
      if (key === 'home') { view.hidden = true; view.innerHTML = ''; home.hidden = false; }
      else { view.innerHTML = pg.h; home.hidden = true; view.hidden = false; }
      root.style.background = pg.bg; root.style.color = pg.fg; root.style.setProperty('--b', pg.bg); root.style.setProperty('--f', pg.fg); if (theme) theme.setAttribute('content', pg.bg); document.title = pg.t;
      cur = path; jump(hash, false);
      if (key === 'home') dispatchEvent(new Event('resize'));      // the year field measures where its digits are
      else dispatchEvent(new Event('dg-page'));                        // the site's script looks at the page that has just come in (the field on 이름 찾기)
    };
    let moved = false;
    if (!reduced && document.startViewTransition) {
      // the same slide the real site makes between two pages: up the tree or down it
      if (from && to) root.dataset.dir = +to[1] < +from[1] ? 'down' : 'up';
      try { const t = document.startViewTransition(swap); moved = true; t.finished.then(() => { delete root.dataset.dir; }, () => { delete root.dataset.dir; }); } catch { delete root.dataset.dir; }
    }
    if (!moved) swap();
    if (push) setHash(key);
    if (to) { const y = +to[1], later = self.requestIdleCallback || ((fn) => setTimeout(fn, 400)); later(() => { if (y < D.y1) warm('y' + (y + 1)); if (y > D.y0) warm('y' + (y - 1)); }); }
  }

  // every link inside the site is answered here; a link to another site is left to the viewer, which opens it outside
  addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest ? e.target.closest('a') : null; if (!a) return;
    const href = a.getAttribute('href') != null ? a.getAttribute('href') : a.getAttributeNS('http://www.w3.org/1999/xlink', 'href'); if (href == null) return;
    if (/^data:text\/calendar/.test(href)) { e.preventDefault(); toast('달력 파일은 실제 사이트에서 받을 수 있어요'); return; }      // the frame of the preview hands out no files
    const to = resolve(href); if (!to) return;
    e.preventDefault(); open(to.path, to.hash);
  });      // on the way up: a press that the site's own script has answered (the capsule beside an example year) is left alone
  addEventListener('hashchange', () => { const p = pathOf(location.hash.slice(1)); if (p == null || p === want) return; open(p, '', { push: false }); });

  // the site's own script asks these when someone types a year
  self.DG_GO = (href) => { const to = resolve(href); if (to) open(to.path, to.hash); };
  self.DG_WARM = (href) => { const to = resolve(href); if (to) warm(keyOf(to.path)); };

  self.DG_PV = { open, resolve, keyOf, pathOf, at: () => cur };      // for the dev test

  // come back to the page that was open: after a reload, or when a new version of the preview replaces this one
  const first = pathOf(location.hash.slice(1)); if (first) open(first, '', { push: false });
  try {
    const hot = self.claude && self.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => ({ k: keyOf(cur) }));
    if (hot && hot.ready) hot.ready((d) => { const p = d && typeof d.k === 'string' ? pathOf(d.k) : null; if (p && cur === '' && want === '') open(p, '', { push: false }); });
  } catch { /* no such host */ }
})();
