import * as THREE from 'three';
import { GLSL_COMMON, STAGE_D } from './gfx.js';
import { clamp, ease, hexLin, lerp } from './util.js';
import { Layout, SN } from './swarm.js';

export const LOOK0 = {
  bgTop: '#f2ede3', bgBot: '#e8e2d6', glowCol: '#ffffff', glowY: 0.45, glowAmt: 0, stars: 0, paper: 1, gobo: 0, haze: 0,
  bloom: 0.1, exposure: 1, tone: 0, vignette: 0.12, grain: 0.012, sat: 1, ca: 0, hal: 0, contrast: 1,
  lift: [0, 0, 0], gain: [1, 1, 1], tint: [1, 1, 1],
  pGlow: 0, pRing: 0, pSize: 1, pAlpha: 1, pDrift: 0.02, pSwirl: 0.5, pStag: 0.5, pBoost: 0, pMinPx: 1.1, pAspect: 1, pHalo: 0,
  camBreath: 0.2, scrimL: 0, scrimT: 0,
};
const COLOR_KEYS = ['bgTop', 'bgBot', 'glowCol'];
export const CAM0 = { pos: [0, 0, STAGE_D], tgt: [0, 0, 0], fov: 35, roll: 0 };

const BG_FRAG = GLSL_COMMON + /* glsl */ `
in vec2 vUv; out vec4 o;
uniform vec3 uTop, uBot, uGlowCol; uniform float uGlowY, uGlowAmt, uStars, uPaper, uGobo, uHaze, uTime, uAsp;
uniform vec3 uCamDir;
float star(vec2 uv, float scale, float th){
  vec2 g = uv * scale; vec2 id = floor(g); vec2 f = fract(g) - .5;
  float h = h21(id);
  if (h < th) return 0.;
  vec2 o2 = (h22(id) - .5) * .7;
  float d = length(f - o2);
  float tw = .6 + .4 * sin(uTime * (1. + h * 3.) + h * 40.);
  return smoothstep(.09, 0., d) * (h - th) / (1. - th) * tw;
}
void main(){
  vec2 uv = vUv;
  vec2 q = vec2((uv.x - .5) * uAsp, uv.y - .5);
  vec3 c = mix(uBot, uTop, smoothstep(0., 1., uv.y));
  c += uGlowCol * exp(-pow((uv.y - uGlowY) * 3.2, 2.)) * uGlowAmt * (.75 + .25 * exp(-q.x * q.x * 2.));
  if (uStars > 0.) {
    vec2 sp = q + uCamDir.xy * .35;
    float s = star(sp, 140., .965) + star(sp + 3.1, 260., .975) * .7 + star(sp + 7.7, 60., .985) * 1.6;
    c += vec3(.85, .9, 1.) * s * uStars * smoothstep(-.2, .5, uv.y);
  }
  if (uPaper > 0.) {
    float f = fbm(q * vec2(80., 80.)) * .5 + fbm(q * vec2(3., 220.) + 9.) * .5;
    c *= 1. - uPaper * (f - .45) * .07;
    c *= 1. - uPaper * .06 * smoothstep(.3, 1.2, length(q * vec2(.9, 1.3)));
  }
  if (uGobo > 0.) {
    vec2 g = (q + vec2(.35, -.1)) * mat2(.96, -.28, .28, .96);
    vec2 cell = abs(fract(g * vec2(1.9, 1.5)) - .5);
    float bars = smoothstep(.43, .47, max(cell.x, cell.y));
    float win = smoothstep(.95, .55, length(g * vec2(.8, 1.)));
    float leaf = fbm(g * 4. + uTime * .05) ;
    float lit = win * (1. - bars) * smoothstep(.35, .62, leaf + .25);
    c *= 1. + uGobo * (lit * .16 - .05);
  }
  if (uHaze > 0.) c = mix(c, uGlowCol * .6 + c * .4, uHaze * exp(-pow((uv.y - uGlowY) * 2., 2.)) * .5);
  o = vec4(c, 1.);
}`;

