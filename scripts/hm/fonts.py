# 「호명」: cuts the fonts down to the letters the page shows.
# usage: python3 scripts/hm/fonts.py <dir of @fontsource/noto-sans-jp/files> [out dir=hm/fonts]
# Pretendard and Sofia Sans Extra Condensed are in fonts-src/. Noto Sans JP comes from npm (@fontsource/noto-sans-jp, OFL 1.1).
import sys, os, json
from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
jp_dir = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(root, 'hm', 'fonts')
os.makedirs(out, exist_ok=True)

page = set()
for p in ['hm/src/chars.txt', 'hm/src/index.src.html', 'scripts/hm/featured.json']:
    page |= set(open(os.path.join(root, p), encoding='utf-8').read())
page = {c for c in page if c > ' '}
# every Hangul syllable of KS X 1001 (2,350), so a name or a cheer someone types is drawn in the same face
ksx = set()
for hi in range(0xB0, 0xC9):
    for lo in range(0xA1, 0xFF):
        try: ksx.add(bytes([hi, lo]).decode('euc-kr'))
        except UnicodeDecodeError: pass
latin = {chr(c) for c in range(0x20, 0x7F)} | set('·…“”‘’—–•×°₩$€¥')
kana = {chr(c) for c in range(0x3041, 0x3100)} | set('　、。「」『』・ー〜！？（）：')

def cut(src, dst, chars, keep_features=True):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*'] if keep_features else ['kern']; o.name_IDs = [1, 2]; o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
    f = TTFont(src); have = set(map(chr, f.getBestCmap().keys())); use = chars & have
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in use]); s.subset(f); f.flavor = 'woff2'; f.save(dst)
    return len(use), os.path.getsize(dst), chars - have

report = {}
sans_has = None
for w, name, extra in [(500, 'Pretendard-Medium', set()), (700, 'Pretendard-Bold', ksx), (900, 'Pretendard-Black', ksx)]:
    n, size, miss = cut(os.path.join(root, 'fonts-src', name + '.woff2'), os.path.join(out, f'hm-sans-{w}.woff2'), page | latin | extra, False)
    report[f'hm-sans-{w}'] = [n, size]; sans_miss = miss
jp_need = {c for c in page if ord(c) >= 0x3000 and not (0xAC00 <= ord(c) <= 0xD7A3)} | kana
for w in (500, 700, 900):
    n, size, miss = cut(os.path.join(jp_dir, f'noto-sans-jp-japanese-{w}-normal.woff2'), os.path.join(out, f'hm-jp-{w}.woff2'), jp_need, False)
    report[f'hm-jp-{w}'] = [n, size]; jp_miss = miss
n, size, _ = cut(os.path.join(root, 'fonts-src', 'SofiaSansExtraCondensed-Black.woff2'), os.path.join(out, 'hm-num-900.woff2'), set('0123456789'), False)
report['hm-num-900'] = [n, size]
left = sorted(c for c in page if c in sans_miss and c in jp_miss)
print(json.dumps(report), 'total', sum(v[1] for v in report.values()))
print('in neither face:', ''.join(left))
