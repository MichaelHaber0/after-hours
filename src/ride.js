/* Car hopping on the loop: leap onto a moving car, ride the roof, jump to the next one. */
import { G, V, clamp } from './util.js';
import { along, roadDist, HALF } from './highway.js';
import { height } from './world.js';

const CAR = { y: 1.6, a0: -1.5, a1: 1.1, w: .65, mid: -.2 }, TRUCK = { y: 3.37, a0: -4.2, a1: 1.5, w: .9, mid: -1.2 };
const roof = (c) => (c.truck ? TRUCK : CAR);
const fwd = (c) => [c.tx * c.dir, c.tz * c.dir];
/* a point on a car's roof: al metres forward of its middle, lat metres to its right */
const spot = (c, al, lat) => { const [fx, fz] = fwd(c); return V(c.x + fx * al - fz * lat, roof(c).y, c.z + fz * al + fx * lat); };

export function createRide({ player: P, keys, audio, ui, traffic, score }) {
  let car = null, hop = null, held = false, combo = 0, heading = null, told = false;
  const off = V();   // x = forward along the roof, z = to the right

  /* the car you are looking at, or one right beside you */
  function find(reach, cone) {
    let best = null, low = Infinity;
    const lx = -Math.sin(P.yaw), lz = -Math.cos(P.yaw);
    for (const c of traffic.list) {
      if (!c.live || c === car || c.x === undefined) continue;
      const p = spot(c, roof(c).mid, 0), dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > reach) continue;
      const facing = (dx * lx + dz * lz) / (d || 1);
      if (facing < cone && d > 6) continue;
      if (d - facing * 8 < low) { best = c; low = d - facing * 8; }
    }
    return best;
  }
  function leap(to) {
    hop = { from: car, lat: off.z, al: off.x, start: P.pos.clone(), to, end: null, t: 0, dur: .65, high: 2.4 };
    car = null; audio.play('whoosh');
  }
  function drop() { car = hop = null; heading = null; combo = 0; }
  /* off the side of the road, out of the way */
  function hopOff() {
    if (!car) return;
    const q = along(car.s + car.dir * 12, car.dir * (HALF - 1.1));
    hop = { from: car, al: off.x, lat: off.z, start: P.pos.clone(), to: null, end: V(q.x, height(q.x, q.z), q.z), t: 0, dur: .7, high: 1.6 };
    car = null; heading = null; audio.play('whoosh');
  }
  function land() {
    const { to, from } = hop; hop = null;
    if (!to) return drop();
    car = to; heading = null; off.set(roof(to).mid, 0, 0); audio.play('door');
    if (from) score(++combo);
    else if (!told) { told = true; ui.toast('Space: jump to the car you are looking at · WASD: walk the roof · E: hop to the shoulder'); }
  }
  /* a jump from the ground. True if it became a leap onto a car */
  function tryMount() {
    if (P.pos.y > 1 || Math.abs(roadDist(P.pos.x, P.pos.z)) > HALF + 3) return false;
    const c = find(20, .45); if (!c) return false;
    held = true; leap(c); return true;
  }
  /* runs after the traffic has moved, so you never lag behind your car */
  function update(dt) {
    const jump = keys.Space && !held; held = !!keys.Space;
    if (!car && !hop) return;
    if (G.blacked || (car && !car.live) || (hop?.to && !hop.to.live)) return drop();
    P.vel.set(0, 0, 0); P.grounded = true;
    if (hop) {
      hop.t += dt; const k = Math.min(1, hop.t / hop.dur);
      const a = hop.from?.live ? spot(hop.from, hop.al, hop.lat) : hop.start;
      const b = hop.to ? spot(hop.to, roof(hop.to).mid, 0) : hop.end;
      P.pos.lerpVectors(a, b, k); P.pos.y += Math.sin(Math.PI * k) * hop.high;
      if (k >= 1) land();
      return;
    }
    const r = roof(car), [fx, fz] = fwd(car);
    /* turn with the car round the bends */
    const h = Math.atan2(-fx, -fz); if (heading !== null) P.yaw += Math.atan2(Math.sin(h - heading), Math.cos(h - heading)); heading = h;
    const mf = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), mr = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const lx = -Math.sin(P.yaw), lz = -Math.cos(P.yaw), wx = lx * mf - lz * mr, wz = lz * mf + lx * mr;
    off.x = clamp(off.x + (wx * fx + wz * fz) * 2.6 * dt, r.a0, r.a1); off.z = clamp(off.z + (wz * fx - wx * fz) * 2.6 * dt, -r.w, r.w);
    P.pos.copy(spot(car, off.x, off.z));
    if (jump) { const to = find(34, .3); if (to) leap(to); else ui.toast('No car in reach. Look at one, or press E to hop to the shoulder.'); }
  }
  return { update, tryMount, hopOff, drop, get active() { return !!(car || hop); }, get car() { return car; } };
}
