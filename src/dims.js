/* Five other dimensions. Each has one (entirely invented) drug that takes you there, its own sky, weird things built in it and a shack. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G, rr, pick, mat, bake, boxGeo, canvasTex } from './util.js';
import { at, glow, basic, solid, block, round, act, light, sign, place, local, mover, bouncePad } from './beyond.js';

export const HALF_DIM = 78.5; /* out to the edge of the floor and sky */
/* x, z: middle of the world. hide: where its drug is lying in the normal map. */
export const DIMS = [
  { id: 'reef', drug: 'tidepearl', name: 'The Jelly Reef', x: -1180, z: -480, hide: [155, 104], hint: 'Where the beach runs out, far to the south end of it.', sky: ['#021a3a', '#0a7f8f', '#5ff0d8'], text: 'you sink into the sky' },
  { id: 'candy', drug: 'sugarstatic', name: 'Candy Static', x: -1180, z: -240, hide: [-72, 300], hint: 'Under the tail of something very large and very yellow.', sky: ['#7a2bd0', '#ff77c8', '#ffe3f4'], text: 'everything turns to sugar' },
  { id: 'gears', drug: 'clockseed', name: 'The Gear Orchard', x: -1180, z: 0, hide: [-300, -349], hint: 'Behind the pyramid, where nobody bothers to walk.', sky: ['#1c0f05', '#8a4a14', '#ffc760'], text: 'the clock swallows the hour' },
  { id: 'mirror', drug: 'chromedrop', name: 'The Mirror Flats', x: -1180, z: 240, hide: [-477, 1], hint: 'Behind the tree that breathes.', sky: ['#000004', '#14103a', '#41e0ff'], text: 'you fold into the reflection' },
  { id: 'lamp', drug: 'lavawax', name: 'Lamp World', x: -1180, z: 480, hide: [-262, 166], hint: 'The far south-west corner of the old forest.', sky: ['#1a0322', '#a01c5a', '#ffa23f'], text: 'you melt, pleasantly' },
];
export const DIM = Object.fromEntries(DIMS.map((d) => [d.id, d]));
/* where you arrive, facing the shack */
export const arrival = (d) => [d.x, d.z - 30, Math.PI];

let scene;
const add = (d, obj, tick) => mover(d.x, d.z, 110, obj, tick || (() => {}));
const em = (c, ei = .55, o = {}) => mat(c, { emissive: c, ei, ...o });
const merged = (list) => mergeGeometries(list.map((g) => g.toNonIndexed()));
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
/* a fixed spot in a dimension, away from the path to the shack */
const spots = (n, seed, fn) => { for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, r = 13 + ((i * 7.3 + seed * 3) % 27), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 7 && z < 26) continue; fn(x, z, i); } };

/* ---------- what every world shares ---------- */
function skyAndGround(d, paint, floor) {
  const sky = canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h / 2 + 20); d.sky.forEach((col, i) => g.addColorStop(i / 2, col)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    paint(c, w, h / 2);
  }, false);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), basic('#fff', { map: sky, side: THREE.BackSide, fog: false }));
  ball.position.set(d.x, 0, d.z);
  add(d, ball, (t) => (ball.rotation.y = t * .012));
  const tex = canvasTex(256, 256, floor, true); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(20, 20);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 48).rotateX(-Math.PI / 2), basic('#fff', { map: tex, fog: false }));
  ground.position.set(d.x, .03, d.z); add(d, ground);
  /* the only wall is where the floor meets the sky */
  const H = HALF_DIM;
  for (let i = 0; i < 260; i++) { const a = i / 260 * Math.PI * 2; block(d.x + Math.cos(a) * (H + 1), d.z + Math.sin(a) * (H + 1), 1.1, 60); }
  place(d.name, d.x - H, d.x + H, d.z - H, d.z + H);
}

