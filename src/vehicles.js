/* The Scoot, plus a helper that welds a model's parts together so a street full of rides stays cheap to draw. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from './util.js';

const lit = (c, ei = 1.2) => mat(c, { emissive: c, ei });

export function compact(group) {
  const by = new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.userData.keep) continue;
    o.updateMatrix(); const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrix);
    (by.get(o.material) || by.set(o.material, []).get(o.material)).push(geo); group.remove(o);
  }
  for (const [m, list] of by) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = true; group.add(o); }
  return group;
}

export const SCOOTS = [[78, 11, -Math.PI / 2], [-12, 4, Math.PI / 2], [30, 4, Math.PI / 2], [6, -42, Math.PI / 2], [128, 6, -Math.PI / 2], [-112, 4, Math.PI / 2]];
let label;
export function buildScoot(color = '#35f08a') {
  const g = new THREE.Group(), paint = mat(color, { rough: .25, metal: .55 }), dark = mat('#17181c', { rough: .6 }), steel = mat('#c9ced6', { rough: .3, metal: .9 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); };
  add(new THREE.BoxGeometry(.24, .07, .95), paint, 0, .18, 0); add(new THREE.BoxGeometry(.2, .012, .72), dark, 0, .222, .02);
  for (const z of [-.6, .56]) { add(new THREE.CylinderGeometry(.16, .16, .09, 18), dark, 0, .16, z, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.07, .07, .11, 10), steel, 0, .16, z, 0, 0, Math.PI / 2); }
  add(new THREE.BoxGeometry(.16, .05, .3), paint, 0, .33, .56);
  add(new THREE.CylinderGeometry(.028, .034, 1.18, 10), paint, 0, .75, -.565, .07);
  add(new THREE.BoxGeometry(.62, .05, .05), steel, 0, 1.33, -.525);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.032, .032, .14, 10), dark, s * .27, 1.33, -.525, 0, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(.11, .07, .05), lit('#fff3d0', .9), 0, 1.23, -.57);
  add(new THREE.BoxGeometry(.12, .035, .03), lit('#ff2030', .9), 0, .22, .49);
  if (!label) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 40; const x = c.getContext('2d');
    x.fillStyle = '#08130d'; x.font = 'italic 900 38px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⚡ SCOOT ⚡', 128, 22, 250);
    label = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  compact(g);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.62, .066), label); o.position.set(s * .122, .18, 0); o.rotation.y = s * Math.PI / 2; g.add(o); }
  return g;
}

/* the wheelchair the Robot Dih puts you in, with you sat in it */
export function buildChair() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const steel = mat('#c9ced6', { rough: .25, metal: .9 }), black = mat('#141519', { rough: .7 }), seat = mat('#23304f', { rough: .8 }), shirt = mat('#c2455a'), jeans = mat('#2c3a5c'), skin = mat('#d9a47c'), hair = mat('#3a2616');
  const add = (to, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; to.add(o); return o; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r, h) => new THREE.CylinderGeometry(r, r, h, 10);
  add(body, B(.56, .07, .52), seat, 0, .56, 0); add(body, B(.56, .66, .07), seat, 0, .93, -.27, -.08);
  for (const s of [-1, 1]) {
    add(body, C(.022, .9), steel, s * .3, .82, -.3, -.08); add(body, C(.022, .62), steel, s * .3, .5, 0, Math.PI / 2); add(body, C(.022, .5), steel, s * .24, .36, .36, -.45);
    add(body, B(.09, .04, .4), black, s * .34, .77, .02); add(body, B(.18, .03, .14), steel, s * .14, .12, .52); add(body, C(.02, .18), black, s * .3, 1.27, -.37, Math.PI / 2);
    add(body, B(.17, .17, .48), jeans, s * .14, .68, .16); add(body, B(.15, .52, .16), jeans, s * .14, .4, .42, -.18); add(body, B(.17, .09, .28), black, s * .14, .17, .53);
    add(body, B(.11, .44, .13), shirt, s * .31, 1.02, -.08, -.45); add(body, B(.09, .09, .26), skin, s * .33, .84, .1);
    add(body, new THREE.SphereGeometry(.035, 8, 6), lit('#ff2a2a', 1.6), s * .3, .96, -.36);
  }
  add(body, B(.46, .56, .26), shirt, 0, 1.0, -.12); add(body, new THREE.SphereGeometry(.17, 16, 12), skin, 0, 1.45, -.1); add(body, new THREE.SphereGeometry(.18, 16, 10, 0, 7, 0, 1.6), hair, 0, 1.48, -.11, -.25);
  compact(body);
  const wheels = [];
  const wheel = (r, x, z, tube) => {
    const w = new THREE.Group(); w.position.set(x, r + tube, z); g.add(w);
    add(w, new THREE.TorusGeometry(r, tube, 8, 28), black, 0, 0, 0, 0, Math.PI / 2);
    add(w, new THREE.TorusGeometry(r * .86, .012, 6, 28), steel, Math.sign(x) * .05, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) add(w, B(.014, r * 2, .014), steel, 0, 0, 0, i * Math.PI / 4);
    add(w, C(.05, .1), lit('#ff2a2a', 1), 0, 0, 0, 0, 0, Math.PI / 2);
    compact(w); wheels.push({ w, r });
  };
  for (const s of [-1, 1]) { wheel(.34, s * .38, -.12, .035); wheel(.09, s * .27, .46, .03); }
  /* twin rocket pipes */
  const flames = [];
  for (const s of [-1, 1]) { add(g, C(.06, .3), steel, s * .16, .42, -.38, Math.PI / 2); flames.push(add(g, new THREE.ConeGeometry(.055, .42, 10), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .85, toneMapped: false }), s * .16, .42, -.74, -Math.PI / 2)); }
  let spin = 0;
  return {
    g,
    roll(dist, t) {
      spin += dist;
      for (const { w, r } of wheels) w.rotation.x = spin / r;
      flames.forEach((f, i) => { f.visible = dist > .02; f.scale.set(1, .7 + Math.sin(t * 40 + i * 2) * .3, 1); });
      body.position.y = Math.sin(t * 22) * Math.min(.012, dist * .08);
    },
  };
}

