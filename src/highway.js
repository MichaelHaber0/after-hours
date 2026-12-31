/* The Loop: a long divided highway round the whole world, with traffic to weave through. */
import * as THREE from 'three';
import { G, rr, pick, clamp, smooth, mat, boxGeo, textPlane, canvasTex } from './util.js';
import { inBounds } from './beyond.js';
import { buildCar } from './world.js';

/* a rounded rectangle: centre, half sizes, corner radius */
const CX = -290, CZ = 0, HX = 590, HZ = 520, R = 160, SX = HX - R, SZ = HZ - R, Q = Math.PI / 2 * R;
export const HALF = 16;                                   // half the width of the whole road
export const LANES = [3.4, 7.8, 12.2];                    // distance of each lane from the middle
export const LENGTH = 4 * SX + 4 * SZ + 4 * Q;
export const REST = { x0: 30, x1: 90, z0: 468, z1: 505 };
export const RAMP = { x0: 55.5, x1: 64.5, z0: 92, z1: 470 };
const inRect = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
/* Exits: straight off the inside edge of the loop and into the world. [side, how far along that side, sign] */
export const EXITS = [
  ['n', -560, 'UPSIDE FIELDS'], ['n', -300, 'NOWHERE IN PARTICULAR'], ['n', -60, 'THE WELL'],
  ['s', -520, 'MELTING DESERT'], ['s', -260, 'SUNSET SANDS'], ['s', 20, 'QUIET BEACH'],
  ['w', -340, 'DRIVE-IN'], ['w', -190, 'MIDNIGHT CARNIVAL'], ['w', 0, 'THE FAR WEST'], ['w', 190, 'CRASH SITE'], ['w', 290, "GIANT'S LIVING ROOM"],
  ['e', -200, 'DRIFTWOOD SOUTH'], ['e', 60, 'THE PIER'], ['e', 200, 'EAST BEACH'],
].map(([side, at, name], i) => {
  const inN = HZ - HALF + .5, W = CX - HX + HALF - .5, E = CX + HX - HALF + .5;
  const r = side === 'n' ? { x0: at - 5, x1: at + 5, z0: 420, z1: inN } : side === 's' ? { x0: at - 5, x1: at + 5, z0: -inN, z1: -430 }
    : side === 'w' ? { x0: W, x1: -815, z0: at - 5, z1: at + 5 } : { x0: 150, x1: E, z0: at - 5, z1: at + 5 };
  return { ...r, side, name, n: i + 1, road: side === 'n' ? [at, HZ] : side === 's' ? [at, -HZ] : side === 'w' ? [CX - HX, at] : [CX + HX, at] };
});
const onExit = (x, z) => EXITS.some((r) => inRect(r, x, z));
export const nearExit = (x, z, pad = 0) => EXITS.some((r) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad);
/* the ground levels out under a ramp and eases back either side of it */
export function exitFlat(x, z) {
  let k = 1;
  for (const r of EXITS) { const d = Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1)); if (d < 12) k = Math.min(k, smooth(2, 12, d)); }
  return k;
}

