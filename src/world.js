import { buildCourt } from './hoops.js';
import { buildPoolHall } from './pool.js';
import { buildCasino } from './casino.js';
import * as THREE from 'three';
import { G, V, rnd, rr, pick, clamp, smooth, mat, boxGeo, bake, bakeObject, Frame, textPlane, canvasTex } from './util.js';
import { ITEMS, ITEM } from './catalog.js';
import { model } from './models.js';
import { compact } from './vehicles.js';
import { buildCave, caveFloor, caveFlat, inCaveArea } from './cave.js';
import { buildCamp, CAMP } from './camp.js';
import { buildUaua } from './uaua.js';
import { buildBeyond, FLATS2, inPocket } from './beyond.js';
import { buildHighway, roadFlat, roadDist, HALF, exitFlat, nearExit } from './highway.js';
import { buildBowling, inAlley } from './bowling.js';
import { buildJail } from './jail.js';
import { buildFactory } from './factory.js';
import { VAULT, createDancers } from './vault.js';
import { newHeight } from './newterrain.js';
import { buildSuburb, inSuburb, suburbFlat } from './suburb.js';
import { DELIS, inDeli } from './delis.js';
import { buildNewLands } from './newlands.js';
import { buildCoast, wavy, surf, uTime, COAST } from './coast.js';
import { buildMansion, inPlot, inHouse, plotFlat } from './mansion.js';
import { buildBawabeh, inBaw, bawFlat } from './bawabeh.js';

export const LAKE = { x: -175, z: 30, r: 22 };
const FLATS = [[-205, -42, 10], [-150, -85, 9], [-232, 62, 11], [-150, 50, 8]];
export function height(x, z) {
  if (inPocket(x, z)) return 0;
  const cave = caveFloor(x, z); if (cave !== null) return cave;
  const flat = roadFlat(x, z);
  if (Math.abs(roadDist(x, z)) <= HALF + 1) return 0;
  if (x > 315) return newHeight(x, z) * flat;   // the New Lands, east of the highway
  if (z < COAST.z - 1 && z > -503) return -Math.min(1.2, Math.min(COAST.z - 1 - z, z + 503) * .2) * exitFlat(x, z);   // the sea bed, stopping short of the highway
  let h = 0;
  const f = Math.max(smooth(-122, -150, x), smooth(-90, -125, z), smooth(105, 135, z)) * (x < 115 ? 1 : 0);
  if (f > 0) {
    h = f * (Math.sin(x * .071) * Math.cos(z * .063) * 2.2 + Math.sin(x * .19 + z * .13) * .5 + .6);
    for (const [fx, fz, r] of FLATS) h *= smooth(r, r + 14, Math.hypot(x - fx, z - fz));
    for (const [fx, fz, r] of FLATS2) h *= smooth(r, r + 14, Math.hypot(x - fx, z - fz));
    const d = Math.hypot(x - LAKE.x, z - LAKE.z);
    h = h * smooth(LAKE.r, LAKE.r + 16, d) - 2.4 * (1 - smooth(LAKE.r * .55, LAKE.r + 2, d));
    h *= caveFlat(x, z) * smooth(9, 20, Math.hypot(x - CAMP.x, z - CAMP.z)) * plotFlat(x, z) * bawFlat(x, z) * suburbFlat(x, z) * (1 - smooth(360, 384, -z));
  }
  if (x > 150) h = -(x - 150) * .075;
  return Math.max(h, -3.5) * flat;
}

export const night = { windows: null, bulbs: null, lamps: [] };
let scene;
const M = {};
const lit = (c, ei = 1.2) => mat(c, { emissive: c, ei });
const place = (name, x0, x1, z0, z1, secret = false) => G.places.push({ name, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), secret });
const dyn = (mesh, frame, x, y, z, ry = 0) => { mesh.applyMatrix4(frame.mtx(x, y, z, ry)); scene.add(mesh); return mesh; };
const sign = (F, text, x, y, z, o, ry = 0) => dyn(textPlane(text, o), F, x, y, z, ry);
const staff = (role, F, x, z, ry, extra = {}) => G.staff.push({ role, pos: F.p(x, extra.y || 0, z), yaw: F.rot + ry, ...extra });
G.staff = [];
const tags = {};
function priceTag(F, price, x, y, z, ry) {
  const m = tags[price] || (tags[price] = textPlane('$' + price, { w: .2, h: .08, color: '#111', bg: '#f3efe2', font: 'bold 260px Arial', glow: false }).material);
  bake(new THREE.PlaneGeometry(.2, .08), m, F.mtx(x, y, z, ry), false);
}
function product(F, it, x, y, z, ry = 0, s = it.model === 'bottle' ? 1.45 : 2) {
  const o = model(it); o.scale.setScalar(s);
  bakeObject(o, F.mtx(x, y, z, ry));
}
/* a shelf run facing local +z (rotate with ry) stocked with real product models */
function shelf(F, x, z, ry, items, { tiers = 3, fridge = false, slot = .46, shop } = {}) {
  const cols = Math.ceil(items.length / tiers), w = Math.max(1.4, cols * slot + .1);
  const S = new Frame(0, 0, 0); S.m = F.mtx(x, 0, z, ry); S.rot = F.rot + ry;
  const body = fridge ? M.steel : M.shelf;
  S.box(0, 1.1, -.24, w, 2.2, .06, fridge ? lit('#bfdcff', .35) : body);
  S.box(-w / 2, 1.1, 0, .06, 2.2, .52, body); S.box(w / 2, 1.1, 0, .06, 2.2, .52, body);
  S.box(0, .2, 0, w, .4, .52, body);
  S.box(0, 2.22, 0, w, .08, .56, fridge ? lit('#dff0ff', .9) : body);
  S.solid(0, 1.1, -.02, w, 2.2, .56);
  items.forEach((it, i) => {
    const c = i % cols, r = Math.floor(i / cols), px = -w / 2 + .05 + slot * (c + .5), py = .5 + r * .55;
    if (i % cols === 0) S.box(0, py - .03, 0, w, .035, .5, M.shelfLip);
    product(S, it, px - .1, py, .12); product(S, it, px + .1, py, .12); product(S, it, px, py, -.08);
    priceTag(S, it.price, px, py - .03, .262, 0);
    S.use(px, py + .1, .15, () => `${it.name} · $${it.price}  —  inspect`, () => G.api.inspect(it, shop), 2.6);
  });
  if (fridge) S.box(0, 1.35, .27, w, 1.75, .01, mat('#cfe8ff', { opacity: .1, rough: .05 }));
}
function counter(F, x, z, w, ry, label, shop, role, name) {
  const S = new Frame(0, 0, 0); S.m = F.mtx(x, 0, z, ry); S.rot = F.rot + ry;
  S.box(0, .5, 0, w, 1, .7, M.wood, true); S.box(0, 1.03, 0, w + .1, .06, .8, M.counterTop);
  S.box(w * .28, 1.18, -.05, .42, .22, .35, M.dark); S.box(w * .28, 1.33, -.12, .3, .18, .04, lit('#3fe08a', .7));
  if (shop) S.use(0, 1.15, .3, label, () => G.api.shop(shop), 2.8);
  staff(role, S, -.2, -.85, 0, { name, shop });
}
function building(o) {
  const { x, z, face = 's', w, d, h = 4, wall, inner, floor = M.tile, windows = true, name, signText = name, color = '#ffd9a0' } = o;
  const F = new Frame(x, 0, z, face === 's' ? 0 : Math.PI), dw = 2.4, sw = (w - dw) / 2;
  F.box(0, .03, -d / 2, w, .06, d, floor);
  F.box(0, h / 2, -d + .125, w, h, .25, wall, true);
  for (const s of [-1, 1]) {
    F.box(s * (w / 2 - .125), h / 2, -d / 2, .25, h, d, wall, true);
    const cx = s * (dw / 2 + sw / 2);
    if (windows) {
      F.box(cx, .3, -.125, sw, .6, .25, wall);
      F.box(cx, 1.75, -.125, sw, 2.3, .06, M.glass); F.solid(cx, 1.45, -.125, sw, 2.9, .25);
      for (const mx of [dw / 2, dw / 2 + sw / 2, w / 2 - .1]) F.box(s * mx, 1.75, -.1, .1, 2.3, .12, M.dark);
      F.box(cx, (h + 2.9) / 2, -.125, sw, h - 2.9, .25, wall);
    } else F.box(cx, h / 2, -.125, sw, h, .25, wall, true);
  }
  F.box(0, (h + 2.9) / 2, -.125, dw, h - 2.9, .25, wall);
  F.box(0, h + .1, -d / 2, w + .3, .2, d + .3, M.roof);
  F.box(0, h + .4, 0, w + .3, .4, .2, M.roof);
  if (inner) {
    F.box(0, h / 2, -d + .27, w - .5, h - .05, .03, inner);
    for (const s of [-1, 1]) F.box(s * (w / 2 - .27), h / 2, -d / 2, .03, h - .05, d - .5, inner);
  }
  if (!o.dark) for (let i = -1; i <= 1; i += 2) F.box(i * w / 4, h - .04, -d / 2, .5, .05, Math.min(d - 3, 6), lit('#fff6e6', .85));
  F.light(0, h - .7, -d / 2, o.lightColor || '#fff0da', o.dark ? 7 : 14, Math.max(w, d));
  sign(F, signText, 0, h + .02 - .5, .14, { w: Math.min(w - 1, 8), h: .9, color });
  F.box(0, 2.98, .35, dw + .8, .12, .7, M.dark);
  const panels = [-1, 1].map((s) => dyn(new THREE.Mesh(new THREE.BoxGeometry(dw / 2, 2.85, .05), M.glassDoor), F, s * dw / 4, 1.45, -.12));
  G.doors.push({ pos: F.p(0, 0, -.12), panels: panels.map((p, i) => ({ p, base: p.position.clone(), dir: F.p(i ? 1 : -1, 0, 0).sub(F.p(0, 0, 0)) })), open: 0 });
  const a = F.p(-w / 2, 0, 0), b = F.p(w / 2, 0, -d);
  place(name, a.x, b.x, a.z, b.z);
  return F;
}

function terrain() {
  const g = new THREE.PlaneGeometry(560, 360, 280, 180); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y - .02);
    const n = Math.sin(x * .3) * Math.sin(z * .23) * .5 + rnd() * .35;
    c.set(x > 122 ? '#c9b283' : '#3d5a2a').offsetHSL(0, 0, n * .045);
    if (x < -135 && y > -.3) c.lerp(new THREE.Color('#3f3d22'), clamp(Math.sin(x * .05 + z * .09)));
    if (y < -.6 && x < 0) c.set('#3a3526');
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  /* cut the ground away under Alc's house so the basement stairs are not full of grass */
  const ix = g.index.array, keep = [];
  for (let i = 0; i < ix.length; i += 3) if (!inHouse((p.getX(ix[i]) + p.getX(ix[i + 1]) + p.getX(ix[i + 2])) / 3, (p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3)) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(keep);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 140, uv.getY(i) * 90);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: mat('#fff', { map: 'noise' }).map });
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; scene.add(t);
}
function water() {
  const n = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#8080ff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${rr(80, 180)},${rr(80, 180)},255,.35)`; x.beginPath(); x.ellipse(rr(0, w), rr(0, h), rr(5, 22), rr(2, 8), 0, 0, 7); x.fill(); } });
  n.colorSpace = THREE.NoColorSpace; n.repeat.set(10, 10);
  const m = new THREE.MeshStandardMaterial({ color: '#1d5566', roughness: .06, metalness: .35, normalMap: n, normalScale: new THREE.Vector2(.35, .35), transparent: true, opacity: .86 });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 3, 48), m); lake.rotation.x = -Math.PI / 2; lake.position.set(LAKE.x, -.45, LAKE.z);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 1300, 100, 200).rotateX(-Math.PI / 2), wavy(m.clone())); sea.position.set(456, -.3, 0);
  surf(scene, { x: 158, z: 0, len: 320, axis: 'z', out: 1, y: -.06 });
  scene.add(lake, sea);
  G.hooks.push((dt, t) => { uTime.value = t; n.offset.set(t * .012, t * .008); sea.position.y = -.35 + Math.sin(t * .7) * .06; });
}

