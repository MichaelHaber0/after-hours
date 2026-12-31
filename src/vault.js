/* The Vault: a late-night club with its own dancers (grown-ups in stage outfits), three poles and a rain of bills. */
import * as THREE from 'three';
import { G, mat, textPlane } from './util.js';

export const VAULT = { x: -82, z: 78, w: 20, d: 18, h: 5 };

const PERFORMERS = [
  { name: 'Diamond', skin: '#8d5a3b', hair: '#15100e', style: 'long', suit: '#e8e8f4' },
  { name: 'Nova', skin: '#e8bd9a', hair: '#f0d27a', style: 'tail', suit: '#22d3ee' },
  { name: 'Jade', skin: '#c89468', hair: '#1c2a52', style: 'long', suit: '#2fbf71' },
  { name: 'Sable', skin: '#6b4128', hair: '#2a1a12', style: 'bun', suit: '#b45cff' },
  { name: 'Roxy', skin: '#f1c9a8', hair: '#e8e2da', style: 'tail', suit: '#ff3fa4' },
];
const PATTER = ['The vault is open, baby.', 'Big spender tonight?', 'Watch this spin.', 'Tips keep the lights on.', 'You look like you need a night off.'];

function performer(o) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = mat(o.skin, { rough: .6 }), hair = mat(o.hair, { rough: .5 }), suit = mat(o.suit, { metal: .7, rough: .25, emissive: o.suit, ei: .25 }), tights = mat('#1b1622', { metal: .3, rough: .4 }), boot = mat('#f4f4f8', { metal: .5, rough: .3 });
  const add = (to, geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const n = new THREE.Mesh(geo, m); n.position.set(x, y, z); n.scale.set(sx, sy, sz); n.castShadow = true; to.add(n); return n; };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), ball = new THREE.SphereGeometry(1, 16, 12);
  add(body, cap(.15, .34), suit, 0, 1.19, 0, 1, 1, .8);                       // stage top
  add(body, new THREE.CylinderGeometry(.15, .17, .2, 14), suit, 0, .93, 0);    // shorts
  add(body, new THREE.TorusGeometry(.165, .016, 8, 20).rotateX(Math.PI / 2), mat('#ffd23f', { metal: .9, rough: .2, emissive: '#6a4a00' }), 0, 1.02, 0);
  add(body, cap(.05, .06), skin, 0, 1.52, 0);
  add(body, ball, skin, 0, 1.69, 0, .135, .152, .135);
  for (const s of [-1, 1]) add(body, ball, mat('#14121a'), s * .047, 1.71, .128, .016, .016, .012);
  add(body, new THREE.BoxGeometry(.062, .014, .012), mat('#c22c55'), 0, 1.625, .128);
  add(body, new THREE.SphereGeometry(.152, 16, 10, 0, 7, 0, 1.3), hair, 0, 1.712, -.012);
  if (o.style === 'long') add(body, cap(.12, .28), hair, 0, 1.52, -.11, 1, 1, .45);
  if (o.style === 'tail') add(body, cap(.05, .34), hair, 0, 1.6, -.2).rotation.x = .45;
  if (o.style === 'bun') add(body, ball, hair, 0, 1.88, -.04, .09, .08, .09);
  const limb = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); return p; };
  const arms = [-1, 1].map((s) => { const p = limb(s * .215, 1.39); add(p, cap(.046, .2), skin, 0, -.14, 0); add(p, cap(.038, .24), skin, 0, -.42, 0); add(p, ball, skin, 0, -.6, 0, .05, .05, .05); return p; });
  const legs = [-1, 1].map((s) => { const p = limb(s * .09, .88); add(p, cap(.075, .62), tights, 0, -.4, 0); add(p, cap(.082, .2), boot, 0, -.66, 0); add(p, new THREE.BoxGeometry(.12, .07, .23), boot, 0, -.84, .04); return p; });
  return { g, body, arms, legs, ...o };
}

