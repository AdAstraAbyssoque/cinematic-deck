import { hash, ease } from '../engine/util.js';
import { NOTES } from '../notes.js';
import { baseLayout, place, phyllo, sampleText, beatText, span, ribbon, pin, toStage } from './kit.js';

const PAPER = { bgTop: '#ebe5d9', bgBot: '#ddd5c6', paper: 1, gobo: 1, bloom: 0.05, vignette: 0.22, grain: 0.016, pDrift: 0, pSwirl: 0.3, pStag: 0.75, camBreath: 0.15 };
const NIGHT = {
  bgTop: '#0b1222', bgBot: '#05070d', paper: 0, gobo: 0, glowCol: '#1e2f57', glowAmt: 0.26, glowY: 0.25, stars: 0.3,
  bloom: 0.4, tone: 1, exposure: 1.1, vignette: 0.36, grain: 0.022, pGlow: 1, pBoost: 1.2, pHalo: 0.3,
  pDrift: 0.012, pSwirl: 0.7, pStag: 0.6, camBreath: 0.2, scrimT: 0.6,
};
const INK = '#23242a', GOLD = '#d99a2b', RED = '#c8402a', LT = '#f2efe8', DIM = '#aab2c2', PDIM = '#5f5b54';

export function introChapter() {
  return {
    id: 'intro', num: 1, part: 1, title: 'Every dot is a person', section: 'What this template does', speaker: 1, speakerName: 'Your Name',
    criteria: [], audio: { air: 0.15 }, look: PAPER,
    cam: { pos: [0, 0, 17.13], tgt: [0, 0, 0], fov: 35 },
    beats: [
      { id: 'title', dur: 5.4, hold: 6, layout: 'dNumber', morph: [0.3, 4.6], notes: NOTES['intro.title'] },
      { id: 'grid', dur: 5.6, hold: 9, layout: 'dGrid', morph: [0, 4.2], cam: { pos: [0.6, -0.3, 16.6], tgt: [0.6, -0.3, 0], fov: 35 }, notes: NOTES['intro.grid'], src: 'Illustrative numbers · replace with your own data and cite the source here' },
    ],
    create: createIntro,
  };
}

export function evidenceChapter() {
  return {
    id: 'evidence', num: 2, part: 2, title: 'Patterns you can reuse', section: 'Patterns you can reuse', speaker: 2,
    criteria: [0, 1], audio: { pad: 0.2, air: 0.1 }, look: NIGHT,
    beats: [
      { id: 'pools', dur: 5.6, hold: 9, layout: 'dPools', morph: [0, 4.0], cam: { pos: [0, -2.2, 16.8], tgt: [0, -0.6, 0], fov: 35 }, camDur: 4, lookDur: 4, lookMid: { glowCol: '#ff9a4d', glowAmt: 0.7, glowY: 0.04, bloom: 0.5, haze: 0.4 }, notes: NOTES['evidence.pools'], src: 'Illustrative numbers · pool area ∝ candidates; gold dots = places' },
      { id: 'chain', dur: 5.6, hold: 9, layout: 'dChain', morph: [0, 3.0], cam: { pos: [0, 0, 17.13], tgt: [0, 0, 0], fov: 35 }, notes: NOTES['evidence.chain'], src: 'Schematic mechanism · nodes are particles, edges are ribbons' },
      { id: 'verdict', dur: 5.6, hold: 10, layout: 'dRings', morph: [0, 3.2], look: { pStag: 0.5, pSwirl: 0.9 }, notes: NOTES['evidence.verdict'] },
    ],
    create: createEvidence,
  };
}

export function closeChapter() {
  return {
    id: 'close', num: 3, part: 3, title: 'Close', section: 'Close', speaker: 1, speakerName: 'Your Name',
    criteria: [2], audio: { pad: 0.3, air: 0.1 }, look: { ...PAPER, glowCol: '#ffd9a0', glowAmt: 0.06, glowY: 0.8 },
    beats: [{ id: 'end', dur: 5, hold: 30, layout: 'dDust', morph: [0, 3.0], notes: NOTES['close.end'] }],
    create: createClose,
  };
}

