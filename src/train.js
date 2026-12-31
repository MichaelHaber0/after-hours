/* The Sky Train: a very fast, very silly coaster that laps the whole map, climbs into the sky,
   barrel rolls, loops the loop and comes back down. Its position comes from the clock, so
   everyone online sees it in the same place. On board is a loot box that refills every 5 minutes. */
import * as THREE from 'three';
import { G, rnd, mat, textPlane, V, clamp, smooth } from './util.js';
import { ITEMS } from './catalog.js';

const VMAX = 62, TA = 4, STOP = 12, STEP = 1.5, BOX_MS = 300000;
const ROUTE = [[-90, .7, 66], [-50, .7, 66], [0, .7, 66], [45, .7, 66], [98, 15, 64], [150, 27, 35], [176, 48, -35], [140, 66, -115], [50, 44, -175], [-20, 26, -205], [-110, 7, -235], [-230, 4, -300], [-385, 32, -335],
  [-545, 72, -255], [-715, 20, -150], [-785, 5, 40], [-705, 40, 200], [-520, 72, 300], [-345, 8, 305], [-260, 8, 300], [-175, 36, 265], [-230, 56, 150], [-215, 44, 40], [-185, 40, 62], [-135, 18, 66]];
const LOOPS = [[-20, 26, -205], [-260, 8, 300]], ROLLS = [.2, .47, .76], R = 14;

/* sample the whole line once: a point and an "up" every STEP metres */
function buildLine() {
  const curve = new THREE.CatmullRomCurve3(ROUTE.map((p) => V(...p)), true, 'centripetal'), L = curve.getLength(), n = Math.round(L / STEP);
  const base = Array.from({ length: n }, (_, i) => { const p = curve.getPointAt(i / n); p.y = Math.max(.7, p.y); return p; });
  const loopAt = LOOPS.map((q) => base.reduce((b, p, i) => (p.distanceToSquared(V(...q)) < base[b].distanceToSquared(V(...q)) ? i : b), 0));
  const pts = [], ups = [], up = V(0, 1, 0);
  let lat = null;
  const push = (p, u) => { pts.push(p); ups.push(u.normalize()); };
  for (let i = 0; i < n; i++) {
    const p = base[i].clone(), T = base[(i + 1) % n].clone().sub(base[(i - 1 + n) % n]).normalize();
    const u = up.clone().addScaledVector(T, -up.dot(T)).normalize();
    for (const f of ROLLS) { const k = (i - f * n) / (80 / STEP); if (k > 0 && k < 1) u.applyAxisAngle(T, smooth(0, 1, k) * Math.PI * 2); }
    if (lat) { const k = 1 - smooth(0, 1, lat.age++ / 40); p.addScaledVector(lat.side, 4 * k); if (lat.age > 40) lat = null; }
    push(p, u);
    if (loopAt.includes(i)) {
      /* a full vertical loop, drifting sideways a little so it does not hit itself */
      const fwd = V(T.x, 0, T.z).normalize(), side = V(-fwd.z, 0, fwd.x), m = Math.round(2 * Math.PI * R / STEP);
      for (let j = 1; j <= m; j++) {
        const a = j / m * Math.PI * 2, at = base[i].clone().addScaledVector(fwd, Math.sin(a) * R).addScaledVector(up, (1 - Math.cos(a)) * R).addScaledVector(side, 4 * smooth(0, 1, j / m));
        const centre = base[i].clone().addScaledVector(up, R).addScaledVector(side, 4 * smooth(0, 1, j / m));
        push(at, centre.sub(at));
      }
      lat = { side, age: 0 };
    }
  }
  return { pts, ups, length: pts.length * STEP };
}

