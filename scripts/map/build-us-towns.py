"""Every US town (GeoNames cities500, CC BY 4.0) placed on Emerald's paper map.

Dec 18: her rule "every time you search a city it adds a new heart to your
map". To draw a heart we need each town's spot on HER map, which is a
hand-made picture, not a real projection. So: real Albers coordinates,
then the straight-line fit that best lands our 8 hand-placed hearts
(about 3px off on the phone). Alaska and Hawaii are insets, fitted by
their own corners. Anything that still lands in the sea (eastern Maine,
the Keys) is pulled onto the nearest bit of land.

Run:  python3 -P scripts/map/build-us-towns.py <cities500.txt> 
Out:  apps/web/public/data/us-towns.json  rows [name, state, x, y, pop]
      x/y are on the 350-wide map canvas LocalMap draws.
"""
import csv, json, math, sys, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = sys.argv[1]
rows = [r for r in csv.reader(open(src, encoding='utf-8'), delimiter='\t') if r[8] == 'US' and r[10]]

# her original picture is 1536x1024; the cutout starts at (24,63), 1480 wide
CANVAS = 350 / 1480
CUT = 1200 / 1480

def albers(lat, lon, p1=29.5, p2=45.5, l0=-96, f0=37.5):
    r = math.radians
    n = (math.sin(r(p1)) + math.sin(r(p2))) / 2
    C = math.cos(r(p1)) ** 2 + 2 * n * math.sin(r(p1))
    rho = lambda f: math.sqrt(C - 2 * n * math.sin(r(f))) / n
    t = n * r(lon - l0)
    return rho(lat) * math.sin(t), rho(f0) - rho(lat) * math.cos(t)

def find(n, st):
    c = sorted([r for r in rows if r[1] == n and r[10] == st], key=lambda r: -int(r[14] or 0))
    return float(c[0][4]), float(c[0][5])

# the hearts already on her map (LocalMap PINS), in original-picture pixels
P = {('Portland', 'OR'): (158, 194), ('Los Angeles', 'CA'): (170, 588), ('Santa Fe', 'NM'): (506, 570),
     ('Taos', 'NM'): (515, 549), ('Las Cruces', 'NM'): (478, 675), ('Austin', 'TX'): (706, 792),
     ('Chicago', 'IL'): (1016, 374), ('Brooklyn', 'NY'): (1393, 350)}
A, bx, by = [], [], []
for (n, st), (px, py) in P.items():
    x, y = albers(*find(n, st)); A.append([x, y, 1]); bx.append(px); by.append(py)
A = np.array(A)
cx = np.linalg.lstsq(A, bx, rcond=None)[0]
cy = np.linalg.lstsq(A, by, rcond=None)[0]

def place(lat, lon, st):
    if st == 'AK':   # inset, bottom left: mainland 168W..130W, 71.4N..54.5N
        return 80 + (lon + 168) / 38 * 225, 700 + (71.4 - lat) / 16.9 * 215
    if st == 'HI':   # inset: 160.3W..154.8W, 22.25N..18.9N
        return 402 + (lon + 160.3) / 5.5 * 155, 828 + (22.25 - lat) / 3.35 * 125
    x, y = albers(lat, lon)
    return cx @ [x, y, 1], cy @ [x, y, 1]

# land mask from the cutout's own transparency, for the pull-onto-land step
alpha = np.array(Image.open(os.path.join(ROOT, 'apps/web/public/tn/us-map-cut.webp')).split()[-1]) > 250
ys, xs = np.nonzero(alpha)

out, moved = [], 0
for r in rows:
    st = r[10]
    if st in ('PR', 'VI', 'GU', 'AS', 'MP', 'UM'):
        continue
    ox, oy = place(float(r[4]), float(r[5]), st)
    ux, uy = (ox - 24) * CUT, (oy - 63) * CUT
    ix, iy = int(round(ux)), int(round(uy))
    if not (0 <= iy < alpha.shape[0] and 0 <= ix < alpha.shape[1] and alpha[iy, ix]):
        k = np.argmin((xs - ux) ** 2 + (ys - uy) ** 2)
        # one step further in, so the heart is on the paper, not its edge
        ux, uy = xs[k] + np.sign(xs[k] - ux) * 4, ys[k] + np.sign(ys[k] - uy) * 4
        moved += 1
    x, y = ux / CUT * CANVAS, uy / CUT * CANVAS
    out.append([r[1], st, round(float(x), 1), round(float(y), 1), int(r[14] or 0)])

out.sort(key=lambda t: -t[4])
dst = os.path.join(ROOT, 'apps/web/public/data/us-towns.json')
json.dump(out, open(dst, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'towns,', moved, 'pulled onto land,', os.path.getsize(dst) // 1024, 'KB')
