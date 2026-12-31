/* Passing things hand to hand: to the person in front of you (real or not), and locals who ask for some. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { ITEM } from './catalog.js';
import { model } from './models.js';
import { take, give } from './sim.js';

const ASKS = {
  smoke: ['Yo, lemme get a puff of that {x}.', 'You gonna hog that {x}?', 'Spare a hit? Just one.'],
  vape: ['Yo, lemme get a rip.', 'Can I hit that {x}? One rip.', 'Pass the {x}, don\'t be like that.'],
  drink: ['Lemme get a sip of that {x}.', 'Is that {x}? Share.'],
  other: ['Got one of those {x} for me?', 'Yo, let me get some of that {x}.', 'What is that? {x}? Gimme.'],
};
const WEED = ['Ohhh. That is the good one.', 'My eyes feel... warm.', 'Why is the sidewalk so interesting?', 'I love you, man. Who are you?'];
const WILD = ['THE COLORS!', 'I can hear the streetlights!', 'Oh. Oh no. Oh YES.', 'My knees are on vacation!'];
const THANKS = ['Good looks.', 'You\'re a real one.', 'Appreciate you.', 'Ahh. Needed that.'];

/* what can be handed to a local: things you consume, but not guns or lunch */
const shareable = (it) => it && !it.keep && it.use && it.use !== 'gun' && it.cat !== 'Food & Drink';

