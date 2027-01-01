import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTex, rnd, rr } from './util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: .5, ...o });
const metal = std({ color: '#c9ccd1', metalness: .9, roughness: .28 });
const gold = std({ color: '#d6ad52', metalness: .9, roughness: .3 });
const white = std({ color: '#f2f0ea', roughness: .6 });
const black = std({ color: '#141416', roughness: .4 });
const paper = std({ color: '#efe9da', roughness: .9 });
const glass = (c, o = .35) => std({ color: c, transparent: true, opacity: o, roughness: .05, metalness: .1, depthWrite: false });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const cyl = (r, h, m, y = 0, r2 = r, open = false) => mesh(new THREE.CylinderGeometry(r, r2, h, 24, 1, open), m, 0, y + h / 2, 0);
const box = (w, h, d, m, x = 0, y = 0, z = 0, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);

/* ---- original label art ---- */
const FONTS = ['bold 64px Georgia', '900 62px "Arial Black", Impact, sans-serif', 'italic bold 66px "Times New Roman"', 'bold 58px "Courier New"'];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function art(it, w = 256, h = 384, wrap = false) {
  return canvasTex(w, h, (x) => {
    const k = hash(it.brand) % 5;
    const g = x.createLinearGradient(0, 0, wrap ? 0 : w, h);
    g.addColorStop(0, it.c1); g.addColorStop(1, shade(it.c1, -35));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = it.c2; x.strokeStyle = it.c2;
    x.globalAlpha = .55;
    if (k === 0) for (let i = 0; i < 6; i++) { x.lineWidth = 7; x.beginPath(); for (let px = 0; px <= w; px += 8) x.lineTo(px, h * .66 + i * 18 + Math.sin(px / 30 + i) * 12); x.stroke(); }
    if (k === 1) { x.beginPath(); x.moveTo(0, h * .82); x.lineTo(w * .3, h * .55); x.lineTo(w * .5, h * .74); x.lineTo(w * .74, h * .5); x.lineTo(w, h * .8); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.beginPath(); x.arc(w * .5, h * .5, 30, 0, 7); x.fill(); }
    if (k === 2) for (let i = 0; i < 18; i++) { x.save(); x.translate(w / 2, h * .62); x.rotate(i * Math.PI / 9); x.fillRect(34, -4, 80, 8); x.restore(); }
    if (k === 3) for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(rr(0, w), rr(0, h), rr(3, 18), 0, 7); x.fill(); }
    if (k === 4) for (let i = -h; i < w; i += 44) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + 20, h); x.lineTo(i + 20 + h * .4, h * .6); x.lineTo(i + h * .4, h * .6); x.fill(); }
    x.globalAlpha = 1;
    flavourArt(x, it, w, h, wrap);
    const cw = wrap ? w / 2 : w;
    for (let n = 0; n < (wrap ? 2 : 1); n++) {
      const cx = cw * (n + .5);
      x.textAlign = 'center';
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(cx - cw * .46, h * .1, cw * .92, h * .34);
      x.strokeStyle = it.c2; x.lineWidth = 3; x.strokeRect(cx - cw * .46, h * .1, cw * .92, h * .34);
      x.fillStyle = '#fff'; x.font = FONTS[hash(it.brand) % 4];
      x.fillText(it.brand, cx, h * .25, cw * .84);
      x.font = 'bold 26px Arial'; x.fillStyle = shade(it.c2, 30); x.fillText(it.name.toUpperCase(), cx, h * .36, cw * .84);
      const thc = it.desc.match(/THC (\d+%)/);
      if (thc) { x.fillStyle = '#fff'; x.fillRect(cx - 62, h * .47, 124, 38); x.fillStyle = '#111'; x.font = 'bold 27px Arial'; x.fillText('THC ' + thc[1], cx, h * .47 + 28); }
    }
    if (!wrap) {
      x.fillStyle = '#fff'; x.fillRect(12, h - 52, 76, 40); x.fillStyle = '#000';
      for (let i = 0; i < 24; i++) x.fillRect(16 + i * 3, h - 48, rnd() < .5 ? 1 : 2, 32);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '13px Arial'; x.textAlign = 'right'; x.fillText('FICTIONAL PRODUCT · 21+', w - 10, h - 16);
    }
  }, false);
}
/* original artwork for each flavour: fruit, leaves, ice, and a shiny foil strip */
function flavourArt(x, it, w, h, wrap) {
  if (!['Vapes', 'Cannabis', 'Food & Drink', 'Nicotine', 'Alcohol'].includes(it.cat)) return;
  const n = `${it.name} ${it.desc}`.toLowerCase();
  const fruit = /melon/.test(n) ? ['#ff5d73', '#2f9e44'] : /mango|peach|sunset|citrus|orange/.test(n) ? ['#ffa62b', '#ffd86b'] : /razz|cherry|berry|rose/.test(n) ? ['#d6336c', '#ff8fab'] : /lime|apple|juniper/.test(n) ? ['#82c91e', '#d8f5a2'] : /grape|midnight|plum/.test(n) ? ['#7048e8', '#b197fc'] : /mint|menthol|ice|fjord|polar/.test(n) ? ['#74e0e0', '#e3fafc'] : null;
  const cw = wrap ? w / 2 : w;
  for (let c = 0; c < (wrap ? 2 : 1); c++) {
    const ox = cw * c, y = h * .7;
    const disc = (cx, cy, r, col) => { const g = x.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, col); g.addColorStop(1, shade(col, -70)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    const leaf = (cx, cy, len, ang) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = '#3fae4a'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .5, -len * .32, len, 0); x.quadraticCurveTo(len * .5, len * .32, 0, 0); x.fill(); x.strokeStyle = '#1f6b2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(len, 0); x.stroke(); x.restore(); };
    if (it.cat === 'Cannabis' || !fruit) { for (let i = 0; i < 7; i++) leaf(ox + cw * .5, y + 22, i === 3 ? 70 : 62 - Math.abs(3 - i) * 9, -Math.PI + i * Math.PI / 6); }
    if (fruit) {
      leaf(ox + cw * .5, y - 26, 46, -.5); disc(ox + cw * .36, y + 6, cw * .17, fruit[0]); disc(ox + cw * .64, y - 4, cw * .15, fruit[0]); disc(ox + cw * .52, y + 28, cw * .12, fruit[1]);
      for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,.85)'; const px = ox + rr(cw * .1, cw * .9), py = y + rr(-46, 52); x.beginPath(); x.moveTo(px, py - 6); x.quadraticCurveTo(px + 4, py + 3, px, py + 4); x.quadraticCurveTo(px - 4, py + 3, px, py - 6); x.fill(); }
    }
  }
  const foil = x.createLinearGradient(0, 0, w, 0); ['#ff9ff3', '#feca57', '#48dbfb', '#1dd1a1', '#ff9ff3'].forEach((c, i) => foil.addColorStop(i / 4, c));
  x.fillStyle = foil; x.fillRect(0, h * .05, w, h * .028);
}

