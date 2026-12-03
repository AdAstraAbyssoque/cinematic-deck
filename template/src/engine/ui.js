import { L, ZH } from '../i18n/index.js';

const CSS = `
:root{--panel:rgba(14,16,22,.94);--text:#f1f2f5;--dim:#9aa1ad;--sel:#e0412f;--gold:#f0b33c}
html,body{margin:0;height:100%;overflow:hidden;background:#000}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none}
#ui{position:fixed;inset:0;pointer-events:none;font:15px/1.5 Geist,system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:var(--text)}
#ui>*{pointer-events:auto}
body.idle{cursor:none}
.ui-notes{position:absolute;left:0;right:0;bottom:0;max-height:46vh;overflow:auto;padding:18px 28px 22px;background:var(--panel);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 220px;gap:10px 30px;backdrop-filter:blur(8px)}
.ui-notes h4{margin:0 0 6px;font:500 12px/1.2 "Geist Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--dim)}
.ui-notes p{margin:0;font-size:17px;white-space:pre-line}
.ui-notes .zh p{font-size:16px;color:#d9dce3}
.ui-notes .meta{font:13px/1.5 "Geist Mono",monospace;color:var(--dim)}
.ui-notes .meta b{color:var(--text);font-weight:500}
.ui-notes .cue{margin-top:10px;color:var(--gold);font-size:14px}
.ui-over{position:absolute;inset:0;background:rgba(10,11,15,.97);overflow:auto;padding:48px;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:26px;align-content:start}
.ui-over button{all:unset;cursor:pointer;display:grid;gap:10px}
.ui-over .th{aspect-ratio:16/9;background:#1b1d24 center/cover;outline:2px solid transparent;outline-offset:3px;border-radius:2px}
.ui-over button:hover .th,.ui-over button:focus-visible .th,.ui-over button[aria-current=true] .th{outline-color:var(--sel)}
.ui-over span{color:var(--dim);font-size:14px}
.ui-over span b{color:var(--text);font-weight:500;display:block;font-size:15px}
.ui-help{position:absolute;right:28px;bottom:28px;background:var(--panel);padding:20px 24px;display:grid;grid-template-columns:auto auto;gap:5px 22px;font-size:14px}
.ui-help b{font-weight:500}.ui-help span{color:var(--dim);font-family:"Geist Mono",monospace}
.ui-toast{position:absolute;left:50%;bottom:36px;transform:translateX(-50%);background:var(--panel);padding:8px 16px;font-size:14px;transition:opacity .4s;border-radius:2px}
.ui-load{position:absolute;inset:0;background:#f2ede3;color:#2a2b30;display:grid;place-content:center;gap:18px;font:16px Geist,sans-serif;text-align:center}
.ui-load .bar{width:min(360px,70vw);height:2px;background:#d8d1c3;margin:auto}
.ui-load i{display:block;height:100%;width:0;background:#e0412f;transition:width .2s}
.ui-load small{font:12px "Geist Mono",monospace;letter-spacing:.12em;color:#8a857a;text-transform:uppercase}
.ui-refs{position:absolute;inset:0;background:#f4f0e7;color:#1a1b1f;overflow:auto;padding:64px max(64px,8vw);font:16px/1.55 Geist,sans-serif}
.ui-refs h2{font:400 56px/1 "Instrument Serif",serif;margin:0 0 8px}
.ui-refs h3{font:500 12px "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#8a857a;margin:42px 0 14px}
.ui-refs ol{columns:2;column-gap:56px;padding-left:22px;margin:0}
.ui-refs li{break-inside:avoid;margin:0 0 10px}
.ui-refs a{color:#b5321f;text-decoration:none;border-bottom:1px solid rgba(181,50,31,.25)}
.ui-refs table{border-collapse:collapse;width:100%;font-size:15px;margin:6px 0 10px}
.ui-refs td,.ui-refs th{border-bottom:1px solid #d9d2c4;padding:7px 10px 7px 0;text-align:left;vertical-align:top}
.ui-refs th{font:500 12px "Geist Mono",monospace;letter-spacing:.06em;text-transform:uppercase;color:#8a857a}
.ui-refs .note{color:#6d6a63;font-size:14px}
.ui-refs .close{position:fixed;top:22px;right:28px;font:13px "Geist Mono",monospace;color:#8a857a}
.ui-refs .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:12px 48px}
.ui-hint{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);background:rgba(14,16,22,.74);color:#eceef2;padding:9px 18px;font:13px/1.4 "Geist Mono",ui-monospace,"PingFang SC","Microsoft YaHei",monospace;letter-spacing:.04em;white-space:pre;border-radius:2px;transition:opacity .8s;pointer-events:none}
.ui-small{position:absolute;inset:0;background:rgba(242,237,227,.97);color:#2a2b30;display:grid;place-content:center;gap:20px;padding:32px;text-align:center;font:17px/1.6 Geist,system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
.ui-small p{max-width:28em;margin:0}
.ui-small button{all:unset;cursor:pointer;margin:auto;padding:10px 24px;background:#e0412f;color:#fff;font-size:15px;border-radius:2px}
`;