function instanced(geo, material, list, shadow = true) {
  const cells = new Map();
  for (const t of list) { const k = `${Math.floor(t.x / 60)},${Math.floor(t.z / 60)}`; (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  const out = [], o = new THREE.Object3D(), c = new THREE.Color();
  for (const arr of cells.values()) {
    const m = new THREE.InstancedMesh(geo, material, arr.length);
    arr.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.r, 0); o.scale.setScalar(t.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(0, 0, .8 + rnd() * .35)); });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); out.push(m);
  }
  return out;
}
const onTown = (x, z) => (x > -122 && x < 122 && z > -55 && z < 100) || (Math.abs(x) < 24 && z > -100 && z <= -55);
const inFactory = (x, z) => x > 65 && x < 91 && z > 103 && z < 130;
const inVault = (x, z) => x > -95 && x < -68 && z > 70 && z < 99;
function nature() {
  const pines = [], oaks = [];
  const clear = (x, z) => !inBaw(x, z, 4) && !nearExit(x, z, 3) && FLATS.every(([fx, fz, r]) => Math.hypot(x - fx, z - fz) > r) && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 3 && !G.trails.some((t) => Math.hypot(x - t[0], z - t[1]) < 2.6) && !inCaveArea(x, z) && Math.hypot(x - CAMP.x, z - CAMP.z) > 9 && !(z > 80 && Math.abs(x - 60) < 16) && !inPlot(x, z, 3) && !inAlley(x, z - 2) && !inAlley(x - 2, z) && !inAlley(x + 2, z) && !inAlley(x, z + 3);
  for (let i = 0; i < 2600 && pines.length + oaks.length < 1100; i++) {
    const x = rr(-270, 118), z = rr(-170, 170);
    if (onTown(x, z) || !clear(x, z)) continue;
    const t = { x, z, y: height(x, z) - .1, r: rr(0, 7), s: rr(.7, 1.6) };
    const kind = rnd() < .72 ? pines : oaks; if (inFactory(x, z) || inVault(x, z) || inSuburb(x, z) || inDeli(x, z)) continue; /* drawn first so the rest of the woods stay put */
    kind.push(t);
    G.colliders.push({ x0: x - .25 * t.s, x1: x + .25 * t.s, z0: z - .25 * t.s, z1: z + .25 * t.s, y0: t.y, y1: t.y + 6 });
  }
  for (const [x, z] of [[11, 13], [31, 13], [11, 31], [31, 31], [20, 33], [-112, -20], [-112, 20], [-70, 40], [66, 36], [96, 34], [112, -30], [-66, -48], [68, -48]]) { oaks.push({ x, z, y: 0, r: rr(0, 7), s: rr(.8, 1.1) }); G.colliders.push({ x0: x - .3, x1: x + .3, z0: z - .3, z1: z + .3, y0: 0, y1: 6 }); }
  /* a tight ring of pines hides the camp; there is one way in, from the south-east */
  for (const [r, n] of [[10, 34], [12, 40]]) for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (r > 10 ? .08 : 0); if (Math.abs(Math.atan2(Math.sin(a + .75), Math.cos(a + .75))) < .2) continue;
    const x = CAMP.x + Math.cos(a) * r, z = CAMP.z + Math.sin(a) * r, t = { x, z, y: height(x, z) - .1, r: rr(0, 7), s: rr(1.1, 1.6) };
    pines.push(t); G.colliders.push({ x0: x - .4, x1: x + .4, z0: z - .4, z1: z + .4, y0: t.y, y1: t.y + 6 });
  }
  const trunk = new THREE.CylinderGeometry(.16, .28, 3, 7).translate(0, 1.5, 0);
  const cone = (r, h, y) => new THREE.ConeGeometry(r, h, 9).translate(0, y, 0).toNonIndexed();
  const join = (list) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, new THREE.Float32BufferAttribute(list.flatMap((x) => Array.from(x.attributes[n].array)), x0(n))); return g; };
  const x0 = (n) => (n === 'uv' ? 2 : 3);
  const pineTop = join([cone(2, 2.8, 3), cone(1.6, 2.6, 4.4), cone(1.05, 2.3, 5.8)]);
  const blob = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 7) * Math.cos(p.getY(i) * 5 + p.getZ(i) * 6) * .14; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g.translate(x, y, z); };
  const oakTop = join([blob(1.7, 0, 4, 0), blob(1.2, 1.1, 3.4, .4), blob(1.15, -1, 3.5, -.5), blob(1, .2, 5.1, -.2)]);
  const bark = mat('#4a3526', { rough: 1 });
  instanced(trunk, bark, [...pines, ...oaks]);
  instanced(pineTop, mat('#1e3d24', { rough: 1 }), pines);
  instanced(oakTop, mat('#3f6b2c', { rough: 1 }), oaks);
  const blade = new THREE.BufferGeometry(), v = [], n = [], uv = [];
  for (let i = 0; i < 7; i++) { const a = i * 2.4, ox = Math.cos(a) * .18 * (i % 3), oz = Math.sin(a) * .18 * (i % 3), dx = Math.cos(a * 1.7) * .035, dz = Math.sin(a * 1.7) * .035, h = .25 + (i % 4) * .08; v.push(ox - dx, 0, oz - dz, ox + dx, 0, oz + dz, ox + dz, h, oz - dx); for (let k = 0; k < 3; k++) { n.push(0, 1, 0); uv.push(0, 0); } }
  blade.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); blade.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const grass = [], rocks = [];
  for (let i = 0; i < 26000 && grass.length < 14000; i++) {
    const x = i % 4 ? rr(-250, -118) : rr(-200, 115), z = rr(-130, 130);
    if (onTown(x, z) || !clear(x, z)) continue;
    const blade = { x, z, y: height(x, z) - .03, r: rr(0, 7), s: rr(.7, 1.5) }; if (!inFactory(x, z) && !inVault(x, z) && !inSuburb(x, z) && !inDeli(x, z)) grass.push(blade);
  }
  for (let i = 0; i < 260; i++) { const x = rr(-260, -120), z = rr(-140, 140); if (clear(x, z)) rocks.push({ x, z, y: height(x, z), r: rr(0, 7), s: rr(.25, 1.1) }); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * 7, x = LAKE.x + Math.cos(a) * (LAKE.r + rr(0, 4)), z = LAKE.z + Math.sin(a) * (LAKE.r + rr(0, 4)); rocks.push({ x, z, y: height(x, z), r: rr(0, 7), s: rr(.2, .8) }); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; if (Math.abs(a - .15) < .5) continue; rocks.push({ x: -232 + Math.cos(a) * 9.5, z: 62 + Math.sin(a) * 9.5, y: 0, r: a, s: rr(1.4, 2.6) }); }
  instanced(blade, mat('#5d8a38', { side: true, rough: 1 }), grass, false);
  instanced(new THREE.DodecahedronGeometry(1, 0).scale(1, .65, 1), mat('#6b6a66', { rough: 1 }), rocks);
}

function roads() {
  const W = new Frame(0, 0, 0);
  const road = (x, z, w, d) => W.box(x, .012 + (w > d ? .004 : 0), z, w, .02, d, M.asphalt);
  road(5, 0, 236, 10); road(-60, 5, 8, 190); road(60, 5, 8, 190); road(0, 60, 120, 7);
  for (let x = -110; x < 120; x += 6) if (Math.abs(Math.abs(x) - 60) > 6) W.box(x, .032, 0, 2.6, .006, .18, mat('#e8c547', { rough: .6 }));
  for (let z = -86; z < 96; z += 6) if (Math.abs(z) > 7 && Math.abs(z - 60) > 5) for (const x of [-60, 60]) W.box(x, .032, z, .18, .006, 2.6, mat('#e8c547', { rough: .6 }));
  for (const x of [-100, -52, 52, 66, 116]) for (let z = -4; z <= 4; z += 1.4) W.box(x, .033, z, 2.6, .006, .7, mat('#d8d8d2'));
  const walk = (x, z, w, d) => W.box(x, .02, z, w, .05, d, M.walk);
  for (const [a, b] of [[-113, -64], [-56, 56], [64, 122]]) { walk((a + b) / 2, -7.5, b - a, 5); walk((a + b) / 2, 7.5, b - a, 5); }
  walk(-54, 40, 3, 60); walk(0, 55, 110, 3); walk(0, 65, 110, 3);
  W.box(14, .018, -44, 72, .03, 12, M.asphalt); W.box(84, .019, -17, 30, .03, 15, M.walk);
  for (let x = -18; x < 48; x += 3.4) W.box(x, .038, -47, .12, .006, 5, mat('#d8d8d2'));
  const lamp = (x, z, dir) => {
    W.cyl(x, 2.6, z, .08, 5.2, M.dark); W.box(x, 5.2, z + dir * .5, .12, .1, 1.1, M.dark); W.box(x, 5.12, z + dir * .95, .4, .1, .3, night.bulbs);
    G.colliders.push({ x0: x - .12, x1: x + .12, z0: z - .12, z1: z + .12, y0: 0, y1: 5 });
    night.lamps.push(W.light(x, 4.8, z + dir * 1.1, '#ffb968', 0, 18));
  };
  for (let x = -106; x <= 118; x += 21) { if (Math.abs(Math.abs(x) - 60) < 5) continue; lamp(x, -5.6, 1); lamp(x + 8, 5.6, -1); }
  for (const x of [-40, 0, 40]) { lamp(x, 55, 1); }
}

/* cars left around town; all of them can be driven. Keep this order: the server's list matches it. */
export const PARKED = [[-15.3, -47, 0, '#8a1c1c'], [-1.7, -47, 0, '#1d3557'], [18.7, -47, Math.PI, '#d9d9d9'], [35.7, -47, 0, '#2d6a4f'], [20, 57.8, Math.PI / 2, '#e09f3e'], [-35, 62.2, Math.PI / 2, '#333844']];
export function buildCar(color) {
  const g = new THREE.Group(), paint = mat(color, { rough: .22, metal: .65 });
  const add = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(boxGeo(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(1.85, .55, 4.1, paint, 0, .65, 0); add(1.8, .2, 1.1, paint, 0, .98, -1.4); add(1.7, .08, 1.7, paint, 0, 1.55, .25);
  add(1.68, .55, 1.65, M.carGlass, 0, 1.22, .25);
  for (const s of [-1, 1]) { add(.09, .6, .1, paint, s * .82, 1.22, -.6); add(.09, .6, .1, paint, s * .82, 1.22, 1.08); add(.3, .14, .04, lit('#fff3d0', .8), s * .6, .72, -2.07); add(.34, .12, .04, lit('#ff2030', .8), s * .6, .74, 2.07); }
  add(1.9, .18, .2, M.dark, 0, .46, -2.02); add(1.9, .18, .2, M.dark, 0, .46, 2.02);
  for (const x of [-.9, .9]) for (const z of [-1.35, 1.35]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .26, 18).rotateZ(Math.PI / 2), M.dark); t.position.set(x, .38, z);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .28, 10).rotateZ(Math.PI / 2), M.steel); h.position.set(x, .38, z); g.add(t, h);
  }
  return compact(g);
}

