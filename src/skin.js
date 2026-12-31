/* Very rarely, someone you know is standing over there. It is not them. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { figure } from './npc.js';
import { height } from './world.js';

const seeded = (n) => () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647);
const CALLS = ['yo come here', 'bro look at this', 'its me', 'come closer', 'why are you standing over there', 'i found something'];

function tag(name) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const x = c.getContext('2d');
  x.font = 'bold 30px system-ui'; const w = Math.min(316, x.measureText(name).width + 26);
  x.fillStyle = 'rgba(12,14,20,.9)'; x.beginPath(); x.roundRect((320 - w) / 2, 10, w, 44, 12); x.fill();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 160, 33, 300);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false, fog: false, alphaTest: .05 })); s.material.map.colorSpace = THREE.SRGBColorSpace; s.scale.set(2.5, .5, 1); s.position.y = 2.22; s.renderOrder = 20; return s;
}

export function createSkin({ scene, player: P, ui, audio, net, bubble, hits, inPocket, eaten, free }) {
  let S = null, wait = rr(420, 1100);
  const jaws = document.createElement('div'); jaws.id = 'jaws'; jaws.innerHTML = '<i></i><i></i>'; document.body.appendChild(jaws);

  /* somewhere out in front of you with room to stand */
  function spot() {
    for (let k = 0; k < 14; k++) {
      const a = P.yaw + rr(-.6, .6), d = rr(14, 22), x = P.pos.x - Math.sin(a) * d, z = P.pos.z - Math.cos(a) * d, y = height(x, z);
      if (!hits(x, z, .5, y + .2, y + 1.6).length && !inPocket(x, z)) return V(x, y, z);
    }
    return null;
  }
  function spawn() {
    const at = spot(); if (!at) return false;
    const others = net.peers(), who = others.length ? pick(others) : null;
    const f = figure('player', seeded((who ? who.seed : 3) + 7));
    const label = tag(who ? who.name : net.name || 'You'); f.g.add(label);
    f.g.position.copy(at); scene.add(f.g);
    const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff1500', toneMapped: false })); e.position.set(s * .07, 1.68, .17); e.visible = false; f.g.add(e); return e; });
    const fangs = new THREE.Group(); fangs.visible = false; f.g.add(fangs);
    const bone = new THREE.MeshBasicMaterial({ color: '#e9e2cf' });
    for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.022, .13, 5), bone); t.position.set(-.11 + (i % 4) * .075, i < 4 ? 1.57 : 1.46, .19); if (i < 4) t.rotation.z = Math.PI; fangs.add(t); }
    S = { f, at, label, eyes, fangs, t: 0, phase: 'wait', say: 1.5, dark: [] };
    return true;
  }
  function end() {
    if (!S) return;
    scene.remove(S.f.g); S = null; jaws.className = '';
    wait = rr(900, 2100);
  }

  function change() {
    S.phase = 'change'; S.t = 0; S.label.visible = false;
    audio.play('roar'); ui.toast('That is NOT them.');
    S.eyes.forEach((e) => (e.visible = true)); S.fangs.visible = true;
    const black = new THREE.MeshStandardMaterial({ color: '#0d0a09', roughness: 1 });
    S.f.g.traverse((o) => { if (o.isMesh && !S.eyes.includes(o) && o.parent !== S.fangs) S.dark.push([o, o.material]); });
    S.black = black;
  }

  function update(dt, clock) {
    if (!S) {
      if (net.status !== 'on' || !free()) return;
      if ((wait -= dt) <= 0 && !spawn()) wait = 20;
      return;
    }
    const g = S.f.g, dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz), [al, ar] = S.f.arms;
    S.t += dt;
    if (S.phase !== 'gulp') g.rotation.y = Math.atan2(dx, dz);
    if (S.phase === 'wait') {
      ar.rotation.set(0, 0, 2.5 + Math.sin(clock * 6) * .3);
      if ((S.say -= dt) <= 0 && d < 30) { S.say = rr(5, 9); bubble({ g }, pick(CALLS)); }
      if (d < 4.6) change();
      else if (S.t > 90 || d > 70 || !free()) end();
    } else if (S.phase === 'change') {
      const k = clamp(S.t / 2, 0, 1);
      if (S.t > .5) for (const [o] of S.dark) o.material = S.black;
      g.scale.set(1 + k * .25, 1 + k * .75, 1 + k * .25);
      g.position.x = S.at.x + rr(-.05, .05) * k; g.position.z = S.at.z + rr(-.05, .05) * k;
      al.rotation.set(-2.4 * k, 0, -.6 * k + rr(-.1, .1)); ar.rotation.set(-2.4 * k, 0, .6 * k + rr(-.1, .1));
      S.fangs.scale.setScalar(1 + k * .8); S.fangs.position.set(0, -1.2 * k, -.1 * k);
      if (S.t >= 2) { S.phase = 'lunge'; S.t = 0; audio.play('roar'); }
    } else if (S.phase === 'lunge') {
      const step = Math.min(d, 16 * dt);
      if (d > .01) { g.position.x += dx / d * step; g.position.z += dz / d * step; }
      if (d < 1.1 || S.t > .8) { S.phase = 'gulp'; S.t = 0; g.visible = false; jaws.className = 'on'; audio.play('crash'); }
    } else if (S.t > .9) {
      end(); eaten();
    }
  }

  return { update, cancel: end, spawn, get active() { return !!S; }, get state() { return S; }, set wait(v) { wait = v; } };
}
