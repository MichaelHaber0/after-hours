/* The Deep: a cave that winds down into the hill, the things that live in it, and the very old man at the bottom. */
import * as THREE from 'three';
import { G, rr, pick, smooth, mat, bake, boxGeo, Frame, textPlane, canvasTex } from './util.js';
import { ball, box, cyl, cone, ring, mesh } from './creatures.js';

/* ---------- layout ---------- */
const SEGS = [[-188, -134, -240, -134], [-240, -134, -240, -118], [-240, -118, -212, -118]];
const RECTS = [[-243, -188, -137, -131], [-243, -237, -137, -115], [-243, -211.5, -121, -115], [-213, -195, -127.5, -109.5]];
const CHAMBER = RECTS[3];
const AREA = [-254, -184, -148, -102];
const DEPTH = 4.5, CELL = 1.5, HEAD = 4.2, TOP = 4.4;
const inRect = ([x0, x1, z0, z1], x, z, pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
const open = (x, z) => RECTS.some((r) => inRect(r, x, z));
/* how far along the path a point is */
function along(x, z) {
  if (inRect(CHAMBER, x, z, 1.5)) return 96;
  let best = 0, bd = 1e9, run = 0;
  for (const [ax, az, bx, bz] of SEGS) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < bd) { bd = d; best = run + t * len; }
    run += len;
  }
  return best;
}
const floorAt = (x, z) => -DEPTH * smooth(6, 90, along(x, z));
/* the ground height inside the cave, or null anywhere else */
export function caveFloor(x, z) {
  if (x > -188 || x < AREA[0] || z < AREA[2] || z > AREA[3]) return null;
  return RECTS.some((r) => inRect(r, x, z, CELL)) ? floorAt(x, z) : null;
}
/* how strongly the hills are flattened around the cave (0 = flat) */
export function caveFlat(x, z) {
  const [x0, x1, z0, z1] = AREA;
  return smooth(0, 12, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
}
export const inCaveArea = (x, z) => x > AREA[0] && x < AREA[1] && z > AREA[2] && z < AREA[3];
/* 0 outside, rising to 1 the deeper you are */
export function caveDeep(x, z) {
  if (x > -189 || !open(x, z)) return 0;
  return .25 + .75 * along(x, z) / 96;
}

/* ---------- red eyes ---------- */
const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff1414', toneMapped: false });
let haloMat;
function halo(size) {
  if (!haloMat) {
    const t = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,90,70,.9)'); g.addColorStop(.3, 'rgba(255,20,10,.45)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }, false);
    haloMat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  }
  const s = new THREE.Sprite(haloMat); s.scale.setScalar(size); return s;
}
export function redEyes(parent, y, z, gap, r, x = 0) {
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), eyeMat); e.position.set(x + s * gap, y, z); parent.add(e);
    const h = halo(r * 6); h.position.set(x + s * gap, y, z + r); parent.add(h);
  }
}
const glow = (parts, c, ei = .9) => new THREE.Mesh(mesh(parts).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: c, emissiveIntensity: ei, roughness: .6 }));

