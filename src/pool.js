/* Corner Pocket: one pool table, 8-ball, against the house player or one other person online. */
import * as THREE from 'three';
import { G, mat, canvasTex, textPlane, Frame, clamp } from './util.js';
import { figure } from './npc.js';
import { T, POCKETS, newGame, simulate, judge, skip, choose, canPlace, legal, left as ballsLeft, groupOf } from './pool-rules.js';

export const HALL = { x: 43, z: -31 };
const SC = 2.8 / T.W, TOP = .86, RAIL = 40, CW = T.W + RAIL * 2, CH = T.H + RAIL * 2;
const COLORS = ['#f4f1e6', '#f5c400', '#1456c8', '#d3251f', '#6a2c91', '#f47b16', '#12803a', '#7d1a1a', '#141414'];
const colorOf = (n) => (n === 0 ? COLORS[0] : n === 8 ? COLORS[8] : COLORS[n > 8 ? n - 8 : n]);
const seeded = (n) => () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647);
const HOUSE = 'Slim Rosco';

function ballMesh(n) {
  const map = canvasTex(128, 64, (x) => {
    x.fillStyle = n > 8 ? '#f4f1e6' : colorOf(n); x.fillRect(0, 0, 128, 64);
    if (n > 8) { x.fillStyle = colorOf(n); x.fillRect(0, 16, 128, 32); }
    if (n) for (const px of [32, 96]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(px, 32, 9, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = 'bold 12px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, px, 33); }
  }, false);
  const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshStandardMaterial({ map, roughness: .2 })); m.castShadow = true; return m;
}

function tag(name) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 48; const x = c.getContext('2d');
  x.font = 'bold 27px system-ui'; const w = x.measureText(name).width + 24;
  x.fillStyle = 'rgba(12,14,20,.72)'; x.beginPath(); x.roundRect((320 - w) / 2, 4, w, 40, 12); x.fill(); x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 160, 26);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false, depthWrite: false })); s.scale.set(1.9, .28, 1); s.position.y = 2.2; return s;
}

/* ---------- the pavilion and table (merged with the rest of the world) ---------- */
export function buildPoolHall(scene) {
  const W = new Frame(0, 0, 0), { x, z } = HALL;
  const wood = mat('#6b3f22', { rough: .55 }), felt = mat('#0f6b45', { rough: .95 }), dark = mat('#1d1a18', { rough: .6 }), brass = mat('#c9a04a', { metal: .8, rough: .3 });
  W.box(x, .03, z, 8, .05, 6, mat('#8a6a48', { rough: .8 }));
  for (const [dx, dz] of [[-3.8, -2.8], [3.8, -2.8], [-3.8, 2.8], [3.8, 2.8]]) { W.cyl(x + dx, 1.6, z + dz, .09, 3.2, dark); W.solid(x + dx, 1.6, z + dz, .25, 3.2, .25); }
  W.box(x, 3.3, z, 8.4, .18, 6.4, mat('#27313a', { rough: .7 })); W.box(x, 3.18, z, 8.5, .08, 6.5, brass);
  /* table */
  const w = 2.8, d = 1.4;
  W.box(x, TOP - .14, z, w + .3, .22, d + .3, wood);
  W.box(x, TOP - .02, z, w, .03, d, felt);
  for (const s of [-1, 1]) { W.box(x, TOP + .02, z + s * (d / 2 + .09), w + .3, .08, .14, wood); W.box(x + s * (w / 2 + .09), TOP + .02, z, .14, .08, d + .04, wood); }
  for (const p of POCKETS) W.cyl(x + (p.x - T.W / 2) * SC, TOP + .012, z + (p.y - T.H / 2) * SC, .085, .02, mat('#050505'));
  for (const [dx, dz] of [[-1.3, -.6], [1.3, -.6], [-1.3, .6], [1.3, .6]]) W.box(x + dx, .37, z + dz, .16, .74, .16, wood);
  W.solid(x, .5, z, w + .35, 1, d + .35);
  /* lamp over the table */
  W.box(x, 2.3, z, 1.9, .14, .34, mat('#0f4d33')); W.box(x, 2.22, z, 1.8, .03, .26, mat('#fff1c9', { emissive: '#ffdc9a', ei: 1.3 }));
  for (const s of [-.7, .7]) W.box(x + s, 2.8, z, .02, .95, .02, dark);
  G.lights.push({ pos: new THREE.Vector3(x, 2.1, z), color: '#ffe2ac', intensity: 16, range: 11 });
  /* cue rack and two stools */
  W.box(x - 3.6, 1.2, z, .08, 1.4, 1.2, wood);
  for (let i = 0; i < 4; i++) W.cyl(x - 3.5, 1.2, z - .45 + i * .3, .018, 1.55, mat('#e2c48f'), .012);
  for (const s of [-1, 1]) { W.cyl(x + 3.1, .38, z + s * 1.2, .06, .76, dark); W.cyl(x + 3.1, .8, z + s * 1.2, .24, .08, mat('#9d2c2c')); }
  const sign = textPlane('CORNER POCKET · 8-BALL', { w: 5.6, h: .5, color: '#ffd23f' });
  sign.position.set(x, 2.93, z + 3.26); scene.add(sign);
  W.use(x, 1, z, 'Pool table — play 8-ball', () => G.api.pool.menu(), 3);
  G.places.push({ name: 'Corner Pocket', x0: x - 4.5, x1: x + 4.5, z0: z - 3.5, z1: z + 3.5 });
}

