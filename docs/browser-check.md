# 실제 브라우저로 열어 확인한 것

`.github/workflows/check.yml`이 지은 사이트를 실제 브라우저(WebKit, Chromium, Firefox)로 열어, 눌러 보고 재어 본 결과입니다. 점검 코드는 `scripts/dev/browser-check.mjs`이고, 이 글은 그 결과 파일(`report.json`)에서 `node scripts/dev/check-report.mjs`로 만들었습니다.

- 확인한 때: 2026-12-30 15:37 (KST)
- 확인한 커밋: `5ed8ad7`
- 결과: 다섯 화면에서 항목 391개 가운데 391개 통과

| 화면 | 브라우저와 크기 | 통과 / 항목 |
|---|---|---:|
| 아이폰 크기 (WebKit, 터치) | webkit 27.2, 390x844 @2, touch | 85 / 85 |
| PC (Chromium) | chromium 161.0.8219.4, 1440x900 @1 | 84 / 84 |
| PC (Firefox) | firefox 162.0.1, 1280x800 @1 | 84 / 84 |
| 작은 휴대폰 (WebKit, 터치) | webkit 27.2, 320x568 @2, touch | 55 / 55 |
| 안드로이드 크기 (Chromium, 터치) | chromium 161.0.8219.4, 360x780 @3, touch | 83 / 83 |

## 첫 화면에서 잰 자리

처음 연 화면에서 물음("몇 년생이세요?") 아래의 해 넣는 칸과 나무가 어디에 놓이는지 잰 값입니다(px, 화면 맨 위가 0).

| 화면 | 화면 높이 | 해 넣는 칸 (위~아래) | 나무 (위~아래) | 해 넣는 칸이 첫 화면 안 | 가로 넘침 |
|---|---:|---|---|---|---|
| 아이폰 크기 (WebKit, 터치) | 844 | 97~147 | 156~656 | 예 | 없음 |
| PC (Chromium) | 900 | 150~213 | 27~756 | 예 | 없음 |
| PC (Firefox) | 800 | 133~189 | 24~672 | 예 | 없음 |
| 작은 휴대폰 (WebKit, 터치) | 568 | 93~140 | 147~558 | 예 | 없음 |
| 안드로이드 크기 (Chromium, 터치) | 780 | 93~140 | 147~609 | 예 | 없음 |

## 글자와 누르는 자리

첫 화면의 글자를 모두 읽어 가장 작은 것을, 버튼과 캡슐 링크와 해 넣는 칸을 모두 재어 가장 낮은 것과 가장 좁은 것을 적었습니다.

| 화면 | 너비 | 본문 글자 | 가장 작은 글자 | 잰 누르는 자리 | 가장 낮은 것 | 가장 좁은 것 | 가로 넘침 |
|---|---:|---:|---:|---:|---:|---:|---|
| 아이폰 크기 (WebKit, 터치) | 390px | 15px | 12px | 43개 | 49.4px | 44px | 없음 |
| PC (Chromium) | 1440px | 18.7px | 12px | 43개 | 56.6px | 44px | 없음 |
| PC (Firefox) | 1280px | 16.6px | 12px | 43개 | 52.5px | 44px | 없음 |
| 작은 휴대폰 (WebKit, 터치) | 320px | 14px | 12px | 43개 | 46.9px | 44px | 없음 |
| 안드로이드 크기 (Chromium, 터치) | 360px | 14px | 12px | 43개 | 46.9px | 44px | 없음 |

## 항목 하나하나

화면마다 같은 순서로 확인했습니다. 이름은 점검 코드에 적힌 그대로입니다.

### 아이폰 크기 (WebKit, 터치): 85 / 85

