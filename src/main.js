import { createShift } from './shift.js';
import { createAnimals } from './animals.js';
import { formCode } from './forms.js';
import { createPolice } from './police.js';
import { createSick } from './sick.js';
import * as THREE from 'three';
import { createMinimap } from './minimap.js';
import { createWaypoints } from './waypoints.js';
import { createShrine } from './factory.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { G, V, rr, rnd, pick, clamp, flush, mat } from './util.js';
import { ITEM } from './catalog.js';
import { model, createStudio } from './models.js';
import { inHouse } from './mansion.js';
import { createTrain } from './train.js';
import { COAST } from './coast.js';
import { buildWorld, buildCar, PARKED, height, LAKE, BASEMENT } from './world.js';
import { NEWCARS } from './newterrain.js';
import { buildScoot, SCOOTS } from './vehicles.js';
import { buildChair, buildSuper, buildHyper } from './vehicles.js';
import { createRide } from './ride.js';
import { createCarpool, roofSpot } from './carpool.js';
import { createVoice } from './voice.js';
import { allowed, createTraffic, roadDist, project, along, HALF } from './highway.js';
import { createTrips } from './trips.js';
import { createHell } from './hell.js';
import { createCircle } from './circle.js';
import { createImp } from './imp.js';
import { createBag } from './bag.js';
import { createRegulars } from './regulars.js';
import { createFishing } from './fishing.js';
import { createCritters } from './critters.js';
import { createRelics } from './relics.js';
import { createToys } from './toys.js';
import { createPortal } from './portal.js';
import { createArmy } from './army.js';
import { createDen } from './den.js';
import { createBaum } from './baum.js';
import { DELIS } from './delis.js';
import { SHUL_PEACE } from './suburb.js';
import { createVisions } from './visions.js';
import { createSocial } from './social.js';
import { createNice } from './nice.js';
import { createGuns } from './guns.js';
import { DIMS, DIM, arrival } from './dims.js';
import { inDim, inPocket, BOUNDS } from './beyond.js';
import { caveFloor, caveDeep } from './cave.js';
import { createFight } from './fight.js';
import { createGeek } from './geek.js';
import { nearestNode, createNPCs, updateNPCs, figure, hint, BARKS } from './npc.js';
import { createSky } from './env.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createHoops, CAGE } from './hoops.js';
import { createInvites } from './invites.js';
import { createCrew } from './crew.js';
import { createPool, HALL } from './pool.js';
import { createCasino } from './casino.js';
import { createPals } from './pals.js';
import { createFolks } from './folks.js';
import { createHeist } from './bawabeh.js';
import { createBowling, inAlley, ALLEY } from './bowling.js';
import { createXbox } from './xbox.js';
import { createJail } from './jail.js';
import { wear } from './tripcss.js';
import { createShip } from './ship.js';
import { createAbduct } from './abduct.js';
import { createSkin } from './skin.js';
import { createChest } from './chest.js';
import { createUndertow } from './undertow.js';
import { createGulag, GATE } from './gulag.js';
import { createAfk } from './afk.js';
import { createNet, ACT } from './net.js';
import { createQuests, defineGivers } from './quests.js';
import { MENU } from './uaua.js';
import { createTouch, isTouch } from './touch.js';
import { freshState, consume, simulate, give, take, TOUGH } from './sim.js';

const $ = (s) => document.querySelector(s);
const KEY = 'afterhours.save.v1';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* fixed for everyone: there is no settings screen */
G.opt = Object.freeze({ sens: 1, vol: .7, fov: 95, clock: 1, distort: 1 });
G.s = freshState(); G.fx = {}; G.tags = {}; G.happy = 0; G.rain = false; G.probes = {};
G.player = { pos: V(-8, 0, 3), vel: V(), yaw: 0, pitch: 0, grounded: true, eye: 1.65, seat: null };

const renderer = new THREE.WebGLRenderer({ canvas: $('#game'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 1, .08, 600);
const envMap = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environment = envMap;
const studio = createStudio(), ui = createUI(studio), audio = createAudio();
G.ui = ui; G.audio = audio; G.scene = scene;

/* ---------- world ---------- */
const seatFn = (F, x, z, ry, h, theater) => F.use(x, h + .2, z, theater ? 'Sit and watch' : 'Sit down', () => sit(F.p(x, 0, z), F.rot + ry, theater ? 1.9 : h + .65, theater), theater ? 2 : 1.9);
G.api = { seat: seatFn };
buildWorld(scene); flush(scene);
/* the world is big now, so only draw the parts near enough to see through the haze */
const DRAW = 220;
const chunkList = scene.children.filter((o) => o.visible && (o.isInstancedMesh || (o.isMesh && !o.matrixAutoUpdate)) && o.frustumCulled).map((m) => {
  if (!m.isInstancedMesh && !m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  const s = m.isInstancedMesh ? m.boundingSphere || (m.computeBoundingSphere(), m.boundingSphere) : m.geometry.boundingSphere;
  return { m, x: s.center.x + (m.isInstancedMesh ? 0 : m.position.x), z: s.center.z + (m.isInstancedMesh ? 0 : m.position.z), r: s.radius };
});
let cullAt = 0;
function cull(p) { if (clock < cullAt) return; cullAt = clock + .25; for (const c of chunkList) c.m.visible = Math.hypot(c.x - p.x, c.z - p.z) - c.r < DRAW; }
const sky = createSky(scene);
defineGivers(); createNPCs(scene);
const quests = createQuests(scene, { ui, audio, player: G.player });
G.questChips = quests.chips; G.questMarks = quests.marks;

/* point-light pool: only the nearest lights are real, so the count never changes */
const pool = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#fff', 0, 14, 1.6); scene.add(l); return l; });
let lightTick = 0;
function updateLights(dt, at) {
  if ((lightTick -= dt) < 0) {
    lightTick = .25;
    const near = G.lights.filter((l) => l.intensity > 0).map((l) => [l.pos.distanceToSquared(at) - l.range * l.range, l]).sort((a, b) => a[0] - b[0]);
    pool.forEach((p, i) => (p.userData.src = near[i]?.[1]));
  }
  for (const p of pool) { const s = p.userData.src; if (!s) { p.intensity = 0; continue; } p.position.copy(s.pos); p.color.set(s.color); p.intensity = s.intensity; p.distance = s.range * 1.3; }
}

/* ---------- collisions ---------- */
const grid = new Map(), CELL = 6;
for (const c of G.colliders) for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++) for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(c); }
/* things built after the world is laid out (the arenas) add their walls here */
function addSolid(c) {
  if (!G.colliders.includes(c)) G.colliders.push(c);
  for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++) for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(c); }
}
function hits(x, z, r, y0, y1, ignore) {
  const out = [], test = (c) => { if (c !== ignore && c.y1 > y0 && c.y0 < y1 && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) out.push(c); };
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) grid.get(i + ',' + j)?.forEach(test);
  G.cars.forEach((c) => test(c.box));
  return out;
}
function ground(x, z, y) {
  let g = (inHouse(x, z) ? BASEMENT_Y : height(x, z));
  /* deep water holds you up: you swim across it instead of walking into a wall you cannot see */
  if ((x > 150 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4) && caveFloor(x, z) === null) g = Math.max(g, -1.25);
  for (const p of G.platforms) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) g = Math.max(g, p.y);
  for (const c of hits(x, z, .2, y - .5, y + .4)) if (c.y1 <= y + .4) g = Math.max(g, c.y1);
  return g;
}

/* ---------- vehicles ---------- */
/* the first eight are cars and the rest are scoots; the server keeps the same order */
for (const [x, z, a, color] of [[74.3, 17, 0, '#b81d24'], [70, -10.5, Math.PI / 2, '#1864ab'], ...PARKED]) {
  const g = buildCar(color); g.position.set(x, height(x, z), z); g.rotation.y = a; scene.add(g);
  const car = { g, speed: 0, box: { y0: 0, y1: 1.5 } }; G.cars.push(car); setBox(car);
  G.interact.push({ pos: g.position, lift: 1, r: 3.2, label: () => carpool.label(car, 'Drive car'), act: () => drive(car) });
}
for (const [x, z, a] of SCOOTS) {
  const g = buildScoot(); g.position.set(x, height(x, z), z); g.rotation.y = a; scene.add(g);
  const rider = figure('player', () => .37); rider.g.rotation.y = Math.PI; rider.g.position.set(0, .2, .02); rider.g.visible = false; g.add(rider.g);
  rider.arms.forEach((arm, i) => arm.rotation.set(-1.13, 0, i ? .03 : -.03));
  const scoot = { kind: 'scoot', g, rider: rider.g, speed: 0, half: [.68, .24], box: { y0: 0, y1: .3 } }; G.cars.push(scoot); setBox(scoot);
  G.interact.push({ pos: g.position, lift: .9, r: 2.4, label: () => 'Ride the Scoot', act: () => drive(scoot) });
}
/* four places in the car list are kept for supercars; hidden ones wait to turn up somewhere */
const SUPERS = [['#b6ff2a', 'Vantor GT'], ['#ff7a18', 'Serpente V12'], ['#ff2fb0', 'Nyx Hyper'], ['#22e6ff', 'Kestrel RS']].map(([color, name]) => {
  const g = buildSuper(color); g.visible = false; scene.add(g);
  const it = { pos: g.position, lift: 1, r: 3.4, off: true, label: () => carpool.label(car, `Drive the ${name}`), act: () => drive(car) };
  const car = { g, speed: 0, top: 62, acc: 19, grip: 1.25, name, it, on: false, fresh: false, seen: 0, box: { y0: 0, y1: 1.3 } };
  G.cars.push(car); G.interact.push(it); g.position.set(0, -50, -900); setBox(car); return car;
});
/* two more that are always there, at the foot of the highway ramp. 134 m/s is 300 mph on the clock */
const HYPERS = [['#eef6ff', '#22e6ff', 'Halo X', 50, 82], ['#16101f', '#ff2fd0', 'Void Runner', 70, 82]].map(([color, glow, name, x, z]) => {
  const { g, flames } = buildHyper(color, glow); g.position.set(x, height(x, z), z); g.rotation.y = Math.PI; scene.add(g);
  const car = { g, flames, hyper: true, glow, name, speed: 0, top: 134.1, max: 161, acc: 36, brake: 62, grip: 1.55, boost: 1, box: { y0: 0, y1: 1.2 } };
  G.cars.push(car); setBox(car);
  G.interact.push({ pos: g.position, lift: 1, r: 3.6, label: () => carpool.label(car, `Drive the ${name}`), act: () => drive(car) });
  return car;
});
/* one car waiting at the gateway and at every travel post in the New Lands (server list is in the same order) */
NEWCARS.forEach(([x, z], i) => {
  const g = buildCar(['#e8590c', '#2f9e44', '#7048e8', '#f8f9fa', '#f59f00', '#0ca678', '#d6336c', '#1c7ed6'][i % 8]); g.position.set(x, height(x, z), z); g.rotation.y = -Math.PI / 2; scene.add(g);
  const car = { g, speed: 0, box: { y0: 0, y1: 1.5 } }; G.cars.push(car); setBox(car);
  G.interact.push({ pos: g.position, lift: 1, r: 3.2, label: () => carpool.label(car, 'Drive car'), act: () => drive(car) });
});
function showSuper(c, on) {
  if (c.on === on) return;
  c.on = on; c.g.visible = on; c.it.off = !on;
  if (on && G.playing && clock > 8) { ui.toast(`Rumour: a ${c.name} just turned up somewhere. ★ on your map.`); audio.play('horn'); }
}
/* when the shared world is out of reach, the same rules run here: two waiting, a new one ten minutes after one is taken */
const SUPER_SPOTS = [[44, 484, 0], [78, 494, Math.PI / 2], [40, -41, Math.PI / 2], [-20, -240, 0], [62, -296, Math.PI / 2], [-322, 30, 0], [-36, 244, Math.PI / 2], [118, 30, 0], [-190, -372, Math.PI / 2], [-262, -318, 0], [132, -45, 0], [-90, 4, Math.PI / 2], [344, 12, 0], [1036, 6, Math.PI / 2]];
const superDue = [];
function spawnSuper() {
  const slot = SUPERS.find((c) => !c.on) || SUPERS.filter((c) => !c.fresh && G.driving !== c).sort((a, b) => a.seen - b.seen)[0];
  if (!slot) return false;
  const free = SUPER_SPOTS.filter(([x, z]) => G.cars.every((c) => c === slot || Math.hypot(c.g.position.x - x, c.g.position.z - z) > 14));
  const [x, z, a] = pick(free); slot.g.position.set(x, height(x, z), z); slot.g.rotation.y = a; slot.speed = 0; slot.fresh = true; setBox(slot); showSuper(slot, true);
  return true;
}
function updateSupers() {
  if (net.status === 'on') return;
  if (!SUPERS.some((c) => c.on)) { spawnSuper(); spawnSuper(); }
  if (superDue.length && Date.now() >= superDue[0] && spawnSuper()) superDue.shift();
}
function setBox(c) { const s = Math.abs(Math.sin(c.g.rotation.y)), co = Math.abs(Math.cos(c.g.rotation.y)), [hl, hw] = c.half || [2.05, .95], hx = hl * s + hw * co, hz = hl * co + hw * s, p = c.g.position; Object.assign(c.box, { x0: p.x - hx, x1: p.x + hx, z0: p.z - hz, z1: p.z + hz }); }
let camYaw = 0;
function drive(car) { if (net.carTaken(G.cars.indexOf(car))) return car.kind ? ui.toast('Someone else is riding that one.') : carpool.board(car); if (car.it && net.status !== 'on' && car.fresh) { car.fresh = false; car.seen = Date.now(); superDue.push(Date.now() + 600000); }
  if (car.name) ui.toast(`${car.name}. Very fast. Very rare.`);
  if (G.s.stats.tox > 85) return ui.toast(car.kind ? "You can't even stand on it." : "You can't even find the ignition."); G.driving = car; P.seat = null; camYaw = 0; audio.play(car.kind ? 'click' : 'door'); ui.toast(car.kind ? 'W go · Shift turbo · A/D steer · Space brake · E hop off' : car.hyper ? 'W/S drive · hold SHIFT for the POWER BOOST · Space brake · E get out' : 'W/S drive · A/D steer · Space brake · H horn · E get out'); }
function leaveCar() {
  const c = G.driving, a = c.g.rotation.y, p = c.g.position;
  for (const [dx, dz] of [[1.9, 0], [-1.9, 0], [0, 3], [0, -3]]) {
    const x = p.x + Math.cos(a) * dx + Math.sin(a) * dz, z = p.z - Math.sin(a) * dx + Math.cos(a) * dz;
    if (!hits(x, z, .35, height(x, z) + .4, height(x, z) + 1.6).length) { P.pos.set(x, height(x, z), z); G.driving = null; c.speed = 0; P.yaw = a; audio.play('door'); return; }
  }
  ui.toast(c.kind ? "No room to hop off." : "No room to open the door.");
}
/* very fast and very light: it moves in small steps so it can't skip through a wall */
function updateScoot(dt) {
  const c = G.driving, g = c.g, turbo = keys.ShiftLeft || keys.ShiftRight, top = turbo ? 42 : 28;
  const gas = keys.KeyW ? 1 : keys.KeyS ? -1 : 0;
  if (gas > 0 && c.speed < top) c.speed += (c.speed < 0 ? 30 : turbo ? 26 : 17) * dt;
  if (gas < 0) c.speed -= (c.speed > 0 ? 36 : 8) * dt;
  c.speed *= 1 - (keys.Space ? 3 : .2) * dt;
  if (c.speed > top) c.speed = Math.max(top, c.speed - 16 * dt);
  c.speed = clamp(c.speed, -5, 42);
  const impaired = (G.tags.drunk || 0) + (G.tags.high || 0) * .5 + (G.tags.out || 0) + (G.tags.trippy || 0);
  const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) + Math.sin(clock * 1.7) * Math.min(.7, impaired * .45);
  const a = g.rotation.y + steer * dt * 2.7 * clamp(c.speed / 4, -1, 1) / (1 + Math.abs(c.speed) / 40);
  const n = Math.max(1, Math.ceil(Math.abs(c.speed) * dt / .3)), move = c.speed * dt / n;
  for (let i = 0; i < n; i++) {
    const nx = g.position.x - Math.sin(a) * move, nz = g.position.z - Math.cos(a) * move;
    const blocked = !allowed(nx, nz) || [-.45, 0, .45].some((o) => { const x = nx - Math.sin(a) * o, z = nz - Math.cos(a) * o; return hits(x, z, .3, height(x, z) + .4, height(x, z) + 1.5, c.box).length || height(x, z) < -.4; });
    if (!blocked) { g.position.set(nx, height(nx, nz), nz); g.rotation.y = a; continue; }
    const hard = Math.abs(c.speed);
    c.speed = hard > 14 ? 0 : -c.speed * .2;
    if (hard > 14) { audio.play('crash'); setBox(c); P.pos.copy(g.position); leaveCar(); if (!G.driving) fight.wipeout(Math.round(hard * .25)); return; }
    break;
  }
  setBox(c); P.pos.copy(g.position);
}
let scraped = 0;
function updateCar(dt) {
  const c = G.driving, g = c.g, p = g.position;
  const open = Math.abs(roadDist(p.x, p.z)) < HALF + 1, top = c.top || (open ? 36 : 19), acc = c.acc || (open ? 12 : 8);
  /* cars run for free: an empty tank used to stop every car at once with nothing to say why */
  const gas = keys.KeyW ? 1 : keys.KeyS ? -1 : 0;
  let push = acc, limit = top;
  if (c.hyper) {
    /* the boost burns for four seconds and takes eight to fill again */
    if (c.boost <= 0) c.dry = true; else if (c.boost > .25) c.dry = false;
    c.boosting = !c.dry && gas > 0 && !!(keys.ShiftLeft || keys.ShiftRight);
    c.boost = clamp(c.boost + (c.boosting ? -dt / 4 : dt / 8), 0, 1);
    if (c.boosting) { push = acc * 2.3; limit = c.max; }
  }
  if (gas > 0 && c.speed < limit) c.speed = Math.min(limit, c.speed + (c.speed < 0 ? 24 : push) * dt);
  if (gas < 0) c.speed -= (c.speed > 0 ? c.brake || 30 : 8) * dt;
  c.speed *= 1 - (keys.Space ? 2.8 : gas > 0 ? (c.hyper ? .004 : .04) : c.hyper ? .14 : .3) * dt;
  if (c.speed > limit) c.speed = Math.max(limit, c.speed - 14 * dt);
  c.speed = clamp(c.speed, -6, c.max || 62);
  const impaired = (G.tags.drunk || 0) + (G.tags.high || 0) * .5 + (G.tags.out || 0) + (G.tags.trippy || 0);
  const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) + (G.stick ? 0 : 0) + Math.sin(clock * 1.7) * Math.min(.7, impaired * .45);
  let a = g.rotation.y + steer * dt * 1.85 * (c.grip || 1) * clamp(c.speed / 7, -1, 1) / (1 + Math.max(0, Math.abs(c.speed) - 19) / 30);
  // the car model faces -z, so forward is (-sin, -cos); small steps so nothing is skipped at speed
  const n = Math.max(1, Math.ceil(Math.abs(c.speed) * dt / .7)), move = c.speed * dt / n;
  for (let i = 0; i < n; i++) {
    const nx = p.x - Math.sin(a) * move, nz = p.z - Math.cos(a) * move;
    const fence = !c.ghost && !allowed(nx, nz);
    if (fence && Math.abs(roadDist(p.x, p.z)) < HALF + 2) {
      /* scrape along the barrier instead of stopping dead */
      const s = project(p.x, p.z), q = along(s, 0), dir = -Math.sin(a) * q.tx - Math.cos(a) * q.tz >= 0 ? 1 : -1, d = roadDist(p.x, p.z), nudge = clamp(d, -13, 13) + (Math.abs(d) < 3 ? Math.sign(d || 1) * 1.2 : 0), back = along(s + dir * Math.abs(move), d + (nudge - d) * .2);
      a = Math.atan2(-q.tx * dir, -q.tz * dir); c.speed *= .96;
      if (clock - scraped > .6) { scraped = clock; if (Math.abs(c.speed) > 10) audio.play('crash'); }
      if (allowed(back.x, back.z)) p.set(back.x, height(back.x, back.z), back.z);
      g.rotation.y = a; break;
    }
    const blocked = fence || [-1.4, 0, 1.4].some((o) => { const x = nx - Math.sin(a) * o, z = nz - Math.cos(a) * o; return hits(x, z, .9, height(x, z) + .5, height(x, z) + 1.4, c.box).length || height(x, z) < -.4; });
    if (blocked) {
      if (Math.abs(c.speed) > 6) { audio.play('crash'); const dmg = Math.min(16, Math.round(Math.abs(c.speed) * .4)); G.s.stats.health -= dmg; G.s.cash = Math.max(0, G.s.cash - dmg * 2); ui.toast(`Crash! -${dmg} health, -$${dmg * 2} repairs`); }
      c.speed *= -.25; break;
    }
    p.set(nx, height(nx, nz), nz); g.rotation.y = a;
  }
  setBox(c);
  P.pos.copy(g.position);
}

