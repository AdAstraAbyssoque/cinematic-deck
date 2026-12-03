# Aesthetics: the numbers behind silky and immersive

All values are what the reference deck ships with. Stage = 1920 × 1080 px; with the default camera
(`pos [0, 0, 17.13]`, fov 35) one world unit is 100 stage px, so `toStage(x, y) = [960 + 100x, 540 − 100y]`.

## 1. Timing ladder (per beat, seconds from the click)

| Layer | Window | Ease / style | Notes |
|---|---|---|---|
| Camera move | 0 → 3.2–4.4 | `io3` (default), `io4` for long dollies | `camDur`; reveals 4.4, small reframes 3.2 |
| Look blend | 0 → 2.4–4.2 | linear blend of all look keys; `lookMid` peaks at the midpoint | `lookDur` |
| Particle morph | `morph: [0, 3.4–4.4]` | per-particle stagger `pStag` 0.45–0.85, swirl `pSwirl` 0.3–0.9 | start 0.2–0.6 if text must read first |
| Headline | 0.5 → 2.3 | `rise` by word, stagger 0.06–0.09 | clip-masked, out4 |
| Subline | 1.4 → 3.6 | `blur` by line, stagger 0.25–0.3 | |
| Labels / legend | 2.2 → 4.8 | `blur` by glyph, stagger 0.004–0.02 | only after the formation lands |
| Hero numbers | 2.6 → 4.4 | `rise` by glyph, stagger 0.05 | |
| Callouts (≈13×) | 3.6 → 4.8 | `pop` by glyph | sparingly |
| Bottom question | 3.8 → 5.6 | `blur` by word, stagger 0.03–0.04 | italic serif |
| Exit (old beat) | next beat 0 → 0.6–0.9 | `blur` or `up` | overlaps the new headline rise |
| Source line (HUD) | 0.4 → 1.8 | `blur` by glyph | stays while consecutive beats share it |

Durations: `dur` 4.4–6.2 (the choreography), `hold` 8–12 (auto mode reading time; ending 30). A beat with no new
formation (text-only reveal on the same picture) can be `dur` 3.4–4.6.

## 2. Eases

`ease` in `engine/util.js`: `io2 … io5` (in-out), `out2 … out5`, `outExpo`, `outBack`, `sine`.
- Camera and anything that travels far: `io3`/`io4`. Arrivals of text: `out4`. Fades: `io2`.
- Things that "land" (photo, winner ball): `out3`. Overshoot (`outBack`) only for small pops.
- Never linear for motion. Linear only for continuous loops (dash shift, drift).

## 3. Particles

- Budget: 32,768 points. Formations use 1,000–10,000; the rest become dust (`baseLayout(prev, sw, alpha)`
  with alpha 0.02–0.16, or a star field on night looks). Dust is part of the world, not leftovers.
- The `order` field (0–1) decides who leaves first. Use it to make the cascade read:
  left→right `x/width*0.8 + hash*0.2`; top→down `y/rows*0.8 + hash*0.2`; centre-out `dist/maxDist`;
  per-group `group*0.15 + k/n*0.5`. Always add ~0.1–0.2 of hash noise so it breathes.
- `place()` pairs old and new particles by sorted position (x, then y); give `key: p => p.x*10 + p.y` for column
  layouts so each column keeps its particles (groups morph into their own new shapes).
- Size 0.03–0.06 for crowds, 0.1–0.16 for countable dots (≤ 400), 0.2–0.3 for nodes/stars. Glow 0–0.6 for crowds,
  1.2–1.6 for the few that matter (admitted students, nodes).
- Colour carries meaning, consistently: gold = admitted / guaranteed / good; red-coral = the gap, the problem, the
  argument; grey = unknown or not yet; cool blue = the system at scale.

## 4. Looks (chapter worlds)

| World | Used for | Key values |
|---|---|---|
| Paper | opening, personal story, the answer card | `bgTop #ebe5d9 bgBot #ddd5c6 paper 1 gobo 1 bloom .05 vignette .22 grain .016`, ink `#17181c`, accent `#a8371f` |
| Night | systems at scale, maps, histograms | `bgTop #070b18–#0b1222 bgBot #03040a–#05070d stars .12–.75 bloom .4–.55 tone 1 exposure 1.1–1.15 pGlow 1 pBoost 1.2–1.5 pHalo .3–.45`, text `#f2efe8`, dim `#aab2c2`, gold `#ffd27a`, coral `#ff8a6b` |
| Dusk | the same night with warmth (common rules, preparation) | night + `glowCol #4b331e glowAmt .32 glowY .18` |
| Dawn | evidence about people, surveys | `bgTop #efe9dd bgBot #e3dccd paper .85 glowCol #ffd29a glowAmt .14`, ink `#2a2b31`, red `#d4472e` |
| Day | the proposal | `bgTop #f3eee3 bgBot #e6dfd0 paper .9 glowAmt .06`, gold `#d99a2b` |
| Warm paper | the ending | `bgTop #f1e7d4 bgBot #e4d5bb glowCol #ffd9a0 gobo 1.2` |

