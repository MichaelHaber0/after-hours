/* The east side of town: Ocean Parkway, Avenue U, a block of houses, and Rabbi Mansour Shul on the
   corner. The shul is a place of peace: no weapons, no fighting, nothing but the drinks upstairs. */
import * as THREE from 'three';
import { G, V, mat, Frame, textPlane } from './util.js';
import { person } from './folks.js';
import { std, put, box as boxGeo, ball, tube, label } from './pals.js';

export const SHUL = { x0: 110, x1: 130, z0: 44, z1: 66 };
/* the plaza and steps count too */
export const SHUL_PEACE = { x0: 104.5, x1: 135, z0: 43, z1: 67.5 };
/* [x, z, which way the front door faces: 0 = +z, PI = -z, -PI/2 = -x] */
const HOUSES = [
  [112, 24, 0], [124, 24, 0], [137, 24, 0],
  [112, 77, Math.PI], [124, 77, Math.PI], [137, 77, Math.PI],
  [142, 50, -Math.PI / 2], [142, 62, -Math.PI / 2],
  [55, 96, Math.PI / 2], [55, 110, Math.PI / 2], [55, 124, Math.PI / 2], [55, 138, Math.PI / 2],
];
/* keep trees and grass off the lots, and keep them level */
export const inSuburb = (x, z) => (x > 96 && x < 150 && z > 13 && z < 86) || (x > 46 && x < 66 && z > 88 && z < 146);
export const suburbFlat = (x, z) => Math.min(1, Math.hypot(Math.max(46 - x, 0, x - 66), Math.max(88 - z, 0, z - 146)) / 12);

const UP = 4.2, TOP = 11;

