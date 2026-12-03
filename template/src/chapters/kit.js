import * as THREE from 'three';
import { GLSL_COMMON } from '../engine/gfx.js';
import { clamp, ease, hex, lerp, hash, rng } from '../engine/util.js';
import { Layout, pack, SN } from '../engine/swarm.js';
import { ZH } from '../i18n/index.js';

export const C = {
  paper: '#f2ede3', paper2: '#e7e0d3', card: '#f8f4ec', ink: '#17181c', graphite: '#2b2c31', dim: '#77726a',
  red: '#e0412f', omr: '#df5a48', gold: '#f2b443', goldHot: '#ffd889', night: '#090c14', night2: '#111a2c',
  mist: '#a9bccd', white: '#f4f1ea', blue: '#8fb3e3', cool: '#9fc3ff', jade: '#3fae92', warm: '#ffb36b',
};

export const W = (sx, sy) => [(sx - 960) / 100, (540 - sy) / 100];
export const toStage = (x, y) => [x * 100 + 960, 540 - y * 100];

export function span(S, a, b, inA = 0, inB = 1.1, outA = 0, outB = 0.8) {
  const ia = S.B(a);
  const ib = S.B(b);
  if (ia < 0 || ib < 0) return { e: 0, x: 0, v: 0 };
  const e = S.k(ia, inA, inB);
  const x = ib + 1 < S.beats.length ? S.k(ib + 1, outA, outB) : 0;
  return { e, x, v: e * (1 - x) };
}

export function beatText(S, b, id, inA = 0.3, inB = 1.6, endId = id, outA = 0, outB = 0.8) {
  const v = span(S, id, endId, inA, inB, outA, outB);
  b.vis(v.e, v.x);
  return v;
}

export function baseLayout(prev, sw, alpha = 0.16, col = '#cfd8e6', size = 0.026) {
  const L = new Layout();
  const c = pack(col);
  for (let i = 0; i < SN; i++) {
    const h = hash(i * 13 + 1);
    L.set(i, sw.dust[i * 3], sw.dust[i * 3 + 1], sw.dust[i * 3 + 2], size * (0.5 + h), c, alpha * (0.25 + 0.75 * hash(i * 5 + 2)), hash(i * 3 + 11), 0);
  }
  return L;
}

export function pick(prev, M, avoid = null) {
  const vis = [], rest = [];
  for (let i = 0; i < SN; i++) {
    if (avoid && avoid.has(i)) continue;
    (prev.d1[i * 4 + 1] > 0.3 ? vis : rest).push(i);
  }
  const key = (i) => hash(i * 2654435761);
  vis.sort((a, b) => key(a) - key(b));
  rest.sort((a, b) => key(a) - key(b));
  return vis.concat(rest).slice(0, M);
}

export function place(L, prev, targets, { avoid = null, key = (p) => p.x + p.y * 0.0001, prevKey = null } = {}) {
  const idx = pick(prev, targets.length, avoid);
  const pk = prevKey || ((i) => prev.d0[i * 4] + prev.d0[i * 4 + 1] * 0.0001);
  idx.sort((a, b) => pk(a) - pk(b));
  const order = targets.map((t, j) => j).sort((a, b) => key(targets[a]) - key(targets[b]));
  order.forEach((tj, j) => {
    const t = targets[tj];
    const i = idx[j];
    L.set(i, t.x, t.y, t.z || 0, t.size, pack(t.col), t.alpha ?? 1, t.order ?? null, t.glow || 0);
    if (avoid) avoid.add(i);
  });
  return idx;
}

export function sampleText(str, { font = '400 520px "Instrument Serif"', count = 4000, height = 4, cx = 0, cy = 0, seed = 7 } = {}) {
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  g.font = font;
  const m = g.measureText(str);
  const w = Math.ceil(m.width + 40), h = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 40);
  cv.width = w; cv.height = h;
  g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  g.fillText(str, 20, 20 + m.actualBoundingBoxAscent);
  const d = g.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4] > 128) pts.push([x, y]);
  const r = rng(seed);
  const out = [];
  const scale = height / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  for (let i = 0; i < count; i++) {
    const p = pts[Math.floor(r() * pts.length)];
    out.push({ x: cx + (p[0] + r() * 2 - w / 2) * scale, y: cy - (p[1] + r() * 2 - h / 2) * scale });
  }
  return out;
}

