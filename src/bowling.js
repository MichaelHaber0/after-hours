/* Pin Palace: three lanes. The middle one is yours, against yourself or the house bowler. */
import * as THREE from 'three';
import { G, mat, canvasTex, textPlane, Frame, clamp, rr, bake } from './util.js';
import { figure } from './npc.js';
import { L, rack, simulate, score, turn, choose } from './bowl-rules.js';

export const ALLEY = { x: 46, x0: 39, x1: 53, z0: -66, z1: -38, foul: -45 };   // behind Corner Pocket
export const inAlley = (x, z) => x > ALLEY.x0 && x < ALLEY.x1 && z > ALLEY.z0 && z < ALLEY.z1;
const LANE_X = [ALLEY.x - 2.3, ALLEY.x, ALLEY.x + 2.3], TOP = .12, HOUSE = 'Pinhead Pete';
const zOf = (y) => ALLEY.foul - y;

/* ---------- the building (merged with the rest of the world) ---------- */
export function buildBowling(scene) {
  const W = new Frame(0, 0, 0), { x, x0, x1, z0, z1, foul } = ALLEY, cz = (z0 + z1) / 2, d = z1 - z0, w = x1 - x0;
  const wall = mat('#2b1f4a', { rough: .8 }), trim = mat('#ff3fa4', { emissive: '#ff3fa4', ei: 1.2 }), cyan = mat('#35e0ff', { emissive: '#35e0ff', ei: 1.2 });
  const boards = mat('#d9a866', { map: 'wood', rough: .18, metal: .1 }), dark = mat('#14101c', { rough: .7 }), gut = mat('#23232b', { metal: .5, rough: .4 }), black = mat('#050407', { rough: 1 });
  W.box(x, .025, cz, w, .05, d, mat('#3a2a5c', { map: 'carpet', rough: 1 }));
  /* walls, with the door in the middle of the front */
  W.box(x, 2.3, z0, w, 4.6, .3, wall, true);
  for (const s of [-1, 1]) { W.box(x + s * w / 2, 2.3, cz, .3, 4.6, d, wall, true); W.box(x + s * (w / 4 + .9), 2.3, z1, w / 2 - 1.8, 4.6, .3, wall, true); }
  W.box(x, 3.85, z1, 3.6, 1.5, .3, wall, true);
  W.box(x, 4.75, cz, w + .6, .3, d + .6, mat('#161224', { rough: .9 }));
  for (const s of [-1, 1]) { W.box(x + s * (w / 2 - .18), 3.6, cz, .05, .1, d - .6, s > 0 ? trim : cyan); W.box(x + s * (w / 2 + .17), 4.3, cz, .05, .12, d, trim); }
  W.box(x, 4.3, z1 + .17, w, .12, .05, cyan); W.box(x, .35, z0 + .18, w - .6, .06, .05, trim);
  /* approach */
  W.box(x, .085, foul + 2, 7, .07, 4, boards);
  W.box(x, TOP + .002, foul, 7, .004, .07, mat('#b4202a'));
  /* lanes, gutters, dividers, pin decks and pits */
  const len = L.HEAD + 1.1;
  for (const lx of LANE_X) {
    W.box(lx, .085, foul - len / 2, L.W, .07, len, boards);
    for (const s of [-1, 1]) { W.box(lx + s * .65, .06, foul - len / 2, .24, .02, len, gut); W.box(lx + s * .83, .11, foul - len / 2, .12, .12, len, dark); }
    for (let i = -3; i <= 3; i++) bake(new THREE.ConeGeometry(.028, .2, 3).rotateX(-Math.PI / 2).scale(1, .06, 1), black, W.mtx(lx + i * .13, TOP + .004, foul - 4.6 + Math.abs(i) * .22));
    for (let i = -2; i <= 2; i++) W.cyl(lx + i * .17, TOP + .001, foul - 2.1, .016, .002, black);
    /* the pit and the unit that hides the machinery */
    W.box(lx, .7, foul - L.PIT - .42, 1.6, 1.4, .1, black);
    W.box(lx, 1.55, foul - L.HEAD - .55, 1.9, 1.1, .14, mat('#1b1440'));
    W.box(lx, 1.04, foul - L.HEAD - .47, 1.9, .07, .05, cyan);
    W.cyl(lx, 1.62, foul - L.HEAD - .46, .02, .02, trim);
    for (const s of [-1, 1]) W.box(lx + s * .83, .55, foul - L.HEAD - .5, .1, .9, 1.9, dark);
    G.lights.push({ pos: new THREE.Vector3(lx, 1.9, foul - L.HEAD), color: '#fff0d8', intensity: 7, range: 6 });
    /* ball return and rack */
  }
  for (const s of [-1.15, 1.15]) {
    W.box(x + s, .28, foul + 2.4, .46, .5, 1.6, mat('#48307a', { metal: .3, rough: .35 }), true);
    ['#e23b4e', '#2f7bff', '#27c46b', '#f4b400'].forEach((c, i) => W.cyl(x + s, .62, foul + 1.8 + i * .4, .11, .18, mat(c, { rough: .15, metal: .3 }), .08));
  }
  /* seats, the counter and shoe shelves */
  for (const s of [-1, 1]) for (const z of [z1 - 6, z1 - 4, z1 - 2]) { W.box(x + s * 5.4, .35, z, 1.6, .5, .7, mat('#c2366f'), true); W.box(x + s * 6.1, .85, z, .2, .9, 1.4, mat('#c2366f')); }
  W.box(x - 4.6, .6, z1 - 1.6, 2.6, 1.1, .7, mat('#6b3f22', { map: 'wood' }), true); W.box(x - 4.6, 1.18, z1 - 1.6, 2.8, .06, .85, gut);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) W.box(x + 3 + j * .35, .5 + i * .42, z1 - .35, .22, .14, .3, mat(['#e23b4e', '#2f7bff', '#f4f0e6'][(i + j) % 3]));
  for (const z of [z1 - 3, z1 - 10, z1 - 18]) for (const s of [-4, 4]) { W.box(x + s, 4.55, z, 1.4, .06, .5, mat('#fff3d6', { emissive: '#ffe2b0', ei: 1.3 })); G.lights.push({ pos: new THREE.Vector3(x + s, 4, z), color: z < z1 - 6 ? '#c9b2ff' : '#ffe2b8', intensity: 14, range: 14 }); }
  const sign = (t, o, px, py, pz, ry = 0) => { const s = textPlane(t, o); s.position.set(px, py, pz); s.rotation.y = ry; scene.add(s); };
  sign('🎳 PIN PALACE 🎳', { w: 9, h: 1.2, color: '#ff3fa4', font: 'bold 170px Impact' }, x, 5.55, z1 + .1);
  sign('BOWLING', { w: 3.2, h: .7, color: '#35e0ff', font: 'bold 150px Impact' }, x, 3.85, z1 + .17);
  sign('ROCK  &  BOWL', { w: 8, h: 1.2, color: '#35e0ff', font: 'bold 150px Impact' }, x, 3.3, z0 + .2);
  LANE_X.forEach((lx, i) => sign(String(i + 11), { w: .5, h: .5, color: '#ffd23f', font: 'bold 130px Impact' }, lx, 1.6, foul - L.HEAD - .46));
  W.use(x, 1, foul + .4, 'Bowl on lane 12', () => G.api.bowling.menu(), 2.6);
  G.places.push({ name: 'Pin Palace', x0, x1, z0, z1: z1 + 1 });
}

