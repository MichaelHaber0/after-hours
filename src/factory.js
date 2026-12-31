/* The Yart Factory, the shrine of AC on its roof, the trip the little ACs take you on,
   and what the AC Yart does to you afterwards. */
import * as THREE from 'three';
import { G, V, mat, Frame, textPlane, bake, clamp } from './util.js';
import { height } from './world.js';
import { createRoad } from './acroad.js';

export const FACTORY = { x: 78, z: 118, roof: 5 };
const BEACH = [140, 40];
const R = FACTORY.roof;

const GOLD = () => mat('#e8b423', { metal: .75, rough: .28, emissive: '#5a3c00', ei: .5 });
const ball = (F, x, y, z, r, m, sx = 1, sy = 1, sz = 1) => bake(new THREE.SphereGeometry(r, 18, 14), m, F.mtx(x, y, z).multiply(new THREE.Matrix4().makeScale(sx, sy, sz)));

export function buildFactory(scene) {
  const F = new Frame(FACTORY.x, 0, FACTORY.z, 0);
  const wall = mat('#a4553f', { map: 'brick', rough: .9 }), floor = mat('#8c8b87', { map: 'concrete' }), dark = mat('#2a2c33', { rough: .6 }), steel = mat('#b8bcc4', { metal: .8, rough: .3 }), gold = GOLD();
  G.places.push({ name: 'Yart Factory', x0: FACTORY.x - 10, x1: FACTORY.x + 10, z0: FACTORY.z - 9, z1: FACTORY.z + 9 });
  F.box(0, -.17, 0, 19.6, .46, 17.6, floor); /* sunk, so no gap shows where the ground dips */
  /* walls, with a doorway in the front */
  for (const [x, z, w, d] of [[-5.75, -9, 8.5, .4], [5.75, -9, 8.5, .4], [0, 9, 20, .4], [-10, 0, .4, 18], [10, 0, .4, 18]]) F.box(x, -.2, z, w, .4, d, wall);
  F.box(-5.75, R / 2, -9, 8.5, R, .4, wall, true); F.box(5.75, R / 2, -9, 8.5, R, .4, wall, true); F.box(0, 4, -9, 3, 2, .4, wall, true);
  F.box(0, R / 2, 9, 20, R, .4, wall, true); F.box(-10, R / 2, 0, .4, R, 18, wall, true); F.box(10, R / 2, 0, .4, R, 18, wall, true);
  for (const x of [-7.5, -4.5, 4.5, 7.5]) F.box(x, 2.6, -9.22, 1.6, 1.2, .06, mat('#ffe7a0', { emissive: '#ffb347', ei: .8 }));
  /* roof you can stand on, with a parapet */
  F.box(0, R - .13, 0, 20, .26, 18, dark); F.solid(0, R - .13, 0, 20, .26, 18);
  for (const [x, z, w, d] of [[0, -8.85, 20, .3], [0, 8.85, 20, .3], [-9.85, 0, .3, 18], [9.85, 0, .3, 18]]) F.box(x, R + .6, z, w, 1.2, d, wall, true);
  for (const x of [-8, 8]) { F.cyl(x, R + 2.4, 7.4, .6, 4.8, wall, .75); [0, 1, 2].forEach((i) => ball(F, x + i * .35, R + 5.3 + i * .8, 7.4, .5 + i * .22, mat('#d9c8ff', { opacity: .55 }))); }
  const sign = textPlane('YART FACTORY', { w: 11, h: 1.5, color: '#ffd23f', bg: '#1c1230', font: '900 130px Impact, system-ui' }); sign.position.copy(F.p(0, 4.1, -9.26)); sign.rotation.y = Math.PI; scene.add(sign);
  /* the line: two belts, vats and a great many little yarts */
  for (const x of [-4.5, 3]) {
    F.box(x, .85, 1, 1.3, .14, 12, dark, true); for (const z of [-4.5, 0, 4.5]) F.box(x, .4, z, 1.1, .8, .2, steel);
    for (let z = -4.6; z < 6.6; z += .55) F.box(x + Math.sin(z * 3) * .25, 1.06, z, .09, .26, .16, mat(['#ff2d95', '#22e6ff', '#b6ff2e', '#ffd23f', '#b05cff'][Math.abs(Math.round(z * 2)) % 5], { rough: .35 }));
  }
  for (const [x, z, col] of [[-8, 5, '#ff2d95'], [-8, 1.5, '#35e0ff'], [-8, -2, '#8aff5a']]) { F.cyl(x, 1.3, z, 1, 2.6, steel, 1, 18); F.cyl(x, 2.66, z, .85, .12, mat(col, { emissive: col, ei: .9 })); F.solid(x, 1.3, z, 1.8, 2.6, 1.8); }
  for (let i = 0; i < 4; i++) F.box(8.6, .5 + (i % 2) * .72, -5 + i * .9, .8, .7, .8, mat('#b9854a', { rough: .9 }), i % 2 === 0);
  F.light(-3, 3.8, -2, '#ffe2b0', 16, 14); F.light(4, 3.8, 4, '#d9c8ff', 16, 14);
  /* the stairs up */
  for (let i = 0; i < 9; i++) F.box(8.8, .25 + i * .5, 1 + i * .72, 1.5, .5 + 0, .72, steel);
  F.solid(8.8, 2.3, 3.9, 1.5, 4.6, 6.4);
  F.use(7.6, 1, 1, 'Take the stairs to the roof', () => G.api.acUp(), 2.6);
  F.box(-7.5, R + .12, -6.5, 1.6, .18, 1.6, steel);
  F.use(-7.5, R + 1, -6.5, 'Take the stairs back down', () => G.api.acDown(), 2.4);

  /* ----- the shrine ----- */
  const y = R;
  F.box(0, y + .25, 5.2, 7, .5, 4.6, mat('#7a2030', { rough: .6 }), true); F.box(0, y + .62, 5.6, 5.4, .26, 3.4, gold, true);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; ball(F, Math.cos(a) * 2.1, y + .86, 5.5 + Math.sin(a) * 1.25, .34, mat('#ff8fc0', { emissive: '#6a1a3a' }), 1, .45, 1); }
  ball(F, 0, y + 1.25, 5.3, 1.5, gold, 1.35, .42, .95);                 /* folded legs */
  ball(F, 0, y + 2.25, 5.6, 1.05, gold, 1, 1.15, .85);                  /* body */
  for (const s of [-1, 1]) { ball(F, s * 1.05, y + 2.35, 5.5, .38, gold, .8, 1.9, .8); ball(F, s * .62, y + 1.6, 4.75, .3, gold, 1.8, .7, .8); ball(F, s * .72, y + 3.75, 5.55, .16, gold, .7, 2.2, .9); ball(F, s * .25, y + 3.88, 4.94, .11, dark, 1.3, .22, .5); }
  ball(F, 0, y + 1.62, 4.65, .28, gold, 1.5, .6, 1);                    /* hands in the lap */
  ball(F, 0, y + 3.8, 5.6, .72, gold); ball(F, 0, y + 4.55, 5.62, .3, gold); ball(F, 0, y + 3.55, 4.94, .14, mat('#7a2030'), 1.9, .35, .5);
  bake(new THREE.TorusGeometry(1.35, .08, 10, 40), mat('#fff0a0', { emissive: '#ffd23f', ei: 1.2 }), F.mtx(0, y + 3.9, 6.15));
  const name = textPlane('A C', { w: 2.6, h: .7, color: '#4a2600', bg: '#f4d35e', font: '900 150px Georgia', glow: false }); name.position.copy(F.p(0, y + .45, 2.86)); name.rotation.y = Math.PI; scene.add(name);
  for (const x of [-3, 3]) { F.cyl(x, y + 1.2, 3.6, .08, 1.8, dark); ball(F, x, y + 2.25, 3.6, .28, mat('#ffb347', { emissive: '#ff7a18', ei: 1.3 }), 1, 1.3, 1); F.light(x, y + 2.4, 3.6, '#ffb347', 12, 9); }
  for (const x of [-1.6, -1.1, 1.1, 1.6]) F.box(x, y + .9, 3.55, .12, .34, .2, mat(x < 0 ? '#22e6ff' : '#ff2d95', { emissive: x < 0 ? '#0a5560' : '#601040' }));
  F.use(0, y + 1.1, 2.6, 'Approach the shrine of AC', () => G.api.acTalk(), 2.8);

  G.staff.push({ role: 'worker', name: 'Yart Packer', pos: F.p(-2.8, 0, 2), yaw: -Math.PI / 2, tag: 'night shift', lines: ['Forty thousand yarts a day. Nobody asks where they go.', 'AC is on the roof. Bring respect. Watch for traffic.', 'I put the little light in each one. By hand.'] });
  G.staff.push({ role: 'worker', name: 'Quality Control', pos: F.p(1.4, 0, -3), yaw: Math.PI / 2, tag: 'tests every one', lines: ['I have tested six hundred today. Or one, six hundred times.', 'The belt is breathing again. That is normal.', 'Do not touch the vats. They remember.'] });
}

