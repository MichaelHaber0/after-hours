import * as THREE from 'three';
import { G, V, pick, rr, mat } from './util.js';
import { height } from './world.js';

const at = (x, z) => [x, z];
/* each job: the creature who gives it, what has to be visited, what it pays, and the way it goes strange (twist) */
export const QUESTS = {
  dog: { title: 'The Screaming Egg', who: 'Pebbles', kind: 'rock', pos: at(16, 12.6), pay: 60, verb: 'Grab the screaming egg', prop: 'egg', twist: 'flee', spots: [at(139, 31)],
    lines: ['I am a rock. These are my chicken feet. Do not make it weird.', 'I drew this face on myself. Nailed it.', 'Bawk. Sorry. It comes with the feet.'],
    offer: 'I laid an egg. I am a ROCK. It screamed and rolled to Driftwood Beach. Catch it before it has opinions.', thanks: 'My child! It has your eyes. I did not ask how.', pop: 'The egg screams your name. You never told it your name.' },
  photos: { title: 'Holes in Tuesday', who: 'Zorbo the Unwise', kind: 'wizard', pos: at(7, -61), pay: 90, verb: 'Peek into the hole', prop: 'portal', twist: 'warp', spots: [at(-147.6, -82.5), at(192, 0), at(22, 26.6)],
    lines: ['I turned my lunch into a smaller lunch.', 'Never ask a wizard what year it is. We cry.', 'My staff is just a stick with ambition.'],
    offer: 'Someone, who is me, poked three holes in Tuesday. Radio tower, end of the pier, park fountain. Look into each so it knows it is being watched.', thanks: 'Tuesday is sealed. Mostly. Do not go near 3:15.', pop: 'Something in the hole looks back and waves.' },
  litter: { title: 'Loose Nightmares', who: 'Gary (a Ghost)', kind: 'ghost', pos: at(-116, 3.5), pay: 75, verb: 'Bag the nightmare', prop: 'nightmare', twist: 'float', repeat: true, spots: [at(-128, 5), at(-143, 17), at(-154, -7), at(-178, -23), at(-150, -55), at(-160, 58)],
    lines: ['Boo. Sorry. Reflex.', 'I died of embarrassment. Literally.', 'Being see-through is great for honesty.'],
    offer: 'My bad dreams got out and they are floating round the forest. Six of them. One is about a spelling test.', thanks: 'I will sleep tonight. I do not sleep. Thanks anyway.', pop: 'It was the dream where your teeth are tiny doors.' },
  books: { title: 'Books With Wings', who: 'Channel Nine', kind: 'tv', pos: at(9, -80), pay: 65, verb: 'Catch the flapping book', prop: 'bird', twist: 'float', repeat: true, spots: [at(-88, -8), at(-36, -8), at(-24, 8.4), at(16, 21)],
    lines: ['*kssht* ...and now, your forecast: eyes.', 'You are being recorded by a sandwich.', 'Please stand by. No, closer.'],
    offer: '*kssht* FOUR LIBRARY BOOKS HATCHED. They are flapping round the laundromat, the cinema, the diner and the park. *kssht*', thanks: 'TONIGHT ON CHANNEL NINE: a hero who reads to the end.', pop: 'The book flaps, sighs, and reads you a line about yourself.' },
  wood: { title: 'Crying Logs', who: 'Prickly Sue', kind: 'cactus', pos: at(-145, 45), pay: 45, verb: 'Comfort the log', prop: 'log', twist: 'hop', repeat: true, spots: [at(-140, 40), at(-148, 34), at(-166, 58), at(-135, 67), at(-154, 70)],
    lines: ['Free hugs. Terms apply.', 'Howdy. I have not had water since June.', 'I am very soft on the inside. Do not check.'],
    offer: 'Five logs round camp are hopping and bawling. They heard what campfires are. Go calm them down, partner.', thanks: 'They think they are benches now. Best for everyone.', pop: 'The log sniffles and asks if you are its stump.' },
  race: { title: 'The Melting Grand Prix', who: 'Sir Ribbington', kind: 'frog', pos: at(72, -8.6), pay: 120, verb: '', repeat: true, timed: 70, drive: true, route: true, twist: 'melt', spots: [at(60, 0), at(60, 60), at(0, 60), at(-60, 60), at(-60, 0), at(0, 0)],
    lines: ['Ribbit, old sport.', 'I was a prince. It was worse.', 'My monocle is for a different eye.'],
    offer: 'I say! Race the loop through six rings in 70 seconds while the road melts. Fetch a motorcar and do try not to taste the colours.', thanks: 'Splendid! I ate a fly in your honour.' },
  jog: { title: 'Moon Legs', who: 'Sporian', kind: 'mushroom', pos: at(6, 8.6), pay: 50, verb: '', repeat: true, timed: 40, route: true, twist: 'moon', spots: [at(11.5, 12), at(32.5, 12), at(32.5, 32), at(11.5, 32), at(11.5, 12)],
    lines: ['Do not lick me. We just met.', 'I grew here overnight and I have no regrets.', 'My cousins are under your feet right now.'],
    offer: 'Breathe my spores, friend. Your legs will forget gravity. Bounce through every ring round the park in 40 seconds.', thanks: 'You floated like a true fungus.' },
  pizza: { title: 'Pizza for Invisible People', who: 'Blorp', kind: 'alien', pos: at(-13, 8.6), pay: 85, verb: 'Hand pizza to nobody', prop: 'saucer', twist: 'float', repeat: true, timed: 120, spots: [at(-40, 65), at(12, 55), at(38, 65)],
    lines: ['Greetings, soup.', 'On my planet, you are a hat.', 'I have studied your species. You love receipts.'],
    offer: 'Three invisible customers on Maple Street are very hungry and slightly in the fourth dimension. Two of your minutes.', thanks: 'They tipped in a colour you cannot see. Here is money instead.', pop: 'Invisible hands take the box. Something invisible burps.' },
  cab: { title: 'Drive the Moon Home', who: 'Moonface', kind: 'moon', pos: at(46, -8.6), pay: 95, verb: '', repeat: true, timed: 75, drive: true, route: true, twist: 'melt', spots: [at(20, 0), at(-60, 30), at(-20, 60), at(60, 30), at(100, 0)],
    lines: ['I only come out when I am out.', 'The tides are my fault. Sorry about your socks.', 'Do I look full to you?'],
    offer: 'I fell out of the sky and I cannot walk home. Grab a car. Five rings, in order, 75 seconds, before morning notices.', thanks: 'Home. Look up later and I will pretend not to know you.' },
  flyers: { title: 'The Banana Revolution', who: 'Mr. Banana', kind: 'banana', pos: at(34, 8.6), pay: 70, verb: 'Slap up a giant poster', prop: 'poster', twist: 'giant', repeat: true, spots: [at(-40, 8.6), at(-8, -8.6), at(20, 8.6), at(52, -8.6), at(90, 8.6)],
    lines: ['Brothers. Sisters. Plantains.', 'They put us in bread. BREAD.', 'I am not ripe. I am READY.'],
    offer: 'The revolution needs posters. Very large ones. Five, downtown, before I go brown.', thanks: 'When the fruit rise, you will be spared.', pop: 'The poster winks. The banana on it was not winking before.' },
  shells: { title: 'Runaway Eyeballs', who: 'Iris', kind: 'eyeball', pos: at(120, 8.6), pay: 55, verb: 'Scoop the eyeball', prop: 'eyeball', twist: 'flee', repeat: true, spots: [at(130, -20), at(142, -38), at(152, -12), at(136, 16), at(155, 34), at(128, 44)],
    lines: ['I see you. That is the whole bit.', 'Blink twice if you are also an eye.', 'I once stared at a wall until it confessed.'],
    offer: 'My six spare eyes rolled off down the beach. They can see you coming, so be quick.', thanks: 'Now I can watch you from seven angles.', pop: 'Squish. Now you can briefly see the back of your own head.' },
  ribbons: { title: 'Tie Down the Sky', who: 'Toastmaster', kind: 'toaster', pos: at(-118, -5.5), pay: 110, verb: 'Tie the sky down', prop: 'balloon', twist: 'float', spots: [at(-205, -33), at(-232, 65), at(-154, -79), at(-196, 62)],
    lines: ['DING.', 'I have seen the inside of so much bread.', 'Never put a fork in a friend.'],
    offer: 'DING. The sky has come loose. Tie it down at the old cabin, the stone ring, the radio tower and past the far side of the lake.', thanks: 'DING. The sky is staying put. Have a crumb of money.', pop: 'You tie a knot. A cloud says ouch.' },
  wheel: { title: "The Wheel Lost Its Screams", who: "Clownless Carl", kind: 'eyeball', pos: at(-717, -181), pay: 130, verb: "Catch the runaway scream", prop: 'balloon', twist: 'float', repeat: true, spots: [at(-700, -170), at(-728, -214), at(-770, -176), at(-741, -160), at(-762, -216)],
    lines: ["I quit being a clown. The nose stayed.", "Screams are renewable. Do not tell the carousel.", "Everything here is a ride if you lack fear."],
    offer: "The ferris wheel dropped all its screams and now it goes round in total silence. It is AWFUL. Five balloons. Each one is full.", thanks: "Listen to that. Horrible. Perfect.", pop: "The balloon goes AAAAAA straight into your ear." },
  wheelpart: { title: "A Very Small Steering Wheel", who: "Glorp Junior", kind: 'alien', pos: at(-752, 126), pay: 140, verb: "Pick up the ship bit", prop: 'saucer', twist: 'float', repeat: true, spots: [at(-796, 96), at(-744, 88), at(-790, 134), at(-750, 142)],
    lines: ["Dad says I broke it. I only pressed everything.", "We came for your cheese. We stayed because we crashed.", "My other head is at school."],
    offer: "Pieces of our ship are all over your planet, which is rude of your planet. Four of them. Dad must never know.", thanks: "It will fly again, or at least fall upwards.", pop: "It beeps and calls you captain." },
  crumbs: { title: "Pretzel Heist", who: "Morsel", kind: 'mushroom', pos: at(-706, 296), pay: 120, verb: "Haul the giant crumb", prop: 'log', twist: 'hop', repeat: true, spots: [at(-700, 322), at(-740, 326), at(-702, 288), at(-736, 292), at(-722, 330)],
    lines: ["I have a tiny rucksack and huge plans.", "When he sighs we lose two weeks of work.", "Salt. So much salt. I am thriving."],
    offer: "He dropped a pretzel. Do you understand what this means for my family. Five crumbs, before he vacuums. He will not vacuum. BUT HE MIGHT.", thanks: "We eat like emperors until spring.", pop: "The crumb weighs as much as your regrets." },
  memories: { title: "Lost Footage", who: "The Projectionist", kind: 'tv', pos: at(-735, -344), pay: 135, verb: "Reel the memory in", prop: 'nightmare', twist: 'float', repeat: true, spots: [at(-744, -372), at(-770, -352), at(-752, -388), at(-724, -384), at(-778, -378), at(-716, -368)],
    lines: ["Spoiler: you blink in this one.", "Popcorn is just corn that saw something.", "I only screen the parts you skipped."],
    offer: "The film snapped and six of your memories are wandering the lot. One is you waving back at someone who was not waving at you.", thanks: "Rewound, spliced, and slightly improved.", pop: "Oh no. It is the waving one." },
  crust: { title: "The Gospel of Crust", who: "Brother Banana", kind: 'banana', pos: at(-659, -60), pay: 125, verb: "Collect the holy egg", prop: 'egg', twist: 'flee', repeat: true, spots: [at(-690, -92), at(-650, -96), at(-688, -44), at(-652, -30)],
    lines: ["Butter be upon you.", "I was a fruit of little faith.", "The Toaster sees all, on both sides."],
    offer: "The sacred breakfast eggs have lost their way. Four of them. They run, because they know what breakfast is.", thanks: "You are now a junior deacon of toast. There is no hat.", pop: "The egg repents loudly." },
  rainbow: { title: "Rainbow Road Rage", who: "Turbo Frog", kind: 'frog', pos: at(-640, 8), pay: 160, verb: "", twist: 'moon', repeat: true, timed: 70, route: true, spots: [at(-668, -28), at(-700, -25), at(-728, -4), at(-756, 21), at(-786, 30), at(-816, 18), at(-786, -6), at(-750, -8)],
    lines: ["I have never once stopped.", "Speed is a feeling in my legs.", "Ribbit, but faster."],
    offer: "Eight rings down the glowing road and you have seventy seconds. Bring a scoot if you have dignity. Run if you do not.", thanks: "You were almost as fast as me standing still." },
  pigeons: { title: "The Pigeon Union", who: "Shop Steward Ribbit", kind: 'frog', pos: at(-30, 8.6), pay: 90, verb: "Serve the pigeon its papers", prop: 'bird', twist: 'hop', repeat: true, spots: [at(-56, 9), at(-40, -8), at(-12, 9), at(48, 9), at(64, -9)],
    lines: ["Solidarity forever. Or until lunch.", "Management is a seagull.", "We want better crumbs and dental."],
    offer: "The pigeons are organising and somebody has to deliver the ballots. Five pigeons, downtown. They will act like they have never seen paper.", thanks: "The vote passed. They want your sandwich.", pop: "The pigeon reads it upside down and nods." },
  clocks: { title: "Tuesday Runs Late", who: "Grandmother Clock", kind: 'moon', pos: at(-20, -205), pay: 150, verb: "Wind the hole in time", prop: 'portal', twist: 'warp', repeat: true, spots: [at(-60, -240), at(40, -270), at(-110, -300), at(-200, -250), at(-30, -330)],
    lines: ["I am forty minutes ago.", "Every clock out here gave up.", "Do not hurry. It upsets me."],
    offer: "The desert clocks have melted and time is pooling. Wind five leaks before it gets to town and everyone turns eleven again.", thanks: "Time resumes. Sorry about your youth.", pop: "You briefly remember next week." },
  census: { title: "Mushroom Census", who: "Census Wizard", kind: 'wizard', pos: at(-310, 6), pay: 140, verb: "Count the hopping log", prop: 'log', twist: 'hop', repeat: true, spots: [at(-350, -40), at(-400, 30), at(-470, -20), at(-430, 90), at(-370, 110), at(-500, 60)],
    lines: ["I counted you twice. Which is real?", "My clipboard is a tree bark with feelings.", "Form nine: are you a fungus, yes or also yes."],
    offer: "The Glow Woods must be counted and the residents keep moving. Six logs. Do not let them tell you they are a family of one.", thanks: "Six. Or one very quick one. I will write six.", pop: "The log claims to be a dentist." },
  gravity: { title: "Gravity Audit", who: "Inspector Zib", kind: 'alien', pos: at(-20, 205), pay: 150, verb: "Tag the loose gravity", prop: 'balloon', twist: 'float', repeat: true, spots: [at(-60, 250), at(30, 290), at(-130, 310), at(-220, 270), at(-90, 360)],
    lines: ["Your down is facing the wrong way.", "I have a licence to fall in any direction.", "Everything here failed inspection. Beautifully."],
    offer: "Five chunks of gravity have come unstuck in the upside fields. Tag them or the cows go up. There are no cows. THAT IS HOW BAD IT IS.", thanks: "Down is down again, provisionally.", pop: "Your stomach files a complaint." },
  sandwich: { title: "The Sandwich That Knows", who: "Deli Cactus", kind: 'cactus', pos: at(92, 8.6), pay: 80, verb: "Wrap up the evidence", prop: 'poster', twist: 'giant', repeat: true, spots: [at(100, -10), at(120, 9), at(72, 34), at(44, -9), at(108, 30)],
    lines: ["I do not have pickles. I have witnesses.", "Mustard is a confession.", "Stay sharp. I am."],
    offer: "Someone is telling lies about my hoagies with very large posters. Five of them. Peel them down and do not read the small print.", thanks: "My reputation is restored and only slightly damp.", pop: "The small print says you were there." },
};
/* people who sell things out of their coats */
const DEALERS = [
  ['trench', 'Trenchcoat Tony', at(-133, 22), 0, ['Psst. You did not see this coat.', 'Forty-one pockets. Forty are legal. No they are not.', 'I got what the forest dropped.']],
  ['whisper', 'Whisper', at(152, 8), -1.6, ['...pssst...', '...the cooler is humming again...', '...no refunds, no names, no seagulls...']],
  ['dot', 'Dizzy Dot', at(34, -46), 0, ['Trunk is open, hon.', 'Do not ask where the glitter comes from.', 'If a cop asks, I sell socks.']],
];
const DIGS = [at(-110, 30), at(-74, -36), at(24, -52), at(40, 30), at(100, 34), at(132, -44), at(-134, -36), at(-184, 58), at(-120, 80), at(88, -44), at(-30, 88), at(148, 58), at(-205, 10), at(-96, 34), at(10, -56)];