/* ---------- playing ---------- */
export function createPool(api) {
  const { scene, ui, audio, toast } = api;
  let S = null, pending = null, waiting = null, idleT = 0;

  const rosco = figure('player', seeded(5151)); rosco.g.position.set(HALL.x + 2.3, 0, HALL.z - 1.2); rosco.g.rotation.y = -1.2; rosco.g.add(tag(HOUSE)); scene.add(rosco.g);
  G.interact.push({ pos: new THREE.Vector3(HALL.x + 2.3, 1.1, HALL.z - 1.2), r: 1.9, label: () => `Play ${HOUSE}`, act: () => houseMenu() });

  const meshes = Array.from({ length: 16 }, (_, n) => { const m = ballMesh(n); scene.add(m); return m; });
  const spin3d = (b) => { const m = meshes[b.n]; const x = HALL.x + (b.x - T.W / 2) * SC, z = HALL.z + (b.y - T.H / 2) * SC; m.rotation.z -= (x - m.position.x) / .035; m.rotation.x += (z - m.position.z) / .035; m.position.set(x, TOP + .03, z); };
  const show3d = (balls) => balls.forEach((b) => { meshes[b.n].visible = b.in; if (b.in) spin3d(b); });
  show3d(newGame(seeded(99)).balls);

  /* ----- menus ----- */
  const busy = () => api.busy() || (S ? 'You are already playing.' : null);
  const stakesFor = (list) => [...new Set(list)].filter((s) => s <= G.s.cash);
  function houseMenu() {
    const why = busy(); if (why) return toast(why);
    ui.choice(HOUSE, '"I have been chalking this same cue since lunch. Rack is on me."', [
      ...stakesFor([0, 20, 100]).map((s) => [s ? `Play for $${s}` : 'Play for fun', () => start({ mode: 'npc', stake: s, seed: 1 + Math.floor(Math.random() * 1e6) })]), ['Not now']]);
  }
  function menu() {
    const why = busy(); if (why) return toast(why);
    const others = api.net.peers();
    ui.choice('Corner Pocket', others.length ? '8-ball. Winner takes both stakes.' : `8-ball. Nobody else is online right now, but ${HOUSE} is.`, [
      ...(others.length ? [['Open the table to anyone', () => openMenu()]] : []),
      ...others.slice(0, 8).map((p) => [`Challenge ${p.name}`, () => stakeMenu(p.id, p.name)]),
      [`Play ${HOUSE}`, () => houseMenu()], ['Not now']]);
  }
  function openMenu() {
    ui.choice('Open the table', 'Everyone gets a pop-up. First one to join plays you.', stakesFor([0, 20, 100, 500]).map((s) => [s ? `$${s}` : 'Just for fun', () => api.open({ s })]));
  }
  /* what a pop-up does: the host challenges whoever joined, and the joiner says yes without being asked twice */
  let wanted = null;
  function challenge(id, name, { s }) { if (busy() || s > G.s.cash) return; pending = { to: id, s, t: 25 }; send({ k: 'ask', s }, id); }
  function expect(id, { s }) { wanted = { from: id, s, at: Date.now() }; }
  function stakeMenu(id, name) {
    const why = busy(); if (why) return toast(why);
    ui.choice(`Challenge ${name}`, 'Put up how much? They have to match it.', stakesFor([0, 20, 100, 500, G.s.cash]).map((s) => [s ? `$${s}` : 'Just for fun', () => {
      pending = { to: id, s, t: 25 }; send({ k: 'ask', s }, id); toast(`Challenge sent to ${name}…`);
    }]));
  }
  const send = (d, to = S?.peer) => to && api.net.sendTo(to, { pool: 1, ...d });

  /* ----- the screen ----- */
  const root = document.createElement('div'); root.id = 'pool';
  root.innerHTML = `<div class="pl-top"><div class="who a"><b></b><span></span></div><div class="mid"><em></em><i></i></div><div class="who z"><b></b><span></span></div></div>
    <div class="pl-mid"><canvas width="${CW}" height="${CH}"></canvas><div class="pow" title="Pull down and let go to shoot"><u></u><s>PULL</s></div></div>
    <div class="pl-bot"><div class="spin" title="Where the tip hits the cue ball"><i></i></div><p></p><button class="leave">Leave</button></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s), cv = $('canvas'), ctx = cv.getContext('2d'), pow = $('.pow'), dot = $('.spin i');
  $('.leave').onclick = () => quit();

  const myTurn = () => S && !S.anim && !S.done && S.st.over === null && S.st.turn === S.me;
  const toTable = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * CW / r.width - RAIL, y: (e.clientY - r.top) * CH / r.height - RAIL }; };
  function aimAt(p) { const c = S.st.balls[0]; if (Math.hypot(p.x - c.x, p.y - c.y) > 8) S.aim = Math.atan2(p.y - c.y, p.x - c.x); }
  function moveCue(p) { const x = clamp(p.x, T.R, T.W - T.R), y = clamp(p.y, T.R, T.H - T.R); if (canPlace(S.st.balls, x, y)) { const c = S.st.balls[0]; c.x = Math.round(x * 10) / 10; c.y = Math.round(y * 10) / 10; } }
  cv.addEventListener('pointerdown', (e) => {
    if (!myTurn()) return;
    cv.setPointerCapture(e.pointerId);
    const p = toTable(e), c = S.st.balls[0];
    S.drag = S.st.hand && Math.hypot(p.x - c.x, p.y - c.y) < 40 ? 'cue' : 'aim';
    if (S.drag === 'aim') aimAt(p);
  });
  cv.addEventListener('pointermove', (e) => { if (!myTurn() || !S.drag) return; const p = toTable(e); if (S.drag === 'cue') moveCue(p); else aimAt(p); });
  cv.addEventListener('pointerup', () => { if (S) S.drag = null; });
  cv.addEventListener('wheel', (e) => { if (myTurn()) { e.preventDefault(); S.aim += Math.sign(e.deltaY) * .004; } }, { passive: false });
  let pull = null;
  pow.addEventListener('pointerdown', (e) => { if (!myTurn()) return; pull = e.clientY; pow.setPointerCapture(e.pointerId); });
  pow.addEventListener('pointermove', (e) => { if (pull !== null && S) S.power = clamp((e.clientY - pull) / (pow.clientHeight * .75), 0, 1); });
  const release = () => { if (!S) return; if (myTurn() && S.power > .04) strike(); S.power = 0; };
  pow.addEventListener('pointerup', () => { if (pull === null) return; pull = null; release(); });
  pow.addEventListener('pointercancel', () => { pull = null; if (S) S.power = 0; });
  $('.spin').addEventListener('pointerdown', (e) => {
    if (!S) return;
    const r = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
    const l = Math.hypot(x, y); if (l < .22) x = y = 0; else if (l > .8) { x *= .8 / l; y *= .8 / l; }
    S.spin = { side: Math.round(x / .8 * 100) / 100, top: Math.round(-y / .8 * 100) / 100 };
    dot.style.left = `${50 + x * 45}%`; dot.style.top = `${50 + y * 45}%`;
  });
  addEventListener('keyup', (e) => { if (S && e.code === 'Space' && S.charging) { S.charging = false; release(); } });
  function key(e) {
    if (e.code === 'Escape') return quit();
    if (!myTurn()) return;
    const fine = e.shiftKey ? .002 : .012;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') S.aim -= fine;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') S.aim += fine;
    if (e.code === 'Space' && !e.repeat) { S.charging = true; S.power = 0; }
  }

  /* ----- a game ----- */
  function start({ mode, stake, seed, peer, name, me = 0 }) {
    pending = waiting = null;
    ui.close();
    const rng = seeded(seed);
    S = { mode, stake, peer, me, name: mode === 'npc' ? HOUSE : name, st: newGame(rng, seed % 2), rng, aim: 0, power: 0, spin: { top: 0, side: 0 }, anim: null, inbox: [], think: 1.4, clock: 45, quiet: 0, done: 0, ghost: null, sent: 0 };
    G.s.cash -= stake; api.save();
    dot.style.left = dot.style.top = '50%';
    S.aim = 0;
    document.body.classList.add('pool');
    root.style.display = 'flex';
    G.api.unlock();
    show3d(S.st.balls);
    hud();
    toast('Drag on the table to aim. Pull the bar down and let go to shoot. Or A/D to aim and hold Space.');
  }
  function strike() {
    const speed = 220 + 2500 * Math.pow(S.power, 1.35);
    const shot = { vx: Math.round(Math.cos(S.aim) * speed * 100) / 100, vy: Math.round(Math.sin(S.aim) * speed * 100) / 100, ...S.spin };
    const c = S.st.balls[0];
    send({ k: 'shot', v: [shot.vx, shot.vy], e: [shot.top, shot.side], c: [c.x, c.y] });
    run(shot);
  }
  function run(shot) {
    const res = simulate(S.st.balls, shot);
    S.anim = { res, t: 0, snd: 0 }; S.power = 0; S.drag = null; S.charging = false; S.ghost = null;
    audio.play('clack');
  }
  function finish() {
    const res = S.anim.res; S.anim = null;
    judge(S.st, res); S.clock = 45; S.think = 1.3; S.quiet = 0;
    S.spin = { top: 0, side: 0 }; dot.style.left = dot.style.top = '50%';
    show3d(S.st.balls);
    if (S.st.over !== null) return settle(S.st.over === S.me ? 'win' : 'lose');
    if (S.st.turn === S.me) { const l = legal(S.st), c = S.st.balls[0], near = S.st.balls.filter((b) => l.includes(b.n)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (near) S.aim = Math.atan2(near.y - c.y, near.x - c.x); }
    hud();
  }
  function settle(result) {
    if (!S || S.done) return;
    if (result === 'win') { G.s.cash += S.stake * 2; audio.play('cash'); } else if (result === 'refund') G.s.cash += S.stake; else audio.play('no');
    api.save();
    S.done = 4; S.anim = null;
    S.st.msg = result === 'win' ? `YOU WIN${S.stake ? ` +$${S.stake}` : ''}` : result === 'lose' ? `${S.name} wins${S.stake ? ` -$${S.stake}` : ''}` : 'Called off. Money back.';
    toast(S.st.msg);
    hud();
  }
  function close() {
    if (!S) return;
    S = null; pull = null;
    document.body.classList.remove('pool'); root.style.display = 'none';
    if (!ui.open) G.api.resume();
  }
  function quit() {
    if (!S) return;
    if (S.done) return close();
    ui.choice('Leave the table?', S.stake ? `Walking off forfeits your $${S.stake}.` : 'You give up the game.', [['Forfeit', () => cancel()], ['Keep playing']]);
  }
  /* quit, arrested or knocked out: that is a forfeit */
  function cancel(reset) {
    if (!S) return;
    if (!reset && !S.done) { send({ k: 'quit' }); settle('lose'); }
    close();
  }

  /* ----- other players ----- */
  function onNet(from, d) {
    const name = api.net.peers().find((p) => p.id === from)?.name || 'Someone';
    if (d.k === 'ask') {
      const s = Number.isInteger(d.s) && d.s >= 0 ? d.s : null; if (s === null) return;
      const why = busy() || pending || waiting ? 'is busy right now' : s > G.s.cash ? 'cannot cover that bet' : null;
      if (why) return send({ k: 'no', why }, from);
      audio.play('pickup');
      waiting = { from, s, t: 25 };
      if (wanted?.from === from && wanted.s === s && Date.now() - wanted.at < 15000) { wanted = null; return send({ k: 'yes' }, from); }
      ui.choice(`${name} wants a game of pool`, s ? `8-ball for $${s} each. Winner takes $${s * 2}.` : '8-ball, just for fun.', [
        ['Accept', () => { if (busy() || s > G.s.cash) { waiting = null; return send({ k: 'no', why: 'cannot play right now' }, from); } send({ k: 'yes' }, from); }],
        ['Decline', () => { waiting = null; send({ k: 'no', why: 'said no' }, from); }],
      ]);
    } else if (d.k === 'no') { if (pending?.to === from) { pending = null; toast(`${name} ${String(d.why).slice(0, 40)}.`); } }
    else if (d.k === 'yes') {
      if (pending?.to !== from || busy() || pending.s > G.s.cash) return send({ k: 'no', why: 'is not ready any more' }, from);
      const stake = pending.s, seed = 1 + Math.floor(Math.random() * 1e6);
      send({ k: 'go', s: stake, seed }, from);
      start({ mode: 'net', stake, seed, peer: from, name, me: 0 });
    } else if (d.k === 'go') {
      if (waiting?.from !== from || waiting.s !== d.s || busy() || d.s > G.s.cash || !Number.isInteger(d.seed)) return send({ k: 'off' }, from);
      start({ mode: 'net', stake: d.s, seed: d.seed, peer: from, name, me: 1 });
    } else if (S && S.peer === from && !S.done) {
      S.quiet = 0;
      if (d.k === 'quit') { toast(`${S.name} walked off.`); settle('win'); }
      else if (d.k === 'off') settle('refund');
      else if (d.k === 'shot' || d.k === 'skip') S.inbox.push(d);
      else if (d.k === 'aim' && S.st.turn !== S.me && Array.isArray(d.a) && d.a.every(Number.isFinite)) S.ghost = d.a;
    }
  }
  function left(id) {
    if (pending?.to === id) pending = null;
    if (waiting?.from === id) waiting = null;
    if (S?.peer === id && !S.done && api.net.status === 'on') { toast(`${S.name} left the world.`); settle('win'); }
  }
  function theirMove(d) {
    if (S.st.turn === S.me) return;
    if (d.k === 'skip') { skip(S.st); S.clock = 45; S.ghost = null; return hud(); }
    const ok = (v, m) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && Math.abs(n) <= m);
    if (!ok(d.v, 2800) || !ok(d.e, 1) || !ok(d.c, T.W)) return;
    const c = S.st.balls[0];
    if (S.st.hand && canPlace(S.st.balls, d.c[0], d.c[1])) { c.x = d.c[0]; c.y = d.c[1]; }
    run({ vx: d.v[0], vy: d.v[1], top: d.e[0], side: d.e[1] });
  }

  /* ----- drawing ----- */
  function hud() {
    const st = S.st, names = [S.me === 0 ? 'You' : S.name, S.me === 1 ? 'You' : S.name];
    ['.a', '.z'].forEach((sel, i) => {
      const el = $(`.who${sel}`), g = st.group[i];
      el.classList.toggle('on', st.turn === i && st.over === null);
      el.querySelector('b').textContent = names[i];
      el.querySelector('span').innerHTML = !g ? 'open table' : (ballsLeft(st.balls, g) ? st.balls.filter((b) => b.in && groupOf(b.n) === g).map((b) => b.n) : [8]).map((n) => `<span class="pb${n > 8 ? ' st' : ''}" style="--c:${colorOf(n)}">${n}</span>`).join('');
    });
    $('.mid em').textContent = st.msg;
    $('.pl-bot p').textContent = st.over !== null || S.done ? '' : st.turn !== S.me ? `${S.name} is at the table…` : st.hand ? 'Ball in hand: drag the white ball anywhere, then shoot.' : 'Your shot.';
    $('.leave').textContent = S.done ? 'Done' : 'Leave';
    pow.classList.toggle('off', !myTurn());
  }
  const circle = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
  function drawBall(n, x, y) {
    ctx.save(); ctx.translate(x, y);
    circle(3, 4, T.R, 'rgba(0,0,0,.35)');
    circle(0, 0, T.R, n > 8 ? '#f4f1e6' : colorOf(n));
    if (n > 8) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, T.R, 0, 7); ctx.clip(); ctx.fillStyle = colorOf(n); ctx.fillRect(-T.R, -T.R * .58, T.R * 2, T.R * 1.16); ctx.restore(); }
    if (n) { circle(0, 0, 5.6, '#fff'); ctx.fillStyle = '#111'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, 0, .5); }
    circle(-3.8, -4.2, 2.8, 'rgba(255,255,255,.55)');
    ctx.restore();
  }
  const line = (x0, y0, x1, y1, color, w = 2, dash = []) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); };
  /* where the cue ball goes, what it meets first and which way that ball leaves */
  function guide(cue, a) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let dist = 2000, hit = null;
    for (const b of S.st.balls) {
      if (!b.in || !b.n) continue;
      const rx = b.x - cue.x, ry = b.y - cue.y, t = rx * dx + ry * dy, perp = Math.abs(rx * dy - ry * dx);
      if (t <= 0 || perp >= T.R * 2) continue;
      const tc = t - Math.sqrt(4 * T.R * T.R - perp * perp);
      if (tc < dist) { dist = tc; hit = b; }
    }
    const wall = Math.min(dx > 0 ? (T.W - T.R - cue.x) / dx : dx < 0 ? (T.R - cue.x) / dx : 1e9, dy > 0 ? (T.H - T.R - cue.y) / dy : dy < 0 ? (T.R - cue.y) / dy : 1e9);
    if (wall < dist) { dist = wall; hit = null; }
    const gx = cue.x + dx * dist, gy = cue.y + dy * dist, fine = !hit || !S.st.broke || legal(S.st).includes(hit.n);
    line(cue.x, cue.y, gx, gy, 'rgba(255,255,255,.75)', 2, [8, 7]);
    ctx.strokeStyle = fine ? '#fff' : '#ff5252'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(gx, gy, T.R, 0, 7); ctx.stroke();
    if (!hit) {
      const bx = Math.abs(gx - T.R) < .5 || Math.abs(gx - T.W + T.R) < .5 ? -dx : dx, by = bx === dx ? -dy : dy;
      return line(gx, gy, gx + bx * 90, gy + by * 90, 'rgba(255,255,255,.4)', 2, [4, 6]);
    }
    if (!fine) { line(gx - 7, gy - 7, gx + 7, gy + 7, '#ff5252', 3); line(gx + 7, gy - 7, gx - 7, gy + 7, '#ff5252', 3); return; }
    const nx = (hit.x - gx) / (T.R * 2), ny = (hit.y - gy) / (T.R * 2), cos = dx * nx + dy * ny;
    line(hit.x, hit.y, hit.x + nx * (40 + 150 * cos), hit.y + ny * (40 + 150 * cos), '#ffe27a', 3);
    line(gx, gy, gx + (dx - nx * cos) * 80, gy + (dy - ny * cos) * 80, 'rgba(255,255,255,.5)', 2, [4, 6]);
  }
  function draw() {
    ctx.clearRect(0, 0, CW, CH);
    const wood = ctx.createLinearGradient(0, 0, 0, CH); wood.addColorStop(0, '#7b4a26'); wood.addColorStop(1, '#4f2d16');
    ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(0, 0, CW, CH, 26); ctx.fill();
    ctx.save(); ctx.translate(RAIL, RAIL);
    ctx.fillStyle = '#0b5237'; ctx.fillRect(-12, -12, T.W + 24, T.H + 24);
    ctx.fillStyle = '#127a50'; ctx.fillRect(0, 0, T.W, T.H);
    line(HEAD_X, 0, HEAD_X, T.H, 'rgba(255,255,255,.18)', 2);
    for (let i = 1; i < 8; i++) if (i !== 4) { circle(i * 125, -26, 3, '#f1e6c8'); circle(i * 125, T.H + 26, 3, '#f1e6c8'); }
    for (let i = 1; i < 4; i++) { circle(-26, i * 125, 3, '#f1e6c8'); circle(T.W + 26, i * 125, 3, '#f1e6c8'); }
    for (const p of POCKETS) { circle(clamp(p.x, -6, T.W + 6), clamp(p.y, -6, T.H + 6), p.mouth === 25 ? 22 : 27, '#050505'); }
    const a = S.anim;
    if (a) {
      const f = a.res.frames[Math.min(a.res.frames.length - 1, Math.floor(a.t * 60))];
      f.forEach((p, n) => p && drawBall(n, p[0], p[1]));
    } else {
      const cue = S.st.balls[0];
      for (const b of S.st.balls) if (b.in) drawBall(b.n, b.x, b.y);
      let ang = null, power = 0;
      if (myTurn()) { ang = S.aim; power = S.power; guide(cue, S.aim); }
      else if (!S.done && S.ghost) { ang = S.ghost[2]; }
      else if (!S.done && S.mode === 'npc' && S.plan) { ang = Math.atan2(S.plan.vy, S.plan.vx); power = .5; }
      if (ang !== null) {
        const back = T.R + 6 + power * 110, dx = Math.cos(ang), dy = Math.sin(ang);
        line(cue.x - dx * back, cue.y - dy * back, cue.x - dx * (back + 330), cue.y - dy * (back + 330), '#e2c48f', 7);
        line(cue.x - dx * back, cue.y - dy * back, cue.x - dx * (back + 12), cue.y - dy * (back + 12), '#3fa9f5', 7);
        line(cue.x - dx * (back + 230), cue.y - dy * (back + 230), cue.x - dx * (back + 330), cue.y - dy * (back + 330), '#3a2012', 9);
      }
      if (S.st.hand && myTurn()) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(cue.x, cue.y, T.R + 9, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    ctx.restore();
  }
  const HEAD_X = 250;

  /* ----- every frame ----- */
  function update(dt) {
    if (pending && (pending.t -= dt) <= 0) { pending = null; toast('No answer.'); }
    if (waiting && (waiting.t -= dt) <= 0) waiting = null;
    if (!S) { idleT += dt; return; }
    if (S.done) { S.done -= dt; draw(); if (S.done <= 0) close(); return; }
    if (S.charging) S.power = clamp(S.power + dt / 1.3, 0, 1);
    pow.querySelector('u').style.height = `${S.power * 100}%`;
    if (S.anim) {
      const a = S.anim; a.t += dt;
      const frame = Math.floor(a.t * 60);
      let played = 0;
      while (a.snd < a.res.sounds.length && a.res.sounds[a.snd].f <= frame) { const s = a.res.sounds[a.snd++]; if (played++ < 2) audio.play(s.k === 'pocket' ? 'potted' : s.k === 'clack' ? 'clack' : 'rail'); }
      const f = a.res.frames[Math.min(a.res.frames.length - 1, frame)];
      f.forEach((p, n) => { meshes[n].visible = !!p; if (p) spin3d({ n, x: p[0], y: p[1] }); });
      if (frame >= a.res.frames.length + 12) finish();
      if (S) draw();
      return;
    }
    if (S.inbox.length) { theirMove(S.inbox.shift()); if (S.anim) return; }
    const mine = S.st.turn === S.me;
    if (S.mode === 'npc' && !mine) {
      S.think -= dt;
      if (!S.plan && S.think < .9) { S.plan = choose(S.st, Math.random); if (S.plan.c) Object.assign(S.st.balls[0], S.plan.c); }
      if (S.plan && S.think <= 0) { const p = S.plan; S.plan = null; run(p); return; }
    }
    if (S.mode === 'net') {
      S.clock -= dt;
      $('.mid i').textContent = `${Math.max(0, Math.ceil(S.clock))}s`;
      if (mine) {
        if ((S.sent -= dt) <= 0) { S.sent = .3; const c = S.st.balls[0]; send({ k: 'aim', a: [c.x, c.y, Math.round(S.aim * 1000) / 1000] }); }
        if (S.st.hand) show3d(S.st.balls);
        if (S.clock <= 0) { send({ k: 'skip' }); skip(S.st); S.clock = 45; S.power = 0; hud(); }
      } else {
        if (S.ghost && S.st.hand) { S.st.balls[0].x = S.ghost[0]; S.st.balls[0].y = S.ghost[1]; }
        if ((S.quiet += dt) > 100) { toast(`${S.name} went quiet.`); settle('win'); }
      }
    } else $('.mid i').textContent = '';
    pow.classList.toggle('off', !myTurn());
    draw();
  }

  return {
    get active() { return !!S; }, get state() { return S; },
    menu, houseMenu, onNet, left, update, key, cancel, quit, challenge, expect, why: busy,
  };
}
