# 동갑내기 同甲

AI가 이번 주에 추천한 영화, 책, 사람, 앱을 태어난 해의 나이테에 세웁니다. 같은 나이테에 선 이름이 동갑(同甲, 같은 갑자)입니다.

- 테 하나가 한 해입니다. 테의 색은 그 해 천간의 오행을 따르고(甲乙 나무 파랑, 丙丁 불 빨강, 戊己 흙 노랑, 庚辛 쇠 하양, 壬癸 물 검정), 두께는 그 해에 태어나 이번 주에도 AI가 추천한 이름의 수입니다.
- 몇 년생인지 넣으면 그 해의 나이테가 열리고, 나와 동갑인 영화, 책, 게임, 사람, 회사가 가나다순으로 섭니다.
- 열두 해마다 띠동갑, 예순 해면 환갑입니다. 열 갈래(영화, 음악, 책, 게임, 방송, 만화, 사람, 회사와 단체, 소프트웨어, 채널)마다 이름을 나이순으로 세웠을 때 딱 중간에 오는 "중간 나이테"로 추천의 나이를 읽습니다.
- 이름으로도, 해로도 찾을 수 있습니다.

출처: GenRank.com. 곁에 적은 순위는 AI가 답에서 추천한 순위이고, 품질이나 판매 순위가 아닙니다.

## 어떻게 돌아가나

```
GenRank API ──► scripts/fetch-genrank.mjs ──► data/cache/weeks/{주}.json      이번 주 순위 (분야마다 한 번 호출, 저장소에는 올리지 않음)
Wikidata, 위키백과 ─► scripts/match-years.mjs ─► data/cache/years.json        이름마다 태어난 해와 근거
data/curated.json (AI가 공개 자료를 열어 읽은 해) ─┤
data/overrides.json (어느 항목인지 못 박거나, 세우지 않기로 한 이름) ─┘
                                              data/site.json                 사이트가 읽는 한 벌
                    scripts/build.mjs     ──► dist/                          정적 사이트 (HTML, 글꼴, 카드 그림, 이름 찾기 색인)
```

- **매주 새로 받기.** `.github/workflows/weekly.yml`이 매일 03:30(KST)에 돕니다. 새 주의 측정이 나왔으면 순위를 받고, 해를 맞추고, 사이트가 지어지는지 확인한 다음에야 데이터를 적습니다. GenRank가 준 응답은 이 저장소의 Actions 캐시에, 사이트가 읽는 한 벌(`data/site.json`)과 Wikidata에서 찾은 답은 저장소에 적습니다. 새 주가 지난 주보다 턱없이 적게 오면(분야나 이름이 70% 아래) 멈추고 지난 주를 그대로 둡니다.
- **내보내기는 따로.** `scripts/ci/pages.yml`은 GitHub Pages로 내보내는 워크플로입니다. 저장소를 공개하고 Pages를 켠 뒤 `.github/workflows/`로 옮겨야 돕니다. 그 전에는 아무것도 내보내지 않습니다.
- **API 키는 저장소 비밀값** `GENRANK_API_KEY`로만 들어갑니다. 코드, 로그, 사이트 어디에도 적혀 있지 않고, 브라우저는 API를 부르지 않습니다. 키가 없는 포크에서는 받기와 맞추기를 건너뜁니다.
- **첫 HTML에 모든 글자가 있습니다.** 화면은 SVG이고, 글자 한 자마다 자리와 기울기를 빌드 때 계산해 넣습니다(`src/core/svgctx.js`). 쪽마다 제목 한 줄(`h1`), 설명, 미리보기 그림, JSON-LD가 따로 있습니다.
- **글꼴은 쓰인 글자만.** `scripts/fonts.py`가 사이트에 실제로 쓰인 글자만 남겨 글꼴을 줄입니다.

## GenRank API에서 쓰는 경로 (v2, GET만)

| 경로 | 쓰임 |
|---|---|
| `/runs?language=ko` | 가장 최근에 끝난 측정 주(`week_start`) 확인 |
| `/categories?language=ko&limit=1000` | 분야 목록. `data/kinds.json`의 규칙에 맞는 분야(콘텐츠, 인물, 단체, 소프트웨어)만 읽음 |
| `/categories/{key}/rankings?language=ko&week=…&limit=50` | 분야별 이번 주 순위, 50위까지. 이름과 순위만 적어 둠 |
| `/entities/{id}?language=ko` | 이름이 같은 다른 것을 가리려고 공식 사이트의 호스트와 종류만 읽음. 하루 예산 안에서, 한 번 읽은 이름은 다시 읽지 않음 |

호출 간격은 응답 헤더가 알려 주는 분당 한도에 맞추고, 하루 한도가 얼마 남지 않으면 멈췄다가 다음 날 잇습니다. 받은 응답은 적어 두고 씁니다.