export function createTrain({ scene, camera, player: P, ui, audio, give, grantName, dropOff }) {
  const line = buildLine(), N = line.pts.length, D = line.length, RUN = D / VMAX + TA, LAP = STOP + RUN;
  const tmpT = V(), tmpU = V(), tmpR = V(), M4 = new THREE.Matrix4();
  /* position and orientation at s metres along the line */
  function frameAt(s, pos, quat) {
    const f = (((s % D) + D) % D) / STEP, i = Math.floor(f) % N, j = (i + 1) % N, k = f - Math.floor(f);
    pos.lerpVectors(line.pts[i], line.pts[j], k);
    tmpT.subVectors(line.pts[j], line.pts[i]).normalize(); tmpU.lerpVectors(line.ups[i], line.ups[j], k);
    tmpU.addScaledVector(tmpT, -tmpU.dot(tmpT)).normalize(); tmpR.crossVectors(tmpT, tmpU);
    if (quat) quat.setFromRotationMatrix(M4.makeBasis(tmpR, tmpU, tmpT.clone().negate()));
  }

  /* ---------- the track ---------- */
  const rails = [], cols = [], idx = [], c = new THREE.Color(), pos = V();
  for (const [sx, off] of [[-1, 0], [1, 0]]) {
    const start = rails.length / 3;
    for (let i = 0; i <= N; i++) {
      frameAt(i * STEP, pos); c.setHSL((i * STEP / 260) % 1, .95, .6);
      for (const [a, b] of [[-.09, -.09], [.09, -.09], [.09, .09], [-.09, .09]]) {
        const q = pos.clone().addScaledVector(tmpR, sx * .75 + a + off).addScaledVector(tmpU, b - .1);
        rails.push(q.x, q.y, q.z); cols.push(c.r, c.g, c.b);
      }
      if (i < N) for (let e = 0; e < 4; e++) { const v = start + i * 4, a = v + e, b = v + (e + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
    }
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rails, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); rg.setIndex(idx);
  const railMesh = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); railMesh.frustumCulled = false; scene.add(railMesh);
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, .1, .22), mat('#2b2440', { rough: .6 }), Math.floor(D / 2.4)), dummy = new THREE.Object3D();
  for (let i = 0; i < ties.count; i++) { frameAt(i * 2.4, dummy.position, dummy.quaternion); dummy.position.addScaledVector(tmpU, -.24); dummy.updateMatrix(); ties.setMatrixAt(i, dummy.matrix); }
  ties.frustumCulled = false; scene.add(ties);
  const legs = [];
  for (let s = 0; s < D; s += 30) { frameAt(s, pos); if (pos.y > 3 && pos.y < 45 && tmpU.y > .9 && !(Math.abs(pos.x) < 125 && Math.abs(pos.z) < 100)) legs.push(pos.clone()); }
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .34, 1, 6), mat('#d9d4ee', { rough: .5, metal: .3 }), legs.length);
  legs.forEach((p, i) => { dummy.position.set(p.x, p.y / 2 - .3, p.z); dummy.quaternion.identity(); dummy.scale.set(1, p.y, 1); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix); });
  posts.frustumCulled = false; scene.add(posts);
  /* neon hoops to fly through */
  const hoopGeo = new THREE.TorusGeometry(3.6, .16, 8, 28), hoopMats = ['#ff2d95', '#22e6ff', '#ffd23f', '#8aff5a', '#b86bff'].map((x) => new THREE.MeshBasicMaterial({ color: x }));
  const hoops = [];
  for (let s = 180, k = 0; s < D - 120; s += 95, k++) { const h = new THREE.Mesh(hoopGeo, hoopMats[k % 5]); frameAt(s, h.position, h.quaternion); h.position.addScaledVector(tmpU, 1.6); scene.add(h); hoops.push(h); }

  /* ---------- the station ---------- */
  const slab = new THREE.Mesh(new THREE.BoxGeometry(34, .14, 3), mat('#d8d6d0', { map: 'tile', rough: .4 })); slab.position.set(2, .07, 68.9); scene.add(slab);
  const sign = textPlane('🎢 SKY TRAIN', { w: 6, h: 1, color: '#ffd23f', bg: '#1a1030', font: 'bold 130px Arial' }); sign.position.set(2, 3.4, 70.3); sign.rotation.y = Math.PI; scene.add(sign);
  for (const x of [-.9, 4.9]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 3, 8), mat('#b8bcc4', { metal: .8 })); p.position.set(x, 1.5, 70.35); scene.add(p); }
  let s0 = 0; { let best = 1e9; for (let s = 0; s < D; s += .5) { frameAt(s, pos); const d = Math.abs(pos.x - 5) + Math.abs(pos.z - 66) + pos.y; if (d < best) { best = d; s0 = s; } } }

  /* ---------- the train ---------- */
  const cars = [];
  const part = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const black = mat('#15151c', { rough: .4, metal: .5 }), gold = mat('#ffd23f', { metal: .8, rough: .3 });
  ['#ff2d95', '#7a3cff', '#22c8ff', '#3ddc84', '#ff8a1f'].forEach((col, i) => {
    const g = new THREE.Group(), body = mat(col, { emissive: col, ei: .35, rough: .4 });
    part(g, new THREE.BoxGeometry(2.1, .3, 3.8), body, 0, .15, 0);
    for (const s of [-1, 1]) { part(g, new THREE.BoxGeometry(.12, .55, 3.8), body, s * 1.02, .55, 0); part(g, new THREE.BoxGeometry(.1, .08, 3.8), gold, s * 1.02, .86, 0); for (const z of [-1.3, 1.3]) part(g, new THREE.CylinderGeometry(.3, .3, .18, 12).rotateZ(Math.PI / 2), black, s * .85, -.05, z); }
    if (i === 0) {
      part(g, new THREE.CylinderGeometry(.85, .85, 2.2, 16).rotateX(Math.PI / 2), body, 0, 1, -.5); part(g, new THREE.CylinderGeometry(.22, .34, .9, 10), black, 0, 2.1, -1.1);
      for (const s of [-1, 1]) { part(g, new THREE.SphereGeometry(.24, 12, 10), mat('#ffffff', { emissive: '#ffffff', ei: .6 }), s * .34, 1.3, -1.66); part(g, new THREE.SphereGeometry(.1, 8, 6), black, s * .34, 1.3, -1.88); }
      part(g, new THREE.TorusGeometry(.34, .07, 6, 16, Math.PI).rotateZ(Math.PI), mat('#d0312d'), 0, .9, -1.63);
    } else if (i !== 1) for (const z of [-.9, .9]) { part(g, new THREE.BoxGeometry(1.7, .25, .6), black, 0, .55, z); part(g, new THREE.BoxGeometry(1.7, .8, .14), black, 0, 1, z + .34); }
    scene.add(g); cars.push(g);
  });
  /* the loot box rides on the second car, right in front of your seat */
  const chest = new THREE.Group(); chest.position.set(0, .3, -1.15); chest.scale.setScalar(.72); cars[1].add(chest);
  part(chest, new THREE.BoxGeometry(.9, .5, .6), mat('#7a4a20', { rough: .6 }), 0, .25, 0);
  const lid = new THREE.Group(); lid.position.set(0, .5, -.3); chest.add(lid);
  part(lid, new THREE.BoxGeometry(.94, .18, .64), mat('#8a5626', { rough: .5 }), 0, .09, .32);
  for (const x of [-.34, .34]) { part(chest, new THREE.BoxGeometry(.08, .52, .62), gold, x, .25, 0); part(lid, new THREE.BoxGeometry(.08, .2, .66), gold, x, .09, .32); }
  const glow = part(chest, new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe96a', transparent: true, opacity: .85 }), 0, 1, 0);
  const tag = textPlane('?', { w: .5, h: .5, color: '#1a1030', font: 'bold 700px Arial', glow: false }); tag.position.set(0, .28, .31); chest.add(tag);

  /* ---------- loot ---------- */
  const window5 = () => Math.floor(Date.now() / BOX_MS);
  const ready = () => G.s.trainBox !== window5();
  const wait = () => { const s = Math.ceil((BOX_MS - Date.now() % BOX_MS) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const POOL = ITEMS.filter((i) => ['eat', 'smoke', 'vape', 'drink'].includes(i.use) && !['Food & Drink', 'Legendary', 'Robot'].includes(i.cat) && !i.keep && i.price > 0);
  function open() {
    if (!ready()) return ui.toast(`The box is empty. It refills in ${wait()}.`);
    G.s.trainBox = window5();
    const got = [], bag = [...POOL];
    for (let i = 0; i < 3; i++) { const it = bag.splice(Math.floor(rnd() * bag.length), 1)[0]; give(it.id); got.push(it.name); }
    const cash = 10 + Math.floor(rnd() * 491); G.s.cash += cash;
    const name = rnd() < .2 ? grantName() : null;
    audio.play('cash'); G.api.save();
    ui.toast(`🎁 ${got.join(', ')} and $${cash}!`);
    if (name) ui.toast(`🌟 LUCKY! The name ${name} was in the box.`);
  }

  /* ---------- riding ---------- */
  const seatPos = V(), q = new THREE.Quaternion(), look = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), eye = V();
  const platform = V(1, .14, 68.8);
  let s = s0, stopped = true, loud = 0;
  const board = { pos: V(1, 1, 66), r: 4.5, label: () => 'Ride the Sky Train', act: () => {
    if (!stopped || G.driving || P.seat) return;
    P.seat = { pos: seatPos.clone(), eye: 1.25, back: platform.clone(), train: true, label: () => (ready() ? 'Open the loot box' : `Jump off · box refills ${wait()}`), use: () => { if (ready()) return open(); leave(); } };
    P.yaw = 0; P.pitch = -.16; audio.play('door'); ui.toast(stopped ? 'All aboard. Hold on.' : 'Hold on.');
  } };
  G.interact.push(board);
  function leave() {
    /* you get off right where the train is, even if that is halfway up the sky */
    const car = cars[1], side = V(1, 0, 0).applyQuaternion(car.quaternion).setY(0);
    if (side.lengthSq() < .01) side.set(1, 0, 0);
    side.normalize().multiplyScalar(stopped ? 2.6 : 2);
    e.setFromQuaternion(camera.quaternion);
    P.seat = null; P.yaw = e.y; P.pitch = clamp(e.x, -1.2, 1.2); G.probes.train = null; audio.play('click');
    dropOff(seatPos.clone().add(side));
  }

  function distance() {
    const t = (Date.now() / 1000) % LAP - STOP, a = VMAX / TA;
    if (t <= 0) return { d: 0, stopped: true, left: -t };
    const d = t < TA ? .5 * a * t * t : t > RUN - TA ? D - .5 * a * (RUN - t) ** 2 : .5 * VMAX * TA + VMAX * (t - TA);
    return { d, stopped: false, left: RUN - t };
  }
  function update(dt, clock) {
    const now = distance(); s = s0 + now.d; stopped = now.stopped;
    cars.forEach((g, i) => { frameAt(s - i * 4.3, g.position, g.quaternion); g.position.addScaledVector(tmpU, .22); g.visible = !G.s.dim && !G.private; });
    board.off = !stopped;
    lid.rotation.x += ((ready() ? 0 : -1.9) - lid.rotation.x) * Math.min(1, dt * 5);
    glow.visible = ready(); glow.position.y = 1 + Math.sin(clock * 3) * .08;
    hoops.forEach((h, i) => { h.visible = h.position.distanceToSquared(camera.position) < 90000; h.rotateZ(dt * (i % 2 ? .8 : -.8)); });
    if (!P.seat?.train) { if (G.probes.train) G.probes.train = null; return; }
    const car = cars[1];
    seatPos.set(0, .3, .75).applyQuaternion(car.quaternion).add(car.position);
    P.seat.pos.copy(seatPos); P.pos.copy(seatPos);
    eye.set(0, 2.15, 1.05).applyQuaternion(car.quaternion).add(car.position);
    e.set(P.pitch, P.yaw, 0); camera.position.copy(eye); camera.quaternion.copy(car.quaternion).multiply(look.setFromEuler(e));
    G.probes.train = stopped ? null : { sat: .45, fov: 18, trail: .2, chr: .12 };
    if (!stopped && (loud -= dt) <= 0) { loud = 1.1; audio.play('whoosh'); }
  }
  return { update, open, board, line, get stopped() { return stopped; }, frameAt };
}