export function buildSuburb(scene) {
  const W = new Frame(0, 0, 0);
  const box = (x0, x1, y0, y1, z0, z1, m, solid = false) => W.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, m, solid);
  const flat = (x0, x1, z0, z1, y, m) => box(x0, x1, y - .02, y, z0, z1, m);
  const road = mat('#63656c', { map: 'asphalt', rough: .9 }), walk = mat('#b9b7b0', { map: 'concrete', rough: .9 }), paint = mat('#f2d24a', { rough: .8 });
  const lit = (c, ei = 1.4) => mat(c, { emissive: c, ei });
  const sign = (text, x, y, z, ry, o) => { const s = textPlane(text, o); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); return s; };

  /* ---------- the two streets ---------- */
  flat(96.8, 103.8, 13, 90, .022, road); flat(103.8, 148, 32.6, 40, .024, road);
  flat(103.8, 105.8, 13, 32.6, .03, walk); flat(103.8, 110, 40, 90, .03, walk); flat(110, 148, 40, 42.4, .032, walk); flat(105.8, 148, 30.6, 32.6, .032, walk);
  for (let z = 16; z < 88; z += 4) if (z < 31 || z > 40) flat(100.2, 100.4, z, z + 2, .03, paint);
  for (let x = 107; x < 146; x += 4) flat(x, x + 2, 36.2, 36.4, .03, paint);
  const post = mat('#3a3f46', { metal: .7, rough: .4 });
  W.cyl(105, 1.7, 41.4, .07, 3.4, post); W.solid(105, 1.7, 41.4, .2, 3.4, .2);
  for (const [text, y, ry] of [['OCEAN PKWY', 3.35, -Math.PI / 2], ['AVENUE U', 3.0, 0]]) for (const back of [0, Math.PI]) sign(text, 105, y, 41.4, ry + back, { w: 1.7, h: .3, color: '#ffffff', bg: '#14633a', font: 'bold 190px Arial', glow: false });
  for (const z of [20, 46, 70]) { W.cyl(106.4, 2, z, .08, 4, post); W.cyl(106.4, 4.1, z, .22, .3, lit('#ffe7b0')); W.solid(106.4, 2, z, .2, 4, .2); }

  /* ---------- houses ---------- */
  const trim = mat('#f3efe6', { rough: .6 }), door = mat('#5a3420', { map: 'wood', rough: .6 }), pane = mat('#9fd2ff', { emissive: '#3a5a7a', ei: .5, rough: .1, metal: .5 });
  const WALLS = ['#c9685a', '#7d9bb5', '#d9c58f', '#8fae86', '#b78fbf', '#e3e0d6', '#c98a4a', '#6f8f95'];
  const roofs = ['#5a2f2a', '#2f3640', '#4a3a2a'].map((c) => mat(c, { map: 'noise', rough: .9 }));
  HOUSES.forEach(([x, z, ry], i) => {
    const F = new Frame(x, 0, z, ry), wall = mat(WALLS[i % WALLS.length], { map: 'brick', rough: .9 });
    F.box(0, 1.8, 0, 7, 3.6, 6, wall, true);
    for (const s of [-1, 1]) slab(F, 0, 4.35, s * 1.6, 7.6, .2, 3.8, roofs[i % roofs.length], s * .44);
    F.box(0, 4.0, 0, 7, .8, 2.6, wall);
    F.box(0, 1.15, 3.02, 1.15, 2.3, .08, door); F.box(0, 2.38, 3.05, 1.45, .14, .14, trim); F.box(.35, 1.1, 3.08, .1, .1, .06, lit('#ffd76a', .8));
    for (const s of [-2.3, 2.3]) { F.box(s, 1.7, 3.02, 1.5, 1.3, .08, trim); F.box(s, 1.7, 3.07, 1.3, 1.1, .04, pane); F.box(s, 1.7, 3.1, .08, 1.1, .02, trim); F.box(s, 1.7, 3.1, 1.3, .08, .02, trim); }
    F.box(0, .08, 3.5, 2.4, .16, 1, walk); F.box(0, 2.7, 3.45, 2.2, .1, .9, roofs[i % roofs.length]);
    F.box(2.4, 4.9, -1.4, .6, 1.2, .6, wall);
    F.use(0, 1.2, 3.4, 'Ring the doorbell', () => { G.audio?.play('click'); G.ui.toast(['"Who is it? Who?"', '"We already gave."', '"Shabbat shalom!" (It is not Shabbat.)', 'Somebody yells "IT IS OPEN" and it is not.', '"Come back with seltzer."', 'You hear a whole family deciding who has to get up.'][Math.floor(Math.random() * 6)]); }, 2.2);
  });
  /* a tilted slab, for the pitched roofs */
  function slab(F, x, y, z, w, h, d, m, rx) {
    const at = F.p(x, y, z), f = new Frame(at.x, at.y, at.z, F.rot);
    f.m.multiply(new THREE.Matrix4().makeRotationX(rx)); f.box(0, 0, 0, w, h, d, m);
  }

  /* ---------- the shul ---------- */
  const stone = mat('#e6dabd', { map: 'concrete', rough: .85 }), stone2 = mat('#d2c29e', { map: 'concrete', rough: .9 }), bronze = mat('#8a6a38', { metal: .85, rough: .35 });
  const glass = mat('#ffd98a', { emissive: '#ffb94a', ei: .45, opacity: .55, rough: .1, metal: .4 }), floor = mat('#cdb89a', { map: 'marble', rough: .25, metal: .1 });
  const wood = mat('#8a5a32', { map: 'wood', rough: .5 }), blue = mat('#1f2f6e', { rough: .95 }), velvet = mat('#7a1024', { rough: .9 }), gold = mat('#d9b45a', { metal: .9, rough: .25 }), cloth = mat('#f8f6ee', { rough: .8 });
  const S = SHUL, midz = (S.z0 + S.z1) / 2;
  flat(104, 110, S.z0, S.z1, .045, stone2);
  for (const z of [46.5, 63.5]) { box(105.2, 107.2, 0, .55, z - .9, z + .9, stone, true); W.cyl(106.2, 1.2, z, .75, 1.3, mat('#3f6b2c', { rough: 1 }), .3, 8); }
  flat(S.x0, S.x1, S.z0, S.z1, .05, floor); flat(113, 127, 47.5, 61, .062, blue);

  /* a wall with arched leaded windows on both floors; `gap` is the doorway */
  const wallRun = (axis, at, from, to, gap) => {
    const q = (a0, a1, y0, y1, th, m, solid) => (axis === 'x' ? box(a0, a1, y0, y1, at - th, at + th, m, solid) : box(at - th, at + th, y0, y1, a0, a1, m, solid));
    const n = Math.round((to - from) / 4.4), bay = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const a = from + i * bay, b = a + bay, m = (a + b) / 2;
      for (const base of [0, UP]) {
        const door = base === 0 && gap && m > gap[0] - 1.5 && m < gap[1] + 1.5;
        if (door) {
          if (a < gap[0]) q(a, gap[0], 0, UP, .22, stone, true);
          if (b > gap[1]) q(gap[1], b, 0, UP, .22, stone, true);
          q(Math.max(a, gap[0]), Math.min(b, gap[1]), 3.2, UP, .22, stone, true);
          continue;
        }
        const hole = 1.5;
        q(a, m - hole / 2, base, base + UP, .22, stone, true); q(m + hole / 2, b, base, base + UP, .22, stone, true);
        q(m - hole / 2, m + hole / 2, base, base + 1.1, .22, stone, true); q(m - hole / 2, m + hole / 2, base + 3.4, base + UP, .22, stone, true);
        q(m - hole / 2, m + hole / 2, base + 1.1, base + 3.4, .05, glass, false); W.solid(axis === 'x' ? m : at, base + 2.25, axis === 'x' ? at : m, axis === 'x' ? hole : .3, 2.3, axis === 'x' ? .3 : hole);
        for (const k of [-.375, 0, .375]) q(m + k - .025, m + k + .025, base + 1.1, base + 3.4, .09, bronze, false);
        for (const y of [1.85, 2.65]) q(m - hole / 2, m + hole / 2, base + y - .025, base + y + .025, .09, bronze, false);
        q(m - hole / 2 - .14, m + hole / 2 + .14, base + 3.4, base + 3.56, .28, bronze, false);
      }
    }
  };
  wallRun('x', S.z0, S.x0, S.x1); wallRun('x', S.z1, S.x0, S.x1); wallRun('z', S.x1, S.z0, S.z1); wallRun('z', S.x0, S.z0, S.z1, [53, 57]);
  /* the third storey: a stone crown with small bronze windows */
  for (const [x0, x1, z0, z1] of [[S.x0, S.x1, S.z0, S.z0 + .4], [S.x0, S.x1, S.z1 - .4, S.z1], [S.x0, S.x0 + .4, S.z0, S.z1], [S.x1 - .4, S.x1, S.z0, S.z1]]) box(x0, x1, UP * 2, TOP, z0, z1, stone, true);
  for (let z = S.z0 + 2; z < S.z1 - 1; z += 2.6) { box(S.x0 - .06, S.x0, 9, 10.2, z, z + 1, glass); box(S.x0 - .1, S.x0 - .04, 10.2, 10.35, z - .1, z + 1.1, bronze); }
  for (const y of [UP, UP * 2, TOP]) { box(S.x0 - .5, S.x0, y - .12, y + .12, S.z0 - .3, S.z1 + .3, bronze); for (const z of [S.z0 - .3, S.z1 + .1]) box(S.x0, S.x1 + .2, y - .12, y + .12, z, z + .2, bronze); }
  box(S.x0 - .4, S.x1 + .4, TOP, TOP + .5, S.z0 - .4, S.z1 + .4, stone2);
  /* rusticated limestone round the door */
  for (const [z0, z1] of [[50.4, 53], [57, 59.6]]) for (let y = 0; y < 4.9; y += .7) box(S.x0 - .75, S.x0 - .2, y + .06, y + .68, z0, z1, stone2, true);
  box(S.x0 - .95, S.x0 - .2, 4.9, 6.1, 50, 60, stone, false); box(S.x0 - 1.05, S.x0 - .2, 6.1, 6.35, 49.8, 60.2, bronze);
  sign('RABBI MANSOUR SHUL', S.x0 - .98, 5.5, midz, -Math.PI / 2, { w: 9.4, h: .95, color: '#5a4018', font: 'bold 92px Georgia', glow: false });
  for (const z of [52.6, 57.4]) box(S.x0 - 1.5, S.x0 - .3, 0, 3.2, z - .07, z + .07, bronze, true);   // the doors, standing open
  box(S.x0 - .7, S.x0 - .2, 3.25, 3.5, 52.6, 57.4, bronze);
  for (const z of [51.6, 58.4]) { W.cyl(S.x0 - .95, 2.7, z, .16, .5, lit('#ffe2a0', 2)); W.light(S.x0 - 1.6, 3, z, '#ffd9a0', 8, 10); }
  /* the round back of the sanctuary */
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, TOP, 28, 1, false, 0, Math.PI), stone); drum.scale.x = .55; drum.position.set(S.x1 + .22, TOP / 2, midz); drum.castShadow = true; scene.add(drum);
  for (const y of [UP, UP * 2, TOP]) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(7.75, 7.75, .24, 28, 1, true, 0, Math.PI), bronze); ring.scale.x = .56; ring.position.set(S.x1 + .22, y, midz); scene.add(ring); }
  W.solid(S.x1 + 2.2, TOP / 2, midz, 4, TOP, 13); W.solid(S.x1 + .9, TOP / 2, midz, 1.4, TOP, 15);

  /* upstairs floor, with the stair well left open along the south wall */
  const holeX0 = 113.2, holeX1 = 121, holeZ = 63.3;
  box(S.x0, S.x1, UP - .25, UP, S.z0, holeZ, floor, true); box(S.x0, holeX0, UP - .25, UP, holeZ, S.z1, floor, true); box(holeX1, S.x1, UP - .25, UP, holeZ, S.z1, floor, true);
  const steps = 12;
  for (let i = 0; i < steps; i++) { const x0 = 114 + i * ((holeX1 - 114) / steps), top = (i + 1) * (UP / steps); box(x0, x0 + (holeX1 - 114) / steps + .01, Math.max(0, top - .5), top, holeZ + .1, S.z1 - .25, i % 2 ? wood : stone2, true); }
  box(holeX0, holeX1 - 1, UP, UP + 1, holeZ - .08, holeZ, bronze, true); box(holeX0 - .08, holeX0, UP, UP + 1, holeZ, S.z1 - .2, bronze, true);
  sign('UPSTAIRS: L\'CHAIM \u2191', 114.6, 2.5, S.z1 - .26, Math.PI, { w: 2.8, h: .4, color: '#ffd76a', bg: '#1a1424', font: 'bold 130px Georgia' });
  box(S.x0, S.x1, UP * 2 - .2, UP * 2, S.z0, S.z1, stone);

  /* ---------- sanctuary: the ark, the reading platform, benches ---------- */
  box(128.9, 129.75, 0, 3.6, 52.2, 57.8, wood, true); box(128.8, 128.9, .35, 3, 53, 57, velvet); box(128.76, 128.82, 2.7, 2.95, 53, 57, gold); box(128.75, 129.6, 3.6, 3.85, 52, 58, gold);
  for (const z of [52.6, 57.4]) { W.cyl(128.6, 1.9, z, .12, 3.4, gold); }
  W.cyl(128.5, 3.35, midz, .09, .24, lit('#ff9a3a', 2.4));   // the lamp that is always lit
  W.cyl(120, .16, midz, 1.3, .24, wood, 1.3, 20); W.cyl(120, .75, midz, .14, 1, bronze); box(119.6, 120.4, 1.2, 1.32, midz - .6, midz + .6, velvet); W.solid(120, .6, midz, .9, 1.2, 1.3);
  for (const [z, ry] of [[S.z0 + 1.1, 0], [61.9, Math.PI]]) for (const x of [116, 120.5, 125]) { const F = new Frame(x, 0, z, ry); F.box(0, .25, 0, 3, .5, .8, wood, true); F.box(0, .75, -.35, 3, .6, .12, wood); for (const s of [-1, 1]) G.api.seat(F, s * .8, .05, 0, .55); }
  for (const x of [115, 124.5]) { W.cyl(x, 3.6, midz, .03, .7, gold); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; W.cyl(x + Math.cos(a) * .8, 3.25, midz + Math.sin(a) * .8, .06, .2, lit('#fff0c8', 2), .03, 6); } W.light(x, 3.1, midz, '#fff0d0', 12, 14); }

  /* ---------- upstairs: the kiddush, all of it free ---------- */
  box(123.2, 125, UP, UP + 1, 48, 61, cloth, true); box(123, 125.2, UP + 1, UP + 1.04, 47.8, 61.2, cloth);
  const glassM = mat('#e8f6ff', { opacity: .55, rough: .05, metal: .6 }), bottles = ['#c9e6d0', '#9c4f12', '#dceeff', '#3a0713', '#d8a24a'].map((c) => mat(c, { rough: .15, metal: .4 }));
  for (let i = 0; i < 26; i++) { const z = 48.4 + i * .48, m = bottles[i % bottles.length]; W.cyl(124.6, UP + 1.22, z, .09, .34, m); W.cyl(124.6, UP + 1.48, z, .03, .18, m); W.cyl(123.7, UP + 1.1, z + .1, .035, .09, glassM, .028, 8); W.cyl(123.45, UP + 1.1, z - .1, .035, .09, glassM, .028, 8); }
  sign('KIDDUSH\nEVERYTHING IS FREE', 129.7, UP + 2.6, midz, -Math.PI / 2, { w: 6, h: 1.6, color: '#ffd76a', font: 'bold 130px Georgia' });
  for (const x of [115, 123]) W.light(x, UP + 3.4, midz, '#ffe9c0', 12, 14);
  const drink = (id, line) => { G.api.freeDrink(id); G.ui.toast(line); };
  for (const z of [50.5, 54.5, 58.5]) W.use(122.9, UP + 1.15, z, 'Take a shot (free)', () => drink('shot', ['L\'CHAIM!', 'To life. Down the hatch.', 'Somebody\'s uncle cheers for you.', 'Smooth. Very not smooth.'][Math.floor(Math.random() * 4)]), 2.2);
  W.use(122.9, UP + 1.15, 56.5, 'Take a free bottle of arak', () => { if (G.s.inv.kiddush) return G.ui.toast('"Finish the one you have first."'); G.api.give('kiddush'); G.ui.toast('A free bottle of Kiddush Arak. L\'chaim!'); G.audio?.play('pickup'); }, 2);
  for (let i = 0; i < 3; i++) { const F = new Frame(116, UP, 49 + i * 5.2, 0); F.box(0, .7, 0, 1.3, .08, 1.3, cloth, true); F.box(0, .35, 0, .14, .7, .14, bronze); for (const s of [-1, 1]) G.api.seat(F, s * 1.1, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2, .55); }

  /* ---------- the congregation: dancing at all times ---------- */
  const SKIN = ['#eec3a0', '#d9a57c', '#c68b63', '#b97f58', '#e8b894'], BEARD = ['#1a1210', '#2e1f14', '#5a4a3a', '#cfcac2'];
  const man = (i) => {
    const jacket = i % 3 === 0 ? '#17181d' : '#f6f6f2', q = person({ skin: SKIN[i % SKIN.length], shirt: jacket, pants: '#15161b', hair: i % 4 === 3 ? '#8a8580' : '#1a1210' });
    const black = std('#101014'), beard = std(BEARD[(i * 3) % BEARD.length]);
    if (i % 3 === 0) { put(q.body, tube(.23, .025), black, 0, 1.89, 0); put(q.body, tube(.14, .16), black, 0, 1.97, 0); put(q.body, boxGeo(.14, .5, .02), std('#f6f6f2'), 0, 1.24, .128); }
    else { const k = put(q.body, ball(.1), std(i % 2 ? '#101014' : '#22336e'), 0, 1.875, -.045); k.scale.set(1, .45, 1); }
    if (i % 2 === 0) put(q.body, ball(.085), beard, 0, 1.635, .085).scale.set(1.15, 1.1, .7);
    scene.add(q.g); return q;
  };
  const ring = Array.from({ length: 10 }, (_, i) => man(i));
  const upstairs = [man(11), man(12), man(15)];
  upstairs.forEach((q, i) => { q.g.position.set(119 + i * 1.3, UP, 52 + i * 2.6); });
  const WORDS = ['L\'CHAIM!', 'Ay yai yai!', 'Come dance!', 'Faster! Faster!', 'Shoyn!', 'What a night!'];
  let talk = 3, spin = 0;
  const tag = label('Rabbi Mansour Shul', '#ffd76a', 7.2, 6); tag.position.set(108, 7.2, midz); scene.add(tag);
  W.use(116.5, 1.2, midz, 'Join the dancing', () => { G.api.dance(); }, 3.2);
  G.hooks.push((dt, t) => {
    const p = G.player?.pos; if (!p) return;
    const near = Math.hypot(p.x - 120, p.z - midz) < 70;
    for (const q of [...ring, ...upstairs]) q.g.visible = near;
    tag.visible = Math.hypot(p.x - 120, p.z - midz) > 14;
    if (!near) return;
    spin += dt * .55 * (Math.sin(t * .09) > -.5 ? 1 : -1);
    ring.forEach((q, i) => {
      const a = spin + i / ring.length * Math.PI * 2, r = 3.7 + Math.sin(t * 1.3) * .35, beat = t * 8.5 + i * .25;
      q.g.position.set(120 + Math.cos(a) * r, .05 + Math.abs(Math.sin(beat / 2)) * .16, midz + Math.sin(a) * r);
      q.g.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));   // facing the middle
      q.arms[0].rotation.set(0, 0, -1.45 - Math.sin(beat) * .12); q.arms[1].rotation.set(0, 0, 1.45 + Math.sin(beat) * .12);
      q.legs[0].rotation.x = Math.max(0, Math.sin(beat / 2)) * -.8; q.legs[1].rotation.x = Math.max(0, -Math.sin(beat / 2)) * -.8;
    });
    upstairs.forEach((q, i) => {
      const beat = t * 8.5 + i * 2;
      q.g.position.y = UP + Math.abs(Math.sin(beat / 2)) * .13; q.g.rotation.y = t * (i % 2 ? .9 : -.7) + i;
      q.arms[0].rotation.set(0, 0, -2.3 - Math.sin(beat / 2) * .4); q.arms[1].rotation.set(0, 0, 2.3 + Math.sin(beat / 2 + 1) * .4);
      q.legs[0].rotation.x = Math.sin(beat / 2) * .3; q.legs[1].rotation.x = -q.legs[0].rotation.x;
    });
    const all = p.y > 2.5 ? upstairs : ring;
    if ((talk -= dt) <= 0 && Math.hypot(p.x - 120, p.z - midz) < 12) { talk = 2 + Math.random() * 3; G.api.bubble({ g: all[Math.floor(Math.random() * all.length)].g }, WORDS[Math.floor(Math.random() * WORDS.length)]); }
  });
  G.places.push({ name: 'Rabbi Mansour Shul', x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1 });
  G.shul = S;
}
