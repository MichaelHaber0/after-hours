/* Some of the locals are geeked, and it shows in their eyes. Who is changes as the night goes on. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ITEM } from './catalog.js';

/* where the eyes are on each kind of head: [height, front, half the gap, size] */
const EYES = {
  person: [1.741, .156, .05, .022], rock: [1.113, .413, .102, .045], wizard: [1.5, .168, .06, .034], mushroom: [.98, .255, .09, .05], frogman: [1.58, .235, .2, .048], tv: [1.706, .245, .105, .04],
  alien: [1.52, .34, .15, .075], banana: [1.46, .255, .08, .065], cactus: [1.3, .275, .09, .062], moon: [1.8, .295, .13, .042], toaster: [1.08, .275, .13, .076], cone: [.92, .325, .1, .062],
  pickle: [1.34, .29, .08, .06], ghost: [1.5, .325, .11, .065], disco: [1.7, .31, .11, .055], eyeball: [1.3, .41, 0, .13],
  dog: [.73, .52, .075, .036], cat: [.51, .355, .05, .03], bird: [.32, .178, .04, .021], frog: [.32, .158, .09, .042], bear: [1.4, 1.11, .11, .044], gorilla: [1.6, .45, .07, .035],
};
const HIGH = ['Cannabis', 'Mushrooms', 'LSD', 'MDMA', 'Cocaine', 'Ketamine', 'Opioids', 'Mystery', 'Salvia'];
const paint = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const cache = {};
function geometry(key) {
  if (cache[key]) return cache[key];
  const [y, z, gap, r] = EYES[key], parts = [];
  const dot = (size, x, dz, color) => {
    const g = new THREE.SphereGeometry(size, 12, 8).scale(1, 1, .55).translate(x, y, z + dz), c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
  };
  for (const s of gap ? [-1, 1] : [0]) { dot(r, s * gap, 0, '#ff1414'); dot(r * .38, s * gap, r * .48, '#2a0000'); }
  return (cache[key] = mergeGeometries(parts));
}

export function createGeek({ npcs, animals, peers }) {
  const all = [];
  for (const n of npcs) all.push({ who: n, parent: n.body, key: n.kind ? (n.kind === 'frog' ? 'frogman' : n.kind) : 'person' });
  for (const a of animals) all.push({ who: a, parent: a.g, key: a.kind });
  function set(c, on) {
    if (on && !c.mesh) { c.mesh = new THREE.Mesh(geometry(c.key), paint); c.parent.add(c.mesh); }
    if (c.mesh) c.mesh.visible = on;
    c.who.geeked = on;
  }
  const roll = (c) => { if (!(c.hold > 0)) set(c, Math.random() < .35); };
  all.forEach((c) => EYES[c.key] && roll(c));
  let next = 20;
  /* just smoked: red eyes that stay for a while */
  function redden(who, seconds) { const c = all.find((e) => e.who === who); if (!c || !EYES[c.key]) return; c.hold = seconds; set(c, true); }
  function update(dt) {
    for (const c of all) if (c.hold > 0 && (c.hold -= dt) <= 0) set(c, false);
    /* now and then someone sobers up and someone else gets going */
    if ((next -= dt) <= 0) { next = 12; for (let i = 0; i < 6; i++) { const c = all[Math.floor(Math.random() * all.length)]; if (EYES[c.key]) roll(c); } }
    /* other players: their eyes go red for a while after they use something that gets you high */
    for (const p of peers()) {
      if (p.act >= 3 && p.act <= 5 && HIGH.includes(ITEM[p.held]?.cat)) p.high = 90;
      if (p.high > 0 || p.eyes) { p.high = Math.max(0, (p.high || 0) - dt); p.eyes ||= { who: p, parent: p.body, key: 'person' }; set(p.eyes, p.high > 0); }
    }
  }
  return { update, set, redden, list: all };
}