**응답 원본은 저장소에 올리지 않습니다.** 분야별 순위(`data/cache/weeks/`)와 이름 정보(`data/cache/entities.json`)는 GitHub Actions 캐시에만 두고 다음 실행이 이어서 씁니다. GenRank의 지수를 다시 나눠 주지 않기 위해서입니다. 저장소에는 사이트가 보여 주는 결과인 `data/site.json`(태어난 해를 찾은 이름과 그 이름의 가장 앞선 순위)만 있습니다.

## 태어난 해를 찾는 법

`scripts/match-years.mjs`와 `data/kinds.json`에 있습니다. GenRank의 응답에는 해가 없어서, 공개된 자료 세 군데와 차례로 맞댑니다. 어디서 읽었는지는 이름마다 사이트에 링크로 달려 있습니다.

갈래마다 "태어난 해"가 다릅니다. 영화는 개봉한 해, 책과 만화는 처음 나온 해, 게임은 발매한 해, 방송은 첫 방송을 한 해, 사람과 음악가는 태어난 해, 그룹은 결성한 해, 채널은 시작한 해, 회사와 단체는 세워진 해, 앱은 처음 나온 해(나온 날이 훨씬 뒤에만 적혀 있으면 시작한 해)입니다.

**1. Wikidata**

1. **이름을 읽습니다.** "러브레터 (1995년 영화)"는 이름 "러브레터"와 힌트 1995로 나눕니다. 힌트와 해가 어긋나는 항목은 버립니다. "(리메이크)", "(시즌 4)", "(웹툰)", "(트로트 가수)" 같은 괄호 속 말은 항목이 그 말에 맞아야 합니다.
2. **어느 항목인지 찾습니다.** 위키백과(한국어, 로마자 이름은 영어도)에 이 이름의 문서나 넘겨주기가 있는지 묻고, Wikidata에 이 라벨이나 별칭을 가진 항목을 묻습니다. 위키백과 문서 제목이 가리키는 항목이, 이름만 같은 덜 알려진 항목보다 앞섭니다.
3. **분야에 맞는 종류만 남깁니다.** 영화 순위의 "기생충"은 영화여야 합니다. 사람은 하는 일이 분야와 맞아야 하고(트로트 순위의 이름은 가수여야 합니다), 같은 이름이 여럿인 영화와 방송은 만든 나라가 분야와 어긋나지 않아야 합니다(일본 영화 순위의 "링"은 1998년 일본 영화입니다). 나라와 도시는 단체가 아니고, 게임은 책이 아닙니다.
4. **이름만 같은 것을 가립니다.** GenRank가 알려 주는 공식 사이트와 Wikidata 항목의 공식 사이트가 같으면 그 항목입니다. 다르고 덜 알려진 항목이면 동명이인으로 보고 버립니다. 약자로만 맞는 이름, 본체의 한 부분이나 다음 판(예: 어떤 제품의 요금제, 3판)은 본체의 해를 받지 않습니다.
5. **사람과 그룹은 한 번 더 봅니다.** 위키백과 정보 상자의 해와 Wikidata의 해가 한 해 넘게 다르면 세우지 않습니다. 채널에 만든 사람의 생일을 붙이지 않습니다.
6. **남은 것 가운데 가장 널리 알려진 항목**(사이트 링크 수)을 고릅니다.

**2. 위키백과의 정보 상자**

항목은 맞는데 Wikidata에 날짜가 없으면, 그 항목의 위키백과 문서 머리에 있는 정보 상자를 읽습니다.

**3. AI가 공개 자료를 열어 읽은 해 (`data/curated.json`)**

그래도 해가 없는 이름 가운데 분야마다 순위가 앞선 것은, 공식 사이트, 보도, 사전, 위키백과 문서 같은 공개 자료를 AI가 하나씩 열어 해를 읽고 그 주소를 근거로 적었습니다. 사람이 손으로 한 일이 아닙니다.

- 해는 열어 본 자료에 적혀 있어야 합니다. 기억이나 짐작으로 적지 않고, 확인하지 못하면 세우지 않습니다.
- 사람의 태어난 해는 백과사전이나 본인의 공식 소개에 있을 때만 적습니다.
- 1000년보다 앞선 해는 모두 "무렵"으로 보입니다.

자동으로 읽은 해와 자료에서 읽은 해가 한 해 넘게 다르면 맞추기의 기록에 나란히 적힙니다. 자료에서 읽은 해에 `prefer`가 붙어 있으면 그 해를, 아니면 Wikidata의 날짜, 자료에서 읽은 해, 정보 상자의 순서로 따릅니다.

**찾지 못한 이름과 가릴 수 없는 이름은 세우지 않고**, 몇 개인지 첫 화면과 "만든 방법"에 밝힙니다. 틀린 해보다 빈자리가 낫다고 보았습니다.

## 직접 돌려 보기

