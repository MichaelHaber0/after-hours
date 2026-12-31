/* The New Lands: nine countries east of the highway, with far too much going on. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp, mat, bake, boxGeo, textPlane, canvasTex } from './util.js';
import { ITEMS } from './catalog.js';
import { give } from './sim.js';
import { at, glow, basic, solid, block, round, act, light, sign, place, local, mover, bouncePad, scatter } from './beyond.js';
import { NEW, LANDS, landAt, newHeight as H, VOLCANO, PEAK, rim, CRATERS, level, NEWCARS } from './newterrain.js';

const L = LANDS, list = Object.values(L);
const BOW = ['#ff3b5c', '#ff9f1c', '#ffe14a', '#3ddc84', '#35c8ff', '#8a5cff', '#ff5fd2'];
/* where you arrive in each country (and where its travel post stands) */
const SPOT = {
  frost: [L.frost.x + 120, L.frost.z + 120], lava: [L.lava.x + 10, L.lava.z + 130], bones: [L.bones.x - 60, L.bones.z + 90],
  garden: [L.garden.x - 150, L.garden.z + 20], neon: [L.neon.x - 20, L.neon.z + 40], moon: [L.moon.x - 40, L.moon.z + 40],
  candy: [L.candy.x + 20, L.candy.z - 110], crystal: [L.crystal.x, L.crystal.z - 100], jungle: [L.jungle.x - 110, L.jungle.z - 100],
};
const GATEWAY = [356, 0];
/* level ground under everything that is built, decided before any height is read */
for (const [x, z] of Object.values(SPOT)) level(x, z, 9);
level(...GATEWAY, 24);
for (const [x, z] of NEWCARS) level(x, z, 6);
const TEMPLE = [L.jungle.x + 30, L.jungle.z + 10], CASTLE = [L.frost.x + 110, L.frost.z - 90], SHIP = [L.jungle.x - 80, L.jungle.z + 100],
  PICNIC = [L.garden.x + 60, L.garden.z - 80], SLEEPER = [L.garden.x + 20, L.garden.z + 100], GINGER = [L.candy.x - 100, L.candy.z + 40],
  CANNON = [L.candy.x + 90, L.candy.z - 20], ROCKET = [L.neon.x + 70, L.neon.z - 60], FLOOR = [L.neon.x - 70, L.neon.z - 50],
  DRAG = [L.neon.x, L.neon.z + 110], SKULL = [L.bones.x + 40, L.bones.z - 70], RIBS = [L.bones.x - 20, L.bones.z - 10],
  LANDER = [L.moon.x + 20, L.moon.z - 10], BIGCRYSTAL = [L.crystal.x + 20, L.crystal.z + 30], IGLOO = [L.frost.x - 130, L.frost.z + 130];
for (const [p, r] of [[TEMPLE, 30], [CASTLE, 26], [SHIP, 22], [PICNIC, 22], [SLEEPER, 30], [GINGER, 12], [CANNON, 10], [ROCKET, 14], [FLOOR, 18], [DRAG, 26], [SKULL, 18], [RIBS, 30], [LANDER, 10], [BIGCRYSTAL, 14], [IGLOO, 9]]) level(p[0], p[1], r);
level(L.neon.x, L.neon.z, 120);

let scene;
const P = () => G.player;
const free = (x, z, pad = 6) => Object.values(SPOT).every(([a, b]) => Math.hypot(x - a, z - b) > 8 + pad)
  && [TEMPLE, CASTLE, SHIP, PICNIC, SLEEPER, GINGER, CANNON, ROCKET, FLOOR, DRAG, SKULL, RIBS, LANDER, BIGCRYSTAL, IGLOO].every(([a, b]) => Math.hypot(x - a, z - b) > 28);
/* random points well inside one country */
function spread(land, n, fn, keep = () => true) {
  const c = L[land];
  for (let i = 0, made = 0; made < n && i < n * 6; i++) {
    const x = c.x + rr(-230, 230), z = c.z + rr(-228, 228);
    if (landAt(x, z)?.id !== land || x < 372 || !free(x, z) || !keep(x, z)) continue;
    made++; fn(x, z, H(x, z), made);
  }
}
const M = (geo, material, x, y, z, o = {}) => bake(geo, typeof material === 'string' ? mat(material, o) : material, at(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0, o.sx || 1, o.sy || o.sx || 1, o.sz || o.sx || 1));
const box = (w, h, d, c, x, y, z, o) => M(boxGeo(w, h, d), c, x, y, z, o);
const cyl = (r1, r2, h, c, x, y, z, o, n = 14) => M(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z, o);
const ball = (r, c, x, y, z, o) => M(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, o);
const hard = (w, h, d, c, x, y, z, o) => { box(w, h, d, c, x, y, z, o); solid(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2); };
const live = (x, z, range, tick, obj = new THREE.Group()) => mover(x, z, range, obj, tick);
const part = (parent, geo, color, x, y, z, ei = .2) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: ei, roughness: .7 })); o.position.set(x, y, z); parent.add(o); return o; };
const board = (text, x, y, z, ry, w = 8, h = 1.6, color = '#ffd23f') => { sign(text, x, y, z, ry, { w, h, color, bg: '#140a24' }); sign(text, x, y, z, ry + Math.PI, { w, h, color, bg: '#140a24' }); };

/* ---------- flying: cannons, rockets, sneezes, sleds and volcanoes all use this ---------- */
let flight = null;
export const flying = () => !!flight;
function launch(to, { peak = 40, dur = 5, text = 'WHEEEE', hug = false, rider = null } = {}) {
  if (flight || G.driving || P().seat) return;
  const b = V(to[0], H(to[0], to[1]) + .1, to[1]);
  flight = { a: P().pos.clone(), b, t: 0, dur, peak, hug, rider, last: P().pos.clone() };
  G.audio?.play('whoosh'); G.ui.toast(text);
}
function fly(dt) {
  if (!flight) return;
  const f = flight, p = P();
  if (p.pos.distanceTo(f.last) > 9 || G.blacked) { flight = null; return; }   // arrested, knocked out or warped mid air
  f.t += dt;
  const k = Math.min(1, f.t / f.dur);
  p.pos.lerpVectors(f.a, f.b, k);
  if (f.hug) p.pos.y = H(p.pos.x, p.pos.z) + .15; else p.pos.y += 4 * f.peak * k * (1 - k);
  p.vel.set(0, 0, 0); p.grounded = true; f.last.copy(p.pos);
  f.rider?.(p.pos, k);
  if (k >= 1) { flight = null; G.audio?.play('pickup'); }
}
/* thrown by something large */
let hurtAt = 0;
function toss(from, text, power = 13) {
  const p = P(); if (flight || G.driving || p.seat) return;
  const dx = p.pos.x - from.x, dz = p.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
  p.vel.x = dx / d * power; p.vel.z = dz / d * power; p.vel.y = 7; p.grounded = false; p.shove = .7;
  G.ui.toast(text); G.audio?.play('boing');
}
/* something big that lives somewhere and comes after you */
function beast(home, obj, { speed, see = 24, leash = 55, text }) {
  let cool = 0;
  obj.position.set(home[0], H(...home), home[1]);
  mover(home[0], home[1], 200, obj, (t, p, dt) => {
    const o = obj.position, d = Math.hypot(p.x - o.x, p.z - o.z);
    cool -= dt;
    let tx = home[0] + Math.sin(t * .21) * 14, tz = home[1] + Math.cos(t * .17) * 14, v = speed * .3;
    if (d < see && cool <= 0 && !flight && Math.hypot(p.x - home[0], p.z - home[1]) < leash) { tx = p.x; tz = p.z; v = speed; }
    const gx = tx - o.x, gz = tz - o.z, g = Math.hypot(gx, gz);
    if (g > .3) { o.x += gx / g * Math.min(g, v * dt); o.z += gz / g * Math.min(g, v * dt); obj.rotation.y = Math.atan2(gx, gz); }
    o.y = H(o.x, o.z) + Math.abs(Math.sin(t * v * 1.3)) * .25;
    if (d < 2.4 && cool <= 0 && Math.abs(p.y - o.y) < 4 && !G.driving && !flight) { cool = 7; toss(o, text); }
  });
}

