/* THE GULAG. One life. Elimination 1v1 / 2v2 / 3v3 against people or bots, or the Gauntlet: waves of
   things that want you dead, with a boss every fifth one. Run out of health and you are back in the real world.
   Online matches run between the players' own browsers over the relay the world already has: each player keeps
   their own health and says when they die. Nothing in your pockets is used or lost in here. */
import * as THREE from 'three';
import { G, V, clamp, rr, pick, Frame, textPlane } from './util.js';
import { figure } from './npc.js';
import { creature } from './creatures.js';
import { HALF, MAPS, buildArena, animateArena } from './gulag-maps.js';

export { MAPS };
export const GATE = { x: 58, z: -31 };
const COLORS = ['#2fa8ff', '#ff4d5e'], MAXHP = 150, MAXARMOR = 100, VERSION = 2;
export const GUNS = {
  zapper: { n: 1, name: 'Zapper', color: '#59d0ff', dmg: 24, rate: .24, mag: 14, reload: .9, spread: .006, range: 110, reserve: Infinity, sfx: 'laser' },
  hose: { n: 2, name: 'Bee Hose', color: '#ffd23f', dmg: 11, rate: .085, mag: 40, reload: 1.5, spread: .03, range: 80, reserve: 160, auto: true, sfx: 'gun' },
  broom: { n: 3, name: 'Boom Broom', color: '#ff9a2e', dmg: 11, rate: .75, mag: 6, reload: 1.8, spread: .085, range: 34, reserve: 24, pellets: 9, sfx: 'shotgun' },
  noodle: { n: 4, name: 'Long Noodle', color: '#b58bff', dmg: 90, rate: 1.1, mag: 5, reload: 2, spread: .001, range: 220, reserve: 15, zoom: 45, sfx: 'zapped' },
  soup: { n: 5, name: 'Soup Launcher', color: '#7cff6b', dmg: 110, rate: 1, mag: 3, reload: 2.2, spread: .004, range: 130, reserve: 9, rocket: 42, sfx: 'whoosh' },
};
const FIST = { dmg: 30, rate: .34, range: 3.1 };
const LOOT = {
  health: { name: 'Meat Pie', color: '#ff5a6e', text: '+60 health.' },
  armor: { name: 'Tank Syrup', color: '#59d0ff', text: '+60 armor.' },
  ammo: { name: 'Bullet Salad', color: '#e8e8e8', text: 'Ammo and bombs topped up.' },
  turbo: { name: 'Rocket Sauce', color: '#ff9a2e', time: 12, text: 'Your legs are a blur.' },
  rage: { name: 'Rage Pop', color: '#ff2255', time: 10, text: 'Double damage.' },
  xray: { name: 'X-Ray Gum', color: '#7cff6b', time: 14, text: 'You can see them through the walls.' },
  ghost: { name: 'Ghost Mint', color: '#dcdcff', time: 9, text: 'Nobody can see you.' },
  moon: { name: 'Moon Drops', color: '#c58bff', time: 14, text: 'Moon jumps.' },
  vamp: { name: 'Leech Juice', color: '#b0103a', time: 12, text: 'Hurting them heals you.' },
};
const LOOT_ORDER = ['health', 'armor', 'ammo', 'turbo', 'health', 'rage', 'xray', 'ammo', 'ghost', 'armor', 'moon', 'vamp'];
const PERKS = [
  ['THICK SKIN', '+40 max health, fully healed', (M) => { M.maxhp += 40; M.self.hp = M.maxhp; }],
  ['HOT SAUCE', '+25% damage', (M) => { M.power *= 1.25; }],
  ['QUICK HANDS', 'Reload and fire 20% faster', (M) => { M.haste *= 1.2; }],
  ['VAMPIRE', 'Heal 6% of the damage you do', (M) => { M.leech += .06; }],
  ['DEEP POCKETS', 'Full ammo and 3 more bombs', (M) => { refill(M); M.bombs = Math.min(9, M.bombs + 3); }],
  ['SPRING SHOES', 'Run faster', (M) => { M.pace *= 1.12; }],
  ['ROLY POLY', 'Dash recharges twice as fast', (M) => { M.dashRate *= 2; }],
  ['IRON BUTT', '+100 armor', (M) => { M.armor = MAXARMOR; }],
  ['FREE SAMPLE', 'Get a random big gun', (M) => { give(M, pick(['broom', 'noodle', 'soup'])); }],
];
function refill(M) { for (const id in M.ammo) { M.ammo[id].mag = GUNS[id].mag; M.ammo[id].reserve = GUNS[id].reserve; } }
function give(M, id) { if (!M.ammo[id]) M.ammo[id] = { mag: GUNS[id].mag, reserve: GUNS[id].reserve }; else M.ammo[id].reserve = GUNS[id].reserve; }

/* the things you fight. hp, speed, damage, size, what they do */
const FOES = {
  grunt: { hp: 60, speed: 5.2, dmg: 13, size: 1, melee: 1.7, shirt: '#8ab81f', cry: ['graaah', 'gimme your shoes', 'i bite'] },
  gunner: { hp: 75, speed: 3.6, dmg: 11, size: 1, shoot: 1.7, shirt: '#8b2fd6', cry: ['pew', 'hold still', 'i practiced this'] },
  bomber: { hp: 40, speed: 7, dmg: 45, size: .8, boom: 2.4, shirt: '#ff2222', cry: ['HUG ME', 'tick tick', 'it is my birthday'] },
  floater: { hp: 55, speed: 3.4, dmg: 10, size: 2.2, shoot: 2.2, fly: 4.5, creature: 'eyeball', cry: ['i see you', 'blink'] },
  brute: { hp: 320, speed: 3.1, dmg: 30, size: 1.9, melee: 3.2, shirt: '#5a2b1a', cry: ['BIG HUG', 'me large'] },
  warden: { hp: 1400, speed: 2.7, dmg: 34, size: 3.6, melee: 5, shoot: 2.6, boss: true, shirt: '#111111', cry: ['NOBODY LEAVES', 'MY GULAG', 'DID YOU SIGN IN?'] },
};
const BOTS = ['Gary', 'Big Toe', 'Deb', 'Noodle', 'Crumb', 'Vlad'];
const GLITCHES = [['LOW GRAVITY', { moon: 1 }], ['MIRROR DIMENSION', { mirror: .6, hue: .4 }], ['EVERYTHING IS WIRE', { neon: .5 }], ['SOUP PHYSICS', { liquid: .55 }], ['THE WALLS ARE TIRED', { melt: .5 }], ['FISH EYE FRIDAY', { fish: .7, chr: .5 }], ['COLOUR OVERDOSE', { hue: 1, sat: .6 }]];

