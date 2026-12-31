/* Bawabeh House: gold walls, guards, cameras, lasers, a vault, and something very wrong in the basement.
   buildBawabeh lays out what never moves; createHeist runs everything that watches you. */
import * as THREE from 'three';
import { G, V, pick, rr, mat, Frame, textPlane } from './util.js';
import { std, put, box, ball, tube, label } from './pals.js';
import { person, swing } from './folks.js';

export const BAW = { x0: 102, x1: 146, z0: 90, z1: 150 };
const H = { x0: 112, x1: 136, z0: 114, z1: 140 };
const LAB = { x: -1400, z0: -100, z1: -56, w: 18 };
export const inBaw = (x, z, m = 0) => x > BAW.x0 - m && x < BAW.x1 + m && z > BAW.z0 - m && z < BAW.z1 + m;
/* 1 = normal hills, 0 = dead flat under the estate */
export const bawFlat = (x, z) => Math.min(1, Math.hypot(Math.max(BAW.x0 - x, 0, x - BAW.x1), Math.max(BAW.z0 - z, 0, z - BAW.z1)) / 14);
const inLab = (p) => p.x < -1300 && Math.abs(p.x - LAB.x) < 12 && p.z > LAB.z0 - 2 && p.z < LAB.z1 + 2;

export function buildBawabeh(scene) {
  const gold = mat('#e8b93c', { metal: .9, rough: .28, emissive: '#3a2600', ei: .55 }), pale = mat('#ffe39a', { metal: .8, rough: .3, emissive: '#4a3600', ei: .4 });
  const marble = mat('#f4efe0', { map: 'marble', rough: .15, metal: .15 }), black = mat('#15131a', { rough: .3, metal: .4 }), red = mat('#7a1424', { rough: .8 });
  const lawn = mat('#3f7d3a', { map: 'noise', rough: 1 }), wood = mat('#7a4a22', { map: 'wood', rough: .5 }), white = mat('#eef2f4', { rough: .4 }), steel = mat('#9aa4ac', { metal: .8, rough: .35 });
  const lit = (c, ei = 1.5) => mat(c, { emissive: c, ei });
  const W = new Frame(0, 0, 0);
  const bx = (x0, x1, y0, y1, z0, z1, m, solid = false) => W.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, m, solid);
  const sign = (text, x, y, z, o, ry = 0) => { const s = textPlane(text, o); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); };
  const B = BAW;

  /* grounds and the golden wall (the gate and the service door are moving parts) */
  bx(B.x0, B.x1, -.02, .012, B.z0, B.z1, lawn);
  bx(121, 127, -.02, .03, B.z0, H.z0, marble);
  const wall = (x0, x1, z0, z1) => { bx(x0, x1, 0, 3.4, z0, z1, gold, true); bx(x0 - .08, x1 + .08, 3.4, 3.6, z0 - .08, z1 + .08, pale); };
  wall(B.x0, 120, B.z0, B.z0 + .5); wall(128, B.x1, B.z0, B.z0 + .5); wall(B.x0, B.x1, B.z1 - .5, B.z1); wall(B.x0, B.x0 + .5, B.z0 + .5, B.z1 - .5); wall(B.x1 - .5, B.x1, B.z0 + .5, 118); wall(B.x1 - .5, B.x1, 120, B.z1 - .5);
  for (const x of [119.4, 128.6]) { bx(x - .65, x + .65, 0, 4.4, B.z0 - .2, B.z0 + .9, marble, true); W.cyl(x, 4.95, B.z0 + .35, .5, 1.1, gold, .05, 6); }
  sign('BAWABEH HOUSE', 124, 4.6, B.z0 + .1, { w: 8, h: 1.1, color: '#ffd76a', bg: '#141008', font: 'bold 110px Georgia' }, Math.PI);
  sign('PRIVATE\nGUARDS · CAMERAS · WE SEE YOU', 111, 2, B.z0 - .06, { w: 6, h: 1.5, color: '#ff6060', bg: '#141008', font: 'bold 80px system-ui' }, Math.PI);
  bx(116, 118, 0, 1.2, 92, 93.4, black, true); bx(116.6, 117.4, 1.2, 1.35, 92.3, 93.1, lit('#ff3030'));   // the gate booth
  /* fountain, hedges, lions */
  W.cyl(124, .3, 102, 3, .6, marble, 3, 24); W.solid(124, .5, 102, 4.6, 1, 4.6); W.cyl(124, .63, 102, 2.7, .08, lit('#ffd76a', .5), 2.7, 24); W.cyl(124, 1.8, 102, .4, 2.6, gold); W.cyl(124, 3.3, 102, .9, .9, gold, .1);
  for (const x of [118, 130]) { bx(x - .8, x + .8, 0, .8, 108.6, 110.2, marble, true); bx(x - .45, x + .45, .8, 1.5, 108.8, 110, gold); W.cyl(x, 1.95, 108.9, .42, .7, gold, .3, 8); }

  /* the house */
  bx(H.x0, H.x1, -.02, .045, H.z0, H.z1, marble);
  bx(122.8, 125.2, .045, .06, H.z0, 122, red);
  const hw = (x0, x1, z0, z1, m = gold, y1 = 6) => bx(x0, x1, 0, y1, z0, z1, m, true);
  hw(H.x0, 122, H.z0, H.z0 + .4); hw(126, H.x1, H.z0, H.z0 + .4); bx(122, 126, 3.2, 6, H.z0, H.z0 + .4, gold);
  hw(H.x0, H.x1, H.z1 - .4, H.z1); hw(H.x0, H.x0 + .4, H.z0 + .4, H.z1 - .4); hw(H.x1 - .4, H.x1, H.z0 + .4, H.z1 - .4);
  for (const z of [122, 131]) { hw(H.x0 + .4, 121, z - .15, z + .15, marble); hw(127, H.x1 - .4, z - .15, z + .15, marble); }
  hw(120.7, 121, 122.15, 130.85, marble); hw(127, 127.3, 122.15, 130.85, marble);
  hw(H.x0 + .4, 116, 132.85, 133.15, black); hw(119, 124, 132.85, 133.15, black); hw(123.85, 124.15, 133.15, H.z1 - .4, black);
  bx(116, 119, 3.1, 6, 132.85, 133.15, black);
  bx(H.x0 - .7, H.x1 + .7, 6, 6.4, H.z0 - .7, H.z1 + .7, pale, true);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), gold); dome.position.set(124, 6.4, 127); scene.add(dome);
  W.cyl(124, 14.2, 127, .12, 2, gold); W.cyl(124, 15.4, 127, .45, .6, lit('#fff0b0'), .1, 8);
  for (const x of [113, 116.5, 120.5, 127.5, 131.5, 135]) { W.cyl(x, 3, H.z0 - .7, .32, 6, marble, .36, 14); W.cyl(x, 6.1, H.z0 - .7, .5, .25, gold, .4); W.solid(x, 3, H.z0 - .7, .6, 6, .6); }
  for (const x of [115, 119, 129, 133]) { bx(x - .9, x + .9, 1.2, 3.6, H.z0 - .04, H.z0, black); bx(x - .75, x + .75, 1.35, 3.45, H.z0 - .06, H.z0 - .03, lit('#ffe9a0', .7)); }
  sign('THE BAWABEHS', 124, 4.4, H.z0 - 1.1, { w: 5, h: .7, color: '#ffd76a', font: 'bold 120px Georgia' }, Math.PI);
  /* inside: portraits, gold piles, furniture */
  const portrait = (x, z, ry, t) => { sign(t, x, 2.7, z, { w: 2.2, h: 2.6, color: '#2a1a08', bg: '#e8c77a', font: 'bold 150px Georgia', glow: false }, ry); };
  portrait(116, 121.82, Math.PI, 'THE\nFAMILY\n1 of 40'); portrait(132, 121.82, Math.PI, 'PAPA\nAT\nREST');
  bx(112.6, 114, 0, .9, 115.5, 118, red, true); bx(134, 135.4, 0, .9, 115.5, 118, red, true);
  bx(130.4, 133.6, .75, .9, 137.4, 138.8, wood, true); bx(130.6, 130.8, 0, .75, 137.6, 138.6, wood); bx(133.2, 133.4, 0, .75, 137.6, 138.6, wood); bx(131.6, 132.3, .9, .93, 137.8, 138.3, white);
  bx(126.3, 127.7, 0, .5, 138.4, 139.5, red, true); bx(126.3, 127.7, .5, 1.5, 139.2, 139.6, red);              // grandma's chair
  bx(135.2, 135.6, 0, 3, 133.6, 136.8, wood, true);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) bx(135.05, 135.2, .25 + r * .7, .75 + r * .7, 133.75 + i * .25, 133.93 + i * .25, mat(pick(['#a4262c', '#2e6f9e', '#3c7a4a', '#c9a227', '#5a3a7a'])));
  for (let i = 0; i < 40; i++) bx(113 + (i % 5) * 2 + rr(-.1, .1), 113.9 + (i % 5) * 2 + rr(-.1, .1), Math.floor(i / 20) * .28, .25 + Math.floor(i / 20) * .28, 138.2 + Math.floor((i % 20) / 5) * .42, 138.55 + Math.floor((i % 20) / 5) * .42, pale);
  for (const [x, y, z, c, i] of [[116, 4.8, 118, '#ffe2a0', 16], [132, 4.8, 118, '#ffe2a0', 16], [124, 4.5, 126, '#ff6a5a', 10], [118, 4.5, 136, '#ffd76a', 14], [131, 4.5, 135, '#ffe2a0', 14], [124, 5, 102, '#ffd76a', 12]]) W.light(x, y, z, c, i, 13);

  /* the basement: nowhere near the house, which is the point */
  const tile = mat('#b8c4bc', { map: 'concrete', rough: .7 }), wallm = mat('#7d8c86', { map: 'concrete', rough: 1 });
  const x0 = LAB.x - LAB.w / 2, x1 = LAB.x + LAB.w / 2;
  bx(x0, x1, -.1, 0, LAB.z0, LAB.z1, tile); bx(x0, x1, 4, 4.3, LAB.z0, LAB.z1, wallm);
  bx(x0 - .4, x0, 0, 4, LAB.z0, LAB.z1, wallm, true); bx(x1, x1 + .4, 0, 4, LAB.z0, LAB.z1, wallm, true); bx(x0, x1, 0, 4, LAB.z0 - .4, LAB.z0, wallm, true); bx(x0, x1, 0, 4, LAB.z1, LAB.z1 + .4, wallm, true);
  bx(LAB.x - .7, LAB.x + .7, 0, 2.6, LAB.z0 + .02, LAB.z0 + .1, lit('#3aff70', .5));
  sign('BAWABEH RESEARCH\nDO NOT TAP THE GLASS', LAB.x, 3.3, LAB.z1 - .05, { w: 7, h: 1.2, color: '#ff5050', bg: '#101414', font: 'bold 90px monospace' }, Math.PI);
  for (let i = 0; i < 6; i++) { const z = LAB.z0 + 6 + i * 7; bx(x0, x0 + .9, 0, 1, z, z + 2, steel, true); for (let k = 0; k < 4; k++) W.cyl(x0 + .45, 1.2, z + .3 + k * .45, .12, .4, lit(pick(['#7dff8a', '#ff7ad9', '#7ad9ff', '#ffe066']), .9)); }
  for (const z of [-92, -80, -68, -60]) { bx(LAB.x - 1, LAB.x + 1, 3.95, 4, z - .3, z + .3, lit('#d8ffe8', 1.2)); W.light(LAB.x, 3.4, z, '#c8ffe0', 12, 13); }
  G.places.push({ name: 'Bawabeh Mansion', x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1, secret: false });
  G.places.push({ name: 'Bawabeh Grounds', x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, secret: true });
  G.places.push({ name: 'Bawabeh Basement', x0, x1, z0: LAB.z0, z1: LAB.z1, secret: true });
}