/* ---------- the things down there ---------- */
const THINGS = [
  { name: 'The Grinner', x: -212, z: -136, face: 0, lines: ['you came DOWN', 'smile with me', 'i have been waiting since tuesday', 'hehehehehe'], build(g) {
    g.add(mesh([cyl(.16, .2, 1.3, 0, 1.3, 0, '#0c0a10'), ball(.34, 0, 2.3, 0, '#0c0a10', 1, 1.15, .9), ...[-1, 1].flatMap((s) => [cyl(.05, .04, 1.7, s * .38, 1.2, .05, '#0c0a10', s * .16), cyl(.07, .05, .7, s * .13, .35, 0, '#0c0a10'), ...[-1, 0, 1].map((k) => cone(.022, .3, s * .53 + k * .06, .25, .05, '#0c0a10', 3.14))])]));
    g.add(glow([ring(.2, .035, 0, 0, 0, '#fff').rotateZ(Math.PI).scale(1, .55, 1).translate(0, 2.22, .3), ...Array.from({ length: 9 }, (_, i) => box(.012, .1, .02, -.16 + i * .04, 2.14 - Math.sin(i / 8 * 3.14) * .07, .31, '#222'))], '#888'));
    redEyes(g, 2.42, .29, .12, .05);
    return (t) => { g.rotation.z = Math.sin(t * .8) * .08; g.scale.y = 1 + Math.sin(t * 2.3) * .03; };
  } },
  { name: 'Mother Eyes', x: -226, z: -131.9, face: Math.PI, lines: ['i see you. and you. and you.', 'blink for me', 'so many of you tonight'], build(g) {
    const b = new THREE.Group(); b.position.y = 1.05; g.add(b);
    b.add(mesh([ball(.75, 0, 0, 0, '#6a2f6e', 1.2, 1, .8), ...Array.from({ length: 14 }, (_, i) => cyl(.02, .09, .9, Math.cos(i * .9) * .7, -.65, Math.sin(i * .9) * .35, '#57265a', Math.cos(i * .9) * .7))]));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 + (i % 3) * .2, x = Math.cos(a) * r * 1.5, y = Math.sin(a) * r, z = .56 - (x * x + y * y) * .18; const w = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), mat('#f3e9d8')); w.position.set(x, y, z); b.add(w); const e = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), eyeMat); e.position.set(x, y, z + .085); b.add(e); }
    const h = halo(1.9); h.position.set(0, 0, .75); b.add(h);
    return (t) => { b.scale.set(1 + Math.sin(t * 1.7) * .08, 1 - Math.sin(t * 1.7) * .08, 1); b.position.y = 1.05 + Math.sin(t * .9) * .1; };
  } },
  { name: 'Longneck', x: -241.4, z: -135.6, face: .8, lines: ['come closer. closer. closer.', 'my head got here first', 'what year is it up there'], build(g) {
    g.add(mesh([ball(.42, 0, .75, 0, '#7fae8a', 1, 1.1, 1.2), ...[-1, 1].flatMap((s) => [cyl(.07, .06, .75, s * .28, .36, .2, '#5c8a68'), cyl(.07, .06, .75, s * .28, .36, -.22, '#5c8a68')])]));
    const neck = Array.from({ length: 11 }, () => { const s = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), mat('#7fae8a')); g.add(s); return s; });
    const head = new THREE.Group(); g.add(head);
    head.add(mesh([ball(.27, 0, 0, 0, '#9fc9a6', 1, 1.1, 1), ball(.1, 0, -.12, .22, '#5c8a68', 1.3, .5, .8), ...Array.from({ length: 7 }, (_, i) => cone(.015, .07, -.09 + i * .03, -.1, .29, '#fff', 3.14))]));
    redEyes(head, .06, .24, .11, .055);
    return (t) => {
      const sx = Math.sin(t * .9) * .55, top = 2.75 + Math.sin(t * .6) * .45, fz = .55 + Math.sin(t * .5) * .35;
      neck.forEach((s, i) => { const u = (i + 1) / 12; s.position.set(sx * u * u + Math.sin(u * 6 + t * 2) * .09, .9 + (top - .9) * u, fz * u * u); });
      head.position.set(sx, top, fz); head.rotation.z = Math.sin(t * 1.3) * .5;
    };
  } },
  { name: 'The Ceiling Guy', x: -240, z: -124, face: Math.PI, ceiling: true, lines: ['the floor is up here', 'do not look up. too late.', 'i dropped my keys'], build(g) {
    const b = new THREE.Group(); g.add(b);
    b.add(mesh([ball(.32, 0, 0, 0, '#2a2030', 1, .7, 1.3), ball(.22, 0, -.22, .42, '#d7c3b0', 1, 1.1, 1), ...[-1, 1].flatMap((s) => [-1, 0, 1].flatMap((k) => [cyl(.035, .03, .75, s * .55, .14, k * .35, '#2a2030', s * 1.2), cyl(.028, .012, .55, s * .92, .5, k * .42, '#2a2030', -s * .35)]))]));
    redEyes(b, -.2, .63, .09, .048);
    return (t, d) => { b.position.y = -.35 - (d < 5 ? (5 - d) * .26 : 0) + Math.sin(t * 2) * .05; b.rotation.z = Math.sin(t * 1.4) * .12; };
  } },
  { name: 'The Melting Man', x: -231, z: -116.2, face: Math.PI, lines: ['i was tall this morning', 'is it warm or is it me', 'take my hand. no, keep it.'], build(g) {
    const b = new THREE.Group(); g.add(b);
    b.add(mesh([cyl(.22, .5, 1.3, 0, .65, 0, '#d9a06a'), ball(.3, 0, 1.5, 0, '#e8b47c', 1, 1.2, 1), ...Array.from({ length: 16 }, (_, i) => ball(.07, Math.cos(i * 2.4) * (.24 + i * .014), 1.45 - i * .09, Math.sin(i * 2.4) * (.24 + i * .014), '#e8b47c', 1, 2.2, 1)), ball(.6, 0, .04, 0, '#c98f5c', 1.2, .12, 1.1), ball(.09, 0, 1.34, .28, '#3a1a10', 1, 1.8, .4)]));
    redEyes(b, 1.62, .26, .12, .055);
    return (t) => { const k = Math.sin(t * .7) * .14; b.scale.set(1 + k, 1 - k, 1 + k); };
  } },
  { name: 'The Little Choir', x: -224, z: -119.9, face: 0, lines: ['♪ down, down, down ♪', '♪ nobody leaves the same ♪', '♪ la la LA LA la ♪'], build(g) {
    const kids = [-.75, 0, .75].map((x, i) => {
      const k = new THREE.Group(); k.position.x = x; g.add(k);
      const c = ['#e0485c', '#4f8fe8', '#b45ce0'][i];
      k.add(mesh([cyl(.13, .2, .55, 0, .28, 0, '#f1e6d0'), ball(.34, 0, .68, 0, c, 1, .65, 1), ball(.07, -.15, .86, .14, '#fff'), ball(.06, .17, .84, .1, '#fff'), ball(.07, 0, .3, .17, '#3a1414', 1, 1.4, .4)]));
      redEyes(k, .46, .17, .07, .035); return k;
    });
    return (t) => kids.forEach((k, i) => { k.position.y = Math.abs(Math.sin(t * 3 + i * 1.3)) * .16; k.rotation.z = Math.sin(t * 3 + i) * .15; });
  } },
  { name: 'The Two Tall Ones', x: -216, z: -116.1, face: Math.PI, lines: ['we were one. then we rounded the corner.', 'which of us are you talking to', 'both'], build(g) {
    const two = [-.45, .45].map((x) => { const k = new THREE.Group(); k.position.x = x; g.add(k); k.add(mesh([cone(.3, 2.5, 0, 1.25, 0, '#16121f'), ball(.17, 0, 2.55, 0, '#e9e4ea', 1, 1.5, 1)])); redEyes(k, 2.6, .16, .065, .033); return k; });
    return (t) => two.forEach((k, i) => (k.rotation.z = Math.sin(t * .7 + i * Math.PI) * .12));
  } },
  { name: 'The Floating Faces', x: -202, z: -134, face: Math.PI / 2, lines: ['turn back. kidding.', 'you have a nice face. can we keep it', 'deeper'], build(g) {
    const faces = ['#f4f0e6', '#e8c547', '#5ad6c8'].map((c) => { const f = new THREE.Group(); g.add(f); f.add(mesh([ball(.23, 0, 0, 0, c, 1, 1.35, .35), box(.16, .025, .02, 0, -.14, .085, '#14101a')])); redEyes(f, .06, .085, .08, .037); return f; });
    return (t) => faces.forEach((f, i) => { const a = t * .7 + i * 2.09; f.position.set(Math.sin(a) * .5, 2.4 + Math.sin(t * 1.6 + i * 2) * .3, Math.cos(a) * 2.2); f.rotation.z = Math.sin(t + i) * .4; });
  } },
  { name: 'The Big Moth', x: -205, z: -113, face: Math.PI, lines: ['*wet flapping*', 'the lamp told me about you'], build(g) {
    const b = new THREE.Group(); g.add(b);
    b.add(mesh([ball(.18, 0, 0, 0, '#7a6a52', 1, 2, 1), ball(.16, 0, .4, .05, '#948266'), ...[-1, 1].map((s) => cyl(.012, .012, .45, s * .12, .68, .05, '#3a3226', -s * .5))]));
    const wings = [-1, 1].map((s) => { const w = new THREE.Group(); b.add(w); w.add(glow([ball(.55, s * .6, .12, -.04, '#8a4fb0', 1, .75, .04), ball(.34, s * .45, -.42, -.04, '#4fb0a0', 1, .8, .04), ball(.13, s * .72, .18, 0, '#ffd23f', 1, 1, .1)], '#2a1438', .8)); return w; });
    redEyes(b, .44, .18, .09, .055);
    return (t) => { wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * Math.sin(t * 7) * .7)); b.position.y = 2.7 + Math.sin(t * 2.1) * .25; };
  } },
];

