/* More faces around town: Alc on his tiptoes, Stan Antas at the school, Max who knows better,
   DT (a brain with a habit) and a presidential cameo, and ARF who goes where DT goes. None of them are in the crowd list, so
   fists and bullets go straight past them. */
import * as THREE from 'three';
import { G, V, rr, pick, clamp } from './util.js';
import { height } from './world.js';
import { NODES, route, nearestNode } from './npc.js';
import { person } from './folks.js';
import { std, put, box, ball, tube, label } from './pals.js';
import { model } from './models.js';

export function createRegulars({ scene, player, audio, ui, bubble, hits, puff, geek, holding, pass, grabbable }) {
  G.takers = [];
  const dist = (o) => Math.hypot(o.position.x - player.pos.x, o.position.z - player.pos.z);
  const faceYou = (g) => Math.atan2(player.pos.x - g.position.x, player.pos.z - g.position.z);
  const turn = (g, to, k) => { let a = to - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, k); };
  const free = (x, z) => !hits(x, z, .3, height(x, z) + .4, height(x, z) + 1.5).length;
  /* one step towards a point, sliding along walls; false once there or stuck */
  function step(g, tx, tz, speed, dt, look = true) {
    const p = g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < .4) return false;
    const s = Math.min(speed * dt, d); let moved = false;
    for (const [sx, sz] of [[dx / d * s, 0], [0, dz / d * s]]) if (Math.abs(sx + sz) > s * .08 && free(p.x + sx, p.z + sz)) { p.x += sx; p.z += sz; moved = true; }
    p.y = Math.max(0, height(p.x, p.z));
    if (moved && look) turn(g, Math.atan2(dx, dz), dt * 6);
    return moved;
  }
  /* along the same pavements everyone else uses */
  function roam(o, speed, dt, goals) {
    const g = o.g;
    if (!o.path?.length) {
      o.node ||= nearestNode(g.position.x, g.position.z);
      o.path = route(o.node, pick(goals || Object.keys(NODES)));
      if (!o.path.length) return false;
    }
    const [x, z] = NODES[o.path[0]], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), s = speed * dt;
    if (d <= s + .05) { o.node = o.path.shift(); return true; }
    g.position.x += dx / d * s; g.position.z += dz / d * s; g.position.y = height(g.position.x, g.position.z); turn(g, Math.atan2(dx, dz), dt * 5);
    return true;
  }
  const place = (o, x, z) => { o.g.position.set(x, Math.max(0, height(x, z)), z); scene.add(o.g); return o; };
  const spot = (o, name, r, lift, act, talkLabel = `Talk to ${name}`) => {
    const it = { pos: V(), r, label: () => (o.take && holding() ? `Pass to ${name}` : talkLabel), act: () => (o.take && holding() ? pass() : act()) };
    G.interact.push(it); o.it = it; o.lift = lift; return it;
  };
  const follow = (o) => o.it.pos.set(o.g.position.x, o.g.position.y + o.lift, o.g.position.z);
  const say = (o, list, dt, near = 10, a = 6, b = 12) => { if (dist(o.g) < near && (o.wait = (o.wait ?? rr(1, 3)) - dt) <= 0) { o.wait = rr(a, b); bubble(o, pick(list)); } };
  const rip = (it) => audio.play(it.use === 'vape' ? 'vape' : it.use === 'smoke' ? 'lighter' : 'drink');
  const inHand = (o, it) => { const m = model(it); m.scale.multiplyScalar(1.15); m.position.set(0, -.62, .1); o.arms[1].add(m); return m; };

  /* ----- Alc: burnt, lanky, and walking like the floor is asleep ----- */
  const alc = place(person({ skin: '#a9502c', shirt: '#5c6b3a', pants: '#40362c', shoes: '#c9c2b4', hair: '#3a2415' }), -30, 7.2);
  { const body = alc.body, skin = std('#a9502c'), white = std('#ffd9d9', { emissive: '#7a1a1a', emissiveIntensity: .5 }), red = std('#e0141c', { emissive: '#ff1d25', emissiveIntensity: 1 }), bag = std('#6e2a2a');
    for (const x of [-.058, .058]) put(body, ball(.036), white, x, 1.758, .128);
    put(body, ball(.017), red, -.047, 1.772, .162); put(body, ball(.017), red, .074, 1.743, .158);   // one looks up and in, the other has other plans
    put(body, box(.085, .036, .03), skin, -.058, 1.793, .148); put(body, box(.085, .05, .03), skin, .058, 1.781, .148).rotation.z = -.22;   // heavy lids, one heavier
    for (const x of [-.058, .058]) put(body, box(.07, .01, .012), bag, x, 1.718, .152);
    put(body, box(.09, .014, .012), std('#5a1f1f'), 0, 1.66, .143).rotation.z = .12;
    alc.g.scale.set(.86, 1.2, .86);
    alc.g.add(label('Alc', '#ff8a5a', 2.3, 1.7)); }
  G.takers.push(alc); alc.name = 'Alc';
  alc.take = (it, useUp) => { useUp(); alc.hold = { m: inHand(alc, it), t: 4, it }; rip(it); ui.toast(`You passed the ${it.name} to Alc.`); };
  spot(alc, 'Alc', 2.8, 1.7, () => bubble(alc, pick(['shhh... walking.', 'I am being so quiet right now.', 'bro my eyes are NOT open', 'toes only. toes only.', 'is it still Tuesday'])));

  /* ----- Stan Antas: short, and patrols the school ----- */
  const STAN = [[-13, -62], [-4, -57], [0, -64], [6, -57], [13, -62], [10, -55], [-9, -55], [0, -71]];
  const stan = place(person({ skin: '#e3ac87', shirt: '#c9d4e4', pants: '#4a4438', shoes: '#4a2f1c', hair: '#8c8782', name: 'Stan Antas', color: '#9ad7ff', y: 2.3 }), -4, -57);
  stan.g.scale.setScalar(.8); put(stan.body, box(.06, .42, .02), std('#8a2430'), 0, 1.24, .132);
  G.takers.push(stan); stan.name = 'Stan Antas'; let stanTo = 0, floating = 0, lift = 0;
  const glowTex = (() => { const k = document.createElement('canvas'); k.width = k.height = 128; const y = k.getContext('2d'), g = y.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = g; y.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(k); })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  glow.position.y = 1.1; glow.scale.set(2.6, 3.4, 1); glow.visible = false; stan.body.add(glow);
  stan.take = (it, useUp) => { useUp(); stan.hold = { m: inHand(stan, it), t: 3, it }; rip(it); floating = 45; bubble(stan, pick(['Phenomenal.', 'DUDE.', 'Ohhh. Mellow out...'])); ui.toast(`You passed the ${it.name} to Stan Antas.`); };
  spot(stan, 'Stan Antas', 3, 1.5, () => bubble(stan, pick(['Dude.', 'Phenomenal.', 'Mellow out.', 'GET OUT.'])));

  /* ----- Max: a kid, very smart, not interested ----- */
  const PARK = [[14, 14], [27, 15], [30, 27], [16, 29], [22, 20], [10, 24]];
  const max = place(person({ skin: '#6b4128', shirt: '#2f5fd0', pants: '#b59a6a', shoes: '#f2f2f2', hair: '#100b0a', name: 'Max', color: '#ffe08a', y: 2.3 }), 14, 14);
  max.g.scale.setScalar(.66);
  { const rim = std('#15161b'); for (const x of [-.062, .062]) put(max.body, new THREE.TorusGeometry(.043, .008, 8, 18), rim, x, 1.76, .158); put(max.body, box(.04, .008, .008), rim, 0, 1.765, .162);
    put(max.body, box(.36, .42, .16), std('#c0392b'), 0, 1.22, -.2); put(max.arms[0], box(.06, .24, .18), std('#1f8a4a'), 0, -.66, .06); }
  G.takers.push(max); max.name = 'Max'; let maxTo = 1, maxRest = 0;
  max.take = (it) => { if (max.hold) return; max.hold = { m: inHand(max, it), t: 1.8, it, back: true }; bubble(max, '"Not for me" - Zeke'); audio.play('no'); };
  spot(max, 'Max', 2.6, 1.2, () => bubble(max, pick(['Did you know octopuses have three hearts?', 'I finished the crossword. In pen.', 'Seventeen times twenty-three is 391.', 'I am reading about black holes.', 'Honey never goes bad. Look it up.', 'I beat the chess guy in nine moves.'])));

  /* ----- DT: a brain, floating, partaking ----- */
  const dt = (() => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.position.y = 1.65;
    const pink = std('#e88ba0', { roughness: .5 }), fold = std('#d2708a', { roughness: .5 });
    for (const s of [-1, 1]) {
      put(body, ball(.27), pink, s * .17, 0, 0).scale.set(.85, .9, 1.25);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, u = -.5 + 1.5 * ((i * .618) % 1), r = Math.sqrt(Math.max(0, 1 - u * u)); put(body, new THREE.TorusGeometry(.075, .028, 8, 14, 4.2), fold, s * (.17 + Math.abs(Math.cos(a)) * r * .2), u * .22, Math.sin(a) * r * .3).rotation.set(a, s * a * .7, i); }
    }
    put(body, tube(.07, .24, .05), fold, 0, -.28, -.14).rotation.x = .5;
    const white = std('#ffffff'), red = std('#d62828', { emissive: '#ff1d25', emissiveIntensity: .8 }), dark = std('#3a0d14');
    for (const x of [-.13, .13]) { put(body, ball(.062), white, x, .02, .325); put(body, ball(.026), red, x, .008, .383); put(body, box(.13, .04, .03), pink, x, .06, .372); }
    put(body, new THREE.TorusGeometry(.085, .017, 8, 16, Math.PI), dark, 0, -.11, .338).rotation.z = Math.PI;
    const joint = new THREE.Group(); joint.position.set(.07, -.17, .36); joint.rotation.set(.12, .45, 0); body.add(joint);
    put(joint, tube(.026, .3, .016), std('#f0ead8'), 0, 0, .15).rotation.x = Math.PI / 2;
    put(joint, ball(.028), std('#ff7a2a', { emissive: '#ff5a1f', emissiveIntensity: 2 }), 0, 0, .3);
    g.add(label('DT', '#ff9ab0', 2.3, 1.7));
    return { g, body, joint, arms: [], legs: [] };
  })();
  place(dt, 8, 22); let dtTo = [20, 8], smoke = 1;
  dt.name = 'DT'; G.takers.push(dt);
  dt.take = (it, useUp) => { useUp(); rip(it); smoke = 0; dt.buzz = 20; bubble(dt, pick(['I can feel myself thinking.', 'Every fold just lit up.', 'Big brain. Bigger.'])); ui.toast(`You passed the ${it.name} to DT.`); };
  spot(dt, 'DT', 3, 1.65, () => bubble(dt, pick(['I am all brain and no lungs. Do not ask.', 'Think about it. No, I will.', 'Pass that thought over here.', 'I left my body at a party.', 'Mind the folds.'])));

  /* ----- ARF: skin and bones, never more than a step from DT ----- */
  const arf = person({ skin: '#f3d2b8', shirt: '#e9e6da', pants: '#5a7fb5', shoes: '#d8d8d8', hair: '#f4da72', name: 'ARF', color: '#8fd0ff', y: 2.35 });
  { const hair = std('#f4da72', { roughness: .55 }), eye = std('#1f8fff', { emissive: '#1670e0', emissiveIntensity: .6 }), white = std('#ffffff');
    put(arf.body, ball(.165), hair, 0, 1.79, -.035).scale.set(1, .8, 1);
    for (let i = 0; i < 9; i++) { const a = -1.3 + i * .33; put(arf.body, ball(.055), hair, Math.sin(a) * .13, 1.875 - Math.abs(a) * .03, Math.cos(a) * .09).scale.set(.9, .65, 1); }
    for (const x of [-.055, .055]) { put(arf.body, ball(.031), white, x, 1.76, .132); put(arf.body, ball(.019), eye, x, 1.76, .157); put(arf.body, ball(.007), std('#06121f'), x, 1.76, .174); } }
  arf.body.scale.set(.6, 1, .6); for (const l of arf.legs) l.scale.set(.7, 1, .7);
  arf.name = 'ARF'; place(arf, 9.3, 22); G.takers.push(arf);
  arf.take = (it, useUp) => { useUp(); arf.hold = { m: inHand(arf, it), t: 3.5, it }; rip(it); bubble(arf, pick(['DT, you seeing this?', 'Ohh that is nice.', 'One for me, one for the brain.'])); ui.toast(`You passed the ${it.name} to ARF.`); };
  spot(arf, 'ARF', 2.6, 1.6, () => bubble(arf, pick(['I go where DT goes.', 'He does the thinking.', 'I have not eaten since Tuesday. Kidding. Mostly.', 'DT says hi.', 'We are a package deal.'])));

  /* ----- Theo and Yogurt: brothers, never apart ----- */
  const theo = place(person({ skin: '#eab893', shirt: '#2f6f5a', pants: '#2b2f3a', shoes: '#f0f0f0', hair: '#e8c766', name: 'Theo', color: '#ffe79a', y: 2.35 }), 18, 7.2);
  { const hair = std('#e8c766', { roughness: .55 }), rim = std('#15161b'), skin = std('#eab893'), shirt = std('#2f6f5a');
    put(theo.body, ball(.165), hair, 0, 1.8, -.03).scale.set(1.02, .82, 1);
    for (const s of [-1, 1]) put(theo.body, box(.075, .3, .13), hair, s * .145, 1.66, -.045).rotation.z = s * .08;
    put(theo.body, box(.27, .3, .09), hair, 0, 1.62, -.12); put(theo.body, box(.2, .06, .07), hair, -.03, 1.865, .11).rotation.z = -.18;
    for (const x of [-.062, .062]) put(theo.body, new THREE.TorusGeometry(.043, .008, 8, 18), rim, x, 1.76, .158); put(theo.body, box(.04, .008, .008), rim, 0, 1.765, .162);
    for (const s of [-1, 1]) put(theo.body, ball(.13), shirt, s * .06, 1.33, .03).scale.set(1, .75, .9);        // chest
    for (const [i, a] of theo.arms.entries()) { put(a, ball(.11), shirt, (i ? 1 : -1) * .02, -.04, 0); put(a, ball(.082), skin, 0, -.22, .012).scale.set(1, 1.5, 1.1); } }
  theo.body.scale.set(1.24, 1, 1.1);
  const yogurt = place(person({ skin: '#e9b591', shirt: '#d8d4cc', pants: '#3a4a6a', shoes: '#22252c', hair: '#3a2a1c', name: 'Yogurt', color: '#fff6da', y: 2.35 }), 19.2, 7.2);
  { put(yogurt.body, ball(.152), std('#5a4633', { roughness: 1 }), 0, 1.765, -.014).scale.set(1.01, .88, 1.01); }   // a buzz cut, close to the head
  yogurt.g.scale.setScalar(.84);
  theo.name = 'Theo'; yogurt.name = 'Yogurt'; G.takers.push(theo, yogurt);
  for (const [o, lines] of [[theo, ['Where he goes I go.', 'That is my brother.', 'Leg day was yesterday. Also today.', 'These are prescription. Mostly.', 'Yogurt, keep up.']], [yogurt, ['That is my big brother.', 'I am not short. He is extra.', 'Fresh buzz. Touch it. Do not touch it.', 'Theo said I could talk this time.', 'We share one brain cell and it is my turn.']]]) {
    o.take = (it, useUp) => { useUp(); o.hold = { m: inHand(o, it), t: 3, it }; rip(it); bubble(o, pick(['Good looks.', 'Do not tell mom.', 'Appreciate you.'])); ui.toast(`You passed the ${it.name} to ${o.name}.`); };
    spot(o, o.name, 2.2, 1.5, () => bubble(o, pick(lines)));
  }

  /* ----- Lawrence: face done, waiting outside the club ----- */
  const door = G.vaultDoor || { x: -79.5, z: 66, yaw: Math.PI };
  const law = person({ skin: '#d9a582', shirt: '#7a2f8f', pants: '#17181d', shoes: '#101014', hair: '#2a1a12', name: 'Lawrence', color: '#ff9ce0', y: 2.35 });
  { const lip = std('#d4145a', { roughness: .25 }), lid = std('#8a4fd0', { roughness: .35 }), blush = std('#e8747f', { roughness: .8 }), dark = std('#14100f'), hair = std('#2a1a12');
    put(law.body, box(.075, .022, .016), lip, 0, 1.667, .146); put(law.body, box(.06, .02, .016), lip, 0, 1.649, .144);
    for (const s of [-1, 1]) { put(law.body, box(.052, .022, .012), lid, s * .055, 1.787, .144); put(law.body, box(.06, .008, .012), dark, s * .058, 1.774, .152).rotation.z = s * .18; put(law.body, ball(.028), blush, s * .092, 1.712, .112).scale.set(1, .7, .45); }
    put(law.body, ball(.1), hair, .03, 1.885, .05).scale.set(1.4, .6, 1.1);
    put(law.body, new THREE.TorusGeometry(.09, .009, 8, 24), std('#ffd23f', { metalness: .9, roughness: .2 }), 0, 1.5, .03).rotation.x = Math.PI / 2 - .5; }
  law.name = 'Lawrence'; place(law, door.x, door.z); law.g.rotation.y = door.yaw; G.takers.push(law);
  law.take = (it, useUp) => { useUp(); law.hold = { m: inHand(law, it), t: 3, it }; rip(it); bubble(law, 'Thanks, babe. I drive a Tesla.'); ui.toast(`You passed the ${it.name} to Lawrence.`); };
  spot(law, 'Lawrence', 2.6, 1.5, () => bubble(law, 'I drive a Tesla.'));

  /* ----- Dbads: never stops jumping, and will come along ----- */
  const dbads = place(person({ skin: '#c98f66', shirt: '#e8452c', pants: '#14161c', shoes: '#39ff88', hair: '#17100c', name: 'Dbads', color: '#8aff9a', y: 2.35 }), 25, 14);
  { const band = std('#ffffff'), skin = std('#c98f66');
    put(dbads.body, tube(.156, .04), band, 0, 1.83, 0);
    for (const a of dbads.arms) { put(a, ball(.072), skin, 0, -.2, .01).scale.set(1, 1.45, 1.05); put(a, box(.1, .045, .1), band, 0, -.56, 0); } }
  dbads.body.scale.set(1.1, 1, 1.05); dbads.name = 'Dbads'; G.takers.push(dbads);
  let crewUp = false, dbTo = 0, hop = 0, hype = 4;
  const LAP = [[13, 13], [30, 13], [31, 31], [13, 31]];
  dbads.take = (it, useUp) => { useUp(); dbads.hold = { m: inHand(dbads, it), t: 1.6, it }; rip(it); bubble(dbads, 'Quick one. I still got sprints.'); ui.toast(`You passed the ${it.name} to Dbads.`); };
  spot(dbads, 'Dbads', 3.2, 1.5, () => {
    crewUp = !crewUp; audio.play('click');
    bubble(dbads, crewUp ? 'LETS GO. Side quest? I am SO in.' : 'Say less. Back to my laps.');
    ui.toast(crewUp ? 'Dbads joined you. Take a job and he runs ahead of you to it.' : 'Dbads went back to training.');
  });
  dbads.it.label = () => (holding() ? 'Pass to Dbads' : crewUp ? 'Tell Dbads to stay' : 'Bring Dbads along');
  /* the nearest thing a job is waiting on */
  const errand = () => (G.questMarks?.() || []).filter((m) => m.active).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0];

  function athlete(d, t) {
    let running = false, pace = 4.5;
    const gap = dist(dbads.g);
    if (crewUp) {
      const job = errand();
      let tx = player.pos.x - Math.sin(player.yaw + .7) * -2.2, tz = player.pos.z - Math.cos(player.yaw + .7) * -2.2;
      if (job) { const dx = job.x - player.pos.x, dz = job.z - player.pos.z, far = Math.hypot(dx, dz), k = Math.min(1, 6 / (far || 1)); tx = player.pos.x + dx * k; tz = player.pos.z + dz * k; }
      if (gap > 30) { dbads.g.position.set(player.pos.x + 1.5, Math.max(height(player.pos.x + 1.5, player.pos.z), player.pos.y - 1.7), player.pos.z + 1.5); }
      pace = gap > 8 ? 22 : 8;
      if (Math.hypot(tx - dbads.g.position.x, tz - dbads.g.position.z) > 1) running = step(dbads.g, tx, tz, pace, d);
      else turn(dbads.g, faceYou(dbads.g), d * 8);
      if (!running && gap > 6) { const p = dbads.g.position; p.x += (player.pos.x - p.x) * d * 3; p.z += (player.pos.z - p.z) * d * 3; running = true; }   // over the wall he goes
      if (player.pos.y > height(player.pos.x, player.pos.z) + 3 && gap < 12) dbads.g.position.y = player.pos.y - 1.7;   // upstairs with you
      if ((hype -= d) <= 0) { hype = rr(9, 16); bubble(dbads, job ? pick(['THIS WAY!', 'Come on, it is right over here!', 'I will race you to it.']) : pick(['Get us a job!', 'What are we doing? I am bored of standing.', 'Watch this jump.'])); }
    } else if (gap < 3) turn(dbads.g, faceYou(dbads.g), d * 8);
    else { running = step(dbads.g, ...LAP[dbTo], 6, d); if (!running) dbTo = (dbTo + 1) % LAP.length; }
    hop += d * (running ? 1.35 : 1.6);
    const up = dbads.hold ? 0 : Math.max(0, Math.sin(hop * 4.2));
    dbads.body.position.y = up * up * (running ? .55 : .8);
    walkPose(dbads, t * 13, running ? .95 : 0);
    if (!running && up > 0) { dbads.arms[0].rotation.set(0, 0, -2.2 * up); dbads.arms[1].rotation.set(0, 0, 2.2 * up); }   // jumping jacks
    holdTick(dbads, d); follow(dbads); dbads.g.visible = crewUp || dist(dbads.g) < 80;
  }

  /* ----- Fatty: head of the class, never without a drink ----- */
  const fatty = person({ skin: '#eec3a0', shirt: '#f7f7f4', pants: '#f1f1ee', shoes: '#e4e4df', hair: '#4a2f1a', name: 'Fatty', color: '#ffd0a0', y: 2.35 });
  { const white = std('#f7f7f4'), shirt = std('#cfe2ff'), tie = std('#1c2f6b'), rim = std('#15161b'), hair = std('#4a2f1a', { roughness: .6 }), lip = std('#8a3b34'), teeth = std('#ffffff', { emissive: '#666666', emissiveIntensity: .4 });
    put(fatty.body, ball(.25), white, 0, 1.1, .02).scale.set(1.05, 1.15, .82);                 // a comfortable middle
    put(fatty.body, box(.15, .42, .02), shirt, 0, 1.32, .212); put(fatty.body, box(.05, .34, .02), tie, 0, 1.28, .228); put(fatty.body, box(.07, .05, .025), tie, 0, 1.46, .222);
    for (const s of [-1, 1]) { put(fatty.body, box(.07, .36, .02), white, s * .095, 1.33, .222).rotation.z = s * .16; put(fatty.body, ball(.045), std('#e58f86', { roughness: .8 }), s * .095, 1.705, .11).scale.set(1, .7, .45); }
    for (const x of [-.062, .062]) put(fatty.body, new THREE.TorusGeometry(.045, .008, 8, 18), rim, x, 1.76, .158); put(fatty.body, box(.04, .008, .008), rim, 0, 1.768, .162);
    put(fatty.body, box(.1, .03, .012), teeth, 0, 1.662, .145); put(fatty.body, new THREE.TorusGeometry(.066, .009, 8, 20, Math.PI), lip, 0, 1.672, .148).rotation.z = Math.PI;
    put(fatty.body, ball(.155), hair, 0, 1.805, -.028).scale.set(1.02, .72, 1); put(fatty.body, box(.19, .05, .08), hair, -.035, 1.868, .1).rotation.z = -.14; }
  fatty.body.scale.set(1.22, 1, 1.18);
  const cup = new THREE.Group(); put(cup, tube(.052, .15, .04), std('#d62839'), 0, 0, 0); put(cup, tube(.055, .012), std('#ffffff'), 0, .078, 0); cup.position.set(0, -.62, .09); fatty.arms[1].add(cup);
  fatty.name = 'Fatty'; place(fatty, 8, 13); G.takers.push(fatty);
  const BAR = [[8, 13], [8, 7.2], [20, 7.2], [13, 12]]; let fatTo = 1, sipT = 0;
  fatty.take = (it, useUp) => { useUp(); cup.visible = false; fatty.hold = { m: inHand(fatty, it), t: 3, it }; rip(it); bubble(fatty, it.cat === 'Alcohol' ? 'Oh, splendid. Thank you kindly.' : 'For me? How thoughtful.'); ui.toast(`You passed the ${it.name} to Fatty.`); };
  spot(fatty, 'Fatty', 2.6, 1.5, () => bubble(fatty, pick(['I have never missed a day of class. Hic.', 'This is apple juice. It is not.', 'Your mother would love me.', 'Good evening. It is noon.', 'I did the whole group project. I think.', 'Cheers. To my perfect record.'])));

  /* ----- Baum: tiny, nose bleeding, top volume, King ----- */
  const baum = person({ skin: '#eab894', shirt: '#6b3fa0', pants: '#3b3b46', shoes: '#c9342b', hair: '#5a3418', name: 'Baum', color: '#ffb347', y: 2.6 });
  { const blood = std('#b3101a', { roughness: .25, emissive: '#4a0006', emissiveIntensity: .6 }), dark = std('#2a0d0d'), hair = std('#5a3418');
    put(baum.body, box(.022, .075, .012), blood, -.028, 1.69, .148); put(baum.body, box(.018, .045, .012), blood, .03, 1.705, .148); put(baum.body, ball(.02), blood, -.028, 1.65, .146); put(baum.body, ball(.014), blood, -.02, 1.618, .138);
    put(baum.body, ball(.045), dark, 0, 1.628, .12).scale.set(1.2, 1, .7);   // mouth, permanently open
    for (let i = 0; i < 6; i++) put(baum.body, tube(.03, .1, .004), hair, Math.sin(i * 2.1) * .08, 1.91, Math.cos(i * 2.1) * .06).rotation.z = Math.sin(i * 2.1) * .5; }
  baum.g.scale.setScalar(.6); baum.name = 'Baum'; place(baum, -12, 7.2); G.takers.push(baum);
  const SHOUT = ['THE SOUP IS LOUD TODAY', 'WHO MOVED MY TUESDAY', 'I AM ALLERGIC TO STAIRS', 'SEVEN PICKLES AND A DREAM', 'MY SHOE SAID NO', 'THE MOON OWES ME RENT', 'BRING ME THE SMALL CHAIR', 'I BIT A CLOUD', 'NOBODY TELL THE PRINTER', 'WET SOCKS FOREVER', 'THE BAGELS KNOW', 'I CAN SMELL PURPLE', 'IT IS ALMOST CHEESE O CLOCK'];
  const yell = () => `${pick(SHOUT)}, KING!`;
  let baumTo = [-4, 7], dripT = 0;
  baum.take = (it, useUp) => { useUp(); baum.hold = { m: inHand(baum, it), t: 2.6, it }; rip(it); bubble(baum, 'YOU ARE TOO GENEROUS, KING!'); ui.toast(`You passed the ${it.name} to Baum.`); };
  spot(baum, 'Baum', 2.4, 1.1, () => bubble(baum, 'NO, YOU CAN\'T COME IN MY HOUSE! YOU COULD CHILL ON MY PORCH THO, KING!'));

  /* ----- Joco and his aura, and Elliot, who is never far behind it ----- */
  const joco = place(person({ skin: '#d6a07a', shirt: '#15161c', pants: '#23252e', shoes: '#f5f5f5', hair: '#2b1a0e', name: 'Joco', color: '#d9a8ff', y: 2.4 }), -24, 7.2);
  { const curl = std('#2b1a0e', { roughness: .8 });
    for (let i = 0; i < 34; i++) { const u = (i + .5) / 34, a = i * 2.39996, up = 1 - u * .85, r = Math.sqrt(Math.max(0, 1 - up * up)); const x = Math.cos(a) * r * .165, z = Math.sin(a) * r * .165 - .02; if (z > .09 && up < .65) continue; put(joco.body, ball(.052), curl, x, 1.775 + up * .15, z); }
    put(joco.body, new THREE.TorusGeometry(.085, .009, 8, 24), std('#ffd23f', { metalness: .9, roughness: .2 }), 0, 1.5, .035).rotation.x = Math.PI / 2 - .5; }
  const aura = [['#b56bff', 3.2, 4], ['#ffd76a', 2, 3]].map(([c, w, h]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: .4, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); s.position.y = 1.15; s.scale.set(w, h, 1); joco.body.add(s); return s; });
  const elliot = place(person({ skin: '#f0c4a4', shirt: '#3f7a5a', pants: '#3a4a6a', shoes: '#4a2f1c', hair: '#c8401c', name: 'Elliot', color: '#ff9a6a', y: 2.35 }), -25.6, 7.2);
  { const red = std('#d0451c', { roughness: .6 }); put(elliot.body, ball(.162), red, 0, 1.8, -.035).scale.set(1.03, .85, 1.02); put(elliot.body, box(.24, .06, .09), red, .02, 1.875, .095).rotation.z = .16; for (const k of [-1, 1]) put(elliot.body, box(.04, .11, .06), red, k * .14, 1.76, .02); }
  elliot.g.scale.set(.98, 1.2, .98); joco.name = 'Joco'; elliot.name = 'Elliot'; G.takers.push(joco, elliot);
  joco.take = (it, useUp) => { useUp(); joco.hold = { m: inHand(joco, it), t: 3, it }; rip(it); bubble(joco, pick(['Aura plus a thousand.', 'Smooth.', 'You already know.'])); ui.toast(`You passed the ${it.name} to Joco.`); };
  elliot.take = (it, useUp) => { useUp(); elliot.hold = { m: inHand(elliot, it), t: 3, it }; rip(it); bubble(elliot, pick(['Is that what Joco has?', 'Joco, look, I got one too.', 'Did Joco want some first?'])); ui.toast(`You passed the ${it.name} to Elliot.`); };
  spot(joco, 'Joco', 2.4, 1.5, () => bubble(joco, pick(['...', 'Aura.', 'He is still behind me, is he not?', 'I do not try. It just happens.', 'You felt that.'])));
  spot(elliot, 'Elliot', 2.4, 1.6, () => bubble(elliot, pick(['Have you met Joco?', 'Wherever Joco goes.', 'I am not following him. I am going the same way. Always.', 'Joco said something cool today.'])));

  /* ----- Ikey: enormous, and he likes to throw people ----- */
  const ikey = place(person({ skin: '#c98a62', shirt: '#101014', pants: '#3a3f4c', shoes: '#f0f0f0', hair: '#140e0a', name: 'Ikey', color: '#ff7a5a', y: 2.45 }), 36, 7.2);
  { const skin = std('#c98a62'), black = std('#101014');
    for (const k of [-1, 1]) { put(ikey.body, ball(.17), black, k * .085, 1.36, .035).scale.set(1, .72, .9); put(ikey.body, ball(.12), skin, k * .2, 1.51, -.01); }
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) put(ikey.body, box(.085, .07, .02), black, k * .05, 1.17 - i * .085, .135);
    for (const [i, a] of ikey.arms.entries()) { const out = i ? 1 : -1; a.position.x = out * .42; put(a, ball(.145), skin, 0, -.04, 0); put(a, ball(.11), skin, 0, -.23, .015).scale.set(1, 1.45, 1.1); put(a, ball(.088), skin, 0, -.45, 0).scale.set(1, 1.5, 1); put(a, ball(.085), skin, 0, -.6, .02); } }
  ikey.body.scale.set(1.32, 1, 1.18); for (const l of ikey.legs) l.scale.set(1.3, 1, 1.3);
  ikey.g.scale.setScalar(1.12); ikey.name = 'Ikey'; G.takers.push(ikey);
  /* open ground a long way off; the far lands all have a gate home */
  const DROPS = [[-20, -218], [-322, 12], [-20, 226], [-628, 8], [342, -10], [-132, 36], [130, -34]];
  let ikeyTo = [-30, 7], charge = 0, rest = 25, roll = 6, lift2 = 0, flight = null;
  const open = (x, z) => !hits(x, z, .5, height(x, z) + .3, height(x, z) + 1.8).length;
  const landing = () => {
    const far = DROPS.map(([x, z]) => ({ x, z, d: Math.hypot(x - player.pos.x, z - player.pos.z) })).filter((q) => q.d > 170 && open(q.x, q.z));
    return far.length ? pick(far) : DROPS.map(([x, z]) => ({ x, z, d: Math.hypot(x - player.pos.x, z - player.pos.z) })).sort((a, b) => b.d - a.d)[0];
  };
  const goGet = () => { if (flight || charge > 0 || !grabbable()) return false; charge = 7; bubble(ikey, pick(['COME HERE.', 'You look LIGHT.', 'New PR. It is you.'])); return true; };
  ikey.take = (it, useUp) => { useUp(); ikey.hold = { m: inHand(ikey, it), t: 2.4, it }; rip(it); charge = 0; rest = 60; bubble(ikey, 'Pre-workout. Respect. You get a pass.'); ui.toast(`You passed the ${it.name} to Ikey. He will leave you alone for a bit.`); };
  spot(ikey, 'Ikey', 2.6, 1.6, () => { if (Math.random() < .35 && goGet()) return; bubble(ikey, pick(['Do not talk to me between sets.', 'I could bench you.', 'Arms. Chest. Arms again.', 'You ever been thrown? Think about it.'])); });
  function release() { G.thrown = false; flight = null; }
  function strongman(d, t) {
    if (flight) {
      flight.t += d;
      const P = player.pos;
      if (!grabHeld()) return release();
      if (flight.t < 1.4) {                      // overhead
        const k = Math.min(1, flight.t / .5), top = ikey.g.position.y + 2.75;
        P.set(flight.from.x + (ikey.g.position.x - flight.from.x) * k, flight.from.y + (top - flight.from.y) * k, flight.from.z + (ikey.g.position.z - flight.from.z) * k);
        ikey.arms[0].rotation.set(0, 0, -2.9); ikey.arms[1].rotation.set(0, 0, 2.9);
        turn(ikey.g, Math.atan2(flight.to.x - ikey.g.position.x, flight.to.z - ikey.g.position.z), d * 6);
      } else {                                   // and away
        if (!flight.thrown) { flight.thrown = P.clone(); audio.play('whoosh'); bubble(ikey, pick(['YEET.', 'SEE YA.', 'LIGHT WEIGHT!'])); }
        const k = Math.min(1, (flight.t - 1.4) / 4.2), a = flight.thrown, b = flight.to;
        P.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 55, a.z + (b.z - a.z) * k);
        ikey.arms[0].rotation.set(-1.6, 0, -.3); ikey.arms[1].rotation.set(-1.6, 0, .3);
        if (k >= 1) { release(); P.set(b.x, b.y, b.z); player.grounded = true; G.lockT = 1.2; audio.play('punch'); ui.toast('Ikey threw you. You landed. Somehow you are fine.'); }
      }
      return;
    }
    if (rest > 0) rest -= d;
    else if (charge <= 0 && dist(ikey.g) < 14 && (roll -= d) <= 0) { roll = 7; if (Math.random() < .35) goGet(); }
    let moving = false;
    if (charge > 0) {
      charge -= d;
      if (!grabbable() || dist(ikey.g) > 30) { charge = 0; rest = 20; bubble(ikey, 'Coward.'); }
      else if (dist(ikey.g) < 1.7 && Math.abs(player.pos.y - ikey.g.position.y) < 1.5) {
        const to = landing(); charge = 0; rest = rr(90, 180); G.thrown = true; ui.close();
        flight = { t: 0, from: player.pos.clone(), to: V(to.x, height(to.x, to.z), to.z), thrown: null };
        bubble(ikey, 'UP YOU GO!'); ui.toast('Ikey picked you up.');
      } else moving = step(ikey.g, player.pos.x, player.pos.z, 7.2, d);
      if (charge <= 0 && !flight && rest <= 0) rest = 20;
    } else if (!ikey.hold && dist(ikey.g) > 2.4) { moving = step(ikey.g, ...ikeyTo, 1.2, d); if (!moving) ikeyTo = [rr(-42, 46), pick([-7.2, 7.2, rr(12, 30)])]; }
    else turn(ikey.g, faceYou(ikey.g), d * 4);
    walkPose(ikey, t * (charge > 0 ? 12 : 5.5), moving ? (charge > 0 ? .85 : .4) : 0);
    if (!moving && !ikey.hold) { const flex = Math.max(0, Math.sin(t * .9)); ikey.arms[0].rotation.set(0, 0, -.25 - flex * 1.7); ikey.arms[1].rotation.set(0, 0, .25 + flex * 1.7); }
    holdTick(ikey, d); follow(ikey); if (show(ikey)) say(ikey, ['Light weight.', 'Leg day? Never heard of it.', 'HNNGH.'], d, 8, 8, 15);
  }
  /* anything that moves you somewhere else (a blackout, an arrest) ends the throw */
  const grabHeld = () => G.thrown && !G.blacked && !G.s.jail && G.playing;

  /* ----- a cameo: waves, thumbs up, two agents in tow ----- */
  const don = person({ skin: '#e6a06a', shirt: '#1b2548', pants: '#1b2548', shoes: '#101014', hair: '#f2d27a', name: 'Donald Trump', color: '#ffffff', y: 2.4 });
  { const hair = std('#f2d27a', { roughness: .5 }); put(don.body, ball(.11), hair, .02, 1.9, .07).scale.set(1.55, .55, 1.15); put(don.body, box(.27, .05, .1), hair, -.01, 1.885, .115).rotation.z = -.12;
    put(don.body, box(.14, .44, .02), std('#ffffff'), 0, 1.27, .128); put(don.body, box(.065, .56, .022), std('#d41f26'), 0, 1.17, .142); put(don.body, box(.035, .025, .012), std('#1d4ed8'), .13, 1.42, .132); }
  don.g.scale.setScalar(1.07); don.name = 'Donald Trump'; place(don, 40, -7.2);
  const agents = [0, 1].map(() => { const q = person({ shirt: '#101014', pants: '#101014', hair: '#241a12' }); put(q.body, box(.24, .05, .03), std('#050505'), 0, 1.765, .148); put(q.body, box(.05, .4, .02), std('#dddddd'), 0, 1.26, .134); scene.add(q.g); return q; });
  let waving = 0;
  const wave = () => { waving = 3.5; audio.play('click'); };
  spot(don, 'Donald Trump', 3.2, 1.6, wave, 'Wave at Donald Trump');

  const walkPose = (q, w, amp) => { q.legs[0].rotation.x = Math.sin(w) * amp; q.legs[1].rotation.x = -q.legs[0].rotation.x; q.arms[0].rotation.set(-q.legs[0].rotation.x * .8, 0, -.05); q.arms[1].rotation.set(q.legs[0].rotation.x * .8, 0, .05); };
  const holdTick = (o, d) => {
    const h = o.hold; if (!h) return false;
    h.t -= d; const k = .5 + .5 * Math.sin(h.t * 3);
    o.arms[1].rotation.set(h.back && h.t < .9 ? -1.45 : -1.25 - k * .75, 0, h.back && h.t < .9 ? 0 : -.3);   // Max holds it back out
    if (!h.back && (h.it.use === 'smoke' || h.it.use === 'vape') && (h.puff = (h.puff ?? .8) - d) < 0) { h.puff = 1.3; const r = o.g.rotation.y; puff(V(o.g.position.x + Math.sin(r) * .25, o.g.position.y + 1.62 * o.g.scale.y, o.g.position.z + Math.cos(r) * .25), 10, '#c4c1ba'); }
    if (h.t <= 0) { o.arms[1].remove(h.m); o.arms[1].rotation.set(0, 0, .05); o.hold = null; if (!h.back && h.it.cat === 'Cannabis') geek()?.redden(o, 90); }
    return true;
  };
  const show = (o, r = 75) => (o.g.visible = dist(o.g) < r);

  function update(d, t) {
    /* Alc: slow, high-kneed, on the very tips of his toes */
    const near = dist(alc.g) < 1.6, w = t * 2.1;
    const going = !near && !alc.hold && roam(alc, .55, d);
    if (near) turn(alc.g, faceYou(alc.g), d * 3);
    alc.legs.forEach((l, i) => { const k = going ? Math.max(0, Math.sin(w + i * Math.PI)) : 0; l.rotation.x = -k * 1.15; if (l.children[1]) l.children[1].rotation.x = .85; });
    alc.body.position.y = .07 + (going ? Math.abs(Math.sin(w)) * .09 : 0); alc.body.rotation.x = .1;
    alc.arms.forEach((a, i) => a.rotation.set(-1.05 - (going ? Math.sin(w + i * Math.PI) * .25 : 0), 0, i ? .3 : -.3));
    holdTick(alc, d); follow(alc); if (show(alc)) say(alc, ['shhh...', 'tiptoe. tiptoe.', 'nobody hear me', 'so burnt right now'], d, 9);

    /* Stan: pacing the school, unless he is off the ground */
    let moving = false;
    if (floating > 0) { floating -= d; lift = Math.min(1.3, lift + d * .6); turn(stan.g, faceYou(stan.g), d * 2); }
    else { lift = Math.max(0, lift - d * .7); if (!stan.hold && dist(stan.g) > 2.2 && !lift) { moving = step(stan.g, ...STAN[stanTo], 1.2, d); if (!moving) stanTo = Math.floor(Math.random() * STAN.length); } }
    walkPose(stan, t * 7, moving ? .55 : 0);
    stan.body.position.y = lift ? lift / stan.g.scale.y + Math.sin(t * 1.7) * .08 : 0;
    glow.visible = lift > .05; if (glow.visible) glow.material.opacity = clamp(lift) * (.85 + Math.sin(t * 4) * .15);
    if (lift > .5) stan.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (1.5 + Math.sin(t * 2) * .15)));
    holdTick(stan, d); follow(stan); stan.it.pos.y += lift;
    if (show(stan)) { if (dist(stan.g) < 2.4 && floating <= 0 && (stan.shoo = (stan.shoo || 0) - d) <= 0) { stan.shoo = 9; bubble(stan, 'GET OUT.'); } say(stan, floating > 0 ? ['Phenomenal.', 'Dude...', 'Mellow.'] : ['Dude.', 'Phenomenal.', 'Mellow out.', 'GET OUT.'], d, 14, 4, 8); }

    /* Max: a stroll round the fountain park */
    let strolling = false;
    if (max.hold) turn(max.g, faceYou(max.g), d * 8);
    else if (dist(max.g) < 2.4) turn(max.g, faceYou(max.g), d * 4);
    else if (maxRest > 0) maxRest -= d;
    else { strolling = step(max.g, ...PARK[maxTo], 1, d); if (!strolling) { maxTo = Math.floor(Math.random() * PARK.length); maxRest = rr(1, 5); } }
    walkPose(max, t * 8, strolling ? .5 : 0);
    holdTick(max, d); follow(max); if (show(max)) say(max, ['I am going to be an engineer.', 'Water boils at 100 degrees, you know.', 'I have a book to get back to.'], d, 6, 9, 16);

    /* DT drifts */
    if (!step(dt.g, ...dtTo, dt.buzz > 0 ? 2.2 : .8, d, false)) dtTo = [rr(-40, 45), pick([-7, 7, 20, 28])];
    dt.buzz = Math.max(0, (dt.buzz || 0) - d);
    turn(dt.g, dist(dt.g) < 8 ? faceYou(dt.g) : Math.atan2(dtTo[0] - dt.g.position.x, dtTo[1] - dt.g.position.z), d * 2);
    dt.body.position.y = 1.65 + Math.sin(t * 1.4) * .18 + (dt.buzz > 0 ? .5 : 0); dt.body.rotation.z = Math.sin(t * .8) * .12 + (dt.buzz > 0 ? Math.sin(t * 9) * .2 : 0);
    if (show(dt, 80) && (smoke -= d) <= 0) { smoke = 1.6; const r = dt.g.rotation.y; puff(V(dt.g.position.x + Math.sin(r) * .68 + Math.cos(r) * .2, dt.g.position.y + dt.body.position.y - .18, dt.g.position.z + Math.cos(r) * .68 - Math.sin(r) * .2), dt.buzz > 0 ? 14 : 6, '#c9d6c4'); }
    follow(dt); if (dt.g.visible) say(dt, ['hmmmm.', 'big thoughts.', 'who moved the sidewalk'], d, 9, 8, 15);

    /* ARF keeps a step off DT's shoulder, whatever DT does */
    let trot = false;
    const ax = dt.g.position.x + Math.cos(dt.g.rotation.y) * 1.25, az = dt.g.position.z - Math.sin(dt.g.rotation.y) * 1.25, far = Math.hypot(ax - arf.g.position.x, az - arf.g.position.z);
    if (far > 9 && !arf.hold) arf.g.position.set(free(ax, az) ? ax : dt.g.position.x, height(ax, az), free(ax, az) ? az : dt.g.position.z);
    else if (far > .35 && !arf.hold) trot = step(arf.g, ax, az, Math.min(3, far * 1.6), d);
    if (dist(arf.g) < 2.2 || arf.hold) turn(arf.g, faceYou(arf.g), d * 4); else if (!trot) turn(arf.g, dt.g.rotation.y, d * 3);
    walkPose(arf, t * 7.5, trot ? .5 : 0);
    holdTick(arf, d); follow(arf); if (show(arf, 80)) say(arf, ['wait up, DT', 'DT. DT. DT.', 'what did he say?'], d, 7, 10, 18);

    /* the brothers: Theo leads, Yogurt at his elbow */
    let strolling2 = false;
    if (dist(theo.g) > 2.6 && !theo.hold && !yogurt.hold) strolling2 = roam(theo, 1.15, d, ['n-52', 'n46', 's22', 's-24', 'n86', 'park', 'diner', 'smoke', 'quik']);
    else turn(theo.g, faceYou(theo.g), d * 4);
    walkPose(theo, t * 6.5, strolling2 ? .5 : 0);
    const bx = theo.g.position.x + Math.cos(theo.g.rotation.y) * 1.05, bz = theo.g.position.z - Math.sin(theo.g.rotation.y) * 1.05, lag = Math.hypot(bx - yogurt.g.position.x, bz - yogurt.g.position.z);
    let beside = false;
    if (lag > 8) yogurt.g.position.set(free(bx, bz) ? bx : theo.g.position.x, height(bx, bz), free(bx, bz) ? bz : theo.g.position.z);
    else if (lag > .25 && !yogurt.hold) beside = step(yogurt.g, bx, bz, Math.min(3, .6 + lag * 1.5), d);
    if (!beside) turn(yogurt.g, strolling2 ? theo.g.rotation.y : faceYou(yogurt.g), d * 4);
    walkPose(yogurt, t * 8.5, beside ? .5 : 0);
    for (const o of [theo, yogurt]) { holdTick(o, d); follow(o); if (show(o)) say(o, o === theo ? ['Yogurt. Yogurt. Look.', 'Bro.'] : ['Theo wait up.', 'Bro.'], d, 7, 10, 20); }

    /* Lawrence holds his spot */
    if (dist(law.g) < 9) turn(law.g, faceYou(law.g), d * 4); else turn(law.g, door.yaw, d * 2);
    law.arms[1].rotation.set(0, 0, .42); law.arms[0].rotation.set(-.5, 0, -.3); law.body.rotation.z = Math.sin(t * 1.3) * .03;   // hand on hip
    holdTick(law, d); follow(law); if (show(law)) say(law, ['I drive a Tesla.'], d, 11, 4, 8);

    athlete(d, t);
    if (d > 0) strongman(d, t);

    /* Joco strolls; Elliot comes along whether asked or not */
    let cool = false, tail = false;
    if (dist(joco.g) > 2.4 && !joco.hold) cool = roam(joco, 1.05, d, ['n-52', 'n46', 's22', 's-24', 'n86', 'park', 'diner', 'smoke', 'ave', 'lots']);
    else turn(joco.g, faceYou(joco.g), d * 3);
    walkPose(joco, t * 5.8, cool ? .45 : 0);
    const ex = joco.g.position.x - Math.sin(joco.g.rotation.y) * 1.15, ez = joco.g.position.z - Math.cos(joco.g.rotation.y) * 1.15, behind = Math.hypot(ex - elliot.g.position.x, ez - elliot.g.position.z);
    if (behind > 9) elliot.g.position.set(free(ex, ez) ? ex : joco.g.position.x, height(ex, ez), free(ex, ez) ? ez : joco.g.position.z);
    else if (behind > .2 && !elliot.hold) tail = step(elliot.g, ex, ez, Math.min(3, .5 + behind * 1.8), d);
    if (!tail) turn(elliot.g, Math.atan2(joco.g.position.x - elliot.g.position.x, joco.g.position.z - elliot.g.position.z), d * 6);
    walkPose(elliot, t * 6.5, tail ? .5 : 0);
    aura.forEach((s, i) => { s.material.opacity = (i ? .28 : .4) + Math.sin(t * 2.4 + i * 2) * .12; s.scale.x = (i ? 2 : 3.2) * (1 + Math.sin(t * 1.7 + i) * .1); });
    for (const o of [joco, elliot]) { holdTick(o, d); follow(o); }
    if (show(joco)) say(joco, ['Aura.', 'Mm.'], d, 7, 10, 20);
    if (show(elliot)) say(elliot, ['Joco. Joco. Wait.', 'Where we going, Joco?', 'Same, Joco.', 'Good one, Joco.'], d, 9, 5, 10);

    /* Baum: sprinting at nothing, yelling about it */
    let tearing = false;
    if (!baum.hold && dist(baum.g) > 1.8) { tearing = step(baum.g, ...baumTo, 3.4, d); if (!tearing) baumTo = [rr(-42, 46), pick([-7.2, 7.2, rr(12, 30)])]; }
    else turn(baum.g, faceYou(baum.g), d * 8);
    walkPose(baum, t * 16, tearing ? 1 : 0);
    if (!baum.hold) baum.arms.forEach((a, i) => a.rotation.set(Math.sin(t * 11 + i * 2) * .9, 0, (i ? 1 : -1) * (2.1 + Math.sin(t * 14 + i) * .5)));   // flailing
    holdTick(baum, d); follow(baum);
    if (show(baum)) { say(baum, [yell()], d, 16, 2.5, 4.5); if ((dripT -= d) <= 0 && dist(baum.g) < 25) { dripT = .9; const r = baum.g.rotation.y; puff(V(baum.g.position.x + Math.sin(r) * .1, baum.g.position.y + .98, baum.g.position.z + Math.cos(r) * .1), 2, '#b3101a'); } }

    /* Fatty: a polite wobble, and another sip */
    let ambling = false;
    if (!fatty.hold && dist(fatty.g) > 2.4) { ambling = step(fatty.g, ...BAR[fatTo], .7, d); if (!ambling) fatTo = Math.floor(Math.random() * BAR.length); }
    else turn(fatty.g, faceYou(fatty.g), d * 4);
    walkPose(fatty, t * 5.5, ambling ? .38 : 0);
    fatty.body.rotation.z = Math.sin(t * 1.5) * .07;
    if (!fatty.hold) { cup.visible = true; sipT = (sipT + d) % 4.2; const k = sipT < 1.5 ? Math.sin(sipT / 1.5 * Math.PI) : 0; fatty.arms[1].rotation.set(-.45 - k * 1.5, 0, -.12 - k * .28); cup.rotation.x = .45 + k * 1.0; }
    holdTick(fatty, d); follow(fatty); if (show(fatty)) say(fatty, ['*sip*', 'Splendid evening.', 'Hic. Pardon me.', 'Just the one. Again.'], d, 8, 6, 12);

    /* the cameo and his detail */
    let strut = false;
    if (waving > 0) { waving -= d; turn(don.g, faceYou(don.g), d * 6); }
    else if (dist(don.g) > 3) strut = roam(don, .95, d, ['n-52', 'n46', 's22', 's-24', 'n86', 'park', 'club']);
    else turn(don.g, faceYou(don.g), d * 3);
    walkPose(don, t * 6, strut ? .45 : 0);
    if (waving > 0) don.arms[1].rotation.set(0, 0, 2.5 + Math.sin(t * 9) * .35);
    agents.forEach((q, i) => {
      const r = don.g.rotation.y, side = i ? 1 : -1, x = don.g.position.x - Math.sin(r) * 1.1 + Math.cos(r) * side * .9, z = don.g.position.z - Math.cos(r) * 1.1 - Math.sin(r) * side * .9;
      const gap = Math.hypot(x - q.g.position.x, z - q.g.position.z);
      if (gap > 12) q.g.position.set(x, height(x, z), z);
      else if (gap > .25) { const s = Math.min(gap, 2 * d); q.g.position.x += (x - q.g.position.x) / gap * s; q.g.position.z += (z - q.g.position.z) / gap * s; q.g.position.y = height(q.g.position.x, q.g.position.z); }
      turn(q.g, r, d * 5); walkPose(q, t * 6 + i, gap > .35 ? .45 : 0); q.g.visible = dist(q.g) < 75;
    });
    follow(don); show(don);
  }

  const marks = () => [[alc, 'A', '#ff8a5a'], [stan, 'S', '#9ad7ff'], [max, 'M', '#ffe08a'], [dt, 'DT', '#ff9ab0'], [arf, 'ARF', '#8fd0ff'], [theo, 'Th', '#ffe79a'], [yogurt, 'Y', '#fff6da'], [law, 'L', '#ff9ce0'], [dbads, 'D', '#8aff9a'], [fatty, 'F', '#ffd0a0'], [baum, 'B', '#ffb347'], [joco, 'J', '#d9a8ff'], [elliot, 'E', '#ff9a6a'], [ikey, 'I', '#ff7a5a'], [don, 'T', '#ffffff']].map(([o, ch, color]) => ({ x: o.g.position.x, z: o.g.position.z, ch, color, label: o.name }));
  return { update, marks, alc, stan, max, dt, arf, theo, yogurt, law, dbads, fatty, baum, joco, elliot, ikey, don, throwYou: () => { rest = 0; return goGet(); }, get crew() { return crewUp; } };
}
