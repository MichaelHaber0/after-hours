/* Streetball referee, ball physics and the computer player. No graphics, so it can be tested on its own.
   Court coordinates: u runs from the baseline toward half court, v across. */
export const COURT = { L: 13, W: 7.5, rimU: 1.4, rimY: 3.05, arc: 6.2, to: 11, clock: 14 };
export const METER = { full: 1, sweet: .75, perfect: .07, good: .18, fake: .35 };
const R = COURT;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const rimDist = (p) => Math.hypot(p.u - R.rimU, p.v);
const gap = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
const body = (u) => ({ u, v: 0, y: 0, sp: 0, jt: 9, stun: 0, stealCd: 0, crossCd: 0, crossT: 9, charge: false });

export function ballPos(b, holder) {
  if (b.s === 'loose') return { u: b.u, v: b.v, y: b.y };
  if (b.s === 'shot') {
    const k = Math.min(1, b.t / b.T), end = R.rimU + (b.made ? 0 : .22);
    return { u: b.from.u + (end - b.from.u) * k, v: b.from.v * (1 - k), y: b.from.y + (R.rimY + .12 - b.from.y) * k + 4 * k * (1 - k) * (b.dunk ? .55 : .9 + b.d * .13) };
  }
  return { u: holder.u, v: holder.v, y: holder.y + 1.1 };
}

export function looseStep(b, dt) {
  b.vy -= 9.8 * dt; b.u += b.vu * dt; b.v += b.vv * dt; b.y += b.vy * dt;
  let bounced = false;
  if (b.y < .13) { b.y = .13; if (b.vy < -1) bounced = true; b.vy = -b.vy * .62; b.vu *= .8; b.vv *= .8; }
  if (b.u < .3 || b.u > R.L) { b.u = cl(b.u, .3, R.L); b.vu *= -.6; }
  if (Math.abs(b.v) > R.W - .2) { b.v = cl(b.v, -R.W + .2, R.W - .2); b.vv *= -.6; }
  return bounced;
}