function oldMan(g) {
  const robe = '#3b2a4f', skin = '#c9a98d', white = '#f2f2f4';
  const hair = [];
  for (let i = 0; i < 46; i++) { const a = -2.5 + i / 45 * 5, len = .65 + (i % 5) * .09, x = Math.sin(a) * .2, z = -Math.cos(a) * .19 + .12; hair.push(cyl(.028, .006, len, x * 1.25, 1.66 - len / 2, z - .02, white, x * .5, z < .1 ? .12 : 0, 5)); }
  const beard = [];
  for (let i = 0; i < 30; i++) { const x = ((i % 6) - 2.5) * .045, len = .55 + ((i * 7) % 5) * .1 - Math.abs(x) * 1.4; beard.push(cyl(.03, .004, len, x, 1.45 - len / 2, .33 + (i % 3) * .022, white, x * .5, -.08, 5)); }
  g.add(mesh([cone(.62, 1.35, 0, .66, 0, robe), ball(.33, 0, 1.22, -.05, robe, 1.05, 1.1, .9), ball(.19, 0, 1.64, .14, skin, 1, 1.12, 1),
    ball(.045, 0, 1.61, .35, '#b98f74', .9, 1.3, 1), ...[-1, 1].flatMap((s) => [cyl(.022, .012, .17, s * .085, 1.71, .31, white, s * 1.35), cyl(.026, .008, .2, s * .08, 1.53, .33, white, s * 1.1), box(.075, .006, .008, s * .13, 1.63, .3, '#8a6a55', s * .4)]),
    box(.19, .006, .008, 0, 1.765, .3, '#8a6a55'), box(.15, .006, .008, 0, 1.795, .28, '#8a6a55'), ball(.16, 0, 1.8, .08, white, 1.15, .55, 1.15), ...hair, ...beard,
    ...[-1, 1].map((s) => cyl(.08, .11, .62, s * .36, 1.04, .14, robe, s * .45, -.55)), ball(.065, -.46, .8, .32, skin), ball(.065, .46, .8, .32, skin), cyl(.028, .036, 1.9, .5, .95, .34, '#5a3d24'), ring(.1, .022, .5, 1.95, .34, '#5a3d24')]));
  redEyes(g, 1.665, .315, .062, .026);
  const orb = glow([ball(.075, 0, 0, 0, '#c99bff')], '#9a4cff', 2); orb.position.set(.5, 1.95, .34); g.add(orb);
  return (t) => { orb.scale.setScalar(1 + Math.sin(t * 4) * .2); g.rotation.z = Math.sin(t * .7) * .018; };
}

