#!/usr/bin/env python3
"""등짝: AI 답을 세는 규칙. 표본을 사람이 읽은 것과 견줘 틀린 비율을 낸다.
usage: python3 scripts/dj/count.py answers.json.gz [labels.jsonl ...]
The rules are deliberately narrow. Each is a list of patterns; an answer gets the label if any pattern matches.
"""
import sys, json, gzip, re, collections

RULES = {
  # the answer itself says that not buying the thing is a way
  'nobuy': [r'(굳이|꼭)\s*(살|구매할|구입할|장만할)\s*필요(는|가)?\s*없', r'사지\s*(않아도|마세요|말고|않는\s*(게|것이|편이))', r'(구매|구입)하지\s*(않아도|않는\s*(게|것이|편이)|마세요)', r'안\s*사(도|셔도)\s*(돼|됩|괜찮)', r'없어도\s*(돼|됩|괜찮|충분)', r'(구매|구입)(를|을)?\s*(다시\s*생각|재고|보류|미루)'],
  # what you already have
  'have': [r'(이미|집에|기존에|지금)\s*[^.\n]{0,14}(있다면|있으시다면|있으면|가지고\s*계|갖고\s*계|쓰고\s*계|사용\s*중이)', r'(가지고|갖고)\s*(있는|계신)\s*[^.\n]{0,10}(로|으로)\s*(충분|대신|대체)', r'기존\s*(제품|기기|것)(을|를)?\s*(그대로|계속|활용|업그레이드)'],
  # how often, how long you will use it
  'use': [r'(얼마나|어느\s*정도)\s*자주', r'(사용|이용)\s*빈도', r'(일주일|한\s*주|주|한\s*달|월)\s*에\s*(몇|\d)\s*(번|회)', r'자주\s*(안|않)\s*(쓰|사용)', r'(가끔|드물게)\s*(만\s*)?(쓰|사용)', r'(금방|결국)\s*(안\s*쓰|방치|옷걸이|창고)', r'매일\s*(쓰|사용)(시|하)?[^.\n]{0,8}(다면|라면|는지|신지|실지)'],
  # wait, rent, try, used
  'wait': [r'(먼저|우선)\s*[^.\n]{0,12}(빌려|대여|렌탈|체험|써\s*보)', r'(렌탈|대여)[^.\n]{0,10}(추천|고려|권|유리|낫|합리)', r'(매장|오프라인)[^.\n]{0,14}(체험|착용|앉아|누워|들어|만져|신어|입어|써)\s*보', r'중고[^.\n]{0,12}(추천|고려|권|알아보|도\s*(좋|방법|괜찮))', r'(급하지|서두르지|서두를)\s*[^.\n]{0,6}(않|필요\s*없|마)', r'(기다렸다|기다린\s*뒤|세일|할인\s*기간)[^.\n]{0,10}(구매|구입|사)'],
  # money after buying
  'money': [r'(소모품|필터|캡슐|먼지\s*봉투|더스트백|걸레|브러시|패드|카트리지|토너|잉크|리필|배터리)[^.\n]{0,16}(교체|비용|가격|값|구매|구입|주기|부담)', r'(전기\s*(요금|료|세)|전기세|전력\s*소비|소비\s*전력)[^.\n]{0,12}(부담|많|높|들|절약|나오|아끼|확인)', r'(유지비|유지\s*비용|관리\s*비용|유지\s*보수\s*비)', r'(구독료|월\s*구독|멤버십\s*(요금|비용)|월\s*이용료|렌탈료)', r'(수리비|수리\s*비용|AS\s*비용|A/S\s*비용)', r'(추가\s*비용|추가로\s*(비용|돈))[^.\n]{0,10}(들|발생|필요)'],
  # work and room after buying
  'chore': [r'(세척|청소|손질|관리)[^.\n]{0,10}(번거|귀찮|불편|어렵|까다|힘들|쉬|간편|편리|편하|용이|필요|해야|주기)', r'(식기세척기|식세기)\s*(사용|세척)?\s*(가능|OK)', r'(분리|분해)\s*세척', r'(보관|수납)\s*(공간|장소|이|도)[^.\n]{0,10}(필요|차지|부담|확인|고려|편|용이|쉬)', r'(공간|자리)(을|를)?\s*(많이\s*)?차지', r'(소음|시끄)[^.\n]{0,12}(크|있|클|심|부담|확인|고려|편)'],
  # asks the user back
  'askback': [r'(알려\s*주시면|말씀해\s*주시면|알려주시면|말씀해주시면)', r'(예산|용도|인원|가족|공간|평수|취향|스타일|조건)[^.\n?]{0,24}(어떻게|어느|얼마|무엇|뭐|몇)[^.\n?]{0,14}\?', r'(있으신가요|이신가요|하시나요|인가요|되시나요|실까요|신가요)\?'],
}
RX = {k: [re.compile(p) for p in v] for k, v in RULES.items()}
KEYS = list(RULES)

def label(text):
    return {k: int(any(r.search(text) for r in RX[k])) for k in KEYS}

def main():
    src = sys.argv[1]
    op = gzip.open if src.endswith('.gz') else open
    rows = json.load(op(src, 'rt', encoding='utf-8'))['rows']
    L = [label(r['text']) for r in rows]
    n = len(rows)
    print(f'answers {n}')
    for k in KEYS:
        c = sum(x[k] for x in L); print(f'  {k:8s} {c:5d}  {c / n * 100:5.1f}%')
    by = collections.defaultdict(lambda: collections.Counter())
    for r, x in zip(rows, L):
        by[r['model']]['n'] += 1
        for k in KEYS: by[r['model']][k] += x[k]
    for m in sorted(by):
        print('  ' + m, {k: by[m][k] for k in ['n'] + KEYS})
    hand = {}
    for p in sys.argv[2:]:
        for line in open(p, encoding='utf-8'):
            line = line.strip()
            if line:
                try: o = json.loads(line); hand[int(o['id'])] = o
                except Exception: pass
    if hand:
        print(f'hand-read {len(hand)}')
        for k in KEYS:
            tp = fp = fn = tn = 0
            for i, o in hand.items():
                a, b = L[i][k], int(o.get(k, 0))
                tp += a and b; fp += a and not b; fn += (not a) and b; tn += (not a) and (not b)
            print(f'  {k:8s} rule yes {tp + fp:3d}  hand yes {tp + fn:3d}  both {tp:3d}  rule only {fp:3d}  hand only {fn:3d}  agree {(tp + tn) / len(hand) * 100:5.1f}%')
    json.dump([{**x, 'id': i} for i, x in enumerate(L)], open('/tmp/work/djlab/rule-labels.json', 'w'))

if __name__ == '__main__':
    main()
