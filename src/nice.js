/* The fifteen names hidden round the map, and the Big Nice you get for collecting all of them. */
import * as THREE from 'three';
import { G, V, rr, pick, canvasTex, clamp } from './util.js';
import { height } from './world.js';
import { give } from './sim.js';

export const NAMES = ['Mike', 'Scoot', 'Ikey', 'Dbads', 'Alc', 'Yak', 'Zeke', 'Elliot', 'AC', 'Miz', 'DT', 'Levy', 'Fatty', 'Kurtz', 'Baum'];
const SPOTS = [[-216, -38], [-150, -80], [-164, 52], [194, 1], [146, -26], [53, 39.5], [-52, -36], [22, 33.5], [-104, 90], [97, -36],
  [-30, 9], [30, 9], [70, -9], [-90, -8], [12, -50], [-20, 45], [100, 9], [138, 45], [128, -60], [-130, 25], [-180, -60], [-200, 60],
  [-90, 40], [45, -55], [-45, 70], [80, 50], [-110, -60], [112, -20], [-20, -100], [30, -110], [-330, 20], [-450, -60], [-60, -230], [40, 230],
  [-660, 10], [-700, -180], [-750, 100], [-710, 290], [60, 486], [160, 30]];

/* 55 things the Big Nice does. Each is a bundle of screen and world dials; a handful run at once and keep changing. */
const E = (name, fx) => ({ name, fx });
const EFFECTS = [
  E('Rainbow Skin', { hue: 1 }), E('Double Vision', { chr: 1.3 }), E('Jelly Floor', { wob: 1.2 }), E('Tunnel of Love', { tun: .7 }), E('Soft Focus', { blur: .35 }),
  E('Too Much Colour', { sat: 1.1 }), E('Long Exposure', { trail: 1 }), E('Sunshine Brain', { bri: .25, warm: 1 }), E('Cartoon Hour', { toon: 1 }), E('8-Bit Buddies', { pixel: .8 }),
  E('Neon Bones', { neon: 1 }), E('Friendly Ghost', { ghost: .8 }), E('Vapor Mall', { vapor: 1 }), E('Heat Vision', { therm: .9 }), E('Sketchbook', { sketch: .9 }),
  E('Green Code', { matrix: .9 }), E('Kaleidoscope', { kaleido: .85 }), E('Fish Town', { ocean: 1 }), E('Candy Sidewalks', { candy: 1 }), E('Disco Everything', { disco: 1 }),
  E('Midas Glance', { gold: .9 }), E('Noodle People', { noodle: 1 }), E('Saucer Parade', { ufo: 1 }), E('Money Storm', { money: 1 }), E('Moon Legs', { moon: 1 }),
  E('Pocket Sized', { tiny: 1 }), E('Colossus', { giant: 1 }), E('Syrup Time', { slowmo: .8 }), E('The Big Swirl', { swirl: 1 }), E('Backwards Swirl', { swirl: -1 }),
  E('Pond Ripples', { ripple: 1 }), E('Melting Reality', { melt: 1 }), E('Mirror Twins', { mirror: 1 }), E('Ceiling Floor', { flip: 1 }), E('Shredded Signal', { slice: 1 }),
  E('Fishbowl', { fish: 1 }), E('Inside Out', { fish: -.8 }), E('Negative World', { invert: 1 }), E('Poster Paint', { post: 1 }), E('Sixteen Screens', { tile: 1 }),
  E('Stretchy Face', { stretch: 1 }), E('Leaning Tower', { shear: 1 }), E('Breathing Walls', { zoom: 1 }), E('Rainbow Ink', { rings: 1 }), E('Liquid Mirrors', { liquid: 1 }),
  E('Spin Cycle', { spin: 1 }), E('Wide Grin Lens', { fov: 38 }), E('Telescope Eyes', { fov: -30 }), E('Glitter Rain', { sparkle: 1 }), E('Sky Smiles', { smiles: 1 }),
  E('Bouncing Words', { words: 1 }), E('Contagious Giggles', { giggle: 1 }), E('Heartbeat Zoom', { beat: 1 }), E('Colour Bleed', { bleed: 1 }), E('Upside Feelings', { wob: .9, hue: .8, flip: .6 }),
  E('Peak Niceness', { sat: 1, bri: .2, rings: .7, ripple: .6 }),
];
export const EFFECT_COUNT = EFFECTS.length;
const SEEN = 8;   // how close you have to be before a card shows at all
/* one time only: all the names come round to the house on the evening of 30 December, about 8:08 to 8:15 New York time */
const PARTY = 99311, PARTY_LENGTH = 420;   // game minutes, and one game minute is a real second
const atHome = () => { const m = (G.s.day - 1) * 1440 + G.s.time; return m >= PARTY && m < PARTY + PARTY_LENGTH; };

