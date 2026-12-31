import { creature } from './creatures.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G, V, rnd, rr, pick } from './util.js';
import { height } from './world.js';

const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
function part(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const mesh = (parts) => { const m = new THREE.Mesh(mergeGeometries(parts), material); m.castShadow = true; return m; };
const cap = (r, l, x, y, z, c) => part(new THREE.CapsuleGeometry(r, l, 4, 10).translate(x, y, z), c);
const ball = (r, x, y, z, c, sy = 1) => part(new THREE.SphereGeometry(r, 14, 10).scale(1, sy, 1).translate(x, y, z), c);
const cyl = (rt, rb, h, x, y, z, c) => part(new THREE.CylinderGeometry(rt, rb, h, 14, 1, true).translate(x, y, z), c);
const bx = (w, h, d, x, y, z, c) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

const SKIN = ['#f1c7a5', '#d9a07a', '#b97a55', '#8d5a3b', '#60402c', '#eab896'];
const HAIR = ['#141010', '#3a2415', '#7a4a22', '#c9a05a', '#8a8a8a', '#a8322a', '#2a4a8a'];
const SHIRT = ['#c0392b', '#2980b9', '#27ae60', '#8e44ad', '#e67e22', '#ecf0f1', '#2c3e50', '#f1c40f', '#16a085', '#d35480', '#222222'];
const PANTS = ['#1f2a44', '#222', '#5b4a35', '#3b3f46', '#6b7a8f', '#2e3b2e'];
export function figure(role, rand = rnd) {
  const choose = (l) => l[Math.floor(rand() * l.length)], between = (a, b) => a + rand() * (b - a);
  const skin = choose(SKIN), hair = choose(HAIR), uni = { guard: '#10141c', bouncer: '#0c0c0e', cook: '#f0f0ee', pharmacist: '#f4f8f8', lifeguard: '#d62828', dealer: '#2b2b30', bartender: '#15151a', cop: '#1d2f63', inmate: '#ff6a13', judge: '#0b0b10' };
  const shirt = uni[role] || choose(SHIRT), pants = role === 'inmate' ? '#d8560c' : role === 'judge' ? '#0b0b10' : choose(PANTS);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const big = role === 'bouncer' ? 1.3 : 1;
  const parts = [cap(.19 * big, .36, 0, 1.2, 0, shirt), bx(.34 * big, .16, .22, 0, .92, 0, pants), cap(.055, .06, 0, 1.55, 0, skin), ball(.145, 0, 1.72, 0, skin, 1.12),
    ball(.016, -.05, 1.74, .135, '#111'), ball(.016, .05, 1.74, .135, '#111'), bx(.03, .05, .04, 0, 1.7, .145, skin), bx(.07, .012, .012, 0, 1.645, .136, '#7a3b3b')];
  let style = Math.floor(rand() * 4);
  if (role === 'cop') style = -1; /* uniform cap only */
  if (role === 'judge') style = 1;   /* long hair */
  if (style === 0) parts.push(part(new THREE.SphereGeometry(.158, 14, 8, 0, 7, 0, 1.35).translate(0, 1.745, -.012), hair));
  if (style === 1) parts.push(part(new THREE.SphereGeometry(.162, 14, 10, 0, 7, 0, 1.3).translate(0, 1.745, -.012), hair), bx(.27, .34, .09, 0, 1.61, -.11, hair));
  if (style === 2) parts.push(part(new THREE.CylinderGeometry(.152, .158, .09, 14).translate(0, 1.85, 0), choose(SHIRT)), bx(.2, .02, .13, 0, 1.82, .17, '#181818'));
  if (style === 3) parts.push(ball(.17, 0, 1.82, -.03, hair, .85));
  if (role === 'dealer') parts.push(cyl(.21 * big, .34, .95, 0, .98, -.02, '#3a3228'), cyl(.27, .27, .025, 0, 1.84, 0, '#1a1712'), cyl(.15, .17, .15, 0, 1.91, 0, '#1a1712'), bx(.2, .05, .01, 0, 1.745, .15, '#050505'));
  if (role === 'cop') parts.push(...uniform());
  if (role === 'guard' || role === 'bouncer') parts.push(bx(.2, .05, .01, 0, 1.745, .15, '#050505'), bx(.08, .06, .01, .09, 1.36, .2 * big, '#d9b44a'));
  if (role === 'clerk' || role === 'cook' || role === 'bartender') parts.push(bx(.3, .5, .02, 0, 1.06, .2, role === 'clerk' ? '#2f6f5e' : '#7a1f2a'));
  if (role === 'judge') parts.push(cyl(.2, .34, .62, 0, .98, -.02, '#0b0b10'), bx(.11, .2, .02, 0, 1.4, .19, '#f4f4f0'), bx(.075, .045, .012, -.052, 1.74, .15, '#c9a23a'), bx(.075, .045, .012, .052, 1.74, .15, '#c9a23a'), bx(.075, .016, .014, 0, 1.645, .14, '#b01e3c'));
  body.add(mesh(parts));
  const limb = (x, y, parts) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(mesh(parts)); body.add(p); return p; };
  const cop = role === 'cop';
  const arms = [-1, 1].map((s) => limb(s * .255 * big, 1.4, [cap(.06, .2, 0, -.14, 0, shirt), cap(.045, .24, 0, -.42, 0, cop ? shirt : skin), ball(.055, 0, -.6, 0, skin),
    ...(cop ? [bx(.015, .11, .09, s * .062, -.1, 0, '#ffd23f'), bx(.018, .075, .06, s * .064, -.1, 0, '#1d2f63'), cyl(.05, .05, .035, 0, -.54, 0, '#0a0f22')] : [])]));
  const legs = [-1, 1].map((s) => limb(s * .1, .9, [cap(.085, .64, 0, -.4, 0, cop ? '#121a33' : pants), bx(.14, .1, .27, 0, -.84, .05, cop ? '#0b0b0d' : choose(['#eee', '#111', '#5a3a22'])),
    ...(cop ? [bx(.012, .66, .03, s * .086, -.4, 0, '#c9a227'), cyl(.095, .09, .16, 0, -.73, 0, '#0b0b0d')] : [])]));
  const s = role === 'audience' ? .95 : between(.93, 1.08); g.scale.set(s, s, s);
  return { g, body, arms, legs, flash: cop ? beacons(g, body) : undefined };
}

