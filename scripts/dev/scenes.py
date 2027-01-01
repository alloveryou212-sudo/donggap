# docs/scenes.png: the story in ten screens, from the walk's own pictures. usage: python3 scripts/dev/scenes.py <star-shots folder> docs/scenes.png
import sys; from PIL import Image
S = ['iphone-00-door', 'draw-iphone-1-ready', 'solo-iphone-1-ready', 'light-iphone-hope-k6-aura', 'shard-iphone-rainbow', 'draw-iphone-9c-picture', 'draw-iphone-piece-galaxy', 'words-iphone-4-letter-two', 'day-iphone-5-under', 'light-iphone-mother-k5-aura']
H, GAP = 956, 18; ims = [Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB') for n in S]
ims = [i.crop((0, 0, i.width, min(i.height, round(i.width * 2.17)))) for i in ims]; ims = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
o = Image.new('RGB', (sum(i.width for i in ims) + GAP * (len(ims) - 1), H), '#F4F1EA'); x = 0
for i in ims: o.paste(i, (x, 0)); x += i.width + GAP
o.quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(sys.argv[2], optimize=True)