- 통과: home opens and the script lays the field over the digits
- 통과: first visit: the year is an example, a line says it can be changed, and the capsule asks for a year instead of opening the example
- 통과: pressing the digits puts the caret in the field
- 통과: two keys, 1 and 9: the digits follow
- 통과: 1984: the fourth key opens the ring of 1984
- 통과: back to the first screen: it remembers 1984
- 통과: 2031, a year that has not grown: stays, and says so
- 통과: 1850, before the first ring: opens the pith
- 통과: back, type 19 and leave the field: the digits come back
- 통과: the capsule beside the digits opens the ring it names
- 통과: 1998, link to the next ring: 1999
- 통과: 1999, link to the ring before: 1998
- 통과: 1998, link to the ring before: 1997
- 통과: two rings in a row, the second press 150 ms after the new page loaded
- 통과: 1997, back button: 1998 again
- 통과: 1998, "names" capsule: the page moves to the names
- 통과: 1998, link to 띠동갑·환갑
- 통과: 1998, a name opens its own page and Back returns
- 통과: 1998, the card link
- 통과: 1998, the birthday calendar file
- 통과: foot of a page: the link to the about page
- 통과: first screen, the list of ten kinds under the reading slice: a kind opens its page
- 통과: a kind page: its GenRank categories, its sibling kinds, and a year heading that stays while its names scroll
- 통과: 이름 찾기: a typed name is found and opens its page
- 통과: 이름 찾기: a year offers its ring
- 통과: foot of a page: the year index opens and leads to a ring
- 통과: a missing address answers with the 404 page, and its link leads home
- 통과: console errors and failed requests while trying
- 통과: first page: each kind has its front name with its GenRank page, and nothing is kept yet
- 통과: 1998: under the names, the things to do
- 통과: 다른 동갑 뽑기 puts another name of the ring there, with its GenRank page
- 통과: 카드: the picked name is on the card under it, and another pick draws the card again
- 통과: 카드: the button hands the picture over (a saved file where the browser cannot share a file)
- 통과: 상태: a card whose code comes slowly says so after three seconds, then draws
- 통과: 상태: a card whose code does not come says so, and 다시 그리기 draws it
- 통과: a name's own page carries its card
- 통과: 견주기 1938: sixty years on, 환갑
- 통과: 견주기 1986: twelve years, 띠동갑
- 통과: 견주기 2010: born later
- 통과: 견주기 1998: the same ring
- 통과: 견주기 2031: a year the tree has not grown says what can be typed
- 통과: 견주기 19: half a year puts the first line back
- 통과: 견주기 1967, then its capsule: the other ring opens
- 통과: 이 해 기억해 두기 keeps 1967, and the first page opens on it and says so
- 통과: first page: the kept ring (1967) stands under the first screen with its pick and its card
- 통과: first page: the names born today, then the next day and back
- 통과: 상태: the days file held back says it is slow, and refused it says so with 다시 불러오기
- 통과: 상태: 이름 찾기 whose names come slowly says so, and refused says so with 다시 불러오기
- 통과: 1900, a ring with no name: says so and offers the nearest rings that hold names
- 통과: for the demo video: the block under 1998 as it is first shown, after two picks and as 1986 is typed
- 통과: for the demo video: 나 puts a ring on and sends the tree with 엄마's place kept empty; on another phone 엄마 puts her year in and the two rings are joined; the tree comes back, two more people are put on, the day's question is answered
- 통과: a changed week, 1957: the ring names its 1 new and 1 left
- 통과: a changed week, 1953: a ring where nothing changed says so
- 통과: a changed week: the first page counts the week and tells the kept ring what changed on it
- 통과: the pages above ran without a script error or a failed request
- 통과: 우리 나이테: the first page opens on the tree in its five colours, with the question and the year field in the first screen
- 통과: 우리 나이테: left alone, the example family comes on ring by ring, the lights go off, and nothing is kept
- 통과: 우리 나이테: the whole block with the example, as a picture
- 통과: 우리 나이테: typing 1984 clears the example; the tree shows its colours once more, the lights go off and one blue ring stays lit
- 통과: 우리 나이테: with one ring lit the page says where that year stands among the people AI recommends, draws both rows of years under the tree (after the question for the next person) with a line at 1984, and the card to send follows
- 통과: 우리 나이테: under my place the people are told field by field: the field where nobody is younger than 1984 and the field where the most are, each with its people on a line and a link to its ranks on GenRank
- 통과: 우리 나이테: with one ring on, what the heading and the chart tell is not said again in the row or in a line about the week, and the faint example in the field is a year a mother might have
- 통과: 우리 나이테: a birthday can be kept beside a ring (four digits, on this device only): the tree counts the days to it, tells the age it brings and offers a calendar file; an emptied box forgets it
- 통과: 우리 나이테: 짝 1988 by its chip, then 엄마 1960: the tree says 띠동갑 and counts the names between its ends
- 통과: 우리 나이테: a ring's row opens that ring, and Back returns to the tree as it stood
- 통과: 우리 나이테: the page opened again shows the kept tree at once, and 보내기 gives an address that carries it
- 통과: 우리 나이테: a link from someone else shows their tree, says so, and leaves one's own alone
- 통과: 우리 나이테: eight people on one tree, as a picture
- 통과: 보내는 카드: with one ring on, the card that will arrive is drawn (the ring lit, the year, a kept place) with its title and line, and sending is the widest, filled button
- 통과: 보내는 카드: another chip changes whose place the card keeps; a role typed by hand that has a page of its own is named, any other is not
- 통과: 링크가 도착하는 쪽: the short address a chat reads (to/1984/eomma/) has its own title, line and picture, and hands the visitor on to the tree with the place kept
- 통과: 이어 심는 나무: with one ring on, the next person's place can be kept empty and sent; the address carries the tree and the place
- 통과: 이어 심는 나무: on another phone the link shows whose place is empty; the year typed there narrows the place, lights the ring, a light runs to the ring that stood first, and one line is said about the two
- 통과: 이어 심는 나무: the tree that comes back with one more ring is put on this device's tree, and the page says whose ring is new
- 통과: 이어 심는 나무: a tree somebody else put a ring on separately differs from the one kept here; the two are made one, and the page says who is new
- 통과: 이어 심는 나무: the screen the receiver will get can be looked at first, and nothing put in there is kept
- 통과: 하루 한 문제: today's name with four years; a pick answers it, the name stands on the tree as a dotted ring, and the answer is still there after a reload
- 통과: 바늘: a tap on the tree sets the needle on that ring; the heading reads the year, the line under it the names born then, and the ring opens
- 통과: 바늘: dragging across the rings moves it with the pointer, and letting go sets it down there
- 통과: 바늘: the arrow keys move it a ring at a time, and 세우기 makes that ring the next person's
- 통과: 이 나무에서만 보이는 사실: right under the tree, the teens among everybody AI recommends, a dot each, with their names and their ranks on GenRank; the visitor's own place is marked in that field, and each person on the tree is told how many people are younger
- 통과: 휴대폰 마감: the smallest letters and the smallest things to press on the first page, measured
- 통과: 주소: six kinds of page open directly at their own addresses, each with its own title, description and link picture
- 통과: 빈 결과: a ring with no names, a name that is not on the tree and an address that does not exist each say so in words
- 통과: 우리 나이테: the steps above ran without a script error or a failed request