/* tuck a card in behind something near each spot: a tree, a rock, a wall. Never somewhere sealed off. */
function hidingPlaces(hits) {
  const moving = new Set((G.cars || []).map((c) => c.box));
  const free = (x, z) => { const h = height(x, z); return h > -.4 && !hits(x, z, .3, h + .3, h + 1.6).length; };
  /* can you walk a fair way off from here? if not it is boxed in */
  const escapes = (x, z) => {
    const step = .5, queue = [[0, 0]], seen = new Set(['0,0']);
    for (let i = 0; i < queue.length && i < 3000; i++) {
      const [a, b] = queue[i];
      if (Math.hypot(a, b) * step > 14) return true;
      for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const na = a + da, nb = b + db, key = na + ',' + nb;
        if (!seen.has(key) && free(x + na * step, z + nb * step)) { seen.add(key); queue.push([na, nb]); }
      }
    }
    return false;
  };
  const used = [];
  return SPOTS.map(([sx, sz]) => {
    const h = height(sx, sz), tries = [];
    for (const c of G.colliders) {
      if (moving.has(c) || c.y1 - h < 1 || c.y0 - h > .5 || c.x1 - c.x0 > 30 || c.z1 - c.z0 > 30) continue;
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, near = Math.hypot(cx - sx, cz - sz);
      if (near > 70) continue;
      /* the side facing away from the open spot comes first */
      for (const [x, z] of [[c.x0 - .45, cz], [c.x1 + .45, cz], [cx, c.z0 - .45], [cx, c.z1 + .45]]) tries.push({ x, z, score: near * 2 - Math.hypot(x - sx, z - sz) });
    }
    tries.sort((a, b) => a.score - b.score);
    const best = tries.slice(0, 80).find((p) => !used.some((u) => Math.hypot(u.x - p.x, u.z - p.z) < 6) && free(p.x, p.z) && escapes(p.x, p.z));
    if (best) used.push(best);
    return best ? [Math.round(best.x * 100) / 100, Math.round(best.z * 100) / 100] : [sx, sz];
  });
}
const HA = ['HAHAHA', 'hehehe', 'LMAOOO', 'im crying', 'WAIT STOP', 'ahahahaha', 'niiiice', 'bro the ground', 'hhhhhhh', 'THAT TREE', 'soooo nice'];