/* police: peaked cap, shades, badge, tie, radio and a loaded duty belt */
function star(r, x, y, z) {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  return part(new THREE.ShapeGeometry(s).translate(x, y, z), '#ffd23f');
}
function uniform() {
  const navy = '#121a33', black = '#0b0b0d', gold = '#ffd23f';
  const lid = (rt, rb, h, y, c) => part(new THREE.CylinderGeometry(rt, rb, h, 18).translate(0, y, 0), c);
  return [
    lid(.2, .16, .085, 1.915, navy), lid(.163, .163, .045, 1.853, black), bx(.22, .018, .13, 0, 1.832, .175, black), star(.038, 0, 1.895, .186),
    bx(.21, .048, .016, 0, 1.745, .152, '#050505'), bx(.012, .012, .012, 0, 1.755, .162, gold),
    bx(.07, .035, .03, -.055, 1.505, .155, '#1d2f63'), bx(.07, .035, .03, .055, 1.505, .155, '#1d2f63'), bx(.042, .27, .012, 0, 1.35, .192, black),
    star(.045, .095, 1.31, .2), bx(.075, .02, .012, -.095, 1.31, .185, gold),
    bx(.065, .095, .045, -.19, 1.47, .12, black), cyl(.006, .006, .09, -.21, 1.56, .12, black),
    bx(.37, .075, .25, 0, .99, 0, black), bx(.075, .055, .012, 0, .99, .13, gold),
    bx(.075, .17, .11, .205, .91, .0, black), bx(.05, .07, .06, .215, 1.03, .02, '#222'), bx(.07, .09, .05, -.14, .97, .13, black), bx(.035, .3, .035, -.205, .84, -.03, black),
  ];
}
let policeText, glowTex;
function beacons(g, body) {
  if (!policeText) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.font = '900 62px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', 128, 40, 248);
    policeText = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: '#e8ecf5' });
    const k = document.createElement('canvas'); k.width = k.height = 64; const y = k.getContext('2d'), grad = y.createRadialGradient(32, 32, 1, 32, 32, 31);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(.25, 'rgba(255,255,255,.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = grad; y.fillRect(0, 0, 64, 64);
    glowTex = new THREE.CanvasTexture(k);
  }
  const word = (w, h, yy, z, r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), policeText); m.position.set(0, yy, z); m.rotation.y = r; body.add(m); };
  word(.23, .065, 1.185, .197, 0); word(.34, .1, 1.3, -.196, Math.PI);
  /* [0] is red, on their right; [1] is blue, on their left */
  const sides = ['#ff1d25', '#1f5bff'].map((color, i) => {
    const s = i ? 1 : -1, lamp = new THREE.MeshBasicMaterial({ color, toneMapped: false }), glow = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const sprites = [];
    for (const [px, py, pz, w, h, d, size] of [[.095, 1.415, .19, .075, .05, .04, .7], [.095, 1.415, -.19, .075, .05, .04, .7], [.2, 1.575, 0, .08, .05, .09, .62]]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lamp); box.position.set(s * px, py, pz); body.add(box);
      const sp = new THREE.Sprite(glow); sp.position.set(s * px, py, pz + Math.sign(pz) * .05); sp.scale.setScalar(size); body.add(sp); sprites.push(sp);
    }
    return { lamp, glow, sprites, full: new THREE.Color(color) };
  });
  /* red then blue; quicker during a chase, but always under three flashes a second */
  return (t, chasing) => {
    const on = Math.floor(t * (chasing ? 5 : 3)) % 2;
    sides.forEach((s, i) => { const lit = i === on; s.lamp.color.copy(s.full).multiplyScalar(lit ? 1.6 : .2); s.sprites.forEach((sp) => (sp.visible = lit)); });
  };
}

