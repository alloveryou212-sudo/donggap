# 쪽마다 다른 주소, 제목, 설명, 공유 그림

지은 사이트(`dist/`)의 쪽을 하나씩 읽어 적은 표입니다. `node scripts/dev/pages-report.mjs dist docs/pages.md`로 다시 만듭니다. 자료는 2026년 12월 27일 주입니다.

- 쪽은 4,325개이고, 쪽마다 `index.html` 파일이 따로 있어 주소를 바로 열 수 있습니다. `sitemap.xml`에 적힌 주소도 4,325개입니다.
- 제목(`<title>`)은 4,325가지입니다. 제목이 같은 쪽은 없습니다.
- 설명(`meta description`)은 4,325가지입니다.
- 공유 그림(`og:image`)은 139가지이고, 그림 파일이 없는 쪽은 0개입니다. 이름 쪽은 그 이름이 선 해의 나이테 그림을 씁니다.
- `link rel="canonical"`이 없는 쪽은 0개입니다.

| 쪽의 갈래 | 쪽 수 | 제목 가짓수 | 설명 가짓수 | 공유 그림 가짓수 |
|---|---:|---:|---:|---:|
| 그 밖 (발견, 이름 찾기, 만든 방법, 고갱이) | 4 | 4 | 4 | 2 |
| 첫 화면 | 1 | 1 | 1 | 1 |
| 갈래마다 (/k/갈래/) | 10 | 10 | 10 | 10 |
| 이름마다 (/n/이름/) | 4,183 | 4,183 | 4,183 | 127 |
| 해마다 (/y/해/) | 127 | 127 | 127 | 127 |

## 쪽마다 하나씩

