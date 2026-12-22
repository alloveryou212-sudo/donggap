import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
for (const f of fs.readdirSync('fonts-src').filter((x) => x.endsWith('.woff2'))) GlobalFonts.registerFromPath('fonts-src/' + f);
console.log(GlobalFonts.families.filter((f) => /Pretendard|Noto Serif|Sofia/.test(f.family)).map((f) => f.family + ':' + f.styles.map((s) => s.weight).join(',')));
const ctx = createCanvas(10, 10).getContext('2d');
for (const font of ['900 34px Pretendard', '700 34px Pretendard', '600 34px Pretendard', '500 34px Pretendard', '900 34px "Noto Serif KR"', '900 34px "Sofia Sans Extra Condensed"', '800 34px "Sofia Sans Extra Condensed"']) { ctx.font = font; console.log(font, ctx.measureText('戊寅 순풍 1998').width.toFixed(2)); }
