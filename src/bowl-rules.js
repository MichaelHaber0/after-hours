/* Ten-pin: lane physics and scoring, with no graphics, so it can be run and checked on its own.
   x is across the lane (+ is the bowler's right), y is down the lane from the foul line. Metres. */
export const L = { W: 1.0541, HEAD: 18.288, OIL: 12.2, BALL: .109, PIN: .061, TALL: .381, SIDE: .76, PIT: 19.35, GUTTER: .65 };
const MB = 6.8, MP = 1.55, G = 9.81, STEP = 1 / 240;
const UP = .3;   // a pin takes a knock slower than this without going over

export function rack(rnd = Math.random) {
  const pins = []; let n = 1;
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) pins.push({ n: n++, x: (i - row / 2) * .3048 + (rnd() - .5) * .006, y: L.HEAD + row * .264 + (rnd() - .5) * .006, up: true });
  return pins;
}

/* shot: { x: where you stand, angle: radians right of straight, speed: m/s, hook: -1..1, + curves left } */
export function simulate(pins, shot, rnd = Math.random) {
  const ball = { x: shot.x, y: 0, vx: Math.sin(shot.angle) * shot.speed, vy: Math.cos(shot.angle) * shot.speed, on: true, gutter: false };
  /* what the surface of the ball is doing where it touches the lane: matching its speed means pure roll */
  const spin = { x: ball.vx - shot.hook * 2.5, y: ball.vy * .55 };
  const P = pins.map((p) => ({ n: p.n, x: p.x, y: p.y, vx: 0, vy: 0, up: p.up, gone: !p.up, tilt: 0, w: 0, dir: 0, turn: 0 }));
  const frames = [], sounds = [];
  let f = 0, t = 0, quiet = 0, lastClack = -9;
  const clack = (v) => { if (f - lastClack > 3 && v > .25) { sounds.push({ f, v }); lastClack = f; } };

  const knock = (p, vx, vy) => {
    const v = Math.hypot(vx, vy);
    if (p.up && v > UP) {
      p.up = false; p.dir = Math.atan2(vy, vx); p.w = Math.min(8, 1.5 + v * 3); p.turn = (rnd() - .5) * Math.min(9, v * 4);
    }
    if (p.up) return;   // too soft: it rocks and settles where it was
    p.vx += vx; p.vy += vy;
  };
  /* push two round things apart and trade momentum along the line between them */
  const bounce = (a, ma, b, mb, nx, ny, overlap, e, apply) => {
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, share = mb / (ma + mb);
    a.x -= nx * overlap * share; a.y -= ny * overlap * share; b.x += nx * overlap * (1 - share); b.y += ny * overlap * (1 - share);
    if (rel <= 0) return;
    const j = (1 + e) * rel / (1 / ma + 1 / mb);
    a.vx -= j * nx / ma; a.vy -= j * ny / ma; apply(j * nx / mb, j * ny / mb); clack(rel);
  };
  /* a standing pin is a circle; a falling one is a stick from its base to its head */
  const reach = (p, x, y) => {
    if (p.up) return [p.x, p.y];
    const len = Math.sin(p.tilt) * .32, dx = Math.cos(p.dir) * len, dy = Math.sin(p.dir) * len, k = len > .01 ? Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (len * len))) : 0;
    return [p.x + dx * k, p.y + dy * k];
  };

  for (let step = 0; step < 240 * 9; step++, t += STEP) {
    if (ball.on) {
      if (!ball.gutter) {
        const mu = ball.y < L.OIL ? .04 : .2, ux = ball.vx - spin.x, uy = ball.vy - spin.y, u = Math.hypot(ux, uy);
        if (u > .04) {                       // sliding: friction turns the path and spins the ball up together
          const a = mu * G * STEP, ex = ux / u, ey = uy / u;
          ball.vx -= a * ex; ball.vy -= a * ey; spin.x += 2.5 * a * ex; spin.y += 2.5 * a * ey;
        } else { const s = Math.hypot(ball.vx, ball.vy), k = Math.max(0, s - .08 * STEP) / (s || 1); ball.vx *= k; ball.vy *= k; spin.x = ball.vx; spin.y = ball.vy; }
      }
      ball.x += ball.vx * STEP; ball.y += ball.vy * STEP;
      if (!ball.gutter && Math.abs(ball.x) > L.W / 2 + .012 && ball.y < L.HEAD - .2) { ball.gutter = true; ball.x = Math.sign(ball.x) * L.GUTTER; ball.vx = 0; sounds.push({ f, v: 0, gutter: true }); }
      if (!ball.gutter && Math.abs(ball.x) > L.SIDE - L.BALL) { ball.gutter = true; ball.x = Math.sign(ball.x) * L.GUTTER; ball.vx = 0; }
      if (ball.y > L.PIT || Math.hypot(ball.vx, ball.vy) < .2 || ball.y < -.5) ball.on = false;
    }
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.gone) continue;
      if (!p.up) {
        p.w += 14 * Math.sin(p.tilt) * STEP; p.tilt = Math.min(Math.PI / 2, p.tilt + p.w * STEP);
        if (p.tilt >= Math.PI / 2) p.w = 0;
        p.dir += p.turn * STEP; p.turn *= 1 - 1.6 * STEP;      // a fallen pin sweeps round as it slides
        const s = Math.hypot(p.vx, p.vy), k = Math.max(0, s - 2.4 * STEP) / (s || 1); p.vx *= k; p.vy *= k;
        p.x += p.vx * STEP; p.y += p.vy * STEP;
        const wall = L.SIDE - L.PIN;
        if (Math.abs(p.x) > wall) { p.x = Math.sign(p.x) * wall; p.vx *= -.6; }        // the kickbacks
        if (p.y > L.PIT) { p.y = L.PIT; p.vy = 0; p.vx *= .5; }
      }
      if (ball.on && !ball.gutter) {
        const [qx, qy] = reach(p, ball.x, ball.y), dx = qx - ball.x, dy = qy - ball.y, d = Math.hypot(dx, dy), min = L.BALL + L.PIN;
        if (d < min && d > 1e-6) {
          const at = { x: qx, y: qy, vx: p.vx, vy: p.vy };
          bounce(ball, MB, at, MP, dx / d, dy / d, min - d, .72, (vx, vy) => knock(p, vx, vy));
          p.x += at.x - qx; p.y += at.y - qy;
        }
      }
    }
    for (let i = 0; i < P.length; i++) {
      const a = P[i]; if (a.gone) continue;
      for (let j = 0; j < P.length; j++) {
        const b = P[j]; if (i === j || b.gone || (a.up && b.up) || (!a.up && !b.up && j < i)) continue;
        if (a.up) continue;                   // the mover goes first
        const [ax, ay] = reach(a, b.x, b.y), [bx, by] = reach(b, ax, ay), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), min = L.PIN * 2 - .004;
        if (d >= min || d < 1e-6) continue;
        const pa = { x: ax, y: ay, vx: a.vx, vy: a.vy }, pb = { x: bx, y: by, vx: b.vx, vy: b.vy };
        /* the head of a toppling pin carries speed of its own */
        const whip = a.w * Math.hypot(ax - a.x, ay - a.y); pa.vx += Math.cos(a.dir) * whip; pa.vy += Math.sin(a.dir) * whip;
        const before = { x: pa.vx, y: pa.vy };
        bounce(pa, MP, pb, MP, dx / d, dy / d, min - d, .68, (vx, vy) => knock(b, vx * (.85 + rnd() * .3), vy * (.85 + rnd() * .3)));
        a.vx += pa.vx - before.x; a.vy += pa.vy - before.y;
        a.x += pa.x - ax; a.y += pa.y - ay; b.x += pb.x - bx; b.y += pb.y - by;
      }
    }
    if (step % 4 === 0) {
      frames.push({ b: ball.on ? [ball.x, ball.y] : null, p: P.map((p) => (p.gone ? null : [p.x, p.y, p.tilt, p.dir])) });
      f++;
      const moving = ball.on || P.some((p) => !p.gone && !p.up && (Math.hypot(p.vx, p.vy) > .05 || p.tilt < 1.5));
      if (!moving && ++quiet > 40) break;
    }
  }
  const knocked = P.filter((p, i) => pins[i].up && !p.up).map((p) => p.n);
  const after = pins.map((p, i) => ({ n: p.n, x: P[i].up ? P[i].x : p.x, y: P[i].up ? P[i].y : p.y, up: P[i].up }));
  return { frames, sounds, knocked, after, gutter: ball.gutter };
}

