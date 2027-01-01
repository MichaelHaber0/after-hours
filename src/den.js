/* Things to do down in your basement: a grow closet, a claw machine, darts, a hot tub, a jukebox,
   a drum kit, a fridge and a mirror ball. */
import * as THREE from 'three';
import { G, V, rr, pick } from './util.js';
import { BASEMENT } from './world.js';
import { give } from './sim.js';
import { ITEM } from './catalog.js';

const PRIZES = ['water', 'choc', 'chips', 'volt', 'rugelach', 'pogopops', 'flipflops', 'stretchtaffy', 'fastfizz', 'fireworks'];
const CROP = ['flipflops', 'dreamfloat', 'pogopops', 'pancakesyrup', 'lookinglozenge'];
const BX = BASEMENT.x, BZ = BASEMENT.z;

export function createDen({ scene, player, ui, audio, addSolid, save }) {
  const group = new THREE.Group(); group.position.set(BX, 0, BZ); scene.add(group);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); group.add(o); return o; };
  const box = (x, y, z, w, h, d, m, solid) => { if (solid) addSolid({ x0: BX + x - w / 2, x1: BX + x + w / 2, z0: BZ + z - d / 2, z1: BZ + z + d / 2, y0: y - h / 2, y1: y + h / 2 }); return add(new THREE.BoxGeometry(w, h, d), m, x, y, z); };
  const use = (x, y, z, label, act, r = 2) => G.interact.push({ pos: V(BX + x, y, BZ + z), r, label: typeof label === 'function' ? label : () => label, act });

  /* mirror ball */
  const ball = add(new THREE.IcosahedronGeometry(.34, 1), mat('#dfe6f2', { metalness: 1, roughness: .15, flatShading: true }), 0, 2.85, 1.5);
  const specks = Array.from({ length: 36 }, (_, i) => add(new THREE.CircleGeometry(.07, 8), glow(['#ff4fa3', '#41e0ff', '#ffd23f', '#8aff5a'][i % 4]), 0, .06, 0));
  for (const s of specks) s.rotation.x = -Math.PI / 2;
  let party = false, beat = 0, step = 0;
  box(-6.3, .75, 5.6, .9, 1.5, .5, mat('#7a1f2e'), true); box(-6.3, 1.2, 5.33, .66, .34, .02, glow('#ffd23f')); box(-6.3, .72, 5.33, .66, .4, .02, glow('#41e0ff'));
  use(-6.3, 1.1, 5, () => (party ? 'Stop the jukebox' : 'Start the jukebox'), () => { party = !party; audio.init(); ui.toast(party ? 'The basement is now a club.' : 'Quiet again.'); });

  /* grow closet */
  box(-6.6, 1.1, -4.4, 2.2, .06, 1.6, mat('#2a2a30')); for (const x of [-7.7, -5.5]) box(x, 1.1, -5.15, .06, 2.2, .06, mat('#c9ccd4'));
  box(-6.6, 2.2, -4.9, 2.2, .08, .6, glow('#d06bff')); box(-6.6, .5, -4.4, 2.2, 1, 1.5, mat('#3a2c22'), true);
  const shrooms = [];
  for (let i = 0; i < 8; i++) { const x = -7.4 + (i % 4) * .53, z = -4.75 + Math.floor(i / 4) * .6, g = new THREE.Group(); g.position.set(x, 1.13, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, .22, 8), mat('#efe6d2')); stem.position.y = .11;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 6, 0, 6.3, 0, 1.6), mat(['#ff5ab0', '#41e0ff', '#ffd23f', '#8aff5a'][i % 4], { emissive: '#331133' })); cap.position.y = .2;
    g.add(stem, cap); group.add(g); shrooms.push(g); }
  let grown = 1;
  use(-6.6, 1.3, -3.4, () => (grown >= 1 ? 'Harvest your grow closet' : `Still growing (${Math.round(grown * 100)}%)`), () => {
    if (grown < 1) return ui.toast('Give it a little longer.');
    const id = pick(CROP); give(id); give(id); grown = 0; audio.play('pickup'); ui.toast(`You picked 2 × ${ITEM[id].name}.`); save();
  });

  /* claw machine */
  box(5, .45, 3.4, 1.1, .9, 1.1, mat('#c2185b'), true); for (const [x, z] of [[-.52, -.52], [.52, -.52], [-.52, .52], [.52, .52]]) box(5 + x, 1.5, 3.4 + z, .06, 1.2, .06, mat('#e8e9ee'));
  box(5, 2.18, 3.4, 1.14, .16, 1.14, mat('#c2185b')); box(5, 2.34, 2.84, .9, .2, .03, glow('#ffd23f'));
  for (let i = 0; i < 22; i++) add(new THREE.SphereGeometry(.1, 8, 6), mat(pick(['#ff4fa3', '#41e0ff', '#ffd23f', '#8aff5a', '#b05cff'])), 5 + rr(-.38, .38), 1 + rr(0, .12), 3.4 + rr(-.38, .38));
  const claw = new THREE.Group(); claw.position.set(5, 1.95, 3.4); group.add(claw);
  for (const a of [0, 2.1, 4.2]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .2, 6), mat('#c9ccd4', { metalness: .9 })); f.position.set(Math.cos(a) * .06, -.08, Math.sin(a) * .06); f.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); claw.add(f); }
  let grab = 0;
  use(5, 1.2, 2.9, 'Play the claw machine ($5)', () => {
    if (grab > 0) return; if (G.s.cash < 5) return ui.toast('You need $5.');
    G.s.cash -= 5; grab = 2.4; audio.play('cash');
  });

  /* darts */
  const rings = [['#111111', .34], ['#f1ead8', .27], ['#c1121f', .2], ['#1f7a3a', .12], ['#ffd23f', .05]];
  rings.forEach(([c, r], i) => { const d = add(new THREE.CircleGeometry(r, 24), mat(c), -1.4, 1.75, 5.98 - i * .004); d.rotation.y = Math.PI; });
  const dart = add(new THREE.ConeGeometry(.025, .2, 8), glow('#41e0ff'), -1.4, 1.75, 5.9); dart.rotation.x = Math.PI / 2; dart.visible = false;
  let darts = 0, score = 0;
  use(-1.4, 1.6, 4.4, () => (darts ? `Throw dart ${darts + 1} of 3 (score ${score})` : 'Play darts ($10, beat 100 for $30)'), () => {
    if (!darts) { if (G.s.cash < 10) return ui.toast('You need $10.'); G.s.cash -= 10; score = 0; }
    const wild = 1 + (G.s.active.length ? 1.2 : 0), r = Math.abs(rr(-.22, .22) + rr(-.22, .22)) * wild, a = rr(0, 6.28);
    const pts = r < .05 ? 100 : r < .12 ? 60 : r < .2 ? 40 : r < .27 ? 20 : r < .34 ? 10 : 0;
    dart.position.set(-1.4 + Math.cos(a) * r, 1.75 + Math.sin(a) * r, 5.9); dart.visible = true; audio.play('click'); score += pts; darts++;
    ui.toast(pts === 100 ? 'BULLSEYE! +100' : `+${pts}`);
    if (darts === 3) { darts = 0; if (score > 100) { G.s.cash += 30; audio.play('cash'); ui.toast(`${score} points. You win $30!`); } else ui.toast(`${score} points. Not this time.`); save(); }
  }, 2.4);

  /* hot tub */
  const tub = add(new THREE.CylinderGeometry(1.25, 1.25, .7, 28, 1, true), mat('#8a5a3a', { side: THREE.DoubleSide }), 1.2, .35, 3.6);
  add(new THREE.TorusGeometry(1.25, .09, 8, 32), mat('#e8e4da'), 1.2, .7, 3.6).rotation.x = Math.PI / 2;
  const water = add(new THREE.CircleGeometry(1.2, 28), mat('#3fc8e8', { transparent: true, opacity: .75, emissive: '#0a4a5a' }), 1.2, .58, 3.6); water.rotation.x = -Math.PI / 2;
  const bubbles = Array.from({ length: 24 }, () => add(new THREE.SphereGeometry(.04, 6, 4), glow('#e8fbff'), 1.2, .6, 3.6));
  let soak = 0;
  addSolid({ x0: BX + .2, x1: BX + 2.2, z0: BZ + 2.6, z1: BZ + 4.6, y0: 0, y1: .7 });
  use(1.2, .9, 3, 'Soak in the hot tub', () => { soak = 8; audio.play('drink'); ui.toast('Ahhhh. Stay close to the tub and feel it work.'); });

  /* drum kit */
  for (const [x, z, r, h] of [[-3.6, 4.6, .42, .45], [-4.5, 4.3, .25, .25], [-2.8, 4.3, .25, .25]]) { add(new THREE.CylinderGeometry(r, r, h, 18), mat('#b3122e', { metalness: .4 }), x, .55, z); add(new THREE.CylinderGeometry(r + .02, r + .02, .03, 18), mat('#f1ead8'), x, .56 + h / 2, z); }
  for (const x of [-4.9, -2.3]) { box(x, .65, 4.7, .03, 1.3, .03, mat('#c9ccd4')); add(new THREE.CylinderGeometry(.32, .32, .015, 20), mat('#e8b423', { metalness: .9, roughness: .3 }), x, 1.3, 4.7); }
  addSolid({ x0: BX - 4.9, x1: BX - 2.3, z0: BZ + 4.1, z1: BZ + 5.1, y0: 0, y1: 1 });
  use(-3.6, 1, 3.6, 'Hit the drums', () => { audio.init(); audio.play(pick(['punch', 'click', 'shotgun', 'swing', 'crash'])); });

  /* mini fridge */
  box(7.45, .55, 2, .8, 1.1, .9, mat('#c9ccd4', { metalness: .6, roughness: .3 }), true); box(7.03, .75, 1.75, .04, .4, .05, mat('#222228'));
  let cold = 0;
  use(7, .9, 2, 'Grab a cold one (free)', () => { if (cold > 0) return ui.toast('The fridge is restocking.'); cold = 30; const id = pick(['water', 'volt', 'fizz_cherry']); give(id); audio.play('pickup'); ui.toast(`One ${ITEM[id].name}.`); });

  function update(dt, t) {
    grown = Math.min(1, grown + dt / 120); cold = Math.max(0, cold - dt);
    shrooms.forEach((s) => s.scale.setScalar(.15 + .85 * grown));
    ball.rotation.y = t * .8;
    specks.forEach((s, i) => { const a = i * 1.7 + t * (party ? 1.6 : .2), r = 1.2 + (i % 9) * .5; s.visible = party; s.position.set(Math.cos(a) * r * 1.3, .06, 1 + Math.sin(a) * r * .8); });
    const near = Math.abs(player.pos.x - BX) < 9 && Math.abs(player.pos.z - BZ) < 7;
    if (!near) party = false;
    if (party && (beat -= dt) <= 0) { beat = .25; step = (step + 1) % 8; if (step % 2 === 0) audio.play('punch'); else if (step === 3 || step === 7) audio.play('click'); }
    if (grab > 0) {
      grab -= dt; claw.position.y = 1.95 - Math.sin(Math.min(1, (2.4 - grab) / 2.4) * Math.PI) * .7; claw.position.x = 5 + Math.sin(grab * 4) * .25;
      if (grab <= 0) {
        claw.position.set(5, 1.95, 3.4);
        if (Math.random() < .45) { const id = pick(PRIZES); give(id); audio.play('cash'); ui.toast(`The claw actually held on: ${ITEM[id].name}!`); save(); }
        else { audio.play('no'); ui.toast('It slipped. Of course it did.'); }
      }
    }
    bubbles.forEach((b, i) => { const a = i * 2.4, r = (i % 6) * .18 + .1; b.position.set(1.2 + Math.cos(a) * r, .58 + ((t * .5 + i * .13) % .2), 3.6 + Math.sin(a) * r); });
    if (soak > 0) { soak -= dt; if (Math.hypot(player.pos.x - BX - 1.2, player.pos.z - BZ - 3.6) < 2.4) { G.s.stats.health = Math.min(200, G.s.stats.health + dt * 14); G.s.stats.stamina = Math.min(G.staminaMax || 100, G.s.stats.stamina + dt * 20); } }
  }
  return { update };
}
