"""Turn the four pen-plotter hands into real fonts for the app (Emerald, Dec 11:
"update the fonts in the app with the names you have").

  Penjamin = handtextai Font 7, All Write = 3, Doodle Do = 10, Wonky = 8

Each hand in hands/<name>.json is single pen strokes, four variants per
character. Here every stroke is inked at one monoline pen width and saved as
a TrueType font. Variant 0 is the default glyph; a contextual-alternates
feature (calt, on by default in Safari, Chrome and pdfkit's fontkit) cycles
the next letters through variants 1, 2, 3, so the two p's in "happy" never
match and no letter sits next to its own twin.

Writes apps/web/public/fonts/pens/QN<Name>.woff2 and
apps/api/assets/pens/QN<Name>.ttf.

Run: tools/handwriting/.venv/bin/python tools/handwriting/tofont.py
"""
import json, os
import math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
WEB = os.path.join(ROOT, 'apps/web/public/fonts/pens')
API = os.path.join(ROOT, 'apps/api/assets/pens')

HANDS = [  # json name, family, file stem
    ('penjamin', 'QN Penjamin', 'QNPenjamin'),
    ('allwrite', 'QN All Write', 'QNAllWrite'),
    ('doodledo', 'QN Doodle Do', 'QNDoodleDo'),
    ('wonky', 'QN Wonky', 'QNWonky', True),
]
UPM = 1000
XH = 430          # x-height in font units
PEN = 0.058       # pen width, in x-heights (matches write.py's PNG proofs)


def gname(c, k):
    base = 'u%04X' % ord(c)
    return base if k == 0 else f'{base}.v{k}'


def _area(ring):
    return sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(len(ring))) / 2


def _disc(cx, cy, r, n=12):
    return [(cx + r * math.cos(-2 * math.pi * i / n), cy + r * math.sin(-2 * math.pi * i / n)) for i in range(n)]


def _stroke_ring(pts, r):
    """One closed outline round a polyline: left side out, round cap, right
    side back, round cap. Sharp bends get a disc patched on top."""
    clean = [pts[0]]
    for p in pts[1:]:
        if math.dist(p, clean[-1]) > r * 0.25:
            clean.append(p)
    pts = clean
    if len(pts) < 2:
        return [_disc(pts[0][0], pts[0][1], r * 1.24)]
    n = len(pts)
    dirs = []
    for i in range(n - 1):
        dx, dy = pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]
        L = math.hypot(dx, dy) or 1
        dirs.append((dx / L, dy / L))
    left, right, patches = [], [], []
    for i in range(n):
        if i == 0:
            d = dirs[0]; k = 1
        elif i == n - 1:
            d = dirs[-1]; k = 1
        else:
            a, b = dirs[i - 1], dirs[i]
            bx, by = a[0] + b[0], a[1] + b[1]
            L = math.hypot(bx, by)
            cosh = max(L / 2, 0.5)                    # cos of half the turn, miter capped at 2x
            d = (bx / L, by / L) if L > 1e-6 else b
            k = 1 / cosh
            if a[0] * b[0] + a[1] * b[1] < 0.82:       # turn sharper than ~35 deg
                patches.append(_disc(pts[i][0], pts[i][1], r))
        nx, ny = -d[1], d[0]
        left.append((pts[i][0] + nx * r * k, pts[i][1] + ny * r * k))
        right.append((pts[i][0] - nx * r * k, pts[i][1] - ny * r * k))
    def cap(c, d, a0):
        ang = math.atan2(d[1], d[0])
        return [(c[0] + r * math.cos(ang + a0 - math.pi * j / 6), c[1] + r * math.sin(ang + a0 - math.pi * j / 6)) for j in range(1, 6)]
    ring = left + cap(pts[-1], dirs[-1], math.pi / 2) + right[::-1] + cap(pts[0], (-dirs[0][0], -dirs[0][1]), math.pi / 2)
    return [ring] + patches


