/* 8-ball: the physics, the rules and the house player. No DOM and no three.js, so it runs under node.
   A shot is simulated all at once with a fixed step and plain arithmetic, so two players who start from
   the same table and send the same shot end up with the same table. */
export const T = { W: 1000, H: 500, R: 11.5 };
export const POCKETS = [
  { x: 2, y: 2, r: 30, mouth: 42 }, { x: 500, y: -7, r: 25, mouth: 25 }, { x: 998, y: 2, r: 30, mouth: 42 },
  { x: 2, y: 498, r: 30, mouth: 42 }, { x: 500, y: 507, r: 25, mouth: 25 }, { x: 998, y: 498, r: 30, mouth: 42 },
];
export const HEAD = { x: 250, y: 250 }, FOOT = { x: 720, y: 250 };
export const groupOf = (n) => (n > 0 && n < 8 ? 'solid' : n > 8 ? 'stripe' : null);
const other = (g) => (g === 'solid' ? 'stripe' : 'solid');
const q = (v) => Math.round(v * 10) / 10;

export function rack(rng = Math.random) {
  /* 8 in the middle, one of each in the back corners, the rest shuffled */
  const solids = [1, 2, 3, 4, 5, 6, 7], stripes = [9, 10, 11, 12, 13, 14, 15];
  const take = (a) => a.splice(Math.floor(rng() * a.length), 1)[0];
  const cornerA = take(solids), cornerB = take(stripes), rest = [...solids, ...stripes];
  const order = [];
  for (let i = 0; i < 15; i++) order[i] = i === 4 ? 8 : i === 10 ? cornerA : i === 14 ? cornerB : take(rest);
  const balls = [{ n: 0, x: HEAD.x, y: HEAD.y, in: true }];
  let k = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) balls.push({ n: order[k++], x: q(FOOT.x + row * (T.R * 2 * .874)), y: q(FOOT.y + (i - row / 2) * (T.R * 2 + .2)), in: true });
  balls.sort((a, b) => a.n - b.n);
  return balls;
}

export const newGame = (rng, breaker = 0) => ({ balls: rack(rng), turn: breaker, group: [null, null], hand: false, broke: false, over: null, msg: 'Break!' });

const clampCue = (x, y) => ({ x: Math.min(T.W - T.R, Math.max(T.R, x)), y: Math.min(T.H - T.R, Math.max(T.R, y)) });
export function canPlace(balls, x, y) {
  if (x < T.R || x > T.W - T.R || y < T.R || y > T.H - T.R) return false;
  if (POCKETS.some((p) => Math.hypot(x - p.x, y - p.y) < p.r + T.R)) return false;
  return !balls.some((b) => b.n && b.in && Math.hypot(b.x - x, b.y - y) < T.R * 2 + .5);
}

