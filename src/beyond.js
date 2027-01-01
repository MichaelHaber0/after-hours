/* The Beyond: three huge trippy lands around the old map, secret ways in, and rooms that are not where they should be. */
import { nearRoute } from './coast.js';
import * as THREE from 'three';
import { G, rr, pick, smooth, mat, bake, boxGeo, textPlane, canvasTex } from './util.js';
import { creature } from './creatures.js';
import { height } from './world.js';
import { buildDims } from './dims.js';
import { buildFarWest } from './farwest.js';
import { inNew } from './newterrain.js';

/* ---------- the shape of the world ---------- */
export const BOUNDS = { x0: -855, x1: 215, z0: -446, z1: 440 };
/* sealed rooms live far off the west edge; the only way in is through a secret */
export const inDim = (x, z) => x < -1090 && x > -1270 && Math.abs(z) < 580;
export const POCKETS = [[-1345, -1295, -325, -275], [-1345, -1295, 205, 255], [-1345, -1295, -85, -35], [-1345, -1295, -165, -115], [-1088, -942, -373, -227], [-1088, -942, -73, 73], [-1088, -942, 227, 373], [-1040, -990, 425, 680]]; /* little private rooms, far off the map */
export const inPocket = (x, z) => POCKETS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) || (x < -1345 && x > -1455 && (Math.abs(z) < 450 || (Math.abs(z) > 480 && Math.abs(z) < 620))) || inDim(x, z);
export const inBounds = (x, z) => (x >= BOUNDS.x0 && x <= BOUNDS.x1 && z >= BOUNDS.z0 && z <= BOUNDS.z1) || inNew(x, z) || inPocket(x, z);

const HEAD = [40, -300], PYRAMID = [-300, -330], HATCH = [-182, -398], WATCHER = [-110, -335],
  TREE = [-470, 0], UFO = [-420, 110], DUCK = [-60, 300], CHESS = [104, 330], STAIRS = [-236, 300], WELL = [20, 385];
const GATES = [
  { name: 'MELTING DESERT', color: '#ff5fa8', town: [76, 33], far: [-20, -225] },
  { name: 'GLOW WOODS', color: '#2affd0', town: [87, 33], far: [-330, 12] },
  { name: 'UPSIDE FIELDS', color: '#ffd23f', town: [104, 33], far: [-20, 232] },
  { name: 'THE HIGHWAY', color: '#41e0ff', town: [115, 33], far: [44, 476] },
  { name: 'THE FAR WEST', color: '#ff8a3a', town: [126, 33], far: [-636, 0] },
  { name: 'THE NEW LANDS', color: '#9dff4f', town: [137, 33], far: [348, -6] },
];
export const FLATS2 = [
  [20, 232, 46],   // the Baum Fortress
  [HEAD[0], HEAD[1], 20], [PYRAMID[0], PYRAMID[1], 26], [HATCH[0], HATCH[1], 8], [TREE[0], TREE[1], 14], [DUCK[0], DUCK[1], 16], [CHESS[0], CHESS[1], 24],
  [STAIRS[0], STAIRS[1], 8], [STAIRS[0] + 12, STAIRS[1], 8], [STAIRS[0] + 26, STAIRS[1], 12], [WELL[0], WELL[1], 8], ...GATES.slice(0, 3).map((g) => [g.far[0], g.far[1], 8]),
];

/* 0 in town, 1 deep in the strange lands */
export function strange(x, z) {
  if (inPocket(x, z)) return 1;
  if (x > 315) return 0;
  return Math.max(smooth(-175, -240, z), smooth(175, 240, z), smooth(-275, -345, x));
}

/* ---------- helpers ---------- */
let scene;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(sx, sy, sz));
const glow = (c, ei = 1) => mat(c, { emissive: c, ei });
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
const solid = (x0, x1, y0, y1, z0, z1) => G.colliders.push({ x0, x1, y0, y1, z0, z1 });
const block = (x, z, r, y1 = 6, y0 = -1) => solid(x - r, x + r, y0, y1, z - r, z + r);
/* collision that follows the shape you can see, built from thin strips: no empty corners to bump into */
const strips = (z0, z1, span, y0, y1) => { const n = Math.max(1, Math.ceil((z1 - z0) / .5)), w = (z1 - z0) / n; for (let i = 0; i < n; i++) { const s = span(z0 + (i + .5) * w); if (s && s[1] > s[0]) solid(s[0], s[1], y0, y1, z0 + i * w, z0 + (i + 1) * w); } };
const round = (x, z, rx, rz = rx, y1 = 6, y0 = -1) => strips(z - rz, z + rz, (s) => { const k = (s - z) / rz, w = rx * Math.sqrt(Math.max(0, 1 - k * k)); return [x - w, x + w]; }, y0, y1);
/* a square of half-width h turned by ry */
const turned = (x, z, h, ry, y1, y0 = -1) => { const c = Math.cos(ry), sn = Math.sin(ry), R = h * (Math.abs(c) + Math.abs(sn));
  strips(z - R, z + R, (s) => { const dz = s - z; let lo = -R, hi = R; for (const [a, b] of [[c, -sn * dz], [sn, c * dz]]) { if (Math.abs(a) < 1e-4) { if (Math.abs(b) > h) return null; continue; } const p = (-h - b) / a, q = (h - b) / a; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } return [x + lo, x + hi]; }, y0, y1); };
const place = (name, x0, x1, z0, z1, secret = true) => G.places.push({ name, x0, x1, z0, z1, secret });
const around = (name, x, z, r) => place(name, x - r, x + r, z - r, z + r);
const act = (x, y, z, label, fn, r = 2.8) => G.interact.push({ pos: v3(x, y, z), r, label: () => label, act: fn });
const light = (x, y, z, color, intensity = 14, range = 16) => { const l = { pos: v3(x, y, z), color, intensity, range }; G.lights.push(l); return l; };
const sign = (text, x, y, z, ry, o) => { const p = textPlane(text, o); p.position.set(x, y, z); p.rotation.y = ry; scene.add(p); return p; };
const warp = (x, z, yaw, text) => G.api.warp(x, z, yaw, text);
const triggers = [];
const trigger = (x, z, r, fn, when) => triggers.push({ x, z, r, fn, when });

/* things that move: only animated (and drawn) when you are close enough to see them */
const movers = [];
function mover(x, z, range, obj, tick) { scene.add(obj); movers.push({ x, z, range, obj, tick }); return obj; }

