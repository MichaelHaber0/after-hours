/* The strange locals. Each one has the same shape as a person ({g, body, arms, legs}) so the crowd code can walk them. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
export function part(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
export const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => part(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), c);
export const box = (w, h, d, x, y, z, c, rz = 0) => part(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), c);
export const cyl = (rt, rb, h, x, y, z, c, rz = 0, rx = 0, seg = 10) => part(new THREE.CylinderGeometry(rt, rb, h, seg).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
export const cone = (r, h, x, y, z, c, rz = 0, rx = 0) => part(new THREE.ConeGeometry(r, h, 14).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
export const ring = (r, t, x, y, z, c) => part(new THREE.TorusGeometry(r, t, 6, 20).translate(x, y, z), c);
export const mesh = (parts, mat = paint) => new THREE.Mesh(mergeGeometries(parts), mat);
export const eyes = (y, z, gap, r, white = '#fff') => [-1, 1].flatMap((s) => [ball(r, s * gap, y, z, white), ball(r * .45, s * gap, y, z + r * .8, '#111')]);
/* a face scribbled on with a marker */
function doodle(w, h, draw) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; draw(x);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
}
const scribble = (x) => {
  x.strokeStyle = '#111'; x.lineWidth = 6;
  for (const [cx, r] of [[40, 13], [90, 17]]) { x.beginPath(); x.arc(cx, 46, r, .3, 6.6); x.stroke(); x.fillStyle = '#111'; x.beginPath(); x.arc(cx + 3, 48, 5, 0, 7); x.fill(); }
  x.beginPath(); x.moveTo(28, 86); x.quadraticCurveTo(52, 112, 74, 96); x.quadraticCurveTo(90, 86, 106, 80); x.stroke();
  x.lineWidth = 4; x.beginPath(); x.moveTo(24, 22); x.lineTo(52, 26); x.moveTo(74, 18); x.lineTo(108, 14); x.stroke();
};

/* pivoting limbs: thin chicken ones, or plain sticks and gloves */
function limbs(body, { x = .25, shoulder = 1.1, hip = .7, color = '#e8a11c', chicken = false, hand = '#fff' }) {
  const limb = (px, py, parts) => { const p = new THREE.Group(); p.position.set(px, py, 0); p.add(mesh(parts)); body.add(p); return p; };
  const toes = (y, z, len) => [-.7, 0, .7].map((a) => part(new THREE.CylinderGeometry(.008, .022, len, 6).rotateX(Math.PI / 2).translate(0, 0, len / 2).rotateY(a).translate(0, y, z), color));
  const arms = [-1, 1].map((s) => limb(s * x, shoulder, chicken
    ? [cyl(.028, .022, .42, s * .06, -.2, 0, color, s * .3), ...toes(-.42, .0, .17).map((t) => t.translate(s * .12, 0, 0))]
    : [cyl(.035, .03, .46, s * .05, -.22, 0, color, s * .2), ball(.065, s * .1, -.47, 0, hand)]));
  const legs = [-1, 1].map((s) => limb(s * x * .55, hip, chicken
    ? [cyl(.04, .03, hip, 0, -hip / 2, 0, color), ball(.045, 0, -hip * .5, 0, color), ...toes(-hip + .025, 0, .22), cyl(.008, .018, .1, 0, -hip + .02, -.05, color, 0, -Math.PI / 2)]
    : [cyl(.05, .04, hip, 0, -hip / 2, 0, color), box(.13, .08, .24, 0, -hip + .04, .05, '#222')]));
  return { arms, legs };
}

