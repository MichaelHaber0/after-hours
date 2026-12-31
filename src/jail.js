/* County Jail: one big cell far off the map. An arrest puts you in for three minutes,
   unless Big Sal gets your paperwork lost. */
import { G, mat, Frame, textPlane } from './util.js';

export const JAIL = { x: -1320, z: -60, time: 180 };
export const COURT = { x: -1320, z: -140 };
/* the way out that is not on any form: a spoon, a loose brick, and a guard who only sometimes looks up */
export const SPOON = { x: 10.6, z: -4.6 }, BRICK = { x: -6.1, z: -8.5 }, DIGS = 10, OUT = [-70, -22];
const inCourt = (p) => Math.abs(p.x - COURT.x) < 9 && Math.abs(p.z - COURT.z) < 9;
/* how Judge Gina takes each plea; every road leads to the same cell */
const PLEAS = [
  ['Not guilty, your honor', '"Not guilty? I watched the whole thing on a very small television. GUILTY."'],
  ['Guilty. My bad.', '"An honest one. I hate it, it takes all the fun out. GUILTY."'],
  ['Blame it on Zeke', '"Zeke has an alibi. He was being hit by a trailer. GUILTY, and leave Zeke alone."'],
  ['Offer her a gummy', '"Is that a BRIBE? ...I will be keeping it as evidence. GUILTY."'],
];
const inCell = (p) => Math.abs(p.x - JAIL.x) < 11 && p.z > JAIL.z - 9 && p.z < JAIL.z + 6.1;

/* Sal's things, and where they ended up */
const LOOT = [
  { id: 'spoon', name: 'the lucky spoon', x: -9.3, z: -7.6, look: 'Feel under the bunk' },
  { id: 'harmonica', name: 'the harmonica', x: 9.6, z: -7.9, look: 'Look behind the toilet' },
  { id: 'fish', name: 'the goldfish photo', x: 8.4, z: 3.6, look: 'Check under the weight bench' },
];
/* common stuff that gets smuggled in; it comes back two minutes after you take it */
const STASH = [['harbor_red', -7.4, .66, -7.6], ['harbor_menthol', 3.1, .84, -1.1], ['harbor_red', 9.9, .1, 1.5], ['trail', 2.3, .84, -.4], ['moonlit', -9.9, .1, 4.9], ['trail', -2.2, .66, -8.1]];

const INMATES = [
  ['Knuckles', 8.2, 2.6, -1.6, false, ['I do 400 pushups a day. Today I did zero.', 'You touch my bench, we got a problem.', 'What are you in for? Me? Returning a library book. Violently.']],
  ['Grandpa Moe', -8.4, -5.4, 1.4, true, ['I have been here since Tuesday. Which Tuesday? Yes.', 'The toilet talks at night. Be polite to it.', 'Back in my day the jail had one bar and we shared it.']],
  ['Tiny Rick', -3.5, 2.8, 2.6, false, ['I am not short. The bars are tall.', 'I can fit through. I just choose not to.', 'Got a smoke? Check the floor. Somebody always drops one.']],
  ['Sleepy Dre', 5.6, -6.6, 0, true, ['Zzz… no officer, that is my emotional support zaza…', 'Wake me when the three minutes are up.', 'Five more minutes, ma.']],
  ['The Professor', -6.2, -.4, 1.9, false, ['Statistically, one of us is innocent. It is not you.', 'I have read the wall seventeen times. Great ending.', 'Legally speaking, I am a houseplant.']],
  ['Snitch Vinny', 7.2, -3.2, -2.2, false, ['I am not telling nobody nothing. Except the guard. And his mom.', 'So… where do you keep YOUR stuff? Just asking.', 'I never saw you. Unless they ask.']],
];

