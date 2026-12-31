/* The other places salvia can take you. Nothing here is real, least of all the geese. */
import * as THREE from 'three';
import { G, V, clamp, rr, pick } from './util.js';
import { height } from './world.js';
import { creature } from './creatures.js';

const LONG = 34;

function goose() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .8 }), white = m('#f4f4ee'), orange = m('#ff8c1a'), dark = m('#15151a'), red = m('#c1121f');
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); body.add(o); return o; };
  add(new THREE.SphereGeometry(.28, 14, 10).scale(.9, .85, 1.35), white, 0, .5, 0);
  add(new THREE.CylinderGeometry(.065, .09, .46, 8).rotateX(.25), white, 0, .83, .3);
  add(new THREE.SphereGeometry(.11, 12, 8), white, 0, 1.08, .37);
  add(new THREE.ConeGeometry(.055, .18, 8).rotateX(Math.PI / 2), orange, 0, 1.05, .52);
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(.02, 6, 4), dark, s * .075, 1.12, .44); add(new THREE.CylinderGeometry(.022, .022, .3, 6), orange, s * .1, .17, 0); add(new THREE.BoxGeometry(.1, .03, .17), orange, s * .1, .02, .06); }
  add(new THREE.ConeGeometry(.06, .3, 4).rotateX(Math.PI), red, 0, .62, .39); /* a tie: this is business */
  add(new THREE.TorusGeometry(.055, .008, 6, 14), dark, .075, 1.12, .45);
  add(new THREE.BoxGeometry(.22, .16, .06), m('#5a3a22'), .3, .42, .05);
  return { g, anim: (t) => { body.rotation.z = Math.sin(t * 9) * .09; } };
}
const make = (kind, size) => { const c = kind === 'goose' ? goose() : creature(kind); c.g.scale.setScalar(size); return c; };

