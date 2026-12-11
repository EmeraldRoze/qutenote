# Fill in the handwriting sheets with our own pen-plotter letters:
# every box gets a different variant, every sentence is written three
# times with a different seed, so the sheets show the variety.
#   .venv/bin/python fill.py
import os, sys
from PIL import ImageDraw
import make_sheets as M
import write as Wr

INK = (32, 36, 62)          # blue-black, like a gel pen
PEN = 6                     # 0.5 mm at 300 dpi
NAMES = {'PENJAMIN': 'penjamin', 'ALL WRITE': 'allwrite', 'DOODLE DO': 'doodledo', 'WONKY': 'wonky'}


def draw(d, strokes, ox, oy, k):
    for s in strokes:
        pts = [(ox + x * k, oy - y * k) for x, y in s]
        if len(pts) == 1: pts = pts * 2
        d.line(pts, fill=INK, width=PEN, joint='curve')
        r = PEN / 2
        for p in (pts[0], pts[-1]):
            d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=INK)


def fill_cells(im, hand):
    d = ImageDraw.Draw(im); g = hand['glyphs']
    for kind, c, rep, x0, y0, cw, rh, base, xline in M.GEOM:
        if c not in g: continue
        vs = g[c]['variants']; v = vs[rep % len(vs)]
        k = xline * 1.45                    # x-height in pixels (GEOM stores the size); a touch big, like real writing
        w = g[c]['advs'][rep % len(vs)] * k
        if w > cw * 0.8: k *= cw * 0.8 / w; w = cw * 0.8
        draw(d, v, x0 + (cw - w) / 2, base, k)


def fill_lines(im, hand, seed0):
    d = ImageDraw.Draw(im)
    for kind, text, rep, x0, base, width, xpx in M.GEOM:
        k = xpx * 0.62
        st = Wr.layout(hand, text, width=width / k - 1, seed=seed0 * 100 + rep * 7 + len(text))
        # layout puts the first baseline at y=0 with y DOWN
        for s in st:
            pts = [(x0 + 10 + x * k, base + y * k) for x, y in s]
            if len(pts) == 1: pts = pts * 2
            d.line(pts, fill=INK, width=PEN, joint='curve')
            r = PEN / 2
            for p in (pts[0], pts[-1]):
                d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=INK)


def main():
    outdir = os.path.expanduser('~/Desktop/QuteNote-handwriting-sheets')
    for name, code, ref in M.FONTS:
        hn = NAMES[name]
        p = os.path.join(Wr.HERE, 'hands', f'{hn}.json')
        if not os.path.exists(p): print('no hand yet', hn); continue
        hand = Wr.load(hn); total = 5; pages = []
        for page, (title, chars) in enumerate([('Lowercase  a to z', M.LOWER), ('Capitals  A to Z', M.UPPER), ('Numbers and marks', M.OTHER)], 1):
            im = M.cells(name, code, ref, page, total, title, chars); fill_cells(im, hand); pages.append(im)
        for page, sents in ((4, M.SENT[:3]), (5, M.SENT[3:])):
            im = M.lines(name, code, ref, page, total, sents); fill_lines(im, hand, page); pages.append(im)
        out = os.path.join(outdir, f'{name.title().replace(" ", "")}-FILLED.pdf')
        pages[0].save(out, save_all=True, append_images=pages[1:], resolution=M.DPI)
        for i in (0, 3): pages[i].resize((1275, 1650)).save(f'/private/tmp/claude-501/s/292420402885/scratchpad/filled_{code}_{i+1}.png')
        print(out)


if __name__ == '__main__':
    main()