const stock = (shop, f = () => true) => ITEMS.filter((i) => i.shops.includes(shop) && f(i));

/* Iron Sights: toy-town hardware over the counter */
function gunStore() {
  const F = building({ name: 'Iron Sights Gun Store', signText: 'IRON SIGHTS · GUNS', x: -80, z: 42, face: 'n', w: 14, d: 12, wall: M.brick, inner: mat('#4a5038'), floor: M.woodFloor, color: '#ff7a3d' });
  counter(F, 0, -8.5, 6, 0, 'Talk to Gus  —  buy / sell guns', 'guns', 'clerk', 'Gunner Gus');
  const steel = M.dark, stock = mat('#6b3f22', { rough: .5 }), olive = mat('#566038', { rough: .8 }), paper = mat('#f1ead8'), red = mat('#c1121f');
  /* rifles racked on the back wall */
  F.box(0, 2.05, -11.66, 9, 1.7, .06, mat('#2e2318', { rough: .8 }));
  for (let i = 0; i < 8; i++) { const x = -3.85 + i * 1.1; F.box(x, 2.25, -11.58, .09, 1.05, .07, steel); F.box(x, 1.55, -11.57, .17, .5, .09, stock); F.box(x + .11, 1.85, -11.57, .12, .28, .06, steel); }
  /* pistols under glass down both sides */
  for (const s of [-1, 1]) {
    F.box(s * 5.9, .45, -5.5, 1.1, .9, 4.2, stock, true); F.box(s * 5.9, 1.06, -5.5, 1.05, .28, 4.15, M.glass);
    for (let i = 0; i < 4; i++) { F.box(s * 5.9, .94, -7.1 + i * 1.05, .42, .06, .14, steel); F.box(s * 5.9 + .14, .93, -6.98 + i * 1.05, .1, .06, .2, stock); }
  }
  /* ammo crates and a paper target */
  for (const [x, y, z] of [[-5.6, .3, -10.8], [-4.8, .3, -10.9], [-5.2, .9, -10.85], [5.4, .3, -10.8]]) { F.box(x, y, z, .75, .6, .55, olive, true); F.box(x, y + .06, z + .28, .5, .12, .01, paper); }
  F.box(5.2, 2.1, -11.64, 1, 1.4, .02, paper);
  for (const [r, y] of [[.36, .72], [.24, .5], [.12, .28]]) F.box(5.2, 2.1, -11.62 + (.72 - y) * .02, y * .8, y, .01, r === .24 ? paper : red);
}

function delis() {
  const food = stock('corner', (i) => i.cat === 'Food & Drink'), rest = stock('corner', (i) => i.cat !== 'Food & Drink');
  for (const d of DELIS) {
    const F = building({ name: d.name, signText: d.sign, x: d.x, z: d.z, w: 10, d: 9, wall: M.brick, inner: mat('#efe6d2'), color: d.color });
    shelf(F, -4.3, -4.6, Math.PI / 2, food.slice(0, 8), { shop: 'corner', slot: .62 });
    shelf(F, -1.7, -8.3, 0, rest.slice(0, 9), { shop: 'corner', slot: .6 });
    shelf(F, 2.4, -8.3, 0, rest.slice(9, 18), { shop: 'corner', slot: .6 });
    counter(F, 3, -4, 3, -Math.PI / 2, 'Talk to the deli man  —  buy / sell', 'corner', 'clerk', d.clerk);
    sign(F, 'HOT FOOD · SWEETS · COLD DRINKS', 0, 3, -8.6, { w: 6, h: .45, color: d.color });
  }
}

function stores() {
  let F, s;
  gunStore();
  F = building({ name: 'QuikStop', signText: 'QUIKSTOP 24/7', x: -8, z: -10, w: 16, d: 14, wall: M.brick, inner: mat('#e6e2d6'), color: '#6ee7ff' });
  s = stock('quik');
  const cold = s.filter((i) => ['beer', 'can', 'water'].includes(i.model));
  shelf(F, -2.4, -13.3, 0, cold, { fridge: true, tiers: 3, shop: 'quik', slot: .62 }); shelf(F, 3, -13.3, 0, cold, { fridge: true, tiers: 3, shop: 'quik', slot: .62 });
  const dry = s.filter((i) => !cold.includes(i));
  shelf(F, -7.3, -7, Math.PI / 2, dry.slice(0, 9), { shop: 'quik', slot: .7 });
  shelf(F, -3, -7.5, Math.PI / 2, dry.slice(9), { shop: 'quik', slot: .7 }); shelf(F, -3.6, -7.5, -Math.PI / 2, stock('quik', (i) => i.cat === 'Food & Drink' && i.model !== 'water'), { shop: 'quik', slot: .7 });
  counter(F, 6, -5, 3.4, -Math.PI / 2, 'Talk to the clerk  —  buy / sell', 'quik', 'clerk', 'Dev');

  F = building({ name: 'Haze House', signText: 'HAZE HOUSE SMOKE', x: 12, z: -10, w: 12, d: 12, wall: mat('#3a2f46', { map: 'brick' }), inner: mat('#2b2434'), floor: M.woodFloor, color: '#d28bff', lightColor: '#e6ccff' });
  s = stock('smoke');
  shelf(F, -5.3, -6, Math.PI / 2, s.filter((i) => i.model === 'vape' || i.model === 'tin'), { shop: 'smoke', slot: .8 });
  shelf(F, 0, -11.3, 0, s.filter((i) => i.model === 'pack' || i.model === 'cigar'), { shop: 'smoke', slot: .7 });
  counter(F, 3.6, -5.5, 3, -Math.PI / 2, 'Talk to the budtender  —  buy / sell', 'smoke', 'clerk', 'Ravi');
  for (const [cx, cz] of [[-2, -5], [-2, -8]]) { F.box(cx, .45, cz, 1.6, .9, .8, M.dark, true); F.box(cx, 1.2, cz, 1.6, .6, .8, M.glass); for (let i = 0; i < 4; i++) { const x = cx - .55 + i * .37, c = mat(pick(['#38d9c0', '#b86bff', '#ff8a5c', '#7ab8ff']), { opacity: .65, rough: .05 }); bake(new THREE.SphereGeometry(.11, 14, 10), c, F.mtx(x, 1.02, cz)); F.cyl(x, 1.22, cz, .03, .28, c); } }
  sign(F, 'GLASS · VAPES · PAPERS', 0, 3, -11.6, { w: 5, h: .5, color: '#d28bff' });

  F = building({ name: 'Bottle & Barrel', signText: 'BOTTLE & BARREL', x: 28, z: -10, w: 12, d: 12, wall: mat('#8a5a3a', { map: 'brick' }), inner: mat('#4a3222', { map: 'wood' }), floor: M.woodFloor, color: '#ffc466' });
  s = stock('liquor');
  shelf(F, -5.3, -6.5, Math.PI / 2, s.filter((i) => i.model === 'bottle'), { tiers: 2, shop: 'liquor', slot: 1 });
  shelf(F, 0, -11.3, 0, s.filter((i) => i.model !== 'bottle'), { fridge: true, tiers: 2, shop: 'liquor', slot: .8 });
  counter(F, 3.6, -5.5, 3, -Math.PI / 2, 'Talk to the shopkeeper  —  buy / sell', 'liquor', 'clerk', 'Marge');
  for (const [bx, bz] of [[-2, -8], [-1.1, -8.3], [-1.6, -7.3]]) { F.cyl(bx, .5, bz, .42, 1, M.wood, .42); F.cyl(bx, .8, bz, .435, .06, M.dark); F.cyl(bx, .2, bz, .435, .06, M.dark); F.solid(bx, .5, bz, .8, 1, .8); }

  F = building({ name: 'Cedar Pharmacy', signText: '✚ CEDAR PHARMACY', x: 46, z: -10, w: 12, d: 12, wall: mat('#cfd8d3', { map: 'siding' }), inner: mat('#eef6f2'), color: '#7dffb3' });
  s = stock('pharm');
  shelf(F, -5.3, -6.5, Math.PI / 2, s.filter((i) => i.model !== 'rx'), { tiers: 2, shop: 'pharm', slot: .7 });
  shelf(F, 0, -11.3, 0, s.filter((i) => i.model === 'rx'), { tiers: 1, shop: 'pharm', slot: .8 });
  counter(F, 2.6, -8, 4, 0, 'Talk to the pharmacist  —  buy', 'pharm', 'pharmacist', 'Dr. Okafor');
  F.use(-2.5, 1, -8.5, 'Clinic check-up  —  $20 (restore health)', () => G.api.clinic());
  F.box(-3, .35, -9.5, .9, .5, 2, mat('#9fd3c7'), true);

  F = building({ name: 'Verdant Dispensary', signText: 'VERDANT · DISPENSARY', x: -44, z: 10, face: 'n', w: 14, d: 13, wall: mat('#274035', { map: 'siding' }), inner: mat('#e9e6da'), floor: M.woodFloor, color: '#8dffb0', lightColor: '#eaffea' });
  s = stock('disp');
  shelf(F, -6.3, -6.5, Math.PI / 2, s.filter((i) => ['jar', 'preroll', 'resin'].includes(i.model)), { tiers: 2, shop: 'disp', slot: .75 });
  shelf(F, 6.3, -6.5, -Math.PI / 2, s.filter((i) => ['pouch', 'bar', 'cart', 'pen'].includes(i.model)), { tiers: 2, shop: 'disp', slot: .75 });
  counter(F, 0, -9.5, 4.4, 0, 'Talk to the budtender  —  buy / sell', 'disp', 'clerk', 'June');
  for (const cx of [-2.4, 2.4]) { F.box(cx, .45, -5, 1.8, .9, .9, M.wood, true); F.box(cx, 1.15, -5, 1.8, .5, .9, M.glass); stock('disp').filter((i) => cx < 0 ? i.model === 'jar' : i.model === 'cart' || i.model === 'resin').slice(0, 3).forEach((it, i) => product(F, it, cx - .5 + i * .5, .92, -5, 0, 2)); }
  for (const [px, pz] of [[-5.8, -1.3], [5.8, -1.3], [5.8, -11.6], [-5.8, -11.6]]) { F.cyl(px, .25, pz, .3, .5, M.dark, .24); for (let i = 0; i < 9; i++) bake(new THREE.ConeGeometry(.09, .7, 5), mat('#3f8f3a'), F.mtx(px + rr(-.15, .15), .8, pz + rr(-.15, .15), 0, rr(-.5, .5), rr(-.5, .5))); }
  staff('guard', F, 2.2, -1.2, 0, { name: 'Security' });
  shelf(F, 0, -12.4, 0, stock('disp', (i) => i.model === 'jar' || i.model === 'preroll' || i.model === 'cart'), { tiers: 2, shop: 'disp', slot: .75 });
  sign(F, 'SHOW ID · 21+ ONLY', 0, 3.1, -12.6, { w: 4, h: .45, color: '#3f6b4f' });

  F = building({ name: 'Rosie\'s Diner', signText: "ROSIE'S DINER", x: -24, z: 10, face: 'n', w: 18, d: 12, wall: mat('#b7c3cc', { map: 'siding', metal: .3, rough: .4 }), inner: mat('#f4e9d8'), color: '#ff7a8a' });
  counter(F, 0, -9.3, 9, 0, 'Order at the counter  —  food / work', 'diner', 'cook', 'Rosie');
  for (let i = -4; i <= 4; i += 2) { F.cyl(i, .35, -8.2, .06, .7, M.steel); F.cyl(i, .74, -8.2, .26, .12, M.red); G.api.seat(F, i, -8.2, 0, .75); }
  for (const sx of [-6.6, 6.6]) for (const sz of [-2.6, -6]) {
    F.box(sx, .74, sz, 1.6, .08, .9, M.counterTop, true); F.cyl(sx, .37, sz, .08, .72, M.steel);
    for (const d of [-1, 1]) { F.box(sx, .32, sz + d * .95, 1.6, .5, .55, M.red, true); F.box(sx, .95, sz + d * 1.18, 1.6, .9, .16, M.red); G.api.seat(F, sx, sz + d * .9, d > 0 ? 0 : Math.PI, .6); }
    product(F, ITEM.burger, sx - .3, .79, sz); product(F, ITEM.soda, sx + .35, .79, sz);
  }
  F.use(3.5, 1.2, -8.8, () => G.api.jobLabel(), () => G.api.job());

  F = building({ name: 'Second Chance Pawn', signText: 'SECOND CHANCE PAWN', x: -4, z: 10, face: 'n', w: 12, d: 12, wall: mat('#5b4a2f', { map: 'brick' }), inner: mat('#6b5a40', { map: 'wood' }), floor: M.woodFloor, color: '#ffe066' });
  counter(F, 0, -7.5, 6, 0, 'Sell your stuff', 'pawn', 'clerk', 'Sal');
  for (let i = 0; i < 40; i++) { const x = rr(-5, 5), y = .7 + (i % 3) * .6; F.box(x, y + rr(0, .15), -11.3, rr(.15, .5), rr(.1, .4), .3, mat(pick(['#888', '#b5651d', '#2a4d69', '#c9a227', '#222']), { metal: .4, rough: .4 })); }
  for (const y of [.5, 1.1, 1.7]) F.box(0, y, -11.35, 11, .06, .45, M.shelfLip);
}

