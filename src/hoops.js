/* The Cage: an outdoor court by downtown, one-on-one for money against the regulars or anyone online. */
import * as THREE from 'three';
import { G, mat, bake, canvasTex, textPlane, Frame, clamp } from './util.js';
import { figure } from './npc.js';
import { COURT as R, METER, createMatch, createAI, ballPos, looseStep, rimDist } from './hoops-rules.js';
import { isTouch } from './touch.js';

export const CAGE = { x: 21, z: -33, x0: 8, x1: 34 };
const HALF = Math.PI / 2;

const HUSTLERS = [
  { id: 'lil', name: 'Lil Pistachio', x: 13, stakes: [10, 25], line: '"I am five foot four and undefeated against people shorter than me."', cfg: { spd: 3.6, err: .2, steal: .12, block: .18, react: .42, drive: .35, handles: .12, dunks: false }, taunts: ['Pistachio strikes again!', 'Did you see that? Did anyone?', 'My mom is gonna hear about this.'] },
  { id: 'ray', name: 'Big Ray', x: 17, stakes: [50, 100], line: '"I do not run. I arrive."', cfg: { spd: 4.1, err: .17, steal: .12, block: .3, react: .36, drive: .55, handles: .1, dunks: true }, taunts: ['Too big.', 'Sit down.', 'That rim is mine.'] },
  { id: 'tasha', name: 'Tasha Buckets', x: 25, stakes: [100, 250], line: '"I put the Buckets in the name legally."', cfg: { spd: 5.1, err: .08, steal: .2, block: .36, react: .26, drive: .35, handles: .3, dunks: true }, taunts: ['Buckets.', 'You were too late.', 'Count it.'] },
  { id: 'prof', name: 'The Professor', x: 29, stakes: [250, 1000], line: '"Class is in session. Tuition is non-refundable."', cfg: { spd: 6.2, err: .03, steal: .34, block: .72, react: .16, drive: .35, handles: .5, dunks: true }, taunts: ['Take notes.', 'That was on the syllabus.', 'Office hours are over.'] },
];
const seeded = (n) => () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647);

function tag(name, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 320; c.height = 48; const x = c.getContext('2d');
  x.font = 'bold 27px system-ui'; const w = x.measureText(name).width + 24;
  x.fillStyle = 'rgba(12,14,20,.72)'; x.beginPath(); x.roundRect((320 - w) / 2, 4, w, 40, 12); x.fill(); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 160, 26);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false, depthWrite: false })); s.scale.set(1.9, .28, 1); s.position.y = 2.2; return s;
}

let ballMat;
function ballMesh() {
  ballMat ||= new THREE.MeshStandardMaterial({ roughness: .75, map: canvasTex(256, 128, (x) => {
    x.fillStyle = '#d96b1e'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#241208'; x.lineWidth = 4;
    for (const px of [0, 64, 128, 192, 256]) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 128); x.stroke(); }
    x.beginPath(); x.moveTo(0, 64); x.lineTo(256, 64); x.stroke();
  }, false) });
  const m = new THREE.Mesh(new THREE.SphereGeometry(.14, 18, 14), ballMat); m.castShadow = true; return m;
}

/* ---------- the court itself (part of the world, merged with everything else) ---------- */
function floorTexture() {
  const s = 40, W = (CAGE.x1 - CAGE.x0) * s, H = R.W * 2 * s;
  const t = canvasTex(W, H, (x) => {
    x.fillStyle = '#1f5f6b'; x.fillRect(0, 0, W, H);
    x.lineWidth = 4; x.strokeStyle = '#f4f1e8';
    for (const flip of [false, true]) {
      x.save(); if (flip) { x.translate(W, H); x.rotate(Math.PI); }
      x.fillStyle = '#c4662b'; x.fillRect(0, H / 2 - 2.45 * s, 5.8 * s, 4.9 * s); x.strokeRect(0, H / 2 - 2.45 * s, 5.8 * s, 4.9 * s);
      x.beginPath(); x.arc(5.8 * s, H / 2, 1.8 * s, 0, 7); x.stroke();
      x.beginPath(); x.arc(R.rimU * s, H / 2, R.arc * s, -HALF, HALF); x.stroke();
      x.beginPath(); x.moveTo(0, H / 2 - R.arc * s); x.lineTo(R.rimU * s, H / 2 - R.arc * s); x.moveTo(0, H / 2 + R.arc * s); x.lineTo(R.rimU * s, H / 2 + R.arc * s); x.stroke();
      x.restore();
    }
    x.strokeRect(2, 2, W - 4, H - 4); x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
    x.beginPath(); x.arc(W / 2, H / 2, 1.8 * s, 0, 7); x.stroke();
    x.fillStyle = '#f4f1e8'; x.font = 'bold 40px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('THE CAGE', W / 2, H / 2);
  }, false);
  return t;
}