/* many copies of one shape, grouped by area so whatever is behind you costs nothing */
function scatter(geo, material, list) {
  const cells = new Map(), o = new THREE.Object3D();
  for (const t of list) { const k = `${Math.floor(t.x / 150)},${Math.floor(t.z / 150)}`; (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  for (const arr of cells.values()) {
    const m = new THREE.InstancedMesh(geo, material, arr.length);
    arr.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(t.rx || 0, t.r, t.rz || 0); o.scale.setScalar(t.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere(); scene.add(m);
  }
}
function swirlTex(hues) {
  return canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#12061f'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2);
    for (let k = 0; k < 6; k++) { x.strokeStyle = `hsl(${hues + k * 34},100%,${55 + (k % 2) * 15}%)`; x.lineWidth = 9; x.beginPath(); for (let t = 0; t < 60; t++) { const a = k + t * .13, r = t * 2.3; t ? x.lineTo(Math.cos(a) * r, Math.sin(a) * r) : x.moveTo(0, 0); } x.stroke(); }
  }, false);
}

/* ---------- ground ---------- */
function ground() {
  const col = (x, z, c) => {
    const n = Math.sin(x * .11) * Math.sin(z * .093);
    const desert = smooth(-180, -225, z), upside = smooth(180, 225, z), woods = smooth(-285, -335, x) * (1 - desert) * (1 - upside);
    c.set('#3d5a2a').offsetHSL(0, 0, n * .04);
    if (woods) c.lerp(new THREE.Color(n > .35 ? '#4a1b63' : '#123f4c').offsetHSL(Math.sin(x * .02 + z * .03) * .06, 0, 0), woods);
    if (desert) c.lerp(new THREE.Color('#d8649a').offsetHSL(Math.sin(z * .09 + Math.sin(x * .03) * 3) * .09, 0, Math.sin(x * .05 + z * .2) * .05), desert);
    if (upside) c.lerp(new THREE.Color((Math.floor(x / 12) + Math.floor(z / 12)) % 2 ? '#b8e04a' : '#6a4bd0'), upside * .92);
    return c;
  };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: mat('#fff', { map: 'noise' }).map });
  const c = new THREE.Color();
  for (const [x0, x1, z0, z1] of [[-940, 280, -600, -180], [-940, 280, 180, 600], [-940, -280, -180, 180]]) {
    const nx = Math.ceil((x1 - x0) / 120), nz = Math.ceil((z1 - z0) / 120), w = (x1 - x0) / nx, d = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 4), Math.ceil(d / 4)); g.rotateX(-Math.PI / 2); g.translate(x0 + w * (i + .5), 0, z0 + d * (j + .5));
      const p = g.attributes.position, colors = [], uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, height(x, z) - .02); col(x, z, c); colors.push(c.r, c.g, c.b); uv.setXY(k, x / 4, z / 4); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      scene.add(new THREE.Mesh(g, m));
    }
  }
}

/* ---------- trip gates ---------- */
function gate(x, z, color, label, to, yaw, hue) {
  const y = height(x, z), g = new THREE.Group(), tex = swirlTex(hue);
  tex.center.set(.5, .5);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 36), basic('#fff', { map: tex, side: THREE.DoubleSide, transparent: true, opacity: .92 })), ring = new THREE.Mesh(new THREE.TorusGeometry(1.72, .2, 10, 36), basic(color));
  const text = textPlane(label, { w: 4.2, h: .55, color, font: 'bold 110px Impact' }); text.position.y = 2.45; const back = text.clone(); back.rotation.y = Math.PI;
  g.add(disc, ring, text, back); g.position.set(x, y + 1.75, z);
  mover(x, z, 120, g, (t) => { tex.rotation = t * 2.2; ring.scale.setScalar(1 + Math.sin(t * 3) * .035); });
  light(x, y + 2, z, color, 10, 12);
  trigger(x, z, 1.15, () => warp(to[0], to[1], yaw, 'whoooooosh'));
}
function gates() {
  GATES.forEach((q, i) => {
    const hue = [320, 165, 45, 200, 20, 100][i], dir = [[0, -1], [-1, 0], [0, 1], [0, 1], [-1, 0], [1, 0]][i];
    gate(q.town[0], q.town[1], q.color, q.name, [q.far[0] + dir[0] * 4, q.far[1] + dir[1] * 4], Math.atan2(-dir[0], -dir[1]), hue);
    gate(q.far[0], q.far[1], q.color, 'BACK TO TOWN', [q.town[0], q.town[1] - 4], 0, hue);
  });
}

