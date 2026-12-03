# cinematic-deck

**把 PPT / 讲稿做成“一镜到底”的沉浸式 HTML 演示。** A Cursor Agent Skill that turns slides and scripts into a
single-file, cinematic web presentation: one continuous three.js world where every dot is a person and the same
particles morph from beat to beat.

![The answer card's bubbles lift off and become a score](docs/teaser.webp)

▶ [Watch the 76-second demo (MP4)](https://github.com/AdAstraAbyssoque/cinematic-deck/releases/download/v1.0.0/cinematic-deck-demo.mp4)

## 这是什么

一套可复现的“品味 + 工程”：

- **丝滑**：从头到尾一个连续的世界，从不切页。答题卡上的涂点飞起来变成分数，分数散成河流，河流落进竞争池。镜头、光影、文字按导演顺序出场，倒退时反向播放，快速点击会自动追帧。
- **沉浸**：“每个点都是一个人”；纸张纹理、窗光、星空、拍立得照片、玻璃抽签机；每一章有自己的色调，暗与亮之间用日落、日出式的光过渡。
- **自解释**：每一帧都像杂志的一页：论点式标题、一句说明、带图例和单位的图、出处。没有讲者也看得懂。
- **讲者工具**：分页演讲备注（英文讲稿 + 中文理解 + 提示）、演讲者视图、章节总览、参考文献页、自动播放、合成音效。
- **中文版**：同一套代码出中英两版，中文标点、断行和字体子集都处理好了，粒子标题可以用中文点阵字。

The skill teaches an agent the taste (`SKILL.md`, `aesthetics.md`, `recipes.md`, plus reference filmstrips in
`gallery/`) and ships a runnable starter (`template/`) with the engine, demo chapters and tools to extract sources,
capture every frame, render transition filmstrips, lint layouts and build the Chinese edition.

## Gallery

Six frames across each signature transition (from the reference deck, a university group presentation):

![Transitions 1](gallery/transitions-1.jpg)
![Transitions 2](gallery/transitions-2.jpg)

Settled frames: [frames-1](gallery/frames-1.jpg) · [frames-2](gallery/frames-2.jpg) · [frames-3](gallery/frames-3.jpg)

## 安装 Install

```bash
git clone https://github.com/AdAstraAbyssoque/cinematic-deck.git ~/.cursor/skills/cinematic-deck
```

Requirements: Node 18+, Google Chrome (headless capture), Python 3 with
`pip install python-pptx python-docx pillow fonttools brotli` (a venv is fine).

## 使用 Use

在 Cursor 里打开放材料的文件夹，新建 Agent 对话，粘贴 [PROMPT.md](PROMPT.md) 里的开工提示词，填上【】里的内容即可。最短版本：

```text
用 cinematic-deck skill，把【slides.pptx】和【script.docx】做成一个全新的单文件 HTML 演示：
一个连续的粒子世界、丝滑且有意义的转场、沉浸的光影与质感、没有讲者也看得懂、每个数字核实并标出处、
每页有演讲者备注。先给我看分页脚本。
```

`PROMPT.md` also has prompts for team revision lists, layout/taste QA and the Chinese edition.

Try the starter directly:

```bash
cp -R ~/.cursor/skills/cinematic-deck/template my-deck && cd my-deck && npm install
node tools/build.mjs && open dist/index.html          # → / space / click, ←, F, N, P, O, R, A, M
node tools/cdp.mjs dist/index.html shots s all && bash tools/shots.sh s 2 960
bash tools/build_zh.sh                                 # Chinese edition
```

## 目录 Layout

```
SKILL.md        workflow and the twelve laws of the taste
aesthetics.md   timings, eases, looks (hex), type scale, layout grid, sound, taste review
recipes.md      transition catalogue: what each morph says and how to build it
engine-api.md   chapters, beats, layouts, text blocks, beat clock, HUD
qa.md · i18n.md · lessons.md · PROMPT.md
gallery/        reference filmstrips and frames
template/       runnable starter (engine, demo chapters, tools)
```

## Credits

Inspired by [The Last Boring Slide](https://ai.satyajit.si/articles/the-last-boring-slide). Built on
[three.js](https://threejs.org) (MIT) and esbuild. Fonts: Instrument Serif, Geist, Geist Mono (SIL OFL 1.1, licences
in `template/assets/fonts/`); the Chinese edition downloads Noto Serif SC, Noto Sans SC, LXGW WenKai and Ark Pixel
Font (all OFL) at build time. Code under the MIT licence.
