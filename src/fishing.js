/* Fishing: cast into the lake or the sea, wait for the bite, then hold to reel without snapping the line. */
import * as THREE from 'three';
import { G, V, rr, clamp } from './util.js';
import { height, LAKE } from './world.js';
import { COAST } from './coast.js';
import { ITEM } from './catalog.js';
import { give } from './sim.js';

/* [id, weight, fight] */
const FISH = {
  lake: [['minnow', 26, .15], ['bluegill', 30, .25], ['bass', 20, .45], ['catfish', 11, .6], ['glowfish', 5, .55], ['oldboot', 7, .1], ['goldfishy', 1, .85]],
  sea: [['mackerel', 34, .3], ['salmon', 25, .5], ['tuna', 14, .65], ['swordfish', 7, .75], ['shark', 4, .85], ['minnow', 8, .15], ['oldboot', 6, .1], ['goldfishy', 2, .85]],
};
export function waterAt(x, z) {
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 1 && height(x, z) < -.55) return 'lake';
  if (x <= 315 && height(x, z) < -.4 && (x > 155 || (z < COAST.z - 3 && z > -503))) return 'sea';
  return null;
}
const pickFish = (kind) => { let n = rr(0, FISH[kind].reduce((a, f) => a + f[1], 0)); return FISH[kind].find((f) => (n -= f[1]) <= 0) || FISH[kind][0]; };

