/* The newer (entirely invented) drugs that rewrite the game: which mode is on, and what it adds to the world. */
import * as THREE from 'three';
import { G, rr, pick, smooth, canvasTex } from './util.js';
import { height } from './world.js';

const MODES = ['toon', 'pixel', 'neon', 'ghost', 'moon', 'tiny', 'giant', 'slowmo', 'vapor', 'noir', 'therm', 'sketch', 'matrix', 'kaleido', 'ocean', 'candy', 'disco', 'noodle', 'ufo', 'money', 'gold', 'flip', 'looking', 'bouncy', 'tall', 'flat', 'fast'];
const NAMES = { flip: '🙃 UPSIDE DOWN', looking: '🪞 LOOKING GLASS', bouncy: '🦘 BOUNCY', tall: '🦒 STRETCHED', flat: '🥞 PANCAKED', fast: '⏩ FAST FORWARD', toon: '🎨 TOON WORLD', pixel: '👾 8-BIT', neon: '💡 NEON WIRE', ghost: '👻 PHANTOM', moon: '🌙 MOON LEGS', tiny: '🐜 TINY', giant: '🦖 GIANT', slowmo: '🐌 SLOW-MO', vapor: '🌴 VAPORWAVE', noir: '🕵️ FILM NOIR', therm: '🔥 HEAT VISION', sketch: '✏️ SKETCHBOOK', matrix: '💻 THE CODE', kaleido: '🔮 KALEIDOSCOPE', ocean: '🐠 UNDERWATER', candy: '🍭 CANDY LAND', disco: '🪩 DISCO FEVER', noodle: '🎈 NOODLE PEOPLE', ufo: '🛸 INVASION', money: '💸 MONEY RAIN', gold: '👑 MIDAS' };

