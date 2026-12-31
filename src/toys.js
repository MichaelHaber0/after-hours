/* Street trampolines and roof rockets. */
import * as THREE from 'three';
import { G, V, rr, pick } from './util.js';
import { height } from './world.js';

export const TRAMPOLINES = [[34, 22], [-40, 30], [104, 57], [-96, -52], [-84, 74], [330, 56]];

export function createToys({ scene, camera, player, ui, audio }) {
  const rim = new THREE.MeshStandardMaterial({ color: '#2f7fd4', roughness: .5 }), mat = new THREE.MeshStandardMaterial({ color: '#141418', roughness: .9 });
  const pads = TRAMPOLINES.map(([x, z]) => {
    const g = new THREE.Group(), y = height(x, z); g.position.set(x, y, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, .13, 10, 28), rim); ring.rotation.x = Math.PI / 2; ring.position.y = .3;
    const skin = new THREE.Mesh(new THREE.CircleGeometry(1.34, 28), mat); skin.rotation.x = -Math.PI / 2; skin.position.y = .27;
    g.add(ring, skin); for (let i = 0; i < 6; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .3, 8), rim); leg.position.set(Math.cos(i) * 1.35, .14, Math.sin(i) * 1.35); g.add(leg); }
    scene.add(g); return { x, y, z, skin, dip: 0 };
  });

  const COLORS = ['#ff3d5a', '#ffd23f', '#41e0ff', '#8aff5a', '#d28bff', '#ffffff'];
  const rockets = [], bursts = [];
  function launch() {
    camera.getWorldDirection(V()); const dx = -Math.sin(player.yaw), dz = -Math.cos(player.yaw);
    const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }));
    m.position.set(player.pos.x + dx * 1.5, player.pos.y + 1.2, player.pos.z + dz * 1.5); scene.add(m);
    rockets.push({ m, v: V(dx * 4 + rr(-2, 2), rr(15, 20), dz * 4 + rr(-2, 2)), t: rr(1, 1.4) }); audio.play('swing');
  }
  function burst(at) {
    const n = 140, pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { pos.set([at.x, at.y, at.z], i * 3); vel.push(V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(rr(4, 10))); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: pick(COLORS), size: .28, transparent: true, toneMapped: false, fog: false, depthWrite: false }));
    p.frustumCulled = false; scene.add(p); bursts.push({ p, vel, t: 0 }); audio.play('shotgun');
  }

  function update(dt, keys, walking) {
    for (const t of pads) {
      t.dip = Math.max(0, t.dip - dt * 2); t.skin.position.y = .27 - Math.sin(t.dip * Math.PI) * .2;
      if (!walking || Math.hypot(player.pos.x - t.x, player.pos.z - t.z) > 1.35 || player.pos.y > t.y + .4 || player.vel.y > .1) continue;
      player.vel.y = keys.Space ? 13 : 9; player.pos.y = t.y + .42; player.grounded = false; t.dip = 1; audio.play('pickup');
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.m.position.addScaledVector(r.v, dt); r.v.y -= 5 * dt;
      if ((r.t -= dt) <= 0) { burst(r.m.position); scene.remove(r.m); rockets.splice(i, 1); }
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i], a = b.p.geometry.attributes.position; b.t += dt;
      b.vel.forEach((v, k) => { v.multiplyScalar(1 - dt * 1.4); v.y -= 4 * dt; a.setXYZ(k, a.getX(k) + v.x * dt, a.getY(k) + v.y * dt, a.getZ(k) + v.z * dt); });
      a.needsUpdate = true; b.p.material.opacity = Math.max(0, 1 - b.t / 2.2);
      if (b.t > 2.2) { scene.remove(b.p); b.p.geometry.dispose(); b.p.material.dispose(); bursts.splice(i, 1); }
    }
  }
  return { update, launch, pads, get flying() { return rockets.length + bursts.length; } };
}
