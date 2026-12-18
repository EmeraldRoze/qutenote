"""Prototype: cut a stereograph card to one photo, keep the whole mount around it.
Usage: python3 -P stcut.py <dir with list.tsv + jpgs> <outdir>
"""
import sys, os
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)


def runs(mask, min_len=1):
    res, start = [], None
    for i, v in enumerate(list(mask) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= min_len:
                res.append((start, i))
            start = None
    return res


def cut(img, crop):
    W, H = img.size
    if crop:
        l, t, r, b = [float(x) for x in crop.split(',')]
        img = img.crop((round(l * W), round(t * H), round(W * (1 - r)), round(H * (1 - b))))
    img = img.convert('RGB')
    a = np.asarray(img).astype(np.float32)
    h, w, _ = a.shape
    lum = a.mean(axis=2)
    e = max(2, w // 100)
    ring = np.concatenate([a[:e].reshape(-1, 3), a[-e:].reshape(-1, 3), a[:, :e].reshape(-1, 3), a[:, -e:].reshape(-1, 3)])
    mount = np.median(ring, axis=0)
    near = np.abs(a - mount).sum(axis=2) < 50          # looks like bare mount
    mid = near[int(h * .3): int(h * .7)]
    colm = mid.mean(axis=0)                            # 1 = bare mount column

    # outer edges of the pair: walk in until a sustained run of picture
    run = max(3, int(w * .03))
    pic = colm < .5
    a1 = next((x for x in range(int(w * .01), w // 2) if pic[x:x + run].all()), None)
    b2 = next((x for x in range(w - int(w * .01), w // 2, -1) if pic[x - run:x].all()), None)
    if a1 is None or b2 is None:
        return None, 'no picture edges'

    # the two photos are near copies: find the shift that lines them up
    band = lum[int(h * .25): int(h * .75)]
    best, d = 1e9, None
    for dd in range(int(w * .38), int(w * .56)):
        x0, x1 = a1, b2 - dd
        if x1 - x0 < w * .2:
            continue
        sc = np.abs(band[:, x0:x1] - band[:, x0 + dd:x1 + dd]).mean()
        if sc < best:
            best, d = sc, dd
    if d is None:
        return None, 'no shift'
    b1 = b2 - d
    a2 = a1 + d
    if best > 40:
        return None, f'pair does not match ({best:.0f})'

    # rows of the photo
    rowm = near[:, a1 + (b1 - a1) // 6: b1 - (b1 - a1) // 6].mean(axis=1)
    rr = runs(rowm < .5, int(h * .3))
    if not rr:
        return None, 'no photo rows'
    top, bot = rr[0][0], rr[-1][1]
    # Dec 18: a grey road can look like a grey mount, which stopped the
    # photo early and lost the caption under it. Walk in from the card's
    # top and bottom edges instead: rows of bare card (caption lettering is
    # thin, so its rows stay mostly card) end where the photo begins.
    rm = near[:, int(w * .1): int(w * .9)].mean(axis=1)
    yb = h - 1
    while yb > h * .6 and rm[yb] > .75:
        yb -= 1
    yt = 0
    while yt < h * .4 and rm[yt] > .75:
        yt += 1
    bot, top = max(bot, yb + 1), min(top, yt)

    gap = max(0, a2 - b1)
    k = min(int(w * .008), gap // 2)
    s = min(b1 + k, a2)          # left piece ends in the mount just past the left photo
    r0 = b2 + k                  # right piece starts just past the right photo
    if r0 >= w - 2:
        return None, 'no right border'
    ow = s + (w - r0)
    o = Image.new('RGB', (ow, h))
    o.paste(img.crop((0, 0, s, h)), (0, 0))
    o.paste(img.crop((r0, 0, w, h)), (s, 0))

    def to_out(x):  # original x -> output x, None if cut away
        if x < s:
            return x
        if x >= r0:
            return x - (r0 - s)
        return None

    # Lettering in the top/bottom bands that crossed the cut-away middle gets
    # re-centred under the single photo.
    def move_text(y0, y1):
        if y1 - y0 < 4 or y1 - y0 > h * .2:
            return
        # the band must really be bare card, not sky that looks like card
        if near[y0:y1, a1:b2].mean() < .8:
            return
        ink = ~near[y0:y1]
        cf = ink.mean(axis=0) > .03
        cf[:a1 - 1] = False
        cf[b2 + 1:] = False
        cl = runs(cf)
        merged = []
        for c in cl:
            if merged and c[0] - merged[-1][1] < w * .025:
                merged[-1] = (merged[-1][0], c[1])
            else:
                merged.append(c)
        merged = [c for c in merged if c[1] - c[0] > w * .01]
        lost = [c for c in merged if c[1] > s and c[0] < r0 and ink[:, c[0]:c[1]].mean() < .3]
        if not lost:
            return
        # rows that actually carry the lost lettering
        xs0, xs1 = min(c[0] for c in lost), max(c[1] for c in lost)
        rows = runs(ink[:, xs0:xs1].mean(axis=1) > .01)
        if not rows:
            return
        ty0, ty1 = y0 + max(0, rows[0][0] - 2), y0 + min(y1 - y0, rows[-1][1] + 2)
        # clean mount to paint over the fragments left behind
        free = [x for x in range(a1, b2) if not cf[x]]
        cleanx = a1 // 2
        clean = img.crop((max(0, cleanx - 2), ty0, cleanx + 2, ty1))
        for c0, c1 in lost:
            for p0, p1 in ((c0, min(c1, s)), (max(c0, r0), c1)):
                if p1 > p0:
                    q0 = to_out(p0)
                    o.paste(clean.resize((p1 - p0 + 4, ty1 - ty0)), (q0 - 2, ty0))
        piece = img.crop((xs0 - 3, ty0, xs1 + 3, ty1))
        room = b1 - a1
        if piece.width > room:
            f = room / piece.width
            piece = piece.resize((room, max(1, round(piece.height * f))), Image.LANCZOS)
        cx = (a1 + b1) // 2
        o.paste(piece, (cx - piece.width // 2, ty0 + (ty1 - ty0 - piece.height) // 2))

    # Dec 18: rebuild each caption band whole instead of patching pieces
    # (patching left stray fragments and streaks on the grey mounts). The
    # band under the single photo is repainted as plain mount (its own
    # colour and grain) and the WHOLE caption is set back in, centred under
    # the photo, shrunk only if it is wider than the photo.
    sd = ring.std(axis=0)
    rng = np.random.default_rng(7)

    def rebuild_band(y0, y1):
        if y1 - y0 < 6:
            return
        # stay off the card's own worn edge
        y0, y1 = max(y0, int(h * .015)), min(y1, int(h * .985))
        if y1 - y0 < 6:
            return
        band_ink = ~near[y0:y1, a1:b2]
        # lettering rows first (inked but not solid), then the columns
        # that carry ink within just those rows
        rowf = band_ink.mean(axis=1)
        trow = (rowf > .03) & (rowf < .6)
        if not trow.any():
            return
        sub = band_ink[trow]
        cols = sub.mean(axis=0) > .08
        # keep only the lettering: the biggest cluster of inked columns
        # (gaps under 3% of the card join), not shadows at the photo edge
        cl = []
        for c in runs(cols):
            if cl and c[0] - cl[-1][1] < w * .03:
                cl[-1] = (cl[-1][0], c[1])
            else:
                cl.append(c)
        if not cl:
            return
        big = max(cl, key=lambda c: sub[:, c[0]:c[1]].sum())
        cols = np.zeros_like(cols)
        cols[big[0]:big[1]] = True
        rows = band_ink[:, cols].mean(axis=1) > .02
        rr2 = runs(rows)
        if not rr2:
            return
        ty0, ty1 = y0 + max(0, rr2[0][0] - 3), y0 + min(y1 - y0, rr2[-1][1] + 3)
        xs = np.where(cols)[0]
        xs0, xs1 = a1 + max(0, xs[0] - 3), a1 + xs[-1] + 4
        # only rebuild when the caption actually crossed the cut
        if xs1 <= s:
            return
        piece = img.crop((xs0, ty0, xs1, ty1))
        fx0, fx1 = max(0, a1 - 4), min(o.width, s)
        # the band's own bare-card colour, sampled right there
        bare = a[ty0:ty1, a1:b2][near[ty0:ty1, a1:b2]]
        col = np.median(bare, axis=0) if len(bare) > 50 else mount
        grain = bare.std(axis=0) if len(bare) > 50 else sd
        fill = (col + rng.normal(0, 1, (ty1 - ty0, fx1 - fx0, 3)) * np.minimum(grain, 6)).clip(0, 255).astype(np.uint8)
        o.paste(Image.fromarray(fill), (fx0, ty0))
        room = int((b1 - a1) * .96)
        if piece.width > room:
            f = room / piece.width
            piece = piece.resize((room, max(1, round(piece.height * f))), Image.LANCZOS)
        cx = (a1 + b1) // 2
        o.paste(piece, (cx - piece.width // 2, ty0 + (ty1 - ty0 - piece.height) // 2))

    rebuild_band(2, top - 2)
    rebuild_band(bot + 2, h - 2)
    return o, f'cut {s/w:.3f} {r0/w:.3f} match {best:.0f}'


ok = 0
lines = [l.split('\t') for l in open(os.path.join(src, 'list.tsv')).read().splitlines()]
for pid, status, url, crop in lines:
    try:
        im = Image.open(os.path.join(src, pid + '.jpg'))
        o, why = cut(im, crop)
    except Exception as e:
        o, why = None, 'error ' + str(e)
    print(pid[:8], status, why)
    if o:
        o.save(os.path.join(out, pid + '.jpg'), quality=90)
        ok += 1
print('done', ok, '/', len(lines))
