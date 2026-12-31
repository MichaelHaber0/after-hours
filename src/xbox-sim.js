/* DON'T LOOK BACK — the rules of the game on the Xbox. No drawing here, so node can test it. */
export const T = 16, COLS = 41, ROWS = 31, EXIT_NEED = 5;
export const NAMES = ['Mike', 'Scoot', 'Ikey', 'Dbads', 'Alc', 'Yak', 'Zeke', 'Elliot', 'AC', 'Miz', 'DT', 'Levy', 'Fatty', 'Kurtz', 'Baum'];

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export const wall = (g, tx, ty) => tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS || g[ty * COLS + tx] === 1;
export const center = (tx, ty) => ({ x: tx * T + T / 2, y: ty * T + T / 2 });
const tileOf = (v) => Math.floor(v / T);

/* steps to every open tile from one tile */
export function flood(g, tx, ty) {
  const d = new Int16Array(COLS * ROWS).fill(-1), q = [ty * COLS + tx];
  d[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const n of [i + 1, i - 1, i + COLS, i - COLS]) if (n >= 0 && n < g.length && g[n] === 0 && d[n] < 0) { d[n] = d[i] + 1; q.push(n); }
  }
  return d;
}

export function makeMap(seed) {
  const r = rng(seed), g = new Uint8Array(COLS * ROWS).fill(1), open = (x, y) => { g[y * COLS + x] = 0; };
  const CW = (COLS - 1) / 2, CH = (ROWS - 1) / 2, seen = new Set([0]), stack = [[0, CH - 1]];
  seen.clear(); seen.add((CH - 1) * CW); open(1, ROWS - 2);
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < CW && y < CH && !seen.has(y * CW + x));
    if (!next.length) { stack.pop(); continue; }
    const [x, y, dx, dy] = next[Math.floor(r() * next.length)];
    seen.add(y * CW + x); open(cx * 2 + 1 + dx, cy * 2 + 1 + dy); open(x * 2 + 1, y * 2 + 1); stack.push([x, y]);
  }
  /* knock through extra walls so there is always another way round */
  for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (g[y * COLS + x] && (x + y) % 2 === 1 && r() < .17) open(x, y);
  const rooms = [{ x: 1, y: ROWS - 6, w: 5, h: 5 }, { x: COLS - 6, y: 1, w: 5, h: 5 }];
  for (let i = 0; i < 7; i++) rooms.push({ x: 1 + 2 * Math.floor(r() * (CW - 3)), y: 1 + 2 * Math.floor(r() * (CH - 3)), w: r() < .5 ? 5 : 7, h: 5 });
  for (const m of rooms) for (let y = m.y; y < Math.min(m.y + m.h, ROWS - 1); y++) for (let x = m.x; x < Math.min(m.x + m.w, COLS - 1); x++) open(x, y);

  const start = { tx: 3, ty: ROWS - 4 }, exit = { tx: COLS - 4, ty: 3 };
  const d = flood(g, start.tx, start.ty), far = [];
  for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (d[y * COLS + x] > 14) far.push({ tx: x, ty: y });
  for (let i = far.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [far[i], far[j]] = [far[j], far[i]]; }
  const spots = [], take = (n, gap) => {
    const out = [];
    for (let g2 = gap; out.length < n && g2 >= 0; g2 -= 2) for (const s of far) { if (out.length >= n) break; if (spots.every((o) => Math.abs(o.tx - s.tx) + Math.abs(o.ty - s.ty) >= g2) && !spots.includes(s)) { spots.push(s); out.push(s); } }
    return out;
  };
  const names = [...NAMES];
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  const friends = take(EXIT_NEED, 12).map((s, i) => ({ ...center(s.tx, s.ty), name: names[i] }));
  const batteries = take(11, 7).map((s) => center(s.tx, s.ty));
  return { seed, g, start: center(start.tx, start.ty), exit: center(exit.tx, exit.ty), friends, batteries, rand: r };
}

/* slide along walls, one axis at a time */
export function move(g, e, dx, dy, r = 4) {
  const hit = (x, y) => wall(g, tileOf(x - r), tileOf(y - r)) || wall(g, tileOf(x + r), tileOf(y - r)) || wall(g, tileOf(x - r), tileOf(y + r)) || wall(g, tileOf(x + r), tileOf(y + r));
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3));
  for (let i = 0; i < n; i++) {
    if (dx && !hit(e.x + dx / n, e.y)) e.x += dx / n;
    if (dy && !hit(e.x, e.y + dy / n)) e.y += dy / n;
  }
}