function shade(hex, a) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, v + a)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
const faced = (w, h, d, front, side, y = 0, r = 0) => box(w, h, d, [side, side, side, side, front, front], 0, y, 0, r);
function lathe(pts, m) { return mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28), m); }
const wrapLabel = (r, h, y, it) => cyl(r, h, std({ map: art(it, 512, 256, true), roughness: .55 }), y, r, true);

const BOTTLES = {
  vodka: { pts: [[0, 0], [.042, 0], [.043, .2], [.036, .23], [.016, .25], [.015, .31], [0, .31]], lr: .0438, ly: .05, lh: .12, cap: metal, liquid: '#e8f6ff', glass: '#cfe8ff' },
  tequila: { pts: [[0, 0], [.05, 0], [.058, .03], [.058, .12], [.03, .19], [.017, .21], [.017, .26], [0, .26]], lr: .059, ly: .035, lh: .08, cap: std({ color: '#a8743c' }), liquid: '#d9a13f', glass: '#fff1c9' },
  whiskey: { pts: [[0, 0], [.05, 0], [.05, .17], [.042, .19], [.018, .21], [.018, .27], [0, .27]], lr: .0508, ly: .04, lh: .11, cap: black, liquid: '#96480d', glass: '#ffe0b0' },
  wine: { pts: [[0, 0], [.038, 0], [.039, .19], [.028, .23], [.015, .26], [.014, .32], [0, .32]], lr: .0398, ly: .06, lh: .1, cap: std({ color: '#6b0f1a', metalness: .5 }), liquid: '#2a040b', glass: '#1d4a2a' },
};

