# Write text in a QuteNote pen-plotter hand.
#
#   .venv/bin/python write.py penjamin "Happy birthday!" out.png [out.svg] [out.gcode]
#
# Every letter picks one of its variants, never the same one twice in a row
# for the same letter, and gets its own small wobble on top, so no two
# letters on a card are identical. Words drift, lines start a little
# differently, the baseline wanders. Seeded, so the same card text and seed
# always give the same card (what you preview is what the pen draws).
import json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))


def load(name):
    return json.load(open(os.path.join(HERE, 'hands', f'{name}.json')))


def layout(hand, text, width=None, seed=1):
    """-> list of strokes in units (x right, y DOWN from the first baseline)."""
    g, meta = hand['glyphs'], hand['meta']
    rng = random.Random(seed)
    last = {}
    strokes = []
    lines = text.split('\n')
    y = 0.0
    for li, line in enumerate(lines):
        x = rng.uniform(-0.12, 0.12)               # natural line start
        drift = rng.uniform(-0.04, 0.04)           # the line's slope, tiny
        words = line.split(' ')
        for wi, word in enumerate(words):
            wlen = sum(g[c]['adv'] + meta['gap'] for c in word if c in g)
            if width and x + wlen > width and x > 0.5:
                y += meta['line'] * rng.uniform(0.96, 1.04); x = rng.uniform(-0.12, 0.12)
            wob = rng.uniform(-0.025, 0.025)         # each word sits a touch up or down
            for c in word:
                if c not in g:
                    x += meta['space']; continue
                vs = g[c]['variants']
                choices = [k for k in range(len(vs)) if k != last.get(c)] or [0]
                k = rng.choice(choices); last[c] = k
                # per-letter micro wobble on top of the variant
                s = rng.uniform(0.99, 1.01); dy = rng.uniform(-0.015, 0.015) + wob + drift * x
                rot = math.radians(rng.uniform(-0.8, 0.8))
                for st in vs[k]:
                    pts = []
                    for px, py in st:
                        qx = px * s * math.cos(rot) - py * s * math.sin(rot)
                        qy = px * s * math.sin(rot) + py * s * math.cos(rot)
                        pts.append((x + qx, y - (qy + dy)))
                    strokes.append(pts)
                x += g[c].get('advs', [g[c]['adv']] * len(vs))[k] * s + meta['gap'] * rng.uniform(0.85, 1.2)
            x += meta['space'] * rng.uniform(0.85, 1.2)   # word spacing drift
        y += meta['line'] * rng.uniform(0.97, 1.03)
    return strokes


def bounds(strokes):
    xs = [p[0] for s in strokes for p in s]; ys = [p[1] for s in strokes for p in s]
    return min(xs), min(ys), max(xs), max(ys)


def to_png(strokes, path, xh_px=40, pen_px=2.2, pad=30, ink=(30, 30, 34)):
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = bounds(strokes)
    W = int((x1 - x0) * xh_px + 2 * pad); H = int((y1 - y0) * xh_px + 2 * pad)
    k = 3
    im = Image.new('RGB', (W * k, H * k), 'white'); d = ImageDraw.Draw(im)
    for s in strokes:
        pts = [((x - x0) * xh_px * k + pad * k, (y - y0) * xh_px * k + pad * k) for x, y in s]
        d.line(pts, fill=ink, width=int(pen_px * k), joint='curve')
        r = pen_px * k / 2
        for p in (pts[0], pts[-1]):
            d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=ink)
    im.resize((W, H)).save(path)


def to_svg(strokes, path, xh_mm=3.0, pen_mm=0.5):
    x0, y0, x1, y1 = bounds(strokes)
    W = (x1 - x0) * xh_mm + 4; H = (y1 - y0) * xh_mm + 4
    ds = []
    for s in strokes:
        ds.append('M' + ' L'.join(f'{(x - x0) * xh_mm + 2:.2f},{(y - y0) * xh_mm + 2:.2f}' for x, y in s))
    open(path, 'w').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.1f}mm" height="{H:.1f}mm" viewBox="0 0 {W:.2f} {H:.2f}">'
        f'<path d="{" ".join(ds)}" fill="none" stroke="#1e1e22" stroke-width="{pen_mm}" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def to_gcode(strokes, path, xh_mm=3.0, origin=(20, 20), z_up=3.0, z_down=0.0, feed=3000, travel=6000):
    """Plain G-code for a printer carrying a pen: Z lifts and drops the pen.
    Paper origin and the pen-down height must be set on the machine."""
    x0, y0, x1, y1 = bounds(strokes)
    out = ['; QuteNote pen plotter', 'G21 ; mm', 'G90 ; absolute', f'G0 Z{z_up} F{travel}']
    for s in strokes:
        # y flipped: printer Y grows away from you, text lines go down the card
        P = [(origin[0] + (x - x0) * xh_mm, origin[1] + (y1 - y) * xh_mm) for x, y in s]
        out.append(f'G0 X{P[0][0]:.2f} Y{P[0][1]:.2f} F{travel}')
        out.append(f'G1 Z{z_down} F1200')
        out += [f'G1 X{x:.2f} Y{y:.2f} F{feed}' for x, y in P[1:]]
        out.append(f'G0 Z{z_up} F1200')
    out += ['G0 X0 Y0', '; end']
    open(path, 'w').write('\n'.join(out) + '\n')


if __name__ == '__main__':
    name, text, png = sys.argv[1], sys.argv[2].replace('\\n', '\n'), sys.argv[3]
    st = layout(load(name), text, width=40)
    to_png(st, png)
    if len(sys.argv) > 4: to_svg(st, sys.argv[4])
    if len(sys.argv) > 5: to_gcode(st, sys.argv[5])