/* ---------- traffic on the loop ---------- */
let ride = null;
let bumped = 0, combo = 0, comboAt = -99;
const cutEl = document.createElement('div'); cutEl.id = 'cut'; document.body.appendChild(cutEl);
const speedo = document.createElement('div'); speedo.id = 'speedo'; document.body.appendChild(speedo);
function updateTraffic(dt, t) {
  const c = G.driving, p = c ? c.g.position : P.pos, a = c?.g.rotation.y;
  const ev = traffic.update(dt, t, { x: p.x, y: p.y, z: p.z, car: !!c, riding: ride.active || aboard(), dt, vx: c ? -Math.sin(a) * c.speed : P.vel.x, vz: c ? -Math.cos(a) * c.speed : P.vel.z });
  const show = c && !ui.open;
  speedo.style.display = show ? 'block' : 'none'; if (show) speedo.innerHTML = `<b>${Math.round(Math.abs(c.speed) * 2.237)}</b> mph${c.hyper ? `<div class="boost" style="--c:${c.glow}">${c.boosting ? 'BOOSTING' : 'SHIFT · BOOST'}<i><u style="width:${Math.round(c.boost * 100)}%"></u></i></div>` : ''}`;
  if (clock - comboAt > 2.6) cutEl.style.opacity = 0;
  if (!ev || !G.playing || G.blacked || ride.active || aboard()) return;
  if (ev.type === 'miss') {
    combo = clock - comboAt < 5 ? combo + 1 : 1; comboAt = clock;
    const pay = Math.min(20, combo * 2); G.s.cash += pay; audio.play('whoosh');
    cutEl.textContent = `CUT UP x${combo}  +$${pay}`; cutEl.style.opacity = 1;
    return;
  }
  const push = Math.min(.8, ev.push + .05), nx = p.x + ev.nx * push, nz = p.z + ev.nz * push;
  if (allowed(nx, nz)) { p.x = nx; p.z = nz; if (c) { setBox(c); P.pos.copy(p); } }
  ev.c.v *= .9;
  if (clock - bumped < .9) return;
  bumped = clock; combo = 0;
  if (c) {
    audio.play('crash');
    if (ev.rel > 16) { const dmg = Math.min(10, Math.round(ev.rel * .25)); G.s.stats.health = Math.max(Math.min(12, G.s.stats.health), G.s.stats.health - dmg); c.speed *= c.hyper ? .72 : .4; ui.toast(`CRASH! -${dmg} health`); }
    else { c.speed *= .85; audio.play('horn'); }
  } else if (ev.rel > 5) { fight.wipeout(Math.min(25, Math.round(ev.rel))); ui.toast('A car clipped you. Maybe stay off the highway.'); }
}

/* ---------- viewmodel (hands) ---------- */
const handScene = new THREE.Scene(), handCam = new THREE.PerspectiveCamera(60, 1, .01, 10);
handScene.environment = envMap; handScene.environmentIntensity = .5;
const handSun = new THREE.DirectionalLight('#fff0dd', 1.4); handSun.position.set(1, 2, 1); const handAmb = new THREE.HemisphereLight('#cfe0ff', '#3a2a20', .8); handScene.add(handSun, handAmb);
function makeHand(side) {
  const g = new THREE.Group(), skin = mat('#c98f6b', { rough: .7 }), sleeve = mat('#2b2f3a', { rough: .9 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); };
  add(new THREE.CapsuleGeometry(.033, .045, 4, 12), skin, 0, 0, 0, 1.3);
  for (let i = 0; i < 4; i++) { add(new THREE.CapsuleGeometry(.0105, .032, 4, 8), skin, -side * .036, .027 - i * .019, -.028, 1.5, 0, 0); add(new THREE.CapsuleGeometry(.01, .022, 4, 8), skin, -side * .022, .027 - i * .019, -.052, 0, 0, 1.57); }
  add(new THREE.CapsuleGeometry(.012, .035, 4, 8), skin, -side * .016, .044, -.02, 1.0, side * .5);
  add(new THREE.CylinderGeometry(.031, .038, .09, 14), skin, side * .006, -.014, .075, 1.35, side * .12);
  add(new THREE.CylinderGeometry(.043, .058, .32, 16), sleeve, side * .03, -.06, .27, 1.33, side * .12);
  handScene.add(g); return g;
}
const rightHand = makeHand(1), leftHand = makeHand(-1);
rightHand.scale.setScalar(.72); leftHand.scale.setScalar(.72);
let heldModel = null, heldId = null, using = null, bob = 0;
const flame = new THREE.Mesh(new THREE.ConeGeometry(.006, .03, 8), new THREE.MeshBasicMaterial({ color: '#ffb53a', toneMapped: false })); flame.visible = false; handScene.add(flame);
const DURATION = { smoke: 4.2, vape: 3.6, drink: 2.4, eat: 2, pouch: 1.6, abstract: 2.6 };
const STREET = ['Cocaine', 'LSD', 'Mushrooms', 'MDMA', 'Ketamine', 'Opioids', 'Mystery', 'Salvia'];
function useHeld() {
  if (gulag.active) return gulag.attack();
  if (using || ui.open || !G.playing || fight.ko > 0) return;
  if (shift.active()) return ui.toast(`You are a ${shift.form().name}. You have no pockets.`);
  const it = G.s.held && ITEM[G.s.held];
  if (!it || !G.s.inv[it.id]) return ui.toast('Nothing in your hand. Open inventory (Tab).');
  if (!it.use) return ui.toast('You can sell that, not use it.');
  if (it.use === 'gun') return guns.shoot();
  if (it.use === 'hammer') return relics.lightning();
  if (it.use === 'portal') return portal.aim();
  if (it.use === 'web') return relics.shootWeb();
  if (it.use === 'firework') { toys.launch(); const slot = G.s.inv[it.id]; slot.left = (slot.left ?? it.charges) - 1; if (slot.left <= 0) take(it.id); return; }
  if (G.driving && ['Alcohol', 'Cannabis', 'Salvia', 'Mystery'].includes(it.cat)) return ui.toast('Not while driving.');
  if (it.cat !== 'Food & Drink' && G.campus && inBox(G.campus, P.pos.x, P.pos.z)) return ui.toast('Campus is substance-free. Not here.');
  if (it.cat !== 'Food & Drink' && it.cat !== 'Alcohol' && inBox(SHUL_PEACE, P.pos.x, P.pos.z)) return ui.toast(it.use === 'gun' ? 'No weapons here.' : 'Not in the shul. The drinks upstairs are another story.');
  if (STREET.includes(it.cat)) police.crime(`Using ${it.name} in front of an officer`);
  else if (['Cannabis', 'Alcohol'].includes(it.cat) && !inside()) police.crime(`${it.cat === 'Cannabis' ? 'Lighting up' : 'Drinking'} in public`);
  refreshHeld();
  if (it.use === 'smoke' || it.use === 'vape') { handScene.remove(heldModel); heldModel = it.use === 'vape' ? pen(it) : stick(it); heldId = undefined; handScene.add(heldModel); }
  using = { it, t: 0, dur: DURATION[it.use], done: false, stage: 0, held: 0, cut: false, blink: 0, sound: 0 };
}
function stick(it) {
  const g = new THREE.Group(), joint = it.model !== 'pack', cigar = it.model === 'cigar', w = cigar ? 1.5 : 1;
  const part = (r1, r2, h, c, y, e) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), mat(c, e ? { emissive: e, ei: 2 } : {})); o.position.y = y; g.add(o); };
  part(.0045 * w, .0045 * w, .025, cigar ? '#4a2a16' : joint ? '#c9a36b' : '#c98a45', .012); part((joint ? .007 : .0045) * w, .0045 * w, .062, cigar ? '#5a3520' : '#a59e8e', .056);
  const e = new THREE.Mesh(new THREE.CylinderGeometry((joint ? .0068 : .0044) * w, (joint ? .007 : .0045) * w, .006, 10), new THREE.MeshStandardMaterial({ color: '#4a4038', emissive: '#ff5a1f', emissiveIntensity: .8 })); e.position.y = .09; g.add(e); g.userData.ember = e.material;
  g.userData.stick = true; return g;
}
function pen(it) {
  const g = new THREE.Group(), led = new THREE.MeshStandardMaterial({ color: '#223', emissive: it.c2 || '#59d0ff', emissiveIntensity: .8 });
  const part = (r, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), m); o.position.y = y; g.add(o); };
  part(.0042, .022, mat('#15161a', { rough: .4 }), .011); part(.0068, .026, mat('#d9a93a', { opacity: .75, rough: .05, metal: .4 }), .035); part(.0075, .058, mat(it.c1, { metal: .6, rough: .3 }), .077); part(.0076, .006, led, .109);
  /* the blinking light: a bright tip with a halo, drawn over the hand */
  const flash = new THREE.Group(), glow = document.createElement('canvas'); glow.width = glow.height = 64;
  const gx = glow.getContext('2d'), gr = gx.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#8fe6ff'); gr.addColorStop(1, 'rgba(60,170,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glow), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); halo.scale.setScalar(.085); halo.renderOrder = 10;
  flash.add(halo, new THREE.Mesh(new THREE.SphereGeometry(.0085, 12, 8), new THREE.MeshBasicMaterial({ color: '#e8fbff', toneMapped: false }))); flash.position.y = .112; flash.visible = false; g.add(flash);
  if (it.id === 'robotdih') {
    /* a little metal head with red eyes */
    const bit = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
    const red = new THREE.MeshBasicMaterial({ color: '#ff1a1a', toneMapped: false });
    bit(.03, .022, .022, mat('#aab2c0', { metal: .7, rough: .3 }), 0, .07, 0);
    for (const s of [-.007, .007]) bit(.006, .006, .003, red, s, .074, .012);
    bit(.016, .003, .003, red, 0, .065, .012); bit(.0015, .018, .0015, red, .012, .09, 0);
  }
  g.userData.stick = true; g.userData.ember = led; g.userData.flash = flash; return g;
}
/* empty your hand: the item stays in your inventory */
function stow() {
  if (!G.s.held || using) return;
  G.s.held = null; audio.play('pickup'); save();
}
function refreshHeld() {
  const want = G.hand !== undefined ? G.hand : G.s.held;
  if (heldId === want) return;
  if (heldModel) handScene.remove(heldModel);
  heldId = want; heldModel = heldId ? model(ITEM[heldId]) : null;
  if (heldModel) handScene.add(heldModel);
}
function updateHands(dt, moving, sprint) {
  if (!using) refreshHeld();
  bob += dt * (moving ? (sprint ? 12 : 8) : 1.6);
  const by = Math.sin(bob) * (moving ? .012 : .003), bx = Math.cos(bob / 2) * (moving ? .01 : .002);
  let k = 0, tilt = 0, u = 0;
  if (using) {
    u = (using.t += dt) / using.dur;
    u = puffControl(dt, u);
    k = u < .3 ? u / .3 : u > .75 ? Math.max(0, (1 - u) / .25) : 1; k = k * k * (3 - 2 * k);
    const kind = using.it.use;
    if (using.stage === 0 && u > .28) { using.stage = 1; audio.play(kind === 'smoke' ? 'lighter' : kind === 'vape' ? 'vape' : kind === 'drink' ? (using.it.model === 'can' ? 'can' : 'drink') : kind); if (kind === 'drink' && using.it.model === 'can') setTimeout(() => audio.play('drink'), 250); }
    if (using.stage === 1 && u > (kind === 'smoke' || kind === 'vape' ? .78 : .68)) {
      using.stage = 2; const it = consume(using.it.id);
      if (it) sick.used(it, using.blinked ? 2.3 : 1);
      if (it?.id === 'salvia') shift.salvia();
      /* the alien yart: every second rip is one too many */
      if (it?.id === 'mothership' && (G.s.motherRips = (G.s.motherRips || 0) + 1) % 2 === 0) sick.force('green');
      if (it?.dim) enterDim(it);
      if (it?.id === 'brimstone') hell.dream();
      if (it?.id === 'noname') circle.start();
      if (it?.id === 'foreverroot') { G.s.forever = true; ui.toast('Your legs hum. You will never be tired again.'); }
      if (it?.id === 'robotdih') rollOut();
      if (it && (kind === 'smoke' || kind === 'vape')) {
        /* a longer pull means a bigger cloud and a stronger, longer effect */
        const blinked = using.blinked, f = blinked ? 2.3 : clamp(.75 + using.held * .13, .8, 1.9), act = G.s.active[G.s.active.length - 1];
        if (act?.id === it.id) { if (it.id === 'robotdih') act.power = 1; else { act.power *= f; act.dur *= Math.sqrt(f); } }
        if (using.held > 3) G.s.stats.tox += (it.tox || 0) * TOUGH * (f - 1);
        audio.play('exhale'); puff(blinked ? 130 : Math.round((kind === 'vape' ? 34 : 22) * clamp(using.held / 1.4, .6, 3.5)), kind === 'vape' ? '#e6eefc' : '#c4c1ba');
        if (blinked) { G.cough = 3.2; G.s.stats.lungs = Math.min(60, G.s.stats.lungs + 3); audio.play('cough'); ui.toast('You hit a blinker. Cough it out.'); }
      }
      if (it?.use === 'abstract') { fade(.55, 260); }
    }
    if (kind === 'drink') tilt = k * 1.15;
    if (u >= 1) { using = null; heldId = undefined; if (heldModel) handScene.remove(heldModel); heldModel = null; }
  }
  const kind = using?.it.use, mouth = kind === 'smoke' || kind === 'vape' || kind === 'pouch' || kind === 'eat' || kind === 'drink';
  const low = heldModel || using ? 0 : sprint ? .04 : .11;
  const rest = [.21 + bx, -.145 - low + by, -.44], target = mouth ? [.07, -.11, -.33] : [0, -.06, -.34];
  rightHand.position.set(...rest.map((v, i) => v + (target[i] - v) * k));
  if (kind === 'eat' && k > .9) rightHand.position.z += Math.sin(u * 40) * .018;
  rightHand.rotation.set(tilt * .7 + k * .15, -.25 - k * .2, .1 + k * .25);
  leftHand.visible = !G.driving && !!(moving || kind === 'smoke') && !(G.gulag && G.netHand);
  leftHand.position.set(-.23 - bx, (sprint ? -.21 : -.29) - by, -.44);
  if (kind === 'smoke' && k > .5) leftHand.position.set(-.07, -.17, -.38);
  leftHand.rotation.set(0, .25, -.1);
  rightHand.visible = !G.driving && !G.movie && !(G.gulag && G.netHand);
  if (G.movie) leftHand.visible = false;
  if (heldModel) {
    heldModel.visible = !G.driving;
    heldModel.scale.setScalar(using?.it.use === 'eat' && u > .5 ? Math.max(.4, 1.6 - u) : .95);
    const off = V(-.04, -.035, -.045).applyEuler(rightHand.rotation);
    heldModel.position.copy(rightHand.position).add(off);
    heldModel.rotation.set(rightHand.rotation.x + tilt * .4, rightHand.rotation.y - .15 + (kind === 'abstract' ? k * u * 9 : 0), rightHand.rotation.z - .1);
    if (kind === 'smoke' && k > .5) heldModel.rotation.x += .9;
    if (heldModel.userData.stick) { heldModel.scale.setScalar(.8); heldModel.position.copy(rightHand.position).add(V(-.032, .026, .012)); heldModel.rotation.set(.3, 0, .9); }
  }
  if (heldModel && !using && heldId && ITEM[heldId]?.use === 'gun') {
    const k = G.kick || guns.kick;
    rightHand.position.set(.19 + bx, -.15 + by + k * .012, -.4 + k * .05); rightHand.rotation.set(.05 + k * .25, -.12, .06);
    heldModel.scale.setScalar(1.35); heldModel.position.set(rightHand.position.x - .015, rightHand.position.y - .035, rightHand.position.z - .055); heldModel.rotation.set(.02 + k * .35, .04, 0);
    leftHand.visible = false;
  }
  const jab = fight.swing;
  if (jab > 0 && !G.driving) {
    const hand = fight.side > 0 ? rightHand : leftHand;
    hand.visible = true; hand.position.lerp(V(fight.side * .045, -.085, -.64), jab); hand.rotation.set(.1 * jab, -fight.side * .25 * (1 - jab), fight.side * .5 * jab);
    if (heldModel) heldModel.visible = false;
  }
  G.inhale = 0; flame.visible = false;
  if (kind === 'smoke' || kind === 'vape') mouthPose(dt, u, kind);
  blinkLight(dt);
  updateWisps(dt);
}
/* hold F to keep pulling; a cart cuts out and blinks at ten seconds */
const meter = document.createElement('div'); meter.id = 'puff'; meter.innerHTML = '<span></span><i><u></u></i>'; document.body.appendChild(meter);
const banner = document.createElement('div'); banner.id = 'blinker'; banner.textContent = 'BLINKER!'; document.body.appendChild(banner);
function puffControl(dt, u) {
  const kind = using.it.use;
  if (kind !== 'smoke' && kind !== 'vape') return u;
  const hold = (v) => { using.t = v * using.dur; return v; };
  if (using.blink > 0) { using.blink -= dt; return using.blink > 0 ? hold(.73) : u; }
  if (!using.cut && u >= .34 && u <= .68) {
    using.held = Math.min(10, using.held + dt);
    const holding = keys.KeyF && !ui.open;
    if (using.held >= 10) {
      using.cut = true;
      if (kind === 'vape') { using.blinked = true; using.blink = 2; audio.play('blink'); return hold(.73); }
    } else if (holding && u >= .55) {
      u = hold(.55);
      if (kind === 'vape' && (using.sound -= dt) < 0) { using.sound = 1; audio.play('vape'); }
    }
  }
  return u;
}
function blinkLight(dt) {
  const on = using?.blink > 0 && Math.sin(using.blink * 22) > 0, g = heldModel?.userData;
  if (g?.flash) { g.flash.visible = on; if (using?.blink > 0) g.ember.emissiveIntensity = on ? 6 : 0; }
  banner.style.display = using?.blink > 0 ? 'block' : 'none'; banner.style.opacity = on ? 1 : .35;
  const show = using && (using.it.use === 'smoke' || using.it.use === 'vape') && using.held > 0 && !ui.open;
  meter.style.display = show ? 'block' : 'none';
  if (show) { meter.firstChild.textContent = `${using.held.toFixed(1)}s`; const bar = meter.querySelector('u'); bar.style.width = using.held * 10 + '%'; bar.style.background = using.held > 8 ? '#ff4d5e' : using.held > 5 ? '#ffc24a' : '#7dffb3'; }
  if (G.cough > 0) G.cough -= dt;
}
/* the cigarette or device travels to the lips (bottom-centre of the view), is drawn on, then comes away */
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lipQ = new THREE.Quaternion(), handQ = new THREE.Quaternion(), lipE = new THREE.Euler(), lipP = V(), tipP = V();
let wispTimer = 0;
function mouthPose(dt, u, kind) {
  const smoke = kind === 'smoke', k = ease(0, .24, u) * (1 - ease(.68, .8, u)), draw = ease(.34, .5, u) * (1 - ease(.62, .7, u));
  G.inhale = draw;
  lipP.set(.004, -.094 - draw * .002, -.165);
  lipQ.setFromEuler(lipE.set(smoke ? -1.22 : -1.38, 0, -.06));
  if (heldModel) {
    handQ.setFromEuler(heldModel.rotation);
    heldModel.position.lerp(lipP, k); heldModel.quaternion.copy(handQ.slerp(lipQ, k));
    heldModel.scale.setScalar(.8);
    const ember = heldModel.userData.ember; if (ember) ember.emissiveIntensity = .8 + draw * 5 + Math.sin(clock * 40) * .25 * draw;
  }
  rightHand.position.lerp(V(.052, -.135, -.215), k);
  leftHand.visible = false;
  if (smoke && u > .14 && u < .4 && heldModel) {
    flame.visible = true; tipP.set(0, .098, 0).applyQuaternion(heldModel.quaternion).multiplyScalar(.8).add(heldModel.position);
    flame.position.copy(tipP).add(V(0, -.004 + Math.sin(clock * 50) * .001, 0)); flame.scale.setScalar(.55 + Math.sin(clock * 37) * .1);
  }
  if (smoke && u > .36 && u < .75 && heldModel && (wispTimer -= dt) < 0) { wispTimer = .09; tipP.set(0, .096, 0).applyQuaternion(heldModel.quaternion).multiplyScalar(.8).add(heldModel.position); wisp(tipP); }
}
const wisps = [];
function wisp(at) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#cfccc6', transparent: true, opacity: .3, depthWrite: false }));
  s.position.copy(at); s.scale.setScalar(.008); handScene.add(s); wisps.push({ s, t: 0, sway: rr(-1, 1) });
}
function updateWisps(dt) {
  for (let i = wisps.length - 1; i >= 0; i--) {
    const w = wisps[i]; w.t += dt; w.s.position.y += dt * .045; w.s.position.x += Math.sin(w.t * 5 + w.sway) * dt * .012;
    w.s.scale.setScalar(.008 + w.t * .022); w.s.material.opacity = .3 * Math.max(0, 1 - w.t / 1.4);
    if (w.t > 1.4) { handScene.remove(w.s); w.s.material.dispose(); wisps.splice(i, 1); }
  }
}

