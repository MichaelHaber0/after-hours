import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, define: { __NET_URL__: JSON.stringify(process.env.NET_URL ?? 'wss://world-production-838502fb.up.railway.app') }, minify: true, loader: { '.jpg': 'dataurl' }, format: 'iife', write: false, target: 'es2022' });
const css = readFileSync('src/style.css', 'utf8');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/after-hours.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="After Hours"><meta name="theme-color" content="#05060a"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="manifest.webmanifest"><title>After Hours</title><meta name="claude:search" content="A first-person open-world life sim in 3D, rated 18+. Explore a small town at night, shop, drive, watch films, talk to locals and manage money and needs. Effects are game fiction.">
<style>${css}</style></head>
<body><canvas id="game"></canvas>
<div id="hud"><div id="loc"></div><div id="cash"></div><div id="chips"></div><div id="bars"></div><div id="cross"></div><div id="prompt" style="display:none"></div><div id="held"></div></div>
<div id="toasts" style="pointer-events:none;z-index:5;position:fixed"></div><div id="modal"></div><div id="fade" style="white-space:pre-line;z-index:6"></div>
<script>(function(){var h='4-20.duckdns.org';try{if(location.protocol==='http:'&&location.hostname===h){var d={},n=0;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf('afterhours')===0){d[k]=localStorage.getItem(k);n++}}location.replace('https://'+h+location.pathname+location.search+(n?'#move='+encodeURIComponent(JSON.stringify(d)):''))}else if(location.hash.indexOf('#move=')===0){var m=JSON.parse(decodeURIComponent(location.hash.slice(6)));for(var j in m)if(j.indexOf('afterhours')===0&&localStorage.getItem(j)===null)localStorage.setItem(j,m[j]);history.replaceState(null,'',location.pathname+location.search)}}catch(e){}})();</script>
<script>${r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
console.log('built', (r.outputFiles[0].text.length / 1024 | 0) + 'KB');
