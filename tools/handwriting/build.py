# QuteNote pen-plotter hands: turn reference letter pictures into OUR OWN
# single-stroke letters, each with several variants.
#
#   .venv/bin/python build.py            # all four hands
#   .venv/bin/python build.py penjamin   # one
#
# Pipeline, per character:
#   1. the reference picture is only a starting sketch (ref/<font>/, never
#      committed): threshold, then thin it to a 1px centreline;
#   2. the centreline is traced into pen strokes (polylines), simplified
#      and smoothed, so it is a pen PATH, not an outline;
#   3. our own design changes are applied per hand (slant, proportions,
#      softer curves, a terminal flick), so the letters are redrawn, not
#      copied;
#   4. VARIANTS: each character gets N versions, each bent by its own smooth
#      random warp and its own small tilt/scale/stroke-end changes, so two
#      p's in "happy" are never the same shape.
# Output: hands/<name>.json  {meta, glyphs: {char: {adv, variants: [[stroke]]}}}
# where a stroke is [[x, y], ...] in units: baseline y=0, up is +y, x-height ~ 1.

import json, math, os, sys, random, zlib
import numpy as np
from PIL import Image
from skimage.morphology import skeletonize

HERE = os.path.dirname(os.path.abspath(__file__))

CHARS = list('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') + list(".,!?'\"-:;()&@$#/+=%")

# Our design moves per hand. These are what make the letters ours:
#   slant   shear added to every letter (+ leans right)
#   wide    horizontal proportion
#   tall    vertical proportion
#   soften  extra smoothing passes (rounder, calmer curves)
#   flick   how far the last stroke of a letter runs on, as a fraction of x-height
#   warp    how much each variant is bent (fraction of x-height)
# Dec 11 evening, Emerald: "make them one percent different ... you're
# making them too distinct and they're illegible." So the design moves are
# now tiny (a hair of slant and width), and each version only breathes.
HANDS = {
    'penjamin':  dict(ref=7,  slant=0.015, wide=1.01, tall=1.00, soften=1, flick=0.0, warp=0.03, variants=4, gap=-0.06, space=0.7),
    'allwrite':  dict(ref=3,  slant=0.015, wide=1.01, tall=1.00, soften=1, flick=0.0, warp=0.03, variants=4),
    'doodledo':  dict(ref=10, slant=0.015, wide=1.01, tall=1.00, soften=1, flick=0.0, warp=0.03, variants=4),
    'wonky':     dict(ref=8,  slant=0.015, wide=1.01, tall=1.00, soften=1, flick=0.0, warp=0.03, variants=4),
}

N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def load(ref, c):
    p = os.path.join(HERE, 'ref', str(ref), f'{ord(c):04x}.png')
    if not os.path.exists(p):
        return None
    a = np.array(Image.open(p).convert('RGBA'))[..., 3].astype(float)
    # Dec 11: blur away the brush's notched edges first, or the centreline
    # picks up every notch and the letter comes out wobbly.
    from scipy.ndimage import gaussian_filter
    m = gaussian_filter(a, 1.6) > 110
    # and fill the little white specks the brush leaves INSIDE a stroke, or
    # the centreline splits around them into broken dashes
    from skimage.morphology import remove_small_holes
    return remove_small_holes(m, max_size=80)


def metrics(ref):
    """Baseline and x-height, read off the reference 'x' (and 'v', 'z' as a check)."""
    bases, tops = [], []
    for c in 'xvz':
        m = load(ref, c)
        if m is None or not m.any():
            continue
        ys = np.where(m.any(axis=1))[0]
        bases.append(ys.max()); tops.append(ys.min())
    base = float(np.median(bases)); xh = float(np.median([b - t for b, t in zip(bases, tops)]))
    return base, xh