export const NODES = {}; const EDGES = {};
const node = (id, x, z) => { NODES[id] = [x, z]; EDGES[id] = []; return id; };
const link = (a, b) => { EDGES[a].push(b); EDGES[b].push(a); };
function buildGraph() {
  const chain = (ids) => ids.forEach((id, i) => i && link(ids[i - 1], id));
  const N = [-106, -88, -74, -52, -36, -24, -8, 12, 28, 46, 52, 68, 86, 112].map((x) => node('n' + x, x, -7.2));
  const S = [-106, -88, -74, -52, -44, -24, -4, 22, 46, 52, 68, 82, 112].map((x) => node('s' + x, x, 7.2));
  chain(N); chain(S);
  for (const x of [-106, -52, 52, 112]) link('n' + x, 's' + x);
  const door = (name, from, pts) => { let prev = from; pts.forEach(([x, z], i) => { const id = node(name + (i === pts.length - 1 ? '' : i), x, z); link(prev, id); prev = id; }); };
  door('quik', 'n-8', [[-8, -10], [-8, -13.5]]); door('smoke', 'n12', [[12, -10], [12, -13.5]]); door('liquor', 'n28', [[28, -10], [28, -13.5]]);
  door('pharm', 'n46', [[46, -10], [46, -13.5]]); door('cinema', 'n-36', [[-36, -10], [-36, -15]]); door('disp', 's-44', [[-44, 10], [-44, 13]]);
  door('diner', 's-24', [[-24, 10], [-24, 15]]); door('pawn', 's-4', [[-4, 10], [-4, 14]]); door('club', 's46', [[46, 10], [46, 17]]);
  door('park', 's22', [[22, 11], [22, 17]]); door('college', 'n-8', [[3, -7.4], [3, -50], [0, -60], [0, -68], [0, -70]]);
  door('street', 's-52', [[-54, 9], [-54, 55], [-20, 55]]); door('house', 'street', [[4, 55]]); door('far', 'house', [[36, 55]]);
  door('beach', 's112', [[126, 9], [138, 26]]);
  door('ave', 's112', [[102, 12], [102, 38], [120, 38], [145, 38]]);
  door('lots', 'ave1', [[102, 70], [120, 70], [145, 70]]);
  door('camp', 's-106', [[-118, 3], [-132, 7], [-147, 45]]);
}
export function route(from, to) {
  const q = [from], prev = { [from]: null };
  while (q.length) { const c = q.shift(); if (c === to) break; for (const n of EDGES[c]) if (!(n in prev)) { prev[n] = c; q.push(n); } }
  const path = []; for (let c = to; c && c !== from; c = prev[c]) path.unshift(c);
  return path;
}

