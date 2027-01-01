/* The Portal Popper: choose a spot on the big map, then walk through the hole it opens. Our own gadget. */
import * as THREE from 'three';
import { G, V } from './util.js';
import { height } from './world.js';
import { inBounds } from './beyond.js';

export function createPortal({ scene, player, ui, audio, hits, teleport, ready }) {
  const swirl = document.createElement('canvas'); swirl.width = swirl.height = 256;
  { const x = swirl.getContext('2d'), g = x.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, '#fff6e0'); g.addColorStop(.3, '#ffb03a'); g.addColorStop(.7, '#d6338a'); g.addColorStop(1, '#3a1466'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 7;
    for (let arm = 0; arm < 5; arm++) { x.beginPath(); for (let k = 0; k < 60; k++) { const a = arm * 1.2566 + k * .09, r = 6 + k * 2; x[k ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.stroke(); } }
  const tex = new THREE.CanvasTexture(swirl); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false }), edge = new THREE.MeshBasicMaterial({ color: '#ff9a1f', toneMapped: false });
  function make() {
    const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), face), ring = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 8, 48), edge);
    g.add(disc, ring); g.disc = disc; g.visible = false; g.scale.set(.85, 1.2, 1); scene.add(g); return g;
  }
  const way = make(), out = make();
  let dest = null, life = 0, after = 0;
  const clear = (x, z) => !hits(x, z, .45, height(x, z) + .4, height(x, z) + 1.7).length;

  /* the nearest place to stand near where you tapped */
  function landing(x, z) {
    if (clear(x, z)) return [x, z];
    for (let r = .8; r <= 12; r += .8) for (let a = 0; a < 6.28; a += .5) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (clear(px, pz)) return [px, pz]; }
    return null;
  }
  function open(x, z) {
    if (!inBounds(x, z)) return ui.toast('The popper cannot reach out there.');
    if (G.places.some((p) => p.secret && !G.s.found.includes(p.name) && x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return ui.toast('Something is blocking that spot. Find it on foot first.');
    const to = landing(x, z);
    if (!to) return ui.toast('No room to come out there.');
    ui.close();
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), h = player.pos.y + 1;
    let d = .8; while (d < 2.8 && !hits(player.pos.x + fx * (d + .4), player.pos.z + fz * (d + .4), .2, h - .3, h + .3).length) d += .2;
    dest = to; life = 25; after = 0;
    way.position.set(player.pos.x + fx * d, player.pos.y + 1.25, player.pos.z + fz * d); way.rotation.y = player.yaw; way.visible = true; out.visible = false;
    audio.init(); audio.play('laser'); ui.toast('Portal open. Walk into it.');
  }
  const aim = () => { if (ready()) ui.map(open); };
  function update(dt, t) {
    for (const g of [way, out]) if (g.visible) { g.disc.rotation.z = -t * 3; g.scale.x = .85 + Math.sin(t * 9) * .03; }
    if (after > 0 && (after -= dt) <= 0) out.visible = false;
    if (!dest) return;
    if ((life -= dt) <= 0) { dest = null; way.visible = false; return; }
    if (!G.driving && !player.seat && Math.hypot(player.pos.x - way.position.x, player.pos.z - way.position.z) < .9 && Math.abs(player.pos.y + 1.25 - way.position.y) < 2) {
      const [x, z] = dest; dest = null; way.visible = false;
      teleport(x, z, player.yaw); audio.play('whoosh');
      out.position.set(x + Math.sin(player.yaw) * 1.3, height(x, z) + 1.25, z + Math.cos(player.yaw) * 1.3); out.rotation.y = player.yaw; out.visible = true; after = 3;
    }
  }
  return { aim, open, update, get isOpen() { return !!dest; }, way };
}