/* ---------- smoke puffs ---------- */
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const puffs = [];
function puff(n, color) {
  const dir = V(0, 0, -1).applyQuaternion(camera.quaternion);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, opacity: 0, depthWrite: false }));
    s.position.copy(camera.position).addScaledVector(dir, .32); s.position.y -= .09; scene.add(s);
    puffs.push({ s, v: dir.clone().multiplyScalar(rr(.5, 1.6)).add(V(rr(-.2, .2), rr(-.05, .22), rr(-.2, .2))), t: -i * .035 });
  }
}
let sporeTimer = 0;
function updateSpores(dt) {
  if (!G.playing || !G.s.active.some((a) => a.id === 'caps' && a.env > .15 && !a.crash) || (sporeTimer -= dt) > 0) return;
  sporeTimer = .12;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: ['#ff8ad8', '#8affc1', '#ffd36b', '#8ad4ff'][Math.floor(Math.random() * 4)], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const a = Math.random() * 6.28, r = rr(1.5, 7); s.position.set(camera.position.x + Math.cos(a) * r, camera.position.y + rr(-1.4, .8), camera.position.z + Math.sin(a) * r); scene.add(s);
  puffs.push({ s, v: V(rr(-.1, .1), rr(.25, .6), rr(-.1, .1)), t: 0, spore: true });
}
function updatePuffs(dt) {
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]; p.t += dt; if (p.t < 0) continue;
    p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(p.spore ? 1 : 1 - dt); p.v.y += dt * .08;
    p.s.scale.setScalar(p.spore ? .09 : .04 + p.t * .42); p.s.material.opacity = (p.spore ? .9 : .42) * Math.max(0, 1 - p.t / 3) * Math.min(1, p.t * 6);
    if (p.t > 3) { scene.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); }
  }
}