export function injectCSS() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
}

export function createUI(deck, { chapters, refs, thumbs = {} }) {
  const root = document.getElementById('ui');
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
  let notes = null, over = null, help = null, refsEl = null, pres = null;
  let t0 = 0;
  const speakerStart = {};

  const toast = (msg) => {
    const t = el('ui-toast', msg); root.append(t);
    setTimeout(() => (t.style.opacity = 0), 1300); setTimeout(() => t.remove(), 1800);
  };
  const clock = () => {
    if (!t0) return '0:00';
    const s = Math.floor((performance.now() - t0) / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const esc = (s) => String(s || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

  function metaHTML(inf) {
    const ch = inf.chapter;
    const sp = ch.speaker ? L(`Speaker ${ch.speaker}`) + (ch.speakerName ? ` · ${ch.speakerName}` : '') : '';
    const st = speakerStart[ch.speaker];
    const spT = st ? Math.floor((performance.now() - st) / 1000) : 0;
    return `<b>${esc(L(ch.title))}</b><br>${inf.beat + 1} / ${inf.chapterBeats} · ${L('beat')} ${inf.index + 1} / ${inf.total}<br>${sp}${ch.target ? ` · ${L('target')} ${ch.target}` : ''}<br>${L('talk')} ${clock()}${st ? ` · ${L('speaker')} ${Math.floor(spT / 60)}:${String(spT % 60).padStart(2, '0')}` : ''}`;
  }
  function update() {
    const inf = deck.info();
    const nt = inf.notes;
    if (notes) {
      notes.querySelector('.en p').textContent = nt.en || '';
      notes.querySelector('.zh p').textContent = nt.zh || '';
      notes.querySelector('.meta').innerHTML = metaHTML(inf) + (nt.cue ? `<div class="cue">${esc(nt.cue)}</div>` : '');
    }
    if (pres && !pres.closed) {
      const d = pres.document;
      d.getElementById('en').textContent = nt.en || '';
      d.getElementById('zh').textContent = nt.zh || '';
      d.getElementById('cue').textContent = nt.cue || '';
      d.getElementById('meta').innerHTML = metaHTML(inf);
      const nx = inf.next;
      d.getElementById('next').textContent = nx ? `${L('Next:')} ${L(nx.chapter.title)} · ${(nx.notes && nx.notes.en || '').slice(0, 140)}…` : L('End of talk');
    }
  }
  function syncHash() {
    const inf = deck.info();
    try { history.replaceState(null, '', '#' + inf.chapter.id + (inf.beat ? '-' + (inf.beat + 1) : '')); } catch {}
  }
  deck.on('move', (inf) => {
    if (!t0 && inf.index > 0) t0 = performance.now();
    const sp = inf.chapter.speaker;
    if (sp && !speakerStart[sp] && inf.index > 0) speakerStart[sp] = performance.now();
    update(); syncHash();
  });
  setInterval(update, 1000);

  const toggleNotes = () => {
    if (notes) { notes.remove(); notes = null; return; }
    notes = el('ui-notes', `<div class="en"><h4>${L('Script')}</h4><p></p></div><div class="zh"><h4>中文理解</h4><p></p></div><div class="meta"></div>`);
    root.append(notes); update();
  };
  const toggleOver = () => {
    if (over) { over.remove(); over = null; return; }
    over = el('ui-over');
    const cur = deck.info().chapter.id;
    chapters.forEach((ch, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<div class="th"></div><span><b>${String(i + 1).padStart(2, '0')} · ${esc(L(ch.title))}</b>${ch.speaker ? L('Speaker ' + ch.speaker) + (ch.speakerName ? ` · ${ch.speakerName}` : '') : ''}</span>`;
      if (thumbs[ch.id]) b.querySelector('.th').style.backgroundImage = `url(${thumbs[ch.id]})`;
      b.setAttribute('aria-current', ch.id === cur);
      b.onclick = () => { toggleOver(); deck.jump(ch.id); };
      over.append(b);
    });
    root.append(over);
    over.querySelector('[aria-current=true]')?.focus();
  };
  const toggleHelp = () => {
    if (help) { help.remove(); help = null; return; }
    help = el('ui-help', [
      ['Next', '→  space  click'], ['Back', '←  right-click'], ['Full screen', 'F'], ['Play by itself', 'A'],
      ['Sound on / off', 'M'], ['Speaker notes', 'N'], ['Presenter window', 'P'], ['All chapters', 'O'],
      ['References & Q&A backup', 'R'], ['Black screen', 'B'], ['Start / end', 'Home  End'],
    ].map(([a, b]) => `<b>${L(a)}</b><span>${L(b)}</span>`).join(''));
    root.append(help);
  };
  const refsHTML = ZH ? refs.replace(/<(h2|h3|p class="note")>([^<]*)</g, (m, tag, s) => `<${tag}>${L(s)}<`) : refs;
  const toggleRefs = () => {
    if (refsEl) { refsEl.remove(); refsEl = null; return; }
    refsEl = el('ui-refs', `<div class="close">${L('R or Esc to close')}</div>` + refsHTML);
    root.append(refsEl);
  };
  const openPresenter = () => {
    try {
      pres = window.open('', 'deck-notes', 'width=1100,height=760');
      if (!pres) throw 0;
      pres.document.title = `${L('Speaker notes')} · ${document.title}`;
      pres.document.body.innerHTML = `<style>body{margin:0;background:#0e1016;color:#f1f2f5;font:24px/1.5 Geist,system-ui,"PingFang SC",sans-serif;padding:36px 44px;display:grid;gap:18px}
      #meta{font:16px/1.5 ui-monospace,monospace;color:#9aa1ad}#meta b{color:#fff}#en{white-space:pre-line}#zh{white-space:pre-line;color:#c9ccd4;font-size:21px}
      #cue{color:#f0b33c;font-size:18px}#next{color:#9aa1ad;font-size:17px;border-top:1px solid #2a2d36;padding-top:14px}</style>
      <div id="meta"></div><div id="en"></div><div id="zh"></div><div id="cue"></div><div id="next"></div>`;
      pres.document.onkeydown = onKey;
      update();
    } catch { if (!notes) toggleNotes(); }
  };

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    deck.audio && deck.audio.unlock();
    if (refsEl && k !== 'Escape' && k !== 'r' && k !== 'R') return;
    if (over && !['Escape', 'o', 'O'].includes(k)) return;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.advance(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.back(); }
    else if (k === 'Home') deck.jump(0);
    else if (k === 'End') deck.jump(deck.beats.length - 1);
    else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
    else if (k === 'a' || k === 'A') { deck.setAuto(!deck.auto); toast(L(deck.auto ? 'Playing by itself' : 'Manual')); }
    else if (k === 'm' || k === 'M') { if (deck.audio) { deck.audio.toggle(); toast(L(deck.audio.muted ? 'Sound off' : 'Sound on')); } }
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'p' || k === 'P') openPresenter();
    else if (k === 'o' || k === 'O') toggleOver();
    else if (k === 'r' || k === 'R') toggleRefs();
    else if (k === '?' || k === 'h' || k === 'H') toggleHelp();
    else if (k === 'b' || k === 'B' || k === '.') deck.toggleBlack();
    else if (k === 'Escape') { if (over) toggleOver(); if (help) toggleHelp(); if (refsEl) toggleRefs(); }
  }
  addEventListener('keydown', onKey);

  const canvas = document.getElementById('stage');
  let downX = 0, downY = 0, downT = 0;
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; downT = performance.now(); deck.audio && deck.audio.unlock(); });
  canvas.addEventListener('pointerup', (e) => {
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? deck.advance() : deck.back(); return; }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && performance.now() - downT < 600 && e.button === 0) deck.advance();
  });
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); deck.back(); });
  let idleT;
  const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 2200); };
  addEventListener('pointermove', wake); wake();
  addEventListener('hashchange', () => {
    const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash);
    if (!m) return;
    const inf = deck.info();
    const b = m[2] ? +m[2] - 1 : 0;
    if (m[1] !== inf.chapter.id || b !== inf.beat) deck.jump(m[1], b);
  });

  const hint = el('ui-hint', esc(L('→ space click  next      A  play by itself      F  full screen      ?  help')));
  root.append(hint);
  let hintGone = false;
  const dropHint = () => { if (hintGone) return; hintGone = true; hint.style.opacity = 0; setTimeout(() => hint.remove(), 900); };
  setTimeout(dropHint, 9000);
  deck.on('move', (inf) => { if (inf.index > 0) dropHint(); });
  if (Math.min(innerWidth, innerHeight) < 560) {
    const small = el('ui-small', `<p>${esc(L('This presentation is designed for a large screen. On a phone the text gets very small: turn the phone sideways, or open it on a computer.'))}</p><button>${esc(L('Continue'))}</button>`);
    small.querySelector('button').onclick = () => small.remove();
    root.append(small);
  }
  return { toast, update };
}

export function loadingScreen() {
  const root = document.getElementById('ui');
  const d = document.createElement('div');
  d.className = 'ui-load';
  d.innerHTML = `<small>${document.title}</small><div>${L('Preparing the room')}</div><div class="bar"><i></i></div>`;
  root.append(d);
  const bar = d.querySelector('i');
  return { set: (f) => (bar.style.width = Math.round(f * 100) + '%'), done: () => { d.style.transition = 'opacity .6s'; d.style.opacity = 0; setTimeout(() => d.remove(), 700); } };
}