/* ---------- the ground ---------- */
function ground() {
  const noise = mat('#fff', { map: 'noise' }).map, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: noise }), c = new THREE.Color(), tmp = new THREE.Color();
  const paint = (x, z, y) => {
    const land = landAt(Math.max(317, x), z) || L.garden, n = Math.sin(x * .09) * Math.sin(z * .083);
    c.set(land.color).offsetHSL(0, 0, n * .035);
    if (land.id === 'candy') c.lerp(tmp.set('#a8e8ff'), clamp(Math.sin(x * .06) * Math.sin(z * .055) * 2));
    if (land.id === 'neon') { const gx = Math.abs(((x % 16) + 16) % 16 - 8), gz = Math.abs(((z % 16) + 16) % 16 - 8); if (gx > 7 || gz > 7) c.set((Math.floor(x / 16) + Math.floor(z / 16)) % 2 ? '#ff2fd0' : '#22e6ff'); }
    if (land.id === 'lava' && Math.sin(x * .11 + Math.sin(z * .05) * 3) > .93) c.set('#ff5a14');
    const v = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
    if (v < VOLCANO.r) c.lerp(tmp.set(v < VOLCANO.crater + 3 ? '#ff6a18' : '#2a1a18'), clamp((VOLCANO.r - v) / 40));
    if (land.id === 'frost' && y > 20) c.lerp(tmp.set('#ffffff'), clamp((y - 20) / 10));
    c.lerp(tmp.set('#4a5a3a'), clamp((372 - x) / 40));
    return c;
  };
  const x0 = 315.5, x1 = NEW.x1 + 6, z0 = NEW.z0 - 6, z1 = NEW.z1 + 6, nx = 12, nz = 12, w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 4), Math.ceil(d / 4)); g.rotateX(-Math.PI / 2); g.translate(x0 + w * (i + .5), 0, z0 + d * (j + .5));
    const p = g.attributes.position, colors = [], uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), y = H(x, z); p.setY(k, y - .02); paint(x, z, y); colors.push(c.r, c.g, c.b); uv.setXY(k, x / 4, z / 4); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    const tile = new THREE.Mesh(g, m); tile.receiveShadow = true; scene.add(tile);
  }
}

/* ---------- getting about ---------- */
function travel(title = 'Where to?') {
  const go = (name, x, z) => [name, () => G.api.warp(x, z + 3, 0, `off to ${name}…`)];
  G.ui.choice(title, 'The travel post hums. Pick a country.', [...list.map((l) => go(l.name, ...SPOT[l.id])), go('Back to town', 137, 27), ['Stay here', null]]);
}
function post(x, z, name, color) {
  const y = H(x, z);
  cyl(.16, .2, 3.6, '#6a5a8a', x, y + 1.8, z); cyl(1.1, 1.3, .2, glow(color, .8), x, y + .1, z);
  M(new THREE.TorusGeometry(.6, .09, 8, 24), glow(color, 1.6), x, y + 3.9, z);
  board(name, x, y + 5.1, z, 0, 6, 1.1, color);
  block(x, z, .22, y + 3.5, y - 1);
  light(x, y + 3, z, color, 12, 14);
  act(x, y + 1.3, z, 'Travel somewhere else', () => travel(), 3);
}
function gateway() {
  const [x, z] = GATEWAY;
  for (const s of [-1, 1]) { hard(3, 16, 3, mat('#4a2a7a', { map: 'brick' }), x, 8, z + s * 10); ball(2, glow(BOW[s > 0 ? 3 : 6], 1.2), x, 17.5, z + s * 10); }
  box(3, 3, 23, mat('#6a3aaa', { map: 'brick' }), x, 17, z);
  board('THE NEW LANDS\nnine countries, no rules', x - 1.7, 17, z, -Math.PI / 2, 18, 3, '#9dff4f');
  list.forEach((l, i) => board(`${l.name.toUpperCase()}  ${l.row === 0 ? '↖' : l.row === 2 ? '↘' : '→'}`, x + 12 + (i % 3) * 5, 1.4 + Math.floor(i / 3) * 1.4, z - 16, 0, 4.8, .9, l.color === '#14102a' ? '#ff2fd0' : '#ffffff'));
  post(x + 9, z + 6, 'TRAVEL POST', '#9dff4f');
  vending(x + 9, z - 7);
  for (let k = 0; k < 7; k++) M(new THREE.TorusGeometry(10 - k * .55, .28, 6, 36, Math.PI), glow(BOW[k], .8), x + 24, 0, z, { ry: Math.PI / 2 });
  place('New Lands Gateway', 320, 392, -30, 30, false);
}
function vending(x, z) {
  const y = H(x, z);
  hard(1.4, 2.6, 1, '#d7263d', x, y + 1.3, z); box(1.1, 1.3, .06, glow('#bff4ff', 1.2), x, y + 1.6, z - .52);
  for (let i = 0; i < 9; i++) ball(.11, glow(BOW[i % 7], 1), x - .34 + (i % 3) * .34, y + 1.2 + Math.floor(i / 3) * .36, z - .56);
  board('MYSTERY VENDING $25', x, y + 3.1, z - .5, 0, 2.6, .5, '#ffd23f');
  act(x, y + 1.2, z - 1, 'Feed the machine ($25)', () => {
    if (G.s.cash < 25) return G.ui.toast('The machine wants $25.');
    const it = pick(ITEMS.filter((i) => i.use && i.use !== 'abstract' && i.price > 0));
    G.s.cash -= 25; give(it.id); G.api.save(); G.audio?.play('cash'); G.ui.toast(`CLUNK. Out drops: ${it.name}.`);
  });
}
/* one hidden chest in every country */
function chest(land, x, z, cash, items, note) {
  const y = H(x, z);
  hard(1.1, .7, .8, '#7a5a2a', x, y + .35, z); box(1.16, .14, .86, glow('#ffd23f', .7), x, y + .78, z); box(.16, .24, .06, glow('#ffd23f', 1), x, y + .5, z - .43);
  light(x, y + 1.6, z, '#ffd23f', 6, 8);
  act(x, y + 1, z - .9, 'Open the chest', () => G.api.cache('new_' + land, cash, items, note));
}

