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
  // every file under a family name of its own, "family weight": this canvas chooses a face by family name alone
  const FILES = { 'Pretendard-Black': 'Pretendard 900', 'Pretendard-Bold': 'Pretendard 700', 'Pretendard-SemiBold': 'Pretendard 600', 'Pretendard-Medium': 'Pretendard 500', 'NotoSerifKR-Black.hanja': 'Noto Serif KR 900', 'SofiaSansExtraCondensed-Black': 'Sofia Sans Extra Condensed 900', 'SofiaSansExtraCondensed-ExtraBold': 'Sofia Sans Extra Condensed 800' };
  for (const [f, alias] of Object.entries(FILES)) if (!GlobalFonts.registerFromPath(path.join(dir, f + '.woff2'), alias)) throw new Error('font not registered: ' + f);
  setFamilies({ gothic: 'Pretendard', serif: 'Noto Serif KR', digits: 'Sofia Sans Extra Condensed', perWeight: true });
}
export function measureCtx() { initFonts(); return createCanvas(8, 8).getContext('2d'); }
export { createCanvas };