function cinema() {
  const F = building({ name: 'Starlite Cinema', signText: '★ STARLITE CINEMA ★', x: -36, z: -10, w: 26, d: 30, h: 6, wall: mat('#6a2438', { map: 'brick' }), inner: mat('#2a1620'), floor: M.carpet, color: '#ffdf7a', dark: true, lightColor: '#ffcf9a' });
  for (const s of [-1, 1]) F.box(s * 8.4, 3, -11, 8.6, 6, .3, mat('#3a1824'), true);
  F.box(0, 3, -11, 3.4, 6, .3, mat('#3a1824'), true); F.box(2.9, 4.6, -11, 2.4, 2.8, .3, mat('#3a1824')); F.box(-2.9, 4.6, -11, 2.4, 2.8, .3, mat('#3a1824'));
  sign(F, 'THEATER 1 →', 2.9, 3.6, -10.8, { w: 2.2, h: .4, color: '#ffdf7a' });
  F.box(0, 5.7, -5.5, 14, .08, .3, lit('#ffcf8a', 1.4)); F.light(-6, 4, -5, '#ffb866', 18, 14); F.light(6, 4, -5, '#ffb866', 18, 14);
  F.box(-9, .55, -5, 1.2, 1.1, 3, M.wood, true); F.box(-9, 1.15, -5, 1.3, .08, 3.1, M.counterTop);
  F.use(-8.4, 1.2, -5, 'Box office  —  movie ticket $12', () => G.api.ticket());
  staff('clerk', F, -10.2, -5, Math.PI / 2, { name: 'Theo' });
  sign(F, 'TICKETS', -12.6, 3, -5, { w: 2.4, h: .6, color: '#ffdf7a' }, Math.PI / 2);
  counter(F, 9, -5, 3.6, -Math.PI / 2, 'Concession stand', 'cinema', 'clerk', 'Pia');
  F.box(10.8, 1.5, -8, 1, 1, .8, M.glass); F.box(10.8, .5, -8, 1, 1, .8, M.red, true);
  for (let i = 0; i < 80; i++) bake(new THREE.IcosahedronGeometry(.07, 0), mat('#ffe9a8'), F.mtx(10.8 + rr(-.4, .4), 1.1 + rr(0, .3), -8 + rr(-.3, .3)));
  const posters = [['NEON\nTIDE', '#0b3a5c', '#5ff0ff'], ['THE LAST\nORCHARD', '#3a2a0b', '#ffd166'], ['NIGHT\nSHIFT', '#2b0b3a', '#ff6fd8'], ['LONG DRIVE\nHOME', '#3a0b14', '#ff9e5e']];
  posters.forEach(([t, bg, c], i) => { const x = [-9.5, -5.2, 5.2, 9.5][i]; F.box(x, 2.2, -10.82, 2.2, 3, .06, M.dark); sign(F, t, x, 2.2, -10.77, { w: 2, h: 2.8, color: c, bg, font: 'bold 150px Impact, sans-serif' }); });
  // screen
  const c = document.createElement('canvas'); c.width = 640; c.height = 320;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  dyn(new THREE.Mesh(new THREE.PlaneGeometry(17, 7.6), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), F, 0, 3.6, -29.6);
  F.box(0, .25, -28.6, 20, .5, 1.6, M.dark, true);
  for (const s of [-1, 1]) F.box(s * 10.2, 3.2, -28.9, 2.6, 6, .8, mat('#7a1020', { rough: 1 }));
  for (let row = 0; row < 6; row++) for (let i = -6; i <= 6; i++) {
    if (i === 0) continue;
    const x = i * 1.15 + Math.sign(i) * .4, z = -15 - row * 2;
    F.box(x, .45, z, .8, .15, .7, M.red); F.box(x, .82, z + .38, .8, .74, .14, M.red); F.box(x - .46, .62, z, .1, .2, .7, M.dark); F.box(x, .2, z, .2, .4, .2, M.dark);
    F.solid(x, .5, z + .38, .8, .9, .14);
    if (row % 2 === 0 && Math.abs(i) < 4) G.api.seat(F, x, z, 0, .55, true);
    else if (rnd() < .16) staff('audience', F, x, z + .05, Math.PI, { sit: true });
  }
  F.light(-9, 4.5, -18, '#8a3a4a', 7, 14); F.light(9, 4.5, -18, '#8a3a4a', 7, 14);
  G.cinema = { canvas: c, tex: t, pos: F.p(0, 1, -20), screen: F.p(0, 3.6, -29.6) };
}

function club() {
  const F = building({ name: 'Velvet Room', signText: 'VELVET ROOM', x: 46, z: 10, face: 'n', w: 18, d: 22, h: 5.5, wall: mat('#17121f', { map: 'brick' }), inner: mat('#120d1a'), floor: mat('#1a1622', { metal: .2, rough: .55 }), windows: false, dark: true, color: '#ff4fd8', lightColor: '#7a3cff' });
  const tiles = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const m = new THREE.MeshStandardMaterial({ color: '#111', roughness: .85, emissive: '#f0f', emissiveIntensity: 1 });
    dyn(new THREE.Mesh(new THREE.BoxGeometry(1.45, .06, 1.45), m), F, -3.75 + i * 1.5, .08, -7 - j * 1.5); tiles.push(m);
  }
  F.box(0, .6, -19.5, 7, 1.2, 1.6, M.dark, true); F.box(0, 1.26, -19.5, 2.2, .1, .9, M.steel);
  for (const x of [-.6, .6]) F.cyl(x, 1.34, -19.5, .32, .04, M.dark);
  F.box(0, .6, -18.68, 6.8, .8, .03, lit('#4a1fd0', 1));
  for (const x of [-5.2, 5.2]) { F.box(x, 1.4, -20.6, 1.6, 2.8, 1.2, M.dark, true); for (const y of [.8, 1.9]) bake(new THREE.CylinderGeometry(.5, .5, .08, 20).rotateX(Math.PI / 2), mat('#2a2a30', { metal: .6, rough: .3 }), F.mtx(x, y, -19.96)); }
  staff('dj', F, 0, -20.7, 0, { name: 'DJ Kova' });
  counter(F, -7.2, -9, 6, Math.PI / 2, 'Order at the bar', 'club', 'bartender', 'Lux');
  F.box(-8.6, 1.8, -9, .2, .08, 6, M.shelfLip); F.box(-8.68, 2.1, -9, .03, 1.2, 6, lit('#ff3fa4', .5));
  stock('liquor', (i) => i.model === 'bottle').forEach((it, i) => { for (let k = 0; k < 3; k++) product(F, it, -8.55, 1.84, -11.6 + i * .7 + k * 1.9 % 5, Math.PI / 2, 1.5); });
  for (let z = -6.6; z > -12; z -= 1.3) { F.cyl(-6.2, .4, z, .05, .8, M.steel); F.cyl(-6.2, .83, z, .24, .1, M.red); G.api.seat(F, -6.2, z, Math.PI / 2, .85); }
  for (const z of [-5, -10, -15]) { F.box(7.9, .35, z, 1.4, .5, 3, mat('#5a1240'), true); F.box(8.5, .95, z, .3, .9, 3, mat('#5a1240')); F.cyl(6.6, .4, z, .4, .06, M.steel); F.cyl(6.6, .2, z, .05, .4, M.steel); G.api.seat(F, 7.7, z, Math.PI / 2, .6); }
  F.use(0, .6, -10, 'Dance  (or press V)', () => G.api.dance(), 3.2);
  const ball = dyn(new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 2), new THREE.MeshStandardMaterial({ metalness: 1, roughness: .12, flatShading: true })), F, 0, 4.6, -11);
  const beams = [0, 1, 2, 3].map((i) => {
    const g = new THREE.ConeGeometry(.9, 6, 20, 1, true).translate(0, -3, 0);
    const m = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    return dyn(new THREE.Mesh(g, m), F, -5 + i * 3.3, 5.3, -11);
  });
  const spots = [-4, 4].map((x) => F.light(x, 4.2, -11, '#ff00aa', 12, 14));
  for (let i = 0; i < 9; i++) staff('dancer', F, rr(-3.8, 3.8), rr(-14, -7), rr(0, 6), { night: i > 2 });
  staff('bouncer', F, 2.1, 1.1, 0, { name: 'Big Ray' });
  F.use(1.6, 1.2, .9, 'Talk to Big Ray', () => G.api.bouncer());
  G.club = { pos: F.p(0, 1, -11), door: F.p(0, 0, 0), F };
  G.hooks.push((dt, t) => {
    if (G.player.pos.distanceTo(G.club.pos) > 45) return;
    const beat = Math.floor(t * 2.07);
    tiles.forEach((m, i) => { const h = ((i * 7 + beat * 3 + Math.floor(i / 6) * beat) % 11) / 11; m.emissive.setHSL((h + t * .03) % 1, 1, h > .5 ? .32 : .08); });
    ball.rotation.y += dt * .8;
    beams.forEach((b, i) => { b.rotation.set(Math.sin(t * 1.3 + i) * .5, 0, Math.cos(t * .9 + i * 2) * .5); b.material.color.setHSL((t * .12 + i * .23) % 1, 1, .55); });
    spots.forEach((l, i) => { l.color = new THREE.Color().setHSL((beat * .17 + i * .5) % 1, 1, .55).getStyle(); l.intensity = 8 + (1 - (t * 2.07) % 1) * 10; });
  });
}

