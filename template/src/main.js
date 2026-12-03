import { createGfx } from './engine/gfx.js';
import { createTextSystem, TEXT_LOG } from './engine/text.js';
import LANG_FONTS from '@lang/fonts';
import { L } from './i18n/index.js';
import { createSwarm } from './engine/swarm.js';
import { createDeck } from './engine/deck.js';
import { createUI, injectCSS, loadingScreen } from './engine/ui.js';
import { createAudio } from './engine/audio.js';
import { buildChapters } from './chapters/index.js';
import { REFS_HTML } from './refs.js';
import serifN from '../assets/fonts/InstrumentSerif-normal-400.woff2';
import serifI from '../assets/fonts/InstrumentSerif-italic-400.woff2';
import geist from '../assets/fonts/Geist-normal-300-600.woff2';
import geistMono from '../assets/fonts/GeistMono-normal-400-500.woff2';

async function loadFonts() {
  const faces = [
    new FontFace('Instrument Serif', `url(${serifN})`, { style: 'normal', weight: '400' }),
    new FontFace('Instrument Serif', `url(${serifI})`, { style: 'italic', weight: '400' }),
    new FontFace('Geist', `url(${geist})`, { weight: '300 600' }),
    new FontFace('Geist Mono', `url(${geistMono})`, { weight: '400 500' }),
    ...LANG_FONTS.map(([family, url, desc]) => new FontFace(family, `url(${url})`, desc)),
  ];
  await Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))));
}

async function main() {
  const qs = new URLSearchParams(location.search);
  const headless = qs.has('headless');
  injectCSS();
  const loading = headless ? null : loadingScreen();
  await loadFonts();
  const canvas = document.getElementById('stage');
  let gfx;
  try {
    gfx = createGfx(canvas, { headless });
  } catch (e) {
    console.error(e);
    document.getElementById('ui').innerHTML = `<div class="ui-help">${L('This presentation needs WebGL 2. Open it in a current Chrome, Edge, Safari or Firefox on a computer.')}</div>`;
    return;
  }
  gfx.resize(true);
  const text = createTextSystem(gfx);
  const swarm = createSwarm(gfx);
  const audio = headless ? null : createAudio();
  const chapters = buildChapters();
  const deck = createDeck({ gfx, text, swarm, chapters, audio, headless, assets: {} });
  deck.audio = audio;
  window.__deck = deck;
  window.__phase = 'prepare';
  deck.prepare();
  window.__phase = 'warm';
  let thumbs = {};
  if (!qs.has('quick') && !headless) thumbs = await deck.warm((f) => loading && loading.set(f));
  window.__phase = 'start';
  const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash || '');
  let start = 0;
  if (m) {
    const i = deck.beats.findIndex((b) => b.chapter.id === m[1]);
    if (i >= 0) start = Math.min(deck.beats.length - 1, i + (m[2] ? +m[2] - 1 : 0));
  }
  deck.start(start);
  if (!headless) createUI(deck, { chapters, refs: REFS_HTML, thumbs });
  if (loading) loading.done();
  if (headless) {
    window.__texts = () => TEXT_LOG;
    window.__text = text;
    window.__gfx = gfx;
    window.__shot = async (name, id, t) => {
      deck.test.seek(id, t);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
      await fetch('/save?name=' + name + '.jpg', { method: 'POST', body: blob });
    };
    window.__run = async (plan) => {
      deck.test.resize();
      const out = [];
      for (const [name, id, t] of plan) {
        try { await window.__shot(name, id, t); out.push(name); } catch (e) { out.push(name + ':ERR ' + (e && e.message)); }
      }
      return out.concat(window.__errs.slice(0, 4));
    };
  }
  window.ready = true;
}

main();