const WANDERERS = [
  ['pickle', 'Dill Murray', 'n-24', ['I have been in a jar for nine years. It was fine.', 'Do I seem sour to you?', 'The pavement is humming in B flat.']],
  ['disco', 'DJ Orbit', 's22', ['Every reflection of you is dancing but you.', 'The night is a circle. I checked.', 'My head weighs exactly one party.']],
  ['cone', 'The Cone Prophet', 's-24', ['Slow down. The road ahead is also behind.', 'I have seen Thursday. Do not go.', 'All lanes merge eventually.']],
  ['rock', 'Pebbles Jr.', 'n46', ['Dad says I am a chip off him. Literally.', 'Bawk.', 'Someone drew this face on me and now I have opinions.']],
];
const NAMES = ['Ava', 'Marco', 'Priya', 'Jonah', 'Lena', 'Dre', 'Sasha', 'Omar', 'Bex', 'Teddy', 'Inez', 'Kofi', 'Ruby', 'Lou', 'Nina', 'Cal', 'Yuki', 'Hal', 'Mira', 'Zed'];
export const PERSONA = {
  cop: ['Move along.', 'Keep it legal out here.', 'I have had a long shift. Do not make it longer.', 'Seen a man selling socks from a trunk? Asking for work.'],
  friendly: ['Beautiful night to be out, huh?', 'The diner on Main does a burger that fixes anything.', 'You look like you could use a water.', 'Have you seen the fountain at night? Worth it.'],
  grumpy: ['What.', 'This town got loud.', 'Parking behind the stores is a joke.', 'I have somewhere to be.'],
  chatty: ['Did you hear? Somebody has been hiding old mixtapes all over town.', 'My cousin swears the radio tower still broadcasts.', 'Sal at the pawn shop will buy literally anything.', 'The bouncer at Velvet Room turns away anyone too far gone.'],
  chill: ['Just vibing.', 'The lake is real quiet this time of year.', 'No rush, no rush.', 'Catch a movie, clear your head.'],
  nosy: ['So what have you got in those pockets?', 'I saw someone slip behind the club after dark.', 'You new here? I know everyone.', 'People walk into that forest and come back… different.'],
  paranoid: ['Did you see a police car? No? Good.', "Don't talk so loud.", 'That lamp post has been watching me.', 'I never go past the lake. There are stones arranged in a circle.'],
  online: ['No cap, this town is lowkey mid.', 'Bro, the fountain has mad rizz.', "I'm locked in. Aura plus a thousand.", 'That blinker was NOT very demure.', 'Delulu is the solulu, fr fr.', "It's giving main character.", 'Skibidi. That is my whole statement.', 'Chat, is this real?'],
  snacker: ['Family bucket for one. I am built different.', 'Three energy drinks in and I can hear colours.', 'The diner added nacho cheese to the milkshake. Peak.', 'This burger has a second burger inside it.', 'Water? Never heard of her.', 'I only eat things that come in a bag.', 'Triple cheese, extra sludge, diet soda. Balance.'],
};
export const BARKS = {
  online: ['No cap.', 'Sheeesh!', 'W rizz.', 'Lowkey mid.', 'Aura +1000', 'Bet.', 'Ate that.'],
  snacker: ['*slurp*', '*crunch crunch*', 'Mmm, neon cheese.', 'Who wants fries?', 'Supersize it!'],
};
/* a cup, a burger or a box of fries in the right hand */
function snack() {
  const g = new THREE.Group(), add = (geo, color, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: .7 })); o.position.set(x, y, z); g.add(o); };
  const kind = Math.floor(rnd() * 3);
  if (kind === 0) { add(new THREE.CylinderGeometry(.065, .045, .19, 12), '#d7263d', 0, .04); add(new THREE.CylinderGeometry(.068, .068, .015, 12), '#f4f4f4', 0, .14); add(new THREE.CylinderGeometry(.008, .008, .12, 6), '#ffd23f', .015, .2); }
  if (kind === 1) { for (const [c, y, h, r] of [['#d99a4e', 0, .035, .085], ['#3f8a3a', .025, .012, .095], ['#5a2f1a', .045, .03, .09], ['#ffc52e', .065, .01, .092], ['#d99a4e', .09, .04, .085]]) add(new THREE.CylinderGeometry(r * (y > .08 ? .7 : 1), r, h, 14), c, 0, y); }
  if (kind === 2) { add(new THREE.BoxGeometry(.11, .1, .05), '#d7263d', 0, .02); for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(.012, .1 + rnd() * .05, .012), '#ffd23f', -.042 + i * .0105, .1, (i % 3 - 1) * .012); }
  g.position.set(0, -.6, .06); return g;
}
const HINTS = ['Follow the trail west past the campsite. A ring of big stones hides something.', 'Nico hangs in the alley behind Velvet Room, but only after dark.', 'There is an old cabin northwest of the lake. Desk drawers, people forget things.', 'Check the very end of the pier.', 'The relay shed under the radio tower has a locker.', 'Fifteen names are floating around, look for the orange beams. Get every one of them. Trust me.', 'Deliveries from Rosie pay well if you need cash.'];
export const hint = () => pick(HINTS);