/* The Vault: across town from the Velvet Room, behind a big round vault door */
function vault() {
  const { x, z, w, d, h } = VAULT;
  const F = building({ name: 'The Vault', signText: 'THE VAULT', x, z, face: 'n', w, d, h, wall: mat('#1a1a22', { map: 'brick' }), inner: mat('#150d18'), floor: mat('#1d1620', { metal: .3, rough: .45 }), windows: false, dark: true, color: '#ffd23f', lightColor: '#c04bff' });
  const gold = mat('#d8a526', { metal: .85, rough: .25, emissive: '#3a2600' }), steel = mat('#c3c8d2', { metal: .9, rough: .25 }), velvet = mat('#6d1037', { rough: .7 });
  /* the vault door beside the entrance: a steel disc, bolts and a spoked wheel */
  for (const s of [-1, 1]) {
    const cx = s * 5.4, ring = (geo, m, px, py, pz) => bake(geo, m, F.mtx(px, py, pz));
    ring(new THREE.CylinderGeometry(1.75, 1.75, .2, 36).rotateX(Math.PI / 2), steel, cx, 2.1, .08);
    ring(new THREE.TorusGeometry(1.75, .12, 10, 40), gold, cx, 2.1, .2);
    ring(new THREE.TorusGeometry(.75, .07, 8, 28), gold, cx, 2.1, .34);
    for (let i = 0; i < 3; i++) ring(new THREE.BoxGeometry(1.5, .09, .08).rotateZ(i * Math.PI / 3), gold, cx, 2.1, .34);
    for (let i = 0; i < 12; i++) ring(new THREE.SphereGeometry(.1, 10, 8), gold, cx + Math.cos(i * Math.PI / 6) * 1.45, 2.1 + Math.sin(i * Math.PI / 6) * 1.45, .2);
    F.cyl(s * 1.7, .55, 1.3, .06, 1.1, gold);
  }
  F.box(0, .04, 2.6, 2.4, .03, 5, velvet);                      // red carpet
  { const at = F.p(2.5, 0, 2.2); G.vaultDoor = { x: at.x, z: at.z, yaw: F.rot }; }
  F.box((x + 64) / 2, .022, 6, Math.abs(x + 64) + 3, .03, 2.4, M.walk);   // path out to the road
  /* the stage and its runway, with three poles */
  F.box(0, .22, -13.2, 11, .44, 4.6, mat('#2b1638', { metal: .4, rough: .35 }), true);
  F.box(0, .22, -9.4, 2.6, .44, 3.2, mat('#2b1638', { metal: .4, rough: .35 }), true);
  for (const [px, pz, pw, pd] of [[0, -10.95, 11, .08], [-1.34, -9.4, .08, 3.2], [1.34, -9.4, .08, 3.2], [0, -7.78, 2.6, .08]]) F.box(px, .43, pz, pw, .06, pd, lit('#ff3fa4', 1.1));
  const poles = [[-3.8, -13.2], [3.8, -13.2], [0, -9]];
  for (const [px, pz] of poles) { F.cyl(px, h / 2 + .2, pz, .045, h - .4, steel); F.cyl(px, .47, pz, .4, .06, gold); }
  const acts = createDancers(scene, F, [[-3.8, .44, -13.2, true], [3.8, .44, -13.2, true], [0, .44, -9, true], [-1.6, .44, -14.2, false], [1.6, .44, -14.2, false]]);
  /* seats round the stage */
  for (const [sx, sz, ry] of [[-2.6, -9.6, Math.PI / 2], [-2.6, -8.2, Math.PI / 2], [2.6, -9.6, -Math.PI / 2], [2.6, -8.2, -Math.PI / 2], [-1, -6.4, 0], [1, -6.4, 0]]) {
    F.cyl(sx, .25, sz, .06, .5, steel); F.cyl(sx, .53, sz, .3, .12, velvet); G.api.seat(F, sx, sz, ry, .55);
  }
  for (const sz of [-9, -13.5]) { F.box(8.9, .35, sz, 1.4, .5, 3.4, velvet, true); F.box(9.5, .95, sz, .3, .9, 3.4, velvet); F.cyl(7.6, .4, sz, .45, .06, gold); F.cyl(7.6, .2, sz, .05, .4, steel); G.api.seat(F, 8.7, sz, Math.PI / 2, .6); }
  counter(F, -8.2, -8, 5, Math.PI / 2, 'Order at the bar', 'club', 'bartender', 'Goldie');
  F.box(-9.62, 2.1, -8, .03, 1.2, 5, lit('#ffd23f', .45));
  F.box(0, 3.4, -17.6, 7, 1.3, .1, velvet);
  sign(F, '◆ THE VAULT ◆', 0, 3.4, -17.5, { w: 6, h: 1, color: '#ffd23f', bg: '#1c0b26' });
  F.use(0, 1, -7.3, () => 'Make it rain  ($20)', () => acts.tip(20), 2.6);
  F.use(-4.6, 1, -10.6, 'Chat with the dancers', () => acts.chat(), 2.4);
  F.use(4.6, 1, -10.6, 'Make it rain big  ($100)', () => { acts.tip(100); }, 2.4);
  staff('dj', F, 7.2, -16.4, 0, { name: 'DJ Combo' });
  F.box(7.2, .6, -15.6, 2.4, 1.2, .8, M.dark, true);
  staff('bouncer', F, 2.2, 1.2, 0, { name: 'Lockbox Lou', lines: ['Hands to yourself and tips on the stage.', 'Welcome to The Vault. Behave.', 'No photos. I mean it.'] });
  F.light(-4, 4.2, -12, '#ff2d95', 11, 14); F.light(4, 4.2, -12, '#35a0ff', 11, 14); F.light(0, 3.2, 1.5, '#ffd23f', 7, 9);
  G.vault = { pos: F.p(0, 1, -11), door: F.p(0, 0, 0) };
}

/* Home: one roomy floor, a basement, and a chest that only you can open. */
export const BASEMENT = { x: -1400, z: -605 };
function home() {
  const F = building({ name: 'Your Apartment', signText: 'MAPLE COURT · 1A', x: 86.5, z: 12, face: 'n', w: 20, d: 18, h: 3.8, wall: mat('#9b5d45', { map: 'brick' }), inner: mat('#d8cfc0'), floor: M.woodFloor, color: '#ffe3b0' });
  const plaster = mat('#cfc4b0'), sofa = mat('#4a4e58', { rough: 1 }), rug = mat('#7a2e3a', { rough: 1 });
  for (const [x, z] of [[-6, -5], [6, -14], [-6, -14.5]]) { F.light(x, 3, z, '#ffe6c4', 11, 9); F.box(x, 3.74, z, 1.4, .05, 1.4, lit('#fff2d8', .9)); }

  /* where the fifteen names stand on the nights they come round */
  G.homeSpots = [[-2, -2], [2, -2.2], [5, -2.4], [-4, -3], [-3, -7], [0, -5], [4, -7], [8, -8.4], [0, -8.8], [-4, -10.6], [-8, -11], [0, -12], [6, -11.6], [5, -13.4], [-8, -2.8]].map(([x, z]) => { const q = F.p(x, 0, z); return [Math.round(q.x * 100) / 100, Math.round(q.z * 100) / 100]; });

  /* living room */
  F.box(-6.6, .07, -5.4, 5, .02, 4.6, rug);
  F.box(-6, .28, -5.4, 1.1, .56, 3, sofa, true); F.box(-5.5, .8, -5.4, .3, .7, 3, sofa); for (const s of [-1, 1]) F.box(-6, .66, -5.4 + s * 1.6, 1.1, .35, .24, sofa);
  G.api.seat(F, -6.1, -5.4, Math.PI / 2, .65);
  F.box(-7.7, .28, -5.4, .8, .06, 1.6, M.wood); for (const s of [-1, 1]) F.box(-7.7, .13, -5.4 + s * .7, .6, .26, .08, M.dark);
  F.box(-9.45, .32, -5.4, .6, .64, 2.8, M.wood, true);
  /* the Xbox, on the unit under the TV */
  F.box(-9.28, .74, -4.45, .34, .2, .46, M.dark); F.box(-9.105, .74, -4.45, .012, .07, .07, lit('#3cff5a', 1)); F.box(-9.2, .67, -6.3, .14, .05, .24, M.dark); F.box(-9.12, .7, -6.3, .01, .02, .05, lit('#3cff5a', 1));
  F.use(-9.1, 1.1, -5.4, 'Play Xbox (1-2 players)', () => G.api.xbox.menu(), 3.2); F.box(-9.55, 1.45, -5.4, .1, 1.45, 2.6, M.dark); F.box(-9.49, 1.45, -5.4, .02, 1.3, 2.45, lit('#3a7bd5', .65));
  for (const s of [-1, 1]) F.box(-9.4, .95, -5.4 + s * 1.75, .5, 1.9, .5, M.dark, true);
  F.box(-9.3, .3, -9.2, .5, .6, .5, mat('#7a4a2a'), true); F.cyl(-9.3, 1.1, -9.2, .02, 1, mat('#3f6b2a'), .5, 7);
  sign(F, 'HOME SWEET HOME', -9.68, 2.75, -5.4, { w: 2.6, h: .45, color: '#ffd166', glow: false }, Math.PI / 2);
  G.homeBag = { at: F.p(-8.4, 0, -1.8), face: F.p(-3, 0, -4) };
  F.solid(-8.4, 1.45, -1.8, .55, 1.3, .55);

  /* kitchen */
  F.box(-6.4, .03, -15.4, 7, .03, 5, M.tile);
  F.box(-6, .48, -17.25, 4.6, .96, .8, M.wood, true); F.box(-6, .99, -17.22, 4.7, .07, .86, mat('#e8e4da', { rough: .3 }));
  F.box(-6, 2.4, -17.45, 4.6, .9, .45, M.wood);
  F.box(-7, 1.04, -17.2, .9, .03, .6, M.steel); F.cyl(-7, 1.25, -17.45, .025, .42, M.steel);
  for (const x of [-5.4, -4.9]) for (const z of [-17.05, -17.4]) F.cyl(x, 1.04, z, .14, .02, M.dark);
  F.box(-9.1, 1.05, -17.1, 1.2, 2.1, 1, M.steel, true); F.box(-8.62, 1.3, -16.57, .05, .7, .04, M.dark); F.use(-9.1, 1.3, -16.4, 'Fridge — have a snack & water', () => G.api.fridge());
  F.box(-6.3, .8, -13.6, 2.2, .1, 1.2, M.wood, true); for (const [x, z] of [[-7.2, -14], [-5.4, -14], [-7.2, -13.2], [-5.4, -13.2]]) F.box(x, .38, z, .1, .76, .1, M.dark);
  for (const [x, z, y] of [[-6.3, -12.5, 0], [-6.3, -14.7, Math.PI]]) { F.box(x, .46, z, .55, .08, .55, M.wood); F.box(x, .95, z + (y ? -.25 : .25), .55, .9, .07, M.wood); F.box(x, .22, z, .45, .44, .45, M.dark); }

  restroom(F, -.6, -16.55);

  /* bedroom: divider walls with a doorway */
  F.box(3.6, 1.9, -10, 1.2, 3.8, .16, plaster, true); F.box(8.1, 1.9, -10, 3.8, 3.8, .16, plaster, true); F.box(5.2, 3.3, -10, 2, 1, .16, plaster);
  F.box(3, 1.9, -14, .16, 3.8, 8, plaster, true);
  F.box(6.4, .07, -13.6, 3.6, .02, 3.2, mat('#2e4a6b', { rough: 1 }));
  F.box(8.4, .3, -16.2, 2.2, .5, 3, M.wood, true); F.box(8.4, .62, -16, 2.1, .18, 2.6, mat('#3b4f7a', { rough: 1 })); F.box(8.4, .74, -17.25, 1.6, .18, .5, mat('#eee')); F.box(8.4, 1, -17.7, 2.3, 1.1, .12, M.wood);
  F.use(8.4, .7, -15, 'Save game', () => G.api.sleep(), 3);
  F.box(9.4, 1.2, -11.3, .8, 2.4, 1.8, M.wood, true);
  sign(F, 'DREAM BIG', 6, 2.5, -17.72, { w: 2, h: .5, color: '#8fe3ff' });
  /* the chest: black stone, a teal eye, yours alone */
  const obsidian = mat('#14101f', { rough: .35, metal: .3 }), teal = lit('#2fffd0', .9);
  F.box(4.4, .34, -17.2, 1.2, .68, .8, obsidian, true); F.box(4.4, .78, -17.2, 1.26, .22, .86, obsidian);
  F.box(4.4, .68, -16.77, 1.28, .05, .02, teal); F.box(4.4, .68, -16.76, .18, .24, .04, teal);
  for (const s of [-1, 1]) F.box(4.4 + s * .61, .45, -16.78, .05, .9, .03, teal);
  F.light(4.4, 1.3, -16.6, '#2fffd0', 4, 4);
  F.use(4.4, .9, -16.6, 'Open your personal chest (only you can)', () => G.api.chest(), 2.6);

  /* stairs down */
  F.box(8.4, .075, -4.6, 2, .03, 3.6, mat('#050505', { rough: 1 }));
  for (let i = 0; i < 6; i++) F.box(8.4, .1, -3.2 - i * .5, 1.9, .03, .3, mat(['#8a6a4a', '#6f543a', '#57422e', '#3f3022', '#2a2017', '#18120d'][i]));
  F.box(7.3, .55, -4.8, .1, 1.1, 3.2, M.dark, true); F.box(8.4, .55, -6.5, 2.3, 1.1, .1, M.dark, true); F.box(9.55, .55, -4.8, .1, 1.1, 3.2, M.dark);
  sign(F, 'BASEMENT ↓', 9.68, 2.2, -4.8, { w: 2, h: .45, color: '#ffd166' }, -Math.PI / 2);
  F.use(8.4, .9, -2.9, 'Go down to the basement', () => G.api.travel(BASEMENT.x + 4.6, BASEMENT.z + 1, Math.PI / 2, 'Down the creaky stairs…'), 2.6);

  basement();
}