/* ---------- north: the melting desert ---------- */
function meltingClock(x, z, ry) {
  const y = height(x, z), face = canvasTex(256, 256, (c) => {
    c.fillStyle = '#f7ead0'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#8a6a20'; c.lineWidth = 12; c.stroke();
    c.fillStyle = '#222'; c.font = 'bold 26px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.283; c.fillText(pick([i, i, i, '?', '∞']), 128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); }
    c.lineWidth = 7; c.strokeStyle = '#222'; c.beginPath(); c.moveTo(128, 128); c.lineTo(190, 100); c.moveTo(128, 128); c.lineTo(110, 200); c.stroke();
  }, false);
  const g = new THREE.CircleGeometry(2.2, 40), p = g.attributes.position;
  /* drape it over the edge of the slab */
  for (let i = 0; i < p.count; i++) { const py = p.getY(i); if (py < 0) { p.setZ(i, Math.sin(Math.min(1.5, -py * .9)) * .7); p.setY(i, py * (1 + -py * .28)); } }
  g.computeVertexNormals();
  bake(g, new THREE.MeshStandardMaterial({ map: face, side: THREE.DoubleSide, emissive: '#554422', emissiveIntensity: .4 }), at(x, y + 3.4, z, ry, 0, rr(-.2, .2)), false);
  bake(boxGeo(5.2, .7, 1.6), mat('#8a4a6a', { map: 'noise' }), at(x - Math.sin(ry) * .8, y + 3.2, z - Math.cos(ry) * .8, ry));
  bake(new THREE.CylinderGeometry(.35, .6, 3.4, 7), mat('#6a3a55'), at(x - Math.sin(ry) * .8, y + 1.4, z - Math.cos(ry) * .8));
  block(x, z, .9, y + 3.6);
}
function desert() {
  const cactus = [], cactus2 = [], rocks = [];
  const free = (x, z) => FLATS2.every(([fx, fz, r]) => Math.hypot(x - fx, z - fz) > r + 3);
  for (let i = 0; i < 520; i++) {
    const x = rr(-610, 130), z = rr(-435, -195); if (!free(x, z) || nearRoute(x, z)) continue;
    const t = { x, z, y: height(x, z) - .1, r: rr(0, 7), s: rr(.7, 2) };
    if (i % 3 === 0) rocks.push({ ...t, s: rr(.4, 2) }); else { (i % 2 ? cactus : cactus2).push(t); block(x, z, .3 * t.s, t.y + 3 * t.s); }
  }
  const arm = (s, h) => [new THREE.CylinderGeometry(.16, .16, .7, 8).rotateZ(1.57).translate(s * .45, h, 0), new THREE.CylinderGeometry(.15, .17, 1, 8).translate(s * .8, h + .4, 0), new THREE.SphereGeometry(.15, 8, 6).translate(s * .8, h + .9, 0)];
  const parts = [new THREE.CylinderGeometry(.28, .34, 3, 9).translate(0, 1.5, 0), new THREE.SphereGeometry(.28, 9, 7).translate(0, 3, 0), ...arm(1, 1.4), ...arm(-1, 1.9)].map((q) => q.toNonIndexed());
  const geo = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) geo.setAttribute(n, new THREE.Float32BufferAttribute(parts.flatMap((q) => Array.from(q.attributes[n].array)), n === 'uv' ? 2 : 3));
  scatter(geo, glow('#2ae6b0', .45), cactus); scatter(geo, glow('#b05cff', .45), cactus2);
  scatter(new THREE.DodecahedronGeometry(1, 0).scale(1, .7, 1), mat('#a04a78', { rough: 1 }), rocks);
  for (const [x, z] of [[-60, -250], [-210, -268], [-390, -255], [95, -360], [-150, -300], [-470, -350], [-30, -390], [-540, -280]]) meltingClock(x, z, rr(-.6, .6));

  /* The Watcher: an eye the size of a house, and it is looking at you */
  const [wx, wz] = WATCHER, eye = new THREE.Group(), orb = new THREE.Group();
  const iris = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#f4ece4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(190,30,40,.55)'; c.lineWidth = 2;
    for (let i = 0; i < 70; i++) { let x = rr(0, w), y = rr(0, h); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo((x += rr(-22, 22)), (y += rr(-14, 14))); c.stroke(); }
    for (const [r, col] of [[62, '#1b0f2e'], [56, '#7b2bff'], [42, '#2affd0'], [30, '#ff2f7a'], [19, '#000']]) { c.fillStyle = col; c.beginPath(); c.arc(w * .25, h / 2, r, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .25 - 16, h / 2 - 16, 7, 0, 7); c.fill();
  }, false);
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(9, 40, 26), basic('#fff', { map: iris })));
  eye.add(orb); eye.position.set(wx, 30, wz);
  mover(wx, wz, 420, eye, (t, p) => { orb.lookAt(p.x, p.y + 1.6, p.z); eye.position.y = 30 + Math.sin(t * .6) * 2; });
  bake(new THREE.RingGeometry(9, 10.5, 48).rotateX(-Math.PI / 2), glow('#ff2f7a'), at(wx, height(wx, wz) + .25, wz), false);
  act(wx, height(wx, wz) + 1, wz, 'Stare back', () => G.api.stare(), 5);
  around('The Watcher', wx, wz, 14);

  /* The Big Head: walk into its mouth */
  const [hx, hz] = HEAD, stone = mat('#8d7a9e', { map: 'noise', rough: 1 }), dark = mat('#120a18'), y = height(hx, hz);
  const lump = (x, py, z, sx, sy, sz) => bake(new THREE.DodecahedronGeometry(1, 1), stone, at(hx + x, y + py, hz + z, 0, 0, 0, sx, sy, sz));
  lump(-7, 5, 0, 5, 7, 7); lump(7, 5, 0, 5, 7, 7); lump(0, 11.5, -.5, 10, 6, 8); lump(0, 5, -7, 8, 7, 3.5);
  lump(0, 8.6, 6.8, 1.7, 3, 2); /* nose */
  for (const s of [-1, 1]) { bake(new THREE.SphereGeometry(1.7, 16, 12), dark, at(hx + s * 3.9, y + 11.2, hz + 6.4)); bake(new THREE.SphereGeometry(.55, 10, 8), glow('#ff2020', 2), at(hx + s * 3.9, y + 11.2, hz + 8), false); lump(s * 3.9, 13.6, 6.2, 2.6, .8, 1.4); lump(s * 11.6, 7, -1, 1.4, 3, 2); }
  for (let i = -2; i <= 2; i++) { bake(new THREE.ConeGeometry(.42, 1.3, 6), mat('#efe6d0'), at(hx + i * .95, y + 5.4, hz + 6.4, 0, Math.PI)); }
  bake(boxGeo(5, .2, 9), mat('#8a1f3d'), at(hx, y + .06, hz + 3)); bake(boxGeo(5.4, 6, .5), dark, at(hx, y + 3, hz - 2.6));
  for (const s of [-1, 1]) round(hx + s * 7, hz, 4.4, 5.9, 14);
  round(hx, hz - 7, 6.6, 3, 14); solid(hx - 2.8, hx + 2.8, -1, 6, hz - 3, hz - 2.4);
  light(hx, y + 4, hz + 2, '#ff3060', 16, 14);
  trigger(hx, hz + .4, 1.8, () => warp(-1400, -142, 0, 'it swallows you'));
  around('The Big Head', hx, hz, 16);

  /* Twin Pyramid: one standing, one hanging over it */
  const [px, pz] = PYRAMID, sand = mat('#e8a24a', { map: 'brick', rough: 1 }), py = height(px, pz);
  for (let i = 0; i < 11; i++) { const s = 30 - i * 2.6; bake(boxGeo(s, 1.5, s, 3), sand, at(px, py + .75 + i * 1.5, pz)); }
  solid(px - 15, px + 15, -1, 18, pz - 15, pz + 15);
  const inv = new THREE.Mesh(new THREE.ConeGeometry(14, 14, 4), mat('#41e0ff', { emissive: '#1aa0c0', ei: .9, opacity: .75 })); inv.rotation.order = 'YXZ'; inv.rotation.x = Math.PI; inv.position.set(px, py + 30, pz);
  mover(px, pz, 420, inv, (t) => { inv.rotation.y = t * .35; inv.position.y = py + 30 + Math.sin(t * .8) * 1.5; });
  bake(boxGeo(1.6, 1.4, .3), mat('#b8782a', { map: 'brick' }), at(px + 5, py + .72, pz - 15.1));
  act(px + 5, py + 1, pz - 15.6, 'Push the loose stone', () => warp(-1400, -242, 0, 'the stone gives way'), 2.4);
  around('Twin Pyramid', px, pz, 22);

  /* the bunker hatch, hiding under a tumbleweed far to the north */
  const [bx, bz] = HATCH, hy = height(bx, bz);
  bake(new THREE.CylinderGeometry(1.1, 1.1, .12, 20), mat('#3a4038', { metal: .7, rough: .5 }), at(bx, hy + .06, bz));
  bake(new THREE.TorusGeometry(.34, .06, 8, 18).rotateX(Math.PI / 2), mat('#8a9088', { metal: .8 }), at(bx, hy + .18, bz));
  for (let i = 0; i < 5; i++) bake(new THREE.TorusGeometry(.8, .03, 4, 14), mat('#7a5a30'), at(bx + 1.3, hy + .75, bz + .3, i * .63, i * 1.1));
  bake(new THREE.SphereGeometry(.09, 8, 6), glow('#3aff70', 2.5), at(bx - .9, hy + .2, bz), false);
  light(bx, hy + .8, bz, '#3aff70', 5, 7);
  act(bx, hy + .5, bz, 'Open the hatch', () => G.api.keypad(() => warp(-1400, 34, 0, 'down the ladder…')), 2.6);
  around('Bunker Hatch', bx, bz, 7);
  place('Melting Desert', -620, 215, -440, -190, false);
}

