/* A hidden clearing: two bears and a bird, very relaxed, round a fire. */
import * as THREE from 'three';
import { G, rr, pick, bake, mat, canvasTex, Frame } from './util.js';
import { ball, box, cyl, cone, mesh } from './creatures.js';
import { redEyes } from './cave.js';

export const CAMP = { x: -250, z: 112 };

function joint(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(.03, .018, .3, 8), mat('#efe6d2')); paper.rotation.x = Math.PI / 2; paper.position.z = .15; g.add(paper);
  const ember = new THREE.Mesh(new THREE.SphereGeometry(.034, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff6a1f', toneMapped: false })); ember.position.z = .31; g.add(ember);
  return { g, ember };
}
function sittingBear(c, belly) {
  const g = new THREE.Group(), upper = new THREE.Group(); g.add(upper);
  g.add(mesh([ball(.5, 0, .7, -.05, c, 1.05, .85, 1), ...[-1, 1].flatMap((s) => [cyl(.19, .16, .8, s * .3, .66, .42, c, 0, Math.PI / 2 - .18), cyl(.15, .14, .55, s * .32, .34, .86, c, 0, .12), ball(.18, s * .32, .1, .92, '#4a2d18', 1, .7, 1.4)])]));
  upper.add(mesh([ball(.5, 0, 1.15, -.1, c, 1, 1.25, .9), ball(.33, 0, 1.08, .2, belly, 1, 1.2, .5), ball(.36, 0, 1.95, .02, c), ball(.17, 0, 1.84, .32, '#c39a6b', 1, .8, 1.15), ball(.065, 0, 1.91, .5, '#111'), box(.14, .018, .02, 0, 1.76, .5, '#3a2010'),
    ...[-1, 1].flatMap((s) => [ball(.13, s * .28, 2.26, -.02, c, 1, 1, .55), ball(.07, s * .28, 2.26, .04, '#c39a6b', 1, 1, .4), ball(.098, s * .135, 2.04, .3, '#e58a86', 1, .72, .45), box(.16, .045, .05, s * .135, 2.1, .355, c, s * -.12)]),
    cyl(.14, .12, .62, -.52, 1.12, .2, c, -.35, -.5), ball(.14, -.62, .85, .38, '#4a2d18')]));
  redEyes(upper, 2.035, .352, .135, .058);
  const arm = new THREE.Group(); arm.position.set(.46, 1.45, .02); upper.add(arm);
  arm.add(mesh([cyl(.15, .12, .55, .05, -.2, .16, c, .12, -.7), ball(.14, .05, -.4, .36, '#4a2d18')]));
  const j = joint(arm, .03, -.34, .46);
  return { g, upper, arm, j };
}
function smokingBird() {
  const g = new THREE.Group(), upper = new THREE.Group(); g.add(upper);
  upper.add(mesh([ball(.2, 0, .3, 0, '#3f7fe0', 1, 1.15, 1.1), ball(.16, 0, .58, .06, '#3f7fe0'), cone(.055, .17, 0, .54, .26, '#f2a01c', 0, Math.PI / 2), ball(.15, 0, .27, .08, '#f4e9d0', .9, 1, 1), box(.16, .03, .3, 0, .22, -.3, '#1d3f80'), cyl(.012, .012, .14, -.07, .07, 0, '#f2a01c'), cyl(.012, .012, .14, .07, .07, 0, '#f2a01c'), box(.04, .26, .17, -.21, .3, 0, '#1d3f80', -.2), ...[0, 1, 2].map((i) => cone(.025, .14, (i - 1) * .045, .76, 0, '#1d3f80', (1 - i) * .3))]));
  redEyes(upper, .62, .2, .075, .042);
  const arm = new THREE.Group(); arm.position.set(.18, .38, .02); upper.add(arm);
  arm.add(mesh([box(.05, .22, .15, .03, -.06, .07, '#1d3f80', .3)]));
  const j = joint(arm, .03, -.1, .14);
  return { g, upper, arm, j };
}

export function buildCamp(scene) {
  const { x, z } = CAMP, log = mat('#5a3a22', { map: 'wood', rough: 1 }), end = mat('#c9a06a', { map: 'wood' });
  const logAt = (lx, lz, yaw, len, r = .3) => {
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(lx, r, lz);
    bake(new THREE.CylinderGeometry(r, r, len, 12).rotateZ(Math.PI / 2), log, m);
    for (const s of [-1, 1]) bake(new THREE.CircleGeometry(r * .92, 12).rotateY(s * Math.PI / 2).translate(s * (len / 2 + .005), 0, 0), end, m);
    const w = Math.abs(Math.cos(yaw)) * len + Math.abs(Math.sin(yaw)) * r * 2, d = Math.abs(Math.sin(yaw)) * len + Math.abs(Math.cos(yaw)) * r * 2;
    G.colliders.push({ x0: lx - w / 2, x1: lx + w / 2, z0: lz - d / 2, z1: lz + d / 2, y0: 0, y1: .6 });
  };
  logAt(x - 2.5, z, Math.PI / 2, 2.4); logAt(x, z - 2.5, 0, 2.4); logAt(x, z + 2.5, 0, 2.4);
  /* a stump for the bird */
  bake(new THREE.CylinderGeometry(.3, .38, .85, 10), log, new THREE.Matrix4().setPosition(x + 1.7, .42, z - 1.5));
  bake(new THREE.CircleGeometry(.29, 12).rotateX(-Math.PI / 2), end, new THREE.Matrix4().setPosition(x + 1.7, .852, z - 1.5));
  G.colliders.push({ x0: x + 1.4, x1: x + 2, z0: z - 1.8, z1: z - 1.2, y0: 0, y1: .85 });

  const live = new THREE.Group(); scene.add(live);
  const sit = (who, px, py, pz, name, lines) => {
    who.g.position.set(px, py, pz); who.g.rotation.y = Math.atan2(x - px, z - pz); live.add(who.g);
    return { ...who, name, lines, say: rr(1, 6), phase: rr(0, 6), puff: 0 };
  };
  const bears = [
    sit(sittingBear('#6a4326', '#8a623c'), x - 2.4, .02, z, 'Big Bruno', ['...duuude.', 'Hrrmph. Good batch.', 'Have you ever really looked at a paw?', 'The fire is talking again.']),
    sit(sittingBear('#3a2a20', '#5c4432'), x, .02, z - 2.4, 'Other Bruno', ['I ate a whole picnic.', 'Hrrr... what were we saying?', 'Honey. Think about honey.', 'My legs are very far away.']),
  ];
  const bird = sit(smokingBird(), x + 1.7, .85, z - 1.5, 'Pip', ['chirp... (heavy)', 'I forgot how to fly. It is fine.', 'South? Nah. Next year.']);
  const all = [...bears, bird];
  G.weirdos.push(...all.map((a) => ({ g: a.g, name: a.name, who: a === bird ? 'bird' : 'bear' })));
  const tex = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }, false);
  const smoke = Array.from({ length: 70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#cfd3d6', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return { s, t: 9, v: new THREE.Vector3() }; });
  let next = 0;
  const emit = (pos, vx, vy, vz, life, size) => { const p = smoke[next++ % smoke.length]; p.s.position.copy(pos); p.v.set(vx, vy, vz); p.t = 0; p.life = life; p.size = size; p.s.visible = true; };
  const tip = new THREE.Vector3(), fire = new THREE.Vector3(x, 1, z);
  let stack = 0;

  G.interact.push({ pos: new THREE.Vector3(x - 1.5, 1.2, z + .2), r: 2.4, label: () => 'Ask Big Bruno for a hit', act: () => G.api.bearHit() });
  G.api.seat(new Frame(x, 0, z), 0, 2.5, 0, .6);

  G.hooks.push((dt, t) => {
    const p = G.player?.pos; if (!p) return;
    const d = Math.hypot(p.x - x, p.z - z);
    live.visible = d < 90;
    /* the smoke above the trees is the only clue */
    if ((stack -= dt) < 0 && d < 130) { stack = .5; emit(fire, rr(-.15, .15) + .25, 1.5, rr(-.15, .15), 7, 1.6); }
    for (const q of smoke) {
      if (!q.s.visible) continue;
      q.t += dt; if (q.t > q.life) { q.s.visible = false; continue; }
      q.s.position.addScaledVector(q.v, dt); const u = q.t / q.life;
      q.s.scale.setScalar(.12 + u * q.size); q.s.material.opacity = .45 * Math.sin(Math.PI * Math.min(1, u * 1.1));
    }
    if (!live.visible) return;
    for (const a of all) {
      const cycle = (t * .16 + a.phase) % 1, draw = cycle < .35 ? Math.sin(Math.PI * cycle / .35) : 0;
      a.arm.rotation.set(-draw * .95, -draw * .65, -draw * (a === bird ? .5 : .28));
      a.upper.rotation.z = Math.sin(t * .6 + a.phase) * .05; a.upper.rotation.x = Math.sin(t * .4 + a.phase) * .04 - draw * .04;
      a.j.ember.scale.setScalar(1 + draw * .9);
      if (cycle > .35 && cycle < .52 && (a.puff -= dt) < 0) {
        a.puff = .11; const f = a.g.rotation.y, h = a === bird ? .58 : 1.86, r = a === bird ? .3 : .55;
        tip.set(a.g.position.x + Math.sin(f) * r, a.g.position.y + h, a.g.position.z + Math.cos(f) * r);
        emit(tip, Math.sin(f) * .35 + rr(-.08, .08), .3, Math.cos(f) * .35 + rr(-.08, .08), 2.6, a === bird ? .35 : .7);
      }
      a.j.g.getWorldPosition(tip);
      if (Math.random() < dt * 2.5) emit(tip, rr(-.04, .04), .35, rr(-.04, .04), 1.6, .15);
      if (d < 8 && (a.say -= dt) <= 0) { a.say = rr(7, 13); G.api.bubble?.({ g: a.g }, pick(a.lines)); }
    }
  });
}