function buildCourtroom(scene) {
  const F = new Frame(COURT.x, 0, COURT.z, 0);
  const wall = mat('#c9b48f', { rough: .9 }), floor = mat('#7a5433', { map: 'wood', rough: .6 }), oak = mat('#5a3517', { map: 'wood', rough: .5 }), brass = mat('#d9b44a', { metal: .85, rough: .3 });
  const red = mat('#7a1222', { rough: 1 }), lamp = mat('#fff4dc', { emissive: '#fff4dc', ei: 1.1 }), white = mat('#f2efe6'), blue = mat('#1b2f6b'), dark = mat('#1c1c20');
  const write = (text, x, y, z, w, ry = 0, color = '#2a1606') => { const m = textPlane(text, { w, h: w * .16, color, font: 'bold 90px Georgia', glow: false }); m.applyMatrix4(F.mtx(x, y, z, ry)); scene.add(m); };
  F.box(0, .02, 0, 18.4, .04, 18.4, floor); F.box(0, 5.1, 0, 18.4, .2, 18.4, wall, true); F.box(0, .045, 2.6, 2.2, .02, 12, red);
  for (const s of [-1, 1]) { F.box(0, 2.55, s * 9.1, 18.4, 5.1, .3, wall, true); F.box(s * 9.1, 2.55, 0, .3, 5.1, 18.4, wall, true); }
  for (const x of [-4.5, 4.5]) { F.box(x, 4.95, -1, 2.6, .1, .7, lamp); F.light(x, 4.2, -1, '#fff0d0', 16, 15); }
  F.light(0, 3.8, -6.5, '#ffe6b8', 10, 10);
  /* the bench, up high where she can look down on you */
  F.box(0, .45, -7.4, 6.4, .9, 2.4, oak, true); F.box(0, 1.5, -6.35, 4.6, 1.2, .3, oak, true); F.box(0, 2.16, -6.35, 4.9, .12, .5, brass);
  F.box(0, 2.5, -7.6, 1.7, 2.6, .14, oak);                                                   // her tall chair
  F.cyl(1.1, 2.3, -6.3, .09, .14, oak, .09, 12); F.box(1.34, 2.3, -6.3, .42, .045, .045, oak); F.cyl(-1.2, 2.24, -6.3, .2, .04, dark, .2, 14);   // gavel and block
  write('JUDGE GINA', 0, 1.5, -6.18, 3.4, 0, '#f3d77a'); write('IN SNACKS WE TRUST', 0, 4.45, -8.9, 7);
  for (const s of [-1, 1]) { F.cyl(s * 4.6, 1.8, -8.4, .05, 3.6, brass, .05, 8); F.box(s * 4.6 + .65, 3, -8.4, 1.3, .8, .05, s < 0 ? blue : red); F.box(s * 4.6 + .65, 3, -8.36, 1.3, .14, .02, white); }
  /* scales of justice, not level */
  F.cyl(-2.1, 2.55, -6.3, .03, .6, brass, .03, 8); F.box(-2.1, 2.84, -6.3, .9, .035, .035, brass); F.cyl(-2.5, 2.64, -6.3, .17, .03, brass, .17, 12); F.cyl(-1.7, 2.46, -6.3, .17, .03, brass, .17, 12);
  /* the two tables, the rail, and the pews */
  for (const s of [-1, 1]) F.box(s * 2.6, .78, -.6, 2.6, .1, 1.1, oak, true), F.box(s * 2.6, .39, -.6, 2.3, .78, .9, oak);
  for (const s of [-1, 1]) { F.box(s * 5, .5, 1.8, 7.4, .1, .12, oak); for (let i = 0; i < 9; i++) F.box(s * (1.6 + i * .85), .25, 1.8, .08, .5, .08, oak); F.solid(s * 5, .3, 1.8, 7.4, .6, .2); }
  for (const z of [3.4, 5.4, 7.4]) for (const s of [-1, 1]) { F.box(s * 4.6, .45, z, 5.6, .1, .55, oak, true); F.box(s * 4.6, .8, z + .26, 5.6, .7, .08, oak); }
  /* jury box */
  F.box(-7.3, .55, -3.6, .15, 1.1, 4.4, oak, true); F.box(-8.2, .4, -3.6, .9, .1, 4.4, oak);
  write('ORDER IN THE COURT', 8.9, 3.4, -2, 6, -Math.PI / 2); write('NO SNITCHING (PLEASE SNITCH)', -8.9, 3.4, 3, 6.6, Math.PI / 2);

  const person = (role, name, x, y, z, ry, extra) => G.staff.push({ role, name, pos: F.p(x, y, z), yaw: ry, ...extra });
  person('judge', 'Judge Gina', 0, 0, -6.95, 0, { lift: 1.32, lines: ['Order.', 'I have a lunch at twelve.', 'Do not make me bang this thing.'], tag: 'presiding', onTalk: () => G.api.jailHear() });
  person('guard', 'Bailiff Tank', 4.4, 0, -4.6, -.3, { lines: ['All rise. Or do not. I get paid either way.'], tag: 'bailiff' });
  person('walker', 'Prosecutor Pam', 2.6, 0, .35, Math.PI, { lines: ['I have eleven binders on you.', 'Ten of them are empty. Do not tell her.'], tag: 'prosecution' });
  for (const [name, z] of [['Juror #1', -5], ['Juror #2', -3.6], ['Juror #3', -2.2]]) person('audience', name, -8.2, .04, z, Math.PI / 2, { sit: true, lines: ['I voted before you walked in.', 'Are there snacks?'], tag: 'jury' });
  for (const [name, x, z] of [['Nosy Nora', -3.4, 3.4], ['Court Sketch Carl Jr.', 4.2, 3.4], ['Somebody\u2019s Aunt', -5.6, 5.4], ['Guy Waiting Since 2019', 3, 7.4]]) person('audience', name, x, .04, z, Math.PI, { sit: true, lines: ['This is better than TV.', 'Ooooh. You are COOKED.'], tag: 'gallery' });
  G.places.push({ name: 'County Court', x0: COURT.x - 9, x1: COURT.x + 9, z0: COURT.z - 9, z1: COURT.z + 9 });
}