### PC (Chromium): 84 / 84

- 통과: home opens and the script lays the field over the digits
- 통과: first visit: the year is an example, a line says it can be changed, and the capsule asks for a year instead of opening the example
- 통과: pressing the digits puts the caret in the field
- 통과: two keys, 1 and 9: the digits follow
- 통과: 1984: the fourth key opens the ring of 1984
- 통과: back to the first screen: it remembers 1984
- 통과: 2031, a year that has not grown: stays, and says so
- 통과: 1850, before the first ring: opens the pith
- 통과: back, type 19 and leave the field: the digits come back
- 통과: 2001 and Enter at once: Enter opens the ring without waiting
- 통과: the capsule beside the digits opens the ring it names
- 통과: 1998, link to the next ring: 1999
- 통과: 1999, link to the ring before: 1998
- 통과: 1998, link to the ring before: 1997
- 통과: two rings in a row, the second press 150 ms after the new page loaded
- 통과: 1997, back button: 1998 again
- 통과: 1998, "names" capsule: the page moves to the names
- 통과: 1998, link to 띠동갑·환갑
- 통과: 1998, a name opens its own page and Back returns
- 통과: 1998, the card link
- 통과: 1998, the birthday calendar file
- 통과: foot of a page: the link to the about page
- 통과: first screen, the list of ten kinds under the reading slice: a kind opens its page
- 통과: a kind page: its GenRank categories, its sibling kinds, and a year heading that stays while its names scroll
- 통과: 이름 찾기: a typed name is found and opens its page
- 통과: 이름 찾기: a year offers its ring
- 통과: foot of a page: the year index opens and leads to a ring
- 통과: a missing address answers with the 404 page, and its link leads home
- 통과: console errors and failed requests while trying
- 통과: first page: each kind has its front name with its GenRank page, and nothing is kept yet
- 통과: 1998: under the names, the things to do
- 통과: 다른 동갑 뽑기 puts another name of the ring there, with its GenRank page
- 통과: 카드: the picked name is on the card under it, and another pick draws the card again
- 통과: 카드: the button hands the picture over (a saved file where the browser cannot share a file)
- 통과: 상태: a card whose code comes slowly says so after three seconds, then draws
- 통과: 상태: a card whose code does not come says so, and 다시 그리기 draws it
- 통과: a name's own page carries its card
- 통과: 견주기 1938: sixty years on, 환갑
- 통과: 견주기 1986: twelve years, 띠동갑
- 통과: 견주기 2010: born later
- 통과: 견주기 1998: the same ring
- 통과: 견주기 2031: a year the tree has not grown says what can be typed
- 통과: 견주기 19: half a year puts the first line back
- 통과: 견주기 1967, then its capsule: the other ring opens
- 통과: 이 해 기억해 두기 keeps 1967, and the first page opens on it and says so
- 통과: first page: the kept ring (1967) stands under the first screen with its pick and its card
- 통과: first page: the names born today, then the next day and back
- 통과: 상태: the days file held back says it is slow, and refused it says so with 다시 불러오기
- 통과: 상태: 이름 찾기 whose names come slowly says so, and refused says so with 다시 불러오기
- 통과: 1900, a ring with no name: says so and offers the nearest rings that hold names
- 통과: a changed week, 1957: the ring names its 1 new and 1 left
- 통과: a changed week, 1953: a ring where nothing changed says so
- 통과: a changed week: the first page counts the week and tells the kept ring what changed on it
- 통과: the pages above ran without a script error or a failed request
- 통과: 우리 나이테: the first page opens on the tree in its five colours, with the question and the year field in the first screen
- 통과: 우리 나이테: left alone, the example family comes on ring by ring, the lights go off, and nothing is kept
- 통과: 우리 나이테: the whole block with the example, as a picture
- 통과: 우리 나이테: typing 1984 clears the example; the tree shows its colours once more, the lights go off and one blue ring stays lit
- 통과: 우리 나이테: with one ring lit the page says where that year stands among the people AI recommends, draws both rows of years under the tree (after the question for the next person) with a line at 1984, and the card to send follows
- 통과: 우리 나이테: under my place the people are told field by field: the field where nobody is younger than 1984 and the field where the most are, each with its people on a line and a link to its ranks on GenRank
- 통과: 우리 나이테: with one ring on, what the heading and the chart tell is not said again in the row or in a line about the week, and the faint example in the field is a year a mother might have
- 통과: 우리 나이테: a birthday can be kept beside a ring (four digits, on this device only): the tree counts the days to it, tells the age it brings and offers a calendar file; an emptied box forgets it
- 통과: 우리 나이테: 짝 1988 by its chip, then 엄마 1960: the tree says 띠동갑 and counts the names between its ends
- 통과: 우리 나이테: a ring's row opens that ring, and Back returns to the tree as it stood
- 통과: 우리 나이테: the page opened again shows the kept tree at once, and 보내기 gives an address that carries it
- 통과: 우리 나이테: a link from someone else shows their tree, says so, and leaves one's own alone
- 통과: 우리 나이테: eight people on one tree, as a picture
- 통과: 보내는 카드: with one ring on, the card that will arrive is drawn (the ring lit, the year, a kept place) with its title and line, and sending is the widest, filled button
- 통과: 보내는 카드: another chip changes whose place the card keeps; a role typed by hand that has a page of its own is named, any other is not
- 통과: 링크가 도착하는 쪽: the short address a chat reads (to/1984/eomma/) has its own title, line and picture, and hands the visitor on to the tree with the place kept
- 통과: 이어 심는 나무: with one ring on, the next person's place can be kept empty and sent; the address carries the tree and the place
- 통과: 이어 심는 나무: on another phone the link shows whose place is empty; the year typed there narrows the place, lights the ring, a light runs to the ring that stood first, and one line is said about the two
- 통과: 이어 심는 나무: the tree that comes back with one more ring is put on this device's tree, and the page says whose ring is new
- 통과: 이어 심는 나무: a tree somebody else put a ring on separately differs from the one kept here; the two are made one, and the page says who is new
- 통과: 이어 심는 나무: the screen the receiver will get can be looked at first, and nothing put in there is kept
- 통과: 하루 한 문제: today's name with four years; a pick answers it, the name stands on the tree as a dotted ring, and the answer is still there after a reload
- 통과: 바늘: a tap on the tree sets the needle on that ring; the heading reads the year, the line under it the names born then, and the ring opens
- 통과: 바늘: dragging across the rings moves it with the pointer, and letting go sets it down there
- 통과: 바늘: the arrow keys move it a ring at a time, and 세우기 makes that ring the next person's
- 통과: 이 나무에서만 보이는 사실: right under the tree, the teens among everybody AI recommends, a dot each, with their names and their ranks on GenRank; the visitor's own place is marked in that field, and each person on the tree is told how many people are younger
- 통과: 휴대폰 마감: the smallest letters and the smallest things to press on the first page, measured
- 통과: 주소: six kinds of page open directly at their own addresses, each with its own title, description and link picture
- 통과: 빈 결과: a ring with no names, a name that is not on the tree and an address that does not exist each say so in words
- 통과: 우리 나이테: the steps above ran without a script error or a failed request