/* ---------- postprocessing ---------- */
const MAD = ['swirl', 'spin', 'ripple', 'melt', 'liquid', 'mirror', 'flip', 'slice', 'fish', 'tile', 'stretch', 'shear', 'zoom', 'invert', 'post', 'rings', 'bleed'];
const FXShader = {
  uniforms: { swirl: { value: 0 }, spin: { value: 0 }, ripple: { value: 0 }, melt: { value: 0 }, liquid: { value: 0 }, mirror: { value: 0 }, flip: { value: 0 }, slice: { value: 0 }, fish: { value: 0 }, tile: { value: 0 }, stretch: { value: 0 }, shear: { value: 0 }, zoom: { value: 0 }, invert: { value: 0 }, post: { value: 0 }, rings: { value: 0 }, bleed: { value: 0 }, tDiffuse: { value: null }, time: { value: 0 }, wob: { value: 0 }, chr: { value: 0 }, blur: { value: 0 }, sat: { value: 0 }, hue: { value: 0 }, vig: { value: 0 }, tun: { value: 0 }, bri: { value: 0 }, warm: { value: 0 }, green: { value: 0 }, toon: { value: 0 }, pixel: { value: 0 }, neon: { value: 0 }, ghost: { value: 0 }, vapor: { value: 0 }, noir: { value: 0 }, therm: { value: 0 }, sketch: { value: 0 }, matrix: { value: 0 }, kaleido: { value: 0 }, ocean: { value: 0 }, candy: { value: 0 }, disco: { value: 0 }, gold: { value: 0 }, res: { value: new THREE.Vector2(960, 540) } },
  vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time,wob,chr,blur,sat,hue,vig,tun,bri,warm,green,toon,pixel,neon,ghost,vapor,noir,therm,sketch,matrix,kaleido,ocean,candy,disco,gold; uniform float swirl,spin,ripple,melt,liquid,mirror,flip,slice,fish,tile,stretch,shear,zoom,invert,post,rings,bleed; uniform vec2 res; varying vec2 v;
    float hh(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
    vec3 disp(vec3 c){ c=max(c,0.); return pow(c/(1.+c),vec3(.4545)); }
    vec3 lin(vec3 g){ vec3 h=pow(clamp(g,0.,.93),vec3(2.2)); return h/(1.-h); }
    float lum(vec2 q){ vec3 c=texture2D(tDiffuse,q).rgb; float l=dot(c,vec3(.299,.587,.114)); return pow(l/(1.+l),.4545); }
    float edge(vec2 q,float w){ vec2 t=w/res; float a=lum(q+vec2(-t.x,t.y)),b=lum(q+vec2(0.,t.y)),c=lum(q+t),d=lum(q+vec2(-t.x,0.)),f=lum(q+vec2(t.x,0.)),g=lum(q-t),h=lum(q+vec2(0.,-t.y)),i=lum(q+vec2(t.x,-t.y));
      return length(vec2(c+2.*f+i-a-2.*d-g, a+2.*b+c-g-2.*h-i)); }
    vec3 sh(vec3 c,float a){ const vec3 k=vec3(.57735); return c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a)); }
    void main(){ vec2 c=v-.5; float r=length(c);
      vec2 p=v+wob*.012*vec2(sin(v.y*11.+time*1.7)+sin(v.y*23.-time), cos(v.x*9.+time*1.3));
      p=(p-.5)*(1.-wob*.02*sin(time*.9))+.5;
      p=mix(p, .5+c*(1.-r*.45), tun);
      if(pixel>.01){ vec2 g=res/(1.+pixel*6.); p=(floor(p*g)+.5)/g; }
      if(kaleido>.01){ vec2 q=p-.5; q.x*=res.x/res.y; float a=atan(q.y,q.x)+time*.15, d=length(q), s=.7854; a=abs(mod(a,s)-s*.5); q=vec2(cos(a),sin(a))*d*.82; q.x*=res.y/res.x; p=mix(p,.5+q.xy,kaleido); }
      p+=ocean*.007*vec2(sin(v.y*17.+time*1.9), cos(v.x*13.+time*1.6));
      if(mirror>.01) p.x=mix(p.x,min(p.x,1.-p.x),min(1.,mirror*1.4));
      if(flip>.5) p.y=1.-p.y;
      if(tile>.5) p=fract(p*4.);
      if(abs(swirl)>.01){ vec2 q=p-.5; float a=swirl*3.4*smoothstep(.8,0.,length(q))*(.65+.35*sin(time*1.3)); p=.5+mat2(cos(a),-sin(a),sin(a),cos(a))*q; }
      if(spin>.01){ vec2 q=p-.5; q.x*=res.x/res.y; float a=sin(time*.8)*1.2*spin; q=mat2(cos(a),-sin(a),sin(a),cos(a))*q*(1.-.2*spin); q.x*=res.y/res.x; p=.5+q; }
      if(ripple>.01){ vec2 q=p-.5; float d=length(q)+.0001; p+=q/d*sin(d*55.-time*8.)*.02*ripple; }
      if(melt>.01) p.y+=melt*(.5+.5*sin(p.x*23.+time*.7))*(.5+.5*sin(p.x*7.-time*.45))*.17;
      if(liquid>.01) p+=liquid*.032*vec2(sin(p.y*9.+time*2.+sin(p.x*7.)), cos(p.x*8.-time*1.7+sin(p.y*6.)));
      if(slice>.01){ float row=floor(p.y*24.), t=floor(time*9.); p.x+=step(.68,hh(vec2(row,t)))*(hh(vec2(row,t+1.))-.5)*.22*slice; }
      if(abs(fish)>.01){ vec2 q=p-.5; p=.5+q*(1.+fish*(dot(q,q)*1.8-.42)); }
      if(stretch>.01){ float k=stretch*.45*sin(time*2.); p=.5+(p-.5)*vec2(1.+k,1.-k); }
      if(shear>.01) p.x+=(p.y-.5)*sin(time*1.1)*.6*shear;
      if(zoom>.01) p=.5+(p-.5)*(1.-zoom*.24*(.5+.5*sin(time*2.4)));
      p=1.-abs(1.-mod(p,2.));
      vec2 o=c*chr*.02;
      vec3 col=vec3(texture2D(tDiffuse,p+o).r, texture2D(tDiffuse,p).g, texture2D(tDiffuse,p-o).b);
      if(blur>.01){ vec3 acc=col; float d=blur*.008*(.6+r); for(int i=0;i<8;i++){ float a=float(i)*.785; acc+=texture2D(tDiffuse,p+vec2(cos(a),sin(a))*d).rgb; } col=mix(col,acc/9.,min(1.,blur*2.));
        col=mix(col,texture2D(tDiffuse,p+vec2(sin(time*1.1),cos(time*.8))*blur*.03).rgb,min(.35,blur*.5)); }
      float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,max(0.,1.+sat));
      if(hue>.01) col=mix(col, max(vec3(0.),sh(col, sin(time*.35+r*5.)*2.6)), min(1.,hue));
      col*=1.+bri; col*=mix(vec3(1.),vec3(1.14,1.,.82),warm); col=mix(col, vec3(dot(col,vec3(.33)))*vec3(.62,1.28,.55)+vec3(0.,.05,0.), green);
      if(toon>.01){
        vec2 t=1.6/res; vec3 s=(col+texture2D(tDiffuse,p+vec2(t.x,0.)).rgb+texture2D(tDiffuse,p-vec2(t.x,0.)).rgb+texture2D(tDiffuse,p+vec2(0.,t.y)).rgb+texture2D(tDiffuse,p-vec2(0.,t.y)).rgb)/5.;
        vec3 g=pow(max(s,0.)/(1.+max(s,0.)),vec3(.4545)); float L=max(.02,dot(g,vec3(.299,.587,.114))); float band=(floor(L*4.+.75))/4.;
        g=clamp(mix(vec3(L),g,2.1)*(band/L)*1.02+.02,0.,.91); vec3 h=pow(g,vec3(2.2)); vec3 k=h/(1.-h);
        k*=1.-smoothstep(.16,.34,edge(p,1.3))*.96; col=mix(col,k,toon); }
      if(pixel>.01){ vec3 g=pow(max(col,0.)/(1.+max(col,0.)),vec3(.4545)); float d=mod(floor(p.x*res.x/(1.+pixel*6.))+floor(p.y*res.y/(1.+pixel*6.)),2.)*.035; g=floor(clamp(g*1.04+d-.018,0.,.93)*7.+.5)/7.; g=min(g,vec3(.93)); vec3 h=pow(g,vec3(2.2)); col=mix(col,h/(1.-h),pixel); }
      if(neon>.01){ float e=smoothstep(.07,.3,edge(p,1.2)); vec3 glow=.5+.5*cos(6.283*(p.x*.7+p.y*.5+time*.12+vec3(0.,.33,.67))); col=mix(col, col*.05+glow*e*2.4, neon); }
      if(ghost>.01){ float l=dot(col,vec3(.299,.587,.114)); col=mix(col, l*vec3(.55,.95,1.7)+vec3(.01,.02,.06), ghost*.85); }
      if(vapor>.01){ vec3 g=disp(col); float L=dot(g,vec3(.299,.587,.114)); vec3 k=L<.45?mix(vec3(.1,.02,.24),vec3(.86,.18,.62),L/.45):mix(vec3(.86,.18,.62),vec3(.45,.93,.93),clamp((L-.45)/.45,0.,1.));
        k=mix(k,g,.25); k*=.9+.1*step(.5,fract(v.y*res.y/4.)); col=mix(col,lin(k),vapor); }
      if(noir>.01){ float L=disp(vec3(dot(col,vec3(.299,.587,.114)))).r; L=smoothstep(.1,.82,L); L+=(hh(v*res+fract(time)*91.)-.5)*.16;
        float sx=hh(vec2(floor(time*11.),3.)); L+=step(abs(v.x-sx),.0012)*.35; L*=.93+.07*hh(vec2(floor(time*18.),7.));
        float boxed=step(.09,v.y)*step(v.y,.91); col=mix(col,lin(vec3(L))*boxed,noir); }
      if(therm>.01){ float L=clamp(disp(col).g*1.15+dot(disp(col),vec3(.3,0.,-.2)),0.,1.); vec3 k=mix(vec3(.02,.0,.2),vec3(.35,.0,.6),smoothstep(0.,.3,L)); k=mix(k,vec3(.9,.08,.2),smoothstep(.3,.5,L)); k=mix(k,vec3(.93,.65,.0),smoothstep(.5,.72,L)); k=mix(k,vec3(.93,.93,.8),smoothstep(.75,.95,L)); col=mix(col,lin(k),therm); }
      if(sketch>.01){ float e=smoothstep(.06,.34,edge(p,1.1)), L=lum(p); vec2 px=v*res; float h1=step(.6,fract((px.x+px.y)/7.)), h2=step(.6,fract((px.x-px.y)/7.));
        float shade=h1*smoothstep(.5,.2,L)*.3+h2*smoothstep(.3,.08,L)*.3; vec3 k=vec3(.91,.89,.82)-e*.78-shade-(hh(px)-.5)*.07; col=mix(col,lin(k),sketch); }
      if(matrix>.01){ vec2 cs=vec2(9.,14.), id=floor(v*res/cs), sub=floor(fract(v*res/cs)*vec2(4.,6.)); float L=lum((id+.5)*cs/res);
        float fall=fract(id.y/22.+time*(.25+hh(vec2(id.x,1.))*.6)+hh(vec2(id.x,2.))); float on=step(.5,hh(sub+id*7.+floor(time*(2.+hh(id)*5.))))*step(sub.x,2.5)*step(.5,sub.y);
        float g=on*(L*.75+pow(1.-fall,5.)*.55), base=lum(p), e=smoothstep(.07,.3,edge(p,1.1)); float k=g*.75+base*.42+e*.5; col=mix(col,lin(vec3(k*.14+g*.05,k,k*.24)),matrix); }
      if(ocean>.01){ vec3 g=disp(col)*vec3(.34,.78,.98)+vec3(0.,.04,.12); float ca=sin(v.x*38.+sin(v.y*21.+time*1.3)*2.+time)*sin(v.y*31.-time*1.7+sin(v.x*17.)*2.); g+=vec3(.15,.3,.3)*pow(max(ca,0.),3.)*.8; col=mix(col,lin(g),ocean); }
      if(candy>.01){ vec3 g=disp(col); float L=dot(g,vec3(.299,.587,.114)); g=mix(vec3(L),g,1.7); g=mix(g,vec3(.93,.62,.8)*(.55+L*.7),.34); col=mix(col,lin(g),candy); }
      if(disco>.01){ float beat=floor(time*2.2); vec3 k=.5+.5*cos(6.283*(hh(vec2(beat,5.))+vec3(0.,.33,.67))); col*=mix(vec3(1.),.45+k*1.15+.18*sin(time*13.8),disco); }
      if(gold>.01){ float L=smoothstep(.04,.9,disp(col).g); vec3 k=mix(vec3(.12,.06,.0),vec3(.86,.6,.08),smoothstep(0.,.55,L)); k=mix(k,vec3(.93,.9,.62),smoothstep(.55,1.,L)); vec2 cell=floor(v*res/3.); k+=step(.9965,hh(cell+floor(time*6.)))*.6; col=mix(col,lin(k),gold); }
      if(bleed>.01){ col.r=mix(col.r,texture2D(tDiffuse,p+vec2(.035*sin(time*2.),.01)).r,bleed); col.b=mix(col.b,texture2D(tDiffuse,p-vec2(.01,.035*cos(time*1.6))).b,bleed); }
      if(post>.01) col=mix(col,lin(floor(disp(col)*4.+.5)/4.),post);
      if(invert>.01) col=mix(col,lin(1.-disp(col)),invert);
      if(rings>.01) col*=mix(vec3(1.),.35+1.3*(.5+.5*cos(6.283*(r*3.2-time*.7+vec3(0.,.33,.67)))),rings*.8);
      col*=1.-smoothstep(.78-vig*.45-tun*.3,1.05-tun*.45,r*1.25)*min(.97,.35+vig);
      col+=(fract(sin(dot(v+time,vec2(12.9898,78.233)))*43758.5)-.5)*.012*(1.-toon);
      gl_FragColor=vec4(col,1.); }`,
};
const composer = new EffectComposer(renderer);
const worldPass = new RenderPass(scene, camera), handPass = new RenderPass(handScene, handCam); handPass.clear = false; handPass.clearDepth = true;
const trails = new AfterimagePass(.8), fxPass = new ShaderPass(FXShader);
[worldPass, handPass, fxPass, trails, new OutputPass()].forEach((p) => composer.addPass(p));

/* lowest graphics: 70% resolution, no shadows, no glow. Frame rate is uncapped (the browser follows the screen). */
function resize() {
  const ratio = isTouch() ? Math.min(.9, devicePixelRatio || 1) : .7;
  renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  camera.aspect = handCam.aspect = innerWidth / innerHeight; handCam.updateProjectionMatrix();
}
sky.sun.castShadow = false;
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 350));   // iPhone reports the old size for a moment
for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });   // no pinch or double-tap zoom
/* build every shader up front (torch on and off), so nothing stalls the first time it shows up */
function warmUp() {
  renderer.setRenderTarget(composer.readBuffer); /* shaders differ by target: build the ones the game really uses */
  for (const on of [true, false]) { torch.visible = on; renderer.compile(scene, camera); }
  renderer.compile(handScene, handCam);
  renderer.setRenderTarget(null);
}

/* ---------- input ---------- */
const keys = {}, P = G.player, canvas = $('#game');
let shrine = null;
let dragging = false, dragDist = 0;
/* A browser may refuse a lock (just after Esc, or without a click). That is never permanent: the next click tries again. */
const lock = () => { if (isTouch() || document.pointerLockElement === canvas) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* try again on the next click */ } };
const lockHint = document.createElement('div'); lockHint.id = 'lockhint'; lockHint.textContent = 'Click to lock the mouse'; document.body.appendChild(lockHint);
let wasLocked = false;
document.addEventListener('pointerlockchange', () => { const locked = document.pointerLockElement === canvas;
  /* a lock that arrives after a screen has opened would hide the cursor on it */
  if (locked && ui.open) { wasLocked = false; return document.exitPointerLock(); }
  if (wasLocked && !locked && G.playing && !ui.open && !G.api.pool?.active && !G.api.casino?.active && !G.api.xbox?.active) ui.pause(); wasLocked = locked; });
function look(dx, dy) {
  if (G.api.hoops?.active) return;
  const s = .0022 * G.opt.sens;
  if (G.driving || carpool.seated) camYaw -= dx * s; else P.yaw -= dx * s;
  P.pitch = clamp(P.pitch - dy * s, -1.45, 1.45);
}
canvas.addEventListener('pointerdown', (e) => { if (ui.open || !G.playing || G.api.bowling?.active || G.api.xbox?.active || e.pointerType === 'touch') return; audio.init(); if (G.api.hoops.active) { if (e.button === 0) G.api.hoops.press(); if (document.pointerLockElement !== canvas) lock(); return; } if (document.pointerLockElement === canvas) { if (e.button === 0) punch(); } else { dragging = true; dragDist = 0; lock(); } });
/* if the browser won't lock the mouse, a click that didn't drag still throws a punch */
addEventListener('pointerup', (e) => { if (G.api.hoops?.active && e.pointerType !== 'touch' && e.button === 0) G.api.hoops.release(); if (dragging && dragDist < 5 && e.button === 0 && document.pointerLockElement !== canvas) punch(); dragging = false; });
addEventListener('mousemove', (e) => { if (!G.playing || ui.open) return; if (document.pointerLockElement === canvas) look(e.movementX, e.movementY); else if (dragging) { dragDist += Math.abs(e.movementX); look(e.movementX * 1.6, e.movementY * 1.6); } });
/* the arrow keys look around, like a mouse you can hold down (the table games keep them for aiming) */
function arrowLook(dt) {
  const x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  if ((x || y) && G.playing && !ui.open && !G.api.xbox?.active && !G.api.bowling?.active && !G.api.pool?.active && !G.api.casino?.active) look(x * 1100 * dt, y * 750 * dt);
}
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyF') G.api.hoops?.release(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('keydown', (e) => {
  if (['Tab', 'Space'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
  if (!G.playing || G.afk) return;
  if (G.carried && !ui.open && !['Escape', 'KeyM'].includes(e.code)) return;
  if (ui.open) {
    if (e.code === 'Escape' || (e.code === 'Tab' && ui.open === 'inv') || (e.code === 'KeyI' && ui.open === 'inv') || (e.code === 'KeyM' && ui.open === 'map') || (e.code === 'KeyE' && ['shop', 'inspect', 'talk'].includes(ui.open))) { G.npcs.forEach((n) => (n.talking = false)); ui.close(); }
    return;
  }
  keys[e.code] = true;
  if (e.repeat) return;
  /* if the browser let go of the mouse, walking takes it back */
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft'].includes(e.code) && !xbox.active && !bowling.active && !(billiards.active || casino.active)) lock();
  if (G.abducted) { if (e.code === 'Escape') ui.pause(); return; }
  /* in the arena there is only moving, fighting, pausing and leaving */
  if (gulag.active) { if (e.code === 'Escape') ui.pause(); else gulag.key(e); return; }
  if (e.code === 'KeyY' && !e.repeat) return invites.hotkey();
  if (e.code === 'KeyN' && G.playing && !ui.open) return gulag.hotkey();
  if (saucer.flying) { if (e.code === 'Space') e.preventDefault(); if (e.code === 'KeyE') saucer.land(); else if (e.code === 'KeyM') ui.map(); else if (e.code === 'Escape') ui.pause(); return; }
  if (xbox.active) { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); return xbox.key(e); }
  if (casino.active) { if (e.code === 'Space') e.preventDefault(); return casino.key(e); }
  if (billiards.active) { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); return billiards.key(e); }
  if (bowling.active) { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); return bowling.key(e); }
  if (e.code === 'KeyQ' && !hoops.active) return social.pass();
  if (hoops.active) {
    if (e.code === 'KeyF') hoops.press(); else if (e.code === 'KeyQ' || e.code === 'KeyC') hoops.cross(); else if (e.code === 'KeyE') hoops.quit(); else if (e.code === 'KeyM') ui.map(); else if (e.code === 'Escape') ui.pause();
    return;
  }
  if (e.code === 'KeyE') interact();
  if (e.code === 'Tab' || e.code === 'KeyI') ui.inventory();
  if (e.code === 'KeyM') ui.map();
  if (e.code === 'Escape') ui.pause();
  if (e.code === 'KeyF') useHeld();
  if (e.code === 'KeyV') dance();
  if (e.code === 'KeyJ') quests.log();
  if (e.code === 'KeyL') { torch.visible = !torch.visible; audio.play('click'); }
  if (e.code === 'KeyX') stow();
  if (e.code === 'KeyH' && G.driving) audio.play('horn');
  if (e.code === 'KeyG' && G.s.held && !shift.active()) { if (ITEM[G.s.held]?.keep) return ui.toast('The Big Nice will not leave your hand.'); const id = G.s.held; take(id); drop(id); }
});
const touch = createTouch({
  keys, look,
  act: {
    wake: () => audio.init(), interact: () => (hoops.active ? hoops.quit() : interact()), use: () => (hoops.active ? hoops.press() : useHeld()), useUp: () => hoops.release(), punch: () => (hoops.active ? hoops.cross() : punch()), pass: () => social.pass(), horn: () => audio.play('horn'),
    bag: () => ui.inventory(), pause: () => ui.pause(), dance: () => dance(), quests: () => quests.log(),
    torch: () => { torch.visible = !torch.visible; audio.play('click'); },
    stow: () => stow(), voice: () => voice.toggle(),
    drop: () => { if (G.s.held && !shift.active()) { const id = G.s.held; take(id); drop(id); } },
  },
  state: () => {
    const playing = G.playing && !ui.open && !G.blacked;
    if (hoops.active) { const h = hoops.info(); return { playing, mode: 'hoop', prompt: playing ? 'Leave game' : '', item: h.label, ball: h.ball }; }
    if (gulag.active) return { playing, mode: 'gulag', prompt: '', item: '' };
    const mode = G.driving ? 'car' : shift.flying() ? 'fly' : G.chair > 0 ? 'chair' : P.seat ? 'seat' : 'foot';
    const prompt = !playing || shift.active() ? '' : G.driving ? (G.driving.kind ? 'Hop off' : 'Get out') : ride.active ? 'Hop off' : aboard() ? (carpool.seated ? 'Get out' : 'Hop off') : P.seat ? (P.seat.label?.() || 'Stand up') : target?.label() || '';
    const held = G.s?.held && G.s.inv[G.s.held] && !shift.active() ? ITEM[G.s.held]?.name : '';
    return { playing, mode, prompt, item: held };
  },
});
const torch = new THREE.SpotLight('#fff4e0', 40, 30, .5, .5, 1.3); torch.visible = false; scene.add(torch, torch.target);

/* ---------- interaction ---------- */
let target = null;
const fwd = V(), tmp = V();
function findTarget() {
  target = null; if (G.driving || aboard() || P.seat || shift.active() || hoops.active || G.api.bowling?.active || G.api.xbox?.active) return;
  camera.getWorldDirection(fwd);
  let best = .8;
  const consider = (it, pos) => {
    tmp.copy(pos).sub(camera.position); const d = tmp.length(); if (d > it.r) return;
    const dot = tmp.divideScalar(d).dot(fwd), score = dot + (it.r - d) * .012;
    if (dot > .78 && score > best) { best = score; target = it; }
  };
  for (const it of G.interact) if (!it.off && Math.abs(it.pos.x - P.pos.x) < Math.max(5, it.r) && Math.abs(it.pos.z - P.pos.z) < Math.max(5, it.r)) consider(it, it.lift ? tmp.copy(it.pos).setY(it.pos.y + it.lift).clone() : it.pos);
  for (const n of G.npcs) if (n.g.visible && !n.dead && n.role !== 'audience' && n.role !== 'dancer') consider(n.it ||= { r: 2.6, label: () => (social.asking(n) ? `Pass to ${n.name}` : guns.canRob(n) ? `Stick up ${n.name}` : `Talk to ${n.name}`), act: () => (social.asking(n) ? social.pass() : guns.canRob(n) ? guns.startRob(n) : n.onTalk ? n.onTalk(n) : n.quest ? quests.talk(n) : n.role === 'bouncer' ? bouncer() : n.role === 'cook' ? job() : n.role === 'walker' && folks.appendix(n) ? 0 : ui.talk(n)) }, V(n.g.position.x, n.g.position.y + 1.45, n.g.position.z));
  /* armed: the person behind the counter comes before the counter itself */
  if (guns.armed()) {
    let near = null, d = 5.5;
    for (const n of G.npcs) if (n.g.visible && guns.canRob(n)) { const q = V(n.g.position.x, n.g.position.y + 1.45, n.g.position.z).sub(camera.position), l = q.length(); if (l < d && q.divideScalar(l).dot(fwd) > .8) { d = l; near = n; } }
    if (near) { target = { r: 5.5, pos: near.g.position, label: () => `Stick up ${near.name}`, act: () => guns.startRob(near) }; best = 9; }
  }
  if (social.holdingShareable()) for (const p of net.peers()) if (p.g.visible) consider(p.give ||= { r: 3, label: () => `Pass to ${p.name}`, act: () => social.pass() }, V(p.g.position.x, p.g.position.y + 1.45, p.g.position.z));
  for (const p of pickups) if (p.mesh.visible) consider(p.it, p.mesh.position);
  if (fishing.active) target = { label: () => (fishing.state === 'bite' ? 'HOOK IT!' : fishing.state === 'reel' ? 'Reeling…' : 'Reel in'), act: () => fishing.press() };
  else if (!target) { const water = fishing.spot(); if (water) target = { label: () => `Cast your line (${water.kind})`, act: () => fishing.start(water) }; }
}
function interact() {
  if (G.abducted || gulag.active) return;
  if (fishing.active) return fishing.press();
  if (saucer.flying) return saucer.land();
  if (shift.active() || fight.ko > 0) return;
  if (ride.active) return ride.hopOff();
  if (aboard()) return carpool.leave();
  if (G.driving) return leaveCar();
  if (P.seat?.train) return P.seat.use();
  if (P.seat) return stand();
  if (target) { audio.init(); audio.play('click'); target.act(); }
}

/* ---------- pickups ---------- */
const pickups = [];
const canGeo = new THREE.CylinderGeometry(.035, .035, .12, 10), canMat = mat('#b8bcc4', { metal: .9, rough: .3 });
function addPickup(p) {
  let mesh;
  if (p.id === 'can') mesh = new THREE.Mesh(canGeo, canMat);
  else if (p.id === 'wallet' || p.id === 'bills') mesh = new THREE.Mesh(new THREE.BoxGeometry(.16, .03, .1), mat(p.id === 'wallet' ? '#5a3a20' : '#4f9d5b'));
  else if (p.id === 'caps' || ITEM[p.id]?.shroom) mesh = shroomPatch(p.id);
  else { mesh = model(ITEM[p.id]); mesh.scale.setScalar(p.id === 'tape' ? 2 : 1.6); }
  /* the dimension drugs give off a faint glow, so a careful look finds them */
  if (ITEM[p.id]?.dim) { const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: ITEM[p.id].c2, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(.5); mesh.add(halo); }
  mesh.position.set(p.x, p.y, p.z); scene.add(mesh);
  const o = { ...p, mesh };
  o.it = { r: 2.6, label: () => (p.id === 'can' ? 'Pick up empty can' : p.id === 'wallet' ? 'Pick up wallet' : p.id === 'bills' ? 'Pick up cash' : `Pick up ${ITEM[p.id].name}`), act: () => grab(o) };
  pickups.push(o);
}
function removePickup(o) { scene.remove(o.mesh); pickups.splice(pickups.indexOf(o), 1); }
function grab(o) {
  removePickup(o); audio.play('pickup');
  if (o.wild) regrow.push({ at: Date.now() + REGROW_MS, id: o.id, x: o.x, y: o.y, z: o.z, stash: o.stash });
  if (o.key) G.s.taken.push(o.key);
  if (o.id === 'can') { G.s.cans++; ui.toast(`Empty can (${G.s.cans}). Recycle at uaua.`); }
  else if (o.id === 'bills') { const v = 5 + Math.floor(rnd() * 25); G.s.cash += v; ui.toast(`Found $${v}`); }
  else if (o.id === 'wallet') ui.choice('A lost wallet', 'There is $60 inside, and an ID with a Maple Street address.', [['Keep the cash', () => { G.s.cash += 60; ui.toast('+$60. You try not to think about it.'); }], ['Return it', () => { G.s.cash += 25; give('choc', 2); ui.toast('Owner was thrilled: $25 reward and chocolate.'); }]]);
  else { give(o.id); if (ITEM[o.id].dim) { G.s.held = o.id; heldId = undefined; audio.play('abstract'); ui.toast(`You found ${ITEM[o.id].name}. Press F to take it.`); } else ui.toast(`Picked up ${ITEM[o.id].name}${o.stash ? '. Somebody will restock it.' : o.wild ? '. More will grow here in 2 minutes.' : ''}`); }
}
function drop(id) { const d = V(0, 0, -1.1).applyAxisAngle(V(0, 1, 0), P.yaw), x = P.pos.x + d.x, z = P.pos.z + d.z; addPickup({ id, x, z, y: ground(x, z, P.pos.y + .3) + .02 }); }
const SHROOMS = [[-136, 10], [-188, 8], [-140, -22], [-170, -58], [-196, 52], [-214, 28], [-160, 76], [-126, -46]];
const shroomGlow = new THREE.MeshStandardMaterial({ color: '#c0392b', emissive: '#ff5a3c', emissiveIntensity: .9, roughness: .5 });
const shroomSkin = {};
function shroomPatch(id) {
  const g = new THREE.Group(), stem = mat('#efe7d2', { rough: .8 }), dot = mat('#fff6e0'), it = ITEM[id];
  const skin = it?.shroom ? (shroomSkin[id] ||= new THREE.MeshStandardMaterial({ color: it.c1, emissive: it.c1, emissiveIntensity: 1.1, roughness: .5 })) : shroomGlow;
  if (it?.shroom) g.scale.setScalar(2.4);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, r = .07 + i * .045, h = .12 + (i * 7 % 5) * .035, x = Math.cos(a) * r, z = Math.sin(a) * r, k = .6 + (i * 3 % 4) * .18;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.018 * k, .028 * k, h, 8), stem); s.position.set(x, h / 2, z);
    const c = new THREE.Mesh(new THREE.SphereGeometry(.085 * k, 14, 8, 0, 7, 0, 1.55), skin); c.position.set(x, h - .01, z); g.add(s, c);
    for (let j = 0; j < 3; j++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.012 * k, 6, 4), dot); d.position.set(x + Math.cos(j * 2.1) * .04 * k, h + .065 * k, z + Math.sin(j * 2.1) * .04 * k); g.add(d); }
  }
  return g;
}
const canSpots = [[-20, -8], [10, 8.5], [40, -8.5], [-44, 8], [24, 30], [48, 36], [39, 40], [-66, -40], [20, -40], [138, 20], [-146, 45], [-3, 55], [70, 6], [-90, -8], [33, 12]];
/* wild patches never run out: each one is back two minutes after you pick it. Ones you drop yourself do not. */
const REGROW_MS = 120000, regrow = [];
const wildPatch = (x, z, id = 'caps') => addPickup({ id, x, z, y: height(x, z), wild: true });
/* two patches of each kind in mushroom land */
const LAND_SHROOMS = ['ember', 'moon', 'jester', 'pixie', 'titan'].flatMap((n, i) => [[-312 - i * 9, -18 + i * 9], [-372 - i * 14, 58 - i * 27]].map(([x, z]) => [x, z, 'shroom_' + n]));
/* the five that open other dimensions, each lying somewhere out of the way */
const hidden = (d) => addPickup({ id: d.drug, x: d.hide[0], z: d.hide[1], y: height(...d.hide) + .35, wild: true });
function updateRegrow() { for (let i = regrow.length - 1; i >= 0; i--) if (Date.now() >= regrow[i].at) { const [r] = regrow.splice(i, 1), d = DIMS.find((q) => q.drug === r.id); d ? hidden(d) : addPickup({ id: r.id, x: r.x, y: r.y, z: r.z, wild: true, stash: r.stash }); } }
function resetPickups() {
  regrow.length = 0; [...pickups].forEach(removePickup);
  for (const p of G.pickups) if (!G.s.taken.includes(p.key)) addPickup(p);
  for (const [x, z] of canSpots) addPickup({ id: 'can', x, z, y: height(x, z) + .08 });
  addPickup({ id: 'water', x: -143, z: 45, y: height(-143, 45) });
  for (const [x, z] of SHROOMS) wildPatch(x, z);
  for (const [x, z, id] of LAND_SHROOMS) wildPatch(x, z, id);
  DIMS.forEach(hidden);
}

/* ---------- actions ---------- */
let fadeTimer;
const SHADY = ['black', 'trench', 'whisper', 'dot'];
function fade(opacity, ms, text = '') { const f = $('#fade'); f.textContent = text; f.style.opacity = opacity; clearTimeout(fadeTimer); fadeTimer = setTimeout(() => (f.style.opacity = 0), ms); }
function teleport(x, z, yaw) { cullAt = 0; G.dropWeb?.(); ride?.drop(); carpool.drop(); P.pos.set(x, height(x, z), z); P.yaw = yaw; P.pitch = 0; P.vel.set(0, 0, 0); P.seat = null; P.slide = null; P.lean = 0; G.driving = null; G.movie = null; }
function sit(pos, yaw, eye, theater) {
  P.seat = { pos, eye, back: P.pos.clone(), theater }; P.yaw = yaw; P.pitch = theater ? .05 : 0; audio.play('click');
  if (theater) { if (G.s.ticket) { G.movie = { t: 0 }; G.s.ticket = false; ui.toast('The lights dim. Now showing: Long Drive Home. (E to leave)'); } else ui.toast('No ticket — nothing is playing for you. Box office is in the lobby.'); }
}
function stand() { P.pos.copy(P.seat.back); P.seat = null; G.movie = null; G.dancing = false; }
function dance() { if (P.seat || G.driving || aboard()) return; G.dancing = !G.dancing; if (G.dancing) ui.toast(G.club.pos.distanceTo(P.pos) < 14 ? 'You hit the floor. (V to stop)' : 'Dancing to the music in your head. (V to stop)'); }
function buy(it, p, shop) {
  const s = G.s;
  if (s.cash < p) { audio.play('no'); return ui.toast('Not enough cash. Try odd jobs, cans, or selling.'); }
  if ((G.tags.drunk || 0) > 1.6 && ['Alcohol'].includes(it.cat)) { audio.play('no'); return ui.toast('"You\'ve had enough. Come back later."'); }
  if (SHADY.includes(shop)) police.crime('Buying from a street dealer');
  s.cash -= p; give(it.id); if (!s.held) s.held = it.id; audio.play('cash'); ui.toast(`Bought ${it.name}`);
  if (ui.open === 'inspect') ui.close();
}
function ticket() { if (G.s.ticket) return ui.toast('You already have a ticket. Theater 1, any centre seat.'); if (G.s.cash < 12) return ui.toast('$12 a ticket.'); G.s.cash -= 12; G.s.ticket = true; audio.play('cash'); ui.toast('One ticket, Theater 1. Sit in a centre seat.'); }
function job() {
  if (G.job) return ui.choice('Rosie', `"That order is for ${G.job.num} Maple Street. Ring the bell."`, [['Open menu', () => ui.shop('diner')], ['On my way', null]]);
  ui.choice('Rosie', '"Hungry, or looking for work? I have an order that needs legs."', [['Open menu', () => ui.shop('diner')], ['Take delivery', () => { const num = 1 + Math.floor(Math.random() * 12); G.job = { num, pay: 40 + num * 3 }; ui.toast(`Deliver to ${num} Maple Street — see map (M).`); }], ['Later', null]]);
}
function doorbell(num) {
  audio.play('click');
  if (G.job?.num === num) { G.s.cash += G.job.pay; audio.play('cash'); ui.toast(`${pick(['A goose in a bathrobe takes the bag.', 'A hand comes out of the mail slot and high-fives you.', 'Someone identical to you opens the door and tips.', 'The door opens. Nobody. The bag floats inside.', 'A very old baby signs for it.'])} +$${G.job.pay}`); G.job = null; return; }
  ui.choice(`${num} Maple Street`, pick(['A voice through the door: "Not interested!"', 'Porch light flickers. Nobody answers.', '"Wrong house, friend. Have a good night."', 'A dog barks. You back away slowly.']), [['Leave', null]]);
}
function knock(label) { audio.play('click'); ui.toast(label.includes('BANK') ? 'Closed. A sign says: cash only town, keep it in your pocket.' : `${label.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())} is shut tonight. Somebody inside is watching TV.`); }
function sleep() { save(); audio.play('click'); ui.toast('Game saved.'); }
function fridge() { const S = G.s.stats; if (G.fridgeDay === G.s.day) return ui.toast('Empty until tomorrow.'); G.fridgeDay = G.s.day; S.hunger = Math.min(100, S.hunger + 30); audio.play('eat'); ui.toast('Cold leftovers.'); }
function clinic() { if (G.s.cash < 20) return ui.toast('Check-up costs $20.'); G.s.cash -= 20; G.s.stats.health = 200; G.s.stats.tox = 0; G.s.active = []; fade(1, 900, 'Check-up…'); ui.toast('You feel human again.'); }
function refuel() { ui.toast('No need. Every car runs for free now.'); }
function cashCans() { if (!G.s.cans) return ui.toast('No cans to recycle.'); const v = G.s.cans * 2; G.s.cash += v; G.s.cans = 0; audio.play('cash'); ui.toast(`Recycled: +$${v}`); }
function cache(key, cash, items, note) {
  if (G.s.taken.includes('cache_' + key)) return ui.toast('Nothing else here.');
  G.s.taken.push('cache_' + key); G.s.cash += cash; items.forEach((i) => give(i)); audio.play('pickup');
  ui.choice('Hidden stash', `${note}<br><br>Found $${cash}, ${items.map((i) => ITEM[i].name).join(' and ')}.`, [['Take it', null]]);
}
function bouncer() {
  if (G.s.stats.tox > 65) return ui.choice('Big Ray', '"Not like that you don\'t. Get some water. Walk it off."', [['Fine', null]]);
  ui.choice('Big Ray', pick(['"Dance floor is open. Behave."', '"No trouble tonight, yeah?"', '"You want Nico? Never heard of him. Try round the back, after dark."']), [['Thanks', null]]);
}
function reaction(n) {
  if (n.persona === 'cop') return (G.tags.drunk || 0) > .5 || (G.tags.high || 0) > .5 ? 'You walking a straight line there?' : null;
  if (n.lines) return n.lines[Math.floor(Math.random() * n.lines.length)];
  const t = G.tags, line = (o) => o[n.persona] || o.any;
  if ((t.drunk || 0) > .9) return line({ grumpy: 'Watch where you stagger.', friendly: 'Whoa, easy. Maybe a water?', any: "Somebody's had a few." });
  if ((t.out || 0) > .4) return line({ paranoid: "Your eyes are doing something. Stay back.", any: 'Hey… are you okay? Sit down.' });
  if ((t.trippy || 0) > .3) return line({ chill: 'Enjoy the colours, friend.', any: 'Why are you staring at the lamp post?' });
  if ((t.wired || 0) > .4) return line({ chatty: 'You talk faster than me right now!', any: 'Slow down, breathe.' });
  if ((t.high || 0) > .4) return line({ grumpy: 'You reek.', chill: 'Niiice.', any: 'Those are some red eyes.' });
  if (G.smoked > 2) return line({ grumpy: 'Blow that somewhere else.', friendly: 'Those things will get you.', any: '*cough*' });
  if (G.dancing && n.role !== 'walker') return 'Nice moves.';
  if (n.wants) return 'Hey, spare a smoke?';
  if (G.rain && rnd() < .04) return 'Of course it rains now.';
  if (BARKS[n.persona] && rnd() < .3) return pick(BARKS[n.persona]);
  return null;
}
const bubbles = [];
function bubble(n, text) { const d = document.createElement('div'); d.className = 'bubble'; d.textContent = text; $('#hud').append(d); bubbles.push({ d, n, t: 3.5 }); }
function updateBubbles(dt) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i]; b.t -= dt; const p = V(b.n.g.position.x, b.n.g.position.y + 2.1, b.n.g.position.z).project(camera);
    b.d.style.display = p.z < 1 && b.n.g.visible ? '' : 'none'; b.d.style.left = (p.x + 1) / 2 * innerWidth + 'px'; b.d.style.top = (1 - p.y) / 2 * innerHeight + 'px';
    if (b.t < 0) { b.d.remove(); bubbles.splice(i, 1); }
  }
}
const impairment = () => (G.tags.drunk || 0) + (G.tags.high || 0) * .5 + (G.tags.out || 0) + (G.tags.trippy || 0);
function spew() {
  const dir = V(0, -.5, -1).applyQuaternion(camera.quaternion);
  for (let i = 0; i < 34; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: pick(['#9acd32', '#b5a642', '#6b8e23']), transparent: true, opacity: 0, depthWrite: false }));
    s.position.copy(camera.position).addScaledVector(dir, .35); scene.add(s);
    puffs.push({ s, v: dir.clone().multiplyScalar(rr(1, 2.6)).add(V(rr(-.3, .3), rr(-1.2, .1), rr(-.3, .3))), t: -i * .028, spore: true });
  }
}
const sick = createSick({ ui, audio, spew });
const police = createPolice({ player: P, hits, ui, audio, nearestNode, impaired: impairment, arrest });
const shift = createShift({ scene, camera, player: P, keys, hits, ui, audio, bubble, onShift: () => { police.clear(); using = null; audio.play('abstract'); } });
const animals = createAnimals({ scene, player: P, hits, audio, bubble: (a, text) => bubble(a, text) });
const fight = createFight({ player: P, hits, ui, audio, police, animals, bubble: (n, text) => bubble(n, text), net: { peers: () => net.peers(), punch: (id) => net.punch(id) } });
/* left click: only with both hands free and your feet on the ground */
function punch() { if (G.abducted || fishing.active) return; if (G.s.held === 'portalgun' && G.s.inv.portalgun && G.playing && !ui.open && !G.driving) return portal.aim(); if (relics.holding() && G.playing && !ui.open && !G.driving) return relics.holding() === 'mjolnir' ? relics.throwHammer() : relics.shootWeb(); if (gulag.active) return gulag.attack(); if (saucer.flying) return saucer.fire(); if (G.playing && !G.api.hoops.active && !ui.open && !G.driving && !carpool.seated && !P.seat && !using && !G.blacked && !G.s.jail?.court && !shift.active() && !(G.hurl > 0) && !(G.chair > 0)) { if (guns.armed()) { guns.shoot(); bag.hit(1.4); imp.hit(); } else if (fight.punch()) { bag.hit(); imp.hit(); } } }
let geek = null;
const wantedBar = document.createElement('div'); wantedBar.id = 'wanted'; wantedBar.textContent = '🚔 WANTED — run or get out of sight'; document.body.appendChild(wantedBar);
/* caught: your pockets are emptied and you are dropped back at your own apartment */
function arrest(reason) {
  if (G.blacked || G.s.jail) return; G.blacked = true;
  ui.close(); shift.stop(); carpool.drop(); if (G.driving) leaveCar();
  const s = G.s;
  using = null; heldId = undefined; G.dancing = false; G.job = null;
  s.inv = Object.fromEntries(Object.entries(s.inv).filter(([k]) => ITEM[k]?.keep)); s.held = null; s.active = []; s.stats.tox = Math.min(s.stats.tox, 20); sick.clear();
  hoops.cancel(); billiards.cancel(); casino.cancel(); heist.cancel(); bowling.cancel(); xbox.cancel(); saucer.cancel(); abduct.cancel(); skin.cancel(); gulag.cancel(); fight.reset(); G.chair = 0; circle.stop(); visions.stop(); G.s.hell = null; jail.enter(reason);
  fade(1, 4200, `BUSTED\n\n${reason}.\nEverything in your pockets was taken.\nYou are going to court.`);
  save();
  setTimeout(() => (G.blacked = false), 1500);
}
const HOME = [82.5, 17, Math.PI / 2];
const jail = createJail({ player: P, ui, audio, teleport: (...a) => teleport(...a), fade, save, home: () => teleport(...HOME), hunt: (why) => police.alarm(why) });
Object.assign(G.api, { jailSal: () => jail.sal(), jailHear: () => jail.hear(), jailFind: (id) => jail.find(id), jailRattle: () => jail.rattle(), jailPhone: () => jail.phone(), jailSpoon: () => jail.spoon(), jailDig: () => jail.dig() });
function blackout(reason) {
  if (G.blacked) return; G.blacked = true;
  const s = G.s, fee = Math.min(20, Math.floor(s.cash * .3));
  using = null; gulag.cancel(); hoops.cancel(); billiards.cancel(); casino.cancel(); heist.cancel(); bowling.cancel(); xbox.cancel(); saucer.cancel(); abduct.cancel(); skin.cancel(); shift.stop(); sick.clear(); police.clear(); fight.reset(); G.chair = 0; fade(1, 3200, `${reason}\n\nYou wake up at Cedar Pharmacy. Clinic bill: $${fee}.`);
  s.cash -= fee; s.active = []; Object.assign(s.stats, { tox: 15, health: 110, stamina: 150, hunger: Math.max(30, s.stats.hunger) }); s.time += 360;
  ui.close(); teleport(46, -13, Math.PI);
  setTimeout(() => (G.blacked = false), 1000);
}

/* ---------- washrooms & college ---------- */
function toilet() { fade(1, 1100, '…'); audio.play('door'); setTimeout(() => { audio.play('drink'); G.s.stats.stamina = G.staminaMax; ui.toast('Much better.'); }, 700); }
function wash() {
  if (clock < (G.washAt || 0)) return ui.toast("You're already dripping.");
  G.washAt = clock + 45; sick.soothe(10); for (const a of G.s.active) a.t += 12; G.s.stats.stamina = G.staminaMax; audio.play('drink'); fade(.5, 350); ui.toast('Cold water. Your head clears a little.');
}
function mirror() {
  const t = G.tags, S = G.s.stats, says = [];
  if ((t.drunk || 0) > .5) says.push('Your face is flushed and your eyes will not focus.');
  if ((t.high || 0) > .4) says.push('Your eyes are very red.');
  if ((t.trippy || 0) > .3) says.push('Your reflection is breathing. It smiles slightly after you do.');
  if (S.health < 100) says.push('You look rough. The pharmacy does check-ups.');
  if (S.lungs > 20) says.push('That cough is not going away.');
  ui.choice('Mirror', says.join(' ') || 'Looking good. Ready for the night.', [['Done', null]]);
}
const QUIZ = [
  ['A rock with two chicken feet buys shoes. How many shoes?', 'Two', 'Four', 'None, he is a rock'], ['A wizard turns 3 frogs into 3 hats. How many frogs are left?', 'Zero', 'Three', 'Six hats'],
  ['Which of these is heaviest: a ton of ghosts or a ton of bricks?', 'They weigh the same', 'The bricks', 'The ghosts'], ['The moon takes about how long to orbit Earth?', '27 days', '1 day', '1 year'],
  ['A banana gives 12 posters to 4 eyeballs, split evenly. Each gets…', '3', '4', '8'], ['A talking toaster holds 2 slices. How many rounds for 7 slices?', '4', '3', '7'],
  ['Which of these is actually a fungus?', 'A mushroom', 'A cactus', 'A pickle'], ['An alien orders 3 pizzas at $12 and pays $40. Change?', '$4', '$6', 'A colour you cannot see'],
];
function quiz() {
  if (G.s.classDay === G.s.day) return ui.choice('Prof. Adler', '"Class is done for today. Come back tomorrow."', [['OK', null]]);
  if ((G.tags.drunk || 0) + (G.tags.high || 0) + (G.tags.trippy || 0) > .4) return ui.choice('Prof. Adler', '"Not in that state. Sober up and come back."', [['OK', null]]);
  const qs = [...QUIZ].sort(() => Math.random() - .5).slice(0, 3); let n = 0, right = 0;
  const ask = () => {
    if (n === 3) { G.s.classDay = G.s.day; G.s.cash += right * 20; if (right) audio.play('cash'); return ui.choice('Prof. Adler', `"${right} out of 3." Grant paid: $${right * 20}.`, [['Done', null]]); }
    const [q, a, ...w] = qs[n++];
    ui.choice(`Question ${n} of 3`, q, [a, ...w].sort(() => Math.random() - .5).map((o) => [o, () => { if (o === a) right++; setTimeout(ask, 30); }]));
  };
  ask();
}
function campus() { ui.choice('Dee, front desk', '"Classes pay a grant of $20 per right answer, once a day — Prof. Adler is in the west room. The library is east, restroom at the back. No substances on campus."', [['Thanks', null]]); }

/* ---------- random events ---------- */
let eventTimer = 35;
function randomEvent() {
  const d = V(0, 0, -5).applyAxisAngle(V(0, 1, 0), P.yaw + rr(-.6, .6)), x = P.pos.x + d.x, z = P.pos.z + d.z, open = !hits(x, z, .3, height(x, z) + .1, height(x, z) + 1).length;
  const list = [
    () => { G.rain = !G.rain; ui.toast(G.rain ? 'It starts to rain.' : 'The rain stops.'); },
    () => { G.happy = 90; ui.toast('📣 Happy hour at Velvet Room — drinks half price.'); },
    () => { const n = G.npcs.find((n) => n.role === 'walker' && n.g.visible && n.g.position.distanceTo(P.pos) < 25); if (n) { n.wants = true; bubble(n, 'Hey, spare a smoke?'); ui.toast(`${n.name} is looking to bum a smoke.`); } },
    () => { if (open && !pickups.some((p) => p.id === 'wallet')) { addPickup({ id: 'wallet', x, z, y: height(x, z) + .04 }); ui.toast('Someone dropped something nearby.'); } },
    () => { if (open) addPickup({ id: 'bills', x, z, y: height(x, z) + .04 }); },
  ];
  pick(list)();
}

/* ---------- save / load / start ---------- */
function save() { if (!G.playing) return; const o = shift.origin(), p = o?.pos || G.abductFrom || P.pos; store(KEY, { s: G.s, pos: [p.x, p.z], yaw: o ? o.yaw : P.yaw, job: G.job || null }); }
/* one bad entry in a save must never lock somebody out of their own game */
function mend(s) {
  const inv = s.inv || {}; for (const id in inv) if (!ITEM[id] || !inv[id]) delete inv[id];
  s.inv = inv; if (!inv[s.held]) s.held = null;
  s.active = (s.active || []).filter((a) => a && ITEM[a.id]);
  s.stats = s.stats || {}; for (const [k, v] of Object.entries(freshState().stats)) if (!Number.isFinite(s.stats[k])) s.stats[k] = v;
  if (!Number.isFinite(s.cash)) s.cash = 250;
  return s;
}
function start(cont) {
  const data = cont && load(KEY);
  G.s = data ? mend(Object.assign(freshState(), data.s)) : freshState(); G.job = data?.job || null; G.rain = false;
  if (data && !data.s.hp2) G.s.stats.health = Math.min(200, G.s.stats.health * 2); G.s.hp2 = 1;   // the health bar doubled
  hoops.cancel(true); billiards.cancel(true); casino.cancel(true); heist.cancel(); bowling.cancel(); xbox.cancel(); saucer.cancel(); abduct.cancel(); skin.cancel(); gulag.cancel(); shift.stop(); quests.reset(); police.clear(); sick.clear(); fight.reset(); G.chair = 0;
  const where = data?.pos?.every?.(Number.isFinite) ? data.pos : [82, 6];
  teleport(where[0], where[1], Number.isFinite(data?.yaw) ? data.yaw : Math.PI / 2);
  resetPickups(); G.playing = true; ui.close(); audio.init(); audio.setVolume(G.opt.vol); lock(); heldId = undefined;
  if (!data) { ui.toast('Welcome to Cedar Falls. You have $250 and a long evening.'); setTimeout(() => ui.toast('E interacts. Tab opens your pockets. M opens the map.'), 1500); setTimeout(() => ui.toast('Head west down Main Street to the shops — or take the red car, or a green Scoot.'), 5200); }
}
/* uaua: order on a screen, wait for your number, pick it up */
function order() {
  const list = MENU.map((id) => ITEM[id]);
  ui.choice('uaua · Touch to order', 'Built to order. Pick one and watch for your number.', [...list.map((it) => [`${it.name}  $${it.price}`, () => {
    if (G.s.cash < it.price) return ui.toast("The screen says: card declined. (You don't have enough.)");
    G.s.cash -= it.price; audio.play('cash');
    G.s.orderNo = ((G.s.orderNo || 40) % 99) + 1; (G.s.orders ||= []).push({ id: it.id, no: G.s.orderNo, at: clock + 6 });
    ui.toast(`Order #${G.s.orderNo}: ${it.name}. They're making it now.`); save();
  }]), ['Cancel', null]]);
}
const ready = () => (G.s.orders || []).filter((o) => o.at <= clock || o.at > clock + 60);
function pickupLabel() { const n = ready().length; return n ? `Pick up your order${n > 1 ? 's' : ''}  (#${ready().map((o) => o.no).join(', #')})` : G.s.orders?.length ? 'Your order is still being made' : 'Order pickup'; }
function pickup() {
  const got = ready(); if (!got.length) return ui.toast(G.s.orders?.length ? 'Not yet. Give them a few seconds.' : 'Nothing waiting. Order on a touch screen.');
  got.forEach((o) => give(o.id)); G.s.orders = G.s.orders.filter((o) => !got.includes(o)); G.s.held = got[0].id; audio.play('pickup');
  ui.toast(`Got it: ${got.map((o) => ITEM[o.id].name).join(', ')}. Press F to eat or drink.`);
}
function coffee() { if (G.s.cash < 2) return ui.toast('Coffee is $2.'); G.s.cash -= 2; give('coffee'); G.s.held = 'coffee'; audio.play('drink'); ui.toast('Fresh coffee. F to drink.'); }
/* the two things the old one hands out */
function oldMan() {
  const gift = () => {
    G.s.inv.foreverroot = { qty: 1 }; G.s.inv.robotdih = { qty: 1 }; G.s.held = 'foreverroot'; heldId = undefined; audio.play('abstract');
    ui.toast('He gave you the Forever Root and the Robot Dih (60 rips). F uses what is in your hand. Tab to switch.'); save();
  };
  ui.choice('The very old man', G.s.inv.robotdih ? '"Run dry already? Hold out your hands."' : '"Few walk this far down. The root, so you never tire. And the little machine, so you never walk."', [[G.s.inv.robotdih ? 'Take them again' : 'Accept his gifts', gift], ['Who are you?', () => ui.choice('The very old man', '"I was the first one to get lost in here. I liked it."', [['Back', oldMan]])], ['Leave', null]]);
}
let lastHit = -99;
function bearHit() {
  if (clock - lastHit < 45) return ui.toast('Bruno is still holding it. Give him a minute.');
  lastHit = clock; give('tallboy'); G.s.held = 'tallboy'; heldId = undefined; audio.play('roar'); ui.toast('Big Bruno hands you one, very slowly. F to light it.');
}
let warping = false;
function warp(x, z, yaw, text, y) {
  if (warping) return false; warping = true;
  fade(1, 1100, text); audio.play('whoosh');
  setTimeout(() => { teleport(x, z, yaw); if (y !== undefined) P.pos.y = y; P.free = null; warping = false; }, 650);
  return true;
}
/* ---------- other dimensions ---------- */
const dimBar = document.createElement('div'); dimBar.id = 'dimbar'; document.body.appendChild(dimBar);
const dropDim = () => { if (!G.s.dim) return; G.s.active = G.s.active.filter((a) => a.id !== G.s.dim.drug); G.s.dim = null; };
function enterDim(it) {
  const d = DIM[it.dim], was = G.s.dim;
  const back = was?.back || [P.pos.x, P.pos.z, P.yaw, P.pos.y];
  if (was && was.drug !== it.id) G.s.active = G.s.active.filter((a) => a.id !== was.drug);
  if (!warp(...arrival(d), d.text)) return;
  G.s.dim = { id: d.id, drug: it.id, back, grace: 2 };
  setTimeout(() => ui.toast(`${d.name}. The way home is inside the shack.`), 900);
}
function leaveDim() {
  const s = G.s.dim; if (!s) return;
  const [x, z, yaw, y] = s.back;
  if (!warp(x, z, yaw, 'the colours let you go', y)) return;
  dropDim(); save();
}
function updateDim(dt) {
  const s = G.s.dim;
  if (!s) { dimBar.style.display = 'none'; return; }
  const a = G.s.active.find((q) => q.id === s.drug), there = inDim(P.pos.x, P.pos.z);
  if ((s.grace -= dt) <= 0) {
    /* busted, blacked out or otherwise dragged home */
    if (!there) return dropDim();
    if (!a) return leaveDim();
  }
  const left = a ? Math.max(0, Math.ceil(a.dur - a.t)) : 0;
  dimBar.style.display = there ? 'block' : 'none';
  dimBar.textContent = `🌀 ${DIM[s.id].name} · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}
function keypad(open) {
  if (G.s.bunker) return open();
  const enter = (code) => () => { if (code === '0420') { G.s.bunker = true; audio.play('cash'); ui.toast('CLUNK. The hatch knows you now.'); open(); } else { audio.play('no'); ui.toast('BZZT. A tumbleweed judges you.'); } };
  ui.choice('Rusty keypad', 'Four digits. Scratched underneath: "ask the duck."', [['1234', enter('1234')], ['0420', enter('0420')], ['6969', enter('6969')], ['Walk away', null]]);
}
function redButton() {
  if (G.pressed && clock < G.pressed + 45) return ui.toast('It is still recovering.');
  G.pressed = clock; trips.chaos(24); audio.play('robot'); setTimeout(() => audio.play('horn'), 900); ui.toast('YOU PRESSED IT. Everything is wrong now.');
}
function stare() {
  trips.chaos(6);
  if (G.s.taken.includes('stare')) return ui.toast('It remembers you.');
  G.s.taken.push('stare'); G.s.cash += 111; audio.play('abstract'); ui.toast('You stared back long enough. It blinked. +$111');
}
function quack() { audio.play('quack'); ui.toast('QUACK.'); P.vel.y = 8; P.grounded = false; P.pos.y += .2; }
Object.assign(G.api, {
  warp, leaveDim, keypad, redButton, stare, quack, boing: () => audio.play('boing'),
  openMap: () => { if (G.playing && !ui.open) ui.map(); },
  order, pickup, pickupLabel, coffee, oldMan, bearHit,
  sold: (shop) => { if (SHADY.includes(shop)) police.crime('Dealing on the street'); },
  chest: () => chest.open(), travel: (x, z, yaw, text) => { fade(1, 900, text); audio.play('door'); setTimeout(() => teleport(x, z, yaw), 450); },
  toilet, wash, mirror, quiz, campus, inspect: (it, shop) => ui.inspect(it, shop), shop: (id) => ui.shop(id), buy, ticket, job, doorbell, knock, sleep, fridge, clinic, refuel, cashCans, cache, bouncer, dance, reaction, bubble, blackout, save, start, useHeld, drop, 
  inventory: () => ui.inventory(), jobLabel: () => (G.job ? 'Ask Rosie about the delivery' : 'Delivery job board'), fuelLabel: () => 'Gas pump', cansLabel: () => `Recycle cans  (${G.s.cans})`,
  unlock: () => { dragging = false; for (const k in keys) keys[k] = false; wasLocked = false; if (document.pointerLockElement) document.exitPointerLock(); },
  resume: () => { G.npcs.forEach((n) => (n.talking = false)); if (G.playing && !G.api.pool?.active && !G.api.casino?.active && !G.api.xbox?.active) lock(); },
});

/* ---------- the wheelchair ---------- */
const chairRig = buildChair(); chairRig.g.visible = false; scene.add(chairRig.g);
const chairBar = document.createElement('div'); chairBar.id = 'chair'; document.body.appendChild(chairBar);
G.chair = 0;
function rollOut() {
  if (G.driving) leaveCar();
  if (G.driving) return;
  if (P.seat) stand();
  G.chair = 45; audio.play('robot'); ui.toast('ROBOT MODE. Your chair is very fast. WASD to roll, Shift for turbo.');
}
function updateChair(dt) {
  if (G.chair > 0 && (G.chair -= dt) <= 0) { G.chair = 0; ui.toast('The chair folds into nothing. Legs again.'); }
  const on = G.chair > 0 && !G.driving && !P.seat && !shift.active();
  chairRig.g.visible = on; chairBar.style.display = G.chair > 0 && !ui.open ? 'block' : 'none';
  document.body.classList.toggle('robot', G.chair > 0);
  if (!on) return;
  chairBar.textContent = `♿ ROBOT MODE ${Math.ceil(G.chair)}s`;
  chairRig.g.position.copy(P.pos); chairRig.g.rotation.y = P.yaw + Math.PI;
  chairRig.roll(Math.hypot(P.vel.x, P.vel.z) * dt, clock);
}

/* ---------- player ---------- */
let stepDist = 0;
const inBox = (p, x, z) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1;
/* only real water stops you: the lake and the sea. Low ground in the woods is just ground. */
const isWater = (x, z) => (x > 150 && x < 315) || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4;
/* climbing: stand at a ladder and push forward (or hold Space) to go up, back to come down */
function climb(dt) {
  const P = G.player, l = G.ladders.find((q) => Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < .9 && P.pos.y >= q.y0 - .6 && P.pos.y <= q.y1 + .6);
  if (!l || P.seat || G.driving) return false;
  const up = keys.KeyW || keys.Space, dn = keys.KeyS;
  if (!up && !dn && P.pos.y <= l.y0 + .1) return false;
  if (dn && !up && P.pos.y <= l.y0 + .1) return false;
  P.pos.x += (l.x - P.pos.x) * Math.min(1, dt * 8); P.pos.z += (l.z - P.pos.z) * Math.min(1, dt * 8);
  P.pos.y = clamp(P.pos.y + (up ? 4.5 : dn ? -5.5 : 0) * dt, l.y0, l.y1); P.vel.set(0, 0, 0); P.grounded = true; P.eye = 1.65;
  if (up && P.pos.y >= l.y1) P.pos.set(l.tx, l.y1, l.tz);   // step off at the top
  return true;
}
const BASEMENT_Y = -4.5;   // Alc's basement: inside the house the floors are slabs over this
const lightOn = () => G.s.active.some((a) => a.id === 'light' && a.t < a.dur);   // the Light pill: two minutes of superspeed
function updatePlayer(dt) {
  if (G.lockT > 0) G.lockT -= dt;
  if (G.thrown) { P.vel.set(0, 0, 0); P.grounded = false; P.slide = null; return { moving: false, sprint: false, slide: false }; }   // Ikey has you
  const S = G.s.stats, fx = G.fx, frozen = ui.open || !!G.s.jail?.court || G.lockT > 0 || G.afk || G.gulagDown || (billiards.active || casino.active) || bowling.active || xbox.active || G.blacked || G.hurl > 0 || fight.ko > 0;
  const chair = G.chair > 0;
  const crouch = !frozen && !chair && !hoops.active && (keys.KeyC || keys.ControlLeft);
  let mx = 0, mz = 0;
  if (!frozen && !P.seat) { mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0); mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); if (G.stick) { mz = G.stick.y; mx = G.stick.x; } }
  const moving = mx || mz, len = Math.hypot(mx, mz) || 1;
  if (G.dancing && moving) G.dancing = false;
  const sprint = moving && !crouch && (keys.ShiftLeft || keys.ShiftRight) && S.stamina > 2 && !G.tired;
  S.stamina = clamp(S.stamina + (sprint ? -7 * (1 - clamp(fx.stam || 0, -.5, .7)) : (moving ? 16 : 30) * (1 + clamp(fx.stam || 0, -.7, 1))) * dt, 0, G.staminaMax);
  if (S.stamina < 2) G.tired = true; if (S.stamina > 25) G.tired = false;
  if (G.s.forever) { S.stamina = G.staminaMax; G.tired = false; }
  const wet = P.pos.y < -.5 && isWater(P.pos.x, P.pos.z) && caveFloor(P.pos.x, P.pos.z) === null;
  const tiny = G.mode.tiny > .5, giant = G.mode.giant > .5, ghost = G.mode.ghost > .5;
  const speed = (chair ? (keys.ShiftLeft || keys.ShiftRight ? 17 : 12) : (crouch ? 1.8 : sprint ? 6.6 : 3.7) * clamp(1 + (fx.speed || 0), .3, 1.6) * (G.ill?.speed ?? 1) * (wet ? .5 : 1) * hoops.speed() * (G.boost || 1) * (lightOn() ? 3.2 : 1)) * (tiny ? .6 : giant ? 1.9 : 1);
  const sway = Math.sin(clock * 1.3) * (fx.sway || 0) * .5;
  const a = P.yaw + (sway + Math.sin(clock * 1.9) * (G.ill?.drift || 0)) * (moving ? 1 : 0);
  const tx = (mx * Math.cos(a) + mz * Math.sin(a)) / len * speed * (moving ? 1 : 0), tz = (-mx * Math.sin(a) + mz * Math.cos(a)) / len * speed * (moving ? 1 : 0);
  /* keys take effect on the very frame they change; only drink, drugs, being hit or flying through the air add any glide */
  const slur = (fx.wob || 0) * 3 + (fx.sway || 0) * 2; if (P.shove > 0) P.shove -= dt;
  let k = frozen || P.shove > 0 ? Math.min(1, dt * (P.grounded ? 12 : 2.5)) : slur > .05 ? Math.min(1, dt * (P.grounded ? 12 / (1 + slur) : 6)) : 1;
  /* hold C to slide: a fast glide the way you are going (or facing). Look to carve, Space to jump out of it with the speed kept. */
  if (!crouch) P.slid = false;
  if (crouch && !P.slid && !P.slide && P.grounded && !P.seat && !wet && !frozen) {
    P.slid = true;
    const go = Math.hypot(tx, tz);
    P.slide = { x: go ? tx / go : -Math.sin(P.yaw), z: go ? tz / go : -Math.cos(P.yaw), v: 15.5 * clamp(1 + (fx.speed || 0), .5, 1.4) * (G.boost || 1) * (lightOn() ? 2 : 1) * (giant ? 1.6 : tiny ? .6 : 1) };
    audio.play('whoosh');
  }
  if (P.slide) {
    const s = P.slide, fwx = -Math.sin(P.yaw), fwz = -Math.cos(P.yaw);
    if (s.x * fwx + s.z * fwz > 0) { const t = Math.min(1, dt * 2); s.x += (fwx - s.x) * t; s.z += (fwz - s.z) * t; const n = Math.hypot(s.x, s.z) || 1; s.x /= n; s.z /= n; }
    s.v -= (P.grounded ? 5.5 : 1) * dt;
    if (frozen || wet || s.v < 3.2 || (!crouch && P.grounded)) { P.slide = null; P.ease = .28; }
    else { P.vel.x = s.x * s.v; P.vel.z = s.z * s.v; }
  }
  if (!P.slide) { if (P.ease > 0) { P.ease -= dt; k = Math.min(k, dt * 9); } P.vel.x += (tx - P.vel.x) * k; P.vel.z += (tz - P.vel.z) * k; }
  if (P.dash > 0) { P.dash -= dt; P.vel.x = P.dashV.x; P.vel.z = P.dashV.z; P.vel.y = Math.max(P.vel.y, 0); }
  if (!frozen) relics.move(dt, P, keys);
  if (P.seat) return { moving: false };
  if (climb(dt)) return { moving: keys.KeyW || keys.KeyS };
  const h = crouch ? 1.1 : 1.75, r = chair ? .42 : .32;
  const steps = Math.max(P.slide ? 4 : chair ? 3 : 1, Math.ceil(Math.hypot(P.vel.x, P.vel.z) * dt / .25));
  for (let s = 0; s < steps; s++) for (const axis of ['x', 'z']) {
    const d = P.vel[axis] * dt / steps; if (!d) continue;
    const nx = P.pos.x + (axis === 'x' ? d : 0), nz = P.pos.z + (axis === 'z' ? d : 0);
    if (allowed(nx, nz) && (ghost || !hits(nx, nz, r, P.pos.y + .38, P.pos.y + h).length)) P.pos[axis] += d; else P.vel[axis] = 0;
  }
  if (P.slide) { const got = Math.hypot(P.vel.x, P.vel.z); if (got < P.slide.v - .01) { if (got < 3.2) P.slide = null; else Object.assign(P.slide, { x: P.vel.x / got, z: P.vel.z / got, v: got }); } }   // walls scrub off speed; you glance along them
  /* if the phantom wears off while you are inside a wall, you snap back to the last open spot */
  if (ghost) G.wasGhost = true;
  const stuck = hits(P.pos.x, P.pos.z, r * .8, P.pos.y + .45, P.pos.y + h - .1).length > 0;
  if (!stuck) (P.free ||= V()).copy(P.pos); else if (!ghost && G.wasGhost && P.free) P.pos.copy(P.free);
  if (!ghost) G.wasGhost = false;
  if (keys.Space && !chair && P.grounded && !frozen && S.stamina > 6 && ride.tryMount()) { S.stamina -= 5; return { moving: false }; }
  if (keys.Space && !chair && !P.seat && P.grounded && !frozen && S.stamina > 6 && carpool.tryHop()) { S.stamina -= 5; return { moving: false }; }
  if (keys.Space && !chair && P.grounded && !frozen && S.stamina > 6) { P.vel.y = (giant ? 8.5 : 4.7) * (G.jumpBoost || 1); P.grounded = false; S.stamina -= 5; }
  if (G.mode.bouncy > .5 && P.grounded && !frozen) { P.vel.y = 6.5; P.grounded = false; }
  P.vel.y -= (G.moon || G.lowG || G.mode.moon > .5 ? 4.2 : 13) * dt; P.pos.y += P.vel.y * dt;
  const g = ground(P.pos.x, P.pos.z, P.pos.y);
  if (P.pos.y <= g || (P.grounded && P.vel.y <= 0 && P.pos.y - g < .35)) { P.pos.y = g; P.vel.y = 0; P.grounded = true; } else P.grounded = false;
  P.eye += ((fight.floored > .3 ? .35 : tiny ? .38 : giant ? 5.4 : chair ? 1.3 : P.slide ? .78 : crouch ? 1.05 : 1.65) - P.eye) * Math.min(1, dt * (fight.floored > .3 ? 9 : tiny || giant ? 4 : P.slide || P.ease > 0 ? 12 : 30));
  P.lean = (P.lean || 0) + ((P.slide ? .06 : 0) - (P.lean || 0)) * Math.min(1, dt * 8);
  const planar = Math.hypot(P.vel.x, P.vel.z);
  if (P.grounded && planar > 1 && !P.slide) { stepDist += planar * dt; if (stepDist > (sprint ? 2.3 : 1.75)) { stepDist = 0; const forest = P.pos.x < -118, plat = G.platforms.some((p) => inBox(p, P.pos.x, P.pos.z)); audio.step(plat ? 'wood' : forest || (P.pos.x > 9 && P.pos.x < 35 && P.pos.z > 10 && P.pos.z < 34) ? 'grass' : 'hard', crouch ? .4 : sprint ? 1.4 : 1); } }
  return { moving: planar > .6 && !P.slide, sprint, slide: !!P.slide };
}

/* ---------- movie ---------- */
function drawMovie(t) {
  const { canvas: c, tex } = G.cinema, x = c.getContext('2d'), w = c.width, h = c.height;
  if (t === null) { x.fillStyle = '#101018'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffdf7a'; x.font = 'bold 40px Georgia'; x.textAlign = 'center'; x.fillText('★ STARLITE ★', w / 2, h / 2 - 8); x.fillStyle = '#aaa'; x.font = '18px Georgia'; x.fillText('Buy a ticket · take a centre seat', w / 2, h / 2 + 34); tex.needsUpdate = true; return; }
  const phase = t < 22 ? 0 : t < 42 ? 1 : 2, sk = x.createLinearGradient(0, 0, 0, h);
  const cols = [['#2b2a6b', '#ff8a5c'], ['#050716', '#27306b'], ['#5a8fd0', '#ffd9a0']][phase];
  sk.addColorStop(0, cols[0]); sk.addColorStop(.75, cols[1]); x.fillStyle = sk; x.fillRect(0, 0, w, h);
  if (phase === 1) { x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) x.fillRect((i * 97) % w, (i * 53) % (h * .55), 1.5, 1.5); x.beginPath(); x.arc(510, 62, 24, 0, 7); x.fill(); }
  else { x.fillStyle = '#ffe3a0'; x.beginPath(); x.arc(440, phase === 0 ? 150 + t * 3 : 90, 44, 0, 7); x.fill(); }
  for (const [sp, base, amp, col] of [[8, 195, 60, '#3a2f55'], [22, 225, 40, '#271f3d'], [50, 250, 16, '#171428']]) { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= w; px += 16) x.lineTo(px, base - Math.abs(Math.sin((px + t * sp) / 90)) * amp - Math.sin((px + t * sp) / 37) * 8); x.lineTo(w, h); x.fill(); }
  x.fillStyle = '#1c1c22'; x.fillRect(0, 260, w, 60); x.fillStyle = '#e8c547'; for (let i = 0; i < 9; i++) x.fillRect(((i * 90 - t * 180) % 810 + 810) % 810 - 80, 288, 40, 5);
  const cx = 250 + Math.sin(t * .6) * 30, cy = 258 + Math.sin(t * 9) * 1.5;
  x.fillStyle = '#c1272d'; x.beginPath(); x.roundRect(cx - 62, cy - 4, 130, 30, 10); x.fill(); x.beginPath(); x.moveTo(cx - 34, cy - 2); x.lineTo(cx - 14, cy - 26); x.lineTo(cx + 28, cy - 26); x.lineTo(cx + 46, cy - 2); x.fill();
  x.fillStyle = '#111'; for (const wx of [-36, 42]) { x.beginPath(); x.arc(cx + wx, cy + 26, 13, 0, 7); x.fill(); }
  const caption = t < 6 ? 'LONG DRIVE HOME' : t > 55 ? 'THE END' : t > 22 && t < 27 ? '"You could stay one more night."' : t > 42 && t < 47 ? 'Morning. Forty miles to go.' : '';
  if (caption) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `${caption === caption.toUpperCase() ? 'bold 40px' : 'italic 24px'} Georgia`; x.fillText(caption, w / 2, 70); }
  tex.needsUpdate = true;
}
drawMovie(null);

/* ---------- multiplayer: one shared world ---------- */
function worldPuff(pos, n, color) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, opacity: 0, depthWrite: false })); s.position.copy(pos); scene.add(s);
    puffs.push({ s, v: V(rr(-.25, .25), rr(.02, .3), rr(-.25, .25)), t: -i * .02 });
  }
}
const trips = createTrips(scene), traffic = createTraffic(scene);
const carpool = createCarpool({ player: P, cars: () => G.cars, keys, audio, ui, net: { peers: () => net.peers(), carTaken: (i) => net.carTaken(i), get id() { return net.id; } }, hits, ground });
const aboard = () => carpool.active;
const afk = createAfk({
  limit: window.__AFK_MS,
  onWarn: () => ui.toast('Still there? Move or you will be kicked in a minute.'),
  onActive: () => net.active(),
  onKick: () => { G.afk = true; voice.stop(); for (const k in keys) keys[k] = false; document.exitPointerLock?.(); save(); gulag.cancel(); net.kick(); },
  onRejoin: () => { G.afk = false; net.rejoin(); },
});
const net = createNet(window.__NET_URL ?? __NET_URL__, {
  ui, scene, player: P,
  relics: (r) => relics.sync(r),
  afk: () => { voice.stop(); afk.kick(); },
  voice: (from, bytes) => voice.hear(from, bytes),
  ball: (from, d) => {
    if (d?.vc) return;   // voice chat from a page loaded before the last update
    if (d?.gul) return gulag.onNet(from, d); if (d?.pool) return billiards.onNet(from, d); if (d?.cz) return casino.onNet(from, d); if (d?.xb) return xbox.onNet(from, d);
    if (d?.inv) return invites.onNet(from, d); if (d?.rb) return crew.onNet(from, d); if (d?.bw) return bowling.onNet(from, d);
    if (d?.ship) return saucer.onNet(from, d);
    if (social.onNet(from, d)) return;
    if (d?.k === 'shot') { const q = net.peers().find((p) => p.id === from); if (q && q.g.position.distanceTo(P.pos) < (d.laser ? 220 : 60) && !peaceful(P.pos.x, P.pos.z) && !hoops.active) fight.struck(q.g.position, d.w === 2 ? 2 : 1); return; }
    hoops.onNet(from, d);
  }, left: (id) => { hoops.left(id); billiards.left(id); casino.left(id); gulag.left(id); xbox.left(id); bowling.left(id); invites.left(id); },
  bubble: (p, text) => bubble(p, text),
  puffAt: worldPuff,
  punched: (from) => { if (!hoops.active) fight.punched(from); },
  placeCar: (i, x, z, r, v, dt, moving, on = true) => {
    const c = G.cars[i]; if (!c || G.driving === c) return;
    if (c.it) { showSuper(c, on); if (!on) { c.g.position.set(0, -50, -900); setBox(c); return; } }
    const g = c.g, far = Math.hypot(g.position.x - x, g.position.z - z) > 8 || !moving, k = far ? 1 : Math.min(1, dt * 10);
    g.position.x += (x - g.position.x) * k; g.position.z += (z - g.position.z) * k; g.position.y = height(g.position.x, g.position.z);
    let a = r - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * k; c.speed = 0; setBox(c);
  },
  carAt: (i) => G.cars[i], roofSpot,
  carPose: (i) => { const g = G.cars[i].g; return [g.position.x, g.position.z, g.rotation.y].map((v) => Math.round(v * 100) / 100); },
  local: () => {
    if (!G.playing) return null;
    const c = G.driving, use = using?.it.use;
    if (G.gulag) return { p: [P.pos.x, P.pos.y, P.pos.z], r: P.yaw, a: P.eye < 1.3 ? ACT.crouch : ACT.idle, h: G.netHand || null, car: null };
    if (abduct.state?.phase === 'beam') return { p: [P.pos.x, P.pos.y, P.pos.z], r: P.yaw, a: ACT.idle, h: 'abducted', car: null };
    if (saucer.flying) return { p: [P.pos.x, P.pos.y, P.pos.z], r: P.yaw, a: ACT.idle, h: ship2.flying ? 'ufo_star' : 'ufo_ship', car: null };
    const a = c ? (c.kind ? ACT.scoot : ACT.drive) : G.chair > 0 ? ACT.chair : use === 'smoke' ? ACT.smoke : use === 'vape' ? ACT.vape : use ? ACT.drink : P.seat ? ACT.sit : G.dancing ? ACT.dance : P.eye < 1.3 ? ACT.crouch : ACT.idle;
    const at = P.seat ? P.seat.pos : P.pos, form = shift.form();
    if (carpool.active && !form) return { p: [at.x, at.y, at.z], r: carpool.seated ? carpool.car.g.rotation.y : P.yaw, a: a === ACT.idle && carpool.seated ? ACT.sit : a, h: carpool.code(), car: null };
    if (form) return { p: [at.x, at.y, at.z], r: P.yaw, a: ACT.idle, h: formCode(form), car: null };
    return { p: [at.x, at.y, at.z], r: c?.kind ? c.g.rotation.y : P.yaw, a, h: hoops.active ? (hoops.holding() ? 'bball' : null) : G.s.held && G.s.inv[G.s.held] ? G.s.held : null,
      car: c ? [G.cars.indexOf(c), ...[c.g.position.x, c.g.position.z, c.g.rotation.y, c.speed].map((v) => Math.round(v * 100) / 100)] : null };
  },
});
const voice = createVoice({ net, player: P, camera, ui, touch: isTouch, playing: () => G.playing && !G.afk });
G.api.setName = net.setName; G.netChip = net.chip; G.peers = net.peers;
const onCampus = (x, z) => !!G.campus && inBox(G.campus, x, z);
/* no weapons and no fighting on campus or at the shul */
const peaceful = (x, z) => onCampus(x, z) || inBox(SHUL_PEACE, x, z);
G.peace = peaceful; G.inShul = (x, z) => inBox(SHUL_PEACE, x, z);
G.api.give = (id) => give(id);
G.api.freeDrink = (id) => { give(id); const it = consume(id); if (it) audio.play('drink'); };
const handsBusy = () => !G.playing || !!G.abducted || gulag.active || saucer.flying || (billiards.active || casino.active) || bowling.active || xbox.active || !!ui.open || !!G.driving || aboard() || !!P.seat || !!using || !!G.blacked || shift.active() || G.api.hoops?.active || fight.ko > 0;
const social = createSocial({ player: P, ui, audio, police, net, bubble, puff: worldPuff, geek: () => geek, onCampus, busy: handsBusy });
const guns = createGuns({ scene, handScene, camera, player: P, hits, ui, audio, police, animals, fight, net, bubble, onCampus: peaceful, busy: handsBusy });
const bag = createBag({ scene, player: P, audio, ui });
ride = createRide({
  player: P, keys, audio, ui, traffic,
  score: (n) => { const pay = Math.min(10, n); G.s.cash += pay; audio.play('cash'); cutEl.textContent = `CAR HOP x${n}  +$${pay}`; cutEl.style.opacity = 1; comboAt = clock; },
});
const nice = createNice({ scene, player: P, ui, audio, hits, bubble: (n, t) => bubble(n, t) });
const train = createTrain({ scene, camera, player: P, ui, audio, give, grantName: () => nice.grantName(), dropOff });
/* off the train in mid-air: keep the height, but never come down inside a wall */
function dropOff(at) {
  let x = at.x, z = at.z;
  find: for (let r = 0; r <= 12; r += 1) for (let a = 0; a < 6.3; a += r ? .5 : 7) {
    const nx = at.x + Math.cos(a) * r, nz = at.z + Math.sin(a) * r, g = height(nx, nz);
    if (!hits(nx, nz, .4, g + .5, g + 1.7).length) { x = nx; z = nz; break find; }
  }
  P.pos.set(x, Math.max(height(x, z), at.y - .2), z); P.vel.set(0, 0, 0); P.grounded = false; cullAt = 0;
}
G.hooks.push((dt, t) => train.update(dt, t));
const visions = createVisions({ camera, scene, hits, ui, audio });
const hell = createHell({ scene, player: P, ui, audio, warp: (...a) => warp(...a), bubble });
const circle = createCircle({ scene, player: P, ui, audio, bubble });
const imp = createImp({ scene, player: P, hits, ui, audio, fight, bubble, free: () => G.playing && !ui.open && !G.driving && !aboard() && !P.seat && !G.blacked && !hoops.active && !(billiards.active || casino.active) && !bowling.active && !xbox.active && !saucer.flying && !shift.active() && !G.hell && !G.s.dim && fight.ko <= 0 && P.pos.x > -120 && P.pos.x < 140 && P.pos.z > -55 && P.pos.z < 40 && !onCampus(P.pos.x, P.pos.z) && !inside() });
G.interact.push({ pos: bag.at, lift: 1.3, r: 2.2, label: () => 'Punch Zeke', act: () => punch() });
const hoops = createHoops({
  open: (o) => invites.open('hoops', o),
  scene, camera, player: P, keys, ui, audio, net, save, toast: (m) => ui.toast(m),
  busy: () => (!G.playing || G.blacked || fight.ko > 0 ? 'Not right now.' : G.driving ? 'Get out of the car first.' : G.chair > 0 ? 'No wheelchairs on the court.' : shift.active() ? 'Turn back into yourself first.' : null),
});
G.api.hoops = hoops;
const billiards = createPool({
  open: (o) => invites.open('pool', o), scene, ui, audio, net, save, toast: (m) => ui.toast(m),
  busy: () => (!G.playing || G.blacked || fight.ko > 0 ? 'Not right now.' : G.driving ? 'Get out of the car first.' : hoops.active ? 'Finish your basketball game first.' : shift.active() ? 'Turn back into yourself first.' : null),
});
G.api.pool = billiards;
const casino = createCasino({
  scene, ui, audio, net, save, toast: (m) => ui.toast(m),
  busy: () => (!G.playing || G.blacked || fight.ko > 0 ? 'Not right now.' : G.driving || aboard() ? 'Get out of the car first.' : hoops.active || billiards.active || bowling.active || gulag.active ? 'Finish your game first.' : shift.active() ? 'Turn back into yourself first.' : null),
});
G.api.casino = casino;
const pals = createPals({ scene, player: P, ui, audio, hits, save, bubble });
{ const chips = G.questChips, marks = G.questMarks; G.questChips = () => [...chips(), ...pals.chips()]; G.questMarks = () => [...marks(), ...pals.marks()]; }
const heist = createHeist({ scene, player: P, ui, audio, toast: ui.toast, bubble, hits, save, keys, police, addSolid, teleport: (...a) => teleport(...a), warp: (...a) => warp(...a) });
{ const chips = G.questChips, marks = G.questMarks; G.questChips = () => [...chips(), ...heist.chips()]; G.questMarks = () => [...marks(), ...heist.marks()]; }
const folks = createFolks({ scene, player: P, ui, audio, toast: ui.toast, bubble, hits, save, peers: () => net.peers(), addSolid, sit,
  safe: () => inside() || inHouse(P.pos.x, P.pos.z) || ui.open || G.blacked || G.afk || !!G.s.jail || G.gulagDown || billiards.active || casino.active || bowling.active || xbox.active || hoops.active || G.carried || !!P.seat,
  lock: (s) => (G.lockT = s),
  /* Pearking's cut: up to three kinds of thing from your pockets and a bit of cash; keepsakes stay */
  rob: () => {
    const s = G.s, got = Object.keys(s.inv).filter((k) => ITEM[k] && !ITEM[k].keep && s.inv[k]?.qty > 0).sort(() => Math.random() - .5).slice(0, 3), cash = Math.min(200, Math.floor(s.cash * .25));
    for (const k of got) { if (using?.it.id === k) using = null; if (s.held === k) { s.held = null; heldId = undefined; } delete s.inv[k]; }
    s.cash -= cash;
    return [...got.map((k) => ITEM[k].name), ...(cash ? [`$${cash}`] : [])].join(', ');
  },
  others: [...heist.figures, { parent: pals.ari.body, y: .92, z: -.22 }, { parent: pals.carl.g, y: 2.1, z: -.18 }] });
{ const chips = G.questChips, marks = G.questMarks; G.questChips = () => [...chips(), ...folks.chips()]; G.questMarks = () => [...marks(), ...folks.marks()]; }
const regulars = createRegulars({ scene, player: P, audio, ui, bubble, hits, puff: worldPuff, geek: () => geek, holding: () => social.holdingShareable(), pass: () => social.pass(),
  /* nobody gets thrown indoors, somewhere peaceful, behind the wheel or in the middle of a game */
  grabbable: () => G.playing && !G.driving && !aboard() && !P.seat && !shift.active() && !peaceful(P.pos.x, P.pos.z) && !(inside() || inHouse(P.pos.x, P.pos.z) || ui.open || G.blacked || G.afk || !!G.s.jail || G.gulagDown || G.driving || billiards.active || casino.active || bowling.active || xbox.active || hoops.active || G.carried || gulag.active ) && Math.abs(P.pos.y - height(P.pos.x, P.pos.z)) < 1.2 });
const fishing = createFishing({ scene, camera, player: P, ui, audio, keys, save,
  ready: () => G.playing && !ui.open && !G.driving && !P.seat && !aboard() && !shift.active() && !G.blacked && !G.s.jail && !gulag.active && !(G.chair > 0) && !using });
const critters = createCritters({ scene, player: P, audio, ui, bubble, hits, save, safe: peaceful,
  grabbable: () => G.playing && !G.driving && !aboard() && !P.seat && !shift.active() && !ui.open && !G.blacked && !G.s.jail && !G.afk && !gulag.active && !fishing.active && !(G.lockT > 0) });
const relics = createRelics({ scene, camera, player: P, ui, audio, hits, net, fight, animals, bubble, save, peaceful });
const toys = createToys({ scene, camera, player: P, ui, audio });
const portal = createPortal({ scene, player: P, ui, audio, hits, teleport,
  ready: () => G.playing && !ui.open && !G.driving && !P.seat && !aboard() && !shift.active() && !G.blacked && !G.s.jail && !gulag.active && !G.abducted && !(G.chair > 0) && !(baum.stage > 0 && baum.stage < 6) && !(baum.punish > 0) });
const army = createArmy({ scene, player: P, audio, ui, bubble, hits, addSolid, save, fight, peaceful,
  grabbable: () => G.playing && !G.driving && !aboard() && !shift.active() && !ui.open && !G.blacked && !G.s.jail && !G.afk && !gulag.active,
  busy: () => !!G.blacked || !!G.s.jail || !!G.afk || gulag.active });
const den = createDen({ scene, player: P, ui, audio, addSolid, save });
{ const marks = G.questMarks; G.questMarks = () => [...marks(), ...regulars.marks(), ...critters.marks(), ...relics.marks(), ...army.marks(), ...DELIS.map((d) => ({ x: d.x, z: d.z - 4, ch: '$', color: d.color, label: d.name }))]; }
/* what the town does when you have had the odd sweets: stretched, flattened */
let shaped = 0;
function reshape() {
  const tall = G.mode.tall || 0, flat = G.mode.flat || 0, k = tall + flat > .05 ? 1 : 0;
  if (!k && !shaped) return; shaped = k;
  for (const n of G.npcs) { const s = (n.base ||= n.g.scale.clone()); n.g.scale.set(s.x * (1 - .35 * tall + .9 * flat), s.y * (1 + 1.1 * tall - .5 * flat), s.z * (1 - .35 * tall + .9 * flat)); }
}
const bowling = createBowling({
  open: (o) => invites.open('bowling', o), net, scene, camera, player: P, ui, audio, save, toast: (m) => ui.toast(m),
  busy: () => (!G.playing || G.blacked || fight.ko > 0 ? 'Not right now.' : G.driving ? 'Get out of the car first.' : hoops.active || (billiards.active || casino.active) ? 'Finish your game first.' : shift.active() ? 'Turn back into yourself first.' : G.chair > 0 ? 'No wheelchairs on the lanes.' : null),
});
G.api.bowling = bowling;
const xbox = createXbox({
  open: (o) => invites.open('xbox', o), G, ui, net, audio, toast: (m) => ui.toast(m), unlock: () => G.api.unlock(), resume: () => G.api.resume(),
  busy: () => (!G.playing || G.blacked || fight.ko > 0 ? 'Not right now.' : G.driving ? 'Get out of the car first.' : hoops.active || (billiards.active || casino.active) || bowling.active || gulag.active ? 'Finish your game first.' : shift.active() ? 'Turn back into yourself first.' : null),
});
G.api.xbox = xbox;
const shipArgs = { scene, camera, player: P, keys, ui, audio, net, hits, fight, police, animals, bubble, puffAt: worldPuff, onCampus: peaceful, bounds: { x0: BOUNDS.x0, x1: 1736, z0: -700, z1: 700 }, save };
/* two saucers: the abandoned one out in the world, and the Starfire waiting in the lair */
const ship1 = createShip(shipArgs), ship2 = createShip({ ...shipArgs, opts: { name: 'Starfire', home: [COAST.lair[0], COAST.lair[1] - 2], launch: [COAST.house[0], 30, COAST.house[1] - 20], yaw: Math.PI } });
G.lairShip = ship2;
const saucer = {
  get flying() { return ship1.flying || ship2.flying; }, get active() { return ship2.flying ? ship2 : ship1; },
  update(dt, t) { ship1.update(dt, t); ship2.update(dt, t); }, fly(dt) { this.active.fly(dt); }, view(c) { this.active.view(c); }, fire() { this.active.fire(); }, land() { this.active.land(); },
  cancel() { ship1.cancel(); ship2.cancel(); }, onNet: (f, d) => ship1.onNet(f, d), board: () => ship1.board(), marks: () => ship1.marks(), get pos() { return this.active.pos; }, get home() { return ship1.home; }, get bolts() { return this.active.bolts; },
};
const chest = createChest({ ui, audio, save });
const undertow = createUndertow({ scene, player: P, ui, audio, save, travel: (...a) => G.api.travel(...a) });
const gulag = createGulag({
  invite: { show: (...a) => invites.show(...a), remove: (k) => invites.remove(k) }, handScene, keys, look, addSolid, ground,
  scene, camera, player: P, ui, audio, net, hits, bubble, save, fade, teleport,
  busy: (starting) => (!G.playing || G.blacked || fight.ko > 0 ? 'Not right now.' : G.driving || saucer.flying ? 'Get out first.' : G.chair > 0 ? 'No wheelchairs in the Gulag.' : hoops.active || (billiards.active || casino.active) ? 'Finish your game first.' : shift.active() ? 'Turn back into yourself first.' : abduct.busy || G.hell || G.s.dim ? 'Not from here.' : !starting && ui.open && ui.open !== 'gulag' ? 'Close that first.' : null),
});
const crew = createCrew({ scene, player: P, ui, audio, toast: ui.toast, bubble, hits, save, net, keys,
  safe: () => inside() || inHouse(P.pos.x, P.pos.z) || ui.open || G.blacked || G.afk || !!G.s.jail || G.gulagDown || G.driving || billiards.active || casino.active || bowling.active || xbox.active || hoops.active || G.carried || gulag.active });
/* open-to-anyone games: who can be joined, where the joiner goes, and each game's own way of starting */
const lobby = (m, label, spot) => ({
  label, busy: () => m.why(), playing: () => m.active,
  start: (id, name, o) => { if (spot) teleport(...spot); m.challenge(id, name, o); },
  expect: (id, o) => { if (spot) teleport(...spot); m.expect(id, o); },
});
const invites = createInvites({ G, net, ui, audio, toast: (m) => ui.toast(m), casino, teleport: (...a) => teleport(...a), games: {
  pool: lobby(billiards, 'Pool', [HALL.x, HALL.z + 2.8, 0]), hoops: lobby(hoops, 'Basketball', [CAGE.x, CAGE.z + 6, 0]),
  bowling: lobby(bowling, 'Bowling', [ALLEY.x, ALLEY.foul + 3.4, 0]), xbox: lobby(xbox, 'Xbox horror game', null),
  casino: { busy: () => casino.why() },
} });
gulag.swing = () => fight.swingArm();
/* the two things that only happen to people who are online */
const outdoors = () => G.playing && !ui.open && !G.driving && !aboard() && !P.seat && !G.blacked && !using && !hoops.active && !(billiards.active || casino.active) && !bowling.active && !xbox.active && !saucer.flying && !shift.active() && !G.hell && !G.s.dim && !(G.chair > 0) && fight.ko <= 0 && !inPocket(P.pos.x, P.pos.z) && !onCampus(P.pos.x, P.pos.z);
const abduct = createAbduct({
  scene, player: P, ui, audio, net, bubble, teleport, fade, save, free: () => outdoors() && !skin.active && P.grounded,
  give: (id) => { const e = (G.s.inv[id] ||= { qty: 0 }); e.qty++; },
});
const skin = createSkin({
  scene, player: P, ui, audio, net, bubble, hits, inPocket, free: () => outdoors() && !abduct.busy,
  eaten: () => { teleport(...HOME); G.s.stats.health = Math.min(G.s.stats.health, 50); save(); fade(1, 2800, 'You were eaten.\n\nYou wake up at home. It felt very real.'); },
});
function syncWorld() {
  const m = net.minutes();
  if (m === null) return false;
  G.s.time = m % 1440; G.s.day = Math.floor(m / 1440) + 1;
  G.rain = Math.floor(m / 240) % 5 === 3;
  return true;
}

/* ---------- main loop ---------- */
let clock = 0, wclock = 0, last = performance.now(), movieFrame = 0, saveTimer = 20, menuT = 0;
function placeName() {
  const p = P.pos; let best = null, area = 1e9;
  for (const q of G.places) if (inBox(q, p.x, p.z)) { const a = (q.x1 - q.x0) * (q.z1 - q.z0); if (a < area) { area = a; best = q; } }
  if (best && !G.s.found.includes(best.name)) { G.s.found.push(best.name); if (best.secret) { ui.toast(`Secret location discovered: ${best.name}`); audio.play('abstract'); G.s.cash += 15; } }
  return best?.name || (p.x > -1000 && Math.abs(roadDist(p.x, p.z)) < HALF + 1 ? 'The Highway' : 'Cedar Falls');
}
function inside() { const p = P.pos; return inDim(p.x, p.z) || G.places.some((q) => inBox(q, p.x, p.z) && (q.x1 - q.x0) < 30 && !/Park|Pier|Alley|Campsite|Fuel|Tower/.test(q.name)); }
function frame(dt) {
  clock += dt;
  /* slow-mo syrup slows everyone but you */
  const wdt = dt * (1 - .72 * (G.mode.slowmo || 0)) * (1 + 1.8 * (G.mode.fast || 0)); wclock += wdt;
  updateSupers();
  lockHint.style.display = G.playing && !ui.open && document.pointerLockElement !== canvas ? 'block' : 'none';
  const playing = G.playing, paused = ['pause', 'controls', 'menu'].includes(ui.open);
  if (playing && !paused) {
    if (!syncWorld()) { G.s.time += dt * G.opt.clock; if (G.s.time >= 1440) { G.s.time -= 1440; G.s.day++; } }
    simulate(dt);
    updateDim(dt);
    G.happy = Math.max(0, G.happy - dt);
    if ((eventTimer -= dt) < 0 && !ui.open) { eventTimer = rr(40, 80); randomEvent(); }
    if ((saveTimer -= dt) < 0) { saveTimer = 20; save(); }
  } else if (!playing) G.s.time = 19.2 * 60;
  updateRegrow();
  for (const c of G.cars) if (c.rider) c.rider.visible = G.driving === c;
  for (const c of HYPERS) c.flames.visible = G.driving === c && !!c.boosting;
  if (playing && !paused) { police.update(wdt); sick.update(dt, !!P.seat); }
  wantedBar.style.display = playing && police.wanted && !ui.open ? 'block' : 'none';
  const fx = G.fx, D = G.opt.distort;
  let mv = { moving: false };
  if (playing && !paused) { shift.update(dt); const mine = shift.move(dt, clock); if (mine) mv = mine; else if (abduct.busy) mv = abduct.drive(dt); else if (saucer.flying) saucer.fly(dt); else if (ride.active || aboard()) { /* carried by the car */ } else if (G.driving) { if (!ui.open) (G.driving.kind ? updateScoot : updateCar)(dt); } else mv = updatePlayer(dt); if (!mv.slide) { P.slide = null; P.lean = 0; } baum.guard(dt); }
  if (aboard() && (G.blacked || fight.ko > 0 || G.chair > 0 || shift.active() || saucer.flying)) carpool.drop();
  net.update(dt, clock);
  carpool.update(playing && !paused && !ui.open ? dt : 0);
  if (playing) animals.update(wdt, wclock, dt);
  if (playing && !paused) { updateTraffic(wdt, wclock); ride.update(wdt); } else { speedo.style.display = 'none'; }
  // camera
  const wob = (fx.wob || 0) * D, shake = (fx.shake || 0) * D * .012 + (G.cough > 0 && Math.sin(G.cough * 17) > .3 ? .03 : 0);
  if (!playing) {
    menuT += dt * .035;
    camera.position.set(-6 + Math.sin(menuT) * 42, 9.5 + Math.sin(menuT * 1.7) * 2, 4 + Math.cos(menuT) * 6); camera.lookAt(-6 + Math.sin(menuT + 1) * 30, 3, -14);
  } else if (saucer.flying) {
    saucer.view(camera);
  } else if (hoops.active) {
    hoops.camera(camera, dt);
  } else if (shift.active()) {
    shift.view();
  } else if (G.driving || carpool.seated) {
    const veh = G.driving || carpool.car, a = veh.g.rotation.y + camYaw, p = veh.g.position;
    if (Math.abs(veh.speed) > 2) camYaw *= 1 - dt * 1.2;
    let dist = veh.kind ? 4.6 : 7; while (dist > 2.5 && hits(p.x + Math.sin(a) * dist, p.z + Math.cos(a) * dist, .2, p.y + 2, p.y + 3).length) dist -= .5;
    camera.position.set(p.x + Math.sin(a) * dist, p.y + (veh.kind ? 2.6 : 3.1) - P.pitch * 3, p.z + Math.cos(a) * dist); camera.lookAt(p.x, p.y + 1.2, p.z);
  } else if (G.chair > 0 && !P.seat) {
    /* follow from behind, pulling in if there is rock or wall in the way */
    const dx = Math.sin(P.yaw), dz = Math.cos(P.yaw), y = P.pos.y + 2.25 - P.pitch * 1.6;
    let dist = .5; while (dist < 3.6 && !hits(P.pos.x + dx * (dist + .25), P.pos.z + dz * (dist + .25), .18, y - .2, y + .2).length) dist += .25;
    camera.position.set(P.pos.x + dx * dist, y, P.pos.z + dz * dist);
    camera.rotation.set(P.pitch - .22 + Math.sin(clock * .9) * wob * .035, P.yaw + Math.sin(clock * .6) * wob * .045, Math.sin(clock * .7) * wob * .08, 'YXZ');
  } else {
    const seat = P.seat;
    if (seat) camera.position.set(seat.pos.x, seat.pos.y + seat.eye, seat.pos.z);
    else camera.position.set(P.pos.x, P.pos.y + P.eye + (mv.moving && P.grounded ? Math.sin(bob * 2) * .028 : 0) + (G.dancing ? Math.abs(Math.sin(clock * 6.5)) * .12 - .1 : 0), P.pos.z);
    const floored = seat ? 0 : Math.max(fight.floored, G.deathTilt || 0);
    camera.position.y -= floored * 1.3;
    camera.rotation.set(P.pitch + floored * .45 + Math.sin(clock * .9) * wob * .035 + rr(-1, 1) * (shake + (G.ill?.shake || 0)) - (G.hurl > 0 ? Math.sin(Math.min(1, (2 - G.hurl) / 1.4) * Math.PI) * .75 : 0), P.yaw + Math.sin(clock * .6) * wob * .045 + rr(-1, 1) * shake, (G.ill?.roll || 0) + floored * .7 + (seat ? 0 : P.lean || 0) + Math.sin(clock * .7) * wob * .08 + Math.sin(clock * 1.3) * (fx.sway || 0) * .025 + (G.dancing ? Math.sin(clock * 3.25) * .05 : 0), 'YXZ');
  }
  const fov = G.opt.fov - (G.zoom || 0) - (G.movie ? 14 : 0) + (fx.fov || 0) * D + (mv.sprint ? 6 : 0) + (mv.slide ? 13 : 0) + (G.driving ? (G.driving.kind ? Math.min(20, Math.abs(G.driving.speed) * .5) : clamp((Math.abs(G.driving.speed) - 16) * .4, 0, 18)) : 0) + Math.sin(clock * 2.2) * wob * 3 + (G.chair > 0 ? 8 : 0);
  camera.fov += ((hoops.active ? 64 : bowling.active ? camera.fov : fov) - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  if (torch.visible) { torch.position.copy(camera.position); camera.getWorldDirection(fwd); torch.target.position.copy(camera.position).add(fwd); }
  cull(camera.position);
  trips.update(playing && !paused ? dt : 0, clock, G.fx, camera, playing);
  { const step = playing && !paused ? dt : 0;
    critters.update(step, clock); army.update(step, clock); den.update(step, clock); portal.update(step, clock); relics.update(step, clock); fishing.update(step, clock); toys.update(step, keys, !G.driving && !P.seat && !shift.active()); reshape();
    const turn = G.mode.flip > .5 ? ' rotate(180deg)' : '', swap = G.mode.looking > .5 ? ' scaleX(-1)' : '', css = (turn + swap).trim();
    if (canvas.style.transform !== css && (css || canvas.flipped)) { canvas.style.transform = css; canvas.flipped = !!css; } }
  const isIn = P.pos.x < -1000 || inAlley(P.pos.x, P.pos.z) || inside() || (inHouse(P.pos.x, P.pos.z) && P.pos.y < 16.5), day = sky.update(G.s.time, camera.position, clock, dt, isIn, playing ? caveDeep(P.pos.x, P.pos.z) : 0);
  renderer.toneMappingExposure = G.movie ? .85 : 1.05;
  handSun.intensity = .25 + day * 1.2 + (isIn ? .6 : 0); handAmb.intensity = .25 + day * .6 + (isIn ? .45 : 0);
  updateLights(dt, camera.position);
  G.player = P; G.hooks.forEach((h) => h(dt, clock));
  arrowLook(dt);
  updateChair(playing && !paused ? dt : 0); hoops.update(playing && !paused ? dt : 0, clock); billiards.update(playing ? dt : 0); casino.update(playing ? dt : 0); invites.update(dt); if (playing) { crew.update(paused ? 0 : dt); pals.update(paused ? 0 : dt); folks.update(paused ? 0 : dt); regulars.update(paused ? 0 : dt, clock); heist.update(paused ? 0 : dt); baum.update(paused ? 0 : dt, clock); } bowling.update(playing && !paused ? dt : 0); xbox.update(dt); shrine?.update(playing && !paused ? dt : 0, clock, playing && !ui.open && !G.driving && !P.seat && !G.s.jail && !G.blacked && !G.afk && !gulag.active); jail.update(dt, playing && !paused && !G.blacked, !G.blacked && !G.s.dim && !G.hell && !G.s.hell && !gulag.active && !abduct.busy); wear(billiards.active ? document.getElementById('pool') : casino.active ? document.getElementById('casino') : null, clock); saucer.update(playing && !paused ? dt : 0, clock); abduct.update(playing && !paused ? dt : 0, clock); undertow.update(playing && !paused ? dt : 0, clock); gulag.update(playing && !paused ? dt : 0, clock); skin.update(playing && !paused ? dt : 0, clock); touch.update();
  updateNPCs(wdt, wclock);
  if (playing && !paused) { fight.update(dt, clock); social.update(dt, clock); guns.update(dt, clock); }
  trips.crowd(clock);
  if (playing && !paused) { bag.update(dt); nice.update(dt, clock); visions.update(dt); hell.update(dt); circle.update(dt); imp.update(dt); }
  (geek ||= G.npcs.length ? createGeek({ npcs: G.npcs, animals: animals.list, peers: () => net.peers() }) : null)?.update(dt);
  if (playing) { quests.update(dt); G.way.update(dt, G.driving ? G.driving.g.position : P.pos); minimap.update(dt, () => ({ way: G.way.list, route: G.way.path(G.driving ? G.driving.g.position : P.pos), pos: G.driving ? G.driving.g.position : P.pos, heading: G.driving ? G.driving.g.rotation.y + camYaw : P.yaw, marks: [...quests.marks(), ...saucer.marks(), ...HYPERS.filter((c) => G.driving !== c).map((c) => ({ x: c.g.position.x, z: c.g.position.z, color: c.glow, glyph: '★', label: c.name })), { x: GATE.x, z: GATE.z, color: '#ff4d5e', glyph: '⚔', label: 'The Gulag' }], peers: net.peers(), cars: G.cars, job: G.job && G.houses[G.job.num], cops: police.cops(), wanted: !!police.wanted })); }
  for (const d of G.doors) {
    const near = (p) => Math.abs(p.x - d.pos.x) < 2.2 && Math.abs(p.z - d.pos.z) < 2.6;
    const want = near(P.pos) || G.npcs.some((n) => !n.fixed && near(n.g.position)) || net.peers().some((p) => near(p.g.position)) ? 1 : 0;
    if (want !== Math.round(d.open) && d.pos.distanceTo(P.pos) < 15 && Math.abs(d.open - want) > .99) audio.play('door');
    d.open += (want - d.open) * Math.min(1, dt * 7);
    d.panels.forEach(({ p, base, dir }) => p.position.copy(base).addScaledVector(dir, d.open * 1.1));
  }
  for (const p of pickups) if (p.id !== 'can') { p.mesh.visible = p.mesh.position.distanceTo(camera.position) < 60; if (p.id === 'tape' || ITEM[p.id]?.dim) p.mesh.rotation.y += dt * (p.id === 'tape' ? 1 : 2.5); }
  if (G.movie) { G.movie.t += dt; if ((movieFrame -= dt) < 0) { movieFrame = .06; drawMovie(Math.min(60, G.movie.t)); } if (G.movie.t > 62) { G.movie = null; ui.toast('Good film.'); drawMovie(null); } }
  // security keeps the badly impaired out
  if (playing && G.s.stats.tox > 65) {
    for (const [door, z0, who] of [[G.club.door, 10, 'Big Ray'], [V(-44, 0, 10), 10, 'Security']]) if (Math.abs(P.pos.x - door.x) < 2 && P.pos.z > z0 - .4 && P.pos.z < z0 + .5 && P.vel.z > 0) { P.pos.z = z0 - .9; P.vel.z = -2; ui.toast(`${who} shoves you back: "Not in that state."`); }
  }
  handPass.enabled = playing && !saucer.flying && !carpool.seated && !hoops.active && !bowling.active && !shift.active() && !(fight.ko > 0) && !(G.chair > 0 && !using); updateHands(dt, mv.moving, mv.sprint); updateSpores(dt); updatePuffs(dt); updateBubbles(dt);
  if (playing) { findTarget(); const pr = $('#prompt'); const text = G.driving ? '' : aboard() ? (carpool.seated ? 'Get out' : 'Hop off') : P.seat ? (P.seat.label?.() || 'Stand up') : target?.label(); pr.style.display = text && !ui.open ? '' : 'none'; if (text) pr.innerHTML = `<kbd>E</kbd>${text}`; ui.hud(placeName()); }
  $('#hud').style.display = playing && !ui.open && !G.movie ? '' : 'none';
  // effects
  const u = fxPass.uniforms; u.time.value = clock;
  const deep = playing ? caveDeep(P.pos.x, P.pos.z) : 0; G.gloom = deep; const cave = { wob: deep * .22, chr: deep * .4, hue: deep * .12, sat: deep * .35 };
  for (const n of ['wob', 'chr', 'blur', 'hue', 'tun']) u[n].value = clamp((fx[n] || 0) * D + (G.weird?.[n] || 0) + (G.ill?.[n] || 0) + (G.trip?.[n] || 0) + (G.house?.[n] || 0) + (cave[n] || 0) + (G.zone?.[n] || 0), 0, 1.4) * (n === 'hue' || n === 'wob' ? 1 - (G.mode.toon || 0) : 1);
  for (const n of ['toon', 'pixel', 'neon', 'ghost', 'vapor', 'noir', 'therm', 'sketch', 'matrix', 'kaleido', 'ocean', 'candy', 'disco', 'gold']) u[n].value = G.mode[n] || 0; u.res.value.set(renderer.domElement.width, renderer.domElement.height);
  for (const n of MAD) u[n].value = clamp(G.fx[n] || 0, -1.3, 1.3);
  u.sat.value = clamp((fx.sat || 0) + (G.weird?.sat || 0) + (G.ill?.sat || 0) + (G.trip?.sat || 0) + (G.house?.sat || 0) + cave.sat + (G.zone?.sat || 0), -.95, 1.1); u.green.value = G.ill?.green || 0; u.vig.value = clamp((fx.vig || 0) + (G.inhale || 0) * .22 + (G.ill?.vig || 0), 0, 1); u.bri.value = (fx.bri || 0) * D; u.warm.value = clamp(fx.warm || 0, 0, 1);
  if (G.withdrawal === null && !playing) u.vig.value = .2;
  const smear = (fx.trail || 0) * D + (G.weird?.trail || 0) + (G.ill?.trail || 0) + (G.trip?.trail || 0) + (G.house?.trail || 0); trails.enabled = smear > .05; trails.uniforms.damp.value = clamp(.5 + smear * .4, 0, .93);
  audio.update(dt, {
    inside: isIn, forest: clamp((-P.pos.x - 110) / 50), beach: playing ? clamp((P.pos.x - 110) / 50) : 0, rain: G.rain, night: day < .3,
    club: playing ? (['Velvet Room', 'The Vault'].some((n) => inBox(G.places.find((p) => p.name === n), P.pos.x, P.pos.z)) ? .7 : clamp(1 - Math.min(G.club.door.distanceTo(P.pos), G.vault.door.distanceTo(P.pos)) / 40) * .5) : 0,
    inClub: ['Velvet Room', 'The Vault'].some((n) => inBox(G.places.find((p) => p.name === n), P.pos.x, P.pos.z)), movie: !!G.movie, driving: !!G.driving, speed: G.driving?.speed || 0, heart: G.heart || 0,
  });
  ui.frame(dt);
}
const minimap = createMinimap($('#hud'));
G.way = createWaypoints({ G, save, toast: ui.toast, audio });
G.people = () => crew.places;
shrine = createShrine({ scene, player: P, ui, audio, toast: ui.toast, keys, teleport, give, save, route: (a, b) => G.way.route(a, b) });
Object.assign(G.api, { acUp: () => shrine.up(), acDown: () => shrine.down(), acTalk: () => shrine.talk() });
function loop(now) {
  if (!G.frozen) requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  try { frame(dt); } catch (e) { setTimeout(() => { throw e; }); }   // show it, but keep drawing
  if (!xbox.active) composer.render();   // the town is not on screen while you play
}
simulate(0); resize(); warmUp(); ui.menu(!!load(KEY));
requestAnimationFrame(loop);
const baum = createBaum({ scene, player: P, ui, audio, bubble, addSolid, save, sit, travel: warp, cast: { baum: regulars.baum, sam: folks.sam } });
{ const marks = G.questMarks; G.questMarks = () => [...marks(), ...baum.marks()]; }
window.__game = { get shrine() { return shrine; }, baum, portal, army, den, fishing, critters, relics, toys, regulars, crew, invites, hoops, jail, heist, folks, pals, casino, voice, afk, xbox, bowling, gulag, shift, undertow, chest, nice, billiards, saucer, abduct, skin, sick,
  G, height, social, guns, bag, visions, hell, circle, imp, traffic, trips, supers: SUPERS, ui, camera, renderer, frame, render: () => composer.render(), interact, useHeld, punch, fight, get geek() { return geek; }, animals, police, net,
  step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) frame(dt); composer.render(); },
  go(x, z, yaw = 0, pitch = 0) { teleport(x, z, yaw); P.pitch = pitch; }, keys, get target() { return target?.label(); },
  train, ride, pos: () => [P.pos.x, P.pos.y, P.pos.z], look: (yaw, pitch = 0) => { P.yaw = yaw; P.pitch = pitch; },
};

/* ---------- background songs, looped for everyone ---------- */
/* both live on the game server, where the owner uploads them */
const track = (name) => {
  const a = new Audio((typeof __NET_URL__ === 'string' && __NET_URL__ ? __NET_URL__.replace(/^ws/, 'http') + '/' : '') + name);
  a.loop = true; a.preload = 'auto'; a.volume = 0;
  /* everyone lines up on the clock, so players hear the same part at the same time */
  a.line = () => { if (isFinite(a.duration) && a.duration > 0) a.currentTime = (Date.now() / 1000) % a.duration; };
  a.addEventListener('loadedmetadata', a.line);
  return a;
};
const song = track('music.mp3'), nightSong = track('night.mp3');
/* town is Main Street, the parking lot and Maple Street, plus your own basement */
const TOWN = { x0: -112, x1: 122, z0: -56, z1: 90 };
/* the night song plays after dark anywhere that is not town and not the highway */
function nightTime() {
  if (!G.playing || (G.s.time >= 6 * 60 && G.s.time < 20 * 60)) return false;
  const p = G.driving ? G.driving.g.position : P.pos;
  if (inBox(TOWN, p.x, p.z) || (Math.abs(p.x - BASEMENT.x) < 8 && Math.abs(p.z - BASEMENT.z) < 6)) return false;
  return !(p.x > -1000 && Math.abs(roadDist(p.x, p.z)) < HALF + 3);
}
let wanted = song, started = false;
const playSong = (a) => { if (a.paused && !a.error) a.play().catch(() => {}); };
/* browsers only allow sound after a click, tap or key press, and want each song woken by one */
const wake = () => {
  if (started) return playSong(wanted);
  started = true;
  for (const a of [song, nightSong]) if (!a.error) { a.play().then(() => { if (a !== wanted) a.pause(); }).catch(() => { started = false; }); }
};
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, wake, true);
/* a short fade from one to the other, never both at full. A timer, so it works in a background tab too. */
setInterval(() => {
  const next = nightTime() && !nightSong.error && nightSong.readyState > 0 ? nightSong : song, other = next === song ? nightSong : song;
  if (next !== wanted) { wanted = next; if (started) { next.line(); playSong(next); } }
  song.muted = nightSong.muted = !!G.api.xbox?.active;   // the Xbox has its own sound
  if (!started) return;
  if (!other.paused) { other.volume = Math.max(0, other.volume - .05); if (other.volume === 0) other.pause(); }
  else next.volume = Math.min(.35, next.volume + .05);
}, 100);
window.__song = song; window.__night = nightSong;
