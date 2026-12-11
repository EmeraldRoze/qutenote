"""Rounded paper with a fine soft-torn edge all the way round (Emerald, Dec 11:
'soft torn, fine', no dark outline). Writes a 9-slice for CSS border-image.

The edge tear is built from sines whose periods divide the tile, so the edge
strips repeat seamlessly however long the box is.

Run: tools/handwriting/.venv/bin/python tools/paper/torn_round.py
"""
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image, ImageDraw, ImageFilter

X = 3                 # pixels per CSS px
C = 24                # corner slice, CSS px
P = 48                # repeat period of the edge strip, CSS px
R = 16                # corner radius, CSS px
AMP = 3               # deepest tear, CSS px
N = (2 * C + P) * X   # image side
rng = np.random.default_rng(1211)

def periodic_noise():
    yy, xx = np.mgrid[0:N, 0:N].astype(float)
    T = P * X
    f = np.zeros((N, N))
    # broad wobble (features ~4 css px) + finer fibres, both periodic in T
    for k, w in [(k, 1.0) for k in range(6, 14)] + [(k, 0.45) for k in range(18, 40, 3)]:
        f += w * np.sin(2 * np.pi * (k * xx / T) + rng.uniform(0, 6.3)) * rng.uniform(.5, 1)
        f += w * np.sin(2 * np.pi * (k * yy / T) + rng.uniform(0, 6.3)) * rng.uniform(.5, 1)
    f = (f - f.min()) / (f.max() - f.min())
    return 0.85 * f + 0.15 * rng.random((N, N))

M = 8  # zero margin so the distance field sees the outside on every side
big = Image.new('L', (N + 2 * M, N + 2 * M), 0)
ImageDraw.Draw(big).rounded_rectangle((M, M, M + N - 1, M + N - 1), R * X, fill=255)
d = distance_transform_edt(np.array(big) > 0)[M:M + N, M:M + N]
n = periodic_noise()
paper = d > AMP * X * n
fib = (d > AMP * X * n - 2.4 * rng.random((N, N))) & (d > 0)

pm = Image.fromarray((paper * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))
fm = Image.fromarray((fib * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.9)).point(lambda v: int(v * .7))

tex = Image.open('apps/web/public/tn/paper-texture-white.jpg').convert('RGB')
tex = tex.resize((N * 2, int(tex.height * N * 2 / tex.width))).crop((0, 0, N, N))
fill = Image.blend(Image.new('RGB', (N, N), 'white'), tex, 0.5).convert('RGBA')

out = Image.new('RGBA', (N, N), (252, 250, 245, 0))
fw = Image.new('RGBA', (N, N), (252, 250, 245, 255)); fw.putalpha(fm)
out = Image.alpha_composite(out, fw)
fill.putalpha(pm)
out = Image.alpha_composite(out, fill)
out.save('apps/web/public/tn/torn-round-white.png', optimize=True)
print('wrote', out.size, 'slice', C * X)