export function buildJail(scene) {
  buildCourtroom(scene);
  const F = new Frame(JAIL.x, 0, JAIL.z, 0);
  const block = mat('#8b8d90', { map: 'brick' }), floor = mat('#55585c', { map: 'noise', rough: 1 }), steel = mat('#3b3f46', { metal: .8, rough: .35 }), dark = mat('#22242a', { rough: .6 });
  const white = mat('#e8e8ea', { rough: .3 }), wool = mat('#5a5f68', { rough: 1 }), wood = mat('#8a6440', { map: 'wood', rough: .6 }), lamp = mat('#eaf4ff', { emissive: '#eaf4ff', ei: 1.1 });
  const write = (text, x, y, z, w, ry = 0, color = '#1c1c1c') => { const m = textPlane(text, { w, h: w * .16, color, font: 'bold 90px Arial', glow: false }); m.applyMatrix4(F.mtx(x, y, z, ry)); scene.add(m); };
  F.box(0, .02, -.0, 22.4, .04, 22.4, floor); F.box(0, 4.7, 0, 22.4, .2, 22.4, block, true);
  F.box(0, 2.35, -9.2, 22.4, 4.7, .4, block, true);                                   // back wall
  F.box(0, 2.35, 11, 22.4, 4.7, .4, block, true);                                     // far wall of the guard's side
  for (const s of [-1, 1]) F.box(s * 11.2, 2.35, .9, .4, 4.7, 20.6, block, true);
  /* the bars, and the door that stays shut */
  for (let x = -10.9; x <= 10.9; x += .34) F.cyl(x, 2.3, 6.3, .035, 4.6, steel, .035, 6);
  for (const y of [.25, 2.5, 4.45]) F.box(0, y, 6.3, 22, .1, .12, steel);
  F.solid(0, 2.35, 6.3, 22.4, 4.7, .3);
  F.box(2.6, 2.4, 6.3, .14, 4.6, .16, dark); F.box(4.4, 2.4, 6.3, .14, 4.6, .16, dark); F.box(2.8, 1.25, 6.22, .3, .45, .14, dark);
  F.use(2.8, 1.25, 5.9, 'Rattle the cell door', () => G.api.jailRattle(), 2.2);
  for (const x of [-6.5, 0, 6.5]) { F.box(x, 4.55, -2, 2.4, .1, .5, lamp); F.light(x, 3.9, -2, '#dfeaff', 14, 13); }
  F.light(0, 3.6, 8.6, '#ffd9a0', 10, 9);
  /* bunks along the back and sides */
  const bunk = (x, z) => {
    for (const dx of [-1.05, 1.05]) for (const dz of [-.45, .45]) F.box(x + dx, 1.2, z + dz, .08, 2.4, .08, steel);
    for (const y of [.5, 1.8]) { F.box(x, y, z, 2.2, .1, 1, steel); F.box(x, y + .11, z, 2.1, .14, .92, wool); F.box(x - .75, y + .24, z, .45, .12, .7, white); }
    F.solid(x, 1.2, z, 2.2, 2.4, 1);
  };
  for (const x of [-8.4, -3.6, 1.2, 5.6]) bunk(x, -8.2);
  /* toilet, sink, and the only mirror, which is a spoon-polished square of tin */
  F.box(9.6, .28, -7, .6, .56, .7, white, true); F.box(9.6, .75, -7.4, .66, .5, .2, white); F.box(10.6, 1, -4.6, .5, .18, .8, white); F.box(10.95, 1.9, -4.6, .06, .8, .7, mat('#aeb8c0', { metal: .9, rough: .2 }));
  /* card table and benches */
  F.box(2.7, .74, -.8, 2.2, .1, 1.3, wood, true); F.box(2.7, .37, -.8, .2, .74, .2, steel);
  for (const s of [-1, 1]) F.box(2.7, .42, -.8 + s * 1.15, 2.2, .1, .4, steel, true);
  for (const [dx, dz] of [[-.4, .1], [-.15, -.2], [.1, .25], [.35, -.05]]) F.box(2.7 + dx, .8, -.8 + dz, .16, .012, .23, white);
  /* weight bench */
  F.box(8.4, .45, 3.6, .6, .12, 1.7, dark, true); for (const s of [-1, 1]) { F.box(8.4 + s * .5, .75, 3, .07, 1.5, .07, steel); F.cyl(8.4 + s * .95, 1.45, 3, .28, .12, dark, .28, 12); } F.box(8.4, 1.45, 3, 2, .06, .06, steel);
  /* payphone */
  F.box(-10.85, 1.45, 1.2, .25, .7, .45, dark); F.box(-10.68, 1.55, 1.2, .1, .4, .12, steel);
  F.use(-10.4, 1.45, 1.2, 'Use the payphone', () => G.api.jailPhone(), 2.2);
  /* writing on the walls */
  write('||||| ||||| ||||| ||', -5, 2.2, -8.98, 4); write('SAL WAS HERE (STILL IS)', 3.5, 2.9, -8.98, 5); write('DONT DRINK THE SOUP', -10.98, 2.4, -3, 4.6, Math.PI / 2);
  write('TOILET KNOWS', 10.98, 2.6, -7, 3.2, -Math.PI / 2, '#7a1414');
  write('COUNTY JAIL · HOLDING CELL B', 0, 3.6, 10.78, 9, Math.PI, '#111');
  /* the guard's desk outside */
  F.box(-3, .8, 9.2, 2.4, .1, 1, wood, true); F.box(-3, .4, 9.2, 2.2, .8, .9, dark); F.box(-3.5, 1.05, 9.2, .5, .4, .1, dark);

  const person = (role, name, x, z, ry, extra) => G.staff.push({ role, name, pos: F.p(x, 0, z), yaw: ry, ...extra });
  for (const [name, x, z, ry, sit, lines] of INMATES) person('inmate', name, x, z, ry, { sit, lines, tag: 'inmate' });
  person('inmate', 'Big Sal', .2, -1.4, .2, { lines: ['Psst. Come here.'], tag: 'runs the cell', onTalk: (n) => G.api.jailSal(n) });
  person('guard', 'C.O. Dunbar', -3, 8.4, Math.PI, { lines: ['Sit down.', 'Three minutes. Try not to start a religion.', 'I saw nothing. I get paid to see nothing.'], tag: 'guard' });
  /* two minutes to respawn, like anything that grows */
  for (const [id, x, y, z] of STASH) G.pickups.push({ id, x: JAIL.x + x, y, z: JAIL.z + z, wild: true, stash: true });
  G.places.push({ name: 'County Jail', x0: JAIL.x - 11, x1: JAIL.x + 11, z0: JAIL.z - 9, z1: JAIL.z + 11 });

  /* the escape kit */
  F.box(10.6, 1.12, -4.7, .06, .02, .34, mat('#cfd3d8', { metal: .9, rough: .2 })); F.box(10.6, 1.125, -4.5, .09, .025, .1, mat('#cfd3d8', { metal: .9, rough: .2 }));
  F.box(BRICK.x, .42, -8.96, .62, .28, .06, mat('#b0685a', { rough: 1 }));
  const kit = (x, y, z, name, label, act) => G.interact.push({ pos: F.p(x, y, z), r: 2.2, off: true, label, act, kit: name });
  kit(SPOON.x - .35, 1.1, SPOON.z, 'spoon', () => 'Pocket the spoon off the sink', () => G.api.jailSpoon());
  kit(BRICK.x, .6, BRICK.z, 'brick', () => (G.s.jail?.dig >= DIGS ? 'CRAWL OUT THROUGH THE HOLE' : G.s.jail?.dig ? `Keep scraping (${G.s.jail.dig}/${DIGS})` : 'Poke the loose brick'), () => G.api.jailDig());

  /* where Sal's things can be found */
  for (const item of LOOT) {
    const it = { pos: F.p(item.x, .6, item.z), r: 2.6, off: true, label: () => item.look, act: () => G.api.jailFind(item.id), loot: item.id };
    G.interact.push(it);
  }
}

