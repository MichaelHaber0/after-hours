/* One minute of Hell, dreamt. It is mostly a queue. Nothing here costs anything until you're in it:
   the line is two instanced meshes rather than real people. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, V, rr, pick, clamp, textPlane, canvasTex } from './util.js';

export const HELL = { x: -1400, z: 550 };
const W = 40, D = 62, SPACING = .95, ROWS = 11;
const LINES = ['I have been here since 1607.', 'Is this the line for the bathroom?', 'They lost my form. Again.', 'I only came to ask a question.', 'Do NOT cut.', 'My number is nine hundred trillion.', 'The guy at the front is eating lunch.', 'It\'s a dry heat.', 'I jaywalked. Once.', 'Does anyone have a phone charger?', 'I\'ve seen the gift shop. Don\'t.', 'Move up. MOVE UP. ...thank you.'];

export function createHell({ scene, player, ui, audio, warp, bubble }) {
  const O = V(HELL.x, 0, HELL.z), root = new THREE.Group(); root.position.copy(O); root.visible = false; scene.add(root);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const hot = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const put = (geo, m, x, y, z, parent = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const solid = (x, z, rx, rz, y1 = 8) => G.colliders.push({ x0: O.x + x - rx, x1: O.x + x + rx, y0: -1, y1, z0: O.z + z - rz, z1: O.z + z + rz });
  const sign = (text, x, y, z, ry = 0, o = {}) => { const p = textPlane(text, { w: 6, h: 1.2, color: '#ffd23f', bg: '#1a0500', glow: false, font: 'bold 130px Georgia', ...o }); p.position.set(x, y, z); p.rotation.y = ry; root.add(p); return p; };

  /* cracked basalt that glows from underneath */
  const cracks = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.lineCap = 'round';
    for (let i = 0; i < 60; i++) { let px = Math.random() * w, py = Math.random() * h; x.strokeStyle = pick(['#ff3a00', '#ff6a00', '#c21800']); x.lineWidth = rr(1, 5); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rr(-40, 40); py += rr(-40, 40); x.lineTo(px, py); } x.stroke(); }
  });
  cracks.repeat.set(5, 8);
  const ground = put(new THREE.PlaneGeometry(W * 2, D * 2), std('#2a1512', { emissive: '#ffffff', emissiveMap: cracks, emissiveIntensity: .85 }), 0, .02, 0); ground.rotation.x = -Math.PI / 2;

  /* jagged rock all the way round: you can see exactly where the edge is */
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), std('#3a1a14', { flatShading: true, emissive: '#3a0800', emissiveIntensity: .5 }), 260);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  for (let i = 0; i < 260; i++) {
    const k = i / 260 * 2 * (W * 2 + D * 2); let x, z;
    if (k < W * 2) { x = -W + k; z = -D; } else if (k < W * 2 + D * 2) { x = W; z = -D + (k - W * 2); } else if (k < W * 4 + D * 2) { x = W - (k - W * 2 - D * 2); z = D; } else { x = -W; z = D - (k - W * 4 - D * 2); }
    x += Math.sign(x) * (Math.abs(x) >= W - .1 ? 1.5 : 0); z += Math.abs(z) >= D - .1 ? Math.sign(z) * 1.5 : 0;
    rocks.setMatrixAt(i, m4.compose(p3.set(x, rr(0, 2), z), q.setFromEuler(e.set(rr(0, 3), rr(0, 3), rr(0, 3))), s3.set(rr(2, 3), rr(2.5, 7), rr(2, 3))));
  }
  root.add(rocks);
  solid(0, -D - 1, W + 2, 1.5); solid(0, D + 1, W + 2, 1.5); solid(-W - 1, 0, 1.5, D + 2); solid(W + 1, 0, 1.5, D + 2);

  /* lava pools and geysers */
  const flames = [], pools = [];
  for (const [x, z, r] of [[-33, -50, 5], [32, -52, 4], [-35, -5, 3], [35, 12, 4], [-30, 52, 4], [28, 53, 5], [-20, -55, 3], [34, -28, 3]]) {
    const pool = put(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: '#ff5a00' }), x, .05, z); pool.rotation.x = -Math.PI / 2; pools.push(pool);
    for (let i = 0; i < 6; i++) flames.push(put(new THREE.ConeGeometry(rr(.35, .8), rr(2, 4.5), 8), hot(pick(['#ff3a00', '#ff8a00', '#ffc400']), .75), x + rr(-r, r) * .6, 1.2, z + rr(-r, r) * .6));
  }
  for (let i = 0; i < 40; i++) { const x = pick([-1, 1]) * rr(W - 4, W - 1), z = rr(-D + 2, D - 2); flames.push(put(new THREE.ConeGeometry(rr(.3, .7), rr(1.5, 5), 7), hot(pick(['#ff3a00', '#ff7a00']), .6), x, 1.2, z)); }

  /* embers rising forever */
  const N = 700, ep = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) ep.set([rr(-W, W), rr(0, 18), rr(-D, D)], i * 3);
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: '#ffa020', size: .16, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); embers.frustumCulled = false; root.add(embers);

  /* the front desk and the clerk, who is very large and on a break */
  const desk = put(new THREE.BoxGeometry(9, 2.2, 2), std('#4a1c10'), 0, 1.1, -45); solid(0, -45, 4.5, 1, 2.2);
  const boss = new THREE.Group(); boss.position.set(0, 0, -50); root.add(boss);
  const red = std('#c1121f', { emissive: '#500000', emissiveIntensity: .6 });
  put(new THREE.SphereGeometry(3, 24, 18), red, 0, 3.2, 0, boss).scale.y = 1.15;
  put(new THREE.SphereGeometry(2, 24, 18), red, 0, 8, 0, boss);
  for (const s of [-1, 1]) {
    put(new THREE.ConeGeometry(.5, 2.4, 10), std('#f2e8cf'), s * 1.4, 10, 0, boss).rotation.z = -s * .55;
    put(new THREE.SphereGeometry(.42, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff14a' }), s * .72, 8.35, 1.75, boss);
    put(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshBasicMaterial({ color: '#000' }), s * .72, 8.3, 2.14, boss);
    put(new THREE.TorusGeometry(.55, .06, 8, 24), std('#111'), s * .72, 8.33, 2.1, boss);
    put(new THREE.CapsuleGeometry(.6, 3, 6, 10), red, s * 3.3, 4, 1.4, boss).rotation.x = -1;
  }
  put(new THREE.BoxGeometry(1.6, .2, .2), std('#2a0000'), 0, 7.1, 1.95, boss);
  const stamp = put(new THREE.CylinderGeometry(.35, .5, 1, 12), std('#222'), 2.4, 3, -45);
  const serving = canvasTex(512, 160, () => {}, false); let number = 3;
  const paintNumber = () => { const c = serving.image.getContext('2d'); c.fillStyle = '#100'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#ff3b3b'; c.font = 'bold 74px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`NOW SERVING ${number}`, 256, 80, 490); serving.needsUpdate = true; };
  paintNumber(); put(new THREE.PlaneGeometry(7, 2.2), new THREE.MeshBasicMaterial({ map: serving, toneMapped: false }), 0, 13, -50);
  sign('WELCOME TO HELL\nPLEASE TAKE A NUMBER', 0, 8, D - 3, Math.PI, { w: 16, h: 4 });
  sign('YOUR NUMBER: 666,000,417', -9, 3.4, 46, .5, { w: 6, h: 1 });
  sign('AVERAGE WAIT:\n9,000 YEARS', 14, 4, 20, -.6, { w: 6, h: 2.2 });
  sign('NO CUTTING\n(we mean it)', -15, 3, -8, .6, { w: 5, h: 2 });
  sign('EXIT →', 24, 2.4, 40, -1.2, { w: 3, h: 1, color: '#3dff7a' });
  sign('GIFT SHOP\n(on fire)', -28, 3, 28, 1.2, { w: 5, h: 2 });

  /* soup of the day */
  put(new THREE.SphereGeometry(4, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#141414', { metalness: .6, roughness: .4, side: THREE.DoubleSide }), 26, 4, -12);
  const soup = put(new THREE.CircleGeometry(3.9, 28), new THREE.MeshBasicMaterial({ color: '#6dff3a' }), 26, 3.9, -12); soup.rotation.x = -Math.PI / 2; solid(26, -12, 3.6, 3.6, 4);
  const bubblesM = Array.from({ length: 10 }, () => put(new THREE.SphereGeometry(rr(.2, .5), 10, 8), std('#a8ff6a', { emissive: '#3a8a10' }), 26 + rr(-2.5, 2.5), 4, -12 + rr(-2.5, 2.5)));
  sign('SOUP OF THE DAY: YOU', 26, 7.5, -12, -Math.PI / 2, { w: 7, h: 1.1 });
  /* the stairs out, out of order */
  for (let i = 0; i < 26; i++) put(new THREE.BoxGeometry(3, .3, .9), std('#e8e4d0', { emissive: '#8a8660', emissiveIntensity: .4 }), -26, .15 + i * .55, -26 - i * .9);
  solid(-26, -38, 1.5, 12, 3);
  sign('STAIRS TO HEAVEN\nOUT OF ORDER', -26, 3, -23, 0, { w: 5, h: 2, color: '#8fe3ff' });
  /* toasters with wings, obviously */
  const toasters = Array.from({ length: 9 }, (_, i) => {
    const t = new THREE.Group(); root.add(t);
    put(new THREE.BoxGeometry(1, .7, .6), std('#c9d0dc', { metalness: .8, roughness: .25 }), 0, 0, 0, t);
    const wings = [-1, 1].map((s) => put(new THREE.BoxGeometry(1, .06, .4), std('#ffffff'), s * .9, .2, 0, t));
    return { t, wings, a: i * .7, r: rr(12, 34), y: rr(7, 15) };
  });
  const lights = [[0, -40], [-20, 10], [20, 30], [0, 50]].map(([x, z]) => { const l = { pos: V(O.x + x, 5, O.z + z), color: '#ff5a1a', intensity: 30, range: 30 }; G.lights.push(l); return l; });

  /* ---------- the line ---------- */
  const paint = (geo, v) => { const n = geo.attributes.position.count; geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3)); return geo; };
  const part = (geo, v, x, y, z) => paint(geo.translate(x, y, z), v);
  const bodyGeo = mergeGeometries([
    part(new THREE.CapsuleGeometry(.21, .4, 3, 8), 1, 0, 1.18, 0), ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(.07, .06, .85, 6), .35, s * .1, .43, 0)),
    ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(.05, .045, .65, 6), .8, s * .28, 1.12, 0)),
  ]);
  const headGeo = mergeGeometries([part(new THREE.SphereGeometry(.16, 10, 8), 1, 0, 1.73, 0), ...[-1, 1].map((s) => part(new THREE.SphereGeometry(.028, 6, 4), .05, s * .058, 1.76, .14))]);
  /* a path that snakes back and forth, from the desk to the far end */
  const path = [[0, -42.5], [0, -36]];
  for (let r = 0; r < ROWS; r++) { const z = -36 + r * 7.4, a = r % 2 ? 20 : -20; path.push([a, z], [-a, z]); if (r < ROWS - 1) path.push([-a, z + 7.4]); }
  const seg = [], total = path.slice(1).reduce((sum, b, i) => { const a = path[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, from: sum, len }); return sum + len; }, 0);
  const at = (d) => { const s = seg.find((g) => d <= g.from + g.len) || seg[seg.length - 1], k = clamp((d - s.from) / (s.len || 1), 0, 1); return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k, Math.atan2(s.a[0] - s.b[0], s.a[1] - s.b[1])]; };
  const COUNT = Math.floor(total / SPACING);
  const vm = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, emissive: '#2a0800' });
  const bodies = new THREE.InstancedMesh(bodyGeo, vm(), COUNT), heads = new THREE.InstancedMesh(headGeo, vm(), COUNT);
  bodies.frustumCulled = heads.frustumCulled = false; root.add(bodies, heads);
  const col = new THREE.Color(), tall = [];
  for (let i = 0; i < COUNT; i++) {
    bodies.setColorAt(i, col.set(pick(['#8aa0ff', '#ff8a8a', '#9be39b', '#ffd27a', '#d29bff', '#dddddd', '#6fd6d0', '#ff9ed1'])));
    heads.setColorAt(i, col.set(pick(['#f1c7a3', '#d99e73', '#a86b45', '#7a4a2e', '#b8d8a8', '#c9c9e8'])));
    tall.push(rr(.88, 1.12));
  }
  let step = 0, clock = 0;
  function layLine() {
    const k = (step % 1) * step_ease(step % 1);
    for (let i = 0; i < COUNT; i++) {
      const id = (i + Math.floor(step)) % COUNT, d = Math.max(0, (i + 1 - k) * SPACING), [x, z, ry] = at(d);
      const hop = Math.abs(Math.sin(k * Math.PI)) * .07, lean = Math.sin(clock * 1.3 + id) * .05;
      m4.compose(p3.set(x + Math.sin(id * 7.3) * .08, hop, z), q.setFromEuler(e.set(0, ry + Math.sin(id * 3.1 + clock * .5) * .25, lean)), s3.set(1, tall[id], 1));
      bodies.setMatrixAt(i, m4); heads.setMatrixAt(i, m4);
    }
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  }
  function step_ease(k) { return k < .7 ? 0 : (k - .7) / .3 / k; } // the line stands still, then everyone shuffles up one

  /* ---------- things to do while you wait ---------- */
  const act = (x, y, z, label, fn, r = 3) => G.interact.push({ pos: V(O.x + x, y, O.z + z), r, label: () => label, act: fn });
  act(0, 1.6, -44, 'Talk to the clerk', () => ui.toast(pick(['"We\'re on lunch. Lunch is forever."', '"You need form 666-B. We are out of form 666-B."', '"Take a number." ... "Not THAT number."', '"Did you try turning your soul off and on again?"'])), 4.5);
  act(-26, 1, -24, 'Climb the stairs to Heaven', () => { audio.play('no'); ui.toast('You climb one step. A tiny voice says "nuh uh."'); player.vel.y = 7; player.grounded = false; player.pos.y += .2; });
  act(26, 1.5, -8, 'Taste the soup', () => { audio.play('drink'); ui.toast(pick(['Needs salt.', 'It tastes like a Monday.', 'The soup tastes you back.'])); });
  act(24, 1, 40, 'Use the EXIT', () => { audio.play('boing'); ui.toast('The exit leads to the back of the line.'); player.pos.set(O.x + 14, 0, O.z + 52); player.yaw = 0; });
  G.places.push({ name: 'Hell (dream)', x0: O.x - W, x1: O.x + W, z0: O.z - D, z1: O.z + D, secret: true });

  /* ---------- the dream itself ---------- */
  const bar = document.createElement('div'); bar.id = 'hellbar'; document.body.appendChild(bar);
  let pending = 0, grace = 0, talk = 1, roar = 4;
  const here = () => player.pos.x < O.x + W + 4 && player.pos.x > O.x - W - 4 && Math.abs(player.pos.z - O.z) < D + 4;
  function dream() {
    if (G.s.hell || pending > 0) return;
    pending = 2.5; ui.toast('😴 Your eyelids weigh a thousand pounds…');
  }
  function fallAsleep() {
    const from = G.s.dim?.back || [player.pos.x, player.pos.z, player.yaw, player.pos.y];
    if (!warp(O.x + 13, O.z + 50, .15, 'you drift off…')) { pending = .5; return; }
    G.s.dim = null; G.s.hell = { back: from, t: 60 }; grace = 2;
    setTimeout(() => { audio.play('roar'); ui.toast('This is Hell. It is mostly a line.'); }, 900);
  }
  function wake() {
    const h = G.s.hell; if (!h) return;
    const [x, z, yaw, y] = h.back;
    if (!warp(x, z, yaw, 'you wake up on the floor… was that a dream?', y)) return;
    G.s.hell = null; G.s.active = G.s.active.filter((a) => a.id !== 'brimstone');
  }
  function update(dt) {
    if (pending > 0 && (pending -= dt) <= 0) fallAsleep();
    const h = G.s.hell, inside = here();
    G.hell = inside; root.visible = inside;
    if (!h) { bar.style.display = 'none'; if (inside) warp(82.5, 17, Math.PI / 2, 'you wake up'); return; }
    if ((grace -= dt) <= 0 && !inside) { G.s.hell = null; bar.style.display = 'none'; return; }
    if (!inside) return;
    clock += dt; step += dt / 2.4; h.t -= dt;
    bar.style.display = 'block'; bar.textContent = `🔥 Dreaming · wake up in 0:${String(Math.max(0, Math.ceil(h.t))).padStart(2, '0')}`;
    if (h.t <= 0) return wake();
    layLine();
    if (Math.floor(step) + 3 !== number) { number = Math.floor(step) + 3; paintNumber(); }
    stamp.position.y = 2.7 + Math.abs(Math.sin(clock * 2.6)) * 1.2;
    boss.scale.y = 1 + Math.sin(clock * 1.4) * .025; boss.rotation.y = Math.sin(clock * .4) * .25;
    cracks.offset.set(Math.sin(clock * .08) * .05, clock * .004);
    flames.forEach((f, i) => { f.scale.set(1, .65 + Math.abs(Math.sin(clock * (3 + i % 5) + i)) * .8, 1); f.rotation.y = clock + i; });
    pools.forEach((p, i) => p.material.color.setHSL(.045 + Math.sin(clock * 2 + i) * .02, 1, .5));
    for (let i = 0; i < N; i++) { let y = ep[i * 3 + 1] + dt * (1 + (i % 4) * .6); if (y > 18) y = 0; ep[i * 3 + 1] = y; }
    eg.attributes.position.needsUpdate = true;
    bubblesM.forEach((b, i) => (b.position.y = 3.6 + ((clock * .8 + i * .37) % 1.4)));
    toasters.forEach((o, i) => { o.a += dt * .25; o.t.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(clock * 2 + i), Math.sin(o.a) * o.r); o.t.rotation.y = -o.a; o.wings.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * Math.sin(clock * 9 + i) * .6)); });
    if ((roar -= dt) <= 0) { roar = rr(7, 12); audio.play(pick(['roar', 'alarm', 'quack'])); }
    if ((talk -= dt) <= 0) {
      talk = rr(1.6, 2.6);
      const lx = player.pos.x - O.x, lz = player.pos.z - O.z;
      for (let tries = 0; tries < 40; tries++) {
        const [x, z] = at(Math.random() * total);
        if (Math.hypot(x - lx, z - lz) < 14) { bubble({ g: { position: V(O.x + x, -.2, O.z + z), visible: true } }, pick(LINES)); break; }
      }
    }
  }
  return { dream, update, wake, get inside() { return !!G.hell; } };
}