/* shot = { vx, vy, top (-1 draw .. 1 follow), side (-1 left .. 1 right) }. Balls are copied, not changed. */
export function simulate(start, shot, record = true) {
  const H = 1 / 600, D = T.R * 2;
  const balls = start.map((b) => ({ n: b.n, x: b.x, y: b.y, in: b.in, vx: 0, vy: 0 }));
  const cue = balls[0];
  cue.vx = shot.vx; cue.vy = shot.vy;
  let top = shot.top || 0, side = shot.side || 0, svx = 0, svy = 0, first = null;
  const pocketed = [], frames = [], sounds = [];
  const snap = () => frames.push(balls.map((b) => (b.in ? [b.x, b.y] : null)));
  const sink = (b, i) => { b.in = false; b.vx = b.vy = 0; pocketed.push(b.n); sounds.push({ f: frames.length, k: 'pocket', v: 1 }); };
  if (record) snap();
  for (let step = 0; step < 600 * 16; step++) {
    let moving = false;
    for (const b of balls) {
      if (!b.in) continue;
      const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (sp === 0) continue;
      let ns = sp - (110 + sp * .42) * H;
      if (ns < 5) ns = 0;
      b.vx *= ns / sp; b.vy *= ns / sp;
      b.x += b.vx * H; b.y += b.vy * H;
      if (ns) moving = true;
    }
    if (first === null) top *= top < 0 ? 1 - H * .5 : 1;
    else if (svx || svy) { /* follow or draw bites in over a fraction of a second */
      const k = H * 6;
      cue.vx += svx * k; cue.vy += svy * k; svx *= 1 - k; svy *= 1 - k;
      if (Math.abs(svx) + Math.abs(svy) < 3) svx = svy = 0;
      if (cue.in) moving = true;
    }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (!a.in) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (!b.in) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= D * D || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (D - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel <= 0) continue;
        if (i === 0 && first === null) { first = b.n; svx = a.vx * (top * .46 + .05); svy = a.vy * (top * .46 + .05); }
        const J = rel * .975;
        a.vx -= nx * J; a.vy -= ny * J; b.vx += nx * J; b.vy += ny * J;
        moving = true;
        if (rel > 40) sounds.push({ f: frames.length, k: 'clack', v: Math.min(1, rel / 1500) });
      }
    }
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (!b.in) continue;
      let p = POCKETS.find((k) => (b.x - k.x) * (b.x - k.x) + (b.y - k.y) * (b.y - k.y) < k.r * k.r);
      if (p) { sink(b, i); continue; }
      /* cushions, with gaps at the pocket mouths */
      const nearMouth = POCKETS.some((k) => (b.x - k.x) * (b.x - k.x) + (b.y - k.y) * (b.y - k.y) < k.mouth * k.mouth);
      if (nearMouth) { if (b.x < 0 || b.x > T.W || b.y < 0 || b.y > T.H) sink(b, i); continue; }
      let nx = 0, ny = 0;
      if (b.x < T.R && b.vx < 0) nx = 1; else if (b.x > T.W - T.R && b.vx > 0) nx = -1;
      if (b.y < T.R && b.vy < 0) ny = 1; else if (b.y > T.H - T.R && b.vy > 0) ny = -1;
      if (!nx && !ny) continue;
      let hit = 0;
      if (nx) { hit = Math.abs(b.vx); b.vx = -b.vx * .82; b.vy *= .97; b.x = nx > 0 ? T.R : T.W - T.R; if (i === 0 && side) { b.vy += -nx * side * hit * .3; side *= .55; } }
      if (ny) { const h2 = Math.abs(b.vy); hit = Math.max(hit, h2); b.vy = -b.vy * .82; b.vx *= .97; b.y = ny > 0 ? T.R : T.H - T.R; if (i === 0 && side) { b.vx += ny * side * h2 * .3; side *= .55; } }
      if (hit > 60) sounds.push({ f: frames.length, k: 'rail', v: Math.min(1, hit / 1500) });
    }
    if (record && step % 10 === 9) snap();
    if (!moving) break;
  }
  for (const b of balls) { b.x = q(b.x); b.y = q(b.y); }
  if (record) snap();
  return { balls: balls.map(({ n, x, y, in: i }) => ({ n, x, y, in: i })), first, pocketed, frames, sounds };
}

export const left = (balls, g) => balls.filter((b) => b.in && groupOf(b.n) === g).length;
/* which balls the shooter is allowed to hit first */
export function legal(state, who = state.turn) {
  const g = state.group[who];
  if (!g) return state.balls.filter((b) => b.in && b.n && b.n !== 8).map((b) => b.n);
  return left(state.balls, g) ? state.balls.filter((b) => b.in && groupOf(b.n) === g).map((b) => b.n) : [8];
}

function respot(balls, b, at) {
  for (let i = 0; i < 80; i++) {
    const x = at.x + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 9;
    const spot = clampCue(x, at.y);
    if (!balls.some((o) => o !== b && o.in && Math.hypot(o.x - spot.x, o.y - spot.y) < T.R * 2 + .5)) { b.x = q(spot.x); b.y = q(spot.y); break; }
  }
  b.in = true;
}

/* works out what a finished shot means; changes `state` in place and returns it */
export function judge(state, res) {
  const me = state.turn, them = 1 - me, isBreak = !state.broke, mine = state.group[me];
  const allowed = legal(state);
  state.balls = res.balls; state.broke = true; state.hand = false;
  const scratch = res.pocketed.includes(0), objects = res.pocketed.filter((n) => n);
  let foul = scratch ? 'Cue ball in the pocket' : res.first === null ? 'Missed everything' : !isBreak && !allowed.includes(res.first) ? 'Wrong ball first' : null;
  if (objects.includes(8)) {
    if (isBreak) respot(state.balls, state.balls[8], FOOT);
    else {
      state.over = !foul && allowed.includes(8) ? me : them;
      state.msg = state.over === me ? 'The 8 drops. Game!' : foul ? '8 ball on a foul' : 'The 8 went down early';
      return state;
    }
  }
  if (scratch) respot(state.balls, state.balls[0], HEAD);
  const pots = objects.filter((n) => n !== 8);
  if (!mine && !isBreak && !foul && pots.length) { state.group[me] = groupOf(pots[0]); state.group[them] = other(state.group[me]); }
  const g = state.group[me];
  const again = !foul && pots.some((n) => !g || groupOf(n) === g);
  if (!again) { state.turn = them; state.hand = !!foul; }
  state.msg = foul ? `Foul: ${foul.toLowerCase()}. Ball in hand.` : again ? (state.group[me] && !mine ? `${state.group[me] === 'solid' ? 'Solids' : 'Stripes'} it is. Shoot again.` : 'Nice pot. Shoot again.') : pots.length ? 'Potted the wrong ball.' : 'No pot.';
  return state;
}

