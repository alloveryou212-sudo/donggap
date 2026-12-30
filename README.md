# 동갑내기 同甲: 스무 살을 트는 판

태어난 해를 넣으면 살아온 해만큼 나이테가 선 판이 돌고, 바늘이 스무 살에서 멈춥니다. 그 테 위에는 그해에 나온 것 가운데 **AI가 이번 주에도 추천하는 이름**이 섭니다.

- 사이트: https://alloveryou212-sudo.github.io/donggap/
- 출처: [GenRank.com](https://www.genrank.com/ko-kr) (이름과 AI 추천 순위), 위키데이터(나온 해)
- GenRank.com 개발·영상 공모전 2027, 개발 트랙 출품작

## 1. 무엇을 하는 곳인가요

1. **몇 년생이세요?** 해를 넣으면 가운데가 태어난 해, 바깥으로 한 테가 한 살인 판이 생깁니다. 바늘이 0살부터 훑어 스무 살에서 멈춥니다.
2. **스무 살이던 해에 나온 것.** 1984년생이면 2004년입니다. 그해에 개봉하고 발매되고 출시된 것 가운데 AI가 지금도 추천하는 이름이 그 테에 섭니다. 판을 짚거나 손잡이를 밀면 다른 나이로 갑니다.
3. **엄마의 스무 살은 몇 개일까요.** 1960년생의 스무 살(1980년)에 나온 이름은 6개뿐이고, 1984년생의 스무 살에는 60개입니다. AI가 덜 아는 엄마의 스무 살은 엄마가 압니다. 그래서 묻습니다.
4. **묻고, 적고, 돌려받습니다.** "엄마에게 스무 살 묻기"를 누르면 엄마의 판이 링크로 갑니다. 엄마가 그때 좋아한 것을 적으면 그 말이 판 위에 올라가고, 링크로 돌아와 내 판 옆에 남습니다.
5. **다시 올 까닭.** 날마다 내 판의 다른 해를 틀어 주고(오늘의 테), 일요일마다 순위가 바뀌면 내 판에 새로 선 이름을 알려 줍니다.

## 2. 실행 방법

Node 20 이상이면 됩니다.

```bash
npm install
npm start          # http://localhost:4173/ 에서 site/ 를 그대로 엽니다
npm test           # 화면을 한 걸음씩 따라가는 시험 (test/test.cjs)
```

`site/` 폴더가 서비스되는 사이트 그대로입니다. 빌드 없이 열립니다.

이번 주 자료로 쪽을 다시 만들려면(파이썬 3과 `pip install fonttools brotli pillow` 필요):

```bash
npm run build      # build.mjs: data/site.json 에서 site/data.json, 해마다의 쪽, 링크 그림을 다시 만듭니다
```

GenRank에서 새 주의 순위를 받아 오려면 API 키가 필요합니다. 키는 저장소에 올리지 않고, GitHub Actions의 secret(`GENRANK_API_KEY`)으로만 씁니다.

```bash
GENRANK_API_KEY=... npm run data     # scripts/fetch-genrank.mjs, scripts/match-years.mjs
```

## 3. GenRank API를 어디에 어떻게 쓰나요

모두 `scripts/fetch-genrank.mjs` 한 파일에서 부릅니다. 주소는 `https://www.genrank.com/api/v2` 아래입니다.

| 경로 | 읽는 것 | 쓰는 곳 |
| --- | --- | --- |
| `GET /runs` | 새 주의 측정이 나왔는지 | 새 주가 없으면 아무것도 다시 읽지 않습니다 |
| `GET /categories` | 분야 목록 | 읽을 분야를 고릅니다 |
| `GET /categories/{key}/rankings` | 분야마다 이번 주 AI 추천 순위 | 판에 서는 이름과 순위, 지난주와 견준 변화 |
| `GET /entities/{id}` | 이름의 소개 | 같은 이름이 여럿일 때 맞는 것을 고릅니다 |

화면에서는 이름마다 출처가 바로 옆에 있습니다. 이름을 누르면 GenRank의 그 이름 쪽(`/ko-kr/e/{slug}`), 순위를 누르면 GenRank의 그 분야 순위(`/ko-kr/c/{key}`), "해의 근거"를 누르면 그 해를 읽어 온 위키데이터 항목이 열립니다(`site/record.js`의 `rowInner`).

## 4. 어디를 보면 되나요

| 보고 싶은 것 | 파일 |
| --- | --- |
| 휴대폰, 태블릿, PC 배치 | `site/style.css` 끝의 `@media (max-width: 359px)`, `@media (min-width: 600px)`, `@media (min-width: 900px)` |
| 쪽을 만드는 코드 | `build.mjs`의 `page()`. `site/index.html`을 틀로 해마다 제목, 설명, 주소, 링크 그림이 다른 쪽을 씁니다 |
| 만들어진 쪽 | `site/y/1984/index.html`(1984년생의 판), `site/ask/1960/index.html`(1960년생이 스무 살을 질문받는 쪽). 234쪽이 저장소에 그대로 있습니다 |
| 판을 그리는 코드 | `site/record.js`의 `inner()`. 화면, 링크 그림, 만들어진 쪽이 같은 함수를 씁니다 |
| 느린 응답, 받지 못함, 빈 해 | `site/app.js`의 `load()`와 `showState()`, `say()`의 가장 가까운 해 버튼 |
| 새 주, 새해가 와도 | `test/test.cjs`는 숫자를 자료에서 세어 견주고 화면의 시계를 자료의 주에 맞춥니다. 꾸민 다음 주, 새 이름이 없는 주, 1월 1일로 돌려 봐도 통과합니다. 1월 1일에는 `build.mjs`가 한 해를 더한 쪽을 만들고, 아직 없는 해의 주소는 `site/404.html`이 첫 화면으로 이어 줍니다 |
| 다시 올 까닭 | `site/app.js`의 `ageOfTheDay()`(오늘의 테), `showWeek()`(이번 주 새로 선 이름), `keepRecord()`(받아 둔 판) |
| 링크 그림 | `site/og/1984.png`. `build.mjs`의 `picture()`가 그립니다 |
| 실제 브라우저 점검 | `test/shots.mjs`. WebKit과 Chromium, 다섯 화면 크기. 결과 사진은 `docs/` |
| 검색에 읽히는 것 | 쪽마다 다른 제목, 설명, 주소(`canonical`), 링크 그림, 이름 목록(`application/ld+json`의 ItemList). `build.mjs`의 `page()`와 `listForSearch()`. `site/sitemap.xml`에 236쪽 |
| 시연 영상을 찍는 코드 | `test/video.mjs`. 실제 브라우저에서 사이트를 한 장면씩 찍습니다 |

## 화면

실제 브라우저(WebKit, Chromium)에서 찍은 사진입니다. 다섯 화면 크기(320, 360, 390, 768, 1440px)에서 27가지씩 135개 점검을 통과했습니다: 옆으로 넘침 0, 글자 12px 이상, 누르는 곳 44px 이상. 잰 값은 `docs/browser-check.json`에 있습니다.

| 처음 | 스무 살 | 엄마의 스무 살 | 엄마가 적은 말 |
| --- | --- | --- | --- |
| ![첫 화면](docs/phone-first.jpg) | ![1984년생의 스무 살](docs/phone-twenty.jpg) | ![엄마의 스무 살과 내 스무 살](docs/phone-mother.jpg) | ![엄마가 적은 말이 판 위에](docs/phone-written.jpg) |

| 받아 둔 판 | 자료를 못 받았을 때 | 320px 휴대폰 | 태블릿 |
| --- | --- | --- | --- |
| ![받아 둔 판](docs/phone-kept.jpg) | ![다시 받기](docs/phone-no-data.jpg) | ![320px](docs/phone-320.jpg) | ![태블릿](docs/tablet-twenty.jpg) |

![PC 화면](docs/desktop-twenty.jpg)

## 5. 이 판에서만 보이는 것

2026년 12월 27일 주의 자료로 센 것입니다. 사이트 아래쪽에 매주 다시 세어 적습니다.

- AI가 추천하는 이름 4,183개(작품과 서비스와 단체 3,330개, 사람 853명)에 나온 해를 붙였습니다.
- 스무 살 무렵(열다섯에서 스물다섯) 열한 해에 나온 것 가운데 AI가 지금도 추천하는 이름은 1960년생이 103개, 1984년생이 709개, 가장 많은 1996년생이 1,436개입니다.
- AI가 추천하는 한국 영화 48편 가운데 1998년보다 앞선 영화는 하녀(1960) 한 편입니다.
- 이번 주 순위에 새로 든 이름은 351개, 빠진 이름은 212개입니다.

AI 추천 순위는 AI가 그 이름을 얼마나 앞세워 답하는지를 잰 것입니다. 품질이나 판매 순위가 아닙니다.

## 6. 자료가 흐르는 길

```
GenRank API ──(scripts/fetch-genrank.mjs)──▶ 이번 주 순위
위키데이터 ──(scripts/match-years.mjs)────▶ data/site.json   이름마다 나온 해
data/site.json ──(build.mjs)──────────────▶ site/data.json, site/y/, site/ask/, site/og/
site/ ──(.github/workflows/pages.yml)─────▶ GitHub Pages
```

`.github/workflows/weekly.yml`이 밤마다 새 주가 나왔는지 보고, 나왔으면 위 순서를 돌린 뒤 시험을 통과했을 때만 `site/`를 커밋합니다.

## 7. 폴더

```
site/            서비스되는 사이트 그대로
  index.html     첫 화면 (손으로 씀)
  style.css      배치와 색 (손으로 씀)
  app.js         화면의 동작 (손으로 씀)
  record.js      판 그리기, 이름 줄 (손으로 씀)
  data.json      이번 주 이름 (build.mjs가 씀)
  y/ ask/ og/    해마다의 쪽과 링크 그림 (build.mjs가 씀)
build.mjs        쪽을 만드는 코드
serve.mjs        내 컴퓨터에서 열기
scripts/         GenRank에서 받아 오기, 나온 해 찾기, 글꼴 자르기
data/            주마다 받아 온 자료
test/            시험과 실제 브라우저 점검
```

## 8. 개인 정보

넣은 태어난 해, 받아 둔 판, 마지막으로 온 날은 그 브라우저에만 저장합니다. 서버로 보내지 않고, 방문 기록을 모으는 도구도 쓰지 않습니다. 보내는 링크에는 호칭, 태어난 해, 적은 말만 들어갑니다.

## 9. 만든 도구

화면과 코드와 글은 AI 도구 Claude Duet(Anthropic)과 함께 만들었습니다. 글꼴은 Pretendard, Noto Serif KR, Sofia Sans Extra Condensed를 SIL Open Font License 1.1에 따라 쓰는 글자만 잘라 이름을 바꿔 실었습니다(`fonts-src/`에 원본과 라이선스).
