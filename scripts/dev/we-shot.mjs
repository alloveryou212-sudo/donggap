// Dev: pictures of the 우리 나이테 canvas in a few states, to look at the drawing without a browser.
// usage: node scripts/dev/we-shot.mjs <out-dir>
import fs from 'node:fs';
import path from 'node:path';
import { initFonts, ROOT, createCanvas } from '../lib/env.mjs';
import { drawWe, WE_VIEW, WE_WIDE } from '../../src/core/we-draw.js';
initFonts();
const OUT = process.argv[2] || 'out/we'; fs.mkdirSync(OUT, { recursive: true });
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8')), Y0 = 1900, Y1 = S.bark, by = Array.from({ length: Y1 - Y0 + 1 }, () => 0);
for (const n of S.names) if (n.y >= Y0 && n.y <= Y1) by[n.y - Y0]++;
const fam = [['아빠', 1958, ['Michael Jackson', 'LG전자']], ['엄마', 1960, ['The Beatles', '하녀']], ['나', 1984, ['드래곤볼', '유니클로']], ['짝', 1988, ['이웃집 토토로', '시네마 천국']], ['아이', 2016, ['너의 이름은.', '블랙핑크']]].map(([who, y, names]) => ({ who, y, names, w: 1 }));
const states = {
  intro: { people: [], colour: 1, sheen: 0.6 },
  half: { people: [{ ...fam[2], w: 0.5 }], colour: 0.5, sheen: 1.4, armOn: 0.5, armYear: 1984 },
  one: { people: [fam[2]], colour: 0, sheen: 2.2, armOn: 1, armYear: 1984 },
  five: { people: fam, colour: 0, sheen: 3, armOn: 1, armYear: 2016 },
  // the needle: passing over 1994 with a finger, set down on 1994 (its ring open), set down beside a family, and on the tree in its colours
  hot: { people: fam, colour: 0, sheen: 3, armOn: 1, armYear: 1994, hot: { y: 1994, a: 1 } },
  hotBlack: { people: fam, colour: 0, sheen: 3, armOn: 1, armYear: 1973, hot: { y: 1973, a: 1 } },
  probe: { people: [...fam, { who: '', y: 1994, w: 1, ghost: true, probe: true, names: ['중경삼림', '프렌즈'] }], colour: 0, sheen: 3, armOn: 1, armYear: 1994 },
  probeBlack: { people: [...fam, { who: '', y: 1972, w: 1, ghost: true, probe: true, names: ['대부', '유재석'] }], colour: 0, sheen: 3, armOn: 1, armYear: 1972 },
  probeAlone: { people: [{ who: '', y: 1997, w: 1, ghost: true, probe: true, names: ['넷플릭스', '원피스'] }], colour: 1, sheen: 0.6, armOn: 1, armYear: 1997 },
  hotAlone: { people: [], colour: 1, sheen: 0.6, armOn: 1, armYear: 1950, hot: { y: 1950, a: 1 } },
  // 이어 심는 나무: a tree that came with a place kept empty, the place narrowing as a year is typed, the light on its way, the two rings joined
  seat: { people: [fam[2]], colour: 0, sheen: 2.2, armOn: 1, armYear: 1984, seat: { a: 1941, b: 1941, al: 1, label: '엄마 자리' } },
  seatCentury: { people: [fam[2]], colour: 0, sheen: 2.2, armOn: 1, armYear: 1984, seat: { a: 1900, b: 1999, al: 1, label: '엄마 자리' } },
  seatDecade: { people: [fam[2]], colour: 0, sheen: 2.2, armOn: 1, armYear: 1984, seat: { a: 1960, b: 1969, al: 1, label: '엄마 자리' } },
  front: { people: [fam[2], fam[1]], colour: 0, sheen: 2.6, armOn: 1, armYear: 1960, spans: [[1960, 1971]], fronts: [{ f: 1971, al: 1 }] },
  joined: { people: [fam[2], fam[1]], colour: 0, sheen: 3, armOn: 1, armYear: 1960, spans: [[1960, 1984]], pulse: [{ y: 1984, a: 1 }, { y: 1960, a: 0.6 }] },
  two: { people: [fam[2], fam[1]], colour: 0, sheen: 3, armOn: 1, armYear: 1960, spans: [[1960, 1984]] },
  fiveWash: { people: fam, colour: 0, sheen: 3, armOn: 1, armYear: 2016, spans: [[1958, 2016]] },
  eight: { people: [...fam, { who: '할머니', y: 1932, w: 1 }, { who: '동생', y: 1988, w: 1 }, { who: '친구', y: 1992, w: 1 }, { who: '조카', y: 2021, w: 1 }], colour: 0, armOn: 1, armYear: 2021 },
};
for (const [vn, V] of [['', WE_VIEW], ['-wide', WE_WIDE]]) for (const [name, st] of Object.entries(states)) {
  const sc = 2, c = createCanvas(V.W * sc, V.H * sc), ctx = c.getContext('2d'); ctx.scale(sc, sc);
  drawWe(ctx, { ...V, Y0, Y1, by, ...st });
  fs.writeFileSync(path.join(OUT, name + vn + '.png'), c.toBuffer('image/png'));
}
console.log('ok', OUT);
