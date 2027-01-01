/* An abandoned alien saucer left somewhere out of town. Board it, fly it, fire its lasers. */
import * as THREE from 'three';
import { G, V, rr, clamp } from './util.js';
import { ufoModel } from './ufo.js';
import { height } from './world.js';
import { isTouch } from './touch.js';

/* one of these, changing every few hours, the same for everyone */
const SPOTS = [[-700, -300], [-520, 270], [-470, -330], [-790, 300], [150, 340], [-200, 300], [-690, 180], [-330, -260]];
const BOLT = 170, FLOOR = 13, CEIL = 80;

export function createShip({ scene, camera, player: P, keys, ui, audio, net, hits, fight, police, animals, bubble, puffAt, onCampus, bounds, save, opts }) {
  const clearAt = (x, z) => { const y = height(x, z); return !hits(x, z, 4.6, y + .3, y + 4).length; };
  const first = Math.floor(Date.now() / 216e5) % SPOTS.length;
  let home = opts?.home || SPOTS[first];
  if (!opts) for (let i = 0; i < SPOTS.length; i++) { const s = SPOTS[(first + i) % SPOTS.length]; if (clearAt(s[0], s[1])) { home = s; break; } }

  const ship = ufoModel(); scene.add(ship.g);
  const pos = V(home[0], height(home[0], home[1]) + 1.7, home[1]), vel = V(0, 0, 0);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 90, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#7cff6b', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(beam);
  const it = { pos: V(0, 0, 0), r: 6.5, label: () => (opts ? `Fly the ${opts.name}` : 'Board the abandoned saucer'), act: () => board() };
  const glow = { pos: V(0, 0, 0), color: '#7cff6b', intensity: 22, range: 20 }; G.lights.push(glow);

  const hud = document.createElement('div'); hud.id = 'ufo';
  hud.innerHTML = '<i class="aim"></i><div class="info"></div><div class="btns"><button data-k="up">▲ UP</button><button data-k="down">▼ DOWN</button><button data-k="fire">FIRE</button><button data-k="land">LAND</button></div>';
  document.body.appendChild(hud);
  const held = { up: false, down: false, fire: false };
  for (const b of hud.querySelectorAll('button')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (k === 'land') return land(); held[k] = true; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointerup', () => (held[k] = false)); b.addEventListener('pointercancel', () => (held[k] = false));
  }

  let mode = 'parked', cool = 0, age = 0, sentAt = 0, taken = false, landY = 0;
  const bolts = [], marks = [];
  const boltGeo = new THREE.CylinderGeometry(.24, .24, 7, 6).rotateX(Math.PI / 2);
  const boltMat = new THREE.MeshBasicMaterial({ color: '#8dff5a', toneMapped: false });

  function board() {
    if (mode !== 'parked' || taken || G.driving || P.seat || G.chair > 0) return;
    /* the one in the lair launches straight out over the beach */
    if (opts && pos.x < -1000) { pos.set(...opts.launch); P.yaw = opts.yaw; }
    mode = 'flying'; vel.set(0, 0, 0); held.up = held.down = held.fire = false;
    P.pitch = -.12; G.flying = true; document.body.classList.add('ufo');
    hud.style.display = 'block';
    audio.init(); audio.play('robot');
    G.s.shipFound = true; save();
    ui.toast(isTouch() ? 'The saucer wakes up. Stick to fly, buttons for up, down, fire and land.' : 'The saucer wakes up. WASD fly, Space up, C down, Shift boost, click or F fires, E lands.');
  }
  /* back on your own feet next to the ship */
  function park() {
    mode = 'parked'; G.flying = false; vel.set(0, 0, 0);
    document.body.classList.remove('ufo'); hud.style.display = 'none';
    pos.y = height(pos.x, pos.z) + 1.7;
  }
  function land() {
    if (mode !== 'flying') return;
    if (!clearAt(pos.x, pos.z)) return ui.toast('No room to land here. Find open ground.');
    mode = 'landing'; landY = height(pos.x, pos.z) + 1.7;
  }
  function stepOut() {
    park();
    let spot = [pos.x, pos.z + 6];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + P.yaw, x = pos.x + Math.sin(a) * 5.8, z = pos.z + Math.cos(a) * 5.8, y = height(x, z); if (!hits(x, z, .4, y + .2, y + 1.6).length) { spot = [x, z]; break; } }
    P.pos.set(spot[0], height(spot[0], spot[1]), spot[1]); P.vel.set(0, 0, 0); P.grounded = true; P.pitch = 0;
  }
  function cancel() { if (mode === 'flying' || mode === 'landing') park(); }
  function reset() { if (mode === 'parked') pos.set(home[0], height(home[0], home[1]) + 1.7, home[1]); }

  const forward = (out) => out.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  const dir = V(0, 0, 0), want = V(0, 0, 0);

  function fly(dt) {
    let fx = 0, fz = 0;
    if (!ui.open) {
      fz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      if (G.stick) { fz = -G.stick.y; fx = G.stick.x; }
    }
    const up = !ui.open && (keys.Space || held.up), down = !ui.open && (keys.KeyC || held.down), boost = keys.ShiftLeft || keys.ShiftRight;
    const speed = boost ? 58 : 27;
    want.set(-Math.sin(P.yaw) * fz + Math.cos(P.yaw) * fx, (up ? .65 : 0) - (down ? .65 : 0), -Math.cos(P.yaw) * fz - Math.sin(P.yaw) * fx).multiplyScalar(speed);
    if (mode === 'landing') { want.set(0, 0, 0); pos.y = Math.max(landY, pos.y - dt * 16); if (pos.y <= landY + .01) return stepOut(); }
    vel.lerp(want, Math.min(1, dt * 2.6));
    pos.addScaledVector(vel, dt);
    pos.x = clamp(pos.x, bounds.x0 + 4, bounds.x1 - 4); pos.z = clamp(pos.z, bounds.z0 + 4, bounds.z1 - 4);
    G.keepOut?.(pos);   // some places cannot be flown into
    if (mode === 'flying') {
      const floor = height(pos.x, pos.z) + FLOOR;
      if (pos.y < floor) pos.y = Math.min(floor, pos.y + dt * 12);
      pos.y = Math.min(CEIL, pos.y);
      if (!ui.open && (held.fire || keys.KeyF)) fire();
    }
    P.pos.copy(pos); P.pos.y -= 1.2; P.vel.set(0, 0, 0); P.grounded = true;
    hud.querySelector('.info').textContent = `SAUCER · altitude ${Math.round(pos.y - height(pos.x, pos.z))}m · ${Math.round(Math.hypot(vel.x, vel.y, vel.z) * 3.6)} km/h`;
  }

  function view(cam) {
    forward(dir);
    cam.position.copy(pos).addScaledVector(dir, -13); cam.position.y += 6.6;
    cam.position.y = Math.max(cam.position.y, height(cam.position.x, cam.position.z) + .6);
    cam.lookAt(pos.x + dir.x * 30, pos.y + dir.y * 30 + 5.2, pos.z + dir.z * 30);
  }

  /* ---------- lasers ---------- */
  function spawn(from, d, mine) {
    const m = new THREE.Mesh(boltGeo, boltMat); m.position.copy(from); m.lookAt(from.clone().add(d)); scene.add(m);
    bolts.push({ m, d: d.clone(), t: 1.1, mine });
  }
  const aim = V(0, 0, 0), ray = V(0, 0, 0);
  function fire() {
    if (cool > 0) return;
    cool = .32; audio.play('laser');
    /* aim at whatever the crosshair is over */
    camera.getWorldDirection(ray);
    let reach = 150;
    for (let k = 14; k < 150; k += 1.5) { const x = camera.position.x + ray.x * k, y = camera.position.y + ray.y * k, z = camera.position.z + ray.z * k; if (y < height(x, z) || hits(x, z, .1, y - .1, y + .1).length) { reach = k; break; } }
    aim.copy(camera.position).addScaledVector(ray, reach);
    const right = V(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), sent = [];
    for (const s of [-1, 1]) {
      const from = pos.clone().addScaledVector(right, s * 4.7).addScaledVector(ray, 2);
      const d = aim.clone().sub(from).normalize();
      spawn(from, d, true); sent.push(from, d);
    }
    if (age - sentAt > .3) {
      sentAt = age;
      const r = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100);
      const mid = pos.clone(); mid.y -= .4; const d = aim.clone().sub(mid).normalize();
      for (const p of net.peers().filter((p) => p.g.position.distanceTo(pos) < 200).slice(0, 3)) net.sendTo(p.id, { ship: 1, o: r(mid), d: r(d) });
    }
  }
  function scorch(x, y, z) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0c0c0c', transparent: true, opacity: .75, depthWrite: false }));
    m.position.set(x, y + .06, z); scene.add(m); marks.push({ m, t: 9 });
    if (marks.length > 30) scene.remove(marks.shift().m);
  }
  const closest = (from, d, len, at) => { const x = at.x - from.x, y = at.y - from.y, z = at.z - from.z, t = clamp(x * d.x + y * d.y + z * d.z, 0, len); return Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t); };
  const chest = V(0, 0, 0);
  function strike(b, step) {
    const from = b.m.position, up = (p, h) => chest.copy(p).setY(p.y + h);
    if (b.mine) {
      for (const n of G.npcs) if (n.g.visible && !n.down && closest(from, b.d, step, up(n.g.position, 1.1)) < 1.5) { if (onCampus(n.g.position.x, n.g.position.z)) return chest.clone(); fight.shot({ type: 'npc', who: n }, 2); police.crime('Firing a saucer laser'); return chest.clone(); }
      for (const a of animals.list) if (a.g.visible && !a.air && closest(from, b.d, step, up(a.g.position, a.b.r)) < a.b.r + 1) { fight.shot({ type: 'animal', who: a }, 2); return chest.clone(); }
      for (const w of G.weirdos) if (w.g.visible && w.g.parent?.visible && closest(from, b.d, step, up(w.g.position, 1)) < 1.6) { fight.shot({ type: 'weirdo', who: w }, 2); return chest.clone(); }
      for (const p of net.peers()) if (p.g.visible && !p.inside && closest(from, b.d, step, up(p.g.position, 1.1)) < 1.6) { if (!onCampus(p.g.position.x, p.g.position.z)) { p.flinch = .3; net.sendTo(p.id, { k: 'shot', w: 2, laser: 1 }); } return chest.clone(); }
    }
    for (let k = 0; k <= step; k += .8) {
      const x = from.x + b.d.x * k, y = from.y + b.d.y * k, z = from.z + b.d.z * k, g = height(x, z);
      if (y <= g) { scorch(x, g, z); return V(x, g + .2, z); }
      if (hits(x, z, .1, y - .1, y + .1).length) return V(x, y, z);
    }
    return null;
  }
  function onNet(from, d) {
    const ok = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) < 2000);
    if (!ok(d.o) || !ok(d.d) || bolts.length > 40) return;
    const o = V(...d.o), dr = V(...d.d); if (dr.lengthSq() < .5) return;
    dr.normalize();
    for (const s of [-1.4, 1.4]) spawn(o.clone().add(V(dr.z * s, 0, -dr.x * s)), dr, false);
  }

  function update(dt, t) {
    age += dt; cool -= dt;
    taken = !opts && mode === 'parked' && net.peers().some((p) => p.held === 'ufo_ship');
    const flying = mode !== 'parked';
    ship.g.visible = !taken; ship.g.position.copy(pos);
    ship.g.rotation.y = flying ? P.yaw : .7;
    ship.body.rotation.set(flying ? clamp(-(vel.x * -Math.sin(P.yaw) + vel.z * -Math.cos(P.yaw)) * .005, -.25, .25) : .09, flying ? 0 : 0, flying ? clamp(-(vel.x * Math.cos(P.yaw) - vel.z * Math.sin(P.yaw)) * .006, -.3, .3) : -.06);
    ship.legs.visible = mode !== 'flying'; ship.grime.visible = !opts && !G.s.shipFound;
    ship.lamps.forEach((l, i) => { const k = flying ? .6 + .6 * (((t * 12 + i) | 0) % 3 === 0) : (Math.sin(t * 2 + i * 1.7) > .75 ? 1 : .35); l.scale.setScalar(k); });
    beam.visible = !opts && !flying && !taken; beam.position.set(pos.x, pos.y + 46, pos.z);
    glow.pos.copy(pos); glow.pos.y += .2;
    it.pos.set(pos.x, pos.y - .5, pos.z);
    const i = G.interact.indexOf(it);
    if (!flying && !taken) { if (i < 0) G.interact.push(it); } else if (i >= 0) G.interact.splice(i, 1);
    for (let j = bolts.length - 1; j >= 0; j--) {
      const b = bolts[j], step = BOLT * dt, hit = strike(b, step);
      if (hit) { puffAt(hit, 10, '#b6ff7a'); audio.play('zapped'); }
      else b.m.position.addScaledVector(b.d, step);
      if (hit || (b.t -= dt) <= 0) { scene.remove(b.m); bolts.splice(j, 1); }
    }
    for (let j = marks.length - 1; j >= 0; j--) { const m = marks[j]; m.t -= dt; m.m.material.opacity = Math.min(.75, m.t / 3); if (m.t <= 0) { scene.remove(m.m); marks.splice(j, 1); } }
  }

  return {
    update, fly, view, fire, land, cancel, reset, onNet, board, bolts,
    get flying() { return mode !== 'parked'; }, get pos() { return pos; }, home,
    marks: () => (G.s.shipFound && mode === 'parked' ? [{ x: pos.x, z: pos.z, ch: 'U', color: '#7cff6b', label: 'The saucer' }] : []),
  };
}
