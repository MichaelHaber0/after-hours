/* Fort Snack in the desert: soldiers, a field lab that cooks up pretend army drugs, side quests from
   Sergeant Major Brisket, and the Masks, a made-up gang of ski-masked troublemakers who raid the place. */
import * as THREE from 'three';
import { G, V, rr, pick } from './util.js';
import { height } from './world.js';
import { person, swing } from './folks.js';
import { std, put, box, ball, tube, label } from './pals.js';
import { ITEM } from './catalog.js';
import { give } from './sim.js';

export const FORT = { x0: 18, x1: 70, z0: -434, z1: -390 };
export const HIDEOUT = { x: -276, z: -412 };
const CX = (FORT.x0 + FORT.x1) / 2, GATE = [CX, FORT.z1];
const CRATES = [[96, 52], [-148, 40], [215, 10]], FRUIT = [[6, -392], [86, -412], [30, -448], [-4, -420]];
const RINGS = [[30, -398], [62, -398], [62, -426], [44, -418], [28, -426], [44, -396]];

export function createArmy({ scene, player, audio, ui, bubble, hits, addSolid, save, fight, peaceful, grabbable, busy }) {
  const mats = {}, mat = (c, o) => (mats[c + (o ? JSON.stringify(o) : '')] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o }));
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const root = new THREE.Group(), camp = new THREE.Group(); scene.add(root, camp);
  const add = (geo, m, x, y, z, to = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };
  const solid = (x, z, w, d, h) => addSolid({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: h });
  const block = (x, y, z, w, h, d, m, to, hard) => { if (hard) solid(x, z, w, d, y + h / 2); return add(new THREE.BoxGeometry(w, h, d), m, x, y, z, to); };
  const use = (x, y, z, label, act, r = 2.6) => { const it = { pos: V(x, y, z), r, label: typeof label === 'function' ? label : () => label, act }; G.interact.push(it); return it; };
  const sign = (text, x, y, z, color = '#c8ff6a', to = root, w = 4) => { const s = label(text, color, y, w); s.position.set(x, y, z); to.add(s); };

  /* ---------- the fort ---------- */
  const olive = mat('#566038'), canvas = mat('#6b6a45', { side: THREE.DoubleSide }), sand = mat('#b9a77a'), steel = mat('#4a4f55', { metalness: .7, roughness: .4 }), dark = mat('#22241c');
  function fence(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, flat = z0 === z1;
    for (let i = 0; i <= n; i++) block(x0 + (x1 - x0) * i / n, .9, z0 + (z1 - z0) * i / n, .12, 1.8, .12, steel);
    for (const y of [.6, 1.2, 1.75]) block(mx, y, mz, flat ? len : .05, .06, flat ? .05 : len, steel);
    solid(mx, mz, flat ? len : .25, flat ? .25 : len, 2.4);
  }
  fence(FORT.x0, FORT.z0, FORT.x1, FORT.z0); fence(FORT.x0, FORT.z0, FORT.x0, FORT.z1); fence(FORT.x1, FORT.z0, FORT.x1, FORT.z1);
  fence(FORT.x0, FORT.z1, CX - 4, FORT.z1); fence(CX + 4, FORT.z1, FORT.x1, FORT.z1);
  sign('FORT SNACK · AUTHORIZED SNACKERS ONLY', CX, 4.2, FORT.z1, '#ffd23f', root, 8);
  for (const s of [-1, 1]) block(CX + s * 4.2, 1.9, FORT.z1, .3, 3.8, .3, dark);
  for (const [x, z] of [[FORT.x0 + 1.6, FORT.z0 + 1.6], [FORT.x1 - 1.6, FORT.z0 + 1.6], [FORT.x0 + 1.6, FORT.z1 - 1.6], [FORT.x1 - 1.6, FORT.z1 - 1.6]]) {
    for (const sx of [-.9, .9]) for (const sz of [-.9, .9]) block(x + sx, 2.2, z + sz, .16, 4.4, .16, dark);
    block(x, 4.4, z, 2.4, .2, 2.4, olive); block(x, 6.3, z, 2.8, .16, 2.8, olive); solid(x, z, 2, 2, 4.4);
    for (const sx of [-1.1, 1.1]) block(x + sx, 5.4, z, .1, 1.8, .1, dark);
  }
  function tent(x, z, w, d, name, open) {
    const roof = add(new THREE.CylinderGeometry(w / 1.55, w / 1.55, d, 3, 1, true).rotateX(Math.PI / 2).scale(1, .75, 1), canvas, x, open ? 3.5 : 1.35, z);
    roof.rotation.z = Math.PI;
    if (open) for (const sx of [-w / 2 + .2, w / 2 - .2]) for (const sz of [-d / 2 + .2, d / 2 - .2]) block(x + sx, 1.45, z + sz, .12, 2.9, .12, dark);
    else { solid(x, z, w * .9, d, 2.4); block(x, .9, z + d / 2 - .1, 1.2, 1.8, .1, dark); }
    sign(name, x, open ? 5 : 3.6, z + d / 2 + .2);
  }
  tent(26, -424, 8, 9, 'BARRACKS A'); tent(26, -410, 8, 9, 'BARRACKS B'); tent(60, -424, 9, 9, 'FIELD LAB', true);

  /* the field lab: glowing flasks that bubble and two soldiers stirring */
  const flasks = [];
  for (const dz of [-2, 2]) {
    block(60, .9, -424 + dz, 4.6, .12, 1, mat('#c9ccd4', { metalness: .5 }), root, true); for (const s of [-2.1, 2.1]) block(60 + s, .45, -424 + dz, .1, .9, .8, steel);
    for (let i = 0; i < 6; i++) { const x = 58.2 + i * .72, c = ['#8aff5a', '#41e0ff', '#ff4fa3', '#ffd23f'][(i + (dz > 0 ? 1 : 0)) % 4];
      add(new THREE.ConeGeometry(.16, .34, 10, 1, true), mat('#dff4ff', { transparent: true, opacity: .45 }), x, 1.14, -424 + dz);
      add(new THREE.ConeGeometry(.12, .2, 10), glow(c), x, 1.07, -424 + dz);
      flasks.push(add(new THREE.SphereGeometry(.045, 6, 4), glow(c), x, 1.4, -424 + dz)); }
  }

  /* flag, parade ground, vehicles */
  block(CX, 4, -412, .12, 8, .12, steel, root, true);
  const flag = add(new THREE.PlaneGeometry(2.4, 1.4), mat('#4f7a3a', { side: THREE.DoubleSide }), CX + 1.3, 7.2, -412); add(new THREE.CircleGeometry(.34, 20), glow('#ffd23f'), CX + 1.3, 7.2, -411.98);
  { const g = new THREE.Group(); g.position.set(60, 0, -400); root.add(g);
    for (const s of [-1.5, 1.5]) { block(s, .55, 0, .8, 1, 5.2, dark, g); for (let i = -2; i <= 2; i++) add(new THREE.CylinderGeometry(.42, .42, .86, 14), steel, s, .5, i * 1.1, g).rotation.z = Math.PI / 2; }
    block(0, 1.3, 0, 2.6, .9, 4.6, olive, g); block(0, 2.1, -.2, 1.8, .8, 2, olive, g); add(new THREE.CylinderGeometry(.14, .14, 3.4, 10), olive, 0, 2.15, 2.4, g).rotation.x = Math.PI / 2;
    solid(60, -400, 3.8, 5.4, 2.4); }
  { const g = new THREE.Group(); g.position.set(44, 0, -426); root.add(g);
    add(new THREE.CylinderGeometry(3, 3, .06, 32), mat('#55585c'), 0, .03, 0, g); add(new THREE.RingGeometry(2.3, 2.55, 32), glow('#ffd23f'), 0, .08, 0, g).rotation.x = -Math.PI / 2;
    add(new THREE.SphereGeometry(1.1, 16, 12), olive, 0, 1.4, 0, g).scale.set(1, 1, 1.7); add(new THREE.CylinderGeometry(.16, .3, 3.4, 8), olive, 0, 1.6, -3, g).rotation.x = Math.PI / 2;
    for (const s of [-.9, .9]) block(s, .2, 0, .12, .12, 3, steel, g); add(new THREE.CylinderGeometry(.08, .08, .5, 8), steel, 0, 2.7, 0, g);
    var rotor = new THREE.Group(); rotor.position.set(0, 2.95, 0); g.add(rotor); block(0, 0, 0, 6.4, .05, .3, dark, rotor); block(0, 0, 0, .3, .05, 6.4, dark, rotor);
    solid(44, -426, 2.4, 4, 2.4); }
  for (const [x, z] of [[36, -392], [52, -392], [66, -408], [66, -412]]) for (let i = 0; i < 3; i++) block(x + (i - 1) * .85, .22, z, .8, .42, .5, sand, root, true);
  block(34, .9, -404, 4, .14, 1.4, olive, root, true); for (let i = 0; i < 6; i++) block(32.4 + i * .62, 1.12, -404, .34, .28, .34, mat(pick(['#a97f4f', '#566038', '#8a2f2f'])));
  sign('QUARTERMASTER', 34, 3, -404);

  /* ---------- soldiers ---------- */
  const soldiers = [];
  function soldier(x, z, ry, name, to = root, y = 0) {
    const q = person({ shirt: '#566038', pants: '#4a5230', shoes: '#2a241a', hair: null, name, color: '#c8ff6a' });
    put(q.body, new THREE.SphereGeometry(.18, 12, 8, 0, 6.3, 0, 1.5), std('#48522c'), 0, 1.8, 0); put(q.body, box(.44, .2, .28), std('#6b6a45'), 0, 1.3, 0);
    q.g.position.set(x, y, z); q.g.rotation.y = ry; to.add(q.g); q.name = name; q.home = [x, z, ry]; soldiers.push(q); return q;
  }
  const sarge = soldier(CX - 2.5, -409, 0, 'Sergeant Major Brisket');
  const quarter = soldier(34, -405.2, 0, 'Quartermaster Dill');
  const cooks = [soldier(59, -424, Math.PI / 2 * 0, 'Lab Sergeant Pop'), soldier(62.2, -424, Math.PI, 'Private Fizz')];
  cooks[0].g.position.set(59, 0, -424); cooks[1].g.position.set(61.4, 0, -424);
  const guards = [soldier(CX - 5, -391.5, 0, 'Guard'), soldier(CX + 5, -391.5, 0, 'Guard')];
  for (const [x, z] of [[FORT.x0 + 1.6, FORT.z0 + 1.6], [FORT.x1 - 1.6, FORT.z1 - 1.6]]) soldier(x, z, Math.PI / 4, 'Lookout', root, 4.5);
  const marchers = [0, 1, 2].map((i) => soldier(30 + i * 1.6, -416, Math.PI / 2, 'Private'));
  use(34, 1.3, -403.2, 'Trade with the Quartermaster', () => G.api.shop('army'), 2.8);
  use(60, 1.2, -420, 'Ask what they are cooking', () => bubble(cooks[0], pick(['Top secret. It is fizzy.', 'Today: fudge. Tactical fudge.', 'Do not sniff the green one.', 'Army recipe. Ninety percent sprinkles.'])), 2.6);

  /* ---------- side quests ---------- */
  const QUESTS = [
    { id: 'crates', name: 'Lost supply drop', need: 3, brief: 'Three supply crates missed the fort. One by the Ave U side of town, one at the lake, one out by the sea pier. Bring them home.', cash: 200, loot: ['sgtsnack'] },
    { id: 'masks', name: 'Clear the Mask hideout', need: 6, brief: 'The Masks are camped far west of here. Knock six of them flat. Bring a weapon.', cash: 300, loot: ['tankfudge', 'camocandy'] },
    { id: 'lab', name: 'Feed the field lab', need: 4, brief: 'The lab needs four glowing cactus fruit from the desert around the fort.', cash: 80, loot: ['nightowl', 'jetfizz', 'sgtsnack'] },
    { id: 'run', name: 'Obstacle course', need: 6, brief: 'Six rings inside the fort, in order, inside 40 seconds. Go!', cash: 150, loot: ['jetfizz'] },
  ];
  const st = () => (G.s.army ||= { q: null, n: 0, got: [], done: 0 });
  const current = () => QUESTS.find((q) => q.id === st().q);
  let timer = 0;
  function accept(q) { Object.assign(st(), { q: q.id, n: 0, got: [] }); timer = q.id === 'run' ? 40 : 0; save(); audio.play('pickup'); ui.toast(`Side quest: ${q.name}.`); }
  function talk() {
    const s = st(), q = current();
    if (q && s.n >= q.need) {
      G.s.cash += q.cash; for (const id of q.loot) give(id); s.q = null; s.done++; save(); audio.play('cash');
      return ui.choice('Sergeant Major Brisket', `"Outstanding. $${q.cash}, and from the lab: ${q.loot.map((i) => ITEM[i].name).join(', ')}."`, [['Next job', talk], ['Dismissed', null]]);
    }
    if (q) return ui.choice('Sergeant Major Brisket', `"${q.brief}"<br><br>${q.name}: ${s.n} / ${q.need}`, [['On it', null], ['Drop this job', () => { s.q = null; timer = 0; save(); }]]);
    ui.choice('Sergeant Major Brisket', '"You look like you can follow orders. Loosely. Pick one."', [...QUESTS.map((x) => [x.name, () => ui.choice(x.name, x.brief, [['Accept', () => accept(x)], ['Back', talk]])]), ['No thanks', null]]);
  }
  use(CX - 2.5, 1.4, -408.2, 'Report to Sergeant Major Brisket', talk, 2.8);

  const progress = (text) => { const s = st(), q = current(); s.n++; save(); audio.play('pickup'); ui.toast(s.n >= q.need ? `${q.name}: done. Report to the Sergeant.` : `${text} (${s.n}/${q.need})`); };
  function pickups(spots, id, make, label) {
    return spots.map(([x, z], i) => {
      const g = make(); g.position.set(x, Math.max(0, height(x, z)), z); scene.add(g);
      const on = () => st().q === id && !st().got.includes(i);
      const it = use(x, g.position.y + .6, z, label, () => { if (!on()) return; st().got.push(i); progress(label.replace('Take the ', 'Got a ')); }, 2.4);
      Object.defineProperty(it, 'off', { get: () => !on() });
      return { g, on, x, z };
    });
  }
  const crates = pickups(CRATES, 'crates', () => { const g = new THREE.Group(); add(new THREE.BoxGeometry(1, .8, 1), mat('#8a6a3a'), 0, .4, 0, g); add(new THREE.BoxGeometry(1.04, .14, 1.04), olive, 0, .55, 0, g); add(new THREE.CylinderGeometry(.08, .08, 6, 6), glow('#ff5ab0'), 0, 3.8, 0, g); return g; }, 'Take the supply crate');
  const fruit = pickups(FRUIT, 'lab', () => { const g = new THREE.Group(); add(new THREE.CylinderGeometry(.22, .26, 1.5, 8), mat('#3f7a3a'), 0, .75, 0, g); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.1, .1, .6, 6), mat('#3f7a3a'), s * .34, 1, 0, g); add(new THREE.SphereGeometry(.17, 10, 8), glow('#ff4fa3'), 0, 1.65, 0, g); return g; }, 'Take the cactus fruit');
  const rings = RINGS.map(([x, z]) => { const r = add(new THREE.TorusGeometry(1.1, .09, 8, 28), glow('#41e0ff'), x, 1.2, z, scene); r.visible = false; return r; });

  /* ---------- the Masks ---------- */
  const foes = (G.foes ||= []);
  const tracers = [];
  function tracer(from, to, color) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color, toneMapped: false })); scene.add(l); tracers.push({ l, t: .09 });
  }
  function mask(x, z, raider) {
    const q = person({ shirt: '#1c1c22', pants: '#24242c', shoes: '#0e0e12', skin: '#15151a', hair: null });
    put(q.body, box(.2, .06, .03), std('#e8b894'), 0, 1.76, .135); for (const s of [-.05, .05]) put(q.body, ball(.016), std('#111111'), s, 1.76, .156);
    put(q.body, box(.3, .09, .27), std('#c1121f'), 0, 1.58, 0); put(q.arms[1], box(.07, .1, .36), std('#55585c'), 0, -.56, .14);
    q.g.position.set(x, height(x, z), z); (raider ? scene : camp).add(q.g);
    const f = { g: q.g, q, name: 'Mask', raider, home: [x, z], hp: 3, down: 0, cool: rr(1, 3), aim: 0 };
    f.hit = (power = 1) => {
      if (f.down > 0 || f.gone) return;
      f.hp -= Math.max(1, power); f.aim = 6;
      if (f.hp > 0) return bubble(f, pick(['Ow!', 'My mask!', 'Hey! Rude!']));
      f.down = 80; bubble(f, pick(['Tell my mom...', 'I only joined for the mask.', 'Retreat...']));
      G.s.cash += raider ? 30 : 20; audio.play('cash');
      if (st().q === 'masks' && !raider && st().n < 6) progress('Mask down');
      save();
    };
    foes.push(f); return f;
  }
  const hx = HIDEOUT.x, hz = HIDEOUT.z;
  for (const [x, z] of [[-7, -5], [7, -4], [-6, 7]]) { add(new THREE.ConeGeometry(2.6, 2.6, 4), mat('#33202a'), hx + x, 1.3, hz + z, camp).rotation.y = .78; solid(hx + x, hz + z, 2.6, 2.6, 2.2); }
  for (const [x, z] of [[1, -8], [2.1, -8], [1.5, -8], [9, 4], [9, 5.1]]) block(hx + x, .45, hz + z, .9, .9, .9, mat('#5a4a32'), camp, true);
  block(hx, 2.5, hz, .14, 5, .14, dark, camp, true); add(new THREE.PlaneGeometry(2, 1.2), mat('#161616', { side: THREE.DoubleSide }), hx + 1.05, 4.4, hz, camp); add(new THREE.BoxGeometry(.3, .7, .04), glow('#f4f4f4'), hx + 1.1, 4.4, hz, camp);
  const fire = add(new THREE.ConeGeometry(.4, .9, 8), glow('#ff8a2a'), hx + 3, .45, hz + 2, camp);
  sign('THE MASKS · NO SERGEANTS', hx, 6, hz, '#ff5c5c', camp, 5);
  const gang = [[-4, -2], [3, -3], [5, 3], [-2, 5], [-10, 1], [11, -1], [0, 10], [2, -12]].map(([x, z]) => mask(hx + x, hz + z, false));

  let raid = [], raidIn = 180;
  function startRaid() {
    raid = [-6, -3, 0, 3, 6].map((d) => mask(CX + d, FORT.z1 + 22 + rr(-3, 3), true));
    for (const f of raid) { f.aim = 999; f.hp = 2; }
    audio.play('roar'); ui.toast('THE FORT IS UNDER ATTACK! The Masks are at the gate. $30 a head.');
  }
  function endRaid(won) {
    for (const f of raid) { scene.remove(f.g); foes.splice(foes.indexOf(f), 1); }
    raid = []; raidIn = rr(300, 460);
    if (won) { G.s.cash += 150; give('sgtsnack'); audio.play('cash'); ui.toast('Raid beaten off. $150 and a packet of gummies from the Sergeant.'); save(); }
  }

  const dist = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z);
  function seen(from, d) {
    for (let k = 1; k < d - .6; k += .8) { const x = from.x + (player.pos.x - from.x) * k / d, z = from.z + (player.pos.z - from.z) * k / d; if (hits(x, z, .05, 1.2, 1.5).length) return false; }
    return true;
  }
  let t0 = 0, fought = 0;
  function thug(f, dt, t) {
    const p = f.g.position;
    if (f.down > 0) {
      f.down -= dt; f.g.rotation.order = 'YXZ'; f.g.rotation.x = -Math.PI / 2 * Math.min(1, (80 - f.down) * 4); p.y = height(p.x, p.z) + .2;
      if (f.down <= 0 && !f.raider) { if (dist(p.x, p.z) < 25) { f.down = 5; return; } f.hp = 3; f.aim = 0; f.g.rotation.x = 0; p.set(f.home[0], height(...f.home), f.home[1]); }
      return;
    }
    const d = dist(p.x, p.z), hot = grabbable() && d < 26 && !peaceful(player.pos.x, player.pos.z) && (d < 14 || f.aim > 0);
    f.aim = Math.max(0, f.aim - dt); let moving = false;
    if (hot) {
      f.g.rotation.y = Math.atan2(player.pos.x - p.x, player.pos.z - p.z);
      f.q.arms[1].rotation.x = -1.5;
      if ((f.cool -= dt) <= 0) {
        f.cool = rr(1.6, 3);
        if (seen(p, d)) {
          const hit = Math.random() < .5 - d * .008;
          tracer(V(p.x, p.y + 1.35, p.z), V(player.pos.x + (hit ? 0 : rr(-1.4, 1.4)), player.pos.y + (hit ? 1.1 : rr(.5, 2)), player.pos.z + (hit ? 0 : rr(-1.4, 1.4))), '#ff9a6a');
          audio.play('gun'); if (hit) fight.struck(p, .12);
        }
      }
    } else {
      /* raiders march on the flag; the rest wander round their fire */
      const [tx, tz] = f.raider ? [CX + (f.home[0] - CX) * .5, -404] : [f.home[0] + Math.sin(t * .2 + f.home[0]) * 2.5, f.home[1] + Math.cos(t * .17 + f.home[1]) * 2.5];
      const dx = tx - p.x, dz = tz - p.z, m = Math.hypot(dx, dz);
      if (m > .3) { const s = Math.min((f.raider ? 1.6 : .8) * dt, m), x = p.x + dx / m * s, z = p.z + dz / m * s; if (!hits(x, z, .25, .4, 1.7).length) { p.set(x, height(x, z), z); moving = true; f.g.rotation.y = Math.atan2(dx, dz); } }
      swing(f.q, t, moving, .5, 7);
    }
  }

  function update(dt, t) {
    for (let i = tracers.length - 1; i >= 0; i--) if ((tracers[i].t -= dt) <= 0) { scene.remove(tracers[i].l); tracers[i].l.geometry.dispose(); tracers[i].l.material.dispose(); tracers.splice(i, 1); }
    const near = dist(CX, -412) < 230, atCamp = dist(hx, hz) < 130;
    root.visible = dist(CX, -412) < 330; camp.visible = dist(hx, hz) < 250;
    for (const [list, id] of [[crates, 'crates'], [fruit, 'lab']]) for (const c of list) c.g.visible = c.on() && dist(c.x, c.z) < 200;
    const s = G.s.army, running = s?.q === 'run' && s.n < 6;
    rings.forEach((r, i) => { r.visible = running && i === s.n; r.rotation.y = t * 2; });
    if (running && dt > 0) {
      if (timer <= 0) timer = 40;
      if (dist(...RINGS[s.n]) < 1.5) progress('Ring');
      else if ((timer -= dt) <= 0) { s.n = 0; s.q = null; save(); audio.play('no'); ui.toast('Too slow, recruit. See the Sergeant to try again.'); }
    }
    if (dt <= 0) return;
    t0 = t;
    if (near) {
      flag.rotation.y = Math.sin(t * 2) * .15; rotor.rotation.y = t * 1.2;
      flasks.forEach((b, i) => { b.position.y = 1.2 + ((t * .35 + i * .17) % .45); });
      cooks.forEach((c, i) => { c.arms[0].rotation.x = -1.1 + Math.sin(t * 3 + i) * .25; c.arms[1].rotation.x = -1.1 + Math.cos(t * 3 + i) * .25; });
      marchers.forEach((m, i) => { const k = (t * 1.3 + i * 1.6) % 24, forth = k < 12; m.g.position.x = 30 + (forth ? k : 24 - k); m.g.rotation.y = forth ? Math.PI / 2 : -Math.PI / 2; swing(m, t, true, .6, 6); });
      if ((raidIn -= dt) <= 0 && !raid.length && dist(CX, -412) < 110 && !busy()) startRaid();
    }
    if (raid.length) {
      const up = raid.filter((f) => !(f.down > 0));
      /* the soldiers shoot back, though not very well */
      if ((fought -= dt) <= 0 && up.length) {
        fought = rr(.5, 1.1); const who = pick([...guards, sarge, quarter]), f = pick(up);
        who.g.rotation.y = Math.atan2(f.g.position.x - who.g.position.x, f.g.position.z - who.g.position.z); who.arms[1].rotation.x = -1.5;
        tracer(V(who.g.position.x, 1.35, who.g.position.z), V(f.g.position.x, f.g.position.y + 1.1, f.g.position.z), '#c8ff6a');
        if (Math.random() < .07) f.hp--; if (f.hp <= 0) f.down = 80;
      }
      for (const f of raid) thug(f, dt, t);
      if (!up.length) endRaid(true); else if (dist(CX, -412) > 200) endRaid(false);
    } else for (const who of [...guards, sarge, quarter]) { who.g.rotation.y = who.home[2]; who.arms[1].rotation.x = 0; }
    if (atCamp) { fire.scale.y = 1 + Math.sin(t * 11) * .15; for (const f of gang) thug(f, dt, t); }
  }
  const marks = () => {
    const out = [{ x: CX, z: -412, ch: '★', color: '#c8ff6a', label: 'Fort Snack' }];
    const s = G.s.army;
    if (s?.q === 'masks') out.push({ x: hx, z: hz, ch: '!', color: '#ff5c5c', label: 'Mask hideout' });
    for (const [list, id] of [[crates, 'crates'], [fruit, 'lab']]) if (s?.q === id) for (const c of list) if (c.on()) out.push({ x: c.x, z: c.z, ch: '!', color: '#c8ff6a', label: id === 'lab' ? 'Cactus fruit' : 'Supply crate' });
    return out;
  };
  return { update, marks, talk, startRaid, gang, soldiers, get raid() { return raid; }, get timer() { return timer; }, st };
}