/* ---------- Frostbite Peaks ---------- */
function frost() {
  const trunk = [], needles = [];
  spread('frost', 420, (x, z, y) => { const s = rr(.8, 2.2), t = { x, z, y: y - .1, r: rr(0, 7), s }; trunk.push(t); needles.push(t); block(x, z, .35 * s, y + 3 * s, y - 1); }, (x, z) => Math.hypot(x - PEAK.x, z - PEAK.z) > 40);
  scatter(new THREE.CylinderGeometry(.2, .3, 1.4, 6).translate(0, .7, 0), mat('#5a3a24'), trunk);
  scatter(new THREE.ConeGeometry(1.5, 3.6, 8).translate(0, 3, 0), mat('#cfeee6', { emissive: '#14403a', ei: .5 }), needles);
  /* the summit */
  const sy = H(PEAK.x, PEAK.z);
  cyl(.12, .12, 6, '#d9d9d9', PEAK.x, sy + 3, PEAK.z); box(3, 1.8, .1, glow('#ff2f55', .9), PEAK.x + 1.6, sy + 5.1, PEAK.z);
  light(PEAK.x, sy + 3, PEAK.z, '#9fe8ff', 14, 22);
  act(PEAK.x, sy + 1.2, PEAK.z - 1.5, 'Plant yourself on the summit', () => G.api.cache('new_summit', 600, ['volt', 'coffee'], 'You made it to the top of the world. Somebody left their lunch money up here.'), 3);
  act(PEAK.x + 3.5, sy + 1, PEAK.z, 'Ride the sled down', () => launch([PEAK.x + 130, PEAK.z + 70], { dur: 7, hug: true, text: '🛷 NO BRAKES' }), 2.8);
  box(1.6, .2, .8, '#c1121f', PEAK.x + 3.5, H(PEAK.x + 3.5, PEAK.z) + .3, PEAK.z);
  /* the ice castle */
  const [cx, cz] = CASTLE, ice = mat('#bfeaff', { opacity: .55, rough: .08, metal: .3, emissive: '#2a6a9a', ei: .5 }), y = H(cx, cz);
  for (const s of [-1, 1]) { hard(1, 7, 24, ice, cx + s * 12, y + 3.5, cz); hard(9, 7, 1, ice, cx + s * 7.5, y + 3.5, cz + 12); }
  hard(24, 7, 1, ice, cx, y + 3.5, cz - 12);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(2.4, 2.8, 12, ice, cx + sx * 12, y + 6, cz + sz * 12); M(new THREE.ConeGeometry(3.2, 7, 12), mat('#4aa8ff', { emissive: '#1a5aa0', ei: .8 }), cx + sx * 12, y + 15.5, cz + sz * 12); block(cx + sx * 12, cz + sz * 12, 2.2, y + 12, y - 1); }
  for (let i = 0; i < 14; i++) M(new THREE.OctahedronGeometry(1, 0), glow('#8fe0ff', .9), cx + rr(-9, 9), y + rr(.3, .8), cz + rr(-9, 9), { sx: rr(.3, .7), sy: rr(1, 2.4) });
  light(cx, y + 5, cz, '#7fd4ff', 22, 24);
  local('rock', 'Ice King Gary', cx, cz - 7, ['i have not been warm since 1994', 'kneel. or do not. the floor is very cold', 'my castle. mostly water'], y, 1.6);
  chest('frost', cx + 6, cz - 8, 320, ['aurelio'], 'A frozen wallet. It thaws in your hands.');
  /* a snowman army, all facing you eventually */
  for (let i = 0; i < 26; i++) {
    const x = cx - 24 + (i % 13) * 4, z = cz + 26 + Math.floor(i / 13) * 5, g = new THREE.Group(), gy = H(x, z);
    part(g, new THREE.SphereGeometry(.8, 12, 10), '#ffffff', 0, .7, 0); part(g, new THREE.SphereGeometry(.55, 12, 10), '#ffffff', 0, 1.75, 0);
    part(g, new THREE.ConeGeometry(.1, .6, 6).rotateX(Math.PI / 2), '#ff8a18', 0, 1.8, .7, .6);
    for (const s of [-1, 1]) part(g, new THREE.SphereGeometry(.08, 6, 6), '#111111', s * .2, 1.95, .48, 0);
    g.position.set(x, gy, z);
    mover(x, z, 70, g, (t, p) => { g.rotation.y = Math.atan2(p.x - x, p.z - z); g.position.y = gy + (Math.hypot(p.x - x, p.z - z) < 8 ? Math.abs(Math.sin(t * 9 + i)) * .4 : 0); });
  }
  /* igloo */
  const [ix, iz] = IGLOO, iy = H(ix, iz);
  M(new THREE.SphereGeometry(5, 24, 14, .6, Math.PI * 2 - 1.2, 0, Math.PI / 2), mat('#eaf6ff', { side: true, map: 'brick' }), ix, iy, iz);
  for (let a = 0; a < 14; a++) { const q = a / 14 * Math.PI * 2; if (Math.sin(q) < .8) block(ix + Math.cos(q) * 4.7, iz + Math.sin(q) * 4.7, .9, iy + 2.6, iy - 1); }
  light(ix, iy + 2.4, iz, '#ffb060', 12, 10);
  cyl(.8, .9, .3, '#8a5a30', ix, iy + .15, iz); M(new THREE.ConeGeometry(.4, .9, 8), glow('#ff8a2a', 2.4), ix, iy + .7, iz);
  local('frog', 'Penguin Steve', ix - 2, iz, ['i am a penguin', 'do not let the frog thing fool you', 'fish? you got fish?'], iy);
  /* the yeti */
  const yeti = new THREE.Group();
  part(yeti, new THREE.SphereGeometry(1.5, 16, 12), '#e8f0f8', 0, 2.2, 0); part(yeti, new THREE.SphereGeometry(.9, 16, 12), '#e8f0f8', 0, 4.1, 0); part(yeti, new THREE.SphereGeometry(.55, 12, 10), '#5a7a9a', 0, 3.95, .55);
  for (const s of [-1, 1]) { part(yeti, new THREE.CylinderGeometry(.35, .5, 2.6, 8).rotateZ(s * .5), '#dbe8f4', s * 1.8, 2.3, 0); part(yeti, new THREE.CylinderGeometry(.45, .55, 1.4, 8), '#dbe8f4', s * .7, .7, 0); part(yeti, new THREE.SphereGeometry(.14, 8, 8), '#ff1a1a', s * .3, 4.25, .8, 2); }
  beast([L.frost.x + 20, L.frost.z + 100], yeti, { speed: 5.6, text: 'THE YETI YEETS YOU' });
}

/* ---------- The Lava Fields ---------- */
const POOLS = [];
function lava() {
  const rocks = [], spikes = [];
  const away = (x, z) => Math.hypot(x - VOLCANO.x, z - VOLCANO.z) > 60;
  spread('lava', 260, (x, z, y) => { const s = rr(.6, 2.6); rocks.push({ x, z, y: y - .2, r: rr(0, 7), s }); if (s > 1.2) block(x, z, .7 * s, y + 1.2 * s, y - 1); }, away);
  spread('lava', 130, (x, z, y) => { const s = rr(.7, 2.4); spikes.push({ x, z, y: y - .3, r: rr(0, 7), s, rz: rr(-.2, .2) }); block(x, z, .35 * s, y + 3 * s, y - 1); }, away);
  scatter(new THREE.DodecahedronGeometry(1, 0).scale(1, .7, 1), mat('#2a1c1c', { rough: 1 }), rocks);
  scatter(new THREE.ConeGeometry(.6, 4, 6).translate(0, 2, 0), mat('#3a2020', { emissive: '#5a1200', ei: .7 }), spikes);
  const hot = mat('#ff6a12', { emissive: '#ff4400', ei: 2.2 });
  spread('lava', 26, (x, z, y, n) => {
    const r = rr(3.5, 7); POOLS.push({ x, z, r });
    M(new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), hot, x, y + .2, z); M(new THREE.TorusGeometry(r, .35, 6, 28).rotateX(Math.PI / 2), '#2a1414', x, y + .15, z);
    if (n % 2) light(x, y + 2, z, '#ff5a14', 16, 18);
  }, (x, z) => Math.hypot(x - VOLCANO.x, z - VOLCANO.z) > VOLCANO.r);
  const top = H(VOLCANO.x, VOLCANO.z);
  M(new THREE.CircleGeometry(VOLCANO.crater * .7, 30).rotateX(-Math.PI / 2), hot, VOLCANO.x, top + .3, VOLCANO.z);
  light(VOLCANO.x, top + 8, VOLCANO.z, '#ff5a14', 40, 50);
  board('JUMP IN.\nTRUST US.', VOLCANO.x, H(VOLCANO.x, VOLCANO.z + VOLCANO.crater + 4) + 3, VOLCANO.z + VOLCANO.crater + 4, 0, 5, 2, '#ff8a2a');
  /* smoke and flying fire */
  const puffs = new THREE.Group(), bits = Array.from({ length: 26 }, (_, i) => part(puffs, new THREE.SphereGeometry(i % 3 ? 2.6 : 1, 8, 6), i % 3 ? '#4a3a40' : '#ff7a18', 0, 0, 0, i % 3 ? .1 : 2));
  mover(VOLCANO.x, VOLCANO.z, 1e9, puffs, (t) => bits.forEach((b, i) => { const k = (t * .09 + i / 26) % 1; b.position.set(VOLCANO.x + Math.sin(i * 2.4) * k * 22, rim(VOLCANO) + k * 55, VOLCANO.z + Math.cos(i * 2.4) * k * 22); b.scale.setScalar(.4 + k * 2); }));
  /* a dragon who has nothing better to do */
  const dragon = new THREE.Group(), wings = [];
  for (let i = 0; i < 9; i++) part(dragon, new THREE.SphereGeometry(2.2 - i * .2, 10, 8), i % 2 ? '#c1121f' : '#e8590c', 0, 0, -i * 2.4, .4);
  part(dragon, new THREE.ConeGeometry(1.4, 3.6, 8).rotateX(Math.PI / 2), '#c1121f', 0, .3, 3.2, .4);
  for (const s of [-1, 1]) { part(dragon, new THREE.SphereGeometry(.35, 8, 8), '#ffee00', s * 1, 1.2, 1.8, 3); const w = new THREE.Group(); w.position.set(s * 1.6, .6, -3); part(w, new THREE.BoxGeometry(9, .15, 4.5), '#7a0a14', s * 4.5, 0, 0, .5); dragon.add(w); wings.push([w, s]); }
  mover(VOLCANO.x, VOLCANO.z, 1e9, dragon, (t) => { const a = t * .16; dragon.position.set(VOLCANO.x + Math.cos(a) * 90, 62 + Math.sin(t * .7) * 7, VOLCANO.z + Math.sin(a) * 90); dragon.rotation.y = -a; for (const [w, s] of wings) w.rotation.z = s * Math.sin(t * 3) * .45; });
  local('cone', 'Safety Officer Mel', ...SPOT.lava.map((v, i) => v + [4, -3][i]), ['the orange stuff is not soup', 'i have filed forty reports', 'jumping in the volcano is against policy. it IS fun though']);
  chest('lava', VOLCANO.x - 60, VOLCANO.z + 110, 380, ['volt', 'medkit'], 'The chest is warm. The money is warmer.');
}