/* emit(event) tells the graphics what happened; `who` is always 0 or 1 */
export function createMatch({ solo = false, rand = Math.random, emit = () => {} } = {}) {
  const m = { score: [0, 0], clock: R.clock, clear: false, over: -1, pause: 0, ball: { s: 'held', owner: 0 }, p: [body(8.5), body(6.2)] };

  const say = (k, who, extra) => emit({ k, who, ...extra });
  function check(o) {
    m.ball = { s: 'held', owner: o }; m.clear = false; m.clock = R.clock; m.pause = 1.3;
    m.p.forEach((p, i) => Object.assign(p, { u: i === o ? 8.6 : 6.4, v: 0, y: 0, stun: 0, charge: false, jt: 9 }));
    say('check', o);
  }
  function take(i) { m.ball = { s: 'held', owner: i }; m.clock = R.clock; }

  m.start = () => check(0);
  m.set = (i, u, v, y, charge, dt) => {
    const p = m.p[i], sp = dt > 0 ? Math.hypot(u - p.u, v - p.v) / dt : 0;
    if (y > .1 && p.y <= .1) p.jt = 0;
    p.sp += (Math.min(9, sp) - p.sp) * Math.min(1, dt * 8);
    Object.assign(p, { u, v, y, charge: !!charge });
  };

  m.act = (i, a, data = {}) => {
    const p = m.p[i], o = m.p[1 - i], b = m.ball;
    if (m.over >= 0 || m.pause > 0 || p.stun > 0) return;
    if (a === 'shoot') {
      if (b.s !== 'held' || b.owner !== i) return;
      if (m.clear) return say('takeback', i);
      const d = rimDist(p), dunk = !!data.dunk && d < 3, err = Math.abs(data.e ?? 1);
      let chance = !solo && gap(p, o) < 1.3 ? .72 : .95;
      if (!dunk) {
        const base = d < 2.4 ? .9 : d < 4.5 ? .64 : d < R.arc ? .52 : Math.max(.08, .44 - (d - R.arc) * .09);
        let k = err < METER.perfect ? 1.7 : err < METER.good ? 1.05 : err < .32 ? .55 : .12;
        if (p.sp > 2.5) k *= .82;
        if (!solo) { const dd = gap(p, o); if (dd < 1.2) k *= .62; else if (dd < 2) k *= .82; if (o.y > .2 && dd < 1.9) k *= .75; }
        chance = cl(base * k, .02, .97);
      }
      m.ball = { s: 'shot', by: i, t: 0, T: dunk ? .45 : .55 + d * .075, d, dunk, made: rand() < chance, pts: d < R.arc ? 2 : 3, from: { u: p.u, v: p.v, y: p.y + (dunk ? 2.5 : 2.15) }, rolled: false };
      p.charge = false;
      say('shot', i, { green: !dunk && err < METER.perfect, dunk });
    } else if (a === 'steal') {
      if (solo || p.stealCd > 0 || b.s !== 'held' || b.owner === i) return;
      p.stealCd = 1.1;
      if (gap(p, o) > 1.4 + (data.lag || 0)) return;
      if (o.crossT > .5 && rand() < (o.charge ? .32 : o.sp < 1 ? .26 : .17)) { take(i); m.clear = rimDist(p) < R.arc; o.charge = false; o.stun = .35; say('steal', i); }
      else { p.stun = .45; say('reach', i); }
    } else if (a === 'cross') {
      if (b.s !== 'held' || b.owner !== i || p.crossCd > 0) return;
      p.crossT = 0; p.crossCd = 2.2;
      if (!solo && gap(p, o) < 2.2 && o.y < .2 && rand() < .28) { o.stun = 1.1; say('ankles', i); } else say('cross', i);
    }
  };

  m.step = (dt) => {
    for (const p of m.p) { p.jt += dt; p.crossT += dt; for (const k of ['stun', 'stealCd', 'crossCd']) p[k] = Math.max(0, p[k] - dt); }
    if (m.over >= 0) return;
    if (m.pause > 0) { m.pause -= dt; return; }
    const b = m.ball;
    if (b.s === 'held') {
      const h = m.p[b.owner];
      if (m.clear && rimDist(h) > R.arc) { m.clear = false; say('cleared', b.owner); }
      if (!solo && (m.clock -= dt) <= 0) { say('clock', b.owner); check(1 - b.owner); }
    } else if (b.s === 'shot') {
      b.t += dt;
      const j = 1 - b.by, def = m.p[j];
      if (!solo && !b.rolled && b.t < .3 && def.y > .2 && def.jt < .65 && gap(def, b.from) < (b.dunk ? 1.7 : 1.3)) {
        b.rolled = true;
        if (rand() < (b.dunk ? .45 : .55)) {
          const at = ballPos(b);
          m.ball = { s: 'loose', t: 0, by: b.by, u: at.u, v: at.v, y: at.y, vu: 2 + rand() * 3, vv: (rand() - .5) * 6, vy: 1.5 };
          return say('block', j);
        }
      }
      if (b.t < b.T) return;
      if (b.made) {
        m.score[b.by] += b.pts; say('score', b.by, { pts: b.pts, dunk: b.dunk });
        if (!solo && m.score[b.by] >= R.to) { m.over = b.by; m.ball = { s: 'loose', t: 0, by: b.by, u: R.rimU, v: 0, y: 2.7, vu: .3, vv: 0, vy: -2 }; return say('over', b.by); }
        check(solo ? 0 : 1 - b.by);
      } else {
        const at = ballPos(b);
        m.ball = { s: 'loose', t: 0, by: b.by, u: at.u, v: at.v, y: at.y, vu: .8 + rand() * 3.2, vv: (rand() - .5) * 5, vy: 1 + rand() * 2 };
        say('miss', b.by);
      }
    } else {
      b.t += dt;
      if (looseStep(b, dt)) say('bounce', b.by);
      if (b.t < .25) return;
      let best = -1, near = 1.05;
      for (let i = 0; i < (solo ? 1 : 2); i++) { const p = m.p[i], d = gap(p, b); if (p.stun <= 0 && d < near && b.y < p.y + 2.35) { near = d; best = i; } }
      if (best < 0 && b.t > 7) best = solo ? 0 : 1 - b.by;
      if (best < 0) return;
      const turnover = best !== b.by;
      take(best); m.clear = !solo && turnover && rimDist(m.p[best]) < R.arc;
      say('grab', best, { turnover });
    }
  };
  return m;
}