def trace(skel, thick):
    """Skeleton pixels -> list of polylines (row, col)."""
    H, W = skel.shape
    pts = set(zip(*np.where(skel)))

    def nb(p):
        r, c = p
        return [(r + dr, c + dc) for dr, dc in N8 if (r + dr, c + dc) in pts]

    deg = {p: len(nb(p)) for p in pts}
    nodes = {p for p in pts if deg[p] != 2}
    used = set()  # edges as frozenset pairs
    lines = []

    def walk(start, nxt):
        line = [start, nxt]
        used.add(frozenset((start, nxt)))
        prev, cur = start, nxt
        while cur not in nodes:
            cand = [q for q in nb(cur) if q != prev and frozenset((cur, q)) not in used]
            if not cand:
                break
            # prefer straight-ish continuation
            q = cand[0]
            used.add(frozenset((cur, q)))
            prev, cur = cur, q
            line.append(cur)
            if cur == start:
                break
        return line

    for n in nodes:
        for q in nb(n):
            if frozenset((n, q)) not in used:
                lines.append(walk(n, q))
    # closed loops with no node (an 'o')
    left = [p for p in pts if all(frozenset((p, q)) not in used for q in nb(p))]
    seen = set()
    for p in left:
        if p in seen:
            continue
        nbs = nb(p)
        if not nbs:
            continue
        ln = walk(p, nbs[0])
        seen.update(ln)
        lines.append(ln)
    # SPURS: a thick pen end thins into a little fork. A short piece that runs
    # from a junction out to a free end is a fork, not a stroke: drop it.
    t = max(2.0, float(np.sum(thick)) / max(1, len(pts)))
    keep = []
    for l in lines:
        d0, d1 = deg.get(l[0], 0), deg.get(l[-1], 0)
        free_to_junction = (d0 == 1 and d1 >= 3) or (d1 == 1 and d0 >= 3)
        if free_to_junction and len(l) < 0.9 * t:
            continue
        if len(l) >= 4:
            keep.append(l)
    return keep


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    L = np.hypot(*ab)
    if L < 1e-6:
        # a closed loop (an 'o'): split at the point farthest from the start
        far = max(range(1, len(pts) - 1), key=lambda i: math.dist(pts[0], pts[i]))
        return rdp(pts[:far + 1], eps)[:-1] + rdp(pts[far:], eps)
    d = [abs(ab[0] * (p[1] - a[1]) - ab[1] * (p[0] - a[0])) / L for p in pts[1:-1]]
    i = int(np.argmax(d)) + 1
    if d[i - 1] > eps:
        return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]


def drop_stubs(lines):
    """Throw away short side stubs that hug another stroke (notches along a
    brush edge thin into them and show up as little dashes). A short mark
    that stands apart, like the dot on an i, stays."""
    def length(l):
        return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(l, l[1:]))
    keep = []
    for i, l in enumerate(lines):
        if length(l) < 0.3:
            others = [p for j, o in enumerate(lines) if j != i and length(o) >= 0.3 for p in o]
            if others and min(math.hypot(x - ox, y - oy) for x, y in l for ox, oy in others) < 0.2:
                continue
        keep.append(l)
    return keep


def smooth(pts, k):
    """Moving average over 2k+1 points, ends pinned: irons out pixel steps."""
    if len(pts) < 2 * k + 3:
        return pts
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b = max(0, i - k), min(len(pts), i + k + 1)
        out.append((sum(p[0] for p in pts[a:b]) / (b - a), sum(p[1] for p in pts[a:b]) / (b - a)))
    out.append(pts[-1])
    return out


def chaikin(pts, n):
    for _ in range(n):
        if len(pts) < 3:
            return pts
        out = [pts[0]]
        for p, q in zip(pts[:-1], pts[1:]):
            out += [(0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]),
                    (0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1])]
        out.append(pts[-1])
        pts = out
    return pts