/* ---------- west: the glow woods ---------- */
function glowWoods() {
  const stems = [], caps = [[], [], [], []], bits = [];
  const free = (x, z) => FLATS2.every(([fx, fz, r]) => Math.hypot(x - fx, z - fz) > r + 3);
  for (let i = 0; i < 620; i++) {
    const x = rr(-618, -292), z = rr(-188, 188); if (!free(x, z)) continue;
    const s = i % 17 === 0 ? rr(3, 4.6) : rr(.5, 1.9), t = { x, z, y: height(x, z) - .1, r: rr(0, 7), s, rz: rr(-.12, .12) };
    stems.push(t); caps[i % 4].push(t); block(x, z, .32 * s, t.y + 3 * s);
  }
  for (let i = 0; i < 900; i++) { const x = rr(-618, -292), z = rr(-188, 188); bits.push({ x, z, y: height(x, z) + .1, r: rr(0, 7), s: rr(.5, 1.6) }); }
  scatter(new THREE.CylinderGeometry(.22, .36, 3, 8).translate(0, 1.5, 0), glow('#cfe8ff', .25), stems);
  const cap = new THREE.SphereGeometry(1.5, 18, 8, 0, 7, 0, 1.45).scale(1, .72, 1).translate(0, 2.8, 0);
  ['#ff4fd8', '#3affd0', '#ffd23f', '#6a8cff'].forEach((c, i) => scatter(cap, mat(c, { emissive: c, ei: .75, side: true }), caps[i]));
  scatter(new THREE.ConeGeometry(.09, .4, 5), glow('#8aff3a', 1.2), bits);
  [[-355, 30], [-372, -34], [-430, 52], [-452, -70], [-505, 40], [-350, -96], [-556, -8], [-400, 8]].forEach(([x, z], i) => bouncePad(x, z, ['#ff4fd8', '#3affd0', '#ffd23f'][i % 3]));

  /* The Breathing Tree */
  const [tx, tz] = TREE, ty = height(tx, tz), bark = mat('#4a2a5a', { map: 'wood', rough: 1 });
  bake(new THREE.CylinderGeometry(3.4, 5.2, 18, 14), bark, at(tx, ty + 9, tz));
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; bake(new THREE.ConeGeometry(1, 8, 7), bark, at(tx + Math.cos(a) * 6, ty + .5, tz + Math.sin(a) * 6, -a, 0, 1.45)); }
  round(tx, tz, 4.7, 4.7, 18);
  const crown = new THREE.Group();
  [['#ff4fd8', 0, 0, 0, 11], ['#6a8cff', 8, -2, 3, 7], ['#3affd0', -8, -1, -3, 7.5], ['#ffd23f', 1, -3, -9, 6], ['#b05cff', -2, -2, 9, 6.5]].forEach(([c, x, y, z, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(c, { emissive: c, ei: .5, opacity: .86 })); m.position.set(x, y, z); crown.add(m); });
  crown.position.set(tx, ty + 24, tz);
  mover(tx, tz, 420, crown, (t) => { crown.scale.setScalar(1 + Math.sin(t * .9) * .07); crown.rotation.y = Math.sin(t * .13) * .3; });
  bake(new THREE.CircleGeometry(1.3, 20), mat('#0a0512'), at(tx + 4.65, ty + 1.3, tz, Math.PI / 2, 0, 0, .8, 1.3, 1), false);
  light(tx + 6, ty + 3, tz, '#ff4fd8', 18, 18);
  act(tx + 4.7, ty + 1.2, tz, 'Climb into the hollow', () => warp(-1400, 266, 0, 'the tree inhales'), 3);
  around('The Breathing Tree', tx, tz, 15);

  /* the saucer: stand in its beam */
  const [ux, uz] = UFO, ship = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.SphereGeometry(6, 28, 12).scale(1, .22, 1), mat('#aab4c8', { metal: .9, rough: .25 })), dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 10, 0, 7, 0, 1.6), mat('#7affd8', { emissive: '#2ac0a0', opacity: .8 }));
  dome.position.y = .9; const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 20, 20, 1, true), basic('#8affc8', { transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = -10.5;
  const lamps = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.35, 8, 6), basic('#fff')); m.position.set(Math.cos(i / 10 * 6.283) * 5.5, -.2, Math.sin(i / 10 * 6.283) * 5.5); return m; });
  ship.add(hull, dome, beam, ...lamps); ship.position.set(ux, 20, uz);
  const shipAt = v3(ux, 0, uz), shipLight = light(ux, 3, uz, '#8affc8', 16, 16);
  mover(ux, uz, 420, ship, (t) => {
    shipAt.set(ux + Math.cos(t * .09) * 22, height(ux, uz), uz + Math.sin(t * .09) * 22);
    ship.position.set(shipAt.x, shipAt.y + 20 + Math.sin(t * 1.3) * .5, shipAt.z); ship.rotation.y = t * .8; shipLight.pos.set(shipAt.x, shipAt.y + 3, shipAt.z);
    lamps.forEach((m, i) => m.material.color.setHSL((t * .6 + i / 10) % 1, 1, .6));
  });
  trigger(0, 0, 2.2, () => warp(-1400, -342, 0, 'BEAMED UP'), () => shipAt);
  around('UFO Clearing', ux, uz, 26);

  /* fireflies */
  const pts = new Float32Array(700 * 3); for (let i = 0; i < 700; i++) pts.set([rr(-600, -300), rr(.6, 9), rr(-180, 180)], i * 3);
  const flies = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts, 3)), new THREE.PointsMaterial({ color: '#f4ff7a', size: .22, toneMapped: false }));
  mover(-450, 0, 330, flies, (t) => { flies.position.set(Math.sin(t * .31) * 1.6, Math.sin(t * .7) * .5, Math.cos(t * .23) * 1.6); });
  place('Glow Woods', -620, -285, -188, 188, false);
}
const pads = [];
function bouncePad(x, z, color, y = height(x, z)) {
  bake(new THREE.CylinderGeometry(2.1, 2.3, .26, 24), mat(color, { emissive: color, ei: .8 }), at(x, y + .12, z));
  for (let i = 0; i < 7; i++) { const a = i * 2.4; bake(new THREE.CylinderGeometry(.28, .28, .06, 10), glow('#ffffff', .8), at(x + Math.cos(a) * (.4 + i * .2), y + .28, z + Math.sin(a) * (.4 + i * .2)), false); }
  pads.push({ x, z, y: y + .25 });
}

