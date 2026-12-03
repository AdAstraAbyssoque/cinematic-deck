import * as THREE from 'three';
import { GLSL_COMMON } from './gfx.js';
import { hash, rng } from './util.js';

export const SW = 256, SH = 128, SN = SW * SH;

const VERT = GLSL_COMMON + /* glsl */ `
in vec3 position; in float aIdx;
uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
uniform sampler2D uA0, uA1, uB0, uB1, uC0, uC1;
uniform float uM1, uM2, uStag, uSwirl, uTime, uScale, uSizeMul, uDrift, uMinPx, uFlow;
out vec4 vCol; out float vGlow; out float vPx;
vec3 unpack(float v){ float r = floor(v / 65536.); float g = floor((v - r * 65536.) / 256.); float b = v - r * 65536. - g * 256.; return vec3(r, g, b) / 255.; }
float stg(float m, float ord){ float x = clamp(m * (1. + uStag) - ord * uStag, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
void main(){
  int i = int(aIdx + .5);
  ivec2 tc = ivec2(i % ${SW}, i / ${SW});
  vec4 a0 = texelFetch(uA0, tc, 0), a1 = texelFetch(uA1, tc, 0);
  vec4 b0 = texelFetch(uB0, tc, 0), b1 = texelFetch(uB1, tc, 0);
  vec4 c0 = texelFetch(uC0, tc, 0), c1 = texelFetch(uC1, tc, 0);
  float m1 = stg(uM1, b1.z), m2 = stg(uM2, c1.z);
  vec3 p = mix(mix(a0.xyz, b0.xyz, m1), c0.xyz, m2);
  float size = mix(mix(a0.w, b0.w, m1), c0.w, m2);
  vec3 col = mix(mix(unpack(a1.x), unpack(b1.x), m1), unpack(c1.x), m2);
  float alpha = mix(mix(a1.y, b1.y, m1), c1.y, m2);
  float glow = mix(mix(a1.w, b1.w, m1), c1.w, m2);
  float seed = h11(aIdx * .6180339 + .17);
  float tr = sin(3.14159 * m1) * (1. - m2) + sin(3.14159 * m2);
  vec3 sw = vec3(sin(p.y * 1.7 + seed * 6.28 + uTime * .4), cos(p.x * 1.3 - seed * 4.1 + uTime * .3), sin((p.x + p.y) * .9 + seed * 9.)) ;
  p += sw * tr * uSwirl * (.35 + seed * .65);
  p += (vec3(vnoise(vec2(seed * 91., uTime * .23)), vnoise(vec2(seed * 37. + 5., uTime * .19)), vnoise(vec2(seed * 13. + 9., uTime * .17))) - .5) * uDrift;
  p.x += uFlow * (fract(seed * 7.3 + uTime * .03 * (.5 + seed)) - .5) * 0.;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float px = size * uSizeMul * uScale / max(.05, -mv.z);
  vPx = max(px, uMinPx);
  gl_PointSize = vPx + 2.;
  vCol = vec4(col, alpha * clamp(px / uMinPx, 0.15, 1.));
  vGlow = glow;
  if (alpha < .002) gl_Position = vec4(2., 2., 2., 1.);
}`;

const FRAG = GLSL_COMMON + /* glsl */ `
uniform float uGlow, uRing, uAlphaMul, uBoost, uAspect, uHalo;
in vec4 vCol; in float vGlow; in float vPx;
out vec4 o;
void main(){
  vec2 d = (gl_PointCoord * 2. - 1.) * (vPx + 2.) / vPx;
  d.y *= uAspect;
  float r = length(d);
  float aa = 2.2 / vPx;
  float disc = 1. - smoothstep(1. - aa, 1. + aa, r);
  float ring = 1. - smoothstep(0., aa * 1.2, abs(r - .84) - max(.07, aa * .6));
  float shape = mix(disc, ring + disc * .06, uRing);
  float halo = exp(-r * r * 3.) * vGlow * uHalo;
  float a = clamp(shape + halo * (1. - shape), 0., 1.) * vCol.a * uAlphaMul;
  if (a < .003) discard;
  vec3 c = toLin(vCol.rgb) * (1. + vGlow * uBoost);
  o = vec4(c * a, a * (1. - uGlow));
}`;

