const ROOT = 36.708;

export function createAudio() {
  let ctx = null, master = null, bus = null, rev = null;
  let muted = false;
  const buf = {};
  const beds = {};
  const last = {};

  function makeBuffer(sec, fn, ch = 1) {
    const sr = ctx.sampleRate, n = Math.floor(sec * sr);
    const b = ctx.createBuffer(ch, n, sr);
    for (let c = 0; c < ch; c++) {
      const d = b.getChannelData(c);
      fn(d, sr, c);
    }
    return b;
  }
  const noise = () => Math.random() * 2 - 1;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    rev = ctx.createConvolver();
    rev.buffer = makeBuffer(3.2, (d, sr, c) => {
      for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = noise() * Math.exp(-t * 2.1) * (1 - Math.exp(-t * 60)) * (c ? 0.9 : 1); }
    }, 2);
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    rev.connect(wet); wet.connect(master);

    const modal = (sec, partials, decay, attack = 0.002) => makeBuffer(sec, (d, sr) => {
      for (let i = 0; i < d.length; i++) {
        const t = i / sr; let s = 0;
        for (const [f, a, dk] of partials) s += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (dk || decay));
        d[i] = s * Math.min(1, t / attack);
      }
    });
    buf.tick = modal(0.12, [[ROOT * 64, 0.5, 60], [ROOT * 96, 0.3, 80], [ROOT * 150, 0.15, 120]], 60);
    buf.pluck = modal(1.6, [[ROOT * 12, 0.6, 3], [ROOT * 24, 0.3, 5], [ROOT * 36, 0.15, 8], [ROOT * 48, 0.08, 11]], 3);
    buf.chime = modal(3.5, [[ROOT * 24, 0.5, 1.1], [ROOT * 24 * 2.76, 0.25, 1.8], [ROOT * 24 * 5.4, 0.12, 2.6], [ROOT * 24 * 8.9, 0.06, 3.6]], 1.2);
    buf.low = modal(2.2, [[ROOT * 2, 0.8, 2], [ROOT * 3, 0.3, 3], [ROOT * 4, 0.15, 4]], 2, 0.01);
    buf.pulse = modal(0.5, [[ROOT * 18, 0.5, 9], [ROOT * 36, 0.12, 14]], 9, 0.01);
    buf.clack = modal(0.08, [[2300, 0.4, 90], [3700, 0.25, 120], [5200, 0.1, 160]], 90);
    buf.pencil = makeBuffer(0.09, (d, sr) => {
      let y = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const x = noise();
        y += (x - y) * 0.55; y2 += (y - y2) * 0.35;
        const env = Math.sin(Math.PI * Math.min(1, t / 0.09)) ** 0.7 * (0.7 + 0.3 * Math.sin(t * 380));
        d[i] = (y - y2) * env * 1.6;
      }
    });
    buf.drop = makeBuffer(0.35, (d, sr) => {
      let ph = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const f = 900 + 1300 * Math.exp(-t * 38);
        ph += (2 * Math.PI * f) / sr;
        d[i] = Math.sin(ph) * Math.exp(-t * 14) * 0.5 + (t < 0.004 ? noise() * 0.3 : 0);
      }
    });
    buf.thud = makeBuffer(0.9, (d, sr) => {
      let ph = 0, y = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const f = 52 + 50 * Math.exp(-t * 18);
        ph += (2 * Math.PI * f) / sr;
        y += (noise() - y) * 0.08;
        d[i] = Math.sin(ph) * Math.exp(-t * 5) * 0.9 + y * Math.exp(-t * 18) * 0.6;
      }
    });
    buf.whoosh = makeBuffer(1.8, (d, sr) => {
      let y = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const c = 0.02 + 0.25 * Math.sin(Math.PI * Math.min(1, t / 1.8)) ** 2;
        y += (noise() - y) * c; y2 += (y - y2) * c;
        d[i] = y2 * Math.sin(Math.PI * Math.min(1, t / 1.8)) ** 1.5 * 1.4;
      }
    });
    buf.pad = makeBuffer(8, (d, sr, c) => {
      const H = [4, 6, 8, 9, 12, 16];
      for (let i = 0; i < d.length; i++) {
        const t = i / sr; let s = 0;
        H.forEach((h, j) => { s += Math.sin(2 * Math.PI * ROOT * h * t * (1 + (c ? 0.0007 : -0.0007) * j)) * (0.3 / (j + 1)) * (0.6 + 0.4 * Math.sin(2 * Math.PI * t / 8 * (j + 1))); });
        d[i] = s * 0.5;
      }
    }, 2);
    buf.air = makeBuffer(6, (d, sr, c) => {
      let y = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) { y += (noise() - y) * 0.03; y2 += (y - y2) * 0.03; d[i] = y2 * 3 * (0.8 + 0.2 * Math.sin(i / sr * 0.9 + c)); }
    }, 2);
    buf.water = makeBuffer(6, (d, sr, c) => {
      let y = 0;
      for (let i = 0; i < d.length; i++) { y += (noise() - y) * 0.12; const t = i / sr; d[i] = y * (0.5 + 0.5 * Math.sin(t * 1.7 + c * 2) * Math.sin(t * 0.43)) * 0.8; }
    }, 2);
    for (const name of ['pad', 'air', 'water']) {
      const src = ctx.createBufferSource(); src.buffer = buf[name]; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(g); g.connect(bus);
      if (name === 'pad') { const s2 = ctx.createGain(); s2.gain.value = 0.6; g.connect(s2); s2.connect(rev); }
      src.start();
      beds[name] = { g, level: 0 };
    }
  }

  return {
    get muted() { return muted; },
    unlock() { if (!ctx) init(); if (ctx.state === 'suspended') ctx.resume(); },
    toggle() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.1); },
    play(name, o = {}) {
      if (!ctx || muted || !buf[name]) return;
      const now = ctx.currentTime;
      if (last[name] && now - last[name] < (o.gap ?? 0.018)) return;
      last[name] = now;
      const src = ctx.createBufferSource();
      src.buffer = buf[name];
      src.playbackRate.value = o.rate ?? 1;
      const g = ctx.createGain(); g.gain.value = o.gain ?? 0.5;
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) { pan.pan.value = o.pan ?? 0; src.connect(g); g.connect(pan); pan.connect(bus); }
      else { src.connect(g); g.connect(bus); }
      if ((o.send ?? 0.3) > 0) { const s = ctx.createGain(); s.gain.value = o.send ?? 0.3; g.connect(s); s.connect(rev); }
      src.start(now + (o.delay || 0));
    },
    update(S) {
      if (!ctx) return;
      const b = S.beats[S.cur];
      const want = b.audio || b.chapter.audio || {};
      for (const name in beds) {
        const target = want[name] ?? 0;
        beds[name].g.gain.setTargetAtTime(target * 0.6, ctx.currentTime, 1.2);
      }
    },
    beat() {},
  };
}