function basement() {
  const F = new Frame(BASEMENT.x, 0, BASEMENT.z);
  const block = mat('#6e6a64', { map: 'brick' }), floor = mat('#4a4844', { rough: 1 }), old = mat('#6b4a3a', { rough: 1 });
  F.box(0, .02, 0, 16, .04, 12, floor); F.box(0, 3.4, 0, 16.4, .2, 12.4, M.wood);
  for (const s of [-1, 1]) { F.box(0, 1.7, s * 6.1, 16.4, 3.4, .2, block, true); F.box(s * 8.1, 1.7, 0, .2, 3.4, 12, block, true); }
  for (let x = -6; x <= 6; x += 3) F.box(x, 3.2, 0, .18, .2, 12, M.dark);
  for (const [x, z, c] of [[-4, 0, '#ffd9a0'], [3, 1, '#ffd9a0'], [-5, -4, '#b05cff']]) { F.light(x, 2.8, z, c, 12, 10); F.box(x, 3.05, z, .3, .12, .3, lit(c, 1)); }
  /* the stairs you came down */
  for (let i = 0; i < 9; i++) F.box(6.9, .16 + i * .34, -.6 - i * .55, 2, .32, .6, M.wood);
  F.solid(6.9, 1.2, -3.4, 2.1, 2.4, 5.2);
  F.use(6.9, 1, -.1, 'Go back upstairs', () => G.api.travel(80.6, 15.2, -Math.PI / 2, 'Back up…'), 2.8);
  /* hangout */
  F.box(-4.5, .07, -1.4, 4.4, .02, 4, mat('#5a2a52', { rough: 1 }));
  F.box(-4.5, .3, .8, 3, .55, 1, old, true); F.box(-4.5, .85, 1.25, 3, .7, .3, old); G.api.seat(F, -4.5, .7, 0, .65);
  F.box(-4.5, .4, -3.6, 1.6, .8, .7, M.wood, true); F.box(-4.5, 1.25, -3.6, 1.3, .95, .7, M.dark); F.box(-4.5, 1.25, -3.23, 1.05, .72, .02, lit('#7cff6b', .5));
  F.box(-1.8, .35, -3.6, .3, .7, .3, M.dark); F.cyl(-1.8, 1.05, -3.6, .1, .65, lit('#ff5fd0', 1), .16);
  sign(F, 'THE BASEMENT', -4.5, 2.5, -5.96, { w: 3.6, h: .65, color: '#ff5fd0' });
  /* laundry, shelves, junk */
  for (const x of [.6, 2.1]) { F.box(x, .55, -5.4, 1.2, 1.1, 1, M.steel, true); F.cyl(x, .6, -4.88, .02, .02, M.dark); F.box(x, .6, -4.89, .6, .6, .02, M.carGlass); }
  for (const y of [.6, 1.5, 2.4]) F.box(-7.55, y, 2.6, .8, .08, 4, M.wood);
  F.solid(-7.55, 1.2, 2.6, .8, 2.4, 4);
  for (let i = 0; i < 14; i++) { const h = rr(.3, .55); F.box(-7.55, [.6, 1.5, 2.4][i % 3] + h / 2 + .04, .9 + (i % 5) * .82, .6, h, rr(.45, .7), mat(pick(['#a97f4f', '#8c6a45', '#5a6b8a', '#7a4a4a']))); }
  F.box(3.8, .9, 5.4, 2.8, .1, 1, M.wood, true); for (const s of [-1.3, 1.3]) F.box(3.8 + s, .45, 5.4, .12, .9, .9, M.dark);
  F.use(3.8, 1.1, 4.7, 'Poke around the workbench', () => G.ui.toast(pick(['A jar of screws labelled "teeth (not teeth)".', 'A half-built robot foot. It twitches.', 'A note: "if you find this, water the washing machine."', 'A rubber duck with a tiny hard hat. Respect.'])), 2.4);
  place('Your Basement', BASEMENT.x - 8, BASEMENT.x + 8, BASEMENT.z - 6, BASEMENT.z + 6);
}

function gasAndHome() {
  buildUaua({ building, shelf, counter, staff, stock, place, restroom, M, scene });

  home();

  // vending machines
  for (const [x, z, ry] of [[-78, -9.4, 0], [122, 8.6, Math.PI]]) {
    const W = new Frame(x, 0, z, ry); W.box(0, 1, 0, 1.1, 2, .8, mat('#1c4e80', { metal: .5, rough: .3 }), true); W.box(-.12, 1.2, .41, .7, 1.2, .02, lit('#cfeeff', .6));
    ['water', 'volt', 'chips', 'choc'].forEach((id, i) => product(W, ITEM[id], -.3 + (i % 2) * .35, .8 + Math.floor(i / 2) * .5, .46, 0, 1.5));
    W.use(0, 1.2, .5, 'Vending machine', () => G.api.shop('vend'));
  }
}