export function createJail(api) {
  const { player, ui, audio, teleport, fade, save } = api;
  const bar = document.createElement('div'); bar.id = 'jailbar'; document.body.appendChild(bar);
  let was = '', yank = 0;
  const J = () => G.s.jail;
  const put = () => teleport(JAIL.x, JAIL.z + 3.6, 0);
  const stand = () => teleport(COURT.x - 2.6, COURT.z + .7, 0);                  // the defendant's table, looking up at her
  let wait = 0;

  /* court first: the sentence only starts once Judge Gina has had her say */
  function enter(reason) { G.s.jail = { left: JAIL.time, q: 0, found: [], court: { reason: reason || 'General nonsense', plea: null } }; wait = 4; stand(); }
  function hear() {
    const c = J()?.court; if (!c) return;
    const esc = (s) => String(s).replace(/[<>&]/g, '');
    if (c.plea === null) {
      audio.play('clack');
      return ui.choice('⚖️ Judge Gina', `"ORDER! You are charged with: <b>${esc(c.reason)}</b>. Also with that haircut. How do you plead?"`,
        PLEAS.map(([label], i) => [label, () => { c.plea = i; save(); hear(); }]));
    }
    ui.choice('⚖️ Judge Gina', `${PLEAS[c.plea][1]}<br><br><b>Sentence: three minutes in County Jail.</b>`, [['Go to jail', sentence]]);
  }
  function sentence() {
    const j = J(); if (!j?.court) return;
    delete j.court; ui.close(); audio.play('thud'); fade(1, 2600, 'SENTENCED\n\nJudge Gina bangs the gavel.\nThree minutes in County Jail.'); put(); save();
  }
  function release(why) {
    delete G.s.jail; bar.style.display = 'none'; was = '';
    ui.close(); audio.play('door'); fade(1, 2600, `RELEASED\n\n${why}`); api.home(); save();
  }
  function sal() {
    const j = J(); if (!j) return;
    if (j.q === 0) {
      return ui.choice('Big Sal', '"Guard shook me down and my stuff is all over this cell. Lucky spoon. Harmonica. Picture of my goldfish. Bring me all three and I know a guy who loses paperwork."', [
        ['I got you', () => { j.q = 1; save(); ui.toast('Find Sal\u2019s spoon, harmonica and goldfish photo. They are somewhere in the cell.'); }], ['How do I break out?', () => ui.toast('BIG SAL: "Spoon off the sink. Loose brick, back wall. Scrape when Dunbar reads. NEVER when he looks."')], ['Not my problem', null]]);
    }
    if (j.q === 1 && j.found.length < LOOT.length) return ui.choice('Big Sal', `"${j.found.length} out of 3. Try under things. Behind things. Think like a guard with no imagination."`, [['Okay', null]]);
    if (j.q === 1) {
      return ui.choice('Big Sal', '"My spoon. My harmonica. GERALD. You beautiful person. Here is for your trouble, and my guy just spilled soup all over your file."', [
        ['Take $150 and walk out', () => { G.s.cash += 150; audio.play('cash'); release('Your paperwork got soup on it. +$150 from Big Sal.'); }],
        ['Take $150 and hang out', () => { G.s.cash += 150; j.q = 2; audio.play('cash'); ui.toast('+$150. Stay as long as your time says.'); save(); }]]);
    }
    ui.choice('Big Sal', '"Gerald says thank you."', [['Tell Gerald it is nothing', null]]);
  }
  /* Dunbar reads, starts to turn, looks, goes back to reading */
  let gt = 0, phase = 'read', span = 4, ready = 0;
  function guard(dt) {
    if ((gt += dt) < span) return;
    gt = 0;
    if (phase === 'read') { phase = 'turn'; span = .9; }
    else if (phase === 'turn') { phase = 'look'; span = 1.4 + Math.random() * 1.2; }
    else { phase = 'read'; span = 3 + Math.random() * 3; }
  }
  function spoon() {
    const j = J(); if (!j || j.court || j.spoon) return;
    j.spoon = true; audio.play('pickup'); ui.toast('You pocket the spoon. There is a loose brick on the back wall. Only dig while Dunbar is reading.'); save();
  }
  function dig() {
    const j = J(); if (!j || j.court || ready > 0) return;
    ready = .55;
    if ((j.dig || 0) >= DIGS) return escape();
    if (!j.spoon) return ui.toast('The brick wiggles. You need something to scrape with. Try the sink.');
    if (phase === 'look') {
      j.dig = 0; j.spoon = false; j.left += 60; audio.play('no'); ui.toast('DUNBAR: "HEY!" He takes the spoon and patches the hole. +1 minute.'); return save();
    }
    j.dig = (j.dig || 0) + 1; audio.play('thud');
    ui.toast(j.dig >= DIGS ? 'The brick falls out. There is a tunnel. GO.' : `Scrape… (${j.dig}/${DIGS})`); save();
  }
  function escape() {
    delete G.s.jail; bar.style.display = 'none'; was = '';
    ui.close(); audio.play('door'); fade(1, 2600, 'YOU ESCAPED\n\nYou crawl out of the dirt somewhere downtown.\nThey noticed. RUN.'); teleport(OUT[0], OUT[1], 0); save(); api.hunt?.('Jailbreak');
  }

  function find(id) {
    const j = J(), item = LOOT.find((l) => l.id === id);
    if (!j || j.q !== 1 || !item || j.found.includes(id)) return;
    j.found.push(id); audio.play('pickup'); ui.toast(`Found ${item.name} (${j.found.length}/3).${j.found.length === 3 ? ' Bring it to Big Sal.' : ''}`); save();
  }
  const rattle = () => { audio.play('clack'); ui.toast(['C.O. Dunbar does not look up.', 'Locked. Shocking.', '"Do that again and it is four minutes."', 'The door rattles back at you.'][Math.floor(Math.random() * 4)]); };
  const phone = () => { audio.play('click'); ui.toast(['You call your mom. She already knows.', 'You call Alc. He is asleep.', 'A recording: "This call will cost your dignity."', 'You order a pizza. They hang up.'][Math.floor(Math.random() * 4)]); };

  function update(dt, running, free) {
    const j = J();
    ready -= dt;
    for (const it of G.interact) {
      if (it.loot) it.off = !(j && j.q === 1 && !j.found.includes(it.loot));
      else if (it.kit) it.off = !(j && !j.court && (it.kit === 'brick' || !j.spoon));
    }
    if (!j) { if (was) { bar.style.display = 'none'; was = ''; } return; }
    if (!running) return;
    if (j.court) {
      if (free && !inCourt(player.pos)) stand();
      const text = '⚖️ COUNTY COURT · Judge Gina presiding';
      if (text !== was) bar.textContent = was = text;
      bar.style.display = 'block';
      if (ui.open) wait = 1.2; else if (free && (wait -= dt) <= 0) { wait = 1.2; hear(); }     // closing the box does not get you out of it
      return;
    }
    /* nothing gets you out early: flying, forms, pass-outs and menus all end up back in here */
    if (free && !inCell(player.pos)) { put(); if ((yank -= dt) <= 0) { yank = 4; ui.toast('The guards drag you back to your cell.'); } }
    else yank = Math.max(0, yank - dt);
    j.left -= dt; guard(dt);
    if (j.left <= 0) return release('Time served. Do not come back.');
    const s = Math.ceil(j.left), text = `🔒 COUNTY JAIL · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${j.q === 1 ? ` · Sal\u2019s stuff ${j.found.length}/3` : ''}${j.spoon || j.dig ? (phase === 'look' ? ' · 👀 DUNBAR IS LOOKING' : phase === 'turn' ? ' · ⚠️ Dunbar is turning…' : ' · 📖 Dunbar is reading') : ''}`;
    if (text !== was) { bar.textContent = was = text; }
    bar.style.display = 'block';
  }

  return { enter, release, sal, find, rattle, phone, hear, update, spoon, dig, get guard() { return phase; }, get serving() { return !!J(); } };
}