function createIntro(ctx) {
  const { text, registerLayout } = ctx;
  const digits = sampleText('10,000', { font: '400 620px "Instrument Serif"', count: 8000, height: 3.4, cx: 0.4, cy: -1.0, seed: 3 });
  registerLayout('dNumber', (prev, sw) => {
    const L = baseLayout(prev, sw, 0, INK);
    place(L, prev, digits.map((p, k) => ({ x: p.x, y: p.y, z: 0, size: 0.04, col: INK, alpha: 0.85, glow: 0, order: (p.x + 5) / 11 * 0.8 + hash(k) * 0.2 })));
    return L;
  });
  const N = 10000, COLS = 100, P = 0.052, GX = 3.0, GY = -0.75, LIT = 1240;
  registerLayout('dGrid', (prev, sw) => {
    const L = baseLayout(prev, sw, 0, INK);
    const T = [];
    for (let k = 0; k < N; k++) {
      const x = k % COLS, y = Math.floor(k / COLS);
      const lit = hash(k * 7 + 3) < LIT / N;
      T.push({ x: GX + (x - COLS / 2) * P, y: GY + (y - COLS / 2) * P, z: 0, size: lit ? 0.046 : 0.036, col: lit ? '#c27a12' : INK, alpha: lit ? 1 : 0.5, glow: 0, order: (y / COLS) * 0.7 + hash(k) * 0.3 });
    }
    place(L, prev, T);
    return L;
  });
  const B = (s, o) => text.block(s, { color: INK, ...o });
  const t = {
    h: B('Every dot is a person.', { x: 108, y: 186, size: 84, font: 'serif', style: 'rise', by: 'word', stagger: 0.08 }),
    s: B('A template for presentations where the data moves instead of the slides.', { x: 112, y: 246, size: 24, font: 'sansL', color: PDIM, style: 'blur', by: 'word', stagger: 0.03 }),
    gh: B('A number becomes a crowd.', { x: 108, y: 186, size: 80, font: 'serif', style: 'rise', by: 'word', stagger: 0.08 }),
    gs: B('The same particles morph from a figure into a population. Then colour the share that matters.', { x: 112, y: 246, size: 23, font: 'sansL', color: PDIM, maxWidth: 660, lh: 1.45, style: 'blur', by: 'line', stagger: 0.25 }),
    big: B('1,240', { x: 112, y: 520, size: 120, font: 'serif', color: '#a8671a', style: 'rise', by: 'glyph', stagger: 0.05 }),
    bigL: B('HIGHLIGHTED · ONE IN EIGHT', { x: 116, y: 560, size: 14, font: 'monoM', ls: 2, color: '#a8671a', style: 'blur', by: 'glyph', stagger: 0.015 }),
    lg: B('●  HIGHLIGHTED SHARE      ●  EVERYONE ELSE      EACH DOT = ONE PERSON (ILLUSTRATION)', { x: 0, y: 0, size: 13, font: 'mono', ls: 1.3, color: PDIM, align: 'center', style: 'blur', by: 'glyph', stagger: 0.004 }),
  };
  return {
    update(S) {
      beatText(S, t.h, 'intro.title', 0.6, 2.4); beatText(S, t.s, 'intro.title', 1.8, 3.6);
      beatText(S, t.gh, 'intro.grid', 0.5, 2.3); beatText(S, t.gs, 'intro.grid', 1.4, 3.4);
      beatText(S, t.big, 'intro.grid', 3.0, 4.4); beatText(S, t.bigL, 'intro.grid', 3.4, 4.6);
      pin(S, t.lg, GX, GY - COLS / 2 * P - 0.1, 0, 0, 34); beatText(S, t.lg, 'intro.grid', 3.6, 4.8);
      if (S.cross('intro.grid', 3.0)) S.sfx('chime', { gain: 0.2, rate: 1.2 });
    },
  };
}