export function createSocial({ player, ui, audio, police, net, bubble, puff, geek, onCampus, busy }) {
  let next = 6, asker = null, gifted = 0, seq = 0;
  const smokers = [], pending = new Map();
  const held = () => { const id = G.s.held; return id && G.s.inv[id] ? ITEM[id] : null; };
  const front = (pos, reach) => {
    const dx = pos.x - player.pos.x, dz = pos.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d > reach || Math.abs(pos.y - player.pos.y) > 1.8) return -1;
    return d < .8 ? 1 : (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d;
  };
  const free = (n) => n.g.visible && !n.kind && n.role !== 'cop' && n.role !== 'audience' && !(n.down > 0) && !(n.angry > 0) && !(n.scared > 0) && !n.busyHigh;

  /* who would get it if you passed right now */
  function recipient() {
    let best = null, score = .55;
    for (const p of net.peers()) if (p.g.visible) { const s = front(p.g.position, 3.5) + .2; if (s > score) { score = s; best = { peer: p }; } }
    for (const q of G.takers || []) if (q.g.visible) { const s = front(q.g.position, 3.2) + .1; if (s > score) { score = s; best = { taker: q }; } }
    if (asker && front(asker.n.g.position, 4) > .2 && !best?.taker) return best || { npc: asker.n };
    for (const n of G.npcs) if (free(n)) { const s = front(n.g.position, 3); if (s > score) { score = s; best = { npc: n }; } }
    return best;
  }

  function stopAsking() { if (!asker) return; asker.n.talking = false; asker = null; }

  /* one rip off something with charges, or the whole thing */
  function useUp(it) {
    const slot = G.s.inv[it.id];
    if (it.charges) { slot.left = (slot.left ?? it.charges) - 1; if (slot.left <= 0) take(it.id); } else take(it.id);
  }

  function toNpc(n, it) {
    if (!shareable(it)) return ui.toast(it.use === 'gun' ? '"Keep that away from me."' : '"Nah, I\'m good."');
    if (onCampus(n.g.position.x, n.g.position.z)) return ui.toast('Campus is substance-free. Not here.');
    if (G.shul && G.inShul?.(n.g.position.x, n.g.position.z) && it.cat !== 'Alcohol') return ui.toast('Not in the shul.');
    useUp(it);
    stopAsking();
    n.busyHigh = true; n.talking = true;
    const m = model(it); m.scale.multiplyScalar(1.15); m.position.set(0, -.66, .08); n.arms[1].add(m);
    smokers.push({ n, it, m, t: 0, puff: .9 });
    audio.play(it.use === 'vape' ? 'vape' : it.use === 'smoke' ? 'lighter' : 'drink');
    ui.toast(`You passed the ${it.name} to ${n.name}.`);
    if (['Cannabis', 'Mystery', 'Opioids', 'Salvia'].includes(it.cat)) police.crime('Passing drugs in front of an officer');
  }

  function toPlayer(p, it) {
    const slot = G.s.inv[it.id], left = it.charges ? slot.left ?? it.charges : 0, n = ++seq;
    take(it.id);
    net.sendTo(p.id, { k: 'gift', id: it.id, left, n });
    pending.set(n, { id: it.id, left, t: 4, name: p.name });
    audio.play('pickup'); ui.toast(`You passed the ${it.name} to ${p.name}.`);
  }

  function receive(id, left) {
    const it = ITEM[id]; if (!it) return;
    const had = !!G.s.inv[id];
    give(id);
    if (it.charges && !had) G.s.inv[id].left = clamp(Math.round(left) || it.charges, 1, it.charges);
    if (!G.s.held || !G.s.inv[G.s.held]) G.s.held = id;
  }

  function pass() {
    if (busy()) return;
    const it = held();
    if (!it) return ui.toast('Nothing in your hand to pass.');
    if (it.keep) return ui.toast('The Big Nice stays with you. It insists.');
    const to = recipient();
    if (!to) return ui.toast('Nobody close enough to pass to. Face them.');
    if (to.taker) return shareable(it) ? to.taker.take(it, () => useUp(it)) : ui.toast('"Nah."');
    to.peer ? toPlayer(to.peer, it) : toNpc(to.npc, it);
  }

  function onNet(from, d) {
    const p = net.peers().find((q) => q.id === from);
    if (d?.k === 'gift') {
      const now = performance.now();
      if (p && ITEM[d.id] && now - gifted > 500 && p.g.position.distanceTo(player.pos) < 8) {
        gifted = now; receive(d.id, d.left); audio.play('pickup'); ui.toast(`${p.name} passed you ${ITEM[d.id].name}.`); net.sendTo(from, { k: 'got', n: d.n });
      }
      return true;
    }
    if (d?.k === 'got') { pending.delete(d.n); return true; }
    return false;
  }

  function update(dt, t) {
    /* nobody took it: it comes back to you */
    for (const [n, q] of pending) if ((q.t -= dt) <= 0) { pending.delete(n); receive(q.id, q.left); ui.toast(`${q.name} didn't take it. It's back in your pocket.`); }

    const it = held();
    if (asker) {
      const n = asker.n, d = Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z);
      asker.t -= dt;
      if (!shareable(it) || d > 9 || asker.t <= 0 || n.down > 0 || n.angry > 0 || n.scared > 0) { if (asker.t <= 0) bubble(n, pick(['Stingy.', 'Okay, wow.', 'Never mind then.'])); stopAsking(); }
      else { n.g.rotation.y = Math.atan2(player.pos.x - n.g.position.x, player.pos.z - n.g.position.z); n.arms[1].rotation.x = -1.1; }
    } else if (shareable(it) && !busy() && (next -= dt) <= 0) {
      next = 3;
      const near = G.npcs.filter((n) => free(n) && !n.talking && !n.chase && Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z) < 8 && !onCampus(n.g.position.x, n.g.position.z));
      if (near.length) {
        const n = pick(near); next = rr(22, 40); asker = { n, t: 14 }; n.talking = true;
        bubble(n, pick(ASKS[it.use] || ASKS.other).replace('{x}', it.name));
        ui.toast(`${n.name} is asking. Face them and press Q to pass.`);
      }
    }

    for (let i = smokers.length - 1; i >= 0; i--) {
      const s = smokers[i], n = s.n; s.t += dt;
      const k = .5 + .5 * Math.sin(s.t * 3);
      if (!(n.down > 0)) n.arms[1].rotation.set(-1.25 - k * .75, 0, -.32 - k * .12);
      if ((s.it.use === 'smoke' || s.it.use === 'vape') && n.g.visible && (s.puff -= dt) < 0) {
        s.puff = 1.3; const r = n.g.rotation.y; puff(V(n.g.position.x + Math.sin(r) * .25, n.g.position.y + 1.66, n.g.position.z + Math.cos(r) * .25), s.it.use === 'vape' ? 18 : 9, s.it.use === 'vape' ? '#e6eefc' : '#c4c1ba');
      }
      if (s.t > 4) {
        n.arms[1].remove(s.m); n.arms[1].rotation.set(0, 0, .06); smokers.splice(i, 1); n.busyHigh = false; n.talking = false;
        if (s.it.cat === 'Cannabis') { geek()?.redden(n, 120); bubble(n, pick(WEED)); }
        else if (s.it.cat === 'Mystery' || s.it.cat === 'Salvia') { n.jig = 12; geek()?.redden(n, 45); bubble(n, pick(WILD)); }
        else bubble(n, pick(THANKS));
      }
    }
    /* whoever got something strange dances it off */
    for (const n of G.npcs) if (n.jig > 0) {
      n.jig -= dt; if (n.down > 0 || !n.g.visible) continue;
      const b = t * 11 + n.phase, [al, ar] = n.arms;
      n.body.position.y = Math.abs(Math.sin(b / 2)) * .09; al.rotation.set(0, 0, -1.7 - Math.sin(b / 2) * .9); ar.rotation.set(0, 0, 1.7 + Math.sin(b / 2 + 2) * .9);
      if (n.jig <= 0) { al.rotation.set(0, 0, -.06); ar.rotation.set(0, 0, .06); }
    }
  }

  return { pass, update, onNet, recipient, shareable, asking: (n) => asker?.n === n, holdingShareable: () => shareable(held()) };
}
