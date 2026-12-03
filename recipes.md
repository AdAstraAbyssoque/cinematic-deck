# Recipes: transitions that carry meaning

Each recipe: what it says, the formation, how it connects, and a sketch in the template API
(`registerLayout(name, (prev, sw) => Layout)`, `place(L, prev, targets)`, `ribbon`, `pin`, `beatText`).
The template's `src/chapters/demo.js` implements 2, 6/7, 9 and 11 in full; the filmstrips in `gallery/` show 1, 6, 8,
9, 11, 12, 15 and 18 from the reference deck.

## 1. Particles spell the title
Says: "this is the object of the talk" (an answer sheet, a ballot, a receipt). Bubbles on a card fill in to spell the
title as if pencilled; later the same bubbles lift off and become the first data formation.
- Latin: `sampleText(str, { font, count, height, cx, cy })` returns points inside the glyphs.
- CJK at low resolution (12–16 dots tall): vector fonts blur; render a pixel font onto the grid with
  `python3 tools/i18n/pixelmask.py "谁能获得|成功的机会？" --cols 84 --rows 30` and fill the bubbles where mask = 1.
- Sound: `pencil` taps staggered across the fill.

## 2. A number becomes a crowd
Says: "this figure is people". Digits sampled from a serif → a grid of N dots with the relevant share coloured.
```js
const digits = sampleText('10,000', { font: '400 620px "Instrument Serif"', count: 8000, height: 3.4, cx: 0.4, cy: -1 });
registerLayout('number', (prev, sw) => { const L = baseLayout(prev, sw, 0, INK);
  place(L, prev, digits.map((p, k) => ({ ...p, size: 0.04, col: INK, alpha: 0.85, order: (p.x + 5) / 11 * 0.8 + hash(k) * 0.2 }))); return L; });
// next beat: 100 × 100 grid, `lit = hash(k) < share`, gold for lit, ink 0.5 alpha for the rest
```

## 3. Rivers converge into a score
Says: "many factors flow into one number". Particles spread along 3–4 curved paths (ribbons as guides, particles
offset by noise along the path) that meet at the score; numbered labels name each river (1–4) at their sources.
Use warm and cool streams; drift keeps them flowing during the hold.

## 4. A histogram of real people
Says: "this is the actual distribution". Stack dots per bin (each dot = N real people, stated on screen), x = value,
highlight one bin in gold with its label ("535 · 1,784 CANDIDATES"), axis ticks as mono labels. Verify the table.

## 5. A dot map and a route
Says: "where you are decides what you compete for". Sample dots inside province polygons ∝ population (each dot =
400 people), simplify boundaries (Douglas–Peucker), add insets honestly (South China Sea box). A route actor (a few
bright particles) arcs between places with labels pinned to each stop.

## 6. Map → pools
Says: "a place is a pool". The same dots regroup into circles sized by value (Dorling layout fitted to a box), the
focus pool in gold, the five largest labelled. Pair old and new by position so each region's dots travel to its pool.

## 7. Rain into pools
Says: "the same number of places falls into pools of different sizes". Tilt the camera to a tabletop, draw pools as
discs of grey dots (each = N candidates), let gold drops fall in (each = one admission), label counts under each pool.

## 8. Ratio grids
Says: "per 10,000 it looks like this". Three 100 × 100 squares (10,000 dots each) with lit dots = rate per 10,000;
hero numbers above each; a `pop` callout between the extremes ("≈13× BEIJING ÷ SHANDONG").

## 9. Constellation network
Says: "opportunity travels through relationships". Night sky; people are bright stars (`L.set(i, x, y, z, 0.2–0.3,
colour, 1, order, glow 1.2–1.6)`); edges draw on with `ribbon(...).set(progress)`; a second dashed ribbon with
`blending: 'add'` and `uShift = S.t * 0.9` sends pulses along them; labels pinned beside each node.
Extend to a model diagram by morphing the same stars into a chain (status attainment) with side nodes (two capitals).

## 10. Tanks and levels
Says: "this is a rate, and here is the gap". Four tanks of 1,000 dots (lit share = rate, others grey), a white level
line per tank, a dashed reference line at the top group's level, a dimension line with the gap value
("9.1 POINTS"). Walls between groups mean "separate pools"; dissolve them when the model removes the boundaries.
Preceded well by equal-size pools of the same colours (dots show proportions, not counts).

## 11. Verdict rings
Says: "back to our yardstick". Ring per criterion (300 dots, `phyllo`-free circle), coloured by verdict: gold
(better), coral (worse), grey dashed ring (uncertain: skip dots in segments). Big serif number inside, criterion name
and a one-line verdict under each, a question at the bottom that hands over to the next speaker.

## 12. Frame and pull-back
Says: "the evidence only sees part of the picture". Data inside a drawn frame (`ribbon(..., { closed: true })`);
next beat the camera pulls back (z 17 → 25.5) to reveal thousands of grey dots outside, labelled in italic
("never applied", "gave up before the assessment").

## 13. A real photograph
Says: "this happened to someone, somewhere". `quadMesh(PHOTO_FRAG, { tImg, uBorder, uAspect })` with
`SHADOW_FRAG`, slid in from +3–6 units with a rotation settling to ±2.5–3.5°, a mono credit underneath, licence in
the refs. Use CC-licensed photos (Wikimedia Commons API), avoid identifiable minors.

## 14. A physical metaphor in 3D
Says: "this is the mechanism". Example: a glass lottery (instanced spheres with a lit shader, a fresnel glass
sphere, balls tumbling with sine noise, the winner ball eased out along a chute). Keep it small and give it one rule
to explain; let the swarm provide the crowd underneath.

## 15. A loop
Says: "advantage compounds". Nodes in a row (discs growing: existing → greater abilities), forward arrows in ink,
a red Bézier return arc with an arrowhead and marching dashes (`dash 26`, `uShift = -S.t * 0.6`), the loop's name in
red italic above the arc.

## 16. Routes and merging paths
Says: "same destination, different sequences". Two horizontal lines with stops (discs above each stop, gold =
guaranteed), labels under stops; a translucent gold band behind the proposed route with "PROMISED …" and the
resource list under it. For individuals: two paths (one dashed = skips) that curve into one line toward a shared
standard; ring the standard in red when the rule about it appears.

## 17. Chapter worlds and look arcs
Says: "time passes; the scale changes". Paper for the personal, night for the systemic, dawn when the evidence is
about people again, day for the proposal, warm paper to come home. Bridge dark↔light with `lookMid` glows.

## 18. Bookend
Says: "we answered the question we opened with". Bring back the opening object and invert it: the title bubbles
empty out and the remaining filled bubbles spell THANK YOU (or 谢谢 with a 2× pixel mask), the closing lines above.
