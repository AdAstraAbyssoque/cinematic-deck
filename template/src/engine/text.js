import * as THREE from 'three';
import { clamp, ease, hex } from './util.js';
import { ZH, lookup, hasCJK } from '../i18n/index.js';

export const FONTS = {
  serif: (s) => `400 ${s}px "Instrument Serif", "ZH Serif"`,
  serifI: (s) => `italic 400 ${s}px "Instrument Serif", "ZH Kai"`,
  sansL: (s) => `300 ${s}px "Geist", "ZH Sans"`,
  sans: (s) => `400 ${s}px "Geist", "ZH Sans"`,
  sansM: (s) => `500 ${s}px "Geist", "ZH Sans"`,
  sansSB: (s) => `600 ${s}px "Geist", "ZH Sans"`,
  mono: (s) => `400 ${s}px "Geist Mono", "ZH Label"`,
  monoM: (s) => `500 ${s}px "Geist Mono", "ZH Label"`,
};

const FONTS_ZH = {
  serif: (s) => `400 ${s}px "ZH Serif", "Instrument Serif"`,
  serifI: (s) => `italic 400 ${s}px "ZH Kai", "Instrument Serif"`,
  sansL: (s) => `300 ${s}px "ZH Sans", "Geist"`,
  sans: (s) => `400 ${s}px "ZH Sans", "Geist"`,
  sansM: (s) => `500 ${s}px "ZH Sans", "Geist"`,
  sansSB: (s) => `600 ${s}px "ZH Sans", "Geist"`,
  mono: (s) => `400 ${s}px "ZH Label", "Geist Mono"`,
  monoM: (s) => `500 ${s}px "ZH Label", "Geist Mono"`,
};

export const TEXT_LOG = [];
export const noteText = (t, font) => TEXT_LOG.push({ t, font });

const NO_START = new Set([...'，。、；：？！）》」』〉】”’…—%‰,.;:?!)]}·']);
const NO_END = new Set([...'（《「『〈【“‘([{']);

function tokenize(para) {
  const toks = [];
  let i = 0, sp = false;
  while (i < para.length) {
    const c = para[i];
    if (c === ' ') { sp = true; i++; continue; }
    let t;
    if (hasCJK(c)) { t = c; i++; }
    else { let j = i + 1; while (j < para.length && para[j] !== ' ' && !hasCJK(para[j])) j++; t = para.slice(i, j); i = j; }
    const prev = toks[toks.length - 1];
    if (prev && !sp && (NO_START.has(t[0]) || NO_END.has(prev.t[prev.t.length - 1]))) prev.t += t;
    else toks.push({ t, sp });
    sp = false;
  }
  return toks;
}

function zhStyle(o) {
  if (o.font === 'serif' || o.font === 'serifI') { o.size = Math.round(o.size * 0.88); o.lh = Math.max(o.lh * 1.12, 1.22); }
  else if (o.font.startsWith('sans')) { o.size = Math.round(o.size * 9.6) / 10; o.lh = Math.max(o.lh, 1.62); }
  else if (o.font.startsWith('mono')) o.size = Math.round(o.size * 11.4) / 10;
}

