// node tools/build.mjs [--lang=en|zh] [--dev]  →  dist/<out>.html (single self-contained file)
import { build } from 'esbuild';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dev = process.argv.includes('--dev');
const lang = (process.argv.find((a) => a.startsWith('--lang=')) || '--lang=en').slice(7);
const cfg = JSON.parse(readFileSync(resolve(root, 'deck.config.json'), 'utf8'));
const META = {
  en: { html: 'en', fonts: 'Instrument Serif, Geist, Geist Mono', aria: 'The presentation' },
  zh: { html: 'zh-CN', fonts: 'Instrument Serif, Geist, Geist Mono, Noto Serif SC, Noto Sans SC, LXGW WenKai', aria: '演示画面' },
}[lang];

const langPlugin = {
  name: 'lang',
  setup(b) {
    b.onResolve({ filter: /^@lang\// }, (a) => ({ path: resolve(root, 'src/i18n', lang, a.path.slice(6) + '.js') }));
  },
};

const r = await build({
  entryPoints: [resolve(root, 'src/main.js')],
  bundle: true,
  minify: !dev,
  format: 'iife',
  write: false,
  target: 'es2020',
  loader: { '.woff2': 'dataurl', '.jpg': 'dataurl', '.png': 'dataurl', '.json': 'json' },
  define: { __LANG__: JSON.stringify(lang) },
  plugins: [langPlugin],
  legalComments: 'none',
  logLevel: 'warning',
});

const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const banner = `/* three.js — MIT License — Copyright © 2010-2026 three.js authors. Fonts: ${META.fonts} — SIL Open Font License 1.1. */`;
const html = `<!doctype html>
<html lang="${META.html}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${cfg.title[lang] || cfg.title.en}</title>
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}</style>
</head>
<body>
<canvas id="stage" tabindex="0" aria-label="${META.aria}"></canvas>
<div id="ui"></div>
<script>window.__errs=[];addEventListener('error',function(e){__errs.push(String(e.message))});addEventListener('unhandledrejection',function(e){__errs.push('rej: '+String(e.reason&&e.reason.stack||e.reason).slice(0,2000))});(function(){var c=console.error;console.error=function(){__errs.push(Array.prototype.map.call(arguments,String).join(' ').slice(0,3000));c.apply(console,arguments)}})();</script>
<script>${banner}
${js}</script>
</body>
</html>
`;
const out = lang === 'zh' ? 'index.zh.html' : 'index.html';
mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, 'dist', out), html);
console.log('built', out, (html.length / 1024 / 1024).toFixed(2), 'MB');
