// 「등짝」: a still picture of the first screen, to judge where the little mom stands beside the capture. usage: node scripts/dj/mock-first.mjs out.png [scale dx dy turn pose]
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'; import fs from 'node:fs';
await import('../../dj/art.js'); const A = globalThis.DJART;
GlobalFonts.registerFromPath('fonts-src/Pretendard-Medium.woff2', 'DJ Sans'); GlobalFonts.registerFromPath('fonts-src/Pretendard-Bold.woff2', 'DJ Sans'); GlobalFonts.registerFromPath('fonts-src/Pretendard-Black.woff2', 'DJ Sans');
const F = { sans: '"DJ Sans", sans-serif', serif: 'serif' };
const K = 3, W = 390, H = 664, cv = createCanvas(W * K, H * K), x = cv.getContext('2d'); x.scale(K, K); x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, W, H);
const CW = 200, CH = 266, cx = (W - CW) / 2, cy = 198;
const [k, dx, dy, rot, pose] = process.argv.slice(3).map((v, i) => (i === 4 ? v : +v));
x.save(); x.translate(cx, cy); x.shadowColor = 'rgba(20,19,18,.18)'; x.shadowBlur = 24; x.shadowOffsetY = 10; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, CW, CH, 14); x.fill(); x.shadowColor = 'transparent';
x.beginPath(); x.roundRect(0, 0, CW, CH, 14); x.clip(); x.scale(CW / 270, CW / 270); A.drawShot(x, 270, 360, { photo: 'sneaker', store: '보기슈즈 공식스토어', title: '데일리 쿠션 스니커즈 화이트 240-280', rate: '4.7', reviews: 1830, price: 89000, was: 109000 }, F); x.restore();
// the little mom: feet near the card's lower right corner
A.setActor('kkoma'); x.save(); x.translate(cx + CW + dx, cy + CH + dy); x.rotate(rot || 0); x.scale(k, k); x.translate(-128, -454); A.actor().draw(x, pose || 'ready', { lag: 0 }); x.restore();
x.fillStyle = '#141312'; x.font = '700 33px serif'; x.fillText('뭐 사려고?', 24, 130);
fs.writeFileSync(process.argv[2], cv.toBuffer('image/png')); console.log('ok');
