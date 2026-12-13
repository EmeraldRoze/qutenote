"""Torn edges for the artist emails' cream paper (Emerald, Dec 13: "add the torn
edges to the outside of this paper"). Email can't clip or mask, so the tear is
four PNGs around a 480px table: top + bottom strips (corners included) and
repeating left/right strips. 2x pixels for sharp phones.
Run: tools/handwriting/.venv/bin/python tools/paper/email_torn_edges.py
"""
import numpy as np
from PIL import Image
X = 2; W = 480; D = 12; P = 120          # css px: width, tear band, side repeat
CREAM = (0xF5, 0xF0, 0xE3); FIB = (0xFB, 0xF8, 0xF0)
rng = np.random.default_rng(1213)
def profile(n, period=None):
    t = np.arange(n) / X
    f = np.zeros(n)
    ks = range(3, 40, 2) if period else None
    for k in range(1, 26):
        L = (period if period else W) / k * (1 if period else 1)
        f += rng.uniform(.3, 1) / k ** .6 * np.sin(2 * np.pi * t / L * (1 if period else 1) * 1 + rng.uniform(0, 6.3))
    f = (f - f.min()) / (f.max() - f.min())
    return 2 + f * (D - 5) + rng.random(n) * .8          # paper starts this far into the band
def paint(mask_depth_fn, w, h):
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.zeros((h, w)); fib = np.zeros((h, w))
    m, edge = mask_depth_fn(xx, yy)
    a = np.clip(m * X + .5, 0, 1)                        # anti-aliased paper
    fib = np.clip(1 - np.abs(m * X) / 3, 0, 1) * (rng.random((h, w)) > .35)  # fibres on the tear
    out = np.zeros((h, w, 4))
    out[..., :3] = np.array(CREAM) * (1 - fib[..., None] * .7) + np.array(FIB) * fib[..., None] * .7
    out[..., 3] = np.maximum(a, fib * .55) * 255
    return Image.fromarray(out.clip(0, 255).astype('uint8'), 'RGBA')
side = profile(P * X, period=P)                           # periodic over P css px
top = profile(W * X); bot = profile(W * X)
def side_at(y):  return side[(y % (P * X)).astype(int)]
# signed distance (css px) into the paper; >0 = paper
def top_fn(xx, yy):
    y = yy / X; x = xx / X
    m = y - top[xx] / 1
    sl = (x - side_at(yy - D * X) ) ; sr = ((W - x) - side_at(yy - D * X)[:, ::-1])
    return np.minimum(np.minimum(m, sl), sr), None
def bot_fn(xx, yy):
    y = yy / X; x = xx / X
    m = (D - y) - bot[xx]
    sl = x - side_at(yy); sr = (W - x) - side_at(yy)[:, ::-1]
    return np.minimum(np.minimum(m, sl), sr), None
def left_fn(xx, yy):  return xx / X - side_at(yy), None
def right_fn(xx, yy): return (D - xx / X) - side_at(yy), None
paint(top_fn, W * X, D * X).save('apps/web/public/tn/email/torn-top.png', optimize=True)
paint(bot_fn, W * X, D * X).save('apps/web/public/tn/email/torn-bottom.png', optimize=True)
paint(left_fn, D * X, P * X).save('apps/web/public/tn/email/torn-left.png', optimize=True)
paint(right_fn, D * X, P * X).save('apps/web/public/tn/email/torn-right.png', optimize=True)
print('ok')