export function createGulag({ scene, handScene, camera, player: P, keys, look, ui, audio, net, addSolid, ground, hits, bubble, save, fade, teleport, busy, invite }) {
  let M = null, lobbies = new Map(), hosting = null, clock = 0, watch = null;
  const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
  const me = () => net.id || 'me';
  const touch = () => document.body.classList.contains('touch');

  /* ----- the gate by the parking lot ----- */
  const gate = new Frame(GATE.x, 0, GATE.z);
  for (const s of [-1, 1]) addSolid(gate.solid(s * 1.6, 1.6, 0, .5, 3.2, .7));
  const arch = new THREE.Group(); arch.position.set(GATE.x, 0, GATE.z); scene.add(arch);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3), flat('#b05cff', { transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })); sheet.position.y = 1.55; arch.add(sheet);
  for (const s of [-1.6, 1.6]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.5, 3.2, .7), new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: .7 })); post.position.set(s, 1.6, 0); arch.add(post); }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.9, .6, .8), flat('#14101f')); lintel.position.y = 3.4; arch.add(lintel);
  for (const s of [1, -1]) { const t = textPlane('THE GULAG', { w: 3.4, h: .55, color: '#ff4d5e' }); t.position.set(0, 3.4, s * .42); t.rotation.y = s > 0 ? 0 : Math.PI; arch.add(t); }
  gate.use(0, 1.2, 0, 'Enter the Gulag (one life)', () => menu(), 3);

  const arenas = {};
  for (const key in MAPS) arenas[key] = buildArena(key, scene, addSolid);

  /* ----- the guns you see in your hands ----- */
  const views = {}, mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, ...o });
  for (const id in GUNS) {
    const g = new THREE.Group(), body = mat('#23252e'), skin = mat('#d9a47c', { roughness: .8 }), glow = flat(GUNS[id].color);
    const part = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
    const tube = (r, len, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12).rotateX(Math.PI / 2), m); o.position.set(x, y, z); g.add(o); return o; };
    part(.03, .075, .04, body, 0, -.045, .03, .25); part(.05, .05, .06, skin, 0, -.055, .045);
    if (id === 'zapper') { part(.038, .05, .15, body, 0, 0, -.02); tube(.014, .08, glow, 0, .005, -.13); part(.044, .012, .1, glow, 0, .03, -.02); }
    else if (id === 'hose') { part(.05, .065, .2, body, 0, 0, -.05); tube(.02, .12, glow, 0, 0, -.2); tube(.045, .03, glow, 0, -.05, -.07); part(.05, .05, .05, skin, 0, -.04, -.13); }
    else if (id === 'broom') { tube(.022, .3, body, -.022, .01, -.13); tube(.022, .3, body, .022, .01, -.13); part(.07, .05, .12, glow, 0, -.02, -.1); part(.055, .05, .06, skin, 0, -.05, -.12); }
    else if (id === 'noodle') { part(.04, .055, .2, body, 0, 0, -.03); tube(.011, .3, glow, 0, .008, -.27); tube(.022, .11, body, 0, .058, -.04); part(.05, .05, .05, skin, 0, -.04, -.16); }
    else { tube(.055, .3, body, 0, .01, -.1); tube(.062, .03, glow, 0, .01, -.25); tube(.062, .03, glow, 0, .01, .04); part(.05, .06, .05, skin, 0, -.07, -.14); }
    g.visible = false; handScene.add(g); views[id] = g;
  }
  const muzzle = new THREE.Mesh(new THREE.IcosahedronGeometry(.03, 0), flat('#fff2b0')); muzzle.visible = false; handScene.add(muzzle);

  /* ----- screen furniture ----- */
  const hud = document.createElement('div'); hud.id = 'gul';
  hud.innerHTML = `<div class="score"></div><canvas class="radar" width="150" height="150"></canvas><div class="feed"></div><div class="cross"><i></i></div><div class="scope"></div><div class="nums"></div>
    <div class="from"></div><div class="vitals"><div class="hp"><i></i><b></b></div><div class="armor"><i></i></div><div class="buffs"></div></div>
    <div class="arms"><div class="gun"></div><div class="ammo"></div><div class="extra"></div></div><div class="big"></div><div class="perks"></div>
    <div class="pads"><button data-b="fire">FIRE</button><button data-b="reload">RELOAD</button><button data-b="swap">SWAP</button><button data-b="bomb">BOMB</button><button data-b="dash">DASH</button><button data-b="zoom">AIM</button></div><button class="leave">Leave (L)</button>`;
  document.body.appendChild(hud);
  const el = (c) => hud.querySelector(c);
  const [elScore, radar, elFeed, elCross, elScope, elNums, elFrom, elBig, elPerks] = ['.score', '.radar', '.feed', '.cross', '.scope', '.nums', '.from', '.big', '.perks'].map(el);
  const rx = radar.getContext('2d');
  el('.leave').onclick = () => quit();
  const flash = (text, secs = 2) => { elBig.textContent = text; M.big = secs; };
  const feed = (text, color = '#fff') => { const d = document.createElement('div'); d.textContent = text; d.style.color = color; elFeed.prepend(d); while (elFeed.children.length > 4) elFeed.lastChild.remove(); setTimeout(() => d.remove(), 5000); };

  /* the trigger: mouse, or the big FIRE button, which you can also drag to aim */
  let trigger = false, tapped = false, aiming = false;
  addEventListener('mousedown', (e) => { if (!M || ui.open || touch()) return; if (e.button === 0) trigger = tapped = true; if (e.button === 2) aiming = true; });
  addEventListener('mouseup', (e) => { if (e.button === 0) trigger = false; if (e.button === 2) aiming = false; });
  addEventListener('blur', () => { trigger = aiming = false; });
  addEventListener('contextmenu', (e) => { if (M) e.preventDefault(); });
  addEventListener('wheel', (e) => { if (M && !ui.open) cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  for (const b of el('.pads').children) {
    let last = null;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); audio.init(); b.setPointerCapture(e.pointerId); last = [e.clientX, e.clientY];
      const k = b.dataset.b;
      if (k === 'fire') trigger = tapped = true; else if (k === 'reload') reload(); else if (k === 'swap') cycle(1); else if (k === 'bomb') bomb(); else if (k === 'dash') dash(); else aiming = !aiming;
    });
    b.addEventListener('pointermove', (e) => { if (b.dataset.b !== 'fire' || !last) return; look((e.clientX - last[0]) * 2.4, (e.clientY - last[1]) * 2); last = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { last = null; if (b.dataset.b === 'fire') trigger = false; });
  }

  /* ----- talking to the others: never faster than the relay allows ----- */
  let outbox = [], allowance = 6;
  function send(to, d, droppable) { if (droppable && outbox.length > 8) return; outbox.push([to, { gul: VERSION, ...d }]); }
  function drain(dt) {
    allowance = Math.min(6, allowance + dt * 13);
    while (outbox.length && allowance >= 1) { allowance--; const [to, d] = outbox.shift(); net.sendTo(to, d); }
  }
  setInterval(() => drain(.1), 100);   // keeps going while paused or in the menu

  /* ----- getting a match together ----- */
  const chosen = { mode: 'gauntlet', n: 1, w: 'gun', map: 'gut' };
  function menu() {
    const why = busy(); if (why) return ui.toast(why);
    const online = net.status === 'on' && net.peers().length > 0;
    const opt = (k, v, label) => `<button data-${k}="${v}" class="${String(chosen[k]) === String(v) ? 'go' : ''}">${label}</button>`;
    const open = [...lobbies.values()].filter((l) => clock - l.at < 90);
    const vs = chosen.mode === 'vs';
    ui.show('gulag', `<div class="panel small"><header><h2>THE GULAG</h2><button data-close>Close</button></header><div class="body">
      ${hosting ? `<p><b>Your ${hosting.n}v${hosting.n} is open.</b> ${hosting.members.length}/${hosting.n * 2} in: ${hosting.members.map((m) => m.name).join(', ')}</p>
        <div class="row"><button class="go" id="gstart" ${hosting.members.length < 2 ? 'disabled' : ''}>Start now</button><button id="gcancel">Cancel</button></div>` : `
        <p class="muted">You get one life. Hit zero and you are back in the real world.</p>
        <div class="row">${opt('mode', 'gauntlet', 'Gauntlet (waves + bosses)')}${opt('mode', 'vs', 'Elimination (teams)')}</div>
        ${vs ? `<div class="row">${opt('n', 1, '1 v 1')}${opt('n', 2, '2 v 2')}${opt('n', 3, '3 v 3')}</div>` : ''}
        <div class="row">${opt('w', 'gun', 'Blasters')}${opt('w', 'fist', 'Fists only')}</div>
        <div class="row">${Object.entries(MAPS).map(([k, m]) => opt('map', k, m.name)).join('')}</div>
        <p class="muted">${MAPS[chosen.map].blurb}${!vs && G.s.gulagBest ? ` · your best: wave ${G.s.gulagBest}` : ''}</p>
        <div class="row">${vs ? `<button class="go" id="ghost" ${online ? '' : 'disabled'}>Fight online players</button><button id="gbots">Fight bots</button>` : '<button class="go" id="gbots">Start the Gauntlet</button>'}</div>
        ${vs && !online ? '<p class="muted">Nobody else is online right now, so bots it is.</p>' : ''}
        ${open.length ? `<p style="margin-top:12px">Open fights:</p><div class="row">${open.map((l) => `<button data-join="${l.g}">Join ${l.name}'s ${l.n}v${l.n} (${l.w === 'gun' ? 'blasters' : 'fists'})</button>`).join('')}</div>` : ''}`}
      <p class="muted" style="margin-top:12px">${touch() ? 'FIRE (drag it to aim), SWAP guns, BOMB, DASH, and jump twice to double jump.' : 'Click shoot · right click aim · R reload · 1-5 or wheel swap · G bomb · Q dash · Space twice double jump · C slide · V punch'}</p></div></div>`);
    const root = document.querySelector('#modal');
    root.querySelector('[data-close]').onclick = () => ui.close();
    for (const k of ['mode', 'n', 'w', 'map']) root.querySelectorAll(`[data-${k}]`).forEach((b) => (b.onclick = () => { chosen[k] = k === 'n' ? +b.dataset[k] : b.dataset[k]; menu(); }));
    const on = (id, f) => { const b = root.querySelector(id); if (b) b.onclick = f; };
    on('#gbots', () => { ui.close(); practice(); });
    on('#ghost', host);
    on('#gstart', () => launch());
    on('#gcancel', () => { closeLobby(); menu(); });
    root.querySelectorAll('[data-join]').forEach((b) => (b.onclick = () => { join(+b.dataset.join); ui.close(); }));
  }
  function host() {
    hosting = { g: Math.floor(Math.random() * 1e9), n: chosen.n, w: chosen.w, map: chosen.map, members: [{ id: me(), name: net.name || 'You' }] };
    for (const p of net.peers()) send(p.id, { k: 'open', g: hosting.g, n: hosting.n, w: hosting.w, map: hosting.map });
    menu();
  }
  function closeLobby() { if (!hosting) return; for (const p of net.peers()) send(p.id, { k: 'cancel', g: hosting.g }); hosting = null; }
  function join(g) {
    const l = lobbies.get(g); if (!l) return ui.toast('That fight is gone.');
    send(l.host, { k: 'join', g }); ui.toast(`Signed up for ${l.name}'s fight. Waiting for it to start…`);
  }
  function launch() {
    if (!hosting || hosting.members.length < 2) return;
    const L = hosting; hosting = null;
    const roster = L.members.slice(0, L.n * 2).map((m, i) => [m.id, i % 2]);
    const d = { k: 'go', g: L.g, r: roster, w: L.w, map: L.map, n: Math.ceil(roster.length / 2) };
    for (const [id] of roster.slice(1)) send(id, d);
    for (const p of net.peers()) if (!roster.some(([id]) => id === p.id)) send(p.id, { k: 'cancel', g: L.g });
    begin(d);
  }
  function practice() {
    if (chosen.mode === 'gauntlet') return begin({ g: -1, r: [[me(), 0]], w: chosen.w, map: chosen.map, n: 1, bots: true, gauntlet: true });
    const n = chosen.n, roster = [[me(), 0]];
    for (let i = 1; i < n * 2; i++) roster.push([`bot${i}`, i < n ? 0 : 1]);
    begin({ g: -1, r: roster, w: chosen.w, map: chosen.map, n, bots: true });
  }

  /* ----- the match ----- */
  const spawnAt = (team, i, n) => [team ? HALF - 8 : -HALF + 8, (i - (n - 1) / 2) * 7];
  function begin(d) {
    if (M) return;
    ui.close(); closeLobby(); lobbies.delete(d.g); watch = null;
    const A = arenas[d.map] || arenas.gut;
    M = {
      g: d.g, A, w: d.w, n: d.n, bots: !!d.bots, gauntlet: !!d.gauntlet, members: new Map(), foes: [], shots: [], bombsLive: [], booms: [], tracers: [], pickups: [], nums: [], owed: new Map(),
      t: 0, start: 3.5, big: 0, buffs: {}, over: 0, dead: 0, maxhp: MAXHP, armor: 0, power: 1, haste: 1, leech: 0, pace: 1, dashRate: 1, dash: 2, bombs: 2,
      ammo: {}, gun: 'zapper', cool: 0, reload: 0, kick: 0, hurtAt: -9, combo: 0, comboAt: 0, streak: 0, lastKill: -9, kills: 0, wave: 0, earned: 0, between: d.gauntlet ? 4 : 0, glitch: -1, fxAt: 0, hpAt: 0, sentHp: 0,
      back: P.pos.clone(), yaw: P.yaw, space: false, jumps: 0, all: d.r.map((r) => r[0]),
    };
    const count = [0, 0];
    d.r.forEach(([id, team], i) => {
      const bot = typeof id === 'string' && id.startsWith('bot'), mine = id === me(), peer = net.peers().find((p) => p.id === id);
      const m = { id, team, slot: count[team]++, bot, mine, name: mine ? 'You' : bot ? BOTS[i % BOTS.length] : peer?.name || 'Player', hp: MAXHP, max: MAXHP, ghost: 0 };
      M.members.set(id, m);
      if (mine) M.self = m;
    });
    if (!M.self) { M = null; return; }
    for (const m of M.members.values()) {
      const [x, z] = spawnAt(m.team, m.slot, M.n);
      if (m.bot) { const f = makeFoe('gunner', A.spec.x + x, A.spec.z + z, m.team, m); f.hp = f.max = MAXHP; f.speed = 4.2; f.ally = true; }
      if (!m.mine) { m.marker = new THREE.Mesh(new THREE.OctahedronGeometry(.18), flat(COLORS[m.team])); scene.add(m.marker); m.bar = healthBar(COLORS[m.team]); }
    }
    for (let i = 0; i < A.spots.length; i++) addPickup(A.spots[i], i === 0 && d.w === 'fist' ? 'rage' : LOOT_ORDER[(i + (d.g > 0 ? d.g % 12 : Math.floor(Math.random() * 12))) % 12]);
    if (d.w === 'gun') { give(M, 'zapper'); give(M, 'hose'); M.gun = 'hose'; for (const [gun, x, y, z] of A.guns) addPickup([x, y, z], null, gun); }
    if (!M.gauntlet) {
      M.ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 64, 1, true), flat('#ff2a6a', { transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false }));
      M.ring.position.set(A.spec.x, 14, A.spec.z); M.radius = HALF * 1.45; M.ring.visible = false; scene.add(M.ring);
    }
    G.abductFrom = M.back.clone(); /* saving while in here keeps you where you were */
    A.g.visible = true; hud.classList.add('on'); hud.classList.toggle('fists', d.w === 'fist'); document.body.classList.add('gulag'); elPerks.innerHTML = ''; elFeed.innerHTML = '';
    G.gulag = true; G.hand = null; G.netHand = d.w === 'gun' ? 'pistol' : null; P.seat = null; P.slide = null; G.dancing = false; trigger = tapped = aiming = false;
    const [x, z] = spawnAt(M.self.team, M.self.slot, M.n);
    teleport(A.spec.x + x, A.spec.z + z, M.self.team ? Math.PI / 2 : -Math.PI / 2);
    fade(1, 700); audio.init(); audio.play('robot');
    flash(M.gauntlet ? 'THE GAUNTLET · ONE LIFE' : `${M.self.team ? 'RED' : 'BLUE'} TEAM · ONE LIFE`, 3.2);
  }

  function healthBar(color) {
    const g = new THREE.Group();
    const back = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#000', depthTest: false, transparent: true, opacity: .6 })); back.scale.set(1.12, .13, 1);
    const front = new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false, transparent: true, toneMapped: false })); front.center.set(0, .5); front.position.x = -.54; front.scale.set(1.08, .09, 1);
    back.renderOrder = 40; front.renderOrder = 41; g.add(back, front); g.front = front; scene.add(g); return g;
  }
  function addPickup([x, y, z], kind, gun) {
    const A = M.A, o = new THREE.Group(), color = gun ? GUNS[gun].color : LOOT[kind].color;
    o.position.set(A.spec.x + x, y + 1, A.spec.z + z);
    const core = gun ? new THREE.Mesh(new THREE.BoxGeometry(.9, .22, .22), flat(color)) : new THREE.Mesh(new THREE.IcosahedronGeometry(.4, 0), flat(color));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.75, .04, 6, 30).rotateX(Math.PI / 2), flat(color));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 7, 8), flat(color, { transparent: true, opacity: .25, depthWrite: false })); beam.position.y = 3;
    o.add(core, ring, beam); scene.add(o); M.pickups.push({ o, core, kind, gun, y: y + 1, gone: 0 });
  }

  /* ----- the things that fight back ----- */
  function makeFoe(type, x, z, team, member) {
    const spec = FOES[type];
    let body, parts = null;
    if (spec.creature) body = creature(spec.creature);
    else {
      body = parts = figure('player', Math.random);
      const paint = new THREE.MeshStandardMaterial({ color: member ? COLORS[team] : spec.shirt, roughness: .8 });
      body.g.traverse((o) => { if (o.isMesh && o.position.y > .7 && o.position.y < 1.35) o.material = paint; });
      if (!member) {
        for (const s of [-.07, .07]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), flat('#ff1010')); eye.position.set(s, 1.63, .2); body.g.add(eye); }
        if (spec.boss) { for (let i = 0; i < 7; i++) { const spike = new THREE.Mesh(new THREE.ConeGeometry(.06, .3, 5), flat('#ffd23f')); const a = i / 7 * Math.PI * 2; spike.position.set(Math.cos(a) * .17, 1.95, Math.sin(a) * .17); body.g.add(spike); } }
        if (type === 'bomber') { const b = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 8), flat('#ff5522', { wireframe: true })); b.position.set(0, 1.05, .2); body.g.add(b); }
      }
    }
    body.g.scale.setScalar(spec.size); body.g.position.set(x, 0, z); scene.add(body.g);
    const tier = M.gauntlet ? 1 + Math.max(0, M.wave - 1) * .09 : 1;
    const f = { type, spec, g: body.g, anim: body.anim, parts, team, member, hp: spec.hp * tier, max: spec.hp * tier, dmg: spec.dmg * Math.min(2, tier), speed: spec.speed, cool: rr(.8, 2), jab: 0, vy: 0, stuck: 0, detour: 0, dir: 0, phase: rr(0, 6), special: 5 };
    f.bar = member ? null : spec.boss ? null : healthBar('#ff5a3c');
    M.foes.push(f); if (member) member.foe = f;
    return f;
  }
  function removeFoe(f) {
    scene.remove(f.g); if (f.bar) scene.remove(f.bar);
    const i = M.foes.indexOf(f); if (i >= 0) M.foes.splice(i, 1);
  }

  /* what a straight line runs into first: a box, or the floor */
  function rayWall(o, d, max) {
    let best = max;
    if (d.y < -1e-4) best = Math.min(best, Math.max(0, -o.y / d.y));
    for (const b of M.A.boxes) {
      let t0 = 0, t1 = best;
      for (const [p, v, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
        if (Math.abs(v) < 1e-8) { if (p < lo || p > hi) { t0 = 1; t1 = 0; break; } continue; }
        let a = (lo - p) / v, c = (hi - p) / v; if (a > c) [a, c] = [c, a];
        if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < best) best = t0;
    }
    return best;
  }
  const clear = (a, b) => { const d = b.clone().sub(a), len = d.length(); return rayWall(a, d.divideScalar(len || 1), len) >= len - .05; };

  /* everyone on the other side of `team` who can be hurt: bots and monsters here, real people over the wire */
  function enemies(team) {
    const out = [];
    for (const f of M.foes) if (f.team !== team) out.push({ f, pos: f.g.position, h: 1.95 * (f.spec.creature ? .5 : f.spec.size), r: f.spec.creature ? .8 : .42 * f.spec.size });
    for (const m of M.members.values()) if (!m.bot && m.team !== team) {
      if (m.mine) { if (!M.dead) out.push({ self: true, pos: P.pos, h: 1.85, r: .42 }); }
      else { const peer = net.peers().find((p) => p.id === m.id); if (peer && peer.g.position.distanceToSquared(M.A.g.position) < 12000) out.push({ m, pos: peer.g.position, h: 1.95, r: .45 }); }
    }
    return out;
  }

  /* ----- hurting and dying ----- */
  function number(pos, amount, head) {
    const v = pos.clone().project(camera); if (v.z > 1) return;
    const s = document.createElement('span'); s.textContent = Math.round(amount); if (head) s.className = 'head';
    s.style.left = `${(v.x * .5 + .5) * 100 + rr(-1.5, 1.5)}%`; s.style.top = `${(-v.y * .5 + .5) * 100}%`; elNums.appendChild(s); setTimeout(() => s.remove(), 700);
  }
  /* damage I deal to a target */
  function deal(e, amount, head) {
    amount *= M.power * (M.buffs.rage > 0 ? 2 : 1) * (head ? 1.8 : 1);
    number(e.pos.clone().setY(e.pos.y + e.h), amount, head);
    elCross.className = `cross hit${head ? ' head' : ''}`; clearTimeout(elCross.timer); elCross.timer = setTimeout(() => (elCross.className = 'cross'), 110);
    const heal = amount * (M.leech + (M.buffs.vamp > 0 ? .25 : 0)); if (heal && !M.dead) M.self.hp = Math.min(M.maxhp, M.self.hp + heal);
    if (e.f) hurtFoe(e.f, amount, true);
    else if (e.m) { M.owed.set(e.m.id, (M.owed.get(e.m.id) || 0) + amount); e.m.hp = Math.max(0, e.m.hp - amount); }
  }
  function hurtFoe(f, amount, mine) {
    if (M.over || M.start > 0 || f.hp <= 0) return;
    f.hp -= amount; f.alert = 3;
    if (f.hp > 0) return;
    const p = f.g.position;
    boom(p.clone().setY(p.y + 1), f.spec.boss ? 6 : 1.6, f.member ? COLORS[f.team] : f.spec.shirt || '#ffffff');
    if (f.member) { M.members.delete(f.member.id); if (f.member.marker) { scene.remove(f.member.marker); scene.remove(f.member.bar); } feed(`${mine ? 'You' : 'Someone'} deleted ${f.member.name}`, COLORS[f.team]); }
    if (mine) kill(f.member?.name || f.type);
    if (M.gauntlet && Math.random() < (f.spec.boss ? 1 : .18)) addDrop(p, f.spec.boss ? 'health' : pick(['health', 'ammo', 'armor', 'ammo']));
    removeFoe(f); checkWin();
  }
  function addDrop(p, kind) { addPickup([p.x - M.A.spec.x, Math.max(0, ground(p.x, p.z, p.y)), p.z - M.A.spec.z], kind); M.pickups.at(-1).once = 25; }
  function kill(who) {
    M.kills++; M.streak = M.t - M.lastKill < 4 ? M.streak + 1 : 1; M.lastKill = M.t;
    const shout = ['', '', 'DOUBLE SOUP', 'TRIPLE SOUP', 'QUADRUPLE NOODLE', 'ABSOLUTE MENACE'][Math.min(5, M.streak)];
    if (shout) { flash(shout, 1.4); audio.play('robot'); } else audio.play('potted');
    if (M.w === 'fist' || M.gauntlet) M.self.hp = Math.min(M.maxhp, M.self.hp + 6);
  }
  /* damage done to me */
  function hurtSelf(amount, from) {
    if (!M || M.over || M.start > 0 || M.dead) return;
    if (M.armor > 0) { const soak = Math.min(M.armor, amount * .7); M.armor -= soak; amount -= soak; }
    M.self.hp -= amount; M.hurtAt = M.t;
    const f = document.querySelector('#hurt'); if (f) { f.classList.add('on'); clearTimeout(f.timer); f.timer = setTimeout(() => f.classList.remove('on'), 160); }
    if (from) { const a = Math.atan2(from.x - P.pos.x, from.z - P.pos.z) - (P.yaw + Math.PI); elFrom.style.transform = `translate(-50%,-50%) rotate(${-a}rad)`; elFrom.classList.remove('on'); void elFrom.offsetWidth; elFrom.classList.add('on'); }
    if (amount > 3) { audio.play('punch'); M.kick = Math.min(1, M.kick + amount / 60); }
    if (M.self.hp <= 0) die();
  }
  function die() {
    M.self.hp = 0; M.dead = 2.6; trigger = false; G.gulagDown = true; audio.play('crash'); elPerks.innerHTML = '';
    for (const id of others()) send(id, { k: 'dead', g: M.g });
    if (!M.bots) watch = { g: M.g, team: M.self.team, at: clock };
    flash(M.gauntlet ? `YOU DIED · WAVE ${M.wave} · ${M.kills} KILLS` : 'YOU DIED', 3);
  }
  function checkWin() {
    if (!M || M.over || M.gauntlet || M.dead) return;
    const alive = [0, 0];
    for (const m of M.members.values()) alive[m.team]++;
    if (alive[1 - M.self.team] > 0) return;
    M.over = 4.5;
    const prize = M.bots ? 20 * M.n : 100;
    G.s.cash += prize; audio.play('cash'); flash(`YOUR TEAM WINS · +$${prize}`, 5);
    for (const id of others(true)) send(id, { k: 'won', g: M.g, t: M.self.team });
  }

  /* ----- explosions, rockets, bombs, monster spit ----- */
  function boom(pos, size, color) {
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), flat(color, { transparent: true, opacity: .8, depthWrite: false, wireframe: size > 3 }));
    o.position.copy(pos); scene.add(o);
    const bits = [];
    for (let i = 0; i < Math.min(16, 6 + size * 2); i++) { const b = new THREE.Mesh(new THREE.TetrahedronGeometry(.14), flat(pick(['#ffd23f', '#ff5fb4', '#58e0ff', '#a6ff6b', color]))); b.position.copy(pos); scene.add(b); bits.push([b, V(rr(-1, 1), rr(0, 1.4), rr(-1, 1)).multiplyScalar(3 + size)]); }
    M.booms.push({ o, bits, t: 0, size });
  }
  /* a blast I set off: hurts them, and me a little if I stand in it */
  function blast(pos, radius, dmg, tell) {
    boom(pos.clone(), radius, '#ffb03a'); audio.play('crash');
    for (const e of enemies(M.self.team)) {
      const c = e.pos.clone().setY(e.pos.y + e.h * .5), d = c.distanceTo(pos) - e.r;
      if (d < radius && clear(pos, c)) deal(e, dmg * (1 - clamp(d / radius, 0, 1) * .6), false);
    }
    const mine = Math.hypot(P.pos.x - pos.x, P.pos.y + .9 - pos.y, P.pos.z - pos.z);
    if (mine < radius * .7) { hurtSelf(dmg * .18 * (1 - mine / radius), pos); if (!M.dead) { P.vel.y = Math.max(P.vel.y, 6); P.grounded = false; } }
    if (tell) for (const id of others()) send(id, { k: 'boom', g: M.g, p: pos.toArray().map((v) => Math.round(v * 10) / 10), r: radius }, true);
  }
  function lob(from, vel, color, o) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(o.size || .18, 1), flat(color)); m.position.copy(from); scene.add(m);
    const shot = { m, v: vel, life: o.life || 3, ...o }; M.shots.push(shot); return shot;
  }

  /* ----- what the local player can do ----- */
  const fwd = new THREE.Vector3();
  function attack() { tapped = true; }
  const owned = () => Object.keys(GUNS).filter((id) => M.ammo[id]);
  function equip(id) { if (!M || !M.ammo[id] || M.gun === id) return; M.gun = id; M.reload = 0; M.cool = Math.max(M.cool, .18); aiming = false; audio.play('clack'); }
  function cycle(d) { if (!M || M.w !== 'gun') return; const list = owned(); equip(list[(list.indexOf(M.gun) + d + list.length) % list.length]); }
  function reload() {
    if (!M || M.w !== 'gun' || M.reload > 0 || M.dead) return;
    const a = M.ammo[M.gun], spec = GUNS[M.gun];
    if (a.mag >= spec.mag || a.reserve <= 0) return;
    M.reload = spec.reload / M.haste; audio.play('rail');
  }
  function bomb() {
    if (!M || M.dead || M.start > 0 || M.over || M.bombs <= 0) return;
    M.bombs--; camera.getWorldDirection(fwd); audio.play('swing');
    const v = fwd.clone().multiplyScalar(19); v.y += 4.5;
    lob(camera.position.clone().addScaledVector(fwd, .6), v, '#ff5fb4', { bomb: true, size: .26, life: 1.6, mine: true });
  }
  function dash() {
    if (!M || M.dead || M.start > 0 || M.dash < 1 || P.dash > 0) return;
    M.dash--;
    let mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (G.stick) { mz = G.stick.y; mx = G.stick.x; }
    if (!mx && !mz) mz = -1;
    const l = Math.hypot(mx, mz), a = P.yaw;
    P.dash = .2; P.dashV = { x: (mx * Math.cos(a) + mz * Math.sin(a)) / l * 24, z: (-mx * Math.sin(a) + mz * Math.cos(a)) / l * 24 };
    audio.play('whoosh');
  }
  function punchOnce() {
    if (M.cool > 0) return;
    M.cool = FIST.rate / M.haste; api.swing?.(); audio.play('swing');
    M.combo = M.t - M.comboAt < 1.2 ? M.combo + 1 : 1; M.comboAt = M.t;
    const slam = !P.grounded && P.pos.y > ground(P.pos.x, P.pos.z, P.pos.y) + 1;
    if (slam) { P.vel.y = -18; M.slam = true; return; }
    const heavy = M.combo % 3 === 0;
    let best = null, at = FIST.range + (heavy ? .6 : 0);
    for (const e of enemies(M.self.team)) {
      const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz) - e.r;
      if (d < at && (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) / (Math.hypot(dx, dz) || 1) > .5 && Math.abs(e.pos.y - P.pos.y) < 2.6) { at = d; best = e; }
    }
    if (!best) return;
    audio.play('punch'); deal(best, heavy ? FIST.dmg * 2.2 : FIST.dmg, false);
    if (heavy) { flash('BONK', .7); if (best.f && best.f.hp > 0 && !best.f.spec.boss) { const d = best.pos.clone().sub(P.pos).setY(0).normalize(); best.f.fling = d.multiplyScalar(14); best.f.vy = 5; } }
  }
  function shoot() {
    const spec = GUNS[M.gun], a = M.ammo[M.gun];
    if (M.cool > 0 || M.reload > 0) return;
    if (a.mag <= 0) { if (a.reserve > 0) return reload(); audio.play('click'); M.cool = .3; if (M.gun !== 'zapper') equip('zapper'); return; }
    a.mag--; M.cool = spec.rate / M.haste; M.kick = Math.min(1, M.kick + (spec.pellets || spec.dmg > 60 ? 1 : .35));
    audio.play(spec.sfx); muzzle.visible = true; M.muzzle = .05;
    camera.getWorldDirection(fwd);
    const o = camera.position.clone(), right = V(1, 0, 0).applyQuaternion(camera.quaternion);
    const from = o.clone().addScaledVector(fwd, .8).addScaledVector(right, .18); from.y -= .16;
    const zoomed = aiming && spec.zoom;
    if (spec.rocket) lob(from, fwd.clone().multiplyScalar(spec.rocket), spec.color, { rocket: true, size: .22, life: 3.5, mine: true });
    else {
      const foes = enemies(M.self.team), total = new Map(); let end = null;
      for (let p = 0; p < (spec.pellets || 1); p++) {
        const s = spec.spread * (zoomed ? .2 : 1) * (P.grounded ? 1 : 1.5);
        const dir = fwd.clone(); dir.x += rr(-s, s); dir.y += rr(-s, s); dir.z += rr(-s, s); dir.normalize();
        const wall = rayWall(o, dir, spec.range);
        let best = null, at = wall, head = false;
        for (const e of foes) {
          const dx = e.pos.x - o.x, dz = e.pos.z - o.z, flatLen = dir.x * dir.x + dir.z * dir.z || 1e-6, k = (dx * dir.x + dz * dir.z) / flatLen;
          if (k < .2 || k >= at) continue;
          const off = Math.hypot(dx - dir.x * k, dz - dir.z * k), y = o.y + dir.y * k, base = e.pos.y - (e.f?.spec.creature ? e.h * .5 : 0);
          if (off < e.r + .06 + (touch() ? k * .012 : k * .002) && y > base - .1 && y < base + e.h + .25) { at = k; best = e; head = !e.f?.spec.creature && y > base + e.h * .8; }
        }
        end = o.clone().addScaledVector(dir, at);
        if (p < 4) tracer(from, end, spec.color, M.gun === 'noodle' ? .3 : .07);
        if (best) { const t = total.get(best) || { dmg: 0, head: false }; t.dmg += spec.dmg * (spec.pellets ? clamp(1.3 - at / spec.range, .3, 1) : 1); t.head ||= head; total.set(best, t); }
      }
      for (const [e, t] of total) deal(e, t.dmg, t.head);
      if (total.size) audio.play('clack');
      if (!M.bots && end && M.t - M.fxAt > .3) { M.fxAt = M.t; const r = (v) => Math.round(v * 10) / 10; for (const id of others()) send(id, { k: 'fx', g: M.g, a: from.toArray().map(r), b: end.toArray().map(r) }, true); }
    }
    P.pitch = clamp(P.pitch + (spec.pellets || spec.dmg > 60 ? .028 : .004), -1.4, 1.4);
    if (a.mag <= 0) reload();
  }
  function tracer(a, b, color, life = .08) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color, toneMapped: false, transparent: true }));
    scene.add(line); M.tracers.push({ line, t: life });
  }

  function take(i, mine) {
    const p = M.pickups[i]; if (!p || p.gone > 0) return false;
    p.gone = p.gun ? 25 : 18; p.o.visible = false;
    if (!mine) return true;
    audio.play('pickup');
    if (p.gun) { const had = M.ammo[p.gun]; give(M, p.gun); if (!had) equip(p.gun); feed(`${GUNS[p.gun].name}${had ? ' ammo' : ''} [${GUNS[p.gun].n}]`, GUNS[p.gun].color); }
    else {
      const c = LOOT[p.kind]; feed(`${c.name}: ${c.text}`, c.color);
      if (p.kind === 'health') M.self.hp = Math.min(M.maxhp, M.self.hp + 60);
      else if (p.kind === 'armor') M.armor = Math.min(MAXARMOR, M.armor + 60);
      else if (p.kind === 'ammo') { refill(M); M.bombs = Math.min(9, M.bombs + 2); }
      else M.buffs[p.kind] = c.time;
    }
    if (!M.bots) for (const id of others()) { send(id, { k: 'took', g: M.g, i }); if (p.kind === 'ghost') send(id, { k: 'ghost', g: M.g }); }
    return true;
  }

  /* ----- the Gauntlet's waves ----- */
  function nextWave() {
    M.wave++; M.spawn = [];
    const w = M.wave, boss = w % 5 === 0;
    const add = (type, n) => { for (let i = 0; i < n; i++) M.spawn.push(type); };
    if (boss) { add('warden', w / 5 > 1 ? 2 : 1); add('grunt', 3 + w / 5); }
    else { add('grunt', 2 + w); add('gunner', Math.max(0, Math.floor(w * .7))); add('bomber', w > 2 ? Math.floor(w / 3) : 0); add('floater', w > 1 ? Math.floor(w / 2) : 0); add('brute', w > 3 ? Math.floor((w - 1) / 3) : 0); }
    M.spawn.sort(() => Math.random() - .5); if (boss) M.spawn.sort((a) => (a === 'warden' ? -1 : 1));
    M.spawnIn = 0; flash(boss ? `WAVE ${w} · THE WARDEN` : `WAVE ${w}`, 2.4); audio.play(boss ? 'roar' : 'robot');
  }
  function spawnOne(type) {
    const S = M.A.spec;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, r = rr(26, 52), x = clamp(P.pos.x + Math.cos(a) * r, S.x - HALF + 3, S.x + HALF - 3), z = clamp(P.pos.z + Math.sin(a) * r, S.z - HALF + 3, S.z + HALF - 3);
      if (Math.hypot(x - P.pos.x, z - P.pos.z) < 18 || hits(x, z, type === 'warden' ? 2 : .8, .4, 2).length) continue;
      const f = makeFoe(type, x, z, 1); boom(V(x, 1, z), f.spec.size, '#b05cff'); return true;
    }
    return false;
  }
  function waveCleared() {
    const bonus = M.wave % 5 === 0 ? 30 : 5;
    if (M.earned < 300) { M.earned += bonus; G.s.cash += bonus; }
    G.s.gulagBest = Math.max(G.s.gulagBest || 0, M.wave);
    M.self.hp = Math.min(M.maxhp, M.self.hp + 35); audio.play('cash');
    flash(`WAVE ${M.wave} CLEARED · +$${bonus}`, 2.2); M.between = 12;
    const pool = [...PERKS].filter((p) => M.w === 'gun' || !['DEEP POCKETS', 'FREE SAMPLE'].includes(p[0])).sort(() => Math.random() - .5).slice(0, 3);
    M.offer = pool;
    elPerks.innerHTML = `<p>PICK ONE</p>${pool.map((p, i) => `<button data-p="${i}"><b>${touch() ? '' : `${i + 1} · `}${p[0]}</b><span>${p[1]}</span></button>`).join('')}`;
    elPerks.querySelectorAll('button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); perk(+b.dataset.p); }));
  }
  function perk(i) {
    const p = M?.offer?.[i]; if (!p) return;
    p[2](M); M.offer = null; elPerks.innerHTML = ''; audio.play('pickup'); feed(p[0], '#ffe066'); M.between = Math.min(M.between, 3);
  }

  /* ----- brains ----- */
  function think(f, dt) {
    const p = f.g.position, spec = f.spec, ally = !!f.member;
    f.alert = Math.max(0, (f.alert || 0) - dt);
    /* who to go after */
    if ((f.look = (f.look || 0) - dt) <= 0) {
      f.look = rr(.25, .45);
      let foe = null, near = 1e9;
      for (const e of enemies(f.team)) { if (e.self && M.buffs.ghost > 0) continue; const d = p.distanceTo(e.pos); if (d < near) { near = d; foe = e; } }
      f.target = foe;
      f.seen = !!foe && clear(V(p.x, p.y + 1.4 * Math.min(2, spec.size), p.z), V(foe.pos.x, foe.pos.y + 1.3, foe.pos.z));
    }
    const foe = f.target; if (!foe || (foe.f && foe.f.hp <= 0)) return (f.look = 0);
    const q = foe.pos, dx = q.x - p.x, dz = q.z - p.z, near = Math.hypot(dx, dz), face = Math.atan2(dx, dz);
    f.g.rotation.y = face;
    /* move */
    let heading = face, speed = f.speed;
    if (spec.shoot && !spec.boss && f.seen && near < 22) { heading += Math.PI / 2 * ((Math.floor((M.t + f.phase) / 2) % 2) ? 1 : -1); speed *= .65; if (near < 8) heading = face + Math.PI; }
    else if (spec.melee && near < spec.melee * .8) speed = 0;
    if (f.detour > 0) { f.detour -= dt; heading = f.dir; speed = f.speed; }
    const big = Math.min(1.3, .32 * spec.size);
    let moved = false;
    if (f.fling) { p.x += f.fling.x * dt; p.z += f.fling.z * dt; f.fling.multiplyScalar(1 - dt * 4); if (f.fling.lengthSq() < 1) f.fling = null; speed = 0; }
    if (speed) for (const turn of [0, .7, -.7, 1.5, -1.5]) {
      const h = heading + turn, x = p.x + Math.sin(h) * speed * dt, z = p.z + Math.cos(h) * speed * dt;
      if (spec.fly || !hits(x, z, big, p.y + .45, p.y + 1.7).length) { p.x = x; p.z = z; moved = true; if (turn) f.stuck += dt; else f.stuck = Math.max(0, f.stuck - dt); break; }
    }
    if (speed && (!moved || f.stuck > 1.2)) { f.stuck = 0; f.detour = rr(.8, 1.8); f.dir = face + (Math.random() < .5 ? 1 : -1) * rr(1.2, 2.4); if (!spec.fly && p.y < .1 && Math.random() < .5) f.vy = 7.5; }
    const S = M.A.spec; p.x = clamp(p.x, S.x - HALF + 1, S.x + HALF - 1); p.z = clamp(p.z, S.z - HALF + 1, S.z + HALF - 1);
    /* up and down */
    if (spec.fly) p.y += (spec.fly + Math.sin(M.t * 2 + f.phase) * .8 + Math.max(0, q.y) - p.y) * Math.min(1, dt * 2);
    else {
      const floor = ground(p.x, p.z, p.y);
      if (f.vy === 0 && p.y <= floor + .36 && f.vy <= 0) p.y = floor;
      else { f.vy -= 15 * dt; p.y += f.vy * dt; if (p.y <= floor) { p.y = floor; f.vy = 0; } }
      if (spec.melee && !spec.boss && q.y - p.y > 1.2 && near < 9 && p.y <= floor + .1 && Math.random() < dt * 1.5) { f.vy = 9.5; p.y += .05; }
      for (const [px, , pz] of M.A.pads) if (p.y < .3 && Math.hypot(p.x - S.x - px, p.z - S.z - pz) < 1.2 && q.y > 2) f.vy = 11, p.y += .05;
    }
    if (f.parts) {
      const [al, ar] = f.parts.arms, [ll, lr] = f.parts.legs, w = M.t * 11 + f.phase;
      ll.rotation.x = moved ? Math.sin(w) * .65 : 0; lr.rotation.x = -ll.rotation.x;
      al.rotation.x = f.jab > 0 ? -2.2 : spec.shoot ? -1.45 : -1.25 + Math.sin(w) * .2; ar.rotation.x = spec.shoot ? -1.45 : -1.25 - Math.sin(w) * .2;
    }
    f.anim?.(M.t + f.phase);
    f.jab = Math.max(0, f.jab - dt);
    /* attack */
    if (spec.boom && near < spec.boom && Math.abs(q.y - p.y) < 2) {
      boom(p.clone().setY(p.y + 1), 4.5, '#ff5522'); audio.play('crash');
      if (foe.self) hurtSelf(f.dmg, p);
      return removeFoe(f);
    }
    if (spec.boss && (f.special -= dt) <= 0) {
      f.special = rr(5, 8);
      const move = Math.floor(Math.random() * 3);
      if (move === 0) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; lob(V(p.x, p.y + 1.4, p.z), V(Math.sin(a) * 13, 0, Math.cos(a) * 13), '#ff2a6a', { team: f.team, dmg: 16, size: .38, life: 4, flat: true }); } flash('JUMP!', 1); audio.play('roar'); }
      else if (move === 1) { f.vy = 13; p.y += .1; f.slam = true; audio.play('boing'); }
      else { for (let i = 0; i < 3; i++) M.spawn.push(i ? 'grunt' : 'bomber'); audio.play('alarm'); feed(pick(spec.cry), '#ff5a3c'); }
    }
    if (f.slam && f.vy === 0) { f.slam = false; boom(p.clone().setY(p.y + .4), 9, '#ffd23f'); audio.play('crash'); if (near < 11 && P.pos.y < p.y + .8) { hurtSelf(f.dmg, p); P.vel.y = 8; P.grounded = false; } }
    if ((f.cool -= dt) > 0 || M.start > 0) return;
    if (spec.melee && near < spec.melee && Math.abs(q.y - p.y) < 1.2 * spec.size + .6) {
      f.cool = spec.boss ? 1.4 : 1; f.jab = .25; audio.play('swing');
      if (foe.self) hurtSelf(f.dmg, p); else if (foe.f) hurtFoe(foe.f, f.dmg, false); else if (foe.m) M.owed.set(foe.m.id, (M.owed.get(foe.m.id) || 0) + f.dmg);
    } else if (spec.shoot && f.seen && near < 55) {
      f.cool = spec.shoot * rr(.7, 1.3) * (ally ? .55 : 1);
      const eye = V(p.x, p.y + (spec.creature ? 0 : 1.4 * spec.size), p.z), aim = V(q.x, q.y + 1.1, q.z), travel = eye.distanceTo(aim) / (ally ? 45 : 24);
      if (foe.self) aim.addScaledVector(P.vel, travel * rr(0, .7));
      const miss = ally ? .06 : .04, dir = aim.sub(eye).normalize(); dir.x += rr(-miss, miss); dir.y += rr(-miss, miss) * .5; dir.z += rr(-miss, miss);
      lob(eye, dir.multiplyScalar(ally ? 45 : 24), ally ? COLORS[f.team] : spec.boss ? '#ff2a6a' : '#7dff3a', { team: f.team, dmg: ally ? 13 : f.dmg, size: spec.boss ? .4 : .17, life: 3, ally });
      if (near < 30) audio.play(ally ? 'gun' : 'zapped');
      if (ally && Math.random() < .03) bubble({ g: f.g }, pick(['cover me', 'i got this', 'behind you!', 'i am so good']));
    }
  }

  /* shots, bombs and spit in the air */
  function fly(dt) {
    for (let i = M.shots.length - 1; i >= 0; i--) {
      const s = M.shots[i], p = s.m.position;
      s.life -= dt;
      if (s.bomb) s.v.y -= 16 * dt;
      const step = s.v.clone().multiplyScalar(dt), len = step.length(), dir = step.clone().divideScalar(len || 1);
      const wall = rayWall(p, dir, len);
      let done = s.life <= 0;
      if (s.mine && !done) {
        let struck = wall < len;
        for (const e of enemies(M.self.team)) if (Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < e.r + s.size && p.y > e.pos.y - e.h * .5 && p.y < e.pos.y + e.h) struck = true;
        if (s.bomb && wall < len) {
          struck = false;
          /* bounce: up off a floor or ledge, back off a wall */
          if (p.y + step.y <= .25 || s.v.y < -6) { s.v.y = Math.abs(s.v.y) * .45; s.v.x *= .7; s.v.z *= .7; } else { s.v.x *= -.5; s.v.z *= -.5; }
          step.set(0, 0, 0);
        }
        done = struck;
        if (done && s.rocket) p.addScaledVector(dir, Math.max(0, wall - .2));
      } else if (!done) {
        /* someone else's shot: does it hit anybody it is meant for? */
        if (wall < len) done = true;
        for (const e of enemies(s.team)) {
          const along = clamp(e.pos.clone().setY(e.pos.y + e.h * .55).sub(p).dot(dir), 0, len), c = p.clone().addScaledVector(dir, along);
          if (Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < e.r + s.size && c.y > e.pos.y - (e.f?.spec.creature ? e.h : 0) && c.y < e.pos.y + e.h) {
            if (e.self) hurtSelf(s.dmg, p.clone().sub(s.v)); else if (e.f) hurtFoe(e.f, s.dmg, false); else if (e.m) M.owed.set(e.m.id, (M.owed.get(e.m.id) || 0) + s.dmg);
            done = true; break;
          }
          if (!M) return;
        }
      }
      if (!M) return;
      if (!done) { p.add(step); s.m.rotation.x += dt * 9; if (s.rocket) tracer(p.clone(), p.clone().addScaledVector(dir, -.8), '#ffb03a', .12); if (s.bomb) s.m.scale.setScalar(1 + Math.sin(s.life * 30) * .25); continue; }
      scene.remove(s.m); M.shots.splice(i, 1);
      if (s.mine && (s.rocket || s.bomb)) blast(p.clone(), s.bomb ? 6 : 5, s.bomb ? 120 : GUNS.soup.dmg, true);
      if (!M) return;
    }
  }

  /* ----- leaving ----- */
  function cleanup() {
    for (const m of M.members.values()) { if (m.marker) { scene.remove(m.marker); scene.remove(m.bar); } }
    for (const f of [...M.foes]) removeFoe(f);
    for (const p of net.peers()) p.ghosted = false;
    M.pickups.forEach((p) => scene.remove(p.o)); M.tracers.forEach((t) => scene.remove(t.line)); M.shots.forEach((s) => scene.remove(s.m)); M.booms.forEach((b) => { scene.remove(b.o); b.bits.forEach(([o]) => scene.remove(o)); });
    if (M.ring) scene.remove(M.ring);
    M.A.g.visible = false;
    const { back, yaw } = M; M = null;
    for (const id in views) views[id].visible = false; muzzle.visible = false;
    G.gulag = false; G.gulagDown = false; G.ghosting = false; G.hand = undefined; G.netHand = null; G.boost = 0; G.jumpBoost = 0; G.zoom = 0; G.deathTilt = 0; P.dash = 0; G.probes.gulag = null; G.abductFrom = null;
    trigger = aiming = false; elPerks.innerHTML = ''; elNums.innerHTML = '';
    hud.classList.remove('on'); document.body.classList.remove('gulag');
    return { back, yaw };
  }
  function leave(line) {
    const { back, yaw } = cleanup();
    teleport(back.x, back.z, yaw); P.pos.y = back.y; fade(1, 900, ''); if (line) ui.toast(line); save();
  }
  function quit() { if (!M) return; for (const id of others()) send(id, { k: 'quit', g: M.g }); leave('You walked out of the Gulag.'); }
  /* arrests, blackouts and new games pull you out without ceremony */
  function cancel() { closeLobby(); watch = null; if (M) { for (const id of others()) send(id, { k: 'quit', g: M.g }); cleanup(); } }
  /* the other real people still in it; `everyone` includes the ones already dead */
  function others(everyone) {
    if (!M || M.bots) return [];
    if (everyone) return M.all.filter((id) => id !== me());
    return [...M.members.values()].filter((m) => !m.mine && !m.bot).map((m) => m.id);
  }

  /* ----- every frame ----- */
  function update(dt, t) {
    clock = t; sheet.material.opacity = .35 + .15 * Math.sin(t * 2.3);
    if (!M) return;
    const A = M.A, S = A.spec;
    animateArena(A, dt, t, camera.position);
    M.t += dt; M.cool = Math.max(0, M.cool - dt); M.kick = Math.max(0, M.kick - dt * 6); M.dash = Math.min(2, M.dash + dt * .45 * M.dashRate);
    if (M.start > 0) { M.start -= dt; if (M.start <= 0) flash(M.gauntlet ? 'GET READY' : 'FIGHT', 1.2); }
    if ((M.big -= dt) <= 0) elBig.textContent = M.start > 0 ? String(Math.ceil(M.start)) : '';
    if (M.over && (M.over -= dt) <= 0) return leave(M.gauntlet ? '' : `You made it out. ${M.kills} kills.`);
    if (M.dead) {
      M.dead -= dt; G.deathTilt = Math.min(1, (2.6 - M.dead) * 1.8); G.probes.gulag = { noir: .8, blur: .4 };
      if (M.dead <= 0) return leave(M.gauntlet ? `Gauntlet over: wave ${M.wave}, ${M.kills} kills, $${M.earned} earned. Back to real life.` : 'You died in the Gulag. Back to real life.');
    }
    const self = M.self, stats = G.s.stats;
    stats.stamina = G.staminaMax; G.tired = false;
    /* shooting */
    const spec = GUNS[M.gun], zoom = aiming && M.w === 'gun' && !M.dead ? (spec.zoom || 16) : 0;
    G.zoom = zoom; elScope.classList.toggle('on', zoom > 20);
    if (!M.dead && M.start <= 0 && !M.over && !ui.open && (trigger || tapped)) {
      if (M.w === 'fist') { if (tapped || M.cool <= 0) punchOnce(); }
      else if (tapped || spec.auto || touch()) shoot();
    }
    tapped = false;
    if (M.reload > 0 && (M.reload -= dt) <= 0) { const a = M.ammo[M.gun], need = Math.min(spec.mag - a.mag, a.reserve); a.mag += need; a.reserve -= need; audio.play('clack'); }
    /* jumping twice, pads, portals, slams */
    if (!M.dead) {
      if (P.grounded) M.jumps = 0;
      /* only a second press in mid-air counts: the press that left the ground is the ordinary jump */
      if (keys.Space && !M.space && M.airborne && !P.grounded && M.jumps < 1) { M.jumps++; P.vel.y = M.buffs.moon > 0 ? 8 : 6; audio.play('whoosh'); }
      M.space = !!keys.Space; M.airborne = !P.grounded;
      if (M.slam && P.grounded) {
        M.slam = false; boom(P.pos.clone().setY(P.pos.y + .3), 5, '#59d0ff'); audio.play('crash');
        for (const e of enemies(self.team)) if (e.pos.distanceTo(P.pos) < 6) deal(e, 45, false);
      }
      const lx = P.pos.x - S.x, lz = P.pos.z - S.z;
      for (const [x, , z] of A.pads) if (P.pos.y < .5 && Math.hypot(lx - x, lz - z) < 1.3 && P.vel.y <= .1) { P.vel.y = 11.8; P.pos.y += .06; P.grounded = false; M.jumps = 0; audio.play('boing'); }
      M.portal = Math.max(0, (M.portal || 0) - dt);
      if (!M.portal) for (const p of A.portals) for (const [a, b] of [[p.at, p.to], [p.to, p.at]]) if (!M.portal && Math.hypot(lx - a[0], lz - a[1]) < 1.3 && P.pos.y < 2) { P.pos.x = S.x + b[0]; P.pos.z = S.z + b[1]; M.portal = 2; audio.play('whoosh'); fade(.5, 150); }
      for (const [x, z, r] of A.pools) if (P.pos.y < .25 && Math.hypot(lx - x, lz - z) < r) { M.acid = (M.acid || 0) + dt; if (M.acid > .5) { M.acid = 0; hurtSelf(8); } }
      for (const b of A.beams) {
        const d = Math.hypot(lx, lz), ang = Math.atan2(-lz, lx), diff = Math.atan2(Math.sin(ang - b.a), Math.cos(ang - b.a));
        if (d > b.r0 && d < b.r1 && P.pos.y < .7 && Math.abs(diff) * d < .45 && M.t - (b.hit || 0) > 1) { b.hit = M.t; hurtSelf(18); audio.play('zapped'); }
      }
      if (!M) return;
      if (!M.dead && M.t - M.hurtAt > 6 && self.hp < M.maxhp * .4) self.hp = Math.min(M.maxhp * .4, self.hp + dt * 7);
      /* the ring closes in */
      if (M.ring && !M.over) {
        M.radius = Math.max(13, HALF * 1.45 - Math.max(0, M.t - 40) * .75);
        M.ring.visible = M.t > 30; M.ring.scale.set(M.radius, 1, M.radius); M.ring.rotation.y += dt * .2;
        if (M.t > 40 && !M.warned) { M.warned = true; flash('THE RING IS CLOSING', 2); audio.play('alarm'); }
        /* after three minutes it is sudden death: nowhere is safe */
        if (M.t > 180 && !M.sudden) { M.sudden = true; flash('SUDDEN DEATH', 2.4); audio.play('alarm'); }
        if (M.sudden || Math.hypot(lx, lz) > M.radius) { M.burn = (M.burn || 0) + dt; if (M.burn > .5) { M.burn = 0; hurtSelf(7); } }
        for (const f of [...M.foes]) {
          const out = Math.hypot(f.g.position.x - S.x, f.g.position.z - S.z) > M.radius;
          if (!out && !M.sudden) continue;
          hurtFoe(f, dt * 9, false); if (!M) return;
          if (out && f.member && f.hp > 0) { f.dir = Math.atan2(S.x - f.g.position.x, S.z - f.g.position.z); f.detour = .6; }
        }
      }
    }
    if (!M) return;
    /* monsters, shots, waves */
    if (M.start <= 0 && !M.over) for (const f of [...M.foes]) { if (f.hp > 0) think(f, dt); if (!M) return; }
    fly(dt); if (!M) return;
    if (M.gauntlet && M.start <= 0 && !M.dead) {
      if (M.between > 0) { M.between -= dt; if (M.between <= 0) { M.offer = null; elPerks.innerHTML = ''; nextWave(); } }
      else {
        if (M.spawn.length && (M.spawnIn -= dt) <= 0 && M.foes.length < 16) { M.spawnIn = .5; if (spawnOne(M.spawn[0])) M.spawn.shift(); }
        if (!M.spawn.length && !M.foes.length) waveCleared();
      }
    }
    /* markers and health bars */
    for (const f of M.foes) if (f.bar) { const p = f.g.position; f.bar.position.set(p.x, p.y + (f.spec.creature ? 1.3 : 2.15 * f.spec.size), p.z); f.bar.visible = f.hp < f.max; f.bar.front.scale.x = 1.08 * clamp(f.hp / f.max, 0, 1); }
    for (const m of M.members.values()) {
      if (m.mine) continue;
      if (m.ghost > 0) { m.ghost -= dt; if (m.ghost <= 0) { const peer = net.peers().find((q) => q.id === m.id); if (peer) peer.ghosted = false; } }
      const p = m.bot ? m.foe?.g.position : net.peers().find((q) => q.id === m.id)?.g.position;
      const show = !!p && !(m.ghost > 0);
      m.marker.visible = m.bar.visible = show;
      if (show) { m.marker.position.set(p.x, p.y + 2.75 + Math.sin(t * 4 + m.slot) * .07, p.z); m.marker.rotation.y = t * 2; m.bar.position.set(p.x, p.y + 2.3, p.z); m.bar.front.scale.x = 1.08 * clamp((m.bot ? m.foe.hp / m.foe.max : m.hp / m.max), 0, 1); m.bar.visible = m.team === self.team || M.buffs.xray > 0 || (m.bot ? m.foe.hp < m.foe.max : m.hp < m.max); }
    }
    /* see them through walls */
    const xray = M.buffs.xray > 0;
    if (xray !== M.xray) { M.xray = xray; for (const f of M.foes) f.g.traverse((o) => { if (o.isMesh) o.renderOrder = xray ? 20 : 0; }); }
    for (const n in M.buffs) if ((M.buffs[n] -= dt) <= 0) delete M.buffs[n];
    G.boost = (M.buffs.turbo > 0 ? 1.7 : 1.15) * M.pace; G.jumpBoost = M.buffs.moon > 0 ? 1.6 : 1.12; G.ghosting = M.buffs.ghost > 0;
    /* loot */
    for (let i = M.pickups.length - 1; i >= 0; i--) {
      const c = M.pickups[i];
      if (c.once && (c.once -= dt) <= 0) { scene.remove(c.o); M.pickups.splice(i, 1); continue; }
      if (c.gone > 0) { c.gone -= dt; if (c.gone <= 0) c.o.visible = true; continue; }
      c.core.rotation.y = t * 2.4; c.o.position.y = c.y + Math.sin(t * 3 + i) * .16;
      if (!M.dead && M.start <= 0 && Math.hypot(P.pos.x - c.o.position.x, P.pos.z - c.o.position.z) < 1.4 && Math.abs(P.pos.y - (c.y - 1)) < 1.6) { take(i, true); if (c.once) { scene.remove(c.o); M.pickups.splice(i, 1); } }
    }
    /* debris */
    for (let i = M.tracers.length - 1; i >= 0; i--) { const tr = M.tracers[i]; if ((tr.t -= dt) <= 0) { scene.remove(tr.line); tr.line.geometry.dispose(); tr.line.material.dispose(); M.tracers.splice(i, 1); } }
    for (let i = M.booms.length - 1; i >= 0; i--) {
      const b = M.booms[i]; b.t += dt;
      b.o.scale.setScalar(Math.max(.1, b.size * Math.min(1, b.t * 5))); b.o.material.opacity = Math.max(0, .8 - b.t * 2);
      for (const [o, v] of b.bits) { v.y -= 14 * dt; o.position.addScaledVector(v, dt); o.rotation.x += dt * 8; }
      if (b.t > .9) { scene.remove(b.o); b.o.geometry.dispose(); b.bits.forEach(([o]) => { scene.remove(o); o.geometry.dispose(); }); M.booms.splice(i, 1); }
    }
    /* the wire: damage is bundled up, health is told now and then */
    if (!M.bots) {
      if (M.t - (M.oweAt || 0) > .18) { M.oweAt = M.t; for (const [id, d] of M.owed) if (M.members.has(id)) send(id, { k: 'hit', g: M.g, d: Math.round(d) }); M.owed.clear(); }
      if (!M.dead && M.t - M.hpAt > .6 && Math.abs(self.hp - M.sentHp) > 1) { M.hpAt = M.t; M.sentHp = self.hp; for (const id of others()) send(id, { k: 'hp', g: M.g, h: Math.round(self.hp), m: M.maxhp }, true); }
    }
    weaponView(t);
    /* bugs on purpose */
    if (!M.dead) {
      const slot = Math.floor(M.t / 22), into = M.t % 22, gi = (slot * 5 + Math.abs(M.g)) % GLITCHES.length, glitching = slot > 0 && into < 5;
      const fx = { hue: .1 };
      if (glitching) { const k = Math.min(1, into * 3, (5 - into) * 2); for (const n in GLITCHES[gi][1]) fx[n] = (fx[n] || 0) + GLITCHES[gi][1][n] * k; if (M.glitch !== slot) { M.glitch = slot; feed(`⚠ ${GLITCHES[gi][0]}`, '#ffe066'); audio.play('abstract'); } }
      if (self.hp < M.maxhp * .3) { fx.vig = .5 + Math.sin(M.t * 6) * .15; fx.chr = .25; }
      if (M.buffs.rage > 0) fx.warm = .25;
      G.probes.gulag = fx;
    }
    drawHud();
  }

  function weaponView(t) {
    const gun = M.w === 'gun' && !M.dead;
    for (const id in views) views[id].visible = gun && id === M.gun;
    if ((M.muzzle -= 1 / 60) <= 0) muzzle.visible = false;
    if (!gun) return;
    const v = views[M.gun], moving = Math.hypot(P.vel.x, P.vel.z) > 1 && P.grounded, sway = moving ? Math.sin(t * 11) * .006 : Math.sin(t * 1.6) * .002;
    const r = M.reload > 0 ? Math.sin(Math.PI * clamp(1 - M.reload / (GUNS[M.gun].reload / M.haste), 0, 1)) : 0;
    const aim = G.zoom > 0, x = aim ? 0 : .14, y = aim ? -.085 : -.12;
    v.position.set(x + sway, y + Math.abs(sway) * .6 - r * .12, -.36 + M.kick * .06); v.rotation.set(M.kick * .25 - r * 1.1, aim ? 0 : .04, r * .5);
    v.scale.setScalar(1.15);
    if (G.zoom > 20) v.visible = false;
    muzzle.position.set(v.position.x, v.position.y + .008, v.position.z - (M.gun === 'noodle' ? .48 : M.gun === 'zapper' ? .2 : .31)); muzzle.rotation.z = t * 40; muzzle.scale.setScalar(rr(.7, 1.3));
  }

  function drawHud() {
    const self = M.self;
    let line;
    if (M.gauntlet) line = `<b style="color:#ffe066">WAVE ${Math.max(1, M.wave)}</b><span>${M.between > 0 ? `next in ${Math.ceil(M.between)}` : `${M.foes.length + (M.spawn?.length || 0)} left`} · ${M.kills} kills</span><b style="color:#7cff6b">$${M.earned}</b>`;
    else {
      const alive = [0, 0]; for (const m of M.members.values()) if (!(m.mine && M.dead)) alive[m.team]++;
      line = `<b style="color:${COLORS[0]}">BLUE ${alive[0]}</b><span>alive · ${M.kills} kills</span><b style="color:${COLORS[1]}">${alive[1]} RED</b>`;
    }
    if (line !== M.line) elScore.innerHTML = M.line = line;
    el('.hp i').style.width = `${clamp(self.hp / M.maxhp * 100, 0, 100)}%`; el('.hp b').textContent = `${Math.ceil(Math.max(0, self.hp))} / ${M.maxhp}`;
    el('.hp').classList.toggle('low', self.hp < M.maxhp * .3);
    el('.armor i').style.width = `${M.armor / MAXARMOR * 100}%`;
    const buffs = Object.entries(M.buffs).map(([n, v]) => `${LOOT[n].name} ${Math.ceil(v)}`).join(' · '); if (buffs !== M.buffLine) el('.buffs').textContent = M.buffLine = buffs;
    const a = M.ammo[M.gun];
    const arms = M.w === 'fist' ? ['FISTS', M.t - M.comboAt < 1.2 ? `x${M.combo}` : '', 'jump + punch = slam'] : [GUNS[M.gun].name, M.reload > 0 ? '···' : `${a.mag}<small> / ${a.reserve === Infinity ? '∞' : a.reserve}</small>`, owned().map((id) => (id === M.gun ? `[${GUNS[id].n}]` : GUNS[id].n)).join(' ')];
    const extra = `${arms[2]} · 💣${M.bombs} · dash ${'▮'.repeat(Math.floor(M.dash))}${'▯'.repeat(2 - Math.floor(M.dash))}`, sig = arms[0] + arms[1] + extra;
    if (sig !== M.armLine) { M.armLine = sig; el('.gun').textContent = arms[0]; el('.ammo').innerHTML = arms[1]; el('.extra').textContent = extra; }
    elCross.style.setProperty('--gap', `${5 + (M.w === 'gun' ? GUNS[M.gun].spread * 260 : 4) + M.kick * 9}px`);
    /* radar: you in the middle, facing up */
    if ((M.radarAt || 0) > M.t - .08) return; M.radarAt = M.t;
    const R = 75, k = R / 55, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
    rx.clearRect(0, 0, 150, 150);
    rx.save(); rx.beginPath(); rx.arc(R, R, 72, 0, 7); rx.fillStyle = '#0a0c14b0'; rx.fill(); rx.clip();
    const to = (x, z) => { const dx = x - P.pos.x, dz = z - P.pos.z; return [R + (dx * c - dz * s) * k, R + (dx * s + dz * c) * k]; };
    const dot = (x, z, col, r = 3.5) => { let [a2, b] = to(x, z); const d = Math.hypot(a2 - R, b - R); if (d > 68) { a2 = R + (a2 - R) * 68 / d; b = R + (b - R) * 68 / d; r *= .7; } rx.fillStyle = col; rx.beginPath(); rx.arc(a2, b, r, 0, 7); rx.fill(); };
    rx.strokeStyle = '#ffffff30'; rx.beginPath(); const S = M.A.spec; [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]].forEach(([x, z], i) => { const [a2, b] = to(S.x + x, S.z + z); if (i) rx.lineTo(a2, b); else rx.moveTo(a2, b); }); rx.closePath(); rx.stroke();
    if (M.ring?.visible) { const [a2, b] = to(S.x, S.z); rx.strokeStyle = '#ff2a6a'; rx.beginPath(); rx.arc(a2, b, M.radius * k, 0, 7); rx.stroke(); }
    for (const p of M.pickups) if (p.gone <= 0) dot(p.o.position.x, p.o.position.z, p.gun ? GUNS[p.gun].color : LOOT[p.kind].color, p.gun ? 3 : 2);
    for (const f of M.foes) dot(f.g.position.x, f.g.position.z, f.team === self.team ? COLORS[self.team] : f.spec.boss ? '#ffd23f' : '#ff4040', f.spec.boss ? 6 : 3.5);
    for (const m of M.members.values()) if (!m.mine && !m.bot && !(m.ghost > 0)) { const peer = net.peers().find((q) => q.id === m.id); if (peer && (m.team === self.team || M.buffs.xray > 0 || peer.g.position.distanceTo(P.pos) < 45)) dot(peer.g.position.x, peer.g.position.z, COLORS[m.team], 4); }
    rx.restore();
    rx.fillStyle = '#fff'; rx.beginPath(); rx.moveTo(R, R - 7); rx.lineTo(R + 5, R + 5); rx.lineTo(R - 5, R + 5); rx.fill();
  }

  /* ----- the wire ----- */
  function onNet(from, d) {
    if (d.gul !== VERSION) return;
    if (d.k === 'open') {
      const peer = net.peers().find((p) => p.id === from);
      const l = { g: d.g, host: from, name: peer?.name || 'Someone', n: clamp(d.n | 0, 1, 3), w: d.w === 'fist' ? 'fist' : 'gun', map: MAPS[d.map] ? d.map : 'gut', at: clock };
      lobbies.set(d.g, l);
      return invite?.show(`gulag:${from}`, { title: `${l.name} opened a Gulag fight`, sub: `${l.n}v${l.n} · ${l.w === 'gun' ? 'blasters' : 'fists'}`, ttl: 90, act: () => {
        const why = busy(true); if (why) return ui.toast(why);
        invite.remove(`gulag:${from}`); join(d.g);
      } });
    }
    if (d.k === 'cancel') { invite?.remove(`gulag:${from}`); return lobbies.delete(d.g); }
    if (d.k === 'join') {
      if (!hosting || hosting.g !== d.g || hosting.members.some((m) => m.id === from) || hosting.members.length >= hosting.n * 2) return;
      hosting.members.push({ id: from, name: net.peers().find((p) => p.id === from)?.name || 'Player' });
      ui.toast(`${hosting.members.at(-1).name} is in (${hosting.members.length}/${hosting.n * 2}).`);
      if (hosting.members.length >= hosting.n * 2) launch(); else if (ui.open === 'gulag') menu();
      return;
    }
    if (d.k === 'go') {
      const l = lobbies.get(d.g);
      if (!l || l.host !== from || M || !Array.isArray(d.r)) return;
      if (busy(true)) { send(from, { k: 'quit', g: d.g }); return ui.toast('The fight started without you.'); }
      return begin({ g: d.g, r: d.r, w: d.w, map: d.map, n: d.n });
    }
    if (d.k === 'won' && watch?.g === d.g) { if (watch.team === d.t && clock - watch.at < 900) { G.s.cash += 50; audio.play('cash'); ui.toast('Your Gulag team won after you died. +$50'); save(); } watch = null; return; }
    if (!M || d.g !== M.g || !M.members.has(from)) return;
    const who = M.members.get(from);
    if (d.k === 'hit') { if (who.team !== M.self.team) hurtSelf(clamp(+d.d || 0, 0, 260), net.peers().find((p) => p.id === from)?.g.position); }
    else if (d.k === 'hp') { who.hp = clamp(+d.h || 0, 0, 999); who.max = clamp(+d.m || MAXHP, 1, 999); }
    else if (d.k === 'dead') { const enemy = who.team !== M.self.team; if (enemy) kill(who.name); gone(from, `${who.name} died`); }
    else if (d.k === 'fx') { if (Array.isArray(d.a) && Array.isArray(d.b)) { tracer(V(...d.a), V(...d.b), COLORS[who.team], .12); audio.play('gun'); } }
    else if (d.k === 'boom') { if (Array.isArray(d.p)) { boom(V(...d.p), clamp(+d.r || 5, 1, 8), '#ffb03a'); audio.play('crash'); } }
    else if (d.k === 'took') take(d.i | 0, false);
    else if (d.k === 'ghost') { who.ghost = LOOT.ghost.time; const peer = net.peers().find((p) => p.id === from); if (peer) peer.ghosted = true; }
    else if (d.k === 'quit') gone(from, `${who.name} left`);
  }
  /* someone died, disconnected or walked out */
  function gone(id, why) {
    for (const [g, l] of lobbies) if (l.host === id) lobbies.delete(g);
    if (hosting) hosting.members = hosting.members.filter((m) => m.id !== id);
    const m = M?.members.get(id); if (!m || m.mine) return;
    if (m.marker) { scene.remove(m.marker); scene.remove(m.bar); }
    const peer = net.peers().find((p) => p.id === id); if (peer) peer.ghosted = false;
    M.members.delete(id); feed(why || `${m.name} left the fight`, COLORS[m.team]);
    checkWin();
  }
  /* N: join the newest open fight from wherever you are */
  function hotkey() {
    const l = [...lobbies.values()].filter((o) => clock - o.at < 90).at(-1);
    if (!l) return ui.toast('No Gulag fight to join right now.');
    const why = busy(); if (why) return ui.toast(why);
    join(l.g);
  }
  function key(e) {
    if (!M) return;
    if (e.code === 'KeyL') return quit();
    if (M.offer && /^Digit[123]$/.test(e.code)) return perk(+e.code.at(-1) - 1);
    if (/^Digit[1-5]$/.test(e.code)) equip(Object.keys(GUNS)[+e.code.at(-1) - 1]);
    else if (e.code === 'KeyR') reload(); else if (e.code === 'KeyG') bomb(); else if (e.code === 'KeyQ') dash();
    else if (e.code === 'KeyV') { if (M.dead || M.start > 0) return; punchOnce(); }
    else if (e.code === 'KeyF') tapped = true;
  }

  const api = {
    menu, attack, update, quit, cancel, onNet, key, left: gone, hotkey, reload, bomb, dash, equip,
    practice: (o) => { Object.assign(chosen, o); practice(); }, get active() { return !!M; }, get match() { return M; }, get lobby() { return hosting; }, get open() { return lobbies; },
    host: (o) => { Object.assign(chosen, o); host(); }, launch, join, hurt: (n) => hurtSelf(n), perk, fire: (on) => { trigger = tapped = on; }, swing: null,
  };
  return api;
}
