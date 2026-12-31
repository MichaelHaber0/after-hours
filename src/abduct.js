/* Now and then someone online gets taken: a beam, a chair somewhere off the map, a round of "testing",
   then $500, a very strange parting gift, and back where they were standing. Everything here is invented. */
import * as THREE from 'three';
import { G, V, rr, pick } from './util.js';
import { creature } from './creatures.js';
import { ufoModel } from './ufo.js';
import { height } from './world.js';

export const ROOM = { x: -1320, z: -300 };
const TESTS = [
  { say: 'SUBJECT. THIS IS GLOOB. HOLD STILL FOR THE GLOOB.', tag: 'Compound GLOOB', fx: { liquid: 1, green: .5, ripple: .7 } },
  { say: 'WE ARE PUTTING THE SOUND OF PURPLE IN YOUR ARM.', tag: 'Extract of Purple', fx: { swirl: .9, hue: 1, rings: .7 } },
  { say: 'HUMAN. HOW MANY OF ME. WRONG. MORE.', tag: 'Multiplier Serum', fx: { dbl: 1, fish: 1, trail: 1 } },
  { say: 'THE NEXT ONE TURNS YOUR INSIDE FACE OUTSIDE.', tag: 'Inverse Syrup', fx: { invert: 1, mirror: 1, zoom: .6 } },
  { say: 'LAST SAMPLE. SMELLS LIKE A SMALL MOON.', tag: 'Moon Paste', fx: { melt: 1, moon: .8, neon: .8, chr: .8 } },
];
const BEAM = 4.5, PER = 5.5, TOTAL = TESTS.length * PER + 4;

