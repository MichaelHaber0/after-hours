/* Flying (Unknown) and shape shifting (Salvia). */
import * as THREE from 'three';
import { G, V, clamp, rr, pick } from './util.js';
import { height } from './world.js';
import { creature } from './creatures.js';
import { createOdd } from './odd.js';
import { beast, thing, animateForm, ANIMAL_KINDS, THING_NAMES } from './forms.js';

const LONG = 30, CEILING = 36;
/* open places all over the map */
const SPOTS = [[0, 3], [12, 16], [-24, -7], [-70, 7], [46, -7], [86, 7], [-44, 8], [22, 33], [60, -10], [134, 12], [140, -28], [170, 0], [-120, 2], [-145, 40], [-150, -78], [-199, -40], [-225, 62], [30, -40], [-90, -8], [4, -60]];
const PHANTOMS = ['eyeball', 'moon', 'mushroom', 'banana', 'ghost', 'alien', 'rock', 'pickle', 'toaster', 'disco', 'cactus', 'tv'];
const SIGHTS = ['The sky unzips like a jacket.', 'A moon is reading your diary.', 'You have been furniture for a thousand years.', 'The colours are talking about you.', 'Somebody folds the street in half.', 'You remember being a spoon.', 'Every banana knows your name.'];

export function createShift({ scene, camera, player, keys, hits, ui, audio, bubble, onShift }) {
  const odd = createOdd({ scene, player, ui, audio, bubble });
  let cur = null, pending = 0, flew = false, falling = false, buzz = 0, ghosts = [];
  const P = player;
  const blocked = (x, z, r, y, h) => hits(x, z, r, y + .2, y + h).length > 0;
  const dry = (x, z) => height(x, z) > -.6 || G.platforms.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
  /* never leave anyone wedged in a wall or at the bottom of the lake */
  function unstick(r = .32, h = 1.75) {
    const ok = (x, z) => dry(x, z) && !blocked(x, z, r, Math.max(height(x, z), P.pos.y - .2), h);
    if (ok(P.pos.x, P.pos.z)) return;
    for (let d = .5; d < 60; d += .5) for (let i = 0; i < 16; i++) {
      const x = P.pos.x + Math.cos(i * .393) * d, z = P.pos.z + Math.sin(i * .393) * d;
      if (dry(x, z) && !blocked(x, z, r, height(x, z), h)) { P.pos.set(x, height(x, z), z); P.vel.set(0, 0, 0); return; }
    }
  }
  const input = () => (ui.open ? { f: 0, s: 0, up: 0 } : { f: (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), up: (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0) });
  /* free flight: go where you look, Space up, C down */
  function soar(dt, speed, r, h) {
    const { f, s, up } = input(), cp = Math.cos(P.pitch), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), fast = keys.ShiftLeft || keys.ShiftRight ? 1.7 : 1, v = speed * fast;
    const want = V((fx * cp * f - fz * s) * v, (Math.sin(P.pitch) * f + up) * v, (fz * cp * f + fx * s) * v), k = Math.min(1, dt * 5);
    P.vel.lerp(want, k);
    for (const axis of ['x', 'z', 'y']) {
      const d = P.vel[axis] * dt; if (!d) continue;
      const n = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; n[axis] += d;
      const floor = height(n.x, n.z);
      if (axis === 'y') { n.y = clamp(n.y, Math.max(floor, -.4), CEILING); if (d < 0 && blocked(n.x, n.z, r, n.y, h)) { P.vel.y = 0; continue; } P.pos.y = n.y; continue; }
      if (n.x < -268 || n.x > 215 || Math.abs(n.z) > 165 || blocked(n.x, n.z, r, Math.max(n.y, floor), h)) { P.vel[axis] = 0; continue; }
      P.pos[axis] = n[axis]; if (P.pos.y < floor) P.pos.y = floor;
    }
    P.grounded = false;
    return { moving: P.vel.length() > .6, sprint: fast > 1 };
  }
  /* walking or hopping as whatever you are */
  function waddle(dt, form) {
    const { f, s, up } = input(), len = Math.hypot(f, s) || 1, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), v = form.speed * (keys.ShiftLeft || keys.ShiftRight ? 1.5 : 1);
    P.vel.x = (fx * f - fz * s) / len * v; P.vel.z = (fz * f + fx * s) / len * v;
    for (const axis of ['x', 'z']) {
      const d = P.vel[axis] * dt; if (!d) continue;
      const n = { x: P.pos.x, z: P.pos.z }; n[axis] += d;
      if (dry(n.x, n.z) && n.x > -268 && n.x < 215 && Math.abs(n.z) < 165 && !blocked(n.x, n.z, form.r, P.pos.y + .15, form.h)) P.pos[axis] += d;
    }
    const floor = height(P.pos.x, P.pos.z);
    if (up > 0 && P.pos.y <= floor + .05) P.vel.y = 5;
    P.vel.y -= 13 * dt; P.pos.y = Math.max(floor, P.pos.y + P.vel.y * dt); if (P.pos.y === floor) P.vel.y = 0;
    P.grounded = P.pos.y <= floor + .02;
    return { moving: !!(f || s), sprint: false };
  }

  function transform() {
    const roll = Math.random(), form = roll < .3 ? beast('fly') : roll < .6 ? beast(pick(ANIMAL_KINDS)) : thing(pick(THING_NAMES));
    const origin = { pos: P.pos.clone(), yaw: P.yaw, pitch: P.pitch };
    const open = SPOTS.filter(([x, z]) => dry(x, z) && !blocked(x, z, form.r, height(x, z), form.h));
    const [x, z] = pick(open.length ? open : [[0, 3]]);
    P.seat = null; G.dancing = false; P.pos.set(x, height(x, z) + (form.fly ? 1.6 : 0), z); P.vel.set(0, 0, 0); P.pitch = -.1;
    cur = { form, t: LONG, origin, say: 2, i: Math.floor(Math.random() * SIGHTS.length), clock: 0, face: P.yaw + Math.PI };
    scene.add(form.g);
    for (let i = 0; i < 12; i++) {
      const c = creature(PHANTOMS[i]); c.g.scale.setScalar(rr(.6, i < 2 ? 4 : 1.8)); scene.add(c.g);
      ghosts.push({ c, a: i * .52 + rr(-.2, .2), d: rr(5, 14), y: rr(-.5, 4.5), sp: rr(.15, .6) * pick([-1, 1]), ph: rr(0, 6) });
    }
    G.shifted = true; onShift(form);
    ui.toast(`🌀 You are ${/^[AEIOU]/.test(form.name) ? 'an' : 'a'} ${form.name}.${form.fly ? ' You can fly: look where you want to go, Space up, C down.' : ''}`);
  }
  function revert() {
    scene.remove(cur.form.g); ghosts.forEach((g) => scene.remove(g.c.g)); ghosts = [];
    const o = cur.origin; P.pos.copy(o.pos); P.yaw = o.yaw; P.pitch = o.pitch; P.vel.set(0, 0, 0); cur = null; G.shifted = false; G.trip = {};
  }
  function stop() { odd.stop(); if (cur) revert(); pending = 0; flew = falling = false; G.trip = {}; }

  function update(dt) {
    if (pending > 0) { pending -= dt; if (pending <= 0 && !cur && !odd.active) { if (Math.random() < .35) transform(); else odd.start(); } }
    odd.update(dt);
    if (cur) {
      cur.clock += dt; cur.t -= dt;
      const k = clamp(cur.clock / 1.5, 0, 1) * clamp(cur.t / 3, 0, 1);
      G.trip = { hue: .3 * k, wob: .25 * k, chr: .3 * k, trail: .15 * k, sat: .25 * k };
      if ((cur.say -= dt) <= 0) { cur.say = 7; ui.toast(SIGHTS[cur.i++ % SIGHTS.length]); }
      if (cur.t <= 0) { revert(); return ui.toast('You are a person again. Probably.'); }
      for (const g of ghosts) {
        g.a += g.sp * dt;
        g.c.g.position.set(P.pos.x + Math.cos(g.a) * g.d, P.pos.y + g.y + Math.sin(cur.clock * 1.6 + g.ph) * .8, P.pos.z + Math.sin(g.a) * g.d);
        g.c.g.rotation.set(Math.sin(cur.clock + g.ph) * .3, Math.atan2(P.pos.x - g.c.g.position.x, P.pos.z - g.c.g.position.z), Math.sin(cur.clock * .7 + g.ph) * .4);
        g.c.anim?.(cur.clock);
      }
    } else G.trip = {};
  }
  const flying = () => !cur && !G.driving && G.s.active.some((a) => a.id === 'unknown' && a.t > 1);
  /* returns movement info while this module is in charge of your body, otherwise null */
  function move(dt, clock) {
    if (cur) {
      const f = cur.form, mv = f.fly ? soar(dt, f.speed, f.r, f.h) : waddle(dt, f);
      if (mv.moving) { const to = Math.atan2(P.vel.x, P.vel.z); if (Math.hypot(P.vel.x, P.vel.z) > .3) cur.face = to; }
      f.g.position.copy(P.pos); if (f.hop && mv.moving) f.g.position.y += Math.abs(Math.sin(clock * 9)) * .18;
      let a = cur.face - f.g.rotation.y; f.g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 10);
      animateForm(f, clock, mv.moving || (f.fly && P.pos.y > height(P.pos.x, P.pos.z) + .1));
      if (f.buzz && mv.moving && (buzz -= dt) <= 0) { buzz = .22; audio.play('buzz'); }
      return mv;
    }
    if (flying()) {
      if (!flew) { flew = true; falling = false; P.seat = null; P.pos.y += .35; P.vel.y = 2; ui.toast('🕊️ You are weightless. Look where you want to go. Space up, C down, Shift faster.'); }
      return soar(dt, 8, .32, 1.75);
    }
    if (flew) { flew = false; falling = true; ui.toast('Gravity remembers you.'); }
    if (falling) {
      if (G.driving) falling = false;
      else {
        P.vel.y = Math.max(P.vel.y - 6 * dt, -4); const floor = height(P.pos.x, P.pos.z), plat = G.platforms.find((q) => P.pos.x > q.x0 && P.pos.x < q.x1 && P.pos.z > q.z0 && P.pos.z < q.z1), g = plat ? plat.y : floor;
        const { f, s } = input(), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
        const nx = P.pos.x + (fx * f - fz * s) * 3 * dt, nz = P.pos.z + (fz * f + fx * s) * 3 * dt;
        if (!blocked(nx, nz, .32, P.pos.y, 1.75)) { P.pos.x = nx; P.pos.z = nz; }
        P.pos.y += P.vel.y * dt;
        if (P.pos.y <= g + .02) { P.pos.y = g; P.vel.set(0, 0, 0); P.grounded = true; falling = false; unstick(); }
        return { moving: false, sprint: false };
      }
    }
    return null;
  }
  /* third person, so you can see what you are */
  function view() {
    const f = cur.form, at = V(P.pos.x, P.pos.y + Math.max(.25, f.h * .65), P.pos.z), cp = Math.cos(P.pitch);
    const back = V(Math.sin(P.yaw) * cp, -Math.sin(P.pitch) + .25, Math.cos(P.yaw) * cp).normalize();
    let d = f.cam; while (d > .5) { const x = at.x + back.x * d, y = at.y + back.y * d, z = at.z + back.z * d; if (y > height(x, z) + .1 && !hits(x, z, .1, y - .1, y + .1).length) break; d -= .2; }
    camera.position.copy(at).addScaledVector(back, d); camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + .12); camera.lookAt(at);
  }
  return {
    update, move, view, stop, odd, salvia: () => { if (!cur && !odd.active) { pending = 2.5; ui.toast('The room starts to fold up…'); } },
    flying: () => flying() || !!cur?.form.fly, active: () => !!cur, form: () => cur?.form || null, origin: () => cur?.origin || null,
  };
}
