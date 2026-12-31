/* The punching bag in your apartment, with Zeke's photo and name taped to it. */
import * as THREE from 'three';
import { G, clamp, pick, textPlane } from './util.js';
import zekePhoto from './zeke.jpg';

export function createBag({ scene, player, audio, ui }) {
  const { at, face } = G.homeBag;
  const std = (color, rough = .7, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const swing = new THREE.Group(); swing.position.set(at.x, at.y + 3.55, at.z); scene.add(swing);
  const turn = new THREE.Group(); turn.rotation.y = Math.atan2(face.x - at.x, face.z - at.z); swing.add(turn);
  const add = (geo, m, y, z = 0, x = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; turn.add(o); return o; };
  add(new THREE.CylinderGeometry(.02, .02, 1.45, 8), std('#8a8f99', .4, .8), -.72);
  add(new THREE.CylinderGeometry(.34, .32, 1.3, 24), std('#8f1d1d', .45), -2.1);
  for (const y of [-1.45, -2.75]) add(new THREE.CylinderGeometry(.35, .35, .1, 24), std('#161616'), y);
  /* the photo wraps the bag, with his name on a strip underneath and tape on the corners */
  const tex = new THREE.TextureLoader().load(zekePhoto); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const photo = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .2, roughness: .8 });
  const ink = textPlane('ZEKE', { w: .42, h: .18, color: '#141414', bg: '#f7f4e8', font: 'bold 200px "Comic Sans MS", cursive', glow: false }).material;
  for (const a of [0, Math.PI]) {
    add(new THREE.CylinderGeometry(.348, .348, .8, 24, 1, true, a - .77, 1.54), photo, -1.95);
    add(new THREE.CylinderGeometry(.347, .347, .18, 18, 1, true, a - .6, 1.2), ink, -2.52);
  }
  const tape = new THREE.MeshBasicMaterial({ color: '#d9c58f', transparent: true, opacity: .85 });
  for (const a of [0, Math.PI]) for (const s of [-1, 1]) { const th = a + s * .74, t = add(new THREE.BoxGeometry(.13, .05, .012), tape, -1.57, Math.cos(th) * .354, Math.sin(th) * .354); t.rotation.set(0, th, s * .7); }

  let tx = 0, tz = 0, vx = 0, vz = 0, last = 0, hits = 0;
  const near = () => {
    const dx = at.x - player.pos.x, dz = at.z - player.pos.z, d = Math.hypot(dx, dz);
    return d < 2.1 && Math.abs(player.pos.y - at.y) < 1.5 && (d < .6 || (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > .6);
  };
  function hit(power = 1) {
    const now = performance.now();
    if (!near() || now - last < 250) return;
    last = now; hits++; vx -= Math.sin(player.yaw) * 1.5 * power; vz -= Math.cos(player.yaw) * 1.5 * power;
    audio.play('punch');
    if (hits % 8 === 0) ui.toast(pick(['Zeke did not enjoy that.', 'Zeke is reconsidering everything.', 'That one had Zeke\'s name on it. Literally.', 'Zeke wants a rematch.']));
  }
  function update(dt) {
    vx += (-6 * tx - .9 * vx) * dt; vz += (-6 * tz - .9 * vz) * dt;
    tx = clamp(tx + vx * dt, -.6, .6); tz = clamp(tz + vz * dt, -.6, .6);
    swing.rotation.set(-tz, 0, tx);
  }
  return { hit, update, at };
}