/* signed distance from the middle of the road: positive is the outside of the loop */
export function roadDist(x, z) {
  const qx = Math.abs(x - CX) - SX, qz = Math.abs(z - CZ) - SZ;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - R;
}
/* a point s metres round the loop: position and the direction of travel on the outer side */
export function along(s, d = 0, out = {}) {
  s = ((s % LENGTH) + LENGTH) % LENGTH;
  const legs = [2 * SX, Q, 2 * SZ, Q, 2 * SX, Q, 2 * SZ, Q]; let i = 0; while (i < 7 && s >= legs[i]) s -= legs[i++];
  let x, z, tx, tz;
  if (i === 0) { x = CX - SX + s; z = HZ; tx = 1; tz = 0; }
  else if (i === 2) { x = CX + HX; z = SZ - s; tx = 0; tz = -1; }
  else if (i === 4) { x = CX + SX - s; z = -HZ; tx = -1; tz = 0; }
  else if (i === 6) { x = CX - HX; z = -SZ + s; tx = 0; tz = 1; }
  else {
    const t = s / R + (i - 1) / 2 * (Math.PI / 2), sx = i === 1 || i === 3 ? 1 : -1, sz = i === 1 || i === 7 ? 1 : -1;
    x = CX + sx * SX + Math.sin(t) * R; z = sz * SZ + Math.cos(t) * R; tx = Math.cos(t); tz = -Math.sin(t);
  }
  out.x = x - tz * d; out.z = z + tx * d; out.tx = tx; out.tz = tz; return out;
}
/* how far round the loop the nearest piece of road is */
export function project(x, z) {
  const dx = x - CX, dz = z - CZ, ax = Math.abs(dx), az = Math.abs(dz);
  if (ax <= SX && az / HZ >= ax / HX - .5) return dz > 0 ? dx + SX : 2 * SX + Q + 2 * SZ + Q + (SX - dx);
  if (az <= SZ) return dx > 0 ? 2 * SX + Q + (SZ - dz) : 4 * SX + 3 * Q + 2 * SZ + (dz + SZ);
  const px = ax - SX, pz = az - SZ, a = Math.atan2(Math.max(px, 0), Math.max(pz, 0)); // 0 at north/south leg, 90° at east/west leg
  if (dx > 0 && dz > 0) return 2 * SX + a * R;
  if (dx > 0) return 2 * SX + Q + 2 * SZ + (Math.PI / 2 - a) * R;
  if (dz < 0) return 4 * SX + 2 * Q + 2 * SZ + a * R;
  return 4 * SX + 3 * Q + 4 * SZ + (Math.PI / 2 - a) * R;
}
/* gaps in the middle barrier, so you can cross over or turn round */
let exitAt = null;
const medianGap = (s) => s % 200 < 26 || Math.abs(s - (60 - (CX - SX))) < 34 || (exitAt ||= EXITS.map((e) => project(...e.road))).some((at) => Math.abs(s - at) < 22);
export function onRoad(x, z) {
  const d = roadDist(x, z), a = Math.abs(d);
  if (a > HALF - .4) return false;
  return a > 1.25 || medianGap(project(x, z));
}
export const allowed = (x, z) => inBounds(x, z) || onRoad(x, z) || inRect(REST, x, z) || inRect(RAMP, x, z) || onExit(x, z);
/* 1 = leave the ground alone, 0 = flat for tarmac */
export function roadFlat(x, z) {
  const d = Math.abs(roadDist(x, z));
  let k = smooth(HALF + 3, HALF + 20, d);
  if (z > 84 && z < 520 && x > 30 - 20 && x < 110) k = Math.min(k, Math.max(smooth(6, 15, Math.abs(x - 60)), 1 - smooth(84, 96, z)), Math.max(smooth(30, 44, Math.abs(x - 60)), 1 - smooth(450, 466, z)));
  return Math.min(k, exitFlat(x, z));
}

