/* The three Gulag arenas: 140 metres square, off the edge of the map, each with its own floor, sky and nonsense.
   Everything is mirrored through the middle so neither side starts with the better half. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, textPlane } from './util.js';
import { creature } from './creatures.js';

export const HALF = 70;
export const MAPS = {
  gut: { name: 'The Gut', blurb: 'breathing cave, acid, a very large eye', x: -1015, z: -300 },
  laser: { name: 'Laser Fever', blurb: 'neon city, sweeping beams, portals', x: -1015, z: 0 },
  void: { name: 'Candy Void', blurb: 'bounce pads, islands, the moon is watching', x: -1015, z: 300 },
};

const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o });
const seeded = (n) => () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647);

const VERT = 'varying vec3 p; varying vec2 v; void main(){ p = position; v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const HSV = 'vec3 hsv(float h,float s,float v){ vec3 k = clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); return v*mix(vec3(1.),k,s); }';
const FLOOR = {
  gut: 'float a = sin(q.x*.21 + sin(q.y*.17 + t*.6)*3.) + sin(q.y*.23 + sin(q.x*.13 - t*.5)*3.); float vein = smoothstep(.16,.0,abs(a)); vec3 c = mix(vec3(.13,.05,.11), vec3(.3,.09,.2), .5+.5*sin(a*3.)); c += vec3(.9,.15,.45)*vein*(.55+.45*sin(t*2.+length(q)*.2));',
  laser: 'vec2 g = abs(fract(q/5.)-.5); float line = smoothstep(.455,.5,max(g.x,g.y)); float wave = .5+.5*sin(length(q)*.22 - t*3.); vec3 c = vec3(.015,.012,.045) + hsv(fract(length(q)*.006 - t*.05), .85, 1.)*line*(.35+.65*wave);',
  void: 'vec2 w = q + vec2(sin(q.y*.09+t),cos(q.x*.09+t*.8))*3.5; float k = mod(floor(w.x/7.)+floor(w.y/7.),2.); vec3 c = mix(hsv(fract(.9+length(q)*.002+t*.02), .7, .7), hsv(fract(.68+t*.02), .65, .32), k);',
};
const SKY = {
  gut: 'float a = atan(d.z,d.x), h = d.y; float s = sin(a*7. + sin(h*9.+t*.7)*2.5 + t*.3) * sin(h*14. - t*.9 + sin(a*3.)*2.); vec3 c = mix(vec3(.07,.01,.07), vec3(.36,.04,.2), .5+.5*s); c += vec3(.2,.5,.3)*smoothstep(.85,1.,s);',
  laser: 'float a = atan(d.z,d.x), h = d.y; float r = fract(h*5. - t*.25 + sin(a*5.+t)*.08); float bar = smoothstep(.08,.0,abs(r-.5)); float beam = smoothstep(.985,1.,sin(a*11.+t*.8+h*4.)); vec3 c = vec3(.01,.0,.05) + hsv(fract(a/6.283+t*.04), .9, 1.)*(bar*.55+beam*.45)*smoothstep(1.,.1,h);',
  void: 'float a = atan(d.z,d.x), h = d.y; float s = sin(a*3. + h*11. - t*.6 + sin(a*8.+h*6.+t*.4)); vec3 c = mix(hsv(fract(.78+h*.25+t*.015), .75, .55), hsv(fract(.52+h*.2), .7, .7), smoothstep(-.3,.3,s)); c += vec3(1.)*step(.997, fract(sin(dot(floor(d.xz*90.+d.y*40.), vec2(12.9,78.2)))*43758.5));',
};
const shader = (body, floor, time, side) => new THREE.ShaderMaterial({
  uniforms: { t: time }, side, vertexShader: VERT, fog: false,
  fragmentShader: `uniform float t; varying vec3 p; varying vec2 v; ${HSV} void main(){ ${floor ? 'vec2 q = p.xz;' : 'vec3 d = normalize(p);'} ${body} gl_FragColor = vec4(c, 1.); }`,
});

export function buildArena(key, scene, addSolid) {
  const spec = MAPS[key], g = new THREE.Group(), rand = seeded({ gut: 991, laser: 4242, void: 777 }[key]);
  g.position.set(spec.x, 0, spec.z); g.visible = false; scene.add(g);
  const time = { value: 0 }, A = { key, spec, g, time, boxes: [], pads: [], pools: [], portals: [], beams: [], spin: [], bob: [], watchers: [], spots: [], guns: [] };
  const bins = new Map();
  /* static scenery is merged by material, so a huge map costs a handful of draw calls */
  const put = (geo, m, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const q = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const c = geo.index ? geo.toNonIndexed() : geo.clone(); c.applyMatrix4(q);
    (bins.get(m) || bins.set(m, []).get(m)).push(c);
  };
  const loose = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const solid = (x, y, z, w, h, d) => {
    const c = { x0: spec.x + x - w / 2, x1: spec.x + x + w / 2, y0: y - h / 2, y1: y + h / 2, z0: spec.z + z - d / 2, z1: spec.z + z + d / 2 };
    addSolid(c); A.boxes.push(c);
  };
  const box = (x, y, z, w, h, d, m) => { put(new THREE.BoxGeometry(w, h, d), m, x, y, z); solid(x, y, z, w, h, d); };
  const both = (fn) => { fn(1); fn(-1); };

  const theme = {
    gut: { rock: std('#6a3d5c', { flatShading: true }), top: std('#8d4a6e'), trim: flat('#ff4f9a'), accent: flat('#7dffb0') },
    laser: { rock: std('#1b1940', { roughness: .5 }), top: std('#27245a'), trim: flat('#22ffe0'), accent: flat('#ff2fa8') },
    void: { rock: std('#b4508f'), top: std('#3f9fc4'), trim: flat('#fff36b'), accent: flat('#ff6ad5') },
  }[key];
  const { rock, top, trim, accent } = theme;

  /* floor, sky and the wall round it all */
  const floor = loose(new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2), shader(FLOOR[key], true, time, THREE.FrontSide), 0, .03, 0);
  floor.renderOrder = -1;
  loose(new THREE.SphereGeometry(190, 40, 24), shader(SKY[key], false, time, THREE.BackSide), 0, 0, 0);
  for (const s of [-1, 1]) {
    box(0, 5, s * (HALF + .5), HALF * 2 + 2, 10, 1, rock); box(s * (HALF + .5), 5, 0, 1, 10, HALF * 2, rock);
    put(new THREE.BoxGeometry(HALF * 2, .25, .3), trim, 0, 10.1, s * HALF); put(new THREE.BoxGeometry(.3, .25, HALF * 2), trim, s * HALF, 10.1, 0);
    put(new THREE.BoxGeometry(HALF * 2, .15, .2), accent, 0, 1.2, s * (HALF - .05)); put(new THREE.BoxGeometry(.2, .15, HALF * 2), accent, s * (HALF - .05), 1.2, 0);
  }

  /* the middle: a two storey ziggurat you can walk up, with something at the top worth fighting over */
  const tiers = [[22, 1.4], [15, 2.8], [8, 4.2]];
  tiers.forEach(([w, h], i) => { box(0, h - .7, 0, w, 1.4, w, i % 2 ? top : rock); for (const s of [-1, 1]) { put(new THREE.BoxGeometry(w, .08, .14), trim, 0, h + .02, s * w / 2); put(new THREE.BoxGeometry(.14, .08, w), trim, s * w / 2, h + .02, 0); } });
  /* stairs up two opposite sides, a step is short enough to just walk up */
  both((s) => { for (let i = 0; i < 12; i++) { const h = (i + 1) * .35, x = s * (11 + (11 - i) * .55 + .28); box(x, h / 2, 0, .56, h, 5, top); } });
  A.spots.push([0, 4.2, 0]);
  A.guns.push(['noodle', 0, 4.2, 0]);

  /* bridges and towers in two corners each, reached by jump pad */
  const tower = (x, z, h) => both((s) => {
    const X = s * x, Z = s * z;
    box(X, h - .2, Z, 9, .4, 9, top);
    for (const dx of [-3.8, 3.8]) for (const dz of [-3.8, 3.8]) box(X + dx, (h - .4) / 2, Z + dz, .7, h - .4, .7, rock);
    for (const dz of [-4.4, 4.4]) box(X, h + .55, Z + dz, 9, 1.1, .2, rock);
    put(new THREE.BoxGeometry(9.1, .1, 9.1), trim, X, h - .42, Z);
    A.pads.push([X - s * 7.2, 0, Z]);
    A.spots.push([X, h, Z]);
  });
  tower(36, 38, 3.8); tower(48, -30, 3.2);

  /* cover: mirrored through the centre */
  const taken = [];
  const free = (x, z, r) => Math.hypot(x, z) > 24 + r && Math.abs(x) < HALF - 3 - r && Math.abs(z) < HALF - 3 - r && !(Math.abs(x) > HALF - 16 && Math.abs(z) < 16) &&
    !A.spots.some(([a, , b]) => Math.hypot(x - a, z - b) < 8 + r) && !A.pads.some(([a, , b]) => Math.hypot(x - a, z - b) < 3 + r) && !taken.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + r + 2.4);
  const scatter = (n, r, make) => {
    for (let i = 0; i < n; i++) {
      let x, z, tries = 0;
      do { x = 3 + rand() * (HALF - 6); z = (rand() - .5) * (HALF * 2 - 8); tries++; } while (tries < 80 && !(free(x, z, r) && free(-x, -z, r)));
      if (tries >= 80) continue;
      taken.push([x, z, r], [-x, -z, r]);
      const seed = i;
      both((s) => make(s * x, s * z, seed));
    }
  };
  const mush = ['#e0325a', '#9b3bd6', '#14b88a', '#ff8a2b'].map((c) => std(c, { emissive: c, emissiveIntensity: .25 }));
  const candy = ['#ff5fb4', '#ffd23f', '#58e0ff', '#a6ff6b'].map((c) => std(c, { roughness: .35 }));
  if (key === 'gut') {
    scatter(12, 3.2, (x, z, i) => {                      // giant mushrooms
      const h = 4 + (i % 3) * 1.6, r = 2.6 + (i % 4) * .4;
      put(new THREE.CylinderGeometry(.6, 1.1, h, 10), rock, x, h / 2, z); solid(x, h / 2, z, 1.7, h, 1.7);
      put(new THREE.SphereGeometry(r, 16, 8, 0, 7, 0, 1.55), mush[i % 4], x, h - .2, z);
      for (let k = 0; k < 6; k++) put(new THREE.SphereGeometry(.22, 8, 6), accent, x + Math.cos(k) * r * .7, h + r * .62, z + Math.sin(k) * r * .7);
    });
    scatter(22, 2.6, (x, z, i) => {                      // rock ribs to hide behind
      const w = i % 2 ? 4.5 : 1.6, d = i % 2 ? 1.6 : 4.5, h = 1.3 + (i % 4) * .55;
      box(x, h / 2, z, w, h, d, rock); put(new THREE.BoxGeometry(w + .1, .12, d + .1), i % 3 ? trim : accent, x, h + .02, z);
    });
    scatter(7, 4, (x, z) => { put(new THREE.CircleGeometry(3.6, 24).rotateX(-Math.PI / 2), flat('#7dff3a', { transparent: true, opacity: .8 }), x, .07, z); A.pools.push([x, z, 3.6]); });
  } else if (key === 'laser') {
    scatter(16, 4.5, (x, z, i) => {                      // neon blocks and L-walls
      const long = i % 2 === 0, w = long ? 8 : 1, d = long ? 1 : 8, h = i % 5 === 0 ? 3.4 : 2.3;
      box(x, h / 2, z, w, h, d, rock); put(new THREE.BoxGeometry(w + .1, .12, d + .1), i % 4 < 2 ? trim : accent, x, h + .02, z); put(new THREE.BoxGeometry(w + .05, .08, d + .05), i % 4 < 2 ? accent : trim, x, .5, z);
      if (i % 3 === 0) box(x + (long ? 3.5 : 2), h / 2, z + (long ? 2 : 3.5), long ? 1 : 3, h, long ? 3 : 1, rock);
    });
    scatter(10, 2, (x, z, i) => { const h = 7 + (i % 3) * 3; box(x, h / 2, z, 2.2, h, 2.2, rock); for (let k = 1; k < h; k += 1.6) put(new THREE.BoxGeometry(2.3, .1, 2.3), k % 3 < 1.5 ? trim : accent, x, k, z); });
    /* two beams that sweep round the middle; jump them or eat them */
    for (let i = 0; i < 2; i++) {
      const bar = new THREE.Group(), core = new THREE.Mesh(new THREE.BoxGeometry(20, .12, .16), flat('#ff1f5a')), glow = new THREE.Mesh(new THREE.BoxGeometry(20, .4, .45), flat('#ff1f5a', { transparent: true, opacity: .25, depthWrite: false }));
      core.position.x = glow.position.x = 26; bar.add(core, glow); bar.position.y = .55; bar.rotation.y = i * Math.PI; g.add(bar); A.beams.push({ bar, a: i * Math.PI, speed: .42, r0: 16, r1: 36 });
    }
    both((s) => A.portals.push({ at: [s * 56, s * 56], to: [s * 6, -s * 56] }));
  } else {
    scatter(14, 3, (x, z, i) => {                        // gumdrops and candy slabs
      if (i % 2) { const r = 1.5 + (i % 3) * .4; put(new THREE.SphereGeometry(r, 18, 12, 0, 7, 0, 1.6), candy[i % 4], x, 0, z); solid(x, r * .45, z, r * 1.5, r * .9, r * 1.5); }
      else { box(x, 1.1, z, 5, 2.2, 1.4, candy[i % 4]); put(new THREE.BoxGeometry(5.1, .15, 1.5), trim, x, 2.22, z); }
    });
    scatter(12, 1.6, (x, z, i) => {                      // lollipops
      const h = 4.5 + (i % 3); put(new THREE.CylinderGeometry(.22, .22, h, 8), std('#fff'), x, h / 2, z); solid(x, h / 2, z, .6, h, .6);
      put(new THREE.CylinderGeometry(1.7, 1.7, .5, 24), candy[(i + 1) % 4], x, h + 1.2, z, i, Math.PI / 2); put(new THREE.TorusGeometry(1.1, .18, 8, 24), candy[(i + 2) % 4], x, h + 1.2, z, i);
    });
    scatter(6, 4, (x, z, i) => {                         // floating islands you bounce up to
      const h = 3.4 + (i % 3) * .6;
      box(x, h - .25, z, 6, .5, 6, top); put(new THREE.ConeGeometry(3.4, 3, 6), rock, x, h - 2, z, 0, Math.PI);
      A.pads.push([x + 5 * Math.sign(x || 1), 0, z]);
    });
  }
  /* pads round the middle so the top is always a jump away */
  for (const [x, z] of [[0, 15], [0, -15]]) A.pads.push([x, 0, z]);
  const padMat = flat('#7cffef'), ringMat = flat('#ffffff', { transparent: true, opacity: .7 });
  for (const [x, , z] of A.pads) { put(new THREE.CylinderGeometry(1.25, 1.4, .16, 20), padMat, x, .09, z); put(new THREE.TorusGeometry(.75, .08, 6, 24), ringMat, x, .2, z, 0, Math.PI / 2); }
  for (const p of A.portals) {
    for (const [at, c] of [[p.at, '#ff9a2e'], [p.to, '#2fa8ff']]) {
      const ring = loose(new THREE.TorusGeometry(1.4, .16, 8, 32), flat(c), at[0], 1.6, at[1]); A.spin.push({ o: ring, y: 1.5, z: .7 });
      loose(new THREE.CircleGeometry(1.3, 24), flat(c, { transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }), at[0], 1.6, at[1]);
    }
  }

  /* places for loot, and two guns out on the flanks */
  both((s) => { A.spots.push([s * 30, 0, -s * 8], [s * 14, 0, s * 44], [s * 56, 0, -s * 56], [s * 60, 0, s * 20]); A.guns.push(['broom', s * 20, 0, -s * 26], ['soup', s * 48, 3.2, -s * 30]); });
  A.spots.push([0, 0, 30], [0, 0, -30]);

  /* the sky is busy */
  const junk = key === 'gut' ? [new THREE.ConeGeometry(.9, 5, 6).rotateX(Math.PI), new THREE.SphereGeometry(1.1, 12, 8), new THREE.OctahedronGeometry(1.2)]
    : key === 'laser' ? [new THREE.TorusGeometry(2.4, .14, 6, 30), new THREE.IcosahedronGeometry(1.6), new THREE.TorusKnotGeometry(1.2, .25, 60, 8)]
      : [new THREE.TorusGeometry(2, .8, 12, 24), new THREE.BoxGeometry(2.4, 2.4, 2.4), new THREE.ConeGeometry(1.4, 3, 5)];
  const junkMats = ['#2fffd0', '#ff2fa8', '#ffe066', '#b05cff'].map((c) => flat(c, { wireframe: key === 'laser' }));
  for (let i = 0; i < 54; i++) {
    const o = loose(junk[i % 3], junkMats[i % 4], (rand() - .5) * HALF * 1.9, 13 + rand() * 24, (rand() - .5) * HALF * 1.9);
    A.spin.push({ o, x: rand() - .5, y: rand() - .5, z: rand() - .5 }); A.bob.push({ o, y: o.position.y, p: rand() * 7, a: .5 + rand() * 1.5 });
  }
  /* giants looking over the wall */
  for (let i = 0; i < 8; i++) {
    const w = creature({ gut: ['eyeball', 'ghost', 'mushroom'], laser: ['tv', 'disco', 'alien'], void: ['eyeball', 'mushroom', 'alien'] }[key][i % 3]), a = i / 8 * Math.PI * 2 + .39;
    w.g.scale.setScalar(9); w.g.position.set(Math.cos(a) * (HALF + 9), 1, Math.sin(a) * (HALF + 9)); w.g.lookAt(spec.x, 1, spec.z); g.add(w.g); A.watchers.push(w);
  }
  /* the centrepiece hanging over the middle */
  const heart = new THREE.Group(); heart.position.set(0, 17, 0); g.add(heart); A.heart = heart;
  if (key === 'gut') {
    heart.add(new THREE.Mesh(new THREE.SphereGeometry(5, 28, 20), std('#f4ecec', { emissive: '#402030' })));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), flat('#35d07a')); iris.position.z = 4.95; const pupil = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), flat('#050505')); pupil.position.z = 5.02; heart.add(iris, pupil); A.eye = heart;
  } else if (key === 'laser') {
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(3 + i * 1.6, .18, 8, 64), junkMats[i]); r.rotation.x = i * .7; heart.add(r); A.spin.push({ o: r, x: .3 + i * .15, y: .5 - i * .1, z: 0 }); }
    heart.add(new THREE.Mesh(new THREE.IcosahedronGeometry(2, 1), flat('#ffffff', { wireframe: true })));
  } else {
    heart.add(new THREE.Mesh(new THREE.SphereGeometry(6, 28, 20), std('#fff6c9', { emissive: '#8a7a30' })));
    for (const s of [-2, 2]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.8, 12, 10), flat('#14102a')); e.position.set(s, 1.2, 5.6); heart.add(e); }
    const grin = new THREE.Mesh(new THREE.TorusGeometry(2.8, .35, 8, 32, Math.PI), flat('#14102a')); grin.rotation.z = Math.PI; grin.position.set(0, -.8, 5.5); heart.add(grin); A.eye = heart;
  }
  const title = textPlane(spec.name.toUpperCase(), { w: 46, h: 5, color: key === 'gut' ? '#ff9ad5' : key === 'laser' ? '#2fffd0' : '#fff36b' });
  for (const s of [-1, 1]) { const t = title.clone(); t.position.set(0, 14, s * (HALF - .4)); t.rotation.y = s > 0 ? Math.PI : 0; g.add(t); }

  for (const [m, list] of bins) { const mesh = new THREE.Mesh(mergeGeometries(list), m); g.add(mesh); list.forEach((x) => x.dispose()); }
  const frame = (x, y, z, color, intensity, range) => G.lights.push({ pos: new THREE.Vector3(spec.x + x, y, spec.z + z), color, intensity, range });
  const glow = { gut: ['#ff7ac4', '#7dffb0'], laser: ['#22ffe0', '#ff2fa8'], void: ['#fff0a0', '#ff9ae0'] }[key];
  frame(0, 11, 0, '#ffffff', 40, 40);
  for (const x of [-42, 42]) for (const z of [-42, 0, 42]) frame(x, 9, z, glow[(x > 0) ^ (z === 0) ? 1 : 0], 30, 38);
  G.places.push({ name: spec.name, x0: spec.x - HALF, x1: spec.x + HALF, z0: spec.z - HALF, z1: spec.z + HALF, secret: true });
  return A;
}

/* things that move: beams, rubbish in the sky, the watchers, the eye */
export function animateArena(A, dt, t, look) {
  A.time.value = t % 1000;
  for (const s of A.spin) { s.o.rotation.x += (s.x || 0) * dt; s.o.rotation.y += (s.y || 0) * dt; s.o.rotation.z += (s.z || 0) * dt; }
  for (const b of A.bob) b.o.position.y = b.y + Math.sin(t * .8 + b.p) * b.a;
  A.watchers.forEach((w, i) => { w.anim?.(t); w.g.position.y = 1 + Math.sin(t * .7 + i * 2) * 2.5; });
  if (A.eye && look) { A.eye.lookAt(look); } else A.heart.rotation.y += dt * .5;
  A.heart.position.y = 17 + Math.sin(t * .9) * 1.4;
  for (const b of A.beams) { b.a += b.speed * dt; b.bar.rotation.y = b.a; }
}
