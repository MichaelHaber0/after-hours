/* Rare things a local does while you're under the influence and looking straight at them.
   Nobody else sees it, and they are back to normal a few seconds later. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { beast, thing, animateForm, THING_NAMES } from './forms.js';

const RAINBOW = ['#ff3b5c', '#ff9f1c', '#ffe14a', '#3ddc84', '#35c8ff', '#8a5cff', '#ff5fd2', '#ffffff'];
const lit = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, emissive: color, emissiveIntensity: .25, ...o });
const glow = (color, opacity = .8) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const put = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* each one builds its props under `root` (standing where they stood) and returns a frame function */
const VISIONS = [
  { name: 'balloon', line: '{n} is a hot air balloon now.', sound: 'whoosh', dur: 11, make(root, copy) {
    const top = new THREE.Group(); root.add(top);
    const bag = new THREE.Group(); bag.position.y = 4.3; top.add(bag);
    for (let i = 0; i < 8; i++) put(bag, new THREE.SphereGeometry(1.7, 5, 18, i * Math.PI / 4, Math.PI / 4), lit(RAINBOW[i]));
    bag.children.forEach((m) => m.scale.set(1, 1.2, 1));
    put(top, new THREE.CylinderGeometry(.75, .3, .9, 16, 1, true), lit('#ff9f1c', { side: THREE.DoubleSide }), 0, 2.45);
    put(top, new THREE.BoxGeometry(1, .75, 1), lit('#8a5a2b'), 0, .4);
    for (const [x, z] of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) put(top, new THREE.CylinderGeometry(.015, .015, 1.8, 5), lit('#3a2a1a'), x, 1.6, z);
    const me = copy(); me.position.y = .1; top.add(me);
    const fire = put(top, new THREE.ConeGeometry(.22, .7, 10), glow('#ffb020'), 0, 2.2);
    return (t) => {
      bag.scale.setScalar(.05 + smooth(t / 1.6) * .95);
      const up = Math.max(0, t - 2); top.position.set(Math.sin(t * .7) * smooth(up / 3) * 2, up * up * .22, 0); top.rotation.z = Math.sin(t * 1.1) * .08;
      fire.scale.set(1, .6 + Math.abs(Math.sin(t * 13)) * .8, 1);
    };
  } },
  { name: 'rocket', line: '{n} has achieved liftoff.', sound: 'whoosh', dur: 7, make(root, copy) {
    const top = new THREE.Group(); root.add(top);
    const me = copy(); top.add(me);
    const flames = [-.13, .13].map((x) => { const f = put(top, new THREE.ConeGeometry(.16, 1.4, 10), glow('#ff7a18'), x, -.7); f.rotation.x = Math.PI; return f; });
    return (t) => {
      const up = Math.max(0, t - 1.4); top.position.set(t < 1.4 ? Math.sin(t * 60) * .04 : 0, up * up * 2.2, 0); me.rotation.y = up * up * 2;
      flames.forEach((f, i) => f.scale.set(1, .5 + Math.abs(Math.sin(t * 25 + i)) * .9 + smooth(up / 2), 1));
    };
  } },
  { name: 'giant', line: '{n} is getting bigger. And bigger.', sound: 'abstract', dur: 9, make(root, copy) {
    const me = copy(); root.add(me); const base = me.scale.x;
    return (t, left) => {
      const k = 1 + smooth(t / 2.5) * smooth(left / 1.2) * 6; me.scale.setScalar(base * k); me.rotation.z = Math.sin(t * 2.4) * .06;
      me.position.y = Math.abs(Math.sin(t * 3)) * .3 * smooth(t - 2.5);
    };
  } },
  { name: 'copter', line: '{n} grew a propeller and left.', sound: 'buzz', dur: 9, make(root, copy) {
    const top = new THREE.Group(); root.add(top); top.add(copy());
    const rotor = new THREE.Group(); rotor.position.y = 2.2; top.add(rotor);
    put(top, new THREE.CylinderGeometry(.03, .03, .35, 8), lit('#999999'), 0, 2.02);
    for (const a of [0, Math.PI / 2]) put(rotor, new THREE.BoxGeometry(2.6, .03, .18), lit('#35c8ff'), 0, 0, 0).rotation.y = a;
    return (t) => {
      rotor.rotation.y = t * Math.min(30, t * 14); const up = smooth((t - 1.5) / 3) * 6 + Math.max(0, t - 5) * .8, r = smooth((t - 2) / 2) * 3;
      top.position.set(Math.cos(t * 1.4) * r - r, up, Math.sin(t * 1.4) * r); top.rotation.z = Math.sin(t * 2) * .2 * smooth(t - 1.5);
    };
  } },
  { name: 'abducted', line: 'Something very polite is collecting {n}.', sound: 'robot', dur: 9, make(root, copy) {
    const ufo = new THREE.Group(); root.add(ufo);
    put(ufo, new THREE.SphereGeometry(1.8, 24, 10), lit('#9aa6c4', { metalness: .7, roughness: .25 })).scale.y = .22;
    put(ufo, new THREE.SphereGeometry(.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lit('#6dffb0', { transparent: true, opacity: .75 }), 0, .2);
    const dots = RAINBOW.map((c, i) => put(ufo, new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: c }), Math.cos(i * .785) * 1.55, -.12, Math.sin(i * .785) * 1.55));
    const beam = put(root, new THREE.CylinderGeometry(.5, 1.3, 6, 24, 1, true), glow('#8dffd0', .25), 0, 3);
    const me = copy(); root.add(me); const base = me.scale.x;
    return (t) => {
      const away = Math.max(0, t - 6.5);
      ufo.position.set(away * away * 4, 6 + (1 - smooth(t / 1.5)) * 14 + away * away * 3, 0); ufo.rotation.y = t * 2;
      dots.forEach((d, i) => d.scale.setScalar(Math.sin(t * 9 + i) > 0 ? 1.4 : .6));
      beam.visible = t > 1.5 && t < 6.2;
      const k = smooth((t - 2.2) / 3.8); me.position.y = k * 5.8; me.rotation.y = k * k * 14; me.rotation.z = Math.sin(t * 3) * .3 * k; me.scale.setScalar(base * (1 - smooth((t - 5.4) / .7) * .999));
    };
  } },
  { name: 'birds', line: '{n} was several birds this whole time.', sound: 'chirp', dur: 8, make(root) {
    const flock = Array.from({ length: 14 }, (_, i) => { const b = beast('bird', RAINBOW[i % 7]); b.g.scale.setScalar(1.5); root.add(b.g); return b; });
    return (t, left) => {
      const spread = smooth(t / 1.2) * smooth(left / 1.5);
      flock.forEach((b, i) => {
        const a = i * .449 + t * (1.6 + (i % 3) * .3), r = spread * (1.2 + (i % 4) * .7);
        b.g.position.set(Math.cos(a) * r, .4 + (i % 7) * .25 + spread * (1.5 + Math.sin(t * 2 + i)), Math.sin(a) * r); b.g.rotation.y = -a; animateForm(b, t + i, true);
      });
    };
  } },
  { name: 'pancake', line: '{n} has decided to be flat for a while.', sound: 'boing', dur: 8, make(root, copy, ctx) {
    const me = copy(); root.add(me); const base = me.scale.x; let popped = false;
    return (t) => {
      if (t < 4.5) { const k = smooth(t / .6); me.scale.set(base * (1 + k * 1.6), base * (1 - k * .95) * (1 + Math.sin(t * 9) * .12), base * (1 + k * 1.6)); me.position.y = 0; return; }
      if (!popped) { popped = true; ctx.audio.play('boing'); }
      const u = t - 4.5, hop = Math.abs(Math.sin(u * 2.7)) * Math.max(0, 4 - u * 1.2), w = Math.sin(u * 14) * Math.max(0, .5 - u * .16);
      me.scale.set(base * (1 - w * .5), base * (1 + w), base * (1 - w * .5)); me.position.y = hop; me.rotation.y = u * 6 * smooth(1 - u / 3);
    };
  } },
  { name: 'conga', line: 'There are nine of {n} and they are doing a conga.', sound: 'abstract', dur: 10, make(root, copy) {
    const line = Array.from({ length: 9 }, () => { const c = copy(); root.add(c); return c; });
    return (t, left) => {
      const r = smooth(t / 1.2) * smooth(left / 1.2) * 2.6;
      line.forEach((c, i) => { const a = i * .698 + t * 1.3; c.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 6 + i)) * .28, Math.sin(a) * r); c.rotation.set(0, -a, Math.sin(t * 6 + i) * .2); });
    };
  } },
  { name: 'object', line: '{n} is a completely different object now.', sound: 'boing', dur: 9, make(root) {
    const f = thing(pick(THING_NAMES)); root.add(f.g); const size = Math.max(1.4, 1.9 / (f.h || 1));
    const halo = put(root, new THREE.TorusGeometry(1.2, .06, 8, 40), glow('#ffe14a'), 0, .1); halo.rotation.x = Math.PI / 2;
    return (t, left) => {
      f.g.scale.setScalar(.05 + size * smooth(t / .5) * smooth(left / .5)); f.g.position.y = Math.abs(Math.sin(t * 5)) * .7; f.g.rotation.y = Math.sin(t * 2.5) * .9;
      animateForm(f, t, true); halo.position.y = (t * .9) % 2.4; halo.material.color.setHSL((t * .4) % 1, 1, .6);
    };
  } },
  { name: 'stairs', line: '{n} is walking up stairs that are not there.', sound: 'abstract', dur: 11, make(root, copy) {
    const steps = Array.from({ length: 16 }, (_, i) => { const s = put(root, new THREE.BoxGeometry(.9, .1, .45), glow(RAINBOW[i % 7], .75), 0, i * .42 + .05, i * .42); s.visible = false; return s; });
    const me = copy(); root.add(me);
    return (t) => {
      const i = Math.min(15, t * 2), k = Math.min(1, Math.max(0, t - 8)), legs = Math.sin(t * 12) * .1;
      steps.forEach((s, n) => (s.visible = n <= i + .5));
      me.position.set(0, i * .42 + .1 + Math.abs(legs) + smooth(k) * 1.8, i * .42); me.rotation.set(0, 0, smooth(k) * Math.PI);
    };
  } },
];