/* a little house: walls with a doorway facing the way you arrive, a resident, a stash and the way home */
function shack(d, { wall, roof, trim, who, name, lines, note, cash, extra = [] }) {
  const x = d.x, z = d.z + 14, W = 7.4, D = 6.4, H = 3.1;
  bake(boxGeo(W, .12, D), trim, at(x, .1, z), false);
  const side = (bx, bz, w, dp) => { bake(boxGeo(w, H, dp), wall, at(bx, H / 2, bz)); solid(bx - w / 2, bx + w / 2, 0, H, bz - dp / 2, bz + dp / 2); };
  side(x - W / 2, z, .25, D); side(x + W / 2, z, .25, D); side(x, z + D / 2, W + .25, .25);
  const front = z - D / 2, part = (W - 2) / 2;
  for (const s of [-1, 1]) side(x + s * (1 + part / 2), front, part, .25);
  bake(boxGeo(2, H - 2.4, .25), wall, at(x, 2.4 + (H - 2.4) / 2, front));
  for (const s of [-1, 1]) bake(boxGeo(.14, 2.4, .34), trim, at(x + s * 1.02, 1.2, front));
  bake(boxGeo(2.2, .14, .34), trim, at(x, 2.44, front));
  /* a crooked roof with an overhang, and a chimney that leans */
  for (const s of [-1, 1]) bake(boxGeo(W / 2 + .9, .2, D + 1), roof, at(x + s * (W / 4 + .15), H + .75, z, 0, 0, -s * .36));
  for (const s of [-1, 1]) bake(new THREE.ConeGeometry(.01, 1, 3), wall, at(x, H + .6, z + s * D / 2, 0, 0, 0, W * 3.6, 1.3, .2));
  bake(boxGeo(.7, 1.8, .7), trim, at(x + 2.2, H + 1.4, z + 1.4, 0, 0, .18));
  for (const s of [-1, 1]) bake(boxGeo(1.1, .9, .05), glow('#ffe9a0', .9), at(x + s * 2.45, 1.7, front - .15), false);
  sign(d.name.toUpperCase(), x, H + .05, front - .2, Math.PI, { w: 3.6, h: .5, color: '#fff3a0', bg: '#140a1e', font: 'bold 80px Impact' });
  light(x, 2.5, z, '#ffd9a0', 14, 12);
  /* home */
  const swirl = canvasTex(128, 128, (c, w) => { c.translate(w / 2, w / 2); for (let k = 0; k < 6; k++) { c.strokeStyle = d.sky[1 + (k % 2)]; c.lineWidth = 7; c.beginPath(); for (let t = 0; t < 40; t++) { const a = k + t * .15, r = t * 1.6; t ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(0, 0); } c.stroke(); } }, false);
  swirl.center.set(.5, .5);
  const home = mesh(new THREE.CircleGeometry(.95, 28), basic('#fff', { map: swirl, transparent: true, side: THREE.DoubleSide }), x - 1.7, 1.35, z + D / 2 - .2);
  add(d, home, (t) => (swirl.rotation = t * 2.4));
  sign('HOME', x - 1.7, 2.6, z + D / 2 - .18, Math.PI, { w: 1.2, h: .4, color: '#3aff70' });
  act(x - 1.7, 1.2, z + D / 2 - .7, 'Go back to where you were', () => G.api.leaveDim(), 1.9);
  /* stash */
  const cx = x + 2.4, cz = z + 2;
  bake(boxGeo(1.3, .75, .8), mat('#a9702a', { map: 'wood' }), at(cx, .5, cz)); bake(boxGeo(1.36, .14, .86), trim, at(cx, .93, cz)); solid(cx - .65, cx + .65, 0, 1, cz - .4, cz + .4);
  act(cx, 1, cz - .7, 'Open the shack stash', () => G.api.cache('dim_' + d.id, cash, [d.drug, ...extra], note), 1.9);
  local(who, name, x + .9, z + .4, lines, .1);
  return { x, z, H };
}

