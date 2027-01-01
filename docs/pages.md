# 쪽마다 다른 주소, 제목, 설명, 공유 그림

지은 사이트(`dist/`)의 쪽을 하나씩 읽어 적은 표입니다. `node scripts/dev/pages-report.mjs dist docs/pages.md`로 다시 만듭니다.

- 쪽은 5,692개이고, 쪽마다 `index.html` 파일이 따로 있어 주소를 바로 열 수 있습니다. `sitemap.xml`에 적힌 주소도 5,692개입니다.
- 제목(`<title>`)은 5,692가지입니다. 제목이 같은 쪽은 없습니다.
- 설명(`meta description`)은 5,692가지입니다.
- 공유 그림(`og:image`)은 1,504가지이고, 그림 파일이 없는 쪽은 67개입니다. 그룹과 스타의 쪽은 저마다 제 나무를 그린 그림을, 이름 쪽은 그 이름이 선 해의 나이테 그림을 씁니다.
- `link rel="canonical"`이 없는 쪽은 0개입니다.

| 쪽의 갈래 | 쪽 수 | 제목 가짓수 | 설명 가짓수 | 공유 그림 가짓수 |
|---|---:|---:|---:|---:|
| 그 밖 (생년월일까지 같은 스타, 모든 이름, 모든 이름의 나무, 발견, 이름 찾기, 만든 방법, 고갱이) | 7 | 7 | 7 | 3 |
| 그룹마다 (/g/그룹/) | 401 | 401 | 401 | 401 |
| 첫 화면 | 1 | 1 | 1 | 1 |
| 갈래마다 (/k/갈래/) | 10 | 10 | 10 | 10 |
| 이름마다 (/n/이름/) | 4,183 | 4,183 | 4,183 | 127 |
| 스타마다 (/s/스타/) | 962 | 962 | 962 | 962 |
| 해마다 (/y/해/) | 128 | 128 | 128 | 128 |

## 쪽마다 하나씩

