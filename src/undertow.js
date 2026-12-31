/* Under the bed in the woods shack there is an escalator. The hint is "Jacob". Nothing down there
   needs to be taken: the place itself bends what you see for as long as you stay. */
import * as THREE from 'three';
import { G, V, rr, pick, Frame, textPlane } from './util.js';

export const UNDER = { x: -1400, z: -535 };
const HALF = 14.5, CODE = '0000';
const CABIN = new Frame(-205, 0, -42, Math.PI / 2);
/* one mood after another, each fading into the next */
const WARPS = [
  { swirl: .55, hue: .8 }, { ripple: .8, chr: .7 }, { fish: .9, neon: .5 }, { slice: .6, hue: 1 },
  { melt: .8, trail: .8 }, { mirror: .8, hue: .6 }, { liquid: .8, rings: .5 }, { stretch: .8, bleed: .7 },
];
const EVERY = 8;

export function createUndertow({ scene, player: P, ui, audio, travel, save }) {
  /* ----- the shack end ----- */
  const top = new THREE.Group(); top.position.copy(CABIN.p(-2.5, 0, .1)); top.rotation.y = Math.PI / 2; scene.add(top);
  const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2).rotateX(-Math.PI / 2), flat('#07030f')); hole.position.y = .145; top.add(hole);
  const topSteps = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.3, .05, .26), flat('#9aa4b4')); top.add(s); topSteps.push(s); }
  for (const x of [-.75, .75]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(.1, .14, 2.3), flat('#2b2f38')); rail.position.set(x, .75, 0); rail.rotation.x = -.16; top.add(rail); for (const z of [-.9, .9]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.08, .75, .08), flat('#8892a2')); post.position.set(x, .38, z); top.add(post); } }
  const glow = new THREE.Mesh(new THREE.TorusGeometry(.95, .035, 6, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).scale(.85, 1, 1.25), flat('#b05cff')); glow.position.y = .16; top.add(glow);
  let grown = G.s?.jacob ? 1 : 0;
  top.visible = false;

  const pad = () => {
    let typed = '';
    const draw = (note = 'Scratched into the wood: "Jacob".') => {
      ui.show('keypad', `<div class="panel small"><header><h2>Under the bed</h2><button data-close>Close</button></header><div class="body"><p class="muted">${note}</p>
        <div class="pin">${[0, 1, 2, 3].map((i) => `<i>${typed[i] ?? '·'}</i>`).join('')}</div>
        <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div></div></div>`);
      const root = document.querySelector('#modal');
      root.querySelector('[data-close]').onclick = () => ui.close();
      root.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
        const k = b.dataset.k; audio.play('click');
        if (k === '⌫') typed = typed.slice(0, -1);
        else if (k !== 'OK') typed = (typed + k).slice(0, 4);
        if (k === 'OK' || typed.length === 4) {
          if (typed === CODE) { G.s.jacob = true; save(); ui.close(); audio.play('robot'); ui.toast('CLUNK… whirrrr. An escalator slides out from under the bed.'); return; }
          typed = ''; audio.play('no'); return draw('BZZT. Wrong. The bed creaks at you.');
        }
        draw(note);
      }));
    };
    draw();
  };
  CABIN.use(-2.5, .7, -.7, () => (G.s?.jacob ? 'Ride the escalator down' : 'Check under the bed'), () => {
    if (!G.s.jacob) return pad();
    travel(UNDER.x, UNDER.z + 10, 0, 'The escalator goes down… and down… and sideways…');
  }, 2.6);

  /* ----- the other end ----- */
  const room = new THREE.Group(); room.position.set(UNDER.x, 0, UNDER.z); room.visible = false; scene.add(room);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); room.add(o); return o; };
  const world = new Frame(UNDER.x, 0, UNDER.z);
  for (const s of [-1, 1]) { world.solid(0, 4, s * HALF, HALF * 2, 8, .4); world.solid(s * HALF, 4, 0, .4, 8, HALF * 2); }

  const stripes = (a, b, n) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect((i * 256) / n, (j * 256) / n, 256 / n + 1, 256 / n + 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const floorTex = stripes('#ff2fa8', '#1a0b33', 8), wallTex = stripes('#12f2d0', '#2a1050', 4); floorTex.repeat.set(3, 3); wallTex.repeat.set(6, 2);
  const floor = add(new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2), flat('#ffffff', { map: floorTex }), 0, .02, 0);
  const wallMat = flat('#ffffff', { map: wallTex, side: THREE.DoubleSide });
  for (const [x, z, ry] of [[0, -HALF, 0], [0, HALF, Math.PI], [-HALF, 0, Math.PI / 2], [HALF, 0, -Math.PI / 2]]) add(new THREE.PlaneGeometry(HALF * 2, 8).rotateY(ry), wallMat, x, 4, z);
  add(new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(Math.PI / 2), flat('#0b0418'), 0, 8, 0);
  const rings = Array.from({ length: 6 }, (_, i) => add(new THREE.TorusGeometry(2.6 + i * .15, .09, 8, 40), flat('#fff'), 0, 3, -13 + i * 1.3));
  const pillars = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2, p = add(new THREE.CylinderGeometry(.35, .5, 8, 12), flat('#fff'), Math.cos(a) * 9, 4, Math.sin(a) * 9); world.solid(Math.cos(a) * 9, 1.5, Math.sin(a) * 9, .9, 3, .9); return p; });
  const shapes = Array.from({ length: 26 }, (_, i) => {
    const geo = [new THREE.IcosahedronGeometry(.45), new THREE.TorusKnotGeometry(.32, .1, 48, 8), new THREE.OctahedronGeometry(.5), new THREE.BoxGeometry(.6, .6, .6)][i % 4];
    const o = add(geo, flat('#fff', { wireframe: i % 3 === 0 }), rr(-12, 12), rr(2.4, 6.8), rr(-12, 12)); o.userData.y = o.position.y; return o;
  });
  const white = flat('#fdfdfd'), black = flat('#08060c');
  const eyes = [[-HALF + .6, 4.5, -5], [HALF - .6, 3.8, 4], [5, 5.6, -HALF + .6], [-6, 3.2, -HALF + .6]].map(([x, y, z]) => {
    const e = new THREE.Group(); e.position.set(x, y, z); room.add(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(.75, 20, 14), white));
    const iris = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 10), flat('#8a2be2')); iris.position.z = .52; e.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8), black); pupil.position.z = .8; e.add(pupil);
    return e;
  });
  const fish = Array.from({ length: 9 }, (_, i) => {
    const f = new THREE.Group(), m = flat(pick(['#ffd23f', '#ff6b3d', '#59d0ff', '#8aff5a']));
    const body = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8).scale(1.7, 1, .5), m), tail = new THREE.Mesh(new THREE.ConeGeometry(.26, .4, 4).rotateZ(-Math.PI / 2), m);
    tail.position.x = -.65; f.add(body, tail); room.add(f); f.userData = { r: 4 + i * .9, y: 1.8 + (i % 4) * 1.1, s: (i % 2 ? 1 : -1) * rr(.2, .5), a: i * 1.7, tail }; return f;
  });
  const title = textPlane('THE UNDERTOW', { w: 9, h: 1.4, color: '#ffffff' }); title.position.set(0, 6.6, -HALF + .3); room.add(title);
  const jacob = textPlane('jacob was here', { w: 4, h: .6, color: '#ffd23f', font: 'italic 110px Georgia' }); jacob.position.set(-HALF + .3, 1.6, 8); jacob.rotation.y = Math.PI / 2; room.add(jacob);
  /* the way back, and something he left behind */
  const up = [];
  for (let i = 0; i < 12; i++) up.push(add(new THREE.BoxGeometry(1.6, .12, .5), flat('#c9d2e3'), 0, 0, 0));
  world.use(0, 1, 11.6, 'Ride the escalator back up', () => travel(-204, -39.5, Math.PI / 2, 'Up you go. The woods smell very normal.'), 2.8);
  const bag = add(new THREE.SphereGeometry(.45, 14, 10).scale(1, .85, 1), flat('#6b4a2a'), -11.5, .4, -11.5);
  world.use(-11.5, .8, -11.5, "Open Jacob's sack", () => {
    if (G.s.jacobSack) return ui.toast('Empty now. Just a note: "told you".');
    G.s.jacobSack = true; G.s.cash += 200; audio.play('cash'); save(); ui.toast('$200 and a note: "you actually came down here? legend. — Jacob"');
  }, 2.6);
  world.light(0, 5, 0, '#c58bff', 18, 24);
  G.places.push({ name: 'The Undertow', x0: UNDER.x - HALF, x1: UNDER.x + HALF, z0: UNDER.z - HALF, z1: UNDER.z + HALF, secret: true });

  let inside = 0, noise = 6;
  const col = new THREE.Color(), hue = (m, h, l = .58) => m.color.copy(col.setHSL(h % 1, 1, l));

  function update(dt, t) {
    /* the shack end: grows out of the floor once it has been unlocked */
    const near = Math.hypot(P.pos.x + 205, P.pos.z + 42) < 45;
    top.visible = near && !!G.s?.jacob;
    if (top.visible) {
      grown = Math.min(1, grown + dt * .6); top.scale.set(1, grown, Math.max(.02, grown));
      topSteps.forEach((s, i) => { const k = (i / 7 + t * .22) % 1; s.position.set(0, .7 - k * .55, -.95 + k * 1.9); });
    } else if (!G.s?.jacob) grown = 0;

    const down = Math.abs(P.pos.x - UNDER.x) < HALF && Math.abs(P.pos.z - UNDER.z) < HALF;
    room.visible = down;
    if (!down) { if (inside) { inside = 0; G.probes.undertow = null; } return; }
    inside += dt;
    const i = Math.floor(inside / EVERY), f = Math.min(1, (inside % EVERY) / 1.6), a = WARPS[(i + WARPS.length - 1) % WARPS.length], b = WARPS[i % WARPS.length], fx = {};
    for (const n in a) fx[n] = a[n] * (i ? 1 - f : 0);
    for (const n in b) fx[n] = (fx[n] || 0) + b[n] * f;
    G.probes.undertow = fx;
    if ((noise -= dt) <= 0) { noise = rr(6, 11); audio.play(pick(['abstract', 'robot', 'quack', 'laugh'])); }

    floorTex.offset.set(t * .03, Math.sin(t * .4) * .2); wallTex.offset.set(-t * .05, t * .02);
    hue(floor.material, t * .05, .8); hue(wallMat, t * .08 + .4, .75);
    rings.forEach((r, k) => { r.rotation.z = t * (k % 2 ? .7 : -.5); r.scale.setScalar(1 + .12 * Math.sin(t * 2 + k)); hue(r.material, t * .2 + k / 6); });
    pillars.forEach((p, k) => { const s = 1 + .35 * Math.sin(t * 1.7 + k * 1.3); p.scale.set(s, 1, s); hue(p.material, k / 8 - t * .1, .45); });
    shapes.forEach((o, k) => { o.rotation.x += dt * (.4 + (k % 5) * .2); o.rotation.y += dt * .7; o.position.y = o.userData.y + Math.sin(t * 1.4 + k) * .5; hue(o.material, k / 26 + t * .15); });
    const eye = V(P.pos.x - UNDER.x, 1.6, P.pos.z - UNDER.z);
    eyes.forEach((e, k) => { e.lookAt(eye.x + UNDER.x, eye.y, eye.z + UNDER.z); e.scale.y = Math.sin(t * .8 + k * 2) > .97 ? .12 : 1; });
    fish.forEach((o) => { const u = o.userData; u.a += dt * u.s; o.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(t * 2 + u.a) * .3, Math.sin(u.a) * u.r); o.rotation.y = -u.a - Math.sign(u.s) * Math.PI / 2; u.tail.rotation.y = Math.sin(t * 9 + u.a) * .5; });
    up.forEach((s, k) => { const u = (k / 12 + t * .12) % 1; s.position.set(0, .1 + u * 4.6, 12 + u * 2.3); });
    title.position.x = Math.sin(t * .7) * 1.5; bag.rotation.y = t; bag.position.y = .45 + Math.abs(Math.sin(t * 2)) * .25;
  }

  return { update, pad };
}