### PC (Firefox): 84 / 84

- 통과: home opens and the script lays the field over the digits
- 통과: first visit: the year is an example, a line says it can be changed, and the capsule asks for a year instead of opening the example
- 통과: pressing the digits puts the caret in the field
- 통과: two keys, 1 and 9: the digits follow
- 통과: 1984: the fourth key opens the ring of 1984
- 통과: back to the first screen: it remembers 1984
- 통과: 2031, a year that has not grown: stays, and says so
- 통과: 1850, before the first ring: opens the pith
- 통과: back, type 19 and leave the field: the digits come back
- 통과: 2001 and Enter at once: Enter opens the ring without waiting
- 통과: the capsule beside the digits opens the ring it names
- 통과: 1998, link to the next ring: 1999
- 통과: 1999, link to the ring before: 1998
- 통과: 1998, link to the ring before: 1997
- 통과: two rings in a row, the second press 150 ms after the new page loaded
- 통과: 1997, back button: 1998 again
- 통과: 1998, "names" capsule: the page moves to the names
- 통과: 1998, link to 띠동갑·환갑
- 통과: 1998, a name opens its own page and Back returns
- 통과: 1998, the card link
- 통과: 1998, the birthday calendar file
- 통과: foot of a page: the link to the about page
- 통과: first screen, the list of ten kinds under the reading slice: a kind opens its page
- 통과: a kind page: its GenRank categories, its sibling kinds, and a year heading that stays while its names scroll
- 통과: 이름 찾기: a typed name is found and opens its page
- 통과: 이름 찾기: a year offers its ring
- 통과: foot of a page: the year index opens and leads to a ring
- 통과: a missing address answers with the 404 page, and its link leads home
- 통과: console errors and failed requests while trying
- 통과: first page: each kind has its front name with its GenRank page, and nothing is kept yet
- 통과: 1998: under the names, the things to do
- 통과: 다른 동갑 뽑기 puts another name of the ring there, with its GenRank page
- 통과: 카드: the picked name is on the card under it, and another pick draws the card again
- 통과: 카드: the button hands the picture over (a saved file where the browser cannot share a file)
- 통과: 상태: a card whose code comes slowly says so after three seconds, then draws
- 통과: 상태: a card whose code does not come says so, and 다시 그리기 draws it
- 통과: a name's own page carries its card
- 통과: 견주기 1938: sixty years on, 환갑
- 통과: 견주기 1986: twelve years, 띠동갑
- 통과: 견주기 2010: born later
- 통과: 견주기 1998: the same ring
- 통과: 견주기 2031: a year the tree has not grown says what can be typed
- 통과: 견주기 19: half a year puts the first line back
- 통과: 견주기 1967, then its capsule: the other ring opens
- 통과: 이 해 기억해 두기 keeps 1967, and the first page opens on it and says so
- 통과: first page: the kept ring (1967) stands under the first screen with its pick and its card
- 통과: first page: the names born today, then the next day and back
- 통과: 상태: the days file held back says it is slow, and refused it says so with 다시 불러오기
- 통과: 상태: 이름 찾기 whose names come slowly says so, and refused says so with 다시 불러오기
- 통과: 1900, a ring with no name: says so and offers the nearest rings that hold names
- 통과: a changed week, 1957: the ring names its 1 new and 1 left
- 통과: a changed week, 1953: a ring where nothing changed says so
- 통과: a changed week: the first page counts the week and tells the kept ring what changed on it
- 통과: the pages above ran without a script error or a failed request
- 통과: 우리 나이테: the first page opens on the tree in its five colours, with the question and the year field in the first screen
- 통과: 우리 나이테: left alone, the example family comes on ring by ring, the lights go off, and nothing is kept
- 통과: 우리 나이테: the whole block with the example, as a picture
- 통과: 우리 나이테: typing 1984 clears the example; the tree shows its colours once more, the lights go off and one blue ring stays lit
- 통과: 우리 나이테: with one ring lit the page says where that year stands among the people AI recommends, draws both rows of years under the tree (after the question for the next person) with a line at 1984, and the card to send follows
- 통과: 우리 나이테: under my place the people are told field by field: the field where nobody is younger than 1984 and the field where the most are, each with its people on a line and a link to its ranks on GenRank
- 통과: 우리 나이테: with one ring on, what the heading and the chart tell is not said again in the row or in a line about the week, and the faint example in the field is a year a mother might have
- 통과: 우리 나이테: a birthday can be kept beside a ring (four digits, on this device only): the tree counts the days to it, tells the age it brings and offers a calendar file; an emptied box forgets it
- 통과: 우리 나이테: 짝 1988 by its chip, then 엄마 1960: the tree says 띠동갑 and counts the names between its ends
- 통과: 우리 나이테: a ring's row opens that ring, and Back returns to the tree as it stood
- 통과: 우리 나이테: the page opened again shows the kept tree at once, and 보내기 gives an address that carries it
- 통과: 우리 나이테: a link from someone else shows their tree, says so, and leaves one's own alone
- 통과: 우리 나이테: eight people on one tree, as a picture
- 통과: 보내는 카드: with one ring on, the card that will arrive is drawn (the ring lit, the year, a kept place) with its title and line, and sending is the widest, filled button
- 통과: 보내는 카드: another chip changes whose place the card keeps; a role typed by hand that has a page of its own is named, any other is not
- 통과: 링크가 도착하는 쪽: the short address a chat reads (to/1984/eomma/) has its own title, line and picture, and hands the visitor on to the tree with the place kept
- 통과: 이어 심는 나무: with one ring on, the next person's place can be kept empty and sent; the address carries the tree and the place
- 통과: 이어 심는 나무: on another phone the link shows whose place is empty; the year typed there narrows the place, lights the ring, a light runs to the ring that stood first, and one line is said about the two
- 통과: 이어 심는 나무: the tree that comes back with one more ring is put on this device's tree, and the page says whose ring is new
- 통과: 이어 심는 나무: a tree somebody else put a ring on separately differs from the one kept here; the two are made one, and the page says who is new
- 통과: 이어 심는 나무: the screen the receiver will get can be looked at first, and nothing put in there is kept
- 통과: 하루 한 문제: today's name with four years; a pick answers it, the name stands on the tree as a dotted ring, and the answer is still there after a reload
- 통과: 바늘: a tap on the tree sets the needle on that ring; the heading reads the year, the line under it the names born then, and the ring opens
- 통과: 바늘: dragging across the rings moves it with the pointer, and letting go sets it down there
- 통과: 바늘: the arrow keys move it a ring at a time, and 세우기 makes that ring the next person's
- 통과: 이 나무에서만 보이는 사실: right under the tree, the teens among everybody AI recommends, a dot each, with their names and their ranks on GenRank; the visitor's own place is marked in that field, and each person on the tree is told how many people are younger
- 통과: 휴대폰 마감: the smallest letters and the smallest things to press on the first page, measured
- 통과: 주소: six kinds of page open directly at their own addresses, each with its own title, description and link picture
- 통과: 빈 결과: a ring with no names, a name that is not on the tree and an address that does not exist each say so in words
- 통과: 우리 나이테: the steps above ran without a script error or a failed request