export function defineGivers() {
  for (const [id, q] of Object.entries(QUESTS)) G.staff.push({ role: 'weirdo', name: q.who, quest: id, kind: q.kind, lines: q.lines, pos: V(q.pos[0], height(...q.pos), q.pos[1]), yaw: 0 });
  for (const [shop, name, [x, z], yaw, lines] of DEALERS) G.staff.push({ role: 'dealer', name, shop, lines, pos: V(x, height(x, z), z), yaw });
}

function prop(kind) {
  const g = new THREE.Group();
  const box = (w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const ball = (r, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const glow = (c) => ({ emissive: c });
  if (kind === 'egg') { ball(.28, '#fff3d6', 0, .34, 0, glow('#6a5a30')).scale.y = 1.35; for (const x of [-.09, .09]) ball(.045, '#111', x, .46, .25); ball(.08, '#3a0a0a', 0, .29, .25).scale.set(1, 1.4, .5); for (const [x, y] of [[-.18, .25], [.15, .6], [.2, .2]]) ball(.04, '#c77dff', x, y, .18, glow('#4a1a70')); }
  if (kind === 'portal') { for (const [r, c, e] of [[.55, '#7b2ff7', '#5a1ac0'], [.4, '#ff3d9a', '#a01060'], [.25, '#3ae0ff', '#106a80']]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .05, 8, 28), mat(c, glow(e))); t.position.y = 1.1; g.add(t); } ball(.12, '#050510', 0, 1.1, 0); }
  if (kind === 'nightmare') { ball(.24, '#2a1248', 0, .3, 0, glow('#2a0a50')); for (const x of [-.09, .09]) ball(.055, '#ff4040', x, .36, .2, glow('#c01010')); for (let i = 0; i < 6; i++) ball(.07, '#2a1248', Math.cos(i) * .24, .3 + Math.sin(i * 2) * .18, Math.sin(i) * .24, glow('#1a0630')); }
  if (kind === 'bird') { box(.26, .09, .34, '#8a2d3b', 0, .2, 0, glow('#3a0a12')); box(.24, .06, .33, '#f1ead8', .012, .2, 0); for (const sx of [-1, 1]) { const w = box(.34, .02, .24, '#fff', sx * .28, .27, 0, glow('#556')); w.userData.wing = sx; } for (const x of [-.06, .06]) ball(.03, '#111', x, .23, .18); }
  if (kind === 'log') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .55, 10), mat('#7a4a28', { rough: 1 })); m.position.y = .3; g.add(m); for (const x of [-.06, .06]) { ball(.035, '#fff', x, .42, .165); ball(.018, '#111', x, .42, .195); ball(.022, '#4ac8ff', x, .32, .18, glow('#1a6a90')); } ball(.05, '#3a1a0a', 0, .2, .165).scale.set(1.2, .6, .5); }
  if (kind === 'saucer') { ball(.45, '#c9ced6', 0, .5, 0, { metal: .8, rough: .2 }).scale.y = .22; ball(.18, '#7dfff0', 0, .6, 0, glow('#2a9a90')).scale.y = .7; for (let i = 0; i < 6; i++) ball(.04, '#ffd23f', Math.cos(i * 1.05) * .38, .47, Math.sin(i * 1.05) * .38, glow('#a07800')); }
  if (kind === 'poster') { box(.06, 1.3, .06, '#555', 0, .65, 0); box(.6, .75, .03, '#7b2ff7', 0, 1.35, .04, glow('#2a0a60')); ball(.2, '#ffd93b', 0, 1.35, .09, glow('#7a6000')).scale.set(.45, 1.4, .3); for (const x of [-.04, .04]) ball(.022, '#111', x, 1.45, .16); }
  if (kind === 'eyeball') { ball(.2, '#f7f3ee', 0, .24, 0, glow('#555048')); ball(.095, '#2aa9c9', 0, .24, .14, glow('#0a4a5a')).scale.z = .6; ball(.045, '#050505', 0, .24, .2); box(.02, .02, .2, '#c0392b', 0, .24, -.24); }
  if (kind === 'balloon') { box(.03, 1.5, .03, '#eee', 0, .75, 0); ball(.3, '#8fd0ff', 0, 1.75, 0, glow('#2a5a9a')).scale.y = 1.2; for (const [x, y] of [[-.22, 1.62], [.22, 1.66], [0, 1.96]]) ball(.16, '#f4f8ff', x, y, 0, glow('#7a8aa0')); box(.14, .1, .14, '#ff5a1f', 0, .06, 0, glow('#7a2400')); }
  if (kind === 'dig') { for (const r of [.7, -.7]) box(.9, .04, .14, '#ff3b30', 0, .03, 0, { emissive: '#7a1410' }).rotation.y = r; }
  return g;
}

