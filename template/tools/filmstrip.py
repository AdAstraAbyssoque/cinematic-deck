# Compose transition filmstrips from `cdp.mjs frames` output: one row per beat, n frames from the start of the
# transition to the settled state. This is how to *see* motion: every element should arrive with movement, nothing pops.
#   python3 tools/filmstrip.py <framesDir> [--n 6] [--w 480] [--out tools/sheets/film.jpg]
import argparse, os
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('dir'); ap.add_argument('--n', type=int, default=6); ap.add_argument('--w', type=int, default=480)
ap.add_argument('--out', default='tools/sheets/film.jpg')
a = ap.parse_args()
rows, start = [], 0
for line in open(os.path.join(a.dir, 'index.txt')):
    beat, end = line.split()
    rows.append((beat, start, int(end)))
    start = int(end)
first = Image.open(os.path.join(a.dir, '00000.jpg'))
h = round(a.w * first.height / first.width)
try:
    font = ImageFont.truetype('/System/Library/Fonts/Menlo.ttc', 15)
except OSError:
    font = ImageFont.load_default()
sheet = Image.new('RGB', (a.n * (a.w + 4) - 4, len(rows) * (h + 4) - 4), (30, 30, 30))
d = ImageDraw.Draw(sheet)
for r, (beat, s, e) in enumerate(rows):
    for j in range(a.n):
        k = s + round(j * (e - 1 - s) / max(1, a.n - 1))
        im = Image.open(os.path.join(a.dir, f'{k:05d}.jpg')).convert('RGB').resize((a.w, h), Image.LANCZOS)
        x, y = j * (a.w + 4), r * (h + 4)
        sheet.paste(im, (x, y))
        lab = f'{beat}  {j + 1}/{a.n}' if j == 0 else f'{j + 1}/{a.n}'
        d.rectangle([x, y, x + d.textlength(lab, font=font) + 10, y + 21], fill=(0, 0, 0))
        d.text((x + 5, y + 2), lab, fill=(255, 220, 0), font=font)
os.makedirs(os.path.dirname(a.out) or '.', exist_ok=True)
sheet.save(a.out, quality=86)
print(a.out, sheet.size)
