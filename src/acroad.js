/* AC's Road Trial: a short hop-across-the-traffic level, drawn flat in its own panel. */
const COLS = 9, SHOW = 10, S = 48, W = COLS * S, H = SHOW * S;
/* bottom row first: g grass, r road, t train track, s shrine */
const PLAN = [['g'], ['g'], ['r', 1.5, 1], ['r', 2.1, -1], ['g'], ['r', 1.8, 1], ['r', 2.6, -1], ['r', 1.4, 1], ['g'], ['t', 0], ['r', 2.3, -1], ['r', 1.7, 1], ['g'], ['r', 2.8, -1], ['s']];
const BUSHES = { 1: [0, 8], 4: [1, 6], 8: [2, 7], 12: [3, 8] };
const CARS = ['#ff4d5e', '#4aa8ff', '#ffd23f', '#b06bff', '#35d07f', '#ff8a3d'];

export function createRoad({ ui, audio, onWin }) {
  let cv = null, x = null, p, t = 0, dead = 0, cool = 0, deaths = 0, start = null;
  const bushed = (c, r) => (BUSHES[r] || []).includes(c);
  const reset = () => { p = { c: 4, r: 0, hop: 0 }; dead = 0; };
  const train = (time) => { const k = time % 5; return { warn: k > 2.6 && k < 3.8, x: k >= 3.8 ? COLS + 1 - (k - 3.8) * 22 : null, len: 9 }; };
  /* every car in a lane, in cells: [left edge, length, colour] */
  function lane(r, time) {
    const [, speed, dir] = PLAN[r], gap = 4.6 + (r % 3) * .7, span = gap * 3, len = r % 4 === 1 ? 2 : 1.4, out = [];
    for (let i = 0; i < 3; i++) {
      let at = (i * gap + time * speed + r * 1.7) % span; if (at < 0) at += span;
      out.push([dir > 0 ? at - len - .5 : COLS - at + .5, len, CARS[(r + i) % CARS.length]]);
    }
    return out;
  }
  function hit() {
    const [kind] = PLAN[p.r], a = p.c + .22, b = p.c + .78;
    if (kind === 'r') return lane(p.r, t).some(([l, len]) => b > l && a < l + len);
    if (kind === 't') { const q = train(t); return q.x !== null && b > q.x && a < q.x + q.len; }
    return false;
  }
  function move(dc, dr) {
    if (!cv || dead || cool > 0) return;
    const c = p.c + dc, r = p.r + dr;
    if (c < 0 || c >= COLS || r < 0 || r >= PLAN.length || bushed(c, r)) return;
    p = { c, r, hop: 1 }; cool = .11; audio.play('rail');
  }
  function draw() {
    const cam = Math.max(0, Math.min(PLAN.length - SHOW, p.r - 2)), Y = (r) => H - (r - cam + 1) * S;
    for (let r = cam; r < cam + SHOW && r < PLAN.length; r++) {
      const [kind] = PLAN[r], y = Y(r);
      x.fillStyle = kind === 'g' ? (r % 2 ? '#6fbf4a' : '#66b443') : kind === 'r' ? '#454a55' : kind === 't' ? '#6b5642' : '#f4d35e'; x.fillRect(0, y, W, S);
      if (kind === 'r' && PLAN[r + 1]?.[0] === 'r') { x.fillStyle = '#ffffff55'; for (let i = 0; i < W; i += 40) x.fillRect(i + 8, y - 1.5, 20, 3); }
      if (kind === 't') { x.fillStyle = '#3f3125'; for (let i = 0; i < W; i += 24) x.fillRect(i + 6, y + 5, 10, S - 10); x.fillStyle = '#c3c8d0'; x.fillRect(0, y + 12, W, 4); x.fillRect(0, y + S - 16, W, 4); x.fillStyle = train(t).warn && (t * 6 | 0) % 2 ? '#ff2d2d' : '#5a1a1a'; x.beginPath(); x.arc(12, y + S / 2, 8, 0, 7); x.fill(); }
      if (kind === 's') { x.fillStyle = '#8a5a00'; x.font = 'bold 26px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✨ AC ✨', W / 2, y + S / 2); }
      for (const c of BUSHES[r] || []) { x.fillStyle = '#2f7a35'; x.fillRect(c * S + 6, y + 6, S - 12, S - 12); x.fillStyle = '#48a04e'; x.fillRect(c * S + 6, y + 6, S - 12, 10); }
    }
    for (let r = cam; r < cam + SHOW && r < PLAN.length; r++) {
      const y = Y(r);
      if (PLAN[r][0] === 'r') for (const [l, len, col] of lane(r, t)) { const a = l * S, w = len * S; x.fillStyle = '#0005'; x.fillRect(a + 3, y + 12, w, S - 16); x.fillStyle = col; x.fillRect(a, y + 7, w, S - 16); x.fillStyle = '#ffffffaa'; x.fillRect(a + w * (PLAN[r][2] > 0 ? .6 : .14), y + 11, w * .26, S - 24); x.fillStyle = '#111'; x.fillRect(a + 6, y + S - 11, 12, 6); x.fillRect(a + w - 18, y + S - 11, 12, 6); }
      if (PLAN[r][0] === 't') { const q = train(t); if (q.x !== null) { x.fillStyle = '#c0392b'; x.fillRect(q.x * S, y + 4, q.len * S, S - 8); x.fillStyle = '#ffe9a8'; for (let i = 0; i < q.len; i++) x.fillRect((q.x + i) * S + 10, y + 12, S - 20, 14); } }
    }
    const px = p.c * S + S / 2, py = Y(p.r) + S / 2 - Math.sin(p.hop * Math.PI) * 14;
    if (dead) { x.font = '40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('💥', px, py); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 5; x.font = 'bold 34px system-ui'; x.strokeText('SPLAT', W / 2, H / 2); x.fillText('SPLAT', W / 2, H / 2); return; }
    x.fillStyle = '#0004'; x.beginPath(); x.ellipse(px, Y(p.r) + S - 9, 14, 6, 0, 0, 7); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(px - 13, py - 12, 26, 24); x.fillStyle = '#ff5c7a'; x.fillRect(px - 6, py - 20, 12, 8); x.fillStyle = '#111'; x.fillRect(px - 8, py - 5, 5, 5); x.fillRect(px + 3, py - 5, 5, 5); x.fillStyle = '#ff9f1c'; x.fillRect(px - 5, py + 3, 10, 6);
  }
  const KEY = { KeyW: [0, 1], ArrowUp: [0, 1], Space: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const onKey = (e) => { const k = KEY[e.code]; if (k && cv) { e.preventDefault(); if (!e.repeat) move(...k); } };
  function open() {
    ui.show('acroad', `<div class="panel small acroad"><header><h2>AC's Road Trial</h2><button data-close>Quit<span class="kb"> · Esc</span></button></header><div class="body"><canvas id="roadc" width="${W}" height="${H}"></canvas><p class="muted">Get to the golden row. WASD or arrows to hop. On a phone, tap to go forward or swipe.</p><div class="pad"><button data-m="-1,0">◀</button><button data-m="0,1">▲</button><button data-m="0,-1">▼</button><button data-m="1,0">▶</button></div></div></div>`);
    cv = document.getElementById('roadc'); x = cv.getContext('2d'); reset(); t = 0; deaths = 0;
    addEventListener('keydown', onKey);
    cv.onpointerdown = (e) => { start = [e.clientX, e.clientY]; };
    cv.onpointerup = (e) => { if (!start) return; const dx = e.clientX - start[0], dy = e.clientY - start[1]; start = null; if (Math.hypot(dx, dy) < 18) move(0, 1); else if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx), 0); else move(0, -Math.sign(dy)); };
    document.querySelectorAll('.acroad [data-m]').forEach((b) => (b.onpointerdown = (e) => { e.preventDefault(); move(...b.dataset.m.split(',').map(Number)); }));
    draw();
  }
  function shut() { cv = null; removeEventListener('keydown', onKey); }
  return {
    open, move, get active() { return !!cv; }, get state() { return cv && { ...p, t, dead, deaths, rows: PLAN.length }; },
    safeAt(c, r, time) { const was = [p, t]; p = { c, r }; t = time; const h = hit(); [p, t] = was; return !h && !bushed(c, r); },
    update(dt) {
      if (!cv) return;
      if (ui.open !== 'acroad' || !cv.isConnected) return shut();
      t += dt; cool -= dt; p.hop = Math.max(0, p.hop - dt * 8);
      if (dead) { if ((dead -= dt) <= 0) reset(); }
      else if (hit()) { dead = .9; deaths++; audio.play('crash'); }
      else if (p.r === PLAN.length - 1) { shut(); ui.close(); audio.play('cash'); return onWin(deaths); }
      draw();
    },
  };
}
