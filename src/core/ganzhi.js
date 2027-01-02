// 간지: the sixty-year cycle. A year's 천간 gives its colour (오행), its 지지 gives its animal.
// 간지 here follows the solar calendar year, not the lunar new year; the pages say so.
export const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const STEMS_KO = '갑을병정무기경신임계';
export const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
export const BRANCHES_KO = '자축인묘진사오미신유술해';
export const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
export const ELEMENTS = [
  { han: '木', ko: '목', adj: '푸른', why: '나무라 파랑', color: '파랑' },
  { han: '火', ko: '화', adj: '붉은', why: '불이라 빨강', color: '빨강' },
  { han: '土', ko: '토', adj: '노란', why: '흙이라 노랑', color: '노랑' },
  { han: '金', ko: '금', adj: '흰', why: '쇠라 하양', color: '하양' },
  { han: '水', ko: '수', adj: '검은', why: '물이라 검정', color: '검정' },
];
// 군청, 주홍, 황, 뼈, 먹: the five colours of the birthday tree (FAM in star/draw.js), so that every page of the site is one tree
export const PAL = [
  { bg: '#2A4496', fg: '#F3EFE6', name: 'blue' },
  { bg: '#B6432C', fg: '#FBF3EA', name: 'red' },
  { bg: '#DDAE3D', fg: '#17130C', name: 'yellow' },
  { bg: '#E9E4D8', fg: '#17140F', name: 'bone' },
  { bg: '#26231F', fg: '#F1EDE4', name: 'ink' },
];
export const INK = PAL[4].bg, BONE = PAL[3].bg;
const mod = (n, m) => ((n % m) + m) % m;
export function gz(year) {
  const a = year < 0 ? year + 1 : year;      // years before 1 are written as BCE here (-4 is 4 BCE); the cycle counts on without a year 0
  const s = mod(a - 4, 10), b = mod(a - 4, 12), e = Math.floor(s / 2);
  return { year, s, b, e, stem: STEMS[s], branch: BRANCHES[b], ko: STEMS_KO[s] + BRANCHES_KO[b], animal: ANIMALS[b], el: ELEMENTS[e], pal: PAL[e], idx60: mod(a - 4, 60) };
}
const batchim = (ch) => (ch.charCodeAt(0) - 0xac00) % 28 !== 0;
export const eun = (ko) => (batchim(ko) ? '은' : '는');
export const iga = (ko) => (batchim(ko) ? '이' : '가');
const KOR_NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], KOR_ONE = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'], KOR_TEN = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
// 스물여덟 (as a noun: an age) and 스물여덟 번째 (before a counter). They differ at 1-4 and 20.
export const numBare = (n) => (n <= 0 ? '' : n >= 100 ? '백' + numBare(n - 100) : KOR_TEN[Math.floor(n / 10)] + KOR_ONE[n % 10]);      // 백스물하나: one word, as the spelling rules have it (numbers are spaced only at 만)
const adj99 = (n) => (n === 20 ? '스무' : KOR_TEN[Math.floor(n / 10)] + KOR_NUM[n % 10]);
export const numAdj = (n) => (n <= 0 ? '' : n === 1 ? '첫' : n >= 100 ? '백' + (n > 100 ? adj99(n - 100) : '') : adj99(n));
export const numCount = (n) => (n === 1 ? '한' : numAdj(n));      // before 살 or 해: 한 살, 스무 살, 스물한 살 (첫 is only for 번째)
// a year as it is said: 1998년, 33년, 기원전 563년 (never a minus sign)
export const yearKo = (y) => (y < 0 ? `기원전 ${-y}년` : `${y}년`);
