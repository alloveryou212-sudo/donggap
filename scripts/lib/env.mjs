// Node side of the kit: the original font files measure the type; the web gets renamed subsets of the same outlines.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setFamilies } from '../../src/core/kit.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let ready = false;
export function initFonts() {
  if (ready) return; ready = true;
  const dir = path.join(ROOT, 'fonts-src');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.woff2'))) if (!GlobalFonts.registerFromPath(path.join(dir, f))) throw new Error('font not registered: ' + f);
  setFamilies({ gothic: 'Pretendard', serif: '"Noto Serif KR"', digits: '"Sofia Sans Extra Condensed"' });
}
export function measureCtx() { initFonts(); return createCanvas(8, 8).getContext('2d'); }
export { createCanvas };