export function phyllo(n, r, cx, cy) {
  const out = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const rr = r * Math.sqrt((i + 0.5) / n);
    out.push({ x: cx + Math.cos(i * ga) * rr, y: cy + Math.sin(i * ga) * rr, k: i });
  }
  return out;
}

const RIBBON_VERT = /* glsl */ `
in vec3 position; in float aS; uniform mat4 modelViewMatrix, projectionMatrix; out float vS;
void main(){ vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const RIBBON_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha, uProg, uDash, uBoost, uShift; in float vS; out vec4 o;
void main(){
  if (vS > uProg) discard;
  float a = uAlpha;
  if (uDash > 0.) a *= step(.5, fract(vS * uDash - uShift));
  float head = smoothstep(uProg - .02, uProg, vS) * step(uProg, .999);
  vec3 c = mix(uColor, vec3(1.), head * .6) * (1. + uBoost);
  o = vec4(c * a, a);
}`;

export function ribbon(paths, { width = 0.02, color = '#ffffff', alpha = 1, dash = 0, order = 6, closed = false, perPath = true, depthTest = false, blending = 'premul' } = {}) {
  const pos = [], s = [], idx = [];
  let total = 0;
  const lens = paths.map((p) => {
    let L = 0;
    for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (closed && p.length > 2) L += Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]);
    total += L;
    return L;
  });
  let acc = 0;
  paths.forEach((p0, pi) => {
    const p = closed ? p0.concat([p0[0]]) : p0;
    let d = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const L = Math.hypot(dx, dy) || 1e-6;
      const nx = (-dy / L) * width * 0.5, ny = (dx / L) * width * 0.5;
      const za = a[2] || 0, zb = b[2] || 0;
      const base = pos.length / 3;
      pos.push(a[0] + nx, a[1] + ny, za, a[0] - nx, a[1] - ny, za, b[0] + nx, b[1] + ny, zb, b[0] - nx, b[1] - ny, zb);
      const s0 = perPath ? d / lens[pi] : (acc + d) / total;
      const s1 = perPath ? (d + L) / lens[pi] : (acc + d + L) / total;
      s.push(s0, s0, s1, s1);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      d += L;
    }
    acc += lens[pi];
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
  geo.setIndex(idx);
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: RIBBON_VERT, fragmentShader: GLSL_COMMON + RIBBON_FRAG,
    uniforms: { uColor: { value: new THREE.Vector3(...hex(color).map((c) => c ** 2.2)) }, uAlpha: { value: alpha }, uProg: { value: 1 }, uDash: { value: dash }, uBoost: { value: 0 }, uShift: { value: 0 } },
    transparent: true, depthTest, depthWrite: false, side: THREE.DoubleSide,
  });
  if (blending === 'add') { mat.blending = THREE.AdditiveBlending; }
  else {
    mat.blending = THREE.CustomBlending;
    mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  }
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false; m.renderOrder = order;
  m.set = (prog, a = 1, col = null) => {
    mat.uniforms.uProg.value = prog; mat.uniforms.uAlpha.value = a;
    if (col) mat.uniforms.uColor.value.set(...hex(col).map((c) => c ** 2.2));
    m.visible = a > 0.001 && prog > 0.0001;
  };
  return m;
}

const _pv = new THREE.Vector3();
export function project(S, x, y, z = 0) {
  _pv.set(x, y, z).project(S.camera);
  const v = S.view;
  return [v.x0 + ((_pv.x + 1) / 2) * (v.x1 - v.x0), v.y0 + ((1 - _pv.y) / 2) * (v.y1 - v.y0)];
}
export function pin(S, block, x, y, z = 0, dx = 0, dy = 0) {
  const [sx, sy] = project(S, x, y, z);
  block.offset[0] = sx + dx - block.o.x;
  block.offset[1] = sy + dy - block.o.y;
}

