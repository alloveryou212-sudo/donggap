#!/usr/bin/env python3
"""Cut the fonts for the record page down to the characters it sets.

usage: python3 remake/make-fonts.py

It reads the page's own files (index.html, app.js, data.js), so a sentence added to the page gets its letters here.
What a visitor types (what mother remembers of her twentieth year) cannot be known ahead: for that there is one more
face, dg-gothic-700-all.woff2, with the 2,350 everyday Hangul syllables. style.css declares it before the small face
and for the Hangul range only, so a browser fetches it only when a typed letter is not in the small face.
"""
import json, os, re, subprocess, sys, tempfile
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
read = lambda name: open(os.path.join(HERE, name), encoding='utf8').read()

page = read('index.html') + read('app.js')
data = json.loads(read('data.js').split('=', 1)[1].rstrip().rstrip(';'))
names = ''.join(n[0] for n in data['names']) + ''.join(n[0] for n in data['left'])
cats = ''.join(c[0] for c in data['cats'])
kinds = ''.join(sorted({n[2] for n in data['names']} | {n[2] for n in data['left']}))
han = ''.join(sorted(set(re.findall(r'[\u4e00-\u9fff]', page))))
punct = ' 0123456789.,·…?!:;()[]<>+-−/%&\'"“”‘’~*#@'
used = {
    'pk': page + punct,                         # headlines and the large year
    'pb': page + names + cats + kinds + punct,  # names, buttons, the words on the band
    'pm': page + cats + kinds + punct,          # running text and the small lines under a name
    'ps': '',
    'sb': han,                                  # 간지 and 同甲
    'n9': '0123456789?', 'n8': '',
}
with tempfile.TemporaryDirectory() as tmp:
    spec = os.path.join(tmp, 'used.json'); json.dump(used, open(spec, 'w', encoding='utf8'), ensure_ascii=False)
    out = os.path.join(tmp, 'out')
    subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'fonts.py'), spec, out], check=True)
    for f in ['dg-gothic-900.woff2', 'dg-gothic-700.woff2', 'dg-gothic-500.woff2', 'dg-digits-900.woff2', 'dg-serif-900.woff2']:
        os.replace(os.path.join(out, f), os.path.join(HERE, 'fonts', f))

# the everyday syllables (KS X 1001), for what a visitor types
ksx = ''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
opts = subset.Options(); opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.name_languages = ['*']; opts.notdef_outline = True; opts.glyph_names = False; opts.hinting = False; opts.desubroutinize = True
font = subset.load_font(os.path.join(ROOT, 'fonts-src', 'Pretendard-Bold.woff2'), opts)
s = subset.Subsetter(opts); s.populate(text=ksx + punct + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'); s.subset(font)
name = font['name']
for rec in list(name.names):
    if rec.nameID not in (0, 7, 13, 14):
        name.removeNames(nameID=rec.nameID)
for nid, val in [(1, 'DG Gothic'), (2, 'Bold'), (3, 'DG Gothic Bold All;subset of Pretendard'), (4, 'DG Gothic Bold All'), (5, 'Version 1.0'), (6, 'DGGothicBoldAll'),
                 (10, 'A subset of Pretendard with the 2,350 everyday Hangul syllables, renamed. Licensed under the SIL Open Font License 1.1.'), (16, 'DG Gothic'), (17, 'Bold')]:
    name.setName(val, nid, 3, 1, 0x409); name.setName(val, nid, 1, 0, 0)
font['OS/2'].usWeightClass = 700
if 'STAT' in font:
    del font['STAT']
font.flavor = 'woff2'; font.save(os.path.join(HERE, 'fonts', 'dg-gothic-700-all.woff2'))
for f in sorted(os.listdir(os.path.join(HERE, 'fonts'))):
    print(f, os.path.getsize(os.path.join(HERE, 'fonts', f)), 'bytes')
