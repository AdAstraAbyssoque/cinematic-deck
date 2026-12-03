# QA: tools and hygiene

Taste comes first (`aesthetics.md` §11). This file is the hygiene that keeps the taste from being undermined.

## Tools (run from the project root)

| Command | What it gives |
|---|---|
| `node tools/build.mjs [--lang=zh]` | `dist/index.html` or `dist/index.zh.html` |
| `node tools/cdp.mjs dist/index.html shots s all` | settled frame per beat → `tools/shots/` (`beat:t` for a moment) |
| `bash tools/shots.sh s 2 960` | contact sheets → `tools/sheets/` |
| `node tools/cdp.mjs dist/index.html frames /tmp/f a,b 6 960x540` + `python3 tools/filmstrip.py /tmp/f` | transition filmstrips |
| `ffmpeg -framerate 24 -i /tmp/f/%05d.jpg -pix_fmt yuv420p demo.mp4` | video from 24 fps frames |
| `node tools/cdp.mjs dist/index.html lint [WxH]` | text-over-text and edge report; exit 1 if issues |
| `node tools/cdp.mjs dist/index.html texts out.json` | every rendered string with its font role |
| `node tools/cdp.mjs dist/index.html eval "return __deck.beats.length"` | any check in page context |
| `node tools/cdp.mjs dist/index.html ui u 1920x1080` | start hint, help, notes, overview, refs; `390x844` for the phone notice |

The driver opens the built file through `file://` in headless Chrome (`$CHROME` overrides the path) and renders
with `?headless&quick`, so screenshots are deterministic. Headless Chrome has no vsync: never rely on
`requestAnimationFrame` there, always `seek`.

## Hygiene checklist

```
- [ ] lint clean at 1920x1080, 1440x900, 1024x768
- [ ] contact sheets reviewed beat by beat (taste review) and filmstrips of every new transition
- [ ] every beat has notes (en, zh, cue):  eval "return __deck.beats.filter(b => !b.notes || !b.notes.en).map(b => b.id)"
- [ ] every data beat has a source line; illustrations say so; units and denominators on screen
- [ ] double-click open via file:// (fonts and images inline, no fetch), zero entries in __errs
- [ ] fullscreen / window resize redraws at the new size
- [ ] back (←) rewinds smoothly; fast clicking catches up; overview jump crossfades
- [ ] presenter window (P) and notes (N) update per beat; R opens references
- [ ] phone portrait shows the large-screen notice; tablet landscape still readable
- [ ] performance: smooth at 1920x1080 on a laptop (adaptive resolution steps down if not)
```

## Fixing what lint reports

- Overlap after a translation or a longer headline: the headline grew to two lines and hit the subline. Keep it on
  one line (most headlines have no `maxWidth`), or move the subline, or shorten.
- Edge: a label pinned near the frame edge, a right-aligned block past 1820, or a long legend. Re-pin or wrap.
- Intended overlaps (a label inside its own shape) are rare; prefer moving the label.
