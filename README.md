# 동갑내기 同甲

AI가 이번 주에 추천한 이름을 태어난 해의 나이테에 세웁니다. 같은 나이테에 선 이름이 동갑입니다.

- 테 하나가 한 해입니다. 테의 색은 그 해의 천간(오행)이고, 두께는 그 해에 태어나 이번 주에도 AI가 추천한 이름의 수입니다.
- 몇 년생인지 넣으면 그 해의 나이테가 열리고, 나와 동갑인 영화, 책, 게임, 사람, 회사가 가나다순으로 섭니다.
- 열두 해마다 띠동갑, 예순 해면 환갑입니다. 분야마다 이름의 절반이 들어온 "한가운데 나이테"로 추천의 나이를 읽습니다.

출처: GenRank.com. 순위는 AI가 답에서 얼마나 자주 추천했는지를 센 것이고, 품질이나 판매 순위가 아닙니다.

## 어떻게 돌아가나

```
GenRank API ──► scripts/fetch-genrank.mjs ──► data/cache/weeks/{주}.json      이번 주 순위 (분야마다 한 번 호출)
Wikidata    ──► scripts/match-years.mjs   ──► data/cache/years.json          이름마다 태어난 해와 근거 항목
                                              data/site.json                 사이트가 읽는 한 벌
                    scripts/build.mjs     ──► dist/                          정적 사이트 (HTML, 글꼴, 카드 그림)
```

- **매주 새로 받기.** `.github/workflows/weekly.yml`이 매일 03:30(KST)에 돕니다. 이 작업은 받아서 저장소에 적어 두기만 하고, 사이트를 내보내는 작업(`scripts/ci/pages.yml`)은 따로 있습니다. GenRank의 새 측정(일요일)이 끝났으면 그 주를 통째로 받고, 아니면 아직 해를 못 찾은 이름만 이어서 찾습니다. 받은 것은 `data/cache/`에 커밋해 두므로 같은 주를 두 번 받지 않습니다.
- **API 키는 저장소 비밀값** `GENRANK_API_KEY`로만 들어갑니다. 코드, 로그, 사이트 어디에도 쓰이지 않고, 브라우저는 API를 부르지 않습니다. 사이트는 지어 둔 정적 파일입니다.
- **첫 HTML에 모든 글자가 있습니다.** 화면은 SVG이고, 글자 한 자마다 자리와 기울기를 빌드 때 계산해 넣습니다(`src/core/svgctx.js`). 그래서 휜 글자가 어느 브라우저에서나 같은 자리에 놓이고, 검색에도 그대로 읽힙니다.
- **글꼴은 쓰인 글자만.** `scripts/fonts.py`가 사이트에 실제로 쓰인 글자만 남겨 글꼴을 줄입니다.

## GenRank API에서 쓰는 경로 (v2, GET만)

| 경로 | 쓰임 |
|---|---|
| `/runs?language=ko` | 가장 최근에 끝난 측정 주(`week_start`) 확인 |
| `/categories?language=ko` | 분야 목록. `data/kinds.json`의 규칙에 맞는 분야만 읽음 |
| `/categories/{key}/rankings?language=ko&week=…&limit=50` | 분야별 이번 주 순위 (이름, 순위, 지난주 순위) |
| `/entities/{id}?language=ko` | 해를 못 찾은 이름에 한해 별칭과 누리집을 받아 한 번 더 찾음 (하루 200개까지) |

호출은 2초에 한 번을 넘지 않고, 남은 하루 한도를 응답 헤더에서 읽어 모자라면 멈췄다가 다음 날 잇습니다.

## 태어난 해를 찾는 법

`scripts/match-years.mjs`와 `data/kinds.json`에 있습니다.

1. 이름(과 별칭)을 Wikidata에서 한국어와 영어로 찾습니다. 표제나 별칭이 이름과 같은 항목만 남깁니다.
2. 분야에 맞는 종류만 남깁니다. 영화 순위의 "기생충"은 영화여야 합니다(하위 종류 포함).
3. 남은 것 가운데 가장 널리 알려진 항목(사이트 링크 수)을 고릅니다.
4. 종류마다 "태어난 해"가 다릅니다. 사람은 출생, 모임과 회사는 설립, 영화와 게임은 가장 이른 공개일, 방송은 첫 방송.
5. 찾지 못한 이름은 나이테에 세우지 않고, 몇 개인지 "만든 방법" 쪽에 밝힙니다. 직접 확인한 해는 출처와 함께 `data/overrides.json`에 적을 수 있습니다.

## 직접 돌려 보기

```bash
npm ci
python3 -m pip install fonttools brotli

export GENRANK_API_KEY=...        # https://www.genrank.com/api-key 에서 발급 (저장소에는 비밀값으로만)
node scripts/fetch-genrank.mjs    # 이번 주 순위 받기
node scripts/match-years.mjs      # 태어난 해 맞추기
node scripts/build.mjs            # dist/ 에 사이트 짓기
npx serve dist                    # 또는 아무 정적 서버

npm run preview                   # 사이트 전체를 한 쪽으로 묶은 미리보기 (preview/)
npm test                          # 미리보기를 흉내 낸 화면에서 눌러 보는 시험: 해 입력, 모든 쪽의 모든 링크
```

`SITE_URL`을 주면 canonical 주소와 `sitemap.xml`이 함께 나옵니다. `--no-images`는 카드와 미리보기 그림을 건너뜁니다.

## 폴더

```
src/core/        그리는 코드: 간지와 색(ganzhi.js), 나이테와 결을 따르는 글자(kit.js), SVG로 쓰기(svgctx.js), 화면들(screens/)
src/client/      브라우저에서 더하는 것: 해 입력, 나이테를 건널 때의 미끄러짐, 카드 공유
src/pages/       글로 된 쪽 (만든 방법)
scripts/         받기, 해 맞추기, 짓기, 글꼴 줄이기
data/kinds.json  읽을 분야와 종류별 규칙
fonts-src/       글꼴 원본과 라이선스
```

## 도구와 글꼴

- 조사, 개념, 디자인, 코드, 글을 AI 도구 Claude Duet(Anthropic)으로 만들었습니다. 사람은 방향을 정하고, 안을 고르고, 확정했습니다.
- 글꼴: Pretendard(길형진), Noto Serif KR(Adobe와 Google), Sofia Sans Extra Condensed(The Sofia Sans Project Authors). 모두 SIL Open Font License 1.1. 사이트에는 쓰인 글자만 남기고 이름을 바꾼 파일(DG Gothic, DG Serif, DG Digits)이 나갑니다. 라이선스 원문은 `fonts-src/`에 있습니다.
- 자료: 순위는 GenRank.com, 태어난 해는 Wikidata(CC0).
