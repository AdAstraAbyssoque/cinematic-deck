#!/bin/bash
# Chinese edition: dictionary → build → find untranslated strings → subset fonts to the characters on screen → rebuild → deliver.
set -e
cd "$(dirname "$0")/.."
python3 tools/i18n/zh.py gen
node tools/build.mjs --lang=zh
node tools/cdp.mjs dist/index.zh.html texts /tmp/deck_texts_zh.json
python3 tools/i18n/zh.py todo /tmp/deck_texts_zh.json
python3 tools/i18n/zhfonts.py /tmp/deck_texts_zh.json
node tools/build.mjs --lang=zh
OUT=$(python3 -c "import json;print(json.load(open('deck.config.json'))['deliver']['zh'])")
mkdir -p deliver && cp dist/index.zh.html "deliver/$OUT"
echo "→ deliver/$OUT"
