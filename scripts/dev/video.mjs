// The demo video. Every frame is drawn by the code that draws the site's screens (src/core), from the same data/site.json:
// the pages are rendered once at phone size, and the video scrolls, taps and changes pages the way a visitor would.
// Parts of the site that are plain HTML lists (the rest of a full ring, a name's own page) are not in it.
// The block of things to do under a year's names is HTML that a script changes, so it is shown from pictures a real browser took of it
// (scripts/dev/browser-check.mjs writes vid.json and vid-next-*.png on the iPhone run): --shots <that folder>. Without them the video leaves the block out.
// usage: node scripts/dev/video.mjs [out.mp4] [--year 1998] [--url https://…] [--shots dir] [--still 12.5]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { loadImage } from '@napi-rs/canvas';
import { measureCtx, ROOT, createCanvas } from '../lib/env.mjs';
import { createKit, W, H, M, T, TX, NUM, css, arcLine } from '../../src/core/kit.js';
import { gz, INK, BONE } from '../../src/core/ganzhi.js';
import { buildModel, byGanada } from '../../src/core/model.js';
import { createHome } from '../../src/core/screens/home.js';
import { createYear } from '../../src/core/screens/year.js';
import { createRay } from '../../src/core/screens/ray.js';
import { createReading } from '../../src/core/screens/reading.js';
import { createKind } from '../../src/core/screens/kind.js';
import { createCard, CW, CH } from '../../src/core/screens/card.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const OUT = args[0] && !args[0].startsWith('--') ? args[0] : path.join(ROOT, 'out/donggap-demo.mp4');
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8'));
const Y1 = S.bark || +S.week.start.slice(0, 4), model = buildModel({ names: S.names, week: S.week, Y1, undated: S.undated_count });
const L = createKit(model), Home = createHome(L), Yr = createYear(L), Ray = createRay(L), Reading = createReading(L), Kind = createKind(L), Card = createCard(L);
measureCtx();
const YEAR = +opt('year', 1998), URL_TEXT = opt('url', ''), STILL = opt('still', null), SHOTS = opt('shots', null);
// the block under the names, as a browser drew it: first shown, after one pick, after two, then as a year is typed into the field
const NX = SHOTS && YEAR === 1998 && fs.existsSync(path.join(SHOTS, 'vid.json')) ? JSON.parse(fs.readFileSync(path.join(SHOTS, 'vid.json'), 'utf8')) : null;
const NXI = NX ? await Promise.all(NX.h.map((_, i) => loadImage(path.join(SHOTS, `vid-next-${i}.png`)))) : [];

// ---------- the frame: a phone screen and a line of caption under it
const VW = 1080, VH = 1920, FPS = 30, SC = 1.9, SW = Math.round(W * SC), SH = Math.round(H * SC), PX = Math.round((VW - SW) / 2), PY = 62, RAD = 46;
const U = { home: './', source: 'x', year: (y) => `y/${y}/`, kind: (k) => `k/${k.key}/`, name: () => 'n', genrank: () => 'g', basis: () => 'b', genrankCat: () => 'c' };
const UY = { ...U, names: '#names', card: 'card.png', ray: '#ddi', ics: 'donggap.ics' };

