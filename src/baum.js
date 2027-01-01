/* The Baum Fortress. Nobody gets over, under or through the walls. The one way in: sit on the porch and chill,
   then get through four trials and Momma Baum. Inside is the family treasure. */
import * as THREE from 'three';
import { G, V, rr, pick, textPlane } from './util.js';
import { person, swing } from './folks.js';
import { std, put, box, ball, tube, label } from './pals.js';

export const FORT = { x: 20, z: 235, half: 24 };
const NO = 'No, you can\'t come in my house. You could chill on my porch tho.';
/* the walk around the outside (Ari runs the same square, see pals.js) */
const RING = [[-12, 199], [52, 199], [52, 270], [-12, 270]];
const LEGS = RING.map((p, i) => { const q = RING[(i + 1) % 4]; return { p, q, len: Math.hypot(q[0] - p[0], q[1] - p[1]) }; });
const LAP = LEGS.reduce((t, l) => t + l.len, 0);
function ringAt(s) {
  let d = ((s % LAP) + LAP) % LAP;
  for (const l of LEGS) { if (d > l.len) { d -= l.len; continue; } const k = d / l.len; return [l.p[0] + (l.q[0] - l.p[0]) * k, l.p[1] + (l.q[1] - l.p[1]) * k, Math.atan2(l.q[0] - l.p[0], l.q[1] - l.p[1])]; }
  return [RING[0][0], RING[0][1], 0];
}
/* the rooms are far off the west edge, where nobody can walk */
const RX = -1015, ROOM = { floor: 450, light: 495, shout: 535, exam: 566, momma: 600, gold: 650 };
const ENTRY = { 1: [RX, 441.5], 2: [RX, 479.5], 3: [RX, 529], 4: [RX, 560], 5: [RX, 591], 6: [RX, 641] };
const NAMES = ['', 'TRIAL 1 OF 4 · Momma\'s Floor', 'TRIAL 2 OF 4 · Red Light, King Light', 'TRIAL 3 OF 4 · The Shouting Baums', 'TRIAL 4 OF 4 · The Porch Exam', 'MOMMA BAUM', 'THE BAUM FAMILY TREASURE'];