def join_strokes(lines, tol):
    """Glue pieces that meet end-to-end into longer pen strokes (fewer lifts)."""
    lines = [list(l) for l in lines]
    changed = True
    while changed:
        changed = False
        for i in range(len(lines)):
            for j in range(len(lines)):
                if i == j or not lines[i] or not lines[j]:
                    continue
                a, b = lines[i], lines[j]
                for ra in (False, True):
                    for rb in (False, True):
                        A = a[::-1] if ra else a
                        B = b[::-1] if rb else b
                        if math.dist(A[-1], B[0]) <= tol:
                            # only when directions roughly continue
                            v1 = np.subtract(A[-1], A[max(0, len(A) - 4)])
                            v2 = np.subtract(B[min(3, len(B) - 1)], B[0])
                            cosang = np.dot(v1, v2) / ((np.linalg.norm(v1) * np.linalg.norm(v2)) or 1)
                            if cosang > -0.2:
                                lines[i] = A + B[1:]
                                lines[j] = []
                                changed = True
                                break
                    if changed: break
                if changed: break
            if changed: break
    return [l for l in lines if len(l) >= 2]


def order(strokes):
    """Pen order: left to right, roughly, each stroke started from its nearer end."""
    strokes = sorted(strokes, key=lambda s: min(p[0] for p in s))
    out, cur = [], None
    rest = strokes[:]
    while rest:
        if cur is None:
            s = rest.pop(0)
        else:
            k = min(range(len(rest)), key=lambda i: min(math.dist(cur, rest[i][0]), math.dist(cur, rest[i][-1])))
            s = rest.pop(k)
            if math.dist(cur, s[-1]) < math.dist(cur, s[0]):
                s = s[::-1]
        out.append(s)
        cur = s[-1]
    return out


def base_glyph(mask, base, xh, h):
    skel = skeletonize(mask)
    lines = trace(skel, mask)
    # any separate mark (the dot of ! ? i j ; :) whose line got lost: a tiny pen circle
    from scipy import ndimage as _nd
    lab, n = _nd.label(mask)
    covered = {lab[r, c] for l in lines for r, c in l}
    for k in range(1, n + 1):
        if k in covered:
            continue
        ys, xs = np.where(lab == k)
        if len(xs) < 6:
            continue
        cy, cx = ys.mean(), xs.mean(); rr = max(1.5, 0.5 * min(ys.ptp() if hasattr(ys,'ptp') else (ys.max()-ys.min()), xs.max() - xs.min()) / 2)
        lines.append([(int(round(cy + rr * math.sin(t / 6 * math.pi))), int(round(cx + rr * math.cos(t / 6 * math.pi)))) for t in range(13)])
    # to units: x right, y up from baseline, x-height = 1
    lines = [[((c) / xh, (base - r) / xh) for r, c in l] for l in lines]
    lines = join_strokes(lines, tol=2.5 / xh)
    lines = [smooth(l, 3) for l in lines]
    lines = drop_stubs(lines)
    lines = [rdp(l, 1.0 / xh) for l in lines]
    lines = [chaikin(l, h['soften']) for l in lines]
    if not lines:
        return None
    xs = [p[0] for l in lines for p in l]
    x0 = min(xs)
    lines = [[(x - x0, y) for x, y in l] for l in lines]
    # our design moves: proportion and slant
    lines = [[(x * h['wide'] + y * h['slant'], y * h['tall']) for x, y in l] for l in lines]
    # the flick: the last stroke runs on a little in its own direction
    if h['flick'] > 0 and lines:
        last = max(lines, key=lambda l: max(p[0] for p in l))
        if len(last) >= 3:
            (x1, y1), (x2, y2) = last[-3], last[-1]
            d = math.hypot(x2 - x1, y2 - y1) or 1
            ext = h['flick']
            last.append((x2 + (x2 - x1) / d * ext, y2 + (y2 - y1) / d * ext * 0.6))
    xs = [p[0] for l in lines for p in l]
    x0 = min(xs)
    lines = [[(x - x0, y) for x, y in l] for l in lines]
    return lines