function createEvidence(ctx) {
  const { scene, text, registerLayout } = ctx;
  const POOL = [{ x: -3.6, y: -1.1, r: 2.1, n: 3000 }, { x: 3.4, y: -1.1, r: 1.2, n: 1000 }];
  registerLayout('dPools', (prev, sw) => {
    const L = baseLayout(prev, sw, 0.07);
    const T = [];
    POOL.forEach((pl, pi) => phyllo(pl.n, pl.r, pl.x, pl.y).forEach((q, k) => {
      const gold = hash(k * 13 + pi * 7) < 120 / pl.n;
      T.push({ x: q.x, y: q.y, z: 0, size: gold ? 0.07 : 0.038, col: gold ? '#ffd27a' : '#8f9bb8', alpha: gold ? 1 : 0.55, glow: gold ? 1.2 : 0.1, order: pi * 0.2 + (k / pl.n) * 0.6 + hash(k) * 0.1 });
    }));
    place(L, prev, T);
    return L;
  });
  const NODES = [[-6.3, -0.9], [-2.1, -0.9], [2.1, -0.9], [6.3, -0.9]];
  registerLayout('dChain', (prev, sw) => {
    const L = baseLayout(prev, sw, 0.1);
    const T = [];
    NODES.forEach(([x, y], i) => phyllo(220, 0.48, x, y).forEach((q, k) => T.push({ x: q.x, y: q.y, z: 0, size: 0.036, col: i === 3 ? '#ffd27a' : '#e9dcc4', alpha: 0.85, glow: i === 3 ? 0.7 : 0.25, order: i * 0.15 + hash(k) * 0.1 })));
    place(L, prev, T);
    return L;
  });
  const VX = [-5.2, 0, 5.2], VY = 0.1, VR = 1.12, VC = ['#ffd27a', '#8fd0b0', '#ff8a6b'];
  registerLayout('dRings', (prev, sw) => {
    const L = baseLayout(prev, sw, 0.1);
    const T = [];
    VX.forEach((cx, ri) => {
      for (let k = 0; k < 300; k++) {
        const a = (k / 300) * Math.PI * 2 + ri * 0.4, rr = VR + (k % 3) * 0.05;
        T.push({ x: cx + Math.cos(a) * rr, y: VY + Math.sin(a) * rr, z: 0, size: 0.034, col: VC[ri], alpha: 0.92, glow: 0.45, order: ri * 0.2 + (k / 300) * 0.2 });
      }
    });
    place(L, prev, T);
    return L;
  });

  const edges = ribbon([0, 1, 2].map((i) => [[NODES[i][0] + 0.62, NODES[i][1], 0], [NODES[i + 1][0] - 0.62, NODES[i + 1][1], 0]]), { width: 0.026, color: '#e8dcc6', alpha: 1, order: 24, perPath: false });
  const pulses = ribbon([0, 1, 2].map((i) => [[NODES[i][0] + 0.62, NODES[i][1], 0.02], [NODES[i + 1][0] - 0.62, NODES[i + 1][1], 0.02]]), { width: 0.05, color: '#ffffff', alpha: 1, order: 25, dash: 9, blending: 'add' });
  scene.add(edges, pulses);

  const B = (s, o) => text.block(s, { color: LT, shadow: '#03040a', ...o });
  const st = (x, y) => toStage(x, y);
  const t = {
    ph: B('Same places, different pools.', { x: 108, y: 186, size: 80, font: 'serif', style: 'rise', by: 'word', stagger: 0.08 }),
    ps: B('Pool A has three times the candidates for the same 120 places. Illustrative numbers.', { x: 112, y: 246, size: 23, font: 'sansL', color: DIM, style: 'blur', by: 'word', stagger: 0.03 }),
    pa: B('POOL A · 3,000 CANDIDATES', { x: 0, y: 0, size: 14, font: 'monoM', ls: 1.8, align: 'center', style: 'blur', by: 'glyph', stagger: 0.01 }),
    pb: B('POOL B · 1,000 CANDIDATES', { x: 0, y: 0, size: 14, font: 'monoM', ls: 1.8, align: 'center', style: 'blur', by: 'glyph', stagger: 0.01 }),
    x3: B('3×', { x: 0, y: 0, size: 72, font: 'serifI', color: '#ff9a7a', align: 'center', style: 'pop', by: 'glyph', stagger: 0.1 }),
    x3l: B('COMPETITION PER PLACE', { x: 0, y: 0, size: 12, font: 'mono', ls: 1.5, color: '#ff9a7a', align: 'center', style: 'blur', by: 'glyph', stagger: 0.01 }),
    ch: B('Show the mechanism, not the bullet list.', { x: 108, y: 186, size: 72, font: 'serif', style: 'rise', by: 'word', stagger: 0.07 }),
    cs: B('Nodes are particles, edges are ribbons that draw on, pulses show direction.', { x: 112, y: 246, size: 23, font: 'sansL', color: DIM, style: 'blur', by: 'word', stagger: 0.03 }),
    vh: B('Close each section on your criteria.', { x: 108, y: 186, size: 72, font: 'serif', style: 'rise', by: 'word', stagger: 0.07 }),
    vq: B('The rings come back whenever the talk returns to its yardstick.', { x: 112, y: 980, size: 34, font: 'serifI', color: '#ffd9a0', style: 'blur', by: 'word', stagger: 0.04 }),
  };
  const chainL = ['Resources', 'Preparation', 'Performance', 'Outcome'].map((s) => B(s, { x: 0, y: 0, size: 22, font: 'sans', align: 'center', style: 'blur', by: 'word', stagger: 0.1 }));
  const VERD = [['Clarity', 'One idea per beat.'], ['Evidence', 'Every number has a source.'], ['Honesty', 'Illustrations are labelled.']];
  const vd = VERD.map(([a, b], i) => {
    const [x] = st(VX[i], 0);
    return {
      n: B(String(i + 1), { x, y: st(0, VY - 0.42)[1], size: 104, font: 'serif', color: VC[i], align: 'center', style: 'rise', by: 'glyph' }),
      a: B(a, { x, y: st(0, VY - 1.85)[1], size: 26, font: 'sansM', align: 'center', style: 'blur', by: 'word', stagger: 0.1 }),
      b: B(b, { x, y: st(0, VY - 2.4)[1], size: 30, font: 'serifI', color: VC[i], align: 'center', style: 'blur', by: 'word', stagger: 0.08 }),
    };
  });

  return {
    update(S) {
      beatText(S, t.ph, 'evidence.pools', 0.5, 2.3); beatText(S, t.ps, 'evidence.pools', 1.4, 3.2);
      pin(S, t.pa, POOL[0].x, POOL[0].y - POOL[0].r - 0.2, 0, 0, 22); pin(S, t.pb, POOL[1].x, POOL[1].y - POOL[1].r - 0.2, 0, 0, 22);
      beatText(S, t.pa, 'evidence.pools', 2.4, 3.6); beatText(S, t.pb, 'evidence.pools', 2.6, 3.8);
      pin(S, t.x3, 0.2, -0.6, 0); pin(S, t.x3l, 0.2, -0.6, 0, 0, 26);
      beatText(S, t.x3, 'evidence.pools', 3.6, 4.6); beatText(S, t.x3l, 'evidence.pools', 3.8, 4.8);
      const cv = span(S, 'evidence.chain', 'evidence.chain', 0, 1, 0, 1);
      edges.set(S.k('evidence.chain', 1.2, 3.6, ease.io2), cv.e * (1 - cv.x) * 0.85);
      pulses.set(S.k('evidence.chain', 1.2, 3.6, ease.io2), cv.e * (1 - cv.x) * 0.5);
      pulses.material.uniforms.uShift.value = S.t * 0.9;
      beatText(S, t.ch, 'evidence.chain', 0.5, 2.3); beatText(S, t.cs, 'evidence.chain', 1.4, 3.2);
      chainL.forEach((b, i) => { pin(S, b, NODES[i][0], NODES[i][1] - 0.48, 0, 0, 40); beatText(S, b, 'evidence.chain', 1.6 + i * 0.4, 2.6 + i * 0.4); });
      beatText(S, t.vh, 'evidence.verdict', 0.5, 2.3);
      vd.forEach((c, i) => {
        beatText(S, c.n, 'evidence.verdict', 1.2 + i * 0.5, 2.6 + i * 0.5);
        beatText(S, c.a, 'evidence.verdict', 1.5 + i * 0.5, 2.9 + i * 0.5);
        beatText(S, c.b, 'evidence.verdict', 1.9 + i * 0.5, 3.3 + i * 0.5);
      });
      beatText(S, t.vq, 'evidence.verdict', 3.8, 5.2);
      if (S.cross('evidence.pools', 3.6)) S.sfx('low', { gain: 0.25 });
      for (let i = 0; i < 4; i++) if (S.cross('evidence.chain', 1.6 + i * 0.4)) S.sfx('pluck', { gain: 0.18, rate: [1, 1.25, 1.5, 2][i] });
      for (let i = 0; i < 3; i++) if (S.cross('evidence.verdict', 1.2 + i * 0.5)) S.sfx('pluck', { gain: 0.18, rate: [1, 1.25, 1.5][i] });
    },
  };
}

function createClose(ctx) {
  const { text, registerLayout } = ctx;
  registerLayout('dDust', (prev, sw) => baseLayout(prev, sw, 0.06, '#8b867c'));
  const B = (s, o) => text.block(s, { color: INK, ...o });
  const a = B('Make the audience feel the data.', { x: 960, y: 470, size: 72, font: 'serif', align: 'center', style: 'rise', by: 'word', stagger: 0.07 });
  const b = B('Then let them read it.', { x: 960, y: 570, size: 60, font: 'serifI', color: RED, align: 'center', style: 'rise', by: 'word', stagger: 0.08 });
  return {
    update(S) {
      a.vis(S.k('close.end', 0.8, 3.2), 0);
      b.vis(S.k('close.end', 2.4, 4.4), 0);
      if (S.cross('close.end', 2.6)) S.sfx('chime', { gain: 0.3 });
    },
  };
}