function town() {
  const W = new Frame(0, 0, 0);
  // downtown facades
  const block = (x, z, w, d, h, color, label, ry = 0, tone = '#ffd9a0') => {
    const F = new Frame(x, 0, z, ry);
    F.box(0, h / 2, -d / 2, w, h, d, mat(color, { map: 'brick' }), true);
    F.box(0, h + .15, -d / 2, w + .4, .3, d + .4, M.roof);
    for (let y = 4.4; y < h - .8; y += 2.4) for (let wx = -w / 2 + 1.3; wx < w / 2 - .8; wx += 2.2) F.box(wx, y, .02, 1.1, 1.4, .06, rnd() < .5 ? night.windows : M.carGlass);
    F.box(0, 1.15, .02, 1.3, 2.3, .08, M.dark);
    for (const s of [-1, 1]) F.box(s * w * .3, 1.6, .02, w * .24, 1.8, .06, night.windows);
    if (label) { sign(F, label, 0, 3.15, .12, { w: Math.min(w - 1, 6), h: .7, color: tone }); F.use(0, 1.2, .4, `Knock at ${label}`, () => G.api.knock(label)); }
  };
  block(-74, -10, 12, 12, 10, '#7b6a5a', 'CEDAR SAVINGS BANK');
  block(-88, -10, 14, 12, 7.5, '#8d4a3a', 'SUDS LAUNDROMAT', 0, '#8fd8ff');
  block(-103, -10, 13, 12, 12, '#55606b', 'THE ARLINGTON');
  block(-74, 10, 12, 12, 8, '#6d7a5a', 'PAGE TURNER BOOKS', Math.PI, '#c9ff9a');
  block(-88, 10, 14, 12, 11, '#7a5a6a', 'LUCKY NOODLE', Math.PI, '#ff8a6a');
  block(-103, 10, 13, 12, 7, '#8a7a50', 'VINYL VAULT', Math.PI, '#ffd166');
  block(106, -10, 12, 11, 8, '#7a6a5a', 'SURF & SUPPLY', 0, '#8ff0ff');
  block(68.5, 10, 7, 10, 9, '#5a5f70', 'HARBOR LOFTS', Math.PI);
  // houses
  let n = 0;
  for (const [z, ry] of [[50, 0], [70, Math.PI]]) for (let x = -42; x <= 46; x += 17.5) {
    const F = new Frame(x, 0, z, ry), num = ++n;
    const c = pick(['#b9c6d2', '#d8c3a5', '#a7b79a', '#c99a8a', '#e3ddd0', '#8fa3b0']);
    F.box(0, 1.6, -4, 9, 3.2, 8, mat(c, { map: 'siding' }), true);
    const roof = new THREE.CylinderGeometry(5.6, 5.6, 9.4, 3, 1).rotateZ(Math.PI / 2).scale(1, .5, .92);
    bake(roof, mat(pick(['#4a2f2a', '#2f343d', '#5a3a2a'])), F.mtx(0, 4.55, -4));
    F.box(0, 1.1, .03, 1.1, 2.2, .08, M.wood); F.box(.35, 1.1, .1, .08, .08, .06, M.steel);
    for (const s of [-1, 1]) { F.box(s * 2.8, 1.7, .03, 1.8, 1.3, .08, rnd() < .7 ? night.windows : M.carGlass); F.box(s * 2.8, 1.7, .09, .08, 1.3, .02, M.dark); }
    F.box(0, .1, 1, 2.6, .2, 2, M.walk); F.box(0, 3, .9, 2.6, .12, 1.8, M.roof);
    F.box(3.6, .5, 2.6, .12, 1, .12, M.wood); F.box(3.6, 1.05, 2.6, .35, .28, .5, M.dark);
    sign(F, String(num), .9, 2.1, .1, { w: .5, h: .35, color: '#fff' });
    F.use(0, 1.2, .5, `Ring doorbell — ${num} Maple St`, () => G.api.doorbell(num));
    G.houses[num] = F.p(0, 0, 1.5);
  }
  place('Maple Street', -52, 52, 40, 85);
  // park
  W.box(22, .02, 22, 26, .04, 24, mat('#4d7a35', { map: 'noise' })); W.box(22, .05, 22, 3, .02, 24, M.walk); W.box(22, .052, 22, 26, .02, 3, M.walk);
  W.cyl(22, .3, 22, 3.2, .6, M.walk, 3.4, 28); W.cyl(22, .62, 22, 2.8, .05, mat('#3a8ab0', { metal: .4, rough: .05 }), 2.8, 28); W.cyl(22, 1.2, 22, .25, 1.6, M.walk); W.cyl(22, 2.05, 22, .9, .2, M.walk, .4); W.solid(22, .5, 22, 5.6, 1, 5.6);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 6, 4), mat('#cfefff', { emissive: '#4a8aaa' }), 90), o = new THREE.Object3D(); drops.frustumCulled = false; scene.add(drops);
  G.hooks.push((dt, t) => { for (let i = 0; i < 90; i++) { const u = (t * .9 + i / 90 * 7) % 1, a = i * 2.4; o.position.set(22 + Math.cos(a) * u * 1.9, 2.15 + u * 2.2 - u * u * 3.8, 22 + Math.sin(a) * u * 1.9); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; });
  for (const [x, z, ry] of [[16, 19.3, 0], [28, 19.3, 0], [16, 24.7, Math.PI], [28, 24.7, Math.PI]]) { const F = new Frame(x, 0, z, ry); F.box(0, .45, 0, 2, .1, .55, M.wood); F.box(0, .85, -.28, 2, .5, .08, M.wood); for (const s of [-.85, .85]) F.box(s, .22, 0, .1, .45, .5, M.dark); F.solid(0, .3, -.1, 2, .6, .5); G.api.seat(F, 0, 0, Math.PI, .55); }
  place('Fountain Park', 9, 35, 10, 34);
  for (const [x, z] of [[-52.5, -30], [52.8, 34], [-64.8, 30]]) { W.box(x, .6, z, 1.6, 1.2, 1, mat('#2f5d3a', { metal: .4, rough: .5 }), true); W.box(x, 1.25, z, 1.7, .1, 1.1, M.dark); }
  place('Back Alley', 34, 58, 33, 41, true);
  W.box(46, .03, 37, 22, .02, 8, M.asphalt); W.box(46, 1.2, 41, 22, 2.4, .3, mat('#4a3a34', { map: 'brick' }), true); W.box(52, .7, 39.5, 2.2, 1.4, 1.2, mat('#27473a', { metal: .4 }), true);
  sign(W, 'NO LOITERING', 44, 1.6, 40.82, { w: 3, h: .5, color: '#d44', glow: false }, Math.PI);
  W.light(42, 2.6, 39, '#b04cff', 8, 10);
  staff('dealer', W, 40, 38.5, Math.PI, { name: 'Nico', shop: 'black', night: true });
}

function wilds() {
  const W = new Frame(0, 0, 0);
  // beach
  const pier = mat('#8a6a48', { map: 'wood' });
  W.box(172, .25, 0, 46, .18, 5, pier); G.platforms.push({ x0: 148, x1: 195, z0: -2.5, z1: 2.5, y: .34 });
  for (let x = 152; x <= 194; x += 7) for (const z of [-2.3, 2.3]) W.cyl(x, -.9, z, .18, 3.2, M.wood);
  for (let x = 158; x <= 194; x += 3) for (const z of [-2.4, 2.4]) W.box(x, .8, z, .1, .95, .1, M.wood);
  for (const z of [-2.4, 2.4]) { W.box(176, 1.28, z, 38, .08, .14, M.wood); W.solid(176, .9, z, 38, 1.2, .2); }
  for (const [x, z, c] of [[134, -14, '#e63946'], [141, -34, '#ffb703'], [136, 16, '#219ebc'], [145, 46, '#8338ec'], [132, 38, '#06d6a0']]) {
    W.cyl(x, 1.1, z, .04, 2.2, M.steel); bake(new THREE.ConeGeometry(1.7, .6, 12, 1, true), mat(c, { side: true }), W.mtx(x, 2.3, z));
    W.box(x + 1.2, .03, z + .4, 1, .03, 2.1, mat(c, { rough: 1 }));
  }
  const L = new Frame(146, 0, -22, -Math.PI / 2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) L.box(x, 1.2, z, .14, 2.4, .14, M.wood);
  L.box(0, 2.45, 0, 2.6, .14, 2.6, M.wood); L.box(0, 3.2, -1.1, 2.4, 1.4, .1, M.red); L.box(0, 4.1, -.2, 2.8, .12, 2.4, M.red); L.solid(0, 1.2, 0, 2.2, 2.4, 2.2);
  staff('lifeguard', W, 146, -19, Math.PI / 2, { name: 'Sunny' });
  campfire(142, 30);
  place('Driftwood Beach', 122, 165, -70, 70); place('The Pier', 150, 196, -3, 3);
  // forest trails
  for (const [x, z] of G.trails) bake(new THREE.CircleGeometry(1.5 + rnd() * .3, 10).rotateX(-Math.PI / 2), mat('#6b5436', { rough: 1 }), W.mtx(x, height(x, z) + .02 + rnd() * .008, z), false);
  // lake dock
  W.box(-154, -.1, 30, 12, .15, 2.4, pier); G.platforms.push({ x0: -160, x1: -148, z0: 28.8, z1: 31.2, y: .0 });
  for (const x of [-159, -154, -149]) for (const z of [28.9, 31.1]) W.cyl(x, -1, z, .14, 2, M.wood);
  W.box(-158, -.3, 34, 3, .4, 1.3, mat('#7a2e22', { map: 'wood' }));
  place('Mirror Lake', -200, -148, 5, 55);
  // abandoned cabin
  let F = new Frame(-205, 0, -42, Math.PI / 2);
  const log = mat('#4f3a28', { map: 'wood', rough: 1 });
  F.box(0, .08, 0, 8, .1, 7, mat('#3a2b1e', { map: 'wood' }));
  F.box(0, 1.6, -3.5, 8, 3.2, .3, log, true); F.box(-4, 1.6, 0, .3, 3.2, 7, log, true); F.box(4, 1.0, -1.5, .3, 2, 4, log, true); F.box(4, 1.6, 2.5, .3, 3.2, 2, log, true);
  F.box(-2.6, 1.6, 3.5, 2.8, 3.2, .3, log, true); F.box(2.6, 1.6, 3.5, 2.8, 3.2, .3, log, true); F.box(0, 2.8, 3.5, 2.4, .8, .3, log);
  F.box(-2.1, 3.7, 0, 4.8, .2, 7.6, M.roof, false, 0); F.box(2.6, 3.5, -1.4, 3.6, .2, 4.6, M.roof);
  F.box(-2.5, .4, -2, 1.8, .6, 1.8, mat('#59616b', { rough: 1 }), true); F.box(2, .7, -2.6, 1.6, .1, .9, M.wood, true); F.box(2, .35, -2.6, .15, .7, .15, M.wood);
  F.light(0, 2.4, 0, '#ffd8a0', 5, 9);
  F.use(2, 1, -2.4, 'Search the old desk', () => G.api.cache('cabin', 75, ['caps', 'aurelio'], 'A note: "The Hollow is past the lake, ringed in stone. Come alone."'));
  place('Abandoned Cabin', -209, -201, -46, -38, true);
  // radio tower ruin
  F = new Frame(-150, 0, -85);
  for (const x of [-1, 1]) for (const z of [-1, 1]) bake(new THREE.CylinderGeometry(.08, .14, 22, 6), mat('#7a3b28', { metal: .6, rough: .6 }), F.mtx(x * 1.4, 10.8, z * 1.4, 0, -z * .055, x * .055));
  for (let y = 2; y < 21; y += 2.4) { const s = 2.8 - y * .1; for (const k of [-1, 1]) { F.box(0, y, k * s / 2, s, .08, .08, M.dark); F.box(k * s / 2, y, 0, .08, .08, s, M.dark); } }
  F.box(0, 22, 0, .3, .5, .3, lit('#ff2030', 2)); for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) F.solid(x, 1, z, .3, 2, .3); /* just the legs */
  F.box(4, 1.2, 0, 3, 2.4, 2.4, mat('#6a6a62', { map: 'concrete' }), true);
  F.use(2.3, 1.2, .5, 'Pry open the relay shed locker', () => G.api.cache('tower', 120, ['prismtabs', 'volt'], 'A logbook lists strange broadcasts… and a cash roll.'), 3);
  /* climbable: ladder up the south face to a railed deck with the old satellite dish */
  for (const sx of [-.35, .35]) F.box(sx, 10.9, 2.35, .07, 21.8, .07, M.steel);
  for (let y = .4; y < 21.8; y += .45) F.box(0, y, 2.35, .7, .05, .05, M.steel);
  F.box(0, 21.3, 0, 4.2, .2, 4.2, M.dark, true);
  for (const [rx, rz, rw, rd] of [[0, -2.05, 4.2, .08], [-2.05, 0, .08, 4.2], [2.05, 0, .08, 4.2], [-1.35, 2.05, 1.5, .08], [1.35, 2.05, 1.5, .08]]) { F.box(rx, 22.4, rz, rw, .08, rd, M.steel); F.solid(rx, 21.95, rz, rw, 1.1, rd); }
  for (const px of [-2.05, -.6, .6, 2.05]) for (const pz of [-2.05, 2.05]) F.box(px, 21.9, pz, .08, 1, .08, M.steel);
  bake(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, .9), mat('#dfe3e8', { metal: .5, rough: .4, side: true }), F.mtx(-1.2, 24.2, -1.2, 0, 2.2, .6));
  F.box(-1.2, 22.3, -1.2, .14, 1.8, .14, M.steel);
  G.ladders.push({ x: -150, z: -85 + 2.45, y0: 0, y1: 21.4, tx: -150, tz: -85 + 1.4 });
  place('Radio Tower Ruin', -158, -142, -93, -77, true);
  // campsite
  bake(new THREE.ConeGeometry(1.8, 2, 4, 1, true), mat('#c2562a', { side: true }), W.mtx(-153, 1, 53, .78));
  campfire(-148, 48); staff('camper', W, -146.6, 48, -Math.PI / 2, { name: 'Wren' });
  place('Pine Campsite', -157, -143, 43, 57);
  // the hollow
  F = new Frame(-232, 0, 62, Math.PI / 2);
  const stone = mat('#55564f', { map: 'brick', rough: 1 });
  F.box(0, 1.7, -4, 9, 3.4, .5, stone, true); for (const s of [-1, 1]) { F.box(s * 4.3, 1.7, -.6, .5, 3.4, 7, stone, true); F.box(s * 2.9, 1.7, 2.8, 2.8, 3.4, .5, stone, true); }
  F.box(0, 3.55, -.6, 9.2, .3, 7.4, mat('#2f3a24', { rough: 1 }));
  F.box(0, .06, -.6, 8.4, .08, 6.6, mat('#241c18', { map: 'wood' }));
  counter(F, 0, -1.8, 3.4, 0, 'The Hollow  —  black market', 'black', 'dealer', 'The Ferryman');
  stock('black').slice(0, 6).forEach((it, i) => product(F, it, -1.3 + i * .52, 1.08, -1.6, 0, 1.8));
  F.box(0, 3.2, -3.7, 6, .08, .08, lit('#b04cff', 2)); F.light(0, 2.6, -1, '#a050ff', 14, 11);
  sign(F, 'THE HOLLOW', 0, 2.7, -3.72, { w: 3.4, h: .6, color: '#c58bff' });
  place('The Hollow', -238, -226, 56, 68, true);
}
function campfire(x, z) {
  const F = new Frame(x, height(x, z), z);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; bake(new THREE.DodecahedronGeometry(.18), mat('#5a5a55'), F.mtx(Math.cos(a) * .7, .1, Math.sin(a) * .7)); }
  for (let i = 0; i < 3; i++) bake(new THREE.CylinderGeometry(.09, .09, 1.1, 6).rotateZ(1.57), mat('#3a2415'), F.mtx(0, .12 + i * .05, 0, i * 2.1));
  const flames = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.22 - i * .05, .8, 8), new THREE.MeshBasicMaterial({ color: ['#ff5a14', '#ff9a1f', '#ffe27a'][i], transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(x, height(x, z) + .5, z); scene.add(m); return m; });
  const l = F.light(0, 1.2, 0, '#ff8a2a', 14, 13);
  G.hooks.push((dt, t) => { flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i) * .15, 1 + Math.sin(t * 13 + i * 2) * .3, 1); f.rotation.y += dt * (i + 1); }); l.intensity = 13 + Math.sin(t * 11) * 3 + Math.sin(t * 7.3) * 2; });
  F.solid(0, .3, 0, 1.2, .6, 1.2);
}