/* ---------- 1 · the jelly reef ---------- */
function reef(d) {
  skyAndGround(d, (c, w, h) => {
    for (let i = 0; i < 26; i++) { const x = rr(0, w), g = c.createLinearGradient(x, 0, x + 40, h); g.addColorStop(0, 'rgba(180,255,240,.28)'); g.addColorStop(1, 'rgba(180,255,240,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + rr(8, 26), 0); c.lineTo(x + rr(40, 90), h); c.lineTo(x + rr(0, 30), h); c.fill(); }
    c.fillStyle = 'rgba(3,30,45,.75)'; for (let i = 0; i < 14; i++) { const x = rr(0, w), y = rr(60, h - 30), s = rr(10, 34); c.beginPath(); c.ellipse(x, y, s, s * .35, 0, 0, 7); c.moveTo(x - s, y); c.lineTo(x - s * 1.6, y - s * .4); c.lineTo(x - s * 1.6, y + s * .4); c.fill(); }
  }, (c, w) => { c.fillStyle = '#c9a86a'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(180,255,245,.6)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); const y = (i + .5) * w / 9; for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / w * 12.566 + i * 2) * 11); c.stroke(); } });
  const cols = ['#ff5f8f', '#ff9a3a', '#b86bff', '#3affc8', '#ffe14d'];
  spots(34, 1, (x, z, i) => {
    const m = em(cols[i % 5], .5), h = rr(2, 5);
    if (i % 4 === 3) { bake(new THREE.TorusKnotGeometry(1, .38, 60, 8, 3, 7), m, at(d.x + x, 1.1, d.z + z, rr(0, 6), 1.57, 0, rr(.7, 1.5))); block(d.x + x, d.z + z, 1.3, 2.4); return; }
    const branch = (px, py, pz, len, ax, az, depth) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ax, 0, az)), up = new THREE.Vector3(0, len, 0).applyQuaternion(q);
      bake(new THREE.CylinderGeometry(.09 * depth, .14 * depth, len, 6), m, at(px + up.x / 2, py + up.y / 2, pz + up.z / 2, 0, ax, az), false);
      const ex = px + up.x, ey = py + up.y, ez = pz + up.z;
      if (depth > 1) for (const s of [-1, 1]) branch(ex, ey, ez, len * .75, ax + s * rr(.2, .8), az + rr(-.7, .7), depth - 1); else bake(new THREE.SphereGeometry(.17, 8, 6), m, at(ex, ey, ez), false);
    };
    branch(d.x + x, 0, d.z + z, h * .5, 0, 0, 3); block(d.x + x, d.z + z, .45, h);
  });
  /* a shell the size of a church door, over the path */
  for (let i = 0; i < 7; i++) bake(new THREE.TorusGeometry(6 - i * .12, .26, 8, 36, Math.PI), em(cols[i % 5], .45), at(d.x, 0, d.z - 14 + i * .8), false);
  for (const s of [-1, 1]) solid(d.x + s * 5.7 - .5, d.x + s * 5.7 + .5, 0, 4, d.z - 14.3, d.z - 9);
  const bell = new THREE.SphereGeometry(1, 16, 10, 0, 7, 0, 1.6), legs = merged(Array.from({ length: 7 }, (_, i) => new THREE.CylinderGeometry(.04, .015, 2.6, 5).translate(Math.cos(i * .9) * .6, -1.3, Math.sin(i * .9) * .6)));
  for (let i = 0; i < 12; i++) {
    const c = cols[(i + 2) % 5], j = new THREE.Group(), m = basic(c, { transparent: true, opacity: .72, side: THREE.DoubleSide }), top = mesh(bell, m), s = rr(.7, 2.4);
    j.add(top, mesh(legs, m)); j.scale.setScalar(s);
    const jx = rr(-32, 32), jz = rr(-25, 34), jy = rr(7, 18);
    add(d, j, (t) => { j.position.set(d.x + jx + Math.sin(t * .2 + i) * 4, jy + Math.sin(t * .7 + i) * 1.6, d.z + jz + Math.cos(t * .17 + i) * 4); const k = 1 + Math.sin(t * 2.4 + i) * .16; top.scale.set(k, 2 - k, k); });
  }
  const pts = new Float32Array(360 * 3); for (let i = 0; i < 360; i++) pts.set([rr(-35, 35), rr(0, 22), rr(-35, 35)], i * 3);
  const bubbles = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts, 3)), new THREE.PointsMaterial({ color: '#dffcff', size: .2, transparent: true, opacity: .8 }));
  const bp = bubbles.geometry.attributes.position;
  add(d, bubbles, (t, p, dt) => { bubbles.position.set(d.x, 0, d.z); for (let i = 0; i < bp.count; i++) { let y = bp.getY(i) + dt * (.8 + (i % 5) * .3); if (y > 22) y = 0; bp.setY(i, y); } bp.needsUpdate = true; });
  for (const [x, z] of [[-12, -18], [13, -4], [-15, 12]]) bouncePad(d.x + x, d.z + z, '#3affc8', 0);
  for (const [x, z, c] of [[-10, -20, '#3affc8'], [12, 0, '#ff5f8f'], [-14, 20, '#b86bff']]) light(d.x + x, 4, d.z + z, c, 14, 16);
  shack(d, { wall: mat('#8a6a4a', { map: 'wood' }), roof: em('#2a9a8a', .3, { map: 'wood' }), trim: mat('#4a3424', { map: 'wood' }), who: 'frog', name: 'Old Gill', lines: ['you breathe fine down here. do not ask how', 'the jellies vote on tuesdays', 'i built this out of boats that gave up', 'home is the swirl on the wall'], cash: 140, note: `Scratched in the lid: "Sugar Static — ${DIM.candy.hint}"` });
}

