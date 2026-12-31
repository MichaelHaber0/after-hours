/* Too much of anything catches up with you: greening out, the spins, nicotine sickness, a bad trip, racing heart, the nods. */
import { G, clamp } from './util.js';

export const KINDS = {
  green: { name: 'GREENING OUT', tag: 'high', over: 2.2, dur: 30, speed: .45, roll: .14, hurl: 9, deps: ['cannabis'],
    fx: { green: .7, wob: .85, tun: .35, blur: .35, vig: .35, trail: .3 },
    says: ['You are greening out. Sit down and drink water.', 'Your face is cold. The floor is doing laps.', 'Were your hands always this far away?', 'Every sound is coming from inside a bucket.'] },
  spins: { name: 'THE SPINS', tag: 'drunk', over: 2.2, dur: 26, speed: .6, roll: .24, hurl: 10, deps: ['alcohol'],
    fx: { wob: .9, blur: .45, vig: .25, trail: .3 }, says: ['The room is spinning. You are outside.', 'Do not close your eyes.', 'You owe the pavement an apology.'] },
  nic: { name: 'NIC SICK', tag: 'nic', over: 3.4, dur: 14, speed: .7, roll: .07, hurl: 7, deps: ['nicotine'],
    fx: { green: .35, wob: .45, chr: .35, vig: .25 }, says: ['Too much nicotine. You feel dizzy and sick.', 'Head rush. Cold sweat. Put it down.'] },
  trip: { name: 'BAD TRIP', tag: 'trippy', over: 1.7, dur: 34, speed: .7, roll: .1, deps: ['psychedelic'],
    fx: { hue: 1, tun: .55, chr: .8, vig: .55, trail: .6, wob: .5 }, says: ['The trees know your search history.', 'Your shadow is a few seconds late.', 'It will pass. Find somewhere quiet.', 'Somebody is saying your name backwards.'] },
  wired: { name: 'HEART RACING', tag: 'wired', over: 1.7, dur: 22, speed: 1, roll: .03, shake: true, deps: ['stimulant'],
    fx: { chr: .5, sat: .45, vig: .45 }, says: ['Your heart is hammering. Slow down.', 'You can hear your own eyelids.'] },
  nod: { name: 'NODDING OFF', tag: 'out', over: 1.7, dur: 26, speed: .35, roll: .08, nod: true, deps: ['opioid', 'sedative', 'dissociative'],
    fx: { blur: .65, vig: .5, tun: .25 }, says: ['You cannot keep your eyes open.', 'Stay awake. Keep moving.'] },
};

export function createSick({ ui, audio, spew }) {
  let cur = null, nic = 0;
  const rest = {};
  const clear = () => { cur = null; nic = 0; G.ill = {}; G.hurl = 0; G.illName = ''; for (const k in rest) delete rest[k]; };
  /* called for everything you consume */
  function used(it, strength = 1) {
    if (it.dep === 'nicotine' && it.depAmt > 0) nic += strength > 1.5 ? 2.5 : 1;
    if (cur && it.cat === 'Food & Drink') { cur.t += 8; ui.toast('That helps.'); }
  }
  function soothe(s) { if (cur) cur.t += s; }
  function update(dt, sitting) {
    nic = Math.max(0, nic - dt / 25);
    for (const k in rest) if ((rest[k] -= dt) <= 0) delete rest[k];
    G.hurl = Math.max(0, (G.hurl || 0) - dt);
    if (!cur) {
      const id = Object.keys(KINDS).find((k) => !rest[k] && (KINDS[k].tag === 'nic' ? nic : G.tags[KINDS[k].tag] || 0) > KINDS[k].over);
      if (!id) { G.ill = {}; G.illName = ''; return; }
      cur = { id, t: 0, next: 5, say: 0, i: 0, clock: 0 };
    }
    const k = KINDS[cur.id], step = dt * (sitting ? 1.5 : 1); /* sitting it out is quicker */
    cur.t += step; cur.clock += dt;
    if (cur.t >= k.dur) {
      for (const a of G.s.active) if (k.deps.includes(a.dep)) a.power *= .5;
      if (k.tag === 'nic') nic = 0;
      rest[cur.id] = 45; cur = null; G.ill = {}; G.illName = ''; return ui.toast('It passes. You feel human again.');
    }
    const fade = clamp(cur.clock / 3, 0, 1) * clamp((k.dur - cur.t) / 5, 0, 1), ill = {};
    for (const n in k.fx) ill[n] = k.fx[n] * fade;
    if (k.nod) ill.vig = fade * (.35 + .65 * Math.max(0, Math.sin(cur.clock * 1.1)) ** 3);
    ill.roll = Math.sin(cur.clock * 1.4) * k.roll * fade; ill.drift = k.roll * 3 * fade; ill.speed = 1 - (1 - k.speed) * fade; ill.shake = k.shake ? .02 * fade : 0;
    G.ill = ill; G.illName = k.name;
    if ((cur.say -= dt) <= 0) { cur.say = 8; ui.toast(k.says[cur.i++ % k.says.length]); }
    if (k.hurl && cur.clock >= cur.next && !G.driving) {
      cur.next += k.hurl; G.hurl = 2; audio.play('cough'); spew();
      G.s.stats.hunger = clamp(G.s.stats.hunger - 10, 0, 100); G.s.stats.tox = Math.max(0, G.s.stats.tox - 6); ui.toast('🤢 You throw up.');
    }
  }
  function force(id) { if (cur?.id !== id) { cur = { id, t: 0, next: 5, say: 0, i: 0, clock: 0 }; delete rest[id]; } }
  return { update, used, soothe, clear, force, get kind() { return cur?.id; } };
}