export function createOdd({ scene, player: P, ui, audio, bubble }) {
  let cur = null, last = -1;
  const ahead = (d, side = 0) => { const x = P.pos.x - Math.sin(P.yaw) * d + Math.cos(P.yaw) * side, z = P.pos.z - Math.cos(P.yaw) * d - Math.sin(P.yaw) * side; return V(x, height(x, z), z); };
  const spawn = (kind, size, at) => { const c = make(kind, size); c.g.position.copy(at); scene.add(c.g); cur.props.push(c); return c; };
  const look = (c) => (c.g.rotation.y = Math.atan2(P.pos.x - c.g.position.x, P.pos.z - c.g.position.z));
  const say = (lines, who, every) => { if ((cur.say -= cur.dt) > 0) return; cur.say = every; const c = who || pick(cur.props); if (c) bubble({ g: c.g }, lines[cur.line++ % lines.length]); };

  const TRIPS = [
    { title: 'THE GOOSE AUDIT', intro: '🌀 A notice arrives. You are being audited. By geese.', fx: { hue: .35, chr: .4, rings: .3 },
      start() { for (let i = 0; i < 7; i++) spawn('goose', i ? rr(.9, 1.3) : 2.6, ahead(rr(3, 7), rr(-4, 4))); },
      run(t) {
        cur.props.forEach((c, i) => {
          const a = i * .9 + t * .25, r = i ? 2.2 + (i % 3) : 3.4, to = V(P.pos.x + Math.cos(a) * r, 0, P.pos.z + Math.sin(a) * r), p = c.g.position;
          p.x += (to.x - p.x) * Math.min(1, cur.dt * 1.6); p.z += (to.z - p.z) * Math.min(1, cur.dt * 1.6); p.y = height(p.x, p.z); look(c); c.anim(t + i);
        });
        say(['HONK. Where is the receipt for that sandwich?', 'You claimed a horse as a dependent.', 'Line 4: "vibes". Explain the vibes.', 'HONK HONK. This is Gerald. Gerald is very disappointed.', 'Did you or did you not declare the bread?', 'My supervisor is a bigger goose.', 'Sir this is a tax matter. Stop petting me.'], null, 2.6);
      }, end: 'The geese find you guilty of being "a bit much" and leave.' },
    { title: 'YOU ARE ENORMOUS', intro: '🌀 You keep standing up. And up. And up.', fx: { giant: 1, wob: .2, hue: .2 },
      start() { for (let i = 0; i < 6; i++) spawn(pick(['pickle', 'toaster', 'banana']), .5, ahead(rr(4, 10), rr(-6, 6))); },
      run(t) {
        cur.props.forEach((c, i) => { const p = c.g.position; p.x += Math.sin(t * .9 + i * 2) * cur.dt * 2.4; p.z += Math.cos(t * .7 + i) * cur.dt * 2.4; p.y = height(p.x, p.z) + Math.abs(Math.sin(t * 8 + i)) * .15; look(c); c.anim?.(t); });
        if ((cur.boom -= cur.dt) <= 0) { cur.boom = rr(2, 4); audio.play('crash'); }
        say(['YOU STEPPED ON MY COUSIN', 'I pay rent on that building!!', 'Please. I just waxed the town.', 'Is it going to eat the post office?', 'Somebody call a bigger guy.', 'Your shoe has its own weather.'], null, 2.4);
      }, end: 'You shrink back. Several small citizens are writing to their mayor.' },
    { title: 'RAINING APPLIANCES', intro: '🌀 The forecast said light toasters.', fx: { melt: .35, fish: .35, hue: .5 },
      start() { for (let i = 0; i < 16; i++) { const c = spawn(pick(['toaster', 'tv', 'banana', 'moon', 'pickle', 'cactus', 'eyeball']), rr(.5, 1.5), ahead(rr(-10, 16), rr(-12, 12))); c.g.position.y += rr(4, 26); c.v = rr(0, 3); } },
      run(t) {
        cur.props.forEach((c, i) => {
          c.v += cur.dt * 7; const p = c.g.position; p.y -= c.v * cur.dt; c.g.rotation.x += cur.dt * (i % 3); c.g.rotation.z += cur.dt * ((i % 5) - 2) * .6;
          const floor = height(p.x, p.z);
          if (p.y < floor) { p.y = floor; if (c.v > 5) c.v = -c.v * .55; else { p.copy(ahead(rr(-10, 16), rr(-12, 12))); p.y += rr(16, 28); c.v = 0; } }
        });
        say(['wheeeeee', 'tell my family I was a good blender', 'INCOMING', 'i was not built for this', 'boing.'], null, 1.8);
      }, end: 'The sky apologises and closes up.' },
    { title: 'THE TOASTER CHOIR', intro: '🌀 You hear humming. It is coming for you, in harmony.', fx: { swirl: .28, rings: .6, hue: .6, sat: .5 },
      start() { for (let i = 0; i < 10; i++) spawn('toaster', i === 0 ? 1.7 : .85, ahead(5, 0)); },
      run(t) {
        cur.props.forEach((c, i) => {
          if (i === 0) { c.g.position.copy(ahead(4.6)); c.g.position.y += .2 + Math.abs(Math.sin(t * 3)) * .25; look(c); return; }
          const a = i / 9 * Math.PI * 2 + t * .35, x = P.pos.x + Math.cos(a) * 3.6, z = P.pos.z + Math.sin(a) * 3.6;
          c.g.position.set(x, height(x, z) + Math.max(0, Math.sin(t * 4 + i * .7)) * .8, z); look(c); c.g.rotation.z = Math.sin(t * 4 + i) * .2; c.anim?.(t);
        });
        if ((cur.boom -= cur.dt) <= 0) { cur.boom = .9; audio.play(pick(['robot', 'quack', 'quack'])); }
        say(['🎵 TOAAAAST 🎵', '🎵 the bread goes down 🎵', '🎵 the bread comes up 🎵', '🎵 nobody asks the toaster 🎵', '🎵 laaa-GUETTE 🎵', 'sing with us, soft one'], null, 1.3);
      }, end: 'The choir takes a bow and pops out of existence. Smells like breakfast.' },
    { title: 'WHO WANTS TO BE A CHAIR', intro: '🌀 Applause. Bright lights. You are a contestant.', fx: { neon: .25, chr: .5, hue: .4 },
      start() { spawn('tv', 2.1, ahead(4)); spawn('disco', 1.2, ahead(5.5, -3)); spawn('eyeball', 1.2, ahead(5.5, 3)); cur.q = 0; cur.ask = 3; cur.score = 0; audio.play('laugh'); },
      run(t) {
        const [host, a, b] = cur.props;
        host.g.position.y = height(host.g.position.x, host.g.position.z) + Math.abs(Math.sin(t * 3)) * .15; look(host); look(a); look(b); a.anim?.(t); b.anim?.(t);
        const Q = [
          ['What is the capital of Tuesday?', ['Soup', 'The letter Q', 'My cousin Darren'], 'CORRECT! Nobody has ever been this correct.'],
          ['How many legs does a feeling have?', ['Four, but shy', 'One big one', 'I left it in the car'], 'WRONG! The answer was "moist". You win a moist.'],
          ['FINAL QUESTION. Are you a chair?', ['No', 'Absolutely not', 'Please, no'], 'CONGRATULATIONS! You are now legally a chair.'],
        ];
        if (cur.q < Q.length && (cur.ask -= cur.dt) <= 0 && !ui.open) {
          const [q, options, verdict] = Q[cur.q++]; cur.ask = 7;
          ui.choice('TV-HEAD HOST', `"${q}"`, options.map((o) => [o, () => { audio.play('laugh'); ui.toast(`"${verdict}"`); }]));
        }
        say(['WOW', 'the audience is one eyeball', 'we will be right back after this nap', 'PHONE A SPOON!', 'no pressure. some pressure. all the pressure.'], host, 4);
      }, end: 'The show is cancelled mid-sentence. You keep the chair.' },
  ];

  /* starts one that is not the one you had last time */
  function start(which) {
    stop();
    let i = which ?? Math.floor(Math.random() * TRIPS.length);
    if (which == null && i === last) i = (i + 1) % TRIPS.length;
    last = i;
    cur = { def: TRIPS[i], t: 0, dt: 0, say: 2, boom: 1.5, line: Math.floor(rr(0, 5)), props: [] };
    cur.def.start();
    ui.toast(cur.def.intro);
  }
  function stop() {
    if (!cur) return;
    cur.props.forEach((c) => scene.remove(c.g));
    cur = null; G.probes.salvia = null;
  }
  function update(dt) {
    if (!cur) return;
    cur.dt = dt; cur.t += dt;
    const k = clamp(cur.t / 1.2, 0, 1) * clamp((LONG - cur.t) / 3, 0, 1), fx = {};
    /* body changes switch on whole; looks fade in and out */
    for (const n in cur.def.fx) fx[n] = n === 'giant' ? (cur.t < LONG - 1 ? 1 : 0) : cur.def.fx[n] * k;
    G.probes.salvia = fx;
    cur.def.run(cur.t);
    if (cur.t >= LONG) { const line = cur.def.end; stop(); ui.toast(line); }
  }

  return { start, stop, update, count: TRIPS.length, get active() { return !!cur; }, get title() { return cur?.def.title; } };
}