export function createDeck({ gfx, text, swarm, chapters, audio, headless = false, assets }) {
  const { renderer, view } = gfx;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 600);
  scene.add(camera);

  const bgMat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: `in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }`,
    fragmentShader: BG_FRAG,
    uniforms: {
      uTop: { value: new THREE.Vector3() }, uBot: { value: new THREE.Vector3() }, uGlowCol: { value: new THREE.Vector3() },
      uGlowY: { value: 0.5 }, uGlowAmt: { value: 0 }, uStars: { value: 0 }, uPaper: { value: 0 }, uGobo: { value: 0 }, uHaze: { value: 0 },
      uTime: { value: 0 }, uAsp: { value: 16 / 9 }, uCamDir: { value: new THREE.Vector3() },
    },
    depthTest: false, depthWrite: false,
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.frustumCulled = false;
  bg.renderOrder = -1000;
  scene.add(bg);
  scene.add(swarm.points);
  const scrimMat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: `in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform vec3 uCL, uCT; uniform float uL, uT, uAsp;
      void main(){
        float l = uL * (1. - smoothstep(.12, .5, vUv.x));
        float t = uT * smoothstep(.62, .9, vUv.y);
        float a = max(l, t);
        vec3 c = mix(uCL, uCT, t / max(a, 1e-4) * step(l, t));
        o = vec4(c * a, a);
      }`,
    uniforms: { uCL: { value: new THREE.Vector3() }, uCT: { value: new THREE.Vector3() }, uL: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1 } },
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const scrim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), scrimMat);
  scrim.frustumCulled = false; scrim.renderOrder = 900;
  scene.add(scrim);

  // ---- flatten beats
  const beats = [];
  const idx = {};
  let lastLook = { ...LOOK0 }, lastCam = { ...CAM0 };
  chapters.forEach((ch, ci) => {
    ch.beats.forEach((b, bi) => {
      const look = { ...lastLook, ...(bi === 0 ? ch.look || {} : {}), ...(b.look || {}) };
      const cam = { ...lastCam, ...(bi === 0 && ch.cam ? ch.cam : {}), ...(b.cam || {}) };
      lastLook = look; lastCam = cam;
      const id = ch.id + '.' + b.id;
      const L = {};
      for (const k in look) L[k] = COLOR_KEYS.includes(k) ? hexLin(look[k]) : look[k];
      let M = null;
      if (b.lookMid) { M = {}; for (const k in b.lookMid) M[k] = COLOR_KEYS.includes(k) ? hexLin(b.lookMid[k]) : b.lookMid[k]; }
      const beat = {
        ...b, id, key: b.id, chapter: ch, ci, bi, i: beats.length,
        dur: b.dur ?? 2, hold: b.hold ?? 3, delay: b.delay ?? 0,
        lookV: L, lookMidV: M, cam, camDur: b.camDur ?? Math.min(b.dur ?? 2, 3.2), lookDur: b.lookDur ?? Math.min(b.dur ?? 2, 2.4),
        camEase: b.camEase || ease.io3,
        morph: b.morph || [0, Math.min(b.dur ?? 2, 2.6)],
      };
      idx[id] = beats.length;
      beats.push(beat);
    });
  });
  const n = beats.length;
  const p = new Float32Array(n), since = new Float32Array(n), prevAt = new Float32Array(n);
  let cur = 0, time = 0, testMode = false, auto = false, black = 0, blackTarget = 0;
  let freezeAmt = 0, lastFrame = 0, live = !headless;
  const ev = {};
  const emit = (e, d) => (ev[e] || []).forEach((f) => f(d));

  const B = (id) => (typeof id === 'number' ? id : idx[id] ?? -1);
  const at = (id) => { const i = B(id); return i < 0 ? 0 : p[i] * beats[i].dur; };
  const k = (id, from = 0, to = null, e = ease.io3) => {
    const i = B(id);
    if (i < 0 || i >= n) return 0;
    const b = beats[i];
    if (to === null) to = b.dur;
    return e(clamp((p[i] * b.dur - from) / Math.max(1e-4, to - from)));
  };
  const S = {
    beats, p, since, idx, k, at, B, ease,
    get t() { return time; }, get cur() { return cur; }, get live() { return live && !testMode; },
    sinceOf: (id) => since[B(id)],
    vis(a, b, inFrom = 0, inTo = 1.2, outFrom = 0, outTo = 0.9) {
      const e = a == null ? 1 : k(a, inFrom, inTo);
      const x = b == null ? 0 : k(b, outFrom, outTo);
      return [e, x];
    },
    active: (id) => p[B(id)] > 0,
    cross(id, t) { const i = B(id); if (i < 0) return false; const a = p[i] * beats[i].dur; return S.live && prevAt[i] < t && a >= t; },
    sfx(name, o) { if (S.live && audio) audio.play(name, o); },
    look: null, cam: null, assets, view, camera,
  };

  // ---- layouts for the swarm
  const layoutBeats = [];
  const layoutCache = new Map();
  const builders = new Map();
  const registerLayout = (name, fn) => builders.set(name, fn);
  function buildLayouts() {
    let prev = swarm.dustLayout(0, '#000000', 0.01).finalize();
    for (const b of beats) {
      if (!b.layout) continue;
      let L = layoutCache.get(b.layout);
      if (!L) {
        const fn = builders.get(b.layout);
        if (!fn) throw new Error('missing layout ' + b.layout);
        L = fn(prev, swarm) || prev;
        if (!L.tex0) L.finalize();
        layoutCache.set(b.layout, L);
      }
      b.L = L;
      layoutBeats.push(b.i);
      prev = L;
    }
    const first = beats[layoutBeats[0]].L;
    const v = new Layout().copy(first);
    for (let i = 0; i < SN; i++) v.d1[i * 4 + 1] = 0;
    v.finalize();
    beats.voidLayout = v;
  }

  // ---- blending helpers
  const lookOut = {};
  const camOut = { pos: [0, 0, 0], tgt: [0, 0, 0], fov: 35, roll: 0 };
  function blendLook() {
    const b0 = beats[0].lookV;
    for (const key in b0) lookOut[key] = Array.isArray(b0[key]) ? b0[key].slice() : b0[key];
    for (let i = 1; i < n; i++) {
      if (p[i] <= 0) continue;
      const e = k(i, 0, beats[i].lookDur, ease.io2);
      if (e <= 0) continue;
      const L = beats[i].lookV;
      for (const key in L) {
        const v = L[key];
        if (Array.isArray(v)) { const o = lookOut[key]; for (let j = 0; j < v.length; j++) o[j] = lerp(o[j], v[j], e); }
        else lookOut[key] = lerp(lookOut[key], v, e);
      }
      const M = beats[i].lookMidV;
      if (M && e < 1) {
        const w = Math.sin(Math.PI * e);
        for (const key in M) {
          const v = M[key];
          if (Array.isArray(v)) { const o = lookOut[key]; for (let j = 0; j < v.length; j++) o[j] = lerp(o[j], v[j], w); }
          else lookOut[key] = lerp(lookOut[key], v, w);
        }
      }
    }
    return lookOut;
  }
  function blendCam() {
    const c0 = beats[0].cam;
    camOut.pos = c0.pos.slice(); camOut.tgt = c0.tgt.slice(); camOut.fov = c0.fov; camOut.roll = c0.roll || 0;
    for (let i = 1; i < n; i++) {
      if (p[i] <= 0) continue;
      const b = beats[i];
      const e = k(i, b.camFrom || 0, (b.camFrom || 0) + b.camDur, b.camEase);
      if (e <= 0) continue;
      for (let j = 0; j < 3; j++) { camOut.pos[j] = lerp(camOut.pos[j], b.cam.pos[j], e); camOut.tgt[j] = lerp(camOut.tgt[j], b.cam.tgt[j], e); }
      camOut.fov = lerp(camOut.fov, b.cam.fov, e);
      camOut.roll = lerp(camOut.roll, b.cam.roll || 0, e);
    }
    return camOut;
  }
  function applySwarm(L) {
    let j = -1;
    for (let q = layoutBeats.length - 1; q >= 0; q--) if (p[layoutBeats[q]] > 0) { j = q; break; }
    const lb = (q) => (q >= 0 ? beats[layoutBeats[q]] : null);
    const m = (b) => (b ? clamp((p[b.i] * b.dur - b.morph[0]) / Math.max(1e-4, b.morph[1] - b.morph[0])) : 1);
    let A, Bl, C, m1, m2;
    if (j < 0) {
      const f = lb(0);
      A = Bl = beats.voidLayout; C = f.L; m1 = 1; m2 = 0;
    } else {
      const c = lb(j), b = lb(j - 1), a = lb(j - 2);
      C = c.L; m2 = m(c);
      Bl = b ? b.L : beats.voidLayout; m1 = b ? m(b) : 1;
      A = a ? a.L : beats.voidLayout;
      if (!b) { A = beats.voidLayout; m1 = 1; }
    }
    swarm.setLayouts(A, Bl, C, m1, m2);
    const u = swarm.uniforms;
    u.uStag.value = L.pStag; u.uSwirl.value = L.pSwirl; u.uDrift.value = L.pDrift; u.uSizeMul.value = L.pSize;
    u.uGlow.value = L.pGlow; u.uRing.value = L.pRing; u.uAlphaMul.value = L.pAlpha; u.uBoost.value = L.pBoost;
    u.uMinPx.value = L.pMinPx; u.uAspect.value = L.pAspect; u.uHalo.value = L.pHalo; u.uTime.value = time;
  }

  // ---- chapter instances
  const ctx = { THREE, gfx, scene, camera, text, swarm, registerLayout, assets, audio, view, S };
  const insts = chapters.map((ch) => ch.create(ctx));
  if (chapters.hud) insts.push(chapters.hud.create(ctx));

  function step(dt) {
    for (let i = 0; i < n; i++) prevAt[i] = p[i] * beats[i].dur;
    time += dt;
    for (let i = 0; i < n; i++) {
      const b = beats[i];
      if (i <= cur) {
        since[i] += dt;
        if (since[i] >= b.delay) p[i] = Math.min(1, p[i] + (dt / b.dur) * (i < cur ? 3 : 1));
      } else {
        since[i] = 0;
        p[i] = Math.max(0, p[i] - (dt / b.dur) * 2.4);
      }
    }
    if (auto && !testMode) {
      const b = beats[cur];
      if (p[cur] >= 1 && since[cur] >= b.delay + b.dur + b.hold && cur < n - 1) advance();
    }
    freezeAmt = Math.max(0, freezeAmt - dt / 0.75);
    black += (blackTarget - black) * Math.min(1, dt * 6);
  }

  const tmpV = new THREE.Vector3();
  function render() {
    gfx.resize();
    const L = blendLook();
    const C = blendCam();
    S.look = L; S.cam = C;
    const asp = view.W / view.H;
    let fov = C.fov;
    if (asp < 16 / 9) fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9) / asp) * 180) / Math.PI;
    const br = L.camBreath;
    const bx = Math.sin(time * 0.13) * 0.18 * br, by = Math.sin(time * 0.11 + 1.3) * 0.1 * br;
    camera.position.set(C.pos[0] + bx, C.pos[1] + by, C.pos[2]);
    camera.up.set(Math.sin(C.roll), Math.cos(C.roll), 0);
    camera.lookAt(C.tgt[0], C.tgt[1], C.tgt[2]);
    camera.fov = fov; camera.aspect = asp; camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const u = bgMat.uniforms;
    u.uTop.value.fromArray(L.bgTop); u.uBot.value.fromArray(L.bgBot); u.uGlowCol.value.fromArray(L.glowCol);
    u.uGlowY.value = L.glowY; u.uGlowAmt.value = L.glowAmt; u.uStars.value = L.stars; u.uPaper.value = L.paper;
    u.uGobo.value = L.gobo; u.uHaze.value = L.haze; u.uTime.value = time; u.uAsp.value = asp;
    camera.getWorldDirection(tmpV); u.uCamDir.value.copy(tmpV);
    const su = scrimMat.uniforms;
    su.uCL.value.fromArray(L.bgBot); su.uCT.value.fromArray(L.bgTop);
    su.uL.value = L.scrimL; su.uT.value = L.scrimT;
    scrim.visible = L.scrimL > 0.002 || L.scrimT > 0.002;

    applySwarm(L);
    swarm.uniforms.uScale.value = gfx.hdr.height / (2 * Math.tan((fov * Math.PI) / 360));
    for (const it of insts) it.update && it.update(S);

    renderer.setRenderTarget(gfx.hdr);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);
    gfx.composite(L, time);
    text.render(renderer, gfx.ldr);
    for (const it of insts) it.overlay && it.overlay(S);
    gfx.present(freezeAmt, black);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (testMode) return;
    const dtMs = lastFrame ? now - lastFrame : 16;
    lastFrame = now;
    step(clamp(dtMs / 1000, 0, 0.05));
    render();
    if (audio) audio.update(S);
    gfx.adapt(dtMs, false);
  }

  function advance() {
    if (cur < n - 1) { cur++; emit('move', info()); if (audio) audio.beat(beats[cur]); }
  }
  function back() { if (cur > 0) { cur--; emit('move', info()); } }
  function jump(target, beatInChapter = 0) {
    let i = typeof target === 'number' ? target : idx[target] ?? beats.findIndex((b) => b.chapter.id === target) + beatInChapter;
    i = clamp(i, 0, n - 1);
    if (i === cur) return;
    gfx.snapshotFreeze();
    freezeAmt = 1;
    for (let j = 0; j < n; j++) { p[j] = j < i ? 1 : 0; since[j] = j < i ? 60 : 0; }
    cur = i;
    emit('move', info());
  }
  function info() {
    const b = beats[cur];
    return {
      index: cur, total: n, id: b.id, chapter: b.chapter, beat: b.bi, chapterBeats: b.chapter.beats.length,
      notes: b.notes || {}, title: b.chapter.title, next: beats[cur + 1] || null, beatObj: b,
    };
  }

  let prepared = false;
  function prepare() { if (!prepared) { buildLayouts(); prepared = true; } }
  async function warm(onProgress) {
    prepare();
    const save = { cur, p: p.slice(), since: since.slice(), time };
    const was = testMode; testMode = true;
    const thumbs = {};
    const tc = document.createElement('canvas'); tc.width = 384; tc.height = 216;
    const tg = tc.getContext('2d');
    for (let i = 0; i < n; i++) {
      const b = beats[i];
      const last = i === n - 1 || beats[i + 1].chapter !== b.chapter;
      seekRaw(i, last ? b.delay + b.dur + 0.4 : b.delay + b.dur * 0.5);
      render();
      if (last) {
        const cv = renderer.domElement, w = cv.width, h = cv.height;
        const sw = Math.min(w, (h * 16) / 9), sh = (sw * 9) / 16;
        tg.drawImage(cv, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 384, 216);
        try { thumbs[b.chapter.id] = tc.toDataURL('image/jpeg', 0.75); } catch {}
      }
      if (onProgress) onProgress((i + 1) / n);
      await new Promise((r) => setTimeout(r, 0));
    }
    cur = save.cur; p.set(save.p); since.set(save.since); time = save.time;
    testMode = was;
    return thumbs;
  }

  function seekRaw(i, t) {
    for (let j = 0; j < n; j++) { p[j] = j < i ? 1 : 0; since[j] = j < i ? 60 : 0; }
    cur = i;
    let base = 0;
    for (let j = 0; j < i; j++) base += beats[j].delay + beats[j].dur + Math.min(beats[j].hold, 2);
    time = base;
    const dt = 1 / 60;
    for (let s = 0; s < t - 1e-9; s += dt) step(Math.min(dt, t - s));
  }

  const api = {
    S, beats, idx, info, advance, back, jump, warm, prepare, render,
    on(e, f) { (ev[e] = ev[e] || []).push(f); return api; },
    get auto() { return auto; }, setAuto(v) { auto = v; },
    toggleBlack() { blackTarget = blackTarget > 0.5 ? 0 : 1; },
    start(i = 0) {
      for (let j = 0; j < n; j++) { p[j] = j < i ? 1 : 0; since[j] = j < i ? 60 : 0; }
      cur = i;
      emit('move', info());
      if (!headless) requestAnimationFrame(loop);
    },
    test: {
      seek(id, t = 99) { testMode = true; seekRaw(B(id), t); render(); },
      resize: () => gfx.resize(true),
      live() { testMode = false; lastFrame = 0; },
    },
  };
  return api;
}
