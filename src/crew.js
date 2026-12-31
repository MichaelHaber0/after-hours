/* Suzy Esses and her food weather, Rabbi Elnadav and his cup, and Shaindy, who is up for anything fun. */
import * as THREE from 'three';
import { G, V, pick, rr } from './util.js';
import { height } from './world.js';
import { std, put, box, ball, tube } from './pals.js';
import { person, swing } from './folks.js';

const ROAM = [[-10, 8], [60, 9], [96, 22], [130, -34], [60, -60], [0, -74], [-70, -22], [-132, 36], [-96, 62], [-40, 70], [20, 70], [58, 90], [96, 70], [110, 9], [-110, 9], [30, -34]];
const PARK = [24, 36];

/* ---------- white girl food, drawn once and used for the rain and for her photos ---------- */
const FOODS = [
  { name: 'an iced vanilla oat milk latte', line: 'It was FOUR dollars extra for the oat milk. Worth it.', draw(x) {
    x.fillStyle = '#d9b48a'; x.beginPath(); x.moveTo(42, 40); x.lineTo(86, 40); x.lineTo(78, 114); x.lineTo(50, 114); x.fill();
    x.fillStyle = '#f7efe2'; x.fillRect(40, 30, 48, 14); x.fillStyle = '#2f9e5b'; x.fillRect(68, 6, 7, 30);
    x.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, b] of [[52, 56], [66, 74], [56, 92]]) x.fillRect(a, b, 13, 13);
  } },
  { name: 'avocado toast', line: 'With chili flakes and a poached egg. I almost cried.', draw(x) {
    x.fillStyle = '#b9793b'; x.beginPath(); x.roundRect(16, 40, 96, 60, 18); x.fill(); x.fillStyle = '#8fc44a'; x.beginPath(); x.roundRect(24, 46, 80, 46, 14); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(62, 68, 24, 18, .3, 0, 7); x.fill(); x.fillStyle = '#ffb703'; x.beginPath(); x.arc(64, 68, 10, 0, 7); x.fill();
    x.fillStyle = '#d62828'; for (const [a, b] of [[34, 56], [90, 62], [40, 82], [84, 82]]) x.fillRect(a, b, 4, 4);
  } },
  { name: 'an acai bowl', line: 'The granola was HOUSE MADE. Do you understand.', draw(x) {
    x.fillStyle = '#e9dcc5'; x.beginPath(); x.arc(64, 62, 52, 0, Math.PI); x.fill(); x.fillStyle = '#5b1a63'; x.beginPath(); x.ellipse(64, 62, 52, 22, 0, 0, 7); x.fill();
    x.fillStyle = '#ffe9a8'; for (const a of [36, 56, 76]) { x.beginPath(); x.arc(a, 58, 9, 0, 7); x.fill(); }
    x.fillStyle = '#e63950'; for (const a of [46, 68, 90]) { x.beginPath(); x.arc(a, 70, 7, 0, 7); x.fill(); }
    x.fillStyle = '#c99a53'; for (let i = 0; i < 16; i++) x.fillRect(28 + (i * 37) % 72, 46 + (i * 13) % 14, 5, 5);
  } },
  { name: 'three pink macarons', line: 'I did not even eat them for an hour. The lighting was too good.', draw(x) {
    for (const [a, b, c] of [[40, 80, '#ff8fb8'], [88, 76, '#b9e3c6'], [64, 44, '#ffc2d6']]) {
      x.fillStyle = c; x.beginPath(); x.ellipse(a, b - 9, 26, 12, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(a, b + 9, 26, 12, 0, 0, 7); x.fill(); x.fillStyle = '#fff6ec'; x.fillRect(a - 23, b - 3, 46, 7);
    }
  } },
  { name: 'a matcha with a little heart in it', line: 'The barista did a HEART. He is in love with me probably.', draw(x) {
    x.fillStyle = '#f4f0e6'; x.beginPath(); x.roundRect(28, 44, 62, 66, 16); x.fill(); x.strokeStyle = '#f4f0e6'; x.lineWidth = 9; x.beginPath(); x.arc(92, 74, 17, -1.4, 1.4); x.stroke();
    x.fillStyle = '#86b85a'; x.beginPath(); x.ellipse(59, 48, 29, 12, 0, 0, 7); x.fill(); x.fillStyle = '#eef7dd'; x.beginPath(); x.arc(54, 45, 6, 0, 7); x.arc(64, 45, 6, 0, 7); x.fill(); x.beginPath(); x.moveTo(48, 47); x.lineTo(70, 47); x.lineTo(59, 56); x.fill();
  } },
];
function picture(f, photo) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  if (photo) { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e8c8a0'; x.fillRect(6, 6, 116, 116); x.fillStyle = '#fbf7f0'; x.beginPath(); x.arc(64, 66, 56, 0, 7); x.fill(); x.save(); x.translate(10, 12); x.scale(.84, .84); f.draw(x); x.restore(); }
  else f.draw(x);
  return c;
}