export function createVisions({ camera, scene, hits, ui, audio }) {
  let cur = null, wait = 12, check = 0, bag = [];
  const dir = V(), to = V();
  const high = () => G.s.active.length > 0 || G.s.stats.tox > 12;
  const fair = (n) => n.g.visible && !n.kind && n.role !== 'cop' && !n.chase && !(n.down > 0) && !(n.angry > 0) && !(n.scared > 0) && !n.busyHigh && !n.talking;

  function seen(n) {
    to.copy(n.g.position); to.y += 1.3; to.sub(camera.position);
    const d = to.length();
    if (d < 2.5 || d > 24 || to.dot(dir) / d < .94) return false;
    for (let i = 1; i < 10; i++) { const k = i / 11, x = camera.position.x + to.x * k, y = camera.position.y + to.y * k, z = camera.position.z + to.z * k; if (hits(x, z, .05, y - .05, y + .05).length) return false; }
    return true;
  }
  /* deal them like cards, so you see them all before any repeats */
  const next = () => { if (!bag.length) bag = VISIONS.map((_, i) => i).sort(() => Math.random() - .5); return bag.pop(); };

  function start(n, which = next()) {
    stop();
    const v = VISIONS[which], root = new THREE.Group(), size = n.g.scale.clone();
    root.position.copy(n.g.position); root.rotation.y = Math.atan2(camera.position.x - n.g.position.x, camera.position.z - n.g.position.z);
    /* copies are taken before the real one is hidden */
    const model = n.g.clone(true); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.visible = true;
    const frame = v.make(root, () => model.clone(true), { audio });
    scene.add(root);
    cur = { v, n, root, frame, size, t: 0 };
    n.talking = true; n.visionHidden = true;
    audio.play(v.sound); ui.toast(`👁️ ${v.line.replace('{n}', n.name)}`);
  }
  function stop() {
    if (!cur) return;
    scene.remove(cur.root); cur.n.g.scale.copy(cur.size); cur.n.talking = false; cur.n.visionHidden = false;
    cur = null; wait = rr(45, 90);
  }
  function update(dt) {
    if (cur) {
      cur.t += dt;
      cur.n.g.scale.setScalar(.0001);
      if (cur.t >= cur.v.dur || cur.root.position.distanceTo(camera.position) > 70) return stop();
      cur.frame(cur.t, cur.v.dur - cur.t);
      return;
    }
    if (!high() || G.shifted || (wait -= dt) > 0 || (check -= dt) > 0) return;
    check = 1;
    camera.getWorldDirection(dir);
    const n = G.npcs.find((q) => fair(q) && seen(q));
    if (n && Math.random() < .07) start(n);
  }
  return { update, stop, start, get active() { return cur?.v.name || null; }, count: VISIONS.length };
}
