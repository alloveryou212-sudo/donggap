// Draws still pictures of the 「등짝」 art in Node, to look at before a browser run. usage: node scripts/dj/stills.mjs <out dir>
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
await import('../../dj/art.js');
const A = globalThis.DJART;
const out = process.argv[2] || 'out/dj-stills'; fs.mkdirSync(out, { recursive: true });
GlobalFonts.registerFromPath('fonts-src/Pretendard-Medium.woff2', 'DJ Sans 500');
GlobalFonts.registerFromPath('fonts-src/Pretendard-Bold.woff2', 'DJ Sans 700');
GlobalFonts.registerFromPath('fonts-src/Pretendard-Black.woff2', 'DJ Sans 900');
GlobalFonts.registerFromPath('fonts-src/NotoSerifKR-Bold.korean.woff2', 'DJ Serif');
// napi picks a face by family name only, so each weight has its own family here
const F = { sans: '"DJ Sans 700"', serif: '"DJ Serif"' };
const fixFont = (ctx) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'font'); Object.defineProperty(ctx, 'font', { set(v) { d.set.call(this, v.replace(/^(\d+) (\S+) "DJ Sans 700"/, (m, w, s) => `${s} "DJ Sans ${w}"`).replace(/^(\d+) (\S+) "DJ Serif"/, (m, w, s) => `${s} "DJ Serif"`)); }, get() { return d.get.call(this); } }); return ctx; };
const mk = (w, h) => createCanvas(w, h);
const save = (cv, name) => fs.writeFileSync(`${out}/${name}.png`, cv.toBuffer('image/png'));

// 1. the glove in its poses, the print
{ const cv = mk(1500, 620), c = cv.getContext('2d'); c.fillStyle = A.PAPER; c.fillRect(0, 0, 1500, 620);
  ['open', 'point', 'cup'].forEach((p, i) => { c.save(); c.translate(170 + i * 300, 250); c.scale(1.1, 1.1); A.glove(c, p); c.restore(); });
  c.save(); c.translate(1070, 250); c.scale(1.1, 1.1); A.glove(c, 'open', { mono: A.INK }); c.restore();
  c.drawImage(A.makePrint(mk), 1220, 120); save(cv, 'glove'); }
// 2. the sample cart, whole and struck
const item = { icon: 'airfryer', title: '에어프라이어 5.5L 대용량', opt: '색상 크림', price: 129000, was: 152000 };
const cw = 300, ch = 400, dpr = 3;
const card = mk(cw * dpr, ch * dpr); { const c = fixFont(card.getContext('2d')); c.scale(dpr, dpr); A.drawCart(c, cw, ch, item, F); }
{ const cv = mk(900, 1200), c = cv.getContext('2d'); c.fillStyle = A.PAPER; c.fillRect(0, 0, 900, 1200);
  // whole
  c.save(); c.translate(40, 60); c.beginPath(); A.rrect(c, 0, 0, cw, ch, 14); c.clip(); c.drawImage(card, 0, 0, cw, ch); c.restore();
  // struck: print on the card, then the cracks
  const hit = mk(cw * dpr, ch * dpr), h = hit.getContext('2d'); h.drawImage(card, 0, 0); h.save(); h.scale(dpr, dpr); h.translate(cw / 2, ch / 2 + 6); h.rotate(-0.12); h.globalAlpha = 0.9; h.globalCompositeOperation = 'multiply'; h.drawImage(A.makePrint(mk), -110, -175, 220, 280); h.restore();
  const cr = A.makeCracks(cw, ch, cw / 2 + 8, ch / 2 - 20, 12345);
  c.save(); c.translate(460, 60); A.drawShards(c, hit, cr, 1); c.restore();
  c.save(); c.translate(40, 620); c.scale(1.3, 1.3); A.drawShards(c, hit, cr, 1.6); c.restore();
  save(cv, 'card'); }
// 3. the picture that is sent
{ const b = 30, sc = mk((cw + 2 * b) * dpr, (ch + 2 * b) * dpr), s = sc.getContext('2d');
  const hit = mk(cw * dpr, ch * dpr), h = hit.getContext('2d'); h.drawImage(card, 0, 0); h.save(); h.scale(dpr, dpr); h.translate(cw / 2, ch / 2 + 6); h.rotate(-0.12); h.globalAlpha = 0.9; h.globalCompositeOperation = 'multiply'; h.drawImage(A.makePrint(mk), -110, -175, 220, 280); h.restore();
  s.scale(dpr, dpr); s.translate(b, b); A.drawShards(s, hit, A.makeCracks(cw, ch, cw / 2 + 8, ch / 2 - 20, 12345), 1);
  const cv = mk(1080, 1350), c = fixFont(cv.getContext('2d'));
  A.drawShare(c, 1080, 1350, { card: sc, cardW: cw, cardH: ch, bleed: b, word: '찰싹', line: '작은 게 아니라 네가 안 닦는 거야.', F, tag: '에어프라이어' });
  save(cv, 'share'); }
console.log('stills in', out);
// 4. moments of the strike on a phone-sized stage
{ const act = A.setActor(process.env.ACTOR || 'glove'); const W = 390, H = 664, c = { x: 106, y: 212, w: 178, h: 238 }, g = c.w / 300 * 1.2 * act.scale;
  const img = mk(c.w * 3, c.h * 3); { const x = fixFont(img.getContext('2d')); x.scale(3, 3); A.drawCart(x, c.w, c.h, item, F); }
  const print = A.makePrint(mk);
  for (const [name, outcome, variant, times] of [['slap1', 'slap', 1, [1200, 2300, 'wind', 'mid', 'A', 'B', 150, 330, 700]], ['slap2', 'slap', 2, [2300, 'wind', 'mid', 'B', 150, 330, 700]], ['slap3', 'slap', 3, [2300, 'mid', 'B', 150, 330, 700]], ['tok', 'tok', 1, ['c-80', 'c0', 'c120', 'c400']], ['pet', 'pet', 1, ['c0', 'c400', 'c900', 'c1300']], ['mine', 'mine', 1, ['c0', 'c200', 'c400']]]) {
    const plan = A.plan({ outcome, variant, hold: 0.5 });
    const P = { W, H, card: c, img, print, g, plan, seed: 4242, cracks: A.makeCracks(c.w, c.h, c.w / 2 + 8, c.h / 2 - 10, 4242), glass: null };
    if (outcome === 'slap') { const hh = A.handAt(plan.C + 1, P); P.hit = A.stampPrint(mk, img, P, hh); if (variant === 3) { P.glass = A.makeCracks(W, H, c.x + c.w / 2 + 8, c.y + c.h / 2 - 10, 99, 11); P.glass.open = true; } }
    const sheet = mk(W * times.length, H), sx = sheet.getContext('2d');
    times.forEach((tm, i) => {
      const t = tm === 'wind' ? plan.strike - 1 : tm === 'mid' ? plan.strike + 50 : tm === 'A' ? plan.C + 10 : tm === 'B' ? plan.C + 60 : typeof tm === 'string' ? plan.C + +tm.slice(1) : tm < 1000 ? plan.C + tm : tm;
      const cv = mk(W, H), x = cv.getContext('2d'); x.fillStyle = A.PAPER; x.fillRect(0, 0, W, H); A.strikeFrame(x, t, P); sx.drawImage(cv, i * W, 0); sx.fillStyle = '#888'; sx.font = '12px sans-serif'; sx.fillText(String(tm), i * W + 8, 16);
    });
    save(sheet, 'strike-' + (process.env.ACTOR ? process.env.ACTOR + '-' : '') + name);
  } }
console.log('strike sheets done');
