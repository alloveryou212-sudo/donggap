#!/usr/bin/env python3
"""Cut the fonts for the scene (scene/) down to the characters it sets.

usage: python3 scripts/scene-fonts.py [folder for .ttf copies]

The gothic, digit and hanja faces are cut by scripts/fonts.py from the strings in scene/index.html, scene.js, rings.js
and the names in scene/data.json, the same way the site's are. What a family member writes cannot be known ahead and is
set in a face of its own, DG Myeongjo (a subset of Noto Serif KR Bold, SIL Open Font License 1.1): the 2,350 everyday
Hangul syllables in one file and the Latin letters, digits and marks in another.
"""
import json, os, re, subprocess, sys, tempfile
from fontTools import subset

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HERE = os.path.join(ROOT, 'scene')
TTF = sys.argv[1] if len(sys.argv) > 1 else None
read = lambda name: open(os.path.join(HERE, name), encoding='utf8').read()

page = read('index.html') + read('scene.js') + read('rings.js')
data = json.loads(read('data.json'))
names = ''.join(n[0] for rows in data['names'].values() for n in rows)
han = ''.join(sorted(set(re.findall(r'[\u4e00-\u9fff]', page))))
punct = ' 0123456789.,·…?!:;()[]<>+-−/%&\'"“”‘’~*#@'
used = {'pk': page + punct, 'pb': page + names + punct, 'pm': page + punct, 'ps': '', 'sb': han, 'n9': '0123456789?', 'n8': ''}
os.makedirs(os.path.join(HERE, 'fonts'), exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    spec = os.path.join(tmp, 'used.json'); json.dump(used, open(spec, 'w', encoding='utf8'), ensure_ascii=False)
    out = os.path.join(tmp, 'out')
    subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'fonts.py'), spec, out] + (['--ttf'] if TTF else []), check=True, stdout=subprocess.DEVNULL)
    for f in ['dg-gothic-900', 'dg-gothic-700', 'dg-gothic-500', 'dg-digits-900', 'dg-serif-900']:
        os.replace(os.path.join(out, f + '.woff2'), os.path.join(HERE, 'fonts', f + '.woff2'))
        if TTF:
            os.makedirs(TTF, exist_ok=True)
            os.replace(os.path.join(out, f + '.ttf'), os.path.join(TTF, f + '.ttf'))

ksx = ''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
latin = ''.join(chr(c) for c in range(0x20, 0x7F)) + '·‘’“”…'
for src, text, part in [('NotoSerifKR-Bold.korean.woff2', ksx, 'ko'), ('NotoSerifKR-Bold.latin.woff2', latin, 'la')]:
    opts = subset.Options(); opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.name_languages = ['*']; opts.notdef_outline = True; opts.glyph_names = False; opts.hinting = False
    font = subset.load_font(os.path.join(ROOT, 'fonts-src', src), opts)
    s = subset.Subsetter(opts); s.populate(text=text); s.subset(font)
    name = font['name']
    for rec in list(name.names):
        if rec.nameID not in (0, 7, 13, 14):
            name.removeNames(nameID=rec.nameID)
    for nid, val in [(1, 'DG Myeongjo'), (2, 'Bold'), (3, f'DG Myeongjo Bold {part};subset of Noto Serif KR'), (4, 'DG Myeongjo Bold'), (5, 'Version 1.0'), (6, 'DGMyeongjo-Bold'),
                     (10, 'A subset of Noto Serif KR Bold, renamed. Licensed under the SIL Open Font License 1.1.'), (16, 'DG Myeongjo'), (17, 'Bold')]:
        name.setName(val, nid, 3, 1, 0x409); name.setName(val, nid, 1, 0, 0)
    font['OS/2'].usWeightClass = 700
    if 'STAT' in font:
        del font['STAT']
    if 'fvar' in font:
        raise SystemExit(src + ' is a variable font: use a static Bold')
    base = f'dg-myeongjo-700-{part}'
    font.flavor = 'woff2'; font.save(os.path.join(HERE, 'fonts', base + '.woff2'))
    if TTF:
        font.flavor = None; font.save(os.path.join(TTF, base + '.ttf'))
    print(base + '.woff2', len(font.getBestCmap()), 'chars', os.path.getsize(os.path.join(HERE, 'fonts', base + '.woff2')), 'bytes')
