/* One hammer and one pair of web slingers in the whole world. The hammer has to be earned. */
import * as THREE from 'three';
import { G, V, rr } from './util.js';
import { height } from './world.js';
import { model } from './models.js';
import { ITEM } from './catalog.js';
import { give, take } from './sim.js';

export const HAMMER_AT = [-231.2, 64.8], WEBS_AT = [-150, 21.4, -85], BOX_AT = [112.4, 50.5];
const NAMES = { mjolnir: 'the hammer', webslingers: 'the web slingers' };

export function createRelics({ scene, camera, player, ui, audio, hits, net, fight, animals, bubble, save, peaceful }) {
  let owners = {}, clock = 0;
  const claim = (id, on) => net.relic(id, on);
  const taken = (id) => owners[id] && owners[id] !== net.id;
  const has = (id) => !!G.s.inv[id];

  /* ---------- the two hiding places ---------- */
  const stone = new THREE.MeshStandardMaterial({ color: '#6d7078', roughness: .95 }), glow = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  function shrine(id, x, y, z, color, scale) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.75, 0), stone); rock.position.y = .35; rock.scale.set(1.2, .8, 1.1); g.add(rock);
    const prize = model(ITEM[id]); prize.scale.multiplyScalar(scale); prize.position.y = .9; g.add(prize);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 9, 12, 1, true), glow(color)); beam.position.y = 4.8; g.add(beam);
    scene.add(g); return { g, prize, beam };
  }
  const hy = height(...HAMMER_AT);
  const hammer = shrine('mjolnir', HAMMER_AT[0], hy, HAMMER_AT[1], '#7fd0ff', 4);
  const webs = shrine('webslingers', WEBS_AT[0] + .8, WEBS_AT[1], WEBS_AT[2] + .8, '#ffffff', 3); webs.g.scale.setScalar(.6); webs.beam.visible = false;

  function obtain(id) {
    give(id); G.s.held = id; claim(id, 1); save(); audio.play('roar');
    ui.toast(id === 'mjolnir' ? 'YOU ARE WORTHY. Click to throw, F for lightning, hold Space to fly.' : 'Web slingers! Click or F to shoot a web and swing. Space lets go.');
  }
  const TRIALS = [['momo', 'Feed a hungry soul (bring Momo a fish)'], ['hob', 'Stand up to a thief (smack the Hob Monster until he drops it)'], ['tzedakah', 'Give $50 of charity at the Rabbi Mansour Shul']];
  function tryLift() {
    if (taken('mjolnir')) return ui.toast('The rock is empty. Somebody out there is holding the hammer.');
    const done = G.s.trials || {}, left = TRIALS.filter(([k]) => !done[k]);
    const sober = !G.s.active.length;
    if (!left.length && sober) return obtain('mjolnir');
    audio.play('no');
    ui.choice('The hammer does not budge', `You are not worthy... yet.<br><br>${TRIALS.map(([k, text]) => `${done[k] ? '✅' : '⬜'} ${text}`).join('<br>')}<br>${sober ? '✅' : '⬜'} Lift it with a clear head (nothing in your system)`, [['I will return', null]]);
  }
  G.interact.push({ pos: V(HAMMER_AT[0], hy + .9, HAMMER_AT[1]), r: 3.2, get off() { return has('mjolnir'); }, label: () => (taken('mjolnir') ? 'An empty rock' : 'Try to lift the hammer'), act: tryLift });
  G.interact.push({ pos: V(WEBS_AT[0] + .8, WEBS_AT[1] + .6, WEBS_AT[2] + .8), r: 2.6, get off() { return has('webslingers') || taken('webslingers'); }, label: () => 'Take the web slingers', act: () => obtain('webslingers') });

  /* the charity box by the shul door */
  { const g = new THREE.Group(), by = height(...BOX_AT); g.position.set(BOX_AT[0], by, BOX_AT[1]);
    const box = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: '#1f4fbf', metalness: .5, roughness: .35 })); box.position.y = 1.05;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .85, 10), new THREE.MeshStandardMaterial({ color: '#8a6a3a' })); post.position.y = .43;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(.2, .02, .05), new THREE.MeshBasicMaterial({ color: '#0a0a0a' })); slot.position.y = 1.26;
    g.add(box, post, slot); scene.add(g);
    G.interact.push({ pos: V(BOX_AT[0], by + 1.1, BOX_AT[1]), r: 2.4, label: () => 'Tzedakah box: put in $50', act: () => {
      if (G.s.cash < 50) return ui.toast('You need $50.');
      G.s.cash -= 50; audio.play('cash'); G.s.trials ||= {};
      ui.toast(G.s.trials.tzedakah ? 'Tizku l\'mitzvot.' : 'Tizku l\'mitzvot. Trial complete: you gave charity.'); G.s.trials.tzedakah = 1; save();
    } });
  }

  /* ---------- the hammer in your hand ---------- */
  const flying = model(ITEM.mjolnir); flying.scale.multiplyScalar(3.5); flying.visible = false; scene.add(flying);
  let thrown = null, cool = 0;
  const bolts = [], boltMat = new THREE.LineBasicMaterial({ color: '#cfeaff', toneMapped: false });
  const fwd = V();
  /* the first solid thing along your gaze */
  function aim(range) {
    camera.getWorldDirection(fwd);
    const o = camera.position;
    for (let k = .8; k < range; k += .4) {
      const x = o.x + fwd.x * k, y = o.y + fwd.y * k, z = o.z + fwd.z * k;
      if (y < height(x, z) || hits(x, z, .05, y - .05, y + .05).length) return { at: V(x, y, z), solid: true };
    }
    return { at: V(o.x + fwd.x * range, o.y + fwd.y * range, o.z + fwd.z * range), solid: false };
  }
  const targets = () => [...(G.foes || []).filter((f) => f.g.visible && !(f.down > 0)).map((f) => ['foe', f]), ...G.npcs.filter((n) => n.g.visible && !n.down && n.role !== 'audience').map((n) => ['npc', n]), ...animals.list.filter((a) => a.g.visible && !a.air).map((a) => ['animal', a])];
  const smack = (p, r, power) => { for (const [type, who] of targets()) if (who.g.position.distanceTo(p) < r && !peaceful(who.g.position.x, who.g.position.z)) fight.shot({ type, who }, power); };
  function throwHammer() {
    if (thrown || cool > 0) return;
    if (peaceful(player.pos.x, player.pos.z)) return ui.toast('Not here.');
    const a = aim(32); thrown = { from: camera.position.clone(), to: a.at, t: 0 }; flying.visible = true; audio.play('swing');
  }
  function lightning() {
    if (cool > 0) return;
    if (peaceful(player.pos.x, player.pos.z)) return ui.toast('Not here.');
    cool = 2.5; const p = aim(60).at; p.y = Math.max(height(p.x, p.z), p.y);
    const pts = [V(p.x, p.y + 45, p.z)];
    for (let i = 1; i < 12; i++) pts.push(V(p.x + rr(-1.6, 1.6), p.y + 45 * (1 - i / 12), p.z + rr(-1.6, 1.6)));
    pts.push(p.clone());
    for (let k = 0; k < 3; k++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((q, i) => (i && i < 12 ? V(q.x + rr(-.3, .3), q.y, q.z + rr(-.3, .3)) : q))), boltMat); scene.add(l); bolts.push({ l, t: .28 }); }
    const flash = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), glow('#cfeaff')); flash.material.opacity = .55; flash.position.copy(p); scene.add(flash); bolts.push({ l: flash, t: .2 });
    audio.play('shotgun'); audio.play('roar'); smack(p, 6, 4);
  }

  /* ---------- web slingers ---------- */
  const strand = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: '#ffffff' })); strand.visible = false; strand.frustumCulled = false; scene.add(strand);
  let web = null;
  function shootWeb() {
    if (web) { web = null; return; }
    const a = aim(65);
    for (const [type, who] of targets()) if (who.g.position.distanceTo(a.at) < 1.8 && !peaceful(who.g.position.x, who.g.position.z)) { fight.shot({ type, who }, 1); bubble(who, 'Ugh, sticky!'); }
    if (!a.solid) { audio.play('no'); return ui.toast('Nothing to stick to there. Aim at a wall, a tree or the ground.'); }
    web = { at: a.at, t: 0 }; audio.play('swing'); player.grounded = false;
  }
  /* called from the walking code, just before collisions */
  function move(dt, P, keys) {
    if (G.s.held === 'mjolnir' && has('mjolnir') && keys.Space) { P.vel.y = P.pos.y - height(P.pos.x, P.pos.z) > 40 ? 0 : 6.5; P.grounded = false; }
    if (!web) return;
    if (G.s.held !== 'webslingers' || (keys.Space && web.t > .25) || (web.t += dt) > 3.5) { web = null; return; }
    const to = web.at.clone().sub(V(P.pos.x, P.pos.y + 1.2, P.pos.z)), d = to.length();
    if (d < 1.8) { web = null; P.vel.y = 6; return; }
    to.multiplyScalar(Math.min(24, 8 + d) / d);
    P.vel.set(to.x, to.y + 1.5, to.z); P.grounded = false;
  }

  G.dropWeb = () => (web = null);
  const holding = () => { const id = G.s.held; return id && has(id) && (id === 'mjolnir' || id === 'webslingers') ? id : null; };
  function update(dt, t) {
    clock = t; cool = Math.max(0, cool - dt);
    hammer.prize.visible = hammer.beam.visible = !has('mjolnir') && !taken('mjolnir');
    webs.prize.visible = !has('webslingers') && !taken('webslingers');
    hammer.beam.rotation.y = t * .3; webs.prize.rotation.y = t;
    if (thrown) {
      thrown.t += dt / .9;
      const k = thrown.t < .5 ? thrown.t * 2 : Math.max(0, 2 - thrown.t * 2), back = camera.position;
      flying.position.lerpVectors(thrown.t < .5 ? thrown.from : back, thrown.to, k); flying.rotation.x += dt * 22;
      smack(flying.position.clone().setY(flying.position.y - 1), 1.7, 4);
      if (thrown.t >= 1) { thrown = null; flying.visible = false; audio.play('pickup'); }
    }
    for (let i = bolts.length - 1; i >= 0; i--) if ((bolts[i].t -= dt) <= 0) { scene.remove(bolts[i].l); bolts[i].l.geometry.dispose(); bolts.splice(i, 1); }
    strand.visible = !!web;
    if (web) strand.geometry.setFromPoints([V(.25, -.25, -.6).applyQuaternion(camera.quaternion).add(camera.position), web.at]);
  }
  /* the server says who is holding what; a relic that someone else now has leaves your bag */
  function sync(r) {
    owners = r || {};
    for (const id in NAMES) {
      if (!has(id)) continue;
      if (!owners[id]) claim(id, 1);
      else if (owners[id] !== net.id) { delete G.s.inv[id]; if (G.s.held === id) G.s.held = null; save(); ui.toast(`Somebody else is holding ${NAMES[id]} now. It went back to the world.`); }
    }
  }
  const marks = () => (has('mjolnir') || taken('mjolnir') || !G.s.trials ? [] : [{ x: HAMMER_AT[0], z: HAMMER_AT[1], ch: '🔨', color: '#7fd0ff', label: 'The hammer' }]);
  return { update, move, sync, marks, holding, throwHammer, lightning, shootWeb, tryLift, get webbing() { return !!web; }, get thrown() { return !!thrown; } };
}