const LOOT = 3000, RESTOCK = 600000;

export function createHeist({ scene, player, ui, audio, toast, bubble, hits, save, keys, teleport, warp, police, addSolid }) {
  const st = () => (G.s.baw ||= { until: 0, freed: [], paid: false });
  const S = { det: 0, alarm: 0, calm: 0, loot: 0, gate: 0, service: 0, vault: false, pick: null, code: '', noteRead: false, prev: V(), wasIn: false, told: false };
  const newCode = () => String(1000 + Math.floor(Math.random() * 9000));
  S.code = newCode();
  const p = player.pos;
  const flatDist = (x, z) => Math.hypot(p.x - x, p.z - z);
  const crouching = () => !!(keys.KeyC || keys.ControlLeft);
  const seeThrough = (x, z) => {
    const d = flatDist(x, z);
    for (let k = .8; k < d - .6; k += .6) if (hits(x + (p.x - x) * k / d, z + (p.z - z) * k / d, .05, 1.1, 1.3).length) return false;
    return true;
  };

  const act = (x, y, z, label, fn, r = 2.6) => { const it = { pos: V(x, y, z), r, label: typeof label === 'function' ? label : () => label, act: fn }; G.interact.push(it); return it; };
  const solid = (x0, x1, y1, z0, z1) => { const c = { x0, x1, y0: 0, y1, z0, z1 }; addSolid(c); return c; };
  const shut = (c, open, y1) => { c.y0 = open ? -99 : 0; c.y1 = open ? -98 : y1; };

  /* ----- moving parts ----- */
  const goldm = std('#e8b93c', { metalness: .85, roughness: .3, emissive: '#3a2600' }), blackm = std('#15131a', { metalness: .5 });
  const gate = [-1, 1].map((k) => { const g = new THREE.Group(); for (let i = -1.8; i <= 1.8; i += .45) put(g, tube(.06, 3.2), goldm, i, 1.6, 0); put(g, box(4, .14, .14), goldm, 0, .4, 0); put(g, box(4, .14, .14), goldm, 0, 2.9, 0); g.position.set(124 + k * 2, 0, 90.25); scene.add(g); return { g, k }; });
  const gateSolid = solid(120, 128, 3.4, 90, 90.5);
  const service = new THREE.Group(); put(service, box(.3, 3.2, 2), blackm, 0, 1.6, 0); put(service, ball(.09), goldm, .2, 1.3, .6); service.position.set(145.75, 0, 119); scene.add(service);
  const serviceSolid = solid(145.5, 146, 3.4, 118, 120);
  const vault = new THREE.Group(); put(vault, tube(1.6, .35), goldm, 0, 1.55, 0).rotation.x = Math.PI / 2; put(vault, new THREE.TorusGeometry(.55, .07, 8, 24), blackm, 0, 1.55, -.22); put(vault, box(1.2, .1, .1), blackm, 0, 1.55, -.22); put(vault, box(.1, 1.2, .1), blackm, 0, 1.55, -.22); vault.position.set(117.5, 0, 132.95); scene.add(vault);
  const vaultSolid = solid(116, 119, 3.1, 132.85, 133.15);

  /* ----- eyes: everything that can spot you shows the ground it is looking at ----- */
  const eyes = [];
  function cone(R, half) {
    const geo = new THREE.CircleGeometry(R, 20, -Math.PI / 2 - half, half * 2); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: .2, depthWrite: false, toneMapped: false }));
    scene.add(m); return m;
  }
  function watcher(fig, R, half, path, speed, name) {
    fig.g.position.set(path[0][0], 0, path[0][1]); scene.add(fig.g);
    const w = { fig, R, half, path, to: 1 % path.length, speed, name, a: 0, cone: cone(R, half), home: path[0] };
    eyes.push(w); return w;
  }
  const guard = () => { const q = person({ shirt: '#16151c', pants: '#16151c', hair: '#101010', name: 'Security', color: '#ff9a9a' });
    put(q.body, box(.36, .06, .27), goldm, 0, 1.5, 0); put(q.body, tube(.17, .09), blackm, 0, 1.9, 0); put(q.body, box(.2, .025, .14), blackm, 0, 1.87, .14); put(q.body, box(.24, .06, .03), blackm, 0, 1.765, .147); return q; };
  watcher(guard(), 9, .5, [[106, 96], [142, 96], [142, 109], [106, 109]], 2.1);
  watcher(guard(), 9, .5, [[140, 140], [140, 108], [108, 108], [108, 145], [140, 145]], 2.1);
  watcher(guard(), 7, .55, [[115, 118], [133, 118]], 1.6);
  const papa = person({ shirt: '#5a1a6a', pants: '#2a1030', hair: '#888888', name: 'Papa Bawabeh', color: '#ffd76a', y: 2.5 });
  put(papa.body, tube(.24, .03), blackm, 0, 1.9, 0); put(papa.body, tube(.15, .34), blackm, 0, 2.07, 0); put(papa.body, new THREE.TorusGeometry(.14, .025, 8, 20), goldm, 0, 1.42, .1).rotation.x = 1.1; put(papa.body, box(.2, .04, .03), std('#666666'), 0, 1.67, .145);
  const mama = person({ shirt: '#e8dcc0', pants: '#a4262c', hair: '#c9a227', name: 'Mama Bawabeh', color: '#ffd76a' });
  for (let i = 0; i < 18; i++) put(mama.body, ball(.085), std('#efe6d2'), Math.cos(i / 18 * 6.28) * .26, 1.48 + Math.sin(i * 2) * .03, Math.sin(i / 18 * 6.28) * .17); put(mama.body, ball(.12), std('#c9a227'), 0, 1.97, -.03);
  const junior = person({ shirt: '#e8b93c', pants: '#15131a', hair: '#2a1a10', name: 'Junior Bawabeh', color: '#ffd76a' });
  put(junior.body, box(.27, .06, .03), blackm, 0, 1.765, .148);
  const family = [watcher(papa, 5.5, .55, [[115, 120]], 0), watcher(mama, 5.5, .55, [[133, 120]], 0), watcher(junior, 5, .55, [[121, 132], [132, 132]], 1)];
  family[0].a = Math.PI / 2; family[1].a = -Math.PI / 2;
  const boasts = [['Do you know what this floor cost?', 'I bought the mayor. Twice.', 'Who tracked grass in here?'], ['This coat is three hundred minks of polyester.', 'Darling, the gold needs dusting.', 'We do not discuss the basement.'], ['My dad owns this dad.', 'I have never opened a door myself.', 'Is that a poor person? Kidding. Unless?']];
  family.forEach((w, i) => act(w.fig.g.position.x, 1.4, w.fig.g.position.z, `Talk to ${['Papa', 'Mama', 'Junior'][i]} Bawabeh`, () => { bubble({ g: w.fig.g }, pick(boasts[i])); S.det = Math.min(1, S.det + .5); }, 2.4));
  /* cameras on the front corners of the house */
  const cams = [[112.4, 113.5, Math.PI + .5], [135.6, 113.5, Math.PI - .5]].map(([x, z, base], i) => {
    const head = new THREE.Group(); put(head, box(.3, .26, .6), blackm, 0, 0, .15); put(head, ball(.07), new THREE.MeshBasicMaterial({ color: '#ff2020' }), 0, 0, .48); head.position.set(x, 4.2, z); head.rotation.order = 'YXZ'; head.rotation.x = .5; scene.add(head);
    const c = cone(13, .33); c.position.set(x, .075 + i * .004, z);
    return { x, z, base, head, cone: c, R: 13, half: .33, a: base };
  });
  /* grandma, asleep */
  const gran = person({ shirt: '#7a5a8a', pants: '#4a3a5a', hair: '#e8e8e8', name: 'Grandma Bawabeh', color: '#ffd76a', y: 2.2 });
  gran.g.position.set(127, -.3, 138.7); gran.g.rotation.y = Math.PI; gran.legs.forEach((l) => (l.rotation.x = -1.4)); scene.add(gran.g);
  let snore = 1;

  /* ----- lasers in the corridor: jump the low one, crouch the high one, time the blinking one ----- */
  const beam = new THREE.MeshBasicMaterial({ color: '#ff1030', toneMapped: false });
  const lasers = [[124.3, [.38], 'low'], [126.6, [1.35], 'high'], [129, [.35, .8, 1.3], 'blink']].map(([z, ys, kind]) => {
    const g = new THREE.Group(); ys.forEach((y) => put(g, box(6, .025, .025), beam, 124, y, z).castShadow = false); scene.add(g); return { z, g, kind, on: true };
  });

  /* ----- HUD ----- */
  const hud = document.createElement('div'); hud.id = 'heist';
  hud.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:30;pointer-events:none;text-align:center;font:700 14px system-ui;color:#fff;text-shadow:0 1px 3px #000;display:none;min-width:220px';
  hud.innerHTML = '<div data-t></div><div data-bar style="position:relative;height:12px;margin-top:5px;background:rgba(0,0,0,.6);border-radius:6px;overflow:hidden"><i data-zone style="position:absolute;top:0;bottom:0;background:#3ddc74"></i><i data-fill style="position:absolute;top:0;bottom:0;left:0"></i></div>';
  document.body.append(hud);
  const hT = hud.querySelector('[data-t]'), hZ = hud.querySelector('[data-zone]'), hF = hud.querySelector('[data-fill]');

  function reset() { S.det = S.alarm = S.calm = S.loot = S.gate = S.service = 0; S.vault = false; S.pick = null; S.noteRead = false; S.code = newCode(); }
  function raise(why) {
    if (S.alarm) return;
    S.alarm = 1; S.calm = 0; S.det = 1; audio.play('alarm'); toast(`🚨 ${why} ALARM!`); police.alarm('Breaking into Bawabeh House');
    eyes.forEach((w) => bubble({ g: w.fig.g }, pick(['INTRUDER!', 'GET THEM!', 'CALL PAPA!'])));
  }
  function thrown() {
    const had = S.loot; reset(); teleport(124, 85, Math.PI); audio.play('thud');
    toast(had ? `Security threw you out. You lost the $${had}.` : 'Security threw you out on the pavement.');
  }

  /* ----- the doors ----- */
  act(117, 1.3, 93.8, 'Hit the gate release', () => { S.gate = 14; audio.play('click'); toast('The gate swings open. Not for long.'); });
  const pickIt = act(146.6, 1.3, 119, () => (S.pick ? `Set pin ${S.pick.pin + 1} of 3 while the marker is in the green` : 'Pick the service door lock'), () => {
    if (!S.pick) { S.pick = { pin: 0, t: 0 }; audio.play('click'); return; }
    const m = .5 + .5 * Math.sin(S.pick.t * (2.6 + S.pick.pin * .9)), w = .24 - S.pick.pin * .04;
    if (Math.abs(m - .5) <= w / 2) { audio.play('click'); if (++S.pick.pin === 3) { S.pick = null; S.service = 90; audio.play('pickup'); toast('Click. The service door is open.'); } }
    else { S.pick.pin = 0; S.det = Math.min(1, S.det + .35); audio.play('no'); toast('The pick slips. That was loud.'); }
  });
  act(144.8, 1.3, 119, 'Unlatch the service door', () => { S.service = 60; audio.play('click'); });
  act(120.1, 1.4, 132.4, () => (S.vault ? 'The vault is open' : 'Vault keypad'), () => {
    if (S.vault) return;
    const codes = [S.code]; while (codes.length < 4) { const c = newCode(); if (!codes.includes(c)) codes.push(c); }
    codes.sort(() => Math.random() - .5);
    ui.choice('Vault keypad', S.noteRead ? 'Four digits. You did read that note, right?' : 'Four digits. A wrong one sets everything off. Somebody must have written it down.',
      [...codes.slice(0, 3), codes[3]].map((c) => [c, () => { if (c === S.code) { S.vault = true; audio.play('pickup'); toast('The vault door rolls open.'); } else raise('Wrong code.'); }]));
  });
  act(132, 1.1, 137, 'Read the note on the desk', () => { S.noteRead = true; audio.play('click'); ui.choice('A note in gold ink', `"To whoever keeps forgetting: the vault is <b>${S.code}</b>. Do NOT leave this lying around. — Papa"`, [['Remember it']]); });
  act(117.5, 1, 137.4, () => (Date.now() < st().until ? 'The vault has not been restocked' : S.loot ? 'You already have your hands full' : 'Fill your pockets with gold'), () => {
    if (!S.vault || Date.now() < st().until || S.loot) return;
    S.loot = LOOT; audio.play('cash'); toast(`$${LOOT} in gold. It is only yours once you are outside the walls.`);
  });
  act(134.7, 1.4, 135.2, 'Pull the odd book', () => { audio.play('click'); warp(LAB.x, LAB.z0 + 2.5, Math.PI, 'the bookshelf turns…'); }, 2.2);
  act(LAB.x, 1.2, LAB.z0 + .6, 'Take the hidden stairs up', () => warp(133.5, 135.2, Math.PI / 2, 'back up you go'));

  /* ----- the basement ----- */
  const steel = std('#9aa4ac', { metalness: .8, roughness: .35 }), green = std('#7dffb0', { transparent: true, opacity: .28, roughness: .05 });
  const SUBJECTS = [
    { name: 'Subject 1 · Gary', at: [-1405, -90], lines: ['It is the same mop commercial. Since 2019.', 'But wait. There is more. THERE IS ALWAYS MORE.', 'Nineteen ninety nine. Plus shipping. Please.'] },
    { name: 'Subject 2 · Balloon Head', at: [-1395, -86], lines: ['They keep pumping. I keep floating.', 'Do not bring anything pointy.', 'I can hear the ceiling.'] },
    { name: 'Subject 3 · Half Chicken', at: [-1405, -76], lines: ['BAWK. Sorry. BAWK.', 'I came for a free sample. BAWK.', 'I laid something on Tuesday. We do not talk about it.'] },
    { name: 'Subject 4 · Spinning Steve', at: [-1395, -72], lines: ['Wheeeee. Please stop it. Wheeeee.', 'I have seen every side of this room. Thrice.', 'What year is iiiiit'] },
    { name: 'Subject 5 · The Yogurt Lady', at: [-1400, -63], lines: ['Four thousand flavours. They make me rank them.', 'Peach is a lie.', 'Blub. Get me out. Blub.'] },
  ];
  const subjects = SUBJECTS.map((d, i) => {
    const q = person({ shirt: '#cfe8ff', pants: '#cfe8ff', shoes: '#cfe8ff', hair: ['#5a3a22', '#222222', '#e8e8e8', '#8a5a2a', '#a4262c'][i], name: d.name, color: '#b8ffd0', y: 2.5 });
    const [x, z] = d.at; q.g.position.set(x, 0, z); scene.add(q.g);
    const rig = new THREE.Group(); rig.position.set(x, 0, z); scene.add(rig);
    if (i === 0) { put(rig, box(.9, .5, .9), steel, 0, .25, 0); put(rig, box(1.2, .8, .12), std('#101014'), 0, 1.3, 1.6); put(rig, box(1, .62, .02), new THREE.MeshBasicMaterial({ color: '#7ad9ff' }), 0, 1.3, 1.52); q.g.position.y = -.3; q.legs.forEach((l) => (l.rotation.x = -1.4)); }
    if (i === 1) { q.head.scale.set(3.4, 3.6, 3.4); q.head.position.y = 2.15; put(rig, tube(.3, .9), steel, .9, .45, 0); put(rig, tube(.025, 1.6), std('#222222'), .5, 1.3, 0).rotation.z = .8; }
    if (i === 2) { put(q.body, new THREE.ConeGeometry(.09, .24, 8), std('#ffaa20'), 0, 1.71, .24).rotation.x = Math.PI / 2; for (let k = 0; k < 5; k++) put(q.body, ball(.06), std('#e02f2f'), 0, 1.92 + (k % 2) * .05, -.1 + k * .05); for (let k = 0; k < 30; k++) put(q.body, ball(.07), std('#ffffff'), rr(-.28, .28), rr(.9, 1.4), rr(-.18, .18)); }
    if (i === 3) { put(rig, tube(.8, .25), steel, 0, .12, 0); q.g.position.y = .24; }
    if (i === 4) { put(rig, tube(.75, 2.9), green, 0, 1.45, 0).castShadow = false; put(rig, tube(.85, .2), steel, 0, .1, 0); put(rig, tube(.85, .2), steel, 0, 2.95, 0); }
    const it = act(x + (x < LAB.x ? 1.4 : x > LAB.x ? -1.4 : 0), 1.3, z - (x === LAB.x ? 1.4 : 0), `Free ${d.name.split(' · ')[1]}`, () => free(i), 2.4);
    return { d, q, rig, it, run: 0, i };
  });
  function free(i) {
    const s = st(); if (s.freed.includes(i)) return;
    s.freed.push(i); subjects[i].run = .001; audio.play('pickup'); bubble({ g: subjects[i].q.g }, 'FREE! Tell no one. Tell everyone.');
    if (s.freed.length === SUBJECTS.length && !s.paid) { s.paid = true; G.s.cash += 1500; audio.play('cash'); toast('All five are out. One of them grabbed the petty cash for you: +$1500.'); }
    else toast(`Freed ${s.freed.length}/${SUBJECTS.length}.`);
    save();
  }
  const doc = watcher(person({ shirt: '#f4f8f8', pants: '#3a4254', hair: '#dddddd', name: 'Dr. Bawabeh', color: '#ffd76a' }), 6, .5, [[-1400, -92], [-1400, -68]], 1.3);
  put(doc.fig.body, box(.3, .06, .03), steel, 0, 1.765, .148);

  /* everything resets once the restock timer runs out */
  let t = 0;
  function update(dt) {
    t += dt;
    const s = st(), here = inBaw(p.x, p.z), below = inLab(p);
    if (s.until && Date.now() > s.until) { s.until = 0; s.freed = []; s.paid = false; save(); }
    const near = below || inBaw(p.x, p.z, 60);

    /* loot only counts once you have walked it out; being whisked away loses it */
    if (S.loot && !here && !below) {
      if (S.wasIn && S.prev.distanceTo(p) < 6) { G.s.cash += S.loot; s.until = Date.now() + RESTOCK; audio.play('cash'); toast(`You robbed the Bawabehs. +$${S.loot}. They restock in ten minutes.`); S.loot = 0; S.vault = false; S.code = newCode(); save(); }
      else { toast('You dropped the gold somewhere on the way.'); S.loot = 0; }
    }
    S.wasIn = here || below; S.prev.copy(p);
    if (!S.told && !here && flatDist(124, 90) < 12) { S.told = true; toast('Bawabeh House. Stay out of the yellow cones, crouch (C) to be harder to see. Gate is locked; the side door has a cheap lock.'); }

    /* moving doors */
    S.gate = Math.max(0, S.gate - dt); S.service = Math.max(0, S.service - dt);
    const gk = gate[0]; gk.open = Math.max(0, Math.min(1, (gk.open || 0) + (S.gate > 0 ? dt : -dt) * 1.4));
    gate.forEach((l) => (l.g.position.x = 124 + l.k * (2 + gk.open * 3.8))); shut(gateSolid, gk.open > .5, 3.4);
    service.position.z = 119 + (S.service > 0 ? 2.05 : 0); shut(serviceSolid, S.service > 0, 3.4); pickIt.off = S.service > 0;
    vault.position.x = 117.5 - (S.vault ? 2.9 : 0); vault.rotation.z = S.vault ? 1.9 : 0; shut(vaultSolid, S.vault, 3.1);

    if (!near) { hud.style.display = 'none'; S.det = 0; S.alarm = 0; S.pick = null; return; }

    /* lasers */
    for (const l of lasers) {
      l.on = l.kind !== 'blink' || t % 3.6 < 2.2; l.g.visible = l.on;
      if (!l.on || !here || p.x < 121 || p.x > 127 || Math.abs(p.z - (l.last ?? p.z)) > 1.5 || Math.sign(p.z - l.z) === Math.sign((l.last ?? p.z) - l.z)) { l.last = p.z; continue; }
      l.last = p.z;
      const hit = l.kind === 'low' ? p.y < .34 : l.kind === 'high' ? !crouching() && p.y < 1.3 : p.y < 1.4;
      if (hit) raise('You broke a laser.');
    }

    /* who can see you */
    let seen = 0;
    const sneaky = crouching() ? .65 : 1;
    const looks = (x, z, a, R, half) => {
      const d = flatDist(x, z); if (p.y > 3.5 || d > R * sneaky) return false;
      let off = Math.atan2(p.x - x, p.z - z) - a; off = Math.atan2(Math.sin(off), Math.cos(off));
      return (Math.abs(off) < half || d < 1.1) && seeThrough(x, z);
    };
    for (const w of eyes) {
      const g = w.fig.g, inside = w === doc ? below : here;
      let moving = false;
      if (S.alarm && inside && !w.path.every((q) => q === w.home && !w.speed)) {
        const d = flatDist(g.position.x, g.position.z), step = 4.4 * dt;
        w.a = Math.atan2(p.x - g.position.x, p.z - g.position.z);
        for (const [sx, sz] of [[Math.sin(w.a) * step, 0], [0, Math.cos(w.a) * step]]) if (d > .9 && !hits(g.position.x + sx, g.position.z + sz, .25, .4, 1.6).length) { g.position.x += sx; g.position.z += sz; moving = true; }
        if (d < 1.15 && Math.abs(p.y - g.position.y) < 1.6 && w.name !== 'gran') return thrown();
      } else if (w.path.length > 1) {
        const [tx, tz] = w.path[w.to], dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz), step = w.speed * dt;
        if (d <= step) { g.position.x = tx; g.position.z = tz; w.to = (w.to + 1) % w.path.length; }
        else { g.position.x += dx / d * step; g.position.z += dz / d * step; w.a = Math.atan2(dx, dz); moving = true; }
      } else if (!S.alarm && (g.position.x !== w.home[0] || g.position.z !== w.home[1])) g.position.set(w.home[0], 0, w.home[1]);
      g.rotation.y = w.a; swing(w.fig, t, moving, .7, 7);
      const sees = inside && looks(g.position.x, g.position.z, w.a, w.R, w.half);
      if (sees) seen = Math.max(seen, 1 / (w.R > 6 ? .85 : 1.1));
      w.cone.position.set(g.position.x, .07, g.position.z); w.cone.rotation.y = w.a; w.cone.material.color.set(sees || S.alarm ? '#ff3030' : '#ffe066');
    }
    for (const c of cams) {
      c.a = c.base + Math.sin(t * .8 + c.x) * .85; c.head.rotation.y = c.a; c.cone.rotation.y = c.a;
      const sees = here && looks(c.x, c.z, c.a, c.R, c.half);
      if (sees) seen = Math.max(seen, .8);
      c.cone.material.color.set(sees || S.alarm ? '#ff3030' : '#ffe066');
    }
    /* grandma sleeps lightly */
    if (here && flatDist(127, 138.5) < 3.6 && !crouching()) raise('Grandma woke up.');
    if (here && (snore -= dt) <= 0 && flatDist(127, 138.5) < 12) { snore = 3.5; bubble({ g: gran.g }, S.alarm ? 'MY PEARLS!' : 'zzz…'); }

    S.det = Math.max(0, Math.min(1, S.det + (seen ? seen * (crouching() ? .55 : 1) * dt : -dt * .7)));
    if (S.det >= 1 && !S.alarm && (here || below)) raise('You were spotted.');
    if (S.alarm) { S.calm = here || below ? (seen ? 0 : S.calm + dt) : S.calm + dt * 5; if (S.calm > 20) { S.alarm = 0; S.det = 0; toast('The alarm winds down.'); } }

    /* basement animations */
    for (const u of subjects) {
      const gone = s.freed.includes(u.i);
      u.it.off = gone;
      if (u.run > 0 && u.run < 3) { u.run += dt; u.q.g.position.z -= dt * 6; u.q.g.rotation.y = Math.PI; u.q.g.position.y = 0; u.q.head.scale.setScalar(1); u.q.head.position.y = 1.73; swing(u.q, t, true, 1, 14); continue; }
      u.q.g.visible = !gone;
      if (gone) continue;
      if (u.q.g.position.z !== u.d.at[1]) { u.run = 0; u.q.g.position.set(u.d.at[0], u.i === 0 ? -.3 : u.i === 3 ? .24 : 0, u.d.at[1]); if (u.i === 1) { u.q.head.scale.set(3.4, 3.6, 3.4); u.q.head.position.y = 2.15; } }
      u.q.g.rotation.y = u.i === 3 ? t * 7 : 0;
      if (u.i === 1) u.q.body.position.y = .25 + Math.sin(t * 1.4) * .2;
      if (u.i === 4) u.q.body.position.y = .25 + Math.sin(t * 1.1) * .15;
      if (u.i === 2) u.q.arms.forEach((a, k) => (a.rotation.z = (k ? 1 : -1) * Math.abs(Math.sin(t * 9)) * 1.3));
      if (below && flatDist(u.d.at[0], u.d.at[1]) < 5 && (u.talk = (u.talk ?? rr(0, 3)) - dt) <= 0) { u.talk = rr(5, 9); bubble({ g: u.q.g }, pick(u.d.lines)); }
    }

    /* what is on screen */
    if (S.pick) { S.pick.t += dt; if (flatDist(145.9, 119) > 2.8) S.pick = null; }
    if (S.pick) {
      const m = .5 + .5 * Math.sin(S.pick.t * (2.6 + S.pick.pin * .9)), w = .24 - S.pick.pin * .04;
      hud.style.display = ''; hT.textContent = `LOCK PICK · pin ${S.pick.pin + 1}/3`; hZ.style.left = (50 - w * 50) + '%'; hZ.style.width = w * 100 + '%';
      hF.style.cssText = `position:absolute;top:0;bottom:0;width:4px;left:calc(${m * 100}% - 2px);background:#fff`;
    } else if (S.alarm || S.det > .02) {
      hud.style.display = ''; hT.textContent = S.alarm ? '🚨 ALARM · get out!' : '👁 you are being seen'; hZ.style.width = '0';
      hF.style.cssText = `position:absolute;top:0;bottom:0;left:0;width:${S.det * 100}%;background:${S.det > .6 ? '#ff3040' : '#ffd23f'}`;
    } else hud.style.display = 'none';
    if (p.x < -1000 === false) for (const c of cams) c.head.visible = true;
  }

  function cancel() { reset(); hud.style.display = 'none'; }
  function chips() {
    const s = st(), out = [];
    if (S.loot) out.push(`Get $${S.loot} in gold outside Bawabeh's walls`);
    if (s.freed.length && s.freed.length < SUBJECTS.length) out.push(`Test subjects freed ${s.freed.length}/${SUBJECTS.length}`);
    return out;
  }
  const marks = () => [{ x: 124, z: 90, ch: 'H', color: '#ffd76a', label: 'Bawabeh House' }];
  const figures = [...eyes.map((w) => w.fig), gran, ...subjects.map((u) => u.q)].map((q) => ({ parent: q.body, y: .9, z: -.22 }));
  return { update, cancel, chips, marks, figures, S, eyes, cams, lasers, subjects };
}
