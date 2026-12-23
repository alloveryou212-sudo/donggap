#!/usr/bin/env python3
"""Cut the web fonts down to the characters the site actually sets, and rename them.

usage: fonts.py <used-chars.json> <out-dir> [--ttf]

The sources in fonts-src/ are Pretendard (Kil Hyung-jin), Noto Serif KR (Adobe, Google) and Sofia Sans Extra Condensed
(The Sofia Sans Project Authors), all under the SIL Open Font License 1.1. Pretendard reserves its name, and a subset is a
modified version, so the files written here carry other names: DG Gothic, DG Serif, DG Digits. Copyright and licence
notices inside the fonts are kept.
"""
import json, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'fonts-src')
FACES = {  # class in the pages -> (source file, new family, style name, weight, origin)
    'pk': ('Pretendard-Black.woff2', 'DG Gothic', 'Black', 900, 'Pretendard'),
    'pb': ('Pretendard-Bold.woff2', 'DG Gothic', 'Bold', 700, 'Pretendard'),
    'ps': ('Pretendard-SemiBold.woff2', 'DG Gothic', 'SemiBold', 600, 'Pretendard'),
    'pm': ('Pretendard-Medium.woff2', 'DG Gothic', 'Medium', 500, 'Pretendard'),
    'sb': ('NotoSerifKR-Black.hanja.woff2', 'DG Serif', 'Black', 900, 'Noto Serif KR'),
    'n9': ('SofiaSansExtraCondensed-Black.woff2', 'DG Digits', 'Black', 900, 'Sofia Sans Extra Condensed'),
    'n8': ('SofiaSansExtraCondensed-ExtraBold.woff2', 'DG Digits', 'ExtraBold', 800, 'Sofia Sans Extra Condensed'),
}
ALWAYS = {'pk': ' ', 'pb': ' ', 'ps': ' ', 'pm': ' ', 'sb': '', 'n9': '0123456789', 'n8': '0123456789'}

def rename(font, family, style, weight, origin):
    name = font['name']
    keep = {0: None, 13: None, 14: None, 7: None}
    for rec in list(name.names):
        if rec.nameID not in keep:
            name.removeNames(nameID=rec.nameID)
    full = f'{family} {style}'
    for nid, val in [(1, family), (2, 'Bold' if weight == 700 else 'Regular'), (3, f'{full};subset of {origin}'), (4, full), (5, 'Version 1.0'), (6, full.replace(' ', '')),
                     (10, f'A subset of {origin}, cut down to the characters this site sets and renamed. Licensed under the SIL Open Font License 1.1.'), (16, family), (17, style)]:
        name.setName(val, nid, 3, 1, 0x409)
        name.setName(val, nid, 1, 0, 0)
    font['OS/2'].usWeightClass = weight

def main():
    used = json.load(open(sys.argv[1], encoding='utf8'))
    out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    ttf = '--ttf' in sys.argv
    report = {}
    for cls, (src, family, style, weight, origin) in FACES.items():
        text = ''.join(sorted(set(used.get(cls, '') + ALWAYS[cls])))
        opts = subset.Options()
        opts.layout_features = ['*']      # the pages place every glyph themselves, but the live canvas measures shaped runs: keep kerning so both agree
        opts.name_IDs = ['*']; opts.name_languages = ['*']; opts.notdef_outline = True; opts.glyph_names = False; opts.hinting = False; opts.desubroutinize = True
        font = subset.load_font(os.path.join(SRC, src), opts)
        cmap = font.getBestCmap()
        missing = [c for c in text if ord(c) not in cmap and c != ' ']
        s = subset.Subsetter(opts); s.populate(text=text); s.subset(font)
        rename(font, family, style, weight, origin)
        if 'STAT' in font:      # it names its axis values by name records that are gone after the renaming, and Firefox reports a table that points nowhere
            del font['STAT']
        base = f"{family.lower().replace(' ', '-')}-{weight}"
        font.flavor = 'woff2'; font.save(os.path.join(out, base + '.woff2'))
        if ttf:
            font.flavor = None; font.save(os.path.join(out, base + '.ttf'))
        report[cls] = {'file': base + '.woff2', 'chars': len(text), 'bytes': os.path.getsize(os.path.join(out, base + '.woff2')), 'missing': ''.join(missing)}
    json.dump(report, open(os.path.join(out, 'fonts.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for cls, r in report.items():
        print(cls, r['file'], r['chars'], 'chars', r['bytes'], 'bytes', ('MISSING: ' + r['missing']) if r['missing'] else '')

main()