// a page: screens stacked as on the site, rendered once at video scale
function page(parts) {      // parts: [(ctx) => height in pt]
  const hs = [], cvs = [];
  for (const draw of parts) {
    const c = createCanvas(SW, Math.round(3200 * SC)), x = c.getContext('2d'); x.scale(SC, SC);      // a part is at most 1400pt of reading or a dozen names: well under this
    const h = draw(x);
    const cut = createCanvas(SW, Math.round(h * SC)); cut.getContext('2d').drawImage(c, 0, 0);
    hs.push(h); cvs.push(cut);
  }
  const total = hs.reduce((a, b) => a + b, 0), cv = createCanvas(SW, Math.round(total * SC)), cx = cv.getContext('2d');
  let y = 0; const tops = [];
  cvs.forEach((c, i) => { tops.push(y); cx.drawImage(c, 0, Math.round(y * SC)); y += hs[i]; });
  return { cv, h: total, tops, hs };
}
const homePage = (digits) => { let G; const p = page([(x) => { G = Home.drawHome(x, U, digits); return H; }, (x) => Reading.drawReading(x, U).h]); p.G = G; return p; };
function yearPage(y, shot) {
  let G, Gn, lay, k = L.cnt(y);
  const parts = [(x) => { G = Yr.drawHero(x, y, UY); return H; }];
  if (k) parts.push((x) => { lay = Yr.layoutNames(x, y, UY); const r = Yr.drawNames(x, y, UY); Gn = r.G; return r.h; });
  if (k && shot) parts.push((x) => { const h = shot.height * W / shot.width; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(shot, 0, 0, W, h); return h; });
  parts.push((x) => Ray.drawRay(x, y, UY).h);
  const p = page(parts); p.G = G; p.Gn = Gn; p.lay = lay; p.year = y; p.bg = gz(y).pal.bg; p.fg = gz(y).pal.fg;
  // where the controls under the names are, in page coordinates
  p.ctrl = {};
  if (lay) for (const row of lay.ctrl.rows) { const tot = row.items.reduce((a, c) => a + c.w, 0) + (row.items.length - 1) * 8; let ph = -tot / (2 * row.r); for (const c of row.items) { const mid = ph + c.w / (2 * row.r); p.ctrl[c.key] = { x: Gn.cx + row.r * Math.sin(mid), y: p.tops[1] + Gn.cy - row.r * Math.cos(mid) }; ph += c.w / row.r + 8 / row.r; } }
  // the label of the ring below, in the hero
  { const r0 = G.rOf(y - 1.5), r1 = G.rOf(y - 0.5), rm = (r0 + r1) / 2 - 3.7, x = 92; p.down = { x, y: G.yAt(rm + 4, x) }; }
  p.namesLink = { x: 150, y: G.cy - G.rApex(562) - 8 };
  return p;
}
// Under a kind's tree the site sets a plain list (HTML). Its top is set here the way the page's CSS sets it, so the video shows what follows the tree.
function kindList(x, kind) {
  const list = model.names.filter((n) => n.k === kind.k).sort((p, q) => q.y - p.y || byGanada(p, q)), P = 20, WW = W - 2 * P, h = 620;
  x.fillStyle = BONE; x.fillRect(0, 0, W, h); x.fillStyle = INK; x.strokeStyle = INK; x.lineWidth = 1.1; x.textBaseline = 'alphabetic';
  const text = (str, f, tr, px, py, align = 'left', color = INK) => { x.fillStyle = color; x.font = css(f); x.letterSpacing = `${tr}px`; x.textAlign = align; x.fillText(str, px, py); x.letterSpacing = '0px'; const w = x.measureText(str).width; x.textAlign = 'left'; x.fillStyle = INK; return w; };
  const rule = (py) => { x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); };
  let y = 28 + 34; text(`${kind.k}, 어린 이름부터`, '34px PreBlack', -1.5, P, y);
  y += 12 + 20;
  const lead = `GenRank ${kind.k} 분야 ${kind.cats}곳에서 태어난 해를 찾은 이름 ${list.length.toLocaleString('en-US')}개입니다. 껍질 쪽 어린 이름에서 고갱이 쪽 오래된 이름으로 내려갑니다.`;
  x.font = css('15.5px PreSemiBold'); let line = '';
  for (const word of lead.split(' ')) { const tryL = line ? line + ' ' + word : word; if (x.measureText(tryL).width > WW) { text(line, '15.5px PreSemiBold', 0, P, y); y += 25.6; line = word; } else line = tryL; }
  text(line, '15.5px PreSemiBold', 0, P, y);
  y += 22;
  let year = null;
  for (const it of list) {
    if (it.y !== year) {      // a heading set like a ring label, on that year's colour
      year = it.y; const g = gz(year), n = list.filter((q) => q.y === year).length;
      x.fillStyle = g.pal.bg; x.fillRect(0, y, W, 28); x.strokeStyle = INK; rule(y); rule(y + 28);
      const w0 = text(String(year), '15px N9', 0, P, y + 19.5, 'left', g.pal.fg), w1 = text(` ${g.stem}${g.branch}`, '12.5px SerifBlack', 0, P + w0, y + 19, 'left', g.pal.fg);
      text(` ${g.ko}년`, '11.5px PreBold', 0, P + w0 + w1, y + 19, 'left', g.pal.fg);
      text(`${kind.k} ${n}개`, '11.5px PreBold', 0, W - P, y + 19, 'right', g.pal.fg);
      y += 28;
    }
    y += 12 + 26; let nm = it.n; x.font = css('25px PreBlack'); x.letterSpacing = '-1px'; while (x.measureText(nm).width > WW && nm.length > 4) nm = nm.slice(0, -2) + '…'; x.letterSpacing = '0px'; text(nm, '25px PreBlack', -1, P, y);
    y += 3 + 17; text(`AI 추천 ${it.cat} ${it.r}위 ↗`, '12px PreSemiBold', 0, P, y);
    y += 19; text(`${it.b} · 근거 ${it.src || 'Wikidata'} ↗`, '12px PreSemiBold', 0, P, y);
    y += 13; rule(y);
    if (y > h - 40) break;
  }
  return h;
}
// The name finder is plain HTML too: its top, with what has been typed so far and the answer under it.
const FIND_NAME = (model.names.filter((n) => n.y === YEAR && /^[가-힣]{4,6}$/.test(n.n)).sort((p, q) => p.r - q.r)[0] || model.names[0]), FIND_TYPED = Array.from(FIND_NAME.n).slice(0, 3).join('');
function findScreen(x, typed) {
  const g = gz(Y1), bg = g.pal.bg, fg = g.pal.fg, P = 20, WW = W - 2 * P;
  x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 1.1; x.textBaseline = 'alphabetic';
  const text = (str, f, tr, px, py, align = 'left', color = fg) => { x.fillStyle = color; x.font = css(f); x.letterSpacing = `${tr}px`; x.textAlign = align; x.fillText(str, px, py); x.letterSpacing = '0px'; const w = x.measureText(str).width; x.textAlign = 'left'; return w; };
  const rule = (py, x0 = 0, x1 = W, lw = 1.1) => { x.lineWidth = lw; x.beginPath(); x.moveTo(x0, py); x.lineTo(x1, py); x.stroke(); x.lineWidth = 1.1; };
  let y = 44; const w0 = text('同甲', '15.5px SerifBlack', 0, P, y); text(' 동갑내기', '14px PreBold', -0.1, P + w0, y);
  { x.font = css('12px PreSemiBold'); const d = new Date(model.week.start + 'T00:00:00Z'); text(`출처: GenRank.com · ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 주`, '12px PreSemiBold', 0, W - P, y, 'right'); }
  y += 56; text('이름 찾기', '34px PreBlack', -1.5, P, y);
  y += 34;
  const lead = `이번 주에 AI가 추천한 영화, 책, 사람, 앱 가운데 태어난 해를 찾은 이름 ${model.total.toLocaleString('en-US')}개가 나무에 서 있습니다. 이름을 넣으면 그 이름이 선 나이테를 찾아 줍니다.`;
  x.font = css('14.5px PreSemiBold'); let line = '';
  for (const word of lead.split(' ')) { const tryL = line ? line + ' ' + word : word; if (x.measureText(tryL).width > WW) { text(line, '14.5px PreSemiBold', 0, P, y); y += 24; line = word; } else line = tryL; }
  text(line, '14.5px PreSemiBold', 0, P, y);
  y += 40; text('이름 또는 태어난 해', '11.5px PreBlack', 0, P, y);
  y += 34; if (typed) { const w = text(typed, '25px PreBlack', -1, P, y); x.fillStyle = fg; x.fillRect(P + w + 3, y - 22, 2, 27); } else { x.globalAlpha = 0.45; text('예: ' + FIND_NAME.n, '25px PreBlack', -1, P, y); x.globalAlpha = 1; }
  y += 12; rule(y, P, W - P, 3);
  if (typed.length >= 2) {
    y += 24; text('1개를 찾았습니다.', '11.5px PreSemiBold', 0, P, y);
    y += 16; rule(y);
    y += 38; text(FIND_NAME.n, '25px PreBlack', -1, P, y);
    y += 22; text(`${FIND_NAME.y}년 · ${FIND_NAME.k} · GenRank에서 보기 ↗`, '12px PreSemiBold', 0, P, y);
    y += 16; rule(y);
  }
  y += 56; text('해로 찾기', '19px PreBlack', -0.6, P, y);
  y += 30;
  for (let dec = model.Y0; dec <= Y1 && y < H - 10; dec += 10) {
    for (let k = 0; k < 10 && dec + k <= Y1; k++) { const yr = dec + k, cx = P + k * (WW / 10), gg = gz(yr); x.globalAlpha = L.cnt(yr) ? 1 : 0.45; text(String(yr), '13.5px N9', 0, cx, y); x.globalAlpha = 1; x.fillStyle = gg.pal.bg; x.fillRect(cx, y + 6, WW / 10 - 6, 3); x.strokeStyle = fg; x.lineWidth = 0.6; x.strokeRect(cx, y + 6, WW / 10 - 6, 3); x.lineWidth = 1.1; }
    y += 30;
  }
  return H;
}
const FINDS = ['', ...Array.from(FIND_TYPED).map((_, i) => Array.from(FIND_TYPED).slice(0, i + 1).join(''))].map((typed) => page([(x) => findScreen(x, typed)]));
const kindPage = (kind) => page([(x) => Kind.drawKind(x, kind, U).h, (x) => kindList(x, kind)]);