const BUILD = {
  rock(b) {
    const stone = part(new THREE.DodecahedronGeometry(.46, 1).scale(1.05, .88, .8).translate(0, 1.02, 0), '#8b8a84');
    b.add(mesh([stone, ball(.06, -.28, 1.28, .22, '#77766f'), ball(.05, .3, .78, .27, '#9d9c95')]));
    const face = doodle(.52, .52, scribble); face.position.set(0, 1.04, .405); b.add(face);
    return { ...limbs(b, { x: .45, shoulder: 1.05, hip: .66, chicken: true }), h: 1.85 };
  },
  wizard(b) {
    b.add(mesh([cone(.42, 1.35, 0, .68, 0, '#3b2a8f'), ball(.17, 0, 1.45, 0, '#eab896'), cone(.17, .5, 0, 1.2, .1, '#f2f2f2', Math.PI), ball(.07, 0, 1.4, .17, '#f2f2f2', 2, .6, 1),
      ...eyes(1.5, .14, .06, .03), cyl(.33, .33, .03, 0, 1.6, 0, '#2a1d6b'), cone(.22, .62, .03, 1.92, 0, '#3b2a8f', -.12), ball(.035, .09, 1.82, .15, '#ffd23f'), ball(.025, -.07, 2.0, .1, '#ffd23f'), ball(.03, .1, .7, .3, '#ffd23f')]));
    const staff = mesh([cyl(.025, .025, 1.5, .48, .85, .1, '#6b4426')]), orb = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshBasicMaterial({ color: '#7dfff0', toneMapped: false }));
    orb.position.set(.48, 1.66, .1); b.add(staff, orb);
    return { ...limbs(b, { x: .24, shoulder: 1.18, hip: .2, color: '#3b2a8f', hand: '#eab896' }), h: 2.55, anim: (t) => orb.scale.setScalar(1 + Math.sin(t * 5) * .25) };
  },
  mushroom(b) {
    b.add(mesh([cyl(.2, .28, .85, 0, .78, 0, '#efe2c4'), part(new THREE.SphereGeometry(.56, 18, 10, 0, 7, 0, 1.6).scale(1, .75, 1).translate(0, 1.18, 0), '#d7263d'),
      cyl(.55, .55, .02, 0, 1.19, 0, '#f5e9d0'), ...[[0, 1.6, .0], [.32, 1.4, .3], [-.36, 1.38, .24], [.2, 1.45, -.38], [-.2, 1.52, -.25]].map(([x, y, z]) => ball(.08, x, y, z, '#fff', 1, .5, 1)), ...eyes(.98, .21, .09, .045), box(.14, .025, .02, 0, .83, .25, '#7a3b3b')]));
    return { ...limbs(b, { x: .24, shoulder: .9, hip: .42, color: '#efe2c4' }), h: 2.0 };
  },
  eyeball(b) {
    b.add(mesh([ball(.4, 0, 1.3, 0, '#f7f3ee'), ball(.19, 0, 1.3, .28, '#2aa9c9', 1, 1, .6), ball(.09, 0, 1.3, .39, '#0a0a0a', 1, 1, .5), ball(.03, .05, 1.36, .43, '#fff'),
      ...[-1, 1].flatMap((s) => [cone(.14, .55, s * .55, 1.42, -.1, '#c9b8ff', -s * 1.9), box(.3, .03, .02, s * .14, 1.66, .22, '#c0392b', s * -.5)])]));
    return { ...limbs(b, { x: .2, shoulder: .95, hip: .5, color: '#c0392b', hand: '#c0392b' }), h: 2.05, float: .22 };
  },
  frog(b) {
    b.add(mesh([ball(.36, 0, .92, 0, '#4caf3f', 1, 1.1, .85), ball(.3, 0, .86, .06, '#cfe8a0', .85, .95, .85), ball(.3, 0, 1.36, .02, '#4caf3f', 1.3, .75, 1), ...[-1, 1].flatMap((s) => [ball(.12, s * .2, 1.56, .08, '#4caf3f'), ball(.085, s * .2, 1.58, .15, '#fff'), ball(.04, s * .2, 1.58, .23, '#111')]),
      box(.42, .022, .02, 0, 1.3, .315, '#1d4a18'), cyl(.2, .2, .03, 0, 1.68, -.02, '#111'), cyl(.13, .13, .3, 0, 1.84, -.02, '#111'), cyl(.135, .135, .05, 0, 1.74, -.02, '#c0392b'), ring(.1, .008, .2, 1.58, .25, '#d9b44a')]));
    return { ...limbs(b, { x: .34, shoulder: 1.06, hip: .55, color: '#3a8f30', hand: '#4caf3f' }), h: 2.3 };
  },
  tv(b) {
    b.add(mesh([box(.42, .62, .24, 0, 1.02, 0, '#3a3f4a'), box(.1, .5, .02, 0, 1.05, .125, '#c0392b'), box(.72, .56, .44, 0, 1.66, 0, '#8a6238'), box(.56, .44, .02, -.04, 1.66, .222, '#101418'),
      cyl(.012, .012, .4, -.14, 2.1, 0, '#bbb', .5), cyl(.012, .012, .4, .14, 2.1, 0, '#bbb', -.5), ball(.03, .31, 1.76, .23, '#ddd'), ball(.03, .31, 1.62, .23, '#ddd')]));
    const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.52, .4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(-.04, 1.66, .236); b.add(screen);
    let next = 0;
    const show = (t) => { if (t < next) return; next = t + .25; const hue = (t * 40) % 360; x.fillStyle = `hsl(${hue},70%,45%)`; x.fillRect(0, 0, 64, 48); x.fillStyle = '#fff'; for (let i = 0; i < 60; i++) x.fillRect(Math.random() * 64, Math.random() * 48, 2, 1);
      x.fillRect(14, 14, 9, 9); x.fillRect(40, 14, 9, 9); x.fillRect(18, 34, 28, Math.sin(t * 9) > 0 ? 7 : 3); tex.needsUpdate = true; };
    show(0);
    return { ...limbs(b, { x: .25, shoulder: 1.28, hip: .72, color: '#3a3f4a' }), h: 2.55, anim: show };
  },
  ghost(b) {
    const sheet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, transparent: true, opacity: .82, emissive: '#334466' });
    b.add(mesh([ball(.32, 0, 1.45, 0, '#f4f7ff'), part(new THREE.CylinderGeometry(.32, .5, 1.0, 16, 1, true).translate(0, .96, 0), '#f4f7ff'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(.12, .22, Math.cos(i * .785) * .4, .38, Math.sin(i * .785) * .4, '#f4f7ff', Math.PI))], sheet));
    b.add(mesh([ball(.06, -.11, 1.5, .29, '#111', 1, 1.6, .5), ball(.06, .11, 1.5, .29, '#111', 1, 1.6, .5), ball(.07, 0, 1.3, .31, '#111', 1, 1.2, .4)]));
    const empty = () => { const g = new THREE.Group(); b.add(g); return g; };
    return { arms: [empty(), empty()], legs: [empty(), empty()], h: 2.1, float: .2 };
  },
  alien(b) {
    b.add(mesh([ball(.2, 0, .95, 0, '#7ddf5f', 1, 1.5, .8), ball(.34, 0, 1.52, 0, '#8cf06a', 1.15, 1, .95), ...[-1, 1].flatMap((s) => [ball(.12, s * .15, 1.52, .26, '#0a0a12', 1, 1.5, .5), ball(.025, s * .12, 1.6, .325, '#fff'),
      cyl(.01, .01, .32, s * .16, 1.98, 0, '#5ab843', -s * .4), ball(.05, s * .23, 2.13, 0, '#ff4fd8')]), box(.1, .02, .02, 0, 1.3, .29, '#245a1a')]));
    return { ...limbs(b, { x: .19, shoulder: 1.15, hip: .65, color: '#7ddf5f', hand: '#8cf06a' }), h: 2.45 };
  },
  banana(b) {
    b.add(mesh([...[[-.04, .72, -.16], [0, 1.02, 0], [0, 1.34, .04], [-.07, 1.62, .24]].map(([x, y, rz]) => cyl(.21, .23, .36, x, y, 0, '#ffd93b', rz)), ball(.21, -.12, 1.78, 0, '#ffd93b'), cyl(.04, .06, .16, -.18, 1.97, 0, '#5a3a22', .4), ball(.2, -.08, .55, 0, '#e6b91e'),
      ...eyes(1.46, .2, .08, .06), box(.18, .04, .02, 0, 1.28, .225, '#7a3b3b'), cone(.06, .34, 0, 1.0, .235, '#c0392b', Math.PI), box(.09, .06, .02, 0, 1.18, .23, '#c0392b')]));
    return { ...limbs(b, { x: .25, shoulder: 1.15, hip: .58, color: '#222' }), h: 2.35 };
  },
  cactus(b) {
    b.add(mesh([cyl(.24, .26, 1.1, 0, .95, 0, '#2f8f4e'), ball(.24, 0, 1.5, 0, '#2f8f4e'), ...[-1, 1].flatMap((s) => [cyl(.09, .09, .3, s * .36, 1.02, 0, '#2f8f4e', 1.57), cyl(.085, .09, .42, s * .5, 1.2, 0, '#2f8f4e'), ball(.085, s * .5, 1.41, 0, '#2f8f4e')]),
      ...eyes(1.3, .22, .09, .055), box(.16, .03, .02, 0, 1.12, .25, '#14401f'), cyl(.42, .42, .035, 0, 1.68, 0, '#8a5a28'), cyl(.19, .23, .2, 0, 1.78, 0, '#8a5a28'), ball(.07, .2, 1.72, .2, '#ff5fa2'),
      ...Array.from({ length: 24 }, (_, i) => cone(.012, .09, Math.cos(i * 2.4) * .27, .5 + i * .04, Math.sin(i * 2.4) * .27, '#f4f0c0', -Math.cos(i * 2.4) * 1.57, Math.sin(i * 2.4) * 1.57))]));
    return { ...limbs(b, { x: .2, shoulder: .8, hip: .42, color: '#2f8f4e', hand: '#2f8f4e' }), h: 2.3 };
  },
  moon(b) {
    b.add(mesh([box(.3, .7, .18, 0, 1.0, 0, '#1b1f3a'), ball(.4, 0, 1.75, 0, '#f4eeb8', 1, 1, .7), ball(.07, -.22, 1.95, .22, '#d8d090', 1, 1, .4), ball(.05, .26, 1.6, .24, '#d8d090', 1, 1, .4),
      box(.14, .022, .02, -.13, 1.8, .285, '#3a3420', -.15), box(.14, .022, .02, .13, 1.8, .285, '#3a3420', .15), ball(.05, 0, 1.7, .3, '#e6dc9a'), box(.18, .022, .02, 0, 1.55, .26, '#3a3420'), cone(.16, .5, .25, 2.2, -.05, '#1b1f3a', -.8), ball(.07, .45, 2.36, -.05, '#fff')]));
    return { ...limbs(b, { x: .18, shoulder: 1.3, hip: .68, color: '#1b1f3a', hand: '#f4eeb8' }), h: 2.65 };
  },
  toaster(b) {
    b.add(mesh([box(.78, .55, .42, 0, 1.0, 0, '#c9ced6'), ball(.21, -.39, 1.05, 0, '#c9ced6', .5, 1.3, 1), ball(.21, .39, 1.05, 0, '#c9ced6', .5, 1.3, 1), box(.5, .04, .1, 0, 1.285, .08, '#222'), box(.5, .04, .1, 0, 1.285, -.08, '#222'), ...eyes(1.08, .21, .13, .07), box(.2, .04, .02, 0, .88, .215, '#333'), box(.05, .16, .08, .46, .95, .05, '#222')]));
    const bread = mesh([box(.36, .34, .06, 0, 0, .08, '#e2b36a'), box(.36, .34, .06, 0, 0, -.08, '#e2b36a')]); b.add(bread);
    return { ...limbs(b, { x: .46, shoulder: 1.0, hip: .72, color: '#555' }), h: 2.0, anim: (t) => (bread.position.y = 1.36 + Math.max(0, Math.sin(t * 1.7)) ** 6 * .55) };
  },
  cone(b) {
    b.add(mesh([cone(.34, 1.1, 0, 1.15, 0, '#ff6a13'), box(.72, .07, .72, 0, .62, 0, '#ff6a13'), cyl(.19, .23, .14, 0, 1.12, 0, '#fff'), cyl(.1, .13, .12, 0, 1.4, 0, '#fff'), ...eyes(.92, .27, .1, .055), box(.13, .025, .02, 0, .76, .31, '#5a1f00')]));
    return { ...limbs(b, { x: .26, shoulder: .95, hip: .6, color: '#ff6a13' }), h: 2.05 };
  },
  pickle(b) {
    b.add(mesh([ball(.24, 0, 1.08, 0, '#6b9e2a', 1, 2.3, 1), ...Array.from({ length: 16 }, (_, i) => ball(.035, Math.cos(i * 2.3) * .22, .72 + i * .045, Math.sin(i * 2.3) * .22, '#557f1f')), ...eyes(1.34, .2, .08, .06), box(.15, .03, .02, 0, 1.12, .245, '#22300c'), box(.3, .05, .02, 0, 1.36, .27, '#111')]));
    return { ...limbs(b, { x: .22, shoulder: 1.02, hip: .6, color: '#6b9e2a', hand: '#6b9e2a' }), h: 2.0 };
  },
  disco(b) {
    b.add(mesh([box(.36, .62, .22, 0, 1.02, 0, '#7b2ff7'), box(.12, .12, .02, 0, 1.2, .115, '#ffd23f', .78)]));
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), new THREE.MeshStandardMaterial({ color: '#dfe8ff', metalness: .9, roughness: .15, flatShading: true, emissive: '#222244' })); globe.position.y = 1.66; b.add(globe);
    return { ...limbs(b, { x: .22, shoulder: 1.28, hip: .72, color: '#7b2ff7' }), h: 2.2, anim: (t) => { globe.rotation.y = t * 1.4; globe.material.emissive.setHSL((t * .2) % 1, .8, .25); } };
  },
};

export function creature(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const made = BUILD[kind](body);
  g.userData.h = made.h;
  return { g, body, arms: made.arms, legs: made.legs, anim: made.anim, float: made.float || 0 };
}