/* ran out of time */
export function skip(state) { state.turn = 1 - state.turn; state.hand = true; state.msg = 'Too slow. Ball in hand.'; return state; }

/* ---------- the house player ---------- */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function clear(balls, a, b, skipA, skipB, pad = T.R * 2 - 1) {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
  return !balls.some((o) => {
    if (!o.in || o.n === skipA || o.n === skipB) return false;
    const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.y - a.y) * dy) / len2));
    return Math.hypot(o.x - a.x - dx * t, o.y - a.y - dy * t) < pad;
  });
}
const AIMS = [{ x: 12, y: 12 }, { x: 500, y: 3 }, { x: 988, y: 12 }, { x: 12, y: 488 }, { x: 500, y: 497 }, { x: 988, y: 488 }];

/* returns { c: cue position or null, vx, vy, top, side } */
export function choose(state, rng = Math.random, err = .015) {
  const balls = state.balls, cue = balls[0];
  const shoot = (from, to, speed, wobble, c = null) => {
    const a = Math.atan2(to.y - from.y, to.x - from.x) + wobble;
    return { c, vx: Math.round(Math.cos(a) * speed * 100) / 100, vy: Math.round(Math.sin(a) * speed * 100) / 100, top: 0, side: 0 };
  };
  if (!state.broke) return shoot(cue, FOOT, 2500 + rng() * 300, (rng() - .5) * .025);
  const targets = legal(state), list = [];
  for (const n of targets) {
    const b = balls[n];
    AIMS.forEach((p, i) => {
      const toP = { x: p.x - b.x, y: p.y - b.y }, dp = Math.hypot(toP.x, toP.y) || 1, ux = toP.x / dp, uy = toP.y / dp;
      if ((i === 1 || i === 4) && Math.abs(uy) < .55) return;
      const ghost = { x: b.x - ux * T.R * 2, y: b.y - uy * T.R * 2 };
      if (!clear(balls, b, p, n, 0)) return;
      const froms = state.hand ? [110, 190, 300].map((d) => ({ x: ghost.x - ux * d, y: ghost.y - uy * d })).filter((s) => canPlace(balls, s.x, s.y)) : [cue];
      for (const s of froms) {
        const ax = ghost.x - s.x, ay = ghost.y - s.y, da = Math.hypot(ax, ay) || 1, cos = (ax * ux + ay * uy) / da;
        if (cos < .3 || ghost.x < T.R || ghost.x > T.W - T.R || ghost.y < T.R || ghost.y > T.H - T.R || !clear(balls, s, ghost, 0, n)) continue;
        list.push({ n, s, ghost, score: cos * cos / (1 + (da + dp) / 800), speed: Math.min(2300, Math.max(520, 420 + (da + dp / cos) * 1.25)) });
      }
    });
  }
  list.sort((a, b) => b.score - a.score);
  /* try the best looking ones on a copy of the table and take one that really drops */
  let best = null;
  for (const k of list.slice(0, 8)) {
    const c = state.hand ? { x: q(k.s.x), y: q(k.s.y) } : null;
    const table = balls.map((b) => (b.n === 0 && c ? { ...b, x: c.x, y: c.y } : b));
    for (const mul of [1, 1.3]) {
      const shot = shoot(k.s, k.ghost, k.speed * mul, 0, c);
      const res = simulate(table, shot, false);
      if (res.first === k.n && res.pocketed.includes(k.n) && !res.pocketed.includes(0) && (k.n === 8 || !res.pocketed.includes(8))) { best = { k, c, mul }; break; }
    }
    if (best) break;
  }
  if (!best && list.length) best = { k: list[0], c: state.hand ? { x: q(list[0].s.x), y: q(list[0].s.y) } : null, mul: 1 };
  if (best) return shoot(best.k.s, best.k.ghost, best.k.speed * best.mul, (rng() - rng()) * err, best.c);
  const near = targets.map((n) => balls[n]).sort((a, b) => dist(a, cue) - dist(b, cue));
  const t = near.find((b) => clear(balls, cue, b, 0, b.n)) || near[0];
  return shoot(cue, t, 1100, (rng() - .5) * .05);
}
