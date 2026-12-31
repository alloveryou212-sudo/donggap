# 「등짝」: cuts the fonts down to the letters the page shows.  usage: python3 scripts/dj/fonts.py [out dir=dj/fonts]
# Pretendard (OFL) and Noto Serif KR (OFL) are in fonts-src/.
import sys, os, json
from fontTools import subset
from fontTools.ttLib import TTFont
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'dj', 'fonts')
os.makedirs(out, exist_ok=True)
page = set()
for p in ['dj/index.html', 'dj/art.js', 'dj/lex.js']:
    page |= set(open(os.path.join(root, p), encoding='utf-8').read())
page = {c for c in page if c > ' '}
latin = {chr(c) for c in range(0x20, 0x7F)} | set('·…“”‘’—–•×°₩→○')
def cut(src, dst, chars):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']; o.name_IDs = [1, 2]; o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
    f = TTFont(src); have = set(map(chr, f.getBestCmap().keys())); use = chars & have
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in use]); s.subset(f); f.flavor = 'woff2'; f.save(dst)
    return len(use), os.path.getsize(dst), chars - have
rep = {}; miss = None
for w, name in [(500, 'Pretendard-Medium'), (700, 'Pretendard-Bold'), (900, 'Pretendard-Black')]:
    n, size, miss = cut(os.path.join(root, 'fonts-src', name + '.woff2'), os.path.join(out, f'dj-sans-{w}.woff2'), page | latin)
    rep[f'dj-sans-{w}'] = [n, size]
hangul = {c for c in page if 0xAC00 <= ord(c) <= 0xD7A3}
n, size, m2 = cut(os.path.join(root, 'fonts-src', 'NotoSerifKR-Bold.korean.woff2'), os.path.join(out, 'dj-serif-700.woff2'), hangul); rep['dj-serif-700'] = [n, size]
n, size, m3 = cut(os.path.join(root, 'fonts-src', 'NotoSerifKR-Bold.latin.woff2'), os.path.join(out, 'dj-serif-700-l.woff2'), latin); rep['dj-serif-700-l'] = [n, size]
print(json.dumps(rep), 'total', sum(v[1] for v in rep.values()))
print('not in the sans:', ''.join(sorted(miss)), '| Hangul not in the serif:', ''.join(sorted(m2)), '| Latin not in the serif:', ''.join(sorted(m3)))
