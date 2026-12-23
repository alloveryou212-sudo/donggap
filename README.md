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
| `/categories?language=ko&limit=1000` | 분야 목록. `data/kinds.json`의 규칙에 맞는 분야만 읽음 |
| `/categories/{key}/rankings?language=ko&week=…&limit=50` | 분야별 이번 주 순위. 이름과 순위만 적어 둠 |
| `/entities/{id}?language=ko` | 이름이 같은 다른 것을 가리려고 공식 사이트의 호스트와 종류만 읽음. 하루 예산 안에서, 한 번 읽은 이름은 다시 읽지 않음 |

호출 간격은 응답 헤더가 알려 주는 분당 한도에 맞추고, 하루 한도가 얼마 남지 않으면 멈췄다가 다음 날 잇습니다. 받은 응답은 `data/cache/`에 적어 두고 쓰며, 새 주 측정이 나오면 다시 읽습니다.

## 태어난 해를 찾는 법

`scripts/match-years.mjs`와 `data/kinds.json`에 있습니다. GenRank의 응답에는 해가 없어서, 공개 지식 베이스 Wikidata와 맞댑니다.

1. **이름을 읽습니다.** "러브레터 (1995년 영화)"는 이름 "러브레터"와 힌트 1995로 나눕니다. 괄호 안 로마자는 다른 표기로 봅니다.
2. **Wikidata에 묶어서 묻습니다.** 이름 수십 개씩 네 가지를 묻습니다: 한국어 위키백과에 이 표제의 문서가 있는 항목, 이 라벨이나 별칭을 가진 항목, 그 항목의 종류와 날짜와 공식 사이트, 그 종류가 영화인지 사람인지 회사인지. 이름 7천 개에 8분쯤 걸립니다.
3. **분야에 맞는 종류만 남깁니다.** 영화 순위의 "기생충"은 영화여야 하고, 앱 순위의 이름은 같은 이름의 게임이나 밴드가 아니어야 합니다.
4. **이름만 같은 것을 가립니다.** GenRank가 알려 주는 공식 사이트와 Wikidata 항목의 공식 사이트가 같으면 그 항목입니다. 다르고 덜 알려진 항목이면 동명이인으로 보고 버립니다. 사이트를 맞대 볼 수 없는 흔한 낱말(Linear, Front 같은)은 "그런 이름의 회사"만으로는 세우지 않습니다.
5. **남은 것 가운데 가장 널리 알려진 항목**(사이트 링크 수)을 고릅니다.
6. **종류마다 "태어난 해"가 다릅니다.** 사람은 출생, 모임과 회사는 설립, 영화와 게임은 가장 이른 공개일, 방송은 첫 방송, 애니메이션은 원작이 먼저면 원작 연재.
7. **찾지 못한 이름은 세우지 않고**, 몇 개인지 "만든 방법" 쪽에 밝힙니다. 사람이 확인해 바로잡은 것은 `data/overrides.json`에 근거와 함께 적습니다(이 이름은 이 항목이다, 또는 이 이름은 그 항목이 아니다).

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
node scripts/dev/t_match.mjs      # 해 맞추기 규칙 시험 (가짜 Wikidata 응답으로, 망 없이)
node scripts/dev/video.mjs        # 시연 영상: 사이트를 그리는 같은 코드로 한 장씩 그려 ffmpeg로 묶음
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
