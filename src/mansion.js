/* Alc's Deal House: a gated white-marble mansion south of town. Four floors, a club basement,
   a pool with a hot tub and pool house, a lawn, a basketball court and a tennis court. */
import * as THREE from 'three';
import { G, rr, mat, Frame, textPlane, V } from './util.js';

export const PLOT = { x0: -112, x1: 44, z0: 86, z1: 178 };
export const HOUSE = { x0: -58, x1: -6, z0: 118, z1: 146 };
const BASE = -4.5, FH = 4.2, FLOORS = [0, 4.2, 8.4, 12.6], ROOF = 16.8;
const STAIR = { z0: 124.2, z1: 132.9, a: [-14, -10.5], b: [-10.5, -7] };
export const inPlot = (x, z, m = 0) => x > PLOT.x0 - m && x < PLOT.x1 + m && z > PLOT.z0 - m && z < PLOT.z1 + m;
export const inHouse = (x, z) => x > HOUSE.x0 && x < HOUSE.x1 && z > HOUSE.z0 && z < HOUSE.z1;
/* 1 = normal hills, 0 = dead flat (inside the grounds) */
export const plotFlat = (x, z) => Math.min(1, Math.hypot(Math.max(PLOT.x0 - x, 0, x - PLOT.x1), Math.max(PLOT.z0 - z, 0, z - PLOT.z1)) / 14);