/* ---------- 2 · candy static ---------- */
function candy(d) {
  skyAndGround(d, (c, w, h) => {
    for (let i = 0; i < 320; i++) { c.fillStyle = pick(['#fff', '#41e0ff', '#ffe14d', '#8aff5a']); c.save(); c.translate(rr(0, w), rr(0, h)); c.rotate(rr(0, 3)); c.fillRect(-7, -2, 14, 4); c.restore(); }
    c.lineWidth = 22; for (let i = 0; i < 5; i++) { c.strokeStyle = `hsla(${i * 62},100%,70%,.65)`; c.beginPath(); c.arc(w * .3, h + 40, 250 - i * 24, Math.PI, 0); c.stroke(); }
  }, (c, w) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#ff9ad2' : '#fff0f8'; c.fillRect(i * w / 2, j * w / 2, w / 2, w / 2); } c.fillStyle = '#41e0ff'; for (let i = 0; i < 40; i++) c.fillRect(rr(0, w), rr(0, w), 9, 3); });
  const pop = (hue) => canvasTex(128, 128, (c, w) => { c.translate(w / 2, w / 2); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 64, 0, 7); c.fill(); c.strokeStyle = `hsl(${hue},100%,55%)`; c.lineWidth = 12; c.beginPath(); for (let t = 0; t < 130; t++) { const a = t * .17, r = t * .48; t ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(0, 0); } c.stroke(); }, false);
  const pops = [320, 190, 45, 110].map((h) => new THREE.MeshStandardMaterial({ map: pop(h), emissive: '#555', roughness: .3 }));
  const stripes = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff2f5f'; for (let y = -w; y < h; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + w); c.lineTo(w, y + w + 20); c.lineTo(0, y + 20); c.fill(); } }, false);
  const cane = new THREE.MeshStandardMaterial({ map: stripes, emissive: '#552233', roughness: .3 });
  spots(30, 4, (x, z, i) => {
    const px = d.x + x, pz = d.z + z, h = rr(3, 7);
    if (i % 3 === 0) { bake(new THREE.CylinderGeometry(.3, .3, h, 10), cane, at(px, h / 2, pz)); bake(new THREE.TorusGeometry(1, .3, 10, 20, Math.PI), cane, at(px + 1, h, pz)); block(px, pz, .32, h); return; }
    bake(new THREE.CylinderGeometry(.14, .16, h, 8), mat('#fff'), at(px, h / 2, pz)); bake(new THREE.CylinderGeometry(1.5, 1.5, .34, 30).rotateX(Math.PI / 2), pops[i % 4], at(px, h + 1.3, pz, rr(0, 3))); block(px, pz, .2, h);
  });
  /* a tower of doughnuts that never quite falls over */
  const tower = new THREE.Group(), rings = [];
  for (let i = 0; i < 9; i++) { const r = 3.4 - i * .28, o = mesh(new THREE.TorusGeometry(r, .75 - i * .04, 12, 32).rotateX(Math.PI / 2), em(['#ff77c8', '#ffd23f', '#41e0ff', '#8aff5a', '#b86bff'][i % 5], .35), 0, .8 + i * 1.35, 0); tower.add(o); rings.push(o); }
  tower.position.set(d.x - 19, 0, d.z + 6); round(d.x - 19, d.z + 6, 3.6, 3.6, 4);
  add(d, tower, (t) => rings.forEach((o, i) => { o.position.x = Math.sin(t * 1.1 + i * .6) * i * .14; o.position.z = Math.cos(t * .9 + i * .6) * i * .14; }));
  for (let i = 0; i < 9; i++) {
    const cup = new THREE.Group(); cup.add(mesh(new THREE.CylinderGeometry(.9, .65, 1, 14), em('#c98a45', .3)), mesh(new THREE.SphereGeometry(1, 16, 10, 0, 7, 0, 1.7), em(pick(['#ff77c8', '#fff3a0', '#9affd8']), .5), 0, .45, 0), mesh(new THREE.SphereGeometry(.24, 10, 8), em('#ff1f3f', .7), 0, 1.55, 0));
    const x = rr(-30, 30), z = rr(-22, 34), y = rr(8, 17);
    add(d, cup, (t) => { cup.position.set(d.x + x, y + Math.sin(t + i) * .8, d.z + z); cup.rotation.y = t * .5 + i; cup.rotation.z = Math.sin(t * .6 + i) * .2; });
  }
  for (const [x, z] of [[11, -16], [-11, -8], [16, 14]]) bouncePad(d.x + x, d.z + z, '#ff4fd8', 0);
  for (const [x, z, c] of [[-10, -20, '#ff77c8'], [12, 0, '#41e0ff'], [-14, 20, '#ffd23f']]) light(d.x + x, 4, d.z + z, c, 14, 16);
  const s = shack(d, { wall: em('#a0602c', .22), roof: em('#ff5fa8', .3), trim: mat('#fff4ee'), who: 'toaster', name: 'Biscuit Bob', lines: ['please stop licking the walls', 'the house is gingerbread. i am the rent', 'sugar is a kind of weather here', 'i was toast once. never again'], cash: 160, note: `Written in icing: "Clock Seed — ${DIM.gears.hint}"` });
  for (let i = 0; i < 18; i++) bake(new THREE.SphereGeometry(.17, 10, 8), em(['#ff2f5f', '#41e0ff', '#ffd23f', '#8aff5a'][i % 4], .8), at(s.x - 3.6 + (i % 9) * .9, i < 9 ? 3.2 : .3, s.z - 3.35), false);
}