| 주소 | 제목 | 설명의 앞머리 | 공유 그림 |
|---|---|---|---|
| [/](https://alloveryou212-sudo.github.io/donggap/) | 동갑내기: 사랑하는 모든 사람이 한 나무에 | 가족, 연인, 친구, BTS와 리센느 같은 스타까지 태어난 해의 나이테에 함께 세워요. 누구든 생일 0시가 … | `og.png` |
| [/g/bts/](https://alloveryou212-sudo.github.io/donggap/g/bts/) | 방탄소년단 멤버 생일과 나이테 \| 동갑내기 | 방탄소년단 7명의 생일 0시가 되면 그 멤버의 나이테가 밝아져요. 진 12월 4일, 슈가 3월 9일, 제이홉… | `g/bts/og.png` |
| [/g/rescene/](https://alloveryou212-sudo.github.io/donggap/g/rescene/) | 리센느 멤버 생일과 나이테 \| 동갑내기 | 리센느 5명의 생일 0시가 되면 그 멤버의 나이테가 밝아져요. 원이 5월 25일, 리브 10월 11일, 미나… | `g/rescene/og.png` |
| [/s/jisoo/](https://alloveryou212-sudo.github.io/donggap/s/jisoo/) | 지수 생일 1월 3일, 1995년 나이테 (블랙핑크) \| 동갑내기 | 블랙핑크 가수 지수의 생일 1월 3일 0시가 되면 1995년 나이테를 품은 나무에 새 나이테가 둘러져요. 동… | `s/jisoo/og.png` |
| [/twins/](https://alloveryou212-sudo.github.io/donggap/twins/) | 생년월일까지 같은 스타 31쌍: 뷔와 조슈아, 고영열과 슈가, Druski와 RM \| 동갑내기 | 이번 주 AI 답이나 GenRank 순위에 나온 스타와 그룹 멤버 962명을 생일에 세웠더니 31쌍이 같은 … | `twins/og.png` |
| [/all/](https://alloveryou212-sudo.github.io/donggap/all/) | 이름 962개의 생일 달력과 그룹 401그루 \| 동갑내기 | 이번 주 AI 답이나 GenRank 순위에 나온 스타와 그룹 멤버 962명의 생일을 달마다, 그룹 401곳의… | `og.png` |
| [/y/1998/](https://alloveryou212-sudo.github.io/donggap/y/1998/) | 1998년생 호랑이띠와 동갑인 이름 43개: 무인년 \| 동갑내기 | 1998년(무인년, 노란 호랑이의 해)에 태어나 이번 주에도 AI가 추천하는 이름 43개: 가리온, 구글, … | `y/1998/og.png` |
| [/y/1972/](https://alloveryou212-sudo.github.io/donggap/y/1972/) | 1972년생 쥐띠와 동갑인 이름 17개: 임자년 \| 동갑내기 | 1972년(임자년, 검은 쥐의 해)에 태어나 이번 주에도 AI가 추천하는 이름 17개: 대부, 서태지, 에미… | `y/1972/og.png` |
| [/k/film/](https://alloveryou212-sudo.github.io/donggap/k/film/) | 영화의 나이: 이름의 절반은 2007년 이후에 태어났어요 \| 동갑내기 | AI가 이번 주에 추천한 영화 이름 410개를 나이순으로 세웠어요. 중간 나이테 2007년, 가장 오래된 이… | `k/film/og.png` |
| [/k/books/](https://alloveryou212-sudo.github.io/donggap/k/books/) | 책의 나이: 이름의 절반은 2003년 이후에 태어났어요 \| 동갑내기 | AI가 이번 주에 추천한 책 이름 279개를 나이순으로 세웠어요. 중간 나이테 2003년, 가장 오래된 이름… | `k/books/og.png` |
| [/n/기생충/](https://alloveryou212-sudo.github.io/donggap/n/%EA%B8%B0%EC%83%9D%EC%B6%A9/) | 기생충: 2019년생, 기해년 돼지띠 \| 동갑내기 | 기생충: 2019년 개봉. 이번 주 AI 추천 한국 영화 1위. 동갑은 간단, 겨울왕국 2, 결제선생 외. … | `y/2019/og.png` |
| [/n/대부/](https://alloveryou212-sudo.github.io/donggap/n/%EB%8C%80%EB%B6%80/) | 대부: 1972년생, 임자년 쥐띠 \| 동갑내기 | 대부: 1972년 개봉. 이번 주 AI 추천 할리우드 1위. 동갑은 서태지, 에미넴, 유재석 외. 출처: G… | `y/1972/og.png` |
| [/found/](https://alloveryou212-sudo.github.io/donggap/found/) | AI가 추천한 사람 853명 가운데 십 대는 세 명, 그중 세 명이 트로트 가수 \| 동갑내기 | AI 추천 순위에 태어난 해를 붙여 세면 보이는 것. AI가 추천한 사람 853명 가운데 십 대는 세 명, … | `found/og.png` |
| [/find/](https://alloveryou212-sudo.github.io/donggap/find/) | 이름 찾기: AI가 추천한 이름 4,183개 \| 동갑내기 | 이번 주에 AI가 추천한 영화, 책, 사람, 앱 가운데 태어난 해를 찾은 이름 4,183개에서 이름이나 해로… | `og.png` |
| [/about/](https://alloveryou212-sudo.github.io/donggap/about/) | 만든 방법: 무엇을 어떻게 세웠나 \| 동갑내기 | 동갑내기가 GenRank의 주간 AI 추천 데이터에 Wikidata, 위키백과, 공개 자료에서 읽은 태어난 … | `og.png` |
| [/pith/](https://alloveryou212-sudo.github.io/donggap/pith/) | 고갱이: 1899년과 그 전에 태어난 이름 \| 동갑내기 | 1900년보다 먼저 태어나 이번 주에도 AI가 추천하는 이름 141개: 붓다, 공자, 소크라테스, 아리스토텔… | `og.png` |

## 지은 쪽의 `<head>` 그대로

주소마다 파일이 하나씩 있고, 그 파일의 `<head>`에 그 쪽만의 제목, 설명, 공유 그림, 제 주소(`canonical`)가 적혀 있습니다. 아래는 지은 파일 네 개에서 그대로 옮긴 줄입니다.

`dist/g/bts/index.html` (주소 `/g/bts/`)

```html
<title>방탄소년단 멤버 생일과 나이테 | 동갑내기</title>
<meta name="description" content="방탄소년단 7명의 생일 0시가 되면 그 멤버의 나이테가 밝아져요. 진 12월 4일, 슈가 3월 9일, 제이홉 2월 18일, RM 9월 12일, 지민 10월 13일, 뷔 12월 30일, 정국 9월 1일. 같은 나이테의 동갑: 제이홉·RM(1994년), 지민·뷔(1995년). 출처: GenRank.com">
<meta property="og:title" content="방탄소년단 멤버 생일과 나이테 | 동갑내기">
<meta property="og:image" content="https://alloveryou212-sudo.github.io/donggap/g/bts/og.png">
<link rel="canonical" href="https://alloveryou212-sudo.github.io/donggap/g/bts/">
```

`dist/s/jisoo/index.html` (주소 `/s/jisoo/`)

```html
<title>지수 생일 1월 3일, 1995년 나이테 (블랙핑크) | 동갑내기</title>
<meta name="description" content="블랙핑크 가수 지수의 생일 1월 3일 0시가 되면 1995년 나이테를 품은 나무에 새 나이테가 둘러져요. 동갑은 승준, 템스, 아이묭, 화사. 출처: GenRank.com">
<meta property="og:title" content="지수 생일 1월 3일, 1995년 나이테 (블랙핑크) | 동갑내기">
<meta property="og:image" content="https://alloveryou212-sudo.github.io/donggap/s/jisoo/og.png">
<link rel="canonical" href="https://alloveryou212-sudo.github.io/donggap/s/jisoo/">
```

`dist/k/film/index.html` (주소 `/k/film/`)

```html
<title>영화의 나이: 이름의 절반은 2007년 이후에 태어났어요 | 동갑내기</title>
<meta name="description" content="AI가 이번 주에 추천한 영화 이름 410개를 나이순으로 세웠어요. 중간 나이테 2007년, 가장 오래된 이름 Man with a Movie Camera(1929년), 가장 어린 나이테 2026년(이름 12개). 출처: GenRank.com, 2026년 12월 27일 주.">
<meta property="og:title" content="영화의 나이: 이름의 절반은 2007년 이후에 태어났어요 | 동갑내기">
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

제목, 설명, 공유 그림은 `scripts/build.mjs`의 `page({ title, desc, og })`에 쪽마다 넘깁니다. 쪽마다의 주소, 제목, 설명을 짓는 코드는 `scripts/lib-site/pages.mjs`의 `PAGE_KINDS` 한곳에 있습니다. 첫 화면은 `homePage`, 해는 `yearPage`, 갈래는 `kindPage`, 이름은 `namePage`, 발견은 `foundPage`가, 그룹과 스타의 쪽은 `scripts/star/site.mjs`의 `page`가 만듭니다.
