// Drives headless Chrome over the DevTools protocol against the built file (file://, no server).
//   node tools/cdp.mjs <html> shots <prefix> [all | beat[:t],beat[:t]...] [WxH]   → tools/shots/<prefix>NN_<beat>.jpg
//   node tools/cdp.mjs <html> lint [WxH]                                          → text overlap / edge report, exit 1 if issues
//   node tools/cdp.mjs <html> texts <out.json>                                    → every string rendered, with font role
//   node tools/cdp.mjs <html> eval "<js returning a value>"                       → print JSON
//   node tools/cdp.mjs <html> ui <prefix> [WxH]                                    → start, help, notes, overview, refs overlays
//   node tools/cdp.mjs <html> frames <outDir> <beat,beat|all> [fps=24] [WxH]        → numbered JPEG frames of each transition (filmstrips, video)
// Chrome path: $CHROME, else the usual macOS / Linux locations.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [FILE, MODE, ARG1, ARG2, ARG3] = process.argv.slice(2);
const [W, H] = (process.argv.slice(4).find((a) => /^\d+x\d+$/.test(a)) || '1920x1080').split('x').map(Number);
const PORT = 9333 + Math.floor(Math.random() * 400);
const PROFILE = `/tmp/chrome-cdp-${PORT}`;
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => existsSync(p)) || 'google-chrome';
rmSync(PROFILE, { recursive: true, force: true });
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--hide-scrollbars', `--window-size=${W},${H}`, '--use-angle=metal', 'about:blank',
], { stdio: 'ignore' });
const done = async (code = 0) => {
  const exited = new Promise((r) => { chrome.once('exit', r); setTimeout(r, 3000); });
  try { chrome.kill(); } catch {}
  await exited;
  try { rmSync(PROFILE, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  process.exit(code);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
}
if (!target) { console.error('chrome did not start'); done(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
  return r.result.result.value;
};

const UI = MODE === 'ui';
const [UW, UH] = (UI && ARG2 ? ARG2 : `${W}x${H}`).split('x').map(Number);
await send('Emulation.setDeviceMetricsOverride', { width: UW, height: UH, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: 'file://' + resolve(FILE) + (UI ? '?quick' : '?headless&quick') });
const state = JSON.parse(await evaluate(`(async () => {
  for (let i = 0; i < 300 && !window.ready; i++) { if ((window.__errs || []).length) break; await new Promise(r => setTimeout(r, 100)); }
  return JSON.stringify({ ready: !!window.ready, errs: window.__errs || [], beats: window.__deck ? __deck.beats.length : 0 });
})()`));
console.log('state', JSON.stringify(state));
if (!state.ready) done(1);

if (MODE === 'texts') {
  await evaluate(`(async () => { for (const b of __deck.beats) for (const t of [0.6, 1.5, 3, 99]) __deck.test.seek(b.id, t); })()`);
  const texts = await evaluate('JSON.stringify(window.__texts ? window.__texts() : [])');
  writeFileSync(ARG1, texts);
  console.log('texts', JSON.parse(texts).length, '→', ARG1);
} else if (MODE === 'shots') {
  const prefix = ARG1 || 'c';
  let plan;
  if (!ARG2 || ARG2 === 'all') plan = (await evaluate('JSON.stringify(__deck.beats.map(b => b.id))')).replace(/[[\]"]/g, '').split(',').map((b) => [b, 99]);
  else plan = ARG2.split(',').map((s) => { const [b, t] = s.split(':'); return [b, t === undefined ? 99 : +t]; });
  const outDir = resolve(process.cwd(), 'tools', 'shots');
  mkdirSync(outDir, { recursive: true });
  const all = JSON.parse(await evaluate('JSON.stringify(__deck.beats.map(b => b.id))'));
  for (const [beat, t] of plan) {
    await evaluate(`(async () => { __deck.test.resize(); __deck.test.seek('${beat}', ${t}); await new Promise(r => setTimeout(r, 250)); })()`);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    const n = String(all.indexOf(beat) + 1).padStart(2, '0');
    const out = resolve(outDir, `${prefix}${n}_${beat.replace('.', '_')}${t === 99 ? '' : '_t' + t}.jpg`);
    writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  }
  console.log('shots', plan.length, '→', outDir);
} else if (MODE === 'lint') {
  const issues = JSON.parse(await evaluate(`(async () => {
    const out = [], T = window.__text, V = window.__gfx.view, M = 16;
    for (const id of __deck.beats.map((b) => b.id)) {
      __deck.test.seek(id, 99);
      const rects = [];
      for (const b of T.blocks) {
        if (!b.mesh || !b.mesh.visible || !b.text || !b.text.trim() || b.alpha < 0.15 || b.p < 0.9 || b.q > 0.1 || !b.lines || !b.lines.length) continue;
        let x0 = Infinity, x1 = -Infinity;
        for (const l of b.lines) if (l.w) { x0 = Math.min(x0, l.x0); x1 = Math.max(x1, l.x0 + l.w); }
        if (!isFinite(x0)) continue;
        const s = b.scale ?? 1, px = b.o.x, py = b.o.y;
        const tx = (x) => px + (x - px) * s + b.offset[0], ty = (y) => py + (y - py) * s + b.offset[1];
        const top = b.lines[0].base - (b.cjk ? b.asc : b.cap), bot = b.lines[b.lines.length - 1].base + b.desc * 0.6;
        rects.push({ t: b.text.replace(/\\n/g, ' ').slice(0, 52), x0: tx(x0), x1: tx(x1), y0: ty(top), y1: ty(bot) });
      }
      for (const r of rects) if (r.x0 < V.x0 + M || r.x1 > V.x1 - M || r.y0 < V.y0 + M || r.y1 > V.y1 - M) out.push({ beat: id, type: 'edge', a: r.t });
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], c = rects[j];
        const w = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), h = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
        if (w <= 4 || h <= 3) continue;
        const small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (c.x1 - c.x0) * (c.y1 - c.y0));
        if ((w * h) / small > 0.04) out.push({ beat: id, type: 'overlap', a: a.t, b: c.t, pct: Math.round((100 * w * h) / small) });
      }
    }
    return JSON.stringify(out);
  })()`));
  for (const i of issues) console.log(`${i.beat.padEnd(22)} ${i.type.padEnd(8)} "${i.a}"${i.b ? ` × "${i.b}" (${i.pct}%)` : ''}`);
  console.log(issues.length ? `lint: ${issues.length} issue(s) at ${W}x${H}` : `lint: clean at ${W}x${H}`);
  process.exitCode = issues.length ? 1 : 0;
} else if (MODE === 'frames') {
  const outDir = resolve(ARG1);
  mkdirSync(outDir, { recursive: true });
  const ids = JSON.parse(await evaluate('JSON.stringify(__deck.beats.map(b => [b.id, b.dur]))'));
  const want = !ARG2 || ARG2 === 'all' ? ids : ARG2.split(',').map((b) => ids.find(([id]) => id === b)).filter(Boolean);
  const fps = /^\d+$/.test(ARG3 || '') ? +ARG3 : 24;
  let n = 0;
  for (const [beat, dur] of want) {
    for (let k = 0, steps = Math.ceil((dur + 1.0) * fps); k <= steps; k++) {
      await evaluate(`(async () => { __deck.test.resize(); __deck.test.seek('${beat}', ${k / fps}); })()`);
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      writeFileSync(resolve(outDir, String(n++).padStart(5, '0') + '.jpg'), Buffer.from(shot.result.data, 'base64'));
    }
    writeFileSync(resolve(outDir, 'index.txt'), `${beat} ${n}\n`, { flag: 'a' });
  }
  console.log('frames', n, '→', outDir, `(${fps} fps; ffmpeg -framerate ${fps} -i ${outDir}/%05d.jpg -pix_fmt yuv420p out.mp4)`);
} else if (MODE === 'eval') {
  console.log(await evaluate(`JSON.stringify((() => { ${ARG1} })())`));
} else if (UI) {
  const outDir = resolve(process.cwd(), 'tools', 'shots');
  mkdirSync(outDir, { recursive: true });
  const snap = async (name) => {
    await sleep(500);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    writeFileSync(resolve(outDir, `${ARG1}_${name}.jpg`), Buffer.from(shot.result.data, 'base64'));
  };
  const key = (k) => evaluate(`dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)} })), 1`);
  await sleep(1200);
  await snap('1_start');
  if (UW >= 900) {
    await key('?'); await snap('2_help'); await key('?');
    await key('ArrowRight'); await sleep(1500); await key('n'); await snap('3_notes'); await key('n');
    await key('o'); await snap('4_overview'); await key('Escape');
    await key('r'); await snap('5_refs'); await key('r');
  }
  console.log('ui shots →', outDir);
}
const errs = await evaluate('JSON.stringify(window.__errs || [])');
if (errs !== '[]') console.log('errors', errs);
ws.close();
done(process.exitCode || 0);
