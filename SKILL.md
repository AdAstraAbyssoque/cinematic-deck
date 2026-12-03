---
name: cinematic-deck
description: Directs and builds cinematic single-file HTML presentations set in one continuous three.js world, where every dot is a person and the same particles morph from beat to beat with silky camera, light and type choreography, tactile materials, presenter tools and an optional Chinese edition. Use when the user wants a PPT/PPTX, speech script, DOCX, brief or outline turned into an immersive, "insanely good" animated web presentation, mentions The Last Boring Slide style, or names cinematic-deck.
disable-model-invocation: true
---

# Cinematic Deck

The audience never sees a slide change. They watch one living world change its mind: the dots that spelled the
title fly up and become a score, the score frays into rivers, the rivers rain into pools, the pools become a map.
Every transition is a sentence in the argument. The finished file is a single offline HTML that a presenter can
click through, that plays itself unattended, and that a stranger can read without the speaker.

Two qualities define the taste, and both are designed, not added at the end:
- **Silky (丝滑)**: continuity of identity (the same particles, never a cut), choreographed timing, reversible motion.
- **Immersive (沉浸)**: a world with materials, light and weather; data that is people; a palette that moves like a day.

Study `gallery/transitions-1.jpg`, `gallery/transitions-2.jpg` (filmstrips: six frames across each signature
transition) and `gallery/frames-*.jpg` (settled frames) before designing. That is the bar.

## The laws

1. **One world, never a cut.** One persistent particle swarm (32,768 points), one camera, one background that blends.
   A new beat is a new *formation* of the same dots plus a camera move and a look change. Text is the only thing
   that enters and leaves, and it does so with motion.
2. **Every dot is someone.** Pick the protagonist unit early (a student, a vote, a yuan, a household) and keep it.
   State the scale on screen ("EACH DOT = 20 CANDIDATES"). Real counts where possible; otherwise label "ILLUSTRATION".
3. **Transitions carry meaning.** Choose morphs that say something: a number becomes a crowd, a map regroups into
   pools by size, a frame pulls back to reveal who the survey never met, tanks dissolve into verdict rings.
   If a transition does not mean anything, make it a calm dissolve-and-regroup, never a flashy one.
4. **Choreograph, don't animate.** Per beat, in this order: camera and look start (0 s, 3.2–4.4 s, io3) → particles
   morph with a cascade (0–4 s, staggered by a spatial `order`) → headline rises by word (0.5–2.3 s) → subline blurs
   in by line (1.4–3.6 s) → labels, legends, numbers after the visual lands (2.4–4.8 s) → source line last.
   Exits take 0.6–0.9 s at the start of the next beat, so the old headline is leaving while the new one rises.
5. **Reversible and interruptible.** Every state is a pure function of the beat clock. Clicking ahead catches up
   (3×), going back plays in reverse (2.4×), jumps crossfade a frozen frame. Never `setTimeout` an animation.
6. **Light tells time.** Each chapter has a look (paper, night, dusk, dawn, day, warm paper). Looks blend over
   2.4–4.2 s, and big changes pass through a `lookMid` glow (dusk or sunrise) so the palette shift feels like
   hours passing, not a cut. Map the arc to the story (personal → systemic → hopeful → home).
7. **Materials make it real.** Paper grain, window-light gobo, a polaroid that slides in and settles, glass with
   fresnel, a star field, bloom, halation, film grain, vignette, ACES tone. Restraint in each, all of them together.
8. **The frame never freezes.** Camera breath, particle drift, marching dashes on edges, pulsing rings, a lottery
   that keeps tumbling. Stillness reads as a static slide.
9. **Typography is the voice.** Editorial serif for claims (64–96 px), light sans for context (22–25 px), tracked
   uppercase mono for labels (11–15 px), huge serif numbers in the accent colour, italic serif (Kai in Chinese)
   for the human line or the question. One accent colour carries the argument.
10. **Every frame is a magazine page.** Headline = the claim (not a topic). One line of context. A labelled visual
    with legend and units. A source line. Readable without the speaker: that is the self-explanatory test.
11. **Restraint.** One idea per beat, generous negative space, at most three text groups competing, no bullet lists,
    nothing within 16 px of an edge.
12. **Callbacks and bookends.** The opening object returns at the end (the answer card comes back as THANK YOU);
    criteria introduced early come back as verdict rings; the opening number recurs.

`aesthetics.md` turns these into numbers (timings, eases, looks with hex values, type scale, layout grid, sound).
`recipes.md` is the catalogue of proven transitions with their narrative meaning and implementation.

## Workflow