export function inkFor(look) {
  const l = (look.bgTop[0] + look.bgBot[0] + look.bgTop[1] + look.bgBot[1]) * 0.25;
  return clamp((l - 0.08) / 0.25);
}

export function mixHex(a, b, t) {
  const A = hex(a), B = hex(b);
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
}

export function makeTexts(text, defs) {
  const out = {};
  for (const k in defs) {
    const [str, o] = defs[k];
    out[k] = text.block(str, o);
  }
  return out;
}

export function quadMesh(frag, uniforms, { w = 1, h = 1, transparent = true, depthTest = true, blending = 'premul', order = 0, vert = null, segs = 1 } = {}) {
  const u = {};
  for (const k in uniforms) u[k] = { value: uniforms[k] };
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: vert || /* glsl */ `
      in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix;
      out vec2 vUv; out vec3 vPos;
      void main(){ vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: GLSL_COMMON + 'in vec2 vUv; in vec3 vPos; out vec4 o;\n' + frag,
    uniforms: u, transparent, depthTest, depthWrite: false, side: THREE.DoubleSide,
  });
  if (blending === 'premul') {
    mat.blending = THREE.CustomBlending;
    mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  } else if (blending === 'add') {
    mat.blending = THREE.AdditiveBlending;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, segs, segs), mat);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return mesh;
}

export function lineMesh(points, { order = 5, width = 1 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = [], s = [];
  let acc = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (i > 0) { const q = points[i - 1]; acc += Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)); }
    pos.push(p[0], p[1], p[2] || 0); s.push(acc);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
  return { geo, length: acc };
}

const HUD_OMR_FRAG = /* glsl */ `
uniform float uNum, uAlpha; uniform vec3 uInk, uPrint; uniform vec2 uSize;
float bub(vec2 p, vec2 c){ vec2 d = (p - c) / vec2(3.6, 2.3); return length(d); }
float digitFill(float num, float col, float v){
  float d = col < .5 ? floor(mod(num / 10., 10.)) : floor(mod(num, 10.));
  return abs(d - v) < .5 ? 1. : 0.;
}
void main(){
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uSize;
  float col = p.x < uSize.x * .5 ? 0. : 1.;
  float cx = col < .5 ? 6. : 18.;
  float v = floor((p.y - 2.) / 7.);
  if (v < 0. || v > 9.) discard;
  vec2 c = vec2(cx, 2. + v * 7. + 3.5);
  float r = bub(p, c);
  float n0 = floor(uNum), f = smoothstep(.15, .85, fract(uNum));
  float fill = mix(digitFill(n0, col, v), digitFill(n0 + 1., col, v), f);
  float ring = 1. - smoothstep(.0, .35, abs(r - 1.) - .12);
  float disc = 1. - smoothstep(.85, 1.15, r);
  vec3 cc = mix(uPrint, uInk, fill);
  float a = max(ring * .55, disc * fill) * uAlpha;
  o = vec4(cc * a, a);
}`;

// chapters.config: { parts: ['Part one', ...], barFrom: 'chapter.beat', barUntil: 'chapter.beat',
//   tracker: { items: ['CRITERION A', ...], from: 'chapter.beat', until: 'chapter.beat' } }
// A chapter lights tracker items listed in its `criteria` array and fills progress part `part` (1-based).
export function createHUD(ctx, chapters) {
  const { text, view, S } = ctx;
  const cfg = chapters.config || {};
  const T = (s, o) => text.block(s, o);
  const sectionBlocks = chapters.map((ch) => {
    if (!ch.section) return null;
    const label = (ch.num ? `${String(ch.num).padStart(2, '0')}  ` : '') + ch.section.toUpperCase();
    const b = T(label, { x: 72, y: 84, size: 14, font: 'monoM', ls: 2, style: 'blur', by: 'glyph', stagger: 0.02, out: 'blur' });
    const who = ch.speakerName || '';
    const spk = ZH ? `讲者 ${ch.speaker}${who ? ' · ' + who : ''}` : `SPEAKER ${ch.speaker}${who ? ' · ' + who.toUpperCase() : ''}`;
    const sp = ch.speaker ? T(spk, { x: 72, y: 106, size: 12, font: 'mono', ls: 2, style: 'blur', by: 'glyph', stagger: 0.03, out: 'blur' }) : null;
    return { ch, b, sp };
  });
  const srcSpans = [];
  let curSrc = null;
  S.beats.forEach((b) => {
    const s = b.src || null;
    if (s && curSrc && curSrc.text === s) curSrc.end = b.i;
    else if (s) { curSrc = { text: s, start: b.i, end: b.i }; srcSpans.push(curSrc); }
    else curSrc = null;
  });
  srcSpans.forEach((sp) => { sp.block = T(sp.text, { x: 72, y: 1036, size: 13, font: 'mono', ls: 0.5, style: 'blur', by: 'glyph', stagger: 0.008, out: 'blur', maxWidth: 1560 }); });

  const TR = cfg.tracker || null;
  const items = TR ? TR.items : [];
  const crit = items.map((c, i) => T(c, { x: 1848, y: 70 + i * 22, size: 12, font: 'mono', ls: 1.8, align: 'right', style: 'blur', by: 'glyph', stagger: 0.01 }));
  const critDots = new THREE.Group();
  const dotMat = items.map(() => {
    const m = quadMesh(/* glsl */ `uniform vec3 uC; uniform float uA, uFill; void main(){ float r = length(vUv - .5) * 2.; float ring = 1. - smoothstep(.0, .15, abs(r - .75) - .1); float d = 1. - smoothstep(.7, .9, r); float a = max(ring, d * uFill) * uA; o = vec4(uC * a, a); }`,
      { uC: new THREE.Vector3(1, 1, 1), uA: 1, uFill: 0 }, { w: 9, h: 9, depthTest: false });
    critDots.add(m);
    return m;
  });
  text.scene.add(critDots);

  const omr = quadMesh(HUD_OMR_FRAG, { uNum: 1, uAlpha: 1, uInk: new THREE.Vector3(), uPrint: new THREE.Vector3(), uSize: new THREE.Vector2(24, 74) }, { w: 24, h: 74, depthTest: false });
  text.scene.add(omr);
  const omrNum = T('01', { x: 0, y: 0, size: 13, font: 'monoM', align: 'center', style: 'none' });
  let lastNum = '';

  const PARTS = (cfg.parts || []).slice(0, 8);
  const NP = PARTS.length, GAP = 10, BAR_Y = 40;
  const SEG = NP ? Math.min(168, Math.floor((1180 - GAP * (NP - 1)) / NP)) : 0;
  const barW = Math.max(1, NP * SEG + (NP - 1) * GAP);
  const red = mixHex('#e0412f', '#e0412f', 0);
  const bar = quadMesh(/* glsl */ `
    uniform float uA; uniform float uF[8]; uniform vec3 uInk, uRed; uniform vec2 uSize;
    void main(){
      float x = vUv.x * uSize.x;
      float seg = ${SEG}.0, gap = ${GAP}.0;
      int i = int(floor(x / (seg + gap)));
      float lx = x - float(i) * (seg + gap);
      if (lx > seg || i > ${Math.max(0, NP - 1)}) discard;
      float f = uF[i];
      vec3 c = mix(uInk, uRed, step(.75, f));
      float a = mix(.22, 1., clamp(f, 0., 1.)) * uA;
      o = vec4(c * a, a);
    }`, { uA: 0, uF: new Array(8).fill(0), uInk: new THREE.Vector3(), uRed: new THREE.Vector3(...red), uSize: new THREE.Vector2(barW, 3) }, { w: barW, h: 3, depthTest: false });
  bar.visible = NP > 0;
  text.scene.add(bar);
  const partLabels = PARTS.map((p, i) => T(`${i + 1}  ${p.toUpperCase()}`, { x: 960 - barW / 2 + i * (SEG + GAP), y: BAR_Y - 11, size: 11, font: 'mono', ls: 1.4, style: 'blur', by: 'glyph', stagger: 0.01 }));
  const chSpan = (ch) => span(S, ch.id + '.' + ch.beats[0].id, ch.id + '.' + ch.beats[ch.beats.length - 1].id, 0, 1.2, 0, 0.6);

  return {
    update(S) {
      const L = S.look;
      const ink = inkFor(L);
      const light = [0.95, 0.94, 0.91], dark = [0.09, 0.094, 0.11];
      const col = [lerp(light[0], dark[0], ink), lerp(light[1], dark[1], ink), lerp(light[2], dark[2], ink)];
      const printCol = mixHex('#c9cfd8', '#df5a48', ink);
      sectionBlocks.forEach((s) => {
        if (!s) return;
        const chb = s.ch.beats;
        const a = s.ch.id + '.' + (s.ch.sectionFrom || chb[0].id), b = s.ch.id + '.' + chb[chb.length - 1].id;
        const v = span(S, a, b, 0.2, 1.4, 0, 0.6);
        s.b.vis(v.e, v.x).setColor(col); s.b.alpha = 0.78;
        if (s.sp) { s.sp.vis(v.e, v.x).setColor(col); s.sp.alpha = 0.45; }
      });
      srcSpans.forEach((sp) => {
        const v = span(S, sp.start, sp.end, 0.4, 1.8, 0, 0.6);
        sp.block.vis(v.e, v.x).setColor(col);
        sp.block.alpha = 0.55;
        sp.block.offset[1] = view.y1 - 1080;
        sp.block.offset[0] = view.x0;
      });
      if (NP) {
        const barV = S.k(cfg.barFrom ?? 1, 1.5, 3.5) * (cfg.barUntil ? 1 - S.k(cfg.barUntil, 0, 1.5) : 1);
        const fills = new Array(8).fill(0);
        let curPart = 0;
        for (const ch of chapters) {
          if (!ch.part) continue;
          const v = chSpan(ch);
          if (v.v > 0.5) curPart = ch.part;
          fills[ch.part - 1] = Math.max(fills[ch.part - 1], v.v);
        }
        for (let i = 0; i < NP; i++) if (i + 1 < curPart) fills[i] = Math.max(fills[i], 0.55);
        bar.position.set(960, view.y0 + BAR_Y, 0);
        const bu = bar.material.uniforms;
        bu.uA.value = barV; bu.uF.value = fills; bu.uInk.value.set(...col);
        partLabels.forEach((b, i) => {
          b.vis(barV, 0).setColor(fills[i] > 0.75 ? red : col);
          b.alpha = lerp(0.35, 1, clamp(fills[i])) * 0.9;
          b.offset[1] = view.y0;
        });
      }
      if (TR) {
        const cv = S.k(TR.from ?? 1, 2.5, 4.5) * (TR.until ? 1 - S.k(TR.until, 0, 1.5) : 1);
        crit.forEach((b, i) => {
          let act = 0;
          for (const ch of chapters) if (ch.criteria && ch.criteria.includes(i)) act = Math.max(act, chSpan(ch).v);
          b.vis(cv, 0).setColor(col);
          b.alpha = lerp(0.3, 0.92, act);
          b.offset[0] = view.x1 - 1920;
          b.offset[1] = view.y0;
          const m = dotMat[i];
          m.position.set(view.x1 - 58, view.y0 + 70 + i * 22 - 4.5, 0);
          m.material.uniforms.uC.value.set(...(act > 0.5 ? red : col));
          m.material.uniforms.uA.value = cv * lerp(0.35, 1, act);
          m.material.uniforms.uFill.value = act;
        });
      }
      let num = 0;
      for (let i = 1; i < S.beats.length; i++) num += S.k(i, 0, 0.9);
      num += 1;
      omr.position.set(view.x1 - 70, view.y1 - 74, 0);
      const u = omr.material.uniforms;
      u.uNum.value = num; u.uInk.value.set(...col); u.uPrint.value.set(...printCol);
      u.uAlpha.value = 0.85;
      const label = String(Math.round(num)).padStart(2, '0');
      if (label !== lastNum) { omrNum.set(label); lastNum = label; }
      omrNum.offset[0] = view.x1 - 70; omrNum.offset[1] = view.y1 - 120;
      omrNum.setColor(col); omrNum.alpha = 0.7; omrNum.show(1);
    },
  };
}
