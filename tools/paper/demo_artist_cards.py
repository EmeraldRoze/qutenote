"""Ten simple, obviously-fake card pictures for the demo artists (Emerald,
Dec 13: "add 10 demo accounts so we can test the tinder approval"). Sizes are
picked so every swipe reason has a card to try it on.
Run: tools/handwriting/.venv/bin/python tools/paper/demo_artist_cards.py OUTDIR
"""
import sys, random
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]
CARDS = [  # file, title, w, h, bg, ink
 ('01', 'Lemon Sunday', 2700, 3600, '#F3E9B5', '#1E3A5F'),
 ('02', 'Harbor at Dusk', 3600, 2700, '#20345A', '#F2C86B'),   # horizontal, fine
 ('03', 'Tiny Mushrooms', 1200, 1600, '#E9D7C3', '#7A2E1F'),   # LOW RES
 ('04', 'Square Garden', 2700, 2700, '#CFE3C9', '#2F5233'),    # WRONG SHAPE
 ('05', 'Peach Season', 2700, 3600, '#F6C9A8', '#6B2D2D'),
 ('06', 'Night Swim', 2700, 3600, '#0F2238', '#9FD3E8'),
 ('07', 'Blurry Cat', 900, 1200, '#DADADA', '#333333'),        # VERY LOW RES
 ('08', 'Desert Road', 3600, 2700, '#E7B98A', '#5A3A22'),      # horizontal, fine
 ('09', 'Tall Tulips', 2000, 3600, '#F4D6E0', '#8C2C4E'),      # WRONG SHAPE (too tall)
 ('10', 'Blue Teapot', 2700, 3600, '#DDE8F4', '#1F4E8C'),
]
FONT = '/System/Library/Fonts/Supplemental/Georgia.ttf'
for i, (f, title, w, h, bg, ink) in enumerate(CARDS):
    rnd = random.Random(i)
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im)
    u = min(w, h)
    for _ in range(9):  # soft shapes
        r = rnd.uniform(.08, .28) * u; x = rnd.uniform(0, w); y = rnd.uniform(0, h * .8)
        col = ink if rnd.random() < .35 else bg
        d.ellipse((x - r, y - r, x + r, y + r), outline=ink, width=max(4, u // 120), fill=None if col == bg else None)
    d.ellipse((w * .5 - u * .22, h * .38 - u * .22, w * .5 + u * .22, h * .38 + u * .22), fill=ink)
    ft = ImageFont.truetype(FONT, int(u * .085)); fs = ImageFont.truetype(FONT, int(u * .035))
    tw = d.textlength(title, font=ft); d.text(((w - tw) / 2, h * .72), title, font=ft, fill=ink)
    s = 'DEMO CARD  ·  %d x %d' % (w, h); sw = d.textlength(s, font=fs); d.text(((w - sw) / 2, h * .72 + u * .12), s, font=fs, fill=ink)
    im.save(f'{OUT}/{f}.jpg', quality=82)
print('ok')
