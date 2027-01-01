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
  function drawGlassCracks(ctx, cr, k, mono) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const line = (pts, wdt, col) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.lineWidth = wdt; ctx.strokeStyle = col; ctx.stroke(); };
    cr.rays.forEach((ry, i) => {
      const reach = Math.min(1, k * 1.25 - (i % 3) * 0.06); if (reach <= 0) return;
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const pts = [[cr.ix, cr.iy], ry.p, lerp(ry.p, ry.m, Math.min(1, reach * 2)), ...(reach > 0.5 ? [lerp(ry.m, ry.e, (reach - 0.5) * 2)] : [])];
      if (!mono) line(pts.map((p) => [p[0] + 1.2, p[1] + 1.2]), 2.4, 'rgba(255,255,255,.85)'); line(pts, 1.5, mono || 'rgba(20,19,18,.62)');
      const nx = cr.rays[(i + 1) % cr.rays.length]; if (k > 0.3 && !cr.open) { line([ry.p, nx.p].map((p) => [p[0] + 1, p[1] + 1]), 2, 'rgba(255,255,255,.8)'); line([ry.p, nx.p], 1.2, 'rgba(20,19,18,.5)'); }
      if (k > 0.6 && i % 2 === 0) line([ry.m, lerp(nx.m, ry.m, 0.35)], 1, mono || 'rgba(20,19,18,.4)');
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
    // who did it: the little mom by the card's lower right corner, as her hand was (drawn after the card, before the word)
    if (o.pose && ACT.body) { const k = 0.56; ctx.save(); ctx.translate(W - m - 64, 886); ctx.scale(k, k); ctx.translate(-128, -454); ACT.draw(ctx, o.pose, { lag: 0 }); ctx.restore(); }
    // the word of the hand, big, across the corner
    if (o.word) { ctx.save(); ctx.translate(W - m + 6, 250); ctx.rotate(-0.1); ctx.textAlign = 'right'; ctx.fillStyle = o.wordColor || RED; ctx.font = `900 150px ${F.sans}`; ctx.fillText(o.word, 0, 0); ctx.restore(); }
    // what mom said
    ctx.fillStyle = INK; let size = 68; ctx.font = `900 ${size}px ${F.sans}`; let lines = wrapAny(ctx, o.line, W - 2 * m);
    while (lines.length > 3 && size > 44) { size -= 4; ctx.font = `900 ${size}px ${F.sans}`; lines = wrapAny(ctx, o.line, W - 2 * m); }
    const said = (o.said || []).filter(Boolean), fitOne = (t, px, wt) => { let z = px; ctx.font = `${wt} ${z}px ${F.sans}`; while (ctx.measureText(t).width > W - 2 * m && z > 22) { z -= 1; ctx.font = `${wt} ${z}px ${F.sans}`; } return z; };
    if (said.length) {
      ctx.fillStyle = '#8b8780'; if (said.length > 1) { fitOne(`“${said[0]}”`, 27, 500); ctx.fillText(`“${said[0]}”`, m, 926); }
      ctx.fillStyle = '#55514b'; const last = `“${said[said.length - 1]}”`; fitOne(last, 40, 700); ctx.fillText(last, m, 978);
      ctx.fillStyle = INK; ctx.font = `900 ${size}px ${F.sans}`;
    }
    const y0 = (said.length ? 1058 : 990) + (3 - Math.min(3, lines.length)) * size * (said.length ? 0.16 : 0.3);
    lines.slice(0, said.length ? 3 : 4).forEach((l, i) => ctx.fillText(l, m, y0 + i * size * 1.22));
    ctx.fillStyle = '#8b8780'; ctx.font = `500 25px ${F.sans}`; ctx.fillText(o.foot || '엄마 말은 농담이에요 · 출처: GenRank.com', m, H - 62);
    ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = `700 25px ${F.sans}`; ctx.fillText(o.addr || '', W - m, H - 62);
  }


  // ───── who strikes ─────
  // The hand can be swapped for a character. An actor draws itself around the point that touches the card, in one of
  // four poses: ready (raised, waiting) · hit (the blow) · poke (one finger: 톡) · pat (쓰담). beckon asks for one too.
  // How it moves (crouch, stretch, squash, bounce) is not the actor's business: handAt gives sx and sy for that.
  // 꼬마 엄마, as a stand-in drawing until the real one arrives: two heads tall, a tight perm, and a rubber glove bigger
  // than her head. She is drawn in the glove's own space, hanging on to its cuff, so wherever the glove goes its weight
  // drags her along. o.lag: how hard the glove is pulling just now (-1 … 1).
  function kkoma(ctx, pose, o = {}) {
    const m = o.mono || null, col = (c) => m || c, lag = o.lag || 0, SKIN = '#f6d9c3', BLUSH = '#f0a093';
    const lean = pose === 'hit' ? -0.34 - lag * 0.2 : pose === 'ready' ? 0.06 - lag * 0.16 : pose === 'poke' ? 0.03 - lag * 0.1 : -0.03 - lag * 0.1;
    const long = pose === 'hit' ? 1.12 : 1 + Math.min(0.1, Math.abs(lag) * 0.1);
    ctx.save(); ctx.translate(10, 214); ctx.rotate(lean); ctx.scale(1 / Math.sqrt(long), long); ctx.translate(-10, -214); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = col(SKIN); ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(92, 366); ctx.lineTo(26, 232); ctx.stroke();      // the arm inside the glove
    ctx.translate(128, 454); ctx.scale(1.4, 1.4); ctx.translate(-92, -405);      // she stands beside the cuff, feet at (128, 454)
    ctx.fillStyle = col(INK); ctx.beginPath(); ctx.arc(66, 342, 9, 0, TAU); ctx.fill(); for (const x of [72, 99]) { ctx.beginPath(); rrect(ctx, x, 384, 13, 19, 5); ctx.fill(); }
    ctx.fillStyle = col(RED_D); for (const x of [79, 106]) { ctx.beginPath(); ctx.ellipse(x, 405, 12, 6.5, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = col(INK); ctx.beginPath(); ctx.moveTo(64, 334); ctx.lineTo(120, 334); ctx.quadraticCurveTo(134, 362, 138, 388); ctx.quadraticCurveTo(92, 398, 46, 388); ctx.quadraticCurveTo(50, 362, 64, 334); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col(PAPER); ctx.beginPath(); rrect(ctx, 72, 346, 40, 40, 10); ctx.fill();
    if (!m) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(82, 366); ctx.quadraticCurveTo(92, 372, 102, 366); ctx.stroke(); }
    ctx.strokeStyle = col(SKIN); ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(118, 342);      // her other arm
    if (pose === 'hit') { ctx.lineTo(148, 330); ctx.lineTo(168, 308); } else if (pose === 'pat' || pose === 'beckon') { ctx.lineTo(140, 334); ctx.lineTo(132, 312); } else { ctx.lineTo(146, 358); ctx.lineTo(126, 374); }
    ctx.stroke();
    kHead(ctx, 92, 284, pose, m);      // the head: a perm all round, then the face
    ctx.restore();
    glove(ctx, pose === 'poke' ? 'point' : pose === 'beckon' ? 'cup' : 'open', o);
  }
  function kHead(ctx, hx, hy, pose, m) {
    const col = (c) => m || c, SKIN = '#f6d9c3', BLUSH = '#f0a093';
    ctx.fillStyle = col(INK); ctx.beginPath(); ctx.arc(hx, hy, 55, 0, TAU); ctx.fill();
    for (let i = 0; i < 13; i++) { const a = Math.PI * (0.86 + i * 1.28 / 12), rr = 21 + (i % 2) * 3; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * 52, hy + Math.sin(a) * 52, rr, 0, TAU); ctx.fill(); }
    if (!m) { ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * 0.96 / 8), r0 = 50 + (i % 2) * 7; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0, 9, a - 2.5, a - 0.5); ctx.stroke(); } }
    ctx.fillStyle = col(SKIN); ctx.beginPath(); ctx.ellipse(hx, hy + 9, 46, 42, 0, 0, TAU); ctx.fill();
    if (!m) {
      ctx.fillStyle = BLUSH; ctx.globalAlpha = 0.75; for (const dx of [-29, 29]) { ctx.beginPath(); ctx.ellipse(hx + dx, hy + 22, 9, 5.5, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 3.6;
      if (pose === 'hit') { for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + d * 24, hy + 1); ctx.lineTo(hx + d * 11, hy + 8); ctx.lineTo(hx + d * 24, hy + 15); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(hx, hy + 31, 8.5, 9.5, 0, 0, TAU); ctx.fill(); }
      else if (pose === 'pat' || pose === 'beckon') { for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + d * 17, hy + 11, 7, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); } ctx.beginPath(); ctx.arc(hx, hy + 22, 10, Math.PI * 0.14, Math.PI * 0.86); ctx.stroke(); }
      else { for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + d * 17, hy + 10, pose === 'poke' ? 3.6 : 4.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(hx + d * 27, hy - 4); ctx.lineTo(hx + d * 9, hy + (pose === 'poke' ? 0 : 2)); ctx.stroke(); }
        ctx.beginPath(); if (pose === 'poke') { ctx.moveTo(hx - 6, hy + 31); ctx.lineTo(hx, hy + 27); ctx.lineTo(hx + 6, hy + 31); } else { ctx.moveTo(hx - 6, hy + 29); ctx.lineTo(hx + 6, hy + 29); } ctx.stroke(); }
    }
  }
  // her face alone, for the small picture beside her name. mood: ask, poke, hit, pat. Drawn in a box 156 wide and 132 tall.
  function face(ctx, mood, w) { const k = w / 156; ctx.save(); ctx.scale(k, k); kHead(ctx, 78, 79, mood === 'ask' ? 'ready' : mood, null); ctx.restore(); }
  const ACTORS = {
    glove: { scale: 1, ways: [3, 1, 2], draw(ctx, pose, o) { glove(ctx, pose === 'poke' ? 'point' : pose === 'beckon' ? 'cup' : 'open', o); } },
    // sprites: when the real pictures come, four cut-outs take the place of the stand-in drawing (see useSprites)
    kkoma: { scale: 0.62, ways: [3, 1], temp: true, sprites: null, body: { x: 128, y: 300, r: 104 }, draw(ctx, pose, o) { const sp = this.sprites && !(o && o.mono) && this.sprites[pose === 'beckon' ? 'pat' : pose]; if (sp) { const k = sp.h / sp.img.height; ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.img.width * k, sp.img.height * k); } else kkoma(ctx, pose, o); } },
  };
  let ACT = ACTORS.glove;
  function setActor(a) { ACT = (typeof a === 'string' ? ACTORS[a] : a) || ACTORS.glove; return ACT; }
  // sprites = { ready, hit, poke, pat }, each { img, ax, ay, h }: the cut-out picture, where the palm of the glove is in it
  // (px), and how tall to draw it in the glove's units (the glove alone is about 430 tall).
  function useSprites(name, sprites) { const a = ACTORS[name]; if (a) { a.sprites = sprites; a.temp = !sprites; } return a; }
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
    const apex = side ? { x: c.x + c.w + 46 * g, y: cy - 26, s: 1.26 * g, r: -0.92 } : { x: cx + 40, y: c.y + c.h * 0.2, s: (glass ? 1.42 : 1.3) * g, r: -0.1 };
    const hit = side ? { x: cx + 12, y: cy + 4, s: 0.95 * g, r: -1.42 } : { x: cx + 8, y: cy + 12, s: 0.93 * g, r: -0.12 };
    const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: lerp(a.s, b.s, k), r: lerp(a.r, b.r, k) });
    let h, pose = 'ready', a = 1, sx = 1, sy = 1;      // sx across the hand, sy along it: 1 = at rest
    if (t < p.rise0) return null;
    if (t < p.rise1) { const k = seg(t, p.rise0, p.rise1); h = mix(from, apex, eOut(k)); sy = 1 + 0.07 * Math.sin(Math.PI * k) * (1 - k); sx = 1 - 0.03 * Math.sin(Math.PI * k) * (1 - k); }
    else if (t < p.wind) { h = { ...apex }; const j = (t - p.rise1) / 1000; h.x += Math.sin(j * 61) * 1.1; h.y += Math.cos(j * 47) * 1.3 - Math.min(6, j * 9); h.r += Math.sin(j * 33) * 0.006;
      const set = Math.exp(-j * 11) * Math.cos(j * 36); sy = 1 - 0.06 * set + 0.012 * Math.sin(j * 5.2); sx = 1 + 0.045 * set - 0.008 * Math.sin(j * 5.2); }      // it settles with a small bounce, then breathes
    else if (p.outcome === 'slap') {
      const back = side ? { x: apex.x + 30 * g, y: apex.y - 8, s: 1.34 * g, r: -0.52 } : { x: apex.x + 6, y: apex.y - 20, s: apex.s * 1.1, r: apex.r - 0.07 };
      pose = 'hit';
      if (t < p.strike) { const k = eOut(seg(t, p.wind, p.strike)); h = mix({ ...apex, y: apex.y - 6 }, back, k); sy = 1 - 0.15 * k; sx = 1 + 0.11 * k; }      // crouch
      else if (t < p.C) { const k = seg(t, p.strike, p.C); h = mix(back, hit, eIn(k)); sy = lerp(0.85, 1.24, k); sx = lerp(1.11, 0.87, k); }      // stretch
      else if (t < p.C + 95) { h = { ...hit }; sy = 0.74; sx = 1.25; }      // flat against the card
      else { const tau = (t - p.C - 95) / 1000, d = Math.exp(-tau * 9) * Math.cos(tau * 31); sy = 1 - 0.26 * d; sx = 1 + 0.25 * d;      // and it bounces off
        const k = eIn(seg(t, p.C + 95, p.C + 520)); const out = side ? { x: -230 * g, y: cy - 150, s: 1.2 * g, r: -2.2 } : { x: hit.x + 170, y: H + 320 * g, s: 1.18 * g, r: 0.36 }; h = mix(hit, out, k); if (k >= 1) return null; }
    } else if (p.outcome === 'tok') {
      pose = 'poke';
      // the tip of the finger lands a little above the middle of the card
      const tx = cx - 6, ty = c.y + c.h * 0.34, s = 1.0 * g, r = 0.1, ox = -56, oy = -190;
      const at = (d) => ({ x: tx - (ox * Math.cos(r) - (oy + d) * Math.sin(r)) * s, y: ty - (ox * Math.sin(r) + (oy + d) * Math.cos(r)) * s, s, r });
      const hover = at(-26), touch = at(0);
      if (t < p.C - 70) { h = mix({ ...apex, y: apex.y - 6 }, hover, eIO(seg(t, p.wind, p.C - 150))); const k = seg(t, p.C - 190, p.C - 70); sy = 1 - 0.07 * k; sx = 1 + 0.04 * k; }
      else if (t < p.C) { const k = seg(t, p.C - 70, p.C); h = mix(hover, touch, eIn(k)); sy = lerp(0.93, 1.12, k); sx = lerp(1.04, 0.95, k); }
      else if (t < p.C + 110) { const k = seg(t, p.C, p.C + 110); h = mix(touch, hover, eOut(k)); const d = Math.cos(k * Math.PI); sy = 1 - 0.12 * d * (1 - k * 0.5); sx = 1 + 0.07 * d * (1 - k * 0.5); }
      else { const k = eIn(seg(t, p.C + 260, p.C + 700)); h = mix(hover, { x: hover.x + 120, y: H + 320 * g, s, r: 0.3 }, k); if (k >= 1) return null; }
    } else if (p.outcome === 'pet') {
      pose = 'pat';
      const rest = { x: cx + 30, y: cy + 46, s: 1.0 * g, r: 0.1 };
      if (t < p.C) h = mix({ ...apex, y: apex.y - 6 }, rest, eIO(seg(t, p.wind, p.C)));
      else if (t < p.C + 1400) { const j = (t - p.C) / 1400, sw = Math.sin(j * TAU * 2); h = { x: rest.x - 6 + sw * 30 * g, y: rest.y - j * 40, s: rest.s, r: rest.r + sw * 0.07 }; sy = 1 - 0.07 * Math.abs(sw); sx = 1 + 0.05 * Math.abs(sw); }
      else { const k = eIn(seg(t, p.C + 1400, p.C + 1900)); h = mix({ x: rest.x - 6, y: rest.y - 40, s: rest.s, r: rest.r }, { x: rest.x + 130, y: H + 320 * g, s: rest.s, r: 0.3 }, k); if (k >= 1) return null; }
    } else {
      // "one for mom too": the hand comes to rest beside the card, palm open, and beckons
      const rest = { x: c.x + c.w * 0.8, y: c.y + c.h + 8, s: 0.9 * g, r: -0.42 };
      if (t < p.C) h = mix({ ...apex, y: apex.y - 6 }, rest, eIO(seg(t, p.wind, p.C)));
      else { h = { ...rest }; const j = t - p.C; pose = j < 1000 && Math.floor(j / 170) % 2 === 0 ? 'beckon' : 'ready'; if (pose === 'beckon') { h.y -= 5; sy = 0.95; sx = 1.04; } }
    }
    return { ...h, pose, a, sx, sy };
  }
  // a striker with a body is nudged sideways so that she is never cut off by the edge of the screen
  function keepIn(hh, P) {
    const B = ACT.body; if (!B) return 0;
    const k = hh.s, bx = hh.x + k * (Math.cos(hh.r) * B.x * (hh.sx || 1) - Math.sin(hh.r) * B.y * (hh.sy || 1)), rr = B.r * k;
    return Math.min(0, P.W - 4 - (bx + rr)) + Math.max(0, 4 - (bx - rr));
  }
  function handLag(t, P) {
    const a = handAt(t, P), b = handAt(t - 34, P); if (!a || !b) return 0;
    const vx = (a.x - b.x) / 34, vy = (a.y - b.y) / 34; return Math.max(-1, Math.min(1, (-vx * Math.sin(a.r) + vy * Math.cos(a.r)) / 2.4));
  }
  // P = { W, H, card:{x,y,w,h}, img, print, cracks, glass, g, plan, seed, still }. Draws one moment and says how the page should shake.
  function strikeFrame(ctx, t, P) {
    const p = P.plan, c = P.card, cx = c.x + c.w / 2, cy = c.y + c.h / 2, g = P.g, out = { x: 0, y: 0, r: 0, flash: 0 };
    const slap = p.outcome === 'slap', side = p.variant === 2, glass = p.variant === 3;
    const h = handAt(t, P), hitH = slap ? handAt(p.C + 1, P) : null; if (h) h.lag = handLag(t, P);
    const ip = { x: cx + 8, y: cy - 10 };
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
    // the third way: the glass of the screen cracks too, from the same point out to the edges
    if (glass && slap && tc >= 45) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, P.W, P.H); ctx.rect(c.x - 6, c.y - 6, c.w + 12, c.h + 12); ctx.clip('evenodd');
      drawGlassCracks(ctx, P.glass, Math.min(1, (tc - 45) / 1000 * 7), fB ? PAPER : null); ctx.restore();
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
      const draw = (hh, alpha, mono) => { ctx.save(); ctx.globalAlpha = alpha; ctx.translate(hh.x + keepIn(hh, P), hh.y); ctx.rotate(hh.r); ctx.scale(hh.s * (hh.sx || 1), hh.s * (hh.sy || 1)); ACT.draw(ctx, hh.pose, { mono: mono || null, lag: hh.lag || 0 }); ctx.restore(); };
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
    return out;
  }
  // the card as it is left when the hand has gone. Drawn with `b` px of room around it.
  function cardAfter(ctx, P, b) {
    const p = P.plan, c = P.card; ctx.save(); ctx.translate(b, b);
    if (p.outcome === 'slap') { shadowOnly(ctx, c.w, c.h); drawShards(ctx, P.hit, P.cracks, 1); }
    else { cardWhole(ctx, P.img, c.w, c.h, 14, true); if (p.outcome === 'pet') { ctx.beginPath(); rrect(ctx, -3, -3, c.w + 6, c.h + 6, 17); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(226,56,61,.55)'; ctx.stroke(); } }
    ctx.restore();
  }
  // the card with the print on it, at the pixel size of img
  function stampPrint(makeCanvas, img, P, hh) {
    const cv = makeCanvas(img.width, img.height), x = cv.getContext('2d'), k = img.width / P.card.w;
    x.drawImage(img, 0, 0); x.save(); x.scale(k, k); x.translate(hh.x - P.card.x, hh.y - P.card.y); x.rotate(hh.r); x.scale(hh.s, hh.s); x.globalAlpha = 0.9; x.globalCompositeOperation = 'multiply'; x.drawImage(P.print, -130, -205); x.restore();
    return cv;
  }

  // ───── product pictures: drawn here, of things with no brand, lit like a studio shot ─────
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const radg = (c, x, y, r0, r1, st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  function floorShadow(c, x, y, rx, ry, a = 0.28) { c.save(); c.translate(x, y); c.scale(1, ry / rx); c.fillStyle = radg(c, 0, 0, rx * 0.15, rx, [[0, `rgba(30,28,26,${a})`], [0.6, `rgba(30,28,26,${a * 0.45})`], [1, 'rgba(30,28,26,0)']]); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }
  function backdrop(c, w, h, dark) {
    c.fillStyle = dark ? lin(c, 0, 0, 0, h, [[0, '#2a2a2c'], [0.6, '#222224'], [0.74, '#1b1b1d'], [1, '#202022']]) : lin(c, 0, 0, 0, h, [[0, '#f7f6f3'], [0.58, '#f0eeea'], [0.74, '#e6e3de'], [1, '#eeebe7']]);
    c.fillRect(0, 0, w, h);
    c.fillStyle = radg(c, w * 0.42, h * 0.3, 0, w * 0.7, [[0, dark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, w, h);
  }
  // each is drawn in a 300 x 300 box, standing on the floor at about y = 250
  const PHOTO = {
    airfryer(c) {
      floorShadow(c, 152, 250, 104, 17, 0.34);
      const body = () => { c.beginPath(); c.moveTo(82, 100); c.bezierCurveTo(82, 58, 218, 58, 218, 100); c.lineTo(224, 222); c.bezierCurveTo(224, 256, 76, 256, 76, 222); c.closePath(); };
      c.save(); body(); c.fillStyle = lin(c, 76, 0, 224, 0, [[0, '#18181a'], [0.16, '#3c3c40'], [0.4, '#29292c'], [0.78, '#161618'], [1, '#0c0c0d']]); c.fill(); body(); c.clip();
      c.fillStyle = radg(c, 122, 76, 2, 96, [[0, 'rgba(255,255,255,.26)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(60, 40, 190, 130);
      c.fillStyle = lin(c, 0, 92, 0, 126, [[0, '#060607'], [1, '#1c1c1f']]); c.beginPath(); rrect(c, 104, 94, 92, 30, 14); c.fill();
      c.fillStyle = '#ff8a4c'; for (const [x, w] of [[124, 4], [131, 4], [138, 4], [150, 2], [158, 4], [165, 4]]) c.fillRect(x, 105, w, 8);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(114, 109, 2, 0, TAU); c.fill(); c.beginPath(); c.arc(186, 109, 2, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(78, 142); c.quadraticCurveTo(150, 153, 222, 142); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.11)'; c.lineWidth = 1; c.beginPath(); c.moveTo(78, 145); c.quadraticCurveTo(150, 156, 222, 145); c.stroke();
      c.fillStyle = lin(c, 76, 0, 224, 0, [[0, '#5d5d61'], [0.22, '#e2e2e5'], [0.5, '#9b9b9f'], [0.8, '#56565a'], [1, '#2f2f31']]); c.fillRect(70, 234, 160, 7);
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); rrect(c, 127, 170, 50, 44, 13); c.fill();
      c.fillStyle = lin(c, 0, 160, 0, 204, [[0, '#55555a'], [0.45, '#2c2c2f'], [1, '#121214']]); c.beginPath(); rrect(c, 124, 160, 52, 44, 13); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); rrect(c, 131, 164, 38, 5, 2.5); c.fill();
    },
    treadmill(c) {
      floorShadow(c, 150, 246, 138, 15, 0.32);
      c.fillStyle = lin(c, 0, 206, 0, 250, [[0, '#2d2e31'], [1, '#0d0e0f']]); c.beginPath(); c.moveTo(20, 226); c.lineTo(236, 204); c.lineTo(276, 214); c.lineTo(276, 228); c.lineTo(58, 252); c.lineTo(20, 240); c.closePath(); c.fill();
      c.fillStyle = lin(c, 20, 0, 276, 0, [[0, '#35363a'], [0.5, '#505157'], [1, '#2a2b2e']]); c.beginPath(); c.moveTo(34, 226); c.lineTo(230, 206); c.lineTo(262, 214); c.lineTo(64, 238); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const k = i / 9; c.beginPath(); c.moveTo(34 + 196 * k, 226 - 20 * k); c.lineTo(64 + 198 * k, 238 - 24 * k); c.stroke(); }
      c.fillStyle = lin(c, 0, 220, 0, 252, [[0, '#d2d3d6'], [1, '#6c6d71']]); c.beginPath(); c.moveTo(58, 242); c.lineTo(276, 218); c.lineTo(276, 227); c.lineTo(58, 251); c.closePath(); c.fill();
      c.fillStyle = lin(c, 0, 186, 0, 226, [[0, '#45464a'], [1, '#151617']]); c.beginPath(); c.moveTo(220, 205); c.quadraticCurveTo(250, 186, 280, 204); c.lineTo(282, 224); c.lineTo(232, 215); c.closePath(); c.fill();
      const post = (x0, y0, x1, y1, w, a) => { c.save(); c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = lin(c, x0 - w, 0, x0 + w, 0, [[0, a ? '#3c3d40' : '#5a5b5f'], [0.5, a ? '#8e8f93' : '#d0d1d4'], [1, a ? '#3c3d40' : '#66676b']]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); };
      post(268, 206, 250, 96, 7, true); post(248, 212, 226, 92, 9, false);
      c.fillStyle = lin(c, 0, 62, 0, 106, [[0, '#303134'], [1, '#101112']]); c.beginPath(); c.moveTo(194, 80); c.lineTo(264, 70); c.quadraticCurveTo(270, 70, 270, 76); c.lineTo(270, 96); c.lineTo(202, 108); c.quadraticCurveTo(194, 108, 194, 100); c.closePath(); c.fill();
      c.fillStyle = lin(c, 206, 80, 258, 98, [[0, '#24505f'], [1, '#0b1a20']]); c.beginPath(); c.moveTo(208, 84); c.lineTo(256, 77); c.lineTo(258, 92); c.lineTo(211, 100); c.closePath(); c.fill();
      c.fillStyle = '#7fe0c8'; c.fillRect(216, 87, 12, 2); c.fillRect(216, 92, 20, 2); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(208, 84); c.lineTo(232, 80.5); c.lineTo(222, 98); c.lineTo(211, 100); c.closePath(); c.fill();
      c.lineCap = 'round'; c.strokeStyle = '#17181a'; c.lineWidth = 9; c.beginPath(); c.moveTo(204, 104); c.quadraticCurveTo(176, 106, 148, 120); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.beginPath(); c.moveTo(204, 101); c.quadraticCurveTo(176, 103, 150, 116); c.stroke();
      c.strokeStyle = '#26272a'; c.lineWidth = 7; c.beginPath(); c.moveTo(262, 88); c.quadraticCurveTo(236, 88, 212, 98); c.stroke();
      c.fillStyle = '#0c0c0d'; c.beginPath(); c.ellipse(40, 247, 9, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(262, 232, 8, 5, 0, 0, TAU); c.fill();
    },
    stick(c) {
      floorShadow(c, 176, 252, 96, 12, 0.3);
      c.save(); c.translate(98, 74); c.rotate(1.02);
      c.fillStyle = lin(c, 0, -6, 0, 6, [[0, '#8f5f3e'], [0.35, '#f0c39c'], [0.7, '#b77f55'], [1, '#6e452b']]); c.beginPath(); rrect(c, 56, -5.5, 150, 11, 5); c.fill();
      c.strokeStyle = '#111214'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(-42, -8, -36, 26); c.stroke();
      c.fillStyle = lin(c, -52, 0, -18, 0, [[0, '#2b2c2f'], [0.5, '#4b4c50'], [1, '#1b1c1e']]); c.beginPath(); rrect(c, -52, 20, 30, 40, 7); c.fill();
      c.fillStyle = lin(c, 0, -22, 0, 22, [[0, '#55565b'], [0.3, '#8a8b90'], [0.6, '#3a3b3f'], [1, '#18191b']]); c.beginPath(); rrect(c, -14, -21, 76, 42, 16); c.fill();
      c.fillStyle = '#c46a3a'; c.beginPath(); rrect(c, 44, -21, 8, 42, 3); c.fill();
      c.fillStyle = 'rgba(190,205,214,.5)'; c.beginPath(); rrect(c, 8, 18, 38, 50, 12); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = 'rgba(70,72,78,.55)'; c.beginPath(); rrect(c, 18, 26, 18, 34, 8); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); rrect(c, 12, 24, 4, 34, 2); c.fill();
      c.restore();
      c.fillStyle = lin(c, 0, 228, 0, 250, [[0, '#4a4b50'], [1, '#141516']]); c.beginPath(); c.moveTo(150, 240); c.quadraticCurveTo(150, 228, 164, 228); c.lineTo(238, 228); c.quadraticCurveTo(254, 228, 254, 242); c.lineTo(254, 250); c.lineTo(150, 250); c.closePath(); c.fill();
      c.fillStyle = 'rgba(196,106,58,.9)'; c.fillRect(156, 244, 92, 3); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); rrect(c, 166, 231, 60, 3, 1.5); c.fill();
      c.fillStyle = '#2a2b2e'; c.beginPath(); c.arc(203, 229, 9, Math.PI, 0); c.fill();
    },
    purifier(c) {
      floorShadow(c, 150, 250, 82, 13, 0.26);
      c.save(); c.beginPath(); rrect(c, 90, 56, 120, 194, 28); c.fillStyle = lin(c, 90, 0, 210, 0, [[0, '#c4c5c8'], [0.2, '#ffffff'], [0.55, '#f2f2f3'], [0.85, '#d3d4d7'], [1, '#b3b4b8']]); c.fill(); c.clip();
      for (let r = 0; r < 13; r++) for (let q = 0; q < 15; q++) { const x = 98 + q * 7.4 + (r % 2) * 3.7, y = 146 + r * 7.2, k = Math.abs(x - 150) / 60; c.fillStyle = `rgba(70,73,79,${0.5 - k * 0.3})`; c.beginPath(); c.ellipse(x, y, 1.9 * (1 - k * 0.45), 1.9, 0, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(90, 132, 120, 1.4);
      c.restore();
      c.fillStyle = lin(c, 0, 58, 0, 84, [[0, '#3a3b3f'], [1, '#17181a']]); c.beginPath(); c.ellipse(150, 70, 48, 12, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; for (const rr of [40, 30, 20, 10]) { c.beginPath(); c.ellipse(150, 70, rr, rr / 4, 0, 0, TAU); c.stroke(); }
      c.strokeStyle = '#38c6b0'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(136, 112); c.lineTo(164, 112); c.stroke();
    },
    tumbler(c) {
      floorShadow(c, 150, 250, 64, 11, 0.3);
      c.strokeStyle = lin(c, 190, 0, 232, 0, [[0, '#6f8474'], [0.5, '#aabdae'], [1, '#5b6e60']]); c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(188, 108); c.lineTo(222, 112); c.quadraticCurveTo(230, 114, 228, 126); c.lineTo(222, 166); c.quadraticCurveTo(220, 176, 208, 176); c.lineTo(186, 176); c.stroke();
      c.fillStyle = lin(c, 106, 0, 194, 0, [[0, '#6b8071'], [0.2, '#c4d5c8'], [0.5, '#9db2a2'], [0.82, '#748a7a'], [1, '#55685a']]); c.beginPath(); c.moveTo(106, 86); c.lineTo(194, 86); c.lineTo(190, 186); c.quadraticCurveTo(188, 196, 182, 200); c.lineTo(178, 244); c.quadraticCurveTo(178, 250, 172, 250); c.lineTo(128, 250); c.quadraticCurveTo(122, 250, 122, 244); c.lineTo(118, 200); c.quadraticCurveTo(112, 196, 110, 186); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); rrect(c, 118, 96, 6, 86, 3); c.fill();
      c.fillStyle = lin(c, 102, 0, 198, 0, [[0, '#9a9b9f'], [0.25, '#f4f4f5'], [0.6, '#cfd0d3'], [1, '#85868a']]); c.beginPath(); rrect(c, 102, 70, 96, 18, 6); c.fill();
      c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(102, 85, 96, 2);
      c.save(); c.translate(160, 72); c.rotate(0.07); c.fillStyle = lin(c, -4, 0, 4, 0, [[0, '#d9dadd'], [0.4, '#ffffff'], [1, '#c2c3c6']]); c.beginPath(); rrect(c, -4, -50, 8, 52, 3); c.fill(); c.restore();
    },
    coffee(c) {
      floorShadow(c, 156, 250, 98, 14, 0.3);
      c.fillStyle = 'rgba(176,196,208,.6)'; c.beginPath(); rrect(c, 84, 92, 44, 156, 8); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = 'rgba(120,160,185,.35)'; c.beginPath(); rrect(c, 86, 128, 40, 118, 6); c.fill();
      c.fillStyle = lin(c, 112, 0, 206, 0, [[0, '#1a1a1c'], [0.22, '#47474b'], [0.5, '#2a2a2d'], [1, '#0e0e0f']]); c.beginPath(); rrect(c, 112, 84, 92, 166, 16); c.fill();
      c.fillStyle = lin(c, 0, 80, 0, 132, [[0, '#4a4a4e'], [0.5, '#232326'], [1, '#111113']]); c.beginPath(); rrect(c, 112, 82, 128, 48, 18); c.fill();
      c.fillStyle = lin(c, 0, 70, 0, 84, [[0, '#f0f0f2'], [1, '#8c8d91']]); c.beginPath(); rrect(c, 128, 72, 84, 11, 5.5); c.fill();
      c.fillStyle = '#0b0b0c'; c.beginPath(); rrect(c, 208, 128, 16, 10, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); rrect(c, 120, 90, 110, 4, 2); c.fill();
      c.fillStyle = lin(c, 0, 232, 0, 250, [[0, '#55565a'], [1, '#18191b']]); c.beginPath(); rrect(c, 172, 234, 78, 16, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 9; i++) c.fillRect(178 + i * 8, 237, 1.2, 6);
      c.fillStyle = lin(c, 198, 0, 232, 0, [[0, '#d9d9db'], [0.3, '#ffffff'], [1, '#c5c6c9']]); c.beginPath(); c.moveTo(198, 198); c.lineTo(234, 198); c.lineTo(230, 230); c.quadraticCurveTo(229, 234, 224, 234); c.lineTo(208, 234); c.quadraticCurveTo(203, 234, 202, 230); c.closePath(); c.fill();
      c.fillStyle = '#5a3a26'; c.beginPath(); c.ellipse(216, 199, 17, 3.2, 0, 0, TAU); c.fill(); c.fillStyle = '#c8a27a'; c.beginPath(); c.ellipse(216, 199, 11, 2, 0, 0, TAU); c.fill();
      c.fillStyle = '#39c08a'; c.beginPath(); c.arc(190, 106, 3, 0, TAU); c.fill();
    },
    sneaker(c) {      // a plain trainer, side on: no maker's stripes or marks
      floorShadow(c, 156, 252, 122, 13, 0.32);
      const sole = () => { c.beginPath(); c.moveTo(36, 232); c.bezierCurveTo(36, 222, 50, 220, 72, 221); c.lineTo(244, 222); c.bezierCurveTo(270, 222, 282, 232, 280, 242); c.bezierCurveTo(278, 253, 262, 255, 244, 255); c.lineTo(62, 255); c.bezierCurveTo(42, 255, 36, 246, 36, 232); c.closePath(); };
      sole(); c.fillStyle = lin(c, 0, 220, 0, 256, [[0, '#ffffff'], [0.5, '#f1efeb'], [1, '#c9c6bf']]); c.fill(); c.strokeStyle = 'rgba(20,19,18,.22)'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = 'rgba(20,19,18,.1)'; for (let i = 0; i < 18; i++) c.fillRect(54 + i * 12, 245, 5, 8);
      const up = () => { c.beginPath(); c.moveTo(40, 228); c.bezierCurveTo(34, 196, 40, 162, 56, 142); c.bezierCurveTo(68, 128, 92, 128, 104, 140); c.bezierCurveTo(112, 150, 124, 157, 138, 161); c.bezierCurveTo(168, 170, 198, 184, 226, 195); c.bezierCurveTo(256, 203, 278, 210, 280, 228); c.closePath(); };
      up(); c.fillStyle = lin(c, 0, 128, 0, 230, [[0, '#f3f0ea'], [0.55, '#e3dfd7'], [1, '#c6c1b7']]); c.fill();
      c.save(); up(); c.clip();
      c.fillStyle = '#2f3237'; c.beginPath(); c.moveTo(30, 232); c.lineTo(30, 136); c.lineTo(84, 128); c.bezierCurveTo(74, 164, 78, 200, 96, 232); c.closePath(); c.fill();      // heel
      c.fillStyle = '#a9a59b'; c.beginPath(); c.moveTo(98, 232); c.bezierCurveTo(108, 202, 134, 186, 166, 182); c.bezierCurveTo(186, 196, 198, 214, 202, 232); c.closePath(); c.fill();      // side panel
      c.fillStyle = '#d2cec5'; c.beginPath(); c.moveTo(218, 190); c.bezierCurveTo(230, 202, 234, 216, 232, 232); c.lineTo(290, 232); c.lineTo(290, 190); c.closePath(); c.fill();      // toe cap
      c.fillStyle = '#cfcbc2'; c.beginPath(); c.moveTo(108, 146); c.bezierCurveTo(140, 158, 180, 172, 214, 190); c.lineTo(204, 204); c.bezierCurveTo(174, 186, 140, 174, 112, 166); c.closePath(); c.fill();      // where the laces sit
      c.fillStyle = radg(c, 130, 150, 2, 120, [[0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(36, 120, 250, 70);
      c.restore();
      up(); c.strokeStyle = 'rgba(20,19,18,.3)'; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = '#1d1f22'; c.beginPath(); c.moveTo(60, 142); c.bezierCurveTo(72, 131, 94, 131, 104, 141); c.bezierCurveTo(96, 152, 74, 154, 60, 142); c.fill();      // the opening
      c.strokeStyle = '#fbfaf7'; c.lineWidth = 3.4; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(124 + i * 18, 166 + i * 7.2); c.lineTo(136 + i * 18, 153 + i * 8.2); c.stroke(); }      // laces
      c.strokeStyle = 'rgba(20,19,18,.28)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(124 + i * 18, 168 + i * 7.2); c.lineTo(136 + i * 18, 155 + i * 8.2); c.stroke(); }
      c.fillStyle = '#e2383d'; c.beginPath(); rrect(c, 42, 150, 9, 24, 3); c.fill();      // a small red pull tab
    },
    padding(c) {      // a short puffer jacket, front on
      floorShadow(c, 150, 262, 96, 10, 0.2);
      const body = () => { c.beginPath(); c.moveTo(104, 62); c.bezierCurveTo(76, 66, 58, 78, 50, 100); c.lineTo(28, 198); c.bezierCurveTo(26, 210, 34, 216, 46, 216); c.lineTo(66, 214); c.lineTo(80, 150); c.lineTo(80, 240); c.bezierCurveTo(80, 250, 86, 254, 96, 254); c.lineTo(204, 254); c.bezierCurveTo(214, 254, 220, 250, 220, 240); c.lineTo(220, 150); c.lineTo(234, 214); c.lineTo(254, 216); c.bezierCurveTo(266, 216, 274, 210, 272, 198); c.lineTo(250, 100); c.bezierCurveTo(242, 78, 224, 66, 196, 62); c.closePath(); };
      body(); c.fillStyle = lin(c, 28, 0, 272, 0, [[0, '#17181b'], [0.2, '#34363b'], [0.5, '#25272b'], [0.82, '#191a1d'], [1, '#0f1012']]); c.fill();
      c.save(); body(); c.clip();
      for (let i = 0; i < 6; i++) { const y = 96 + i * 30; c.fillStyle = lin(c, 0, y - 26, 0, y, [[0, 'rgba(255,255,255,.13)'], [0.5, 'rgba(255,255,255,.03)'], [1, 'rgba(0,0,0,.34)']]); c.fillRect(20, y - 26, 260, 26); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(20, y, 260, 1.6); }      // the quilting
      c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(79, 140, 2.4, 120); c.fillRect(218.6, 140, 2.4, 120);
      c.restore();
      c.fillStyle = lin(c, 96, 0, 204, 0, [[0, '#1b1c1f'], [0.5, '#3a3c41'], [1, '#1b1c1f']]); c.beginPath(); c.moveTo(100, 66); c.bezierCurveTo(104, 40, 196, 40, 200, 66); c.bezierCurveTo(186, 84, 114, 84, 100, 66); c.fill();      // collar
      c.fillStyle = '#0c0c0d'; c.beginPath(); c.ellipse(150, 62, 34, 10, 0, 0, TAU); c.fill();
      c.fillStyle = lin(c, 148, 0, 152, 0, [[0, '#8a8b8f'], [0.5, '#e8e8ea'], [1, '#77787c']]); c.fillRect(148.4, 72, 3.2, 182);      // zip
      c.fillStyle = '#d7d8db'; c.beginPath(); rrect(c, 146, 78, 8, 13, 2.5); c.fill();
      c.fillStyle = '#e2383d'; c.beginPath(); rrect(c, 188, 112, 16, 6, 2); c.fill();      // a small red tab
    },
    sunscreen(c) {      // a tube standing on its cap
      floorShadow(c, 150, 251, 62, 10, 0.28);
      c.fillStyle = lin(c, 108, 0, 192, 0, [[0, '#e9e4d6'], [0.25, '#fffdf6'], [0.7, '#f1ecdf'], [1, '#cfc9b9']]); c.beginPath(); c.moveTo(112, 70); c.lineTo(188, 70); c.bezierCurveTo(194, 130, 192, 190, 180, 214); c.lineTo(120, 214); c.bezierCurveTo(108, 190, 106, 130, 112, 70); c.closePath(); c.fill();
      c.fillStyle = lin(c, 0, 62, 0, 72, [[0, '#f4f0e4'], [1, '#c9c3b2']]); c.beginPath(); rrect(c, 110, 62, 80, 10, 3); c.fill(); c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 13; i++) c.fillRect(114 + i * 6, 63, 1.4, 8);
      c.fillStyle = lin(c, 118, 0, 182, 0, [[0, '#d98a1e'], [0.3, '#ffc24a'], [1, '#c97a14']]); c.beginPath(); rrect(c, 118, 214, 64, 36, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(126, 218, 5, 28);
      c.fillStyle = '#f2a51f'; c.beginPath(); c.arc(150, 128, 17, 0, TAU); c.fill(); c.strokeStyle = '#f2a51f'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(150 + Math.cos(a) * 23, 128 + Math.sin(a) * 23); c.lineTo(150 + Math.cos(a) * 30, 128 + Math.sin(a) * 30); c.stroke(); }
      c.fillStyle = 'rgba(20,19,18,.55)'; c.fillRect(128, 172, 44, 3); c.fillRect(136, 180, 28, 2.4);
    },
    box(c) {
      floorShadow(c, 150, 250, 100, 14, 0.28);
      c.fillStyle = lin(c, 70, 0, 230, 0, [[0, '#b98d5e'], [1, '#a0764b']]); c.beginPath(); c.moveTo(70, 132); c.lineTo(230, 132); c.lineTo(230, 250); c.lineTo(70, 250); c.closePath(); c.fill();
      c.fillStyle = '#d2a878'; c.beginPath(); c.moveTo(70, 132); c.lineTo(104, 104); c.lineTo(264, 104); c.lineTo(230, 132); c.closePath(); c.fill();
      c.fillStyle = '#8e6740'; c.beginPath(); c.moveTo(230, 132); c.lineTo(264, 104); c.lineTo(264, 222); c.lineTo(230, 250); c.closePath(); c.fill();
      c.fillStyle = 'rgba(246,236,214,.85)'; c.beginPath(); c.moveTo(140, 132); c.lineTo(174, 104); c.lineTo(194, 104); c.lineTo(160, 132); c.closePath(); c.fill(); c.fillRect(140, 132, 20, 34);
    },
  };
  function photo(ctx, id, x, y, w, h, dark) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); backdrop(ctx, w, h, dark);
    const s = Math.min(w, h) / 300 * 1.04; ctx.translate(w / 2 - 150 * s, h * 0.53 - 160 * s); ctx.scale(s, s); (PHOTO[id] || PHOTO.box)(ctx); ctx.restore();
  }
  // ───── the sample capture: a product page of a shop that does not exist ─────
  // it = { photo, store, title, rate, reviews, price, was, off, coupon, ship, clock }. o.dark: a dark screen. o.kind: 'detail' | 'order'
  function star(c, x, y, r, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = fill; c.fill(); }
  function statusBar(ctx, F, T, clock) {
    ctx.fillStyle = T.ink; ctx.font = `700 10.5px ${F.sans}`; ctx.textAlign = 'left'; ctx.fillText(clock || '1:07', 18, 17);
    for (let i = 0; i < 4; i++) ctx.fillRect(232 + i * 4.2, 15 - i * 1.8, 2.8, 3 + i * 1.8);
    ctx.lineWidth = 1.5; ctx.strokeStyle = T.ink; for (const r of [3, 6.5]) { ctx.beginPath(); ctx.arc(258, 17, r, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke(); } ctx.beginPath(); ctx.arc(258, 16.4, 1.1, 0, TAU); ctx.fill();
    ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.beginPath(); rrect(ctx, 267, 8.5, 18, 9.5, 2.6); ctx.stroke(); ctx.globalAlpha = 1; ctx.beginPath(); rrect(ctx, 268.6, 10.1, 6, 6.3, 1.4); ctx.fillStyle = '#f0443a'; ctx.fill();
  }
  function drawShot(ctx, w, h, it, F, o = {}) {
    const s = w / 300, H = h / s, dark = !!o.dark;
    const T = dark ? { bg: '#121213', ink: '#f2f1ee', mute: '#9a9792', hair: '#2a2a2c', soft: '#1e1e20', btn: '#f2f1ee', btnText: '#121213' } : { bg: '#ffffff', ink: '#17171a', mute: '#8b8a88', hair: '#ecebe8', soft: '#f5f4f2', btn: '#17171a', btnText: '#ffffff' };
    ctx.save(); ctx.scale(s, s); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = T.bg; ctx.fillRect(0, 0, 300, H);
    statusBar(ctx, F, T, it.clock);
    ctx.fillStyle = T.mute; ctx.font = `500 7.5px ${F.sans}`; ctx.textAlign = 'center'; ctx.fillText('보기로 그린 화면', 150, 16.5);
    // the bar of the shop
    ctx.strokeStyle = T.ink; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(22, 33); ctx.lineTo(16, 39); ctx.lineTo(22, 45); ctx.stroke();
    ctx.fillStyle = T.ink; ctx.font = `700 12px ${F.sans}`; ctx.textAlign = 'center'; ctx.fillText(o.kind === 'order' ? '주문서' : '보기상점', 150, 43);
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(253, 38, 5, 0, TAU); ctx.moveTo(257, 42); ctx.lineTo(260.5, 45.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(271, 34); ctx.lineTo(273.5, 34); ctx.lineTo(276, 43); ctx.lineTo(284, 43); ctx.lineTo(285.5, 37); ctx.lineTo(274.5, 37); ctx.stroke(); ctx.beginPath(); ctx.arc(277.5, 46, 1, 0, TAU); ctx.arc(283, 46, 1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f0443a'; ctx.beginPath(); ctx.arc(286, 33, 4.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 6.5px ${F.sans}`; ctx.fillText('1', 286, 35.4);
    ctx.textAlign = 'left';
    if (o.kind === 'order') {      // an order sheet: who it goes to is covered, as a real one should be before it is shown to anyone
      ctx.fillStyle = T.soft; ctx.beginPath(); rrect(ctx, 14, 60, 272, 58, 8); ctx.fill();
      ctx.fillStyle = T.ink; ctx.font = `700 10.5px ${F.sans}`; ctx.fillText('배송지', 26, 79); ctx.fillStyle = T.mute; ctx.font = `500 9.5px ${F.sans}`; ctx.fillText('받는 분과 주소는 가렸어요', 26, 95); ctx.fillStyle = T.hair; ctx.beginPath(); rrect(ctx, 26, 101, 150, 7, 3.5); ctx.fill();
      photo(ctx, it.photo, 14, 132, 76, 76, dark); ctx.fillStyle = T.ink; ctx.font = `600 11px ${F.sans}`; wrap(ctx, it.title, 180).slice(0, 2).forEach((l, i) => ctx.fillText(l, 102, 148 + i * 15));
      ctx.fillStyle = T.mute; ctx.font = `500 9.5px ${F.sans}`; ctx.fillText('수량 1 · ' + (it.opt || '기본'), 102, 184); ctx.fillStyle = T.ink; ctx.font = `800 13px ${F.sans}`; ctx.fillText(won(it.price), 102, 203);
      ctx.fillStyle = T.hair; ctx.fillRect(14, 224, 272, 1);
      const rows = [['상품 금액', won(it.was || it.price)], ['할인', it.was ? '-' + won(it.was - it.price) : '0원'], ['배송비', '무료']]; ctx.font = `500 10.5px ${F.sans}`;
      rows.forEach(([a, b], i) => { ctx.fillStyle = T.mute; ctx.textAlign = 'left'; ctx.fillText(a, 14, 246 + i * 19); ctx.textAlign = 'right'; ctx.fillStyle = T.ink; ctx.fillText(b, 286, 246 + i * 19); });
      ctx.fillStyle = T.hair; ctx.fillRect(14, 296, 272, 1); ctx.textAlign = 'left'; ctx.fillStyle = T.ink; ctx.font = `700 11.5px ${F.sans}`; ctx.fillText('결제할 금액', 14, 318); ctx.textAlign = 'right'; ctx.fillStyle = '#f0443a'; ctx.font = `800 16px ${F.sans}`; ctx.fillText(won(it.price), 286, 319);
      ctx.fillStyle = T.btn; ctx.beginPath(); rrect(ctx, 14, H - 50, 272, 38, 8); ctx.fill(); ctx.fillStyle = T.btnText; ctx.textAlign = 'center'; ctx.font = `700 13px ${F.sans}`; ctx.fillText(won(it.price) + ' 결제하기', 150, H - 26);
      ctx.restore(); return;
    }
    // the picture
    const ph = Math.min(190, H - 232); photo(ctx, it.photo, 0, 52, 300, ph, dark);
    ctx.fillStyle = 'rgba(20,20,22,.55)'; ctx.beginPath(); rrect(ctx, 258, 52 + ph - 24, 30, 15, 7.5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `600 8.5px ${F.sans}`; ctx.textAlign = 'center'; ctx.fillText('1 / 8', 273, 52 + ph - 13.4);
    if (it.tag) { ctx.fillStyle = '#17171a'; ctx.beginPath(); rrect(ctx, 12, 62, 44, 16, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 8.5px ${F.sans}`; ctx.fillText(it.tag, 34, 73.4); }
    ctx.textAlign = 'left'; let y = 52 + ph + 19;
    ctx.fillStyle = T.mute; ctx.font = `500 9.5px ${F.sans}`; ctx.fillText((it.store || '보기전자 공식스토어') + ' ›', 14, y); y += 17;
    ctx.fillStyle = T.ink; ctx.font = `600 12.5px ${F.sans}`; const tl = wrap(ctx, it.title, 272).slice(0, 2); tl.forEach((l, i) => ctx.fillText(l, 14, y + i * 16.5)); y += tl.length * 16.5 + 1;
    for (let i = 0; i < 5; i++) star(ctx, 19 + i * 10.4, y - 3.4, 4.6, i < Math.round(parseFloat(it.rate || '4.7')) ? '#f5a524' : T.hair);
    ctx.fillStyle = T.ink; ctx.font = `700 10px ${F.sans}`; ctx.fillText(it.rate || '4.7', 69, y); ctx.fillStyle = T.mute; ctx.font = `500 10px ${F.sans}`; ctx.fillText(`(${(it.reviews || 2314).toLocaleString('ko-KR')})`, 86, y); y += 22;
    let x = 14; if (it.was) { const off = Math.round((1 - it.price / it.was) * 100) + '%'; ctx.fillStyle = '#f0443a'; ctx.font = `800 16px ${F.sans}`; ctx.fillText(off, x, y); x += ctx.measureText(off).width + 6; }
    ctx.fillStyle = T.ink; ctx.font = `800 17px ${F.sans}`; const pt = won(it.price); ctx.fillText(pt, x, y); x += ctx.measureText(pt).width + 7;
    if (it.was) { ctx.fillStyle = T.mute; ctx.font = `500 10px ${F.sans}`; const wt = won(it.was); ctx.fillText(wt, x, y - 1); ctx.fillRect(x, y - 4.6, ctx.measureText(wt).width, 0.9); } y += 12;
    ctx.strokeStyle = '#f0443a'; ctx.lineWidth = 1; ctx.beginPath(); rrect(ctx, 14.5, y - 0.5, 56, 17, 4); ctx.stroke(); ctx.fillStyle = '#f0443a'; ctx.font = `700 9px ${F.sans}`; ctx.fillText('쿠폰 받기 ↓', 20, y + 11.4);
    ctx.fillStyle = T.ink; ctx.font = `500 9.5px ${F.sans}`; ctx.fillText((it.coupon || '최대 12,000원') + ' 더 할인', 78, y + 11.4); y += 31;
    ctx.fillStyle = '#0b8a5e'; ctx.font = `700 10px ${F.sans}`; const sh = it.ship || '내일(금) 도착'; ctx.fillText(sh, 14, y); ctx.fillStyle = T.mute; ctx.font = `500 10px ${F.sans}`; ctx.fillText(' · 무료배송 · ' + (it.left || '오늘 자정까지 이 가격'), 14 + ctx.measureText(sh).width + 8, y);
    // the bar at the bottom
    const by = H - 46; ctx.fillStyle = T.bg; ctx.fillRect(0, by - 6, 300, 52); ctx.fillStyle = T.hair; ctx.fillRect(0, by - 6, 300, 1);
    ctx.strokeStyle = T.mute; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(30, by + 26); ctx.bezierCurveTo(12, by + 14, 19, by + 4, 30, by + 12); ctx.bezierCurveTo(41, by + 4, 48, by + 14, 30, by + 26); ctx.stroke();
    ctx.strokeStyle = T.ink; ctx.lineWidth = 1; ctx.beginPath(); rrect(ctx, 56.5, by + 0.5, 108, 35, 6); ctx.stroke(); ctx.fillStyle = T.ink; ctx.font = `700 11.5px ${F.sans}`; ctx.textAlign = 'center'; ctx.fillText('장바구니', 110.5, by + 22);
    ctx.fillStyle = T.btn; ctx.beginPath(); rrect(ctx, 172, by, 114, 36, 6); ctx.fill(); ctx.fillStyle = T.btnText; ctx.fillText('바로 구매', 229, by + 22);
    ctx.restore();
  }
  // a long capture: the whole product page as one tall picture (for trying captures of other shapes)
  function drawShotTall(ctx, w, F, it, o = {}) {
    const s = w / 300, T = o.dark ? { bg: '#121213', ink: '#f2f1ee', mute: '#9a9792', soft: '#1e1e20' } : { bg: '#ffffff', ink: '#17171a', mute: '#8b8a88', soft: '#f5f4f2' };
    drawShot(ctx, w, 400 * s, it, F, o); ctx.save(); ctx.scale(s, s); ctx.fillStyle = T.bg; ctx.fillRect(0, 354, 300, 1100 - 354);
    ctx.fillStyle = T.ink; ctx.font = `700 12px ${F.sans}`; ctx.textAlign = 'left'; ctx.fillText('상품 정보', 14, 384);
    for (let i = 0; i < 3; i++) { photo(ctx, it.photo, 14, 400 + i * 190, 272, 176, o.dark); }
    ctx.fillText('후기 ' + (it.reviews || 2314).toLocaleString('ko-KR'), 14, 996);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = T.soft; ctx.beginPath(); rrect(ctx, 14, 1008 + i * 30, 272, 22, 5); ctx.fill(); }
    ctx.restore();
  }

  const api = { INK, PAPER, RED, RED_D, RED_L, rng, rrect, glove, makePrint, drawCart, makeCracks, drawShards, drawGlassCracks, drawShare, wrapAny, won, plan, handAt, strikeFrame, cardAfter, cardWhole, stampPrint, ICON, PHOTO, photo, drawShot, drawShotTall, ACTORS, setActor, useSprites, face, actor: () => ACT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DJART = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