const VERT = /* glsl */ `
precision highp float;
in vec3 position;
in vec4 aRect; in vec4 aUV; in vec2 aClip; in vec4 aAnim; in float aScale;
uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix;
uniform vec2 uOffset; uniform float uBlockScale; uniform vec2 uPivot; uniform float uExtraBlur;
out vec2 vUv; out vec2 vUvPerStage; out float vA; out float vBlur; out float vY; out vec2 vClip;
void main(){
  vec2 corner = position.xy + .5;
  float bl = aAnim.w + uExtraBlur;
  vec2 r0 = aRect.xy - bl * 1.5, r1 = aRect.zw + bl * 1.5;
  vec2 uvPer = (aUV.zw - aUV.xy) / (aRect.zw - aRect.xy);
  vec2 u0 = aUV.xy - bl * 1.5 * uvPer, u1 = aUV.zw + bl * 1.5 * uvPer;
  vec2 c = mix(r0, r1, corner);
  vec2 ctr = (aRect.xy + aRect.zw) * .5;
  c = ctr + (c - ctr) * aScale;
  vec2 p = c + aAnim.xy;
  p = uPivot + (p - uPivot) * uBlockScale + uOffset;
  vY = p.y;
  vClip = aClip * uBlockScale + uPivot.y * (1. - uBlockScale) + uOffset.y;
  vUv = mix(u0, u1, corner);
  vUvPerStage = uvPer;
  vA = aAnim.z; vBlur = bl;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.);
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tAtlas; uniform vec3 uColor; uniform float uAlpha; uniform float uClipOn;
in vec2 vUv; in vec2 vUvPerStage; in float vA; in float vBlur; in float vY; in vec2 vClip;
out vec4 o;
void main(){
  if (uClipOn > .5 && (vY < vClip.x || vY > vClip.y)) discard;
  float a;
  if (vBlur < .05) a = texture(tAtlas, vUv).a;
  else {
    vec2 r = vUvPerStage * vBlur;
    a = texture(tAtlas, vUv).a * .2;
    a += (texture(tAtlas, vUv + r * vec2(.7, .1)).a + texture(tAtlas, vUv - r * vec2(.7, .1)).a
        + texture(tAtlas, vUv + r * vec2(-.1, .7)).a + texture(tAtlas, vUv - r * vec2(-.1, .7)).a) * .11;
    a += (texture(tAtlas, vUv + r * vec2(1.3, .9)).a + texture(tAtlas, vUv - r * vec2(1.3, .9)).a
        + texture(tAtlas, vUv + r * vec2(-.9, 1.3)).a + texture(tAtlas, vUv - r * vec2(-.9, 1.3)).a) * .045;
    a += (texture(tAtlas, vUv + r * vec2(2., 0.)).a + texture(tAtlas, vUv - r * vec2(2., 0.)).a
        + texture(tAtlas, vUv + r * vec2(0., 2.)).a + texture(tAtlas, vUv - r * vec2(0., 2.)).a) * .025;
  }
  a *= vA * uAlpha;
  if (a < .002) discard;
  o = vec4(uColor * a, a);
}`;

const measureCanvas = document.createElement('canvas');
const mctx = measureCanvas.getContext('2d');

