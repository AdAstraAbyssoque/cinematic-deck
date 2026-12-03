#!/bin/bash
# usage: tools/shots.sh <prefix> [cols] [cell_w]
cd "$(dirname "$0")" && python3 - "$@" <<'PY'
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont
prefix = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 2; cw = int(sys.argv[3]) if len(sys.argv) > 3 else 960
ch = cw * 9 // 16
files = sorted(f for f in glob.glob('shots/*.jpg') if os.path.basename(f).startswith(prefix))
os.makedirs('sheets', exist_ok=True)
try: font = ImageFont.truetype('/System/Library/Fonts/Menlo.ttc', 20)
except OSError: font = ImageFont.load_default()
per = cols * cols
for k in range(0, len(files), per):
    chunk = files[k:k+per]; rows = (len(chunk) + cols - 1) // cols
    sheet = Image.new('RGB', (cols*cw + (cols-1)*6, rows*ch + (rows-1)*6), (40,40,40)); d = ImageDraw.Draw(sheet)
    for j, f in enumerate(chunk):
        im = Image.open(f).convert('RGB').resize((cw, ch), Image.LANCZOS)
        x, y = (j % cols) * (cw + 6), (j // cols) * (ch + 6); sheet.paste(im, (x, y))
        lab = os.path.basename(f)[:-4]; tw = d.textlength(lab, font=font)
        d.rectangle([x, y, x + tw + 14, y + 28], fill=(0,0,0)); d.text((x+7, y+3), lab, fill=(255,220,0), font=font)
    out = 'sheets/%s_%02d.jpg' % (prefix, k // per + 1); sheet.save(out, quality=88); print(out, len(chunk))
PY