/* The computer's side. cfg: spd, err (shot timing), steal, block, react, drive, handles, dunks */
export function createAI(cfg, i = 1, rand = Math.random) {
  const mem = { spot: null, wind: -1, jt: -1, seen: null, sawCharge: false, jumpAt: -1, side: 1 };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(6.283 * rand());
  return (m, dt) => {
    const me = m.p[i], you = m.p[1 - i], b = m.ball;
    let { u, v } = me, tu = u, tv = v, charge = false;
    const jump = () => { if (mem.jt < 0) mem.jt = 0; };
    if (m.pause > 0 || m.over >= 0) { Object.assign(mem, { spot: null, wind: -1, jt: -1, jumpAt: -1, seen: null, side: rand() < .5 ? -1 : 1 }); m.set(i, u, v, 0, false, dt); return; }
    if (b.s === 'held' && b.owner === i) {
      const d = rimDist(me), dd = gap(me, you);
      if (mem.wind >= 0) {
        charge = true; mem.wind += dt;
        if (mem.wind >= mem.release) { mem.wind = -1; mem.spot = null; m.set(i, u, v, 0, true, dt); m.act(i, 'shoot', { e: gauss() * cfg.err }); return; }
      } else {
        if (m.clear) { mem.spot = null; tu = 9.6; tv = mem.side * 2.5; }
        else {
          if (!mem.spot) { const r = rand(), a = (rand() - .5) * 2.2, far = r < cfg.drive ? .6 : r < cfg.drive + (1 - cfg.drive) * .55 ? 3.8 : 6.6; mem.spot = { u: R.rimU + Math.cos(a) * far, v: Math.sin(a) * far, age: 0 }; }
          mem.spot.age += dt; tu = mem.spot.u; tv = mem.spot.v;
          const there = Math.hypot(tu - u, tv - v) < .5;
          if (cfg.dunks && d < 2.6 && me.sp > 3 && me.stun <= 0) { mem.spot = null; m.act(i, 'shoot', { dunk: true }); return; }
          if (there || m.clock < 2.5 || mem.spot.age > 4 || d < 1.9 || (dd > 2.4 && d < 7 && rand() < dt * 1.1)) { mem.wind = 0; mem.release = METER.sweet; charge = true; tu = u; tv = v; }
          else if (dd < 1.5 && rimDist(you) < d) { tv += mem.side * 2.5; if (Math.abs(v) > R.W - 1) mem.side = -Math.sign(v); }
        }
        if (dd < 1.6 && rand() < cfg.handles * dt) { mem.side = -mem.side; m.act(i, 'cross'); }
      }
    } else if (b.s === 'held') {
      mem.wind = -1; mem.spot = null;
      mem.seen ||= { u: you.u, v: you.v };
      const lag = Math.min(1, dt / cfg.react);
      mem.seen.u += (you.u - mem.seen.u) * lag; mem.seen.v += (you.v - mem.seen.v) * lag;
      const dx = R.rimU - mem.seen.u, dz = -mem.seen.v, len = Math.hypot(dx, dz) || 1, room = Math.min(1.05, len);
      tu = mem.seen.u + dx / len * room; tv = mem.seen.v + dz / len * room;
      if (gap(me, you) < 1.35 && rand() < cfg.steal * dt) m.act(i, 'steal');
      if (you.charge && !mem.sawCharge) mem.jumpAt = rand() < cfg.block ? cfg.react + .2 + rand() * .3 : -1;
      mem.sawCharge = you.charge;
      if (mem.jumpAt >= 0 && (mem.jumpAt -= dt) < 0) { mem.jumpAt = -1; if (gap(me, you) < 2) jump(); }
    } else if (b.s === 'shot') {
      mem.sawCharge = false;
      tu = R.rimU + 1.8; tv = mem.side * .6;
      if (b.by !== i && b.t < .2 && b.dunk && rand() < cfg.block * dt * 12) jump();
      if (mem.jumpAt >= 0 && (mem.jumpAt -= dt) < 0) { mem.jumpAt = -1; jump(); }
    } else {
      mem.wind = -1; tu = b.u + b.vu * .2; tv = b.v + b.vv * .2;
      if (b.y > 2.2 && gap(me, b) < 1) jump();
    }
    const dx = tu - u, dz = tv - v, len = Math.hypot(dx, dz);
    if (len > .05 && me.stun <= 0) { const s = Math.min(len, cfg.spd * (me.crossT < .35 ? 1.7 : 1) * dt); u += dx / len * s; v += dz / len * s; }
    u = cl(u, .6, R.L); v = cl(v, -R.W + .3, R.W - .3);
    let y = 0;
    if (mem.jt >= 0) { mem.jt += dt; y = Math.max(0, 4.7 * mem.jt - 6.5 * mem.jt * mem.jt); if (y <= 0 && mem.jt > .2) mem.jt = -1; }
    m.set(i, u, v, y, charge, dt);
  };
}
