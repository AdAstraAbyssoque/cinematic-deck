# Subsets the Chinese fonts to the characters each text role actually renders.
# usage: python3 tools/i18n/zhfonts.py <texts_zh.json>   (texts from: node tools/cdp.mjs dist/index.zh.html texts <file>)
# Source fonts are downloaded once into ~/.cache/cinematic-deck-fonts.
# sources: Noto Serif SC / Noto Sans SC variable TTF (google/fonts, OFL), LXGW WenKai Regular (OFL)
import json, os, sys, urllib.request
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
CACHE = os.path.expanduser('~/.cache/cinematic-deck-fonts')
SRC = {
    'serif': os.path.join(CACHE, 'NotoSerifSC.ttf'),
    'sans': os.path.join(CACHE, 'NotoSansSC.ttf'),
    'kai': next((p for p in [os.path.expanduser('~/Library/Fonts/LXGWWenKai-Regular.ttf'), '/Library/Fonts/LXGWWenKai-Regular.ttf'] if os.path.exists(p)), os.path.join(CACHE, 'LXGWWenKai-Regular.ttf')),
}
URLS = {
    'serif': 'https://github.com/google/fonts/raw/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf',
    'sans': 'https://github.com/google/fonts/raw/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf',
    'kai': 'https://github.com/lxgw/LxgwWenKai/releases/latest/download/LXGWWenKai-Regular.ttf',
}
os.makedirs(CACHE, exist_ok=True)
for k, url in URLS.items():
    if not os.path.exists(SRC[k]):
        print('downloading', os.path.basename(SRC[k]))
        urllib.request.urlretrieve(url, SRC[k])
ROLES = {
    'zh-serif': ('serif', 400, {'serif'}),
    'zh-kai': ('kai', None, {'serifI'}),
    'zh-sans-400': ('sans', 400, {'sansL', 'sans'}),
    'zh-sans-500': ('sans', 500, {'sansM', 'sansSB', 'mono', 'monoM'}),
}
EXTRA = '，。、；：？！（）《》“”‘’——…·'

texts = json.load(open(sys.argv[1]))
out_dir = os.path.join(ROOT, 'assets', 'fonts', 'zh')
os.makedirs(out_dir, exist_ok=True)
for name, (src, wght, fonts) in ROLES.items():
    chars = set(EXTRA)
    for e in texts:
        if e.get('font') in fonts:
            chars.update(c for c in e['t'] if ord(c) > 127)
    f = TTFont(SRC[src])
    opts = subset.Options()
    opts.layout_features = ['*']
    opts.hinting = False
    opts.desubroutinize = True
    opts.notdef_outline = True
    opts.name_IDs = ['*']
    s = subset.Subsetter(opts)
    s.populate(text=''.join(sorted(chars)))
    s.subset(f)
    if wght and 'fvar' in f:
        f = instancer.instantiateVariableFont(f, {'wght': wght})
    f.flavor = 'woff2'
    path = os.path.join(out_dir, name + '.woff2')
    f.save(path)
    print(f'{name:12s} {len(chars):4d} chars  {os.path.getsize(path) / 1024:6.1f} KB')

open(os.path.join(ROOT, 'src', 'i18n', 'zh', 'fonts.js'), 'w').write('''import serif from '../../../assets/fonts/zh/zh-serif.woff2';
import kai from '../../../assets/fonts/zh/zh-kai.woff2';
import sans400 from '../../../assets/fonts/zh/zh-sans-400.woff2';
import sans500 from '../../../assets/fonts/zh/zh-sans-500.woff2';

export default [
  ['ZH Serif', serif, { weight: '100 900' }],
  ['ZH Kai', kai, { style: 'italic', weight: '100 900' }],
  ['ZH Sans', sans400, { weight: '100 450' }],
  ['ZH Sans', sans500, { weight: '451 900' }],
  ['ZH Label', sans500, { weight: '100 900' }],
];
''')
