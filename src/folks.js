/* More of the town: a woman looking for ABE, a big T, two FBI agents, Biker Joe, Saggy Chi,
   Levy's sausage house, a trailer with a grudge against Zeke, and an appendix nobody will ever find. */
import * as THREE from 'three';
import { G, V, pick, rr, textPlane } from './util.js';
import { height } from './world.js';
import { CAMP } from './camp.js';
import { std, put, box, ball, tube, label } from './pals.js';
import { ITEM } from './catalog.js';

const LEVY = [64, 76], TRAILER = { z: 76, from: 75, to: 86.5 }, ZEKE_AT = 88;
const TOWN = [-7.4, -6.6, 0, 6.6, 7.4];
const ROAM = [[-10, 8], [60, 9], [96, 22], [130, -34], [60, -60], [0, -74], [-70, -22], [-132, 36], [-96, 62], [-40, 70], [20, 70], [58, 90], [96, 70], [110, 9], [-110, 9], [30, -34]];
const APPX = ['by Mirror Lake', 'behind the cinema', 'on the pier', 'in Fountain Park', 'up at Cedar College', 'near the radio tower', 'at the casino', "on Alc's lawn", 'under a car on Main Street'];
const APPX_AT = [[-140, 36], [-36, -46], [152, 8], [26, 30], [0, -72], [-146, -74], [66, 68], [-80, 98], [6, 2]];

/* a person with legs and arms that swing */
export function person({ skin = '#e8b894', shirt, pants, shoes = '#1b1b1f', hair, name, color = '#ffffff', y = 2.35 }) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const s = std(skin), top = std(shirt), bot = std(pants), sh = std(shoes);
  put(body, box(.42, .62, .25), top, 0, 1.22, 0);
  put(body, box(.36, .16, .22), bot, 0, .9, 0);
  put(body, tube(.055, .1), s, 0, 1.57, 0);
  const head = put(body, ball(.15), s, 0, 1.73, 0); head.scale.y = 1.12;
  for (const x of [-.055, .055]) put(body, ball(.018), std('#222222'), x, 1.76, .14);
  if (hair) { const h = put(body, ball(.158), std(hair), 0, 1.78, -.025); h.scale.set(1, .95, 1); }
  const limb = (x, ly, len, r, m, end, em) => { const p = new THREE.Group(); p.position.set(x, ly, 0); body.add(p); put(p, tube(r, len, r * .85), m, 0, -len / 2, 0); put(p, box(...end), em, 0, -len - .02, end[2] / 4); return p; };
  const arms = [-1, 1].map((k) => limb(k * .28, 1.48, .56, .065, top, [.09, .1, .09], s));
  const legs = [-1, 1].map((k) => limb(k * .11, .86, .8, .085, bot, [.14, .09, .27], sh));
  if (name) g.add(label(name, color, y, 2));
  return { g, body, head, arms, legs, pants: bot, phase: rr(0, 9) };
}
export function swing(q, t, moving, amp = .7, rate = 8) {
  const a = moving ? Math.sin(t * rate + q.phase) * amp : 0;
  q.legs.forEach((l, i) => (l.rotation.x = a * (i ? -1 : 1)));
  q.arms.forEach((l, i) => (l.rotation.x = a * (i ? 1 : -1) * .9));
}

