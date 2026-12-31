import { createCanvas, GlobalFonts } from '@napi-rs/canvas'; import fs from 'node:fs';
await import('../../dj/art.js'); const A = globalThis.DJART;
GlobalFonts.registerFromPath('fonts-src/Pretendard-Medium.woff2', 'DJ Sans'); GlobalFonts.registerFromPath('fonts-src/Pretendard-Bold.woff2', 'DJ Sans'); GlobalFonts.registerFromPath('fonts-src/Pretendard-Black.woff2', 'DJ Sans');
const F = { sans: '"DJ Sans", sans-serif', serif: 'serif' };
const S = [{ photo: 'sneaker', store: '보기슈즈 공식스토어', title: '데일리 쿠션 스니커즈 화이트 240-280', rate: '4.7', reviews: 1830, price: 89000, was: 109000 }, { photo: 'padding', store: '보기웨어 공식스토어', title: '경량 숏패딩 여성 블랙', rate: '4.8', reviews: 2204, price: 159000, was: 198000, tag: '오늘특가' }, { photo: 'sunscreen', store: '보기뷰티', title: '무기자차 선크림 SPF50+ 50ml', rate: '4.6', reviews: 912, price: 18900 }];
const W = 270, H = 360, k = 3, cv = createCanvas(W * k * 3 + 40, H * k), x = cv.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, cv.width, cv.height);
S.forEach((it, i) => { x.save(); x.translate(i * (W * k + 20), 0); x.scale(k, k); A.drawShot(x, W, H, it, F); x.restore(); });
fs.writeFileSync(process.argv[2] || 'out/samples.png', cv.toBuffer('image/png')); console.log('ok');
