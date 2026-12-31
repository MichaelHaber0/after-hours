import { G, clamp, smooth } from './util.js';
import { ITEM } from './catalog.js';

/* how much of each dose counts as strain: about three times as much now before you collapse */
export const TOUGH = .33;
/* stamina pool */
export const STAMINA = 260;
/* health pool */
export const HEALTH = 200;
export const freshState = () => ({
  cash: 250, time: 17.6 * 60, day: 1, inv: { water: { qty: 1 } }, held: null, found: [], taken: [], tapes: 0, names: [], cans: 0, ticket: false, fuel: 60, quests: {}, digDay: 0, dug: [], classDay: 0,
  stats: { health: HEALTH, stamina: STAMINA, hunger: 85, tox: 0, lungs: 0, liver: 0 }, dep: {}, tol: {}, since: {}, active: [],
});
const DOWNERS = ['alcohol', 'opioid', 'sedative', 'dissociative'];
export function give(id, qty = 1) { const s = (G.s.inv[id] ||= { qty: 0 }); s.qty += qty; }
export function take(id) { const s = G.s.inv[id]; if (!s) return; s.qty--; delete s.left; if (s.qty <= 0) { delete G.s.inv[id]; if (G.s.held === id) G.s.held = null; } }

/* consumes one charge; returns the item or null */
export function consume(id) {
  const it = ITEM[id], slot = G.s.inv[id], S = G.s.stats;
  if (!slot || !it.use) return null;
  if (it.charges) { slot.left = (slot.left ?? it.charges) - 1; if (slot.left <= 0) { if (it.keep) slot.left = it.charges; else take(id); } } else take(id);
  if (it.detox) { for (const k in G.s.dep) G.s.dep[k] *= .4; for (const k in G.s.tol) G.s.tol[k] *= .4; S.lungs *= .6; S.liver *= .6; G.ui.toast('Counselling done. Cravings and tolerance are way down.'); }
  if (it.hp) S.health = clamp(S.health + it.hp * 2, 1, HEALTH);
  if (it.flush) S.tox = Math.max(0, S.tox - it.flush);
  for (const [k, v] of Object.entries(it.after || {})) S[k] = k === 'stamina' ? clamp(S[k] + v * 2.6, 0, STAMINA) : k === 'health' ? clamp(S[k] + v * 2, 0, HEALTH) : clamp(S[k] + v, 0, 100);
  const dep = it.dep;
  if (it.tox) {
    const stacked = DOWNERS.includes(dep) && G.s.active.some((a) => DOWNERS.includes(a.dep) && a.dep !== dep);
    S.tox += it.tox * TOUGH * (stacked ? 1.5 : 1);
    if (stacked) G.ui.toast('⚠ Mixing downers hits much harder.');
    else if (S.tox > 70) G.ui.toast('⚠ Your body is struggling. Stop, drink water, rest.');
  }
  if (dep) {
    G.s.dep[dep] = clamp((G.s.dep[dep] || 0) + (it.depAmt || 0), 0, 100);
    if (it.depAmt > 0) G.s.since[dep] = 0;
    if (dep === 'nicotine') G.s.since[dep] = 0;
  }
  S.lungs = Math.min(60, S.lungs + (it.lungs || 0)); S.liver = Math.min(60, S.liver + (it.liver || 0));
  if (it.dur) {
    const tol = G.s.tol[dep] || 0;
    if (id === 'robotdih' || it.keep) G.s.active = G.s.active.filter((a) => a.id !== id);
    G.s.active.push({ id, dep, t: 0, dur: it.dur, onset: it.onset || 2, power: 1 - .45 * tol });
    if (dep) G.s.tol[dep] = Math.min(1, tol + .12);
    if (it.onset > 9) G.ui.toast(`${it.name}: nothing yet… give it a minute.`);
  }
  if (it.use === 'smoke' || it.use === 'vape') G.smoked = 14;
  return it;
}

export function simulate(dt) {
  const s = G.s, S = s.stats, fx = {}, tags = { drunk: 0, high: 0, wired: 0, trippy: 0, out: 0, love: 0 };
  const addFx = (f, k) => { for (const n in f) fx[n] = (fx[n] || 0) + f[n] * k; };
  for (const a of s.active) {
    a.t += dt;
    const it = ITEM[a.id], env = smooth(0, a.onset, a.t) * (1 - smooth(a.dur * .65, a.dur, a.t)), k = env * a.power;
    addFx(a.crash ? it.crash.fx : it.fx, k);
    a.env = env;
    if (!a.crash) {
      if (a.dep === 'alcohol') tags.drunk += k * (it.tox / 12);
      if (a.dep === 'cannabis') tags.high += k;
      if (a.dep === 'stimulant') tags.wired += k;
      if (a.dep === 'psychedelic') tags.trippy += k;
      if (a.dep === 'opioid' || a.dep === 'dissociative' || a.dep === 'sedative') tags.out += k;
      tags.love += (it.fx.love || 0) * k;
    }
    if (a.t >= a.dur && !a.crash && it.crash) { Object.assign(a, { crash: true, t: 0, dur: it.crash.dur, onset: 4 }); G.ui.toast(`The ${it.name} wears off. Here comes the crash.`); }
  }
  s.active = s.active.filter((a) => a.t < a.dur);
  for (const src in G.probes) { const p = G.probes[src]; if (p) for (const n in p) fx[n] = (fx[n] || 0) + p[n]; }
  if (tags.drunk > 1.6) { fx.wob = (fx.wob || 0) + .15 * (tags.drunk - 1.6); fx.sway = (fx.sway || 0) + .3; }

  G.withdrawal = null;
  for (const k in s.dep) {
    s.since[k] = (s.since[k] || 0) + dt;
    if (s.since[k] > 180) s.dep[k] = Math.max(0, s.dep[k] - .05 * dt);
    if (s.dep[k] > 32 && s.since[k] > 90) {
      const w = clamp((s.dep[k] - 32) / 55) * smooth(90, 150, s.since[k]) * (fx.calm ? .3 : 1);
      addFx({ shake: .5, sat: -.45, vig: .4, stam: -.45 }, w); G.withdrawal = k;
    }
  }
  for (const k in s.tol) s.tol[k] = Math.max(0, s.tol[k] - .0012 * dt);
  S.tox = Math.max(0, S.tox - .32 * dt);
  S.lungs = Math.max(0, S.lungs - .015 * dt); S.liver = Math.max(0, S.liver - .012 * dt);
  S.hunger = clamp(S.hunger - .065 * dt, 0, 100);
  if (S.hunger <= 0) S.health -= .18 * dt;
  if (S.tox > 85 && !fx.numb) S.health -= .07 * dt;
  if (S.liver > 35) S.health -= .03 * dt;
  if (S.health < HEALTH - S.liver && S.hunger > 35 && S.tox < 50) S.health += .44 * dt;
  if (S.health < 50) fx.vig = (fx.vig || 0) + .3;
  G.staminaMax = STAMINA - Math.min(45, S.lungs) * 1.6;
  G.fx = fx; G.tags = tags;
  G.heart = Math.max(clamp((S.tox - 55) / 45), clamp((tags.wired - .2)), S.health < 40 ? .7 : 0);
  G.smoked = Math.max(0, (G.smoked || 0) - dt);
  if (S.tox >= 100 || S.health <= 0) G.api.blackout(S.tox >= 100 ? 'You overdid it and blacked out.' : 'You collapsed.');
}