export class Layout {
  constructor() {
    this.d0 = new Float32Array(SN * 4);
    this.d1 = new Float32Array(SN * 4);
    this.tex0 = null; this.tex1 = null;
    this.meta = {};
  }
  copy(L) { this.d0.set(L.d0); this.d1.set(L.d1); return this; }
  set(i, x, y, z, size, col, alpha = 1, order = null, glow = 0) {
    const o = i * 4;
    this.d0[o] = x; this.d0[o + 1] = y; this.d0[o + 2] = z; this.d0[o + 3] = size;
    this.d1[o] = col; this.d1[o + 1] = alpha; this.d1[o + 2] = order ?? hash(i * 7 + 3); this.d1[o + 3] = glow;
    return this;
  }
  pos(i) { const o = i * 4; return [this.d0[o], this.d0[o + 1], this.d0[o + 2]]; }
  alpha(i, a) { this.d1[i * 4 + 1] = a; return this; }
  order(i, v) { this.d1[i * 4 + 2] = v; return this; }
  glow(i, v) { this.d1[i * 4 + 3] = v; return this; }
  color(i, c) { this.d1[i * 4] = c; return this; }
  size(i, s) { this.d0[i * 4 + 3] = s; return this; }
  fadeAll(alpha = 0) { for (let i = 0; i < SN; i++) this.d1[i * 4 + 1] = alpha; return this; }
  finalize() {
    const mk = (d) => {
      const t = new THREE.DataTexture(d, SW, SH, THREE.RGBAFormat, THREE.FloatType);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    };
    this.tex0 = mk(this.d0); this.tex1 = mk(this.d1);
    return this;
  }
}

export const pack = (h) => {
  if (typeof h === 'number') return h;
  const n = parseInt(h.replace('#', ''), 16);
  return n;
};

export function createSwarm(gfx) {
  const geo = new THREE.BufferGeometry();
  const idx = new Float32Array(SN);
  for (let i = 0; i < SN; i++) idx[i] = i;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3), 3));
  geo.setAttribute('aIdx', new THREE.BufferAttribute(idx, 1));
  const uniforms = {
    uA0: { value: null }, uA1: { value: null }, uB0: { value: null }, uB1: { value: null }, uC0: { value: null }, uC1: { value: null },
    uM1: { value: 1 }, uM2: { value: 1 }, uStag: { value: 0.5 }, uSwirl: { value: 0.5 }, uTime: { value: 0 },
    uScale: { value: 500 }, uSizeMul: { value: 1 }, uDrift: { value: 0.02 }, uMinPx: { value: 1.2 }, uFlow: { value: 0 },
    uGlow: { value: 0 }, uRing: { value: 0 }, uAlphaMul: { value: 1 }, uBoost: { value: 0 }, uAspect: { value: 1 }, uHalo: { value: 0 },
  };
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms,
    transparent: true, depthTest: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;

  const r = rng(1234);
  const dust = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) {
    dust[i * 3] = (r() * 2 - 1) * 15;
    dust[i * 3 + 1] = (r() * 2 - 1) * 8.5;
    dust[i * 3 + 2] = -r() * 14 + 2;
  }

  function dustLayout(alpha = 0.25, col = '#ffffff', size = 0.03) {
    const L = new Layout();
    const c = pack(col);
    for (let i = 0; i < SN; i++) {
      const a = hash(i * 13 + 1);
      L.set(i, dust[i * 3], dust[i * 3 + 1], dust[i * 3 + 2], size * (0.5 + a), c, alpha * (0.3 + 0.7 * hash(i * 5 + 2)), hash(i * 3 + 11));
    }
    return L;
  }

  function setLayouts(A, B, C, m1, m2) {
    uniforms.uA0.value = A.tex0; uniforms.uA1.value = A.tex1;
    uniforms.uB0.value = B.tex0; uniforms.uB1.value = B.tex1;
    uniforms.uC0.value = C.tex0; uniforms.uC1.value = C.tex1;
    uniforms.uM1.value = m1; uniforms.uM2.value = m2;
  }

  return { points, uniforms, Layout, dustLayout, dust, setLayouts };
}