/* a tiny golden AC, legs and all */
function littleAC() {
  const g = new THREE.Group(), gold = GOLD(), ink = mat('#23170a');
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const s = new THREE.SphereGeometry(1, 10, 8), leg = new THREE.CylinderGeometry(.045, .045, .2, 6);
  add(s, gold, 0, .34, 0, .16, .18, .13); add(s, gold, 0, .6, 0, .15, .15, .15); add(s, gold, 0, .77, 0, .06, .06, .06);
  for (const k of [-1, 1]) { add(s, ink, k * .055, .62, .14, .025, .012, .02); add(leg, gold, k * .07, .1, 0); add(leg, gold, k * .19, .42, 0).rotation.z = k * 2.3; }
  return g;
}

/* things that are not there */
function mirage(kind) {
  const g = new THREE.Group();
  const add = (geo, color, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, toneMapped: false })); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const s = new THREE.SphereGeometry(1, 14, 10), c = new THREE.CylinderGeometry(1, 1, 1, 10), b = new THREE.BoxGeometry(1, 1, 1);
  if (kind === 0) { add(s, '#ffffff', 0, 2.2, 0, .9, .9, .9); add(s, '#2b7bff', 0, 2.2, .78, .42, .42, .2); add(s, '#05060a', 0, 2.2, .94, .2, .2, .1); }                                                   /* floating eye */
  else if (kind === 1) { add(s, '#ff7fc8', 0, 1.3, 0, 1.1, .9, .9); add(s, '#ff7fc8', 0, 1.7, .9, .6, .6, .55); add(c, '#ff7fc8', 0, 1.1, 1.55, .14, 1.2, .14).rotation.x = .35; for (const k of [-1, 1]) { add(s, '#ffb6e0', k * .7, 1.85, .8, .55, .65, .08); add(c, '#ff7fc8', k * .6, .35, .3, .24, .7, .24); add(c, '#ff7fc8', k * .6, .35, -.4, .24, .7, .24); } }   /* pink elephant */
  else if (kind === 2) { add(s, '#ff8a1f', 0, 2.6, 0, .35, .55, 1.1); add(b, '#ffd23f', 0, 2.6, -1.3, .08, .9, .6); add(s, '#111', .34, 2.75, .7, .08, .08, .08); add(s, '#111', -.34, 2.75, .7, .08, .08, .08); }              /* sky fish */
  else if (kind === 3) { add(b, '#8a4a22', 0, 1.2, 0, 1.3, 2.4, .12); add(s, '#ffd23f', .45, 1.15, .1, .09, .09, .09); for (const x of [-.72, .72]) add(b, '#fff0c8', x, 1.25, 0, .14, 2.55, .2); add(b, '#fff0c8', 0, 2.52, 0, 1.6, .14, .2); }   /* a door to nowhere */
  else if (kind === 4) { add(s, '#ffe135', 0, .7, 0, .75, .6, 1); add(s, '#ffe135', 0, 1.5, .55, .45, .45, .45); add(b, '#ff8a1f', 0, 1.42, 1.05, .35, .14, .35); add(s, '#111', .18, 1.65, .92, .06, .06, .06); add(s, '#111', -.18, 1.65, .92, .06, .06, .06); }   /* giant duck */
  else if (kind === 5) { add(c, '#d9e0ea', 0, 1.3, 0, .12, 2.2, .12); add(s, '#d9e0ea', 0, 2.8, 0, .55, .75, .18); for (const k of [-1, 1]) add(s, '#111', k * .18, 2.95, .18, .08, .11, .05); }                                  /* a spoon with eyes */
  else if (kind === 6) { add(c, '#e8b06a', 0, 1.3, 0, .35, 1.7, .35); add(c, '#c0392b', 0, 1.3, .12, .26, 1.9, .26); add(s, '#fff', -.14, 1.9, .42, .11, .11, .08); add(s, '#fff', .14, 1.9, .42, .11, .11, .08); for (const k of [-1, 1]) add(c, '#c0392b', k * .2, .25, 0, .08, .5, .08); }   /* walking hot dog */
  else { for (let i = 0; i < 5; i++) { const a = littleAC(); a.position.set(Math.cos(i / 5 * 6.28) * .9, 0, Math.sin(i / 5 * 6.28) * .9); g.add(a); } }                                                                        /* a ring of tiny ACs */
  return g;
}
const SAW = ['Did that duck just look at you?', 'The elephant wants to talk.', 'That door was not there before.', 'The spoon knows your name.', 'Something enormous is watching.', 'The hot dog is following you.', 'AC? AC, is that you?', 'The fish are flying low today.'];

