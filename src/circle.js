/* The other unlabelled one: strangers come up out of the ground, stand round you, and it gets worse. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { figure } from './npc.js';
import { thing, animateForm, THING_NAMES } from './forms.js';
import { height } from './world.js';

const SAY = ['We know.', 'You dropped your shadow.', 'Say the word. Not that one.', 'I am your Tuesday.', 'The soup remembers.', 'Blink twice if you are a chair.', 'Your left knee is lying.', 'We voted. You won. Nobody wins.', 'Who let you have eyebrows?', 'The moon owes me six dollars.', 'Don\'t look up.', 'Look up.', 'It was always the raccoon.', 'You were a lamp, last time.', 'Shhh. The floor is listening.'];
const N = 14, LONG = 42;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export function createCircle({ scene, player, ui, audio, bubble }) {
  let cur = null, pending = 0;
  const BEATS = [
    [0, 'Somebody is coming up through the ground.', 'abstract'], [7, 'They have started walking sideways.', 'robot'], [13, 'Gravity is optional for them.', 'whoosh'],
    [18, 'It is raining frogs. Small polite ones.', 'quack'], [24, 'THEY ARE LEANING IN.', 'abstract'], [30, 'Everyone is furniture now.', 'boing'], [36, 'They all want to say goodbye.', 'chirp'],
  ];
  function start() { if (!cur) { pending = 1.6; ui.toast('The smoke makes a shape. The shape is a circle.'); } }
  function begin() {
    const people = Array.from({ length: N }, (_, i) => { const f = figure(pick(['walker', 'dealer', 'cook', 'guard', 'pharmacist', 'lifeguard', 'bartender'])); scene.add(f.g); return { ...f, a: i / N * Math.PI * 2, size: f.g.scale.x }; });
    const props = people.map(() => { const f = thing(pick(THING_NAMES)); f.g.visible = false; scene.add(f.g); return f; });
    const green = new THREE.MeshStandardMaterial({ color: '#4fdc5a', emissive: '#12501a' }), body = new THREE.SphereGeometry(.16, 10, 8), eye = new THREE.SphereGeometry(.05, 6, 5), white = new THREE.MeshBasicMaterial({ color: '#fff' });
    const frogs = Array.from({ length: 50 }, () => { const g = new THREE.Group(), b = new THREE.Mesh(body, green); b.scale.set(1, .7, 1.2); g.add(b); for (const s of [-1, 1]) { const e = new THREE.Mesh(eye, white); e.position.set(s * .08, .11, .1); g.add(e); } g.visible = false; scene.add(g); return { g, x: rr(-7, 7), z: rr(-7, 7), y: rr(5, 16), sp: rr(3, 6) }; });
    cur = { t: 0, beat: 0, talk: 2, people, props, frogs, at: player.pos.clone() };
    G.eerie = 1;
  }
  function stop() {
    pending = 0; if (!cur) return;
    for (const o of [...cur.people, ...cur.props, ...cur.frogs]) scene.remove(o.g);
    cur = null; G.eerie = 0;
  }
  function update(dt) {
    if (pending > 0 && (pending -= dt) <= 0 && !cur) begin();
    if (!cur) return;
    const c = cur; c.t += dt; const t = c.t;
    if (t >= LONG || c.at.distanceTo(player.pos) > 40) { stop(); ui.toast('Nobody was ever there.'); return; }
    if (BEATS[c.beat] && t >= BEATS[c.beat][0]) { ui.toast(BEATS[c.beat][1]); audio.play(BEATS[c.beat][2]); c.beat++; }
    c.at.lerp(player.pos, Math.min(1, dt * 1.6));
    const rise = smooth(t / 3), leave = smooth((t - (LONG - 3)) / 3), furniture = t > 30 && t < 36;
    const spin = smooth((t - 7) / 2) * Math.max(0, t - 7) * .45 + smooth((t - 36) / 2) * Math.max(0, t - 36) * 1.4;
    const lean = smooth((t - 24) / 3) * (1 - smooth((t - 29) / 1)), r = 3.4 - lean * 1.7;
    const lift = smooth((t - 13) / 2) * (1 - smooth((t - 23) / 1.5));
    c.people.forEach((p, i) => {
      const a = p.a + spin, x = c.at.x + Math.cos(a) * r, z = c.at.z + Math.sin(a) * r, floor = height(x, z);
      const y = floor - (1 - rise + leave) * 2.2 + lift * (1.1 + Math.sin(t * 2.4 + i) * .7) + Math.abs(Math.sin(t * 5 + i)) * (t > 7 ? .12 : 0);
      const face = Math.atan2(player.pos.x - x, player.pos.z - z);
      p.g.visible = !furniture; p.g.position.set(x, y, z); p.g.rotation.set(0, face, 0); p.g.scale.setScalar(p.size * (1 + lean * 1.1));
      p.body.rotation.x = lean * .5;
      const [al, ar] = p.arms, wave = Math.sin(t * 4 + i * .9);
      al.rotation.set(0, 0, -(lift * 2.6 + (t > 36 ? 2.2 + wave * .5 : .06))); ar.rotation.set(0, 0, lift * 2.6 + (t > 36 ? 2.2 - wave * .5 : .06));
      const f = c.props[i]; f.g.visible = furniture;
      if (furniture) { f.g.position.set(x, floor + Math.abs(Math.sin(t * 6 + i)) * .5, z); f.g.rotation.y = face; f.g.scale.setScalar(1.3 / (f.h || 1)); animateForm(f, t + i, true); }
    });
    c.frogs.forEach((f) => {
      f.g.visible = t > 18 && t < 26;
      if (!f.g.visible) return;
      f.y -= f.sp * dt; const x = player.pos.x + f.x, z = player.pos.z + f.z, floor = height(x, z);
      if (f.y < 0) f.y = rr(8, 16);
      f.g.position.set(x, floor + f.y, z); f.g.rotation.y += dt * 3;
    });
    if ((c.talk -= dt) <= 0 && t > 4) { c.talk = rr(.8, 1.5); const who = pick(c.people.filter((p) => p.g.visible)); if (who) bubble(who, t > 36 ? pick(['Same time tomorrow?', 'Bye. Forever. Until lunch.', 'Drive safe. You can\'t drive.']) : pick(SAY)); }
  }
  return { start, update, stop, get active() { return !!cur; } };
}
