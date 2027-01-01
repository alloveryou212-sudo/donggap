// The four still pictures of star/shard.js, for where nothing can or should move, for the picture a person keeps, and the sheet of all four.
// Needs the npm package `gl` (an offscreen WebGL) from a folder of its own, so it is no part of the site:  xvfb-run -a node scripts/star/shards.mjs /path/with/gl star/shard [sheet.png]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { shardGL, turn, POSE, STILL } from '../../star/shard.js'; import { AURAS } from '../../star/aura.js';
const [from, dir, sheet] = process.argv.slice(2), createGL = createRequire(path.resolve(from) + '/')('gl'), N = 640, SS = 3;
function still(kind, n, a = [0, 0]) {
  const W = n * SS > 1920 ? 1920 : n * SS, gl = createGL(W, W, { preserveDrawingBuffer: true, premultipliedAlpha: true }), S = shardGL(gl); if (!S.ready(true)) throw new Error(S.why()); S.kind(kind); S.draw({ w: W, h: W, rot: turn(POSE[kind][0] + a[0], POSE[kind][1] + a[1]), t: 3 });
  const px = new Uint8Array(W * W * 4); gl.readPixels(0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, px); const q = createCanvas(W, W), y = q.getContext('2d'), im = y.createImageData(W, W);
  for (let r = 0; r < W; r++) for (let m = 0; m < W; m++) { const s = ((W - 1 - r) * W + m) * 4, d = (r * W + m) * 4, al = px[s + 3]; for (let e = 0; e < 3; e++) im.data[d + e] = al ? Math.min(255, px[s + e] * 255 / al) : 0; im.data[d + 3] = al; } y.putImageData(im, 0, 0); gl.getExtension('STACKGL_destroy_context')?.destroy();
  let c = q; for (let w = W; w / 2 >= n; w /= 2) { const h = createCanvas(w / 2, w / 2); h.getContext('2d').drawImage(c, 0, 0, w / 2, w / 2); c = h; } const o = createCanvas(n, n), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n, n); return o;
}
fs.mkdirSync(dir, { recursive: true }); const all = STILL.map((id, k) => { const c = still(k, N), b = c.toBuffer('image/webp', 88); fs.writeFileSync(path.join(dir, id + '.webp'), b); const t = createCanvas(160, 160), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; const h = createCanvas(320, 320); h.getContext('2d').drawImage(c, 0, 0, 320, 320); tx.drawImage(h, 0, 0, 160, 160); const tb = t.toBuffer('image/webp', 88); fs.writeFileSync(path.join(dir, id + '-s.webp'), tb); console.log(id, b.length, tb.length); return c; });
if (sheet) {
  for (const f of fs.readdirSync('star/fonts')) if (/^dg-gothic-\d+\.woff2$/.test(f)) GlobalFonts.registerFromPath('star/fonts/' + f, 'DGG' + f.match(/\d+/)[0]);
  const W = 2160, H = 1080, c = createCanvas(W, H), x = c.getContext('2d'), names = ['진주', '노을', '오로라', '쌍무지개']; const b = x.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#0B0F33'); b.addColorStop(1, '#141A52'); x.fillStyle = b; x.fillRect(0, 0, W, H);
  STILL.forEach((id, k) => { const cx = W * (k + 0.5) / 4, tint = ['210,190,235', '255,120,150', '80,230,210', '200,210,255'][k], g = x.createRadialGradient(cx, 430, 20, cx, 430, 330); g.addColorStop(0, `rgba(${tint},.30)`); g.addColorStop(1, `rgba(${tint},0)`); x.fillStyle = g; x.fillRect(cx - 330, 100, 660, 660); x.drawImage(all[k], cx - 280, 150, 560, 560);
    x.textAlign = 'center'; x.fillStyle = '#FFF8E6'; x.font = '64px DGG900'; x.fillText(names[k], cx, 840); x.fillStyle = '#C9CDF2'; x.font = '40px DGG700'; x.fillText(AURAS[k].pct + '%', cx, 906); });
  fs.writeFileSync(sheet, c.toBuffer('image/png'));
}