export function createShrine({ scene, player, ui, audio, toast, keys, teleport, give, save, route }) {
  const P = player;
  const road = createRoad({ ui, audio, onWin: (deaths) => swarm(deaths) });
  let trip = null, mirages = [], next = 0, burst = null, calm = 4;

  function up() { audio.play('door'); teleport(FACTORY.x - 7.5, FACTORY.z - 4.6, Math.PI - .5); P.pos.y = R + .02; }
  function down() { audio.play('door'); teleport(FACTORY.x + 6.4, FACTORY.z + 1, Math.PI / 2); }
  function talk() {
    if (trip) return;
    ui.choice('The Shrine of AC <span class="muted">· mythic</span>', 'The golden one does not open its eyes. A voice says: <b>"Cross the road, and it is yours."</b>', [
      ['Cross the road', () => setTimeout(() => road.open(), 30)], ['Bow and leave', () => toast('AC accepts your bow.')]]);
  }

  /* you made it: out they come */
  function swarm() {
    const acs = [];
    for (let i = 0; i < 16; i++) { const g = littleAC(); g.scale.setScalar(.95); g.position.set(FACTORY.x + (i % 8 - 3.5) * .7, R + .75, FACTORY.z + 3.6 + (i > 7 ? .6 : 0)); scene.add(g); acs.push({ g, from: g.position.clone(), a: i / 16 * Math.PI * 2, r: .55 + (i % 2) * .45 }); }
    trip = { state: 'swarm', t: 0, acs };
    audio.play('boing'); toast('Tiny ACs pour out of the shrine. They are running AT you.');
  }
  function carry() {
    const from = V(P.pos.x, R, P.pos.z), door = [FACTORY.x, FACTORY.z - 13];
    const pts = [from.clone(), V(FACTORY.x, R + 3, FACTORY.z - 9), V(door[0], 0, door[1])];
    for (const [x, z] of route({ x: door[0], z: door[1] }, BEACH).slice(1)) pts.push(V(x, height(x, z), z));
    const lens = [0]; for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    Object.assign(trip, { state: 'carry', t: 0, pts, lens, dur: clamp(lens[lens.length - 1] / 11, 9, 16) });
    audio.play('whoosh'); toast("They've got you. You can't move.");
  }
  function along(d) {
    const { pts, lens } = trip; let i = 1; while (i < pts.length - 1 && lens[i] < d) i++;
    const k = clamp((d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1));
    return { at: pts[i - 1].clone().lerp(pts[i], k), dir: pts[i].clone().sub(pts[i - 1]) };
  }
  function arrive() {
    trip.state = 'arrive'; trip.t = 0;
    P.pos.set(BEACH[0], height(...BEACH), BEACH[1]); P.yaw = -Math.PI / 2; P.pitch = -.2;
    audio.play('cash');
  }
  function reward() {
    give('acyart'); G.s.held = 'acyart'; save();
    ui.choice('THE AC YART', 'The little ones set you down by the sea and lift it up with all thirty-two hands. <b>50 rips.</b> It is in your hand. Press F.<br><br><span class="muted">You may see things. You may need to be somewhere else, suddenly.</span>', [['Thank you, AC', null]]);
    trip.state = 'bye'; trip.t = 0;
  }
  function moveTrip(dt, time) {
    const { acs } = trip; trip.t += dt;
    G.lockT = .4; G.carried = trip.state === 'swarm' || trip.state === 'carry'; P.vel.set(0, 0, 0);
    if (trip.state === 'swarm') {
      const k = clamp(trip.t / 1.8);
      acs.forEach((a, i) => { const to = V(P.pos.x + Math.cos(a.a) * a.r, R, P.pos.z + Math.sin(a.a) * a.r); a.g.position.lerpVectors(a.from, to, k); a.g.position.y = R + Math.abs(Math.sin(time * 14 + i)) * .18 + (1 - k) * .75; a.g.lookAt(P.pos.x, a.g.position.y, P.pos.z); });
      P.pos.y = R;
      if (trip.t > 2.2) carry();
    } else if (trip.state === 'carry') {
      const total = trip.lens[trip.lens.length - 1], k = clamp(trip.t / trip.dur), { at, dir } = along(k * total);
      const lift = clamp(trip.t / .8) * 1.15;
      P.pos.set(at.x, at.y + lift + Math.sin(time * 9) * .07, at.z);
      const want = Math.atan2(-dir.x, -dir.z); let d = want - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      P.yaw += d * Math.min(1, dt * 2.5); P.pitch += (-.45 - P.pitch) * Math.min(1, dt * 1.5);
      acs.forEach((a, i) => { a.g.position.set(at.x + Math.cos(a.a) * a.r, at.y + Math.abs(Math.sin(time * 13 + i)) * .2 + (i % 2) * .15, at.z + Math.sin(a.a) * a.r); a.g.rotation.y = Math.atan2(dir.x, dir.z); });
      if ((trip.yip = (trip.yip || 0) - dt) <= 0) { trip.yip = 1.6; audio.play('chirp'); }
      if (k >= 1) arrive();
    } else {
      const bye = trip.state === 'bye';
      acs.forEach((a, i) => {
        const r = 1.5 + (i % 2) * .5 + (bye ? trip.t * 2.5 : 0), x = BEACH[0] + Math.cos(a.a) * r, z = BEACH[1] + Math.sin(a.a) * r;
        a.g.position.set(x, height(x, z), z); a.g.lookAt(BEACH[0], a.g.position.y, BEACH[1]); a.g.rotation.x = bye ? 0 : Math.abs(Math.sin(time * 3 + i)) * .7;
        a.g.scale.setScalar(bye ? clamp(1 - trip.t / 2.5) * .95 : .95);
      });
      if (!bye && trip.t > 2.4) reward();
      else if (bye && trip.t > 2.5) { acs.forEach((a) => scene.remove(a.g)); trip = null; G.carried = false; }
      if (!bye && trip) G.carried = true;
    }
  }

  /* ----- the AC Yart: seeing things, and suddenly having to run ----- */
  const high = () => G.s.active.some((q) => q.id === 'acyart' && q.t < q.dur);
  function release() { if (!burst) return; keys.KeyW = false; keys.ShiftLeft = false; burst = null; }
  function appear() {
    const a = P.yaw + (Math.random() - .5) * 2.2, d = 5 + Math.random() * 9, x = P.pos.x - Math.sin(a) * d, z = P.pos.z - Math.cos(a) * d;
    const g = mirage(Math.floor(Math.random() * 8)); g.position.set(x, height(x, z), z); g.scale.setScalar(.01); scene.add(g);
    mirages.push({ g, t: 0, life: 4 + Math.random() * 4, size: .8 + Math.random() * 1.4, spin: Math.random() < .3 ? 2 : 0, y: g.position.y });
  }
  function vanish(m) { scene.remove(m.g); m.g.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial) o.material.dispose(); }); }
  function crazy(dt, time, free) {
    const on = high();
    if (on && (next -= dt) <= 0 && mirages.length < 9) { next = .5 + Math.random() * 1.1; appear(); if (Math.random() < .18) toast(SAW[Math.floor(Math.random() * SAW.length)]); }
    for (let i = mirages.length - 1; i >= 0; i--) {
      const m = mirages[i]; m.t += dt;
      const gone = !on || m.t > m.life || (m.t > .6 && Math.hypot(m.g.position.x - P.pos.x, m.g.position.z - P.pos.z) < 1.8);
      if (gone) { vanish(m); mirages.splice(i, 1); if (on && m.t <= m.life) audio.play('boing'); continue; }
      m.g.scale.setScalar(m.size * Math.min(1, m.t * 3) * (1 + Math.sin(time * 5 + i) * .08));
      m.g.position.y = m.y + Math.abs(Math.sin(time * 2.4 + i)) * .5;
      m.g.rotation.y = m.spin ? m.g.rotation.y + dt * m.spin : Math.atan2(P.pos.x - m.g.position.x, P.pos.z - m.g.position.z);
    }
    if (!on || !free) { release(); calm = Math.max(calm, 2); return; }
    if (burst) {
      burst.t -= dt;
      if (burst.t <= 0) return release();
      /* stuck against something: go somewhere else */
      if (Math.hypot(P.pos.x - burst.x, P.pos.z - burst.z) < dt * 1.2) burst.stuck += dt; else burst.stuck = 0;
      if (burst.stuck > .35) { burst.to += 1.6 + Math.random() * 2; burst.stuck = 0; }
      burst.x = P.pos.x; burst.z = P.pos.z;
      const d = Math.atan2(Math.sin(burst.to - P.yaw), Math.cos(burst.to - P.yaw)); P.yaw += d * Math.min(1, dt * 7);
      keys.KeyW = true; keys.ShiftLeft = true;
    } else if ((calm -= dt) <= 0) {
      calm = 4 + Math.random() * 5;
      burst = { t: 2 + Math.random() * 2.5, to: Math.random() * Math.PI * 2, x: 1e9, z: 0, stuck: 0 };
      toast(['YOU HAVE TO GO. NOW.', 'RUN RUN RUN', 'It is over THERE. Obviously.', 'Your legs have made a decision.'][Math.floor(Math.random() * 4)]);
    }
  }

  return {
    up, down, talk, road, release,
    get busy() { return !!trip; }, get state() { return trip?.state || null; }, get seeing() { return mirages.length; }, get running() { return !!burst; },
    update(dt, time, free) {
      road.update(dt);
      if (trip) moveTrip(dt, time);
      crazy(dt, time, free && !trip);
    },
  };
}
