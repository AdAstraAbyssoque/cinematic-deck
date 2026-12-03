# Engine API (template/src)

```
src/main.js            fonts, boot, headless hooks (__deck, __texts, __text, __gfx)
src/engine/            gfx (renderer, HDR post, adaptive resolution) · text (GL glyph blocks) · swarm (32k particles)
                       deck (beat clock, looks, camera, layouts, seek) · ui (keys, notes, presenter, overview, refs) · audio
src/chapters/kit.js    helpers + HUD          src/chapters/index.js   chapter order + HUD config
src/chapters/*.js      your chapters          src/notes.js            speaker notes per beat     src/refs.js   R-key page
src/i18n/              L(), lookup(), ZH; @lang/{dict,fonts,masks} resolve to i18n/<lang>/ at build time
```

## Chapters and beats

```js
export function myChapter() {
  return {
    id: 'pools', num: 2, part: 2, title: 'Each province is a pool',          // title: overview + presenter
    section: 'Are provincial quotas fair?', sectionFrom: 'map',               // HUD label (num 0 → no number)
    speaker: 2, speakerName: 'Ma Xuyang', target: '1:00',                     // HUD + presenter window
    criteria: [1],                                                            // lights HUD tracker items
    audio: { pad: 0.2, air: 0.1 },                                            // beds: pad, air, water
    look: NIGHT, cam: { pos: [0, 0, 17.13], tgt: [0, 0, 0], fov: 35 },       // chapter defaults
    beats: [
      { id: 'map', dur: 5.4, hold: 9, layout: 'mapDots', morph: [0, 3.8],
        cam: { pos: [2.4, -1.2, 13.4], tgt: [2.6, -1, 0], fov: 35 }, camDur: 4,
        look: { scrimL: 0.8 }, lookDur: 3, lookMid: { glowCol: '#ff9a4d', glowAmt: 0.7 },
        notes: NOTES['pools.map'], src: 'Ministry of Education (2023) · registrations' },
      { id: 'merge', dur: 4.6, hold: 10 },                                   // no layout → keeps the formation
    ],
    create: (ctx) => ({ update(S) { /* every frame */ } }),
  };
}
```
Beat ids are global as `chapter.beat`. Looks and cameras carry over until changed. Register chapters in
`chapters/index.js`, together with `list.config = { parts, barFrom, barUntil, tracker: { items, from, until } }`.

## ctx (passed to `create`)

`{ THREE, gfx, scene, camera, text, swarm, registerLayout, assets, audio, view, S }`. Add meshes to `scene`
(world space; `renderOrder` + premultiplied blending), text via `text.block`.

## Layouts (particle formations)

```js
registerLayout('name', (prev, sw) => {
  const L = baseLayout(prev, sw, 0.07, '#cfd8e6');   // everyone becomes dust (alpha, colour)
  place(L, prev, targets, { key: (p) => p.x * 10 + p.y });  // targets: { x, y, z, size, col, alpha, glow, order }
  L.set(i, x, y, z, size, packedColour, alpha, order, glow); // direct control (nodes, stars); pack('#hex')
  return L;
});
```
Layouts are built once in order, each from the previous one, so `prev` lets a formation inherit positions.
Helpers: `phyllo(n, r, cx, cy)` (even disc), `sampleText(str, opts)` (points inside glyphs), `hash(i)`, `rng(seed)`.
Morph timing comes from the beat's `morph` and the look's `pStag`/`pSwirl`.

## Text blocks

```js
const t = text.block('Each province is a pool.', {
  x: 108, y: 186, size: 80, font: 'serif',      // serif | serifI | sansL | sans | sansM | sansSB | mono | monoM
  color: '#f2efe8', align: 'left', valign: 'baseline', maxWidth: 0, lh: 1.12, ls: 0,
  style: 'rise', by: 'word', stagger: 0.08, out: 'up',  // style rise|blur|fade|drop|type|pop|none; by word|line|glyph; out up|down|blur
  shadow: '#03040a', shadowA: 0.85, order: 0, lineAlpha: [1, 0.6, 1],
});
t.vis(enter, exit);        // 0..1 progress values (usually from beatText/span)
t.set('new text'); t.setColor('#hex'); t.alpha = 0.7; t.offset = [dx, dy]; t.move(x, y);
```
`beatText(S, t, 'ch.beat', inFrom, inTo, endBeat?, outFrom?, outTo?)` shows a block from one beat until the beat
after `endBeat`. `pin(S, t, x, y, z, dx, dy)` anchors a block to a world point every frame.
`span(S, a, b, inA, inB, outA, outB)` returns `{ e, x, v }` for anything else (meshes, ribbons).

## Lines and meshes

`ribbon(paths, { width, color, alpha, dash, closed, perPath, order, blending })` → mesh with
`.set(progress, alpha, colour?)`; `uniforms.uShift` animates dashes. `quadMesh(fragGLSL, uniforms, { w, h, order })`
for custom panels (photos: `PHOTO_FRAG`, `SHADOW_FRAG`). World ↔ stage: `toStage(x, y)`, `project(S, x, y, z)`.

## The beat clock (S)

- `S.k(id, from, to, ease)` eased 0..1 of the beat's local time (the workhorse); `S.at(id)` seconds into a beat.
- `S.cross(id, t)` true on the frame playback passes `t` (forward only, live only): use for `S.sfx(name, opts)`.
- `S.t` global seconds (loops, dashes), `S.sinceOf(id)` seconds since the beat started, `S.cur` current index.
- `S.look`, `S.view` (`x0 x1 y0 y1` in stage px for any aspect), `S.camera`.
Everything derives from the clock, which is why fast clicks catch up and back plays in reverse.

## Notes, refs, HUD

`NOTES['ch.beat'] = { en, zh, cue }` → N (notes panel) and P (presenter window with next-beat preview).
`REFS_HTML` → R. `src` on a beat → HUD source line (merged across consecutive beats).
HUD: section label + speaker, progress bar of `config.parts` (filled by chapter `part`), criteria tracker
(`config.tracker`), OMR-style page number.

## Headless harness

`?headless&quick` disables warm-up and UI; `__deck.test.seek(id, t)` renders any moment deterministically;
`__deck.beats`, `__texts()` (every rendered string with font role), `__text.blocks`, `__gfx.view`.
`tools/cdp.mjs` drives all of this from the command line (see `qa.md`).