/* ---------- the road itself ---------- */
function chunks(scene, geo, material, list) {
  const cells = new Map(), o = new THREE.Object3D();
  for (const t of list) { const k = `${Math.floor(t.x / 160)},${Math.floor(t.z / 160)}`; (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  for (const arr of cells.values()) {
    const m = new THREE.InstancedMesh(geo, material, arr.length);
    arr.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.r || 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere(); scene.add(m);
  }
}
const heading = (tx, tz) => Math.atan2(-tx, -tz);
export function buildHighway(scene) {
  const tex = canvasTex(512, 192, (c, w, h) => {
    const X = (d) => (d + HALF) / (2 * HALF) * w;
    c.fillStyle = '#3b3d42'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${pick(['255,255,255', '0,0,0'])},${rr(.03, .12)})`; c.fillRect(rr(0, w), rr(0, h), 2, 2); }
    c.fillStyle = '#8a8c88'; c.fillRect(X(-1.2), 0, X(1.2) - X(-1.2), h);
    for (const s of [-1, 1]) {
      c.fillStyle = '#f2c230'; c.fillRect(X(s * 1.45) - 2, 0, 4, h);
      c.fillStyle = '#eee'; c.fillRect(X(s * 14.5) - 2, 0, 4, h);
      for (const d of [5.6, 10]) c.fillRect(X(s * d) - 2, 0, 4, h * .45);
    }
  });
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
  const road = new THREE.MeshStandardMaterial({ map: tex, roughness: .92, side: THREE.DoubleSide });
  /* the ribbon, in pieces so only what is in view gets drawn */
  const p = {};
  for (let s0 = 0; s0 < LENGTH; s0 += 150) {
    const pos = [], uv = [], idx = [], nor = [], s1 = Math.min(LENGTH, s0 + 150), n = Math.ceil((s1 - s0) / 4);
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n;
      for (const d of [-HALF, HALF]) { along(s, d, p); pos.push(p.x, .035, p.z); uv.push((d + HALF) / (2 * HALF), s / 12); nor.push(0, 1, 0); }
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
    scene.add(new THREE.Mesh(g, road));
  }
  const rails = [], median = [], poles = [], lamps = [], legs = [];
  for (let s = 0; s < LENGTH; s += 4) {
    if (!medianGap(s) && !medianGap((s + 2) % LENGTH)) { along(s, 0, p); median.push({ x: p.x, y: .45, z: p.z, r: heading(p.tx, p.tz) }); }
    for (const side of [-1, 1]) {
      along(s, side * (HALF + .1), p);
      if (side < 0 && p.x > REST.x0 - 2 && p.x < REST.x1 + 2 && p.z > 400) continue;
      if (side < 0 && nearExit(p.x, p.z, 3)) continue;
      if (side > 0 && p.x > CX + HX && Math.abs(p.z) < HZ - R) continue;   // open along the east, into the New Lands
      rails.push({ x: p.x, y: .72, z: p.z, r: heading(p.tx, p.tz) });
    }
  }
  for (let s = 10; s < LENGTH; s += 48) {
    along(s, HALF + 1.2, p); const r = heading(p.tx, p.tz); poles.push({ x: p.x, y: 4, z: p.z, r });
    along(s, HALF - 1.4, p); lamps.push({ x: p.x, y: 7.95, z: p.z, r });
    if (Math.round((s - 10) / 48) % 2 === 0) G.lights.push({ pos: new THREE.Vector3(p.x, 7.4, p.z), color: '#ffd28a', intensity: 30, range: 34 });
  }
  for (let s = 0; s < LENGTH; s += 22) for (const d of [-11, 11]) { along(s, d, p); if (p.x > 150) legs.push({ x: p.x, y: -2.6, z: p.z, r: 0 }); }
  chunks(scene, boxGeo(.22, .34, 4.05), mat('#c9ced6', { metal: .8, rough: .35 }), rails);
  chunks(scene, boxGeo(1.1, .9, 4.05), mat('#b9bbb5', { map: 'concrete' }), median);
  chunks(scene, new THREE.CylinderGeometry(.12, .18, 8, 7), mat('#4a4e58', { metal: .6 }), poles);
  chunks(scene, boxGeo(.5, .16, 1), mat('#fff0c8', { emissive: '#ffd28a', ei: 2 }), lamps);
  chunks(scene, boxGeo(1.4, 5.2, 1.4), mat('#8a8c88', { map: 'concrete' }), legs);
  /* gantry signs */
  [['TOWN ↑   CUT UP RESPONSIBLY', 660], ['MELTING DESERT  2 mi', 2300], ['GLOW WOODS  NEXT NOWHERE', 3560], ['BEACH BRIDGE', 1180], ['YOU HAVE BEEN HERE BEFORE', 1900], ['UPSIDE FIELDS', 120]].forEach(([text, s]) => {
    along(s, 0, p); const r = heading(p.tx, p.tz), g = new THREE.Group();
    for (const d of [-HALF - 1, HALF + 1]) { const m = new THREE.Mesh(boxGeo(.45, 8.5, .45), mat('#4a4e58', { metal: .6 })); m.position.set(d, 4.25, 0); g.add(m); }
    const bar = new THREE.Mesh(boxGeo(HALF * 2 + 2.4, .35, .35), mat('#4a4e58', { metal: .6 })); bar.position.y = 8.3; g.add(bar);
    for (const [side, yaw] of [[1, 0], [-1, Math.PI]]) { const t = textPlane(text, { w: 13, h: 1.9, color: '#ffffff', bg: '#0f6b3a', font: 'bold 92px system-ui' }); t.position.set(side * 8, 7.3, side * .3); t.rotation.y = yaw; g.add(t); }
    g.position.set(p.x, 0, p.z); g.rotation.y = r; scene.add(g);
  });
  const ads = [['THE EYE SEES\nYOUR SPEEDING', '#ff2f7a'], ['SLEEP IS FOR\nPARKED CARS', '#41e0ff'], ['HOAGIES\nAT UAUA 24/7', '#ff8a1f'], ['EXITS!\nFINALLY', '#ffd21f'], ['WHO IS DRIVING\nTHE OTHER CARS?', '#8aff7a'], ['PRESS THE\nRED BUTTON', '#ff4040']];
  ads.forEach(([text, color], i) => {
    along(300 + i * 690, HALF + 12, p); const g = new THREE.Group();
    for (const s of [-1, 1]) { const m = new THREE.Mesh(boxGeo(.3, 5, .3), mat('#333')); m.position.set(s * 4, 2.5, 0); g.add(m); }
    const b = textPlane(text, { w: 11, h: 4.6, color, bg: '#12061f', font: 'bold 84px Impact' }); b.position.y = 7.2; const b2 = b.clone(); b2.rotation.y = Math.PI; g.add(b, b2);
    g.position.set(p.x, 0, p.z); g.rotation.y = heading(p.tx, p.tz); scene.add(g);
  });
  /* the rest stop and the road from town */
  const slab = (x0, x1, z0, z1, y) => { const m = new THREE.Mesh(boxGeo(x1 - x0, .03, z1 - z0, 6), mat('#7a7c80', { map: 'asphalt', rough: .92 })); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(m); };
  /* every exit: tarmac, a dashed line, a green sign by the highway and one at the far end pointing back */
  const green = (text, x, z, yaw, w, h, y) => { for (const [dy, off] of [[0, .08], [Math.PI, -.08]]) { const t = textPlane(text, { w, h, color: '#ffffff', bg: '#0f6b3a', font: 'bold 76px system-ui' }); t.position.set(x + Math.sin(yaw) * off, y, z + Math.cos(yaw) * off); t.rotation.y = yaw + dy; scene.add(t); } const post = new THREE.Mesh(boxGeo(.2, y, .2), mat('#4a4e58', { metal: .6 })); post.position.set(x, y / 2, z); scene.add(post); };
  for (const e of EXITS) {
    const ns = e.side === 'n' || e.side === 's', len = ns ? e.z1 - e.z0 : e.x1 - e.x0, mid = ns ? (e.x0 + e.x1) / 2 : (e.z0 + e.z1) / 2;
    for (let a = 0; a < len; a += 40) { const b = Math.min(len, a + 40); if (ns) slab(e.x0, e.x1, e.z0 + a, e.z0 + b, .026); else slab(e.x0 + a, e.x0 + b, e.z0, e.z1, .026); }
    for (let a = 3; a < len - 2; a += 7) { const m = new THREE.Mesh(boxGeo(ns ? .18 : 3, .008, ns ? 3 : .18), mat('#e8c547')); m.position.set(ns ? mid : e.x0 + a, .05, ns ? e.z0 + a : mid); scene.add(m); }
    const out = e.side === 'n' || e.side === 'e' ? 1 : -1, edge = e.side === 'n' ? e.z1 : e.side === 's' ? e.z0 : e.side === 'w' ? e.x0 : e.x1;
    const far = e.side === 'n' ? e.z0 : e.side === 's' ? e.z1 : e.side === 'w' ? e.x1 : e.x0, yaw = ns ? Math.PI / 2 : 0;        // signs face along the road
    green(`EXIT ${e.n} \u2192 ${e.name}`, ns ? mid + 10.5 : edge - out * 2.4, ns ? edge - out * 2.4 : mid + 10.5, yaw, 8.5, 1.4, 4.6);
    green('HIGHWAY \u2191', ns ? e.x1 + 1.4 : far + out * 2, ns ? far + out * 2 : e.z1 + 1.4, ns ? 0 : Math.PI / 2, 3.2, .9, 3);
  }
  slab(REST.x0, REST.x1, REST.z0, 504.6, .02);
  for (let z = 92; z < 468; z += 40) slab(RAMP.x0, RAMP.x1, z, Math.min(468, z + 40), .022);
  for (let z = 100; z < 466; z += 7) { const m = new THREE.Mesh(boxGeo(.18, .008, 3), mat('#e8c547')); m.position.set(60, .045, z); scene.add(m); }
  const s1 = textPlane('HIGHWAY  ↓  5 cars wide, no rules', { w: 8, h: 1, color: '#fff', bg: '#0f6b3a', font: 'bold 80px system-ui' }); s1.position.set(68, 3, 104); s1.rotation.y = Math.PI; scene.add(s1);
  const s2 = textPlane('REST STOP', { w: 7, h: 1.4, color: '#ffd23f', bg: '#1a1430', font: 'bold 120px Impact' }); s2.position.set(60, 4, 469); scene.add(s2);
  for (const x of [56.6, 63.4]) { const m = new THREE.Mesh(boxGeo(.2, 4, .2), mat('#333')); m.position.set(x, 2, 469); scene.add(m); }
}

/* ---------- traffic ---------- */
const WINDOW = 270, COUNT = 42;
const PAINT = ['#d62828', '#1d4ed8', '#f4f4f4', '#111418', '#f59e0b', '#16a34a', '#9ca3af', '#7c3aed', '#ec4899', '#0ea5e9'];
const wrap = (v) => ((v % LENGTH) + LENGTH * 1.5) % LENGTH - LENGTH / 2;
export function createTraffic(scene) {
  const cars = [], o = new THREE.Object3D(), color = new THREE.Color(), pt = {};
  /* one draw call per material, however many cars there are */
  const proto = buildCar('#ffffff'), paint = mat('#ffffff', { rough: .22, metal: .65 });
  const make = (geo, material, n) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const carParts = proto.children.map((c) => ({ mesh: make(c.geometry, c.material, COUNT), tint: c.material === paint }));
  const truckGeo = (list) => { const geos = list.map(([w, h, d, x, y, z]) => boxGeo(w, h, d).toNonIndexed().translate(x, y, z)), g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, new THREE.Float32BufferAttribute(geos.flatMap((q) => Array.from(q.attributes[n].array)), n === 'uv' ? 2 : 3)); return g; };
  const truckParts = [
    { mesh: make(truckGeo([[2.3, 2.4, 6.2, 0, 2.15, 1.4]]), mat('#eef0f4', { rough: .6 }), COUNT), tint: true },
    { mesh: make(truckGeo([[2.2, 2, 2, 0, 1.6, -3.2]]), paint, COUNT), tint: true },
    { mesh: make(truckGeo([[2.1, .35, 8.6, 0, .8, 0], ...[-1.05, 1.05].flatMap((x) => [-3.2, 2, 3.4].map((z) => [.4, .9, .9, x, .45, z]))]), mat('#1c1d22', { rough: .6 }), COUNT) },
  ];
  const blink = make(boxGeo(.22, .16, .22), new THREE.MeshBasicMaterial({ color: '#ffae00', toneMapped: false }), COUNT * 2);
  const speedFor = (lane) => [rr(29, 35), rr(23, 29), rr(18, 24)][lane];
  for (let i = 0; i < COUNT; i++) cars.push({ truck: i % 8 === 7, color: pick(PAINT), s: 0, d: 0, lane: 0, dir: i % 2 ? 1 : -1, v: 25, want: 25, think: rr(1, 8), signal: 0, live: false });
  const clear = (car, lane, s, ahead, behind) => cars.every((q) => {
    if (q === car || !q.live || q.dir !== car.dir || q.lane !== lane) return true;
    const gap = wrap(q.s - s) * car.dir; return gap > ahead || gap < -behind;
  });
  function spawn(c, ps, first) {
    for (let tries = 0; tries < 12; tries++) {
      const rel = first ? rr(-WINDOW, WINDOW) : pick([-1, 1]) * rr(170, WINDOW - 5), lane = c.truck ? 2 : Math.floor(rr(0, 3)), s = ps + rel;
      if (Math.abs(rel) < 45 || !clear(c, lane, s, 22, 22)) continue;
      Object.assign(c, { s, lane, d: c.dir * LANES[lane], want: speedFor(lane) * (c.truck ? .85 : 1), live: true, signal: 0, missed: false });
      c.v = c.want; return;
    }
    c.live = false;
  }
  let active = false;
  return {
    list: cars,
    /* me: {x, z, y, vx, vz, car: true when driving}; returns what happened to you this frame */
    update(dt, t, me) {
      const off = Math.abs(roadDist(me.x, me.z)), near = off < 170;
      if (!near) { if (active) { active = false; for (const p of [...carParts, ...truckParts]) p.mesh.count = 0; blink.count = 0; cars.forEach((c) => (c.live = false)); } return null; }
      const ps = project(me.x, me.z), first = !active; active = true;
      const onIt = off < HALF && !me.riding, md = roadDist(me.x, me.z);
      let nc = 0, nt = 0, nb = 0, event = null;
      for (const c of cars) if (!c.live || Math.abs(wrap(c.s - ps)) > WINDOW) spawn(c, ps, first);
      for (const c of cars) {
        if (!c.live) continue;
        /* what is in front of me? */
        let gap = 999, lead = c.want;
        for (const q of cars) {
          if (q === c || !q.live || q.dir !== c.dir || (q.lane !== c.lane && Math.abs(q.d - c.d) > 2.4)) continue;
          const g = wrap(q.s - c.s) * c.dir - (q.truck || c.truck ? 4 : 0); if (g > 0 && g < gap) { gap = g; lead = q.v; }
        }
        if (onIt && Math.abs(md - c.d) < 2.6) { const g = wrap(ps - c.s) * c.dir; if (g > 0 && g < gap) { gap = g; lead = Math.max(0, me.vx * c.tx * c.dir + me.vz * c.tz * c.dir); } }
        const safe = 9 + c.v * .65;
        c.think -= dt; c.signal -= dt;
        if ((gap < safe * 1.3 || c.think <= 0) && c.signal <= 0 && !c.truck) {
          c.think = rr(2.5, 9);
          const options = [c.lane - 1, c.lane + 1].filter((l) => l >= 0 && l < 3 && clear(c, l, c.s, 16, 11) && !(onIt && Math.abs(md - c.dir * LANES[l]) < 2.6 && Math.abs(wrap(ps - c.s)) < 16));
          if (options.length) { const l = pick(options); c.turn = (l > c.lane ? 1 : -1) * c.dir; c.lane = l; c.signal = 1.6; c.want = speedFor(l); }
        }
        const target = gap < safe ? Math.min(c.want, lead * clamp(gap / safe, .2, 1)) : c.want;
        c.v += clamp(target - c.v, -20 * dt, 7 * dt); c.s += c.dir * c.v * dt;
        const td = c.dir * LANES[c.lane]; c.d += clamp(td - c.d, -3.6 * dt, 3.6 * dt);
        along(c.s, c.d, pt); c.x = pt.x; c.z = pt.z; c.tx = pt.tx; c.tz = pt.tz;
        /* draw */
        const fx = pt.tx * c.dir, fz = pt.tz * c.dir;
        o.position.set(pt.x, 0, pt.z); o.rotation.set(0, heading(fx, fz) - clamp(td - c.d, -1, 1) * .07 * c.dir, 0); o.updateMatrix();
        const parts = c.truck ? truckParts : carParts, i = c.truck ? nt++ : nc++;
        for (const q of parts) { q.mesh.setMatrixAt(i, o.matrix); if (q.tint) q.mesh.setColorAt(i, color.set(c.color)); }
        if (c.signal > 0 && Math.sin(t * 14) > 0) for (const end of [2.1, -2.1]) { o.position.set(pt.x + fx * end - pt.tz * c.turn * .95, .8, pt.z + fz * end + pt.tx * c.turn * .95); o.updateMatrix(); blink.setMatrixAt(nb++, o.matrix); }
        /* did we touch, or nearly? */
        const dx = me.x - pt.x, dz = me.z - pt.z, al = dx * fx + dz * fz, lat = -dx * fz + dz * fx;
        const L = (c.truck ? 4.4 : 2.1) + (me.car ? 1.9 : .35), W = (c.truck ? 1.25 : .98) + (me.car ? .92 : .35);
        /* very fast cars can jump right past in one frame, so look at the whole stretch covered */
        const went = ((me.vx - fx * c.v) * fx + (me.vz - fz * c.v) * fz) * (me.dt || 0);
        if (Math.abs(me.y) < 1.6 && Math.max(al, al - went) > -L && Math.min(al, al - went) < L && Math.abs(lat) < W) event = { type: 'hit', c, rel: Math.hypot(me.vx - fx * c.v, me.vz - fz * c.v), nx: -fz * Math.sign(lat || 1), nz: fx * Math.sign(lat || 1), push: W - Math.abs(lat) };
        else if (me.car && Math.abs(al) < 2.5 && Math.abs(lat) < W + 1.25) { if (!c.missed) { const rel = Math.hypot(me.vx - fx * c.v, me.vz - fz * c.v); if (rel > 11) { c.missed = true; event ||= { type: 'miss', rel, c }; } } }
        else if (Math.abs(al) > 12) c.missed = false;
      }
      for (const [list, n] of [[carParts, nc], [truckParts, nt]]) for (const q of list) { q.mesh.count = n; q.mesh.instanceMatrix.needsUpdate = true; if (q.mesh.instanceColor) q.mesh.instanceColor.needsUpdate = true; }
      blink.count = nb; blink.instanceMatrix.needsUpdate = true;
      return event;
    },
  };
}