```bash
npm ci
python3 -m pip install fonttools brotli pillow   # pillow는 그림을 가볍게 할 때만 씁니다

export GENRANK_API_KEY=...        # https://www.genrank.com/api-key 에서 발급 (저장소에는 비밀값으로만)
node scripts/fetch-genrank.mjs    # 이번 주 순위 받기
node scripts/match-years.mjs      # 태어난 해 맞추기 (--offline: 적어 둔 답으로 data/site.json만 다시 쓰기)
node scripts/build.mjs            # dist/ 에 사이트 짓기 (키 없이도 됩니다: 저장소의 data/site.json으로 짓습니다)
npx serve dist                    # 또는 아무 정적 서버

npm run preview                   # 사이트 전체를 한 묶음으로 만든 미리보기 (preview/)
npm test                          # 미리보기를 흉내 낸 화면에서 눌러 보는 시험: 해 입력, 이름 찾기, 모든 페이지의 모든 링크
node scripts/dev/t_match.mjs      # 해 맞추기 규칙 시험 (가짜 Wikidata 응답으로, 망 없이)
node scripts/dev/t_fetch.mjs      # 받기의 바닥선 시험 (가짜 API 응답으로)
node scripts/dev/t_slide.cjs      # 나이테가 밀려 들어오는 사이에 누른 링크가 그대로 열리는지 (jsdom)
node scripts/dev/video.mjs        # 시연 영상: 사이트를 그리는 같은 코드로 한 장씩 그려 ffmpeg로 묶음
```

실제 브라우저 시험은 GitHub Actions의 `check` 워크플로(손으로만 실행)가 합니다. 지은 사이트를 Chromium, WebKit, Firefox로 열어 휴대폰, 태블릿, PC 크기에서 해 입력, 이름 찾기, 페이지 사이 이동, 키보드 초점, 누를 자리의 크기를 확인하고 화면을 찍습니다.

`SITE_URL`을 주면 canonical 주소, `sitemap.xml`, 절대 주소의 미리보기 그림이 함께 나옵니다. `REPO_URL`을 주면 "만든 방법"에 저장소와 틀린 해를 알리는 곳의 링크가 달립니다. `--no-images`는 카드와 미리보기 그림을 건너뜁니다. `static/`에 둔 파일은 사이트 맨 위에 그대로 복사됩니다(검색 등록용 확인 파일 자리).

### 포크해서 돌리기

1. 저장소 Settings의 Secrets에 `GENRANK_API_KEY`를 넣습니다.
2. Actions에서 `weekly`를 한 번 돌려 데이터를 받습니다.
3. Settings의 Pages에서 Source를 GitHub Actions로 고르고, `scripts/ci/pages.yml`을 `.github/workflows/pages.yml`로 옮깁니다.

## 폴더

```
src/core/           그리는 코드: 간지와 색(ganzhi.js), 나이테와 결을 따르는 글자(kit.js), SVG로 쓰기(svgctx.js), 데이터의 모양(model.js), 화면들(screens/)
src/client/         브라우저에서 더하는 것: 해 입력, 나이테를 건널 때의 미끄러짐, 카드 공유, 이름 찾기
src/pages/          글로 된 페이지 (만든 방법)
scripts/            받기(fetch-genrank), 해 맞추기(match-years), 짓기(build), 글꼴 줄이기(fonts.py)
scripts/lib/        받기와 맞추기가 함께 쓰는 것
scripts/lib-site/   짓기가 쓰는 CSS
scripts/dev/        시험, 미리보기 묶음, 시연 영상
scripts/ci/         GitHub Pages로 내보내는 워크플로 (공개한 뒤 .github/workflows/로 옮김)
.github/workflows/  weekly(매일 새벽 받기와 맞추기), check(실제 브라우저 시험)
data/kinds.json     읽을 분야와 갈래별 규칙
data/curated.json   AI가 공개 자료를 열어 읽은 해와 그 주소
data/overrides.json 어느 항목인지 못 박은 이름과, 가릴 수 없어 세우지 않기로 한 이름
data/cache/         Wikidata와 위키백과에서 찾은 답. 받은 순위도 여기 적히지만 저장소에는 올리지 않음
data/site.json      사이트가 읽는 한 벌
static/             사이트 맨 위에 그대로 복사되는 파일
fonts-src/          줄이기 전의 글꼴과 라이선스. Noto Serif KR은 쓰는 한자만 남긴 것
```

## 도구와 글꼴

- 조사, 개념, 디자인, 코드, 글을 AI 도구 Claude Duet(Anthropic)으로 만들었습니다. 공개 자료를 열어 태어난 해를 읽은 것도, 작품을 뜯어보고 고친 것도 AI입니다. 사람은 방향을 정하고, 안을 고르고, 빠진 이름을 짚고, 확정했습니다.
- 글꼴: Pretendard(길형진), Noto Serif KR(Adobe와 Google), Sofia Sans Extra Condensed(The Sofia Sans Project Authors). 모두 SIL Open Font License 1.1. 사이트에는 쓰인 글자만 남기고 이름을 바꾼 파일을 싣습니다.
- 자료: 순위는 GenRank.com. 태어난 해는 Wikidata(CC0), 위키백과(CC BY-SA), 그리고 이름마다 링크로 달아 둔 공개 자료에서 읽었습니다.