export function createTextSystem(gfx) {
  const { view } = gfx;
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1920, 0, 1080, -10, 10);
  const blocks = new Set();
  const quad = new THREE.PlaneGeometry(1, 1);

  function syncCam() {
    cam.left = view.x0; cam.right = view.x1; cam.top = view.y0; cam.bottom = view.y1;
    cam.updateProjectionMatrix();
    for (const b of blocks) b.dirtyRaster = true;
  }
  gfx.onResize(syncCam);

  class Block {
    constructor(text, o = {}) {
      this.o = {
        x: 0, y: 0, size: 40, font: 'sans', color: '#ffffff', align: 'left', valign: 'baseline',
        maxWidth: 0, lh: 1.12, ls: 0, by: 'word', style: 'rise', stagger: 0.12, out: 'up', ...o,
      };
      const z = lookup(String(text));
      if (z) text = z.t;
      if (ZH && hasCJK(String(text))) zhStyle(this.o);
      if (z && z.o) Object.assign(this.o, z.o);
      this.text = null;
      this.p = 1; this.q = 0; this.alpha = 1; this.offset = [0, 0]; this.scale = 1;
      this.custom = null;
      this.mesh = null;
      this.dirtyRaster = true;
      this.dirtyAnim = true;
      this.color = hex(this.o.color);
      blocks.add(this);
      this.set(text);
    }
    get size() { return this.o.size; }
    set(text) {
      text = String(text);
      const z = lookup(text);
      if (z) text = z.t;
      if (text === this.text) return this;
      this.text = text;
      this.cjk = ZH && hasCJK(text);
      if (TEXT_LOG.length < 20000) TEXT_LOG.push({ t: text, font: this.o.font, size: this.o.size, x: this.o.x, y: this.o.y });
      this.layout();
      this.dirtyRaster = true;
      this.dirtyAnim = true;
      return this;
    }
    setColor(h) { this.color = typeof h === 'string' ? hex(h) : h; return this; }
    move(x, y) { this.o.x = x; this.o.y = y; this.layout(); this.dirtyRaster = true; this.dirtyAnim = true; return this; }
    font(size) { return (this.cjk ? FONTS_ZH : FONTS)[this.o.font](size); }
    layout() {
      const o = this.o;
      mctx.font = this.font(o.size);
      if ('letterSpacing' in mctx) mctx.letterSpacing = o.ls + 'px';
      const mm = mctx.measureText(hasCJK(this.text) ? 'Hgjy|国' : 'Hgjy|');
      this.asc = mm.actualBoundingBoxAscent;
      this.desc = mm.actualBoundingBoxDescent;
      const capM = mctx.measureText('H');
      this.cap = capM.actualBoundingBoxAscent;
      const lines = [];
      for (const para of this.text.split('\n')) {
        if (!o.maxWidth) { lines.push(para); continue; }
        let cur = '';
        for (const tk of tokenize(para)) {
          const t = cur ? cur + (tk.sp ? ' ' : '') + tk.t : tk.t;
          if (cur && mctx.measureText(t).width > o.maxWidth) { lines.push(cur); cur = tk.t; } else cur = t;
        }
        lines.push(cur);
      }
      const glyphs = [];
      const lineInfo = [];
      let wordIdx = 0;
      const lhPx = o.size * o.lh;
      let maxW = 0;
      lines.forEach((line, li) => {
        const lw = mctx.measureText(line).width;
        maxW = Math.max(maxW, lw);
        let x0 = o.x;
        if (o.align === 'center') x0 = o.x - lw / 2;
        else if (o.align === 'right') x0 = o.x - lw;
        let base = o.y + li * lhPx;
        if (o.valign === 'top') base += this.cap;
        else if (o.valign === 'middle') base += this.cap / 2 - ((lines.length - 1) * lhPx) / 2;
        lineInfo.push({ x0, base, w: lw });
        let inWord = false, han = 0;
        for (let j = 0; j < line.length; j++) {
          const ch = line[j];
          if (ch === ' ') { if (inWord) wordIdx++; inWord = false; han = 0; continue; }
          const cjk = hasCJK(ch), punct = NO_START.has(ch);
          if (cjk && !punct) {
            if (inWord && han === 0) wordIdx++;
            else if (han >= 2) { wordIdx++; han = 0; }
            han++;
          } else if (!cjk && han > 0 && !punct) { wordIdx++; han = 0; }
          inWord = true;
          const gx = mctx.measureText(line.slice(0, j)).width;
          const adv = mctx.measureText(ch).width;
          glyphs.push({ ch, x: x0 + gx, adv, base, line: li, word: wordIdx });
        }
        if (inWord) wordIdx++;
      });
      glyphs.forEach((g, i) => (g.i = i));
      this.glyphs = glyphs;
      this.lines = lineInfo;
      this.nWords = wordIdx;
      this.width = maxW;
      this.height = lines.length * lhPx;
    }
    raster() {
      const o = this.o;
      const d = Math.min(4, Math.max(0.5, view.scale));
      const pad = Math.ceil(o.size * 0.12 + 16);
      const ch = new Map();
      for (const g of this.glyphs) if (!ch.has(g.ch)) ch.set(g.ch, null);
      mctx.font = this.font(o.size);
      const cellH = Math.ceil((this.asc + this.desc + 2 * pad) * d);
      const maxW = 4096;
      let x = 0, y = 0;
      const cells = [];
      for (const c of ch.keys()) {
        const m = mctx.measureText(c);
        const left = Math.max(0, m.actualBoundingBoxLeft);
        const right = Math.max(m.width, m.actualBoundingBoxRight);
        const w = Math.ceil((left + right + 2 * pad) * d);
        if (x + w > maxW) { x = 0; y += cellH; }
        const cell = { c, x, y, w, h: cellH, left, right };
        ch.set(c, cell);
        cells.push(cell);
        x += w;
      }
      const cw = Math.min(maxW, Math.max(4, cells.reduce((m, c) => Math.max(m, c.x + c.w), 0)));
      const chh = Math.max(4, y + cellH);
      const cv = this.canvas || document.createElement('canvas');
      this.canvas = cv;
      cv.width = cw; cv.height = chh;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cw, chh);
      ctx.font = this.font(o.size * d);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'alphabetic';
      for (const cell of cells) ctx.fillText(cell.c, cell.x + (pad + cell.left) * d, cell.y + (pad + this.asc) * d);
      if (!this.tex) {
        this.tex = new THREE.CanvasTexture(cv);
        this.tex.generateMipmaps = false;
        this.tex.minFilter = THREE.LinearFilter;
        this.tex.magFilter = THREE.LinearFilter;
        this.tex.premultiplyAlpha = false;
        this.tex.flipY = false;
      } else {
        this.tex.image = cv;
        this.tex.dispose();
      }
      this.tex.needsUpdate = true;
      const n = this.glyphs.length;
      const rect = new Float32Array(n * 4), uv = new Float32Array(n * 4), clip = new Float32Array(n * 2);
      this.glyphs.forEach((g, i) => {
        const cell = ch.get(g.ch);
        const x0 = g.x - cell.left - pad, x1 = x0 + cell.w / d;
        const y0 = g.base - this.asc - pad, y1 = y0 + cell.h / d;
        rect.set([x0, y0, x1, y1], i * 4);
        uv.set([cell.x / cw, cell.y / chh, (cell.x + cell.w) / cw, (cell.y + cell.h) / chh], i * 4);
        clip.set([g.base - this.asc * 1.18, g.base + this.desc * 1.35 + 2], i * 2);
      });
      this.buildMesh(n, rect, uv, clip);
      this.dirtyRaster = false;
      this.dirtyAnim = true;
    }
    buildMesh(n, rect, uv, clip) {
      if (this.mesh) { scene.remove(this.mesh); this.mesh.geometry.dispose(); }
      if (this.smesh) { scene.remove(this.smesh); this.smesh = null; }
      const geo = new THREE.InstancedBufferGeometry();
      geo.index = quad.index;
      geo.setAttribute('position', quad.attributes.position);
      geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4));
      geo.setAttribute('aUV', new THREE.InstancedBufferAttribute(uv, 4));
      geo.setAttribute('aClip', new THREE.InstancedBufferAttribute(clip, 2));
      const anim = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
      anim.setUsage(THREE.DynamicDrawUsage);
      const sc = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1);
      sc.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAnim', anim);
      geo.setAttribute('aScale', sc);
      geo.instanceCount = n;
      const mkMat = () => new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG,
        uniforms: {
          tAtlas: { value: null }, uColor: { value: new THREE.Vector3() }, uAlpha: { value: 1 },
          uClipOn: { value: 0 }, uOffset: { value: new THREE.Vector2() }, uBlockScale: { value: 1 }, uPivot: { value: new THREE.Vector2() },
          uExtraBlur: { value: 0 },
        },
        transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      });
      if (!this.mat) this.mat = mkMat();
      this.mat.uniforms.tAtlas.value = this.tex;
      this.mesh = new THREE.Mesh(geo, this.mat);
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = (this.o.order || 0) + 1;
      if (this.o.shadow) {
        if (!this.smat) { this.smat = mkMat(); this.smat.uniforms.uExtraBlur.value = this.o.shadowBlur ?? Math.max(4, this.o.size * 0.22); }
        this.smat.uniforms.tAtlas.value = this.tex;
        if (this.smesh) scene.remove(this.smesh);
        this.smesh = new THREE.Mesh(geo, this.smat);
        this.smesh.frustumCulled = false;
        this.smesh.renderOrder = this.o.order || 0;
        scene.add(this.smesh);
      }
      scene.add(this.mesh);
    }
    show(p, style, by, stagger) {
      if (style) this.o.style = style;
      if (by) this.o.by = by;
      if (stagger !== undefined) this.o.stagger = stagger;
      if (p !== this.p) { this.p = p; this.dirtyAnim = true; }
      return this;
    }
    hide(q, out) {
      if (out) this.o.out = out;
      if (q !== this.q) { this.q = q; this.dirtyAnim = true; }
      return this;
    }
    vis(p, q = 0) { return this.show(p).hide(q); }
    unitOf(g) { const by = this.o.by; return by === 'glyph' ? g.i : by === 'line' ? g.line : g.word; }
    unitCount() { const by = this.o.by; return by === 'glyph' ? this.glyphs.length : by === 'line' ? this.lines.length : this.nWords; }
    updateAnim() {
      if (!this.mesh) return;
      const o = this.o;
      const n = this.glyphs.length;
      const anim = this.mesh.geometry.attributes.aAnim, sc = this.mesh.geometry.attributes.aScale;
      const A = anim.array, S = sc.array;
      const units = Math.max(1, this.unitCount());
      const st = o.stagger;
      const span = 1 + st * (units - 1);
      const size = o.size;
      const p = this.p, q = this.q;
      let clipOn = 0;
      for (let i = 0; i < n; i++) {
        const g = this.glyphs[i];
        const u = this.unitOf(g);
        let lp = clamp(p * span - st * u);
        let dx = 0, dy = 0, a = 1, bl = 0, s = 1;
        switch (o.style) {
          case 'rise': { const e = ease.out4(lp); dy = (1 - e) * size * 1.08; a = lp > 0 ? 1 : 0; clipOn = 1; break; }
          case 'blur': { const e = ease.io3(lp); a = e; bl = (1 - e) * size * 0.16; dy = (1 - e) * size * 0.1; break; }
          case 'fade': a = ease.io2(lp); break;
          case 'drop': { const e = ease.out3(lp); dy = -(1 - e) * size * 0.5; a = ease.io2(lp); break; }
          case 'type': { const k = p * n; a = i < Math.floor(k + 1e-6) ? 1 : 0; break; }
          case 'pop': { const e = ease.outBack(lp); s = 0.4 + 0.6 * e; a = ease.io2(lp * 2); break; }
          default: a = p;
        }
        if (q > 0) {
          const qu = clamp(q * (1 + 0.5 * st * (units - 1)) - 0.5 * st * u);
          const e = ease.io3(qu);
          if (o.out === 'up') { dy -= e * size * 0.55; a *= 1 - e; bl += e * size * 0.08; }
          else if (o.out === 'down') { dy += e * size * 0.55; a *= 1 - e; }
          else if (o.out === 'blur') { a *= 1 - e; bl += e * size * 0.18; }
          else a *= 1 - ease.io2(q);
        }
        if (o.lineAlpha) a *= o.lineAlpha[g.line] ?? 1;
        if (this.custom) {
          const r = this.custom(g, i, { dx, dy, a, bl, s, p, q });
          if (r) ({ dx = dx, dy = dy, a = a, bl = bl, s = s } = r);
        }
        A[i * 4] = dx; A[i * 4 + 1] = dy; A[i * 4 + 2] = a; A[i * 4 + 3] = bl;
        S[i] = s;
      }
      anim.needsUpdate = true; sc.needsUpdate = true;
      this.mat.uniforms.uClipOn.value = clipOn && q < 0.001 ? 1 : 0;
      this.dirtyAnim = false;
    }
    sync() {
      if (this.dirtyRaster) this.raster();
      if (this.dirtyAnim || this.custom) this.updateAnim();
      const u = this.mat.uniforms;
      u.uColor.value.set(this.color[0], this.color[1], this.color[2]);
      u.uAlpha.value = this.alpha;
      u.uOffset.value.set(this.offset[0], this.offset[1]);
      u.uBlockScale.value = this.scale;
      u.uPivot.value.set(this.o.x, this.o.y);
      const visible = this.alpha > 0.001 && (this.p > 0.0001 || this.o.style === 'none') && this.q < 0.9999;
      this.mesh.visible = visible;
      if (this.smesh) {
        const s = this.smat.uniforms;
        const sc = hex(this.o.shadow);
        s.uColor.value.set(sc[0], sc[1], sc[2]);
        s.uAlpha.value = this.alpha * (this.o.shadowA ?? 0.85);
        s.uOffset.value.copy(u.uOffset.value); s.uBlockScale.value = this.scale; s.uPivot.value.copy(u.uPivot.value);
        s.uClipOn.value = u.uClipOn.value;
        this.smesh.visible = visible;
      }
    }
    dispose() { blocks.delete(this); if (this.mesh) { scene.remove(this.mesh); this.mesh.geometry.dispose(); } }
  }

  function render(renderer, target) {
    for (const b of blocks) b.sync();
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
  }

  syncCam();
  return { Block, block: (t, o) => new Block(t, o), scene, cam, render, blocks };
}
