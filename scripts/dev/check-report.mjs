// Dev: the real-browser check, written out as a page to read. Reads the report.json that scripts/dev/browser-check.mjs leaves
// (the workflow .github/workflows/check.yml puts it on the branch `checks`) and writes docs/browser-check.md:
// which browsers opened the site, how many checks each passed, what was measured on the first screen, and every check by name.
// usage: node scripts/dev/check-report.mjs <report.json> [out.md]
import fs from 'node:fs';
const R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), OUT = process.argv[3] || 'docs/browser-check.md';
const NAME = { iphone: '아이폰 크기 (WebKit, 터치)', android: '안드로이드 크기 (Chromium, 터치)', se320: '작은 휴대폰 (WebKit, 터치)', desk1440: 'PC (Chromium)', ff1280: 'PC (Firefox)' };
const devs = Object.keys(R.checks), find = (dev, re) => R.checks[dev].find((c) => re.test(c.name)), kst = new Date(new Date(R.when).getTime() + 9 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
const total = devs.reduce((a, d) => a + R.checks[d].length, 0), passed = devs.reduce((a, d) => a + R.checks[d].filter((c) => c.pass).length, 0);
let md = `# 실제 브라우저로 열어 확인한 것\n\n\`.github/workflows/check.yml\`이 지은 사이트를 실제 브라우저(WebKit, Chromium, Firefox)로 열어, 눌러 보고 재어 본 결과입니다. 점검 코드는 \`scripts/dev/browser-check.mjs\`이고, 이 글은 그 결과 파일(\`report.json\`)에서 \`node scripts/dev/check-report.mjs\`로 만들었습니다.\n\n- 확인한 때: ${kst} (KST)\n- 확인한 커밋: \`${String(R.commit).slice(0, 7)}\`\n- 결과: 다섯 화면에서 항목 ${total}개 가운데 ${passed}개 통과\n\n`;
md += `| 화면 | 브라우저와 크기 | 통과 / 항목 |\n|---|---|---:|\n`;
for (const d of devs) md += `| ${NAME[d] || d} | ${R.browsers[d] || ''} | ${R.checks[d].filter((c) => c.pass).length} / ${R.checks[d].length} |\n`;
// the first screen: where the question, the year field and the tree stand
md += `\n## 첫 화면에서 잰 자리\n\n처음 연 화면에서 물음("몇 년생이세요?") 아래의 해 넣는 칸과 나무가 어디에 놓이는지 잰 값입니다(px, 화면 맨 위가 0).\n\n| 화면 | 화면 높이 | 해 넣는 칸 (위~아래) | 나무 (위~아래) | 해 넣는 칸이 첫 화면 안 | 가로 넘침 |\n|---|---:|---|---|---|---|\n`;
for (const d of devs) { const c = find(d, /first page opens on the tree/); if (!c || !c.got) continue; const g = c.got; md += `| ${NAME[d] || d} | ${g.fold} | ${g.field[0]}~${g.field[1]} | ${g.canvas[0]}~${g.canvas[1]} | ${g.field[1] <= g.fold ? '예' : '아니오'} | ${g.sideways ? '있음' : '없음'} |\n`; }
md += `\n## 글자와 누르는 자리\n\n첫 화면의 글자를 모두 읽어 가장 작은 것을, 버튼과 캡슐 링크와 해 넣는 칸을 모두 재어 가장 낮은 것과 가장 좁은 것을 적었습니다.\n\n| 화면 | 너비 | 본문 글자 | 가장 작은 글자 | 잰 누르는 자리 | 가장 낮은 것 | 가장 좁은 것 | 가로 넘침 |\n|---|---:|---:|---:|---:|---:|---:|---|\n`;
for (const d of devs) { const c = find(d, /휴대폰 마감: the smallest letters/); if (!c || !c.got) continue; const g = c.got, r1 = (x) => Math.round(x * 10) / 10; md += `| ${NAME[d] || d} | ${g.width}px | ${r1(g.base)}px | ${r1(g.minFont)}px | ${g.pressed}개 | ${g.smallestPress && g.smallestPress[0] ? r1(g.smallestPress[0].h) + 'px' : ''} | ${g.narrowestPress && g.narrowestPress[0] ? r1(g.narrowestPress[0].w) + 'px' : ''} | ${g.sideways ? '있음' : '없음'} |\n`; }
md += `\n## 항목 하나하나\n\n화면마다 같은 순서로 확인했습니다. 이름은 점검 코드에 적힌 그대로입니다.\n`;
for (const d of devs) { md += `\n### ${NAME[d] || d}: ${R.checks[d].filter((c) => c.pass).length} / ${R.checks[d].length}\n\n`; for (const c of R.checks[d]) md += `- ${c.pass ? '통과' : '**실패**'}: ${c.name.replace(/\|/g, '/')}\n`; }
if (R.notes && R.notes.length) md += `\n## 이 점검이 보지 못하는 것\n\n- 점검에 쓰는 WebKit은 휴대폰 크기의 창과 터치를 쓰는 리눅스판입니다. 아이폰 사파리에 가깝지만 화면 자판과 iOS 공유 창은 없습니다.\n- 카카오톡 대화방이 링크를 실제로 어떻게 보여 주는지는 공개 사이트에 올린 뒤에만 볼 수 있습니다.\n`;
fs.writeFileSync(OUT, md); console.log(`${OUT}: ${devs.length} screens, ${passed}/${total}`);
