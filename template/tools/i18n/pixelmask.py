# Render text onto a dot grid as a 0/1 mask (for "particles spell a title" in CJK, where vector fonts blur at 12–16 dots).
#   python3 tools/i18n/pixelmask.py "谁能获得|成功的机会？" --cols 84 --rows 30 [--scale 1] [--gap 2] [--name TITLE_MASK]
# Prints a JS module body: export const NAME = Uint8Array(cols*rows) in row-major order (1 = filled).
# Uses Ark Pixel Font 12px (SIL OFL 1.1), downloaded once into ~/.cache/cinematic-deck-fonts.
import argparse, glob, io, os, urllib.request, zipfile
from PIL import Image, ImageDraw, ImageFont

CACHE = os.path.expanduser('~/.cache/cinematic-deck-fonts')
URL = 'https://github.com/TakWolf/ark-pixel-font/releases/latest/download/'


def font_path():
    hit = glob.glob(os.path.join(CACHE, 'ark12', '*zh_hans.otf'))
    if hit:
        return hit[0]
    import json
    api = json.load(urllib.request.urlopen('https://api.github.com/repos/TakWolf/ark-pixel-font/releases/latest'))
    asset = next(a for a in api['assets'] if '12px-monospaced-otf-v' in a['name'] and a['name'].endswith('.zip'))
    data = urllib.request.urlopen(asset['browser_download_url']).read()
    zipfile.ZipFile(io.BytesIO(data)).extractall(os.path.join(CACHE, 'ark12'))
    return glob.glob(os.path.join(CACHE, 'ark12', '*zh_hans.otf'))[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('text'); ap.add_argument('--cols', type=int, default=84); ap.add_argument('--rows', type=int, default=30)
    ap.add_argument('--scale', type=int, default=1); ap.add_argument('--gap', type=int, default=2); ap.add_argument('--name', default='TITLE_MASK')
    a = ap.parse_args()
    F = ImageFont.truetype(font_path(), 12)
    lines = a.text.split('|')
    asc, desc = F.getmetrics()
    w = max(int(F.getlength(l)) for l in lines)
    im = Image.new('L', (w, (asc + desc) * len(lines) + a.gap * (len(lines) - 1)), 0)
    d = ImageDraw.Draw(im); d.fontmode = '1'
    for i, l in enumerate(lines):
        d.text(((w - int(F.getlength(l))) // 2, i * (asc + desc + a.gap)), l, font=F, fill=255)
    im = im.crop(im.getbbox())
    if a.scale != 1:
        im = im.resize((im.width * a.scale, im.height * a.scale), Image.NEAREST)
    if im.width > a.cols or im.height > a.rows:
        raise SystemExit(f'text needs {im.width}x{im.height} dots; grid is {a.cols}x{a.rows}')
    out = Image.new('L', (a.cols, a.rows), 0)
    out.paste(im, ((a.cols - im.width) // 2, (a.rows - im.height) // 2))
    rows = [''.join('1' if out.getpixel((x, y)) > 127 else '0' for x in range(a.cols)) for y in range(a.rows)]
    print("const rows = (s) => Uint8Array.from(s.join(''), (c) => +c);")
    print(f'export const {a.name} = rows([\n' + ''.join(f"  '{r}',\n" for r in rows) + ']);')


if __name__ == '__main__':
    main()
