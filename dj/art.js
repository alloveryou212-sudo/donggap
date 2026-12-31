// 「등짝」: everything that is drawn. One hand in a red rubber glove, its print, the sample cart capture,
// the cracks, and the picture that is sent. Plain canvas 2D, so the same code draws in the page and in Node.
// All drawings are our own: no photo, no logo, no known character.
(function (root) {
  const INK = '#141312', PAPER = '#f4f1ea', RED = '#e2383d', RED_D = '#b3262c', RED_L = '#ff9a93';
  const TAU = Math.PI * 2;

  // a small seeded random, so a strike can be replayed exactly (tests) and cracks stay put on redraw
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -TAU / 4, 0);
    ctx.lineTo(x + w, y + h - r); ctx.arc(x + w - r, y + h - r, r, 0, TAU / 4);
    ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + h - r, r, TAU / 4, TAU / 2);
    ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, TAU / 2, TAU * 3 / 4); ctx.closePath();
  }
  // a finger: a capsule that starts at (x, y), points along `deg` (0 = up) and runs `len` long
  function finger(ctx, x, y, w, len, deg, fill) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(deg * Math.PI / 180);
    ctx.beginPath(); rrect(ctx, -w / 2, -len, w, len + w * 0.6, w / 2); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  }
  function gloss(ctx, x, y, w, len, deg, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(deg * Math.PI / 180); ctx.globalAlpha *= a;
    ctx.beginPath(); rrect(ctx, -w * 0.3, -len * 0.86, w * 0.17, len * 0.62, w * 0.09); ctx.fillStyle = RED_L; ctx.fill(); ctx.restore();
  }

  // The glove, drawn around the middle of the palm. Fingers point up. About 190 wide and 430 tall at scale 1.
  // pose: 'open' (a flat hand), 'point' (one finger out), 'cup' (fingers a little bent: asking for one too)
  // o.mono: one flat colour (a silhouette for the impact frames)
  function glove(ctx, pose, o = {}) {
    const c = o.mono || RED, d = o.mono || RED_D, mono = !!o.mono;
    ctx.save();
    if (o.left) ctx.scale(-1, 1);
    // the sleeve of the glove and its rolled rim
    ctx.beginPath(); ctx.moveTo(-58, 86); ctx.lineTo(58, 86); ctx.lineTo(80, 300); ctx.lineTo(-80, 300); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); rrect(ctx, -90, 286, 180, 34, 17); ctx.fillStyle = d; ctx.fill();
    if (!mono) {
      ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = RED_D; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 26, 262); ctx.lineTo(i * 27, 282); ctx.stroke(); }
      ctx.restore();
    }
    // the palm
    ctx.beginPath(); rrect(ctx, -77, -58, 154, 168, 56); ctx.fillStyle = c; ctx.fill();
    const F = pose === 'point'
      ? [[-53, -40, 38, 150, -4], [-17, -40, 39, 38, -1], [20, -38, 38, 34, 3], [54, -30, 35, 28, 8]]
      : pose === 'cup'
        ? [[-54, -38, 37, 92, -9], [-18, -44, 38, 106, -3], [19, -42, 37, 98, 4], [54, -32, 34, 78, 12]]
        : [[-54, -38, 37, 118, -8], [-18, -44, 38, 140, -2.5], [19, -42, 37, 128, 3.5], [54, -32, 34, 98, 10.5]];
    for (const f of F) finger(ctx, f[0], f[1], f[2], f[3], f[4], c);
    // the thumb
    if (pose === 'point') finger(ctx, -40, 40, 44, 88, -96, c); else finger(ctx, -64, 50, 44, 100, -60, c);
    if (!mono) {
      // where the fingers meet
      ctx.strokeStyle = RED_D; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.globalAlpha = 0.55;
      for (const x of [-36, 1, 37]) { ctx.beginPath(); ctx.moveTo(x, -34); ctx.lineTo(x * 1.04, pose === 'point' && x > -30 ? -52 : -74); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (const f of F) if (f[3] > 60) gloss(ctx, f[0], f[1], f[2], f[3], f[4], 0.7);
      ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = RED_L; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-6, 30, 52, Math.PI * 1.02, Math.PI * 1.36); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  // the mark the glove leaves: a wet red print, a little patchy. Returned as its own small canvas.
  function makePrint(makeCanvas, seed = 7) {
    const cv = makeCanvas(260, 330), ctx = cv.getContext('2d'), r = rng(seed);
    ctx.translate(130, 205);
    ctx.fillStyle = RED;
    // the heel of the palm, then the pads: each a little apart, as a real print is
    ctx.beginPath(); ctx.ellipse(2, 34, 62, 58, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4, -22, 66, 30, 0, 0, TAU); ctx.fill();
    for (const f of [[-54, -62, 31, 96, -8], [-18, -68, 32, 116, -2.5], [19, -66, 31, 104, 3.5], [54, -56, 28, 76, 10.5]]) finger(ctx, f[0], f[1], f[2], f[3], f[4], RED);
    finger(ctx, -72, 44, 36, 70, -58, RED);
    // patchy: the print did not take everywhere
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 520; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 160; ctx.globalAlpha = 0.25 + r() * 0.6; ctx.beginPath(); ctx.arc(Math.cos(a) * d * 0.7, Math.sin(a) * d - 20, 0.6 + r() * 2.4, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 0.5; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const y of [10, 34, 52]) { ctx.beginPath(); ctx.moveTo(-44, y + 6); ctx.quadraticCurveTo(0, y - 12, 46, y + 2); ctx.stroke(); }
    return cv;
  }

  // ───── the sample capture: a cart page of a shop that does not exist ─────
  const won = (n) => n.toLocaleString('ko-KR') + '원';
  // small line drawings of the things, one per kind. Drawn in a 120 box around its middle.
  const ICON = {
    airfryer(c) { c.beginPath(); rrect(c, -34, -44, 68, 84, 22); c.stroke(); c.beginPath(); rrect(c, -24, -4, 48, 30, 6); c.stroke(); c.beginPath(); c.moveTo(-10, 12); c.lineTo(10, 12); c.stroke(); c.beginPath(); c.arc(0, -24, 7, 0, TAU); c.stroke(); },
    coffee(c) { c.beginPath(); rrect(c, -34, -44, 44, 84, 8); c.stroke(); c.beginPath(); c.moveTo(10, -30); c.lineTo(34, -30); c.lineTo(34, -12); c.lineTo(10, -12); c.stroke(); c.beginPath(); rrect(c, 12, 14, 20, 20, 4); c.stroke(); c.beginPath(); c.moveTo(8, 40); c.lineTo(38, 40); c.stroke(); c.beginPath(); c.moveTo(22, -12); c.lineTo(22, 6); c.stroke(); },
    robot(c) { c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, -8, 12, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(-18, 24); c.lineTo(18, 24); c.stroke(); },
    treadmill(c) { c.beginPath(); c.moveTo(-44, 30); c.lineTo(36, 30); c.lineTo(40, 20); c.lineTo(-40, 20); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(24, 20); c.lineTo(34, -40); c.lineTo(12, -40); c.stroke(); c.beginPath(); c.arc(-34, 36, 5, 0, TAU); c.stroke(); c.beginPath(); c.arc(30, 36, 5, 0, TAU); c.stroke(); },
    game(c) { c.beginPath(); rrect(c, -44, -22, 88, 44, 20); c.stroke(); c.beginPath(); c.moveTo(-28, 0); c.lineTo(-12, 0); c.moveTo(-20, -8); c.lineTo(-20, 8); c.stroke(); c.beginPath(); c.arc(16, 4, 4, 0, TAU); c.stroke(); c.beginPath(); c.arc(28, -6, 4, 0, TAU); c.stroke(); },
    camp(c) { c.beginPath(); c.moveTo(0, -40); c.lineTo(44, 34); c.lineTo(-44, 34); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 34); c.moveTo(0, 0); c.lineTo(14, 34); c.stroke(); },
    massage(c) { c.beginPath(); c.arc(-4, -20, 22, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(4, 0); c.lineTo(18, 42); c.lineTo(2, 46); c.lineTo(-10, 2); c.stroke(); c.beginPath(); c.arc(-26, -30, 6, 0, TAU); c.stroke(); },
    coat(c) { c.beginPath(); c.moveTo(-14, -42); c.lineTo(14, -42); c.lineTo(40, -26); c.lineTo(34, 10); c.lineTo(24, 6); c.lineTo(24, 42); c.lineTo(-24, 42); c.lineTo(-24, 6); c.lineTo(-34, 10); c.lineTo(-40, -26); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 42); c.stroke(); },
    shoes(c) { c.beginPath(); c.moveTo(-44, 20); c.lineTo(-40, -14); c.lineTo(-18, -14); c.quadraticCurveTo(-4, 4, 30, 6); c.quadraticCurveTo(46, 10, 44, 20); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-44, 28); c.lineTo(44, 28); c.stroke(); },
    tumbler(c) { c.beginPath(); c.moveTo(-22, -34); c.lineTo(22, -34); c.lineTo(16, 44); c.lineTo(-16, 44); c.closePath(); c.stroke(); c.beginPath(); rrect(c, -26, -46, 52, 12, 5); c.stroke(); },
    care(c) { c.beginPath(); rrect(c, -36, -28, 72, 60, 10); c.stroke(); c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 16); c.moveTo(-14, 2); c.lineTo(14, 2); c.stroke(); c.beginPath(); rrect(c, -14, -42, 28, 14, 4); c.stroke(); },
    etc(c) { c.beginPath(); rrect(c, -36, -30, 72, 64, 8); c.stroke(); c.beginPath(); c.moveTo(-36, -8); c.lineTo(36, -8); c.moveTo(0, -30); c.lineTo(0, -8); c.stroke(); },
  };
  // w x h in CSS px, drawn at `dpr`. F = { sans, serif } font family names.
  function drawCart(ctx, w, h, it, F) {
    const s = w / 300; ctx.save(); ctx.scale(s, s); const H = h / s;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 300, H);
    ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
    ctx.font = `700 11px ${F.sans}`; ctx.textAlign = 'left'; ctx.fillText(it.clock || '01:07', 16, 22);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); rrect(ctx, 262, 12, 22, 11, 3); ctx.stroke(); ctx.fillRect(264, 14, 9, 7);
    ctx.font = `700 19px ${F.sans}`; ctx.fillText('장바구니', 16, 58); ctx.fillStyle = '#8b8780'; ctx.font = `500 13px ${F.sans}`; ctx.fillText('1', 92, 57);
    ctx.fillStyle = '#eceae5'; ctx.fillRect(16, 72, 268, 1);
    // the thing
    ctx.fillStyle = '#f1efea'; ctx.beginPath(); rrect(ctx, 16, 88, 108, 108, 10); ctx.fill();
    ctx.save(); ctx.translate(70, 142); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; (ICON[it.icon] || ICON.etc)(ctx); ctx.restore();
    ctx.fillStyle = INK; ctx.font = `700 14.5px ${F.sans}`;
    const lines = wrap(ctx, it.title, 148); lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 138, 106 + i * 20));
    ctx.fillStyle = '#8b8780'; ctx.font = `500 11.5px ${F.sans}`; ctx.fillText(it.opt || '옵션 기본', 138, 106 + Math.min(2, lines.length) * 20);
    if (it.was) { ctx.font = `500 12px ${F.sans}`; const t = won(it.was); ctx.fillText(t, 138, 170); const tw = ctx.measureText(t).width; ctx.fillRect(138, 165.5, tw, 1); }
    ctx.fillStyle = INK; ctx.font = `900 19px ${F.sans}`; ctx.fillText(won(it.price), 138, 193);
    // the nudge every such page has
    ctx.fillStyle = '#f1efea'; ctx.beginPath(); rrect(ctx, 16, 212, 268, 38, 8); ctx.fill();
    ctx.fillStyle = INK; ctx.font = `700 12.5px ${F.sans}`; ctx.fillText(it.nudge || '오늘 자정까지만 이 가격', 30, 236);
    ctx.textAlign = 'right'; ctx.font = `700 12.5px ${F.sans}`; ctx.fillText(it.left || '22:53 남음', 270, 236); ctx.textAlign = 'left';
    ctx.fillStyle = '#eceae5'; ctx.fillRect(16, 268, 268, 1);
    ctx.fillStyle = '#8b8780'; ctx.font = `500 12.5px ${F.sans}`; ctx.fillText('배송비', 16, 294); ctx.fillText('결제할 금액', 16, 318);
    ctx.textAlign = 'right'; ctx.fillText('무료', 284, 294); ctx.fillStyle = INK; ctx.font = `900 15px ${F.sans}`; ctx.fillText(won(it.price), 284, 318); ctx.textAlign = 'left';
    const by = Math.max(340, H - 62);
    ctx.fillStyle = INK; ctx.beginPath(); rrect(ctx, 16, by, 268, 46, 23); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `700 15px ${F.sans}`; ctx.textAlign = 'center'; ctx.fillText('결제하기', 150, by + 29);
    ctx.textAlign = 'right'; ctx.fillStyle = '#b9b5ad'; ctx.font = `500 10px ${F.sans}`; ctx.fillText('보기로 그린 화면', 284, 57); ctx.textAlign = 'left';
    ctx.restore();
  }
  function wrap(ctx, text, max) {
    const out = []; let line = '';
    for (const word of String(text).split(' ')) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > max && line) { out.push(line); line = word; } else line = t; }
    if (line) out.push(line); return out;
  }
  // text that may break anywhere between letters (Korean), kept under `max` wide
  function wrapAny(ctx, text, max) {
    const out = []; let line = '';
    for (const part of String(text).split(/(\s+)/)) {
      if (!part) continue;
      if (ctx.measureText(line + part).width <= max) { line += part; continue; }
      if (line.trim()) out.push(line.trim()); line = part.trim();
      while (ctx.measureText(line).width > max) { let k = line.length - 1; while (k > 1 && ctx.measureText(line.slice(0, k)).width > max) k--; out.push(line.slice(0, k)); line = line.slice(k); }
    }
    if (line.trim()) out.push(line.trim()); return out;
  }

  // ───── the cracks ─────
  // A strike at (ix, iy) inside the w x h card breaks it into shards: rays from the point, cut once by a ring.
  function makeCracks(w, h, ix, iy, seed, n = 9) {
    const r = rng(seed), per = 2 * (w + h);
    const onEdge = (t) => { t = ((t % per) + per) % per; if (t < w) return [t, 0]; t -= w; if (t < h) return [w, t]; t -= h; if (t < w) return [w - t, h]; t -= w; return [0, h - t]; };
    const edgeParam = (x, y) => (y <= 0.01 ? x : x >= w - 0.01 ? w + y : y >= h - 0.01 ? w + h + (w - x) : 2 * w + h + (h - y));
    // where a ray from the point at angle a leaves the card
    const exit = (a) => { const dx = Math.cos(a), dy = Math.sin(a); let t = Infinity; if (dx > 0) t = Math.min(t, (w - ix) / dx); if (dx < 0) t = Math.min(t, -ix / dx); if (dy > 0) t = Math.min(t, (h - iy) / dy); if (dy < 0) t = Math.min(t, -iy / dy); return [ix + dx * t, iy + dy * t, t]; };
    const a0 = r() * TAU, rays = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + (r() - 0.5) * 0.62) * TAU / n, e = exit(a), ring = Math.min(e[2] * 0.82, Math.min(w, h) * (0.2 + r() * 0.16));
      const mid = ring + (e[2] - ring) * (0.4 + r() * 0.25), bend = (r() - 0.5) * 0.16;
      rays.push({ a, e: [e[0], e[1]], p: [ix + Math.cos(a) * ring, iy + Math.sin(a) * ring], m: [ix + Math.cos(a + bend) * mid, iy + Math.sin(a + bend) * mid], t: edgeParam(e[0], e[1]) });
    }
    rays.sort((x, y) => x.a - y.a);
    const corners = [[w, 0, w], [w, h, w + h], [0, h, 2 * w + h], [0, 0, per]];
    const shards = [];
    for (let i = 0; i < n; i++) {
      const A = rays[i], B = rays[(i + 1) % n];
      shards.push({ pts: [[ix, iy], A.p, B.p], inner: true });
      const pts = [A.p, A.m, A.e]; let t0 = A.t, t1 = B.t; if (t1 < t0) t1 += per;
      for (const c of corners) for (const k of [0, per]) { const tc = c[2] + k; if (tc > t0 + 0.01 && tc < t1 - 0.01) pts.push([c[0], c[1], tc]); }
      pts.sort((p, q) => (p[2] === undefined || q[2] === undefined ? 0 : p[2] - q[2]));
      pts.push(B.e, B.m, B.p);
      shards.push({ pts, inner: false });
    }
    for (const s of shards) {
      let cx = 0, cy = 0; for (const p of s.pts) { cx += p[0]; cy += p[1]; } cx /= s.pts.length; cy /= s.pts.length;
      const dx = cx - ix, dy = cy - iy, d = Math.hypot(dx, dy) || 1;
      s.c = [cx, cy]; s.dir = [dx / d, dy / d]; s.push = (s.inner ? 1.6 + r() * 2 : 4.5 + r() * 6.5); s.rot = (r() - 0.5) * (s.inner ? 0.05 : 0.11); s.lag = r() * 0.25;
    }
    return { w, h, ix, iy, rays, shards };
  }
  // draws the card `img` (w x h) broken by `cr`, each shard pushed out by k (0 = whole, 1 = settled; may overshoot)
  function drawShards(ctx, img, cr, k, radius = 14, lines = true) {
    for (const s of cr.shards) {
      const kk = Math.max(0, k - s.lag * 0.2) , dx = s.dir[0] * s.push * kk, dy = s.dir[1] * s.push * kk;
      ctx.save(); ctx.translate(s.c[0] + dx, s.c[1] + dy); ctx.rotate(s.rot * kk); ctx.translate(-s.c[0], -s.c[1]);
      ctx.beginPath(); rrect(ctx, 0, 0, cr.w, cr.h, radius); ctx.clip();
      ctx.beginPath(); s.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
      ctx.drawImage(img, 0, 0, cr.w, cr.h);
      if (lines && k > 0) { ctx.beginPath(); s.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(20,19,18,.34)'; ctx.stroke(); }
      ctx.restore();
    }
  }
  // cracks across a whole pane of glass (the screen itself): only the lines
  function drawGlassCracks(ctx, cr, k) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const line = (pts, wdt, col) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.lineWidth = wdt; ctx.strokeStyle = col; ctx.stroke(); };
    cr.rays.forEach((ry, i) => {
      const reach = Math.min(1, k * 1.25 - (i % 3) * 0.06); if (reach <= 0) return;
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const pts = [[cr.ix, cr.iy], ry.p, lerp(ry.p, ry.m, Math.min(1, reach * 2)), ...(reach > 0.5 ? [lerp(ry.m, ry.e, (reach - 0.5) * 2)] : [])];
      line(pts.map((p) => [p[0] + 1.2, p[1] + 1.2]), 2.4, 'rgba(255,255,255,.85)'); line(pts, 1.5, 'rgba(20,19,18,.62)');
      const nx = cr.rays[(i + 1) % cr.rays.length]; if (k > 0.3) { line([ry.p, nx.p].map((p) => [p[0] + 1, p[1] + 1]), 2, 'rgba(255,255,255,.8)'); line([ry.p, nx.p], 1.2, 'rgba(20,19,18,.5)'); }
      if (k > 0.6 && i % 2 === 0) line([ry.m, lerp(nx.m, ry.m, 0.35)], 1, 'rgba(20,19,18,.4)');
    });
    ctx.restore();
  }

  // ───── the picture that is sent: the struck capture and what mom said ─────
  // o = { card: canvas of the struck card (with bleed), cardW, cardH, bleed, word, line, kind, F, makeCanvas }
  function drawShare(ctx, W, H, o) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const F = o.F, m = 72;
    ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = `700 40px ${F.serif}`; ctx.fillText('등짝', m, 104);
    ctx.font = `500 26px ${F.sans}`; ctx.fillStyle = '#8b8780'; ctx.textAlign = 'right'; ctx.fillText(o.tag || '', W - m, 100); ctx.textAlign = 'left';
    // the card, turned a little, as it was left
    const ch = 700, cw = ch * o.cardW / o.cardH, sc = ch / o.cardH, b = o.bleed * sc;
    ctx.save(); ctx.translate(W / 2 + 10, 170 + ch / 2); ctx.rotate(o.tilt || -0.045);
    ctx.shadowColor = 'rgba(20,19,18,.18)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 22;
    ctx.drawImage(o.card, -cw / 2 - b, -ch / 2 - b, cw + 2 * b, ch + 2 * b); ctx.restore();
    // the word of the hand, big, across the corner
    if (o.word) { ctx.save(); ctx.translate(W - m + 6, 250); ctx.rotate(-0.1); ctx.textAlign = 'right'; ctx.fillStyle = o.wordColor || RED; ctx.font = `900 150px ${F.sans}`; ctx.fillText(o.word, 0, 0); ctx.restore(); }
    // what mom said
    ctx.fillStyle = INK; let size = 68; ctx.font = `900 ${size}px ${F.sans}`; let lines = wrapAny(ctx, o.line, W - 2 * m);
    while (lines.length > 3 && size > 44) { size -= 4; ctx.font = `900 ${size}px ${F.sans}`; lines = wrapAny(ctx, o.line, W - 2 * m); }
    const y0 = 990 + (3 - Math.min(3, lines.length)) * size * 0.3;
    lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, m, y0 + i * size * 1.22));
    ctx.fillStyle = '#8b8780'; ctx.font = `500 25px ${F.sans}`; ctx.fillText(o.foot || '엄마 말은 농담이에요 · 출처: GenRank.com', m, H - 62);
    ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = `700 25px ${F.sans}`; ctx.fillText(o.addr || '', W - m, H - 62);
  }


  // ───── the strike: what is on the stage at every moment ─────
  const clamp = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, t) => a + (b - a) * t;
  const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3), eIn = (t) => clamp(t) * clamp(t), eIO = (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  // The times of one strike, in ms from the answer. The rise and the hold are the same whatever comes:
  // until the hand moves again nobody can tell which of the four it will be.
  function plan(o) {
    const rise0 = 450, rise1 = 1900, wind = rise1 + 520 + (o.hold || 0) * 420;
    const p = { rise0, rise1, wind, outcome: o.outcome, variant: o.variant || 1 };
    if (o.outcome === 'slap') { p.strike = wind + 130; p.C = p.strike + 72; p.word = p.C + 95; p.over = p.C + 640; p.line = p.C + 1050; p.end = p.C + 2900; }
    else if (o.outcome === 'tok') { p.C = wind + 520; p.word = p.C + 40; p.over = p.C + 720; p.line = p.C + 820; p.end = p.C + 1200; }
    else if (o.outcome === 'pet') { p.C = wind + 480; p.word = p.C + 320; p.over = p.C + 1560; p.line = p.C + 1680; p.end = p.C + 2300; }
    else { p.C = wind + 520; p.word = p.C + 160; p.over = p.C + 1150; p.line = p.C + 1250; p.end = p.C + 1500; }
    return p;
  }
  function cardWhole(ctx, img, w, h, radius = 14, shadow = true) {
    ctx.save();
    if (shadow) { ctx.shadowColor = 'rgba(20,19,18,.17)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; ctx.beginPath(); rrect(ctx, 0, 0, w, h, radius); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent'; }
    ctx.beginPath(); rrect(ctx, 0, 0, w, h, radius); ctx.clip(); ctx.drawImage(img, 0, 0, w, h); ctx.restore();
  }
  function shadowOnly(ctx, w, h, radius = 14) { ctx.save(); ctx.shadowColor = 'rgba(20,19,18,.15)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; ctx.beginPath(); rrect(ctx, 6, 6, w - 12, h - 12, radius); ctx.fillStyle = PAPER; ctx.fill(); ctx.restore(); }
  function burst(ctx, x, y, n, r0, r1, col, seed) {
    const r = rng(seed); ctx.save(); ctx.fillStyle = col;
    for (let i = 0; i < n; i++) { const a = (i + r() * 0.6) * TAU / n, len = r1 * (0.55 + r() * 0.45), wd = 0.02 + r() * 0.03; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - wd) * r0, y + Math.sin(a - wd) * r0); ctx.lineTo(x + Math.cos(a) * (r0 + len), y + Math.sin(a) * (r0 + len)); ctx.lineTo(x + Math.cos(a + wd) * r0, y + Math.sin(a + wd) * r0); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // where the hand is at time t. x, y: the middle of the palm; s: size (bigger = lifted towards us); r: turn
  function handAt(t, P) {
    const p = P.plan, c = P.card, g = P.g, cx = c.x + c.w / 2, cy = c.y + c.h / 2, W = P.W, H = P.H, v = p.variant;
    const side = v === 2, glass = v === 3;
    const from = side ? { x: W + 170 * g, y: cy + 150, s: 1.0 * g, r: -0.5 } : { x: cx + 96, y: H + 300 * g, s: 0.96 * g, r: 0.24 };
    const apex = side ? { x: c.x + c.w + 46 * g, y: cy - 26, s: 1.26 * g, r: -0.92 } : glass ? { x: W / 2 + 34, y: H * 0.36, s: 1.5 * g, r: -0.1 } : { x: cx + 40, y: c.y + c.h * 0.2, s: 1.3 * g, r: -0.1 };
    const hit = side ? { x: cx + 12, y: cy + 4, s: 0.95 * g, r: -1.42 } : glass ? { x: W / 2 + 4, y: H * 0.47, s: 1.2 * g, r: -0.13 } : { x: cx + 8, y: cy + 12, s: 0.93 * g, r: -0.12 };
    const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: lerp(a.s, b.s, k), r: lerp(a.r, b.r, k) });
    let h, pose = 'open', a = 1, sq = 0;
    if (t < p.rise0) return null;
    if (t < p.rise1) h = mix(from, apex, eOut(seg(t, p.rise0, p.rise1)));
    else if (t < p.wind) { h = { ...apex }; const j = (t - p.rise1) / 1000; h.x += Math.sin(j * 61) * 1.1; h.y += Math.cos(j * 47) * 1.3 - Math.min(6, j * 9); h.r += Math.sin(j * 33) * 0.006; }
    else if (p.outcome === 'slap') {
      const back = side ? { x: apex.x + 30 * g, y: apex.y - 8, s: 1.34 * g, r: -0.52 } : { x: apex.x + 6, y: apex.y - 20, s: apex.s * 1.1, r: apex.r - 0.07 };
      if (t < p.strike) h = mix({ ...apex, y: apex.y - 6 }, back, eOut(seg(t, p.wind, p.strike)));
      else if (t < p.C) h = mix(back, hit, eIn(seg(t, p.strike, p.C)));
      else if (t < p.C + 95) { h = { ...hit }; sq = 1; }
      else { const k = eIn(seg(t, p.C + 95, p.C + 520)); const out = side ? { x: -230 * g, y: cy - 150, s: 1.2 * g, r: -2.2 } : { x: hit.x + 170, y: H + 320 * g, s: 1.18 * g, r: 0.36 }; h = mix(hit, out, k); if (k >= 1) return null; }
    } else if (p.outcome === 'tok') {
      pose = 'point';
      // the tip of the finger lands a little above the middle of the card
      const tx = cx - 6, ty = c.y + c.h * 0.34, s = 1.0 * g, r = 0.1, ox = -56, oy = -190;
      const at = (d) => ({ x: tx - (ox * Math.cos(r) - (oy + d) * Math.sin(r)) * s, y: ty - (ox * Math.sin(r) + (oy + d) * Math.cos(r)) * s, s, r });
      const hover = at(-26), touch = at(0);
      if (t < p.C - 70) h = mix({ ...apex, y: apex.y - 6 }, hover, eIO(seg(t, p.wind, p.C - 150)));
      else if (t < p.C) h = mix(hover, touch, eIn(seg(t, p.C - 70, p.C)));
      else if (t < p.C + 110) h = mix(touch, hover, eOut(seg(t, p.C, p.C + 110)));
      else { const k = eIn(seg(t, p.C + 260, p.C + 700)); h = mix(hover, { x: hover.x + 120, y: H + 320 * g, s, r: 0.3 }, k); if (k >= 1) return null; }
    } else if (p.outcome === 'pet') {
      const rest = { x: cx + 30, y: cy + 46, s: 1.0 * g, r: 0.1 };
      if (t < p.C) h = mix({ ...apex, y: apex.y - 6 }, rest, eIO(seg(t, p.wind, p.C)));
      else if (t < p.C + 1400) { const j = (t - p.C) / 1400, sw = Math.sin(j * TAU * 2); h = { x: rest.x - 6 + sw * 30 * g, y: rest.y - j * 40, s: rest.s, r: rest.r + sw * 0.07 }; }
      else { const k = eIn(seg(t, p.C + 1400, p.C + 1900)); h = mix({ x: rest.x - 6, y: rest.y - 40, s: rest.s, r: rest.r }, { x: rest.x + 130, y: H + 320 * g, s: rest.s, r: 0.3 }, k); if (k >= 1) return null; }
    } else {
      // "one for mom too": the hand comes to rest beside the card, palm open, and beckons
      const rest = { x: c.x + c.w * 0.8, y: c.y + c.h + 8, s: 0.9 * g, r: -0.42 };
      if (t < p.C) h = mix({ ...apex, y: apex.y - 6 }, rest, eIO(seg(t, p.wind, p.C)));
      else { h = { ...rest }; const j = t - p.C; pose = j < 1000 && Math.floor(j / 170) % 2 === 0 ? 'cup' : 'open'; if (pose === 'cup') h.y -= 5; }
    }
    return { ...h, pose, a, sq };
  }
  // P = { W, H, card:{x,y,w,h}, img, print, cracks, glass, g, plan, seed, still }. Draws one moment and says how the page should shake.
  function strikeFrame(ctx, t, P) {
    const p = P.plan, c = P.card, cx = c.x + c.w / 2, cy = c.y + c.h / 2, g = P.g, out = { x: 0, y: 0, r: 0, flash: 0 };
    const slap = p.outcome === 'slap', side = p.variant === 2, glass = p.variant === 3;
    const h = handAt(t, P), hitH = slap ? handAt(p.C + 1, P) : null;
    const ip = glass && slap ? { x: hitH.x, y: hitH.y } : { x: cx + 8, y: cy - 10 };
    const tc = t - p.C;
    // the room goes quiet
    const hush = slap || t < p.wind ? eIO(seg(t, 200, 900)) * (slap ? 1 - seg(t, p.C + 300, p.C + 900) : 1 - seg(t, p.wind, p.C)) : 0;
    if (hush > 0) { ctx.fillStyle = `rgba(20,19,18,${0.07 * hush})`; ctx.fillRect(0, 0, P.W, P.H); }
    // the two frames of the blow itself
    const fA = slap && tc >= 0 && tc < 45 && !P.still, fB = slap && tc >= 45 && tc < 95 && !P.still;
    if (fA) { ctx.fillStyle = RED; ctx.fillRect(0, 0, P.W, P.H); out.flash = 1; }
    if (fB) { ctx.fillStyle = INK; ctx.fillRect(0, 0, P.W, P.H); out.flash = 2; }
    // the card
    if (t < p.over) {
      ctx.save();
      const shrink = eIO(seg(t, 250, 720)), jit = t > p.rise1 && tc < 0 ? Math.sin(t * 0.09) * 0.5 : 0;
      let sc = 1 - 0.055 * shrink, rot = -0.016 * shrink, dx = jit, dy = 0;
      if (p.outcome === 'tok' && tc >= 0) { const e = Math.exp(-tc / 170); dy = 5 * e; rot += Math.sin(tc / 46) * 0.03 * e; sc = lerp(sc, 1, eOut(seg(tc, 0, 500))); }
      if (p.outcome === 'pet' && tc >= 0) { const k = eOut(seg(tc, 0, 500)); sc = lerp(sc, 1.02, k); rot = lerp(rot, 0, k) + Math.sin(tc / 1400 * TAU * 2) * 0.012 * (1 - seg(tc, 1300, 1500)); }
      if (p.outcome === 'mine' && tc >= -300) { const k = eOut(seg(tc, -300, 300)); sc = lerp(sc, 1, k); rot = lerp(rot, 0, k); }
      if (slap && tc >= 0) {
        const tau = tc / 1000, kick = 1 - Math.exp(-tau * 9);
        if (side) { dx = -20 * kick; rot = -0.02 - 0.085 * kick; }
        if (fA) { ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc * 0.97, sc * 0.97); ctx.translate(-c.w / 2, -c.h / 2); ctx.beginPath(); rrect(ctx, 0, 0, c.w, c.h, 14); ctx.fillStyle = INK; ctx.fill(); }
        else if (glass) { ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-c.w / 2, -c.h / 2); cardWhole(ctx, P.img, c.w, c.h, 14, !fB); }
        else {
          const k = fB ? 0.25 : 1 - Math.exp(-tau * 10) * Math.cos(tau * 26) * 1.0;      // springs out, a little too far, and settles
          sc = lerp(sc, 1, eOut(seg(tc, 95, 500)));
          ctx.translate(cx + dx, cy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-c.w / 2, -c.h / 2);
          if (!fB) shadowOnly(ctx, c.w, c.h);
          drawShards(ctx, P.hit, P.cracks, k);
        }
      } else { ctx.translate(cx + dx, cy + dy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-c.w / 2, -c.h / 2); cardWhole(ctx, P.img, c.w, c.h, 14, true);
        if (p.outcome === 'pet' && tc >= 0) { ctx.beginPath(); rrect(ctx, -3, -3, c.w + 6, c.h + 6, 17); ctx.lineWidth = 2.4; ctx.strokeStyle = `rgba(226,56,61,${0.55 * eOut(seg(tc, 200, 1100))})`; ctx.stroke(); } }
      ctx.restore();
    }
    // the screen itself breaks (the third way): the print stays on the glass, the cracks run to the edges
    if (glass && slap && tc >= 0 && !fA) {
      const tau = tc / 1000;
      if (tc >= 95) { ctx.save(); ctx.translate(hitH.x, hitH.y); ctx.rotate(hitH.r); ctx.scale(hitH.s, hitH.s); ctx.globalAlpha = 0.8; ctx.drawImage(P.print, -130, -205); ctx.restore(); }
      drawGlassCracks(ctx, P.glass, Math.min(1, tau * 7));
    }
    // the shadow of the hand on the card, before it lands
    if (h && tc < 0 && !fA) {
      const lift = clamp((h.s / g - 0.93) / 0.45), k = eOut(seg(t, p.rise0, p.rise1));
      ctx.save(); ctx.beginPath(); rrect(ctx, c.x, c.y, c.w, c.h, 14); ctx.clip();
      const sx = lerp(h.x, cx, 0.5) - 18 * lift, sy = lerp(h.y, cy, 0.45) + 54 * lift, rr = c.w * (0.36 + 0.2 * lift);
      const gr = ctx.createRadialGradient(sx, sy, rr * 0.2, sx, sy, rr); gr.addColorStop(0, `rgba(20,19,18,${0.2 * k * (1 - lift * 0.35)})`); gr.addColorStop(1, 'rgba(20,19,18,0)');
      ctx.fillStyle = gr; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.restore();
    }
    // the lines of the blow
    if (slap && tc >= 0 && tc < 230) burst(ctx, ip.x, ip.y, 13, (fA || fB ? 96 : 104 + tc * 0.2) * g, (fA ? 150 : fB ? 220 : 230) * g, fA || fB ? PAPER : `rgba(20,19,18,${0.9 * (1 - seg(tc, 95, 230))})`, P.seed + 5);
    if (p.outcome === 'tok' && tc >= 0 && tc < 420) { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; for (const d of [0, 110]) { const k = seg(tc, d, d + 310); if (k > 0 && k < 1) { ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(cx - 6, c.y + c.h * 0.34, (10 + 62 * eOut(k)) * g, 0, TAU); ctx.stroke(); } } ctx.restore(); }
    if (p.outcome === 'pet' && tc >= 250) { ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.lineCap = 'round'; [[c.x + c.w + 2, c.y + 18, 9, 250], [c.x + c.w + 20, c.y + 52, 6, 620], [c.x - 10, c.y + 34, 7, 980]].forEach(([x, y, r, d]) => { const k = seg(tc, d, d + 260), f = 1 - seg(tc, d + 700, d + 1000); if (k <= 0 || f <= 0) return; ctx.globalAlpha = f; const q = r * eOut(k); ctx.beginPath(); ctx.moveTo(x - q, y); ctx.lineTo(x + q, y); ctx.moveTo(x, y - q); ctx.lineTo(x, y + q); ctx.stroke(); }); ctx.restore(); }
    // the hand, with its trail while it falls
    if (h) {
      const draw = (hh, alpha, mono) => { ctx.save(); ctx.globalAlpha = alpha; ctx.translate(hh.x, hh.y); ctx.rotate(hh.r); ctx.scale(hh.s * (hh.sq ? 1.07 : 1), hh.s * (hh.sq ? 0.93 : 1)); glove(ctx, hh.pose, mono ? { mono } : {}); ctx.restore(); };
      if (slap && t >= p.strike && tc < 0) for (const [back, al] of [[26, 0.14], [13, 0.3]]) { const g2 = handAt(Math.max(p.strike, t - back), P); if (g2) draw(g2, al); }
      draw(h, 1, fA ? PAPER : null);
    }
    // what flies off: drops of dishwater, and suds that drift up and pop
    if (slap && tc >= 95 && !P.still) {
      const r = rng(P.seed + 11), tau = (tc - 60) / 1000; ctx.save();
      for (let i = 0; i < 20; i++) {
        const a = r() * TAU, sp = (260 + r() * 620) * g, life = 0.45 + r() * 0.45, rad = (1.6 + r() * 2.6) * g; if (tau > life) continue;
        const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp - 120, x = ip.x + vx * tau, y = ip.y + vy * tau + 900 * tau * tau, ang = Math.atan2(vy + 1800 * tau, vx);
        ctx.globalAlpha = 1 - tau / life; ctx.beginPath(); ctx.ellipse(x, y, rad * 2.2, rad, ang, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.stroke();
      }
      for (let i = 0; i < 10; i++) {
        const x0 = ip.x + (r() - 0.5) * 150 * g, y0 = ip.y + (r() - 0.5) * 120 * g, rad = (4 + r() * 8) * g, life = 1.1 + r() * 1.6, up = 26 + r() * 46, wob = r() * TAU, burstOut = 60 + r() * 90, a = r() * TAU;
        if (tau > life) continue; const e = 1 - Math.exp(-tau * 6), x = x0 + Math.cos(a) * burstOut * e * g + Math.sin(tau * 3 + wob) * 7, y = y0 + Math.sin(a) * burstOut * e * g - up * tau, pop = seg(tau, life - 0.09, life);
        ctx.globalAlpha = (1 - pop) * Math.min(1, tau * 8); ctx.beginPath(); ctx.arc(x, y, rad * (1 + pop * 0.5), 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(20,19,18,.6)'; ctx.stroke();
        ctx.beginPath(); ctx.arc(x - rad * 0.3, y - rad * 0.3, rad * 0.45, Math.PI * 1.05, Math.PI * 1.5); ctx.strokeStyle = 'rgba(20,19,18,.45)'; ctx.stroke();
      }
      ctx.restore();
    }
    // how the page is thrown about
    if (slap && tc >= 95 && tc < 900 && !P.still) { const tau = (tc - 95) / 1000, A = 22 * Math.exp(-tau * 7.5); out.x = A * Math.sin(tau * TAU * 17 + 1) * (side ? 1.5 : 0.7); out.y = A * Math.cos(tau * TAU * 23) * (side ? 0.4 : 1); out.r = 0.011 * (A / 22) * Math.sin(tau * TAU * 13); }
    if (slap && (fA || fB) && !P.still) { out.x = side ? -9 : 0; out.y = side ? 0 : 7; }
    return out;
  }
  // the card as it is left when the hand has gone. Drawn with `b` px of room around it.
  function cardAfter(ctx, P, b) {
    const p = P.plan, c = P.card; ctx.save(); ctx.translate(b, b);
    if (p.outcome === 'slap' && p.variant !== 3) { shadowOnly(ctx, c.w, c.h); drawShards(ctx, P.hit, P.cracks, 1); }
    else { cardWhole(ctx, P.img, c.w, c.h, 14, true); if (p.outcome === 'pet') { ctx.beginPath(); rrect(ctx, -3, -3, c.w + 6, c.h + 6, 17); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(226,56,61,.55)'; ctx.stroke(); } }
    ctx.restore();
  }
  // the card with the print on it, at the pixel size of img
  function stampPrint(makeCanvas, img, P, hh) {
    const cv = makeCanvas(img.width, img.height), x = cv.getContext('2d'), k = img.width / P.card.w;
    x.drawImage(img, 0, 0); x.save(); x.scale(k, k); x.translate(hh.x - P.card.x, hh.y - P.card.y); x.rotate(hh.r); x.scale(hh.s, hh.s); x.globalAlpha = 0.9; x.globalCompositeOperation = 'multiply'; x.drawImage(P.print, -130, -205); x.restore();
    return cv;
  }

  const api = { INK, PAPER, RED, RED_D, RED_L, rng, rrect, glove, makePrint, drawCart, makeCracks, drawShards, drawGlassCracks, drawShare, wrapAny, won, plan, handAt, strikeFrame, cardAfter, cardWhole, stampPrint, ICON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DJART = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