/* how far a ray travels before it meets a wall */
export function ray(g, x, y, a, max) {
  const dx = Math.cos(a), dy = Math.sin(a);
  for (let t = 0; t < max; t += 3) if (wall(g, tileOf(x + dx * t), tileOf(y + dy * t))) return t;
  return max;
}
export const sees = (g, a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y); return ray(g, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - 3; };
export const CONE = .52, BEAM = 104;
export function lit(g, p, e) {
  if (!p.light || p.down || p.batt <= 0) return false;
  const d = Math.hypot(e.x - p.x, e.y - p.y);
  if (d > BEAM) return false;
  let da = Math.atan2(e.y - p.y, e.x - p.x) - p.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  return Math.abs(da) < CONE && sees(g, p, e);
}

/* walk toward a point, round the walls */
function chase(g, e, to, speed, dt) {
  let gx = to.x, gy = to.y;
  if (!(Math.hypot(to.x - e.x, to.y - e.y) < 48 && sees(g, e, to))) {
    const tx = tileOf(e.x), ty = tileOf(e.y), d = flood(g, tileOf(to.x), tileOf(to.y));
    let best = d[ty * COLS + tx], bx = tx, by = ty;
    for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = d[(ty + sy) * COLS + tx + sx]; if (v >= 0 && (best < 0 || v < best)) { best = v; bx = tx + sx; by = ty + sy; } }
    ({ x: gx, y: gy } = center(bx, by));
  }
  const l = Math.hypot(gx - e.x, gy - e.y);
  if (l < .5) return false;
  const s = Math.min(l, speed * dt);
  move(g, e, ((gx - e.x) / l) * s, ((gy - e.y) / l) * s);
  return true;
}

const newPlayer = (M, i) => ({ x: M.start.x + i * 14, y: M.start.y, a: -Math.PI / 2, light: true, batt: 100, stam: 100, run: false, down: 0, safe: 4, rev: 0 });

export function newGame(seed, n = 1) {
  const M = makeMap(seed);
  return {
    M, n, t: 0, lives: 3, over: null, taken: 0,
    p: Array.from({ length: n }, (_, i) => newPlayer(M, i)),
    f: M.friends.map((f) => ({ x: f.x, y: f.y, name: f.name, who: -1 })),
    mon: [{ kind: 'tall', ...farSpot(M, [M.start]), hunt: -1, goal: null, think: 0 }],
  };
}

function farSpot(M, from) {
  let best = null, score = -1;
  for (let i = 0; i < 40; i++) {
    const tx = 1 + Math.floor(M.rand() * (COLS - 2)), ty = 1 + Math.floor(M.rand() * (ROWS - 2));
    if (wall(M.g, tx, ty)) continue;
    const c = center(tx, ty), s = Math.min(...from.map((p) => Math.hypot(p.x - c.x, p.y - c.y)));
    if (s > score) { score = s; best = c; }
  }
  return best || { ...M.exit };
}

function caught(S, i, m, ev) {
  const p = S.p[i];
  ev.push(['catch', i, m.kind]);
  Object.assign(m, farSpot(S.M, S.p), { hunt: -1, goal: null, think: 6 });
  p.safe = 5;
  if (S.n > 1 && S.p.some((q, j) => j !== i && !q.down)) { p.down = 30; p.rev = 0; return; }
  lose(S, ev);
}

/* a life gone: everybody who is down (and whoever was just caught) starts again at the door */
function lose(S, ev) {
  if (--S.lives <= 0) { S.lives = 0; S.over = 'lose'; ev.push(['lose']); return; }
  S.p.forEach((p, i) => { Object.assign(p, { x: S.M.start.x + i * 14, y: S.M.start.y, down: 0, safe: 5, batt: Math.max(p.batt, 45) }); ev.push(['respawn', i]); });
}

