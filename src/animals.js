/* The wildlife: birds, dogs and cats around town, bears and gorillas out in the woods, and one blunt sign. */
import * as THREE from 'three';
import { G, rr, pick } from './util.js';
import { height } from './world.js';
import { beast, animateForm } from './forms.js';

const HOMES = {
  dog: [[4, 18], [-30, 8], [46, -8], [-70, 7], [100, 8], [132, 24]],
  cat: [[20, 22], [-44, -8], [70, 8], [-12, -8], [30, 33]],
  bird: [[2, 19], [3, 20], [1, 21], [18, 16], [19, 18], [-34, 8], [-35, 9], [136, -8], [137, -9], [135, -10], [-146, 37], [-145, 38], [58, -8], [-60, -40]],
  bear: [[-176, -24], [-214, 26], [-132, -62]],
  gorilla: [[-188, 76], [-222, -6], [-136, 80]],
};
const COLORS = { dog: ['#a9713c', '#e9e2d0', '#3a2f2a', '#c9a06a'], cat: ['#e08a2e', '#4a4a52', '#efe9df', '#1f1d1d'], bird: ['#3f7fe0', '#d64545', '#8a8f99', '#e8c02a'], bear: ['#6a4326', '#3a2a20'] };
const WILD = ['bear', 'gorilla'];