def outline(strokes):
    r = PEN * XH / 2
    pen = TTGlyphPen(None)
    for st in strokes:
        pts = [(x * XH, y * XH) for x, y in st]
        for ring in _stroke_ring(pts, r):
            if _area(ring) > 0:          # TrueType: every contour clockwise, overlaps fill (nonzero)
                ring = ring[::-1]
            cs = [(round(x), round(y)) for x, y in ring]
            cs = [c for i, c in enumerate(cs) if c != cs[i - 1]]
            if len(cs) < 3:
                continue
            pen.moveTo(cs[0])
            for c in cs[1:]:
                pen.lineTo(c)
            pen.closePath()
    return pen.glyph()


def build(name, family, stem, amp_to_and=False):
    hand = json.load(open(os.path.join(HERE, 'hands', f'{name}.json')))
    meta, G = hand['meta'], hand['glyphs']
    nv = meta['variants']
    order, glyphs, advances, cmap = ['.notdef', 'space'], {}, {}, {32: 'space'}
    empty = TTGlyphPen(None).glyph()
    glyphs['.notdef'] = empty; glyphs['space'] = empty
    advances['.notdef'] = (round(0.6 * XH), 0); advances['space'] = (round(meta['space'] * XH), 0)
    lo, hi = 0, 0
    for c, g in G.items():
        advs = g.get('advs', [g['adv']] * nv)
        for k in range(nv):
            n = gname(c, k)
            order.append(n)
            glyphs[n] = outline(g['variants'][k])
            glyphs[n].recalcBounds(None) if False else None
            advances[n] = (max(1, round((advs[k] + meta['gap'] + PEN) * XH)), 0)
            for st in g['variants'][k]:
                for x, y in st:
                    lo, hi = min(lo, y), max(hi, y)
        cmap[ord(c)] = gname(c, 0)
    asc = round(hi * XH + PEN * XH + 40); desc = round(lo * XH - PEN * XH - 40)

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    glyf = fb.font['glyf']
    metrics = {}
    for n in order:
        gl = glyf[n]; gl.recalcBounds(glyf)
        metrics[n] = (advances[n][0], getattr(gl, 'xMin', 0))
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=asc, descent=desc)
    fb.setupNameTable({'familyName': family, 'styleName': 'Regular',
                       'copyright': 'QuteNote. Drawn for QuteNote, Dec 2026.'})
    fb.setupOS2(sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=0,
                usWinAscent=asc, usWinDescent=-desc, sxHeight=XH, sCapHeight=round(XH * 1.45),
                fsType=0)
    fb.setupPost()

    chars = [c for c in G]
    classes = '\n'.join(f'@v{k} = [{" ".join(gname(c, k) for c in chars)}];' for k in range(nv))
    singles = '\n'.join(f'lookup A{k} {{ sub @v0 by @v{k}; }} A{k};' for k in range(1, nv))
    rules = '\n'.join(f'  sub @v{k - 1} @v0\' lookup A{k};' for k in range(1, nv))
    # Emerald, Dec 18: Wonky's & reads like a capital I ("Emerald I Ryan"),
    # so in Wonky an & is written out as the word "and". It runs before the
    # cycle, so the a, n, d still get their varied shapes.
    amp = ''
    if amp_to_and and '&' in G and all(c in G for c in 'and'):
        amp = f'lookup ampand {{ sub {gname("&", 0)} by {gname("a", 0)} {gname("n", 0)} {gname("d", 0)}; }} ampand;\n'
    fea = f'{classes}\n{singles}\n{amp}lookup cycle {{\n{rules}\n}} cycle;\nfeature calt {{ {"lookup ampand; " if amp else ""}lookup cycle; }} calt;\n'
    addOpenTypeFeaturesFromString(fb.font, fea)

    os.makedirs(WEB, exist_ok=True); os.makedirs(API, exist_ok=True)
    ttf = os.path.join(API, f'{stem}.ttf')
    fb.save(ttf)
    f = TTFont(ttf); f.flavor = 'woff2'; f.save(os.path.join(WEB, f'{stem}.woff2'))
    print(family, len(order), 'glyphs', os.path.getsize(ttf) // 1024, 'KB ttf',
          os.path.getsize(os.path.join(WEB, f'{stem}.woff2')) // 1024, 'KB woff2', 'asc', asc, 'desc', desc)


if __name__ == '__main__':
    import sys
    only = sys.argv[1:]  # e.g. `tofont.py wonky` rebuilds just that hand
    for h in HANDS:
        if not only or h[0] in only:
            build(*h)