/* rolls: pins felled by each ball so far. N frames; the last one earns bonus balls. */
export function score(rolls, N = 10) {
  const frames = []; let i = 0, sum = 0, open = false;
  for (let f = 0; f < N; f++) {
    const a = rolls[i], b = rolls[i + 1], c = rolls[i + 2];
    let marks = [], total = null;
    if (f < N - 1) {
      if (a === 10) { marks = ['', 'X']; if (c !== undefined) total = 10 + b + c; i += 1; }
      else {
        if (a !== undefined) marks.push(a || '-');
        if (b !== undefined) marks.push(a + b === 10 ? '/' : b || '-');
        if (b !== undefined && (a + b < 10 || c !== undefined)) total = a + b === 10 ? 10 + c : a + b;
        i += 2;
      }
    } else {
      const r = rolls.slice(i, i + 3);
      marks = r.map((v, k) => (v === 10 && (k === 0 || r[k - 1] === 10 || (k === 2 && r[0] + r[1] === 10)) ? 'X' : k > 0 && r[k - 1] !== 10 && r[k - 1] + v === 10 && !(k === 2 && r[0] + r[1] === 10) ? '/' : v || '-'));
      const need = r[0] === 10 || r[0] + r[1] === 10 ? 3 : 2;
      if (r.length >= need) total = r.slice(0, need).reduce((s, v) => s + v, 0);
    }
    if (total !== null && !open) sum += total; else open = true;
    frames.push({ marks, total: open ? null : sum });
  }
  return { frames, total: sum };
}

