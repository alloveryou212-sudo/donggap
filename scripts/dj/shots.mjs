import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
await import('../../dj/art.js'); const A = globalThis.DJART;
for (const [w, f] of [[500, 'dj-sans-500'], [700, 'dj-sans-700'], [900, 'dj-sans-900']]) GlobalFonts.registerFromPath(`dj/fonts/${f}.woff2`, 'DJ Sans');
const F = { sans: '"DJ Sans", sans-serif', serif: 'serif' };
const items = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const k = 3, W = 270, H = 360, n = items.length, cv = createCanvas((W + 16) * n * k, H * k), x = cv.getContext('2d'); x.fillStyle = '#d8d5cf'; x.fillRect(0, 0, cv.width, cv.height);
items.forEach((it, i) => { x.save(); x.translate(i * (W + 16) * k, 0); x.scale(k, k); A.drawShot(x, W, H, it, F, it.o || {}); x.restore(); });
fs.writeFileSync(process.argv[3], cv.toBuffer('image/png'));
