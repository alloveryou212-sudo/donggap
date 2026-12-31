// Draws the little mom's four faces big and at their real size, to look at before a browser run. usage: node scripts/dj/faces.mjs <out.png>
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
await import('../../dj/art.js');
const A = globalThis.DJART; A.setActor('kkoma');
const cv = createCanvas(900, 300), c = cv.getContext('2d'); c.fillStyle = A.PAPER; c.fillRect(0, 0, 900, 300);
['ask', 'poke', 'hit', 'pat'].forEach((m, i) => { c.save(); c.translate(20 + i * 220, 20); A.face(c, m, 200); c.restore(); c.save(); c.translate(60 + i * 220, 215); c.scale(3, 3); A.face(c, m, 39); c.restore(); });
fs.writeFileSync(process.argv[2] || 'out/dj-faces.png', cv.toBuffer('image/png'));
