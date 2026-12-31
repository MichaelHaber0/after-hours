/* uaua: a big roadside market and fuel stop. The name, mark, colours and layout are this game's own. */
import * as THREE from 'three';
import { G, rr, mat, bake, boxGeo, Frame, textPlane, canvasTex } from './util.js';
import { ITEMS } from './catalog.js';

const TEAL = '#0e6f74', DEEP = '#094a4e', CREAM = '#fff4dc', ORANGE = '#ff8a1f';
export const MENU = ['hoagie_it', 'hoagie_turkey', 'mac', 'pretzel', 'smoothie', 'coffee'];

function art(w, h, pxw, pxh, draw, lit = true) {
  const t = canvasTex(pxw, pxh, draw, false);
  const m = lit ? new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7 });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
/* the mark: a lowercase word in a rounded badge with a little rising sun */
function logo(w, h) {
  return art(w, h, 512, Math.round(512 * h / w), (x, cw, ch) => {
    x.fillStyle = TEAL; x.beginPath(); x.roundRect(4, 4, cw - 8, ch - 8, ch * .3); x.fill();
    x.lineWidth = ch * .045; x.strokeStyle = CREAM; x.stroke();
    x.fillStyle = ORANGE; x.beginPath(); x.arc(cw / 2, ch * .3, ch * .13, Math.PI, 0); x.fill();
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i + .5) * Math.PI / 5; x.strokeStyle = ORANGE; x.lineWidth = ch * .035; x.beginPath(); x.moveTo(cw / 2 + Math.cos(a) * ch * .17, ch * .3 + Math.sin(a) * ch * .17); x.lineTo(cw / 2 + Math.cos(a) * ch * .23, ch * .3 + Math.sin(a) * ch * .23); x.stroke(); }
    x.fillStyle = CREAM; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 ${ch * .56}px "Arial Rounded MT Bold", "Varela Round", system-ui, sans-serif`;
    x.fillText('uaua', cw / 2, ch * .8, cw * .84);
  });
}
function card(w, h, lines, { bg = DEEP, color = CREAM, accent = ORANGE } = {}) {
  return art(w, h, 512, Math.round(512 * h / w), (x, cw, ch) => {
    x.fillStyle = bg; x.fillRect(0, 0, cw, ch); x.fillStyle = accent; x.fillRect(0, 0, cw, ch * .08);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((s, i) => { x.fillStyle = i ? color : accent; x.font = `${i ? 600 : 900} ${Math.min(ch / (lines.length + 1) * .82, cw * .1)}px system-ui, Arial`; x.fillText(s, cw / 2, ch * .08 + ch * .92 * (i + .5) / lines.length, cw * .94); });
  });
}

export function buildUaua({ building, shelf, counter, staff, stock, place, restroom, M, scene }) {
  const put = (m, F, x, y, z, ry = 0) => { m.applyMatrix4(F.mtx(x, y, z, ry)); scene.add(m); return m; };
  const teal = mat(TEAL, { rough: .4 }), deep = mat(DEEP, { rough: .5 }), cream = mat(CREAM, { rough: .5 }), orange = mat(ORANGE, { rough: .45 });
  const glow = mat('#fffaf0', { emissive: '#fff3dc', ei: 1 }), stone = mat('#8d857a', { map: 'brick', rough: 1 }), black = mat('#15171a', { rough: .5 }), bollard = mat('#f2c230', { rough: .4 });

  /* ---------- the forecourt ---------- */
  let F = new Frame(83, 0, -15);
  F.box(0, .016, -.2, 31, .02, 19, M.walk);
  /* canopy */
  F.box(0, 5.15, 0, 23, .75, 9.5, teal); F.box(0, 4.73, 0, 22.4, .09, 9, cream); F.box(0, 5.56, 0, 23.3, .08, 9.8, orange);
  for (const x of [-7.2, 0, 7.2]) for (const z of [-2.4, 2.4]) F.box(x, 4.66, z, 1.5, .05, .7, glow);
  F.light(-6, 4.3, 0, '#fff6e2', 24, 15); F.light(6, 4.3, 0, '#fff6e2', 24, 15);
  for (const z of [4.77, -4.77]) put(logo(2.2, .72), F, 0, 5.15, z, z > 0 ? 0 : Math.PI);
  for (const x of [-11.52, 11.52]) put(logo(2.2, .72), F, x, 5.15, 0, x > 0 ? Math.PI / 2 : -Math.PI / 2);
  let num = 0;
  for (const x of [-7.2, 0, 7.2]) {
    F.box(x, .1, 0, 1.5, .2, 6.6, mat('#b9b6ae', { map: 'concrete' }));
    F.cyl(x, 2.45, 0, .2, 4.6, cream); F.box(x, .75, 0, .5, 1.5, .5, stone); F.solid(x, 2, 0, .5, 4, .5);
    for (const z of [-3.05, 3.05]) { F.cyl(x, .65, z, .09, .9, bollard); F.solid(x, .6, z, .22, 1.2, .22); }
    for (const z of [-1.7, 1.7]) {
      F.box(x, 1.05, z, .9, 1.7, .6, cream, true); F.box(x, 2.0, z, .94, .2, .64, teal); F.box(x, .42, z, .93, .34, .63, deep);
      for (const s of [-1, 1]) {
        num++;
        put(card(.6, .42, [`PUMP ${num}`, 'PAY HERE OR INSIDE', 'UNLEADED  3.19', 'PREMIUM  3.89']), F, x + s * .456, 1.45, z, s * Math.PI / 2);
        F.box(x + s * .49, .98, z - .14, .08, .24, .1, black); F.box(x + s * .49, .98, z + .14, .08, .24, .1, orange);
        bake(new THREE.TorusGeometry(.34, .022, 6, 16, Math.PI), black, F.mtx(x + s * .5, .9, z, s * Math.PI / 2, 0, Math.PI));
        F.use(x + s * 1.0, 1.2, z, () => G.api.fuelLabel(), () => G.api.refuel(), 2.2);
      }
    }
    for (const z of [-.75, .75]) { F.box(x, .55, z, .42, .7, .42, deep, true); F.box(x, .93, z, .46, .06, .46, orange); }
  }
  /* price sign by the road */
  const P = new Frame(97.6, 0, -6.6);
  for (const s of [-1.05, 1.05]) P.box(s, 2.2, 0, .18, 4.4, .18, M.steel); P.solid(0, 1.5, 0, 2.3, 3, .3);
  for (const ry of [0, Math.PI]) { put(logo(2.6, 1.15), P, 0, 5.05, ry ? -.11 : .11, ry); put(card(2.4, 2.1, ['UNLEADED  3.19', 'PLUS  3.55', 'PREMIUM  3.89', 'DIESEL  3.99', 'FRESH HOAGIES']), P, 0, 3.35, ry ? -.11 : .11, ry); }
  P.box(0, 4.0, 0, 2.6, 3.4, .18, deep);

  /* ---------- the store ---------- */
  F = building({ name: 'uaua', signText: ' ', x: 83, z: -27, w: 26, d: 18, h: 4.6, wall: mat('#a5573c', { map: 'brick' }), inner: mat('#f3ead6'), color: ORANGE, lightColor: '#fff6e6' });
  put(logo(5.2, 1.5), F, 0, 4.55, .5);
  F.box(0, 4.55, .2, 6, 1.75, .45, deep);
  F.box(0, 3.45, .5, 26.2, .16, 1.1, teal); F.box(0, 3.36, 1.02, 26.2, .08, .08, orange);
  for (const s of [-1, 1]) { F.box(s * 7.1, .32, .05, 11.8, .62, .14, stone); for (const x of [13, 8.6, 4.4]) F.box(s * x, 1.75, .02, .34, 3.5, .34, stone); }
  put(card(2.2, .7, ['OPEN 24 HOURS', 'coffee · hoagies · fuel']), F, -4.3, 2.55, .06);
  put(card(2.2, .7, ['BUILT TO ORDER', 'touch the screen inside']), F, 4.3, 2.55, .06);
  for (const x of [-11, -8, -5, 5, 8, 11]) { F.cyl(x, .5, 1.7, .11, 1, bollard); F.solid(x, .5, 1.7, .26, 1, .26); }
  for (const x of [-12.2, -9.4, -6.6, 6.6, 9.4, 12.2]) F.box(x, .03, 3.6, .14, .012, 3, cream);
  F.box(-11.6, .65, .75, 1.6, 1.3, .8, cream, true); put(card(1.4, .6, ['ICE', 'fresh bags'], { bg: '#1d6fb8' }), F, -11.6, .85, 1.16);
  F.box(11.6, .7, .7, 1.4, 1.4, .7, black, true); for (const x of [11.2, 11.6, 12]) F.cyl(x, 1.6, .7, .17, .5, cream);
  F.use(-2.4, 1, .8, () => G.api.cansLabel(), () => G.api.cashCans(), 2.2); F.cyl(-2.4, .55, .7, .3, 1.1, teal); F.solid(-2.4, .55, .7, .6, 1.1, .6);
  F.box(2.4, .55, .7, .6, 1.1, .5, mat('#1d6fb8'), true);
  /* floor inlay and ceiling light panels */
  F.box(0, .065, -5.4, 24.8, .006, .5, teal); F.box(0, .066, -5.75, 24.8, .006, .12, orange);
  for (const x of [-8.5, -2.8, 2.8, 8.5]) for (const z of [-3.5, -8.5, -13.5]) F.box(x, 4.52, z, 2.2, .05, .55, glow);
  F.box(0, 3.9, -17.68, 25.4, .9, .06, teal); F.box(0, 3.4, -17.67, 25.4, .12, .06, orange);
  F.light(-7, 3.6, -9, '#fff4e0', 16, 17); F.light(7, 3.6, -11, '#fff4e0', 16, 17);
  const hang = (text, x, z) => { for (const ry of [0, Math.PI]) put(card(2, .48, [text]), F, x, 3.55, z + (ry ? -.02 : .02), ry); F.box(x - .8, 4.15, z, .02, .8, .02, black); F.box(x + .8, 4.15, z, .02, .8, .02, black); };

  F.box(0, 4.565, -9, 25.5, .02, 17.6, mat('#d8d0bd', { emissive: '#d8d0bd', ei: .32 }));
  /* drink coolers down the left wall */
  const drinks = stock('gas', (i) => i.use === 'drink' && i.id !== 'coffee' && i.id !== 'smoothie');
  /* stocked to look full: the same lines repeat along the shelf */
  const fill_ = (list, n, k = 0) => Array.from({ length: n }, (_, i) => list[(i + k) % list.length]);
  shelf(F, -12.3, -9.4, Math.PI / 2, fill_(drinks, 15), { tiers: 3, fridge: true, shop: 'gas', slot: .8 });
  hang('DRINKS', -10.6, -9.4);
  /* snack aisles */
  const snacks = stock('gas', (i) => i.use !== 'drink' && i.cat !== 'Nicotine' && !MENU.includes(i.id));
  for (const [x, ry] of [[-7.4, -Math.PI / 2], [-6.84, Math.PI / 2], [-3.6, -Math.PI / 2], [-3.04, Math.PI / 2]]) shelf(F, x, -9.6, ry, fill_(snacks, 12, Math.round(x * 3) + 30), { tiers: 2, shop: 'gas', slot: .66 });
  hang('SNACKS', -5.2, -7);
  /* checkout */
  counter(F, -7.6, -3.3, 4.6, Math.PI, 'Pay the cashier', 'gas', 'clerk', 'Hank');
  staff('clerk', F, -9.4, -2.4, Math.PI, { name: 'Dana', shop: 'gas' });
  shelf(F, -10.6, -.75, Math.PI, stock('gas', (i) => i.cat === 'Nicotine'), { tiers: 2, shop: 'gas', slot: .55 });
  for (const x of [-6.6, -8.8]) { F.box(x, 1.25, -3.3, .34, .28, .26, black); put(card(.3, .2, ['uaua', 'TOTAL']), F, x, 1.28, -3.44, Math.PI); }
  hang('CHECKOUT', -7.6, -3.9);
  F.box(-12.3, .9, -2.9, .7, 1.8, .7, mat('#2c5fa8'), true); put(card(.55, .5, ['ATM', 'cash']), F, -11.94, 1.35, -2.9, Math.PI / 2);
  restroom(F, -10.4, -16.4);

  /* coffee bar along the right wall */
  F.box(12.35, .5, -5.6, .9, 1, 7.4, M.wood, true); F.box(12.3, 1.03, -5.6, 1.05, .06, 7.5, M.counterTop);
  F.box(12.78, 2.35, -5.6, .06, .9, 7.4, deep);
  put(card(5.4, .75, ['COFFEE BAR', 'brewed all day · any size']), F, 12.72, 2.4, -5.6, -Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const z = -2.6 - i * .9, c = ['#3a2012', '#5a3418', '#2a160c', '#7a4a22', '#c9a06a', '#e8dcc0'][i];
    F.cyl(12.45, 1.35, z, .17, .55, M.steel); F.cyl(12.45, 1.68, z, .1, .1, black); F.box(12.24, 1.22, z, .12, .05, .05, black);
    put(card(.3, .2, [['HOUSE', 'DARK', 'BOLD', 'HAZEL', 'VANILLA', 'DECAF'][i]], { bg: c }), F, 12.27, 1.45, z, -Math.PI / 2);
    for (let k = 0; k < 3; k++) F.cyl(12.0, 1.11 + k * .05, z + .3, .055, .09, cream, .04);
  }
  F.box(12.3, 1.45, -8.7, .7, .8, .8, black); put(card(.6, .5, ['LATTE', 'CAPPUCCINO', 'MOCHA']), F, 11.93, 1.55, -8.7, -Math.PI / 2);
  F.use(11.7, 1.3, -5, 'Pour a coffee  ·  $2', () => G.api.coffee(), 2.6);
  hang('COFFEE', 10.4, -5.6);
  /* bakery and pretzel case */
  F.box(7.3, .45, -6, 2.8, .9, 1.1, M.wood, true); F.box(7.3, 1.6, -6, 2.8, .06, 1.1, teal);
  for (const s of [-1.37, 1.37]) F.box(7.3 + s, 1.25, -6, .06, .7, 1.1, M.steel);
  F.box(7.3, 1.25, -5.48, 2.7, .66, .02, mat('#cfe8ff', { opacity: .12, rough: .05 }));
  for (let i = 0; i < 10; i++) bake(new THREE.TorusGeometry(.11, .032, 6, 14), mat('#a8632a', { rough: .6 }), F.mtx(6.25 + (i % 5) * .5, .95, -5.75 - Math.floor(i / 5) * .45, i, -Math.PI / 2));
  for (let i = 0; i < 5; i++) { F.cyl(6.3 + i * .5, 1.02, -6.45, .1, .08, mat(['#e8a0b8', '#6b3b1a', '#f2d58a', '#a8632a', '#fff1dc'][i])); }
  put(card(1.6, .34, ['FRESH BAKED PRETZELS']), F, 7.3, 1.82, -5.46);

  /* touch screens: where you order */
  const screen = (x) => {
    F.box(x, .6, -10, .18, 1.2, .18, M.steel); F.box(x, .03, -10, .55, .04, .45, black);
    F.box(x, 1.45, -10.03, .72, .92, .08, black); F.solid(x, 1, -10, .7, 1.9, .25);
    put(art(.64, .84, 256, 336, (c, w, h) => {
      c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.fillStyle = TEAL; c.fillRect(0, 0, w, 62);
      c.fillStyle = CREAM; c.font = '900 40px system-ui'; c.textAlign = 'center'; c.fillText('uaua', w / 2, 45);
      ['HOAGIES', 'MAC & CHEESE', 'PRETZELS', 'SMOOTHIES', 'COFFEE', 'BOWLS'].forEach((s, i) => { const bx = 12 + (i % 2) * 122, by = 76 + Math.floor(i / 2) * 66; c.fillStyle = ['#ff8a1f', '#e8b23a', '#a8632a', '#d9486a', '#6b3b1a', '#4f9d5a'][i]; c.beginPath(); c.roundRect(bx, by, 110, 56, 10); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.fillText(s, bx + 55, by + 34, 104); });
      c.fillStyle = ORANGE; c.beginPath(); c.roundRect(24, h - 60, w - 48, 44, 20); c.fill(); c.fillStyle = '#fff'; c.font = '900 22px system-ui'; c.fillText('TOUCH TO ORDER', w / 2, h - 31);
    }), F, x, 1.46, -9.98);
    F.use(x, 1.45, -9.6, 'Order on the touch screen', () => G.api.order(), 2);
  };
  [-.2, 1.7, 3.6, 5.5].forEach(screen);

  /* the made-to-order counter */
  F.box(4.2, .55, -13.2, 11.6, 1.1, .8, teal, true); F.box(4.2, 1.13, -13.2, 11.7, .06, .9, M.counterTop); F.box(4.2, .2, -12.78, 11.6, .14, .03, orange);
  F.box(2.6, 1.55, -12.82, 7.6, .7, .02, mat('#cfe8ff', { opacity: .12, rough: .05 })); F.box(2.6, 1.92, -13.0, 7.7, .04, .42, M.steel);
  const fill = ['#4f9d2f', '#d9482b', '#f2d58a', '#b0355a', '#f6f1e4', '#7a3b1e', '#e8a020', '#3d6b2a'];
  for (let i = 0; i < 20; i++) { const x = -.9 + i * .37; F.box(x, 1.19, -13.15, .32, .08, .42, M.steel); for (let k = 0; k < 7; k++) bake(new THREE.DodecahedronGeometry(.045), mat(fill[i % 8]), F.mtx(x + rr(-.11, .11), 1.25, -13.15 + rr(-.16, .16))); }
  /* kitchen behind */
  F.box(4.2, .48, -16.2, 11.6, .96, .7, M.steel, true); F.box(7.5, 1.5, -17.3, 2.6, 1.5, .7, M.steel, true); F.box(7.5, 1.45, -16.93, 1.9, .8, .03, mat('#3a1c0a', { emissive: '#ff7a20', ei: .7 }));
  for (let i = 0; i < 9; i++) bake(new THREE.CylinderGeometry(.075, .075, .55, 8).rotateZ(Math.PI / 2), mat('#d9a45a', { rough: .8 }), F.mtx(-.4 + i * .34, 1.05 + (i % 2) * .12, -16.2, Math.PI / 2));
  staff('cook', F, .8, -14.3, 0, { name: 'Marisol' }); staff('cook', F, 4.4, -14.3, 0, { name: 'Theo' });
  const menus = [['HOAGIES', 'Italian  8', 'Turkey  8', 'built to order'], ['HOT FOOD', 'Mac & cheese  6', 'Soft pretzel  3', 'all day'], ['DRINKS', 'Mango smoothie  5', 'Coffee  2', 'iced or hot']];
  menus.forEach((m, i) => put(card(3.3, 1.35, m), F, .6 + i * 3.5, 2.75, -17.63));
  hang('DELI', 4.2, -12.4);
  /* pickup */
  F.box(11.2, 1.55, -13.0, .9, .06, .5, M.steel); put(card(1.5, .6, ['ORDER PICKUP', 'watch for your number']), F, 10.8, 2.55, -13.2);
  F.box(10.8, 1.3, -13.1, .5, .28, .34, mat('#c99a5b', { rough: 1 }));
  F.use(10.6, 1.3, -12.6, () => G.api.pickupLabel(), () => G.api.pickup(), 2.4);
  place('uaua Fuel', 68, 99, -25, -6);
}