/* whose ball is next: { frame, ball, fresh (a new rack), done } */
export function turn(rolls, N = 10) {
  let i = 0;
  for (let f = 0; f < N - 1; f++) {
    if (i >= rolls.length) return { frame: f, ball: 1, fresh: true, done: false };
    if (rolls[i] === 10) { i += 1; continue; }
    if (i + 1 >= rolls.length) return { frame: f, ball: 2, fresh: false, done: false };
    i += 2;
  }
  const r = rolls.slice(i), at = (ball, fresh) => ({ frame: N - 1, ball, fresh, done: false });
  if (r.length === 0) return at(1, true);
  if (r.length === 1) return at(2, r[0] === 10);
  if (r.length === 2 && (r[0] === 10 || r[0] + r[1] === 10)) return at(3, r[0] === 10 ? r[1] === 10 : true);
  return { frame: N - 1, ball: 3, fresh: true, done: true };
}

/* the house bowler: tries a handful of lines in his head, then misses a little like anyone */
export function choose(pins, rnd = Math.random) {
  const up = pins.filter((p) => p.up), full = up.length === 10;
  const tx = full ? .075 : up.reduce((s, p) => s + p.x, 0) / up.length, ty = full ? L.HEAD : Math.min(...up.map((p) => p.y));
  let best = null, top = -1;
  for (let i = 0; i < 26; i++) {
    const x = full ? .12 + rnd() * .25 : Math.max(-.45, Math.min(.45, -tx * .8 + (rnd() - .5) * .2));
    const hook = full ? .45 + rnd() * .35 : rnd() * .25;
    const shot = { x, hook, speed: 7.2 + rnd() * .8, angle: Math.atan2(tx - x, ty) + (full ? .018 : 0) + (rnd() - .5) * (full ? .035 : .03) };
    const n = simulate(pins, shot, () => .5).knocked.length;
    if (n > top) { top = n; best = shot; }
    if (n === up.length) break;
  }
  return { ...best, angle: best.angle + (rnd() - .5) * .024, speed: best.speed + (rnd() - .5) * .6 };
}