export function createNice({ scene, player, ui, audio, bubble, hits }) {
  G.s.names ||= [];
  const cards = [], places = hidingPlaces(hits);
  const have = (n) => (G.s.names ||= []).includes(n);
  const card = (name, got) => canvasTex(256, 160, (x) => {
    x.fillStyle = got ? '#9aa0aa' : '#fff6cf'; x.strokeStyle = got ? '#5a606a' : '#ff8c42'; x.lineWidth = 12; x.beginPath(); x.roundRect(8, 8, 240, 144, 18); x.fill(); x.stroke();
    x.fillStyle = '#1a1208'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 66px Impact, system-ui'; x.fillText(name, 128, got ? 70 : 84, 220);
    if (got) { x.font = 'bold 26px system-ui'; x.fillText('✓ got it', 128, 126); }
  }, false);
  const freeSpot = (old) => {
    const P = player.pos, taken = cards.flatMap((c) => [c.spot, c.back]);
    const open = places.filter((s) => s !== old && !taken.includes(s) && Math.hypot(s[0] - P.x, s[1] - P.z) > 40);
    return pick(open.length ? open : places.filter((s) => s !== old));
  };
  function move(c, spot) {
    c.spot = spot; const [x, z] = spot, y = x > 150 && Math.abs(z) < 3 ? .34 : height(x, z);
    c.g.position.set(x, y, z); c.it.pos.set(x, y + .8, z);
  }
  function collect(c) {
    if (c.wait > 0) return;
    audio.play('pickup');
    c.back = null;   // once grabbed it is off to a new hiding place, not back to the old one
    const fresh = !have(c.name);
    if (fresh) { G.s.names.push(c.name); ui.toast(`You found ${c.name}! (${G.s.names.length}/${NAMES.length}) The card slips off to a new hiding place.`); c.face.material.map = card(c.name, true); }
    else ui.toast(`You already have ${c.name}. It goes and hides somewhere else.`);
    c.wait = 6; c.g.visible = false; c.it.off = true; move(c, freeSpot(c.spot));
    if (fresh && G.s.names.length === NAMES.length) reward();
    G.api.save();
  }
  function reward() {
    give('bignice'); G.s.held = 'bignice'; audio.play('cash'); laugh();
    ui.choice('ALL FIFTEEN NAMES', `${NAMES.join(' · ')}<br><br>They have pooled their powers. You receive <b>THE BIG NICE</b>: 100 rips, it refills, it cannot be dropped, sold or taken, and the police could not care less. It is in your hand. Press F.`, [['NICE.', null]]);
  }
  NAMES.forEach((name) => {
    const g = new THREE.Group(), got = have(name);
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: card(name, got), toneMapped: false })); face.scale.set(.55, .35, 1); face.position.y = .45;
    g.add(face); g.visible = false; scene.add(g);
    const c = { name, g, face, wait: 0, spot: null };
    c.it = { pos: V(), r: 2.6, label: () => (have(name) ? `${name} (already yours)` : `Grab the name: ${name}`), act: () => collect(c) };
    cards.push(c); move(c, freeSpot()); G.interact.push(c.it);
  });

  /* ----- the high itself ----- */
  let live = [], shuffle = 0, chuckle = 0, age = 0, k = 0;
  const hud = document.createElement('div'); hud.id = 'nicehud'; document.body.appendChild(hud);
  const extra = document.createElement('div'); extra.id = 'nicefx'; document.body.appendChild(extra);
  function laugh() { audio.play('laugh'); }
  function floaty(text, cls) {
    const d = document.createElement('i'); d.className = cls; d.textContent = text; d.style.left = rr(5, 85) + '%'; d.style.top = rr(12, 78) + '%'; d.style.color = `hsl(${rr(0, 360)},100%,68%)`; d.style.fontSize = rr(18, 54) + 'px';
    extra.appendChild(d); setTimeout(() => d.remove(), 1800);
  }
  function high(dt) {
    const a = G.s.active.find((q) => q.id === 'bignice');
    k = a ? clamp(a.t / 2, 0, 1) * clamp((a.dur - a.t) / 6, 0, 1) : 0;
    if (!k) { if (live.length) { live = []; hud.textContent = ''; extra.textContent = ''; hud.style.display = 'none'; } G.probes.nice = null; G.nice = 0; return; }
    G.nice = k; age += dt; hud.style.display = 'block';
    if ((shuffle -= dt) <= 0) {
      shuffle = 2.4;
      if (live.length >= 6) live.shift();
      /* only one repaint of the whole picture at a time, or it all washes out to white */
      const SKINS = ['toon', 'pixel', 'neon', 'vapor', 'noir', 'therm', 'sketch', 'matrix', 'ocean', 'candy', 'gold', 'ghost', 'invert'];
      const skin = (e) => SKINS.some((n) => e.fx[n]);
      for (let tries = 0; live.length < 6 && tries < 60; tries++) { const e = pick(EFFECTS); if (!live.some((q) => q.e === e) && !(skin(e) && live.some((q) => skin(q.e)))) live.push({ e, in: 0 }); }
      hud.innerHTML = `<b>THE BIG NICE</b>${live.map((q) => `<span>${q.e.name}</span>`).join('')}`;
    }
    const fx = {};
    live.forEach((q) => { q.in = Math.min(1, q.in + dt * .8); for (const n in q.e.fx) fx[n] = (fx[n] || 0) + q.e.fx[n] * q.in * k; });
    /* always a bit of the good stuff underneath */
    fx.sat = (fx.sat || 0) + .6 * k; fx.wob = (fx.wob || 0) + .35 * k; fx.hue = (fx.hue || 0) + .25 * k; fx.trail = (fx.trail || 0) + .3 * k;
    for (const n in fx) fx[n] = n === 'fov' ? clamp(fx[n], -35, 40) : clamp(fx[n], -1.2, n === 'chr' || n === 'wob' ? 1.4 : 1);
    if (fx.beat) fx.fov = (fx.fov || 0) + Math.max(0, Math.sin(age * 7)) ** 6 * 16 * fx.beat;
    G.probes.nice = fx;
    if ((chuckle -= dt) <= 0) {
      chuckle = rr(1.6, 3.6) / (1 + (fx.giggle || 0));
      laugh(); floaty(pick(HA), 'ha');
      if (Math.random() < .25) ui.toast(pick(['😂 You cannot stop laughing.', '😂 Everything is the funniest thing ever.', '😂 You laugh so hard you forget why.', '🥹 You are so unbelievably happy.']));
      const near = G.npcs.filter((n) => n.g.visible && n.g.position.distanceTo(player.pos) < 14);
      if (near.length && Math.random() < .6) bubble(pick(near), pick(['HAHAHA', 'why are we laughing', 'stop it lol', 'you good?? lmao']));
    }
    if (fx.sparkle && Math.random() < dt * 8 && extra.childElementCount < 26) floaty(pick(['✦', '✧', '★', '✨']), 'spark');
    if (fx.smiles && Math.random() < dt * 5 && extra.childElementCount < 26) floaty(pick(['😂', '😄', '🤣', '😁', '🥳']), 'ha');
    if (fx.words && Math.random() < dt * 6) floaty(pick([...NAMES, 'NICE', 'BIG', 'WOW']), 'ha');
  }
  let gathered = false;
  function gather(on) {
    gathered = on;
    cards.forEach((c, i) => {
      if (on) { c.back = c.spot; move(c, G.homeSpots[i]); }
      else if (c.back) { move(c, c.back); c.back = null; }
    });
    ui.toast(on ? '🏠 All fifteen names have gone round to your house.' : 'The names have gone back to their hiding places.');
  }
  function update(dt, t) {
    if (G.playing && atHome() !== gathered) gather(!gathered);
    for (const c of cards) {
      if (c.wait > 0) { if ((c.wait -= dt) <= 0) c.it.off = false; continue; }
      c.face.position.y = .45 + Math.sin(t * 2 + c.spot[0]) * .05;
      c.g.visible = !G.hell && !G.s.dim && !G.private && player.pos.x > -900 && Math.hypot(c.spot[0] - player.pos.x, c.spot[1] - player.pos.z) < (gathered && c.back ? 30 : SEEN);
    }
    high(dt);
    giggles(dt);
  }
  /* Alc's Shrooms do exactly one thing: you cannot stop laughing */
  let tee = 0;
  function giggles(dt) {
    if (!G.s.active.some((q) => q.id === 'alcshroom' && q.t < q.dur) || (tee -= dt) > 0) return;
    tee = rr(1.4, 3.2); laugh(); floaty(pick(HA), 'ha'); floaty(pick(HA), 'ha');
    const near = G.npcs.filter((n) => n.g.visible && n.g.position.distanceTo(player.pos) < 14);
    if (near.length && Math.random() < .5) bubble(pick(near), pick(['HAHAHA', 'why are we laughing', 'stop it lol', 'you good??']));
  }
  /* a name won some other way (the Sky Train's loot box) */
  function grantName() {
    const missing = NAMES.filter((n) => !have(n)); if (!missing.length) return null;
    const n = pick(missing), c = cards.find((q) => q.name === n); G.s.names.push(n); c.face.material.map = card(n, true);
    if (G.s.names.length === NAMES.length) reward();
    return n;
  }
  return { update, cards, places, grantName, get level() { return k; }, effects: () => live.map((q) => q.e.name) };
}