export function createBaum({ scene, player, ui, audio, bubble, addSolid, save, sit, travel, cast }) {
  const st = () => (G.s.baum ||= { found: false, family: false, taken: [], at: 0 });
  const mats = {}, mat = (c, o) => (mats[c + JSON.stringify(o || '')] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o }));
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
  const out = new THREE.Group(), rooms = new THREE.Group(); scene.add(out, rooms);
  const add = (geo, m, x, y, z, to = out) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };
  const solid = (x, z, w, d, y1, y0 = 0) => addSolid({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1 });
  const block = (x, y, z, w, h, d, m, to, hard) => { if (hard) solid(x, z, w, d, y + h / 2); return add(new THREE.BoxGeometry(w, h, d), m, x, y, z, to); };
  const use = (x, y, z, label_, act, r = 2.4, off) => { const it = { pos: V(x, y, z), r, label: typeof label_ === 'function' ? label_ : () => label_, act }; if (off) Object.defineProperty(it, 'off', { get: off }); G.interact.push(it); return it; };
  const plaque = (text, x, y, z, w, ry, to) => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#2a123c'; g.fillRect(0, 0, 768, 128); g.strokeStyle = '#ffd76a'; g.lineWidth = 8; g.strokeRect(6, 6, 756, 116);
    let size = 56; do g.font = `bold ${size}px system-ui`; while (g.measureText(text).width > 720 && (size -= 2) > 18);
    g.fillStyle = '#ffd76a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 384, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = add(new THREE.PlaneGeometry(w, w / 6), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), x, y, z, to); m.rotation.y = ry; return m;
  };

  /* ---------- the fortress ---------- */
  const F = FORT, H = 15, stone = mat('#6d6874', { flatShading: true }), dark = mat('#34303c'), purple = mat('#6b3fa0'), gold = mat('#ffcf4a', { metalness: .8, roughness: .3, emissive: '#3a2a00' });
  for (const [x, z, w, d] of [[F.x, F.z - F.half, F.half * 2, 2], [F.x, F.z + F.half, F.half * 2, 2], [F.x - F.half, F.z, 2, F.half * 2], [F.x + F.half, F.z, 2, F.half * 2]]) {
    add(new THREE.BoxGeometry(w, H, d), stone, x, H / 2, z); solid(x, z, w + .2, d + .2, 80);
    const along = w > d, n = Math.floor((along ? w : d) / 3);
    for (let i = 0; i <= n; i++) { const k = -(along ? w : d) / 2 + i * 3; add(new THREE.BoxGeometry(1.4, 1.4, 1.4), stone, x + (along ? k : 0), H + .7, z + (along ? 0 : k)); }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = F.x + sx * F.half, z = F.z + sz * F.half;
    add(new THREE.CylinderGeometry(3.4, 3.8, H + 6, 12), stone, x, (H + 6) / 2, z); solid(x, z, 6.4, 6.4, 80);
    add(new THREE.ConeGeometry(4.2, 6, 12), purple, x, H + 9, z); add(new THREE.SphereGeometry(.6, 10, 8), gold, x, H + 12.4, z);
  }
  /* the house peeks over the top */
  block(F.x, 9, F.z + 2, 20, 18, 16, mat('#b8727f'), out);
  add(new THREE.ConeGeometry(15.5, 9, 4), mat('#5a2438', { flatShading: true }), F.x, 22.5, F.z + 2).rotation.y = Math.PI / 4;
  block(F.x + 6, 25, F.z + 2, 2, 6, 2, dark, out);
  const smoke = Array.from({ length: 6 }, () => add(new THREE.SphereGeometry(.9, 8, 6), new THREE.MeshBasicMaterial({ color: '#d9d4e4', transparent: true, opacity: .45, depthWrite: false }), F.x + 6, 28, F.z + 2));
  /* a great big door that does not open for strangers */
  const front = F.z - F.half - 1.05;
  block(F.x, 3.2, front, 6, 6.4, .3, mat('#4a2c18'), out); for (const s of [-1.5, 1.5]) add(new THREE.TorusGeometry(.45, .08, 8, 20), gold, F.x + s, 2.8, front - .22);
  plaque('THE BAUMS · NO SHOES · NO STRANGERS', F.x, 8.2, front - .1, 11, Math.PI, out);
  for (const s of [-9, 9]) { block(F.x + s, 9, front - .1, 3, 8, .1, purple, out); for (const k of [-.8, 0, .8]) add(new THREE.ConeGeometry(.35, 1, 6), gold, F.x + s + k, 11, front - .3); add(new THREE.BoxGeometry(2.4, .4, .1), gold, F.x + s, 10.4, front - .2); }

  /* ---------- the porch ---------- */
  const PZ = front - 3.6, wood = mat('#8a5a3a'), pale = mat('#d8c3a0');
  block(F.x, .06, PZ, 24, .12, 7, wood, out);
  for (const x of [-11.6, -6, 6, 11.6]) block(F.x + x, 1.7, PZ - 3.2, .22, 3.4, .22, pale, out, true);
  block(F.x, 3.55, PZ, 24.6, .2, 7.6, mat('#5a2438'), out);
  plaque('YOU COULD CHILL ON MY PORCH THO', F.x, 3.05, PZ - 3.9, 8, Math.PI, out);
  const chairs = [-4, 4].map((dx) => {
    const g = new THREE.Group(); g.position.set(F.x + dx, .12, PZ); out.add(g);
    const part = (x, y, z, w, h, d) => add(new THREE.BoxGeometry(w, h, d), pale, x, y, z, g);
    part(0, .45, 0, .7, .08, .7); part(0, .95, .33, .7, .95, .08); for (const s of [-.3, .3]) { part(s, .22, -.28, .07, .45, .07); part(s, .22, .28, .07, .45, .07); part(s, .68, 0, .08, .06, .68); add(new THREE.TorusGeometry(.62, .035, 6, 16, 1.7), pale, s, .62, 0, g).rotation.set(0, Math.PI / 2, -Math.PI / 2 - .85); }
    use(F.x + dx, .8, PZ - .2, 'Chill in the rocking chair', () => { sit(V(F.x + dx, .12, PZ), 0, 1.15); player.seat.porch = g; }, 2.2);
    return g;
  });
  block(F.x - 6.5, .45, PZ + 1, .8, .7, .8, wood, out); add(new THREE.CylinderGeometry(.16, .13, .4, 10), glow('#ffe75a'), F.x - 6.5, 1, PZ + 1);
  /* the hatch, which only shows itself to somebody who has properly chilled */
  const hatch = new THREE.Group(); hatch.position.set(F.x, .13, PZ + .6); out.add(hatch);
  add(new THREE.BoxGeometry(1.8, .05, 1.8), glow('#08040c'), 0, 0, 0, hatch); for (const [x, z, w, d] of [[0, -.95, 2, .12], [0, .95, 2, .12], [-.95, 0, .12, 2], [.95, 0, .12, 2]]) add(new THREE.BoxGeometry(w, .1, d), gold, x, .03, z, hatch);
  add(new THREE.BoxGeometry(1.8, .08, 1.8), wood, 0, .8, 1.05, hatch).rotation.x = 1.9;

  use(F.x, .5, PZ + .6, 'Climb down into the Baum House', () => go(1), 2.6, () => !st().found);

  /* ---------- state of a run ---------- */
  let stage = 0, chill = 0, hearts = 3, going = false, t1 = 0;
  const hud = document.createElement('div'); hud.id = 'baumhud';
  hud.style.cssText = 'position:fixed;left:50%;top:74px;transform:translateX(-50%);z-index:30;padding:8px 14px;border-radius:12px;background:rgba(30,10,45,.82);color:#ffd76a;font:700 15px system-ui;text-align:center;pointer-events:none;display:none;white-space:nowrap';
  document.body.appendChild(hud);
  const say = (html) => { if (hud.innerHTML !== html) hud.innerHTML = html; hud.style.display = html ? 'block' : 'none'; };
  function go(n, text) {
    going = true; const [x, z] = ENTRY[n];
    const ok = travel(x, z, Math.PI, text || NAMES[n]);
    if (ok === false) { going = false; return; }
    stage = n; setTimeout(() => { going = false; arrive(n); }, 750);
  }
  function outside(text) {
    stage = 0; going = true; reset();
    if (travel(F.x, PZ - 5.5, Math.PI, text) === false) going = false; else setTimeout(() => (going = false), 750);
  }
  function fail(why) {
    if (going || stage < 1 || stage > 5) return;
    audio.play('no'); ui.toast(why);
    outside(`FAILED\n\n${why}\nAll the way back to the porch. Start over.`);
  }
  function pass() { audio.play('yes'); go(stage + 1, stage < 4 ? `Passed.\n\n${NAMES[stage + 1]}` : 'Four for four.\n\nSomebody wants to meet you.'); }
  function arrive(n) {
    if (n === 1) showPath();
    if (n === 2) { light.green = true; light.left = 3; light.caught = 0; ui.toast('Walk while the big head looks away. Freeze when it looks at you.'); }
    if (n === 3) { simon.order = null; simon.at = 0; ui.toast('Press E at the drum to hear them. Then press E on each Baum in the same order.'); }
    if (n === 4) ui.toast('Talk to Professor Baum at the desk.');
    if (n === 5) meet();
    if (n === 6) ui.toast('You made it in. Take what you want, King.');
  }

  /* ---------- the rooms ---------- */
  function room(x0, x1, z0, z1, floorC, wallC, roof = true) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    add(new THREE.BoxGeometry(w, .2, d), mat(floorC), cx, -.1, cz, rooms);
    for (const [x, z, ww, dd] of [[cx, z0 - .3, w + 1.2, .6], [cx, z1 + .3, w + 1.2, .6], [x0 - .3, cz, .6, d], [x1 + .3, cz, .6, d]]) { add(new THREE.BoxGeometry(ww, 7, dd), mat(wallC), x, 3.5, z, rooms); solid(x, z, ww, dd, 40); }
    if (roof) add(new THREE.BoxGeometry(w + 1.2, .3, d + 1.2), mat('#1a1024'), cx, 7.15, cz, rooms);
    G.lights.push({ pos: V(cx, 5.5, cz - d / 4), color: '#ffe6c8', intensity: 14, range: 22 }, { pos: V(cx, 5.5, cz + d / 4), color: '#d9c0ff', intensity: 14, range: 22 });
    G.places.push({ name: 'Inside the Baum House', x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 });
  }

  /* 1: the floor */
  room(RX - 5, RX + 5, 439, 462, '#241630', '#5a2a5e');
  const COLS = 5, ROWS = 7, X0 = RX - 5, Z0 = 443;
  const tileMat = Array.from({ length: COLS * ROWS }, () => glow('#6b5a8a'));
  tileMat.forEach((m, i) => add(new THREE.BoxGeometry(1.86, .04, 1.86), m, X0 + 1 + (i % COLS) * 2, .03, Z0 + 1 + Math.floor(i / COLS) * 2, rooms));
  plaque('REMEMBER THE GOLD TILES', RX, 4.6, 461.9, 7, Math.PI, rooms);
  let path = new Set();
  function showPath() {
    path = new Set(); let c = Math.floor(Math.random() * COLS);
    for (let r = 0; r < ROWS; r++) { path.add(r * COLS + c); const n = Math.max(0, Math.min(COLS - 1, c + pick([-1, 0, 1]))); path.add(r * COLS + n); c = n; }
    t1 = 6;
  }
  use(RX + 3.8, 1.1, 440.5, 'Peek at the path again (6s)', () => { t1 = 6; }, 2.2, () => stage !== 1);
  add(new THREE.CylinderGeometry(.35, .45, 1, 12), gold, RX + 3.8, .5, 440.5, rooms);

  /* 2: red light */
  room(RX - 4, RX + 4, 477, 514, '#2c4a34', '#3a2a5e');
  for (const z of [482, 508.5]) block(RX, .03, z, 8, .04, .25, glow('#ffffff'), rooms);
  const head = new THREE.Group(); head.position.set(RX, 3.4, 512); rooms.add(head);
  { add(new THREE.SphereGeometry(1.7, 20, 16), mat('#eab894'), 0, 0, 0, head); add(new THREE.SphereGeometry(1.76, 20, 10, 0, 6.3, 0, 1.15), mat('#5a3418'), 0, .15, 0, head);
    for (const s of [-.55, .55]) add(new THREE.SphereGeometry(.22, 10, 8), glow('#ff2a2a'), s, .25, 1.55, head);
    add(new THREE.SphereGeometry(.4, 12, 10), mat('#2a0d0d'), 0, -.6, 1.45, head).scale.set(1.3, 1, .6); add(new THREE.BoxGeometry(.12, .45, .1), mat('#b3101a'), -.2, -.3, 1.68, head); }
  const light = { green: true, left: 3, caught: 0 }, lamp = add(new THREE.SphereGeometry(.45, 12, 10), glow('#3aff6a'), RX, 6.2, 511, rooms);

  /* 3: the shouting Baums */
  room(RX - 8, RX + 8, 526, 546, '#3a2a1a', '#5e2a3a');
  const SHOUTS = [['SOUP', '#ff4f6d', -5, 539], ['STAIRS', '#41e0ff', -2, 541], ['SHOES', '#ffd23f', 2, 541], ['CHEESE', '#8aff5a', 5, 539]];
  const simon = { order: null, at: 0, showing: -1, t: 0 };
  const statues = SHOUTS.map(([word, color, dx, z], i) => {
    const q = person({ shirt: color, pants: '#3b3b46', shoes: '#c9342b', hair: '#5a3418' });
    q.g.scale.setScalar(.8); q.g.position.set(RX + dx, .5, z); q.g.rotation.y = Math.PI; rooms.add(q.g); add(new THREE.CylinderGeometry(.6, .7, .5, 12), stone, RX + dx, .25, z, rooms);
    const halo = add(new THREE.TorusGeometry(.5, .07, 8, 24), glow(color), RX + dx, 2.45, z, rooms); halo.rotation.x = Math.PI / 2; halo.visible = false;
    { const tag = textPlane(word, { w: 1.8, h: .54, bg: '#14101c', color }); tag.position.set(RX + dx, 2.95, z); tag.rotation.y = Math.PI; rooms.add(tag); }
    use(RX + dx, 1.3, z - .5, `Point at the ${word} Baum`, () => {
      if (!simon.order || simon.showing >= 0) return ui.toast('Hear them first: press E at the drum.');
      bubble({ g: q.g }, `${word}, KING!`); halo.visible = true; setTimeout(() => (halo.visible = false), 400); audio.play('thud');
      if (simon.order[simon.at] !== i) return fail('Wrong Baum. He is very hurt.');
      if (++simon.at >= simon.order.length) { simon.order = null; pass(); }
    }, 2.6, () => stage !== 3);
    return { q, halo, word };
  });
  add(new THREE.CylinderGeometry(.5, .45, .8, 16), mat('#b3122e'), RX, .4, 531.5, rooms); add(new THREE.CylinderGeometry(.52, .52, .05, 16), pale, RX, .83, 531.5, rooms);
  use(RX, 1, 531.5, 'Hear the Baums', () => {
    if (simon.showing >= 0) return; simon.order = []; for (let i = 0; i < 5; i++) { let k; do k = Math.floor(Math.random() * 4); while (k === simon.order[i - 1]); simon.order.push(k); }
    simon.at = 0; simon.showing = 0; simon.t = .6; audio.play('thud');
  }, 2.4, () => stage !== 3);

  /* 4: the exam */
  room(RX - 6, RX + 6, 557, 574, '#1f2c46', '#2a4a5e');
  plaque('SHOES OFF IN THIS HOUSE', RX - 2.9, 4.2, 573.9, 5.4, Math.PI, rooms); plaque('MOMMA CAN SMELL IT. COME SOBER.', RX + 2.9, 4.2, 573.9, 5.4, Math.PI, rooms);
  block(RX, .5, 568, 2.6, 1, 1, wood, rooms, true);
  const prof = person({ shirt: '#1c1c22', pants: '#3b3b46', shoes: '#c9342b', hair: '#5a3418', name: 'Professor Baum', color: '#ffb347', y: 2.7 });
  prof.g.scale.setScalar(.75); prof.g.position.set(RX, 0, 569.4); prof.g.rotation.y = Math.PI; rooms.add(prof.g);
  const EXAM = [
    ['Can you come in my house?', 'No. But I could chill on the porch.', 'Of course, make yourself at home.', 'Only on Tuesdays.'],
    ['What does little Baum put at the end of everything?', 'King', 'Bro', 'Amen'],
    ['What do you do before you step on Momma\'s rug?', 'Take your shoes off', 'Wipe them on Ari', 'A cartwheel'],
  ];
  function exam(i = 0) {
    if (stage !== 4) return;
    if (i >= EXAM.length) return pass();
    const [q, right, ...wrong] = EXAM[i];
    ui.choice(`Question ${i + 1} of ${EXAM.length}`, q, [right, ...wrong].sort(() => Math.random() - .5).map((a) => [a, () => { if (a === right) { ui.close(); exam(i + 1); } else { ui.close(); fail('Wrong answer. Professor Baum is disgusted.'); } }]));
  }
  use(RX, 1.4, 567, 'Take the Porch Exam', () => exam(0), 2.6, () => stage !== 4);

  /* 5: Momma */
  room(RX - 12, RX + 12, 588, 613, '#3a1a2a', '#6e2a58');
  plaque('WIPE YOUR FEET', RX, 5, 612.9, 8, Math.PI, rooms);
  const momma = person({ skin: '#eab894', shirt: '#d6559a', pants: '#7a2f6a', shoes: '#ffb3d9', hair: '#5a3418', name: 'Momma Baum', color: '#ff8fc7', y: 2.5 });
  { put(momma.body, box(.5, .5, .06), std('#f4f1ea'), 0, 1.1, .17);
    for (let i = 0; i < 5; i++) put(momma.body, tube(.045, .18), std('#ff6ab0'), -.14 + i * .07, 1.93, 0).rotation.x = Math.PI / 2;
    put(momma.arms[1], box(.14, .06, .34), std('#7a4a2a'), 0, -.62, .14); }
  momma.g.scale.setScalar(1.7); rooms.add(momma.g);
  const boss = { g: momma.g, name: 'Momma Baum', hp: 16, down: 1, cool: 0, hurt: 0 };
  boss.hit = (power = 1) => {
    if (stage !== 5 || !fighting || boss.hurt > 0) return;
    boss.hurt = .3; boss.hp -= Math.max(1, Math.min(2, power)); audio.play('punch');
    if (boss.hp > 0) return bubble(momma, pick(['Is that how you were raised?', 'You hit like a Baum.', 'OH, you want to play.', 'In MY house?']));
    fighting = false; boss.down = 1; clear(); st().family = true; save(); audio.play('yes');
    bubble(momma, 'FINE. You are family now. Shoes off.');
    setTimeout(() => { if (stage === 5) go(6, 'MOMMA BAUM APPROVES\n\nWelcome to the house.'); }, 2200);
  };
  (G.foes ||= []).push(boss);
  let fighting = false, judging = 0, aimAt = null;
  const slippers = [];
  function clear() { for (const s of slippers) rooms.remove(s.m); slippers.length = 0; }
  function meet() {
    momma.g.position.set(RX, 0, 608); momma.g.rotation.y = Math.PI; boss.hp = 12; boss.down = 1; aimAt = null; hearts = 3; fighting = false; clear(); judging = 3;
    bubble(momma, 'Come here. Let Momma smell you.');
  }
  function throwSlipper() {
    const from = V(momma.g.position.x, 2.4, momma.g.position.z), to = aimAt.clone();
    const m = add(new THREE.BoxGeometry(.3, .12, .65), mat('#ff6ab0', { emissive: '#5a1438' }), from.x, from.y, from.z, rooms);
    slippers.push({ m, v: to.sub(from).normalize().multiplyScalar(boss.hp < 6 ? 15 : 12), t: 3 }); audio.play('swing');
  }

  /* the cross out front, for anybody who meets Momma in a state: ropes only, and it is over in thirty seconds */
  const cross = new THREE.Group(), CX = F.x, CZ = PZ - 11; cross.position.set(CX, 0, CZ); out.add(cross); cross.visible = false;
  { const w = mat('#6a4426'), rope = mat('#c9a86a');
    add(new THREE.BoxGeometry(.36, 6, .36), w, 0, 3, -.45, cross); add(new THREE.BoxGeometry(3.6, .34, .34), w, 0, 4.75, -.45, cross);
    for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.07, .08, 1.25, 8), mat('#e8b894'), s * .8, 4.72, -.2, cross).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(.12, 10, 8), mat('#e8b894'), s * 1.47, 4.72, -.2, cross); add(new THREE.TorusGeometry(.13, .035, 6, 14), rope, s * 1.25, 4.72, -.2, cross).rotation.y = Math.PI / 2; add(new THREE.TorusGeometry(.13, .035, 6, 14), rope, s * .4, 4.72, -.2, cross).rotation.y = Math.PI / 2; } }
  let punish = 0;
  function crucify() {
    stage = 0; fighting = false; boss.down = 1; clear(); reset(); audio.play('crash');
    going = true; if (travel(CX, CZ, Math.PI, 'YOU ARE NOT SOBER\n\nMomma Baum has seen enough.\nOut front. On the cross. Thirty seconds.') === false) going = false;
    setTimeout(() => { going = false; punish = 30; cross.visible = true; player.pitch = -.28; player.yaw = Math.PI; }, 750);
  }
  function reset() { t1 = 0; simon.order = null; simon.showing = -1; hearts = 3; clear(); boss.down = 1; fighting = false; judging = 0; }

  /* 6: the treasure */
  room(RX - 12, RX + 12, 638, 663, '#140a20', '#3a1466', false);
  const swirl = document.createElement('canvas'); swirl.width = swirl.height = 256;
  { const g = swirl.getContext('2d'); for (let r = 190; r > 0; r -= 9) { g.fillStyle = `hsl(${r * 5},95%,${45 + (r % 18) * 1.6}%)`; g.beginPath(); for (let a = 0; a <= 6.4; a += .2) { const k = r + Math.sin(a * 6 + r * .09) * 12; g.lineTo(128 + Math.cos(a) * k, 128 + Math.sin(a) * k); } g.fill(); } }
  const swirlTex = new THREE.CanvasTexture(swirl); swirlTex.colorSpace = THREE.SRGBColorSpace; swirlTex.wrapS = swirlTex.wrapT = THREE.RepeatWrapping; swirlTex.center.set(.5, .5);
  const swirlMat = new THREE.MeshBasicMaterial({ map: swirlTex, toneMapped: false });
  for (const [x, z, ry] of [[RX, 662.9, Math.PI], [RX, 638.1, 0], [RX - 11.9, 650.5, Math.PI / 2], [RX + 11.9, 650.5, -Math.PI / 2]]) add(new THREE.PlaneGeometry(ry % Math.PI ? 24.8 : 23.8, 7), swirlMat, x, 3.5, z, rooms).rotation.y = ry;
  const disco = Array.from({ length: 144 }, (_, i) => { const m = glow('#6a2aa0'); add(new THREE.BoxGeometry(1.9, .03, 2), m, RX - 11 + (i % 12) * 2, .02, 639.5 + Math.floor(i / 12) * 2.05, rooms); return m; });
  const coinGeo = new THREE.CylinderGeometry(.32, .32, .07, 18).rotateX(Math.PI / 2);
  const coins = Array.from({ length: 40 }, (_, i) => { const m = add(coinGeo, gold, RX - 9.5 + (i % 8) * 2.7, 1.1, 643 + Math.floor(i / 8) * 4, rooms); m.home = [m.position.x, m.position.z]; return m; });
  const rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(.34, .17), glow('#6dff8a', { side: THREE.DoubleSide }), 180); rooms.add(rain); rain.frustumCulled = false;
  const drop = new THREE.Object3D(), drops = Array.from({ length: 180 }, () => [RX + rr(-11, 11), rr(0, 7), rr(639, 662), rr(.5, 1.4), rr(0, 6)]);
  const pile = (x, z, n) => { for (let i = 0; i < n; i++) { const m = add(new THREE.BoxGeometry(.62, .22, .3), gold, x + rr(-1.1, 1.1) * (1 - i / n), .14 + (i / n) * 1.5, z + rr(-1.1, 1.1) * (1 - i / n), rooms); m.rotation.y = rr(0, 3); } };
  const loot = (id, cash, what, mesh) => {
    const s = st(); if (s.taken.includes(id)) return false;
    if (!s.taken.length) s.at = Date.now();
    s.taken.push(id); G.s.cash += cash; audio.play('cash'); if (what) ui.toast(`${what}: +$${cash.toLocaleString()}`); save(); if (mesh) mesh.visible = false; return true;
  };
  const chests = [[-9, 645], [9, 645], [-9, 653], [9, 653], [-7, 660], [7, 660]].map(([dx, z], i) => {
    const g = new THREE.Group(); g.position.set(RX + dx, 0, z); rooms.add(g);
    add(new THREE.BoxGeometry(1.5, .8, .9), mat('#7a3a1a'), 0, .4, 0, g); for (const s of [-.55, .55]) add(new THREE.BoxGeometry(.12, .84, .94), gold, s, .4, 0, g);
    const lid = add(new THREE.CylinderGeometry(.45, .45, 1.5, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), mat('#8a4a22'), 0, .8, 0, g);
    const inside = add(new THREE.SphereGeometry(.4, 12, 8, 0, 6.3, 0, 1.6), glow('#ffd23f'), 0, .8, 0, g); inside.scale.set(1.6, .6, .9);
    pile(RX + dx * .8, z + 1.2, 14);
    use(RX + dx, 1, z, 'Open the treasure chest', () => { if (loot(`c${i}`, 2000, 'Chest')) audio.play('yes'); }, 2.6, () => stage !== 6 || st().taken.includes(`c${i}`));
    return { lid, inside, id: `c${i}` };
  });
  pile(RX, 657, 90);
  const crown = new THREE.Group(); crown.position.set(RX, 3, 657); rooms.add(crown);
  add(new THREE.CylinderGeometry(.9, .8, .5, 16, 1, true), mat('#ffcf4a', { metalness: .8, roughness: .25, side: THREE.DoubleSide, emissive: '#5a3a00' }), 0, 0, 0, crown);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(new THREE.ConeGeometry(.18, .7, 8), gold, Math.cos(a) * .85, .55, Math.sin(a) * .85, crown); add(new THREE.SphereGeometry(.11, 8, 6), glow(['#ff4fa3', '#41e0ff', '#8aff5a'][i % 3]), Math.cos(a) * .85, .95, Math.sin(a) * .85, crown); }
  use(RX, 1.6, 655.2, 'Take the King\'s share', () => loot('crown', 10000, 'THE KING\'S SHARE'), 3, () => stage !== 6 || st().taken.includes('crown'));
  plaque('BAUM FAMILY TREASURE', RX, 5.6, 662.8, 10, Math.PI, rooms);
  use(RX, 1.2, 639.4, 'Leave the house', () => outside('You step back out onto the porch, richer.'), 2.4, () => stage !== 6);
  block(RX, 1.6, 638.2, 2.2, 3.2, .1, mat('#4a2c18'), rooms);
  /* once you are family the front door knows you */
  use(F.x, 1.5, front - .6, 'Go inside (you are family)', () => go(6, 'The door swings open for family.'), 3, () => !st().family);

  /* ---------- the Baums walking the walls ---------- */
  const walkers = [{ q: cast.baum, s: 0, pace: 1.7, r: 2.3 }, { q: cast.sam, s: LAP * .45, pace: 1.35, r: 2.6 }];
  for (const w of walkers) { const [x, z] = ringAt(w.s); w.q.g.position.set(x, 0, z); }
  const dist = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z);
  function patrol(dt, t) {
    walkers.forEach((w, i) => {
      const g = w.q.g;
      if (punish > 0) { g.position.set(CX + (i ? 2.2 : -2.2), 0, CZ + 3); g.rotation.y = Math.PI; return; }
      const near = dist(g.position.x, g.position.z) < w.r && player.pos.y < 3;
      if (!near) w.s += w.pace * dt;
      const [x, z, yaw] = ringAt(w.s); g.position.set(x, 0, z);
      g.rotation.y = near ? Math.atan2(player.pos.x - x, player.pos.z - z) : yaw;
      if (g.visible) swing(w.q, t, !near, .6, 7);
    });
  }

  /* nothing gets in: not walking, not flying, not driving, not a portal */
  const M = F.half + 1.6;
  const inWalls = (p) => p.x > F.x - M && p.x < F.x + M && p.z > F.z - M && p.z < F.z + M;
  let told = 0;
  function keepOut(p) {
    if (!inWalls(p)) return false;
    const left = p.x - (F.x - M), right = F.x + M - p.x, fr = p.z - (F.z - M), back = F.z + M - p.z, least = Math.min(left, right, fr, back);
    if (least === left) p.x = F.x - M; else if (least === right) p.x = F.x + M; else if (least === fr) p.z = F.z - M; else p.z = F.z + M;
    if (told <= 0) { told = 4; audio.play('thud'); ui.toast('The fortress says NO. Nothing gets over these walls.'); }
    return true;
  }
  G.keepOut = keepOut;
  const inRooms = () => player.pos.x > -1040 && player.pos.x < -990 && player.pos.z > 425 && player.pos.z < 680;

  function guard(dt) {
    told -= dt;
    if (punish > 0) {
      punish -= dt; player.pos.set(CX, 3.5, CZ); player.vel.set(0, 0, 0); player.grounded = true; player.seat = null; player.slide = null; G.driving = null; G.lockT = .3;
      if (punish <= 0) { punish = 0; cross.visible = false; player.pos.set(CX, 0, CZ + 1.5); say(''); ui.toast('They let you down. Come back with a clear head.'); audio.play('thud'); }
      return;
    }
    keepOut(player.pos);
    if (G.driving?.g && keepOut(G.driving.g.position)) G.driving.speed = 0;
    if (inRooms() && stage === 0 && !going) { player.pos.set(F.x, 0, PZ - 5.5); ui.toast('Nobody gets in that way.'); }
    else if (!inRooms() && stage > 0 && !going) { stage = 0; reset(); ui.toast('You left the house. The trials reset.'); }
  }

  let last = V(), bob = 0, mommaSaid = 0;
  function update(dt, t) {
    const near = dist(F.x, F.z) < 260, indoors = inRooms();
    out.visible = near; rooms.visible = indoors;
    if (near && dt > 0) { smoke.forEach((s, i) => { const k = (t * .25 + i / 6) % 1; s.position.set(F.x + 6 + k * 3, 28 + k * 9, F.z + 2); s.scale.setScalar(.4 + k * 1.3); s.material.opacity = .45 * (1 - k); }); }
    if (dt > 0) patrol(dt, t);
    hatch.visible = st().found;
    /* chilling */
    const seat = player.seat?.porch;
    if (seat) {
      seat.rotation.x = Math.sin(t * 2.4) * .08;
      if (!st().found) {
        const was = chill; chill += dt;
        if (was < 6 && chill >= 6) ui.toast('Little Baum, somewhere: "SIT STILL A WHILE, KING."');
        if (chill >= 18) { st().found = true; save(); audio.play('door'); ui.toast('Something clunks under the porch. A hatch slid open beside you. (E to get up)'); }
      }
    } else { chill = 0; for (const c of chairs) c.rotation.x = 0; }

    G.house = null;
    if (punish > 0) { say(`CRUCIFIED FOR NOT BEING SOBER · ${Math.ceil(punish)}s`); if ((mommaSaid -= dt) <= 0) { mommaSaid = rr(2, 3.5); bubble({ g: pick(walkers).q.g }, pick(['SHAME, KING!', 'Should have come sober.', 'Hang in there. Literally.', 'Momma said NO.'])); } return; }
    if (stage === 0) { say(chill > 0 && !st().found ? 'Chilling…' : ''); last.copy(player.pos); return; }
    if (going) { say(NAMES[stage]); last.copy(player.pos); return; }
    const speed = dt > 0 ? Math.hypot(player.pos.x - last.x, player.pos.z - last.z) / dt : 0; last.copy(player.pos);
    const p = player.pos;
    if (stage === 1) {
      if (t1 > 0) t1 -= dt;
      const r = Math.floor((p.z - Z0) / 2), c = Math.floor((p.x - X0) / 2), on = r >= 0 && r < ROWS && c >= 0 && c < COLS;
      tileMat.forEach((m, i) => m.color.set(t1 > 0 && path.has(i) ? '#ffd23f' : on && i === r * COLS + c ? '#8aff5a' : '#6b5a8a'));
      say(`${NAMES[1]}<br>${t1 > 0 ? `Memorize it… ${Math.ceil(t1)}` : 'Walk only where it was gold'}`);
      if (on && !path.has(r * COLS + c)) return fail('You stepped on the wrong tile.');
      if (p.z > Z0 + ROWS * 2 + 1) pass();
    } else if (stage === 2) {
      if ((light.left -= dt) <= 0) { light.green = !light.green; light.left = light.green ? rr(1.6, 3.6) : rr(1.5, 2.6); light.caught = 0; audio.play(light.green ? 'swish' : 'horn'); }
      const want = light.green ? 0 : Math.PI; head.rotation.y += (want - head.rotation.y) * Math.min(1, dt * 9);
      lamp.material.color.set(light.green ? '#3aff6a' : '#ff2a2a');
      say(`${NAMES[2]}<br>${light.green ? '<span style="color:#6dff8a">GO</span>' : '<span style="color:#ff6a6a">FREEZE</span>'}`);
      if (!light.green && (light.caught += dt) > .55 && speed > .4 && p.z > 482) return fail('He saw you move.');
      if (p.z > 508.5) pass();
    } else if (stage === 3) {
      if (simon.showing >= 0 && (simon.t -= dt) <= 0) {
        statues.forEach((s) => (s.halo.visible = false));
        if (simon.showing >= simon.order.length) { simon.showing = -1; ui.toast('Your turn.'); }
        else if (simon.gap) { simon.gap = false; const s = statues[simon.order[simon.showing++]]; s.halo.visible = true; bubble({ g: s.q.g }, `${s.word}, KING!`); audio.play('click'); simon.t = .75; }
        else { simon.gap = true; simon.t = .3; }
      }
      say(`${NAMES[3]}<br>${simon.showing >= 0 ? 'Listen…' : simon.order ? `Point: ${simon.at} / ${simon.order.length}` : 'Hit the drum'}`);
    } else if (stage === 4) say(`${NAMES[4]}<br>Talk to Professor Baum`);
    else if (stage === 5) {
      momma.g.rotation.y = Math.atan2(p.x - momma.g.position.x, p.z - momma.g.position.z);
      if (judging > 0) {
        say('MOMMA BAUM IS SNIFFING YOU…');
        if ((judging -= dt) <= 0) {
          if (G.s.active.length) { bubble(momma, 'YOU ARE NOT SOBER!'); return crucify(); }
          fighting = true; boss.down = 0; boss.cool = 1.6; bubble(momma, 'Sober. Good. Now EARN IT.'); audio.play('roar');
        }
        return;
      }
      if (!fighting) return say('');
      boss.hurt -= dt;
      const dx = p.x - momma.g.position.x, dz = p.z - momma.g.position.z, d = Math.hypot(dx, dz) || 1, walkSpeed = boss.hp < 6 ? 2.3 : 1.5;
      if (d > 1.8) { momma.g.position.x += dx / d * walkSpeed * dt; momma.g.position.z += dz / d * walkSpeed * dt; }
      bob += dt; swing({ ...momma, phase: 0 }, bob, d > 1.8, .5, 6); momma.arms[1].rotation.x = boss.cool < .5 ? -2.6 : -.6;
      boss.cool -= dt;
      if (boss.cool < .55 && !aimAt) aimAt = V(p.x, p.y + 1.1, p.z);   // she picks her spot as the arm goes up: move!
      if (boss.cool <= 0) { boss.cool = boss.hp < 6 ? 1.2 : 1.8; throwSlipper(); aimAt = null; }
      for (let i = slippers.length - 1; i >= 0; i--) {
        const s = slippers[i]; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 14; s.t -= dt;
        const hit = Math.hypot(s.m.position.x - p.x, s.m.position.z - p.z) < .65 && Math.abs(s.m.position.y - (p.y + 1)) < 1.1;
        if (hit || s.t <= 0 || s.m.position.y < 0) { rooms.remove(s.m); slippers.splice(i, 1); if (hit) { hearts--; audio.play('punch'); G.fx.shake = .6; if (hearts <= 0) return fail('Momma\'s slipper got you three times.'); } }
      }
      say(`MOMMA BAUM ${'▮'.repeat(Math.max(0, Math.ceil(boss.hp)))}<br>You ${'❤️'.repeat(hearts)} · dodge the slippers, hit her`);
    } else if (stage === 6) {
      const s = st();
      if (s.taken.length && Date.now() - s.at > 20 * 60000) { s.taken = []; save(); }
      say('');
      swirlTex.rotation = t * .25; swirlTex.repeat.setScalar(1 + Math.sin(t * .7) * .25); swirlMat.color.setHSL((t * .08) % 1, .6, .75);
      disco.forEach((m, i) => m.color.setHSL(((i % 12) * .06 + Math.floor(i / 12) * .09 + t * .3) % 1, .9, .22 + .12 * Math.sin(t * 5 + i * 1.7)));
      coins.forEach((m, i) => {
        const id = `k${i}`; m.visible = !s.taken.includes(id); if (!m.visible) return;
        m.rotation.y = t * 3 + i; m.position.set(m.home[0] + Math.sin(t + i) * .3, 1.1 + Math.sin(t * 2.4 + i) * .25, m.home[1]);
        if (Math.hypot(p.x - m.position.x, p.z - m.position.z) < .75) loot(id, 100, '', m);
      });
      chests.forEach((c) => { const open = s.taken.includes(c.id); c.lid.visible = !open; c.inside.visible = !open; });
      crown.visible = !s.taken.includes('crown'); crown.rotation.y = t; crown.position.y = 3 + Math.sin(t * 2) * .25;
      drops.forEach((d, i) => { d[1] -= d[3] * dt; if (d[1] < 0) d[1] = 6.8; drop.position.set(d[0] + Math.sin(t * 2 + d[4]) * .3, d[1], d[2]); drop.rotation.set(Math.sin(t * 3 + d[4]), t + d[4], 0); drop.updateMatrix(); rain.setMatrixAt(i, drop.matrix); });
      rain.instanceMatrix.needsUpdate = true;
      G.house = { wob: .1, chr: .16, hue: .18 + .16 * Math.sin(t * .6), sat: .35, trail: .12 };
    }
  }
  const marks = () => [{ x: F.x, z: F.z, ch: '♛', color: '#ffd76a', label: 'Baum Fortress' }];
  return { update, guard, marks, keepOut, boss, statues, simon, light, st, crucify, go, exam, get stage() { return stage; }, get punish() { return punish; }, get path() { return path; }, get hearts() { return hearts; }, get chill() { return chill; } };
}