export function createAbduct({ scene, player: P, ui, audio, net, bubble, give, teleport, fade, save, free }) {
  let S = null, wait = rr(360, 840);

  /* ----- the saucer that comes for you ----- */
  const craft = ufoModel(); craft.legs.visible = craft.grime.visible = false; craft.g.visible = false; scene.add(craft.g);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.8, 2.2, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#9dff8a', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }));
  beam.visible = false; scene.add(beam);

  /* ----- the room, far off the map ----- */
  const room = new THREE.Group(); room.position.set(ROOM.x, 0, ROOM.z); room.visible = false; scene.add(room);
  const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); room.add(o); return o; };
  add(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2), flat('#1b2a30'), 0, .02, 0);
  add(new THREE.CylinderGeometry(9, 9, 6, 40, 1, true), flat('#24404a', { side: THREE.BackSide }), 0, 3, 0);
  add(new THREE.SphereGeometry(9, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .35, 1), flat('#10202a', { side: THREE.BackSide }), 0, 6, 0);
  const rings = [1.6, 3.6, 5.8, 8.2].map((r) => add(new THREE.TorusGeometry(r, .05, 6, 60).rotateX(Math.PI / 2), flat('#59ffd0'), 0, .06, 0));
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; add(new THREE.BoxGeometry(.12, 4.6, .12), flat(i % 2 ? '#59ffd0' : '#b05cff'), Math.cos(a) * 8.85, 2.6, Math.sin(a) * 8.85); }
  /* the chair you are locked into */
  const metal = flat('#8b97a3'), strap = flat('#3a2b1a');
  add(new THREE.BoxGeometry(.8, .14, .8), metal, 0, .55, 0); add(new THREE.BoxGeometry(.8, 1.3, .14), metal, 0, 1.25, .46); add(new THREE.CylinderGeometry(.12, .4, .5, 10), metal, 0, .25, 0);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.14, .1, .85), metal, s * .46, .86, 0); add(new THREE.TorusGeometry(.11, .035, 6, 16).rotateX(Math.PI / 2), strap, s * .46, .93, -.28); }
  add(new THREE.BoxGeometry(.9, .08, .1), strap, 0, .7, -.36);
  add(new THREE.CylinderGeometry(.7, .5, .2, 24), flat('#dfffe9'), 0, 3.7, -1.2);
  const vials = [];
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(1.6, .08, .6), metal, s * 2.4, .9, -1.2); add(new THREE.BoxGeometry(.1, .9, .1), metal, s * 2.4, .45, -1.2);
    for (let i = 0; i < 4; i++) vials.push(add(new THREE.CylinderGeometry(.07, .07, .32, 10), flat(pick(['#7cff6b', '#ff5fd0', '#ffd23f', '#59d0ff'])), s * 2.4 - .55 + i * .36, 1.1, -1.2));
  }
  const aliens = [[0, -3], [-2.3, -2.2], [2.3, -2.2]].map(([x, z], i) => {
    const c = creature('alien'); c.g.position.set(x, 0, z); c.g.lookAt(0, 0, 0); c.g.scale.setScalar(i ? .9 : 1.25); room.add(c.g); return { ...c, home: V(x, 0, z), name: ['Zorb', 'Plim', 'Vex'][i] };
  });
  const lamp = { pos: V(ROOM.x, 3.4, ROOM.z - 1), color: '#bfffe0', intensity: 0, range: 16 }; G.lights.push(lamp);

  function begin() {
    if (S) return;
    const from = P.pos.clone();
    S = { phase: 'beam', t: 0, from, yaw: P.yaw, base: from.y, test: -1 };
    G.abducted = true; G.abductFrom = from; P.seat = null;
    craft.g.visible = beam.visible = true;
    audio.init(); audio.play('robot'); ui.close();
    ui.toast('A shadow. A hum. Your feet leave the ground…');
  }
  function arrive() {
    S.phase = 'lab'; S.t = 0;
    craft.g.visible = beam.visible = false; room.visible = true; lamp.intensity = 30;
    teleport(ROOM.x, ROOM.z, 0); P.pitch = 0; G.private = true;
    fade(0, 900);
    ui.toast('You are strapped to a chair. Three of them are very interested.');
  }
  function finish() {
    const { from, yaw } = S;
    end();
    teleport(from.x, from.z, yaw);
    G.s.cash += 500; give('mothership'); G.s.held = 'mothership'; save();
    audio.play('cash');
    ui.choice('You are back', 'No idea how long that was. In your pocket there is <b>$500</b>, and in your hand a warm, humming <b>Mothership</b> yart that is not from here.<br><br>Go easy: two rips and you green out.', [['Sure.']]);
  }
  function end() {
    S = null; G.abductFrom = null; G.abducted = false; G.private = false; G.probes.abduct = null;
    craft.g.visible = beam.visible = false; room.visible = false; lamp.intensity = 0;
    wait = rr(900, 1800);
  }
  /* reloading or getting arrested in the middle of it just drops you home */
  function cancel() { if (S) end(); }

  /* moves the player while this is going on; returns what the walking code would */
  function drive(dt) {
    P.vel.set(0, 0, 0); P.grounded = true;
    if (S.phase === 'beam') {
      const k = Math.min(1, S.t / BEAM);
      P.pos.y = S.base + Math.max(0, k - .2) ** 2 * 14; P.eye = 1.65; P.pitch += (.95 - P.pitch) * Math.min(1, dt * 1.6);
    } else { P.pos.set(ROOM.x, 0, ROOM.z + .15); P.eye = 1.35; }
    return { moving: false, sprint: false };
  }

  function update(dt, t) {
    if (!S) {
      if (net.status !== 'on' || !free()) return;
      if ((wait -= dt) <= 0) begin();
      return;
    }
    S.t += dt;
    craft.lamps.forEach((l, i) => l.scale.setScalar(.6 + .7 * (((t * 14 + i) | 0) % 3 === 0)));
    if (S.phase === 'beam') {
      craft.g.position.set(S.from.x, S.base + 14.5, S.from.z); craft.g.rotation.y = t * 1.8;
      beam.position.set(S.from.x, S.base + 7, S.from.z); beam.material.opacity = .22 + .12 * Math.sin(t * 16);
      if (S.t > BEAM - .9 && !S.faded) { S.faded = true; fade(1, 1300); }
      if (S.t >= BEAM) arrive();
      return;
    }
    const i = Math.floor((S.t - 2) / PER);
    if (i !== S.test && i >= 0 && i < TESTS.length) {
      S.test = i; const test = TESTS[i], a = aliens[i % 3];
      audio.play(i % 2 ? 'abstract' : 'vape');
      ui.toast(`${a.name}: "${test.say}"  (${test.tag})`);
      S.who = a;
    }
    const inTest = S.t - 2 - S.test * PER;
    if (S.test >= 0 && S.test < TESTS.length) {
      const k = Math.min(1, inTest / 1.6) * Math.min(1, Math.max(0, (PER - inTest) / 1.2)), fx = {};
      for (const n in TESTS[S.test].fx) fx[n] = TESTS[S.test].fx[n] * k;
      G.probes.abduct = fx;
    } else G.probes.abduct = null;
    aliens.forEach((a, n) => {
      /* whoever is doing this test walks up close */
      const near = a === S.who && inTest < 4 ? .45 : 1, p = a.g.position;
      p.x += (a.home.x * near - p.x) * Math.min(1, dt * 3); p.z += (a.home.z * near - p.z) * Math.min(1, dt * 3);
      p.y = Math.sin(t * 2.2 + n * 2) * .05;
      a.arms.forEach((arm, s) => (arm.rotation.x = a === S.who ? -1.3 + Math.sin(t * 7 + s) * .35 : Math.sin(t * 1.5 + s + n) * .2));
    });
    rings.forEach((r, n) => r.scale.setScalar(1 + Math.sin(t * 2 - n) * .03));
    vials.forEach((v, n) => (v.position.y = 1.1 + Math.sin(t * 3 + n) * .04));
    if (S.t > TOTAL - .8 && !S.leaving) { S.leaving = true; fade(1, 900); }
    if (S.t >= TOTAL) finish();
  }

  return { update, drive, cancel, begin, get busy() { return !!S; }, get state() { return S; }, set wait(v) { wait = v; } };
}