/* a walled washroom; local origin is its middle, doorway faces local +z */
function restroom(F, x, z, hut = false) {
  const wall = mat('#cfd8dc', { map: 'tile', rough: .4 }), white = mat('#f4f6f8', { rough: .15 });
  F.box(x, .045, z, 3, .02, 2.6, M.tile);
  F.box(x, 1.4, z - 1.3, 3.1, 2.8, .12, wall, true);
  for (const s of [-1, 1]) { F.box(x + s * 1.5, 1.4, z, .12, 2.8, 2.6, wall, true); F.box(x + s * 1.05, 1.4, z + 1.3, .9, 2.8, .12, wall, true); }
  F.box(x, 2.55, z + 1.3, 1.2, .5, .12, wall);
  if (hut) F.box(x, 2.9, z, 3.4, .16, 3, M.roof);
  sign(F, 'RESTROOM', x, 2.55, z + 1.38, { w: 1.1, h: .32, color: '#8fe3ff' });
  F.cyl(x - .9, .24, z - .75, .2, .48, white, .16); F.cyl(x - .9, .5, z - .75, .24, .06, white); F.box(x - .9, .78, z - 1.12, .55, .5, .22, white); F.solid(x - .9, .4, z - .9, .55, .8, .6);
  F.cyl(x + .85, .42, z - 1.0, .06, .84, M.steel); F.box(x + .85, .88, z - .98, .7, .14, .46, white, true); F.cyl(x + .85, 1.02, z - 1.14, .02, .16, M.steel);
  F.box(x + .85, 1.6, z - 1.22, .7, .9, .03, mat('#dceefa', { metal: 1, rough: .04 }));
  F.box(x, 2.7, z - .2, .6, .05, .6, lit('#f4fbff', .9));
  F.use(x - .9, .8, z - .55, 'Use the toilet', () => G.api.toilet(), 2.2);
  F.use(x + .85, 1.0, z - .7, 'Wash your face', () => G.api.wash(), 2.2);
  F.use(x + .85, 1.7, z - 1.15, 'Look in the mirror', () => G.api.mirror(), 2.4);
}

function college() {
  const F = building({ name: 'Cedar College', signText: 'CEDAR FALLS COMMUNITY COLLEGE', x: 0, z: -66, w: 30, d: 22, h: 4.6, wall: mat('#a8603f', { map: 'brick' }), inner: mat('#e9e2d0'), floor: M.woodFloor, color: '#ffe3a0' });
  sign(F, 'ADULT EDUCATION · SUBSTANCE-FREE CAMPUS', 0, 3.05, .14, { w: 8, h: .34, color: '#9dffc0' });
  G.campus = { x0: -18, x1: 18, z0: -90, z1: -60 };
  const teacher = (x, z, ry, name, extra) => staff('clerk', F, x, z, ry, { name, ...extra });
  // lobby
  F.box(0, .55, -6.5, 3.4, 1.1, .8, M.wood, true); F.box(0, 1.13, -6.5, 3.5, .06, .9, M.counterTop); teacher(0, -7.5, 0, 'Dee');
  F.use(0, 1.2, -6, 'Front desk — campus info', () => G.api.campus(), 2.8);
  // classroom (west)
  F.box(-4.6, 2.3, -14.5, .16, 4.6, 14, mat('#d8d0bc'), true);
  F.box(-10, 2.1, -21.6, 6.4, 2, .08, mat('#1f3b2d', { rough: .9 })); sign(F, 'TODAY: POP QUIZ', -10, 2.6, -21.53, { w: 3.2, h: .4, color: '#eef' });
  F.box(-10, .5, -19.4, 2.2, 1, .8, M.wood, true); teacher(-10, -20.4, 0, 'Prof. Adler');
  F.use(-10, 1.3, -19, 'Take the class quiz  —  earn a grant', () => G.api.quiz(), 3.2);
  let i = 0;
  for (const z of [-16, -13, -10]) for (const x of [-12.6, -10, -7.4]) {
    F.box(x, .75, z - .55, 1.2, .07, .6, M.wood); F.box(x, .37, z - .55, .06, .72, .06, M.dark); F.solid(x, .4, z - .55, 1.2, .8, .6);
    F.box(x, .45, z + .15, .55, .07, .5, M.dark); F.box(x, .75, z + .4, .55, .55, .06, M.dark);
    if (i % 4 === 1) staff('audience', F, x, z + .12, Math.PI, { sit: true });
    else G.api.seat(F, x, z + .15, 0, .62);
    i++;
  }
  // library + lockers (east)
  for (const z of [-12, -16.5]) {
    F.box(10.5, 1.2, z, 6, 2.4, .7, M.wood, true);
    for (const y of [.45, 1.15, 1.85]) for (let k = 0; k < 22; k++) { const c = mat(['#b23b3b', '#2e6f9e', '#d9a93a', '#3f8a55', '#6b4a9c'][(k * 7 + Math.round(y * 3)) % 5]); for (const s of [-1, 1]) F.box(7.75 + k * .26, y + (k % 3) * .02, z + s * .36, .18, .44 + (k % 3) * .04, .04, c); }
  }
  sign(F, 'LIBRARY', 10.5, 2.9, -11.6, { w: 2.6, h: .45, color: '#ffd9a0' });
  for (let k = 0; k < 12; k++) { F.box(14.45, 1.05, -2.2 - k * .62, .4, 2.1, .58, mat(k % 2 ? '#3a6ea5' : '#35618f', { metal: .5, rough: .4 })); F.box(14.22, 1.3, -2.2 - k * .62, .04, .12, .06, M.steel); }
  F.solid(14.45, 1.05, -5.6, .45, 2.1, 7.6);
  restroom(F, 2.2, -20.3);
  G.trails.push([0, -58]);
  const W = new Frame(0, 0, 0);
  W.box(3, .02, -44, 3, .045, 14, M.walk); W.box(1.5, .022, -58, 6, .045, 16, M.walk);
  for (const x of [-9, 9]) { W.cyl(x, 2.2, -63, .06, 4.4, M.steel); W.box(x + .55, 4, -63, 1.1, .7, .04, M.red); }
}

export function buildWorld(sc) {
  scene = sc;
  G.platforms = []; G.pickups = []; G.houses = {}; G.trails = [];
  const trail = (pts) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k <= n; k++) G.trails.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } };
  trail([[-113, 0], [-132, 6], [-145, 20], [-148, 30]]); trail([[-132, 6], [-148, 46]]);
  trail([[-132, 6], [-160, -10], [-185, -28], [-199, -42]]); trail([[-160, -10], [-150, -45], [-150, -78]]);
  trail([[-148, 46], [-165, 62], [-195, 68], [-222, 62]]);
  trail([[-150, -78], [-156, -96], [-172, -122], [-184, -134], [-189, -134]]);
  Object.assign(M, {
    brick: mat('#a5533c', { map: 'brick' }), roof: mat('#2a2b30'), asphalt: mat('#9a9a9a', { map: 'asphalt', rough: .92 }), walk: mat('#c4c2bc', { map: 'concrete' }),
    tile: mat('#d8d6d0', { map: 'tile', rough: .35 }), woodFloor: mat('#a98262', { map: 'wood', rough: .5 }), wood: mat('#8a5c3a', { map: 'wood', rough: .6 }), carpet: mat('#ffffff', { map: 'carpet', rough: 1 }),
    glass: mat('#bfe0ff', { opacity: .16, rough: .03, metal: .6 }), glassDoor: mat('#cfeaff', { opacity: .22, rough: .03, metal: .6 }), carGlass: mat('#18222e', { rough: .05, metal: .8 }),
    dark: mat('#1c1d22', { rough: .55 }), steel: mat('#b8bcc4', { metal: .85, rough: .3 }), shelf: mat('#d7d5ce', { rough: .5 }), shelfLip: mat('#30333b', { metal: .5, rough: .4 }), counterTop: mat('#26272c', { metal: .3, rough: .2 }), red: mat('#a4262c', { rough: .45 }),
  });
  night.windows = new THREE.MeshStandardMaterial({ color: '#27313d', roughness: .15, metalness: .5, emissive: '#ffc877', emissiveIntensity: 0 });
  night.bulbs = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffb968', emissiveIntensity: 0 });
  terrain(); water(); roads(); stores(); delis(); cinema(); club(); vault(); gasAndHome(); town(); wilds(); college(); restroom(new Frame(5.5, 0, 27, Math.PI / 2), 0, 0, true); buildCourt(scene); buildPoolHall(scene); buildCasino(scene); buildBawabeh(scene); buildCave(scene); buildCamp(scene); campfire(CAMP.x, CAMP.z); buildMansion(scene); buildCoast(scene, trail); buildBowling(scene); buildJail(scene); buildFactory(scene); nature(); buildBeyond(scene); buildHighway(scene); buildNewLands(scene); buildSuburb(scene);
  place('The Deep Cave', -250, -188, -146, -105, true); place('Bear Camp', CAMP.x - 9, CAMP.x + 9, CAMP.z - 9, CAMP.z + 9, true);
  place('Whisperpine Forest', -285, -118, -180, 180); place('Downtown', -112, 122, -52, 36);
}
