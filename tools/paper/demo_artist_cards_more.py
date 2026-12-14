"""Extra cards for the ten demo artists (Emerald, Dec 13: "remember each artist
is going to be sending multiple cards"). Writes NN-K.jpg = artist NN's card K,
in that artist's colours. Mostly print-ready, with a few problem files.
Run: tools/handwriting/.venv/bin/python tools/paper/demo_artist_cards_more.py OUTDIR
"""
import sys, random
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]
ART = {  # artist: (bg, ink, [titles])
 '01': ('#F3E9B5', '#1E3A5F', ['Lemon Tuesday', 'Citrus Window', 'Sunny Porch']),
 '02': ('#20345A', '#F2C86B', ['Lighthouse', 'Pier Lights']),
 '03': ('#E9D7C3', '#7A2E1F', ['Forest Floor', 'Fern Study', 'Acorn Cap']),
 '04': ('#CFE3C9', '#2F5233', ['Herb Pots', 'Greenhouse']),
 '05': ('#F6C9A8', '#6B2D2D', ['Apricot Jam', 'Orchard Row', 'Picnic', 'Peach Pit']),
 '06': ('#0F2238', '#9FD3E8', ['Moon Pool', 'Deep End']),
 '07': ('#DADADA', '#333333', ['Cat Nap', 'Yarn Ball', 'Window Cat']),
 '08': ('#E7B98A', '#5A3A22', ['Cactus Bloom', 'Mesa']),
 '09': ('#F4D6E0', '#8C2C4E', ['Peony', 'Ranunculus', 'Bouquet']),
 '10': ('#DDE8F4', '#1F4E8C', ['Blue Cups', 'Tea Towel']),
}
SIZE = [(2700, 3600), (3600, 2700), (2700, 3600), (1500, 2000), (2700, 3600), (2400, 2400)]
FONT = '/System/Library/Fonts/Supplemental/Georgia.ttf'
n = 0
for a, (bg, ink, titles) in ART.items():
    for k, title in enumerate(titles, start=2):
        w, h = SIZE[n % len(SIZE)]; n += 1
        rnd = random.Random(n * 7)
        im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); u = min(w, h)
        for _ in range(7):
            r = rnd.uniform(.06, .22) * u; x = rnd.uniform(0, w); y = rnd.uniform(0, h * .8)
            d.rectangle((x - r, y - r, x + r, y + r), outline=ink, width=max(4, u // 120))
        d.regular_polygon((w * .5, h * .38, u * .22), 3 + n % 4, fill=ink)
        ft = ImageFont.truetype(FONT, int(u * .085)); fs = ImageFont.truetype(FONT, int(u * .035))
        tw = d.textlength(title, font=ft); d.text(((w - tw) / 2, h * .72), title, font=ft, fill=ink)
        s = 'DEMO CARD  ·  %d x %d' % (w, h); sw = d.textlength(s, font=fs); d.text(((w - sw) / 2, h * .72 + u * .12), s, font=fs, fill=ink)
        im.save(f'{OUT}/{a}-{k}.jpg', quality=82)
        print(f'{a}-{k}\t{title}\t{w}\t{h}')
