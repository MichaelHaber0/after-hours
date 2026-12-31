/* The Hob Monster, who helps himself to your pockets, and Momo, a shaggy lakeside giant who likes fish.
   Like the other regulars they are not in the crowd list, so fists and bullets pass straight through. */
import * as THREE from 'three';
import { G, V, rr, pick } from './util.js';
import { height, LAKE } from './world.js';
import { NODES, route, nearestNode } from './npc.js';
import { std, put, box, ball, tube, label } from './pals.js';
import { ITEM } from './catalog.js';
import { give, take } from './sim.js';

export function createCritters({ scene, player, audio, ui, bubble, hits, save, safe, grabbable }) {
  const dist = (g) => Math.hypot(g.position.x - player.pos.x, g.position.z - player.pos.z);
  const free = (x, z) => height(x, z) > -.35 && !hits(x, z, .45, height(x, z) + .4, height(x, z) + 1.6).length;
  function step(g, tx, tz, speed, dt) {
    const p = g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < .5) return false;
    const s = Math.min(speed * dt, d); let moved = false;
    for (const [sx, sz] of [[dx / d * s, 0], [0, dz / d * s]]) if (Math.abs(sx + sz) > s * .08 && free(p.x + sx, p.z + sz)) { p.x += sx; p.z += sz; moved = true; }
    p.y = Math.max(0, height(p.x, p.z));
    let a = Math.atan2(dx, dz) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 6);
    return moved;
  }
  const trial = (key, text) => { G.s.trials ||= {}; if (!G.s.trials[key]) { G.s.trials[key] = 1; save(); ui.toast(text); } };
  const use = (o, r, lift, label, act) => { const it = { pos: V(), r, label, act }; G.interact.push(it); o.it = it; o.lift = lift; };
  const follow = (o) => o.it.pos.set(o.g.position.x, o.g.position.y + o.lift, o.g.position.z);

  /* ---------- the Hob Monster ---------- */
  const hob = { name: 'Hob Monster', g: new THREE.Group(), loot: null, rest: 20, hp: 0, wait: 3, path: null, node: null };
  { const skin = std('#56682f', { roughness: .9 }), dark = std('#2f3a1c'), hair = std('#24160c', { roughness: 1 }), eye = std('#ffe14d', { emissive: '#ffd000', emissiveIntensity: 1.6 }), tooth = std('#f2ead0'), sack = std('#8a6a3a', { roughness: 1 });
    const body = new THREE.Group(); hob.g.add(body); hob.body = body;
    put(body, ball(.46), skin, 0, 1.05, 0).scale.set(1, 1.15, .85);
    put(body, ball(.34), skin, 0, 1.66, .22);
    for (const s of [-1, 1]) {
      const ear = put(body, new THREE.ConeGeometry(.1, .5, 8), skin, s * .44, 1.78, .14); ear.rotation.z = s * -1.25;
      put(body, ball(.055), eye, s * .13, 1.74, .52); put(body, ball(.02), std('#111111'), s * .13, 1.74, .575);
      put(body, box(.17, .05, .08), dark, s * .13, 1.83, .5).rotation.z = s * .35;
      put(body, new THREE.ConeGeometry(.028, .1, 6), tooth, s * .09, 1.53, .53);
    }
    put(body, new THREE.ConeGeometry(.08, .34, 8), skin, 0, 1.64, .66).rotation.x = 1.9;
    put(body, box(.3, .05, .06), dark, 0, 1.49, .5);
    for (let i = 0; i < 40; i++) { const a = rr(0, 6.28), y = rr(1.1, 1.98), r = y > 1.55 ? .33 : .44; if (y > 1.55 && Math.sin(a) > .3) continue; put(body, new THREE.ConeGeometry(.045, .2, 5), hair, Math.cos(a) * r, y, Math.sin(a) * r * .8 + (y > 1.55 ? .16 : 0)); }
    const limb = (x, y, len, r) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); put(p, tube(r, len, r * .7), skin, 0, -len / 2, 0); put(p, ball(r * 1.5), dark, 0, -len, .03); return p; };
    hob.arms = [-1, 1].map((s) => limb(s * .5, 1.38, 1.12, .1)); hob.legs = [-1, 1].map((s) => limb(s * .21, .66, .6, .13));
    hob.bag = put(body, ball(.36), sack, 0, 1.25, -.52); hob.bag.scale.set(1, 1.15, .85); put(hob.bag, tube(.09, .2), sack, 0, .38, 0);
    hob.g.add(label('Hob Monster', '#c8ff6a', 2.5, 2.2)); hob.g.scale.setScalar(1.15); }
  hob.g.position.set(-30, 0, 30); scene.add(hob.g);

  function steal() {
    const cash = Math.min(G.s.cash, Math.round(rr(25, 80)));
    const ids = Object.keys(G.s.inv).filter((k) => !ITEM[k].keep);
    const id = ids.length && Math.random() < .6 ? pick(ids) : null;
    if (!cash && !id) { bubble(hob, 'Empty pockets?! Hob is insulted.'); hob.rest = 40; return; }
    G.s.cash -= cash; if (id) take(id);
    hob.loot = { cash, id }; hob.hp = 3; hob.fled = 0; save(); audio.play('no');
    bubble(hob, 'MINE! All mine!');
    ui.toast(`The Hob Monster grabbed ${cash ? '$' + cash : ''}${cash && id ? ' and ' : ''}${id ? 'your ' + ITEM[id].name : ''}. Chase him and smack him (E)!`);
  }
  function smack() {
    if (!hob.loot) { bubble(hob, pick(['Hob did nothing. Yet.', 'Shiny? You got shiny?', 'Go away, soft one.'])); return; }
    audio.play('pickup'); hob.hp--; hob.body.rotation.z = .5;
    if (hob.hp > 0) return bubble(hob, pick(['OW!', 'Hob bites!', 'No! Mine!']));
    const { cash, id } = hob.loot; G.s.cash += cash + 20; if (id) give(id);
    hob.loot = null; hob.rest = 90; save(); audio.play('cash'); bubble(hob, 'Fine! Take it! Take it all!');
    ui.toast('You got your stuff back, plus $20 from the bottom of his sack.');
    trial('hob', 'Trial complete: you stood up to a thief.');
  }
  use(hob, 3.4, 1.5, () => (hob.loot ? `Smack the Hob Monster (${hob.hp} left)` : 'Poke the Hob Monster'), smack);

  /* ---------- Momo ---------- */
  const momo = { name: 'Momo', g: new THREE.Group(), follow: 0, wait: 2, to: [-148, 36] };
  { const fur = std('#d8d0c4', { roughness: 1 }), shade = std('#a89e90', { roughness: 1 }), eye = std('#ff9a3a', { emissive: '#ff7a10', emissiveIntensity: 1.8 }), pad = std('#4a3a34');
    const body = new THREE.Group(); momo.g.add(body); momo.body = body;
    put(body, ball(.6), fur, 0, 1.3, 0).scale.set(1, 1.25, .9);
    put(body, ball(.46), fur, 0, 2.18, .06);
    for (let i = 0; i < 150; i++) { const head = i % 3 === 0, a = rr(0, 6.28), v = rr(-.8, 1), c = Math.sqrt(Math.max(0, 1 - v * v)), r = head ? .46 : .6, y = head ? 2.18 : 1.3;
      if (head && Math.sin(a) > .55 && v < .35) continue;
      const t = put(body, new THREE.ConeGeometry(.06, .3, 5), i % 4 ? fur : shade, Math.cos(a) * c * r, y + v * r * (head ? 1 : 1.25), Math.sin(a) * c * r * .9 + (head ? .06 : 0)); t.rotation.set(Math.PI + rr(-.3, .3), 0, rr(-.3, .3)); }
    for (const s of [-1, 1]) { put(body, ball(.07), eye, s * .15, 2.2, .47); put(body, ball(.028), std('#111111'), s * .15, 2.2, .532);
      for (let i = 0; i < 4; i++) put(body, new THREE.ConeGeometry(.04, .24, 5), fur, s * (.07 + i * .06), 2.4, .46).rotation.x = 2.7; }
    put(body, ball(.07), pad, 0, 2.05, .52);
    const limb = (x, y, len, r, foot) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); put(p, tube(r, len, r * .9), fur, 0, -len / 2, 0); put(p, foot ? box(.34, .16, .5) : ball(r * 1.25), foot ? pad : shade, 0, -len, foot ? .1 : 0); return p; };
    momo.arms = [-1, 1].map((s) => limb(s * .64, 1.75, .95, .17)); momo.legs = [-1, 1].map((s) => limb(s * .28, .68, .6, .2, true));
    momo.g.add(label('Momo', '#ffd0a0', 3.1, 1.6)); }
  momo.g.position.set(-148, Math.max(0, height(-148, 36)), 36); scene.add(momo.g);
  const fishId = () => Object.keys(G.s.inv).find((k) => ITEM[k].cat === 'Fish' && ITEM[k].id !== 'oldboot');
  use(momo, 3.8, 1.9, () => (fishId() ? `Give Momo your ${ITEM[fishId()].name}` : 'Pet Momo'), () => {
    const id = fishId();
    if (!id) { bubble(momo, pick(['Mmmrrrroo.', '...hungry. Fish?', 'Momo likes the lake.'])); return; }
    const it = ITEM[id]; take(id); const pay = it.price * 2; G.s.cash += pay; G.s.stats.health = Math.min(200, G.s.stats.health + 40);
    momo.follow = 90; save(); audio.play('cash'); bubble(momo, 'MMMRRRROOO!!');
    ui.toast(`Momo hugs you (+40 health) and coughs up $${pay}. She will follow you for a bit.`);
    trial('momo', 'Trial complete: you fed a hungry soul.');
  });

  function swing(o, t, moving, amp, rate) { const a = moving ? Math.sin(t * rate) * amp : 0; o.legs.forEach((l, i) => (l.rotation.x = a * (i ? -1 : 1))); o.arms.forEach((l, i) => (l.rotation.x = a * (i ? 1 : -1))); }

  function update(dt, t) {
    if (dt <= 0) return;
    const d = dist(hob.g), p = hob.g.position; let moving = false;
    hob.rest -= dt; hob.body.rotation.z *= Math.max(0, 1 - dt * 4); hob.bag.scale.setScalar(hob.loot ? 1.4 : 1);
    if (hob.loot) {
      /* run away from you, but he has to stop for breath so he can be caught */
      const tired = (t % 6) > 4;
      if (d < 22) moving = step(hob.g, p.x + (p.x - player.pos.x), p.z + (p.z - player.pos.z), tired ? 2 : 6.2, dt) || step(hob.g, p.x + (p.z - player.pos.z), p.z - (p.x - player.pos.x), 5, dt);
      if ((hob.fled += dt) > 75) { hob.loot = null; hob.rest = 90; ui.toast('The Hob Monster got away with your stuff.'); }
    } else if (hob.rest <= 0 && d < 16 && grabbable() && !safe(player.pos.x, player.pos.z)) {
      moving = step(hob.g, player.pos.x, player.pos.z, 4.4, dt);
      if (d < 1.6 && Math.abs(p.y - player.pos.y) < 1.5) steal();
      else if (!moving) hob.rest = 8;
    } else {
      if (!hob.path?.length) { hob.node ||= nearestNode(p.x, p.z); hob.path = route(hob.node, pick(Object.keys(NODES))); }
      if (hob.path?.length) { const [x, z] = NODES[hob.path[0]], dx = x - p.x, dz = z - p.z, m = Math.hypot(dx, dz), s = 1.5 * dt;
        if (m <= s + .05) hob.node = hob.path.shift(); else { p.x += dx / m * s; p.z += dz / m * s; p.y = Math.max(0, height(p.x, p.z)); hob.g.rotation.y = Math.atan2(dx, dz); moving = true; } }
    }
    swing(hob, t, moving, .7, 9); follow(hob); hob.g.visible = d < 90;
    if (hob.g.visible && d < 11 && !hob.loot && (hob.wait -= dt) <= 0) { hob.wait = rr(6, 12); bubble(hob, pick(['Heh heh heh.', 'Hob smells coins.', 'Pockets! Lovely pockets!', 'Hob is just walking. Totally.'])); }

    const md = dist(momo.g), mp = momo.g.position; let walking = false;
    if (momo.follow > 0) {
      momo.follow -= dt;
      if (md > 40) mp.set(player.pos.x + 3, Math.max(0, height(player.pos.x + 3, player.pos.z)), player.pos.z);
      else if (md > 3.2) walking = step(momo.g, player.pos.x, player.pos.z, md > 9 ? 7 : 3, dt);
      if (momo.follow <= 0) { momo.to = [-148, 36]; momo.g.position.set(-148, Math.max(0, height(-148, 36)), 36); }
    } else {
      walking = step(momo.g, momo.to[0], momo.to[1], 1.1, dt);
      if (!walking && (momo.wait -= dt) <= 0) { momo.wait = rr(3, 9); const a = rr(-.8, .8), r = LAKE.r + rr(5, 9); momo.to = [LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r]; }
    }
    swing(momo, t, walking, .4, 4); momo.arms.forEach((a, i) => { if (!walking) a.rotation.z = (i ? 1 : -1) * (.12 + Math.sin(t * 1.3) * .05); });
    follow(momo); momo.g.visible = md < 110;
  }
  const marks = () => [{ x: hob.g.position.x, z: hob.g.position.z, ch: 'H', color: '#c8ff6a', label: 'Hob Monster' }, { x: momo.g.position.x, z: momo.g.position.z, ch: 'Mo', color: '#ffd0a0', label: 'Momo' }];
  return { update, marks, hob, momo, steal };
}