export function buildCave(scene) {
  const rock = mat('#4a3d57', { map: 'noise', rough: 1 }), rock2 = mat('#34404a', { map: 'noise', rough: 1 }), dark = mat('#241d2b', { map: 'noise', rough: 1 });
  const at = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
  const lump = new THREE.DodecahedronGeometry(1, 0), spike = new THREE.ConeGeometry(1, 1, 7);
  const solid = (x0, x1, y0, y1, z0, z1) => G.colliders.push({ x0, x1, y0, y1, z0, z1 });
  /* swirling paint on the rock */
  const swirl = canvasTex(256, 256, (x, w) => {
    for (let k = 0; k < 7; k++) { x.strokeStyle = `hsl(${k * 52},100%,60%)`; x.lineWidth = 7; x.beginPath(); for (let px = 0; px <= w; px += 6) { const y = k * 37 + Math.sin(px / w * Math.PI * 4 + k) * 22; px ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke(); }
    for (let i = 0; i < 9; i++) for (let r = 4; r < 26; r += 7) { x.strokeStyle = `hsla(${i * 40 + r * 4},100%,65%,.9)`; x.lineWidth = 3; x.beginPath(); x.arc((i * 97) % 256, (i * 61) % 256, r, 0, 7); x.stroke(); }
  });
  const paint = new THREE.MeshBasicMaterial({ map: swirl, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const caps = ['#ff4fd8', '#3affd0', '#ffd23f', '#6a8cff'].map((c) => mat(c, { emissive: c, ei: 1.1 }));
  const crystals = ['#a86bff', '#41e0ff', '#ff5f8f'].map((c) => mat(c, { emissive: c, ei: .8, rough: .2 }));
  const stem = mat('#e8dcc8'), bone = mat('#d9d2c0');

  /* walls, floor and roof on a grid, so the corners join up by themselves */
  let n = 0;
  for (let x = AREA[0] + CELL / 2; x < -188; x += CELL) for (let z = AREA[2] + CELL / 2; z < AREA[3]; z += CELL) {
    n++;
    const y = floorAt(x, z);
    if (open(x, z)) {
      bake(boxGeo(CELL + .02, .3, CELL + .02), dark, at(x, y - .13, z), false);
      const low = y + HEAD + rr(0, .5);
      bake(boxGeo(CELL + .02, TOP - low, CELL + .02), rock2, at(x, (TOP + low) / 2, z));
      solid(x - CELL / 2, x + CELL / 2, low, TOP, z - CELL / 2, z + CELL / 2);
      if (rr(0, 1) < .13) { const h = rr(.3, 1); bake(spike, rock, at(x + rr(-.5, .5), low - h / 2, z + rr(-.5, .5), 0, Math.PI).scale(new THREE.Vector3(.16, h, .16))); }
      if (rr(0, 1) < .3) bake(lump, rock2, at(x, TOP + rr(-.1, .4), z, rr(0, 6), rr(0, 6), 0, rr(.7, 1.5)));
      continue;
    }
    const near = [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL]].filter(([dx, dz]) => open(x + dx, z + dz));
    const corner = !near.length && [[CELL, CELL], [-CELL, CELL], [CELL, -CELL], [-CELL, -CELL]].some(([dx, dz]) => open(x + dx, z + dz));
    if (!near.length && !corner) continue;
    bake(boxGeo(CELL, TOP + 6, CELL), rock, at(x, (TOP - 6) / 2, z));
    solid(x - CELL / 2, x + CELL / 2, -6, TOP, z - CELL / 2, z + CELL / 2);
    if (rr(0, 1) < .8) bake(lump, rr(0, 1) < .5 ? rock : rock2, at(x, TOP + rr(-.3, .5), z, rr(0, 6), rr(0, 6), 0, rr(1, 2)));
    for (const [dx, dz] of near) {
      const fx = x + dx * .5, fz = z + dz * .5, yaw = Math.atan2(dx, dz), ux = dx / CELL, uz = dz / CELL, fy = floorAt(x + dx, z + dz);
      for (let k = 0; k < 2; k++) bake(lump, k ? rock2 : rock, at(fx + rr(-.5, .5) * (uz ? 1 : 0), fy + .5 + k * 1.9 + rr(-.5, .5), fz + rr(-.5, .5) * (ux ? 1 : 0), rr(0, 6), rr(0, 6), 0, rr(.3, .55)));
      if (n % 3 === 0) bake(new THREE.PlaneGeometry(2.4, 2.6), paint, at(fx + ux * .62, fy + 1.9, fz + uz * .62, yaw), false);
      const roll = rr(0, 1), px = fx + ux * .55 + rr(-.4, .4) * Math.abs(uz), pz = fz + uz * .55 + rr(-.4, .4) * Math.abs(ux);
      if (roll < .17) for (let k = 0; k < 3; k++) { const s = rr(.1, .24), mx = px + rr(-.3, .3), mz = pz + rr(-.3, .3), h = s * rr(1.2, 2.6); bake(new THREE.CylinderGeometry(s * .22, s * .3, h, 6), stem, at(mx, fy + h / 2, mz)); bake(new THREE.SphereGeometry(s, 10, 6, 0, 7, 0, 1.6), caps[(n + k) % 4], at(mx, fy + h, mz)); }
      else if (roll < .28) for (let k = 0; k < 4; k++) { const h = rr(.4, 1.3); bake(spike, crystals[n % 3], at(px + rr(-.2, .2), fy + h * .4, pz + rr(-.2, .2), 0, rr(-.5, .5), rr(-.5, .5)).scale(new THREE.Vector3(.11, h, .11))); }
      else if (roll < .34) { const h = rr(.5, 1.2); bake(spike, rock, at(px, fy + h / 2, pz).scale(new THREE.Vector3(.25, h, .25))); }
      else if (roll < .37) { bake(new THREE.SphereGeometry(.17, 10, 8), bone, at(px, fy + .15, pz, yaw)); bake(boxGeo(.14, .09, .12), bone, at(px + ux * .08, fy + .05, pz + uz * .08, yaw)); for (const s of [-.06, .06]) bake(new THREE.SphereGeometry(.035, 6, 5), dark, at(px + ux * .15 + uz * s, fy + .18, pz + uz * .15 - ux * s)); }
    }
  }

  const live = new THREE.Group(); scene.add(live);
  /* eyes in the walls that blink */
  const blink = [[], [], []];
  let e = 0;
  for (let x = -238; x < -192; x += 3.7) for (const [z0, z1] of [[-136.6, -131.4], [-120.6, -115.4]]) {
    if (z0 < -130 ? x > -192 : x > -213) continue;
    const z = rr(0, 1) < .5 ? z0 : z1, y = floorAt(x, z) + rr(1.2, 3.4);
    if (open(x, z + (z === z0 ? -CELL : CELL))) continue;
    for (const s of [-.11, .11]) blink[e % 3].push(new THREE.SphereGeometry(.05, 8, 6).translate(x + s, y, z + (z === z0 ? .25 : -.25)));
    e++;
  }
  const wallEyes = blink.filter((l) => l.length).map((list) => { const g = new THREE.BufferGeometry(); const flat = list.map((q) => q.toNonIndexed()); g.setAttribute('position', new THREE.Float32BufferAttribute(flat.flatMap((q) => Array.from(q.attributes.position.array)), 3)); const m = new THREE.Mesh(g, eyeMat); live.add(m); return m; });

  const things = THINGS.map((d) => {
    const g = new THREE.Group(), anim = d.build(g), y = floorAt(d.x, d.z);
    g.position.set(d.x, y + (d.ceiling ? HEAD - .2 : 0), d.z); g.rotation.order = 'YXZ'; g.rotation.y = d.face; live.add(g);
    return { g, name: d.name, lines: d.lines, anim, face: d.face, ceiling: d.ceiling, say: rr(1, 4) };
  });
  G.weirdos.push(...things.filter((t) => !t.ceiling));

  /* the very old man */
  const oy = floorAt(-199, -118), old = new THREE.Group(), oanim = oldMan(old);
  old.position.set(-198.6, oy, -118); old.rotation.y = -Math.PI / 2; old.scale.setScalar(1.08); live.add(old);
  const elder = { g: old, name: 'The Old One', lines: ['Patience.', 'I was young when the mountain was small.', 'Sit. Breathe. The walls will stop when they are finished.'], anim: oanim, face: -Math.PI / 2, say: 2 };
  G.weirdos.push(elder); solid(-199.2, -198, oy, oy + 2, -118.7, -117.3);
  G.interact.push({ pos: new THREE.Vector3(-199.9, oy + 1.2, -118), r: 3.2, label: () => 'Talk to the very old man', act: () => G.api.oldMan() });
  /* his throne, and a ring of things to sit and stare at */
  const F = new Frame(-197, oy, -118, -Math.PI / 2);
  F.box(0, 1.4, -.5, 2.4, 2.8, .6, dark, true);
  for (let i = 0; i < 11; i++) { const h = 1 + ((i * 5) % 4) * .5; bake(spike, crystals[i % 3], F.mtx(-1.5 + i * .3, 1.6 + h / 2, -.5, 0, 0, (i - 5) * -.09).scale(new THREE.Vector3(.14, h, .14))); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, x = -204 + Math.cos(a) * 5.4, z = -118 + Math.sin(a) * 5.4; if (x > -200 && Math.abs(z + 118) < 2) continue; if (x < -207 && Math.abs(z + 118) < 3.4) continue; bake(new THREE.CylinderGeometry(.05, .07, .5, 7), bone, at(x, oy + .25, z)); bake(spike, caps[2], at(x, oy + .66, z).scale(new THREE.Vector3(.08, .24, .08))); }
  bake(new THREE.RingGeometry(3.1, 3.4, 40).rotateX(-Math.PI / 2), caps[0], at(-204, oy + .04, -118), false);
  bake(new THREE.RingGeometry(2.2, 2.35, 7).rotateX(-Math.PI / 2), caps[1], at(-204, oy + .045, -118), false);

  /* writing on the walls */
  const note = (text, x, z, ry, color) => { const p = textPlane(text, { w: 3.4, h: .7, color, font: 'bold 150px "Comic Sans MS", "Marker Felt", cursive' }); p.position.set(x, floorAt(x, z) + 3.1, z); p.rotation.y = ry; live.add(p); };
  note('IT GETS DEEPER', -208, -131.75, Math.PI, '#ff5fd0'); note('THEY SEE YOU', -222, -136.25, 0, '#ff4040'); note('WHY DID YOU COME', -237.75, -126, -Math.PI / 2, '#5affd0'); note('ALMOST', -221, -115.75, Math.PI, '#ffe04a');
  /* the mouth of the cave */
  for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) bake(lump, k % 2 ? rock : rock2, at(-187.6 + rr(-.3, .3), .6 + k * 1.05, -134 + s * (3.9 + rr(-.3, .3)), rr(0, 6), rr(0, 6), 0, rr(.9, 1.5))); solid(-188.6, -187, 0, TOP, -134 + (s > 0 ? 3 : -5.4), -134 + (s > 0 ? 5.4 : -3)); }
  for (let k = -3; k <= 3; k++) bake(lump, rock, at(-188.4, TOP + .5 - Math.abs(k) * .12, -134 + k * 1.15, rr(0, 6), rr(0, 6), 0, rr(.9, 1.3)));
  const mouth = textPlane('THE DEEP\nturn back', { w: 3.6, h: 1.15, color: '#e8a0ff', font: 'bold 130px Georgia' }); mouth.position.set(-186.6, 4.3, -134); mouth.rotation.y = Math.PI / 2; scene.add(mouth);
  for (const s of [-1, 1]) { const g = new THREE.Group(); redEyes(g, 0, 0, .16, .08); g.position.set(-186.9, 1.9, -134 + s * 3.7); g.rotation.y = Math.PI / 2; scene.add(g); }

  const lights = [[-192, -134, '#ff7a3a'], [-204, -134, '#b04cff'], [-217, -134, '#2affd0'], [-230, -134, '#ff3fa0'], [-240, -131, '#5a7dff'], [-240, -120, '#8aff3a'], [-229, -118, '#ff3fa0'], [-217, -118, '#2affd0'], [-206, -114, '#b04cff'], [-201, -121, '#ffb14a']]
    .map(([x, z, color], i) => { const l = { pos: new THREE.Vector3(x, floorAt(x, z) + 3, z), color, intensity: 13, range: 13, i, hue: new THREE.Color(color).getHSL({}).h }; G.lights.push(l); return l; });

  const tint = new THREE.Color();
  G.hooks.push((dt, t) => {
    const p = G.player?.pos; if (!p) return;
    live.visible = p.x < -150 && p.z < -80;
    if (!live.visible) return;
    swirl.offset.set(t * .045, Math.sin(t * .23) * .3); paint.opacity = .38 + Math.sin(t * 1.1) * .16;
    paint.color.setHSL((t * .05) % 1, .7, .65);
    for (const l of lights) { l.color = '#' + tint.setHSL((l.hue + Math.sin(t * .25 + l.i) * .12 + 1) % 1, 1, .6).getHexString(); l.intensity = 11 + Math.sin(t * 2.3 + l.i * 1.7) * 4; }
    wallEyes.forEach((m, i) => (m.visible = Math.sin(t * (.9 + i * .37) + i * 2) > -.86));
    for (const a of [...things, elder]) {
      const q = a.g.position, d = Math.hypot(p.x - q.x, p.z - q.z);
      a.anim(t, d);
      /* they turn to watch you */
      if (!a.ceiling && d < 9) { const want = Math.atan2(p.x - q.x, p.z - q.z), diff = Math.atan2(Math.sin(want - a.g.rotation.y), Math.cos(want - a.g.rotation.y)); a.g.rotation.y += diff * Math.min(1, dt * 2.5); }
      if (d < 6.5 && caveDeep(p.x, p.z) && (a.say -= dt) <= 0) { a.say = rr(5, 9); G.api.bubble?.(a, pick(a.lines)); }
    }
  });
}