### 작은 휴대폰 (WebKit, 터치): 55 / 55

- 통과: first page: each kind has its front name with its GenRank page, and nothing is kept yet
- 통과: 1998: under the names, the things to do
- 통과: 다른 동갑 뽑기 puts another name of the ring there, with its GenRank page
- 통과: 카드: the picked name is on the card under it, and another pick draws the card again
- 통과: 카드: the button hands the picture over (a saved file where the browser cannot share a file)
- 통과: 상태: a card whose code comes slowly says so after three seconds, then draws
- 통과: 상태: a card whose code does not come says so, and 다시 그리기 draws it
- 통과: a name's own page carries its card
- 통과: 견주기 1938: sixty years on, 환갑
- 통과: 견주기 1986: twelve years, 띠동갑
- 통과: 견주기 2010: born later
- 통과: 견주기 1998: the same ring
- 통과: 견주기 2031: a year the tree has not grown says what can be typed
- 통과: 견주기 19: half a year puts the first line back
- 통과: 견주기 1967, then its capsule: the other ring opens
- 통과: 이 해 기억해 두기 keeps 1967, and the first page opens on it and says so
- 통과: first page: the kept ring (1967) stands under the first screen with its pick and its card
- 통과: first page: the names born today, then the next day and back
- 통과: 상태: the days file held back says it is slow, and refused it says so with 다시 불러오기
- 통과: 상태: 이름 찾기 whose names come slowly says so, and refused says so with 다시 불러오기
- 통과: 1900, a ring with no name: says so and offers the nearest rings that hold names
- 통과: a changed week, 1957: the ring names its 1 new and 1 left
- 통과: a changed week, 1953: a ring where nothing changed says so
- 통과: a changed week: the first page counts the week and tells the kept ring what changed on it
- 통과: the pages above ran without a script error or a failed request
- 통과: 우리 나이테: the first page opens on the tree in its five colours, with the question and the year field in the first screen
- 통과: 우리 나이테: left alone, the example family comes on ring by ring, the lights go off, and nothing is kept
- 통과: 우리 나이테: the whole block with the example, as a picture
- 통과: 우리 나이테: typing 1984 clears the example; the tree shows its colours once more, the lights go off and one blue ring stays lit
- 통과: 우리 나이테: with one ring lit the page says where that year stands among the people AI recommends, draws both rows of years under the tree (after the question for the next person) with a line at 1984, and the card to send follows
- 통과: 우리 나이테: under my place the people are told field by field: the field where nobody is younger than 1984 and the field where the most are, each with its people on a line and a link to its ranks on GenRank
- 통과: 우리 나이테: with one ring on, what the heading and the chart tell is not said again in the row or in a line about the week, and the faint example in the field is a year a mother might have
- 통과: 우리 나이테: a birthday can be kept beside a ring (four digits, on this device only): the tree counts the days to it, tells the age it brings and offers a calendar file; an emptied box forgets it
- 통과: 우리 나이테: 짝 1988 by its chip, then 엄마 1960: the tree says 띠동갑 and counts the names between its ends
- 통과: 우리 나이테: a ring's row opens that ring, and Back returns to the tree as it stood
- 통과: 우리 나이테: the page opened again shows the kept tree at once, and 보내기 gives an address that carries it
- 통과: 우리 나이테: a link from someone else shows their tree, says so, and leaves one's own alone
- 통과: 우리 나이테: eight people on one tree, as a picture
- 통과: 보내는 카드: with one ring on, the card that will arrive is drawn (the ring lit, the year, a kept place) with its title and line, and sending is the widest, filled button
- 통과: 보내는 카드: another chip changes whose place the card keeps; a role typed by hand that has a page of its own is named, any other is not
- 통과: 링크가 도착하는 쪽: the short address a chat reads (to/1984/eomma/) has its own title, line and picture, and hands the visitor on to the tree with the place kept
- 통과: 이어 심는 나무: with one ring on, the next person's place can be kept empty and sent; the address carries the tree and the place
- 통과: 이어 심는 나무: on another phone the link shows whose place is empty; the year typed there narrows the place, lights the ring, a light runs to the ring that stood first, and one line is said about the two
- 통과: 이어 심는 나무: the tree that comes back with one more ring is put on this device's tree, and the page says whose ring is new
- 통과: 이어 심는 나무: a tree somebody else put a ring on separately differs from the one kept here; the two are made one, and the page says who is new
- 통과: 이어 심는 나무: the screen the receiver will get can be looked at first, and nothing put in there is kept
- 통과: 하루 한 문제: today's name with four years; a pick answers it, the name stands on the tree as a dotted ring, and the answer is still there after a reload
- 통과: 바늘: a tap on the tree sets the needle on that ring; the heading reads the year, the line under it the names born then, and the ring opens
- 통과: 바늘: dragging across the rings moves it with the pointer, and letting go sets it down there
- 통과: 바늘: the arrow keys move it a ring at a time, and 세우기 makes that ring the next person's
- 통과: 이 나무에서만 보이는 사실: right under the tree, the teens among everybody AI recommends, a dot each, with their names and their ranks on GenRank; the visitor's own place is marked in that field, and each person on the tree is told how many people are younger
- 통과: 휴대폰 마감: the smallest letters and the smallest things to press on the first page, measured
- 통과: 주소: six kinds of page open directly at their own addresses, each with its own title, description and link picture
- 통과: 빈 결과: a ring with no names, a name that is not on the tree and an address that does not exist each say so in words
- 통과: 우리 나이테: the steps above ran without a script error or a failed request

