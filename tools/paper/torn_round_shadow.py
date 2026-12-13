"""Bake the Home-feed paper shadow INTO the torn-round 9-slice (Emerald, Dec 13:
the iPhone background "glitching" in bands around the feed cards was Safari
tiling the live CSS drop-shadow filter on .qn-torn::before). Same three
shadows as the old filter, now pixels: 0 1px 1px .08, 0 8px 12px .10,
0 18px 28px .08 (CSS blur = 2 sigma).

The soft shadows are rendered for a LONG rounded box and the edge strips are
cut from its middle, so they are uniform along the edge and repeat cleanly.
The paper on top is the existing torn-round-white.png (periodic strips).

Run: tools/handwriting/.venv/bin/python tools/paper/torn_round_shadow.py
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, shift

X, C, P, R = 3, 24, 48, 16
T, S, B = 24, 42, 60          # shadow room above / at the sides / below, CSS px
paper = Image.open('apps/web/public/tn/torn-round-white.png').convert('RGBA')
N = paper.size[0]             # 288 = (2C+P)*X
pa = np.array(paper).astype(float)

# long box: 2C + 12P css wide/tall, so the middle is far from the corners
K = 12
Lc = 2 * C + K * P
W = (Lc + 2 * S) * X; H = (Lc + T + B) * X
box = Image.new('L', (W, H), 0)
ImageDraw.Draw(box).rounded_rectangle((S * X, T * X, S * X + Lc * X - 1, T * X + Lc * X - 1), R * X, fill=255)
m = np.array(box).astype(float) / 255
# CSS chains filters: each drop-shadow is cast by the paper PLUS the shadows before it
A = m.copy()
for dy, blur, a in [(1, 1, .08), (8, 12, .10), (18, 28, .08)]:
    g = gaussian_filter(A, sigma=blur / 2 * X)
    g = shift(g, (dy * X, 0), order=1, mode='constant')
    A = A + a * g * (1 - A)
sh = np.where(m > 0.5, 0, A)

def cut(y0, y1, x0, x1): return sh[y0:y1, x0:x1]
# 9-slice output: (S+C | P | C+S) wide, (T+C | P | C+B) tall, all *X
cw = [(S + C) * X, P * X, (C + S) * X]
ch = [(T + C) * X, P * X, (C + B) * X]
xs = [0, (S + C) * X + (K // 2) * P * X, W - (C + S) * X]   # long box: left corner, a middle strip, right corner
ys = [0, (T + C) * X + (K // 2) * P * X, H - (C + B) * X]
OW, OH = sum(cw), sum(ch)
out_sh = np.zeros((OH, OW))
oy = 0
for j in range(3):
    ox = 0
    for i in range(3):
        out_sh[oy:oy + ch[j], ox:ox + cw[i]] = cut(ys[j], ys[j] + ch[j], xs[i], xs[i] + cw[i])
        ox += cw[i]
    oy += ch[j]

# paper on top, placed at (S, T) css
out = np.zeros((OH, OW, 4))
out[..., :3] = 17; out[..., 3] = out_sh * 255           # #111111 shadow
px, py = S * X, T * X
pr = pa[..., 3:4] / 255
reg = out[py:py + N, px:px + N]
a_dst = reg[..., 3:4] / 255
a_out = pr + a_dst * (1 - pr)
rgb = (pa[..., :3] * pr + reg[..., :3] * a_dst * (1 - pr)) / np.maximum(a_out, 1e-6)
out[py:py + N, px:px + N, :3] = rgb; out[py:py + N, px:px + N, 3:4] = a_out * 255
Image.fromarray(out.clip(0, 255).astype('uint8'), 'RGBA').save('apps/web/public/tn/torn-round-white-shadow.png', optimize=True)
print('size', OW, OH, 'slice css T/R/B/L', T + C, S + C, B + C, S + C)