/* F is the club's frame. spots: [x, y, z, hasPole] in the club's own coordinates */
export function createDancers(scene, F, spots) {
  const acts = spots.map(([x, y, z, pole], i) => {
    const d = performer(PERFORMERS[i]);
    const home = F.p(x, y, z); d.g.position.copy(home); d.g.rotation.y = F.rot; scene.add(d.g);
    const tag = textPlane(d.name, { w: .7, h: .18, color: '#fff', bg: '#2a0f3a', font: 'bold 150px system-ui' });
    tag.position.set(0, 2.14, 0); d.g.add(tag);
    return { ...d, tag, home, pole, phase: i * 1.7 };
  });
  /* bills: a small pool, reused */
  const green = [mat('#7ddc8a', { emissive: '#1d5a2a', side: THREE.DoubleSide }), mat('#c9f5cc', { emissive: '#2a6a35', side: THREE.DoubleSide })];
  const bills = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .08), green[i % 2]); m.visible = false; scene.add(m); return { m, t: 0, v: 0, s: 0 }; });
  let party = 0, said = 0;
  const near = F.p(0, 1, -10);
  function rain() {
    party = 6;
    for (const b of bills) {
      b.m.position.copy(F.p((Math.random() - .5) * 8, 3.2 + Math.random() * 1.6, -11 - Math.random() * 4)); b.m.visible = true;
      b.t = 0; b.v = .5 + Math.random() * .6; b.s = Math.random() * 6;
    }
  }
  G.hooks.push((dt, t) => {
    if (G.player.pos.distanceTo(near) > 50) return;
    party = Math.max(0, party - dt);
    const fast = party > 0 ? 2.2 : 1;
    for (const a of acts) {
      const [al, ar] = a.arms, [ll, lr] = a.legs, k = t * fast + a.phase;
      if (a.pole) {
        /* round the pole, one hand on it */
        const turn = k * 1.1, r = .42;
        a.g.position.set(a.home.x + Math.cos(turn) * r, a.home.y + Math.max(0, Math.sin(k * .55)) * .55, a.home.z + Math.sin(turn) * r);
        a.g.rotation.y = -turn + Math.PI + .5;
        ar.rotation.set(0, 0, 2.55); al.rotation.set(Math.sin(k * 2) * .5, 0, -1.3 - Math.sin(k) * .6);
        ll.rotation.x = -.5 - Math.sin(k * 1.4) * .5; lr.rotation.x = .25 + Math.sin(k * 1.4) * .25;
        a.body.rotation.z = -.16; a.body.position.y = 0;
      } else {
        a.body.rotation.y = Math.sin(k * 1.6) * .6; a.body.position.y = Math.abs(Math.sin(k * 3)) * .06;
        al.rotation.set(Math.sin(k * 1.5) * .5, 0, -1.5 - Math.sin(k * 3) * .9); ar.rotation.set(Math.sin(k * 1.5 + 2) * .5, 0, 1.5 + Math.sin(k * 3 + 1.4) * .9);
        ll.rotation.x = Math.max(0, Math.sin(k * 3)) * -.3; lr.rotation.x = Math.max(0, -Math.sin(k * 3)) * -.3;
      }
      a.tag.rotation.y = Math.atan2(G.player.pos.x - a.g.position.x, G.player.pos.z - a.g.position.z) - a.g.rotation.y;
    }
    for (const b of bills) {
      if (!b.m.visible) continue;
      b.t += dt; b.m.position.y -= b.v * dt; b.m.position.x += Math.sin(b.t * 3 + b.s) * dt * .35;
      b.m.rotation.set(Math.sin(b.t * 4 + b.s), b.t * 2 + b.s, Math.cos(b.t * 3 + b.s) * .6);
      if (b.m.position.y < F.p(0, .1, 0).y) b.m.position.y = F.p(0, .1, 0).y;
      if (b.t > 7) b.m.visible = false;
    }
    said -= dt;
  });
  return {
    rain,
    chat() { const a = acts[Math.floor(Math.random() * acts.length)]; G.ui.toast(`${a.name}: "${PATTER[Math.floor(Math.random() * PATTER.length)]}"`); },
    tip(cost) {
      if (G.s.cash < cost) return G.ui.toast(`You need $${cost}.`);
      G.s.cash -= cost; G.audio.play('cash'); rain(); G.api.save();
      G.ui.toast(['The whole Vault cheers.', 'Nova does a double spin for that one.', 'Big spender! The DJ shouts you out.', 'Money everywhere. Diamond blows you a kiss.'][Math.floor(Math.random() * 4)]);
    },
  };
}