export function makeModel(it) {
  const g = new THREE.Group();
  const lab = () => std({ map: art(it), roughness: .5 });
  const side = std({ color: it.c1, roughness: .55 });
  const add = (...o) => g.add(...o);
  switch (it.model) {
    case 'pack':
      add(faced(.058, .09, .024, lab(), side, 0, .002), box(.0592, .0016, .0252, gold, 0, .068));
      for (let i = 0; i < 3; i++) { add(mesh(new THREE.CylinderGeometry(.0042, .0042, .03, 8), paper, -.016 + i * .01, .097 + i * .004, 0)); add(mesh(new THREE.CylinderGeometry(.0043, .0043, .009, 8), std({ color: '#c98a45' }), -.016 + i * .01, .114 + i * .004, 0)); }
      break;
    case 'cigar': {
      const leaf = std({ color: it.c1, roughness: .85 });
      add(cyl(.011, .13, leaf, 0, .0095), mesh(new THREE.SphereGeometry(.011, 12, 8), leaf, 0, .13, 0), wrapLabel(.0115, .022, .085, it), cyl(.0114, .003, gold, .083), cyl(.0114, .003, gold, .107));
      break;
    }
    case 'vape':
      add(box(.045, .095, .024, lab(), 0, 0, 0, .011), box(.03, .012, .016, black, 0, .095, 0, .004), box(.02, .016, .011, black, 0, .106, 0, .004), box(.012, .003, .002, std({ color: it.c2, emissive: it.c2, emissiveIntensity: 2 }), 0, .006, .012));
      break;
    case 'tin':
      { const t = new THREE.Group(); t.add(cyl(.036, .022, std({ color: it.c1, metalness: .5 }), 0), cyl(.0365, .004, metal, .016)); const top = mesh(new THREE.CircleGeometry(.033, 32), lab(), 0, .0222, 0); top.rotation.x = -Math.PI / 2; t.add(top); t.rotation.x = 1.25; t.position.set(0, .036, 0); add(t); }
      break;
    case 'blister':
      add(faced(.055, .085, .012, lab(), side, 0, .003));
      for (let i = 0; i < 6; i++) add(box(.015, .012, .006, white, -.011 + (i % 2) * .022, .006 + Math.floor(i / 2) * .016, .008, .002));
      break;
    case 'jar': {
      add(cyl(.043, .085, glass('#dff', .22), 0), cyl(.045, .022, black, .085), wrapLabel(.0436, .036, .018, it));
      const bud = [std({ color: '#4d7a2e', roughness: 1 }), std({ color: '#6f8f3a', roughness: 1 }), std({ color: '#7b5a86', roughness: 1 })];
      for (let i = 0; i < 26; i++) add(mesh(new THREE.IcosahedronGeometry(rr(.009, .015), 0), bud[i % 3], rr(-.024, .024), rr(.012, .072), rr(-.024, .024)));
      break;
    }
    case 'preroll': {
      add(cyl(.017, .15, glass('#fff', .18), 0), cyl(.0185, .022, std({ color: it.c1, metalness: .4 }), .15), wrapLabel(.0174, .05, .035, it));
      add(cyl(.0085, .1, paper, .03, .0055), cyl(.0058, .024, std({ color: '#c9a36b' }), .006));
      break;
    }
    case 'pouch': case 'bag': {
      const w = .09, h = .12;
      add(box(w, h, .03, [side, side, side, side, lab(), lab()], 0, 0, 0, 0), box(w + .004, .01, .006, metal, 0, h), box(w + .004, .008, .008, side, 0, -.004));
      break;
    }
    case 'bar':
      add(faced(.065, .14, .014, lab(), side, 0, .002), box(.066, .006, .016, gold, 0, .14));
      break;
    case 'resin':
      add(cyl(.034, .036, glass('#fff', .25), 0), cyl(.028, .014, std({ color: '#e8a020', emissive: '#7a3d00', roughness: .1 }), .003), cyl(.036, .016, black, .036), wrapLabel(.0343, .02, .012, it));
      { const t = mesh(new THREE.CircleGeometry(.033, 32), lab(), 0, .0522, 0); t.rotation.x = -Math.PI / 2; add(t); }
      break;
    case 'cart':
      add(faced(.045, .12, .02, lab(), side, 0, .002));
      { const c = new THREE.Group(); c.add(cyl(.0085, .012, gold, 0), cyl(.0075, .04, std({ color: '#e59b18', emissive: '#6b3500', roughness: .1 }), .012), cyl(.009, .042, glass('#fff', .3), .012), cyl(.0088, .006, metal, .054), box(.012, .018, .008, black, 0, .06, 0, .003)); c.position.set(.038, 0, .006); add(c); }
      break;
    case 'pen':
      add(cyl(.012, .1, std({ color: it.c1, metalness: .85, roughness: .2 }), 0), cyl(.0122, .02, black, .04), cyl(.01, .03, glass('#fff', .35), .1), cyl(.006, .024, std({ color: '#e8a020', emissive: '#8a4a00' }), .103), cyl(.008, .022, black, .13, .011), box(.006, .012, .003, std({ color: it.c2, emissive: it.c2, emissiveIntensity: 2 }), 0, .02, .012));
      break;
    case 'beer': {
      const gl = std({ color: it.id === 'stout' ? '#1a0e06' : '#7a430c', roughness: .08, metalness: .25 });
      add(lathe([[0, 0], [.031, 0], [.032, .13], [.028, .155], [.013, .19], [.012, .23], [0, .23]], gl), wrapLabel(.0327, .07, .04, it), cyl(.0145, .012, gold, .226), wrapLabel(.0137, .022, .19, it));
      break;
    }
    case 'can':
      add(cyl(.031, .12, std({ map: art(it, 512, 384, true), metalness: .45, roughness: .28 }), .005, .031, true), cyl(.027, .006, metal, 0, .031), cyl(.031, .007, metal, .125, .027), box(.012, .002, .018, metal, 0, .131));
      break;
    case 'bottle': {
      const b = BOTTLES[it.shape], top = b.pts[b.pts.length - 2][1];
      const liq = lathe(b.pts.map(([r, y]) => [r * .88, Math.min(y, top * .72) + .006]), std({ color: b.liquid, roughness: .1, metalness: .2 }));
      add(liq, lathe(b.pts, glass(b.glass, .34)), wrapLabel(b.lr, b.lh, b.ly, it), cyl(.0185, .03, b.cap, top - .006));
      break;
    }
    case 'cocktail': {
      const liq = std({ color: it.c1, emissive: it.c1, emissiveIntensity: .25, roughness: .15 });
      if (it.id === 'mule') add(cyl(.037, .09, std({ color: '#c87f4a', metalness: .9, roughness: .3 }), 0, .033), cyl(.034, .004, liq, .09), mesh(new THREE.TorusGeometry(.022, .005, 8, 18, Math.PI), std({ color: '#c87f4a', metalness: .9 }), .037, .045, 0).rotateZ(-Math.PI / 2));
      else add(cyl(.03, .004, glass('#fff', .5), 0), cyl(.004, .07, glass('#fff', .5), .004), lathe([[.004, .074], [.048, .13]], glass('#fff', .28)), lathe([[0, .076], [.004, .076], [.04, .12], [0, .12]], liq));
      add(mesh(new THREE.SphereGeometry(.009, 10, 8), std({ color: '#c1121f' }), .012, it.id === 'mule' ? .097 : .122, 0));
      const s = mesh(new THREE.CylinderGeometry(.0025, .0025, .12, 6), std({ color: it.c2 }), -.012, .125, 0); s.rotation.z = .35; add(s);
      break;
    }
    case 'baggie':
      add(box(.06, .075, .014, glass('#fff', .28), 0, 0, 0, .006), box(.064, .008, .006, std({ color: it.c2 }), 0, .065), mesh(new THREE.SphereGeometry(.022, 16, 10), white, 0, .016, 0));
      g.children[2].scale.set(1.1, .65, .25);
      break;
    case 'blotter': {
      const t = canvasTex(256, 256, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = `hsl(${(i * 30 + j * 45) % 360},85%,${55 + (i + j) % 2 * 10}%)`; x.fillRect(i * 32, j * 32, 32, 32); x.strokeStyle = '#fff'; x.setLineDash([3, 3]); x.strokeRect(i * 32, j * 32, 32, 32); } x.fillStyle = '#fff'; x.beginPath(); x.moveTo(128, 50); x.lineTo(200, 180); x.lineTo(56, 180); x.fill(); }, false);
      add(box(.08, .08, .002, std({ map: t }), 0, .01));
      break;
    }
    case 'mush':
      for (let i = 0; i < 5; i++) { const x = (i - 2) * .018, h = rr(.035, .075); add(mesh(new THREE.CylinderGeometry(.005, .008, h, 8), paper, x, h / 2, rr(-.01, .01))); const c = mesh(new THREE.SphereGeometry(rr(.014, .022), 14, 8, 0, 7, 0, 1.6), std({ color: it.c1 }), x, h - .004, g.children[g.children.length - 1].position.z); add(c); }
      break;
    case 'hearts':
      add(box(.06, .075, .014, glass('#fff', .25), 0, 0, 0, .006), box(.064, .008, .006, std({ color: it.c1 }), 0, .065));
      for (let i = 0; i < 5; i++) { const m = std({ color: ['#ff6fb5', '#6fd0ff', '#ffd166'][i % 3] }); const x = -.018 + i * .009, y = .016 + (i % 2) * .014; add(mesh(new THREE.SphereGeometry(.0065, 8, 6), m, x - .004, y, 0), mesh(new THREE.SphereGeometry(.0065, 8, 6), m, x + .004, y, 0), mesh(new THREE.ConeGeometry(.0092, .012, 8), m, x, y - .008, 0).rotateZ(Math.PI)); }
      break;
    case 'vial':
      add(cyl(.02, .05, glass('#cfefff', .35), 0), cyl(.017, .03, glass('#eaffff', .6), .004), cyl(.014, .012, metal, .05), cyl(.012, .008, std({ color: it.c2 }), .062), wrapLabel(.0204, .024, .01, it));
      break;
    case 'pills': case 'rx': {
      const body = std({ color: it.model === 'rx' ? it.c1 : it.c1, transparent: true, opacity: .72, roughness: .15 });
      add(cyl(.031, .075, body, 0), cyl(.034, .02, white, .075), wrapLabel(.0314, .042, .014, it));
      for (let i = 0; i < 4; i++) add(mesh(new THREE.CapsuleGeometry(.005, .009, 4, 8), std({ color: it.c2 }), .045 + rr(0, .02), .005, rr(-.02, .02)).rotateZ(1.57));
      break;
    }
    case 'hoagie': {
      const bread = std({ color: '#d6994a', roughness: .8 }), loaf = (y, s) => { const o = mesh(new THREE.CapsuleGeometry(.026, .14, 6, 12), bread, 0, y, 0); o.rotation.z = Math.PI / 2; o.scale.set(s, 1, 1.15); return o; };
      add(loaf(.03, .6), loaf(.085, .8));
      for (let i = 0; i < 16; i++) add(box(.024, .007, .05, std({ color: ['#4f9d2f', '#d9482b', '#f2d58a', '#b0355a'][i % 4] }), -.085 + i * .0113, .048 + (i % 3) * .006, .004));
      add(box(.07, .05, .068, std({ color: it.c1 }), -.055, .02, 0, .012));
      break;
    }
    case 'pretzel': {
      const dough = std({ color: '#a8632a', roughness: .6 }), loop = (x, y, r, arc, rz) => { const o = mesh(new THREE.TorusGeometry(r, .012, 10, 26, arc), dough, x, y, 0); o.rotation.z = rz; return o; };
      add(loop(-.032, .075, .034, 5.4, .2), loop(.032, .075, .034, 5.4, 3.9), loop(0, .062, .062, Math.PI * 1.15, -3.38));
      for (let i = 0; i < 26; i++) add(box(.004, .004, .004, white, rr(-.06, .06), rr(.04, .11), .012));
      break;
    }
    case 'fish': {
      const skin = std({ color: it.c1, metalness: it.id === 'goldfishy' ? .8 : .3, roughness: .35 }), belly = std({ color: it.c2, roughness: .4 }), eye = std({ color: '#111' });
      const trunk = mesh(new THREE.SphereGeometry(.05, 16, 12), skin, 0, .06, 0); trunk.scale.set(1.8, 1, .55);
      const under = mesh(new THREE.SphereGeometry(.044, 14, 10), belly, .004, .045, 0); under.scale.set(1.7, .75, .56);
      const tail = mesh(new THREE.ConeGeometry(.04, .06, 4), skin, -.11, .06, 0); tail.rotation.z = -Math.PI / 2; tail.scale.z = .3;
      const fin = mesh(new THREE.ConeGeometry(.02, .035, 4), skin, -.01, .115, 0); fin.scale.z = .3;
      add(trunk, under, tail, fin, mesh(new THREE.SphereGeometry(.008, 8, 6), eye, .06, .07, .026));
      if (it.id === 'swordfish') { const bill = mesh(new THREE.ConeGeometry(.008, .1, 6), skin, .13, .065, 0); bill.rotation.z = -Math.PI / 2; add(bill); }
      break;
    }
    case 'ironpoop': {
      const iron = std({ color: it.c1, metalness: .9, roughness: .35 });
      [[.055, .02], [.042, .048], [.028, .072]].forEach(([r, y]) => { const ring = mesh(new THREE.TorusGeometry(r * .7, r * .45, 10, 20), iron, 0, y, 0); ring.rotation.x = Math.PI / 2; add(ring); });
      add(mesh(new THREE.ConeGeometry(.018, .04, 10), iron, .004, .105, 0));
      break;
    }
    case 'portalgun': {
      const shell = std({ color: it.c1, metalness: .6, roughness: .35 }), lamp = std({ color: it.c2, emissive: it.c2, emissiveIntensity: 1.6 }), dark = std({ color: '#1b1b22', roughness: .7 });
      const coil = mesh(new THREE.TorusGeometry(.028, .007, 8, 18), lamp, .085, .07, 0); coil.rotation.y = Math.PI / 2;
      add(box(.13, .06, .055, shell, 0, .07, 0, .014), box(.035, .08, .032, dark, -.035, .005, 0, .006), coil, mesh(new THREE.SphereGeometry(.02, 10, 8), lamp, -.01, .112, 0), cyl(.012, .02, dark, .096));
      coil.position.x = .085;
      break;
    }
    case 'hammer': {
      const iron = std({ color: it.c1, metalness: .85, roughness: .35 }), gold = std({ color: it.c2, metalness: .9, roughness: .3 }), grip = std({ color: '#5a3a22', roughness: .8 });
      add(cyl(.012, .1, grip, -.01), box(.11, .064, .064, iron, 0, .12, 0, .008), box(.014, .068, .068, gold, -.04, .12, 0, .004), box(.014, .068, .068, gold, .04, .12, 0, .004), mesh(new THREE.TorusGeometry(.012, .003, 6, 12), gold, 0, -.012, 0));
      break;
    }
    case 'webs': {
      const band = std({ color: it.c1, metalness: .8, roughness: .3 }), lamp = std({ color: it.c2, emissive: it.c2, emissiveIntensity: 1.6 });
      for (const x of [-.04, .04]) { const ring = mesh(new THREE.TorusGeometry(.026, .009, 8, 18), band, x, .05, 0); ring.rotation.x = Math.PI / 2; add(ring, box(.018, .016, .038, band, x, .056, .026, .004), mesh(new THREE.SphereGeometry(.006, 8, 6), lamp, x, .056, .048)); }
      break;
    }
    case 'root': {
      const skin = std({ color: '#5a7a3a', emissive: '#8fe04a', emissiveIntensity: .8 });
      for (let i = 0; i < 5; i++) { const o = mesh(new THREE.ConeGeometry(.016 - i * .0015, .1, 8), skin, (i - 2) * .014, .05 + (i % 2) * .02, 0); o.rotation.z = (i - 2) * -.3 + Math.PI; add(o); }
      add(mesh(new THREE.SphereGeometry(.03, 12, 10), skin, 0, .11, 0));
      break;
    }
    case 'robot': {
      const metal = std({ color: it.c1, metalness: .7, roughness: .3 }), red = std({ color: '#ff2222', emissive: '#ff1010', emissiveIntensity: 2 });
      add(cyl(.02, .09, metal, 0), box(.07, .055, .055, metal, 0, .09, 0, .01), box(.014, .014, .008, red, -.017, .118, .028), box(.014, .014, .008, red, .017, .118, .028), box(.036, .006, .008, red, 0, .102, .028), mesh(new THREE.CylinderGeometry(.003, .003, .03, 6), metal, 0, .16, 0), mesh(new THREE.SphereGeometry(.007, 8, 6), red, 0, .177, 0));
      break;
    }
    case 'gun': {
      const body = std({ color: it.c1, metalness: .7, roughness: .35 }), trim = std({ color: it.c2, metalness: .8, roughness: .3 }), long = it.id === 'boomstick';
      add(box(.028, .036, long ? .24 : .13, body, 0, .075, long ? -.04 : -.005, .006), box(.026, .085, .036, body, 0, 0, .036, .006), box(.01, .008, .012, trim, 0, .111, long ? -.15 : -.062), box(.006, .028, .038, trim, 0, .048, .004));
      add(mesh(new THREE.CylinderGeometry(long ? .013 : .008, long ? .013 : .008, long ? .1 : .03, 10), trim, 0, .093, long ? -.2 : -.082).rotateX(Math.PI / 2));
      if (it.id === 'buzzsmg') add(box(.022, .08, .026, trim, 0, .002, -.03, .004));
      if (it.gun?.beam) {   // the lair's toys: a glowing core, rings and a fatter barrel
        const core = std({ color: it.gun.beam, emissive: it.gun.beam, emissiveIntensity: 1.8 });
        add(box(.034, .012, .12, core, 0, .098, -.01, .004), mesh(new THREE.SphereGeometry(.018, 10, 8), core, 0, .093, -.13));
        for (const z of [-.085, -.105]) add(mesh(new THREE.TorusGeometry(.016, .004, 6, 14), core, 0, .093, z));
      }
      break;
    }
    case 'water':
      add(lathe([[0, 0], [.032, 0], [.033, .14], [.028, .16], [.012, .19], [.012, .205], [0, .205]], glass('#bfe6ff', .45)), wrapLabel(.0336, .055, .055, it), cyl(.0135, .018, std({ color: it.c2 }), .2));
      break;
    case 'cup':
      add(cyl(.042, .11, std({ map: art(it, 512, 256, true) }), 0, .03), cyl(.044, .01, white, .11), mesh(new THREE.CylinderGeometry(.004, .004, .08, 8), std({ color: it.c2 }), .01, .15, 0));
      break;
    case 'popcorn': {
      const t = canvasTex(256, 64, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fff6e0' : '#d7263d'; x.fillRect(i * 16, 0, 16, 64); } }, false);
      add(cyl(.065, .13, std({ map: t }), 0, .045, true));
      for (let i = 0; i < 40; i++) add(mesh(new THREE.IcosahedronGeometry(rr(.012, .018), 0), std({ color: '#ffe9a8' }), rr(-.045, .045), rr(.12, .155), rr(-.045, .045)));
      break;
    }
    case 'burger': {
      const bun = std({ color: '#d99a45', roughness: .7 }), dome = mesh(new THREE.SphereGeometry(.055, 20, 10, 0, 7, 0, 1.57), bun, 0, .055, 0); dome.scale.y = .65;
      add(cyl(.055, .018, bun, 0), cyl(.058, .012, std({ color: '#4a2410' }), .018), box(.085, .005, .085, std({ color: '#ffb703' }), 0, .03), cyl(.062, .008, std({ color: '#4f9d2f' }), .035), cyl(.056, .012, std({ color: '#4a2410' }), .043), dome);
      break;
    }
    default:
      add(faced(.11, .08, .04, lab(), side, 0, .006));
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

const cache = {};
export const model = (it) => (cache[it.id] || (cache[it.id] = makeModel(it))).clone();

/* small studio renderer used for inventory icons and product inspection */
export function createStudio() {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(160, 160, false); r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight('#fff2e0', 2); key.position.set(1, 2, 2);
  const rim = new THREE.DirectionalLight('#8fb4ff', 2.5); rim.position.set(-2, 1, -1.5);
  scene.add(key, rim);
  const cam = new THREE.PerspectiveCamera(28, 1, .01, 10);
  let current = null;
  function show(it) {
    if (current) scene.remove(current);
    const pivot = new THREE.Group(), m = model(it);
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    m.position.sub(c); pivot.add(m); scene.add(pivot); current = pivot;
    const d = Math.max(s.x, s.y, s.z) * 2.35;
    cam.position.set(0, d * .18, d); cam.lookAt(0, 0, 0);
    return pivot;
  }
  const icons = {};
  return {
    canvas,
    icon(it) {
      if (icons[it.id]) return icons[it.id];
      r.setSize(160, 160, false); show(it).rotation.y = -.45; r.render(scene, cam);
      return (icons[it.id] = canvas.toDataURL());
    },
    spin(it, angle) { if (!this.p || this.id !== it.id) { r.setSize(420, 420, false); this.p = show(it); this.id = it.id; } this.p.rotation.y = angle; r.render(scene, cam); },
    reset() { this.p = null; },
  };
}
