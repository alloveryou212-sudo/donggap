// Draws shop pages of a shop that does not exist, full phone size, to try the reading of captures on.
// usage: node scripts/dj/ocr-shots.mjs <out dir>   (writes NN-name.png and truth.json). These are drawn screens, not real captures.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
await import('../../dj/art.js'); const A = globalThis.DJART;
for (const f of ['dj-sans-500', 'dj-sans-700', 'dj-sans-900']) GlobalFonts.registerFromPath(`fonts-src/${f === 'dj-sans-500' ? 'Pretendard-Medium' : f === 'dj-sans-700' ? 'Pretendard-Bold' : 'Pretendard-Black'}.woff2`, 'DJ Sans');
const F = { sans: '"DJ Sans", sans-serif', serif: 'serif' };
const out = process.argv[2] || 'out/ocr-shots'; fs.mkdirSync(out, { recursive: true });
const T = [
  // [truth name, title on the page, price, style, set]
  ['운동화', '남성 쿠션 러닝화 경량 운동화 화이트 270', 89000, '', 'dev'], ['패딩', '여성 경량 숏패딩 구스다운 블랙 M', 159000, 'dark', 'dev'], ['청바지', '와이드 데님 팬츠 중청 30', 49900, 'tall', 'dev'],
  ['가방', '데일리 나일론 백팩 15인치 노트북 수납', 67000, 'order', 'dev'], ['선크림', '무기자차 선크림 SPF50+ 50ml 1+1', 23800, '', 'dev'], ['영양제', '멀티비타민 미네랄 90정 3개월분', 32000, 'dark', 'dev'],
  ['에어프라이어', '대용량 에어프라이어 5.5L 올스텐 바스켓 블랙', 129000, '', 'dev'], ['러닝머신', '접이식 러닝머신 가정용 저소음 충격 흡수', 459000, 'tall', 'dev'], ['책', '소설 베스트셀러 양장본 도서', 16800, '', 'dev'],
  ['피규어', '한정판 피규어 1/7 스케일 예약 판매', 198000, 'dark', 'dev'], ['숙소', '오션뷰 호텔 디럭스 더블 조식 포함 1박', 210000, 'order', 'dev'], ['이어폰', '무선 블루투스 이어폰 노이즈캔슬링', 79000, '', 'dev'],
  ['구두', '남성 소가죽 페니 로퍼 브라운 265', 119000, '', 'test'], ['코트', '울 혼방 더블 롱코트 차콜 L', 189000, 'dark', 'test'], ['원피스', '플라워 쉬폰 롱 원피스 아이보리', 54000, 'tall', 'test'],
  ['지갑', '소가죽 슬림 카드지갑 네이비', 39000, 'order', 'test'], ['샴푸', '약산성 탈모 완화 샴푸 1000ml', 21900, '', 'test'], ['과자', '초코 쿠키 대용량 과자 박스 24입', 12900, 'dark', 'test'],
  ['공기청정기', '공기청정기 18평형 H13 필터 저소음', 219000, '', 'test'], ['캠핑 장비', '원터치 텐트 4인용 방수 캠핑', 139000, 'tall', 'test'], ['모니터', '27인치 QHD 게이밍 모니터 165Hz', 289000, '', 'test'],
  ['앨범', '정규 3집 앨범 포토북 버전 예약', 18500, 'dark', 'test'], ['공연 표', '뮤지컬 티켓 R석 2매 주말 공연', 280000, 'order', 'test'], ['치킨', '후라이드 치킨 한 마리 + 콜라 1.25L', 21000, '', 'test'],
];
const truth = [];
T.forEach(([name, title, price, style, set], i) => {
  const W = 390, k = 3, tall = style === 'tall', H = tall ? Math.round(1100 * W / 300) : 844, cv = createCanvas(W * k, H * k), x = cv.getContext('2d'); x.scale(k, k);
  const it = { photo: 'box', store: '보기상점 공식스토어', title, rate: '4.' + (5 + i % 5), reviews: 300 + i * 137, price, was: Math.round(price * 1.18 / 100) * 100 };
  const o = { dark: style === 'dark', kind: style === 'order' ? 'order' : undefined };
  if (tall) A.drawShotTall(x, W, F, it, o); else A.drawShot(x, W, H, it, F, o);
  const file = `${String(i + 1).padStart(2, '0')}-${set}.png`; fs.writeFileSync(`${out}/${file}`, cv.toBuffer('image/png')); truth.push({ file, name, title, price, style: style || 'light', set, src: 'drawn' });
});
fs.writeFileSync(`${out}/truth.json`, JSON.stringify(truth, null, 1)); console.log(truth.length, 'drawn shop pages in', out);