export function createCrew({ scene, player, ui, audio, toast, bubble, hits, save, net, keys, safe = () => false }) {
  const free = (x, z) => height(x, z) > -.3 && !hits(x, z, .4, height(x, z) + .4, height(x, z) + 1.5).length;
  function walk(o, tx, tz, speed, dt) {
    const p = o.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < .5) return false;
    const step = Math.min(speed * dt, d); let moved = false;
    for (const [sx, sz] of [[dx / d * step, 0], [0, dz / d * step]]) if (Math.abs(sx + sz) > step * .05 && free(p.x + sx, p.z + sz)) { p.x += sx; p.z += sz; moved = true; }
    p.y = Math.max(0, height(p.x, p.z));
    if (moved) o.rotation.y = Math.atan2(dx, dz);
    return moved;
  }
  const dist = (o) => Math.hypot(o.position.x - player.pos.x, o.position.z - player.pos.z);
  const stand = (q, x, z) => { q.g.position.set(x, Math.max(0, height(x, z)), z); scene.add(q.g); return q; };
  const face = (q, x, z) => (q.g.rotation.y = Math.atan2(x - q.g.position.x, z - q.g.position.z));
  const spot = (q, r, text, act) => { const it = { pos: V(0, 1.4, 0), r, label: () => text, act }; G.interact.push(it); q.it = it; };
  const follow = (q) => q.it.pos.set(q.g.position.x, q.g.position.y + 1.4, q.g.position.z);
  let t = 0;

  /* ----- Suzy Esses ----- */
  const suzy = stand(person({ shirt: '#f7c6d9', pants: '#8fb3d9', shoes: '#ffffff', hair: '#d9b36c', name: 'Suzy Esses', color: '#ffc2d6' }), 30, 20);
  put(suzy.body, ball(.1), std('#d9b36c'), 0, 1.93, -.1); put(suzy.body, box(.5, .2, .29), std('#c9a27e'), 0, 1.44, 0);
  const photos = FOODS.map((f) => picture(f, true));
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(photos[0]), side: THREE.DoubleSide, toneMapped: false }));
  frame.position.set(0, 1.55, .62); frame.visible = false; suzy.g.add(frame);
  let food = 0, to = [60, 9], showing = 0, shy = 0;
  const lift = (i) => { food = i; frame.material.map.image = photos[i]; frame.material.map.needsUpdate = true; };
  const brag = () => `LOOK what I ate!! ${FOODS[food].name[0].toUpperCase()}${FOODS[food].name.slice(1)}!`;
  function album() {
    showing = 8;
    ui.choice('Suzy Esses', `<img alt="" src="${photos[food].toDataURL()}" style="width:200px;border-radius:14px;display:block;margin:0 auto 10px">"${brag()} ${FOODS[food].line}"`, [
      ['Wow, looks amazing', () => bubble({ g: suzy.g }, 'RIGHT?! I am posting it.')], ['Show me another', () => { lift((food + 1) % FOODS.length); album(); }], ['Bye']]);
  }
  spot(suzy, 3.6, 'Look at what Suzy ate', album);
  const drops = [], skins = FOODS.map((f) => new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(picture(f, false)), toneMapped: false, depthWrite: false }));
  for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(skins[i % skins.length]); s.scale.setScalar(rr(.7, 1.1)); s.visible = false; scene.add(s); drops.push({ s, x: rr(-10, 10), z: rr(-10, 10), y: rr(0, 12), v: rr(2.5, 4.5) }); }
  function rain(dt) {
    const near = dist(suzy.g) < 75;
    for (const d of drops) {
      d.s.visible = near;
      if (!near) continue;
      if ((d.y -= d.v * dt) < 0) { d.y = rr(9, 13); d.x = rr(-10, 10); d.z = rr(-10, 10); }
      d.s.position.set(suzy.g.position.x + d.x, suzy.g.position.y + d.y, suzy.g.position.z + d.z);
    }
  }
  function updateSuzy(dt) {
    shy -= dt;
    if (showing > 0) {
      showing -= dt; frame.visible = true; swing(suzy, t, false);
      suzy.arms.forEach((a) => (a.rotation.x = -1.45));
      if (dist(suzy.g) < 8) face(suzy, player.pos.x, player.pos.z);
      if (showing <= 0) { frame.visible = false; lift(Math.floor(Math.random() * FOODS.length)); to = pick(ROAM); }
    } else if (dist(suzy.g) < 6 && shy <= 0 && !safe()) { showing = 6; shy = 25; bubble({ g: suzy.g }, brag()); audio.play('pickup'); }
    else {
      if (!walk(suzy.g, to[0], to[1], 9, dt)) {
        /* arrived, or stuck: show whoever is standing there, then pick somebody else */
        const n = G.npcs.find((m) => m.g.visible && m.g.position.distanceTo(suzy.g.position) < 4);
        if (n) { showing = 2.5; face(suzy, n.g.position.x, n.g.position.z); bubble({ g: suzy.g }, brag()); }
        const other = G.npcs.length && Math.random() < .5 ? pick(G.npcs).g.position : null;
        to = other && other.x > -250 && other.x < 200 && Math.abs(other.z) < 130 ? [other.x, other.z] : pick(ROAM);
      }
      swing(suzy, t, true, 1.2, 17);
    }
    follow(suzy); suzy.g.visible = dist(suzy.g) < 90; rain(dt);
  }

  /* ----- Rabbi Elnadav: tall, hunched, slow, and very curious about your afternoon ----- */
  const rabbi = person({ shirt: '#f4f4f2', pants: '#17181d', shoes: '#111114', name: 'Rabbi Elnadav', color: '#ffe08a', y: 2.3 });
  { const grey = std('#6f675e'), black = std('#111116');
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) put(rabbi.body, ball(.035), grey, k * .135, 1.74 - i * .012, .04 - i * .045);
    for (let i = -2; i <= 2; i++) put(rabbi.body, ball(.035), grey, i * .04, 1.7, -.14);
    for (let i = 0; i < 5; i++) put(rabbi.body, tube(.004, .06), grey, rr(-.04, .04), 1.91, rr(-.06, .02)).rotation.z = rr(-.8, .8);
    put(rabbi.body, tube(.05, .014), black, 0, 1.9, -.04);
    for (const x of [-.055, .055]) put(rabbi.body, new THREE.TorusGeometry(.036, .006, 6, 14), black, x, 1.76, .15);
    put(rabbi.body, box(.46, .5, .29), black, 0, 1.2, -.015); put(rabbi.body, box(.12, .46, .02), std('#f4f4f2'), 0, 1.22, .137);
    /* everything above the hips leans forward */
    const upper = new THREE.Group(); upper.position.y = .9;
    for (const c of [...rabbi.body.children]) if (!rabbi.legs.includes(c)) { upper.add(c); c.position.y -= .9; }
    rabbi.body.add(upper); upper.rotation.x = .46;
    const cup = new THREE.Group(); put(cup, tube(.055, .13, .045), std('#eef2f5', { roughness: .25 }), 0, 0, 0); put(cup, tube(.06, .02), std('#2f7bff'), 0, .072, 0);
    cup.position.set(0, -.66, .05); cup.rotation.x = .9; rabbi.arms[1].add(cup);
    rabbi.g.scale.setScalar(1.14); }
  stand(rabbi, 56, 9);
  const ASK = ['Did you smoke today?', 'Be honest with me. Did you smoke?', 'Here. Pee in the cup.', 'I am not angry. I just need the cup.'];
  let goal = [30, 9], target = null, chase = 0, nap = rr(20, 35), sendT = 0, told = null, asked = 0, saidT = 0, flee = 0, net_ = null;
  const ids = () => (net.status === 'on' ? [net.id, ...net.peers().map((p) => p.id)] : [0]);
  const me = () => (net.status === 'on' ? net.id : 0);
  const where = (id) => (id === me() ? player.pos : net.peers().find((p) => p.id === id)?.g.position);
  const boss = () => Math.min(...ids());
  function ask() {
    asked = 40; face(rabbi, player.pos.x, player.pos.z); audio.play('no');
    ui.choice('Rabbi Elnadav', '"Look at me. Did you smoke? Good. Do not answer. Pee in this cup."', [
      ['RUN AWAY', () => {
        const dx = player.pos.x - rabbi.g.position.x, dz = player.pos.z - rabbi.g.position.z;
        player.yaw = Math.atan2(-dx, -dz); flee = 2.2; keys.KeyW = keys.ShiftLeft = true; bubble({ g: rabbi.g }, 'Come back! It is only a cup!');
      }], ['"Me? Never."', () => bubble({ g: rabbi.g }, 'Your eyes are very red for never.')]]);
  }
  function updateRabbi(dt) {
    if (flee > 0 && (flee -= dt) <= 0) { keys.KeyW = keys.ShiftLeft = false; toast('You got away from the cup.'); }
    const lead = boss() === me(), was = V().copy(rabbi.g.position);
    if (lead) {
      if (target !== null) {
        const p = where(target);
        chase -= dt;
        if (!p || chase <= 0 || Math.hypot(p.x - rabbi.g.position.x, p.z - rabbi.g.position.z) > 40) { target = null; nap = rr(25, 50); }
        else if (Math.hypot(p.x - rabbi.g.position.x, p.z - rabbi.g.position.z) > 1.8) walk(rabbi.g, p.x, p.z, 1.9, dt);
        else face(rabbi, p.x, p.z);
      } else {
        if (!walk(rabbi.g, goal[0], goal[1], 1.3, dt)) goal = pick(ROAM);
        if ((nap -= dt) <= 0) {
          nap = 8;
          const id = pick(ids()), p = where(id);
          if (p && p.x > -250 && p.x < 200 && Math.abs(p.z) < 130 && Math.abs(p.y - Math.max(0, height(p.x, p.z))) < 2) {
            if (Math.hypot(p.x - rabbi.g.position.x, p.z - rabbi.g.position.z) > 35) {
              for (let i = 0; i < 12; i++) { const a = rr(0, 6.28), x = p.x + Math.cos(a) * 14, z = p.z + Math.sin(a) * 14; if (free(x, z)) { rabbi.g.position.set(x, Math.max(0, height(x, z)), z); break; } }
            }
            target = id; chase = 30;
          }
        }
      }
      if (net.status === 'on' && (sendT -= dt) <= 0) {
        sendT = 1;
        const d = { rb: 1, x: Math.round(rabbi.g.position.x * 10) / 10, z: Math.round(rabbi.g.position.z * 10) / 10, to: target };
        for (const p of net.peers()) net.sendTo(p.id, d);
      }
    } else if (net_) {
      const p = rabbi.g.position, dx = net_[0] - p.x, dz = net_[1] - p.z, d = Math.hypot(dx, dz);
      if (d > 8) p.set(net_[0], Math.max(0, height(...net_)), net_[1]);
      else if (d > .2) { const k = Math.min(1, dt * 2); p.x += dx * k; p.z += dz * k; p.y = Math.max(0, height(p.x, p.z)); rabbi.g.rotation.y = Math.atan2(dx, dz); }
    }
    const moving = was.distanceTo(rabbi.g.position) > dt * .2;
    swing(rabbi, t, moving, .4, 4.5);
    const q = target !== null && where(target), close = q && Math.hypot(q.x - rabbi.g.position.x, q.z - rabbi.g.position.z) < 9;
    if (target !== null) rabbi.arms[1].rotation.x = -1.35;
    if (target === me() && told !== target) toast('Rabbi Elnadav is coming for you with a cup. Run!');
    told = target;
    asked -= dt; saidT -= dt;
    if (target === me() && asked <= 0 && dist(rabbi.g) < 2.4 && !ui.open && !safe()) ask();
    else if (close && saidT <= 0 && dist(rabbi.g) < 25) { saidT = 4; bubble({ g: rabbi.g }, pick(ASK)); }
    follow(rabbi); rabbi.g.visible = dist(rabbi.g) < 90;
  }
  spot(rabbi, 2.8, 'Talk to Rabbi Elnadav', () => ask());
  function onNet(from, d) {
    if (from !== boss() || !Number.isFinite(d.x) || !Number.isFinite(d.z)) return;
    net_ = [d.x, d.z]; target = Number.isInteger(d.to) ? d.to : null;
  }

  /* ----- Shaindy ----- */
  const shaindy = person({ shirt: '#8a5cd1', pants: '#8a5cd1', shoes: '#ffffff', hair: '#d2481f', name: 'Shaindy', color: '#ffb08a', y: 2.3 });
  { const red = std('#d2481f');
    const [torso, hips] = shaindy.body.children; torso.scale.set(1.6, 1, 1.9); hips.scale.set(1.7, 1.6, 2);
    shaindy.legs.forEach((l, i) => { l.scale.set(1.45, 1, 1.45); l.position.x = (i ? 1 : -1) * .15; });
    shaindy.arms.forEach((a, i) => { a.scale.set(1.35, 1, 1.35); a.position.x = (i ? 1 : -1) * .4; });
    shaindy.head.scale.set(1.12, 1.16, 1.1);
    for (const k of [-1, 1]) put(shaindy.body, ball(.075), red, k * .14, 1.74, -.02);
    put(shaindy.body, box(.24, .06, .08), red, 0, 1.89, .1); }
  stand(shaindy, ...PARK);
  let stroll = [...PARK], party = 0, tag = 0, prize = 0, confetti = null;
  const bits = () => {
    const n = 90, a = new Float32Array(n * 3), c = new Float32Array(n * 3), col = new THREE.Color();
    for (let i = 0; i < n; i++) { a.set([rr(-3, 3), rr(0, 4), rr(-3, 3)], i * 3); col.setHSL(Math.random(), .9, .6); c.set([col.r, col.g, col.b], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: .12, vertexColors: true, toneMapped: false })); scene.add(p); return p;
  };
  const cheer = (text) => bubble({ g: shaindy.g }, text);
  function danceOff() {
    party = 9; confetti ||= bits(); G.dancing = true; audio.play('yes'); cheer('DANCE PARTY!!');
    toast('Dance party with Shaindy! (move to stop)');
  }
  function rps() {
    const hands = ['Rock', 'Paper', 'Scissors'];
    ui.choice('Rock, paper, scissors', '"Ready? Rock, paper, scissors, SHOOT!"', hands.map((h, i) => [h, () => {
      const hers = Math.floor(Math.random() * 3), r = (i - hers + 3) % 3;
      cheer(`${hands[hers]}! ${r === 0 ? 'Twins! Again!' : r === 1 ? 'No way, you got me!' : 'HA! I win!'}`); audio.play(r === 1 ? 'cash' : r ? 'no' : 'click');
      toast(`You: ${h} · Shaindy: ${hands[hers]} · ${r === 0 ? 'Tie' : r === 1 ? 'You win' : 'She wins'}`);
    }]));
  }
  function play() {
    if (tag > 0) return;
    ui.choice('Shaindy', '"Finally, somebody fun! What are we doing?"', [
      ['Dance party', danceOff], ['Rock, paper, scissors', rps],
      ['Play tag ($25 if you catch her)', () => { tag = 30; stroll = [...PARK]; cheer('Catch me if you can!'); toast('Tag! You have 30 seconds to catch Shaindy.'); }],
      ['Tell me a joke', () => cheer(pick(['Why did the bagel go to school? To get a little butter.', 'I told the challah a secret. It got all twisted up.', 'What do you call a sleeping dinosaur? A dino-snore.']))],
      ['Maybe later']]);
  }
  spot(shaindy, 3.2, 'Have fun with Shaindy', play);
  function updateShaindy(dt) {
    prize -= dt;
    const p = shaindy.g.position;
    if (party > 0) {
      party -= dt; p.y = Math.max(0, height(p.x, p.z)) + Math.abs(Math.sin(t * 8)) * .22; shaindy.g.rotation.y += dt * 5;
      shaindy.arms.forEach((a, i) => (a.rotation.x = -2.7 + Math.sin(t * 9 + i * 3) * .5)); shaindy.legs.forEach((l) => (l.rotation.x = 0));
      confetti.visible = true; confetti.position.set(p.x, p.y, p.z); confetti.rotation.y += dt * .6;
      const a = confetti.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 1.4; if (y < 0) y += 4; a.setY(i, y); } a.needsUpdate = true;
      if (party <= 0) { confetti.visible = false; G.dancing = false; cheer('That was SO fun.'); }
    } else if (tag > 0) {
      tag -= dt;
      const d = dist(shaindy.g);
      if (d < 1.5) { tag = 0; const win = prize <= 0 ? 25 : 0; if (win) { prize = 300; G.s.cash += win; audio.play('cash'); save(); } cheer('You got me!!'); toast(win ? 'Caught her! +$25' : 'Caught her!'); }
      else {
        /* run directly away; if a wall is in the way, veer until something is open */
        const base = Math.atan2(p.z - player.pos.z, p.x - player.pos.x);
        for (const bend of [0, .7, -.7, 1.5, -1.5, 2.4, -2.4]) if (walk(shaindy.g, p.x + Math.cos(base + bend) * 6, p.z + Math.sin(base + bend) * 6, 4.6, dt)) break;
        swing(shaindy, t, true, .9, 11);
        if (tag <= 0) { cheer('Too slow!'); toast('She got away.'); }
      }
    } else {
      const moving = dist(shaindy.g) > 4 && walk(shaindy.g, stroll[0], stroll[1], 1.6, dt);
      if (!moving && dist(shaindy.g) > 4 && Math.random() < dt * .3) stroll = [PARK[0] + rr(-7, 7), PARK[1] + rr(-7, 7)];
      if (dist(shaindy.g) <= 4) face(shaindy, player.pos.x, player.pos.z);
      swing(shaindy, t, moving, .6, 8);
    }
    follow(shaindy); shaindy.g.visible = dist(shaindy.g) < 90;
  }

  function update(dt) { t += dt; updateSuzy(dt); updateRabbi(dt); updateShaindy(dt); }
  return { update, onNet, suzy, rabbi, shaindy, drops, album, play, ask, danceOff,
    hunt: () => { nap = 0; }, get target() { return target; }, get places() { return [['Suzy Esses', suzy.g.position], ['Rabbi Elnadav', rabbi.g.position], ['Shaindy', shaindy.g.position]]; } };
}
