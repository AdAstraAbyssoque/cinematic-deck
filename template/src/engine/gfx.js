import * as THREE from 'three';
import { clamp } from './util.js';

export const GLSL_COMMON = /* glsl */ `
precision highp float;
#define TAU 6.28318530718
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
`;

const FS_VERT = /* glsl */ `
in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;

export function createGfx(canvas, { headless = false } = {}) {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, stencil: false, depth: true,
    powerPreference: 'high-performance', preserveDrawingBuffer: headless,
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  renderer.debug.checkShaderErrors = true;
  const gl = renderer.getContext();

  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new THREE.PlaneGeometry(2, 2);
  const fsScene = new THREE.Scene();
  const fsMesh = new THREE.Mesh(fsGeo);
  fsMesh.frustumCulled = false;
  fsScene.add(fsMesh);

  function pass(frag, uniforms = {}, opts = {}) {
    const u = {};
    for (const k in uniforms) u[k] = { value: uniforms[k] };
    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FS_VERT,
      fragmentShader: GLSL_COMMON + 'in vec2 vUv; out vec4 o;\n' + frag,
      uniforms: u, depthTest: false, depthWrite: false,
      blending: opts.blending ?? THREE.NoBlending,
      transparent: !!opts.blending,
    });
    if (opts.blending === THREE.CustomBlending) {
      mat.blendSrc = opts.blendSrc; mat.blendDst = opts.blendDst;
      mat.blendSrcAlpha = opts.blendSrcAlpha ?? opts.blendSrc; mat.blendDstAlpha = opts.blendDstAlpha ?? opts.blendDst;
    }
    return {
      u, mat,
      render(target, clear = false) {
        fsMesh.material = mat;
        renderer.setRenderTarget(target);
        if (clear) renderer.clear(true, false, false);
        renderer.render(fsScene, fsCam);
      },
    };
  }

  const rtOpts = (o = {}) => ({
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o,
  });
  const hdr = new THREE.WebGLRenderTarget(4, 4, rtOpts({ depthBuffer: true, samples: headless ? 0 : 4 }));
  const ldr = new THREE.WebGLRenderTarget(4, 4, rtOpts({ type: THREE.UnsignedByteType, depthBuffer: true }));
  const freeze = new THREE.WebGLRenderTarget(4, 4, rtOpts({ type: THREE.UnsignedByteType }));
  const MIPS = 6;
  const down = [], up = [];
  for (let i = 0; i < MIPS; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, rtOpts())); up.push(new THREE.WebGLRenderTarget(4, 4, rtOpts())); }

  const pDown = pass(/* glsl */ `
    uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uPre, uThresh, uKnee;
    vec3 s(vec2 o){ return texture(tSrc, vUv + o * uTexel).rgb; }
    void main(){
      vec3 a = s(vec2(-2, 2)), b = s(vec2(0, 2)), c = s(vec2(2, 2));
      vec3 d = s(vec2(-2, 0)), e = s(vec2(0, 0)), f = s(vec2(2, 0));
      vec3 g = s(vec2(-2, -2)), h = s(vec2(0, -2)), i = s(vec2(2, -2));
      vec3 j = s(vec2(-1, 1)), k = s(vec2(1, 1)), l = s(vec2(-1, -1)), m = s(vec2(1, -1));
      vec3 col = e * .125 + (a + c + g + i) * .03125 + (b + d + f + h) * .0625 + (j + k + l + m) * .125;
      if (uPre > .5) {
        col = min(col, vec3(64.));
        float br = max(col.r, max(col.g, col.b));
        float rq = clamp(br - uThresh + uKnee, 0., 2. * uKnee); rq = rq * rq / (4. * uKnee + 1e-4);
        col *= max(rq, br - uThresh) / max(br, 1e-4);
        col /= 1. + luma(col) * .25;
      }
      o = vec4(col, 1.);
    }`, { tSrc: null, uTexel: new THREE.Vector2(), uPre: 0, uThresh: 1, uKnee: 0.5 });

  const pUp = pass(/* glsl */ `
    uniform sampler2D tLow, tHigh; uniform vec2 uTexel; uniform float uRadius;
    void main(){
      vec2 t = uTexel * uRadius;
      vec3 c = texture(tLow, vUv + vec2(-t.x, t.y)).rgb + texture(tLow, vUv + vec2(t.x, t.y)).rgb
             + texture(tLow, vUv + vec2(-t.x, -t.y)).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb;
      c += 2. * (texture(tLow, vUv + vec2(0, t.y)).rgb + texture(tLow, vUv - vec2(0, t.y)).rgb
             + texture(tLow, vUv + vec2(t.x, 0)).rgb + texture(tLow, vUv - vec2(t.x, 0)).rgb);
      c += 4. * texture(tLow, vUv).rgb;
      o = vec4(c / 16. + texture(tHigh, vUv).rgb, 1.);
    }`, { tLow: null, tHigh: null, uTexel: new THREE.Vector2(), uRadius: 1 });

  const pComp = pass(/* glsl */ `
    uniform sampler2D tHDR, tBloom; uniform vec2 uRes; uniform float uTime;
    uniform float uExposure, uBloom, uTone, uVig, uGrain, uSat, uCA, uHal, uContrast;
    uniform vec3 uLift, uGain, uTint;
    vec3 aces(vec3 x){ x *= .6; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main(){
      vec2 d = vUv - .5; float r2 = dot(d, d);
      vec2 off = d * uCA * r2 * .02;
      vec3 c = vec3(texture(tHDR, vUv + off).r, texture(tHDR, vUv).g, texture(tHDR, vUv - off).b);
      vec3 b = texture(tBloom, vUv).rgb;
      b *= vec3(1. + .35 * uHal, 1., 1. - .35 * uHal);
      c = (c + b * uBloom) * uExposure * uTint;
      vec3 tm = aces(c);
      c = mix(clamp(c, 0., 1.), tm, uTone);
      c = toSrgb(c);
      float l = luma(c);
      c = mix(vec3(l), c, uSat);
      c = (c - .5) * uContrast + .5;
      c = c * uGain + uLift * (1. - c);
      c *= mix(1., smoothstep(1.25, .25, length(d * vec2(uRes.x / uRes.y, 1.) * 1.05)), uVig);
      float g = h21(vUv * uRes + fract(uTime * 7.13) * 431.) - .5;
      float w = 4. * l * (1. - l);
      c += g * uGrain * w * 2.;
      o = vec4(clamp(c, 0., 1.), 1.);
    }`, {
    tHDR: null, tBloom: null, uRes: new THREE.Vector2(), uTime: 0,
    uExposure: 1, uBloom: 0.4, uTone: 1, uVig: 0.3, uGrain: 0.02, uSat: 1, uCA: 0, uHal: 0, uContrast: 1,
    uLift: new THREE.Vector3(), uGain: new THREE.Vector3(1, 1, 1), uTint: new THREE.Vector3(1, 1, 1),
  });

  const pFinal = pass(/* glsl */ `
    uniform sampler2D tSrc, tFreeze; uniform float uFreeze, uBlack; uniform vec2 uRes;
    void main(){
      vec3 c = texture(tSrc, vUv).rgb;
      if (uFreeze > 0.) c = mix(c, texture(tFreeze, vUv).rgb, uFreeze);
      c *= 1. - uBlack;
      if (min(c.r, min(c.g, c.b)) < .9985) {
        vec2 p = vUv * uRes;
        float n = h21(p) + h21(p + 13.7) - 1.;
        c += n / 255.;
      }
      o = vec4(c, 1.);
    }`, { tSrc: null, tFreeze: null, uFreeze: 0, uBlack: 0, uRes: new THREE.Vector2() });

  const pCopy = pass(`uniform sampler2D tSrc; void main(){ o = texture(tSrc, vUv); }`, { tSrc: null });

  const view = { W: 1, H: 1, dpr: 1, x0: 0, x1: 1920, y0: 0, y1: 1080, scale: 1, pxW: 1, pxH: 1 };
  const LADDER = [1, 0.84, 0.7, 0.58];
  const ad = { level: 0, avg: 16, slow: 0, fast: 0, lastChange: 0, fails: [0, 0, 0, 0] };
  const listeners = [];

  function resize(force = false) {
    const W = Math.max(1, window.innerWidth);
    const H = Math.max(1, window.innerHeight);
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    const cap = 2560 * 1600;
    if (W * H * dpr * dpr > cap) dpr = Math.sqrt(cap / (W * H));
    if (!force && W === view.W && H === view.H && dpr === view.dpr) return;
    Object.assign(view, { W, H, dpr });
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false);
    view.pxW = Math.round(W * dpr);
    view.pxH = Math.round(H * dpr);
    const asp = W / H;
    if (asp >= 16 / 9) {
      const w = 1080 * asp;
      Object.assign(view, { x0: 960 - w / 2, x1: 960 + w / 2, y0: 0, y1: 1080 });
    } else {
      const h = 1920 / asp;
      Object.assign(view, { x0: 0, x1: 1920, y0: 540 - h / 2, y1: 540 + h / 2 });
    }
    view.scale = view.pxH / (view.y1 - view.y0);
    sizeTargets();
    listeners.forEach((f) => f(view));
  }

  function sizeTargets() {
    const s = LADDER[ad.level];
    const w = Math.max(4, Math.round(view.pxW * s)), h = Math.max(4, Math.round(view.pxH * s));
    hdr.setSize(w, h);
    ldr.setSize(view.pxW, view.pxH);
    freeze.setSize(view.pxW, view.pxH);
    let mw = w, mh = h;
    for (let i = 0; i < MIPS; i++) {
      mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1);
      down[i].setSize(mw, mh); up[i].setSize(mw, mh);
    }
  }

  function adapt(frameMs, inTransit) {
    if (headless) return;
    ad.avg = ad.avg * 0.94 + frameMs * 0.06;
    const now = performance.now();
    if (ad.avg > 21) { ad.slow += frameMs; ad.fast = 0; } else { ad.fast += frameMs; ad.slow = Math.max(0, ad.slow - frameMs * 4); }
    if (ad.slow > 1200 && now - ad.lastChange > 1200 && ad.level < LADDER.length - 1) {
      ad.fails[ad.level]++; ad.level++; ad.slow = 0; ad.lastChange = now; ad.avg = 14; sizeTargets();
    } else if (!inTransit && ad.fast > 5000 && ad.level > 0 && ad.fails[ad.level - 1] < 3 && now - ad.lastChange > 5000) {
      ad.level--; ad.fast = 0; ad.lastChange = now; sizeTargets();
    }
  }

  function bloom(strength) {
    if (strength <= 0.001) return null;
    let src = hdr.texture, sw = hdr.width, sh = hdr.height;
    for (let i = 0; i < MIPS; i++) {
      pDown.u.tSrc.value = src;
      pDown.u.uTexel.value.set(1 / sw, 1 / sh);
      pDown.u.uPre.value = i === 0 ? 1 : 0;
      pDown.render(down[i]);
      src = down[i].texture; sw = down[i].width; sh = down[i].height;
    }
    let low = down[MIPS - 1];
    for (let i = MIPS - 2; i >= 0; i--) {
      pUp.u.tLow.value = low.texture;
      pUp.u.tHigh.value = down[i].texture;
      pUp.u.uTexel.value.set(1 / low.width, 1 / low.height);
      pUp.u.uRadius.value = 1;
      pUp.render(up[i]);
      low = up[i];
    }
    return up[0].texture;
  }

  const blackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blackTex.needsUpdate = true;

  function composite(post, time) {
    const bt = bloom(post.bloom);
    const u = pComp.u;
    u.tHDR.value = hdr.texture;
    u.tBloom.value = bt || blackTex;
    u.uRes.value.set(view.pxW, view.pxH);
    u.uTime.value = time;
    u.uExposure.value = post.exposure; u.uBloom.value = post.bloom; u.uTone.value = post.tone;
    u.uVig.value = post.vignette; u.uGrain.value = post.grain; u.uSat.value = post.sat;
    u.uCA.value = post.ca; u.uHal.value = post.hal; u.uContrast.value = post.contrast;
    u.uLift.value.set(post.lift[0], post.lift[1], post.lift[2]);
    u.uGain.value.set(post.gain[0], post.gain[1], post.gain[2]);
    u.uTint.value.set(post.tint[0], post.tint[1], post.tint[2]);
    pComp.render(ldr);
  }

  function present(freezeAmt = 0, black = 0) {
    pFinal.u.tSrc.value = ldr.texture;
    pFinal.u.tFreeze.value = freeze.texture;
    pFinal.u.uFreeze.value = freezeAmt;
    pFinal.u.uBlack.value = black;
    pFinal.u.uRes.value.set(view.pxW, view.pxH);
    pFinal.render(null);
  }

  function snapshotFreeze() {
    pCopy.u.tSrc.value = ldr.texture;
    pCopy.render(freeze);
  }

  return {
    THREE, renderer, gl, view, hdr, ldr, pass, resize, adapt, composite, present, snapshotFreeze,
    onResize: (f) => listeners.push(f),
    get renderScale() { return LADDER[ad.level]; },
  };
}

export function stageToWorld(sx, sy) {
  return [(sx - 960) / 100, (540 - sy) / 100];
}
export const STAGE_D = 5.4 / Math.tan((35 / 2) * Math.PI / 180);
