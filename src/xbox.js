/* The Xbox in your living room. DON'T LOOK BACK: a dark pixel horror game for one or two.
   It has its own screen and sound; whatever you have taken in the real world comes in with you. */
import { T, COLS, ROWS, EXIT_NEED, CONE, BEAM, newGame, step, walk, ray, sees, lit, wall } from './xbox-sim.js';
import { createSound } from './xbox-sound.js';

const TITLE = "DON'T LOOK BACK";
const WRITING = ['DONT LOOK BACK', 'IT HEARS YOU RUN', 'HE WAS NEVER HERE', 'TURN AROUND', 'STAY IN THE LIGHT', '5 OF US', 'IT WEARS OUR FACES', 'NO WAY OUT', 'WHY DID U PLAY', 'RUN'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createXbox(api) {
  const { G, ui, net, audio, toast } = api;
  const sound = createSound();
  let on = false, screen = 'title', S = null, me = 0, host = true, peer = null, pending = null;
  let clock = 0, sendT = 0, heard = 0, W = 320, H = 180, scare = null, illusions = [], nextScare = 20, flicker = 0, shake = 0, msg = '', msgT = 0, volWas = null, mapImg = null, endT = 0, endFaked = false;
  const keys = {}, touch = { stick: null, x: 0, y: 0, run: false, aim: null }, mouse = { x: 0, y: 0, moved: 0 };

  /* ----- the screen ----- */
  const root = document.createElement('div'); root.id = 'xbox';
  root.innerHTML = `<canvas class="xb-view"></canvas><div class="xb-hud"></div><div class="xb-still"></div>
    <button class="xb-leave">L · LEAVE</button><div class="xb-pad"><button data-b="light">LIGHT</button><button data-b="run">RUN</button></div><div class="xb-stick"><i></i></div>`;
  document.body.appendChild(root);
  const view = root.querySelector('canvas'), out = view.getContext('2d'), hud = root.querySelector('.xb-hud'), still = root.querySelector('.xb-still'), knob = root.querySelector('.xb-stick');
  const scene = document.createElement('canvas'), ctx = scene.getContext('2d'), dark = document.createElement('canvas'), dk = dark.getContext('2d');

  function size() {
    const a = innerWidth / Math.max(1, innerHeight);
    if (a >= 1) { H = 160; W = Math.round(clamp(160 * a, 220, 380)); } else { W = 180; H = Math.round(clamp(180 / a, 220, 400)); }
    for (const c of [view, scene, dark]) { c.width = W; c.height = H; }
    out.imageSmoothingEnabled = false; ctx.imageSmoothingEnabled = false;
  }

  /* ----- drawing the house once ----- */
  function paintMap() {
    const c = document.createElement('canvas'); c.width = COLS * T; c.height = ROWS * T;
    const g = c.getContext('2d'), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    let s = S.M.seed >>> 0 || 7;
    const R = () => ((s = (s * 48271) % 2147483647) / 2147483647);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const x = tx * T, y = ty * T;
      if (!wall(S.M.g, tx, ty)) {
        for (let i = 0; i < 4; i++) r(x, y + i * 4, T, 4, (tx + ty + i) % 2 ? '#4a3527' : '#41301f');
        for (let i = 0; i < 7; i++) r(x + Math.floor(R() * 15), y + Math.floor(R() * 15), 1, 1, '#241a12');
        if (R() < .035) { g.strokeStyle = 'rgba(150,140,130,.35)'; g.strokeRect(x + 4.5, y + 3.5, 7, 9); r(x + 6, y + 6, 1, 1, '#cfc7bb'); r(x + 9, y + 6, 1, 1, '#cfc7bb'); }   // a fallen photo
        if (R() < .02) for (let i = 0; i < 12; i++) r(x + 8 + Math.floor(rndS(R) * 6), y + 8 + Math.floor(rndS(R) * 6), 2, 2, 'rgba(10,4,4,.75)');   // a dark stain
      } else {
        r(x, y, T, T, '#2b2a33');
        for (let i = 0; i < 4; i++) { r(x, y + i * 4, T, 1, '#17161d'); r(x + ((i % 2) * 8 + 3), y + i * 4, 1, 4, '#17161d'); }
        if (!wall(S.M.g, tx, ty + 1)) { r(x, y + 12, T, 4, '#54505e'); if (R() < .07) { r(x + 3, y + 2, 10, 9, '#6b5a36'); r(x + 4, y + 3, 8, 7, '#0e0b0b'); r(x + 6, y + 5, 1, 1, '#eee'); r(x + 9, y + 5, 1, 1, '#eee'); r(x + 6, y + 8, 4, 1, '#700'); } }   // portraits that watch
      }
    }
    g.font = 'bold 8px monospace'; g.textAlign = 'center';
    for (let n = 0, tries = 0; n < 16 && tries < 600; tries++) {
      const tx = 2 + Math.floor(R() * (COLS - 6)), ty = 2 + Math.floor(R() * (ROWS - 4));
      if (wall(S.M.g, tx, ty)) continue;
      g.fillStyle = 'rgba(170,20,20,.8)'; g.fillText(WRITING[n % WRITING.length], tx * T + 8, ty * T + 11); n++;
    }
    return c;
  }
  const rndS = (R) => R() * 2 - 1;

  /* ----- pixel people and things ----- */
  const box = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function person(x, y, shirt, hair, walking, down, scared) {
    const bob = walking ? Math.round(Math.sin(clock * 12)) : 0;
    if (down) { box(x - 7, y - 2, 13, 6, shirt); box(x + 5, y - 2, 5, 5, '#c99b76'); box(x - 10, y - 1, 4, 3, '#222'); return; }
    box(x - 3, y + 3, 2, 4 + bob, '#1c2233'); box(x + 1, y + 3, 2, 4 - bob, '#1c2233'); box(x - 4, y - 3, 8, 7, shirt);
    box(x - 3, y - 10, 6, 7, '#c99b76'); box(x - 4, y - 11, 8, 3, hair); box(x - 2, y - 7, 1, scared ? 2 : 1, '#111'); box(x + 1, y - 7, 1, scared ? 2 : 1, '#111');
  }
  function tall(x, y, twitch) {
    const j = twitch ? Math.round(rnd(-1, 1)) : 0;
    box(x - 3 + j, y - 24, 7, 8, '#d8d4cc'); box(x - 2 + j, y - 21, 2, 3, '#000'); box(x + 2 + j, y - 21, 2, 3, '#000'); box(x - 1 + j, y - 17, 3, 3, '#1a0000');
    box(x - 3, y - 16, 7, 15, '#0b0a0e'); box(x - 7, y - 15, 2, 19 + j, '#0b0a0e'); box(x + 6, y - 15, 2, 19 - j, '#0b0a0e'); box(x - 8, y + 4, 1, 3, '#d8d4cc'); box(x + 8, y + 3, 1, 3, '#d8d4cc');
    box(x - 3, y - 1, 2, 9, '#0b0a0e'); box(x + 2, y - 1, 2, 9, '#0b0a0e');
  }
  function crawler(x, y, frozen) {
    const k = frozen ? 0 : Math.round(Math.sin(clock * 22) * 2);
    for (const s of [-1, 1]) { box(x + s * 8 - 1, y - 2 + s * k, 2, 8, '#b9aaa0'); box(x + s * 5 - 1, y - 5 - s * k, 2, 6, '#b9aaa0'); box(x + s * 5, y - 5 - s * k, s * 3, 2, '#b9aaa0'); }
    box(x - 5, y - 2, 11, 6, '#c9bcb2'); box(x - 3, y - 7, 7, 6, '#ded3ca'); box(x - 3, y - 9, 7, 2, '#111'); box(x - 4, y - 8, 1, 8, '#111'); box(x + 4, y - 8, 1, 8, '#111'); box(x - 1, y - 3, 3, 2, '#300');
  }
  const eyes = (x, y, col, w = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x - 2), Math.round(y), w, w); ctx.fillRect(Math.round(x + 2), Math.round(y), w, w); };
  let tags = [];
  function tag(text, x, y, col = '#fff') {
    ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    /* names that would sit on top of each other stack upward */
    const half = ctx.measureText(text).width / 2;
    for (let k = 0; k < 8 && tags.some((t) => Math.abs(t.x - x) < t.half + half + 1 && Math.abs(t.y - y) < 8); k++) y -= 8;
    tags.push({ x, y, half });
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#000'; ctx.strokeText(text, Math.round(x), Math.round(y)); ctx.fillStyle = col; ctx.fillText(text, Math.round(x), Math.round(y));
  }

  /* what the torches can reach */
  function torch(p, cx, cy) {
    const x = p.x - cx, y = p.y - cy;
    const glow = (pts, r, a) => {
      const grd = dk.createRadialGradient(x, y, 2, x, y, r); grd.addColorStop(0, `rgba(0,0,0,${a})`); grd.addColorStop(.65, `rgba(0,0,0,${a * .8})`); grd.addColorStop(1, 'rgba(0,0,0,0)');
      dk.fillStyle = grd; dk.beginPath(); pts.forEach(([px, py], i) => (i ? dk.lineTo(px, py) : dk.moveTo(px, py))); dk.closePath(); dk.fill();
    };
    const round = [];
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, d = ray(S.M.g, p.x, p.y, a, 40) + 5; round.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
    glow(round, 43, p.down ? .5 : .82);
    if (!p.light || p.down || p.batt <= 0) return;
    const dying = p.batt < 18 && Math.sin(clock * 31) + Math.sin(clock * 13) < -.6;
    if (dying || (flicker > 0 && Math.sin(clock * 43) > 0)) return;
    const reach = BEAM * (.6 + .4 * Math.min(1, p.batt / 40)), beam = [[x, y]];
    for (let i = 0; i <= 44; i++) { const a = p.a - CONE + (i / 44) * CONE * 2, d = ray(S.M.g, p.x, p.y, a, reach) + 6; beam.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
    glow(beam, reach + 8, 1);
  }

  /* how much of the real world's chemistry is still in you */
  function trip() {
    const fx = G.fx || {}, t = G.tags || {}, n = G.s.active.length;
    const lvl = clamp((t.high || 0) * .5 + (t.trippy || 0) * .9 + (t.out || 0) * .5 + (t.drunk || 0) * .3 + (t.wired || 0) * .2 + n * .12, 0, 1.6);
    return { fx, t, n, lvl, light: G.s.active.some((a) => a.id === 'light' && a.t < a.dur) };
  }
  function css(d) {
    const { fx, t, lvl } = d, m = G.mode || {};
    const hue = (fx.hue || 0) * Math.sin(clock * .7) * 160 + (t.trippy || 0) * Math.sin(clock * .43) * 60 + (m.vapor || 0) * 280 + (m.matrix || 0) * 70 + (m.therm || 0) * 180;
    const sat = clamp(1 + (fx.sat || 0) + lvl * .3 + (m.candy || 0) + (m.neon || 0) * 1.4 - (m.noir || 0), 0, 3.4);
    const f = `brightness(${clamp(1.15 + (fx.bri || 0), .7, 1.7).toFixed(2)}) contrast(${(1.08 + lvl * .12).toFixed(2)}) saturate(${sat.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg) sepia(${clamp((fx.warm || 0) + (m.gold || 0), 0, 1).toFixed(2)}) blur(${(clamp((fx.blur || 0) * 2 + (t.drunk || 0) * .5, 0, 2.4)).toFixed(1)}px) invert(${m.therm ? .85 : 0})`;
    if (view.style.filter !== f) view.style.filter = f;
    const wob = clamp((fx.wob || 0) + (fx.sway || 0) * .6 + (t.drunk || 0) * .25, 0, 1.6);
    view.style.transform = `rotate(${(Math.sin(clock * .9) * wob * 2.6).toFixed(2)}deg) scale(${(1 + wob * .09 + (fx.swirl || 0) * .03 + Math.sin(clock * 1.7) * lvl * .015).toFixed(3)})`;
  }

  /* ----- faces that fill the screen ----- */
  function face(kind, k) {
    const w = W, h = H, cx = w / 2 + rnd(-5, 5), cy = h / 2 + rnd(-4, 4), s = Math.min(w, h) / 180 * (1 + Math.min(1, k * 2.4) * .35);
    box(0, 0, w, h, k < .08 ? '#7a0000' : '#050000');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const oval = (x, y, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
    const skin = kind === 'crawl' ? '#c9bcb2' : '#dedad2';
    oval(0, 0, 58, 92, skin); oval(-48, 20, 20, 60, '#8d857d'); oval(48, 20, 20, 60, '#8d857d');
    for (const sd of [-1, 1]) { oval(sd * 24, -26, 17, 22 + (kind === 'crawl' ? 5 : 0), '#000'); oval(sd * 24 + rnd(-2, 2), -24 + rnd(-2, 2), 2.5, 2.5, kind === 'crawl' ? '#f22' : '#fff'); ctx.fillStyle = '#300'; ctx.fillRect(sd * 24 - 2, -6, 3, 30 + sd * 6); }
    const open = 30 + Math.abs(Math.sin(clock * 30)) * 14;
    oval(0, 40, 30, open, '#140000');
    ctx.fillStyle = '#e9e2c8';
    for (let i = -4; i <= 4; i++) { const x = i * 6.4, edge = Math.sqrt(Math.max(0, 1 - (x / 31) ** 2)) * open; ctx.beginPath(); ctx.moveTo(x - 3, 40 - edge); ctx.lineTo(x + 3, 40 - edge); ctx.lineTo(x, 40 - edge + 13); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 3, 40 + edge); ctx.lineTo(x + 3, 40 + edge); ctx.lineTo(x, 40 + edge - 12); ctx.fill(); }
    ctx.strokeStyle = '#151010'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const x = -54 + i * 4.3; ctx.beginPath(); ctx.moveTo(x, -88 + Math.abs(x) * .4); ctx.quadraticCurveTo(x + rnd(-16, 16), -30, x * 1.25 + rnd(-8, 8), -58 + (Math.abs(x) > 34 ? 150 : 14)); ctx.stroke(); }
    ctx.restore();
  }
  function grain(n, a) { for (let i = 0; i < n; i++) { const v = Math.floor(rnd(60, 255)); box(rnd(0, W), rnd(0, H), 1, 1, `rgba(${v},${v},${v},${a})`); } }
  function boo(kind = 'tall', dur = 1.15) {
    scare = { kind, t: 0, dur }; shake = 1; sound.play('scream');
    navigator.vibrate?.([120, 40, 200]);
  }
  const say = (text, t = 3) => { msg = text; msgT = t; };

  /* ----- things that may or may not be there ----- */
  function haunt(dt, d) {
    flicker = Math.max(0, flicker - dt); nextScare -= dt * (1 + d.lvl);
    illusions = illusions.filter((i) => (i.t -= dt) > 0);
    const p = S.p[me];
    if (nextScare <= 0 && screen === 'play') {
      nextScare = rnd(13, 26);
      const kind = pick(['figure', 'figure', 'flicker', 'face', 'text', 'fake', 'bang']);
      if (kind === 'figure') { const a = p.a + rnd(-.3, .3), r = Math.min(ray(S.M.g, p.x, p.y, a, 100), rnd(60, 95)); if (r > 34) { illusions.push({ kind: 'figure', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, t: .7 }); sound.play('sting'); } }
      else if (kind === 'flicker') { flicker = 1.6; sound.play('bang'); }
      else if (kind === 'face') { scare = { kind: 'tall', t: 0, dur: .16 }; sound.play('sting'); }
      else if (kind === 'text') { say(pick(['IT IS BEHIND YOU', 'DO NOT TURN AROUND', 'YOU LEFT THEM', `WE SEE YOU ${myName().toUpperCase()}`]), 1.6); sound.play('knock'); }
      else if (kind === 'fake') { const f = S.f.find((q) => q.who >= 0) || S.f[0], a = p.a; const r = Math.min(ray(S.M.g, p.x, p.y, a, 80), 62); if (r > 30) illusions.push({ kind: 'fake', name: f.name, x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, t: 9 }); }
      else sound.play('bang');
    }
    /* walk up to the friend who is not your friend */
    for (const i of illusions) if (i.kind === 'fake' && !i.turned && Math.hypot(p.x - i.x, p.y - i.y) < 30) { i.turned = true; i.t = 0; scare = { kind: 'crawl', t: 0, dur: .6 }; shake = .7; sound.play('scream'); say(`THAT WAS NOT ${i.name.toUpperCase()}`, 2.6); }
  }

  const myName = () => net.name || 'You';
  const nameOf = (i) => (i === me ? myName() : peer ? peer.name : 'P2');

  /* ----- one frame of the game ----- */
  function input() {
    let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    let aim = null;
    if (touch.stick) { x = touch.x; y = touch.y; }
    else if (mouse.moved > 0) { const p = S.p[me]; aim = Math.atan2(mouse.y - (p.y - cam.y), mouse.x - (p.x - cam.x)); }
    return { x, y, aim, run: keys.ShiftLeft || keys.ShiftRight || touch.run || (touch.stick && Math.hypot(touch.x, touch.y) > .97) };
  }
  const cam = { x: 0, y: 0 };
  let moving = false;

  function play(dt, d) {
    const p = S.p[me], inp = input(), t = d.t;
    /* what you are on changes how you move */
    if (t.drunk > .3) { const a = Math.sin(clock * 1.3) * Math.min(.9, t.drunk * .4); const c = Math.cos(a), s = Math.sin(a); [inp.x, inp.y] = [inp.x * c - inp.y * s, inp.x * s + inp.y * c]; }
    moving = walk(S, p, inp, dt, { speed: clamp(1 + (d.fx.speed || 0), .55, 1.5) * (d.light ? 1.9 : 1) });
    if (d.fx.stam > 0 || t.wired > .3) p.stam = Math.min(100, p.stam + dt * 14);
    if (host) {
      const ev = step(S, dt);
      if (ev.length && peer) send({ k: 'e', e: ev });
      events(ev);
    }
    haunt(dt, d);
    let near = 1e9, nm = null;
    for (const m of S.mon) { const q = Math.hypot(m.x - p.x, m.y - p.y); if (q < near) { near = q; nm = m; } }
    sound.update(dt, { moving, run: p.run, near, pan: nm ? (nm.x - p.x) / 80 : 0, crawl: nm?.kind === 'crawl', high: d.lvl, name: myName() });
    if (near < 60) shake = Math.max(shake, (1 - near / 60) * .25);
    if (S.over && !endT) { endT = clock; screen = S.over === 'win' ? 'win' : 'over'; endFaked = false; }
  }

  function events(ev) {
    for (const [k, a, b] of ev) {
      if (k === 'free') { sound.play('free'); const n = S.f.filter((f) => f.who >= 0).length; say(n >= EXIT_NEED ? 'THE DOOR IS OPEN. GET OUT.' : `${S.f[a].name.toUpperCase()} IS WITH YOU (${n}/${EXIT_NEED})`); if (n >= EXIT_NEED) sound.play('open'); }
      else if (k === 'batt') { if (a === me) { S.p[me].batt = Math.min(100, S.p[me].batt + 45); sound.play('pickup'); say('BATTERIES +45', 1.5); } }
      else if (k === 'catch') { if (a === me) { boo(b); say('IT GOT YOU', 2.5); } else { sound.play('sting'); sound.say('help me'); say(`IT GOT ${nameOf(a).toUpperCase()} — GO TO THEM`, 4); } }
      else if (k === 'respawn') { if (a === me && !host) Object.assign(S.p[me], { x: S.M.start.x + me * 14, y: S.M.start.y, down: 0, batt: Math.max(S.p[me].batt, 45) }); }
      else if (k === 'revive') { sound.play('revive'); say(a === me ? 'YOU ARE BACK UP' : `${nameOf(a).toUpperCase()} IS BACK UP`); }
      else if (k === 'crawl') { sound.play('sting'); sound.play('crawl'); say('SOMETHING ELSE WOKE UP. IT CANNOT MOVE WHILE YOU SHINE ON IT.', 5); }
      else if (k === 'spot') { if (a === me) { sound.play('sting'); shake = .5; } }
    }
  }

  function draw(d) {
    const p = S.p[me];
    cam.x = clamp(p.x - W / 2, 0, Math.max(0, COLS * T - W)) + (Math.random() - .5) * (shake * 7 + (d.fx.shake || 0) * 3);
    cam.y = clamp(p.y - H / 2, 0, Math.max(0, ROWS * T - H)) + (Math.random() - .5) * (shake * 7 + (d.fx.shake || 0) * 3);
    const cx = Math.round(cam.x), cy = Math.round(cam.y);
    box(0, 0, W, H, '#000');
    ctx.drawImage(mapImg, -cx, -cy);
    const M = S.M, open = S.f.every((f) => f.who >= 0), ex = M.exit.x - cx, ey = M.exit.y - cy;
    box(ex - 11, ey - 16, 22, 28, '#3b2415'); box(ex - 8, ey - 13, 16, 25, open ? '#e8f4d8' : '#1d120b'); box(ex + 4, ey, 2, 2, '#caa64a');
    M.batteries.forEach((b, i) => { if (!(S.taken & (1 << i))) { box(b.x - cx - 2, b.y - cy - 4, 5, 8, '#3fa34d'); box(b.x - cx - 1, b.y - cy - 5, 3, 1, '#ddd'); box(b.x - cx - 1, b.y - cy - 2, 3, 2, '#ff5'); } });
    const hair = ['#22150c', '#111', '#6b4a22', '#3a2a1c', '#777'];
    S.f.forEach((f, i) => person(f.x - cx, f.y - cy, ['#3c6e9e', '#9e6b3c', '#6e9e3c', '#8a3c9e', '#3c9e8a'][i % 5], hair[i % 5], f.who >= 0, false, f.who < 0));
    S.p.forEach((q, i) => person(q.x - cx, q.y - cy, i === 0 ? '#c0392b' : '#d98e04', '#201208', i === me ? moving : q.run, q.down > 0, false));
    for (const m of S.mon) if (m.kind === 'tall') tall(m.x - cx, m.y - cy, m.hunt >= 0); else crawler(m.x - cx, m.y - cy, m.frozen);
    for (const i of illusions) if (i.kind === 'figure') tall(i.x - cx, i.y - cy, true); else if (i.kind === 'fake') person(i.x - cx, i.y - cy, '#3c6e9e', '#111', false, false, false);

    /* the dark */
    dk.globalCompositeOperation = 'source-over'; dk.clearRect(0, 0, W, H); dk.fillStyle = `rgba(2,0,5,${clamp(.985 - (d.fx.bri || 0) * .1, .9, .99)})`; dk.fillRect(0, 0, W, H);
    dk.globalCompositeOperation = 'destination-out';
    for (const q of S.p) torch(q, cx, cy);
    if (open) { const grd = dk.createRadialGradient(ex, ey, 2, ex, ey, 44); grd.addColorStop(0, 'rgba(0,0,0,.9)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); dk.fillStyle = grd; dk.beginPath(); dk.arc(ex, ey, 44, 0, 7); dk.fill(); }
    ctx.drawImage(dark, 0, 0);

    /* eyes that show in the dark */
    for (const m of S.mon) { const q = Math.hypot(m.x - p.x, m.y - p.y); if (q < 150 && !lit(M.g, p, m) && sees(M.g, p, m) && Math.sin(clock * 1.9 + m.x) > -.8) eyes(m.x - cx, m.y - cy - (m.kind === 'tall' ? 20 : 5), m.kind === 'tall' ? '#fff' : '#f33'); }
    if (d.lvl > .15) for (let i = 0; i < Math.round(d.lvl * 5); i++) { const a = i * 2.4 + clock * .11, r = 52 + 34 * Math.sin(i * 7 + clock * .23); if (Math.sin(clock * (.9 + i * .13) + i * 5) > .2) eyes(p.x - cx + Math.cos(a) * r, p.y - cy + Math.sin(a) * r, `hsl(${(clock * 40 + i * 70) % 360},90%,65%)`, 2); }

    /* names over heads */
    tags = [];
    S.p.forEach((q, i) => tag(q.down > 0 ? `${nameOf(i)} DOWN ${Math.ceil(q.down)}` : nameOf(i), q.x - cx, q.y - cy - 14, q.down > 0 ? '#ff5a5a' : i === me ? '#8ff58f' : '#ffd35a'));
    let lost = null, far = 1e9;
    for (const f of S.f) {
      const q = Math.hypot(f.x - p.x, f.y - p.y), seen = q < 120 && sees(M.g, p, f);
      if (f.who >= 0 || seen || q < 40) { const glitch = d.lvl > .5 && Math.sin(clock * 3 + f.x) > .93; tag(glitch ? pick(['RUN', 'NOT ME', '???', 'HELP']) : f.name, f.x - cx, f.y - cy - 14, glitch ? '#ff4040' : '#fff'); }
      if (f.who < 0 && q < far) { far = q; lost = f; }
    }
    for (const i of illusions) if (i.kind === 'fake') tag(i.name, i.x - cx, i.y - cy - 14);
    /* someone is calling: an arrow at the edge of the screen */
    const goal = lost || { x: M.exit.x, y: M.exit.y, name: 'EXIT' };
    if (Math.hypot(goal.x - p.x, goal.y - p.y) > 80 && Math.sin(clock * 2.6) > -.5) {
      const a = Math.atan2(goal.y - p.y, goal.x - p.x), x = clamp(W / 2 + Math.cos(a) * W, 40, W - 40), y = clamp(H / 2 + Math.sin(a) * H, 30, H - 14);
      tag(lost ? `${goal.name}: help` : 'EXIT', x, y, lost ? '#c9b8ff' : '#e8f4d8');
      ctx.save(); ctx.translate(x, y + 6); ctx.rotate(a); ctx.fillStyle = '#c9b8ff'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-3, -4); ctx.lineTo(-3, 4); ctx.fill(); ctx.restore();
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, Math.max(W, H) * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, p.down > 0 ? 'rgba(120,0,0,.85)' : 'rgba(0,0,0,.75)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    grain(90 + d.lvl * 160 + shake * 400, .16);
    if (msgT > 0) wrap(msg, H - (touchy() ? 56 : 26), '#ff6b6b');
  }

  function wrap(text, y, col, size = 8) {
    ctx.font = `bold ${size}px monospace`;
    const words = text.split(' '), lines = [''];
    for (const w of words) { const t = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w; if (ctx.measureText(t).width > W - 30 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; }
    ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
    lines.forEach((l, i) => { const yy = y - (lines.length - 1 - i) * (size + 2); ctx.strokeText(l, W / 2, yy); ctx.fillStyle = col; ctx.fillText(l, W / 2, yy); });
  }

  const touchy = () => document.body.classList.contains('touch');
  function card() {
    box(0, 0, W, H, '#05000a');
    grain(500, .2);
    const big = (t, y, col, s) => { ctx.font = `bold ${s}px monospace`; ctx.textAlign = 'center'; const j = Math.random() < .06 ? rnd(-4, 4) : 0; ctx.fillStyle = '#400'; ctx.fillText(t, W / 2 + j + 2, y + 2); ctx.fillStyle = col; ctx.fillText(t, W / 2 + j, y); };
    if (Math.sin(clock * .7) > .92) eyes(W / 2 + 4, H * .5, '#fff', 3);
    const tall_ = H > W;
    if (screen === 'title') {
      big("DON'T", H * .2, '#e8e0d8', tall_ ? 26 : 22); big('LOOK BACK', H * .2 + 24, '#d11', tall_ ? 28 : 24);
      wrap(`Find your 5 friends in the dark and get out. ${peer ? `Playing with ${peer.name}.` : ''}`, H * .57, '#cfc6e0');
      wrap(touchy() ? 'Drag to move · RUN · LIGHT · LEAVE' : 'WASD move · mouse aims torch · SHIFT run · F torch · L leave', H * .73, '#8d86a0');
      wrap('Running is loud. Loud sounds and sudden scares.', H * .82, '#a55');
      if (Math.sin(clock * 3) > -.3) big(host || !peer ? (touchy() ? 'TAP TO START' : 'PRESS ENTER') : 'WAITING FOR HOST…', H * .94, '#fff', 11);
    } else {
      const got = S.f.filter((f) => f.who >= 0).length;
      big(screen === 'win' ? 'YOU GOT OUT' : 'YOU DIED', H * .34, screen === 'win' ? '#e8f4d8' : '#d11', 24);
      wrap(screen === 'win' ? `…all of you? Count again. ${S.f.map((f) => f.name).join(', ')}.` : `${got} of ${EXIT_NEED} found. The rest are still calling.`, H * .58, '#cfc6e0');
      if (clock - endT > 1.5) big(host || !peer ? (touchy() ? 'TAP TO PLAY AGAIN' : 'ENTER: AGAIN · L: LEAVE') : 'WAITING FOR HOST…', H * .84, '#fff', 10);
    }
  }

  function frame(dt) {
    clock += dt; shake = Math.max(0, shake - dt * 1.6); msgT -= dt; mouse.moved -= dt;
    const d = trip(); css(d);
    if (screen === 'play') { play(dt, d); }
    if (screen === 'play') draw(d); else card();
    /* the end has one more surprise */
    if ((screen === 'win') && !endFaked && clock - endT > 3.2) { endFaked = true; boo('crawl', .8); }
    if (scare) { scare.t += dt; if (scare.t >= scare.dur) scare = null; else { face(scare.kind, scare.t); grain(700, .3); } }
    /* trails and double vision */
    const ghost = clamp((d.fx.trail || 0) * .7 + (d.t.trippy || 0) * .35, 0, .8), split = clamp((d.fx.chr || 0) + (d.t.drunk || 0) * .4 + (d.t.out || 0) * .3, 0, 1.4);
    out.globalAlpha = 1 - ghost; out.globalCompositeOperation = 'source-over'; out.drawImage(scene, 0, 0);
    if (split > .1) { out.globalCompositeOperation = 'screen'; out.globalAlpha = .3; out.drawImage(scene, Math.round(2 + split * 5 * Math.sin(clock * 2)), Math.round(split * 3 * Math.cos(clock * 1.4))); }
    out.globalAlpha = 1; out.globalCompositeOperation = 'source-over';
    bar(d);
  }

  let hudWas = '';
  function bar(d) {
    let h = '';
    if (screen === 'play') {
      const p = S.p[me], found = S.f.filter((f) => f.who >= 0).length;
      h = `<b>${'♥'.repeat(S.lives)}<s>${'♥'.repeat(3 - S.lives)}</s></b><span>FRIENDS ${found}/${EXIT_NEED}</span><span>TORCH <u><i style="width:${Math.round(p.batt)}%"></i></u></span><span>BREATH <u class="st"><i style="width:${Math.round(p.stam)}%"></i></u></span>`;
    }
    if (h !== hudWas) hud.innerHTML = hudWas = h;
    const s = d.n ? `still feeling it: ${G.s.active.length} in your system` : '';
    if (still.textContent !== s) still.textContent = s;
    root.classList.toggle('playing', screen === 'play');
  }

  /* ----- starting, leaving and the other player ----- */
  const send = (d, to = peer?.id) => to && net.sendTo(to, { xb: 1, ...d });
  function begin(seed) {
    S = newGame(seed, peer ? 2 : 1); me = peer && !host ? 1 : 0; mapImg = paintMap(); screen = 'play'; endT = 0; scare = null; illusions = []; nextScare = 16; heard = clock; msgT = 0;
    sound.start(); sound.play('bang', 0);
    say(peer ? `YOU AND ${peer.name.toUpperCase()}. FIND THE 5. DO NOT GET CAUGHT.` : 'FIND THE 5. DO NOT GET CAUGHT.', 4);
  }
  function go() {
    if (screen === 'play' || (peer && !host)) return;
    if (screen !== 'title' && clock - endT < 1.5) return;
    const seed = 1 + Math.floor(Math.random() * 1e6);
    send({ k: 'go', seed });
    begin(seed);
  }
  function show(partner, asHost) {
    on = true; peer = partner; host = asHost; screen = 'title'; S = null; scare = null; endT = 0;
    for (const k in keys) keys[k] = false;
    touch.stick = null; touch.run = false;
    api.unlock(); size(); document.body.classList.add('xbox'); root.classList.add('on');
    if (volWas === null) { volWas = audio.vol.value; audio.setVolume(0); }
    sound.start(); sound.play('sting');
  }
  function close(tell = true) {
    if (!on) return;
    if (tell) send({ k: 'quit' });
    on = false; peer = null; pending = null; S = null; sound.stop();
    document.body.classList.remove('xbox'); root.classList.remove('on');
    if (volWas !== null) { audio.setVolume(volWas); volWas = null; }
    api.resume();
  }
  function dropPeer(why) {
    if (!peer) return;
    peer = null; host = true;
    if (S && S.n > 1) { const other = 1 - me; S.p[other].down = 0; S.p = [S.p[me]]; S.n = 1; S.f.forEach((f) => { if (f.who >= 0) f.who = 0; }); S.mon.forEach((m) => { m.hunt = -1; m.goal = null; }); me = 0; }
    say(why, 3);
  }

  function menu() {
    const why = api.busy(); if (why) return toast(why);
    const others = net.peers();
    ui.choice(`Xbox · ${TITLE}`, `A very scary game. ${others.length ? 'Play alone, or drag somebody in with you.' : 'Nobody else is online right now.'}`, [
      ['Play alone', () => show(null, true)],
      ...(others.length ? [['Open it to anyone', () => api.open({})]] : []),
      ...others.slice(0, 8).map((p) => [`Play with ${p.name}`, () => { pending = { id: p.id, name: p.name, t: Date.now() }; sound.prime(); send({ k: 'ask' }, p.id); toast(`Invite sent to ${p.name}…`); }]),
      ['Not now']]);
  }

  let wanted = null;
  function challenge(id, name) { if (on || api.busy()) return; pending = { id, name, t: Date.now() }; send({ k: 'ask' }, id); }
  function expect(id) { wanted = { from: id, at: Date.now() }; sound.prime(); }
  function onNet(from, d) {
    const p = net.peers().find((q) => q.id === from), name = p?.name || 'Someone';
    if (d.k === 'ask') {
      const no = (why) => send({ k: 'no', why }, from);
      if (on) return no('is already playing');
      if (api.busy() || ui.open) return no('is busy');
      if (wanted?.from === from && Date.now() - wanted.at < 15000) { wanted = null; show({ id: from, name }, false); return send({ k: 'yes' }, from); }
      ui.choice(`${name} wants you on the Xbox`, `${TITLE}: a two-player horror game. It gets loud.`, [
        ['Join them', () => { if (api.busy()) return no('is busy'); show({ id: from, name }, false); send({ k: 'yes' }, from); }], ['No thanks', () => no('said no')]]);
    } else if (d.k === 'no') { if (pending?.id === from) { pending = null; toast(`${name} ${String(d.why).slice(0, 40)}.`); } }
    else if (d.k === 'yes') {
      if (!pending || pending.id !== from || on || api.busy() || Date.now() - pending.t > 30000) return send({ k: 'quit' }, from);
      pending = null; show({ id: from, name }, true);
      const seed = 1 + Math.floor(Math.random() * 1e6); send({ k: 'go', seed }); begin(seed);
    } else if (!on || peer?.id !== from) return;
    else if (d.k === 'quit') dropPeer(`${peer.name.toUpperCase()} LEFT YOU ALONE IN HERE`);
    else if (d.k === 'go' && !host && Number.isFinite(d.seed)) begin(d.seed);
    else if (!S) return;
    else if (d.k === 'p' && host && Array.isArray(d.p) && d.p.slice(0, 3).every(Number.isFinite) && S.p[1]) { heard = clock; const q = S.p[1]; q.x = d.p[0]; q.y = d.p[1]; q.a = d.p[2]; q.light = !!d.p[3]; q.run = !!d.p[4]; if (Number.isFinite(d.p[5])) q.batt = d.p[5]; }
    else if (d.k === 's' && !host && Array.isArray(d.m) && Array.isArray(d.f)) {
      heard = clock;
      const q = S.p[0]; [q.x, q.y, q.a] = d.p; q.light = !!d.p[3]; q.run = !!d.p[4]; q.batt = d.p[5];
      d.m.forEach(([x, y, hunt, frozen], i) => { const m = S.mon[i] || (S.mon[i] = { kind: i ? 'crawl' : 'tall' }); Object.assign(m, { x, y, hunt, frozen: !!frozen }); });
      d.f.forEach(([x, y, who], i) => Object.assign(S.f[i], { x, y, who }));
      S.p.forEach((r, i) => (r.down = d.d[i] || 0)); S.lives = d.v; S.taken = d.b;
    } else if (d.k === 'e' && !host && Array.isArray(d.e)) {
      for (const [k, a] of d.e) if (k === 'free' && S.f[a]) S.f[a].who = Math.max(0, S.f[a].who);
      events(d.e);
      for (const [k] of d.e) if (k === 'win' || k === 'lose') { S.over = k; if (k === 'lose') S.lives = 0; }
    }
  }
  function netTick(dt) {
    if (!peer || !S || screen !== 'play' || (sendT -= dt) > 0) return;
    sendT = .1;
    const n = Math.round, pk = (q) => [n(q.x), n(q.y), +q.a.toFixed(2), q.light ? 1 : 0, q.run ? 1 : 0, n(q.batt)];
    if (host) send({ k: 's', p: pk(S.p[0]), m: S.mon.map((m) => [n(m.x), n(m.y), m.hunt, m.frozen ? 1 : 0]), f: S.f.map((f) => [n(f.x), n(f.y), f.who]), d: S.p.map((q) => n(q.down * 10) / 10), v: S.lives, b: S.taken });
    else send({ k: 'p', p: pk(S.p[me]) });
  }

  /* ----- keys, mouse and thumbs ----- */
  function key(e) {
    if (e.code === 'KeyL' || e.code === 'Escape') return close();
    keys[e.code] = true;
    if (screen !== 'play') { if (e.code === 'Enter' || e.code === 'Space') go(); return; }
    if (e.code === 'KeyF') torchSwitch();
  }
  function torchSwitch() { const p = S?.p[me]; if (p) { p.light = !p.light; sound.play('click'); } }
  addEventListener('keyup', (e) => (keys[e.code] = false));
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  addEventListener('resize', () => on && size());
  root.querySelector('.xb-leave').addEventListener('click', () => close());
  const toCanvas = (e) => { const r = root.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  let finger = null;
  view.addEventListener('pointerdown', (e) => {
    sound.start();
    if (screen !== 'play') return go();
    if (e.pointerType === 'mouse') return;
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; touch.stick = true; touch.x = touch.y = 0;
    try { view.setPointerCapture(e.pointerId); } catch { /* fine */ }
    Object.assign(knob.style, { display: 'block', left: `${e.clientX}px`, top: `${e.clientY}px` });
  });
  view.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { [mouse.x, mouse.y] = toCanvas(e); mouse.moved = 30; return; }
    if (finger?.id !== e.pointerId) return;
    let x = (e.clientX - finger.x) / 46, y = (e.clientY - finger.y) / 46;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    touch.x = x; touch.y = y; knob.firstElementChild.style.transform = `translate(${x * 30}px,${y * 30}px)`;
  });
  const lift = (e) => { if (finger?.id === e.pointerId) { finger = null; touch.stick = null; knob.style.display = 'none'; knob.firstElementChild.style.transform = ''; } };
  view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
  const runBtn = root.querySelector('[data-b="run"]');
  root.querySelector('[data-b="light"]').addEventListener('pointerdown', (e) => { e.preventDefault(); torchSwitch(); });
  runBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); touch.run = true; });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) runBtn.addEventListener(ev, () => (touch.run = false));

  return {
    get active() { return on; },
    get game() { return S; }, get screen() { return screen; }, get isHost() { return host; }, get partner() { return peer; },
    menu, key, onNet, start: () => show(null, true), go, challenge, expect, why: () => (on ? 'You are already playing.' : api.busy()),
    update(dt) {
      if (pending && Date.now() - pending.t > 25000) { toast(`${pending.name} never answered.`); pending = null; }
      if (!on) return;
      if (G.blacked || G.s.stats.health <= 0 || !G.playing) return close();
      if (peer && screen === 'play' && clock - heard > 8) dropPeer(`${peer.name.toUpperCase()} IS GONE`);
      frame(Math.min(.05, dt));
      netTick(dt);
    },
    left(id) { if (pending?.id === id) pending = null; if (peer?.id === id) dropPeer(`${peer.name.toUpperCase()} VANISHED`); },
    cancel: () => close(),
  };
}