/* ---------- The Boneyard ---------- */
function bones() {
  const bone = mat('#eee4c8', { rough: .8 }), littles = [], trees = [];
  spread('bones', 150, (x, z, y) => trees.push({ x, z, y: y - .2, r: rr(0, 7), s: rr(.7, 1.8), rz: rr(-.15, .15) }));
  for (const t of trees) block(t.x, t.z, .25 * t.s, t.y + 4 * t.s, t.y - 1);
  scatter(new THREE.CylinderGeometry(.08, .3, 5, 6).translate(0, 2.5, 0), mat('#4a3a30', { rough: 1 }), trees);
  scatter(new THREE.CylinderGeometry(.04, .12, 2.4, 5).translate(0, 1.2, 0).rotateZ(.9).translate(0, 2.8, 0), mat('#4a3a30', { rough: 1 }), trees);
  spread('bones', 240, (x, z, y) => littles.push({ x, z, y: y + .12, r: rr(0, 7), s: rr(.5, 1.6), rz: rr(-.3, .3) }));
  scatter(new THREE.CylinderGeometry(.11, .11, 1.5, 6).rotateZ(Math.PI / 2), bone, littles);
  const [rx, rz] = RIBS, ry = H(rx, rz);
  for (let i = 0; i < 9; i++) {
    const z = rz - 24 + i * 6, r = 9 - Math.abs(i - 4) * .7;
    M(new THREE.TorusGeometry(r, .55, 8, 26, Math.PI), bone, rx, ry, z);
    for (const s of [-1, 1]) block(rx + s * r, z, .6, ry + 4, ry - 1);
    cyl(.9, .9, 5.4, bone, rx, ry + r + .1, z, { rx: Math.PI / 2 });
  }
  const [sx, sz] = SKULL, sy = H(sx, sz), dark = mat('#14100c');
  ball(8, bone, sx, sy + 7, sz, { sy: .85 }); box(8, 3, 4, bone, sx, sy + 1.6, sz + 5);
  for (const s of [-1, 1]) { ball(2.2, dark, sx + s * 3, sy + 8, sz + 6.6); ball(.6, glow('#3aff9a', 2.4), sx + s * 3, sy + 8, sz + 8.4); }
  for (let i = -3; i <= 3; i++) box(.7, 1.4, .5, bone, sx + i * 1.1, sy + 3.5, sz + 7);
  round(sx, sz, 8, 8, sy + 14, sy - 1);
  light(sx, sy + 8, sz + 11, '#3aff9a', 16, 20);
  chest('bones', sx, sz - 13, 340, ['prismtabs'], 'Hidden behind the big head. It was not using the money.');
  const epitaphs = ['HERE LIES DAVE\nhe tried the volcano', 'RIP\nmy phone battery', 'GREG\nstill buffering', 'SHE SAID\n"one more rip"', 'UNKNOWN\nasked the yeti for a hug', 'TIM\nbrb', 'NOT DEAD\njust napping', 'LARRY\nfought the toaster'];
  epitaphs.forEach((e, i) => {
    const x = rx + 22 + (i % 4) * 5, z = rz + 22 + Math.floor(i / 4) * 6, y = H(x, z);
    hard(2.2, 2, .4, '#7a7a82', x, y + 1, z); ball(1.1, '#7a7a82', x, y + 2, z, { sz: .18 });
    sign(e, x, y + 1.3, z + .24, 0, { w: 2, h: 1.1, color: '#1a1a1a', glow: false, font: 'bold 110px Georgia' });
  });
  const rex = new THREE.Group(), skin = '#5a8a2a';
  part(rex, new THREE.SphereGeometry(1.8, 14, 10).scale(1, 1, 1.7), skin, 0, 3.6, -.5);
  part(rex, new THREE.SphereGeometry(1.1, 12, 10).scale(1, .9, 1.5), skin, 0, 5.8, 2.6); part(rex, new THREE.BoxGeometry(1.5, .5, 2), '#7a2a1a', 0, 4.95, 3.1);
  part(rex, new THREE.ConeGeometry(.9, 5.5, 10).rotateX(-Math.PI / 2), skin, 0, 3.4, -5);
  for (const s of [-1, 1]) { part(rex, new THREE.CylinderGeometry(.55, .4, 3, 8), skin, s * 1.1, 1.5, -.4); part(rex, new THREE.CylinderGeometry(.16, .12, 1.2, 6).rotateX(-1), skin, s * 1.2, 3.6, 2); part(rex, new THREE.SphereGeometry(.2, 8, 8), '#ffd000', s * .75, 6.3, 3.6, 2.5); for (let k = 0; k < 3; k++) part(rex, new THREE.ConeGeometry(.1, .45, 5).rotateX(Math.PI), '#fff8e0', s * .5, 4.95, 2.8 + k * .5, .3); }
  beast([L.bones.x + 90, L.bones.z + 60], rex, { speed: 6, see: 30, leash: 70, text: 'THE T-REX HEADBUTTS YOU INTO NEXT WEEK' });
}