/* the host runs this: monsters, friends, pick-ups, catching and winning. Players move themselves. */
export function step(S, dt) {
  const ev = [], M = S.M, g = M.g;
  if (S.over) return ev;
  S.t += dt;
  const freed = S.f.filter((f) => f.who >= 0).length;
  if (freed >= 2 && S.mon.length < 2) { S.mon.push({ kind: 'crawl', ...farSpot(M, S.p), hunt: -1, goal: null, think: 3 }); ev.push(['crawl']); }

  S.p.forEach((p, i) => {
    p.safe = Math.max(0, p.safe - dt);
    if (!p.down) return;
    const helper = S.p.some((q, j) => j !== i && !q.down && Math.hypot(q.x - p.x, q.y - p.y) < 16);
    p.rev = helper ? p.rev + dt : 0;
    if (p.rev > 2.5) { p.down = 0; p.safe = 4; p.rev = 0; ev.push(['revive', i]); }
    else if ((p.down -= dt) <= 0) { p.down = 0; lose(S, ev); }
  });
  if (S.over) return ev;

  M.batteries.forEach((b, k) => {
    if (S.taken & (1 << k)) return;
    const i = S.p.findIndex((p) => !p.down && Math.hypot(p.x - b.x, p.y - b.y) < 9);
    if (i >= 0) { S.taken |= 1 << k; ev.push(['batt', i]); }
  });

  S.f.forEach((f, k) => {
    if (f.who < 0) {
      const i = S.p.findIndex((p) => !p.down && Math.hypot(p.x - f.x, p.y - f.y) < 13);
      if (i >= 0) { f.who = i; ev.push(['free', k, i]); }
    } else {
      const lead = S.p[f.who].down ? S.p.find((p) => !p.down) || S.p[f.who] : S.p[f.who];
      const d = Math.hypot(lead.x - f.x, lead.y - f.y);
      if (d > 14 + k * 3) chase(g, f, lead, d > 60 ? 84 : 58, dt);
      if (d > 220) { f.x = lead.x; f.y = lead.y; }
    }
  });

  for (const m of S.mon) {
    m.think -= dt;
    const shining = S.p.some((p) => lit(g, p, m));
    /* who can it hear or see? */
    let prey = -1, near = 1e9;
    S.p.forEach((p, i) => {
      if (p.down || p.safe > 0) return;
      const d = Math.hypot(p.x - m.x, p.y - m.y), heard = p.run && d < 130, seen = d < (p.light ? 140 : 64) && sees(g, m, p);
      if ((heard || seen || d < 30) && d < near) { near = d; prey = i; }
    });
    if (prey >= 0 && S.t > 6) { if (m.hunt < 0) ev.push(['spot', prey, m.kind]); m.hunt = prey; m.lost = 4; }
    else if (m.hunt >= 0 && ((m.lost -= dt) <= 0 || S.p[m.hunt].down || S.p[m.hunt].safe > 0)) { m.hunt = -1; m.goal = null; }

    let speed;
    if (m.kind === 'tall') speed = (m.hunt >= 0 ? 47 : 24) * (shining ? .45 : 1) * (freed >= EXIT_NEED ? 1.18 : 1);
    else speed = shining ? 0 : m.hunt >= 0 ? 66 : 30;   // the crawler cannot move while you look at it
    m.frozen = speed === 0;

    if (m.hunt >= 0) chase(g, m, S.p[m.hunt], speed, dt);
    else {
      /* it never wanders far from you for long */
      if (!m.goal || m.think <= 0 || Math.hypot(m.goal.x - m.x, m.goal.y - m.y) < 10) {
        const up = S.p.filter((p) => !p.down), p = up[Math.floor(M.rand() * up.length)] || S.p[0];
        let c = null;
        for (let i = 0; i < 20 && !c; i++) { const tx = tileOf(p.x) + Math.floor(M.rand() * 13) - 6, ty = tileOf(p.y) + Math.floor(M.rand() * 13) - 6; if (!wall(g, tx, ty)) c = center(tx, ty); }
        m.goal = c || farSpot(M, S.p); m.think = 9;
      }
      chase(g, m, m.goal, speed, dt);
    }
    if (S.t > 6) S.p.forEach((p, i) => { if (!p.down && p.safe <= 0 && !S.over && Math.hypot(p.x - m.x, p.y - m.y) < 9) caught(S, i, m, ev); });
  }

  if (!S.over && S.f.every((f) => f.who >= 0) && S.p.every((p) => !p.down && Math.hypot(p.x - M.exit.x, p.y - M.exit.y) < 34)) { S.over = 'win'; ev.push(['win']); }
  return ev;
}

/* one player's own walking, torch and breath */
export function walk(S, p, input, dt, mods = {}) {
  if (p.down || S.over) { p.run = false; return false; }
  let { x, y } = input;
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  const moving = l > .12;
  p.run = moving && input.run && p.stam > 1;
  p.stam = Math.max(0, Math.min(100, p.stam + (p.run ? -24 : 13) * dt));
  const v = (p.run ? 70 : 42) * (mods.speed || 1);
  if (moving) move(S.M.g, p, x * v * dt, y * v * dt);
  if (input.aim !== null && input.aim !== undefined) p.a = input.aim;
  else if (moving) p.a = Math.atan2(y, x);
  if (p.light) p.batt = Math.max(0, p.batt - .75 * dt);
  return moving;
}
