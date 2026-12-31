/* Pip. Very short, very loud, faster than you, and he goes low. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { height } from './world.js';

const YELL = ['I ATE A WHOLE STAPLER!', 'MY UNCLE IS A TRAFFIC CONE!', 'NOBODY TELL THE GEESE!', 'I\'M THE MAYOR NOW! SINCE LUNCH!', 'WHO PUT THE SKY UP THERE?!', 'BEANS! BEANS! BEANS!', 'I OWE A RACCOON MONEY!', 'MY KNEES ARE RENTALS!', 'I CAN SMELL TUESDAY!', 'HONK IF YOU\'RE A SANDWICH!', 'THE FLOOR IS GOSSIPING!', 'I BIT A CLOUD ONCE!'];
const CHARGE = ['HEY. HEY YOU.', 'I\'VE GOT A SURPRISE!', 'EYE LEVEL! I SEE YOU AT EYE LEVEL!', 'DON\'T MOVE! ...PERFECT.'];
const OUCH = ['OW! MY WHOLE ONE FOOT OF BODY!', 'WORTH IT!', 'YOU HIT LIKE A PAMPHLET!', 'I\'M TELLING THE GEESE!'];

function build() {
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
  const g = new THREE.Group(), put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const skin = std('#a8e06a'), shirt = std('#ff5fd2'), dark = std('#1a1a1a');
  put(new THREE.SphereGeometry(.17, 16, 12), shirt, 0, .34, 0);
  const head = new THREE.Group(); head.position.set(0, .66, 0); g.add(head);
  put(new THREE.SphereGeometry(.25, 20, 16), skin, 0, 0, 0, head);
  for (const [s, r] of [[-1, .105], [1, .06]]) { put(new THREE.SphereGeometry(r, 14, 10), std('#ffffff'), s * .1, .06, .2, head); put(new THREE.SphereGeometry(r * .4, 8, 6), dark, s * .1, .06, .2 + r * .92, head); }
  put(new THREE.BoxGeometry(.24, .07, .04), dark, 0, -.11, .22, head);
  put(new THREE.BoxGeometry(.04, .05, .02), std('#ffffff'), -.04, -.09, .245, head);
  put(new THREE.BoxGeometry(.07, .1, .02), std('#ff3a5c'), .04, -.16, .24, head);
  for (const s of [-1, 1]) put(new THREE.ConeGeometry(.07, .26, 8), skin, s * .3, .03, 0, head).rotation.z = -s * 1.35;
  for (let i = 0; i < 6; i++) put(new THREE.ConeGeometry(.05, rr(.16, .3), 6), std('#ff8a18', { emissive: '#5a2200' }), 0, .28 - Math.abs(i - 2.5) * .025, .14 - i * .065, head).rotation.x = -(i - 2) * .2;
  const limb = (x, y, len, m, tip) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); put(new THREE.CylinderGeometry(.035, .03, len, 8), m, 0, -len / 2, 0, p); put(new THREE.SphereGeometry(.06, 10, 8), tip, 0, -len, .02, p); return p; };
  const arms = [-1, 1].map((s) => limb(s * .19, .42, .26, skin, skin)), legs = [-1, 1].map((s) => limb(s * .08, .22, .19, std('#3a4ad0'), std('#d62828')));
  return { g, head, arms, legs };
}

export function createImp({ scene, player, hits, ui, audio, fight, bubble, free }) {
  const me = build(); me.g.position.set(12, 0, 5); scene.add(me.g);
  let goal = V(30, 0, 4), mode = 'roam', t = 0, next = rr(50, 90), yell = 2, swing = 0, clock = 0;
  const p = me.g.position;
  const dist = () => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
  const inTown = (x, z) => x > -120 && x < 140 && z > -55 && z < 40;
  const open = (x, z) => height(x, z) > -.5 && !hits(x, z, .2, height(x, z) + .2, height(x, z) + .9).length;
  function retarget(near) {
    for (let i = 0; i < 20; i++) {
      const c = near && inTown(player.pos.x, player.pos.z) ? player.pos : p, x = c.x + rr(-14, 14), z = c.z + rr(-10, 10);
      if (inTown(x, z) && open(x, z)) { goal.set(x, 0, z); return; }
    }
    goal.set(rr(-60, 60), 0, rr(-4, 4));
  }
  /* run toward a point; returns false when a wall is in the way */
  function run(x, z, speed, dt) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, nx = p.x + dx / d * Math.min(d, speed * dt), nz = p.z + dz / d * Math.min(d, speed * dt);
    if (!open(nx, nz)) return false;
    p.set(nx, height(nx, nz), nz); me.g.rotation.y = Math.atan2(dx, dz); return true;
  }
  function hit() {
    if (dist() > 2.2) return false;
    bubble({ g: me.g }, pick(OUCH)); audio.play('quack'); mode = 'flee'; t = 4; next = rr(60, 130);
    const a = Math.atan2(p.x - player.pos.x, p.z - player.pos.z); goal.set(p.x + Math.sin(a) * 18, 0, p.z + Math.cos(a) * 18);
    return true;
  }
  function update(dt) {
    clock += dt; swing = Math.max(0, swing - dt);
    const d = dist(), ok = free();
    me.g.visible = d < 90;
    if (ok) next -= dt;
    if (mode === 'roam') {
      if (next <= 0 && ok) {
        /* if he's nowhere near, he turns up just out of sight behind you */
        if (d > 14) for (const off of [0, .7, -.7, 1.6, -1.6, 2.4]) { const a = player.yaw + off, x = player.pos.x + Math.sin(a) * 9, z = player.pos.z + Math.cos(a) * 9; if (open(x, z)) { p.set(x, height(x, z), z); break; } }
        if (dist() <= 14) { mode = 'charge'; t = 6; bubble({ g: me.g }, pick(CHARGE)); audio.play('quack'); } else next = 8;
      } else if (Math.hypot(goal.x - p.x, goal.z - p.z) < .5 || !run(goal.x, goal.z, 5.5, dt)) retarget(Math.random() < .45);
    } else if (mode === 'charge') {
      t -= dt;
      if (!ok || t <= 0) { mode = 'roam'; next = rr(20, 40); }
      else if (dist() < .9) { swing = .5; mode = 'gloat'; t = 2.5; next = rr(90, 180); audio.play('boing'); audio.play('punch'); fight.lowBlow(p, '🥜 PIP PUNCHED YOU RIGHT IN THE BEANS. You fold like a lawn chair.'); bubble({ g: me.g }, pick(['BEANS!!!', 'DIRECT HIT!', 'HEEHEEHOOHOO!', 'THAT ONE\'S FOR THE GEESE!'])); }
      else if (!run(player.pos.x, player.pos.z, 8.5, dt)) { mode = 'roam'; next = 10; retarget(false); }
    } else {
      t -= dt;
      if (mode === 'flee') run(goal.x, goal.z, 9, dt);
      if (t <= 0) { mode = 'roam'; retarget(false); }
    }
    if (d < 26 && (yell -= dt) <= 0 && mode === 'roam') { yell = rr(3.5, 6); bubble({ g: me.g }, pick(YELL)); if (d < 12) audio.play('chirp'); }
    const w = clock * (mode === 'gloat' ? 9 : 17);
    me.legs[0].rotation.x = Math.sin(w) * .9; me.legs[1].rotation.x = -me.legs[0].rotation.x;
    me.arms.forEach((a, i) => a.rotation.set(Math.sin(w + i * 3) * .5, 0, (i ? 1 : -1) * (2.3 + Math.sin(w * .7 + i) * .7)));
    if (swing > 0) me.arms[1].rotation.set(-1.5, 0, 0);
    if (mode === 'gloat') me.g.position.y = height(p.x, p.z) + Math.abs(Math.sin(clock * 9)) * .3;
    me.head.rotation.set(Math.sin(clock * 7) * .12, Math.sin(clock * 3.3) * .35, Math.sin(clock * 5) * .15);
  }
  G.imp = { pos: p };
  return { update, hit, pos: p, charge: () => { next = 0; }, get mode() { return mode; } };
}