export function buildCourt(scene) {
  const W = new Frame(0, 0, 0), steel = mat('#8d929c', { metal: .8, rough: .35 }), dark = mat('#23262e', { rough: .6 });
  W.box(CAGE.x, .02, CAGE.z, CAGE.x1 - CAGE.x0 + 3, .03, R.W * 2 + 1.4, mat('#3b3d42', { map: 'asphalt' }));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(CAGE.x1 - CAGE.x0, R.W * 2).rotateX(-HALF), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: .75 }));
  floor.position.set(CAGE.x, .045, CAGE.z); floor.receiveShadow = true; scene.add(floor);
  for (const [base, s] of [[CAGE.x0, 1], [CAGE.x1, -1]]) {
    const at = (u) => base + s * u;
    W.cyl(at(-.6), 1.75, CAGE.z, .11, 3.5, steel); W.solid(at(-.6), 1.5, CAGE.z, .3, 3, .3);
    W.box(at(.25), 3.4, CAGE.z, 1.7, .1, .14, steel);
    W.box(at(1.08), 3.42, CAGE.z, .06, 1.05, 1.8, mat('#eef2f6', { rough: .3 }));
    for (const [y, z, h, d] of [[3.55, 0, .03, .6], [3.15, 0, .03, .6], [3.35, -.3, .42, .03], [3.35, .3, .42, .03]]) W.box(at(1.115), y, CAGE.z + z, .012, h, d, mat('#d83a2a'));
    bake(new THREE.TorusGeometry(.24, .022, 8, 24).rotateX(HALF), mat('#ff5a1f', { emissive: '#661f00' }), W.mtx(at(R.rimU), R.rimY, CAGE.z));
    const net = new THREE.Mesh(new THREE.CylinderGeometry(.23, .14, .4, 12, 3, true), new THREE.MeshBasicMaterial({ color: '#f2f2f2', wireframe: true, transparent: true, opacity: .8 }));
    net.position.set(at(R.rimU), R.rimY - .21, CAGE.z); scene.add(net);
    /* chain link behind each baseline */
    const fx = at(-1.4);
    for (let z = -R.W; z <= R.W; z += 2.5) W.cyl(fx, 1.6, CAGE.z + z, .05, 3.2, steel);
    for (const y of [.25, 1.7, 3.15]) W.box(fx, y, CAGE.z, .05, .05, R.W * 2, steel);
    for (let z = -R.W; z < R.W; z += .5) W.box(fx, 1.7, CAGE.z + z + .25, .012, 2.9, .012, steel);
    W.solid(fx, 1.6, CAGE.z, .2, 3.2, R.W * 2);
    for (const z of [-R.W - .6, R.W + .6]) {
      W.cyl(at(0), 3, CAGE.z + z, .09, 6, steel); W.box(at(.3), 6, CAGE.z + z, .7, .18, .4, mat('#fff4d8', { emissive: '#ffdc9a', ei: 1.1 }));
    }
    G.lights.push({ pos: W.p(at(3), 5.5, CAGE.z), color: '#ffe6b8', intensity: 34, range: 26 });
  }
  const banner = textPlane('THE CAGE · 1 ON 1 · CASH GAMES', { w: 7, h: .5, color: '#ffd23f' });
  banner.position.set(CAGE.x0 - 1.32, 2.6, CAGE.z); banner.rotation.y = HALF; scene.add(banner);
  for (let i = 0; i < 3; i++) W.box(CAGE.x, .22 + i * .34, CAGE.z - R.W - .9 - i * .55, 14, .12, .5, mat(i % 2 ? '#b23b3b' : '#c9c9c9', { metal: .4, rough: .5 }));
  W.solid(CAGE.x, .5, CAGE.z - R.W - 1.5, 14, 1, 1.8);
  /* ball rack */
  const rz = CAGE.z + R.W + .5;
  W.box(CAGE.x, .5, rz, 1.3, .08, .4, dark); for (const x of [-.6, .6]) W.box(CAGE.x + x, .3, rz, .08, .6, .4, dark);
  for (const x of [-.4, 0, .4]) { const b = ballMesh(); b.position.set(CAGE.x + x, .68, rz); scene.add(b); }
  W.solid(CAGE.x, .4, rz, 1.3, .8, .5);
  W.use(CAGE.x, 1, rz, 'Ball rack — play ball', () => G.api.hoops.menu(), 2.8);
  G.places.push({ name: 'The Cage', x0: CAGE.x0 - 2, x1: CAGE.x1 + 2, z0: CAGE.z - R.W - 2, z1: CAGE.z + R.W + 2 });
}