| 주소 | 제목 | 설명의 앞머리 | 공유 그림 |
|---|---|---|---|
| [/](https://alloveryou212-sudo.github.io/donggap/) | 동갑내기 同甲: 식구가 이어 심는 나이테, 우리와 동갑인 AI 추천 이름 | 내 나이테를 켜고 엄마 자리를 비워 링크로 보내면, 엄마가 제 해를 넣는 순간 두 나이테가 이어지고 "엄마가… | `og.png` |
| [/y/1998/](https://alloveryou212-sudo.github.io/donggap/y/1998/) | 1998년생 호랑이띠와 동갑인 이름 43개: 무인년 \| 동갑내기 | 1998년(무인년, 노란 호랑이의 해)에 태어나 이번 주에도 AI가 추천하는 이름 43개: 가리온, 구글, … | `y/1998/og.png` |
| [/y/1972/](https://alloveryou212-sudo.github.io/donggap/y/1972/) | 1972년생 쥐띠와 동갑인 이름 17개: 임자년 \| 동갑내기 | 1972년(임자년, 검은 쥐의 해)에 태어나 이번 주에도 AI가 추천하는 이름 17개: 대부, 서태지, 에미… | `y/1972/og.png` |
| [/k/film/](https://alloveryou212-sudo.github.io/donggap/k/film/) | 영화의 나이: 이름의 절반은 2007년 이후에 태어났습니다 \| 동갑내기 | AI가 이번 주에 추천한 영화 이름 410개를 나이순으로 세웠습니다. 중간 나이테는 2007년, 가장 오래된… | `k/film/og.png` |
| [/k/books/](https://alloveryou212-sudo.github.io/donggap/k/books/) | 책의 나이: 이름의 절반은 2003년 이후에 태어났습니다 \| 동갑내기 | AI가 이번 주에 추천한 책 이름 279개를 나이순으로 세웠습니다. 중간 나이테는 2003년, 가장 오래된 … | `k/books/og.png` |
| [/n/기생충/](https://alloveryou212-sudo.github.io/donggap/n/%EA%B8%B0%EC%83%9D%EC%B6%A9/) | 기생충: 2019년생, 기해년 돼지띠 \| 동갑내기 | 기생충: 2019년 개봉. 이번 주 AI 추천 한국 영화 1위. 동갑은 간단, 겨울왕국 2, 결제선생 외. … | `y/2019/og.png` |
| [/n/대부/](https://alloveryou212-sudo.github.io/donggap/n/%EB%8C%80%EB%B6%80/) | 대부: 1972년생, 임자년 쥐띠 \| 동갑내기 | 대부: 1972년 개봉. 이번 주 AI 추천 할리우드 1위. 동갑은 서태지, 에미넴, 유재석 외. 출처: G… | `y/1972/og.png` |
| [/found/](https://alloveryou212-sudo.github.io/donggap/found/) | AI가 추천한 사람 853명 가운데 십 대는 다섯 명, 그중 네 명이 트로트 가수 \| 동갑내기 | AI 추천 순위에 태어난 해를 붙여 세면 보이는 것. AI가 추천한 사람 853명 가운데 십 대는 다섯 명,… | `found/og.png` |
| [/find/](https://alloveryou212-sudo.github.io/donggap/find/) | 이름 찾기: AI가 추천한 이름 4,183개 \| 동갑내기 | 이번 주에 AI가 추천한 영화, 책, 사람, 앱 가운데 태어난 해를 찾은 이름 4,183개에서 이름이나 해로… | `og.png` |
| [/about/](https://alloveryou212-sudo.github.io/donggap/about/) | 만든 방법: 무엇을 어떻게 세웠나 \| 동갑내기 | 동갑내기가 GenRank의 주간 AI 추천 데이터에 Wikidata, 위키백과, 공개 자료에서 읽은 태어난 … | `og.png` |
| [/pith/](https://alloveryou212-sudo.github.io/donggap/pith/) | 고갱이: 1899년과 그 전에 태어난 이름 \| 동갑내기 | 1900년보다 먼저 태어나 이번 주에도 AI가 추천하는 이름 141개: 붓다, 공자, 소크라테스, 아리스토텔… | `og.png` |

## 링크가 도착하는 쪽

나무를 담은 링크는 저마다 제 쪽을 엽니다. 대화방이 이 쪽의 제목, 한 줄, 그림을 읽어 링크 위에 보여 주고, 쪽은 방문자를 나무가 담긴 첫 화면으로 넘깁니다. 사람이 주고받는 링크의 문이라 검색에는 올리지 않았고(`noindex`), 위의 쪽 수와 `sitemap.xml`에는 들어 있지 않습니다.

| 쪽의 갈래 | 쪽 수 | 제목 가짓수 | 대화방에 뜨는 제목 가짓수 | 설명 가짓수 | 그림 가짓수 |
|---|---:|---:|---:|---:|---:|
| 자리를 비워 보내는 링크 (/to/해/호칭/) | 3,937 | 3,937 | 31 | 3,937 | 127 |
| 이어 심어 돌려보내는 링크 (/tie/호칭/사이/) | 7,464 | 7,464 | 7,464 | 7,464 | 127 |

그림 파일이 없는 쪽은 0개입니다. 그림은 보낸 사람의 해마다 한 장(`to/1998/og.png`), 두 나이테의 사이마다 한 장(`tie/og/24.png`)입니다.

| 주소 | 대화방에 뜨는 제목 | 그 아래 한 줄 | 그림 |
|---|---|---|---|
| [/to/1998/eomma/](https://alloveryou212-sudo.github.io/donggap/to/1998/eomma/) | 엄마 자리가 비어 있습니다 | 1998년 나이테가 켜진 나무입니다. 엄마 자리에 태어난 해를 넣으면 두 나이테가 이어집니다. | `to/1998/og.png` |
| [/to/1984/appa/](https://alloveryou212-sudo.github.io/donggap/to/1984/appa/) | 아빠 자리가 비어 있습니다 | 1984년 나이테가 켜진 나무입니다. 아빠 자리에 태어난 해를 넣으면 두 나이테가 이어집니다. | `to/1984/og.png` |
| [/to/1998/](https://alloveryou212-sudo.github.io/donggap/to/1998/) | 한 자리가 비어 있습니다 | 1998년 나이테가 켜진 나무입니다. 빈자리에 태어난 해를 넣으면 두 나이테가 이어집니다. | `to/1998/og.png` |
| [/tie/eomma/24/](https://alloveryou212-sudo.github.io/donggap/tie/eomma/24/) | 엄마와 나, 스물네 해 | 엄마가 만 스물네 살이 되던 해에 내가 태어났습니다. | `tie/og/24.png` |
| [/tie/ai/m30/](https://alloveryou212-sudo.github.io/donggap/tie/ai/m30/) | 나와 아이, 서른 해 | 내가 만 서른 살이 되던 해에 아이가 태어났습니다. | `tie/og/30.png` |
| [/tie/x/40/](https://alloveryou212-sudo.github.io/donggap/tie/x/40/) | 두 나이테, 마흔 해 | 마흔 해를 사이에 둔 두 나이테가 이어졌습니다. 열면 우리 나무에 새 나이테가 켜집니다. | `tie/og/40.png` |

제목과 한 줄은 `src/core/we-finds.js`의 `askCard`와 `tieCard`가 쓰고, 그림은 `src/core/we-card.js`의 `drawAsk`와 `drawTie`가 그립니다. 첫 화면도 보내기 전에 같은 함수로 같은 카드를 보여 줍니다.

## 지은 쪽의 `<head>` 그대로

주소마다 파일이 하나씩 있고, 그 파일의 `<head>`에 그 쪽만의 제목, 설명, 공유 그림, 제 주소(`canonical`)가 적혀 있습니다. 아래는 지은 파일 세 개에서 그대로 옮긴 줄입니다.

`dist/y/1998/index.html` (주소 `/y/1998/`)

```html
<title>1998년생 호랑이띠와 동갑인 이름 43개: 무인년 | 동갑내기</title>
<meta name="description" content="1998년(무인년, 노란 호랑이의 해)에 태어나 이번 주에도 AI가 추천하는 이름 43개: 가리온, 구글, 드렁큰 타이거, 라 우수르파도라 외. 같은 나이테에 선 이름이 동갑입니다. 출처: GenRank.com, 2026년 12월 27일 주.">
<meta property="og:title" content="1998년생 호랑이띠와 동갑인 이름 43개: 무인년 | 동갑내기">
<meta property="og:image" content="https://alloveryou212-sudo.github.io/donggap/y/1998/og.png">
<link rel="canonical" href="https://alloveryou212-sudo.github.io/donggap/y/1998/">
```

`dist/k/film/index.html` (주소 `/k/film/`)

```html
<title>영화의 나이: 이름의 절반은 2007년 이후에 태어났습니다 | 동갑내기</title>
<meta name="description" content="AI가 이번 주에 추천한 영화 이름 410개를 나이순으로 세웠습니다. 중간 나이테는 2007년, 가장 오래된 이름은 Man with a Movie Camera(1929년), 가장 어린 나이테는 2026년(이름 12개)입니다. 출처: GenRank.com, 2026년 12월 27일 주.">
<meta property="og:title" content="영화의 나이: 이름의 절반은 2007년 이후에 태어났습니다 | 동갑내기">
<meta property="og:image" content="https://alloveryou212-sudo.github.io/donggap/k/film/og.png">
<link rel="canonical" href="https://alloveryou212-sudo.github.io/donggap/k/film/">
```

`dist/n/기생충/index.html` (주소 `/n/기생충/`)

```html
<title>기생충: 2019년생, 기해년 돼지띠 | 동갑내기</title>
<meta name="description" content="기생충: 2019년 개봉. 이번 주 AI 추천 한국 영화 1위. 동갑은 간단, 겨울왕국 2, 결제선생 외. 출처: GenRank.com, 2026년 12월 27일 주.">
<meta property="og:title" content="기생충: 2019년생, 기해년 돼지띠 | 동갑내기">
<meta property="og:image" content="https://alloveryou212-sudo.github.io/donggap/y/2019/og.png">
<link rel="canonical" href="https://alloveryou212-sudo.github.io/donggap/n/%EA%B8%B0%EC%83%9D%EC%B6%A9/">
```

제목, 설명, 공유 그림은 `scripts/build.mjs`의 `page({ title, desc, og })`에 쪽마다 넘깁니다. 쪽마다의 주소, 제목, 설명을 짓는 코드는 `scripts/lib-site/pages.mjs`의 `PAGE_KINDS` 한곳에 있습니다. 첫 화면은 `homePage`, 해는 `yearPage`, 갈래는 `kindPage`, 이름은 `namePage`, 발견은 `foundPage`가 만듭니다.