export function createFolks({ scene, player, ui, audio, toast, bubble, hits, save, peers = () => [], others = [], addSolid, sit, safe = () => false, rob, lock }) {
  const free = (x, z) => height(x, z) > -.3 && !hits(x, z, .4, height(x, z) + .4, height(x, z) + 1.5).length;
  /* one step towards a point, sliding along walls; false once there or stuck */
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
  const stand = (q, x, z, ry = 0) => { q.g.position.set(x, Math.max(0, height(x, z)), z); q.g.rotation.y = ry; scene.add(q.g); return q; };
  const spot = (q, r, text, act) => { const it = { pos: V(0, 1.4, 0), r, label: () => text, act }; G.interact.push(it); q.it = it; return it; };
  const follow = (q) => q.it.pos.set(q.g.position.x, q.g.position.y + 1.4, q.g.position.z);
  const say = (q, list, dt, near = 14, a = 3, b = 7) => { if (dist(q.g) < near && (q.wait = (q.wait ?? rr(0, 2)) - dt) <= 0) { q.wait = rr(a, b); bubble({ g: q.g }, pick(list)); } };
  const talk = (q, list) => () => bubble({ g: q.g }, pick(list));

  /* ----- the woman who is looking for ABE ----- */
  const lady = stand(person({ shirt: '#ff8fc7', pants: '#ff8fc7', shoes: '#ffd6ea', hair: '#b9b4ad', name: 'Crazy Lady', color: '#ff8fc7' }), 30, 7);
  for (let i = 0; i < 16; i++) put(lady.body, ball(rr(.05, .1)), std('#c9c4bd'), rr(-.16, .16), rr(1.8, 2.02), rr(-.14, .08));
  put(lady.body, ball(.04), std('#7a1020'), 0, 1.66, .145).scale.set(1.3, 1.4, .5);
  let ladyTo = [-40, 6.6];
  spot(lady, 3, 'Ask what is wrong', talk(lady, ['ABE!', 'ABE!! HAVE YOU SEEN ABE?!', 'AAABE!', 'HE WAS RIGHT HERE. ABE!']));

  /* ----- the big T ----- */
  const tee = (() => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const red = std('#e02f2f', { roughness: .35 }), dark = std('#111111'), white = std('#ffffff');
    put(body, box(.6, 2.5, .5), red, 0, 1.75, 0); put(body, box(2.3, .65, .5), red, 0, 3.3, 0);
    for (const x of [-.16, .16]) { put(body, ball(.11), white, x, 3.34, .26); put(body, ball(.05), dark, x, 3.33, .36); }
    put(body, box(.3, .07, .03), dark, 0, 3.08, .26);
    const legs = [-1, 1].map((k) => { const p = new THREE.Group(); p.position.set(k * .18, .52, 0); body.add(p); put(p, tube(.08, .46), dark, 0, -.23, 0); put(p, box(.22, .1, .36), dark, 0, -.48, .06); return p; });
    g.add(label('T', '#ff6b6b', 4.1));
    return { g, body, legs, arms: [], phase: 0 };
  })();
  stand(tee, 40, 9);
  let teeTo = 1, teeSays = 0;
  const tuh = () => { bubble({ g: tee.g }, teeSays++ % 2 ? 'Yams.' : 'Tuh.'); audio.play('click'); };
  spot(tee, 3.6, 'Talk to the T', tuh);

  /* ----- the FBI, looking for Jacob ----- */
  const suit = { shirt: '#14151a', pants: '#14151a' };
  const agents = [person({ ...suit, hair: '#3a2a1c', name: 'Agent Brooks (FBI)', color: '#8ab4ff' }), person({ ...suit, skin: '#c68b63', hair: '#161012', name: 'Agent Carter (FBI)', color: '#8ab4ff' })];
  agents.forEach((q, i) => {
    put(q.body, box(.14, .46, .02), std('#ffffff'), 0, 1.26, .128); put(q.body, box(.05, .42, .02), std('#0a0a0a'), 0, 1.25, .14);
    put(q.body, box(.23, .055, .03), std('#050505'), 0, 1.765, .148);
    const back = textPlane('FBI', { w: .34, h: .17, color: '#ffd23f', font: 'bold 420px system-ui', glow: false }); back.position.set(0, 1.32, -.128); back.rotation.y = Math.PI; q.body.add(back);
    if (i) { put(q.body, box(.3, .34, .1), std('#161012'), 0, 1.64, -.12); put(q.body, tube(.06, .3, .03), std('#161012'), 0, 1.45, -.17); }
    stand(q, -30 - i * 1.4, -7);
  });
  let fbiTo = [60, -6.8], tipped = 0;
  const fbiTalk = (i) => () => {
    const who = i ? 'Agent Carter' : 'Agent Brooks';
    if (tipped > 0) return ui.choice(who, i ? '"There is a keypad under that bed. We do not have the code. Yet."' : '"Jacob has been in this shack. The blanket is still warm."', [['Good luck']]);
    ui.choice(who, i ? '"Federal Bureau of Investigation. We are looking for Jacob. Do you know a Jacob?"' : '"FBI. Jacob. Where is he. Take your time. Actually do not."', [
      ['I never heard of any Jacob', () => bubble({ g: agents[i].g }, 'That is exactly what a friend of Jacob would say.')],
      ['Check the shack in the woods', () => { tipped = 240; toast('The agents are heading to the shack in the woods.'); agents.forEach((q, k) => q.g.position.set(CAMP.x + 5 + k * 1.6, height(CAMP.x + 5 + k * 1.6, CAMP.z + 6), CAMP.z + 6)); audio.play('whoosh'); }],
      ['Who is Jacob?', () => bubble({ g: agents[i].g }, 'We ask the questions.')]]);
  };
  agents.forEach((q, i) => spot(q, 2.8, `Talk to ${i ? 'Agent Carter' : 'Agent Brooks'}`, fbiTalk(i)));

  /* ----- Biker Joe, on his bicycle ----- */
  const joe = person({ shirt: '#f4f4f2', pants: '#15161b', hair: '#4a3220', name: 'Biker Joe', color: '#ffe08a', y: 2.55 });
  { const coat = std('#15161b'), brown = std('#4a3220'), fringe = std('#f4f4f2');
    for (const k of [-1, 1]) { put(joe.body, box(.13, .64, .27), coat, k * .155, 1.21, 0); for (let i = 0; i < 6; i++) put(joe.body, ball(.028 - i * .0015), brown, k * (.158 + (i % 2) * .012), 1.76 - i * .048, .045); put(joe.body, box(.015, .26, .015), fringe, k * .17, .76, .12); }
    put(joe.body, ball(.11), brown, 0, 1.6, .07).scale.set(1.05, 1.25, .75);
    put(joe.body, tube(.27, .03), coat, 0, 1.885, 0); put(joe.body, tube(.15, .17), coat, 0, 1.97, 0);
    const bike = new THREE.Group(), steel = std('#c0392b', { metalness: .6, roughness: .35 }), tyre = std('#101010');
    for (const z of [-.55, .6]) { put(bike, new THREE.TorusGeometry(.34, .05, 8, 22), tyre, 0, .34, z).rotation.y = Math.PI / 2; put(bike, tube(.03, .06), steel, 0, .34, z).rotation.z = Math.PI / 2; }
    put(bike, box(.06, .06, .9), steel, 0, .66, 0); put(bike, box(.06, .5, .06), steel, 0, .52, -.2); put(bike, box(.06, .72, .06), steel, 0, .68, .55).rotation.x = -.18;
    put(bike, box(.6, .045, .045), tyre, 0, 1.04, .48); put(bike, box(.14, .06, .3), tyre, 0, .82, -.22);
    joe.g.add(bike); joe.body.position.set(0, -.02, -.2); joe.body.rotation.x = .12; }
  stand(joe, -60, 2);
  let joeTo = [90, 2.6];
  spot(joe, 3.2, 'Talk to Biker Joe', talk(joe, ['Nu? You like the bike? Twenty one speeds, baruch Hashem.', 'Gut voch! Cannot stop, I have a minyan to catch.', 'A bracha on your head. Also wear a helmet.', 'I did the whole Highway once. On this. Do not ask.']));

  /* ----- Saggy Chi ----- */
  const chi = person({ shirt: '#5a7d9a', pants: '#31507a', shoes: '#e9e9e9', hair: '#5a3a22', name: 'Saggy Chi', color: '#9ad7ff' });
  put(chi.body, box(.38, .17, .235), std('#d9d9d9'), 0, .9, 0);                  // boxers
  put(chi.body, box(.385, .045, .24), std('#c0392b'), 0, .965, 0);
  put(chi.body, box(.4, .2, .26), std('#31507a'), 0, .72, 0);                    // jeans, hanging far too low
  put(chi.body, ball(.085), std('#2b4a8a'), 0, 1.895, -.05).scale.y = .4;        // little knit kippah
  put(chi.body, box(.3, .2, .12), std('#4a6b86'), 0, 1.45, -.15);                // hood
  stand(chi, -6, 27, Math.PI);
  let chiTo = [-12, 26], chiRest = 0;
  spot(chi, 2.8, 'Talk to Saggy Chi', talk(chi, ['Chill. The pants are exactly where I want them.', 'Shabbat shalom. Or whatever day it is, bro.', 'I am more of a bagel-and-lox guy than a rules guy.', 'My mom says pull them up. My mom is not here.']));

  /* ----- Levy's house, made entirely of sausages ----- */
  {
    const [cx, cz] = LEVY, w = 10, d = 8, list = [];
    const Q = new THREE.Quaternion(), along = (x, y, z, len, axis) => list.push({ x, y, z, len, axis });
    for (let r = 0; r < 8; r++) {
      const y = .25 + r * .46, off = r % 2 ? .5 : 0;
      for (let i = 0; i < 5; i++) { const x = cx - w / 2 + 1 + i * 2 - off * .4; along(x, y, cz + d / 2, 1.9, 'x'); if (!(Math.abs(x - cx) < 1.5 && r < 6)) along(x, y, cz - d / 2, 1.9, 'x'); }
      for (let i = 0; i < 4; i++) for (const k of [-1, 1]) along(cx + k * w / 2, y, cz - d / 2 + 1 + i * 2 - off * .4, 1.9, 'z');
    }
    for (let k = 0; k <= 10; k++) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) along(cx - w / 2 + .9 + i * 1.7, 3.85 + k * .22, cz + s * (d / 2 + .3 - k * .44), 1.75, 'x');
    for (let i = 0; i < 5; i++) along(cx + 3, 5.2 + i * .42, cz + 1.4, .9, 'x');
    const mesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.25, 1.45, 4, 10), std('#ffffff', { roughness: .32 }), list.length);
    const m = new THREE.Matrix4(), col = new THREE.Color();
    list.forEach((s, i) => {
      Q.setFromAxisAngle(s.axis === 'x' ? V(0, 0, 1) : V(1, 0, 0), Math.PI / 2 + rr(-.035, .035));
      m.compose(V(s.x, s.y, s.z), Q, V(1, s.len / 1.95, 1)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, col.set(pick(['#b5533c', '#a9452f', '#c2664a', '#9c3f2c'])));
    });
    mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
    const wall = (x0, x1, z0, z1) => addSolid({ x0, x1, y0: 0, y1: 3.8, z0, z1 });
    wall(cx - w / 2, cx + w / 2, cz + d / 2 - .25, cz + d / 2 + .25);
    for (const k of [-1, 1]) { wall(cx + k * w / 2 - .25, cx + k * w / 2 + .25, cz - d / 2, cz + d / 2); wall(Math.min(cx + k * 1.3, cx + k * w / 2), Math.max(cx + k * 1.3, cx + k * w / 2), cz - d / 2 - .25, cz - d / 2 + .25); }
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(box(1.1, .04, .5), std('#e0b80f')); s.position.set(cx + (i % 2 ? .25 : -.25), .03, cz - d / 2 - 1 - i * .9); s.rotation.y = i % 2 ? .4 : -.4; scene.add(s); }
    {   // a bench out front, sausage like everything else
      const bx = cx + 3.2, bz = cz - d / 2 - 1.5, link = new THREE.CapsuleGeometry(.11, 1.9, 4, 10), meat = std('#b5533c', { roughness: .32 });
      for (const [y, z] of [[.52, -.24], [.52, 0], [.52, .22], [.85, .36], [1.12, .4]]) { put(scene, link, meat, bx, y, bz + z).rotation.z = Math.PI / 2; }
      for (const k of [-.85, .85]) { put(scene, tube(.07, .5), std('#5a2416'), bx + k, .25, bz - .2); put(scene, tube(.07, 1.2), std('#5a2416'), bx + k, .6, bz + .38); }
      addSolid({ x0: bx - 1.1, x1: bx + 1.1, y0: 0, y1: .6, z0: bz - .3, z1: bz + .45 });
      G.interact.push({ pos: V(bx, .8, bz - .1), r: 2.2, label: () => "Sit on Levy's bench", act: () => sit(V(bx, 0, bz - .05), 0, 1.15) });
    }
    const sign = textPlane("LEVY'S HOUSE", { w: 5, h: .8, color: '#ffe066', bg: '#5a2416', font: 'bold 120px Georgia' }); sign.position.set(cx, 3.2, cz - d / 2 - .3); sign.rotation.y = Math.PI; scene.add(sign);
    G.lights.push({ pos: V(cx, 2.8, cz), color: '#ffd0a0', intensity: 10, range: 11 });
    G.places.push({ name: "Levy's House", x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, secret: false });
    G.interact.push({ pos: V(cx + w / 2 + .4, 1.3, cz), r: 2.6, label: () => 'Take a bite of the wall', act: () => { G.s.stats.hunger = Math.min(100, G.s.stats.hunger + 25); audio.play('pickup'); toast('Juicy. Levy heard that.'); } });
  }
  const levy = stand(person({ skin: '#d99a78', shirt: '#7a6a4a', pants: '#4a3a2a', shoes: '#3a2a1a', name: 'Levy', color: '#ffb08a', y: 2.45 }), LEVY[0], LEVY[1] + 1.5, Math.PI);
  put(levy.body, box(.34, .7, .04), std('#f6f2e8'), 0, 1.08, .14);               // apron
  { const beard = std('#7a4018', { roughness: 1 }), skin = std('#d99a78'), strap = std('#3f5a7a'), lip = std('#8a3b34');   // a great big lug: bald, bearded, gentle
    levy.head.scale.set(1.2, 1.15, 1.12); put(levy.body, ball(.3), std('#7a6a4a'), 0, 1.1, .01).scale.set(1.1, 1.1, .85);
    for (const k of [-1, 1]) { put(levy.body, ball(.062), skin, k * .19, 1.74, 0).scale.set(.5, 1.2, .9); put(levy.body, ball(.085), beard, k * .12, 1.665, .075); put(levy.body, box(.07, .56, .03), strap, k * .11, 1.3, .255); }
    put(levy.body, ball(.13), beard, 0, 1.6, .075).scale.set(1.2, 1, .8); put(levy.body, box(.21, .032, .03), beard, 0, 1.815, .158); put(levy.body, ball(.04), skin, 0, 1.725, .175); put(levy.body, box(.08, .018, .014), lip, 0, 1.665, .175); }
  levy.g.scale.setScalar(1.18); levy.body.scale.set(1.3, 1, 1.2);
  spot(levy, 2.8, 'Talk to Levy', talk(levy, ['Have you seen Shaindy?', 'I saved Shaindy the end piece.', 'Shaindy said my house smells amazing. She did. Twice.', 'I wrote Shaindy a poem about salami. No, you cannot hear it.', 'If Shaindy comes by, tell her I swept.', 'Built this whole house. Shaindy has not seen the upstairs. There is no upstairs.']));

  /* ----- Zeke, and the trailer home that will not leave him alone ----- */
  const trailer = new THREE.Group();
  { const white = std('#e8e4da'), brown = std('#8a5a3a'), dark = std('#22242a'), glass = std('#9ac8e8', { metalness: .6, roughness: .15 });
    put(trailer, box(5.6, 2.2, 2.6), white, 0, 1.75, 0); put(trailer, box(5.7, .14, 2.7), brown, 0, 2.9, 0); put(trailer, box(5.65, .28, 2.65), brown, 0, 1.25, 0);
    for (const s of [-1, 1]) { for (const x of [-1.8, .2]) put(trailer, box(1, .7, .05), glass, x, 2.1, s * 1.31); for (const x of [-1.6, -.5]) put(trailer, tube(.42, .3), dark, x, .42, s * 1.3).rotation.x = Math.PI / 2; }
    put(trailer, box(.8, 1.6, .06), brown, 1.7, 1.45, -1.32);
    put(trailer, box(1.3, .12, .12), dark, 3.4, .7, 0); }
  trailer.position.set(TRAILER.from, 0, TRAILER.z); scene.add(trailer);
  const solid = { x0: TRAILER.from - 2.85, x1: TRAILER.to + 2.85, y0: 0, y1: 3, z0: TRAILER.z - 1.35, z1: TRAILER.z + 1.35 }; addSolid(solid);   // registered over its whole run, then moved
  const zeke = stand(person({ shirt: '#3fae5a', pants: '#3a3a44', hair: '#6a4a2a', name: 'Zeke', color: '#b6ff9a' }), ZEKE_AT, TRAILER.z, -Math.PI / 2);
  spot(zeke, 3, 'Ask Zeke why he stands there', talk(zeke, ['It is MY spot. I was here first.', 'One of these days it is going to apologise.', 'I have been hit four thousand times. Today.', 'Do not tell me to move.']));
  let cycle = 0, flung = false;

  /* ----- Mike's appendix ----- */
  const appx = () => (G.s.appx ||= { on: false, at: 0, miss: 0 });
  const move = (a) => { let n = a.at; while (n === a.at) n = Math.floor(Math.random() * APPX.length); a.at = n; };
  /* the first stranger you chat with asks; after that they are happy to send you somewhere wrong */
  function appendix(n) {
    const a = appx();
    if (!a.on) {
      a.on = true; move(a); save();
      ui.choice(n.name, `"Oh, thank goodness, a person. Mike's appendix is missing. It was ${APPX[a.at]} a second ago. You HAVE to find Mike's appendix."`, [['I will find it', () => toast("New quest: find Mike's appendix.")], ['...Why me', () => toast("New quest: find Mike's appendix. (You do not get a choice.)")]]);
      return true;
    }
    if (Math.random() > .3) return false;
    move(a); save();
    ui.choice(n.name, `"Mike's appendix? I JUST saw it ${APPX[a.at]}. It waved."`, [['On my way']]);
    return true;
  }

  /* ----- Dali: a baby on all fours. She is not one of the townsfolk, so nothing in the game can touch her. ----- */
  const DALI_SPOTS = [[24, 27], [30, 33], [-12, 28], [-60, 30], [6, -34], [-36, -48], [0, -70], [-100, 60], [64, 88], [110, 28]];   // lawns, well away from the road
  const dali = (() => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const skin = std('#ffd3bb'), onesie = std('#ffc2dc'), red = std('#d9481c', { roughness: .55 }), eye = std('#2a5a8a', { roughness: .2 }), white = std('#ffffff'), rosy = std('#ff9a9a');
    put(body, ball(.17), onesie, 0, .3, -.06).scale.set(1, .85, 1.35);
    put(body, ball(.15), onesie, 0, .28, -.25);
    put(body, ball(.17), skin, 0, .49, .22);
    for (const k of [-1, 1]) { put(body, ball(.038), white, k * .064, .5, .366); put(body, ball(.024), eye, k * .064, .5, .397); put(body, ball(.008), white, k * .072, .512, .42); put(body, ball(.028), rosy, k * .11, .445, .352).scale.z = .35; }
    put(body, ball(.014), rosy, 0, .465, .392); put(body, new THREE.TorusGeometry(.03, .008, 6, 10, Math.PI), std('#b0404a'), 0, .43, .378).rotation.z = Math.PI;
    for (let i = 0; i < 46; i++) { const a = i * 2.399, u = .25 + .75 * ((i * .618) % 1), r = Math.sqrt(1 - u * u) * .18; const hx = Math.cos(a) * r, hz = Math.sin(a) * r; if (hz > .09 && u < .8) continue; put(body, new THREE.TorusGeometry(.033, .016, 6, 10), red, hx, .49 + u * .18, .21 + hz).rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); }
    for (let i = 0; i < 14; i++) { const k = i % 2 ? 1 : -1; put(body, ball(.043), red, k * rr(.14, .19), .52 - rr(0, .12), .18 - rr(0, .09)); }
    const limb = (x, z) => { const q = new THREE.Group(); q.position.set(x, .26, z); body.add(q); put(q, tube(.048, .22, .04), onesie, 0, -.11, 0); put(q, ball(.047), skin, 0, -.22, .02); return q; };
    const limbs = [limb(-.13, .1), limb(.13, .1), limb(-.12, -.22), limb(.12, -.22)];
    g.add(label('Dali', '#ffb3d9', 1.05, 1.4));
    return { g, body, limbs, arms: [], legs: [], phase: 0 };
  })();
  stand(dali, DALI_SPOTS[0][0], DALI_SPOTS[0][1]);
  let daliTo = 1, daliSits = 0, daliMoved = 0;
  spot(dali, 2.2, 'Wave at Dali', () => { daliSits = 3; bubble({ g: dali.g }, pick(['Goo!', 'Ba ba!', '*giggles*', 'Dada?', 'Pbbbt!'])); audio.play('click'); });

  /* ----- Sammy Baum: a face carved to mog, legs that never learned ----- */
  const sam = person({ shirt: '#101014', pants: '#3c4658', shoes: '#f2f2f2', name: 'Sammy Baum', color: '#ffd76a', y: 2.45 });
  { const skin = std('#e8b894'), dark = std('#1c1210'), shade = std('#c9926c');
    put(sam.body, box(.27, .12, .24), skin, 0, 1.645, .025);                                   // the jaw
    put(sam.body, box(.11, .05, .05), skin, 0, 1.6, .14);                                      // the chin
    for (const k of [-1, 1]) {
      put(sam.body, box(.085, .032, .04), skin, k * .092, 1.725, .132).rotation.z = k * .5;    // cheekbones
      put(sam.body, box(.075, .028, .02), shade, k * .09, 1.685, .14).rotation.z = k * .6;     // hollows
      put(sam.body, box(.09, .022, .03), dark, k * .056, 1.79, .146).rotation.z = k * .2;      // heavy low brows
      put(sam.body, box(.06, .013, .02), std('#3a6ea8'), k * .055, 1.762, .158);               // hunter eyes
    }
    put(sam.body, box(.035, .075, .05), skin, 0, 1.725, .155); put(sam.body, box(.09, .014, .02), std('#9a5048'), 0, 1.66, .15);
    put(sam.body, box(.3, .1, .28), dark, 0, 1.9, -.01); put(sam.body, box(.24, .08, .12), dark, .03, 1.95, .1).rotation.z = -.18; }
  stand(sam, 14, -7);
  let samTo = [-60, -7];
  spot(sam, 2.8, 'Talk to Sammy Baum', talk(sam, ['No, you can\'t come in my house. You could chill on my porch tho.']));

  /* ----- Leq: rain frogs, all of them, every one named Leq ----- */
  const HOMES = [[31, 26], [56, 86], [-146, 27], [-34, 30]];
  const frogs = [], skinA = std('#a8744c', { roughness: .9 }), skinB = std('#8d5f3e', { roughness: .9 }), belly = std('#e8c9a0'), black = std('#120c08', { roughness: .2 }), shine = std('#ffffff', { emissive: '#888888' });
  HOMES.forEach(([hx, hz]) => {
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
      const hide = i % 2 ? skinA : skinB, size = rr(.75, 1.25);
      put(b, ball(.24), hide, 0, .2, 0).scale.set(1.1, .85, 1);
      put(b, ball(.17), belly, 0, .15, .1).scale.set(1.05, .75, .8);
      for (const k of [-1, 1]) { put(b, ball(.052), black, k * .09, .3, .19); put(b, ball(.015), shine, k * .1, .315, .236); put(b, box(.075, .014, .03), hide, k * .09, .35, .21).rotation.z = -k * .35;
        put(b, ball(.06), hide, k * .19, .05, .14).scale.y = .5; put(b, ball(.085), hide, k * .22, .07, -.1).scale.y = .6; }
      put(b, new THREE.TorusGeometry(.055, .008, 5, 10, Math.PI), black, 0, .185, .252);      // the permanent frown
      b.scale.setScalar(size);
      g.add(label('Leq', '#c9f7a0', .72 * size, .8));
      const a = i * 1.26, x = hx + Math.cos(a) * rr(.6, 2.4), z = hz + Math.sin(a) * rr(.6, 2.4);
      g.position.set(x, Math.max(0, height(x, z)), z); g.rotation.y = rr(0, 6); scene.add(g);
      const f = { g, b, hx, hz, size, wait: rr(0, 4), hop: 0, vx: 0, vz: 0 }; frogs.push(f);
      spot(f, 1.6, 'Squeeze Leq gently', () => { f.hop = .001; f.vx = f.vz = 0; bubble({ g: f.g }, pick(['meep', 'squeak!', '*puffs up*', 'mrrp', 'eee'])); audio.play('pickup'); });
    }
  });
  function hopFrogs(dt) {
    for (const f of frogs) {
      follow(f); f.it.pos.y = f.g.position.y + .4;
      if (!(f.g.visible = dist(f.g) < 55)) continue;
      if (f.hop > 0) {
        f.hop += dt / .45; const x = f.g.position.x + f.vx * dt, z = f.g.position.z + f.vz * dt;
        if (free(x, z)) f.g.position.set(x, Math.max(0, height(x, z)), z);
        f.b.position.y = Math.sin(Math.min(1, f.hop) * Math.PI) * .35; f.b.scale.y = f.size * (1 + Math.sin(f.hop * Math.PI) * .15);
        if (f.hop >= 1) { f.hop = 0; f.b.position.y = 0; f.b.scale.y = f.size; }
      } else {
        f.b.scale.y = f.size * (1 + Math.sin(t * 3 + f.wait) * .05);                          // breathing
        if ((f.wait -= dt) <= 0) { f.wait = rr(1.5, 6); const p = f.g.position, home = Math.hypot(f.hx - p.x, f.hz - p.z) > 3.5, a = home ? Math.atan2(f.hx - p.x, f.hz - p.z) : rr(0, 6.28); f.g.rotation.y = a; f.vx = Math.sin(a) * 1.3; f.vz = Math.cos(a) * 1.3; f.hop = .001; }
      }
    }
  }

  /* ----- Treesh: a skinny kid with big glasses and an eyepatch over his left eye (his left is +x) ----- */
  const treesh = person({ shirt: '#3f8f5a', pants: '#b59a6a', shoes: '#f2f2f2', hair: '#6a4424', name: 'Treesh', color: '#9dffc0', y: 2.3 });
  { const rim = std('#141418'), black = std('#050505'), hair = std('#6a4424');
    for (const k of [-1, 1]) { for (const [w, h, ox, oy] of [[.1, .014, 0, .032], [.1, .014, 0, -.032], [.014, .075, .046, 0], [.014, .075, -.046, 0]]) put(treesh.body, box(w, h, .012), rim, k * .06 + ox, 1.752 + oy, .166); }
    put(treesh.body, box(.028, .012, .012), rim, 0, 1.766, .166);
    put(treesh.body, box(.085, .064, .014), black, .058, 1.752, .158);
    put(treesh.body, new THREE.TorusGeometry(.156, .007, 5, 24), black, 0, 1.775, 0).rotation.set(Math.PI / 2, -.16, 0);
    for (let i = 0; i < 12; i++) put(treesh.body, ball(.06), hair, rr(-.11, .11), rr(1.85, 1.9), rr(-.07, .09));
    put(treesh.body, box(.2, .06, .02), std('#f4f4f2'), 0, 1.53, .128);
    treesh.g.scale.set(.84, .86, .84); }
  stand(treesh, -28, 27);
  let treeshTo = [-14, 32], treeshRest = 1;
  spot(treesh, 2.8, 'Talk to Treesh', talk(treesh, ['The patch? I see more with one eye than you do with two.', 'Treesh. No last name. Do not look into it.', 'I am basically a pirate. A pirate with homework.', 'Which side is it on? MY left. Keep up.']));

  /* ----- Big T Edibles: every grown-up in sight grows a backside. Dali and Treesh are children and are left alone. ----- */
  const cheek = ball(.17), tints = ['#5b7fc2', '#57576a', '#a8855c', '#6c946c', '#b85566', '#8a8a9a'].map((c) => std(c));
  const butts = new Map();
  let thick = false;
  function butt(parent, y, z, i, m) {
    let b = butts.get(parent);
    if (!b) { b = new THREE.Group(); for (const k of [-1, 1]) put(b, cheek, m || tints[i % tints.length], k * .17, 0, 0).scale.set(1.35, 1.3, 1.45); b.position.set(0, y, z); parent.add(b); butts.set(parent, b); }
    return b;
  }
  function thicken(on) {
    if (!on) { if (thick) butts.forEach((b) => (b.visible = false)); thick = false; return; }
    thick = true;
    const grow = (b, k) => { b.visible = true; const j = Math.sin(t * 9 + k) * .05; b.scale.set(on * (1.15 + j), on * (1.15 - j), on * 1.15); };
    G.npcs.forEach((n, i) => { if (!n.kind && n.body) grow(butt(n.body, .9, -.22, i), i); });
    [lady, joe, chi, levy, zeke, sam, ...agents].forEach((q, i) => grow(butt(q.body, .9, -.22, i + 1, q.pants), i));
    others.forEach(({ parent, y, z }, i) => grow(butt(parent, y, z, i), i));
    grow(butt(tee.body, .75, -.34, 4, tints[4]), 2);
    peers().forEach((p, i) => { if (p.body) grow(butt(p.body, .9, -.19, i + 2), i); });
  }

  /* ----- Pearking, a demon. He drifts over the whole map; get too close outdoors and he shuts you up and helps himself. ----- */
  const HAUNT = [[0, 20], [90, -30], [-80, -40], [-150, 60], [-60, 90], [60, 100], [130, 40], [40, -90], [-200, 0], [-110, 100]];
  const king = (() => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const hide = std('#6a0f1c', { roughness: .5 }), dark = std('#1a0508'), bone = std('#e8d8b0'), crown = std('#e8b93c', { metalness: .9, roughness: .25, emissive: '#3a2600' });
    const fire = new THREE.MeshBasicMaterial({ color: '#ffe14a', toneMapped: false });
    const pear = new THREE.LatheGeometry([[0, 0], [.34, .05], [.56, .3], [.54, .62], [.34, .95], [.26, 1.2], [.28, 1.42], [.18, 1.62], [0, 1.68]].map(([r, y]) => new THREE.Vector2(r, y)), 22);
    put(body, pear, hide, 0, .5, 0);
    for (const k of [-1, 1]) {
      put(body, ball(.055), fire, k * .11, 1.82, .26); put(body, box(.14, .03, .03), dark, k * .11, 1.9, .27).rotation.z = k * .45;
      put(body, new THREE.ConeGeometry(.07, .42, 8), bone, k * .24, 2.2, 0).rotation.z = -k * .55;
      const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(1.2, .7); wing.lineTo(1.0, .15); wing.lineTo(1.25, -.2); wing.lineTo(.75, -.1); wing.lineTo(.65, -.55); wing.lineTo(.35, -.2); wing.closePath();
      const w = put(body, new THREE.ShapeGeometry(wing), std('#24060c', { side: THREE.DoubleSide }), k * .4, 1.45, -.3); w.scale.set(k * .75, .75, 1); w.name = 'wing';
    }
    put(body, box(.26, .06, .03), dark, 0, 1.66, .27); for (const x of [-.07, .07]) put(body, new THREE.ConeGeometry(.025, .08, 6), bone, x, 1.62, .29).rotation.x = Math.PI;
    put(body, tube(.17, .14, .2), crown, 0, 2.2, 0); for (let i = 0; i < 5; i++) put(body, new THREE.ConeGeometry(.04, .14, 6), crown, Math.cos(i * 1.257) * .15, 2.33, Math.sin(i * 1.257) * .15);
    const arms = [-1, 1].map((k) => { const a = new THREE.Group(); a.position.set(k * .4, 1.45, 0); body.add(a); put(a, tube(.055, .9, .035), hide, 0, -.45, 0); for (let i = -1; i <= 1; i++) put(a, new THREE.ConeGeometry(.018, .2, 5), bone, i * .045, -.99, 0).rotation.x = Math.PI; return a; });
    g.add(label('Pearking', '#ff4a4a', 2.9, 2));
    return { g, body, arms, wings: body.children.filter((c) => c.name === 'wing') };
  })();
  stand(king, HAUNT[4][0], HAUNT[4][1]);
  let kingTo = 0, kingRest = 30, chasing = false, lockT = 0, sleeve = 0;
  function haunt(dt) {
    const p = king.g.position, d = dist(king.g);
    king.g.visible = d < 90;
    king.body.position.y = .35 + Math.sin(t * 2.2) * .18; king.wings.forEach((w, i) => (w.rotation.y = Math.sin(t * 5) * .5 * (i ? -1 : 1)));
    kingRest = Math.max(0, kingRest - dt);
    if (lockT > 0) {
      lockT -= dt;
      const a = player.yaw; p.x = player.pos.x - Math.sin(a) * 1.7; p.z = player.pos.z - Math.cos(a) * 1.7;   // right in your face
      king.g.rotation.y = Math.atan2(player.pos.x - p.x, player.pos.z - p.z);
      king.arms[1].rotation.set(-2.5, 0, -.55);                                                              // one claw to his lips
      king.arms[0].rotation.set(sleeve > 0 ? -1.4 + Math.sin(t * 14) * .3 : 0, 0, -.1);
      if (sleeve > 0 && (sleeve -= dt) <= 0) { const took = rob(); audio.play('no'); toast(took ? `Pearking took ${took}.` : 'Pearking found your pockets empty and looked insulted.'); save(); }
      if (lockT <= 0) { kingRest = 240; const far = HAUNT.map((h, i) => [Math.hypot(h[0] - player.pos.x, h[1] - player.pos.z), i]).sort((a, b) => b[0] - a[0])[Math.floor(Math.random() * 3)][1]; p.x = HAUNT[far][0]; p.z = HAUNT[far][1]; audio.play('whoosh'); toast('He is gone. For now.'); }
      return;
    }
    const open = !safe() && !G.driving && player.pos.y < 4 && player.pos.x > -1000;
    const hunting = open && kingRest <= 0 && d < (chasing ? 30 : 16);
    if (hunting && !chasing) { toast('Something is shushing behind you. RUN.'); audio.play('robot'); }
    chasing = hunting;
    const [tx, tz] = chasing ? [player.pos.x, player.pos.z] : HAUNT[kingTo];
    const dx = tx - p.x, dz = tz - p.z, far = Math.hypot(dx, dz);
    if (far < 1) kingTo = Math.floor(Math.random() * HAUNT.length);
    else { const step = Math.min((chasing ? 4.6 : 3) * dt, far); p.x += dx / far * step; p.z += dz / far * step; king.g.rotation.y = Math.atan2(dx, dz); }
    p.y = Math.max(0, height(p.x, p.z));
    king.arms.forEach((a, i) => a.rotation.set(chasing ? -1.5 + Math.sin(t * 8 + i * 3) * .25 : Math.sin(t * 1.7 + i * 2) * .2, 0, (i ? 1 : -1) * .35));
    if (chasing && dist(king.g) < 1.5) { chasing = false; lockT = 5; sleeve = 2.6; lock(5); bubble({ g: king.g }, 'SHHHHHHHH.'); audio.play('exhale'); toast('Pearking has you. You cannot move.'); }
    else if (king.g.visible && d < 14 && (king.wait = (king.wait ?? 3) - dt) <= 0) { king.wait = rr(4, 9); bubble({ g: king.g }, pick(['shhh…', 'Quiet now.', 'What is in your pockets?', 'The king is listening.'])); }
  }

  /* ----- Miz: frog-faced, built like a fridge, fixes air conditioners and sells on the side. He works his way round the AC units. ----- */
  const miz = (() => {
    const green = '#5fbf4a', m = person({ skin: green, shirt: '#e8e8e8', pants: '#2c3e57', shoes: '#4a3320', name: 'Miz', color: '#8dff7a' });
    const skin = std(green, { roughness: .6 }), white = std('#f6f4e8'), dark = std('#12210e'), lip = std('#2f7a28');
    const headOn = m.body.children.filter((c) => Math.abs(c.position.y - 1.62) < .25 && c !== m.head && !c.isSprite); headOn.forEach((c) => (c.visible = false));
    m.head.visible = false;
    put(m.body, ball(.2), skin, 0, 1.66, 0).scale.set(1.45, .85, 1.1);                                   // wide flat frog head
    for (const k of [-1, 1]) { put(m.body, ball(.1), skin, k * .15, 1.84, .06); put(m.body, ball(.075), white, k * .15, 1.86, .13); put(m.body, ball(.032), dark, k * .15, 1.86, .2); put(m.body, ball(.014), dark, k * .045, 1.72, .22); }
    put(m.body, box(.42, .025, .03), lip, 0, 1.6, .215);
    // muscles
    for (const k of [-1, 1]) { put(m.body, ball(.17), skin, k * .15, 1.3, .1).scale.set(1, .75, .6); put(m.body, ball(.16), skin, k * .34, 1.42, 0); }
    m.arms.forEach((a, i) => { put(a, ball(.135), skin, (i ? 1 : -1) * .04, -.2, 0).scale.set(1, 1.35, 1); put(a, ball(.105), skin, (i ? 1 : -1) * .03, -.45, .01).scale.set(1, 1.5, 1); });
    put(m.body, box(.5, .09, .28), std('#6b4a22'), 0, .93, 0); for (const x of [-.2, -.08, .2]) put(m.body, box(.04, .2, .04), std('#c9d2da', { metalness: .8, roughness: .3 }), x, .84, .16);   // tool belt
    put(m.arms[1], box(.3, .16, .14), std('#c8281c'), .04, -.72, 0); put(m.arms[1], box(.14, .03, .03), dark, .04, -.62, 0);                                                                       // toolbox
    m.g.scale.set(1.18, 1.05, 1.15);
    return m;
  })();
  const UNITS = [[20, 30], [-30, 46], [70, -20], [-70, -10], [10, 66]];
  const units = UNITS.map(([x, z]) => {
    const u = new THREE.Group(); u.position.set(x, height(x, z), z); scene.add(u);
    put(u, box(1, .8, .8), std('#c4ccd2', { metalness: .5, roughness: .5 }), 0, .4, 0); put(u, tube(.3, .06), std('#33393f'), 0, .83, 0); for (let i = -3; i <= 3; i++) put(u, box(.02, .5, .02), std('#5a646c'), i * .12, .42, .41);
    addSolid({ x0: x - .5, x1: x + .5, y0: 0, y1: .85, z0: z - .4, z1: z + .4 });
    return u.position;
  });
  let mizAt = 0, mizFix = 8;
  stand(miz, UNITS[0][0], UNITS[0][1] + 1.1); miz.g.rotation.y = Math.PI;
  function hvac(dt) {
    const p = miz.g.position, u = units[mizAt], tx = u.x, tz = u.z + 1.1, dx = tx - p.x, dz = tz - p.z, far = Math.hypot(dx, dz), near = dist(miz.g);
    miz.g.visible = near < 90;
    if (ui.open && near < 4) return;
    if (far > .1) { const step = Math.min(2.2 * dt, far); p.x += dx / far * step; p.z += dz / far * step; p.y = height(p.x, p.z); miz.g.rotation.y = Math.atan2(dx, dz); swing(miz, t, true, 7, .6); }
    else {
      swing(miz, t, false);
      if (near < 3.5) { miz.g.rotation.y = Math.atan2(player.pos.x - p.x, player.pos.z - p.z); miz.arms[0].rotation.x = 0; }                                   // turns round to do business
      else { miz.g.rotation.y = Math.PI; miz.arms[0].rotation.x = -1.1 + Math.sin(t * 9) * .35; }                                                               // wrenching
      if ((mizFix -= dt) <= 0) { mizFix = rr(14, 26); mizAt = (mizAt + 1) % units.length; }
      else if (near < 12 && (miz.wait = (miz.wait ?? 2) - dt) <= 0) { miz.wait = rr(5, 9); bubble({ g: miz.g }, pick(['Your compressor is cooked, bro.', 'Ribbit. Needs freon.', 'HVAC and a lil something on the side.', 'I do ducts AND deals.', 'Change your filter. Ribbit.'])); audio.play('tap'); }
    }
  }
  const STASH = [['moonlit', 30], ['trail', 26], ['goldline', 33], ['sunny', 21], ['bigtedibles', 22]];
  function talkMiz() {
    const goods = STASH.filter(([id]) => ITEM[id]).map(([id, cost]) => [`${ITEM[id].name} · $${cost}`, () => {
      if (G.s.cash < cost) return toast('"No cash, no cold air, no nothing." Ribbit.');
      G.s.cash -= cost; const e = (G.s.inv[id] ||= { qty: 0 }); e.qty++; audio.play('yes'); toast(`Miz slid you ${ITEM[id].name} out of a duct.`); save(); talkMiz();
    }]);
    ui.choice('Miz · Heating, Cooling & Other', '"Ribbit. You calling about the AC, or the OTHER thing?"', [...goods,
      ['Fix my AC · $15', () => { if (G.s.cash < 15) return toast('"Then sweat."'); G.s.cash -= 15; ui.close(); audio.play('tap'); toast('Miz flexed at it. It works now. Somehow.'); save(); }],
      ['Leave', () => ui.close()]]);
  }
  G.interact.push({ pos: miz.g.position, r: 2.6, label: () => 'Miz (HVAC)', act: talkMiz });

  let t = 0;
  function update(dt) {
    t += dt;
    const show = (q) => (q.g.visible = dist(q.g) < 80);

    if (!walk(lady.g, ladyTo[0], ladyTo[1], 5.2, dt)) ladyTo = [rr(-100, 108), pick(TOWN)];
    swing(lady, t, true, 1.1, 14); lady.arms.forEach((a, i) => { a.rotation.x = -2.8 + Math.sin(t * 17 + i * 3) * .6; }); follow(lady);
    if (show(lady)) say(lady, ['ABE!', 'ABE!!', 'AAAAABE!', 'ABE! ABE!'], dt, 45, .9, 2.4);

    if (!walk(tee.g, ROAM[teeTo][0], ROAM[teeTo][1], 2, dt)) teeTo = (teeTo + 1 + Math.floor(Math.random() * 3)) % ROAM.length;
    tee.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 6) * .5 * (i ? -1 : 1))); tee.body.rotation.z = Math.sin(t * 3) * .05; follow(tee);
    if (show(tee) && dist(tee.g) < 16 && (tee.wait = (tee.wait ?? 2) - dt) <= 0) { tee.wait = rr(5, 10); tuh(); }

    if (tipped > 0) {
      if ((tipped -= dt) <= 0) agents.forEach((q, i) => q.g.position.set(-30 - i * 1.4, 0, -7));
      agents.forEach((q, i) => { swing(q, t, false); q.body.rotation.x = .25 + Math.sin(t * 1.3 + i * 2) * .2; q.g.rotation.y = Math.sin(t * .5 + i * 3) * 2; });
    } else {
      const moving = dist(agents[0].g) > 2.6 && dist(agents[1].g) > 2.6;
      agents.forEach((q) => (q.body.rotation.x = 0));
      if (moving) {
        if (!walk(agents[0].g, fbiTo[0], fbiTo[1], 1.5, dt)) fbiTo = [rr(-90, 100), pick([-6.8, 6.8])];
        const p = agents[0].g.position, a = agents[0].g.rotation.y; walk(agents[1].g, p.x + Math.cos(a) * 1.3, p.z - Math.sin(a) * 1.3, 2.2, dt);
      }
      agents.forEach((q) => swing(q, t, moving, .55, 6.5));
    }
    agents.forEach((q) => { follow(q); if (show(q)) say(q, ['Have you seen Jacob?', 'Jacob. Tall? Short? We do not know.', 'Jacob, we know you can hear us.', 'Copy. Still no Jacob.'], dt, 11, 6, 14); });

    if (dist(joe.g) > 2.4) { if (!walk(joe.g, joeTo[0], joeTo[1], 6, dt)) joeTo = [rr(-105, 115), pick([-2.6, 2.6])]; joe.legs.forEach((l, i) => (l.rotation.x = -1.1 + Math.sin(t * 9 + i * Math.PI) * .4)); }
    joe.arms.forEach((a) => (a.rotation.x = -1.15)); follow(joe);
    if (show(joe)) say(joe, ['Ring ring!', 'Coming through, coming through!', 'Gut voch!'], dt, 14, 5, 11);

    let chiMoving = false;
    if (chiRest > 0) chiRest -= dt; else if (dist(chi.g) > 2.4) { chiMoving = walk(chi.g, chiTo[0], chiTo[1], .9, dt); if (!chiMoving) { chiRest = rr(2, 8); chiTo = [rr(-16, 2), rr(22, 36)]; } }
    swing(chi, t, chiMoving, .35, 4.5); follow(chi); if (show(chi)) say(chi, ['Bro.', 'They keep sliding.', 'Vibes.'], dt, 9, 6, 12);

    follow(levy); show(levy); swing(levy, t, false); if (levy.g.visible) say(levy, ['Shaindy...', 'Did Shaindy call?', 'Shaindy would love this link.', 'Is that Shaindy? No. It is you.'], dt, 14, 5, 9);

    /* it backs up, revs, and goes again */
    cycle += dt; const c = cycle % 4.2;
    const x = c < 2 ? TRAILER.to - (TRAILER.to - TRAILER.from) * (c / 2) : c < 2.9 ? TRAILER.from + Math.sin(c * 60) * .04 : c < 3.4 ? TRAILER.from + (TRAILER.to - TRAILER.from) * ((c - 2.9) / .5) ** 2 : TRAILER.to;
    trailer.position.x = x; solid.x0 = x - 2.85; solid.x1 = x + 2.85;
    const hit = c >= 3.35 || c < .9;
    if (hit) {
      const k = c >= 3.35 ? c - 3.35 : c + .85;          /* seconds since impact */
      zeke.g.position.set(ZEKE_AT + Math.min(k, 1) * 3.2, Math.max(0, Math.sin(Math.min(k, 1) * Math.PI)) * 2.2, TRAILER.z); zeke.g.rotation.z = -Math.min(k * 9, Math.PI * 2);
      if (!flung) { flung = true; if (dist(zeke.g) < 40) { audio.play('thud'); bubble({ g: zeke.g }, pick(['OOF!', 'NOT AGAIN!', 'MY SPOT!', 'OW! RUDE!'])); } }
    } else {
      flung = false; zeke.g.rotation.z = 0;
      const back = zeke.g.position.x > ZEKE_AT + .1;
      zeke.g.position.set(Math.max(ZEKE_AT, zeke.g.position.x - dt * 2.4), 0, TRAILER.z); zeke.g.rotation.y = -Math.PI / 2; swing(zeke, t, back);
    }
    follow(zeke); show(zeke);
    /* standing in front of it is exactly as bad as it sounds */
    if (c > 2.9 && c < 3.4 && !G.driving && Math.abs(player.pos.z - TRAILER.z) < 1.6 && player.pos.x > x + 2.5 && player.pos.x < x + 4 && player.pos.y < 2) { player.vel.x = 11; player.vel.y = 5; player.grounded = false; player.pos.y += .2; audio.play('thud'); toast('The trailer got you too.'); }
    if (!G.driving && player.pos.y < 2.9 && Math.abs(player.pos.x - x) < 3.1 && Math.abs(player.pos.z - TRAILER.z) < 1.6) player.pos.z = TRAILER.z + (player.pos.z >= TRAILER.z ? 1.75 : -1.75);   // it never swallows you; it shoves you aside

    /* Dali: crawl, stop for a look, crawl on; turns up somewhere new when nobody is watching */
    const far = dist(dali.g);
    if ((daliMoved += dt) > 150 && far > 90) { daliMoved = 0; const k = Math.floor(Math.random() * DALI_SPOTS.length); dali.g.position.set(DALI_SPOTS[k][0], height(...DALI_SPOTS[k]), DALI_SPOTS[k][1]); daliTo = k; }
    let crawling = false;
    if (daliSits > 0) { daliSits -= dt; dali.g.rotation.y = Math.atan2(player.pos.x - dali.g.position.x, player.pos.z - dali.g.position.z); }
    else {
      const [hx, hz] = DALI_SPOTS[daliTo], ox = Math.sin(t * .21) * 4, oz = Math.cos(t * .17) * 3;
      crawling = walk(dali.g, hx + ox, hz + oz, .7, dt);
      if (!crawling) { daliSits = rr(1, 4); daliTo = Math.floor(Math.random() * DALI_SPOTS.length); }
    }
    const wig = crawling ? Math.sin(t * 9) * .6 : 0;
    dali.limbs.forEach((l, i) => (l.rotation.x = i === 0 || i === 3 ? wig : -wig)); dali.body.rotation.z = crawling ? Math.sin(t * 9) * .05 : 0;
    follow(dali); if (show(dali)) say(dali, ['Goo goo!', 'Ba!', '*giggles*'], dt, 8, 6, 12);

    /* Sammy: knees to his chin on one side, a drag on the other, the whole torso along for the ride */
    const strut = dist(sam.g) > 2.4;
    if (strut && !walk(sam.g, samTo[0], samTo[1], 1.3 + Math.max(0, Math.sin(t * 5)) * 1.2, dt)) samTo = [rr(-95, 105), pick([-7, 7])];
    const w = strut ? t * 5 : 0;
    sam.legs[0].rotation.x = -Math.max(0, Math.sin(w)) * 1.7; sam.legs[1].rotation.x = Math.sin(w + 1.9) * .25; sam.legs[1].rotation.z = .18;
    sam.arms[0].rotation.x = Math.sin(w * .5) * 1.4; sam.arms[1].rotation.z = .9 + Math.sin(w * 2) * .5;
    sam.body.rotation.z = strut ? Math.sin(w) * .2 : 0; sam.body.rotation.x = strut ? -.16 : 0; sam.body.position.y = strut ? Math.abs(Math.sin(w)) * .14 : 0;
    follow(sam); if (show(sam)) say(sam, ['Mog.', 'Do not mind the walk.', 'Jawline check.'], dt, 10, 6, 12);
    hopFrogs(dt);
    haunt(dt);
    hvac(dt);
    thicken(Math.min(1, G.fx.thicc || 0) > .03 ? Math.min(1, G.fx.thicc) : 0);
    let kidMoving = false;
    if (treeshRest > 0) treeshRest -= dt; else if (dist(treesh.g) > 2.4) { kidMoving = walk(treesh.g, treeshTo[0], treeshTo[1], 1.4, dt); if (!kidMoving) { treeshRest = rr(1, 6); treeshTo = [rr(-34, -10), rr(22, 36)]; } }
    swing(treesh, t, kidMoving, .6, 9); follow(treesh); if (show(treesh)) say(treesh, ['Arr.', 'Nobody saw that.', 'My glasses have glasses.'], dt, 9, 7, 13);

    const a = appx();
    if (a.on && !G.driving && Math.hypot(player.pos.x - APPX_AT[a.at][0], player.pos.z - APPX_AT[a.at][1]) < 3.5) {
      a.miss++; move(a); save(); audio.play('no');
      toast(pick(["Mike's appendix was JUST here.", 'There is a note: "you missed me. -appendix"', 'Only a damp outline remains.', 'You almost had it. You did not.']) + ` Try ${APPX[a.at]}.`);
    }
  }

  function chips() { const a = appx(); return a.on ? [`Mike's appendix — try ${APPX[a.at]} (missed ${a.miss})`] : []; }
  function marks() {
    const out = [[tee, 'T', '#ff6b6b', 'The T'], [lady, 'A', '#ff8fc7', 'Crazy Lady'], [agents[0], 'F', '#8ab4ff', 'FBI'], [joe, 'J', '#ffe08a', 'Biker Joe'], [chi, 'S', '#9ad7ff', 'Saggy Chi'], [zeke, 'Z', '#b6ff9a', 'Zeke'], [dali, 'D', '#ffb3d9', 'Dali'], [sam, 'B', '#ffd76a', 'Sammy Baum'], [treesh, 'E', '#9dffc0', 'Treesh'], [king, '☠', '#ff4a4a', 'Pearking'], [miz, 'M', '#8dff7a', 'Miz'], ...[0, 5, 10, 15].map((i) => [frogs[i], 'L', '#c9f7a0', 'Leq'])]
      .map(([q, ch, color, label]) => ({ x: q.g.position.x, z: q.g.position.z, ch, color, label }));
    const a = appx(); if (a.on) out.push({ x: APPX_AT[a.at][0], z: APPX_AT[a.at][1], ch: '?', color: '#ffd23f', label: "Mike's appendix" });
    return out;
  }
  return { update, chips, marks, appendix, lady, tee, agents, joe, chi, levy, zeke, trailer, dali, sam, frogs, treesh, king, miz, talkMiz, wake: () => (kingRest = 0) };
}
