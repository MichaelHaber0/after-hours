/* The saucer itself, shared by the one you find and the ones you see other players flying. */
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .75, ...o });
let parts;
export function ufoModel() {
  parts ||= {
    hull: std('#8f98a8'), trim: std('#4b5266'), moss: std('#48663a', { roughness: .95, metalness: 0 }),
    glass: std('#7dffd0', { transparent: true, opacity: .55, metalness: .1, roughness: .05, emissive: '#1a6b50' }),
    lamp: new THREE.MeshBasicMaterial({ color: '#7cff6b', toneMapped: false }),
  };
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; body.add(o); return o; };
  const profile = [[0, -.75], [1.7, -.65], [3.9, -.12], [4.25, .08], [3.6, .34], [1.9, .72], [0, .82]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(profile, 36), parts.hull);
  add(new THREE.TorusGeometry(4.12, .14, 8, 48).rotateX(Math.PI / 2), parts.trim, 0, .09);
  add(new THREE.SphereGeometry(1.55, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), parts.glass, 0, .66);
  add(new THREE.TorusGeometry(1.56, .11, 8, 32).rotateX(Math.PI / 2), parts.trim, 0, .7);
  const lamps = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; lamps.push(add(new THREE.SphereGeometry(.16, 8, 6), parts.lamp, Math.cos(a) * 3.75, -.05, Math.sin(a) * 3.75)); lamps[i].position.y = .28; }
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.16, .22, 1.5, 10).rotateX(Math.PI / 2), parts.trim, s * 2.6, -.42, -1.6);
  const legs = new THREE.Group(); body.add(legs);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .5, leg = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 1.5, 8), parts.trim), foot = new THREE.Mesh(new THREE.CylinderGeometry(.34, .4, .12, 10), parts.trim);
    leg.position.set(Math.cos(a) * 2.4, -.95, Math.sin(a) * 2.4); leg.rotation.set(-Math.sin(a) * .4, 0, Math.cos(a) * .4); foot.position.set(Math.cos(a) * 2.75, -1.62, Math.sin(a) * 2.75); legs.add(leg, foot);
  }
  /* years of being left out here */
  const grime = new THREE.Group(); body.add(grime);
  for (const [x, z, r] of [[1.9, 1.4, .55], [-2.3, .6, .7], [-.6, -2.6, .45], [2.8, -.9, .35], [.5, 2.7, .6]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6), parts.moss); m.scale.y = .18; m.position.set(x, .83 - Math.hypot(x, z) * .14, z); grime.add(m);
  }
  return { g, body, legs, grime, lamps };
}
