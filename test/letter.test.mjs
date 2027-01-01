// usage: node test/letter.test.mjs
import assert from 'node:assert/strict';
import { MOST, ROOM, cleanWord, cleanName, lengthOf, tooLong, pack, unpack, join, lines, folkKey, folkOf } from '../star/letter.js';
const L = (list, k = 'Q21062263', Y = 2027) => ({ k, Y, list });
const round = (x) => assert.deepEqual(unpack(pack(x)), x);
round(L([{ n: '포동', y: 1995, t: '태어나 줘서 고마워' }]));
round(L([{ n: 'ARMY', y: 2001, t: 'Happy birthday! Thank you for being born 💜' }, { n: 'さくら', y: 1998, t: 'お誕生日おめでとう🎂' }, { n: 'Bulan', y: 2003, t: 'Selamat ulang tahun 👨‍👩‍👧‍👦🇮🇩' }, { n: 'José', y: 1990, t: '¡Feliz cumpleaños! Ação' }, { n: 'سارة', y: 1999, t: 'عيد ميلاد سعيد' }]));
round(L([{ n: '포동', y: 1995, t: '고쳐 쓴 말', r: 3 }, { n: 'ARMY', y: 2001, t: '', a: 12 }, { n: '친구', y: 1999, t: '안녕', a: 9, r: 12 }])); round(L([{ n: '딸', y: 1998, t: '엄마 생일 축하해' }], folkKey('엄마', 1969))); assert.deepEqual(folkOf('f.1969.엄마'), { y: 1969, n: '엄마' });
// what a careless or unkind hand may put in
assert.equal(cleanWord('<img src=x onerror=alert(1)>'), '<img src=x onerror=alert(1)>');      // kept as plain words: the page never reads them as markup
assert.equal(cleanWord('줄\n바꿈\t과\u202E거꾸로\u0000'), '줄 바꿈 과거꾸로'); assert.ok(cleanWord('a' + '\u0301'.repeat(200)).length < 6); assert.equal(cleanWord('\uD83D 안녕'), '안녕'); assert.equal(cleanWord('   '), '');
assert.ok(lengthOf(cleanWord('가'.repeat(200))) === ROOM && lengthOf(cleanWord('a'.repeat(200))) === ROOM && tooLong('가'.repeat(41)) && !tooLong('가'.repeat(40)) && !tooLong('a'.repeat(80)));
assert.equal(cleanWord('👨‍👩‍👧‍👦'.repeat(60)).includes('\uFFFD'), false); assert.ok(cleanWord('👨‍👩‍👧‍👦'.repeat(60)).length <= ROOM * 6); assert.equal(cleanWord('👨‍👩‍👧‍👦'.repeat(20)), '👨‍👩‍👧‍👦'.repeat(20)); assert.ok(tooLong('👨‍👩‍👧‍👦'.repeat(39))); assert.equal(cleanName('민지.2001'), '민지 2001'); assert.equal(cleanName('<b>"이름"</b>'), 'b 이름 /b');
for (const bad of ['', 'zzz', 'a', 'aAAAA', 'b!!!!', 'a' + 'A'.repeat(7000), pack(L([])), pack(L([{ n: '포동', y: 1, t: 'x' }])), pack(L([{ n: '포동', y: 1995, t: 'x' }], 'javascript:1')), pack(L([{ n: '포동', y: 1995, t: 'x' }], 'Q1', 9)), null, undefined]) assert.equal(unpack(bad), null);
// one person, one word; the ninth leaves the first behind
const many = Array.from({ length: 9 }, (_, i) => ({ n: '팬' + i, y: 1990 + i, t: '축하해 ' + i })); assert.equal(unpack(pack(L(many))).list.length, MOST); assert.equal(unpack(pack(L(many))).list[0].n, '팬1');
assert.deepEqual(join(many.slice(0, 2), [{ n: '팬0', y: 1990, t: '다시' }, many[2]]).map((p) => p.t), ['다시', '축하해 1', '축하해 2']);
// lines on the picture
const w = (s) => lengthOf(s) * 10; assert.deepEqual(lines('태어나 줘서 고마워', 75, w), ['태어나 줘서', '고마워']); assert.ok(lines('가'.repeat(40), 95, w).every((l) => w(l) <= 95)); assert.ok(lines('おめでとうございます。', 100, w).every((l) => !/^。/.test(l)));
// how long the link grows
const at = 'https://alloveryou212-sudo.github.io/donggap/g/bts/#w='.length, size = (n, t, nick, years = 1995) => at + pack(L(Array.from({ length: n }, (_, i) => ({ n: nick, y: years + i, t })))).length;
const full = size(8, '가'.repeat(40), '열두글자별명열두글자별명'), emoji = size(8, cleanWord('👨‍👩‍👧‍👦'.repeat(60)), '👩‍🚀👩‍🚀👩‍🚀👩‍🚀'); assert.ok(full < 2000, full);
console.log(`link, in characters: 1 person ${size(1, '태어나 줘서 고마워, 오래 보자', '포동')}, 8 people ${size(8, '태어나 줘서 고마워, 오래 보자', '포동')}, 8 people with the longest Korean words ${full}, 8 in English ${size(8, 'Happy birthday! Thank you for being born', 'Purple')}, 8 with nothing but family emoji ${emoji}`);