### 안드로이드 크기 (Chromium, 터치): 83 / 83

- 통과: home opens and the script lays the field over the digits
- 통과: first visit: the year is an example, a line says it can be changed, and the capsule asks for a year instead of opening the example
- 통과: pressing the digits puts the caret in the field
- 통과: two keys, 1 and 9: the digits follow
- 통과: 1984: the fourth key opens the ring of 1984
- 통과: back to the first screen: it remembers 1984
- 통과: 2031, a year that has not grown: stays, and says so
- 통과: 1850, before the first ring: opens the pith
- 통과: back, type 19 and leave the field: the digits come back
- 통과: the capsule beside the digits opens the ring it names
- 통과: 1998, link to the next ring: 1999
- 통과: 1999, link to the ring before: 1998
- 통과: 1998, link to the ring before: 1997
- 통과: two rings in a row, the second press 150 ms after the new page loaded
- 통과: 1997, back button: 1998 again
- 통과: 1998, "names" capsule: the page moves to the names
- 통과: 1998, link to 띠동갑·환갑
- 통과: 1998, a name opens its own page and Back returns
- 통과: 1998, the card link
- 통과: 1998, the birthday calendar file
- 통과: foot of a page: the link to the about page
- 통과: first screen, the list of ten kinds under the reading slice: a kind opens its page
- 통과: a kind page: its GenRank categories, its sibling kinds, and a year heading that stays while its names scroll
- 통과: 이름 찾기: a typed name is found and opens its page
- 통과: 이름 찾기: a year offers its ring
- 통과: foot of a page: the year index opens and leads to a ring
- 통과: a missing address answers with the 404 page, and its link leads home
- 통과: console errors and failed requests while trying
- 통과: first page: each kind has its front name with its GenRank page, and nothing is kept yet
- 통과: 1998: under the names, the things to do
- 통과: 다른 동갑 뽑기 puts another name of the ring there, with its GenRank page
- 통과: 카드: the picked name is on the card under it, and another pick draws the card again
- 통과: 카드: the button hands the picture over (a saved file where the browser cannot share a file)
- 통과: 상태: a card whose code comes slowly says so after three seconds, then draws
- 통과: 상태: a card whose code does not come says so, and 다시 그리기 draws it
- 통과: a name's own page carries its card
- 통과: 견주기 1938: sixty years on, 환갑
- 통과: 견주기 1986: twelve years, 띠동갑
- 통과: 견주기 2010: born later
- 통과: 견주기 1998: the same ring
- 통과: 견주기 2031: a year the tree has not grown says what can be typed
- 통과: 견주기 19: half a year puts the first line back
- 통과: 견주기 1967, then its capsule: the other ring opens
- 통과: 이 해 기억해 두기 keeps 1967, and the first page opens on it and says so
- 통과: first page: the kept ring (1967) stands under the first screen with its pick and its card
- 통과: first page: the names born today, then the next day and back
- 통과: 상태: the days file held back says it is slow, and refused it says so with 다시 불러오기
- 통과: 상태: 이름 찾기 whose names come slowly says so, and refused says so with 다시 불러오기
- 통과: 1900, a ring with no name: says so and offers the nearest rings that hold names
- 통과: a changed week, 1957: the ring names its 1 new and 1 left
- 통과: a changed week, 1953: a ring where nothing changed says so
- 통과: a changed week: the first page counts the week and tells the kept ring what changed on it
- 통과: the pages above ran without a script error or a failed request
- 통과: 우리 나이테: the first page opens on the tree in its five colours, with the question and the year field in the first screen
- 통과: 우리 나이테: left alone, the example family comes on ring by ring, the lights go off, and nothing is kept
- 통과: 우리 나이테: the whole block with the example, as a picture
- 통과: 우리 나이테: typing 1984 clears the example; the tree shows its colours once more, the lights go off and one blue ring stays lit
- 통과: 우리 나이테: with one ring lit the page says where that year stands among the people AI recommends, draws both rows of years under the tree (after the question for the next person) with a line at 1984, and the card to send follows
- 통과: 우리 나이테: under my place the people are told field by field: the field where nobody is younger than 1984 and the field where the most are, each with its people on a line and a link to its ranks on GenRank
- 통과: 우리 나이테: with one ring on, what the heading and the chart tell is not said again in the row or in a line about the week, and the faint example in the field is a year a mother might have
- 통과: 우리 나이테: a birthday can be kept beside a ring (four digits, on this device only): the tree counts the days to it, tells the age it brings and offers a calendar file; an emptied box forgets it
- 통과: 우리 나이테: 짝 1988 by its chip, then 엄마 1960: the tree says 띠동갑 and counts the names between its ends
- 통과: 우리 나이테: a ring's row opens that ring, and Back returns to the tree as it stood
- 통과: 우리 나이테: the page opened again shows the kept tree at once, and 보내기 gives an address that carries it
- 통과: 우리 나이테: a link from someone else shows their tree, says so, and leaves one's own alone
- 통과: 우리 나이테: eight people on one tree, as a picture
- 통과: 보내는 카드: with one ring on, the card that will arrive is drawn (the ring lit, the year, a kept place) with its title and line, and sending is the widest, filled button
- 통과: 보내는 카드: another chip changes whose place the card keeps; a role typed by hand that has a page of its own is named, any other is not
- 통과: 링크가 도착하는 쪽: the short address a chat reads (to/1984/eomma/) has its own title, line and picture, and hands the visitor on to the tree with the place kept
- 통과: 이어 심는 나무: with one ring on, the next person's place can be kept empty and sent; the address carries the tree and the place
- 통과: 이어 심는 나무: on another phone the link shows whose place is empty; the year typed there narrows the place, lights the ring, a light runs to the ring that stood first, and one line is said about the two
- 통과: 이어 심는 나무: the tree that comes back with one more ring is put on this device's tree, and the page says whose ring is new
- 통과: 이어 심는 나무: a tree somebody else put a ring on separately differs from the one kept here; the two are made one, and the page says who is new
- 통과: 이어 심는 나무: the screen the receiver will get can be looked at first, and nothing put in there is kept
- 통과: 하루 한 문제: today's name with four years; a pick answers it, the name stands on the tree as a dotted ring, and the answer is still there after a reload
- 통과: 바늘: a tap on the tree sets the needle on that ring; the heading reads the year, the line under it the names born then, and the ring opens
- 통과: 바늘: dragging across the rings moves it with the pointer, and letting go sets it down there
- 통과: 바늘: the arrow keys move it a ring at a time, and 세우기 makes that ring the next person's
- 통과: 이 나무에서만 보이는 사실: right under the tree, the teens among everybody AI recommends, a dot each, with their names and their ranks on GenRank; the visitor's own place is marked in that field, and each person on the tree is told how many people are younger
- 통과: 휴대폰 마감: the smallest letters and the smallest things to press on the first page, measured
- 통과: 주소: six kinds of page open directly at their own addresses, each with its own title, description and link picture
- 통과: 빈 결과: a ring with no names, a name that is not on the tree and an address that does not exist each say so in words
- 통과: 우리 나이테: the steps above ran without a script error or a failed request

## 이 점검이 보지 못하는 것

- 점검에 쓰는 WebKit은 휴대폰 크기의 창과 터치를 쓰는 리눅스판입니다. 아이폰 사파리에 가깝지만 화면 자판과 iOS 공유 창은 없습니다.
- 카카오톡 대화방이 링크를 실제로 어떻게 보여 주는지는 공개 사이트에 올린 뒤에만 볼 수 있습니다.
