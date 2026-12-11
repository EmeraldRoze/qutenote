# Captures one picture per character from handtextai's public preview, as
# INSPIRATION ONLY for redrawing. Never committed (ref/ is gitignored).
import urllib.parse, subprocess, time, os, sys
CHARS = list('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') + list(".,!?'\"-:;()&@$#/+=%")
FONTS = [int(x) for x in sys.argv[1:]] or [7, 3, 10, 8]
for f in FONTS:
    os.makedirs(f'ref/{f}', exist_ok=True)
    # 'H' and 'x' alongside give a fixed reference for baseline/x-height
    for c in CHARS + ['Hx']:
        out = f'ref/{f}/{ord(c[0]):04x}{"_Hx" if c=="Hx" else ""}.png'
        if os.path.exists(out): continue
        q = urllib.parse.urlencode({'font': f, 'size': 160, 'color': '222222', 'text': c})
        url = f'https://handtextai.com/api/fonts/note?{q}'
        data = None
        for attempt in range(3):
            r = subprocess.run(['curl', '-sL', '--max-time', '20', '-A', 'Mozilla/5.0', url], capture_output=True)
            if r.returncode == 0 and r.stdout: data = r.stdout; break
            time.sleep(2 + attempt * 3)
        if data and data[:4] == b'\x89PNG':
            open(out, 'wb').write(data)
        else:
            print('miss', f, repr(c), data[:80] if data else None)
        time.sleep(float(os.environ.get("CAPTURE_PAUSE", "0.35")))
    print('font', f, 'done', len(os.listdir(f'ref/{f}')))