export function createNPCs(scene) {
  buildGraph();
  const ids = Object.keys(NODES);
  const spawn = (role, extra) => {
    const f = extra?.kind ? creature(extra.kind) : figure(role); scene.add(f.g);
    const n = { role, ...f, name: NAMES[G.npcs.length % NAMES.length], persona: pick(Object.keys(PERSONA)), phase: rr(0, 9), bark: 0, ...extra };
    if (!extra?.fixed && !extra?.kind && role !== 'cop' && role !== 'dancer' && role !== 'audience' && (n.persona === 'snacker' || rnd() < .25)) f.arms[1].add(snack());
    G.npcs.push(n); return n;
  };
  for (const s of G.staff) {
    const n = spawn(s.role, { fixed: true, night: s.night, sit: s.sit, shop: s.shop, quest: s.quest, kind: s.kind, lines: s.lines, tag: s.tag, onTalk: s.onTalk, lift: s.lift });
    if (s.name) { n.name = s.name; n.named = true; }
    if (s.tough) n.named = true;
    n.g.position.copy(s.pos); n.g.rotation.y = s.yaw; n.home = s.yaw;
  }
  for (let i = 0; i < 40; i++) {
    const start = pick(ids), n = spawn('walker', { node: start, path: [], wait: rr(0, 5), speed: rr(1.1, 1.7) });
    n.g.position.set(NODES[start][0], 0, NODES[start][1]); n.off = [rr(-.6, .6), rr(-.6, .6)];
  }
  ['n-74', 'n12', 's22', 's82', 's-24', 'n86'].forEach((start, i) => {
    const n = spawn('cop', { node: start, path: [], wait: rr(0, 3), speed: 1.4, persona: 'cop', off: [rr(-.4, .4), rr(-.4, .4)] });
    n.name = `Officer ${['Brandt', 'Okoye', 'Reyes', 'Kowalski', 'Haas', 'Lin'][i]}`; n.g.position.set(NODES[start][0], 0, NODES[start][1]);
  });
  for (const [kind, name, start, lines] of WANDERERS) {
    const n = spawn('weirdo', { kind, lines, persona: 'weird', node: start, path: [], wait: rr(0, 3), speed: rr(.9, 1.4), off: [rr(-.6, .6), rr(-.6, .6)] });
    n.name = name; n.g.position.set(NODES[start][0], 0, NODES[start][1]);
  }
}

const BEAT = ['n-88', 'n-52', 'n-24', 'n12', 'n46', 'n86', 's-74', 's-24', 's22', 's52', 's82', 'park', 'disp', 'club'];
/* someone who was killed turns up again on a pavement well away from you */
export function comeBack(n, from) {
  if (n.fixed || !n.node) return;
  const far = Object.keys(NODES).filter((id) => Math.hypot(NODES[id][0] - from.x, NODES[id][1] - from.z) > 45), id = far.length ? pick(far) : n.node;
  n.node = id; n.path = []; n.wait = 1; n.g.position.set(NODES[id][0], height(...NODES[id]), NODES[id][1]);
}
export function nearestNode(x, z) { return Object.keys(NODES).reduce((a, b) => (Math.hypot(NODES[b][0] - x, NODES[b][1] - z) < Math.hypot(NODES[a][0] - x, NODES[a][1] - z) ? b : a)); }
function goal(hour) {
  const night = hour >= 20 || hour < 6;
  if (rnd() < .3) return pick(Object.keys(NODES));
  return pick(night ? ['club', 'club', 'beach', 'cinema', 'street', 'far', 'liquor', 'quik', 'ave', 'ave2', 'lots'] : ['college', 'college', 'park', 'park', 'diner', 'quik', 'smoke', 'disp', 'cinema', 'beach', 'camp', 'pawn', 'pharm', 'street', 'ave', 'ave2', 'lots', 'lots1']);
}