const DOG_NAMES = ['Biscuit', 'Waffles', 'Tofu', 'Pepper', 'Noodle', 'Ghost'];
export function createAnimals({ scene, player, hits, bubble, audio }) {
  const all = [];
  for (const [kind, spots] of Object.entries(HOMES)) spots.forEach(([x, z], i) => {
    const b = beast(kind, COLORS[kind]?.[i % COLORS[kind].length]);
    b.g.position.set(x, height(x, z), z); b.g.rotation.y = rr(0, 6.28); scene.add(b.g);
    all.push({ b, g: b.g, kind, home: [x, z], to: null, wait: rr(0, 4), cry: rr(2, 12), alarm: 0, air: null, roam: WILD.includes(kind) ? 12 : kind === 'bird' ? 4 : 8 });
  });
  /* dogs can be won over: three pats and they are yours */
  const mine = () => (G.s.dogs ||= {});
  const hearts = [], heartTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '52px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ff4f7a'; x.fillText('♥', 32, 36); return new THREE.CanvasTexture(c); })();
  function love(a, n) {
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false, toneMapped: false })); s.position.copy(a.g.position); s.position.x += rr(-.3, .3); s.position.z += rr(-.3, .3); s.position.y += rr(.6, .9); s.scale.setScalar(.22); scene.add(s); hearts.push({ s, t: -i * .12 }); }
  }
  function pat(a) { love(a, 3); audio.play('bark'); a.happy = 1.6; a.to = null; a.flee = 0; a.play = null; a.turn = 4; }
  function touchDog(a) {
    const d = mine(), name = DOG_NAMES[a.idx];
    if (d[a.idx]) return G.ui.choice(`${name} 🐕`, 'Tail going like a propeller.', [['Good dog (pet)', () => pat(a)], [d[a.idx] === 'stay' ? 'Come on, follow me' : 'Stay here', () => { d[a.idx] = d[a.idx] === 'stay' ? 'follow' : 'stay'; audio.play('bark'); G.ui.toast(d[a.idx] === 'stay' ? `${name} sits and waits.` : `${name} is right behind you.`); }], ['Never mind', null]]);
    pat(a); a.pats = (a.pats || 0) + 1;
    if (a.pats >= 3) { d[a.idx] = 'follow'; love(a, 7); G.ui.toast(`${name} is your dog now. They will follow you anywhere.`); }
    else G.ui.toast(`You pet the dog. ${'♥'.repeat(a.pats)}${'♡'.repeat(3 - a.pats)}`);
  }
  for (const a of all.filter((q) => q.kind === 'dog')) {
    a.idx = all.filter((q) => q.kind === 'dog').indexOf(a);
    G.interact.push({ pos: a.g.position, lift: .45, r: 2.8, label: () => (mine()[a.idx] ? `${DOG_NAMES[a.idx]} (your dog)` : 'Pet the dog'), act: () => touchDog(a) });
  }
  /* your own dog: trots at your side, then tears off around you, then comes back */
  let was = null, pace = 0;
  function follow(a, dt, t, slot) {
    const p = a.g.position, state = mine()[a.idx], me = player.pos;
    a.g.visible = true;
    if (G.driving) { p.copy(G.driving.g.position); a.g.visible = false; return; }
    if (state === 'stay') { a.g.visible = Math.hypot(p.x - me.x, p.z - me.z) < 60; a.g.rotation.x = -.3; animateForm(a.b, t, false); return; }
    a.g.rotation.x = 0;
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), side = slot % 2 ? -1 : 1, row = Math.floor(slot / 2);
    const open = ([x, z]) => free(a, x, z) && free(a, (x + me.x) / 2, (z + me.z) / 2);
    /* beside you, or the other side, or behind if you are squeezing past something */
    const at = (r, f) => [me.x - fz * r + fx * f, me.z + fx * r + fz * f];
    const heel = () => [at(side * 1.2, 1.15 - row * 1.1), at(-side * 1.2, 1.15 - row * 1.1), at(0, -1.2 - row)].find(open) || at(0, -.8);
    const put = ([x, z]) => { p.set(x, Math.max(height(x, z), me.y), z); a.play = null; a.turn = rr(2, 4); };
    let moving = false, dx = 0, dz = 0;
    if (Math.hypot(p.x - me.x, p.z - me.z) > 11) put(heel());
    a.turn = (a.turn ?? rr(1.5, 3)) - dt;
    if (pace > 5.5) { a.play = null; a.turn = Math.max(a.turn, 1); } /* you are running: keep up */
    else if (a.turn <= 0) {
      if (a.play) { a.play = null; a.turn = rr(3, 6); }
      else {
        const spin = Math.random() < .5 ? 1 : -1;
        a.play = Math.random() < .5 ? { lap: Math.atan2(p.z - me.z, p.x - me.x), spin, r: rr(2.2, 3.4) } : { to: null };
        a.turn = rr(3.5, 7); if (Math.random() < .6) { audio.play('bark'); a.happy = 1; }
      }
    }
    if (a.play) {
      const q = a.play; let tx, tz;
      if (q.lap !== undefined) { q.lap += q.spin * dt * 6 / q.r; tx = me.x + Math.cos(q.lap) * q.r; tz = me.z + Math.sin(q.lap) * q.r; }
      else {
        if (!q.to || Math.hypot(me.x + q.to[0] - p.x, me.z + q.to[1] - p.z) < .4) { const ang = player.yaw + rr(-1.9, 1.9), r = rr(2, 6); q.to = [-Math.sin(ang) * r, -Math.cos(ang) * r]; }
        tx = me.x + q.to[0]; tz = me.z + q.to[1];
      }
      const ox = p.x, oz = p.z;
      moving = step(a, tx, tz, q.lap !== undefined ? 8 : 6.5, dt);
      dx = p.x - ox; dz = p.z - oz;
      if (!moving && Math.hypot(tx - p.x, tz - p.z) >= .25) { q.to = null; if (q.lap !== undefined) q.spin = -q.spin; }
    } else {
      const [tx, tz] = heel(), k = Math.min(1, dt * 9);
      dx = (tx - p.x) * k; dz = (tz - p.z) * k; p.x += dx; p.z += dz;
      moving = Math.hypot(tx - p.x, tz - p.z) > .08 || pace > .5;
    }
    if (Math.hypot(dx, dz) > dt * 1.2) a.g.rotation.y = Math.atan2(dx, dz);
    else a.g.rotation.y = a.play ? Math.atan2(me.x - p.x, me.z - p.z) : player.yaw + Math.PI;
    p.y = Math.max(height(p.x, p.z), Math.abs(me.y - p.y) < 30 ? Math.min(me.y, p.y + 6 * dt) : p.y);
    animateForm(a.b, t, moving);
    if (a.happy > 0) { a.happy -= dt; p.y += Math.abs(Math.sin(t * 11)) * .1; }
  }
  const free = (a, x, z) => height(x, z) > -.45 && !hits(x, z, a.b.r, height(x, z) + .25, height(x, z) + Math.max(.5, a.b.h)).length;
  function step(a, tx, tz, speed, dt) {
    const p = a.g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < .25) return false;
    const x = p.x + (dx / d) * speed * dt, z = p.z + (dz / d) * speed * dt; if (!free(a, x, z)) return false;
    p.set(x, height(x, z), z); a.g.rotation.y = Math.atan2(dx, dz); return true;
  }
  const say = (a, i) => { bubble(a, a.b.cry[i ?? Math.floor(Math.random() * a.b.cry.length)]); audio.play(a.b.sound); };

  function bird(a, dt, t, d) {
    const p = a.g.position;
    if (!a.air && d < 4.5) { const away = Math.atan2(p.x - player.pos.x, p.z - player.pos.z) + rr(-.6, .6); a.air = { t: 0, a: away }; }
    if (!a.air) return false;
    const f = a.air; f.t += dt; f.a += dt * .7;
    if (f.t < 6) { p.x += Math.sin(f.a) * 5 * dt; p.z += Math.cos(f.a) * 5 * dt; p.y += (height(p.x, p.z) + 6 - p.y) * Math.min(1, dt); a.g.rotation.y = f.a; }
    else {
      const [hx, hz] = a.home, dx = hx - p.x, dz = hz - p.z, left = Math.hypot(dx, dz), s = Math.min(left, 6 * dt);
      if (left > .2) { p.x += (dx / left) * s; p.z += (dz / left) * s; a.g.rotation.y = Math.atan2(dx, dz); }
      p.y += (height(p.x, p.z) + Math.min(6, left) - p.y) * Math.min(1, dt * 2);
      if (left <= .2 && p.y - height(p.x, p.z) < .2) { p.y = height(p.x, p.z); a.air = null; }
    }
    return true;
  }
  function update(dt, t, real = dt) {
    /* how fast you are going, so your dog knows when to stop messing about and run with you */
    if (was && real > 0) pace += (Math.min(30, Math.hypot(player.pos.x - was[0], player.pos.z - was[1]) / real) - pace) * Math.min(1, real * 6);
    was = [player.pos.x, player.pos.z];
    for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.t += dt; if (h.t < 0) continue; h.s.position.y += dt * .7; h.s.material.opacity = 1 - h.t / 1.2; if (h.t > 1.2) { scene.remove(h.s); h.s.material.dispose(); hearts.splice(i, 1); } }
    let slot = 0;
    for (const a of all) {
      if (a.kind === 'dog' && mine()[a.idx] && !(a.flee > 0)) { follow(a, real, t, slot++); continue; }
      if (a.happy > 0) a.happy -= dt;
      const p = a.g.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z), wild = WILD.includes(a.kind);
      a.g.visible = d < (wild ? 80 : 45); if (!a.g.visible) continue;
      if (a.kind === 'bird' && bird(a, dt, t, d)) { animateForm(a.b, t, true); continue; }
      let moving = false;
      if (a.flee > 0) { a.flee -= dt; const ran = step(a, p.x + a.away[0], p.z + a.away[1], 6, dt); if (!ran) a.away = [-a.away[1], a.away[0]]; animateForm(a.b, t, ran); continue; }
      const near = d < (wild ? 8 : 3.5) && Math.abs(player.pos.y - p.y) < 2.5;
      if (near) {
        a.to = null; if (a.happy > 0) a.g.position.y = height(p.x, p.z) + Math.abs(Math.sin(t * 11)) * .06; a.g.rotation.y = Math.atan2(player.pos.x - p.x, player.pos.z - p.z);
        if ((a.alarm -= dt) <= 0) { a.alarm = rr(4, 7); if (a.b.cry) say(a, wild ? 0 : undefined); a.show = 1.8; }
      } else if (a.to) {
        moving = step(a, a.to[0], a.to[1], a.kind === 'bird' ? .6 : wild ? 1.1 : 1.5, dt);
        if (!moving) { a.to = null; a.wait = rr(1.5, 6); }
      } else if ((a.wait -= dt) <= 0) a.to = [a.home[0] + rr(-a.roam, a.roam), a.home[1] + rr(-a.roam, a.roam)];
      if (!near && a.b.cry && (a.cry -= dt) <= 0) { a.cry = rr(9, 22); if (d < 18) say(a, wild ? 2 : undefined); }
      animateForm(a.b, t, moving);
      /* bears rear up and gorillas beat their chests when you crowd them */
      a.show = Math.max(0, (a.show || 0) - dt);
      const up = a.show > 0 ? Math.sin(Math.min(1, (1.8 - a.show) * 2.5) * Math.PI / 2) * Math.min(1, a.show * 2) : 0;
      if (a.b.rear) a.g.rotation.x = -up * .75;
      if (a.b.beat && up) a.b.arms.forEach((arm, i) => { arm.rotation.x = -1.2 * up - Math.max(0, Math.sin(t * 18 + i * Math.PI)) * .6 * up; });
    }
  }
  /* punched: bolt straight away from whoever did it */
  function scare(a) { const p = a.g.position, dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz) || 1; a.away = [dx / d * 3, dz / d * 3]; a.flee = 2; a.to = null; }
  sign(scene);
  return { update, scare, list: all };
}

/* the warning at the mouth of the forest trail */
function sign(scene) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#f2c230'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = '#1a1a1a'; x.lineWidth = 26; x.strokeRect(22, 22, 980, 468);
  x.fillStyle = '#1a1a1a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 74px system-ui, sans-serif'; x.fillText('⚠  WARNING  ⚠', 512, 105);
  x.font = '900 88px system-ui, sans-serif'; x.fillText("YOU'RE GONNA TURN", 512, 232, 920); x.fillText('INTO A FUCKING', 512, 332, 920); x.fillText('VEGETABLE', 512, 432, 920);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#5a3d24', roughness: 1 });
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 2.6, 8), wood); post.position.set(s * 1.15, 1.3, -.08); g.add(post); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.5, .08), wood); back.position.y = 1.85;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), new THREE.MeshBasicMaterial({ map: tex, color: '#d8d8d8' })); face.position.set(0, 1.85, .045);
  g.add(back, face);
  const sx = -121, sz = -.3; g.position.set(sx, height(sx, sz), sz); g.rotation.y = Math.PI / 2 - .25; scene.add(g);
}