/* ---------- Giant's Garden ---------- */
function garden() {
  const stems = [], heads = [[], [], []], grass = [];
  spread('garden', 170, (x, z, y, n) => { const s = rr(.8, 2.6), t = { x, z, y: y - .1, r: rr(0, 7), s }; stems.push(t); heads[n % 3].push(t); block(x, z, .25 * s, y + 4 * s, y - 1); });
  scatter(new THREE.CylinderGeometry(.16, .24, 4, 7).translate(0, 2, 0), mat('#2f8a2a'), stems);
  const petals = () => { const parts = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; parts.push(new THREE.SphereGeometry(.7, 8, 6).scale(1.5, .2, .7).translate(1, 0, 0).rotateY(a)); } const g = new THREE.BufferGeometry(); const flat = parts.map((q) => q.toNonIndexed()); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, new THREE.Float32BufferAttribute(flat.flatMap((q) => Array.from(q.attributes[n].array)), n === 'uv' ? 2 : 3)); return g.translate(0, 4.1, 0); };
  const head = petals();
  ['#ff4fa3', '#ffd23f', '#8a5cff'].forEach((c, i) => scatter(head, mat(c, { emissive: c, ei: .35 }), heads[i]));
  scatter(new THREE.SphereGeometry(.45, 10, 8).translate(0, 4.2, 0), mat('#8a5a14'), stems);
  spread('garden', 500, (x, z, y) => grass.push({ x, z, y: y - .1, r: rr(0, 7), s: rr(.6, 2), rz: rr(-.3, .3) }));
  scatter(new THREE.ConeGeometry(.18, 1.6, 4).translate(0, .8, 0), mat('#5fce3a'), grass);
  spread('garden', 12, (x, z, y, n) => {
    if (n % 2) { M(new THREE.ConeGeometry(2, 9, 14), '#ff7a18', x, y + 3, z, { rx: Math.PI }); for (let k = 0; k < 5; k++) cyl(.2, .1, 4, '#3a9a2a', x + rr(-1, 1), y + 9, z + rr(-1, 1), { rz: rr(-.5, .5) }); block(x, z, 1.5, y + 7, y - 1); }
    else { ball(3.2, '#e01e2f', x, y + 2.6, z, { sy: .85 }); for (let k = 0; k < 5; k++) M(new THREE.ConeGeometry(.5, 2.4, 6), '#2f8a2a', x + Math.cos(k * 1.26), y + 5.4, z + Math.sin(k * 1.26), { rz: Math.cos(k * 1.26) * -1.2, rx: Math.sin(k * 1.26) * 1.2 }); round(x, z, 3, 3, y + 5, y - 1); }
  });
  const [px, pz] = PICNIC, py = H(px, pz);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) box(3.4, .12, 3.4, (i + j) % 2 ? '#e01e2f' : '#fff4f4', px - 11.9 + i * 3.4, py + .07, pz - 11.9 + j * 3.4);
  cyl(4.2, 4.2, 1.4, '#d8953a', px, py + .8, pz); cyl(4.4, 4.4, .8, '#5a2a12', px, py + 1.9, pz); box(8, .2, 8, '#ffd23f', px, py + 2.4, pz, { ry: .4 }); cyl(4.6, 4.6, .3, '#5fce3a', px, py + 2.65, pz);
  M(new THREE.SphereGeometry(4.3, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#e8a94a', px, py + 2.8, pz, { sy: .6 });
  for (let i = 0; i < 40; i++) ball(.16, '#fff2c8', px + rr(-3, 3), py + 4.9 + rr(-.3, .2), pz + rr(-3, 3), { sy: .4 });
  round(px, pz, 4.4, 4.4, py + 5.2, py - 1);
  ball(2.4, '#ffffff', px + 9, py + 2.4, pz - 6); M(new THREE.TorusGeometry(1.5, .35, 8, 20), '#ffffff', px + 11.6, py + 2.4, pz - 6); cyl(.3, .7, 3, '#ffffff', px + 6.8, py + 2.8, pz - 6, { rz: .9 }); block(px + 9, pz - 6, 2, py + 4.8, py - 1);
  act(px, py + 1.4, pz - 5.4, 'Take one bite of the giant burger', () => { const s = G.s.stats; s.hunger = 100; s.health = Math.min(200, s.health + 60); G.audio?.play('eat'); G.ui.toast('You ate 0.01% of it. Completely full.'); }, 3.4);
  chest('garden', px - 9, pz + 9, 260, ['burger', 'soda'], 'Picnic money. The giant will not miss it.');
  /* the sleeping giant */
  const [gx, gz] = SLEEPER, gy = H(gx, gz), skin = mat('#d8a078'), shirt = mat('#3a6ad0', { map: 'noise' });
  ball(6, shirt, gx, gy + 3, gz, { sx: 2, sy: .7, sz: 1 }); ball(4.2, skin, gx - 15.5, gy + 3.2, gz);
  for (const s of [-1, 1]) { cyl(1.6, 1.8, 14, '#4a4a5a', gx + 17, gy + 1.7, gz + s * 2.6, { rz: Math.PI / 2 }); ball(2, '#5a3a24', gx + 24.5, gy + 2.2, gz + s * 2.6, { sy: 1.3, sx: .9 }); box(1.6, .25, .4, '#4a2a14', gx - 16 + s * 1.3, gy + 7.1, gz + 1); }
  ball(1, '#c8825a', gx - 17.6, gy + 6.6, gz);
  for (const [dx, r] of [[-15.5, 4.4], [-6, 6], [3, 6], [14, 3], [21, 3]]) round(gx + dx, gz, r, Math.min(r, 6), gy + 7, gy - 1);
  const zzz = new THREE.Group(), zs = [0, 1, 2].map(() => { const q = textPlane('Z', { w: 2, h: 2, color: '#ffffff' }); zzz.add(q); return q; });
  mover(gx, gz, 160, zzz, (t, p) => zs.forEach((q, i) => { const k = (t * .25 + i / 3) % 1; q.position.set(gx - 16 + k * 5, gy + 9 + k * 8, gz); q.scale.setScalar(.4 + k); q.rotation.y = Math.atan2(p.x - gx, p.z - gz); }));
  act(gx - 16, gy + 1.4, gz + 6.2, 'Tickle the sleeping giant\'s nose', () => launch([L.garden.x - 130, L.garden.z - 140], { peak: 70, dur: 6, text: 'AH… AH… AAAACHOOOOO' }), 3.6);
}

/* ---------- Neon Flats ---------- */
function neon() {
  const [fx, fz] = FLOOR, tiles = [], g = new THREE.Group(), y = H(fx, fz);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.3, .08, 2.3), basic('#333')); m.position.set(fx - 11 + i * 2.45, y + .08, fz - 11 + j * 2.45); g.add(m); tiles.push(m); }
  const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 2), mat('#e8eeff', { metal: 1, rough: .08, emissive: '#556' })); disco.position.set(fx, y + 11, fz); g.add(disco);
  mover(fx, fz, 180, g, (t) => { const beat = Math.floor(t * 2.3); tiles.forEach((m, i) => m.material.color.setHSL(((i * 7 + beat * 3) % 17) / 17, 1, (i + beat) % 3 ? .3 : .62)); disco.rotation.y = t; });
  local('disco', 'DJ Mirrorball', fx, fz - 9, ['this floor has no last call', 'dance or evaporate', 'i only play one song. it is VERY good'], y);
  local('banana', 'Dancing Kevin', fx + 6, fz + 4, ['i have been dancing since noon', 'my knees left an hour ago'], y);
  for (const [dx, dz] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) { cyl(.25, .25, 9, glow('#ff2fd0', 1.4), fx + dx, y + 4.5, fz + dz); light(fx + dx, y + 8, fz + dz, pick(BOW), 18, 20); block(fx + dx, fz + dz, .3, y + 9, y - 1); }
  /* the rocket */
  const [rx, rz] = ROCKET, ry = H(rx, rz), rocket = new THREE.Group();
  part(rocket, new THREE.CylinderGeometry(1.7, 2, 11, 18), '#eef2ff', 0, 7, 0); part(rocket, new THREE.ConeGeometry(1.7, 4, 18), '#ff2f55', 0, 14.5, 0, .5);
  for (let a = 0; a < 4; a++) { const f = part(rocket, new THREE.BoxGeometry(.3, 4, 2.4), '#ff2f55', Math.cos(a * 1.571) * 2.4, 2.6, Math.sin(a * 1.571) * 2.4, .5); f.rotation.y = -a * 1.571; }
  part(rocket, new THREE.SphereGeometry(.8, 14, 10), '#41e0ff', 0, 9.5, 1.45, 1.6);
  const fire = part(rocket, new THREE.ConeGeometry(1.3, 5, 12).rotateX(Math.PI), '#ffae18', 0, -1, 0, 3); fire.visible = false;
  rocket.position.set(rx, ry, rz);
  let riding = false;
  mover(rx, rz, 1e9, rocket, () => { if (riding && !flight) { riding = false; rocket.position.set(rx, ry, rz); fire.visible = false; } });
  cyl(5, 5.4, .3, '#3a3f4a', rx, ry + .15, rz);
  block(rx, rz, 1.8, ry + 15, ry - 1);
  board('ROCKET RIDE\nfree. no refunds. no seatbelts.', rx, ry + 3, rz + 7.4, 0, 8, 2, '#41e0ff');
  act(rx, ry + 1.2, rz + 3.6, 'Ride the rocket', () => {
    if (flight) return;
    riding = true; fire.visible = true;
    launch([rx - 30, rz + 50], { peak: 190, dur: 12, text: '3… 2… 1… LIFTOFF', rider: (p, k) => rocket.position.set(p.x, p.y - 2, p.z - 3.4 - k) });
  }, 3.4);
  /* the drag strip */
  const [dx, dz] = DRAG, dy = H(dx, dz);
  box(200, .1, 16, '#22242c', dx, dy + .05, dz);
  for (let i = -19; i <= 19; i++) box(4, .12, .3, glow('#ffd23f', .9), dx + i * 5, dy + .07, dz);
  for (const s of [-1, 1]) { box(200, .2, .4, glow(s > 0 ? '#ff2fd0' : '#22e6ff', 1.4), dx, dy + .1, dz + s * 8.3); cyl(.3, .3, 8, '#d9d9d9', dx - 88, dy + 4, dz + s * 9); cyl(.3, .3, 8, '#d9d9d9', dx + 88, dy + 4, dz + s * 9); }
  board('START', dx - 88, dy + 8.6, dz, Math.PI / 2, 18, 1.8, '#3ddc84'); board('FINISH', dx + 88, dy + 8.6, dz, Math.PI / 2, 18, 1.8, '#ff2f55');
  /* giant neon shapes, floating */
  const shapes = new THREE.Group(), all = [];
  const geos = [new THREE.TorusGeometry(6, .7, 8, 30), new THREE.OctahedronGeometry(6), new THREE.TorusKnotGeometry(4, 1, 60, 8), new THREE.IcosahedronGeometry(5), new THREE.ConeGeometry(5, 9, 4)];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, o = part(shapes, geos[i % 5], BOW[i % 7], L.neon.x + Math.cos(a) * 150, 24 + (i % 3) * 9, L.neon.z + Math.sin(a) * 150, 1.3); all.push(o); }
  mover(L.neon.x, L.neon.z, 500, shapes, (t) => all.forEach((o, i) => { o.rotation.x = t * .4 + i; o.rotation.y = t * .3; }));
  chest('neon', L.neon.x + 130, L.neon.z - 140, 420, ['heartbeats'], 'A chest that glows in three colors and one that has no name.');
}