function icon(ch, color) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = color; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.fillStyle = '#141414'; x.font = 'bold 44px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 35);
  return new THREE.CanvasTexture(c);
}

export function createQuests(scene, { ui, audio, player }) {
  const state = (id) => (G.s.quests[id] ||= { st: 'new', got: [], day: 0 });
  const fresh = (id) => { const s = state(id); if (s.st === 'done' && QUESTS[id].repeat && G.s.day > s.day) Object.assign(s, { st: 'new', got: [] }); return s; };
  const items = [];
  const place = (kind, x, z) => { const g = prop(kind); g.position.set(x, x > 150 && Math.abs(z) < 3 ? .34 : height(x, z), z); g.visible = false; scene.add(g); return g; };
  for (const [id, q] of Object.entries(QUESTS)) {
    if (q.route) continue;
    q.spots.forEach(([x, z], i) => {
      const g = place(q.prop, x, z), it = { pos: V(x, g.position.y + (q.prop === 'camera' ? 1 : .4), z), r: 2.8, off: true, label: () => q.verb, act: () => collect(id, i) };
      G.interact.push(it); items.push({ id, i, g, it, twist: q.twist, hx: x, hz: z, base: g.position.y, lift: it.pos.y - g.position.y, breath: 1.8, rest: 0 });
      if (q.twist === 'giant') g.scale.setScalar(1.9);
    });
  }
  const digs = [0, 1, 2].map((n) => {
    const g = place('dig', 0, 0), it = { pos: V(), r: 2.8, off: true, label: () => 'Dig here', act: () => dig(n) };
    G.interact.push(it); return { g, it };
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, .18, 8, 36), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); ring.visible = false; scene.add(ring);
  const icons = { new: icon('!', '#ffd23f'), ready: icon('?', '#5dff9a') };
  const markers = new Map();
  let run = null, timer = 0, pulse = 0, age = 0; /* run: the one timed job in progress {id, t, i} */
  const solid = (x, z) => G.colliders.some((c) => x > c.x0 - .3 && x < c.x1 + .3 && z > c.z0 - .3 && z < c.z1 + .3 && c.y0 < height(x, z) + 1 && c.y1 > height(x, z) + .3);

  /* three treasure marks a day, the same for everyone */
  function today() {
    if (G.s.digDay !== G.s.day) { G.s.digDay = G.s.day; G.s.dug = []; }
    return [0, 1, 2].map((n) => DIGS[(G.s.day * 7 + n * 5) % DIGS.length]);
  }
  function collect(id, i) {
    const q = QUESTS[id], s = state(id); if (s.st !== 'active' || s.got.includes(i)) return;
    s.got.push(i); audio.play('pickup'); pulse = 3.5;
    if (q.pop) ui.toast(q.pop);
    ui.toast(s.got.length === q.spots.length ? `${q.title}: done. Go back to ${q.who}.` : `${q.title}: ${s.got.length}/${q.spots.length}`);
  }
  function dig(n) {
    if (G.s.dug.includes(n)) return; G.s.dug.push(n);
    const cash = 20 + Math.floor(Math.random() * 41); G.s.cash += cash; audio.play('cash'); ui.toast(`You dug up $${cash} ${pick(['and a tooth that winks', 'and a very small chair', 'wrapped in a note that says STOP', 'and a sock that is still warm', 'from under a sleeping potato', 'and your own birthday card, dated next year'])}.`);
  }
  function talk(npc) {
    const id = npc.quest, q = QUESTS[id], s = fresh(id), chat = ['Chat', () => ui.talk(npc)];
    if (s.st === 'new') return ui.choice(`${q.who} <span class="muted">· $${q.pay}</span>`, `"${q.offer}"`, [[`Take the job`, () => {
      if (q.timed && run) return ui.toast(`Finish ${QUESTS[run.id].title} first.`);
      Object.assign(s, { st: 'active', got: [] }); if (q.timed) run = { id, t: q.timed, i: 0 }; audio.play('click'); ui.toast(`New quest: ${q.title}. Follow the arrow under the minimap.`); }], chat, ['Later', null]]);
    if (s.st === 'done') return ui.choice(q.who, `"${q.thanks}"`, [chat, ['Bye', null]]);
    if (s.got.length >= q.spots.length) { Object.assign(s, { st: 'done', day: G.s.day }); G.s.cash += q.pay; audio.play('cash'); return ui.choice(q.who, `"${q.thanks}" <br><br><b>+$${q.pay}</b>`, [['Nice', null]]); }
    ui.choice(q.who, `"Not finished yet: ${s.got.length} of ${q.spots.length}. Check your map."`, [['On it', null], ['Give up', () => { Object.assign(s, { st: 'new', got: [] }); if (run?.id === id) run = null; }]]);
  }
  function update(dt) {
    if (!G.s) return;
    age += dt;
    for (const o of items) {
      const { id, i, g, it, twist } = o, s = G.s.quests[id], on = s?.st === 'active' && !s.got.includes(i);
      if (!on) { g.position.set(o.hx, o.base, o.hz); o.breath = 1.8; o.rest = 0; }
      g.visible = on && g.position.distanceTo(player.pos) < 90; it.off = !on;
      if (!g.visible) continue;
      let y = twist === 'flee' ? height(g.position.x, g.position.z) : o.base;
      if (twist === 'float') { y += .35 + Math.sin(age * 2 + i * 1.7) * .25; g.rotation.y += dt * .8; }
      if (twist === 'hop') { y += Math.abs(Math.sin(age * 4 + i)) * .45; g.rotation.y = Math.sin(age * 2 + i) * .4; }
      if (twist === 'warp') g.rotation.y += dt * 1.6;
      if (twist === 'giant') g.rotation.z = Math.sin(age * 3 + i) * .06;
      if (twist === 'flee') {
        /* runs from you, a little slower than you walk, never far from home, and tires quickly */
        const dx = g.position.x - player.pos.x, dz = g.position.z - player.pos.z, d = Math.hypot(dx, dz);
        if (o.rest > 0) { if ((o.rest -= dt) <= 0) o.breath = 1.8; }
        else if (d < 6 && d > .1) {
          const x = g.position.x + dx / d * 3 * dt, z = g.position.z + dz / d * 3 * dt;
          if (Math.hypot(x - o.hx, z - o.hz) < 6 && !solid(x, z)) { g.position.x = x; g.position.z = z; y += Math.abs(Math.sin(age * 12)) * .2; }
          if ((o.breath -= dt) <= 0) o.rest = 3;
        }
        g.rotation.y = Math.atan2(player.pos.x - g.position.x, player.pos.z - g.position.z);
      }
      g.position.y = y; it.pos.set(g.position.x, y + o.lift, g.position.z);
      for (const c of g.children) if (c.userData.wing) c.rotation.z = c.userData.wing * Math.sin(age * 9 + i) * .7;
    }
    today().forEach(([x, z], n) => {
      const d = digs[n], on = !G.s.dug.includes(n); d.g.position.set(x, height(x, z), z); d.it.pos.set(x, height(x, z) + .3, z); d.g.visible = on && d.g.position.distanceTo(player.pos) < 90; d.it.off = !on;
    });
    ring.visible = false;
    /* a timed job that lost its clock (reload, new game) starts over */
    for (const [id, st] of Object.entries(G.s.quests)) if (st.st === 'active' && QUESTS[id].timed && run?.id !== id && st.got.length < QUESTS[id].spots.length) Object.assign(st, { st: 'new', got: [] });
    if (run) {
      const q = QUESTS[run.id], st = G.s.quests[run.id];
      if (st?.st !== 'active' || st.got.length >= q.spots.length) run = null;
      else if ((run.t -= dt) <= 0) { Object.assign(st, { st: 'new', got: [] }); run = null; ui.toast(`Time's up. Ask ${q.who} to try again.`); }
      else if (q.route) {
        const [x, z] = q.spots[run.i];
        ring.visible = true; ring.position.set(x, q.drive ? 3.2 : 2.2, z); ring.rotation.y = Math.atan2(x - player.pos.x, z - player.pos.z);
        ring.scale.setScalar(q.drive ? 1 : .7);
        if ((!q.drive || G.driving) && Math.hypot(player.pos.x - x, player.pos.z - z) < (q.drive ? 7 : 3)) {
          st.got.push(run.i++); audio.play('pickup');
          if (run.i === q.spots.length) { run = null; ui.toast(`${q.title}: finished! Go see ${q.who}.`); }
        }
      }
    }
    ring.material.color.setHSL((age * .25) % 1, 1, .6);
    /* how the world is bent right now: a burst after each find, plus whatever the running job does to you */
    const w = {}, k = Math.max(0, (pulse -= dt) / 3.5), twist = run && QUESTS[run.id].twist;
    if (k) Object.assign(w, { hue: k * .8, wob: k * .55, chr: k * .7 });
    if (twist === 'melt') Object.assign(w, { trail: .45, hue: Math.max(w.hue || 0, .2), wob: Math.max(w.wob || 0, .18), sat: .4 });
    if (twist === 'moon') Object.assign(w, { sat: .5, chr: Math.max(w.chr || 0, .25) });
    G.weird = w; G.moon = twist === 'moon';
    if ((timer -= dt) > 0) return; timer = .4;
    for (const n of G.npcs) {
      if (!n.quest) continue;
      let m = markers.get(n);
      if (!m) { m = new THREE.Sprite(new THREE.SpriteMaterial({ map: icons.new, toneMapped: false })); m.scale.setScalar(.45); m.position.y = (n.g.userData.h || 1.95) + .4; n.g.add(m); markers.set(n, m); }
      const s = fresh(n.quest), ready = s.st === 'active' && s.got.length >= QUESTS[n.quest].spots.length;
      m.visible = s.st === 'new' || ready; m.material.map = ready ? icons.ready : icons.new;
    }
  }
  const chips = () => Object.entries(G.s.quests).filter(([, s]) => s.st === 'active').map(([id, s]) => {
    const q = QUESTS[id];
    return s.got.length >= q.spots.length ? `${q.title} → see ${q.who}` : `${q.title} ${s.got.length}/${q.spots.length}${run?.id === id ? ` · ${Math.ceil(run.t)}s` : ''}`;
  });
  function marks() {
    const out = [];
    for (const [id, q] of Object.entries(QUESTS)) {
      const s = fresh(id), [x, z] = q.pos;
      if (s.st === 'new') out.push({ x, z, ch: '!', color: '#ffd23f', label: `Job: ${q.who}` });
      if (s.st !== 'active') continue;
      if (s.got.length >= q.spots.length) out.push({ x, z, ch: '?', color: '#5dff9a', active: true, label: `${q.title}: see ${q.who}` });
      else (q.route ? [q.spots[run?.i || 0]] : q.spots.filter((_, i) => !s.got.includes(i))).forEach(([x, z]) => out.push({ x, z, ch: '•', color: '#5dd6ff', active: true, label: `${q.title} ${s.got.length}/${q.spots.length}` }));
    }
    today().forEach(([x, z], n) => { if (!G.s.dug.includes(n)) out.push({ x, z, ch: 'X', color: '#ff5a4f' }); });
    const night = (G.time / 60 % 24) >= 20 || (G.time / 60 % 24) < 6;
    for (const n of G.npcs) if (n.role === 'dealer' && n.name !== 'The Ferryman' && (!n.night || night)) out.push({ x: n.g.position.x, z: n.g.position.z, ch: '$', color: '#9dff6b' });
    return out;
  }
  function log() {
    const rows = Object.entries(QUESTS).map(([id, q]) => { const s = fresh(id); return `<b>${q.title}</b> · $${q.pay} · ${s.st === 'new' ? `ask ${q.who}` : s.st === 'done' ? (q.repeat ? 'done for today' : 'done') : `${s.got.length}/${q.spots.length}`}`; });
    today(); rows.push(`<b>Treasure</b> · red X on the map · ${3 - G.s.dug.length} left today`, `<b>Shady dealers</b> · green $ on the map`, `<b>Class quiz</b> · college, $20 per right answer, daily`);
    ui.choice('Quest log', rows.join('<br>'), [['Close', null]]);
  }
  return { talk, update, chips, marks, log, reset: () => { run = null; pulse = 0; G.weird = {}; G.moon = false; } };
}