const sprite = (w, h, draw, size = [1, 1], o = {}) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(w, h, draw, false), transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o }));
  s.scale.set(size[0], size[1], 1); return s;
};
const outline = (x, text, px, py, fill) => { x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#111'; x.strokeText(text, px, py); x.fillStyle = fill; x.fillText(text, px, py); };

/* everything the newer ones add to the world itself */
function buildWorlds(scene) {
  const group = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
  const wrap = (v, c, span) => c + ((((v - c) % span) + span * 1.5) % span) - span / 2;
  /* a few hundred small things falling round you */
  function shower(parent, count, geo, colors, opt = {}) {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, map: opt.map || null }), count), o = new THREE.Object3D(), c = new THREE.Color();
    m.frustumCulled = false; parent.add(m);
    const bits = Array.from({ length: count }, (_, i) => { m.setColorAt(i, c.set(colors[i % colors.length])); return { x: rr(-14, 14), y: rr(0, 12), z: rr(-14, 14), v: rr(.8, 2.2), p: rr(0, 6) }; });
    return (dt, t, p) => {
      bits.forEach((b, i) => {
        b.y -= b.v * dt * (opt.speed || 1); if (b.y < -2) b.y += 12;
        o.position.set(wrap(b.x, p.x, 28) + Math.sin(t * 1.5 + b.p) * .35, p.y - 1.5 + b.y - 2, wrap(b.z, p.z, 28)); o.rotation.set(t * b.v + b.p, b.p + t, Math.sin(t * 2 + b.p)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    };
  }
  /* sprites standing on the ground that come with you */
  function meadow(parent, count, tex, h0, h1, sway) {
    const list = Array.from({ length: count }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: .35, toneMapped: false })); s.center.set(.5, 0); s.userData = { x: rr(-26, 26), z: rr(-26, 26), h: rr(h0, h1), p: rr(0, 6) }; parent.add(s); return s; });
    return (t, p) => { for (const f of list) { const u = f.userData, x = wrap(u.x, p.x, 52), z = wrap(u.z, p.z, 52); f.position.set(x, height(x, z), z); f.scale.set(u.h * .6, u.h * (1 + Math.sin(t * 4 + u.p) * sway), 1); } };
  }

  /* vaporwave: a striped sunset sun and palm trees */
  const vapor = group();
  const vsun = sprite(256, 256, (x) => { const g = x.createLinearGradient(0, 20, 0, 236); g.addColorStop(0, '#fff36a'); g.addColorStop(1, '#ff2d95'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) x.fillRect(0, 140 + i * 15, 256, 3 + i); }, [62, 62]);
  vapor.add(vsun);
  const palmTex = canvasTex(128, 256, (x) => { x.strokeStyle = '#1b0630'; x.lineCap = 'round'; x.lineWidth = 11; x.beginPath(); x.moveTo(60, 254); x.quadraticCurveTo(48, 150, 68, 66); x.stroke(); x.lineWidth = 9; for (const [dx, dy] of [[-56, 22], [-44, -34], [2, -52], [48, -30], [58, 24]]) { x.beginPath(); x.moveTo(68, 66); x.quadraticCurveTo(68 + dx * .5, 66 + dy - 22, 68 + dx, 66 + dy); x.stroke(); } }, false);
  const palms = meadow(vapor, 22, palmTex, 4, 7, .02);

  /* underwater: a school of fish and rising bubbles */
  const ocean = group();
  const fishTex = ['#ff9a2a', '#ffe14d', '#41e0ff', '#ff5fa8', '#8aff5a'].map((c) => canvasTex(128, 80, (x) => { x.fillStyle = c; x.strokeStyle = '#04203a'; x.lineWidth = 4; x.beginPath(); x.moveTo(34, 40); x.lineTo(6, 14); x.lineTo(10, 66); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.ellipse(72, 40, 44, 27, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(94, 32, 9, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(97, 32, 5, 0, 7); x.fill(); }, false));
  const fish = Array.from({ length: 34 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fishTex[i % fishTex.length].clone(), transparent: true, depthWrite: false, toneMapped: false })); s.userData = { r: rr(3, 17), a: rr(0, 6), y: rr(.2, 5), w: rr(.12, .4) * (i % 2 ? 1 : -1), s: rr(.5, 1.3) }; ocean.add(s); return s; });
  const bubbleTex = canvasTex(64, 64, (x) => { x.strokeStyle = 'rgba(220,250,255,.95)'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(23, 22, 6, 0, 7); x.fill(); }, false);
  const bubbles = Array.from({ length: 80 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true, depthWrite: false, toneMapped: false })); s.userData = { x: rr(-12, 12), z: rr(-12, 12), y: rr(0, 8), v: rr(.5, 1.4), s: rr(.05, .22) }; ocean.add(s); return s; });

  /* candy land: lollipops and sprinkles */
  const candy = group();
  const lollies = ['#ff4f9a', '#41c8ff', '#ffb020', '#7be04a'].map((c) => canvasTex(128, 256, (x) => { x.fillStyle = '#fff'; x.fillRect(58, 100, 12, 156); x.strokeStyle = '#5a1a40'; x.lineWidth = 4; x.strokeRect(58, 100, 12, 156); x.fillStyle = c; x.beginPath(); x.arc(64, 62, 56, 0, 7); x.fill(); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); for (let a = 0; a < 17; a += .2) x.lineTo(64 + Math.cos(a) * a * 2.9, 62 + Math.sin(a) * a * 2.9); x.stroke(); }, false));
  const groves = lollies.map((tex) => meadow(candy, 14, tex, 1.2, 4.5, .05));
  const sprinkles = shower(candy, 260, new THREE.BoxGeometry(.025, .11, .025), ['#ff4f9a', '#41c8ff', '#ffd23f', '#7be04a', '#ffffff', '#b06aff']);

  /* disco: a mirror ball, sweeping beams, confetti */
  const disco = group();
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.75, 2), new THREE.MeshStandardMaterial({ color: '#e8eeff', metalness: 1, roughness: .12, flatShading: true, emissive: '#556', emissiveIntensity: .6 })); disco.add(ball);
  const beams = ['#ff2d95', '#41e0ff', '#ffe14d', '#7dff5a', '#b06aff', '#ff7a18'].map((c) => { const g = new THREE.ConeGeometry(1.5, 9, 18, 1, true); g.translate(0, -4.5, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); disco.add(m); return m; });
  const confetti = shower(disco, 320, new THREE.PlaneGeometry(.07, .1), ['#ff2d95', '#41e0ff', '#ffe14d', '#7dff5a', '#b06aff', '#ffffff']);

  /* money rain */
  const money = group();
  const bill = canvasTex(256, 112, (x) => { x.fillStyle = '#bfe8b0'; x.fillRect(0, 0, 256, 112); x.strokeStyle = '#1f6b34'; x.lineWidth = 8; x.strokeRect(10, 10, 236, 92); x.beginPath(); x.ellipse(128, 56, 36, 36, 0, 0, 7); x.stroke(); x.fillStyle = '#1f6b34'; x.font = '900 54px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 128, 59); x.font = '900 28px system-ui'; for (const a of [42, 214]) x.fillText('100', a, 56); }, false);
  const bills = shower(money, 520, new THREE.PlaneGeometry(.55, .24), ['#ffffff'], { map: bill, speed: .7 });

  /* invasion: saucers with tractor beams */
  const ufo = group();
  const saucers = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group(), add = (geo, m, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
    const hull = new THREE.MeshStandardMaterial({ color: '#aab4c4', metalness: .8, roughness: .3, emissive: '#1a2a3a' });
    add(new THREE.SphereGeometry(3, 24, 12).scale(1, .24, 1), hull); add(new THREE.SphereGeometry(1.2, 18, 10, 0, 7, 0, 1.6), new THREE.MeshBasicMaterial({ color: '#7dfcc0', toneMapped: false, transparent: true, opacity: .85 }), .5);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, l = add(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ff3060', '#ffe14d', '#41e0ff'][k % 3], toneMapped: false }), -.1); l.position.set(Math.cos(a) * 2.6, -.1, Math.sin(a) * 2.6); }
    const beam = add(new THREE.ConeGeometry(3, 18, 20, 1, true).translate(0, -9, 0), new THREE.MeshBasicMaterial({ color: '#6affb0', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    g.userData = { a: i / 7 * 6.283, r: 14 + i * 6, y: 13 + (i % 3) * 5, beam }; ufo.add(g); return g;
  });

  let posed = false;
  return {
    update(dt, t, p, mode) {
      const ground = height(p.x, p.z);
      vapor.visible = mode.vapor > .5; ocean.visible = mode.ocean > .5; candy.visible = mode.candy > .5; disco.visible = mode.disco > .5; money.visible = mode.money > .5; ufo.visible = mode.ufo > .5;
      if (vapor.visible) { vsun.position.set(p.x, ground + 26, p.z - 160); palms(t, p); }
      if (ocean.visible) {
        for (const f of fish) { const u = f.userData, a = u.a + t * u.w; f.position.set(p.x + Math.cos(a) * u.r, ground + u.y + Math.sin(t * 2 + u.a) * .3, p.z + Math.sin(a) * u.r); f.scale.set(u.s, u.s * .62, 1); f.material.map.repeat.x = (Math.sin(a) * u.w > 0) ? 1 : -1; f.material.map.offset.x = f.material.map.repeat.x < 0 ? 1 : 0; }
        for (const b of bubbles) { const u = b.userData; u.y = (u.y + u.v * dt) % 8; b.position.set(wrap(u.x, p.x, 24) + Math.sin(t * 2 + u.x) * .15, ground + u.y, wrap(u.z, p.z, 24)); b.scale.setScalar(u.s); }
      }
      if (candy.visible) { for (const g of groves) g(t, p); sprinkles(dt, t, p); }
      if (disco.visible) {
        ball.position.set(p.x - Math.sin(t * .4) * 2, ground + 6, p.z - 6); ball.rotation.y = t * 1.3;
        beams.forEach((b, i) => { b.position.copy(ball.position); b.rotation.set(Math.sin(t * 1.7 + i) * 1.1, 0, Math.cos(t * 1.3 + i * 1.9) * 1.1); });
        confetti(dt, t, p);
      }
      if (money.visible) bills(dt, t, p);
      if (ufo.visible) saucers.forEach((s) => { const u = s.userData, a = u.a + t * .18; s.position.set(p.x + Math.cos(a) * u.r, ground + u.y + Math.sin(t * 2 + u.a) * 1.2, p.z + Math.sin(a) * u.r); s.rotation.y = t * 2; u.beam.material.opacity = .14 + Math.sin(t * 5 + u.a) * .08; u.beam.scale.y = u.y / 18; });
    },
    /* runs after the crowd has been posed: dancing and noodle people */
    crowd(t) {
      const dance = G.mode.disco > .5, noodle = G.mode.noodle > .5;
      if (!dance && !noodle && !posed) return;
      posed = dance || noodle;
      for (const n of G.npcs) {
        n.s0 ||= n.g.scale.x;
        if (noodle) { const w = Math.sin(t * 5 + n.phase); n.g.scale.set(n.s0 * (.72 - w * .14), n.s0 * (1.45 + w * .35), n.s0 * (.72 - w * .14)); n.body.rotation.z = Math.sin(t * 3 + n.phase) * .22; }
        else if (n.g.scale.y !== n.s0) { n.g.scale.setScalar(n.s0); n.body.rotation.z = 0; }
        if (!n.g.visible || n.down > 0) continue;
        if (dance) { const b = t * 11 + n.phase, [al, ar] = n.arms; n.body.position.y = Math.abs(Math.sin(b / 2)) * .14; al.rotation.set(0, 0, -1.7 - Math.sin(b / 2) * .9); ar.rotation.set(0, 0, 1.7 + Math.sin(b / 2 + 2) * .9); n.body.rotation.y = Math.sin(t * 2 + n.phase) * .8; }
        else if (noodle) { const [al, ar] = n.arms; al.rotation.set(Math.sin(t * 6 + n.phase), 0, -.9 - Math.sin(t * 4 + n.phase) * .7); ar.rotation.set(Math.cos(t * 6 + n.phase), 0, .9 + Math.cos(t * 4 + n.phase) * .7); }
      }
    },
  };
}

export function createTrips(scene) {
  const toon = new THREE.Group(); toon.visible = false; scene.add(toon);
  /* a sun with a face */
  const sun = sprite(256, 256, (x) => {
    x.translate(128, 128); x.fillStyle = '#ffdd22'; x.strokeStyle = '#111'; x.lineWidth = 7;
    x.beginPath(); for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.283, r = i % 2 ? 122 : 92; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.stroke();
    x.beginPath(); x.arc(0, 0, 80, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#111';
    for (const s of [-28, 28]) { x.beginPath(); x.ellipse(s, -18, 10, 18, 0, 0, 7); x.fill(); }
    x.beginPath(); x.arc(0, 8, 44, .2, 2.94); x.stroke(); x.fillStyle = '#ff6a8a'; for (const s of [-52, 52]) { x.beginPath(); x.arc(s, 16, 11, 0, 7); x.fill(); }
  }, [46, 46]);
  toon.add(sun);
  const cloudDraw = (x) => { x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = 9; const c = [[60, 80, 40], [110, 56, 50], [170, 66, 46], [205, 90, 32], [120, 92, 44]]; for (const [a, b, r] of c) { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); } for (const [a, b, r] of c) { x.beginPath(); x.arc(a, b, r - 3, 0, 7); x.fill(); } };
  const clouds = Array.from({ length: 12 }, (_, i) => { const s = sprite(256, 144, cloudDraw, [rr(26, 44), rr(14, 22)]); s.userData = { a: i / 12 * 6.283 + rr(-.2, .2), y: rr(30, 70), r: rr(130, 190) }; toon.add(s); return s; });
  const flowerTex = canvasTex(128, 128, (x) => {
    x.strokeStyle = '#111'; x.lineWidth = 5; x.fillStyle = '#35c44a'; x.fillRect(60, 60, 8, 68); x.fillStyle = '#ff5fa8';
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; x.beginPath(); x.arc(64 + Math.cos(a) * 26, 46 + Math.sin(a) * 26, 19, 0, 7); x.fill(); x.stroke(); }
    x.fillStyle = '#ffe14d'; x.beginPath(); x.arc(64, 46, 18, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#111'; for (const s of [-6, 6]) x.fillRect(62 + s, 40, 4, 8); x.beginPath(); x.arc(64, 50, 8, .3, 2.8); x.stroke();
  }, false);
  const flowers = Array.from({ length: 70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flowerTex, transparent: true, alphaTest: .4, toneMapped: false })); s.center.set(.5, 0); s.userData = { x: rr(-22, 22), z: rr(-22, 22), h: rr(.45, .95), p: rr(0, 6) }; toon.add(s); return s; });
  const words = ['BOING!', 'ZAP!', 'POW!', 'WHEE!', 'BLOOP', 'SPROING', 'YOINK!', 'WOW!'].map((w, i) => sprite(384, 160, (x) => { x.font = '900 92px "Comic Sans MS", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(192, 80); x.rotate(rr(-.2, .2)); outline(x, w, 0, 0, ['#ffd23f', '#41e0ff', '#ff5fa8', '#8aff5a'][i % 4]); }, [2.4, 1], { depthTest: false }));
  words.forEach((w) => { w.visible = false; toon.add(w); });
  /* planets for the moon legs */
  const planets = new THREE.Group(); planets.visible = false; scene.add(planets);
  [['#ff8a5c', 34, -150, 80, -120], ['#6ad0ff', 18, 160, 110, 40], ['#c58bff', 24, 30, 130, 170]].forEach(([c, s, x, y, z], i) => { const p = sprite(256, 256, (g) => { g.fillStyle = c; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(128 + rr(-50, 50), 128 + rr(-50, 50), rr(6, 18), 0, 7); g.fill(); } if (i !== 1) { g.strokeStyle = '#fff6c8'; g.lineWidth = 9; g.beginPath(); g.ellipse(128, 128, 118, 30, -.35, 0, 7); g.stroke(); } }, [s, s]); p.position.set(x, y, z); planets.add(p); });
  const worlds = buildWorlds(scene);
  const bar = document.createElement('div'); bar.id = 'mode'; document.body.appendChild(bar);
  let next = 0, chaos = 0;
  const mode = {}; G.mode = mode;
  return {
    chaos: (s) => (chaos = s),
    crowd: worlds.crowd,
    update(dt, t, fx, camera, playing) {
      chaos = Math.max(0, chaos - dt);
      for (const m of MODES) mode[m] = playing ? smooth(.04, .3, fx[m] || 0) : 0;
      if (playing && chaos > 0) { mode.moon = 1; mode.toon = Math.floor(chaos / 3) % 2 ? 1 : mode.toon; mode.neon = Math.floor(chaos / 3) % 2 ? mode.neon : 1; }
      const on = MODES.filter((m) => mode[m] > .5);
      const text = (chaos > 0 ? '🚨 YOU PRESSED IT ' + Math.ceil(chaos) + 's   ' : '') + on.map((m) => NAMES[m]).join('  ');
      if (bar.textContent !== text) { bar.textContent = text; bar.style.display = text ? 'block' : 'none'; }
      const p = camera.position;
      worlds.update(dt, t, p, mode);
      planets.visible = mode.moon > .5; planets.position.set(p.x, 0, p.z);
      toon.visible = mode.toon > .5;
      if (!toon.visible) return;
      sun.position.set(p.x + 90, 85 + Math.sin(t * 2) * 3, p.z - 150); sun.material.rotation = Math.sin(t) * .25;
      for (const c of clouds) { const u = c.userData, a = u.a + t * .012; c.position.set(p.x + Math.cos(a) * u.r, u.y + Math.sin(t + u.a) * 2, p.z + Math.sin(a) * u.r); }
      for (const f of flowers) {
        const u = f.userData;
        /* the meadow wraps round with you */
        const x = p.x + ((((u.x - p.x) % 44) + 66) % 44) - 22, z = p.z + ((((u.z - p.z) % 44) + 66) % 44) - 22, h = u.h * (1 + Math.sin(t * 6 + u.p) * .14);
        f.position.set(x, height(x, z), z); f.scale.set(u.h * (1 - Math.sin(t * 6 + u.p) * .1), h, 1);
      }
      if ((next -= dt) <= 0) {
        next = rr(.5, 1.3);
        const w = pick(words.filter((q) => !q.visible)); if (w) { const fwd = camera.getWorldDirection(new THREE.Vector3()); w.position.copy(p).addScaledVector(fwd, rr(5, 11)); w.position.x += rr(-4, 4); w.position.y += rr(-.5, 2.5); w.position.z += rr(-4, 4); w.visible = true; w.userData.t = 0; }
      }
      for (const w of words) if (w.visible) { const a = (w.userData.t += dt); const k = a < .2 ? a / .2 * 1.25 : 1; w.scale.set(2.4 * k, k, 1); w.position.y += dt * .5; if (a > 1.2) w.visible = false; }
    },
  };
}
