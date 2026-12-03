# Lessons from the reference build (UCUG3801, 16:30, five speakers, EN + ZH)

## What made it work

- **Understanding the reference before copying it.** The Last Boring Slide works because of a beat clock with
  catch-up and reverse, one persistent world, per-beat notes and a seek harness, not because of any single effect.
  Those became the engine.
- **A protagonist.** "Every dot is a student" gave every chart the same unit and made transitions meaningful
  (the answer card's bubbles become the score, the crowd becomes the map).
- **Writing the storyboard as a film** (what the dots become, how they get there) before writing code.
- **Real data at real resolution.** 555,040 candidates from the Henan score table as dots; the official numbers
  behind every ratio. Real photographs, credited.
- **Seeing every frame.** Contact sheets of every beat after every change, then filmstrips of transitions.

## What went wrong, and the prevention now in the skill

| Problem | Cause | Prevention |
|---|---|---|
| Survey slide labels collided with numbers and frame lines | fixed positions tuned in isolation | settled-frame review of every beat + `cdp lint` |
| Canvas stayed small after fullscreen | canvas CSS size hard-coded at boot | `resize()` reads `innerWidth/innerHeight`; hygiene checklist |
| Two OCR errors in a 611-row score table | trusting extraction | check sums and neighbour patterns, re-read the scan for outliers |
| Script claims (a student's score, rank, admission) unverifiable | DOCX written from memory | only verified facts on screen; say what was dropped |
| Night-scene labels unreadable over stars | no contrast plan | text shadow + `scrimT/scrimL` in night looks |
| A grey, dead transition between dawn and night | linear look blend through mid-grey | `lookMid` glow peaks (sunrise/dusk) |
| Chinese: lines broke only at spaces; dashes split; quotes narrow | Latin-only text layout and Latin-first fonts | CJK line breaking with kinsoku, CJK-first stacks |
| Chinese headlines grew to two lines and hit the subline | translations longer than tuned English | lint after translating; manual `\n` breaks |
| Dictionary key clash (chapter title = headline) dropped a manual line break | one string, two uses | body strings win over interface strings in `zh.py` |
| Source fonts vanished from /tmp mid-project | temp storage | font cache in `~/.cache/cinematic-deck-fonts` |
| Headless screenshots frozen at t = 0 | no vsync in headless Chrome | deterministic `seek` for every capture |
| IDE browser refused file:// | sandbox | `tools/cdp.mjs` drives real Chrome on file:// |
| 12.4 % written for 12.4 percentage points in a script | unit slip | unit rule in on-screen copy and notes review |
| Team slide separators ran 6 px past the edge | not visible at thumbnail size | found later by `cdp lint` |
| Revision lists arrived per speaker | normal team process | revision workflow: literal on screen, notes in both languages, re-verify, re-QA |

## Habits worth keeping

- Change one thing, rebuild, look. The build takes about a second; a contact sheet about ten.
- When the user says "layout is ugly" with one screenshot, assume the problem class exists elsewhere and sweep.
- Keep the presenter's voice: notes follow the team's agreed script, with light grammar fixes that you report.
- Tell the user what you could not verify and what needs their decision; never invent a Chinese name.