export function createFishing({ scene, camera, player, ui, audio, keys, save, ready }) {
  let cast = null, held = false;
  const bobber = new THREE.Group();
  for (const [y, color] of [[.05, '#e0262c'], [-.05, '#f4f4f4']]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color, toneMapped: false })); m.position.y = y; bobber.add(m); }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.008, .022, 1.5, 6).translate(0, .75, 0), new THREE.MeshStandardMaterial({ color: '#6b3f22', roughness: .6 }));
  const lineGeo = new THREE.BufferGeometry().setFromPoints([V(), V()]);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#e8eef5', transparent: true, opacity: .7 }));
  line.frustumCulled = false;
  for (const o of [bobber, rod, line]) { o.visible = false; scene.add(o); }

  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:50%;bottom:19%;transform:translateX(-50%);width:min(320px,86vw);display:none;z-index:30;background:rgba(10,14,22,.86);border:1px solid #3a4a66;border-radius:10px;padding:10px;font:600 13px system-ui;color:#e8eef5;text-align:center;user-select:none;touch-action:none';
  panel.innerHTML = '<div></div><p style="margin:6px 0 2px;font-weight:400">Catch</p><p style="height:8px;background:#222c40;margin:0;border-radius:4px"><i style="display:block;height:8px;width:0;background:#48d07a;border-radius:4px"></i></p><p style="margin:6px 0 2px;font-weight:400">Line strain</p><p style="height:8px;background:#222c40;margin:0;border-radius:4px"><i style="display:block;height:8px;width:0;background:#ffb02e;border-radius:4px"></i></p><button style="margin-top:8px;width:100%;padding:12px;font:700 14px system-ui;border-radius:8px;border:0;background:#2f7fd4;color:#fff;touch-action:none">HOLD TO REEL (or hold E / mouse)</button>';
  document.body.appendChild(panel);
  const [title, , bar1, , bar2, button] = panel.children;
  button.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(true); });
  addEventListener('pointerdown', (e) => { if (cast && e.pointerType !== 'touch') press(true); });
  addEventListener('pointerup', () => (held = false));
  addEventListener('pointercancel', () => (held = false));

  /* is there water a few steps ahead of you? */
  function spot() {
    if (cast || !ready() || waterAt(player.pos.x, player.pos.z) && player.pos.y < -.9) return null;
    const dx = -Math.sin(player.yaw), dz = -Math.cos(player.yaw);
    for (let d = 7; d >= 3; d -= 1) { const x = player.pos.x + dx * d, z = player.pos.z + dz * d, kind = waterAt(x, z); if (kind) return { x, z, kind }; }
    return null;
  }
  function start(s) {
    if (cast || !s) return;
    audio.init(); audio.play('pickup');
    cast = { ...s, state: 'fly', t: 0, from: { x: player.pos.x, z: player.pos.z }, y: s.kind === 'lake' ? -.42 : -.3, p: .3, q: 0, surge: 0, next: 0 };
    bobber.visible = rod.visible = line.visible = true;
  }
  function end(message) {
    cast = null; held = false; bobber.visible = rod.visible = line.visible = false; panel.style.display = 'none';
    if (message) ui.toast(message);
  }
  /* a tap: hooks a biting fish, or pulls the line back in */
  function press(hold = false) {
    if (!cast) return false;
    held = hold;
    if (cast.state === 'bite') { cast.state = 'reel'; cast.t = 0; audio.play('pickup'); }
    else if (cast.state === 'wait' && cast.t > .6) end('You reel in an empty hook.');
    return true;
  }

  function update(dt, t) {
    if (!cast) return;
    const c = cast;
    if (!ready() || Math.hypot(player.pos.x - c.from.x, player.pos.z - c.from.z) > 1.4) return end('You pull the line in.');
    c.t += dt;
    let bx = c.x, by = c.y, bz = c.z;
    if (c.state === 'fly') {
      const k = clamp(c.t / .6, 0, 1); bx = c.from.x + (c.x - c.from.x) * k; bz = c.from.z + (c.z - c.from.z) * k; by = player.pos.y + 1.6 + (c.y - player.pos.y - 1.6) * k + Math.sin(k * Math.PI) * 1.4;
      if (k >= 1) { c.state = 'wait'; c.t = 0; c.next = rr(2.5, 8); audio.play('drink'); }
    } else if (c.state === 'wait') {
      by += Math.sin(t * 2.2) * .02;
      if (c.t >= c.next) { c.state = 'bite'; c.t = 0; c.fish = pickFish(c.kind); audio.play('cash'); ui.toast('A BITE! Click or press E!'); }
    } else if (c.state === 'bite') {
      by -= .12 + Math.sin(t * 22) * .06;
      if (c.t > 1.5) { c.state = 'wait'; c.t = 0; c.next = rr(2, 7); ui.toast('It got away. Wait for another.'); }
    } else {
      const strength = c.fish[2], reeling = held || keys.KeyE;
      if ((c.surge -= dt) < -rr(1, 2.6)) c.surge = strength * rr(.5, .9);
      const pull = c.surge > 0 ? 1 : 0;
      if (reeling) { c.p += dt * (.3 - strength * .13); c.q += dt * (.24 + strength * .3 + pull * .55); }
      else { c.q -= dt * .8; c.p -= dt * (.025 + strength * .05 + pull * .05); }
      c.q = clamp(c.q, 0, 1.05);
      bx += Math.sin(t * 7) * .25 * strength; bz += Math.cos(t * 5) * .25 * strength; by -= .08;
      title.textContent = pull ? 'IT IS PULLING! Let go!' : 'Reel it in!'; title.style.color = pull ? '#ff7a5a' : '#e8eef5';
      bar1.firstChild.style.width = clamp(c.p, 0, 1) * 100 + '%'; bar2.firstChild.style.width = clamp(c.q, 0, 1) * 100 + '%';
      if (c.q >= 1) { audio.play('no'); return end('SNAP. The line broke.'); }
      if (c.p <= 0) return end('It slipped the hook.');
      if (c.p >= 1) {
        const it = ITEM[c.fish[0]];
        give(it.id); G.s.fished = (G.s.fished || 0) + 1; save(); audio.play('cash');
        return end(`You caught: ${it.name}${it.id === 'oldboot' ? '. Lovely.' : ` (worth $${it.price}). Sell it at a deli.`}`);
      }
    }
    panel.style.display = c.state === 'reel' ? 'block' : 'none';
    bobber.position.set(bx, by, bz);
    const q = camera.quaternion, tip = V(.38, .02, -1.25).applyQuaternion(q).add(camera.position), grip = V(.42, -.55, -.55).applyQuaternion(q).add(camera.position);
    rod.position.copy(grip); rod.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(grip).normalize()); rod.scale.y = tip.distanceTo(grip) / 1.5;
    lineGeo.setFromPoints([tip, bobber.position]);
  }
  return { update, spot, start, press, end, get active() { return !!cast; }, get state() { return cast?.state; }, get cast() { return cast; } };
}