/* ---------- The Moon ---------- */
function moon() {
  const rocks = [];
  spread('moon', 300, (x, z, y) => { const s = rr(.3, 2); rocks.push({ x, z, y: y - .2, r: rr(0, 7), s }); if (s > 1.3) block(x, z, .7 * s, y + s, y - 1); });
  scatter(new THREE.DodecahedronGeometry(1, 0), mat('#6a6c76', { rough: 1 }), rocks);
  for (const c of CRATERS) M(new THREE.TorusGeometry(c.r * 1.02, .5, 6, 40).rotateX(Math.PI / 2), '#b8bac4', c.x, H(c.x + c.r * 1.02, c.z) - .1, c.z);
  const [x, z] = LANDER, y = H(x, z), gold = mat('#e8b830', { metal: .85, rough: .3 });
  box(4, 2.4, 4, gold, x, y + 3, z); cyl(1.6, 2, 2, '#c8ccd6', x, y + 5.2, z); ball(1.3, glow('#41e0ff', .8), x, y + 6.6, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(.14, .14, 3.4, '#c8ccd6', x + sx * 2.6, y + 1.4, z + sz * 2.6, { rz: sx * .4, rx: -sz * .4 }); cyl(.6, .6, .12, '#c8ccd6', x + sx * 3.2, y + .06, z + sz * 3.2); }
  solid(x - 2, x + 2, y + 1.8, y + 6, z - 2, z + 2);
  cyl(.07, .07, 4, '#d9d9d9', x + 8, y + 2, z + 4); box(2.6, 1.6, .06, '#41e0ff', x + 9.3, y + 3.2, z + 4);
  local('alien', 'Astronaut Alien', x - 7, z + 4, ['one small step for me. i have many legs', 'you jump like a local', 'the earth looks fake from here'], H(x - 7, z + 4));
  chest('moon', CRATERS[2].x, CRATERS[2].z, 500, ['prismtabs', 'volt'], 'At the bottom of the big crater. Moon money.');
  const earth = new THREE.Mesh(new THREE.SphereGeometry(34, 30, 20), basic('#fff', { fog: false, map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#1a5ac8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3aa84a'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(rr(0, w), rr(20, h - 20), rr(10, 55), rr(8, 30), rr(0, 3), 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 60; i++) { c.beginPath(); c.ellipse(rr(0, w), rr(0, h), rr(10, 45), rr(3, 9), 0, 0, 7); c.fill(); } }) }));
  mover(L.moon.x, L.moon.z, 300, earth, (t) => { earth.position.set(L.moon.x + 190, 130, L.moon.z - 80); earth.rotation.y = t * .05; });
  board('LOW GRAVITY\njump. seriously.', SPOT.moon[0] + 10, H(SPOT.moon[0] + 10, SPOT.moon[1]) + 3, SPOT.moon[1] - 4, 0, 6, 2, '#c8ccff');
}

/* ---------- Candy Country ---------- */
function candy() {
  const sticks = [], pops = [[], [], []], drops = [[], [], [], []];
  spread('candy', 230, (x, z, y, n) => { const s = rr(.8, 2.4), t = { x, z, y: y - .1, r: rr(0, 7), s }; sticks.push(t); pops[n % 3].push(t); block(x, z, .2 * s, y + 4.5 * s, y - 1); });
  scatter(new THREE.CylinderGeometry(.14, .14, 4, 7).translate(0, 2, 0), mat('#ffffff'), sticks);
  const disc = new THREE.SphereGeometry(1.5, 16, 12).scale(1, 1, .28).translate(0, 4.6, 0);
  ['#ff2f7a', '#8aff5a', '#41a0ff'].forEach((c, i) => scatter(disc, mat(c, { emissive: c, ei: .4 }), pops[i]));
  spread('candy', 200, (x, z, y, n) => drops[n % 4].push({ x, z, y: y - .1, r: rr(0, 7), s: rr(.4, 1.6) }));
  ['#ff3b5c', '#ffe14a', '#3ddc84', '#8a5cff'].forEach((c, i) => scatter(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, { emissive: c, ei: .35, rough: .2 }), drops[i]));
  for (let i = 0; i < 10; i++) { const x = L.candy.x - 140 + i * 30, z = L.candy.z - 40 + Math.sin(i * 1.4) * 40; if (free(x, z)) bouncePad(x, z, BOW[i % 7]); }
  /* chocolate river */
  for (let i = 0; i < 46; i++) { const x = L.candy.x - 180 + i * 8, z = L.candy.z + 130 + Math.sin(i * .35) * 34, y = H(x, z); cyl(7, 7, .1, mat('#5a3014', { rough: .15, metal: .2 }), x, y + .12 + (i % 2) * .01, z, {}, 18); if (i % 6 === 0) ball(1.2, '#ffffff', x, y + .4, z, { sy: .5 }); }
  for (let i = 0; i < 9; i++) { const x = L.candy.x - 40 + i * 9, z = L.candy.z - 70, y = H(x, z); cyl(.4, .4, 6, '#ffffff', x, y + 3, z); for (let k = 0; k < 4; k++) cyl(.43, .43, .5, '#e01e2f', x, y + .8 + k * 1.5, z); M(new THREE.TorusGeometry(1.4, .4, 8, 18, Math.PI), '#e01e2f', x + 1.4, y + 6, z); block(x, z, .45, y + 6, y - 1); }
  M(new THREE.TorusGeometry(7, 2.6, 14, 34), mat('#d8953a'), L.candy.x + 20, H(L.candy.x + 20, L.candy.z + 40) + 6.4, L.candy.z + 40);
  M(new THREE.TorusGeometry(7, 2.75, 14, 34, Math.PI), mat('#ff7ac8', { emissive: '#7a1a50', ei: .5 }), L.candy.x + 20, H(L.candy.x + 20, L.candy.z + 40) + 6.4, L.candy.z + 40);
  for (const s of [-1, 1]) block(L.candy.x + 20 + s * 7.6, L.candy.z + 40, 2, H(L.candy.x + 20, L.candy.z + 40) + 6, -1);
  const [gx, gz] = GINGER, gy = H(gx, gz), ginger = mat('#a8622a', { map: 'noise' });
  for (const s of [-1, 1]) { hard(.5, 5, 9, ginger, gx + s * 5, gy + 2.5, gz); hard(3.4, 5, .5, ginger, gx + s * 3.3, gy + 2.5, gz - 4.5); }
  hard(10.5, 5, .5, ginger, gx, gy + 2.5, gz + 4.5);
  for (const s of [-1, 1]) box(6.6, .5, 10, '#ffffff', gx + s * 2.8, gy + 6.5, gz, { rz: -s * .55 });
  for (let i = 0; i < 24; i++) ball(.3, glow(pick(BOW), .7), gx + rr(-5, 5), gy + rr(1, 4.6), gz - 4.85);
  light(gx, gy + 3.5, gz, '#ff9ad5', 14, 12);
  local('pickle', 'Granny Gumdrop', gx, gz + 1.5, ['eat the walls, dear', 'you look thin. eat a window', 'the last guest was delicious company'], gy);
  chest('candy', gx - 3, gz + 3, 280, ['choc', 'choc'], 'Under Granny\'s floorboard. Smells like frosting.');
  cannon(...CANNON);
}
function cannon(x, z) {
  const y = H(x, z);
  cyl(1.5, 2, 6, '#2a2a34', x, y + 3, z, { rx: .7 }); cyl(1.7, 1.7, .6, glow('#ffd23f', .7), x, y + 5.3, z + 1.9, { rx: .7 });
  for (const s of [-1, 1]) cyl(1.4, 1.4, .6, '#8a4a20', x + s * 2.1, y + 1.4, z - 1, { rz: Math.PI / 2 });
  round(x, z, 2.6, 3, y + 5, y - 1);
  board('THE PEOPLE CANNON', x, y + 8, z, 0, 8, 1.3, '#ffd23f');
  act(x, y + 1.2, z - 3.8, 'Climb into the cannon', () => G.ui.choice('The People Cannon', 'A man who is not here says the net is probably fine. Where do you want to land?',
    [...list.filter((l) => l.id !== 'candy').map((l) => [l.name, () => launch([SPOT[l.id][0] + 4, SPOT[l.id][1] + 6], { peak: 110, dur: 8, text: 'BOOOOOOM' })]), ['Get out', null]]), 3.4);
}

/* ---------- Crystal Barrens ---------- */
function crystal() {
  const c = [[], [], []];
  spread('crystal', 330, (x, z, y, n) => { const s = n % 23 === 0 ? rr(3, 5) : rr(.5, 1.8); c[n % 3].push({ x, z, y: y - .2, r: rr(0, 7), s, rz: rr(-.35, .35) }); block(x, z, .5 * s, y + 3 * s, y - 1); });
  const shard = new THREE.OctahedronGeometry(1, 0).scale(.6, 2.2, .6).translate(0, 1.6, 0);
  ['#41e0ff', '#c86aff', '#5aff9a'].forEach((col, i) => scatter(shard, mat(col, { emissive: col, ei: .75, metal: .4, rough: .1 }), c[i]));
  const [x, z] = BIGCRYSTAL, y = H(x, z), heart = new THREE.Mesh(new THREE.OctahedronGeometry(4, 0).scale(1, 2.2, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#c86aff', emissiveIntensity: 1.2, metalness: .5, roughness: .05 }));
  mover(x, z, 300, heart, (t) => { heart.position.set(x, y + 11 + Math.sin(t) * 1.2, z); heart.rotation.y = t * .5; heart.material.emissive.setHSL((t * .08) % 1, .9, .55); });
  cyl(5, 6, .5, '#2a2a4a', x, y + .25, z); light(x, y + 6, z, '#c86aff', 34, 36);
  act(x, y + 1.3, z - 4, 'Lick the big crystal', () => { tripUntil = performance.now() + 30000; G.ui.toast('It tastes like purple. Everything tastes like purple.'); }, 3.6);
  [['Do', -8], ['Re', -4], ['Mi', 0], ['Fa', 4], ['So', 8]].forEach(([n, dx], i) => {
    const nx = x + dx, nz = z - 14, ny = H(nx, nz);
    M(new THREE.OctahedronGeometry(.7, 0).scale(1, 1.8, 1), glow(BOW[i], 1.2), nx, ny + 1.3, nz); block(nx, nz, .5, ny + 2.4, ny - 1);
    act(nx, ny + 1, nz - 1.2, `Sing: ${n}`, () => { G.audio?.play(['click', 'pickup', 'cash', 'boing', 'horn'][i]); G.ui.toast(`♪ ${n} ♪`); }, 1.6);
  });
  /* floating islands you can bounce up to */
  [[-90, 60, 9], [-112, 84, 17], [-86, 108, 25]].forEach(([dx, dz, h], i) => {
    const ix = L.crystal.x + dx, iz = L.crystal.z + dz, base = H(ix, iz);
    M(new THREE.ConeGeometry(7, 6, 9).rotateX(Math.PI), '#4a3a6a', ix, base + h - 3.2, iz); cyl(7, 7, .5, '#5a8a6a', ix, base + h - .25, iz, {}, 20);
    solid(ix - 4.9, ix + 4.9, base + h - .5, base + h, iz - 4.9, iz + 4.9);
    bouncePad(i ? L.crystal.x + [-90, -112, -86][i - 1] : ix - 13, i ? L.crystal.z + [60, 84, 108][i - 1] : iz - 8, BOW[i * 2], i ? H(L.crystal.x, L.crystal.z) * 0 + H(L.crystal.x + [-90, -112][i - 1], L.crystal.z + [60, 84][i - 1]) + [9, 17][i - 1] : H(ix - 13, iz - 8));
    if (i === 2) { M(new THREE.OctahedronGeometry(1, 0), glow('#ffd23f', 1.6), ix, base + h + 1.6, iz); act(ix, base + h + 1, iz, 'Take the sky diamond', () => G.api.cache('new_crystal', 650, ['prismtabs'], 'It was floating up here for no reason.'), 3); }
  });
  local('toaster', 'Crystal Healer Bev', BIGCRYSTAL[0] + 9, BIGCRYSTAL[1] - 4, ['your aura is extremely crumbs', 'this one cures tuesdays', 'do not lick the big one. (lick it.)'], H(BIGCRYSTAL[0] + 9, BIGCRYSTAL[1] - 4));
}
let tripUntil = 0;

/* ---------- Howling Jungle ---------- */
function jungle() {
  const trunks = [], leaves = [], ferns = [];
  spread('jungle', 520, (x, z, y) => { const s = rr(.9, 2.3), t = { x, z, y: y - .2, r: rr(0, 7), s, rz: rr(-.08, .08) }; trunks.push(t); leaves.push(t); block(x, z, .34 * s, y + 5 * s, y - 1); });
  scatter(new THREE.CylinderGeometry(.22, .4, 5.4, 7).translate(0, 2.7, 0), mat('#5a3a20', { rough: 1 }), trunks);
  scatter(new THREE.DodecahedronGeometry(2.3, 0).scale(1, .65, 1).translate(0, 5.9, 0), mat('#1f7a2a', { emissive: '#08300c', ei: .7 }), leaves);
  spread('jungle', 500, (x, z, y) => ferns.push({ x, z, y: y - .1, r: rr(0, 7), s: rr(.5, 1.8) }));
  scatter(new THREE.ConeGeometry(.8, .9, 7).translate(0, .45, 0), mat('#3aa83a'), ferns);
  /* the temple: a long stair up the north face */
  const [x, z] = TEMPLE, y = H(x, z), stone = mat('#8a8a6a', { map: 'brick', rough: 1 });
  [[30, 0], [24, 3], [18, 6], [12, 9]].forEach(([s, base]) => hard(s, 3, s, stone, x, y + base + 1.5, z));
  for (let i = 0; i < 40; i++) { const top = (i + 1) * .3, sz = z - 26.4 + i * .52; box(4, .3, .56, '#b8b088', x, y + top - .15, sz); solid(x - 2, x + 2, y - 1, y + top, sz - .28, sz + .28); }
  for (const s of [-1, 1]) { cyl(.5, .6, 3, stone, x + s * 4.5, y + 13.5, z); M(new THREE.ConeGeometry(.5, 1.2, 8), glow('#ff8a2a', 2.2), x + s * 4.5, y + 15.6, z); light(x + s * 4.5, y + 16, z, '#ff8a2a', 12, 14); }
  cyl(.7, .9, 1.1, stone, x, y + 12.55, z); ball(.55, glow('#ffd23f', 1.4), x, y + 13.6, z); block(x, z, .7, y + 13.2, y + 11);
  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), new THREE.MeshStandardMaterial({ color: '#6a5a4a', flatShading: true })); boulder.visible = false;
  let roll = 0;
  scene.add(boulder);
  G.hooks.push((dt) => {
    if (roll <= 0) return;
    roll -= dt;
    const p = P().pos, b = boulder.position, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1;
    b.x += dx / d * 7.4 * dt; b.z += dz / d * 7.4 * dt; b.y += ((H(b.x, b.z) + 2.2) - b.y) * Math.min(1, dt * 2.5);
    boulder.rotation.x += dt * 4; boulder.rotation.z += dt * 2;
    if (d < 2.6 && Math.abs(p.y - b.y) < 4) { roll = 0; toss(b, 'THE BOULDER GOT YOU', 17); }
    if (roll <= 0) boulder.visible = false;
  });
  act(x, y + 12.8, z - 2.4, 'Grab the golden head', () => {
    if (roll > 0) return;
    G.api.cache('new_jungle', 750, ['aurelio', 'volt'], 'The golden head is now yours. Something above you just went CLUNK. RUN.');
    boulder.position.set(x, y + 20, z + 12); boulder.visible = true; roll = 14; G.ui.toast('🪨 RUN.');
  }, 3);
  /* a pirate ship, very lost */
  const [sx, sz] = SHIP, sy = H(sx, sz), wood = mat('#6a4020', { map: 'wood' });
  box(8, .4, 22, wood, sx, sy + .2, sz); for (const s of [-1, 1]) { hard(.5, 3, 18, wood, sx + s * 4.2, sy + 1.5, sz - 1); box(5.6, 3, .5, wood, sx + s * 2.2, sy + 1.5, sz + 11, { ry: s * .7 }); }
  hard(8.8, 3.4, .5, wood, sx, sy + 1.7, sz - 10);
  cyl(.3, .35, 17, wood, sx, sy + 8.5, sz); box(9, 5.5, .12, '#1a1a1a', sx, sy + 11, sz); sign('☠', sx, sy + 11, sz + .1, 0, { w: 4, h: 4, color: '#ffffff' }); block(sx, sz, .4, sy + 16, sy - 1);
  local('cactus', 'Captain Prickles', sx - 2, sz - 6, ['the sea moved. i did not', 'arr, this is a lot of trees', 'me treasure is behind ye. it always is'], sy + .4);
  chest('pirate', sx + 2, sz - 8, 450, ['moonlit', 'aurelio'], 'Actual pirate treasure. It smells like it.');
  /* giant glowing frog idols */
  for (const [dx, dz] of [[-24, -30], [24, -30]]) { const fx = x + dx, fz = z + dz, fy = H(fx, fz); ball(3, '#3a8a4a', fx, fy + 2.4, fz, { sy: .8 }); for (const s of [-1, 1]) { ball(1, '#3a8a4a', fx + s * 1.4, fy + 4.8, fz - 1); ball(.4, glow('#ff2020', 2.4), fx + s * 1.4, fy + 4.9, fz - 1.9); } round(fx, fz, 2.8, 2.8, fy + 4.6, fy - 1); }
}

/* ---------- the sky whale ---------- */
function whale() {
  const g = new THREE.Group(), blue = '#3a6ab8';
  part(g, new THREE.SphereGeometry(7, 22, 16).scale(1, .75, 2.2), blue, 0, 0, 0, .35);
  part(g, new THREE.SphereGeometry(6.4, 20, 14).scale(.95, .45, 2.1), '#cfe4ff', 0, -2.4, .6, .3);
  for (const s of [-1, 1]) { part(g, new THREE.SphereGeometry(.7, 10, 8), '#111111', s * 6.3, .4, 9, .4); part(g, new THREE.SphereGeometry(3, 10, 8).scale(1.8, .18, .9), blue, s * 8, -2, 3, .35).rotation.z = -s * .35; }
  const tail = new THREE.Group(); tail.position.z = -14; part(tail, new THREE.ConeGeometry(3, 8, 10).rotateX(-Math.PI / 2), blue, 0, 0, -3, .35); part(tail, new THREE.SphereGeometry(4, 10, 8).scale(1.9, .16, .8), blue, 0, 0, -8, .35); g.add(tail);
  const spray = Array.from({ length: 8 }, () => part(g, new THREE.SphereGeometry(.6, 8, 6), '#dff6ff', 0, 6, 6, 1.2));
  const cx = (316 + NEW.x1) / 2;
  mover(cx, 0, 1e9, g, (t) => {
    const a = t * .035; g.position.set(cx + Math.cos(a) * 440, 58 + Math.sin(t * .4) * 6, Math.sin(a) * 440); g.rotation.y = -a;
    tail.rotation.x = Math.sin(t * 1.4) * .3;
    spray.forEach((s, i) => { const k = (t * .6 + i / 8) % 1; s.position.set(Math.sin(i * 2.4) * k * 4, 5.5 + Math.sin(k * Math.PI) * 6, 6 + Math.cos(i * 2.4) * k * 4); s.scale.setScalar(.4 + k); });
  });
}

/* ---------- what happens to you out there ---------- */
function watch() {
  let inside = null, burnt = 0;
  G.hooks.push((dt) => {
    const p = G.player; if (!p) return;
    fly(dt);
    const land = landAt(p.pos.x, p.pos.z);
    G.lowG = land?.id === 'moon';
    G.probes.lands = performance.now() < tripUntil ? { hue: .8, wob: .35, sat: .7, chr: .25 } : null;
    if (land !== inside) {
      inside = land;
      if (land && G.playing) {
        const seen = (G.s.lands ||= []);
        if (!seen.includes(land.id)) {
          seen.push(land.id); G.ui.toast(`🗺️ Discovered ${land.name} (${seen.length}/9)`); G.audio?.play('pickup');
          if (seen.length === list.length) { G.s.cash += 500; G.ui.toast('🏆 You found all nine countries. $500.'); }
          G.api.save();
        }
      }
    }
    if (!land || !G.playing || G.driving || flight) return;
    if (land.id === 'lava' && p.grounded && POOLS.some((q) => Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < q.r)) {
      G.s.stats.health -= 7; p.vel.y = 7.5; p.grounded = false;
      if (performance.now() > burnt) { burnt = performance.now() + 2000; G.ui.toast('🔥 THAT IS LAVA'); G.audio?.play('boing'); }
    }
    if (Math.hypot(p.pos.x - VOLCANO.x, p.pos.z - VOLCANO.z) < VOLCANO.crater * .6 && p.pos.y < rim(VOLCANO) - 4 && performance.now() > hurtAt) {
      hurtAt = performance.now() + 9000;
      const to = SPOT[pick(list.filter((l) => l.id !== 'lava')).id];
      launch([to[0] + 4, to[1] + 6], { peak: 150, dur: 9, text: '🌋 THE VOLCANO SPITS YOU OUT' });
    }
  });
}

export function buildNewLands(sc) {
  scene = sc;
  ground(); gateway();
  for (const l of list) { post(...SPOT[l.id], l.name.toUpperCase(), l.id === 'neon' ? '#ff2fd0' : l.id === 'lava' ? '#ff8a2a' : '#9dff4f'); place(l.name, l.x - 225, l.x + 225, l.z - 222, l.z + 222, false); }
  frost(); lava(); bones(); garden(); neon(); moon(); candy(); crystal(); jungle(); whale();
  watch();
}
