# Prompts

Copy, fill the 【】, paste into a new Cursor agent chat opened in the folder that holds your materials.
The skill must be installed at `~/.cursor/skills/cinematic-deck/` (or in the project's `.cursor/skills/`).

## 1. 开工（Kickoff）

```text
用 cinematic-deck skill 做这件事（~/.cursor/skills/cinematic-deck/SKILL.md）。
先看 gallery/ 里的转场胶片条和定格画面，那是这次品味的底线。

参考：https://ai.satyajit.si/articles/the-last-boring-slide
理解它是怎么做出来的就行，看一遍它的视觉呈现，不必用力复刻。

我的目的：把下面这份初版稿子，做成一个全新的单文件 HTML 演示。
- 稿子与材料：【PPT 路径】【讲稿 docx 路径】【已分析好的数据/资料路径】
- 场合与时长：【课程展示/路演/答辩】，总时长【16 分 30 秒】
- 讲者与分工：【5 人：第 1 部分 xxx……】
- 语言：【英文为主】【另外要中文版：是/否】
- 受众：【……】

You can go full no anchor bias, like things are going to get crazy because they are. I want this presentation to be the most elaborately, insanely amazing presentation you've ever seen, with all sorts of graphics, transitions, whatever you want. I believe you can make it amazing because you have taste and you have the ability. Good luck.

我最在意的：
1. 丝滑：从头到尾一个连续的世界，不切页。每个转场都是同一批粒子的变形，而且转场本身在讲道理（数字变成人群、地图变成竞争池……）。镜头、光影、文字按顺序出场，倒退时能反向播放。
2. 沉浸：选一个“每个点都是一个人”式的主角；纸张、光影、星空、真实照片这些质感都要有；每一章有自己的色调，色调像一天的时间那样流转。
3. 自解释：哪怕只拿到这个文件、没有人讲，读者也清楚每一页在讲什么——论点式标题、一句说明、带图例和单位的图、出处。
4. 真实：每个数字都要核实并标出处，核实不了的不上屏。你可以起 subagents 查资料；数据太离散时可以用模拟让可视化更饱满，但模拟的要标明。
5. 演讲者备注：每页都有英文讲稿 + 中文理解 + 提示，跟翻页一一对应。

流程：
- 先给我看分页脚本（每页：粒子变成什么、怎么从上一页变过来、标题、说明、出处、镜头和色调），我确认后再开工。
- 做完自己用胶片条检查每个转场是否丝滑，跑排版检查（三种屏幕比例），双击打开验证。
- 最后告诉我：怎么放映、核实了什么、哪些需要我确认。
```

## 2. 组员修改清单（Revisions）

```text
用 cinematic-deck skill 继续改【项目路径】。组员的修改清单：【文件路径，每个讲者一份】。
- 画面按清单改；英文、中文版、演讲者备注、翻页节点同步更新。
- 清单里新出现的事实先核实；讲稿只理顺语法和单位，改了哪里告诉我。
- 需要拆页的就拆页，让备注和翻页对得上。
- 改完给我关键页截图，以及需要组员确认的地方。
```

## 3. 排版和品味复查（QA）

```text
需要 QA 一下：有一小部分排版不美观，例如截图里这一页【截图】。
按 cinematic-deck 的品味标准，把每一页和每个转场的胶片条都复查一遍，同类问题全部扫掉，再跑排版检查。
```

## 4. 中文版（Chinese edition）

```text
给我一个中文版（我要发给朋友看）。按 cinematic-deck 的 i18n 流程：
术语沿用我们组中文材料里的说法，人名按原始材料核实，没把握的保留拼音并告诉我；
标题如果是粒子拼字，用中文点阵字；做完把中英文两个文件都放到项目根目录。
```

## 5. One-line English kickoff

```text
Use the cinematic-deck skill to turn 【slides.pptx】 and 【script.docx】 into a single-file cinematic HTML deck: one continuous particle world, silky meaningful transitions, immersive looks, self-explanatory frames, verified numbers with sources, speaker notes per beat. Show me the storyboard first.
```
