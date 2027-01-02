# docs/scenes.jpg: the story in ten screens, from the walk's own pictures. usage: python3 scripts/dev/scenes.py <a folder with the pictures of both branches, star-shots and star-look (only=look)> docs/scenes.jpg
import sys; from PIL import Image
S = ['look-i-0-door', 'look-i-bts-2-ready', 'look-i-bts-5-rest2', 'look-i-hero-5-rest2', 'look-i-rescene-4-rest', 'draw-iphone-9c-picture', 'look-i-boast', 'words-iphone-4-letter-two', 'look-i-gift-blue-3-pour', 'look-i-gift-mother-6-card']
H, GAP = 956, 18; ims = [Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB') for n in S]
ims = [i.crop((0, 0, i.width, min(i.height, round(i.width * 2.17)))) for i in ims]; ims = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
o = Image.new('RGB', (sum(i.width for i in ims) + GAP * (len(ims) - 1), H), '#F4F1EA'); x = 0
for i in ims: o.paste(i, (x, 0)); x += i.width + GAP
o.save(sys.argv[2], quality=88, optimize=True, subsampling=0)
