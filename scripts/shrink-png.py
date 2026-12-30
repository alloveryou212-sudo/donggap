#!/usr/bin/env python3
"""Save the link pictures in 64 colours: a tenth of the weight, the same to the eye.

usage: python3 scripts/shrink-png.py site/og      (build.mjs runs it; needs pillow)
"""
import os, sys
from PIL import Image

folder = sys.argv[1]
before = after = 0
for name in sorted(os.listdir(folder)):
    if not name.endswith('.png'):
        continue
    file = os.path.join(folder, name)
    before += os.path.getsize(file)
    Image.open(file).convert('RGB').quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(file, optimize=True)
    after += os.path.getsize(file)
print(f'{folder}: {before // 1024} KB -> {after // 1024} KB')