/* ---------- playing ---------- */
export function createHoops(api) {
  const { scene, player: P, ui, audio, toast } = api;
  let S = null, pending = null, waiting = null;

  const idle = HUSTLERS.map((h, i) => {
    const f = figure('player', seeded(911 + i * 97)); f.g.position.set(h.x, 0, CAGE.z + R.W + 1.3); f.g.rotation.y = Math.PI; f.g.add(tag(h.name, '#ffd23f'));
    if (h.id === 'ray') f.g.scale.set(1.22, 1.16, 1.22); if (h.id === 'lil') f.g.scale.set(.86, .82, .86);
    scene.add(f.g);
    G.interact.push({ pos: new THREE.Vector3(h.x, 1.1, f.g.position.z), r: 2.6, label: () => `Play ${h.name} for money`, act: () => npcMenu(h) });
    return { ...f, h, scale: f.g.scale.clone() };
  });
  for (let i = 0; i < 3; i++) {
    const f = figure('audience', seeded(77 + i * 31)); f.g.position.set(CAGE.x - 5 + i * 4.6, -.02, CAGE.z - R.W - 1.45); f.legs.forEach((l) => (l.rotation.x = -1.45)); f.arms.forEach((a) => (a.rotation.x = -.45)); scene.add(f.g);
  }

  const hud = document.createElement('div'); hud.id = 'hoop';
  hud.innerHTML = '<div class="sb"><b class="a"></b><em class="sa">0</em><span class="ck"></span><em class="sb2">0</em><b class="bn"></b></div><div class="sub"></div>';
  const meter = document.createElement('div'); meter.id = 'hoop-meter'; meter.innerHTML = '<i></i><s></s>';
  const banner = document.createElement('div'); banner.id = 'hoop-banner';
  document.body.append(hud, meter, banner);
  const q = (c) => hud.querySelector(c);
  let bannerT = 0;
  const shout = (text, color = '#fff') => { banner.textContent = text; banner.style.color = color; banner.classList.add('on'); bannerT = 1.3; };

  /* court coordinates of the half in use; `end` 0 is the west hoop, 1 the east */
  const side = () => (S.end ? -1 : 1), base = () => (S.end ? CAGE.x1 : CAGE.x0);
  const world = (u, v, y = 0) => new THREE.Vector3(base() + side() * u, y, CAGE.z + side() * v);
  const local = (p) => ({ u: (p.x - base()) * side(), v: (p.z - CAGE.z) * side() });

  const peerById = (id) => api.net.peers().find((p) => p.id === id);
  const send = (d, to = S?.peer) => to && api.net.sendTo(to, d);

  /* ----- menus ----- */
  const busy = () => api.busy() || (S ? 'You are already in a game.' : null);
  function npcMenu(h) {
    const why = busy(); if (why) return toast(why);
    const can = h.stakes.filter((s) => s <= G.s.cash);
    ui.choice(h.name, can.length ? h.line : `${h.line}<br><br>You need at least $${h.stakes[0]} to play.`,
      [...can.map((s) => [`Play for $${s}`, () => start({ mode: 'npc', h, stake: s })]), ['Not now']]);
  }
  function menu() {
    const why = busy(); if (why) return toast(why);
    const others = api.net.peers();
    ui.choice('The Cage', others.length ? 'First to 11. Winner takes both stakes.' : 'First to 11. Nobody else is online right now, but the regulars are courtside.', [
      ...(others.length ? [['Open the court to anyone', () => openMenu()]] : []),
      ...others.slice(0, 8).map((p) => [`Challenge ${p.name}`, () => stakeMenu(p.id, p.name)]),
      ...HUSTLERS.map((h) => [`Play ${h.name} ($${h.stakes[0]}+)`, () => npcMenu(h)]),
      ['Shoot around (free)', () => start({ mode: 'solo', stake: 0 })],
    ]);
  }
  function openMenu() {
    ui.choice('Open the court', 'Everyone gets a pop-up. First one to join plays you.', [0, 20, 100, 500].filter((s) => s <= G.s.cash).map((s) => [s ? `$${s}` : 'Just for fun', () => api.open({ s })]));
  }
  let wanted = null;
  function challenge(id, name, { s }) { if (busy() || s > G.s.cash) return; pending = { to: id, s, t: 25 }; api.net.sendTo(id, { k: 'ask', s }); }
  function expect(id, { s }) { wanted = { from: id, s, at: Date.now() }; }
  function stakeMenu(id, name) {
    const why = busy(); if (why) return toast(why);
    const list = [...new Set([0, 20, 100, 500, G.s.cash])].filter((s) => s <= G.s.cash);
    ui.choice(`Challenge ${name}`, 'Put up how much? They have to match it.', list.map((s) => [s ? `$${s}${s === G.s.cash ? ' (all in)' : ''}` : 'Just for fun', () => {
      pending = { to: id, s, t: 25 }; api.net.sendTo(id, { k: 'ask', s }); toast(`Challenge sent to ${name}…`);
    }]));
  }

  /* ----- a game ----- */
  function start({ mode, h, stake, peer, name, end }) {
    pending = waiting = null;
    ui.close();
    end ??= P.pos.x > CAGE.x ? 1 : 0;
    const me = mode === 'guest' ? 1 : 0;
    S = { mode, h, stake, peer, end, me, hold: null, t: 0, sendAt: 0, quiet: 0, done: 0, dribble: 0, burst: 0, burstSide: 1, figs: [], remote: null, shown: null };
    S.name = mode === 'npc' ? h.name : name || '';
    G.s.cash -= stake; api.save();
    S.m = createMatch({ solo: mode === 'solo', emit: (e) => { if (S.mode === 'host') send({ k: 'e', e }); onEvent(e); } });
    if (mode === 'npc') S.ai = createAI(h.cfg);
    for (let i = 0; i < (mode === 'solo' ? 1 : 2); i++) {
      const mine = i === me, npc = !mine && mode === 'npc';
      const f = figure('player', seeded(mine ? 4242 : npc ? 911 + HUSTLERS.indexOf(h) * 97 : (peer || 1) + 7));
      if (npc) f.g.scale.copy(idle.find((x) => x.h === h).scale);
      if (!mine) f.g.add(tag(S.name));
      scene.add(f.g); S.figs[i] = f;
    }
    S.ball = ballMesh(); scene.add(S.ball);
    for (const f of idle) f.g.visible = f.h !== h;
    const p = peerById(peer); if (p) p.inMatch = true;
    document.body.classList.add('hoops');
    P.seat = null; P.pitch = 0;
    if (mode === 'guest') { S.m.p[0].u = 8.6; S.m.p[1].u = 6.4; place(6.4); S.m.pause = 1.3; }
    else S.m.start();
    api.camera.position.copy(world(12.5, 1.7, 4.2)); S.look = world(4.6, .4, 1.2);
    shout(mode === 'solo' ? 'SHOOT AROUND' : 'GAME ON', '#ffd23f');
    toast(isTouch() ? 'Hold SHOOT and let go in the green. On defense tap it to steal. JUMP blocks and rebounds.' : 'Hold F or click, let go in the green. Defense: click to steal, Space to block. Q crossover, E leaves.');
  }
  function place(u) {
    const at = world(u, 0); P.pos.set(at.x, 0, at.z); P.vel.set(0, 0, 0); P.yaw = side() * HALF; P.grounded = true;
  }

  function settle(result, text) {
    if (!S || S.done) return;
    if (result === 'win') { G.s.cash += S.stake * 2; audio.play('cash'); } else if (result === 'refund') G.s.cash += S.stake; else audio.play('no');
    api.save();
    shout(result === 'win' ? 'YOU WIN' : result === 'lose' ? 'YOU LOSE' : 'CALLED OFF', result === 'win' ? '#7dffb3' : '#ff8a8a');
    toast(text || (result === 'win' ? `You beat ${S.name}. +$${S.stake}` : result === 'lose' ? `${S.name} wins. -$${S.stake}` : 'Game called off. Your money is back.'));
    S.done = 3.2; S.hold = null;
  }
  function end() {
    if (!S) return;
    for (const f of S.figs) scene.remove(f.g);
    scene.remove(S.ball);
    const p = peerById(S.peer); if (p) p.inMatch = false;
    for (const f of idle) f.g.visible = true;
    document.body.classList.remove('hoops');
    hud.style.display = meter.style.display = 'none';
    P.pitch = 0; S = null;
  }
  function quit() {
    if (!S) return;
    if (S.mode === 'solo' || S.done) return end();
    ui.choice('Leave the game?', S.stake ? `Walking off forfeits your $${S.stake}.` : 'You give up the game.', [['Forfeit', () => cancel()], ['Keep playing']]);
  }
  /* arrested, knocked out or walking off: that is a forfeit */
  function cancel(reset) {
    if (!S) return;
    if (reset) return end();
    if (S.peer && !S.done) send({ k: 'quit' });
    if (S.mode !== 'solo') settle('lose', `You walked off. -$${S.stake}`);
    end();
  }

  function onEvent(e) {
    if (!S) return;
    const mine = e.who === S.me, who = mine ? 'You' : S.name;
    if (e.k === 'check') { S.hold = null; place(mine ? 8.6 : 6.4); }
    else if (e.k === 'shot') { audio.play('swing'); if (e.green && mine) shout('PERFECT', '#7dffb3'); }
    else if (e.k === 'score') {
      audio.play('swish');
      shout(S.mode === 'solo' ? (e.pts === 3 ? 'SPLASH +3' : e.dunk ? 'SLAM' : 'BUCKET') : `${e.dunk ? 'SLAM DUNK' : e.pts === 3 ? 'FROM DEEP' : 'BUCKET'} · ${who} +${e.pts}`, mine ? '#7dffb3' : '#ffb86b');
      if (!mine && S.h && Math.random() < .5) toast(`${S.h.name}: "${S.h.taunts[Math.floor(Math.random() * 3)]}"`);
    }
    else if (e.k === 'miss') audio.play('rim');
    else if (e.k === 'bounce') audio.play('bounce');
    else if (e.k === 'block') { audio.play('punch'); shout('BLOCKED!', mine ? '#7dffb3' : '#ff8a8a'); }
    else if (e.k === 'steal') { audio.play('punch'); S.hold = null; shout('STOLEN!', mine ? '#7dffb3' : '#ff8a8a'); }
    else if (e.k === 'reach') { if (mine) toast('You reached and missed.'); }
    else if (e.k === 'ankles') { audio.play('crash'); shout('ANKLES BROKEN', '#ffd23f'); S.fallen = { i: 1 - e.who, t: 1.1 }; }
    else if (e.k === 'cross') audio.play('swing');
    else if (e.k === 'takeback') { if (mine) toast('Take it back past the three-point line first.'); }
    else if (e.k === 'cleared') { if (mine) toast('Ball cleared. Go!'); }
    else if (e.k === 'clock') { audio.play('buzz'); shout('SHOT CLOCK', '#ff8a8a'); }
    else if (e.k === 'over') settle(mine ? 'win' : 'lose');
  }

  /* ----- controls ----- */
  const mineBall = () => S.m.ball.s === 'held' && S.m.ball.owner === S.me;
  function action(a, data = {}) {
    if (S.mode === 'guest') { const L = local(P.pos); send({ k: 'ev', a, ...data, u: L.u, v: L.v }); }
    else { const L = local(P.pos); S.m.set(S.me, L.u, L.v, P.pos.y, false, 0); S.m.act(S.me, a, data); }
  }
  function press() {
    if (!S || S.done || S.m.pause > 0) return;
    audio.init();
    if (!mineBall()) return action('steal');
    if (S.m.clear) return toast('Take it back past the three-point line first.');
    const L = local(P.pos), toward = -(P.vel.x * side());
    if (rimDist(L) < 3 && toward > 3.6) { P.vel.y = 5.6; P.grounded = false; return action('shoot', { dunk: true }); }
    S.hold = 0;
  }
  function release() {
    if (!S || S.hold === null) return;
    const t = S.hold; S.hold = null;
    if (S.done || !mineBall() || t < METER.fake) return; /* a tap is a pump fake */
    action('shoot', { e: t - METER.sweet + (Math.random() - .5) * (G.fx.wob || 0) * .5 });
  }
  function cross() {
    if (!S || S.done || S.m.pause > 0 || !mineBall() || S.m.p[S.me].crossCd > 0) return;
    const lean = (api.keys.KeyA ? 1 : 0) - (api.keys.KeyD ? 1 : 0);
    S.burstSide = lean || -S.burstSide; S.burst = .24; S.m.p[S.me].crossCd = 2.2;
    if (S.mode !== 'guest') S.m.p[S.me].crossCd = 0;
    action('cross');
  }

  /* ----- network ----- */
  function onNet(from, d) {
    if (!d || typeof d !== 'object') return;
    const name = peerById(from)?.name || 'Someone';
    if (d.k === 'ask') {
      const s = Number.isInteger(d.s) && d.s >= 0 ? d.s : null; if (s === null) return;
      const why = busy() || pending || waiting ? 'is busy right now' : s > G.s.cash ? 'cannot cover that bet' : null;
      if (why) return api.net.sendTo(from, { k: 'no', why });
      audio.play('pickup');
      waiting = { from, s, t: 25 };
      if (wanted?.from === from && wanted.s === s && Date.now() - wanted.at < 15000) { wanted = null; return api.net.sendTo(from, { k: 'yes' }); }
      ui.choice(`${name} challenges you`, s ? `One on one at The Cage for $${s} each. Winner takes $${s * 2}.` : 'One on one at The Cage, just for fun.', [
        ['Accept', () => { if (busy() || s > G.s.cash) { waiting = null; return api.net.sendTo(from, { k: 'no', why: 'cannot play right now' }); } api.net.sendTo(from, { k: 'yes' }); }],
        ['Decline', () => { waiting = null; api.net.sendTo(from, { k: 'no', why: 'said no' }); }],
      ]);
    } else if (d.k === 'no') { if (pending?.to === from) { pending = null; toast(`${name} ${String(d.why).slice(0, 40)}.`); } }
    else if (d.k === 'yes') {
      if (pending?.to !== from || busy() || pending.s > G.s.cash) return api.net.sendTo(from, { k: 'no', why: 'is not ready any more' });
      const stake = pending.s, side = P.pos.x > CAGE.x ? 1 : 0;
      api.net.sendTo(from, { k: 'go', s: stake, end: side });
      start({ mode: 'host', stake, peer: from, name, end: side });
    } else if (d.k === 'go') {
      if (waiting?.from !== from || waiting.s !== d.s || busy() || d.s > G.s.cash) return api.net.sendTo(from, { k: 'off' });
      start({ mode: 'guest', stake: d.s, peer: from, name, end: d.end ? 1 : 0 });
    } else if (S && S.peer === from) {
      S.quiet = 0;
      const m = S.m, n = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
      if (d.k === 'quit') { settle('win', `${S.name} walked off. You take the pot.`); }
      else if (d.k === 'off') settle('refund');
      else if (d.k === 'in' && S.mode === 'host') S.remote = { u: n(d.u, 0, R.L), v: n(d.v, -R.W, R.W), y: n(d.y, 0, 2), c: !!d.c };
      else if (d.k === 'ev' && S.mode === 'host' && ['shoot', 'steal', 'cross'].includes(d.a)) {
        S.remote = { ...S.remote, u: n(d.u, 0, R.L), v: n(d.v, -R.W, R.W), c: false };
        m.set(1, S.remote.u, S.remote.v, S.remote.y || 0, false, 0);
        m.act(1, d.a, { e: n(d.e, -1, 1), dunk: !!d.dunk, lag: .45 });
      } else if (d.k === 'e' && S.mode === 'guest') onEvent(d.e);
      else if (d.k === 'st' && S.mode === 'guest') {
        m.score = d.s; m.clock = d.c; m.clear = !!d.l; m.pause = d.w; m.ball = d.b;
        const [hu, hv, hy, hc, stun, cd] = d.p;
        Object.assign(m.p[0], { u: hu, v: hv, y: hy, charge: !!hc }); m.p[1].stun = stun; m.p[1].crossCd = cd;
      }
    }
  }
  function left(id) {
    if (pending?.to === id) pending = null;
    if (waiting?.from === id) waiting = null;
    if (S?.peer === id && api.net.status === 'on') settle('win', `${S.name} left the world. You take the pot.`);
  }

  /* ----- every frame ----- */
  const r2 = (v) => Math.round(v * 100) / 100;
  const packBall = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, k === 'from' ? { u: r2(v.u), v: r2(v.v), y: r2(v.y) } : typeof v === 'number' ? r2(v) : v]));

  function pose(f, i, dt, t) {
    const m = S.m, p = m.p[i], b = m.ball, has = b.s === 'held' && b.owner === i;
    const at = i === S.me ? P.pos : world(p.u, p.v, p.y);
    const before = f.g.position.clone();
    if (i === S.me || before.distanceTo(at) > 4) f.g.position.copy(at); else f.g.position.lerp(at, Math.min(1, dt * 14));
    const moved = Math.hypot(f.g.position.x - before.x, f.g.position.z - before.z) / Math.max(dt, .001);
    const rim = world(R.rimU, 0), other = b.s === 'held' && !has ? S.figs[b.owner]?.g.position : null;
    const to = has || m.p.length < 2 ? rim : other || (b.s === 'held' ? rim : world(ballPos(b).u ?? 0, ballPos(b).v ?? 0));
    let turn = Math.atan2(to.x - f.g.position.x, to.z - f.g.position.z) - f.g.rotation.y;
    f.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 12);
    const [al, ar] = f.arms, [ll, lr] = f.legs, w = t * 10 + i * 2;
    const running = moved > .5 && p.y < .15, shooting = b.s === 'shot' && b.by === i && b.t < .45, charging = i === S.me ? S.hold !== null : p.charge;
    al.rotation.set(0, 0, -.1); ar.rotation.set(0, 0, .1);
    ll.rotation.x = running ? Math.sin(w) * .6 : 0; lr.rotation.x = -ll.rotation.x; f.body.position.y = running ? Math.abs(Math.cos(w)) * .05 : 0; f.body.rotation.x = 0; f.body.rotation.z = 0;
    if (shooting) { al.rotation.set(-2.75, 0, .1); ar.rotation.set(-2.85, 0, -.1); f.body.position.y += b.dunk ? 0 : Math.sin(Math.min(1, b.t / .45) * Math.PI) * .32; }
    else if (charging && has) { al.rotation.set(-2.3, 0, .2); ar.rotation.set(-2.45, 0, -.2); f.body.position.y -= Math.min(.14, (S.hold || .2) * .2); }
    else if (p.y > .15) { al.rotation.set(-3, 0, -.12); ar.rotation.set(-3, 0, .12); ll.rotation.x = .25; lr.rotation.x = -.15; }
    else if (has) { ar.rotation.set(-.75 - Math.sin(S.dribble * Math.PI * 2) * .25, 0, .18); if (running) al.rotation.x = -ll.rotation.x * .7; }
    else if (b.s === 'held') { al.rotation.z = -1.25; ar.rotation.z = 1.25; f.body.position.y -= .09; }
    else if (running) { al.rotation.x = -ll.rotation.x * .8; ar.rotation.x = ll.rotation.x * .8; }
    if (S.fallen?.i === i) { const k = Math.sin(Math.PI * clamp(1 - S.fallen.t / 1.1)); f.body.rotation.x = -k * .9; f.body.position.y -= k * .4; }
    else if (p.stun > 0) f.body.rotation.z = Math.sin(t * 22) * .08;
    f.speed = moved;
  }

  function update(dt, t) {
    if (bannerT > 0 && (bannerT -= dt) <= 0) banner.classList.remove('on');
    if (pending && (pending.t -= dt) <= 0) { pending = null; toast('No answer to your challenge.'); }
    if (waiting && (waiting.t -= dt) <= 0) waiting = null;
    if (!S) return;
    const m = S.m, peer = S.mode === 'host' || S.mode === 'guest';
    if (S.done) { if ((S.done -= dt) <= 0) return end(); }
    if (peer && !S.done) {
      const p = peerById(S.peer);
      if (p) p.inMatch = true;
      if (api.net.status !== 'on') settle('refund', 'You lost the connection. Your money is back.');
      else if ((S.quiet += dt) > 15) { send({ k: 'off' }); settle('refund'); }
      if (!S) return;
    }
    const frozen = S.mode === 'npc' || S.mode === 'solo' ? !!ui.open : false;
    if (!frozen) {
      if (S.burst > 0) { S.burst -= dt; P.pos.z += side() * S.burstSide * 6.5 * dt; }
      /* stay on your half */
      const L = local(P.pos), u = clamp(L.u, .35, R.L), v = clamp(L.v, -R.W + .3, R.W - .3);
      if (m.pause > 0 && !S.done) place(m.ball.owner === S.me ? 8.6 : 6.4);
      else if (u !== L.u || v !== L.v) { const at = world(u, v); P.pos.x = at.x; P.pos.z = at.z; }
      if (S.hold !== null && (S.hold += dt) >= METER.full) release();
      const me = local(P.pos);
      if (S.mode === 'guest') {
        Object.assign(m.p[1], { u: me.u, v: me.v, y: P.pos.y });
        if (m.pause > 0) m.pause -= dt; else if (m.ball.s === 'held') m.clock -= dt;
        if (m.ball.s === 'shot') m.ball.t += dt; else if (m.ball.s === 'loose') looseStep(m.ball, dt);
        m.p[1].crossCd = Math.max(0, m.p[1].crossCd - dt); m.p[1].stun = Math.max(0, m.p[1].stun - dt);
        if ((S.sendAt -= dt) <= 0 && !S.done) { S.sendAt = .085; send({ k: 'in', u: r2(me.u), v: r2(me.v), y: r2(P.pos.y), c: S.hold !== null ? 1 : 0 }); }
      } else {
        m.set(S.me, me.u, me.v, P.pos.y, S.hold !== null, dt);
        if (S.mode === 'host' && S.remote) m.set(1, S.remote.u, S.remote.v, S.remote.y || 0, S.remote.c, dt);
        if (S.ai) S.ai(m, dt);
        m.step(dt);
        if (!S) return;
        if (S.mode === 'host' && (S.sendAt -= dt) <= 0 && !S.done) {
          S.sendAt = .085; const [h, g] = m.p;
          send({ k: 'st', s: m.score, c: r2(m.clock), l: m.clear ? 1 : 0, w: r2(Math.max(0, m.pause)), b: packBall(m.ball), p: [r2(h.u), r2(h.v), r2(h.y), h.charge ? 1 : 0, r2(g.stun), r2(g.crossCd)] });
        }
      }
    }
    if (S.fallen && (S.fallen.t -= dt) <= 0) S.fallen = null;
    /* bodies and ball */
    const b = m.ball, before = S.dribble;
    S.dribble += dt * (1.7 + Math.min(1.4, (b.s === 'held' ? S.figs[b.owner]?.speed || 0 : 0) * .25));
    S.figs.forEach((f, i) => pose(f, i, dt, t));
    if (b.s === 'held') {
      const f = S.figs[b.owner], p = m.p[b.owner], yaw = f.g.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
      const up = b.owner === S.me ? S.hold !== null : p.charge, air = p.y > .15;
      const out = up || air ? .26 : .36, over = up || air ? .05 : .3;
      S.ball.position.set(f.g.position.x + fx * out + fz * over, f.g.position.y + (up ? 2.02 : air ? 2.2 : .14 + Math.abs(Math.sin(S.dribble * Math.PI)) * .82), f.g.position.z + fz * out - fx * over);
      if (!up && !air && Math.floor(before) !== Math.floor(S.dribble)) audio.play('dribble');
    } else { const at = ballPos(b); S.ball.position.copy(world(at.u, at.v, at.y)); }
    S.ball.rotation.x += dt * (b.s === 'shot' ? -9 : 3);
    /* scoreboard and shot meter */
    const solo = S.mode === 'solo';
    hud.style.display = ui.open ? 'none' : 'block';
    q('.a').textContent = solo ? 'BUCKETS' : 'YOU'; q('.sa').textContent = m.score[S.me];
    q('.bn').textContent = solo ? '' : S.name.toUpperCase(); q('.sb2').textContent = solo ? '' : m.score[1 - S.me];
    q('.ck').textContent = solo ? '' : Math.max(0, Math.ceil(m.clock));
    const state = m.ball.s !== 'held' ? 'Get the rebound!' : !mineBall() ? 'DEFENSE · steal or block' : m.clear ? 'Take it past the three-point line' : rimDist(local(P.pos)) < R.arc ? 'Shoot for 2' : 'Shoot for 3';
    q('.sub').textContent = solo ? `Shoot around · ${state}` : `$${S.stake} each · first to ${R.to} · ${state}`;
    meter.style.display = S.hold !== null && !ui.open ? 'block' : 'none';
    meter.firstChild.style.width = `${Math.min(1, (S.hold || 0) / METER.full) * 100}%`;
  }

  function camera(cam, dt) {
    const L = local(P.pos), tall = cam.aspect < 1;
    // stay behind whoever is further from the rim, so neither player drops out of the picture
    const far = Math.max(L.u, S.m.p[1 - S.me].u);
    const want = world(clamp(far + (tall ? 7 : 3.9), 8, 17), L.v * .65 + (tall ? .8 : 1.7), tall ? 6 : 4.2);
    cam.position.lerp(want, Math.min(1, dt * 6));
    S.look.lerp(world(Math.max(1.5, L.u - 4), L.v * .5 + .4, 1.2), Math.min(1, dt * 7));
    cam.lookAt(S.look);
  }

  return {
    menu, press, release, cross, quit, cancel, update, camera, onNet, left, challenge, expect, why: busy,
    get active() { return !!S; },
    holding: () => !!S && mineBall(),
    /* how fast your legs go right now */
    speed: () => (!S ? 1 : S.m.p[S.me].stun > 0 ? .15 : S.hold !== null ? .3 : mineBall() ? .93 : 1),
    info: () => ({ label: !S ? '' : mineBall() ? 'SHOOT' : 'STEAL', ball: !!S && mineBall() }),
    get state() { return S; },
  };
}
