export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));

export const ease = {
  lin: (t) => clamp(t),
  io2: (t) => ((t = clamp(t)), t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  io3: (t) => ((t = clamp(t)), t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  io4: (t) => ((t = clamp(t)), t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
  io5: (t) => ((t = clamp(t)), t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
  in2: (t) => clamp(t) ** 2,
  in3: (t) => clamp(t) ** 3,
  out2: (t) => 1 - (1 - clamp(t)) ** 2,
  out3: (t) => 1 - (1 - clamp(t)) ** 3,
  out4: (t) => 1 - (1 - clamp(t)) ** 4,
  out5: (t) => 1 - (1 - clamp(t)) ** 5,
  outExpo: (t) => ((t = clamp(t)), t === 1 ? 1 : 1 - 2 ** (-10 * t)),
  ioExpo: (t) => ((t = clamp(t)), t === 0 || t === 1 ? t : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2),
  outBack: (t) => {
    t = clamp(t);
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  },
  sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t)),
};

export function hash(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export function rng(seed = 1) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gauss(r) {
  let u = 0, v = 0;
  while (u === 0) u = r();
  while (v === 0) v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

export function hex(h) {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const hexLin = (h) => hex(h).map(toLin);

export function mixArr(a, b, t, out = []) {
  for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

export const fmt = (n) => Math.round(n).toLocaleString('en-US');