/* the rare ones: low, wide, loud, with a wing and a glow underneath */
export function buildSuper(color) {
  const g = new THREE.Group(), paint = mat(color, { rough: .12, metal: .75 }), dark = mat('#101116', { rough: .5 }), glass = mat('#0d1620', { rough: .04, metal: .9 }), rim = mat('#d9b04a', { rough: .25, metal: .95 });
  const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  add(B(2.02, .34, 4.3), paint, 0, .52, 0); add(B(1.9, .16, 1.5), paint, 0, .72, -1.35, .09); add(B(2.06, .1, .5), dark, 0, .32, -2.12);
  add(B(1.5, .36, 1.5), glass, 0, .87, .15); add(B(1.42, .08, .8), paint, 0, 1.08, .3); add(B(1.44, .06, .9), dark, 0, .92, 1.3, -.22);
  add(B(1.96, .24, 1.2), paint, 0, .74, 1.45);
  for (const s of [-1, 1]) { add(B(.09, .34, .12), dark, s * .7, 1.03, 2.0); add(B(.06, .16, .9), dark, s * 1.02, .6, .55); add(B(.5, .06, .05), lit('#eaf6ff', 1.6), s * .66, .62, -2.16); add(B(.7, .07, .04), lit('#ff1030', 1.6), s * .55, .72, 2.16); add(B(.05, .03, 3), lit(color, 2), s * .96, .28, 0); add(new THREE.CylinderGeometry(.09, .09, .2, 10), rim, s * .45, .46, 2.16, Math.PI / 2); }
  add(B(2.1, .06, .45), paint, 0, 1.22, 2.02);
  for (const x of [-.98, .98]) for (const z of [-1.42, 1.42]) {
    const t = new THREE.CylinderGeometry(.4, .4, .34, 20).rotateZ(Math.PI / 2); add(t, dark, x, .4, z);
    add(new THREE.CylinderGeometry(.24, .24, .36, 8).rotateZ(Math.PI / 2), rim, x, .4, z);
  }
  return compact(g);
}

/* Two hypercars from the future: a low blade of a body, a bubble canopy, glowing wheels and jets out the back. */
export function buildHyper(color, glow) {
  const g = new THREE.Group(), paint = mat(color, { rough: .08, metal: .9 }), dark = mat('#0a0b10', { rough: .4, metal: .6 }), glass = mat('#0a1826', { rough: .02, metal: 1 }), neon = lit(glow, 2.6);
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  add(B(1.7, .24, 4.6), paint, 0, .46, 0); add(B(1.3, .12, 1.7), paint, 0, .6, -1.45, .13); add(B(.8, .08, .9), paint, 0, .44, -2.55, .12); add(B(2.2, .07, 1.0), dark, 0, .28, -2.15);
  add(new THREE.SphereGeometry(.72, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .72, 1.75), glass, 0, .58, .1);
  add(B(.07, .5, 1.5), paint, 0, .92, 1.45, -.1);
  for (const s of [-1, 1]) {
    /* side pods and fins */
    add(B(.42, .34, 1.5), paint, s * .98, .52, 1.25); add(B(.42, .22, 1.2), paint, s * .98, .46, -1.45);
    add(B(.06, .42, 1.1), dark, s * 1.14, .86, 1.65, -.2); add(B(.07, .04, 1.1), neon, s * 1.14, 1.09, 1.65, -.2);
    add(B(.04, .05, 4.2), neon, s * .87, .33, 0); add(B(.5, .04, .07), neon, s * .5, .55, -2.31, 0, s * -.35);
    add(B(.62, .08, .05), lit('#ff1a4a', 2.2), s * .58, .62, 2.32);
    add(new THREE.CylinderGeometry(.22, .26, .5, 16), dark, s * .42, .5, 2.3, Math.PI / 2);
    add(new THREE.TorusGeometry(.2, .035, 8, 20), neon, s * .42, .5, 2.56);
    for (const z of [-1.45, 1.45]) {
      add(new THREE.CylinderGeometry(.42, .42, .36, 22).rotateZ(Math.PI / 2), dark, s * 1.08, .42, z);
      add(new THREE.TorusGeometry(.3, .04, 8, 28).rotateY(Math.PI / 2), neon, s * 1.28, .42, z);
    }
  }
  add(B(2.3, .06, .42), paint, 0, 1.0, 2.2); add(B(2.32, .03, .06), neon, 0, 1.04, 2.4);
  compact(g);
  /* the jets, only lit while the boost is on */
  const flames = new THREE.Group(), fire = new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(.19, 1.9, 12, 1, true), fire); f.rotation.x = Math.PI / 2; f.position.set(s * .42, .5, 3.5); flames.add(f); }
  flames.visible = false; g.add(flames);
  return { g, flames };
}