/* ---------- south: the upside fields ---------- */
function upsideFields() {
  const trunks = [], tops = [[], [], []];
  for (let i = 0; i < 260; i++) {
    const x = rr(-600, 130), z = rr(200, 435), s = rr(.7, 1.8), t = { x, z, y: rr(9, 34), r: rr(0, 7), s, rx: Math.PI + rr(-.2, .2) };
    trunks.push(t); tops[i % 3].push(t);
  }
  /* trees hang roots-up in mid air, with their shadows left behind on the ground */
  scatter(new THREE.CylinderGeometry(.2, .42, 3, 7).translate(0, 1.5, 0), mat('#7a4a3a'), trunks);
  ['#ff6fae', '#41e0ff', '#ffb14a'].forEach((c, i) => scatter(new THREE.IcosahedronGeometry(1.8, 0).translate(0, 4, 0), mat(c, { emissive: c, ei: .45 }), tops[i]));
  scatter(new THREE.CircleGeometry(1.6, 14).rotateX(-Math.PI / 2), mat('#241a38'), trunks.map((t) => ({ x: t.x, z: t.z, y: height(t.x, t.z) + .08, r: 0, s: t.s })));

  /* little floating houses, roof down */
  for (const [x, z, y, c] of [[-150, 250, 18, '#ff6a6a'], [-330, 330, 24, '#6aa8ff'], [60, 250, 16, '#ffd23f'], [-20, 350, 27, '#8aff7a'], [-440, 270, 20, '#c58bff'], [110, 400, 22, '#ff9ad0']]) {
    bake(boxGeo(7, 4.4, 6), mat(c, { map: 'siding' }), at(x, y, z, .3, 0, .08)); bake(new THREE.ConeGeometry(5.6, 3.4, 4), mat('#3a2a3a'), at(x, y - 3.9, z, .3 + .785, Math.PI, 0));
    bake(boxGeo(1.4, 2.2, .1), glow('#ffe9a0', .9), at(x + Math.sin(.3) * 3.05, y + .9, z + Math.cos(.3) * 3.05, .3), false);
    bake(new THREE.DodecahedronGeometry(3.6, 0), mat('#5a4030'), at(x, y + 3.6, z, 1, 0, 0, 1.3, .6, 1.2));
  }

  /* the duck. Somebody painted a number on it. */
  const [dx, dz] = DUCK, y = height(dx, dz), yellow = mat('#ffd21f', { emissive: '#6a5000', rough: .35 });
  const orb = (x, py, z, r, sx = 1, sy = 1, sz = 1, m = yellow) => bake(new THREE.SphereGeometry(r, 28, 18), m, at(dx + x, y + py, dz + z, 0, 0, 0, sx, sy, sz));
  orb(0, 5.2, 0, 7, 1.25, .8, 1); orb(5, 12.4, 0, 4.2); orb(-8.4, 7.4, 0, 2.4, 1.5, .7, .8); orb(9.2, 11.6, 0, 1.9, 1.5, .42, 1.3, mat('#ff7a1f', { emissive: '#5a2000' }));
  for (const s of [-1, 1]) { orb(7.9, 14, s * 2.1, .65, 1, 1, 1, mat('#111')); orb(-1, 6, s * 6.4, 2.8, 1.5, .8, .35); }
  round(dx, dz, 6.2, 4.9, 11);
  sign('0420', dx - 1, y + 4.4, dz - 7.35, Math.PI, { w: 6, h: 2, color: '#ff2f7a', font: 'bold 400px "Comic Sans MS", cursive' });
  sign('QUACK', dx - 1, y + 4.4, dz + 7.35, 0, { w: 6, h: 2, color: '#7b2bff', font: 'bold 260px Impact' });
  act(dx, y + 1.2, dz - 6.4, 'Squeeze the duck', () => G.api.quack(), 4);
  around('The Giant Duck', dx, dz, 17);

  /* a chess game nobody finished */
  const [cx, cz] = CHESS, cy = height(cx, cz), white = mat('#f2ecff', { rough: .3 }), black = mat('#1c1428', { rough: .3 });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) bake(boxGeo(4, .1, 4), (i + j) % 2 ? black : white, at(cx - 14 + i * 4, cy + .03, cz - 14 + j * 4), false);
  for (const [i, j, kind, m] of [[0, 0, 2, white], [4, 0, 3, white], [2, 1, 0, white], [5, 2, 1, white], [6, 4, 0, white], [3, 7, 3, black], [7, 7, 2, black], [1, 6, 0, black], [5, 5, 1, black], [2, 4, 0, black]]) {
    const x = cx - 14 + i * 4, z = cz - 14 + j * 4, h = [2.4, 3.4, 3.2, 4.6][kind];
    bake(new THREE.CylinderGeometry(.55, 1.3, h, 14), m, at(x, cy + h / 2, z));
    bake(kind === 2 ? boxGeo(1.7, .9, 1.7) : kind === 3 ? boxGeo(.4, 1.6, .4) : kind === 1 ? new THREE.ConeGeometry(.9, 1.8, 10) : new THREE.SphereGeometry(.85, 14, 10), m, at(x, cy + h + .5, z));
    if (kind === 3) bake(boxGeo(1.2, .4, .4), m, at(x, cy + h + .7, z));
    block(x, z, 1.1, cy + h);
  }
  around('Chess Field', cx, cz, 18);

  /* giant dice */
  for (const [x, z, s, ry] of [[-130, 340, 6, .5], [-117, 352, 4, 1.1], [-360, 250, 7, .2]]) {
    const gy = height(x, z); bake(boxGeo(s, s, s), white, at(x, gy + s / 2, z, ry));
    for (const [a, b] of [[-.26, -.26], [0, 0], [.26, .26], [-.26, .26], [.26, -.26]]) bake(new THREE.SphereGeometry(s * .09, 10, 8), mat('#ff2f7a'), at(x + (Math.cos(ry) * a + Math.sin(ry) * b) * s, gy + s, z + (Math.cos(ry) * b - Math.sin(ry) * a) * s));
    turned(x, z, s / 2, ry, gy + s);
  }

  /* the stairs to nowhere, and the island at the top of them */
  const [sx, sz] = STAIRS, sy = height(sx, sz), N = 44, RISE = .34, RUN = .55;
  for (let i = 0; i < N; i++) {
    const top = sy + (i + 1) * RISE, x = sx + i * RUN, c = `hsl(${Math.round(i * 360 / N)},90%,60%)`;
    bake(boxGeo(RUN + .06, .18, 3), mat(c, { emissive: c, ei: .5 }), at(x, top - .09, sz));
    solid(x - RUN / 2, x + RUN / 2 + .04, top - .18, top, sz - 1.5, sz + 1.5);
  }
  const ix = sx + N * RUN + 7, top = sy + N * RISE;
  bake(new THREE.CylinderGeometry(7.6, 7.2, .5, 32), mat('#59c06a', { rough: 1 }), at(ix, top - .25, sz));
  bake(new THREE.ConeGeometry(7.2, 9, 12), mat('#6a4a3a', { map: 'noise' }), at(ix, top - 5, sz, 0, Math.PI, 0));
  round(ix, sz, 7.4, 7.4, top, top - .5);
  bake(boxGeo(1.6, 3.2, .4), glow('#ffd23f', .7), at(ix + 5, top + 1.6, sz, Math.PI / 2)); bake(boxGeo(1.6, .5, 1.3), mat('#8a1f3d'), at(ix + 4.3, top + .6, sz));
  light(ix, top + 4, sz, '#ffd9a0', 16, 18);
  act(ix, top + .8, sz + 4, 'Open the sky chest', () => G.api.cache('sky', 420, ['prismtabs', 'volt'], 'A card: "you climbed all that way. good."'), 2.6);
  bake(boxGeo(1.6, .9, 1), mat('#a9702a', { map: 'wood' }), at(ix, top + .45, sz + 4)); solid(ix - .8, ix + .8, top, top + .9, sz + 3.5, sz + 4.5);
  place('Sky Island', ix - 8, ix + 8, sz - 8, sz + 8);
  pads.push({ x: ix - 3, z: sz - 4, y: top + .05 }); bake(new THREE.CylinderGeometry(1.4, 1.4, .1, 20), glow('#41e0ff', 1), at(ix - 3, top + .04, sz - 4));

  /* a well that goes the wrong way */
  const [wx, wz] = WELL, wy = height(wx, wz), brick = mat('#8a6a9a', { map: 'brick' });
  bake(new THREE.CylinderGeometry(1.5, 1.5, 1, 20, 1, true), mat('#8a6a9a', { map: 'brick', side: true }), at(wx, wy + .5, wz)); bake(new THREE.TorusGeometry(1.5, .16, 8, 24).rotateX(Math.PI / 2), brick, at(wx, wy + 1, wz));
  bake(new THREE.CircleGeometry(1.4, 24).rotateX(-Math.PI / 2), mat('#05020a'), at(wx, wy + .2, wz), false);
  for (const s of [-1, 1]) bake(boxGeo(.18, 2.6, .18), mat('#6a4a2a'), at(wx + s * 1.45, wy + 1.3, wz)); bake(new THREE.ConeGeometry(2.1, 1, 4), mat('#3a2a3a'), at(wx, wy + 3, wz, .785));
  block(wx, wz, 1.3, wy + 1);
  act(wx, wy + 1.2, wz - 1.6, 'Jump down the well', () => warp(-1400, 366, 0, 'you fall upwards'), 2.6);
  around('The Well', wx, wz, 8);
  place('Upside Fields', -620, 215, 190, 440, false);
}