export function updateNPCs(dt, t) {
  const p = G.player.pos, hour = G.time / 60 % 24, isNight = hour >= 20 || hour < 6;
  for (const n of G.npcs) {
    const pos = n.g.position, dist = Math.hypot(pos.x - p.x, pos.z - p.z);
    n.g.visible = dist < 70 && (!n.night || isNight) && !n.gone;
    let moving = !!(n.chase && n.running);
    if (!n.fixed && !n.talking && !n.chase && !n.down && !n.angry && !n.scared) {
      if (n.wait > 0) n.wait -= dt;
      else if (!n.path.length) { n.path = route(n.node, n.role === 'cop' ? pick(BEAT) : goal(hour)); if (!n.path.length) n.wait = 2; }
      else {
        const [tx, tz] = NODES[n.path[0]], x = tx + n.off[0], z = tz + n.off[1], dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz);
        const step = n.speed * (G.rain ? 1.35 : 1) * dt;
        const blocked = dist < 1.1 && (p.x - pos.x) * dx + (p.z - pos.z) * dz > 0;
        if (d <= step + .05) { n.node = n.path.shift(); if (!n.path.length) n.wait = rr(5, 18); }
        else if (!blocked) { pos.x += dx / d * step; pos.z += dz / d * step; moving = true; let a = Math.atan2(dx, dz) - n.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); n.g.rotation.y += a * Math.min(1, dt * 8); }
        pos.y = height(pos.x, pos.z);
      }
    }
    if (!n.g.visible) continue;
    n.flash?.(t + n.phase, n.chase);
    if (dist > 45 || n.down > 0) continue; /* too far to read a pose, or flat on the floor */
    if (dist < 2.2 && !n.sit && n.role !== 'dancer') { let a = Math.atan2(p.x - pos.x, p.z - pos.z) - n.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (!moving) n.g.rotation.y += a * Math.min(1, dt * 4); }
    else if (n.fixed && !moving) n.g.rotation.y += (n.home - n.g.rotation.y) * Math.min(1, dt * 2);
    const w = t * 6 * (n.speed || 1) * .75 + n.phase, [al, ar] = n.arms, [ll, lr] = n.legs;
    al.rotation.set(0, 0, -.06); ar.rotation.set(0, 0, .06); n.body.position.y = Math.sin(t * 1.6 + n.phase) * .006; n.body.rotation.y = 0;
    ll.rotation.x = lr.rotation.x = 0;
    if (moving) { ll.rotation.x = Math.sin(w) * .55; lr.rotation.x = -ll.rotation.x; al.rotation.x = -ll.rotation.x * .8; ar.rotation.x = ll.rotation.x * .8; n.body.position.y = Math.abs(Math.cos(w)) * .04; }
    else if (n.sit) { ll.rotation.x = lr.rotation.x = -1.5; al.rotation.x = ar.rotation.x = -.5; n.body.position.y = -.32; }
    else if (n.role === 'dancer') { const b = t * 13 + n.phase; n.body.position.y = Math.abs(Math.sin(b / 2)) * .09; al.rotation.z = -1.6 - Math.sin(b / 2 + 1) * .9; ar.rotation.z = 1.6 + Math.sin(b / 2 + 2.4) * .9; al.rotation.x = Math.sin(b / 4) * .6; n.body.rotation.y = Math.sin(t * 2 + n.phase) * .7; ll.rotation.x = Math.max(0, Math.sin(b / 2)) * -.25; lr.rotation.x = Math.max(0, -Math.sin(b / 2)) * -.25; }
    else if (n.role === 'dj') { ar.rotation.x = -1 + Math.sin(t * 8) * .12; al.rotation.x = -1; n.body.position.y = Math.abs(Math.sin(t * 6.5)) * .04; }
    else if (n.role === 'bouncer' || n.role === 'guard') { al.rotation.x = ar.rotation.x = -.35; al.rotation.z = .25; ar.rotation.z = -.25; }
    if (n.lift) n.body.position.y += n.lift;   // up on a platform
    if (n.float) n.body.position.y += n.float + Math.sin(t * 1.8 + n.phase) * .1;
    n.anim?.(t);
    // reactions to the player
    n.bark -= dt;
    if (dist < 4 && n.bark <= 0 && !n.talking && n.role !== 'audience') {
      const line = n.lines ? (Math.random() < .6 ? pick(n.lines) : null) : G.api.reaction(n);
      n.bark = line ? rr(12, 25) : 4;
      if (line) G.api.bubble(n, line);
    }
  }
}