console.log(`drawing the pages: ${model.total} names, year ${YEAR} holds ${L.cnt(YEAR)}`);
const HOMES = ['', '1', '19', '199', '1998'].map((d, i) => homePage(String(YEAR).slice(0, i)));
const PYN = NXI.map((img) => yearPage(YEAR, img)), PY0 = PYN[0] || yearPage(YEAR), PYL = PYN[PYN.length - 1] || PY0, PY1 = yearPage(YEAR - 1), PY2 = yearPage(YEAR - 2);
const KIND = model.kinds.find((k) => k.k === '영화') || model.kinds[0], PK = kindPage(KIND);
const CARD = (() => { const s = SH / CH, c = createCanvas(Math.round(CW * s), SH), x = c.getContext('2d'); x.scale(s, s); Card.drawCard(x, YEAR, URL_TEXT ? { site: URL_TEXT.replace(/^https?:\/\//, '').replace(/\/$/, '') } : {}); return c; })();
// the last frame: this year's ring across the whole picture
const END = (() => {
  const c = createCanvas(VW, VH), x = c.getContext('2d'), s = VW / W; x.scale(s, s);
  const g = gz(Y1), fg = g.pal.fg, G = L.geom(Y1, 176, 300, { real: true });      // the year's ring, 300pt of it, a quarter of the way down
  x.fillStyle = g.pal.bg; x.fillRect(0, 0, W, VH / s); L.paintRings(x, G, { bark: true });
  const t = T(x, G, fg);
  t([['同甲', '58px SerifBlack', -1.5], ['  동갑내기', '33px PreBlack', -1.2]], 262, M - 1, { free: true });
  t([['AI가 이번 주에 추천한 영화, 책, 사람, 앱을', '19px PreBlack', -0.8]], 310, M - 1);
  t([['태어난 해의 나이테에 세웠습니다.', '19px PreBlack', -0.8]], 336, M - 1);
  arcLine(x, G, 358, 0, W, fg, 1.1);
  t([TX('출처: GenRank.com  ·  ', 12.5, 'Bold'), ...L.weekSegs()], 382, M, { free: true });
  t([TX('GenRank.com API의 주간 순위를 받아 매주 새로 짓습니다', 12.5, 'Bold')], 402, M, { free: true });
  t([TX('태어난 해: Wikidata, 위키백과, 공개 자료', 12.5, 'Bold')], 422, M, { free: true });
  if (URL_TEXT) t([[URL_TEXT.replace(/^https?:\/\//, '').replace(/\/$/, ''), '15px PreBlack', -0.2]], 454, M, { free: true });
  return c;
})();

// ---------- the script. Times in seconds.
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), lerp = (a, b, t) => a + (b - a) * t, span = (t, a, b) => (t - a) / (b - a);
const ray0 = PYL.tops[PYL.tops.length - 1], maxScroll = (p) => Math.max(0, p.h - H);
const next0 = NX ? PY0.tops[2] : null, namesEnd = NX ? next0 : ray0;      // where the names part ends: at the block of things to do, or at the ray
// the block's own scene, in seconds after the names: scroll to it, two picks, a year typed into the field
const NS = { scroll: 1.6, pk1: 2.6, pk2: 4.0, ci: 5.4, type: 5.85, step: 0.36, end: 9.2 }, D = NX ? 12.4 + NS.end + 0.55 - 13.9 : 0;
const goTap = { x: 299, y: HOMES[0].G.yAt(HOMES[0].G.rApex(315), 299) };
const T_ = { type: 1.3, tapGo: 3.05, toYear: 3.4, hero: 3.75, scroll: 6.4, names: 12.4, tapRay: 13.0, toRay: NX ? 12.4 + NS.end : 13.35, ray: 13.9 + D, rayEnd: 18.0 + D, back: 18.4 + D, tapDown1: 19.3 + D, slide1: 19.55 + D, tapDown2: 21.3 + D, slide2: 21.55 + D, toRead: 23.3 + D, read: 23.7 + D, readEnd: 27.6 + D, toKind: 28.0 + D, kindEnd: 31.6 + D, toFind: 32.0 + D, findType: 32.9 + D, findEnd: 36.0 + D, toCard: 36.4 + D, cardEnd: 39.6 + D, toEnd: 40.0 + D, end: 43.4 + D };
const CAPTIONS = [
  [0.2, T_.toYear, '몇 년생인지 넣으면'],
  [T_.hero, T_.scroll + 0.6, '그 해의 나이테가 열립니다'],
  [T_.scroll + 0.9, T_.scroll + 3.6, '같은 나이테에 선 이름이 동갑'],
  [T_.scroll + 3.9, NX ? T_.names + 0.4 : T_.tapRay, '이름과 순위는 GenRank.com API의 이번 주 응답'],
  ...(NX ? [[T_.names + 0.9, T_.names + NS.ci - 0.4, '생일 전날 밤, 동갑 하나를 뽑아 카드에'], [T_.names + NS.ci - 0.1, T_.toRay, '다른 해를 넣으면 몇 해 차이인지, 띠동갑인지']] : []),
  [T_.ray, T_.rayEnd, '열두 해 건너 띠동갑, 예순 해 건너 환갑'],
  [T_.back + 0.3, T_.toRead, '아래 나이테를 누르면 한 해씩 안쪽으로'],
  [T_.read, T_.readEnd, 'AI의 추천에도 나이가 있습니다'],
  [T_.toKind + 0.4, T_.kindEnd, `갈래마다 어린 이름부터 한 줄로`],
  [T_.toFind + 0.3, T_.findEnd, '이름을 넣으면 그 이름이 선 나이테로'],
  [T_.toCard + 0.4, T_.cardEnd, '내 나이테는 카드 한 장으로'],
];
// what the screen shows at time t: a list of layers { cv, sy (scroll, pt), dy (px offset), alpha } and an optional tap { x, y (screen pt), k 0..1, dark }
function screenAt(t) {
  const lay = (p, sy = 0, o = {}) => ({ cv: p.cv, sy, ...o });
  const fade = (a, b, k) => [{ ...a, alpha: 1 }, { ...b, alpha: ease(k) }];
  const tap = (pt, sy, t0, dark = true) => (t >= t0 - 0.05 && t < t0 + 0.4 ? { x: pt.x, y: pt.y - sy, k: span(t, t0 - 0.05, t0 + 0.4), dark } : null);
  if (t < T_.toYear) { const n = t < T_.type ? 0 : Math.min(4, 1 + Math.floor((t - T_.type) / 0.36)); return { layers: [lay(HOMES[n])], tap: tap(goTap, 0, T_.tapGo, true) }; }
  if (t < T_.hero) return { layers: fade(lay(HOMES[4]), lay(PY0), span(t, T_.toYear, T_.hero)) };
  if (t < T_.scroll) return { layers: [lay(PY0)], tap: tap(PY0.namesLink, 0, T_.scroll - 0.3) };
  const endNames = Math.max(0, namesEnd - H);      // the controls sit at the bottom of the names part
  if (t < T_.names) return { layers: [lay(PY0, lerp(0, endNames, ease(span(t, T_.scroll, T_.names))))] };
  if (NX) {      // the things to do, right under the names: another name at each press, then another year beside this one
    const sN = Math.max(0, next0 - 14), u = t - T_.names, at = (i) => lay(PYN[i], sN), mid = (b) => ({ x: b.x + b.w / 2, y: next0 + b.y + b.h / 2 });
    const tp = tap(mid(NX.pk), sN, T_.names + NS.pk1) || tap(mid(NX.pk1), sN, T_.names + NS.pk2) || tap({ x: NX.ci.x + NX.ci.w / 2, y: next0 + NX.ci.y + NX.ci.h / 2 }, sN, T_.names + NS.ci);
    if (u < NS.scroll) return { layers: [lay(PY0, lerp(endNames, sN, ease(span(u, 0, NS.scroll))))] };
    if (u < NS.pk1 + 0.1) return { layers: [at(0)], tap: tp };
    if (u < NS.pk1 + 0.32) return { layers: fade(at(0), at(1), span(u, NS.pk1 + 0.1, NS.pk1 + 0.32)), tap: tp };
    if (u < NS.pk2 + 0.1) return { layers: [at(1)], tap: tp };
    if (u < NS.pk2 + 0.32) return { layers: fade(at(1), at(2), span(u, NS.pk2 + 0.1, NS.pk2 + 0.32)), tap: tp };
    if (u < NS.type) return { layers: [at(2)], tap: tp };
    if (u < NS.end) return { layers: [at(3 + Math.min(NX.typed.length - 1, Math.floor((u - NS.type) / NS.step)))] };
    if (t < T_.ray) return { layers: fade(at(PYN.length - 1), lay(PYL, ray0), span(t, T_.toRay, T_.ray)) };
  } else {
    if (t < T_.toRay) return { layers: [lay(PY0, endNames)], tap: PY0.ctrl.ray ? tap(PY0.ctrl.ray, endNames, T_.tapRay) : null };
    if (t < T_.ray) return { layers: [lay(PY0, lerp(endNames, ray0, ease(span(t, T_.toRay, T_.ray))))] };
  }
  if (t < T_.rayEnd) return { layers: [lay(PYL, lerp(ray0, maxScroll(PYL), ease(span(t, T_.ray + 0.8, T_.rayEnd - 0.3))))] };
  if (t < T_.back) return { layers: fade(lay(PYL, maxScroll(PYL)), lay(PY0, 0), span(t, T_.rayEnd, T_.back)) };
  const slide = (a, b, k) => { const e = ease(k); return [{ ...lay(a), dy: -e * SH }, { ...lay(b), dy: (1 - e) * SH }]; };
  if (t < T_.slide1) return { layers: [lay(PY0)], tap: tap(PY0.down, 0, T_.tapDown1, gz(YEAR - 1).pal.fg === INK) };
  if (t < T_.slide1 + 0.5) return { layers: slide(PY0, PY1, span(t, T_.slide1, T_.slide1 + 0.5)) };
  if (t < T_.slide2) return { layers: [lay(PY1)], tap: tap(PY1.down, 0, T_.tapDown2, gz(YEAR - 2).pal.fg === INK) };
  if (t < T_.slide2 + 0.5) return { layers: slide(PY1, PY2, span(t, T_.slide2, T_.slide2 + 0.5)) };
  if (t < T_.toRead) return { layers: [lay(PY2)] };
  const read0 = HOMES[4].tops[1], readEnd = Math.min(maxScroll(HOMES[4]), read0 + 330);
  if (t < T_.read) return { layers: fade(lay(PY2), lay(HOMES[4], read0), span(t, T_.toRead, T_.read)) };
  if (t < T_.readEnd) return { layers: [lay(HOMES[4], lerp(read0, readEnd, ease(span(t, T_.read + 0.9, T_.readEnd - 0.2))))] };
  const kEnd = Math.min(maxScroll(PK), 420);
  if (t < T_.toKind) return { layers: fade(lay(HOMES[4], readEnd), lay(PK, 0), span(t, T_.readEnd, T_.toKind)) };
  if (t < T_.kindEnd) return { layers: [lay(PK, lerp(0, kEnd, ease(span(t, T_.toKind + 1.0, T_.kindEnd - 0.2))))] };
  const fN = FINDS.length - 1, fAt = (tt) => FINDS[tt < T_.findType ? 0 : Math.min(fN, 1 + Math.floor((tt - T_.findType) / 0.42))];
  if (t < T_.toFind) return { layers: fade(lay(PK, kEnd), lay(FINDS[0]), span(t, T_.kindEnd, T_.toFind)) };
  if (t < T_.findEnd) return { layers: [lay(fAt(t))] };
  if (t < T_.toCard) return { layers: [lay(FINDS[fN])], card: ease(span(t, T_.findEnd, T_.toCard)) };
  if (t < T_.cardEnd) return { layers: [lay(FINDS[fN])], card: 1 };
  if (t < T_.toEnd) return { layers: [lay(FINDS[fN])], card: 1, end: ease(span(t, T_.cardEnd, T_.toEnd)) };
  return { end: 1 };
}

// ---------- drawing a frame
const frame = createCanvas(VW, VH), fx = frame.getContext('2d');
const rr = (x, y, w, h, r) => { fx.beginPath(); fx.moveTo(x + r, y); fx.arcTo(x + w, y, x + w, y + h, r); fx.arcTo(x + w, y + h, x, y + h, r); fx.arcTo(x, y + h, x, y, r); fx.arcTo(x, y, x + w, y, r); fx.closePath(); };
function drawFrame(t) {
  const st = screenAt(t);
  fx.globalAlpha = 1; fx.fillStyle = INK; fx.fillRect(0, 0, VW, VH);
  if (st.layers) {
    fx.save(); rr(PX, PY, SW, SH, RAD); fx.clip();
    for (const l of st.layers) {
      fx.globalAlpha = l.alpha ?? 1;
      const sy = Math.round((l.sy || 0) * SC), dy = Math.round(l.dy || 0), hh = Math.min(SH, l.cv.height - sy);
      fx.drawImage(l.cv, 0, sy, SW, hh, PX, PY + dy, SW, hh);
    }
    fx.globalAlpha = 1;
    if (st.card != null) {      // the share picture, as the phone shows it over the page
      fx.globalAlpha = 0.72 * st.card; fx.fillStyle = INK; fx.fillRect(PX, PY, SW, SH); fx.globalAlpha = st.card;
      const k = 0.86 + 0.0 * st.card, w = CARD.width * k, h = CARD.height * k, x = PX + (SW - w) / 2, y = PY + (SH - h) / 2 + (1 - st.card) * 60;
      fx.save(); rr(x, y, w, h, 26); fx.clip(); fx.drawImage(CARD, x, y, w, h); fx.restore(); fx.globalAlpha = 1;
    }
    if (st.tap) { const { x, y, k, dark } = st.tap, cx = PX + x * SC, cy = PY + y * SC, e = 1 - Math.pow(1 - k, 2); fx.globalAlpha = 0.34 * (1 - k); fx.fillStyle = dark ? INK : BONE; fx.beginPath(); fx.arc(cx, cy, 30 + 44 * e, 0, Math.PI * 2); fx.fill(); fx.globalAlpha = 0.5 * (1 - k); fx.beginPath(); fx.arc(cx, cy, 22, 0, Math.PI * 2); fx.fill(); fx.globalAlpha = 1; }
    fx.restore();
    fx.save(); rr(PX + 1, PY + 1, SW - 2, SH - 2, RAD - 1); fx.strokeStyle = 'rgba(242,238,228,0.16)'; fx.lineWidth = 2; fx.stroke(); fx.restore();
    // caption
    for (const [a, b, text] of CAPTIONS) {
      if (t < a || t > b) continue;
      const al = Math.min(1, (t - a) / 0.25, (b - t) / 0.25); fx.globalAlpha = Math.max(0, al);
      fx.fillStyle = BONE; fx.textAlign = 'center'; fx.textBaseline = 'middle';
      let size = 52; fx.font = css(`${size}px PreBlack`); while (fx.measureText(text).width > VW - 120 && size > 30) { size -= 2; fx.font = css(`${size}px PreBlack`); }
      fx.fillText(text, VW / 2, PY + SH + (VH - PY - SH) / 2 + 2 + (1 - al) * 10); fx.globalAlpha = 1; fx.textAlign = 'left'; fx.textBaseline = 'alphabetic';
    }
  }
  if (st.end) { fx.globalAlpha = st.end; fx.drawImage(END, 0, 0); fx.globalAlpha = 1; }
}

if (STILL != null) {      // one frame, or several: --still 1.5,7,13
  for (const s of String(STILL).split(',')) { drawFrame(+s); const f = OUT.replace(/\.mp4$/, '') + `-${s}.png`; fs.writeFileSync(f, frame.toBuffer('image/png')); console.log(f); }
  process.exit(0);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${VW}x${VH}`, '-r', String(FPS), '-i', '-',
  '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000', '-shortest',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const total = Math.round(T_.end * FPS);
for (let f = 0; f < total; f++) {
  drawFrame(f / FPS);
  if (!ff.stdin.write(frame.data())) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`frame ${f} of ${total}`);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
console.log(`${OUT}: ${T_.end} s, ${total} frames`);