Arc used in the reference: paper → night → dusk → night → dawn → day → warm paper. Big jumps between dark and
light go through a `lookMid`, e.g. sunrise `{ glowCol: '#ff9a4d', glowAmt: 0.75, glowY: 0.02, bloom: 0.5, haze: 0.4 }`
with `lookDur: 4.2`, or a dusk peak on the paper→night jump.
Night text gets `shadow: '#03040a'` and the look gets `scrimT 0.6–0.8, scrimL 0.3–0.8` behind headline zones.

## 5. Camera

- Default frame `pos [0,0,17.13] tgt [0,0,0]`. Dolly in for detail (z 13–16), pull back to reveal (z 22–26),
  tilt by lowering `pos.y` below `tgt.y` for a tabletop view of pools (`pos [-0.9, 4.9, 15.2] tgt [-0.9,-1.5,-0.6]`).
- Travel between objects placed far apart in the world (the photo beside the card at x≈16) instead of fading.
- `camBreath` 0.12–0.25 always on. One camera idea per beat.

## 6. Typography

| Role | Font | Size | Extras |
|---|---|---|---|
| Headline (claim) | `serif` (Instrument Serif) | 64–96 | one line preferred, two max; `lh 1.04–1.08` |
| Subline | `sansL` (Geist 300) | 22–25 | dim colour, `maxWidth 1100–1300`, `lh 1.45` |
| Body in diagrams | `sans` / `sansM` | 17–23 | centred under nodes |
| Labels, legends | `mono` / `monoM` | 11–15 | UPPERCASE, `ls 1.2–2.4` |
| Hero number | `serif` | 54–120 | accent colour, `rise` by glyph |
| Human line / question | `serifI` | 30–100 | red on paper, `#ffd9a0` on night |

Chinese: Noto Serif SC (headline), Noto Sans SC (body), LXGW WenKai (the italic role), CJK fonts first in the
stack so punctuation is full-width; see `i18n.md`.

## 7. Layout grid (stage px)

Headline `x 108, y 186`; subline `x 112, y 246`; visuals `y 330–960`; captions 30–50 px under their object;
bottom question `y 905–990`; source line `y 1036` (HUD); right edge 1808–1820; keep 16 px from every edge.
HUD: progress bar `y 40`, section label `y 84`, speaker `y 106`, criteria tracker top-right, page number bottom-right.
Pin labels to world points with `pin(S, block, x, y, z, dx, dy)` so they ride camera moves.

## 8. Living frame and materials

Camera breath; `pDrift` 0.004–0.02; edges drawn with `ribbon().set(progress)` and marching dashes
(`dash` + `uShift = S.t * 0.6–0.9`); pulse rings on the subject; a glass lottery of instanced balls;
a polaroid (`PHOTO_FRAG` with border + `SHADOW_FRAG`) sliding in from +3–6 units with a rotation that settles.
Post: bloom 0.05 (paper) – 0.55 (night), grain 0.012–0.024, vignette 0.16–0.4, ACES (`tone 1`) on night looks.

## 9. Sound

Beds per chapter: `audio: { pad, air, water }` at 0.06–0.35. One-shots on the key event only:
`tick` (a value appears), `pluck` (list items; rates 1, 1.25, 1.5, 2 make an arpeggio), `chime` (the reveal),
`low` / `thud` (the gap, the bad news), `whoosh` (camera travel), `pencil` (marks on paper), `clack` (balls),
`pulse` (rings), `drop` (rain). Gains 0.1–0.35. Silence is allowed.

## 10. On-screen copy

Headline: a claim with a verb ("Each province is a pool."), ≤ 9 words. Subline: what the visual shows and its unit.
Numbers carry units and denominators ("per 10,000 local June candidates"). Simulations say "In the model".
Illustrations say "ILLUSTRATION". No bullet lists; a list becomes a diagram, a timeline or sequential rules.

## 11. Taste review (run on contact sheets and filmstrips)

- Does anything pop in without motion, or vanish without an exit? (filmstrip frames 1–3)
- Is there one focal point at each moment, in the order camera → dots → headline → evidence → labels?
- Does every transition say something, or at least carry an object across?
- Does the colour arc tell where we are in the story? Is a dark↔light jump bridged by a glow?
- Would the settled frame work as a magazine page with no speaker?
- Are the hero numbers big, the units explicit, the sources present?
- Is the frame alive (breath, drift, dashes) during the hold?
- Is any text over a busy background without shadow or scrim?
- Is there breathing room (≥ 60 px between text groups, nothing crowded into a corner)?
- Going back: does it rewind gracefully?
- Does the ending call back to the opening?