```
- [ ] 0  Intake: extract every source; list talk length, speakers, language(s), audience
- [ ] 1  Fact base: verify every number and claim; log sources and caveats
- [ ] 2  Direct: protagonist, chapter worlds, storyboard with continuity contracts
- [ ] 3  Build: copy template, chapters + layouts + text, notes, refs
- [ ] 4  Look at the motion: filmstrips of every transition, taste review, fix
- [ ] 5  Hygiene: lint at 16:9 / 16:10 / 4:3, file:// open, presenter tools
- [ ] 6  Chinese edition (if wanted)
- [ ] 7  Deliver
```

**0 Intake.** `python3 tools/extract_pptx.py deck.pptx` (texts, speaker notes, images → `assets/source/`),
`python3 tools/extract_docx.py script.docx out.txt`. Read everything: the script is usually better than the slides.
Note the team's own terminology and the names as written in the source language.

**1 Fact base.** Every on-screen number needs a source line and must survive Q&A. Use subagents for research,
prefer official tables, cross-check OCR'd data with sums and neighbours, and drop claims you cannot verify.
Watch units (percent vs percentage points), denominators, and whether a figure is real or simulated.

**2 Direct before you build.** Choose the protagonist and the chapter worlds, then write the storyboard. For every
beat fill this card; the `dots` and `from` lines are what make the deck silky:

```
beat <chapter>.<id>   dur 5.4  hold 10   look <world / lookMid>   camera <move>
  dots:     what the particles become (formation, count, colour meaning)
  from:     how the previous formation turns into this one (and what stays put)
  headline: the claim, ≤ 9 words            subline: context or evidence, ≤ 2 lines
  labels:   values, legend, units, scale     source: citation
  sound:    cue on the key event             notes:  en / zh / cue (stage direction)
```

Read it top to bottom as a film: if two neighbouring beats share nothing, add a bridge (shared object, camera
move, look arc) or merge them. Show the storyboard to the user before building when the brief is large.

**3 Build.** Copy `template/` into the project, `npm install`, then work in `src/chapters/*.js`. The demo chapters
show every core pattern; `engine-api.md` documents chapters, beats, layouts, text blocks and helpers.

```bash
node tools/build.mjs                               # → dist/index.html
node tools/cdp.mjs dist/index.html shots s all     # settled frame of every beat → tools/shots/
bash tools/shots.sh s 2 960                        # contact sheets → tools/sheets/
```

**4 Look at the motion.** Stills hide pops and dead air. Render frames across transitions and read the strip:

```bash
node tools/cdp.mjs dist/index.html frames /tmp/f <beat,beat|all> 6 960x540
python3 tools/filmstrip.py /tmp/f --n 6 --out tools/sheets/film.jpg
```

Then run the taste review in `aesthetics.md` (director's critique) on contact sheets and filmstrips. Typical fixes:
re-time an element that pops, give a lonely transition a camera move, add a look arc, simplify a crowded frame.

**5 Hygiene.** `node tools/cdp.mjs dist/index.html lint` (and `lint 1440x900`, `lint 1024x768`) must be clean:
it flags text over text and text near edges. Then the checklist in `qa.md` (file://, presenter window, fullscreen
resize, reverse playback, performance).

**6 Chinese edition.** `bash tools/build_zh.sh` lists untranslated strings in `tools/i18n/zh_todo.json`; fill them,
`python3 tools/i18n/zh.py merge`, rerun. Details and typography rules in `i18n.md`.

**7 Deliver.** Copy `dist/index.html` (and the zh file) to a clearly named file next to the sources, verify it opens
by double-click, and tell the user: keys (→/space/click, ←, F, N, P, O, R, A, M, B), what was verified, what needs
their confirmation (names, unverifiable claims, translations of proper nouns).

## Working with revisions

Teams send revision lists per speaker. Apply them literally on screen, sync the speaker notes in both languages,
fix grammar and units in scripts lightly (and say so), verify new factual claims, and re-run steps 4–6.
When a list asks to split content, split beats so notes and page turns line up.

## Files

- `aesthetics.md`: timing ladder, eases, looks with hex values, type scale, layout grid, sound, taste review.
- `recipes.md`: the transition catalogue (meaning, formation, timing, code sketch).
- `engine-api.md`: chapter/beat schema, layouts and `place`, text blocks, helpers, beat clock, HUD config.
- `qa.md`: tool reference and hygiene checklist.
- `i18n.md`: Chinese edition pipeline and CJK typography.
- `lessons.md`: what went wrong on the first build and how it was prevented.
- `PROMPT.md`: kickoff and revision prompts for users.
- `gallery/`: filmstrips and settled frames from the reference deck.
- `template/`: runnable starter (engine, demo chapters, tools).
