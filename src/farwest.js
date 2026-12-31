/* The Far West: the empty strip between the Glow Woods and the highway, now full of things. */
import * as THREE from 'three';
import { G, rr, pick, mat, bake, boxGeo, canvasTex } from './util.js';
import { height } from './world.js';
import { at, glow, basic, block, round, act, light, sign, place, local, mover, bouncePad } from './beyond.js';
import { creature } from './creatures.js';

const BOW = ['#ff3b5c', '#ff9f1c', '#ffe14a', '#3ddc84', '#35c8ff', '#8a5cff', '#ff5fd2', '#f4f6ff'];

export function buildFarWest(scene) {
  const m = (geo, color, x, y, z, o = {}) => bake(geo, typeof color === 'string' ? mat(color, o) : color, at(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0));
  const box = (w, h, d, color, x, y, z, o) => m(boxGeo(w, h, d), color, x, y, z, o);
  const cyl = (r1, r2, h, color, x, y, z, o, n = 16) => m(new THREE.CylinderGeometry(r1, r2, h, n), color, x, y, z, o);
  const ball = (r, color, x, y, z, o) => m(new THREE.SphereGeometry(r, 18, 12), color, x, y, z, o);
  const live = (x, z, range, tick, obj = new THREE.Group()) => mover(x, z, range, obj, tick);
  const mesh = (parent, geo, color, x, y, z) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .25, roughness: .6 })); o.position.set(x, y, z); parent.add(o); return o; };
  const stash = (key, x, z, cash, items, note, label = 'Open the stash') => { const y = height(x, z); box(.9, .6, .7, '#7a5a2a', x, y + .3, z); box(.94, .12, .74, '#ffd23f', x, y + .62, z); block(x, z, .42, y + .7); act(x, y + .8, z, label, () => G.api.cache('west_' + key, cash, items, note), 2.4); };

  /* a road of glowing stones in, so you can find your way */
  for (let x = -632; x > -830; x -= 9) { const z = Math.sin(x * .03) * 30; cyl(.9, 1, .12, BOW[Math.abs(Math.floor(x / 9)) % 8], x, height(x, z) + .06, z, { emissive: BOW[Math.abs(Math.floor(x / 9)) % 8], ei: .7 }); }
  sign('THE FAR WEST →\nnothing here is load-bearing', -634, 3.4, 40, Math.PI / 2, { w: 6, h: 1.8, color: '#ffd23f', bg: '#1a0b2e' });

  /* ----- the carnival that never closes ----- */
  {
    const x = -745, z = -190, y = height(x, z);
    sign('MIDNIGHT CARNIVAL', x + 34, y + 6, z, Math.PI / 2, { w: 12, h: 1.6, color: '#ff5fd2', bg: '#12061f' });
    for (const s of [-1, 1]) { cyl(.25, .35, 7, '#ffffff', x + 34, y + 3.5, z + s * 6.5); block(x + 34, z + s * 6.5, .35, 8); }
    /* ferris wheel */
    const hub = y + 13;
    for (const s of [-1, 1]) { box(.5, 15, .5, '#8a8f99', x - 8 + s * 4, y + 6.5, z - 12, { rz: s * .3 }); block(x - 8 + s * 6, z - 12, .5, 2); }
    const wheel = new THREE.Group(); wheel.position.set(x - 8, hub, z - 12);
    const rim = mesh(wheel, new THREE.TorusGeometry(10, .22, 8, 48), '#35c8ff', 0, 0, 0); rim.castShadow = false;
    const cabins = BOW.map((c, i) => { mesh(wheel, new THREE.BoxGeometry(20, .12, .12), '#c9d0dc', 0, 0, 0).rotation.z = i * Math.PI / 8; const q = new THREE.Group(); mesh(q, new THREE.CylinderGeometry(1.1, .8, 1.2, 12, 1, true), c, 0, -.8, 0).material.side = THREE.DoubleSide; mesh(q, new THREE.ConeGeometry(1.3, .6, 12), c, 0, .4, 0); wheel.add(q); return q; });
    live(x, z, 190, (t) => { wheel.rotation.z = t * .18; cabins.forEach((q, i) => { const a = i * Math.PI / 4; q.position.set(Math.cos(a) * 10, Math.sin(a) * 10, 0); q.rotation.z = -wheel.rotation.z; }); }, wheel);
    /* carousel of animals you cannot name */
    const ride = new THREE.Group(); ride.position.set(x + 6, y, z + 12);
    mesh(ride, new THREE.ConeGeometry(7, 2.4, 16), '#ff3b5c', 0, 5.6, 0); mesh(ride, new THREE.CylinderGeometry(6.5, 6.5, .25, 24), '#ffe14a', 0, .2, 0); mesh(ride, new THREE.CylinderGeometry(.35, .35, 4.6, 10), '#ffffff', 0, 2.4, 0);
    const horses = BOW.slice(0, 6).map((c, i) => { const q = new THREE.Group(); mesh(q, new THREE.CapsuleGeometry(.4, .9, 4, 8), c, 0, 0, 0).rotation.z = Math.PI / 2; mesh(q, new THREE.SphereGeometry(.34, 10, 8), c, .75, .5, 0); mesh(q, new THREE.CylinderGeometry(.04, .04, 4.4, 6), '#c9d0dc', 0, 1.4, 0); ride.add(q); return q; });
    block(x + 6, z + 12, .5, 5);
    live(x, z, 130, (t) => { ride.rotation.y = t * .5; horses.forEach((q, i) => { const a = i * Math.PI / 3; q.position.set(Math.cos(a) * 4.6, 1.5 + Math.sin(t * 2 + i * 2) * .5, Math.sin(a) * 4.6); q.rotation.y = -a - Math.PI / 2; }); }, ride);
    /* booths */
    [['KNOCK THE PICKLE', 'You throw. The pickle catches it.'], ['GUESS MY WEIGHT', '"Eleven." It is always eleven.'], ['FREE HUGS (GOO)', 'You are hugged. It takes a while to get out.']].forEach(([name, line], i) => {
      const bx = x + 20, bz = z - 12 + i * 9, by = height(bx, bz);
      box(3, 1.1, 4, BOW[i * 2], bx, by + .55, bz); box(3.4, .2, 4.6, BOW[i * 2 + 1], bx, by + 3.3, bz); for (const s of [-1, 1]) cyl(.08, .08, 2.2, '#ffffff', bx + 1.3, by + 2.2, bz + s * 1.9);
      sign(name, bx + 1.75, by + 2.9, bz, Math.PI / 2, { w: 3.8, h: .5, color: '#fff', bg: '#111' }); round(bx, bz, 1.5, 2, by + 1.2);
      act(bx + 2, by + 1.2, bz, `Play: ${name.toLowerCase()}`, () => { G.audio.play(pick(['boing', 'quack', 'rim'])); G.ui.toast(line); }, 2.6);
    });
    for (let i = 0; i < 30; i++) { const bx = x + rr(-34, 34), bz = z + rr(-30, 30), by = height(bx, bz) + rr(5, 16); ball(.55, BOW[i % 8], bx, by, bz, { emissive: BOW[i % 8], ei: .5 }); }
    light(x + 6, y + 4, z + 12, '#ffb0f0', 24, 30); light(x + 24, y + 4, z, '#ffd23f', 18, 26);
    local('toaster', 'The Ringmaster', x + 28, z + 3, ['welcome welcome you are already late', 'the wheel does not stop for feelings', 'one ticket costs one tickle']);
    stash('carnival', x - 24, z + 18, 140, ['choc', 'volt'], 'A ticket stub reads: "you were here before".');
    place('Midnight Carnival', x - 36, x + 36, z - 32, z + 32);
  }
  /* ----- the thing that crashed ----- */
  {
    const x = -770, z = 110, y = height(x, z);
    cyl(16, 11, 1.4, '#3a2a1a', x, y + .5, z, {}, 28);
    cyl(10, 4, 2.6, '#8a94b0', x, y + 4, z, { rz: .42, metal: .8, rough: .3 }, 32); ball(4, '#6dffb0', x - 1.6, y + 5.4, z, { emissive: '#0a5a30', ei: 1 });
    for (let i = 0; i < 12; i++) { const a = i * .524; ball(.45, BOW[i % 8], x + Math.cos(a) * 9.2, y + 4 + Math.cos(a) * -3.9, z + Math.sin(a) * 9.2, { emissive: BOW[i % 8], ei: 1.2 }); }
    round(x, z, 7, 7, y + 5);
    for (let i = 0; i < 50; i++) { const a = rr(0, 6.28), r = rr(12, 30), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = rr(.3, 1.3); box(s, s * .3, s * .7, '#59627a', px, height(px, pz) + .1, pz, { ry: rr(0, 6), rz: rr(-.4, .4), metal: .7 }); }
    bouncePad(x + 17, z + 4, '#6dffb0');
    act(x + 11, y + 1.4, z, 'Knock on the hull', () => { G.audio.play('robot'); G.ui.toast(pick(['Something knocks back. Twice.', '"We are not home," says a voice from home.', 'The hull hums your least favourite song.'])); }, 3.4);
    local('alien', 'Stranded Glorp', x + 15, z - 8, ['my insurance does not cover planets', 'have you seen a very small steering wheel', 'your gravity is extremely rude']);
    stash('crash', x - 16, z - 9, 180, ['caps'], 'Labelled in wobbly handwriting: EARTH MONEY (?).');
    light(x, y + 8, z, '#6dffb0', 26, 36);
    sign('CRASH SITE', x + 24, y + 3, z, Math.PI / 2, { w: 6, h: 1, color: '#6dffb0', bg: '#061a10' });
    place('Crash Site', x - 30, x + 30, z - 30, z + 30);
  }
  /* ----- somebody very large lives here ----- */
  {
    const x = -720, z = 310, y = height(x, z);
    box(52, .12, 44, '#7a2e4a', x, y + .06, z);
    /* the chair */
    for (const [a, b] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) { box(1.4, 9, 1.4, '#8a5a2b', x - 12 + a, y + 4.5, z + b); block(x - 12 + a, z + b, .7, 9); }
    box(12, 1.2, 10, '#8a5a2b', x - 12, y + 9.6, z); box(1.2, 12, 10, '#8a5a2b', x - 17.4, y + 16, z);
    /* the television */
    box(2, 12, 18, '#1a1a1a', x + 20, y + 8, z); box(1.2, 2, 6, '#3a2a1a', x + 20, y + 1, z); round(x + 20, z, 1.2, 3.2, y + 2);
    const art = canvasTex(256, 160, (c) => { for (let i = 0; i < 40; i++) { c.fillStyle = pick(BOW); c.fillRect(rr(0, 256), rr(0, 160), rr(10, 70), rr(8, 40)); } });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 10.6), basic('#ffffff', { map: art })); screen.position.set(x + 18.9, y + 8, z); screen.rotation.y = -Math.PI / 2;
    live(x, z, 160, (t) => { art.offset.set((Math.floor(t * 7) % 9) / 9, (Math.floor(t * 3) % 5) / 5); }, screen);
    /* the lamp and the mug */
    cyl(3, 3, .5, '#2a2a2a', x - 14, y + .25, z - 15); cyl(.45, .45, 22, '#c9a24b', x - 14, y + 11, z - 15, { metal: .7 }); cyl(3, 6, 5, '#ffe9a0', x - 14, y + 23, z - 15, { emissive: '#a07818', ei: 1 }); block(x - 14, z - 15, .5, 22);
    cyl(3.2, 3, 6, '#35c8ff', x + 2, y + 3, z + 14, {}, 24); m(new THREE.TorusGeometry(1.7, .45, 8, 20), '#35c8ff', x + 5.6, y + 3, z + 14); round(x + 2, z + 14, 3.2, 3.2, y + 6);
    bouncePad(x - 2, z, '#ffe14a');
    light(x - 14, y + 20, z - 15, '#ffd890', 40, 50);
    act(x - 5, y + 1.3, z + 3, 'Call up to whoever lives here', () => { G.audio.play('roar'); G.ui.toast(pick(['"IN A MINUTE," says the ceiling.', 'A sigh the size of weather.', '"DID YOU TOUCH THE REMOTE?"'])); }, 3);
    local('mushroom', 'Crumb Collector', x + 8, z - 8, ['he drops whole pretzels. WHOLE ONES', 'do not sit in the chair', 'i have been living off one noodle since june']);
    stash('giant', x + 14, z + 16, 160, ['aurelio'], 'A coin the size of your palm, and some regular ones too.', 'Search under the giant mug');
    place('The Giant\'s Living Room', x - 26, x + 26, z - 22, z + 22);
  }
  /* ----- the drive-in, and the field where vending machines go to rest ----- */
  {
    const x = -760, z = -365, y = height(x, z);
    box(1.2, 14, 30, '#e8e9ee', x - 24, y + 9, z); for (const s of [-1, 1]) { box(.8, 4, .8, '#59616b', x - 24, y + 2, z + s * 13); block(x - 24, z + s * 13, .5, 4); }
    sign('NOW SHOWING:\nYOUR OWN MEMORIES\n(edited for time)', x - 23.3, y + 9, z, Math.PI / 2, { w: 24, h: 10, color: '#ffffff', bg: '#101a3a', font: 'bold 90px Georgia' });
    for (let i = 0; i < 12; i++) { const cx = x - 6 + (i % 3) * 8, cz = z - 14 + Math.floor(i / 3) * 9, cy = height(cx, cz), c = BOW[i % 8]; box(3.6, .8, 1.8, c, cx, cy + .7, cz); box(2, .7, 1.7, c, cx + .2, cy + 1.45, cz); for (const [a, b] of [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]]) cyl(.4, .4, .25, '#111', cx + a, cy + .4, cz + b, { rx: Math.PI / 2 }); round(cx, cz, 1.8, 1, cy + 1.8); }
    for (let i = 0; i < 40; i++) { const vx = x + 26 + rr(-8, 14), vz = z + rr(-28, 28), vy = height(vx, vz), tilt = rr(-.35, .35); box(1.1, 2.1, .9, BOW[i % 7], vx, vy + .9, vz, { rz: tilt, ry: rr(0, 6) }); if (i % 4 === 0) block(vx, vz, .55, vy + 2); }
    act(x + 30, y + 1.2, z, 'Shake a resting vending machine', () => { G.audio.play('can'); G.ui.toast(pick(['A can rolls out. It is from 1974.', 'It whispers "exact change only".', 'Nothing. It is sleeping.'])); }, 3);
    stash('drivein', x - 20, z + 17, 130, ['tallboy', 'choc'], 'Somebody\'s date-night envelope, never used.');
    light(x - 18, y + 8, z, '#8fb8ff', 26, 40);
    place('Drive-In of Forgotten Things', x - 28, x + 42, z - 30, z + 30);
  }
  /* ----- the Toaster Shrine ----- */
  {
    const x = -670, z = -70, y = height(x, z);
    for (let i = 0; i < 4; i++) { cyl(9 - i * 2, 9.6 - i * 2, .5, i % 2 ? '#c9a24b' : '#8a6a20', x, y + .25 + i * .5, z, { metal: .6 }, 8); }
    G.platforms.push({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3, y: y + 2 });
    const god = creature('toaster'); god.g.scale.setScalar(9); god.g.position.set(x, y + 4, z);
    live(x, z, 150, (t) => { god.g.position.y = y + 4.5 + Math.sin(t) * .8; god.g.rotation.y = t * .4; god.anim?.(t); }, god.g);
    for (let i = 0; i < 8; i++) { const a = i * .785, px = x + Math.cos(a) * 14, pz = z + Math.sin(a) * 14, py = height(px, pz); cyl(.5, .7, 5, '#f4f0e4', px, py + 2.5, pz); ball(.55, '#ff9f1c', px, py + 5.4, pz, { emissive: '#ff6a00', ei: 2 }); block(px, pz, .7, 5); }
    act(x, y + 2.4, z + 8, 'Offer bread to the Toaster', () => {
      if (G.s.taken.includes('west_toast')) return G.ui.toast('It is still chewing.');
      G.s.taken.push('west_toast'); G.s.cash += 111; G.audio.play('cash'); G.ui.toast('DING. The Toaster returns $111, lightly browned.');
    }, 3.2);
    light(x, y + 6, z, '#ffb040', 24, 30);
    place('Toaster Shrine', x - 16, x + 16, z - 16, z + 16);
  }
  /* ----- giant odds and ends between it all ----- */
  for (let i = 0; i < 260; i++) {
    const x = rr(-850, -626), z = rr(-435, 435);
    if ([[-745, -190, 42], [-770, 110, 36], [-720, 310, 34], [-750, -365, 46], [-670, -70, 20]].some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || Math.abs(z - Math.sin(x * .03) * 30) < 5) continue;
    const y = height(x, z), c = BOW[i % 8], h = rr(2, 9);
    if (i % 3 === 0) { cyl(.18, .3, h, '#f4f0e4', x, y + h / 2, z); ball(rr(.8, 2), c, x, y + h + .6, z, { emissive: c, ei: .3 }); }
    else if (i % 3 === 1) { cyl(.2, .5, h, '#5a3a22', x, y + h / 2, z); for (let k = 0; k < 3; k++) m(new THREE.TorusGeometry(1.6 - k * .4, .25, 6, 18), mat(BOW[(i + k) % 8]), x, y + h * .55 + k, z, { rx: Math.PI / 2 }); }
    else m(new THREE.OctahedronGeometry(rr(.8, 2.2)), mat(c, { emissive: c, ei: .45 }), x, y + h * .6, z, { ry: i });
    if (i % 3 !== 2) block(x, z, .4, y + h);
  }
  place('The Far West', -855, -622, -440, 440);
}
