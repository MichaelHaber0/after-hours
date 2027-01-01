/* Fist fights. Ordinary people go down, the police sometimes do, and the strange ones never do. */
import { G, V, clamp } from './util.js';
import { height } from './world.js';
import { comeBack } from './npc.js';

const KO = 2.8, DEAD = 90, LIE = 9;   // a body stays for a few seconds, and they are back after a minute and a half
/* townspeople, police and the people behind counters can die. Anyone with a name of their own only gets knocked down. */
const MORTAL = ['walker', 'cop', 'clerk', 'cook', 'pharmacist', 'bartender', 'bouncer', 'guard', 'lifeguard', 'worker', 'camper', 'dj', 'inmate', 'audience'];
export const mortal = (n) => !n.kind && !n.named && !n.quest && !n.onTalk && MORTAL.includes(n.role);
const OW = ['Ow!', 'Hey!', 'What is your problem?!', 'My FACE.', 'Are you serious?', 'Oof.'];
const SQUARE_UP = ["Oh it's ON.", 'You picked the wrong one.', 'Come here!', 'Bet.'];
const LAUGH = ['Adorable.', 'That tickled.', 'Was that a punch?', 'My turn.', 'You should not have done that.', 'I felt nothing. You will not be able to say the same.'];

export function createFight({ player, hits, ui, audio, police, animals, net, bubble }) {
  let cool = 0, swing = 0, side = -1, ko = 0, pay = null, recent = [], clock = 0;
  const say = (list) => list[Math.floor(Math.random() * list.length)];
  const flash = document.createElement('div'); flash.id = 'hurt'; document.body.appendChild(flash);

  /* what is right in front of your fist: the nearest thing you are facing, with no wall in the way */
  function aim() {
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    let best = null, score = 1e9;
    const consider = (type, who, pos, size = 0) => {
      const dx = pos.x - player.pos.x, dz = pos.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d > 2.3 + size || Math.abs(pos.y - player.pos.y) > 1.6 || G.peace?.(pos.x, pos.z)) return;
      const dot = d ? (dx * fx + dz * fz) / d : 1; if (d > .7 + size && dot < .72) return;
      for (let k = .4; k < d - .5 - size; k += .4) { const x = player.pos.x + dx * k / d, z = player.pos.z + dz * k / d, h = height(x, z); if (hits(x, z, .05, h + 1.25, h + 1.45).length) return; }
      if (d - dot < score) { score = d - dot; best = { type, who }; }
    };
    for (const n of G.npcs) if (n.g.visible && !n.down) consider('npc', n, n.g.position);
    for (const f of G.foes || []) if (f.g.visible && !(f.down > 0)) consider('foe', f, f.g.position);
    for (const a of animals.list) if (a.g.visible && !a.air) consider('animal', a, a.g.position, a.b.r);
    for (const p of net.peers()) if (p.g.visible && !p.inside) consider('peer', p, p.g.position);
    for (const w of G.weirdos) if (w.g.visible && w.g.parent?.visible) consider('weirdo', w, w.g.position, .2);
    return best;
  }

  function hurt(from, damage, push = 3.5) {
    const S = G.s.stats; S.health = Math.max(Math.min(S.health, 8), S.health - damage);
    const dx = player.pos.x - from.x, dz = player.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    if (!G.driving && !player.seat) { player.vel.x += dx / d * push; player.vel.z += dz / d * push; player.shove = .18; }
    flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); audio.play('punch');
    clearTimeout(flash.timer); flash.timer = setTimeout(() => flash.classList.remove('on'), 140);
  }
  /* sent flying, then flat on your back for a moment */
  function knockout(from, line, damage = 12) {
    if (ko > 0) return;
    hurt(from, damage, 9); ko = KO; G.dancing = false;
    if (!G.driving && !player.seat) { player.vel.y = 5; player.grounded = false; }
    ui.toast(line);
  }

  function drop(n, time) {
    n.down = n.downFor = time; n.angry = n.scared = n.stagger = 0; n.chase = n.running = false; n.path = [];
    n.g.rotation.order = 'YXZ';
  }
  function die(n, line) {
    drop(n, DEAD); n.dead = true; n.busyHigh = false; if (line) bubble(n, line); audio.play('crash');
    police.crime('Murder', 25); ui.toast(`You killed ${n.name}.`); G.s.kills = (G.s.kills || 0) + 1;
  }
  function stand(n) {
    n.down = n.angry = n.scared = n.stagger = n.fighting = n.jab = n.spin = 0; n.hp = n.fate = n.taken = undefined; n.dead = n.gone = false;
    n.g.rotation.x = 0; n.body.rotation.x = 0; n.g.position.y = height(n.g.position.x, n.g.position.z);
  }

  function hitPerson(n) {
    const pos = n.g.position;
    if (n.kind) { /* the strange ones: you cannot win */
      n.spin = .45; bubble(n, say(LAUGH)); police.crime('Assault');
      pay = { from: pos, t: .4, line: `${n.name} folded you like a lawn chair. The weird ones always win.` };
      return;
    }
    n.stagger = .3;
    if (n.role === 'cop') {
      police.crime('Assaulting a police officer');
      /* decided when the scrap starts: most officers take you down, some can be beaten */
      if (n.fate === undefined) { n.fate = Math.random() < .4; n.taken = 0; n.next = .7; }
      n.taken++; n.fighting = 1.6; n.angry = 8;
      if (n.fate && n.taken >= 5) { die(n, 'Officer... down...'); ui.toast('Run before backup shows up.'); }
      else if (!n.fate && n.taken >= 4) { bubble(n, "That's enough!"); ui.toast(`${n.name} slammed you to the ground.`); police.bust('Fighting a police officer'); }
      else bubble(n, say(['Big mistake.', 'Stop resisting!', 'You want to do this?!', 'Assaulting an officer!']));
      return;
    }
    police.crime('Assault');
    const tough = n.role === 'bouncer' || n.role === 'guard';
    n.hp = (n.hp ?? (tough ? 5 : 3)) - 1;
    if (n.brave === undefined) n.brave = tough || Math.random() < .5;
    if (n.hp <= 0) { if (mortal(n)) die(n, say(['Tell my cat...', 'Ugh...', 'Not like this...'])); else { drop(n, 12); bubble(n, say(['I yield...', 'Okay. Okay.'])); audio.play('crash'); } }
    else if (n.brave) { if (!n.angry) { n.next = .8; bubble(n, say(SQUARE_UP)); } else bubble(n, say(OW)); n.angry = 7; }
    else { n.scared = 3.5; bubble(n, say(OW)); }
  }
  function hitAnimal(a) {
    police.crime('Assault');
    if (a.kind === 'bear' || a.kind === 'gorilla') {
      a.show = 1.8; if (a.b.cry) bubble(a, a.b.cry[0]); audio.play(a.b.sound);
      pay = { from: a.g.position, t: .35, line: `You punched a ${a.kind}. The ${a.kind} won.` };
    } else { bubble(a, a.kind === 'dog' ? 'Yelp!' : a.kind === 'cat' ? 'HSSSS!' : 'SQUAWK!'); audio.play(a.b.sound); animals.scare(a); }
  }

  function hitWeirdo(w) {
    police.crime('Assault'); bubble(w, say(LAUGH));
    pay = { from: w.g.position, t: .4, line: w.who === 'bear' ? `${w.name} did not even stand up. You did not either.` : w.who === 'bird' ? 'Pip is a bird. Pip won anyway.' : `${w.name} folded you. The weird ones always win.` };
  }

  /* hit by a pellet: nobody dies, they drop for a while and get back up */
  function shot(t, power) {
    const w = t.who;
    if (t.type === 'foe') return w.hit(power);
    if (t.type === 'weirdo' || w.kind && t.type === 'npc') { bubble(w, say(['Cute.', 'Ow. Just kidding.', 'I collect those.'])); return; }
    if (t.type === 'animal') { if (w.kind === 'bear' || w.kind === 'gorilla') bubble(w, 'GRRR.'); else animals.scare(w); audio.play(w.b.sound); return; }
    w.stagger = .3; w.hp = (w.hp ?? (w.role === 'cop' ? 4 : w.role === 'bouncer' || w.role === 'guard' ? 4 : 2)) - power;
    if (w.hp <= 0) { if (mortal(w)) die(w, say(['I am DOWN.', 'Not the jacket...', 'Tell my cat...'])); else { drop(w, 25); bubble(w, say(['I am DOWN.', 'Not the jacket...'])); } }
    else if (w.role === 'cop') { w.angry = 8; bubble(w, 'Drop the weapon!'); } else { w.scared = 4; bubble(w, say(OW)); }
  }
  /* everyone nearby hears it */
  function scatter(from, range = 20) {
    for (const n of G.npcs) if (n.role !== 'cop' && !n.kind && !(n.down > 0) && Math.hypot(n.g.position.x - from.x, n.g.position.z - from.z) < range) { n.scared = 4; n.angry = 0; }
  }
  function punch() {
    if (cool > 0 || ko > 0) return false;
    if (G.peace?.(player.pos.x, player.pos.z)) { cool = 1; ui.toast('No fighting here.'); return false; }
    cool = .4; swing = .3; side = -side; audio.play('swing');
    const t = aim(); if (!t) return true;
    audio.play('punch');
    if (t.type === 'npc') hitPerson(t.who);
    else if (t.type === 'animal') hitAnimal(t.who);
    else if (t.type === 'weirdo') hitWeirdo(t.who);
    else if (t.type === 'foe') t.who.hit(1);
    else { t.who.flinch = .3; net.punch(t.who.id); police.crime('Assault'); }
    return true;
  }
  /* another player landed one on you */
  function punched(from, weight = 1) {
    if (G.driving || G.shifted || !G.playing || G.blacked) return;
    const S = G.s.stats; S.health -= 14 * weight; if (S.health <= 0) { S.health = 0; G.api.blackout('You were killed.'); return; }
    if (ko > 0) return;
    recent = recent.filter((t) => clock - t < 8); for (let i = 0; i < weight; i++) recent.push(clock);
    if (recent.length >= 4) { recent = []; knockout(from, 'You got knocked out.', 0); } else hurt(from, 0);
  }
  /* a bullet hits harder than a fist */
  function struck(from, weight) {
    if (G.driving || G.shifted || !G.playing || G.blacked) return;
    const S = G.s.stats; S.health -= 35 * weight; if (S.health <= 0) { S.health = 0; G.api.blackout('You were shot dead.'); return; }
    hurt(from, 0);
  }

  function walk(n, tx, tz, speed, dt) {
    const p = n.g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1;
    const x = p.x + dx / d * speed * dt, z = p.z + dz / d * speed * dt, h = height(x, z);
    if (h < -.4 || hits(x, z, .25, h + .4, h + 1.7).length) return;
    p.set(x, h, z); n.g.rotation.y = Math.atan2(dx, dz);
    const w = clock * 10, [al, ar] = n.arms, [ll, lr] = n.legs; ll.rotation.x = Math.sin(w) * .6; lr.rotation.x = -ll.rotation.x; al.rotation.x = -ll.rotation.x; ar.rotation.x = ll.rotation.x;
  }

  /* runs after the crowd has been posed, so it can override what it needs to */
  function update(dt, t) {
    clock = t; cool = Math.max(0, cool - dt); swing = Math.max(0, swing - dt); ko = Math.max(0, ko - dt);
    if (pay && (pay.t -= dt) <= 0) { const p = pay; pay = null; knockout(p.from, p.line); }
    for (const n of G.npcs) {
      const p = n.g.position;
      if (n.spin > 0) { n.spin -= dt; n.g.rotation.y += dt * 14; }
      if (n.down > 0) {
        n.down -= dt;
        if (n.dead) {
          n.gone = DEAD - n.down > LIE;
          if (n.down <= 0) { if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 25) { n.down = 5; continue; } comeBack(n, player.pos); stand(n); continue; }
        } else if (n.down <= 0) { stand(n); continue; }
        const k = Math.min(1, (n.downFor - n.down) * 5, n.dead ? 1 : n.down * 2);
        n.g.rotation.x = -Math.PI / 2 * k; p.y = height(p.x, p.z) + .2 * k;
        n.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * 1.3 * k)); n.legs.forEach((l) => (l.rotation.x = 0));
        continue;
      }
      const dx = player.pos.x - p.x, dz = player.pos.z - p.z, d = Math.hypot(dx, dz);
      if (n.fighting > 0) n.fighting -= dt;
      if (n.scared > 0) { n.scared -= dt; if (!n.fixed) walk(n, p.x - dx, p.z - dz, 2.6, dt); }
      if (n.angry > 0) {
        n.angry -= dt; if (d > 9) n.angry = 0;
        const cop = n.role === 'cop';
        if (d < 7) n.g.rotation.y = Math.atan2(dx, dz);
        if (!cop && !n.fixed && d > 1.3 && d < 7) walk(n, player.pos.x, player.pos.z, 2.8, dt);
        /* guard up, then jab */
        n.arms[0].rotation.set(-1.1, 0, .25); n.arms[1].rotation.set(-1.1, 0, -.25);
        if (d < (n.fixed ? 2.4 : 2) && ko <= 0 && !G.shifted && !G.driving) { if ((n.next -= dt) <= 0) { n.next = cop ? 1.05 : 1.35; n.jab = .3; hurt(p, cop ? 5 : 4); } }
        if (n.angry <= 0) { n.angry = 0; n.next = 0; }
      }
      if (n.jab > 0) { n.jab -= dt; n.arms[1].rotation.x = -1.1 - Math.sin(Math.PI * clamp(n.jab / .3)) * .7; }
      if (n.stagger > 0) { n.stagger -= dt; n.body.rotation.x = -.4 * Math.sin(Math.PI * clamp(n.stagger / .3)); } else if (n.body.rotation.x) n.body.rotation.x = 0;
    }
  }
  function reset() { ko = cool = swing = 0; pay = null; recent = []; G.npcs.forEach(stand); }

  return {
    /* just the arm, for fights that keep their own score */
    swingArm() { if (cool > 0) return; cool = .4; swing = .3; side = -side; audio.play('swing'); },
    punch, punched, struck, knockout, update, reset, shot, scatter,
    wipeout: (damage) => knockout(V(player.pos.x + Math.sin(player.yaw), player.pos.y, player.pos.z + Math.cos(player.yaw)), 'You wiped out on the Scoot.', damage),
    get ko() { return ko; },
    lowBlow: (from, line) => knockout(from, line, 6),
    /* 0 standing, 1 flat on the floor */
    get floored() { return ko > 0 ? Math.min(1, (KO - ko) * 3.5, ko / .6) : 0; },
    /* how far through a swing each fist is */
    get swing() { return swing > 0 ? Math.sin(Math.PI * (1 - swing / .3)) : 0; },
    get side() { return side; },
  };
}
