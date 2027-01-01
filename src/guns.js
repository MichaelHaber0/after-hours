/* Toy-town gunplay and stick-ups. Nobody dies: they go down for a while and get back up. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { ITEM } from './catalog.js';
import { height } from './world.js';

const STAFF = ['clerk', 'pharmacist', 'bartender', 'cook'];
const HOLD_UP = ['Okay! Okay! Take it!', 'Please, I have a hamster.', 'Not again...', 'The drawer sticks, hang on!'];

export function createGuns({ scene, handScene, camera, player, hits, ui, audio, police, animals, fight, net, bubble, onCampus, busy }) {
  const beams = {};
  let cool = 0, kick = 0, rob = null, clock = 0, sinceShot = 9;
  const tracers = [];
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(.028, 0), new THREE.MeshBasicMaterial({ color: '#ffd36a', toneMapped: false })); flash.visible = false; handScene.add(flash);
  const tracerMat = new THREE.LineBasicMaterial({ color: '#ffe9a0', toneMapped: false, transparent: true });
  const bar = document.createElement('div'); bar.id = 'robbar'; bar.innerHTML = '<span></span><i><u></u></i>'; document.body.appendChild(bar);
  const held = () => { const id = G.s.held; return id && G.s.inv[id] && ITEM[id].use === 'gun' ? ITEM[id] : null; };

  const fwd = new THREE.Vector3();
  /* the first thing along the line of the shot: a wall, or whoever is nearest to it */
  function trace(dir, gun) {
    const o = camera.position;
    let wall = gun.range;
    for (let k = .6; k < gun.range; k += .45) {
      const x = o.x + dir.x * k, y = o.y + dir.y * k, z = o.z + dir.z * k;
      if (y < height(x, z) || hits(x, z, .04, y - .05, y + .05).length) { wall = k; break; }
    }
    let best = null, at = wall;
    const consider = (type, who, pos, up, radius) => {
      const dx = pos.x - o.x, dy = pos.y + up - o.y, dz = pos.z - o.z, along = dx * dir.x + dy * dir.y + dz * dir.z;
      if (along < .3 || along >= at) return;
      const off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along));
      if (off < radius + along * gun.cone) { at = along; best = { type, who }; }
    };
    for (const n of G.npcs) if (n.g.visible && !n.down) consider('npc', n, n.g.position, 1.15, .5);
    for (const f of G.foes || []) if (f.g.visible && !(f.down > 0)) consider('foe', f, f.g.position, 1.15, .55);
    for (const a of animals.list) if (a.g.visible && !a.air) consider('animal', a, a.g.position, a.b.r * .8, a.b.r);
    for (const p of net.peers()) if (p.g.visible && !p.inside) consider('peer', p, p.g.position, 1.15, .55);
    for (const w of G.weirdos) if (w.g.visible && w.g.parent?.visible) consider('weirdo', w, w.g.position, 1, .6);
    return { target: best, dist: at };
  }

  function round(it) {
    const gun = it.gun;
    camera.getWorldDirection(fwd);
    const dir = fwd.clone(); dir.x += rr(-1, 1) * gun.cone * .35; dir.y += rr(-1, 1) * gun.cone * .25; dir.z += rr(-1, 1) * gun.cone * .35; dir.normalize();
    const { target, dist } = trace(dir, gun);
    const right = V(1, 0, 0).applyQuaternion(camera.quaternion);
    const from = camera.position.clone().addScaledVector(dir, .9).addScaledVector(right, .2); from.y -= .16;
    for (let i = 0; i < (gun.big ? 5 : 1); i++) {
      const to = camera.position.clone().addScaledVector(dir, Math.max(1, dist));
      if (gun.big) to.add(V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(dist * .06));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), gun.beam ? (beams[gun.beam] ||= new THREE.LineBasicMaterial({ color: gun.beam, toneMapped: false, transparent: true })) : tracerMat); scene.add(line); tracers.push({ line, t: gun.beam ? .12 : .07 });
    }
    kick = 1;
    if (!target) return;
    if (target.type === 'peer') { if (!onCampus(target.who.g.position.x, target.who.g.position.z)) { target.who.flinch = .3; net.sendTo(target.who.id, { k: 'shot', w: gun.power > 1 ? 2 : 1 }); } return; }
    if (target.type === 'npc' && onCampus(target.who.g.position.x, target.who.g.position.z)) return;
    fight.shot(target, gun.power);
  }

  let burst = 0, burstIn = 0;
  function shoot() {
    const it = held(); if (!it || cool > 0 || busy()) return false;
    if (onCampus(player.pos.x, player.pos.z)) { ui.toast('No weapons here.'); cool = 1; return false; }
    cool = it.gun.rate; sinceShot = 0;
    audio.init(); audio.play(it.gun.beam ? 'laser' : it.gun.big ? 'shotgun' : 'gun');
    round(it); burst = it.gun.shots - 1; burstIn = .07;
    fight.scatter(player.pos);
    police.crime('Firing a weapon', 40);
    return true;
  }

  /* ---------- stick-ups ---------- */
  const isStaff = (n) => n.fixed && !n.kind && !(n.down > 0) && (n.shop && !n.lines || STAFF.includes(n.role)) && !onCampus(n.g.position.x, n.g.position.z);
  function startRob(n) {
    const it = held(); if (!it || rob) return;
    if ((n.robbedUntil || 0) > clock) return ui.toast(`${n.name}: "The register is empty, you already got it!"`);
    rob = { n, t: 0 }; n.talking = true; bubble(n, pick(HOLD_UP)); ui.toast('Keep it on them...');
    police.alarm('Armed robbery');
  }
  function endRob() { if (!rob) return; rob.n.talking = false; rob.n.arms.forEach((a, i) => a.rotation.set(0, 0, i ? .06 : -.06)); rob = null; bar.style.display = 'none'; }

  function update(dt, t) {
    clock = t; cool = Math.max(0, cool - dt); kick = Math.max(0, kick - dt * 7); sinceShot += dt;
    if (burst > 0 && (burstIn -= dt) <= 0) { const it = held(); burst--; burstIn = .07; if (it) { audio.play('gun'); round(it); } else burst = 0; }
    for (let i = tracers.length - 1; i >= 0; i--) if ((tracers[i].t -= dt) <= 0) { scene.remove(tracers[i].line); tracers[i].line.geometry.dispose(); tracers.splice(i, 1); }
    flash.visible = sinceShot < .05 && !!held() && !G.driving;
    if (flash.visible) { flash.position.set(.175, -.085, -.55); flash.rotation.set(rr(0, 6), rr(0, 6), 0); flash.scale.setScalar(rr(.8, 1.5)); }
    if (rob) {
      const n = rob.n, d = Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z);
      if (!held() || d > 7 || n.down > 0 || busy()) { endRob(); ui.toast('The stick-up fell apart.'); return; }
      rob.t += dt; n.scared = 0; n.angry = 0;
      n.g.rotation.y = Math.atan2(player.pos.x - n.g.position.x, player.pos.z - n.g.position.z);
      n.arms[0].rotation.set(0, 0, -2.75); n.arms[1].rotation.set(0, 0, 2.75);
      const k = clamp(rob.t / 3.5, 0, 1);
      bar.style.display = 'block'; bar.firstChild.textContent = `Emptying the register… ${Math.round(k * 100)}%`; bar.querySelector('u').style.width = k * 100 + '%';
      if (k >= 1) {
        const cash = Math.round(rr(90, 260));
        G.s.cash += cash; n.robbedUntil = clock + 180; audio.play('cash'); bubble(n, 'That is everything!'); ui.toast(`You got $${cash}. Now run.`);
        endRob();
      }
    }
  }

  return { shoot, update, startRob, canRob: (n) => !!held() && !rob && isStaff(n), armed: () => !!held(), get kick() { return kick; }, get robbing() { return !!rob; } };
}