/* ---------- 3 · the gear orchard ---------- */
function gearGeo(r, teeth) {
  const list = [new THREE.TorusGeometry(r, r * .1, 8, 40), new THREE.CylinderGeometry(r * .18, r * .18, r * .24, 14).rotateX(Math.PI / 2)];
  for (let i = 0; i < 3; i++) list.push(new THREE.BoxGeometry(r * 2, r * .11, r * .09).rotateZ(i * Math.PI / 3));
  for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.283; list.push(new THREE.BoxGeometry(r * .24, r * .16, r * .16).rotateZ(a).translate(Math.cos(a) * r * 1.14, Math.sin(a) * r * 1.14, 0)); }
  return merged(list);
}
function gears(d) {
  skyAndGround(d, (c, w, h) => {
    for (let i = 0; i < 22; i++) { const x = rr(0, w), y = rr(10, h - 10), r = rr(14, 60); c.strokeStyle = 'rgba(255,214,130,.34)'; c.lineWidth = r * .18; c.setLineDash([r * .24, r * .2]); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * .6, 0, 7); c.moveTo(x, y); c.lineTo(x + r * .4, y - r * .2); c.moveTo(x, y); c.lineTo(x, y - r * .5); c.stroke(); }
  }, (c, w) => { c.fillStyle = '#4a3218'; c.fillRect(0, 0, w, w); c.strokeStyle = '#c99a3a'; c.lineWidth = 3; for (const [r, x, y] of [[100, w / 2, w / 2], [60, 0, 0], [60, w, w], [60, w, 0], [60, 0, w]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } c.fillStyle = '#e8c060'; c.font = 'bold 26px Georgia'; c.textAlign = 'center'; ['XII', 'III', 'VI', 'IX'].forEach((t, i) => { const a = i * 1.5708; c.fillText(t, w / 2 + Math.sin(a) * 80, w / 2 - Math.cos(a) * 80 + 9); }); });
  const brass = em('#d9a33a', .3, { metal: .6, rough: .35 }), copper = em('#b8562a', .3, { metal: .6, rough: .35 }), wood = mat('#4a2e1c', { map: 'wood' });
  const big = gearGeo(1, 14);
  spots(24, 2, (x, z, i) => {
    const px = d.x + x, pz = d.z + z, h = rr(3, 6);
    bake(new THREE.CylinderGeometry(.25, .5, h, 8), wood, at(px, h / 2, pz)); block(px, pz, .45, h);
    const g = mesh(big, i % 2 ? brass : copper, px, h + .6, pz), s = rr(1.1, 2.3), dir = i % 2 ? 1 : -1;
    g.scale.setScalar(s); g.rotation.y = rr(0, 3);
    add(d, g, (t) => (g.rotation.z = t * .5 * dir / s * 1.6));
  });
  /* two wheels taller than a house, and a pendulum that keeps the whole place running */
  for (const [x, z, r, dir] of [[-27, 8, 9, 1], [27, 14, 7, -1]]) {
    const g = mesh(big, brass, d.x + x, r * .8, d.z + z); g.scale.setScalar(r); g.rotation.y = x < 0 ? 1.2 : -1.2;
    add(d, g, (t) => (g.rotation.z = t * .22 * dir)); /* the wheel is thin: block only along its own line */
    for (let k = -.62; k <= .621; k += .11) block(d.x + x + Math.cos(g.rotation.y) * r * k, d.z + z - Math.sin(g.rotation.y) * r * k, .55, r);
  }
  const pend = new THREE.Group(); pend.add(mesh(new THREE.CylinderGeometry(.14, .14, 13, 8).translate(0, -6.5, 0), copper), mesh(new THREE.CylinderGeometry(1.8, 1.8, .5, 30).rotateX(Math.PI / 2), brass, 0, -14, 0));
  pend.position.set(d.x, 18, d.z - 8);
  add(d, pend, (t) => (pend.rotation.z = Math.sin(t * 1.4) * .55));
  for (const s of [-1, 1]) { bake(boxGeo(.8, 19, .8), wood, at(d.x + s * 11, 9.5, d.z - 8)); block(d.x + s * 11, d.z - 8, .45, 19); }
  bake(boxGeo(23, .8, .8), wood, at(d.x, 18.4, d.z - 8));
  const face = canvasTex(256, 256, (c) => { c.fillStyle = '#f7ead0'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#5a3a10'; c.lineWidth = 12; c.stroke(); c.fillStyle = '#222'; c.font = 'bold 28px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 13; i++) { const a = i / 13 * 6.283; c.fillText(String(i), 128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); } c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(180, 92); c.moveTo(128, 128); c.lineTo(122, 214); c.stroke(); }, false);
  for (let i = 0; i < 10; i++) {
    const o = mesh(new THREE.CircleGeometry(rr(1, 2.2), 30), basic('#fff', { map: face, side: THREE.DoubleSide })), x = rr(-30, 30), z = rr(-20, 34), y = rr(8, 16);
    add(d, o, (t) => { o.position.set(d.x + x, y + Math.sin(t * .5 + i) * 1.2, d.z + z); o.rotation.set(Math.sin(t * .4 + i) * .4, t * .3 + i, -t * (.4 + i * .05)); });
  }
  for (const [x, z, c] of [[-10, -20, '#ffc760'], [12, 0, '#ff8a3a'], [-14, 20, '#ffe9a0']]) light(d.x + x, 4, d.z + z, c, 14, 16);
  const s = shack(d, { wall: mat('#6a4628', { map: 'wood' }), roof: em('#b8782a', .25, { metal: .5 }), trim: mat('#2a1a0c', { map: 'wood' }), who: 'wizard', name: 'The Clocksmith', lines: ['you are early. or a week late', 'i wound the sun this morning', 'thirteen o\'clock is my favourite', 'touch a gear and it is tuesday forever'], cash: 180, note: `On the back of a watch face: "Chrome Drop — ${DIM.mirror.hint}"` });
  const wheel = mesh(big, brass, s.x, s.H + 2.6, s.z - 3.5); wheel.scale.setScalar(1.3); add(d, wheel, (t) => (wheel.rotation.z = t * .8));
}

/* ---------- 4 · the mirror flats ---------- */
function mirror(d) {
  skyAndGround(d, (c, w, h) => {
    c.fillStyle = '#fff'; for (let i = 0; i < 500; i++) c.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(1, 3));
    for (let i = 0; i < 18; i++) { const x = rr(0, w), y = rr(10, h - 40), s = rr(14, 46); c.strokeStyle = pick(['#41e0ff', '#ff4fd8', '#8aff5a']); c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 3; k++) c.lineTo(x + Math.cos(k * 2.094 - 1.57) * s, y + Math.sin(k * 2.094 - 1.57) * s); c.stroke(); }
  }, (c, w) => { c.fillStyle = '#05050c'; c.fillRect(0, 0, w, w); c.strokeStyle = '#41e0ff'; c.lineWidth = 3; c.strokeRect(0, 0, w, w); c.strokeStyle = 'rgba(255,79,216,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, w); c.moveTo(0, w / 2); c.lineTo(w, w / 2); c.stroke(); });
  const chrome = mat('#e8f0ff', { metal: 1, rough: .04, emissive: '#26304a' }), black = mat('#08080f', { metal: .6, rough: .2 });
  const neon = ['#41e0ff', '#ff4fd8', '#8aff5a'].map((c) => basic(c));
  spots(22, 6, (x, z, i) => {
    const px = d.x + x, pz = d.z + z;
    if (i % 2) { const h = rr(4, 11); bake(boxGeo(1.4, h, .5), black, at(px, h / 2, pz, rr(0, 3))); for (const y of [.2, h]) bake(boxGeo(1.5, .08, .6), neon[i % 3], at(px, y, pz), false); block(px, pz, .8, h); return; }
    const s = rr(1, 2.6); bake(new THREE.ConeGeometry(s, s * 1.8, 4), chrome, at(px, s * .9, pz, rr(0, 3))); block(px, pz, s * .7, s * 1.4);
  });
  const ball = new THREE.SphereGeometry(1, 24, 16);
  for (let i = 0; i < 16; i++) {
    const o = mesh(ball, chrome), x = rr(-30, 30), z = rr(-22, 34), y = rr(5, 16), r = rr(.5, 2);
    o.scale.setScalar(r); add(d, o, (t) => o.position.set(d.x + x + Math.cos(t * .3 + i) * 3, y + Math.sin(t * .8 + i * 2) * 1.5, d.z + z + Math.sin(t * .25 + i) * 3));
  }
  /* rings inside rings, turning every way at once */
  const gyro = new THREE.Group(), rings = [8, 6.4, 4.8, 3.2].map((r, i) => { const o = mesh(new THREE.TorusGeometry(r, .22, 8, 64), neon[i % 3]); gyro.add(o); return o; });
  const eye = mesh(new THREE.OctahedronGeometry(1.6, 0), chrome); gyro.add(eye); gyro.position.set(d.x - 18, 10, d.z + 4);
  add(d, gyro, (t) => { rings.forEach((o, i) => o.rotation.set(t * (.3 + i * .14), t * (.2 + i * .1) + i, 0)); eye.rotation.y = -t; });
  /* a triangle that should not be able to exist */
  const tri = new THREE.Group();
  for (let k = 0; k < 3; k++) { const a = k * 2.094, arm = new THREE.Group(); for (let i = 0; i < 9; i++) { const c = mesh(boxGeo(1.2, 1.2, 1.2), neon[k], -4.8 + i * 1.2, -2.8, i * .12); c.rotation.set(i * .09, i * .09, 0); arm.add(c); } arm.rotation.z = a; tri.add(arm); }
  tri.position.set(d.x + 19, 10, d.z + 6); tri.rotation.y = -.7;
  add(d, tri, (t) => (tri.rotation.z = t * .25));
  for (const [x, z, c] of [[-10, -20, '#41e0ff'], [12, 0, '#ff4fd8'], [-14, 20, '#8aff5a']]) light(d.x + x, 4, d.z + z, c, 14, 16);
  shack(d, { wall: mat('#7a808c', { map: 'siding', metal: .7, rough: .35, emissive: '#1a1e2a' }), roof: mat('#8a5a4a', { map: 'noise', metal: .5, emissive: '#22120c' }), trim: mat('#2a2e38', { metal: .6 }), who: 'alien', name: 'Mister Chrome', lines: ['you again. the other you just left', 'nothing here is behind anything', 'i polish the horizon on weekends', 'do not wave at the floor'], cash: 200, extra: ['prismtabs'], note: `Fogged onto the mirror: "Lava Wax — ${DIM.lamp.hint}"` });
}

/* ---------- 5 · lamp world ---------- */
function lamp(d) {
  skyAndGround(d, (c, w, h) => {
    for (let i = 0; i < 46; i++) { const x = rr(0, w), y = rr(0, h), r = rr(10, 48); const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, pick(['rgba(255,220,90,.9)', 'rgba(255,90,160,.85)', 'rgba(150,80,255,.8)'])); g.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * rr(.6, 1), r, 0, 0, 7); c.fill(); }
  }, (c, w) => { c.fillStyle = '#3a0c34'; c.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) { c.fillStyle = pick(['#ff7a2f', '#d0306a', '#7b2bff']); const x = rr(30, w - 30), y = rr(30, w - 30); c.beginPath(); c.ellipse(x, y, rr(8, 28), rr(8, 28), rr(0, 3), 0, 7); c.fill(); } });
  const metal = mat('#c9a227', { metal: .85, rough: .25, emissive: '#2a2008' });
  const blob = new THREE.SphereGeometry(1, 16, 12), hot = ['#ff5a1f', '#ff2f8a', '#ffd23f', '#8a4bff'];
  spots(14, 3, (x, z, i) => {
    const px = d.x + x, pz = d.z + z, h = rr(5, 10), r = rr(1, 1.8), c = hot[i % 4], g = new THREE.Group();
    bake(new THREE.CylinderGeometry(r * .75, r * 1.2, 1.4, 20), metal, at(px, .7, pz)); bake(new THREE.CylinderGeometry(r * .45, r * .75, 1, 20), metal, at(px, h + 1.9, pz));
    block(px, pz, r, h);
    const glass = mesh(new THREE.CylinderGeometry(r * .7, r, h, 22, 1, true), basic(c, { transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false }), 0, 1.4 + h / 2, 0);
    const blobs = Array.from({ length: 5 }, (_, k) => { const o = mesh(blob, basic(c)); g.add(o); return { o, k, s: r * rr(.22, .46) }; });
    g.add(glass); g.position.set(px, 0, pz);
    add(d, g, (t) => blobs.forEach((b) => { const u = (Math.sin(t * (.22 + b.k * .05) + b.k * 1.7 + i) + 1) / 2; b.o.position.set(Math.sin(t * .5 + b.k) * r * .2, 1.8 + u * (h - .8), Math.cos(t * .4 + b.k) * r * .2); const q = 1 + Math.sin(t * 1.3 + b.k * 2) * .22; b.o.scale.set(b.s * q, b.s * (2 - q), b.s * q); }));
  });
  /* a staircase that spirals up round nothing */
  for (let i = 0; i < 40; i++) {
    const a = i * .42, top = .34 * (i + 1), x = d.x - 19 + Math.cos(a) * 5, z = d.z + 6 + Math.sin(a) * 5;
    bake(new THREE.CylinderGeometry(1.25, 1.1, .2, 6), em(hot[i % 4], .5), at(x, top - .1, z), false); solid(x - .95, x + .95, top - .2, top, z - .95, z + .95);
  }
  const moth = new THREE.CircleGeometry(.6, 3);
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group(), m = basic(hot[i % 4], { side: THREE.DoubleSide }), l = mesh(moth, m), r = mesh(moth, m); l.position.x = -.5; r.position.x = .5; r.rotation.z = Math.PI; g.add(l, r);
    const rad = rr(8, 30), y = rr(3, 12), sp = rr(.15, .4) * (i % 2 ? 1 : -1);
    add(d, g, (t) => { const a = t * sp + i; g.position.set(d.x + Math.cos(a) * rad, y + Math.sin(t * 2 + i), d.z + Math.sin(a) * rad); g.rotation.y = -a; l.rotation.y = Math.sin(t * 11 + i) * .9; r.rotation.y = -l.rotation.y; });
  }
  for (const [x, z, c] of [[-10, -20, '#ff5a1f'], [12, 0, '#ff2f8a'], [-14, 20, '#ffd23f']]) light(d.x + x, 4, d.z + z, c, 14, 16);
  const s = shack(d, { wall: em('#7a2a5a', .25), roof: em('#ff7a2f', .35), trim: mat('#c9a227', { metal: .7 }), who: 'moon', name: 'Waxy Lou', lines: ['sit. melt a little', 'the moths pay me in secrets', 'i have been the same blob since june', 'the shack drips. it is fine. it is me'], cash: 260, extra: ['caps'], note: 'Dripped onto the lid: "That was the last one. You have seen all five."' });
  for (let i = 0; i < 22; i++) { const h = rr(.3, 1.2); bake(new THREE.ConeGeometry(.14, h, 8), em('#ff7a2f', .5), at(s.x - 4.4 + i * .42, s.H + .25 - h / 2, s.z - 3.75, 0, Math.PI), false); }
}

export function buildDims(sc) {
  scene = sc;
  const made = { reef, candy, gears, mirror, lamp };
  for (const d of DIMS) made[d.id](d);
}