export function buildMansion(scene) {
  const marble = mat('#ffffff', { map: 'marble', rough: .18, metal: .12 }), marbleFloor = mat('#eceef2', { map: 'marble', rough: .12, metal: .2 });
  const black = mat('#15161b', { rough: .3, metal: .4 }), gold = mat('#d9b45a', { metal: .9, rough: .25 }), steel = mat('#c3c8d0', { metal: .85, rough: .25 });
  const glass = mat('#bfe4ff', { opacity: .2, rough: .02, metal: .7 }), white = mat('#f6f6f4', { rough: .4 }), leather = mat('#e9e4da', { rough: .55 }), charcoal = mat('#2b2e36', { rough: .7 });
  const lawn = mat('#3f7d3a', { map: 'noise', rough: 1 }), pitch = mat('#2f9a3e', { map: 'noise', rough: 1 }), line = mat('#ffffff', { rough: .8 }), road = mat('#8d8f96', { map: 'asphalt', rough: .9 });
  const wood = mat('#a97b52', { map: 'wood', rough: .5 }), leaf = mat('#2f6b3a', { rough: 1 });
  const lit = (c, ei = 1.6) => mat(c, { emissive: c, ei });
  const W = new Frame(0, 0, 0);
  const box = (x0, x1, y0, y1, z0, z1, m, solid = false) => W.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, m, solid);
  const flat = (x0, x1, z0, z1, y, m) => box(x0, x1, y - .02, y, z0, z1, m);
  const F = (y) => new Frame(0, y, 0);   // furniture and seats on a given floor
  const seat = (x, y, z, ry, h = .55) => G.api.seat(F(y), x, z, ry, h);
  const lamp = (x, y, z, c = '#ffe9c4', i = 9, r = 14) => { W.light(x, y, z, c, i, r); };
  const addSign = (text, x, y, z, o, ry = 0) => { const s = textPlane(text, o); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); };

  /* ---------- lawn (leaves the house footprint open for the basement) ---------- */
  const P = PLOT, H = HOUSE;
  flat(P.x0, H.x0, P.z0, P.z1, .012, lawn); flat(H.x1, P.x1, P.z0, P.z1, .012, lawn); flat(H.x0, H.x1, P.z0, H.z0, .012, lawn); flat(H.x0, H.x1, H.z1, P.z1, .012, lawn);

  /* ---------- wall around the grounds, with a gate that slides open ---------- */
  const wall = (x0, x1, z0, z1) => { box(x0, x1, 0, 2.4, z0, z1, marble, true); box(x0 - .08, x1 + .08, 2.4, 2.55, z0 - .08, z1 + .08, gold); };
  wall(P.x0, -37, P.z0, P.z0 + .5); wall(-27, P.x1, P.z0, P.z0 + .5); wall(P.x0, P.x1, P.z1 - .5, P.z1); wall(P.x0, P.x0 + .5, P.z0 + .5, P.z1 - .5); wall(P.x1 - .5, P.x1, P.z0 + .5, P.z1 - .5);
  for (const x of [-37.6, -26.4]) { box(x - .6, x + .6, 0, 3.8, P.z0 - .2, P.z0 + .9, marble, true); box(x - .3, x + .3, 3.8, 4.3, P.z0 + .05, P.z0 + .65, lit('#ffe2a0')); }
  const leaves = [-34.5, -29.5].map((x) => {
    const g = new THREE.Group();
    for (let i = -2.3; i <= 2.3; i += .46) { const bar = new THREE.Mesh(new THREE.BoxGeometry(.09, 2.5, .09), black); bar.position.set(i, 1.3, 0); g.add(bar); const tip = new THREE.Mesh(new THREE.ConeGeometry(.08, .2, 6), gold); tip.position.set(i, 2.65, 0); g.add(tip); }
    for (const y of [.35, 2.25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(4.9, .12, .12), gold); r.position.y = y; g.add(r); }
    g.position.set(x, 0, P.z0 + .25); scene.add(g); return { g, x };
  });
  const gate = { x0: -37, x1: -27, y0: 0, y1: 2.6, z0: P.z0, z1: P.z0 + .5 }; G.colliders.push(gate);
  let open = 0;
  G.hooks.push((dt) => {
    const p = G.player?.pos; if (!p) return;
    const near = Math.hypot(p.x + 32, p.z - P.z0) < 11;
    open = Math.max(0, Math.min(1, open + (near ? dt : -dt) * 1.4));
    leaves.forEach((l, i) => { l.g.position.x = l.x + (i ? 1 : -1) * open * 4.6; });
    gate.y0 = open > .5 ? -99 : 0; gate.y1 = open > .5 ? -98 : 2.6;
  });
  addSign("ALC'S DEAL HOUSE", -32, 4.6, P.z0 + .1, { w: 10, h: 1.2, color: '#ffd76a', bg: '#101016', font: 'bold 110px Georgia' }, Math.PI);

  /* ---------- front yard: circle drive, parking, fountain ---------- */
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 13.5, 56).rotateX(-Math.PI / 2), road); ring.position.set(-32, .03, 103); ring.receiveShadow = true; scene.add(ring);
  flat(-36, -28, P.z0 - 1, 90.5, .026, road); flat(-35, -29, 115.6, H.z0, .028, marbleFloor);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + .22; if (Math.abs(Math.sin(a)) > .93) continue; const s = new THREE.Mesh(new THREE.PlaneGeometry(.14, 4.4).rotateX(-Math.PI / 2), line); s.position.set(-32 + Math.cos(a) * 11, .045, 103 + Math.sin(a) * 11); s.rotation.y = Math.PI / 2 - a; scene.add(s); }
  W.cyl(-32, .25, 103, 4.4, .5, marble, 4.4, 28); W.solid(-32, .25, 103, 6.4, .5, 6.4);
  W.cyl(-32, .52, 103, 4, .06, lit('#59c9ff', .5), 4, 28); W.cyl(-32, 1.2, 103, .5, 1.8, marble); W.cyl(-32, 2.15, 103, 1.7, .18, marble, 1.2); W.cyl(-32, 2.8, 103, .22, 1.2, gold); W.cyl(-32, 3.55, 103, .5, .4, gold, .1);
  for (let i = 0; i < 7; i++) for (const x of [-48, -16]) { const z = 90 + i * 4.2; W.cyl(x, .4, z, .5, .8, marble, .4); W.cyl(x, 2.1, z, .08, 2.6, leaf, .55); W.solid(x, 1, z, .8, 2, .8); }
  for (const x of [-37.2, -26.8]) for (const z of [94, 112]) { W.cyl(x, 1.3, z, .07, 2.6, black); W.cyl(x, 2.75, z, .22, .34, lit('#ffe2a0')); }

  /* ---------- the house ---------- */
  /* floor slabs: each one leaves a hole where a flight of stairs comes up through it */
  const holes = [STAIR.b, STAIR.a, STAIR.b, STAIR.a];
  FLOORS.forEach((y, i) => {
    const [h0, h1] = holes[i];
    for (const [x0, x1, z0, z1] of [[H.x0, h0, H.z0, H.z1], [h1, H.x1, H.z0, H.z1], [h0, h1, H.z0, STAIR.z0], [h0, h1, STAIR.z1, H.z1]]) box(x0, x1, y - .3, y, z0, z1, marbleFloor, true);
  });
  box(H.x0 - .8, H.x1 + .8, ROOF - .3, ROOF + .15, H.z0 - .8, H.z1 + .8, marble, true);
  box(H.x0 - .9, H.x1 + .9, ROOF + .15, ROOF + .35, H.z0 - .9, H.z1 + .9, gold);
  box(H.x0, H.x1, BASE - .2, BASE + .012, H.z0, H.z1, charcoal);

  /* stairs: two lanes, flights alternate, with a wall between them */
  const flight = (lane, from, to, dir, n) => {
    const t = (STAIR.z1 - STAIR.z0) / n, rise = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const z0 = dir > 0 ? STAIR.z0 + i * t : STAIR.z1 - (i + 1) * t, top = from + (i + 1) * rise;
      box(lane[0] + .1, lane[1] - .1, top - .3, top, z0, z0 + t + .01, i % 2 ? marble : white, true);
      box(lane[0] + .1, lane[1] - .1, top, top + .012, dir > 0 ? z0 : z0 + t - .07, dir > 0 ? z0 + .07 : z0 + t, lit('#ffd76a', .9));
    }
  };
  flight(STAIR.b, BASE, 0, -1, 15); flight(STAIR.a, 0, 4.2, 1, 14); flight(STAIR.b, 4.2, 8.4, -1, 14); flight(STAIR.a, 8.4, 12.6, 1, 14);
  box(-10.6, -10.4, BASE, ROOF - .3, STAIR.z0, STAIR.z1, marble, true);
  /* railings round each stair hole; the end you arrive at stays open */
  const rail = (x0, x1, y, z0, z1) => { box(x0, x1, y + .95, y + 1.05, z0, z1, gold); box(x0, x1, y, y + .95, z0, z1, glass); W.solid((x0 + x1) / 2, y + .55, (z0 + z1) / 2, x1 - x0, 1.1, z1 - z0); };
  FLOORS.forEach((y, i) => {
    const laneA = i % 2 === 1;
    rail(laneA ? -14.08 : -7.08, laneA ? -13.96 : -6.96, y, STAIR.z0, STAIR.z1);
    const closed = laneA ? STAIR.z0 : STAIR.z1, x = laneA ? STAIR.a : STAIR.b;
    rail(x[0], x[1], y, closed - .06, closed + .06);
  });

  /* outside walls: marble columns, floor-to-ceiling glass, a marble band over each floor */
  const side = (axis, at, from, to, y, door) => {
    const q = (a0, a1, y0, y1, th, m, solid) => (axis === 'x' ? box(a0, a1, y0, y1, at - th, at + th, m, solid) : box(at - th, at + th, y0, y1, a0, a1, m, solid));
    q(from, to, y + 3.4, y + FH - .02, .34, marble, true);
    const n = Math.round((to - from) / 6.5), w = (to - from) / n;
    for (let i = 0; i <= n; i++) { const a = from + i * w; if (!door || a < door[0] - .6 || a > door[1] + .6) q(a - .45, a + .45, y, y + 3.4, .36, marble, true); }
    for (let i = 0; i < n; i++) {
      let spans = [[from + i * w + .45, from + (i + 1) * w - .45]];
      if (door) spans = spans.flatMap(([a, b]) => (b <= door[0] || a >= door[1] ? [[a, b]] : [[a, Math.min(b, door[0])], [Math.max(a, door[1]), b]])).filter(([a, b]) => b - a > .05);
      for (const [a, b] of spans) { q(a, b, y + .02, y + 3.4, .05, glass, false); q(a, b, y, y + .12, .1, gold, false); W.solid(axis === 'x' ? (a + b) / 2 : at, y + 1.7, axis === 'x' ? at : (a + b) / 2, axis === 'x' ? b - a : .3, 3.4, axis === 'x' ? .3 : b - a); }
    }
    if (door) for (const a of door) q(a - .25, a + .25, y, y + 3.4, .42, gold, true);
  };
  FLOORS.forEach((y, i) => {
    side('x', H.z0, H.x0, H.x1, y, i === 0 ? [-36, -28] : null); side('x', H.z1, H.x0, H.x1, y, i === 0 ? [-40, -24] : null);
    side('z', H.x0, H.z0, H.z1, y); side('z', H.x1, H.z0, H.z1, y);
    for (const [x, z] of [[-46, 132], [-24, 132], [-10, 140]]) { lamp(x, y + 3.3, z); W.cyl(x, y + 3.85, z, .7, .06, lit('#fff3d6')); }
  });
  /* basement walls */
  box(H.x0 - .25, H.x1 + .25, BASE, -.3, H.z0 - .25, H.z0 + .25, marble, true); box(H.x0 - .25, H.x1 + .25, BASE, -.3, H.z1 - .25, H.z1 + .25, marble, true);
  box(H.x0 - .25, H.x0 + .25, BASE, -.3, H.z0, H.z1, marble, true); box(H.x1 - .25, H.x1 + .25, BASE, -.3, H.z0, H.z1, marble, true);
  /* grand entrance */
  for (const x of [-37.4, -34.4, -29.6, -26.6]) { W.cyl(x, 2.1, 115.6, .34, 4.2, marble); W.solid(x, 2.1, 115.6, .6, 4.2, .6); }
  box(-38.4, -25.6, 4.2, 4.6, 114.8, H.z0, marble, true); box(-38.4, -25.6, 4.6, 4.75, 114.7, H.z0, gold);
  addSign("ALC'S DEAL HOUSE", -32, 5.6, H.z0 - .45, { w: 9, h: 1, color: '#ffd76a', font: 'bold 110px Georgia' }, Math.PI);

  /* ---------- furniture ---------- */
  const couch = (x, y, z, ry, w = 4, m = leather) => {
    const f = new Frame(x, y, z, ry);
    f.box(0, .25, 0, w, .5, 1.1, m, true); f.box(0, .75, -.45, w, .6, .24, m); for (const s of [-1, 1]) f.box(s * (w / 2 - .12), .62, 0, .24, .3, 1.1, m);
    for (let i = 0; i < Math.floor(w / 1.3); i++) { const lx = -w / 2 + .85 + i * 1.3; G.api.seat(f, lx, .05, 0, .55); }
  };
  const table = (x, y, z, w, d, m = marble, h = .5) => { box(x - w / 2, x + w / 2, y + h - .08, y + h, z - d / 2, z + d / 2, m); box(x - .15, x + .15, y, y + h - .08, z - .15, z + .15, gold); W.solid(x, y + h / 2, z, w, h, d); };
  const chandelier = (x, y, z) => { W.cyl(x, y + .5, z, .03, 1, gold); for (const [r, dy] of [[1.1, 0], [.65, -.35]]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; W.cyl(x + Math.cos(a) * r, y + dy, z + Math.sin(a) * r, .07, .24, lit('#fff0c8', 2), .03, 6); } W.cyl(x, y - .5, z, .22, .22, lit('#fff6dd', 2), .04); };
  /* ground floor: the main room */
  flat(-46, -22, 127, 141, .015, mat('#7d8aa0', { map: 'noise', rough: 1 }));
  couch(-34, 0, 139.5, Math.PI, 8); couch(-41.5, 0, 134, Math.PI / 2, 5); couch(-25.5, 0, 134, -Math.PI / 2, 5);
  table(-34, 0, 134.5, 4, 2); chandelier(-33, 3, 134);
  box(-53.4, -52, 0, 3.9, 130, 138, marble, true); box(-52.1, -51.9, .3, 1.6, 132.4, 135.6, black); box(-52.05, -51.95, .35, .8, 132.8, 135.2, lit('#ff7a2a', 2)); box(-52.05, -51.9, 1.9, 3.4, 131.4, 136.6, black); addSign('ALC TV', -51.87, 2.65, 134, { w: 4.6, h: 1.2, color: '#9fe0ff', font: 'bold 160px Arial' }, Math.PI / 2);
  box(-55, -47, 0, 1, 121.6, 123, marble, true); box(-55.1, -46.9, 1, 1.08, 121.5, 123.1, black);
  for (let x = -54; x <= -48; x += 2) { W.cyl(x, .35, 124.2, .06, .7, steel); W.cyl(x, .74, 124.2, .3, .1, charcoal); seat(x, 0, 124.2, 0, .75); }
  table(-21, 0, 123, 8, 2, wood, .82); for (let x = -24; x <= -18; x += 2) for (const [z, r] of [[121.3, Math.PI], [124.7, 0]]) { box(x - .3, x + .3, 0, .5, z - .3, z + .3, charcoal); seat(x, 0, z, r); }
  box(-21.4, -18.6, 0, 1, 139.6, 141.4, black, true); box(-21.4, -18.6, 1, 1.06, 139.6, 141.4, black); box(-21.2, -18.8, .9, .98, 139.3, 139.65, white); seat(-20, 0, 138.6, 0);
  /* first floor: bedrooms */
  const bed = (x, y, z, c) => { box(x - 1.5, x + 1.5, y, y + .5, z - 2, z + 2, white, true); box(x - 1.45, x + 1.45, y + .5, y + .62, z - .9, z + 1.95, mat(c, { rough: .9 })); box(x - 1.7, x + 1.7, y, y + 1.7, z - 2.2, z - 2, wood); for (const s of [-.65, .65]) box(x + s - .5, x + s + .5, y + .5, y + .72, z - 1.8, z - 1.2, white); box(x + 1.7, x + 2.4, y, y + .55, z - 2, z - 1.3, black); box(x + 1.9, x + 2.2, y + .55, y + 1, z - 1.8, z - 1.5, lit('#ffd9a0')); };
  [[-51, '#3b5b8c'], [-38, '#7a2f4a'], [-25, '#2f6b57']].forEach(([x, c]) => bed(x, 4.2, 122, c));
  for (const x of [-44.5, -31.5, -18]) box(x - .15, x + .15, 4.2, 8.1, H.z0 + .4, 127, marble, true);
  couch(-40, 4.2, 141, Math.PI, 6, charcoal); table(-40, 4.2, 137.6, 2.6, 1.4); box(-41.6, -38.4, 4.9, 6.8, 133.6, 133.75, black); addSign('PAUSED', -40, 5.85, 133.77, { w: 2.6, h: .7, color: '#8aff5a' });
  /* second floor: lounge, bar and arcade */
  box(-55, -45, 8.4, 9.5, 141, 142.2, black, true); box(-55.1, -44.9, 9.5, 9.58, 140.9, 142.3, gold); for (let i = 0; i < 16; i++) W.cyl(-54.4 + i * .6, 10.4, 144.6, .09, .5, lit(['#ff4fa3', '#41e0ff', '#ffd23f', '#8aff5a'][i % 4], .8)); box(-55, -45, 10, 10.1, 144.4, 144.9, wood);
  for (let x = -53.5; x <= -46.5; x += 1.75) { W.cyl(x, 8.75, 139.8, .06, .7, steel); W.cyl(x, 9.14, 139.8, .3, .1, mat('#a4262c')); seat(x, 8.4, 139.8, Math.PI, .75); }
  for (let i = 0; i < 6; i++) { const x = -54 + i * 2.3, c = ['#ff2d95', '#22e6ff', '#b86bff'][i % 3]; box(x - .6, x + .6, 8.4, 10.4, 119, 120, black, true); box(x - .45, x + .45, 9.3, 10.1, 120, 120.04, lit(c, 1.2)); box(x - .5, x + .5, 9.05, 9.2, 120, 120.4, charcoal); }
  box(-33, -23, 8.4, 9.3, 130, 135, wood, true); box(-32.6, -23.4, 9.3, 9.34, 130.4, 134.6, mat('#1f7a4a', { rough: 1 })); [['#ffd23f', -29, 132], ['#d0312d', -27, 133], ['#2d4fd0', -26, 131.6], ['#ffffff', -31, 132.5]].forEach(([c, x, z]) => W.cyl(x, 9.42, z, .11, .16, mat(c, { rough: .2 })));
  couch(-28, 8.4, 141.5, Math.PI, 7, mat('#5a2d6b', { rough: .8 }));
  addSign('THE DEAL LOUNGE', -30, 11.3, H.z1 - .45, { w: 8, h: 1, color: '#ff4fa3', font: 'bold 110px Arial' }, Math.PI);
  /* top floor: the master suite */
  W.cyl(-44, 12.9, 132, 3, .6, white, 3, 24); W.solid(-44, 12.9, 132, 5, .6, 5); W.cyl(-44, 13.27, 132, 2.8, .14, mat('#101018', { rough: .9 }), 2.8, 24); box(-47, -46.4, 12.6, 15, 129, 135, gold);
  W.cyl(-22, 12.95, 138, 3, .7, marble, 3, 24); W.solid(-22, 12.95, 138, 4.6, .34, 4.6); W.cyl(-22, 13.32, 138, 2.7, .04, lit('#4fd0ff', .6), 2.7, 24);
  table(-24, 12.6, 122, 3.6, 1.6, black, .85); box(-24.7, -23.3, 13.45, 14.3, 121.7, 121.8, black); addSign('ALC', -24, 15.4, H.z0 + .5, { w: 4, h: 1.4, color: '#ffd76a', font: 'bold 260px Georgia' }); couch(-36, 12.6, 142, Math.PI, 5);
  for (const [x, z] of [[-55, 121], [-55, 143], [-9, 143], [-18, 119.6]]) FLOORS.forEach((y) => { W.cyl(x, y + .35, z, .45, .7, gold, .32); W.cyl(x, y + 1.35, z, .1, 1.4, leaf, .6, 8); });

  /* ---------- the basement club ---------- */
  const tiles = ['#ff2d95', '#22e6ff', '#ffd23f', '#8a5cff', '#3ddc84'].map((c) => lit(c, .55));
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) flat(-44 + i * 2, -42.1 + i * 2, 125 + j * 2, 126.9 + j * 2, BASE + .03, tiles[(i * 3 + j * 2) % 5]);
  box(-52, -49.5, BASE, BASE + 1.2, 129, 137, black, true); box(-51.6, -49.9, BASE + 1.2, BASE + 1.3, 130.5, 135.5, steel); for (const z of [132, 134]) W.cyl(-50.7, BASE + 1.33, z, .6, .05, charcoal);
  for (const z of [125, 141]) { box(-52, -50.4, BASE, BASE + 2.6, z - 1, z + 1, black, true); for (const y of [.6, 1.7]) W.box(-50.35, BASE + y, z, .06, .8, 1.2, charcoal); }
  addSign("ALC'S BASEMENT", H.x0 + .35, BASE + 3.2, 133, { w: 9, h: 1.1, color: '#22e6ff', font: 'bold 110px Arial' }, Math.PI / 2);
  for (const [z, c] of [[H.z0 + .3, '#ff2d95'], [H.z1 - .3, '#22e6ff']]) for (const y of [.4, 3.6]) box(H.x0 + .3, H.x1 - .3, BASE + y, BASE + y + .07, z - .02, z + .02, lit(c, 2));
  couch(-33, BASE, 144, Math.PI, 8, charcoal); couch(-24, BASE, 135, -Math.PI / 2, 6, charcoal); table(-29, BASE, 140, 2.4, 1.4, black);
  box(-20, -16.4, BASE, BASE + .9, 137, 143, wood, true); box(-19.7, -16.7, BASE + .9, BASE + .94, 137.3, 142.7, mat('#a4262c', { rough: 1 }));
  for (const [x, z, c] of [[-46, 128, '#ff2d95'], [-36, 140, '#22e6ff'], [-28, 126, '#b86bff'], [-12, 140, '#ffd23f'], [-12, 121, '#3ddc84']]) lamp(x, BASE + 3.4, z, c, 10, 13);
  /* a vault of "product" behind a round steel door */
  W.box(-6.5, BASE + 1.8, 142, .2, 3.2, 3.2, steel); for (let i = 0; i < 6; i++) box(-9.4, -8.2, BASE, BASE + .4 + (i % 3) * .3, 119.4 + i * .8, 120 + i * .8, mat('#4f9d5b', { rough: .8 }));

  /* ---------- back garden ---------- */
  flat(-52, -18, H.z1, 167, .03, marbleFloor);
  /* infinity pool: low rim, water you can wade into, and a sheet spilling off the far edge */
  const water = new THREE.MeshStandardMaterial({ color: '#35c6e8', emissive: '#0b6f8a', emissiveIntensity: .45, roughness: .04, metalness: .3, transparent: true, opacity: .72, depthWrite: false });
  flat(-46, -21.6, 150, 164, .045, mat('#1b86b8', { map: 'tile', rough: .2 }));
  box(-46.4, -46, 0, .34, 150, 164, marble, true); box(-46.4, -21.6, 0, .34, 149.6, 150, marble, true); box(-46.4, -21.6, 0, .2, 164, 164.25, black, true); box(-22, -21.6, 0, .34, 150, 152.6, marble, true); box(-22, -21.6, 0, .34, 155.4, 164, marble, true);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(24, 14, 24, 14).rotateX(-Math.PI / 2), water); pool.position.set(-34, .27, 157); scene.add(pool);
  box(-46, -22, 0, .26, 164.25, 164.32, water);
  /* hot tub, joined to the pool */
  box(-17.4, -17, 0, .36, 151.6, 156.4, marble, true); box(-22, -17, 0, .36, 151.2, 151.6, marble, true); box(-22, -17, 0, .36, 156.4, 156.8, marble, true);
  const tub = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.8).rotateX(-Math.PI / 2), water); tub.position.set(-19.7, .3, 154); scene.add(tub);
  const bub = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 80 }, () => [rr(-2.1, 2.1), rr(0, .25), rr(-2.2, 2.2)]).flat(), 3)), new THREE.PointsMaterial({ color: '#ffffff', size: .12, transparent: true, opacity: .8 }));
  bub.position.set(-19.7, .3, 154); scene.add(bub); lamp(-19.7, 1.6, 154, '#7fe9ff', 6, 9);
  G.api.seat(F(0), -18.4, 153, -Math.PI / 2, .25); G.api.seat(F(0), -18.4, 155, -Math.PI / 2, .25);
  G.hooks.push((dt, t) => {
    if (!G.player || Math.abs(G.player.pos.x + 30) > 90 || Math.abs(G.player.pos.z - 155) > 90) return;
    const a = pool.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.sin(a.getX(i) * .9 + t * 2) * .018 + Math.cos(a.getZ(i) * 1.2 + t * 1.6) * .018); a.needsUpdate = true;
    const b = bub.geometry.attributes.position; for (let i = 0; i < b.count; i++) b.setY(i, (b.getY(i) + dt * .5) % .25); b.needsUpdate = true;
  });
  for (let x = -43; x <= -25; x += 3.6) { box(x - .45, x + .45, 0, .4, 166, 167.9, white, true); box(x - .45, x + .45, .4, .95, 167.6, 167.9, white); seat(x, 0, 167, Math.PI, .45); }
  for (const x of [-48, -20]) { W.cyl(x, 1.3, 166.5, .05, 2.6, steel); W.cyl(x, 2.7, 166.5, 1.5, .5, mat('#e8504a', { rough: .7 }), .05, 12); }
  /* pool house */
  const ph = { x0: -63, x1: -51, z0: 149, z1: 165 };
  flat(ph.x0, ph.x1, ph.z0, ph.z1, .05, wood); box(ph.x0, ph.x0 + .4, 0, 3.4, ph.z0, ph.z1, marble, true); box(ph.x0, ph.x1, 0, 3.4, ph.z0, ph.z0 + .4, marble, true); box(ph.x0, ph.x1, 0, 3.4, ph.z1 - .4, ph.z1, marble, true);
  box(ph.x0 - .5, ph.x1 + .8, 3.4, 3.75, ph.z0 - .5, ph.z1 + .5, marble, true); box(ph.x0 - .55, ph.x1 + .85, 3.75, 3.85, ph.z0 - .55, ph.z1 + .55, gold);
  for (const z of [ph.z0 + .2, 157, ph.z1 - .2]) { W.cyl(ph.x1 - .2, 1.7, z, .2, 3.4, marble); W.solid(ph.x1 - .2, 1.7, z, .4, 3.4, .4); }
  box(-61, -59.6, 0, 1.05, 152, 158, black, true); box(-61.1, -59.5, 1.05, 1.12, 151.9, 158.1, gold); for (let z = 152.8; z <= 157.4; z += 1.5) { W.cyl(-58.8, .74, z, .28, .1, charcoal); W.cyl(-58.8, .35, z, .05, .7, steel); seat(-58.8, 0, z, Math.PI / 2, .75); }
  couch(-57, 0, 163.8, Math.PI, 6); table(-57, 0, 161.4, 2.2, 1.1);
  lamp(-57, 3, 157, '#ffe2b0', 8, 12); addSign('POOL HOUSE', ph.x1 + .85, 3.6, 157, { w: 5, h: .7, color: '#22303c', font: 'bold 130px Georgia', glow: false }, Math.PI / 2);

  /* grass field with goals */
  flat(-110, -68, 146, 176, .03, pitch);
  const mark = (x0, x1, z0, z1, y = .045) => flat(x0, x1, z0, z1, y, line);
  mark(-108, -70, 148, 148.15); mark(-108, -70, 173.85, 174); mark(-108, -107.85, 148, 174); mark(-70.15, -70, 148, 174); mark(-89.1, -88.9, 148, 174);
  for (const [x, s] of [[-107, -1], [-71, 1]]) { for (const z of [157, 165]) box(x - .08, x + .08, 0, 2.4, z - .08, z + .08, white, true); box(x - .08, x + .08, 2.3, 2.45, 157, 165, white); box(x + s * .9, x + s * .94, 0, 2.2, 157, 165, mat('#ffffff', { opacity: .2 })); }

  /* basketball court */
  flat(-13, 13, 148.5, 165, .03, mat('#c96a2b', { map: 'noise', rough: .8 }));
  mark(-12.5, 12.5, 149, 149.12); mark(-12.5, 12.5, 164.4, 164.52); mark(-12.5, -12.38, 149, 164.5); mark(12.38, 12.5, 149, 164.5); mark(-.07, .07, 149, 164.5);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 10), mat('#e8701a', { rough: .7 })), felt = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), lit('#d8ff3a', .6));
  ball.visible = felt.visible = false; scene.add(ball, felt);
  let shot = null;
  const throwIt = (mesh, to, up, T, done) => { if (shot) return; const p = G.player.pos; shot = { mesh, from: V(p.x, p.y + 1.7, p.z), to, up, T, t: 0, done }; mesh.visible = true; };
  let made = 0;
  for (const s of [-1, 1]) {
    const hx = s * 12;
    box(hx + s * .55, hx + s * .75, 0, 3.4, 156.6, 156.9, black, true); box(hx + s * .2, hx + s * .28, 2.8, 4, 155.8, 157.7, white); box(hx + s * .28, hx + s * .6, 3.2, 3.35, 156.65, 156.85, black);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.28, .025, 8, 20).rotateX(Math.PI / 2), mat('#ff5a1f', { metal: .6 })); rim.position.set(hx - s * .1, 3.05, 156.75); scene.add(rim);
    W.use(hx - s * 4, 1.2, 156.75, 'Shoot a three', () => { const hit = Math.random() < .55; throwIt(ball, V(rim.position.x + (hit ? 0 : rr(-.7, .7)), 3.05, 156.75 + (hit ? 0 : rr(-.7, .7))), 2.4, 1.1, () => { if (hit) { made++; G.ui.toast(`🏀 Swish! ${made} in a row.`); } else { made = 0; G.ui.toast('🏀 Brick.'); } }); }, 3.5);
  }
  /* tennis court */
  flat(15, 42, 147.5, 166, .03, mat('#2f7a52', { map: 'noise', rough: .9 })); flat(17, 40, 150, 163, .038, mat('#2a5f9e', { map: 'noise', rough: .9 }));
  mark(17, 40, 150, 150.1); mark(17, 40, 162.9, 163); mark(17, 17.1, 150, 163); mark(39.9, 40, 150, 163); mark(22.5, 22.6, 151.6, 161.4); mark(34.4, 34.5, 151.6, 161.4); mark(22.5, 34.5, 156.45, 156.55); mark(17, 40, 151.6, 151.68); mark(17, 40, 161.32, 161.4);
  box(28.45, 28.55, 0, .95, 149.6, 163.4, mat('#e8e8e8', { opacity: .45 }), true); box(28.4, 28.6, .95, 1.02, 149.6, 163.4, white); for (const z of [149.6, 163.4]) box(28.4, 28.6, 0, 1.1, z - .1, z + .1, black);
  let rally = 0;
  for (const s of [-1, 1]) W.use(28.5 + s * 9, 1.2, 156.5, 'Serve', () => { const hit = Math.random() < .7; throwIt(felt, V(28.5 - s * rr(3, 10), hit ? .1 : .7, hit ? rr(152, 161) : rr(147, 166)), 1.6, .8, () => { if (hit) { rally++; G.ui.toast(`🎾 In! Rally ${rally}.`); } else { rally = 0; G.ui.toast('🎾 Fault.'); } }); }, 3.5);
  for (const x of [-4, 4, 24, 33]) { box(x - 1.2, x + 1.2, 0, .48, 167.4, 168, wood, true); seat(x, 0, 167.7, Math.PI, .5); }
  G.hooks.push((dt) => {
    if (!shot) return;
    shot.t += dt; const k = Math.min(1, shot.t / shot.T);
    shot.mesh.position.lerpVectors(shot.from, shot.to, k); shot.mesh.position.y += Math.sin(k * Math.PI) * shot.up;
    if (k >= 1) { const s = shot; shot = null; s.done(); setTimeout(() => { if (!shot || shot.mesh !== s.mesh) s.mesh.visible = false; }, 900); }
  });
  for (const x of [-108, -66, -15, 14, 41]) for (const z of [96, 172]) { W.cyl(x, 3, z, .09, 6, black); W.cyl(x, 6.1, z, .45, .2, lit('#fff0d0', 1.4)); }

  /* ---------- what is lying around ---------- */
  const drop = (id, x, y, z) => G.pickups.push({ id, x, y: y + .02, z, wild: true });
  /* bags of weed all over the house and garden */
  [[-33.2, .5, 134.3], [-49, 1.08, 122.2], [-19, .82, 123], [-55, 0, 141], [-51, 4.75, 122], [-25, 4.75, 123], [-40, 4.7, 137.6], [-12, 4.2, 142], [-50, 9.58, 141.6], [-28, 9.34, 133.5], [-16, 8.4, 121], [-44, 13.34, 132.5], [-24, 13.45, 122.4], [-29, BASE + .5, 140], [-50.8, BASE + 1.3, 137], [-9, BASE, 143], [-57, .5, 161.4], [-24, .05, 167]]
    .forEach(([x, y, z]) => drop('alcstash', x, y, z));
  /* Alc's Shrooms: tucked out of sight in the main room */
  drop('alcshroom', -34, 0, 141.0); drop('alcshroom', -54.6, 0, 134); drop('alcshroom', -51, 0, 120.4); drop('alcshroom', -20, 0, 142.6);

  G.places.push({ name: "Alc's Deal House", x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1, secret: false });
  G.places.push({ name: "Alc's Grounds", x0: P.x0, x1: P.x1, z0: P.z0, z1: P.z1, secret: true });
}
