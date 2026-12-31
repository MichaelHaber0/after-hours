/* The north coast: a long path past the radio tower, a beach, a cozy house with a lair under
   the bed, and waves that are moved entirely by the graphics card so they cost next to nothing. */
import * as THREE from 'three';
import { G, rr, mat, bake, Frame, textPlane, V } from './util.js';

export const COAST = { z: -446, house: [-140, -414], lair: [-1320, 230] };
/* the long way: past the tower, across the desert, down to the water */
const ROUTE = [[-156, -96], [-146, -135], [-140, -185], [-150, -240], [-138, -300], [-146, -350], [-140, -380], [-140, -405]];
export const nearRoute = (x, z) => z < -383 || ROUTE.some((a, i) => {
  if (!i) return false; const [px, pz] = ROUTE[i - 1], dx = a[0] - px, dz = a[1] - pz, k = Math.max(0, Math.min(1, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - px - dx * k, z - pz - dz * k) < 4.5;
});
export const uTime = { value: 0 };

/* make any flat, subdivided sheet of water roll. No per-frame work on the CPU. */
export function wavy(material, amp = 1) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    const W = `uniform float uTime;
      float swell(vec2 p){ return ${amp.toFixed(2)} * (sin(p.x*.19+uTime*1.3)*.11 + sin(p.y*.27+uTime*1.7)*.09 + sin((p.x+p.y)*.11-uTime*.9)*.13); }\n`;
    s.vertexShader = W + s.vertexShader
      .replace('#include <beginnormal_vertex>', `vec2 wp = (modelMatrix * vec4(position,1.)).xz; float h0 = swell(wp);
        vec3 objectNormal = normalize(vec3(h0 - swell(wp+vec2(1.,0.)), 1., h0 - swell(wp+vec2(0.,1.))));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, position.y + h0, position.z);');
  };
  material.customProgramCacheKey = () => 'wavy' + amp;
  return material;
}

/* lines of surf that roll up the sand and fade, along a straight shore */
export function surf(scene, { x, z, len, axis, out, y = .07 }) {
  const geo = new THREE.PlaneGeometry(len, .34, Math.round(len / 1.5), 1).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i); p.setZ(i, p.getZ(i) * (1 + .6 * Math.sin(u * .61)) + Math.sin(u * .23) * .9 + Math.sin(u * .71) * .35); }   // a ragged foam edge, not a painted line
  if (axis === 'z') geo.rotateY(Math.PI / 2);
  const lines = [0, 1, 2].map((i) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return { m, i }; });
  G.hooks.push((dt, t) => {
    for (const { m, i } of lines) {
      const k = (t * .17 + i / 3) % 1, back = (1 - k) * 9;
      m.position.set(x + (axis === 'z' ? out * back : 0), y + Math.sin(k * Math.PI) * .06, z + (axis === 'x' ? out * back : 0));
      m.material.opacity = Math.sin(k * Math.PI) * .42; m.scale.set(axis === 'z' ? 1 + k : 1, 1, axis === 'x' ? 1 + k : 1);
    }
  });
}

export function buildCoast(scene, trail) {
  const wood = mat('#a9764b', { map: 'wood', rough: .7 }), dark = mat('#5a3a24', { map: 'wood', rough: .8 }), white = mat('#f4efe4', { rough: .6 }), teal = mat('#2f8f8a', { rough: .6 });
  const sand = mat('#e6cf98', { map: 'noise', rough: 1 }), glass = mat('#bfe6ff', { opacity: .2, rough: .03, metal: .5 }), steel = mat('#8b93a1', { metal: .85, rough: .3 });
  const lit = (c, ei = 1.4) => mat(c, { emissive: c, ei });
  const [hx, hz] = COAST.house;

  trail(ROUTE);
  for (let i = 1; i < ROUTE.length - 1; i++) {
    const [x, z] = ROUTE[i], W = new Frame(x + 3.4, 0, z);
    W.cyl(0, 1.3, 0, .09, 2.6, dark); W.cyl(0, 2.75, 0, .22, .34, lit('#ffd9a0')); if (i % 2) W.light(0, 2.8, 0, '#ffd9a0', 7, 11);
  }
  { const s = textPlane('🏖️ BEACH  ▲', { w: 3.2, h: .8, color: '#2a1a08', bg: '#e6cf98', font: 'bold 130px Arial', glow: false }); s.position.set(-152.6, 2.1, -100); scene.add(s); new Frame(0, 0, 0).cyl(-152.6, .9, -100.05, .08, 1.8, dark); }

  /* sand along the whole north edge, and the sea beyond it */
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(1220, 66).rotateX(-Math.PI / 2), sand); beach.position.set(-330, .035, -416); beach.receiveShadow = true; scene.add(beach);
  const water = wavy(new THREE.MeshStandardMaterial({ color: '#0a6f96', roughness: .12, metalness: .3 }), 1.4);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 57, 105, 15).rotateX(-Math.PI / 2), water); sea.position.set(hx, .05, -474.5); scene.add(sea);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(1500, 362).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0a5f86', roughness: .15, metalness: .35 })); far.position.set(-330, -.4, -719); scene.add(far);
  for (const [x, w] of [[-600, 520], [120, 190]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 57, Math.round(w / 8), 8).rotateX(-Math.PI / 2), water); m.position.set(x, .05, -474.5); scene.add(m); }
  surf(scene, { x: hx, z: COAST.z, len: 260, axis: 'x', out: 1 });

  /* the house: door to the south where the path comes in, deck to the north facing the sea */
  const F = new Frame(hx, 0, hz);
  F.box(0, .06, 0, 11, .12, 9, wood);
  for (const s of [-1, 1]) { F.box(s * 3.4, 1.6, 4.5, 4.2, 3.2, .25, white, true); F.box(s * 3.4, 1.6, -4.5, 4.2, 3.2, .25, white, true); }
  F.box(0, 2.9, 4.5, 2.6, .6, .25, white, true); F.box(0, 2.9, -4.5, 2.6, .6, .25, white, true);
  for (const s of [-1, 1]) { F.box(s * 5.5, .5, 0, .25, 1, 9, white, true); F.box(s * 5.5, 2.85, 0, .25, .7, 9, white); for (const z of [-4.4, -1.5, 1.5, 4.4]) F.box(s * 5.5, 1.75, z, .3, 1.5, .25, teal); F.box(s * 5.5, 1.75, 0, .06, 1.5, 8.8, glass); F.solid(s * 5.5, 1.75, 0, .25, 1.5, 9); }
  for (const s of [-1, 1]) { bake(new THREE.BoxGeometry(6.6, .18, 10), mat('#2f6f86', { rough: .7 }), F.mtx(s * 2.95, 4.2, 0, 0, 0, -s * .36)); }
  bake(new THREE.BoxGeometry(.4, .3, 10.2), dark, F.mtx(0, 5.3, 0));
  for (const z of [-4.5, 4.5]) { const g = new THREE.Shape(); g.moveTo(-5.6, 0); g.lineTo(5.6, 0); g.lineTo(0, 2.1); g.closePath(); bake(new THREE.ExtrudeGeometry(g, { depth: .12, bevelEnabled: false }), white, F.mtx(0, 3.2, z - .06)); }
  /* cozy inside */
  F.box(1.2, .13, -.3, 4.4, .02, 3.6, mat('#b5533c', { map: 'carpet', rough: 1 }));
  F.box(4.9, 1.1, -1, .9, 2.2, 2.4, mat('#8a5348', { map: 'brick' }), true); F.box(4.42, .5, -1, .06, .7, 1.2, mat('#140c08')); F.box(4.38, .34, -1, .04, .3, .8, lit('#ff7a2a', 2.2)); F.box(4.6, 2.25, -1, 1.2, .14, 2.8, dark); F.light(3.8, 1, -1, '#ff9a4a', 10, 10);
  F.box(-3.7, .4, -2.3, 2.2, .5, 3.2, dark, true); F.box(-3.7, .72, -2.3, 2.1, .2, 3.1, white); F.box(-3.7, .85, -1.7, 2.14, .12, 1.9, mat('#c2483c', { rough: .9 })); F.box(-3.7, .9, -3.5, 1.2, .2, .55, white); F.box(-3.7, .9, -3.93, 2.3, 1.2, .14, dark);
  F.box(2.3, .5, 1.8, 2.2, .1, 1.1, wood, true); for (const x of [1.4, 3.2]) F.box(x, .25, 1.8, .12, .5, .9, dark);
  F.box(3.8, .5, 2.8, 1, 1, 2.4, teal, true); F.box(4.35, 1.3, 2.8, .2, .8, 2.4, teal);
  F.box(-5.1, 1.2, 2.2, .45, 2.4, 2.4, dark, true); for (const y of [.5, 1.15, 1.8]) for (let i = 0; i < 9; i++) F.box(-4.9, y + .22, 1.25 + i * .24, .2, .4 + (i % 3) * .05, .16, mat(['#b23b3b', '#2e6f9e', '#d9a93a', '#3f8a55'][i % 4]));
  F.light(0, 3, 0, '#ffd9a0', 9, 12); F.cyl(0, 3.6, 0, .35, .3, lit('#ffd9a0'), .5);
  G.api.seat(F, 3.6, 2.8, -Math.PI / 2, .55);
  const bedUse = { pos: F.p(-2.4, .9, -2.3), r: 2.4, label: () => 'Look under the bed', act: () => { G.lairShip?.reset(); G.api.warp(COAST.lair[0], COAST.lair[1] + 16, 0, 'the floorboards swing open…'); } };
  G.interact.push(bedUse);
  /* deck, hammock, fire and boards */
  F.box(0, .1, -7, 12, .2, 4.6, dark); for (const s of [-1, 1]) { F.box(s * 2.2, .5, -8, .8, .12, 1.6, white); F.box(s * 2.2, .85, -7.1, .8, .6, .12, white); G.api.seat(F, s * 2.2, -8, Math.PI, .55); }
  for (const x of [-10.5, -6.8]) { F.cyl(x, 1, -3, .09, 2, dark); F.solid(x, 1, -3, .25, 2, .25); }
  F.box(-8.65, .72, -3, 3, .08, 1, mat('#e8a33a', { rough: .9 }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; bake(new THREE.DodecahedronGeometry(.18), mat('#5a5a55'), F.mtx(8.5 + Math.cos(a) * .7, .12, -6 + Math.sin(a) * .7)); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.35, .9, 8), new THREE.MeshBasicMaterial({ color: '#ff8a2a', toneMapped: false })); flame.position.copy(F.p(8.5, .55, -6)); scene.add(flame); F.light(8.5, .9, -6, '#ff9a3a', 12, 13);
  for (const z of [-2.4, 2.4]) { F.box(8.5 + z * .9, .25, -6 + z * .7, .5, .45, 1.6, dark, true); }
  ['#ff4fa3', '#22e6ff', '#ffd23f'].forEach((c, i) => bake(new THREE.SphereGeometry(1, 10, 8), mat(c, { rough: .3 }), F.mtx(6.4 + i * .55, 1.15, 3.6, 0, 0, .1 * (i - 1), .22, 1.2, .06)));
  G.hooks.push((dt, t) => { flame.scale.set(1 + Math.sin(t * 11) * .08, 1 + Math.sin(t * 17) * .18, 1 + Math.cos(t * 13) * .08); });
  /* palms */
  for (const [x, z] of [[-9, 5], [10, 3], [-13, -12], [15, -14], [-26, -4], [28, -7], [-44, -15], [46, -12]]) {
    const P = new Frame(hx + x, 0, hz + z), lean = rr(-.12, .12);
    bake(new THREE.CylinderGeometry(.16, .3, 6, 7), mat('#8a6a42', { rough: 1 }), P.mtx(0, 3, 0, 0, 0, lean)); P.solid(0, 1.5, 0, .5, 3, .5);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; bake(new THREE.ConeGeometry(.45, 3, 4).scale(1, 1, .15).rotateZ(-Math.PI / 2).translate(1.4, 0, 0), mat('#3f8f3a', { rough: 1, side: true }), P.mtx(-Math.sin(lean) * 3, 6, 0, a, 0, -.35)); }
  }
  { const s = textPlane('HOME BY THE SEA', { w: 3.4, h: .5, color: '#fff4dc', bg: '#2f6f86', font: 'bold 110px Georgia', glow: false }); s.position.set(hx, 3.45, hz + 4.68); scene.add(s); }
  G.places.push({ name: 'Home by the Sea', x0: hx - 6, x1: hx + 6, z0: hz - 5, z1: hz + 5, secret: false });
  G.places.push({ name: 'Quiet Beach', x0: hx - 80, x1: hx + 80, z0: COAST.z, z1: -385, secret: true });

  buildLair(scene, lit, steel);
}

/* ---------- the lair ---------- */
function buildLair(scene, lit, steel) {
  const [lx, lz] = COAST.lair, hull = mat('#1a1e2a', { metal: .7, rough: .4 }), floor = mat('#11141d', { metal: .8, rough: .25 }), F = new Frame(lx, 0, lz);
  F.box(0, -.1, 0, 40, .2, 40, floor);
  for (const [x, z, w, d] of [[0, -20, 40, .5], [0, 20, 40, .5], [-20, 0, .5, 40], [20, 0, .5, 40]]) F.box(x, 5, z, w, 10, d, hull, true);
  F.box(0, 10, 0, 41, .3, 41, hull);
  for (let i = -16; i <= 16; i += 8) { F.box(i, .012, 0, .08, .01, 39, lit('#22e6ff', 1)); F.box(0, .012, i, 39, .01, .08, lit('#22e6ff', 1)); }
  for (const y of [1, 8.6]) for (const [x, z, w, d] of [[0, -19.7, 39, .06], [0, 19.7, 39, .06], [-19.7, 0, .06, 39], [19.7, 0, .06, 39]]) F.box(x, y, z, w, .14, d, lit(y > 5 ? '#b86bff' : '#ff2d95', 2));
  /* launch pad */
  F.cyl(0, .08, -2, 7.4, .16, steel, 7.4, 32); for (const r of [5.2, 6.6]) bake(new THREE.TorusGeometry(r, .1, 6, 48).rotateX(Math.PI / 2), lit('#8aff5a', 1.8), F.mtx(0, .2, -2));
  /* racks: the toys lie on lit plinths */
  const toys = [['raygun', -13], ['railgun', -7], ['novablaster', 7], ['stunbeam', 13]];
  for (const [id, x] of toys) {
    F.box(x, .5, -16.5, 1.8, 1, 1.2, hull, true); F.box(x, 1.02, -16.5, 1.6, .04, 1, lit('#22e6ff', 1.2)); F.box(x, 2.8, -19.6, 3.2, 2.6, .1, steel);
    G.pickups.push({ id, x: lx + x, y: 1.12, z: lz - 16.5, wild: true });
  }
  for (let i = 0; i < 6; i++) { F.box(-18.4, 1 + (i % 2) * .2, -10 + i * 4, 1.4, 2 + (i % 2) * .4, 2.4, hull, true); F.box(-17.66, 1.4, -10 + i * 4, .04, .9, 1.8, lit(['#22e6ff', '#8aff5a', '#ff2d95'][i % 3], 1.1)); }
  F.box(17.8, 1, -4, 2.6, 2, 9, hull, true); F.box(16.46, 1.5, -4, .05, .9, 8, lit('#ffd23f', .9));
  const sign = (t, x, y, z, ry, o) => { const s = textPlane(t, o); s.position.set(lx + x, y, lz + z); s.rotation.y = ry; scene.add(s); };
  sign('THE LAIR', 0, 6.6, -19.6, 0, { w: 9, h: 1.8, color: '#22e6ff', font: 'bold 220px Arial' });
  sign('▲ back upstairs', 0, 3.4, 19.6, Math.PI, { w: 5, h: .7, color: '#ffd23f', font: 'bold 120px Arial' });
  for (const s of [-.45, .45]) F.box(s, 3, 19.3, .1, 6, .1, steel); for (let y = .4; y < 6; y += .45) F.box(0, y, 19.3, .9, .06, .06, steel);
  G.interact.push({ pos: F.p(0, 1.4, 18.8), r: 2.6, label: () => 'Climb back up', act: () => G.api.warp(COAST.house[0] - .5, COAST.house[1] - 2.3, -Math.PI / 2, 'up through the floor') });
  for (const [x, z, c] of [[-12, -12, '#22e6ff'], [12, -12, '#b86bff'], [-12, 10, '#ff2d95'], [12, 10, '#8aff5a'], [0, -2, '#ffffff']]) F.light(x, 7, z, c, 16, 20);
  G.places.push({ name: 'The Lair', x0: lx - 20, x1: lx + 20, z0: lz - 20, z1: lz + 20, secret: true });
}
