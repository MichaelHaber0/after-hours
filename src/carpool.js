/* Riding in and on cars: two passengers beside the driver (three to a car), and anyone can jump on the roof.
   What you are doing travels in the "held item" slot, so the server needs no changes:
   car_<car>_<seat>   a passenger            roof_<car>_<xy>   standing on the roof, xy = where, two letters */
import { V, clamp } from './util.js';

const ABC = 'abcdefghijklmnopqrstuvwxyz';
const pack = (v, lo, hi) => ABC[Math.round((clamp(v, lo, hi) - lo) / (hi - lo) * 25)];
const unpack = (c, lo, hi) => lo + ABC.indexOf(c) / 25 * (hi - lo);
const SEATS = ['b', 'c'], AL = [-2, 2], LAT = [-1, 1];
/* y: height of the roof, a0..a1: metres behind/ahead of the middle you can walk, w: metres to each side */
const roofOf = (car) => (car.hyper ? { y: 1.13, a0: -.7, a1: .55, w: .4 } : car.it ? { y: 1.13, a0: -.85, a1: .45, w: .55 } : { y: 1.6, a0: -1.05, a1: .55, w: .65 });
/* a point on or beside a car: al metres forward of its middle, lat metres to its right */
const at = (g, al, lat, up) => { const a = g.rotation.y, c = Math.cos(a), s = Math.sin(a), p = g.position; return V(p.x - s * al + c * lat, p.y + up, p.z - c * al - s * lat); };

export function readRide(h) {
  const m = typeof h === 'string' && /^(car|roof)_([a-z])_([a-z]{1,2})$/.exec(h);
  if (!m) return null;
  const car = ABC.indexOf(m[2]);
  return m[1] === 'car' ? { car, seat: m[3] } : { car, al: unpack(m[3][0], ...AL), lat: unpack(m[3][1] || 'm', ...LAT) };
}
export const roofSpot = (car, al, lat) => at(car.g, al, lat, roofOf(car).y);

export function createCarpool({ player: P, cars, keys, audio, ui, net, hits, ground }) {
  let car = null, seat = null, hop = null, heading = 0, held = false;
  const off = { al: 0, lat: 0 };

  const taken = (c) => { const i = cars().indexOf(c); return net.peers().map((p) => ({ id: p.id, ...readRide(p.held) })).filter((r) => r.car === i && r.seat); };
  const freeSeat = (c) => { const used = taken(c).map((r) => r.seat); return SEATS.find((s) => !used.includes(s)); };
  function sit(c, s) { car = c; seat = s; hop = null; P.seat = null; P.slide = null; P.vel.set(0, 0, 0); audio.play('door'); }
  function board(c) {
    const s = freeSeat(c);
    if (!s) return ui.toast('That car is full (3 max). Jump on the roof.');
    sit(c, s); ui.toast('You got in. E to get out.');
  }
  function drop() { car = seat = hop = null; }

  /* a jump next to a car takes you up onto it. True if it did */
  function tryHop() {
    if (car) return false;
    const lx = -Math.sin(P.yaw), lz = -Math.cos(P.yaw);
    let best = null, low = Infinity;
    for (const c of cars()) {
      if (c.kind || !c.g.visible || Math.abs(P.pos.y - c.g.position.y) > 1) continue;
      const b = c.box, dx = clamp(P.pos.x, b.x0, b.x1) - P.pos.x, dz = clamp(P.pos.z, b.z0, b.z1) - P.pos.z, d = Math.hypot(dx, dz);
      if (d > 1.4 || d >= low) continue;
      const tx = c.g.position.x - P.pos.x, tz = c.g.position.z - P.pos.z;
      if (d > .5 && (tx * lx + tz * lz) / (Math.hypot(tx, tz) || 1) < .4) continue;   // you have to be facing it
      best = c; low = d;
    }
    if (!best) return false;
    const r = roofOf(best), g = best.g, a = g.rotation.y, dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z;
    car = best; seat = null; held = true; heading = a;
    off.al = clamp(-Math.sin(a) * dx - Math.cos(a) * dz, r.a0, r.a1); off.lat = clamp(Math.cos(a) * dx - Math.sin(a) * dz, -r.w, r.w);
    hop = { from: P.pos.clone(), t: 0 };
    P.seat = null; P.slide = null; audio.play('whoosh');
    return true;
  }
  /* leap off the roof the way you are looking */
  function jumpOff() {
    car = hop = null; P.grounded = false; P.shove = .9;
    P.vel.set(-Math.sin(P.yaw) * 9, 4, -Math.cos(P.yaw) * 9); audio.play('whoosh');
  }
  function getOut() {
    const g = car.g, side = seat === 'c' ? -1 : 1;
    for (const [al, lat] of [[0, 1.9 * side], [0, -1.9 * side], [-3, 0], [3, 0]]) {
      const p = at(g, al, lat, 0), y = ground(p.x, p.z, g.position.y + 1);
      if (hits(p.x, p.z, .35, y + .4, y + 1.6).length) continue;
      P.pos.set(p.x, y, p.z); P.yaw = g.rotation.y; drop(); audio.play('door'); return;
    }
    ui.toast('No room to open the door.');
  }
  const leave = () => { if (car) (seat ? getOut() : jumpOff()); };

  /* runs after the cars have moved, so you never lag behind yours */
  function update(dt) {
    const jump = keys.Space && !held; held = !!keys.Space;
    if (!car) return;
    if (!car.g.visible) return drop();
    const g = car.g;
    P.grounded = true; P.vel.set(0, 0, 0);
    if (seat) {
      /* two people can grab the same seat at once: whoever joined the world first keeps it */
      if (taken(car).some((r) => r.seat === seat && r.id < net.id)) { const s = freeSeat(car); if (s) seat = s; else { ui.toast('That car is full (3 max).'); return getOut(); } }
      P.pos.copy(at(g, seat === 'b' ? .1 : -.7, seat === 'b' ? .45 : -.45, 0));
      return;
    }
    const r = roofOf(car), a = g.rotation.y;
    P.yaw += Math.atan2(Math.sin(a - heading), Math.cos(a - heading)); heading = a;   // turn with the car
    if (hop) {
      hop.t += dt; const k = Math.min(1, hop.t / .35);
      P.pos.lerpVectors(hop.from, roofSpot(car, off.al, off.lat), k); P.pos.y += Math.sin(Math.PI * k) * .7;
      if (k >= 1) { hop = null; audio.play('click'); }
      return;
    }
    const mf = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), mr = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (mf || mr) {
      const lx = -Math.sin(P.yaw), lz = -Math.cos(P.yaw), wx = lx * mf - lz * mr, wz = lz * mf + lx * mr;
      off.al = clamp(off.al + (-Math.sin(a) * wx - Math.cos(a) * wz) * 2.4 * dt, r.a0, r.a1); off.lat = clamp(off.lat + (Math.cos(a) * wx - Math.sin(a) * wz) * 2.4 * dt, -r.w, r.w);
    }
    P.pos.copy(roofSpot(car, off.al, off.lat));
    if (jump) jumpOff();
  }
  return {
    board, tryHop, leave, drop, update,
    label: (c, drive) => (net.carTaken(cars().indexOf(c)) ? (freeSeat(c) ? 'Get in (passenger)' : 'Car full · jump on top') : drive),
    /* what other players are told */
    code: () => { if (!car) return null; const l = ABC[cars().indexOf(car)]; return seat ? `car_${l}_${seat}` : `roof_${l}_${pack(off.al, ...AL)}${pack(off.lat, ...LAT)}`; },
    get active() { return !!car; }, get seated() { return !!seat; }, get car() { return car; },
  };
}