# The four versions of every letter (Dec 11, her note: "the first P should
# look a little different than the second P", but no wobble). Each version is
# one smooth, whole-letter change (a lean, a width, a longer tail, a tilt),
# plus a gentle low-frequency bend, never fine random squiggles.
#            lean    width  tails  tilt(deg)
STYLES = [(0.00,   1.00,  1.00,  0.0),
          (0.09,   0.94,  1.00,  1.5),
          (-0.06,  1.06,  1.12, -1.5),
          (0.04,   1.00,  0.90,  3.0)]


def variant(lines, seed, h, k=0):
    """Version k of a letter: its STYLES change + a soft bend + a hair of randomness."""
    rng = random.Random(seed)
    lean, wid, tails, tilt = STYLES[k % len(STYLES)]
    A = h['warp']
    waves = [(rng.uniform(0.5, 1.0), rng.uniform(0, 6.3), rng.uniform(-1, 1) * A,
              rng.uniform(0.5, 1.0), rng.uniform(0, 6.3), rng.uniform(-1, 1) * A) for _ in range(2)]
    rot = math.radians(tilt + rng.uniform(-0.6, 0.6))
    cx = max(p[0] for l in lines for p in l) / 2
    out = []
    for l in lines:
        nl = []
        for x, y in l:
            # tails: ascenders above the x-height and descenders below the line
            y1 = 1 + (y - 1) * tails if y > 1 else (y * tails if y < 0 else y)
            dx = sum(a * math.sin(fy * y1 + py) for fx, px, a, fy, py, b in waves)
            dy = sum(b * math.sin(fx * x + px) for fx, px, a, fy, py, b in waves)
            x2, y2 = (x - cx) * wid + dx + y1 * lean, y1 + dy
            x3 = x2 * math.cos(rot) - y2 * math.sin(rot) + cx
            y3 = x2 * math.sin(rot) + y2 * math.cos(rot)
            nl.append((round(x3, 4), round(y3, 4)))
        out.append(nl)
    xs = [p[0] for l in out for p in l]
    x0 = min(xs)
    return [[(round(x - x0, 4), y) for x, y in l] for l in out]


def build(name):
    h = HANDS[name]
    base, xh = metrics(h['ref'])
    glyphs = {}
    for c in CHARS:
        m = load(h['ref'], c)
        if m is None or not m.any():
            print('  skip', repr(c))
            continue
        b = base_glyph(m, base, xh, h)
        if not b:
            # a dot too small to thin into a line: draw it as a tiny pen circle
            ys, xs = np.where(m)
            if len(xs) and (ys.max() - ys.min()) < 0.35 * xh:
                cy = (base - ys.mean()) / xh; r = 0.035
                b = [[(r + r * math.cos(t / 6 * math.pi), cy + r * math.sin(t / 6 * math.pi)) for t in range(13)]]
        if not b:
            print('  empty', repr(c))
            continue
        vs = [order(variant(b, zlib.crc32(f'{name}|{c}|{k}'.encode()), h, k)) for k in range(h['variants'])]
        ws = [round(max(p[0] for l in v for p in l), 4) for v in vs]
        glyphs[c] = {'adv': max(ws), 'advs': ws, 'variants': vs}
    os.makedirs(os.path.join(HERE, 'hands'), exist_ok=True)
    meta = {'name': name, 'units': 'x-height = 1, baseline y = 0, y up', 'variants': h['variants'],
            'space': h.get('space', 0.85), 'gap': h.get('gap', 0.07), 'line': 3.4}
    json.dump({'meta': meta, 'glyphs': glyphs}, open(os.path.join(HERE, 'hands', f'{name}.json'), 'w'))
    print(name, len(glyphs), 'characters x', h['variants'], 'variants')


if __name__ == '__main__':
    for n in (sys.argv[1:] or HANDS):
        build(n)