/* ---------- sealed rooms ---------- */
const cx = -1400;
function shell(z0, z1, w, h, wall, floor, ceil = wall) {
  const d = z1 - z0, mz = (z0 + z1) / 2;
  bake(boxGeo(w, .1, d), floor, at(cx, -.04, mz), false); bake(boxGeo(w, .3, d), ceil, at(cx, h + .15, mz), false);
  for (const s of [-1, 1]) { bake(boxGeo(.4, h, d), wall, at(cx + s * (w / 2 + .2), h / 2, mz)); solid(cx + (s < 0 ? -w / 2 - .4 : w / 2), cx + (s < 0 ? -w / 2 : w / 2 + .4), 0, h, z0, z1); bake(boxGeo(w + .8, h, .4), wall, at(cx, h / 2, s < 0 ? z0 - .2 : z1 + .2)); solid(cx - w / 2, cx + w / 2, 0, h, s < 0 ? z0 - .4 : z1, s < 0 ? z0 : z1 + .4); }
}
function exit(x, z, label, to, yaw, text = 'back up you go') {
  bake(boxGeo(1.2, 2.4, .14), glow('#3aff70', .7), at(x, 1.2, z), false);
  sign('EXIT', x, 2.75, z, 0, { w: 1.2, h: .4, color: '#3aff70' }); sign('EXIT', x, 2.75, z + .01, Math.PI, { w: 1.2, h: .4, color: '#3aff70' });
  act(x, 1.2, z, label, () => warp(to[0], to[1], yaw, text), 2.6);
}
function local(kind, name, x, z, lines, y = 0, scale = 1) {
  const c = creature(kind); c.g.position.set(x, y, z); c.g.scale.setScalar(scale);
  const q = { g: c.g, name, lines, say: rr(1, 3) }; G.weirdos.push(q);
  mover(x, z, 40, c.g, (t, p, dt) => {
    c.body.position.y = Math.abs(Math.sin(t * 2 + x)) * .08 + c.float;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < 10) c.g.rotation.y = Math.atan2(p.x - x, p.z - z);
    if (d < 6 && (q.say -= dt) <= 0) { q.say = rr(5, 9); G.api.bubble(q, pick(lines)); }
  });
}
function bunker() {
  const concrete = mat('#6c7068', { map: 'concrete', rough: 1 }), steel = mat('#8a9094', { metal: .7, rough: .4 }), floor = mat('#3f4440', { map: 'concrete' });
  shell(-12, 38, 16, 3.6, concrete, floor);
  /* partitions with one doorway each */
  for (const [z, gap] of [[24, 0], [8, -4]]) for (const [a, b] of [[-8, gap - 1.2], [gap + 1.2, 8]]) { bake(boxGeo(b - a, 3.6, .4), concrete, at(cx + (a + b) / 2, 1.8, z)); solid(cx + a, cx + b, 0, 3.6, z - .2, z + .2); }
  exit(cx, 37.6, 'Climb the ladder', [HATCH[0], HATCH[1] + 3], Math.PI);
  sign('SHELTER 7\nDAY 1,204', cx - 5, 2.3, 24.25, 0, { w: 3.4, h: 1.2, color: '#ffd23f', font: 'bold 100px monospace' });
  /* bunks */
  for (const z of [28, 32]) for (const s of [-1, 1]) { for (const y of [.5, 1.9]) bake(boxGeo(1.3, .18, 2.4), mat('#4a5a3a'), at(cx + s * 7, y, z)); solid(cx + s * 7 - .65, cx + s * 7 + .65, 0, 2, z - 1.2, z + 1.2); }
  /* control room */
  const scr = document.createElement('canvas'); scr.width = 256; scr.height = 160; const s2 = scr.getContext('2d'), tex = new THREE.CanvasTexture(scr);
  const screens = new THREE.Group();
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), basic('#fff', { map: tex })); m.position.set(cx + 7.78, 2.2, 10.6 + i * 3.4); m.rotation.y = -Math.PI / 2; screens.add(m); }
  let next = 0;
  mover(cx, 16, 60, screens, (t) => {
    if (t < next) return; next = t + .12;
    s2.fillStyle = '#021206'; s2.fillRect(0, 0, 256, 160); s2.strokeStyle = '#3aff70'; s2.fillStyle = '#3aff70'; s2.font = 'bold 16px monospace';
    s2.beginPath(); for (let x = 0; x < 256; x += 6) s2.lineTo(x, 80 + Math.sin(x * .07 + t * 5) * 30 * Math.sin(t + x * .01)); s2.stroke();
    s2.fillText(pick(['THEY ARE IN THE SKY', 'THE EYE BLINKED', 'DO NOT PRESS IT', 'DUCK STABLE', 'WHO IS PLAYING?', 'SIGNAL FOUND']), 10, 24); s2.fillText(String(Math.floor(t * 137) % 99999).padStart(5, '0'), 10, 148); tex.needsUpdate = true;
  });
  bake(boxGeo(1.4, 1, 10), steel, at(cx + 6.6, .5, 16)); solid(cx + 5.9, cx + 7.3, 0, 1, 11, 21);
  bake(new THREE.CylinderGeometry(.5, .6, 1, 14), steel, at(cx, .5, 15)); bake(new THREE.SphereGeometry(.4, 16, 10, 0, 7, 0, 1.6), glow('#ff1f1f', 1.4), at(cx, 1, 15)); solid(cx - .6, cx + .6, 0, 1, 14.4, 15.6);
  sign('DO NOT PRESS', cx, 2.9, 8.25, 0, { w: 3, h: .5, color: '#ff4040' });
  act(cx, 1.2, 15, 'Press the red button', () => G.api.redButton(), 2.4);
  /* stores */
  for (const x of [-6.8, -3.4, 2, 5.4]) { bake(boxGeo(2.2, 2.2, .9), steel, at(cx + x, 1.1, -11.3)); for (let k = 0; k < 9; k++) bake(boxGeo(.5, .4, .5), mat(pick(['#a4262c', '#2e6f9e', '#c9a227', '#3f8a55'])), at(cx + x - .7 + (k % 3) * .7, .45 + Math.floor(k / 3) * .7, -10.7)); solid(cx + x - 1.1, cx + x + 1.1, 0, 2.2, -11.8, -10.8); }
  bake(boxGeo(1.6, 1.2, 1), mat('#2a4a2a', { metal: .5 }), at(cx + 6, .6, -5)); solid(cx + 5.2, cx + 6.8, 0, 1.2, -5.5, -4.5);
  act(cx + 6, 1, -5, 'Crack the safe', () => G.api.cache('bunker', 750, ['prismtabs', 'aurelio', 'volt'], 'The logbook ends: "the sky started breathing. we stayed."'), 2.6);
  local('toaster', 'Sergeant Crumbs', cx - 4, -4, ['HALT. password?', 'i have guarded this since the toast', 'do NOT press the button', 'is it still happening up there?']);
  for (const [x, z, c] of [[0, 31, '#ffd8a0'], [0, 16, '#8affb0'], [0, -2, '#ffd8a0'], [6, 16, '#3aff70'], [-5, -8, '#ff6a4a']]) light(cx + x, 3, z, c, 12, 13);
  place('The Bunker', cx - 9, cx + 9, -13, 39);
}
function yellowHalls() {
  const z0 = 130, C = 5, N = 7, yellow = mat('#c9b84a', { emissive: '#4a4210', rough: 1 }), carpet = mat('#8a7a30', { map: 'noise', rough: 1 });
  shell(z0, z0 + N * C, N * C, 3.2, yellow, carpet, mat('#d8d0a0', { emissive: '#3a3620' }));
  /* a maze with exactly one way between any two spots */
  const seen = new Set(['0,0']), open = new Set(), stack = [[0, 0]];
  while (stack.length) {
    const [i, j] = stack[stack.length - 1], next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(a + ',' + b));
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = pick(next); seen.add(a + ',' + b); open.add(`${Math.min(i, a)},${Math.min(j, b)},${i === a ? 'z' : 'x'}`); stack.push([a, b]);
  }
  const x0 = cx - (N * C) / 2;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = x0 + i * C, z = z0 + j * C;
    if (i < N - 1 && !open.has(`${i},${j},x`)) { bake(boxGeo(.3, 3.2, C + .3), yellow, at(x + C, 1.6, z + C / 2)); solid(x + C - .15, x + C + .15, 0, 3.2, z, z + C); }
    if (j < N - 1 && !open.has(`${i},${j},z`)) { bake(boxGeo(C + .3, 3.2, .3), yellow, at(x + C / 2, 1.6, z + C)); solid(x, x + C, 0, 3.2, z + C - .15, z + C + .15); }
    if ((i + j) % 2 === 0) { bake(boxGeo(1.6, .05, .5), glow('#fffbe0', 1.4), at(x + C / 2, 3.16, z + C / 2), false); light(x + C / 2, 2.8, z + C / 2, '#fff2a0', 7, 9); }
  }
  exit(cx + N * C / 2 - 2.5, z0 + N * C - .5, 'Try the door', [46, 37], Math.PI, 'you no-clip back to the alley');
  act(x0 + C * .5, 1, z0 + N * C - 1.2, 'Pick up the lonely briefcase', () => G.api.cache('halls', 333, ['prismtabs'], 'A note: "if the hum changes, do not turn around."'), 2.6);
  bake(boxGeo(.8, .5, .2), mat('#4a2a18'), at(x0 + C * .5, .25, z0 + N * C - 1));
  local('tv', 'The Host', x0 + C * 3.5, z0 + C * 3.5, ['you have been here before', 'the exit moved again', 'bzzzt… stay tuned', 'do you hear the humming?']);
  place('Yellow Halls', x0, x0 + N * C, z0, z0 + N * C);
  /* the way in: a patch of the back-alley wall that is not quite there */
  const glitch = canvasTex(128, 192, (c, w, h) => { for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(${pick(['201,184,74', '255,60,200', '60,240,220', '30,16,40'])},${rr(.25, .8)})`; c.fillRect(rr(-20, w), rr(0, h), rr(8, 60), rr(2, 9)); } }, false);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), basic('#fff', { map: glitch, transparent: true, opacity: .5 })); patch.position.set(37.4, 1.15, 40.8); patch.rotation.y = Math.PI;
  mover(37.4, 40.8, 50, patch, (t) => { patch.material.opacity = Math.sin(t * 7) > .93 ? .95 : .22 + Math.sin(t * 1.7) * .1; patch.position.x = 37.4 + (Math.sin(t * 23) > .96 ? .12 : 0); });
  trigger(37.4, 40.4, .75, () => warp(x0 + 2.5, z0 + 2.5, Math.PI * 1.25, 'you slip through the wall'));
}
function mindRoom() {
  const flesh = mat('#5a1f5a', { map: 'noise', emissive: '#2a0830' });
  shell(-160, -130, 22, 8, flesh, mat('#2a0f33', { map: 'noise' }));
  const brain = new THREE.Group();
  for (let i = 0; i < 60; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + .5) / 60), m = new THREE.Mesh(new THREE.TorusGeometry(.42, .2, 6, 12), mat('#ff8ac0', { emissive: '#a02a60', ei: .6 })); m.position.set(Math.sin(b) * Math.cos(a) * 1.8, Math.cos(b) * 1.2, Math.sin(b) * Math.sin(a) * 1.6); m.rotation.set(a, b, i); brain.add(m); }
  brain.position.set(cx, 4.4, -154);
  mover(cx, -145, 60, brain, (t) => { brain.rotation.y = t * .4; brain.scale.setScalar(1 + Math.pow(Math.max(0, Math.sin(t * 3)), 8) * .12); });
  for (let i = 0; i < 26; i++) { const s = i % 2 ? -1 : 1, x = cx + s * 10.8, y = rr(1, 7), z = rr(-158, -132), r = rr(.2, .6); bake(new THREE.SphereGeometry(r, 14, 10), mat('#f4ece4', { emissive: '#666' }), at(x, y, z)); bake(new THREE.SphereGeometry(r * .45, 10, 8), glow(pick(['#2affd0', '#ff2f7a', '#7b2bff']), 1), at(x - s * r * .75, y, z), false); }
  exit(cx, -130.4, 'Crawl back out of the mouth', [HEAD[0], HEAD[1] + 10], Math.PI, 'it spits you out');
  act(cx, 1.2, -154, 'Touch the brain', () => G.api.cache('mind', 222, ['prismtabs'], 'For one second you remember everything you never did.'), 4);
  local('eyeball', 'The Thought', cx - 6, -148, ['you thought of me first', 'think quieter', 'whose head is this?']);
  local('moon', 'Old Feeling', cx + 6, -148, ['i used to be important', 'you left the stove on in 2009', 'shhh. he is dreaming you']);
  for (const [x, z, c] of [[0, -154, '#ff5fa8'], [-7, -138, '#7b2bff'], [7, -138, '#2affd0'], [0, -144, '#ff3060']]) light(cx + x, 4, z, c, 14, 15);
  place('The Mind', cx - 12, cx + 12, -161, -129);
}
function tomb() {
  const gold = mat('#c99a3a', { map: 'brick', metal: .4 });
  shell(-262, -230, 20, 5, gold, mat('#4a3418', { map: 'brick' }), mat('#2a1c0c'));
  const tiles = [];
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, .06, 1.8), basic('#333')); m.position.set(cx - 5 + i * 2, .05, -251 + j * 2); g.add(m); tiles.push(m); }
  const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(.9, 2), mat('#e8eeff', { metal: 1, rough: .08, emissive: '#445' })); disco.position.set(cx, 4, -246); g.add(disco);
  mover(cx, -246, 60, g, (t) => { const beat = Math.floor(t * 2.1); tiles.forEach((m, i) => m.material.color.setHSL(((i * 7 + beat * 3) % 17) / 17, 1, (i + beat) % 3 ? .28 : .6)); disco.rotation.y = t; });
  bake(boxGeo(2, 1.1, 4), mat('#d9b04a', { metal: .7, rough: .3 }), at(cx, .55, -259)); solid(cx - 1, cx + 1, 0, 1.1, -261, -257);
  act(cx, 1.3, -256.6, 'Lift the sarcophagus lid', () => G.api.cache('tomb', 500, ['aurelio', 'volt'], 'Inside: sunglasses, a receipt from 2400 BC, and cash.'), 2.8);
  local('banana', 'Pharaoh Peel', cx - 6, -255, ['you may dance', 'i ruled for a thousand weeks', 'nobody leaves before the drop']);
  local('cactus', 'DJ Mummy', cx + 6, -255, ['this one goes out to the living', 'wrap it up… never']);
  exit(cx, -230.4, 'Leave the tomb', [PYRAMID[0] + 5, PYRAMID[1] - 19], 0);
  for (const [x, z, c] of [[-6, -252, '#ff3fa0'], [6, -252, '#41e0ff'], [0, -238, '#ffb14a']]) light(cx + x, 4, z, c, 13, 14);
  place('The Tomb', cx - 11, cx + 11, -263, -229);
}
function rootRoom() {
  const wood = mat('#4a2e1c', { map: 'wood', rough: 1 });
  shell(252, 278, 18, 6, wood, mat('#2f3a1c', { map: 'noise' }), mat('#20120a'));
  for (let i = 0; i < 26; i++) { const x = cx + rr(-8.5, 8.5), z = rr(253, 277), h = rr(1, 4); bake(new THREE.ConeGeometry(.2, h, 6), wood, at(x, 6 - h / 2, z, 0, Math.PI)); }
  for (let i = 0; i < 40; i++) { const x = cx + (i % 2 ? -1 : 1) * rr(6.5, 8.6), z = rr(253, 277), s = rr(.15, .6), c = pick(['#ff4fd8', '#3affd0', '#ffd23f']); bake(new THREE.CylinderGeometry(s * .25, s * .35, s * 2, 6), mat('#e8dcc8'), at(x, s, z)); bake(new THREE.SphereGeometry(s, 10, 6, 0, 7, 0, 1.6), glow(c, 1), at(x, s * 2, z)); }
  bouncePad(cx - 3, 262, '#3affd0', 0);
  local('frog', 'Grandmother Root', cx, 256, ['the tree is one very long thought', 'sit. the mushrooms are gossiping', 'you smell like upstairs'], 0, 1.7);
  act(cx + 4, 1, 258, 'Dig in the soft dirt', () => G.api.cache('roots', 180, ['caps', 'caps'], 'Buried: coins older than the town, and some friends.'), 2.6);
  bake(new THREE.SphereGeometry(.6, 10, 6, 0, 7, 0, 1.6), mat('#2a1a0c'), at(cx + 4, 0, 258));
  exit(cx, 277.6, 'Climb back up the hollow', [TREE[0] + 8, TREE[1]], -Math.PI / 2, 'the tree exhales');
  for (const [x, z, c] of [[-5, 258, '#8aff3a'], [5, 268, '#ff4fd8'], [0, 274, '#ffb14a']]) light(cx + x, 3.5, z, c, 12, 13);
  place('Root Room', cx - 10, cx + 10, 251, 279);
}
function saucerRoom() {
  const metal = mat('#8a94a8', { metal: .85, rough: .3 });
  shell(-360, -332, 20, 4.4, metal, mat('#3a4254', { metal: .6, rough: .3 }), mat('#20263a'));
  const stars = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#05061a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let i = 0; i < 160; i++) c.fillRect(rr(0, w), rr(0, h), 1.6, 1.6); c.fillStyle = '#2d6c96'; c.beginPath(); c.arc(180, 190, 110, 0, 7); c.fill(); });
  const win = new THREE.Group();
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), basic('#fff', { map: stars })); m.position.set(cx + s * 9.95, 2.3, -346); m.rotation.y = -s * Math.PI / 2; win.add(m); }
  mover(cx, -346, 60, win, (t) => (stars.offset.x = t * .02));
  bake(new THREE.CylinderGeometry(1.2, .7, 1, 16), metal, at(cx, .5, -352)); solid(cx - 1.2, cx + 1.2, 0, 1, -353.2, -350.8); bake(new THREE.TorusGeometry(1.5, .1, 8, 30).rotateX(Math.PI / 2), glow('#41e0ff', 1.3), at(cx, 3.4, -352), false);
  act(cx, 1.2, -350.4, 'Touch the glowing console', () => G.api.cache('saucer', 404, ['prismtabs', 'volt'], 'It downloads something into you. Also, money.'), 2.6);
  local('alien', 'Zib', cx - 4, -349, ['we only wanted to ask directions', 'your duck is very large', 'hold still (for science)'], 0);
  local('alien', 'Zab', cx + 4, -349, ['is this the beige planet?', 'we have been circling for 80 years', 'please rate your abduction']);
  exit(cx, -332.4, 'Step on the beam home', [UFO[0] - 28, UFO[1]], -Math.PI / 2, 'BEAMED DOWN');
  for (const [x, z, c] of [[0, -352, '#41e0ff'], [-7, -340, '#8affc8'], [7, -340, '#b04cff']]) light(cx + x, 3.6, z, c, 13, 14);
  place('The Saucer', cx - 11, cx + 11, -361, -331);
}
function upsideRoom() {
  const paper = mat('#3a5a8a', { map: 'siding' });
  shell(350, 380, 18, 7, paper, mat('#ddd8c8', { emissive: '#333' }), mat('#8a5c3a', { map: 'wood' }));
  /* the furniture is on the ceiling. you are standing on the ceiling. */
  const wood = mat('#c98a4a', { map: 'wood' });
  for (const [x, z] of [[-4, 358], [4, 368], [-3, 373]]) { bake(boxGeo(2.6, .14, 1.6), wood, at(cx + x, 6, z)); for (const a of [-1.1, 1.1]) for (const b of [-.6, .6]) bake(boxGeo(.12, .94, .12), wood, at(cx + x + a, 6.53, z + b)); bake(new THREE.ConeGeometry(.5, .6, 12, 1, true), glow('#ffd9a0', 1), at(cx + x, 5.2, z, 0, Math.PI), false); }
  bake(boxGeo(5, 1, 1.8), mat('#a4262c'), at(cx + 5, 6.45, 356)); bake(boxGeo(5, 1.1, .4), mat('#a4262c'), at(cx + 5, 5.9, 355.2));
  for (let i = 0; i < 5; i++) bouncePad(cx + [-5, 0, 5, -4, 4][i], [362, 365, 362, 372, 374][i], ['#ff4fd8', '#3affd0', '#ffd23f', '#6a8cff', '#ff4fd8'][i], 0);
  local('wizard', 'Upsidedown Merlin', cx, 376, ['you are the one upside down', 'gravity is mostly a rumour here', 'bounce, child. bounce.'], 0);
  act(cx - 7, 1, 377, 'Open the drawer that fell up', () => G.api.cache('upside', 260, ['aurelio'], 'A photo of this room, the right way round. You are in it.'), 2.6);
  bake(boxGeo(1.2, .9, .8), wood, at(cx - 7, .45, 377.6));
  exit(cx, 350.4, 'Fall back up the well', [WELL[0], WELL[1] - 5], 0, 'you fall downwards');
  for (const [x, z, c] of [[-4, 358, '#ffd9a0'], [4, 368, '#41e0ff'], [0, 376, '#c58bff']]) light(cx + x, 4.6, z, c, 13, 15);
  place('Upside Room', cx - 10, cx + 10, 349, 381);
}

/* Dr. Fizz sells the strange new things from a cart in the park */
function tripCart() {
  const x = 26, z = 11.5, wood = mat('#a9702a', { map: 'wood' });
  bake(boxGeo(2.6, .9, 1), mat('#7a3fd0'), at(x, .75, z)); bake(boxGeo(2.8, .1, 1.2), wood, at(x, 1.25, z));
  for (const s of [-1, 1]) { bake(new THREE.TorusGeometry(.35, .07, 8, 18), mat('#222'), at(x + s * 1, .38, z - .56)); bake(boxGeo(.08, 1.4, .08), wood, at(x + s * 1.25, 1.9, z + .45)); }
  for (let i = 0; i < 8; i++) bake(boxGeo(.36, .08, 1.3), mat(i % 2 ? '#ff4fa3' : '#ffd23f', { emissive: i % 2 ? '#80204f' : '#806810' }), at(x - 1.26 + i * .36, 2.62, z + .1, 0, -.12));
  ['#ff4fa3', '#41e0ff', '#8aff5a', '#ffd23f', '#b04cff', '#ff7a18'].forEach((c, i) => bake(new THREE.CylinderGeometry(.08, .1, .3, 10), glow(c, .9), at(x - 1 + i * .4, 1.46, z - .2), false));
  solid(x - 1.4, x + 1.4, -1, 1.3, z - .6, z + .6);
  sign('DR. FIZZ · TRIP CART', x, 2.95, z - .45, Math.PI, { w: 3, h: .45, color: '#ffd23f', bg: '#1a0b2e', font: 'bold 70px Impact' });
  local('mushroom', 'Dr. Fizz', x, z + 1.3, ['one drop and you are a cartoon', 'i am not a licensed anything', 'walls are a suggestion with my fizz', 'slow syrup. fast road. think about it']);
  act(x, 1.3, z - .8, 'Shop at Dr. Fizz', () => G.api.shop('fizz'), 2.8);
}

export function buildBeyond(sc) {
  scene = sc;
  ground(); gates(); desert(); glowWoods(); upsideFields();
  bunker(); yellowHalls(); mindRoom(); tomb(); rootRoom(); saucerRoom(); upsideRoom(); tripCart(); buildDims(sc); buildFarWest(sc);
  let cool = 0;
  G.hooks.push((dt, t) => {
    const P = G.player; if (!P) return;
    const p = P.pos;
    for (const m of movers) { const on = m.range > 1e8 || Math.abs(p.x - m.x) < m.range && Math.abs(p.z - m.z) < m.range; m.obj.visible = on; if (on) m.tick(t, p, dt); }
    const k = strange(p.x, p.z);
    G.strange = k;
    G.zone = k ? { wob: .06 * k, chr: .16 * k } : null;
    cool -= dt;
    if (!G.playing || G.driving || P.seat) return;
    for (const pad of pads) if (Math.hypot(p.x - pad.x, p.z - pad.z) < 2 && p.y < pad.y + .12 && p.y > pad.y - .5 && P.vel.y <= .1) { P.vel.y = pad.y > 5 ? 9 : 12.5; P.grounded = false; p.y = pad.y + .13; G.api.boing(); }
    if (cool > 0) return;
    for (const q of triggers) {
      const c = q.when ? q.when() : q;
      if (Math.hypot(p.x - c.x, p.z - c.z) < q.r && Math.abs(p.y - height(c.x, c.z)) < 3) { cool = 2; q.fn(); break; }
    }
  });
}

export { at, glow, basic, solid, block, round, act, light, sign, place, local, mover, bouncePad, scatter };