/* ---------- pins and balls ---------- */
const PROFILE = [[0, 0], [.028, 0], [.037, .02], [.055, .075], [.061, .115], [.054, .165], [.033, .22], [.023, .255], [.025, .285], [.032, .315], [.03, .355], [.018, .376], [0, .381]];
let pinGeo, pinMat, stripeGeo, stripeMat;
function pinMesh() {
  pinGeo ||= new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  pinMat ||= new THREE.MeshStandardMaterial({ color: '#f7f3e8', roughness: .22 });
  stripeGeo ||= new THREE.TorusGeometry(.025, .0045, 6, 18).rotateX(Math.PI / 2);
  stripeMat ||= new THREE.MeshStandardMaterial({ color: '#d0202c', roughness: .3 });
  const g = new THREE.Group(); g.add(new THREE.Mesh(pinGeo, pinMat));
  for (const y of [.245, .266]) { const s = new THREE.Mesh(stripeGeo, stripeMat); s.position.y = y; g.add(s); }
  return g;
}
function ballMesh(color) {
  const map = canvasTex(256, 128, (c) => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(255,255,255,${rr(.06, .22)})`; c.lineWidth = rr(3, 14); c.beginPath(); const y = rr(0, 128); c.moveTo(0, y); c.bezierCurveTo(80, y + rr(-60, 60), 170, y + rr(-60, 60), 256, y); c.stroke(); }
    c.fillStyle = '#08060a'; for (const [px, py] of [[60, 48], [84, 46], [72, 74]]) { c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill(); }
  }, false);
  return new THREE.Mesh(new THREE.SphereGeometry(L.BALL, 24, 16), new THREE.MeshStandardMaterial({ map, roughness: .12, metalness: .25 }));
}

/* one lane's moving parts: ten pins and a ball */
function laneParts(scene, lx, color) {
  const pins = Array.from({ length: 10 }, () => { const m = pinMesh(); scene.add(m); return m; });
  const ball = ballMesh(color); scene.add(ball); ball.visible = false;
  const axis = new THREE.Vector3();
  const pin = (m, p) => {
    m.visible = !!p; if (!p) return;
    const [x, y, tilt = 0, dir = 0] = p;
    m.position.set(lx + x, TOP + Math.sin(tilt) * .05, zOf(y));
    m.quaternion.setFromAxisAngle(axis.set(-Math.sin(dir), 0, -Math.cos(dir)).normalize(), tilt);
  };
  const setBall = (b) => {
    if (!b) { ball.visible = false; return; }
    const nx = lx + b[0], nz = zOf(b[1]), gutter = Math.abs(b[0]) > L.W / 2 + .05;
    if (ball.visible) { ball.rotation.x += (nz - ball.position.z) / L.BALL; ball.rotation.z -= (nx - ball.position.x) / L.BALL; }
    ball.visible = true; ball.position.set(nx, (gutter ? .075 : TOP) + L.BALL, nz);
  };
  return { x: lx, ball, setBall, show: (list) => list.forEach((p, i) => pin(pins[i], p.up ? [p.x, p.y] : null)), frame: (f) => { setBall(f.b); f.p.forEach((p, i) => pin(pins[i], p)); } };
}

/* ---------- playing ---------- */
export function createBowling(api) {
  const { scene, ui, audio, toast, camera, net } = api;
  let S = null, side = null, sideT = 4;
  const lanes = [laneParts(scene, LANE_X[0], '#27c46b'), laneParts(scene, LANE_X[1], '#e23b4e'), laneParts(scene, LANE_X[2], '#2f7bff')];
  lanes.forEach((l) => l.show(rack()));
  const pete = figure('player', () => .42); pete.g.position.set(ALLEY.x - 4.6, 0, ALLEY.z1 - .95); pete.g.rotation.y = Math.PI; scene.add(pete.g);
  G.interact.push({ pos: new THREE.Vector3(ALLEY.x - 4.6, 1.2, ALLEY.z1 - 1.6), r: 2.4, label: () => `Bowl against ${HOUSE}`, act: () => petes() });

  const busy = () => api.busy() || (S ? 'You are already bowling.' : null);
  const stakes = () => [0, 20, 100].filter((s) => s <= G.s.cash);
  function petes() {
    const why = busy(); if (why) return toast(why);
    ui.choice(HOUSE, '"I rent the shoes and I take the money. Want some of mine?"', [...stakes().map((s) => [s ? `Play for $${s}` : 'Play for fun', () => start({ pete: true, stake: s, N: 10 })]), ['Not now']]);
  }
  function menu() {
    const why = busy(); if (why) return toast(why);
    ui.choice('Pin Palace · lane 12', 'Real lane oil, real pins. A hook into the pocket beats a straight ball at the front pin.', [
      ...(net.peers().length ? [['Open the lane to anyone', () => openMenu()]] : []),
      ['Full game, 10 frames', () => start({ N: 10 })], ['Quick game, 3 frames', () => start({ N: 3 })], [`Play ${HOUSE}`, () => petes()], ['Not now']]);
  }

  function openMenu() {
    ui.choice('Open the lane', 'Everyone gets a pop-up. First one to join bowls against you.', [[3, 0], [3, 20], [10, 0], [10, 100]].filter(([, s]) => s <= G.s.cash).map(([n, s]) => [`${n} frames, ${s ? `$${s}` : 'for fun'}`, () => api.open({ s, n })]));
  }

  /* ----- against another player: whoever throws says where the pins ended up ----- */
  let wanted = null;
  const send = (d, to = S?.net?.id) => to && net.sendTo(to, { bw: 1, ...d });
  function challenge(id, name, { s, n }) { if (busy() || s > G.s.cash) return; start({ stake: s, N: n, net: { id, name }, me: 0 }); send({ k: 'go', s, n }, id); }
  function expect(id, { s, n }) { wanted = { from: id, s, n, at: Date.now() }; }
  const num = (v, m) => Number.isFinite(v) && Math.abs(v) <= m;
  function theirForfeit(why, result) {
    if (result === 'win') { G.s.cash += S.stake * 2; audio.play('cash'); } else G.s.cash += S.stake;
    api.save(); S.msg = why; S.done = 6; S.anim = null; S.charge = null; toast(why); hud();
  }
  function onNet(from, d) {
    const name = net.peers().find((p) => p.id === from)?.name || 'Someone';
    if (d.k === 'go') {
      if (wanted?.from !== from || wanted.s !== d.s || wanted.n !== d.n || Date.now() - wanted.at > 15000 || busy() || d.s > G.s.cash) return send({ k: 'off' }, from);
      wanted = null; return start({ stake: d.s, N: d.n, net: { id: from, name }, me: 1 });
    }
    if (!S?.net || S.net.id !== from || S.done) return;
    S.quiet = 0;
    if (d.k === 'quit') theirForfeit(`${S.foe} walked off. You take the pot.`, 'win');
    else if (d.k === 'off') theirForfeit('Called off. Your money is back.', 'refund');
    else if (d.k === 'shot' && Array.isArray(d.v) && d.v.length === 4 && d.v.every((v) => num(v, 20)) && Array.isArray(d.r) && d.r.length === 10 && d.r.every((p) => Array.isArray(p) && num(p[0], 3) && num(p[1], 30))) S.inbox.push(d);
  }
  function left(id) { if (S?.net?.id === id && !S.done && net.status === 'on') theirForfeit(`${S.foe} left the world. You take the pot.`, 'win'); }

  /* ----- the screen ----- */
  const root = document.createElement('div'); root.id = 'bowl';
  root.innerHTML = `<div class="bw-top"><table></table><em></em></div>
    <div class="bw-bot"><label>Stand<input data-k="x" type="range" min="-45" max="45" step="1"></label><label>Aim<input data-k="angle" type="range" min="-40" max="40" step="1"></label>
    <label>Hook<input data-k="hook" type="range" min="-100" max="100" step="5"></label><button class="go">HOLD TO BOWL<u></u></button><button class="leave">Leave</button></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s), go = $('.go'), meter = $('.go u'), inputs = [...root.querySelectorAll('input')];
  const SCALE = { x: 100, angle: 1000, hook: 100 };
  const sync = () => inputs.forEach((i) => { i.value = Math.round(S.aim[i.dataset.k] * SCALE[i.dataset.k]); });
  for (const i of inputs) { i.addEventListener('input', () => { if (S) S.aim[i.dataset.k] = i.value / SCALE[i.dataset.k]; }); i.addEventListener('change', () => i.blur()); }
  const mine = () => S && !S.anim && !S.done && S.who === 0;
  const charge = () => { if (mine() && S.charge === null) S.charge = 0; };
  const release = () => { if (!S || S.charge === null) return; const p = S.power; S.charge = null; if (mine()) bowl(p); };
  go.addEventListener('pointerdown', (e) => { e.preventDefault(); go.setPointerCapture(e.pointerId); charge(); });
  go.addEventListener('pointerup', release);
  go.addEventListener('pointercancel', () => { if (S) S.charge = null; });
  $('.leave').onclick = () => quit();
  addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
  function key(e) {
    if (e.code === 'Escape') return quit();
    if (!mine()) return;
    const nudge = (k, v, lo, hi) => { S.aim[k] = clamp(S.aim[k] + v, lo, hi); sync(); };
    if (e.code === 'KeyA') nudge('x', -.03, -.45, .45);
    if (e.code === 'KeyD') nudge('x', .03, -.45, .45);
    if (e.code === 'ArrowLeft') nudge('angle', -.002, -.04, .04);
    if (e.code === 'ArrowRight') nudge('angle', .002, -.04, .04);
    if (e.code === 'ArrowUp' || e.code === 'KeyW') nudge('hook', .1, -1, 1);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') nudge('hook', -.1, -1, 1);
    if (e.code === 'Space') charge();
  }

  /* where you are looking and where the ball will start */
  const guide = new THREE.Mesh(new THREE.BoxGeometry(.018, .002, 1).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: '#35e0ff', transparent: true, opacity: .75, toneMapped: false }));
  guide.visible = false; guide.scale.z = 6; scene.add(guide);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeTo = new THREE.Vector3(), lookTo = new THREE.Vector3();

  /* ----- a game ----- */
  function start({ pete = false, stake = 0, N, net: foe = null, me = 0 }) {
    ui.close();
    G.s.cash -= stake; api.save();
    S = { vs: pete || !!foe, net: foe, foe: foe ? foe.name : HOUSE, inbox: [], quiet: 0, stake, N, who: foe ? me : 0, rolls: [[], []], pins: [rack(), rack()], aim: { x: .18, angle: .008, hook: .5 }, charge: null, power: 0, anim: null, msg: foe && me ? `${foe.name} bowls first.` : 'Frame 1. Set your line, then hold BOWL.', think: 0, done: 0 };
    lanes[1].show(S.pins[S.who]); lanes[1].setBall(null);
    document.body.classList.add('bowling'); root.style.display = 'block';
    G.api.unlock(); sync(); hud();
    eye.copy(camera.position); look.set(ALLEY.x, .2, zOf(L.HEAD));
    toast(document.body.classList.contains('touch') ? 'Set the sliders, then hold BOWL and let go for power.' : 'A / D stand · ← → aim · ↑ ↓ hook · hold Space (or the button) for power.');
  }
  function bowl(power) {
    const wild = Math.max(0, power - .9) * .12 + .0022;   // throw it as hard as you can and you lose the line
    const r4 = (v) => Math.round(v * 1e4) / 1e4;
    throwBall({ x: r4(S.aim.x), angle: r4(S.aim.angle + rr(-1, 1) * wild), hook: r4(S.aim.hook), speed: r4(5 + power * 4) });
    if (S.net) send({ k: 'shot', v: [S.anim.shot.x, S.anim.shot.angle, S.anim.shot.hook, S.anim.shot.speed], r: S.anim.res.after.map((p) => [Math.round(p.x * 1e3) / 1e3, Math.round(p.y * 1e3) / 1e3, p.up ? 1 : 0]) });
  }
  function throwBall(shot, told) {
    const before = S.pins[S.who], res = simulate(before, shot);
    if (told) {   // their throw: the animation is ours, the result is theirs
      res.after = before.map((p, i) => ({ n: p.n, x: told[i][0], y: told[i][1], up: !!told[i][2] && p.up }));
      res.knocked = before.filter((p, i) => p.up && !res.after[i].up).map((p) => p.n);
    }
    S.anim = { res, t: 0, snd: 0, shot }; S.msg = `${(shot.speed * 2.237).toFixed(1)} mph`;
    audio.init(); audio.play('roll'); hud();
  }
  function finish() {
    const { res } = S.anim, who = S.who, rolls = S.rolls[who], before = turn(rolls, S.N), n = res.knocked.length, up = S.pins[who].filter((p) => p.up).length;
    S.anim = null; rolls.push(n); S.pins[who] = res.after;
    const after = turn(rolls, S.N), left = res.after.filter((p) => p.up).map((p) => p.n);
    const split = before.fresh && left.length > 1 && !left.includes(1) && left.some((a) => left.every((b) => a === b || Math.abs(res.after[a - 1].x - res.after[b - 1].x) > .33));
    const name = who ? S.foe : 'You';
    S.msg = res.gutter && !n ? 'Gutter ball.' : n === 10 && before.fresh ? 'STRIKE!' : n === up && !before.fresh ? 'SPARE!' : split ? `Split: ${left.join('-')}` : `${name} got ${n}.`;
    if (n === up && n) audio.play('cash');
    if (after.done || after.frame !== before.frame) {
      S.pins[who] = rack();
      if (S.vs && !turn(S.rolls[1 - who], S.N).done) { S.who = 1 - who; S.think = 1.4; }
    } else if (after.fresh) S.pins[who] = rack();
    if (turn(S.rolls[0], S.N).done && (!S.vs || turn(S.rolls[1], S.N).done)) return settle();
    lanes[1].show(S.pins[S.who]); lanes[1].setBall(null);
    hud();
  }
  function settle() {
    const you = score(S.rolls[0], S.N).total, him = score(S.rolls[1], S.N).total;
    if (!S.vs) S.msg = `Game over: ${you}${you === 30 * S.N ? '. A PERFECT GAME!' : ''}`;
    else if (you > him) { G.s.cash += S.stake * 2; audio.play('cash'); S.msg = `You win ${you} to ${him}${S.stake ? `  +$${S.stake}` : ''}`; }
    else if (you === him) { G.s.cash += S.stake; S.msg = `Tie at ${you}. Money back.`; }
    else { audio.play('no'); S.msg = `${S.foe} wins ${him} to ${you}${S.stake ? `  -$${S.stake}` : ''}`; }
    api.save();
    toast(S.msg); S.done = 8; hud();
  }
  function hud() {
    const row = (who) => {
      const sc = score(S.rolls[who], S.N), t = turn(S.rolls[who], S.N);
      return `<tr class="${S.who === who && !S.done ? 'on' : ''}"><th>${who ? (S.net ? S.foe.slice(0, 16).replace(/[<>&]/g, '') : 'Pete') : 'You'}</th>${sc.frames.map((f, i) => `<td class="${!t.done && t.frame === i && S.who === who ? 'now' : ''}"><i>${f.marks.join(' ')}</i><b>${f.total ?? ''}</b></td>`).join('')}<th>${sc.total}</th></tr>`;
    };
    $('table').innerHTML = row(0) + (S.vs ? row(1) : '');
    $('.bw-top em').textContent = S.msg;
    $('.leave').textContent = S.done ? 'Done' : 'Leave';
    go.disabled = !mine(); inputs.forEach((i) => { i.disabled = !mine(); });
  }
  function close() {
    if (!S) return;
    if (S.net && !S.done) send({ k: 'quit' });
    S = null; guide.visible = false; lanes[1].show(rack()); lanes[1].setBall(null);
    document.body.classList.remove('bowling'); root.style.display = 'none';
    if (!ui.open) G.api.resume();
  }
  function quit() {
    if (!S) return;
    if (S.done) return close();
    S.charge = null;
    ui.choice('Leave the lane?', S.stake ? `Walking off forfeits your $${S.stake}.` : 'You give up the game.', [['Leave', () => close()], ['Keep bowling']]);
  }
  const cancel = () => close();   // arrested or knocked out: the stake stays on the counter

  const sounds = (res, a, loud) => { const f = Math.floor(a.t * 60); let hit = false; while (a.snd < res.sounds.length && res.sounds[a.snd].f <= f) { const s = res.sounds[a.snd++]; if (s.v > 1 && !a.crashed) { a.crashed = true; hit = 'pins'; } else if (s.v) hit ||= 'clack'; else if (s.gutter) hit = 'rail'; } if (hit && loud) audio.play(hit); };

  function update(dt) {
    /* somebody is always bowling on the next lane */
    const near = Math.abs(api.player.pos.x - ALLEY.x) < 16 && Math.abs(api.player.pos.z - (ALLEY.z0 + ALLEY.z1) / 2) < 24;
    if (side) {
      side.t += dt; const i = Math.floor(side.t * 60);
      lanes[0].frame(side.res.frames[Math.min(side.res.frames.length - 1, i)]);
      if (i > side.res.frames.length + 90) { side = null; lanes[0].show(rack()); lanes[0].setBall(null); sideT = rr(3, 8); }
    } else if (near && (sideT -= dt) <= 0) { const r = rack(); side = { res: simulate(r, choose(r)), t: 0 }; }
    if (!S) return;
    if (S.anim) {
      const a = S.anim; a.t += dt;
      const i = Math.floor(a.t * 60);
      lanes[1].frame(a.res.frames[Math.min(a.res.frames.length - 1, i)]);
      sounds(a.res, a, true);
      if (i >= a.res.frames.length + 30) finish();
    } else if (S.done) { if ((S.done -= dt) <= 0) return close(); }
    else if (S.who === 1 && S.net) {
      const d = S.inbox.shift();
      if (d) throwBall({ x: d.v[0], angle: d.v[1], hook: d.v[2], speed: d.v[3] }, d.r);
      else if ((S.quiet += dt) > 120) { send({ k: 'off' }); theirForfeit('No throw from them. Your money is back.', 'refund'); }
    }
    else if (S.who === 1) {
      if ((S.think -= dt) <= 0) throwBall(choose(S.pins[1]));
    }
    if (!S) return;
    if (S.charge !== null) { S.charge += dt; const k = (S.charge / 1.1) % 2; S.power = k > 1 ? 2 - k : k; meter.style.width = `${S.power * 100}%`; } else meter.style.width = '0%';
    camPose(dt);
  }
  /* behind the bowler while aiming, chasing the ball once it is away */
  function camPose(dt) {
    const lx = LANE_X[1], aim = S.who === 0 ? S.aim : S.anim?.shot || S.aim;
    const b = S.anim && lanes[1].ball.visible ? lanes[1].ball.position : null;
    if (S.anim) {
      const bz = b ? b.z : zOf(L.HEAD + .5);
      eyeTo.set(lx, 1.2, clamp(bz + 2.6, zOf(L.HEAD - 3.1), ALLEY.foul + 2.1));
      lookTo.set(lx, .12, Math.max(zOf(L.HEAD + .5), bz - 4));
    } else {
      eyeTo.set(lx + aim.x * .7, 1.6, ALLEY.foul + 3.4);
      lookTo.set(lx + aim.x * .25 + aim.angle * 8, .05, ALLEY.foul - 9);
    }
    const k = Math.min(1, dt * (S.anim ? 9 : 5));
    eye.lerp(eyeTo, k); look.lerp(lookTo, k);
    camera.position.copy(eye); camera.lookAt(look);
    const portrait = camera.aspect < 1;
    camera.fov = portrait ? 66 : 48; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    guide.visible = !S.anim && !S.done && S.who === 0;
    if (guide.visible) { guide.position.set(lx + S.aim.x, TOP + .006, ALLEY.foul - .2); guide.rotation.y = -S.aim.angle; lanes[1].setBall([S.aim.x, .06]); }
  }

  return { get active() { return !!S; }, get state() { return S; }, menu, petes, update, key, cancel, quit, lanes, start, bowl, onNet, left, challenge, expect, why: busy };
}
