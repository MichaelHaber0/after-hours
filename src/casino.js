/* The Lucky Rock Casino: Hold'em, blackjack and roulette, with house players and anyone online.
   Each game has one table per host: the first player to sit runs it and everyone else is sent what their seat can see. */
import * as THREE from 'three';
import { G, mat, textPlane, Frame } from './util.js';
import { figure } from './npc.js';
import { createTable, GAMES, NPCS, SPOTS, RED, pays, RANKS, SUITS, rankOf, suitOf, bjValue } from './casino-rules.js';

export const CASINO = { x0: 68, x1: 92, z0: 38, z1: 62 };
const TABLES = { p: { x: 80, z: 44.5, label: 'Poker table — Texas Hold\'em' }, b: { x: 76, z: 56, label: 'Blackjack table' }, r: { x: 86.5, z: 54, label: 'Roulette table' } };
const seeded = (n) => () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647);

/* ---------- the building ---------- */
export function buildCasino(scene) {
  const W = new Frame(0, 0, 0), { x0, x1, z0, z1 } = CASINO, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const wall = mat('#3a0d16', { rough: .7 }), gold = mat('#d4a93c', { metal: .8, rough: .3 }), felt = mat('#0f6b45', { rough: .95 }), wood = mat('#4a2414', { rough: .45 }), dark = mat('#14100f', { rough: .6 });
  const neonR = mat('#ff3355', { emissive: '#ff3355', ei: 1.3 }), neonG = mat('#ffd23f', { emissive: '#ffd23f', ei: 1.3 }), white = mat('#f2ede0'), red = mat('#c1121f'), black = mat('#111111');
  W.box(cx, .03, cz, w, .05, d, mat('#6d1020', { map: 'carpet', rough: 1 }));
  /* walls, with the doors facing the road to the west */
  W.box(cx, 2.2, z0, w, 4.4, .3, wall, true); W.box(cx, 2.2, z1, w, 4.4, .3, wall, true); W.box(x1, 2.2, cz, .3, 4.4, d, wall, true);
  const door = 5, side = (d - door) / 2;
  for (const s of [-1, 1]) W.box(x0, 2.2, cz + s * (door / 2 + side / 2), .3, 4.4, side, wall, true);
  W.box(x0, 3.8, cz, .3, 1.2, door, wall);
  W.box(cx, 4.55, cz, w + .6, .3, d + .6, mat('#1a1116', { rough: .9 }));
  for (const s of [-1, 1]) { W.box(cx, 3.9, cz + s * (d / 2 - .18), w - .6, .08, .05, gold); W.box(x0 - .18, 1.7, cz + s * (door / 2 + .2), .08, 3.4, .14, neonG); W.box(x0 - .18, 4.35, cz + s * (d / 4), .08, .1, d / 2, neonR); }
  W.box(x0 - .18, 3.25, cz, .08, .12, door + .5, neonG);
  W.box(x0 - 1.6, .045, cz, 3.2, .05, door + 1, red);                       // red carpet out front
  for (const s of [-1, 1]) for (const dx of [.5, 2.7]) { W.cyl(x0 - dx, .5, cz + s * (door / 2 + .45), .05, 1, gold); W.cyl(x0 - dx, 1.02, cz + s * (door / 2 + .45), .09, .09, gold); }
  const sign = textPlane('THE LUCKY ROCK CASINO', { w: 12, h: 1.3, color: '#ffd23f', bg: '#1a0508' });
  sign.position.set(x0 - .35, 5.45, cz); sign.rotation.y = -Math.PI / 2; scene.add(sign);
  const inside = textPlane('♠  ♥  CASH OUT ANY TIME  ♦  ♣', { w: 9, h: .7, color: '#ffd23f' });
  inside.position.set(x1 - .2, 3.1, cz); inside.rotation.y = -Math.PI / 2; scene.add(inside);
  for (const [lx, lz] of [[74, 44], [86, 44], [74, 56], [86, 56]]) { W.box(lx, 4.32, lz, 1.4, .08, 1.4, mat('#fff1d0', { emissive: '#ffd9a0', ei: 1 })); G.lights.push({ pos: new THREE.Vector3(lx, 3.6, lz), color: '#ffd7a1', intensity: 14, range: 13 }); }
  /* poker: an oval table */
  { const { x, z } = TABLES.p;
    W.box(x, .72, z, 2.6, .14, 1.9, wood); W.box(x, .8, z, 2.6, .03, 1.7, felt);
    for (const s of [-1, 1]) { W.cyl(x + s * 1.3, .72, z, .95, .14, wood); W.cyl(x + s * 1.3, .8, z, .85, .03, felt); W.cyl(x + s * 1.1, .36, z, .16, .72, dark); }
    for (let i = 0; i < 5; i++) W.box(x - .5 + i * .25, .825, z, .17, .006, .25, white);
    for (const [dx, dz] of [[-1.3, -1.45], [0, -1.45], [1.3, -1.45], [-1.3, 1.45], [0, 1.45], [1.3, 1.45]]) { W.cyl(x + dx, .28, z + dz, .05, .56, gold); W.cyl(x + dx, .58, z + dz, .27, .1, red); }
    W.solid(x, .5, z, 4.3, 1, 1.9); }
  /* blackjack */
  { const { x, z } = TABLES.b;
    W.box(x, .72, z, 3, .14, 1.3, wood); W.box(x, .8, z, 2.85, .03, 1.15, felt);
    for (const s of [-1, 1]) W.box(x + s * 1.1, .36, z, .14, .72, .9, dark);
    for (let i = -2; i <= 2; i++) { W.box(x + i * .52, .825, z - .2, .16, .006, .23, white); W.cyl(x + i * .52, .58, z - 1.1 + Math.abs(i) * .08, .24, .1, red); W.cyl(x + i * .52, .28, z - 1.1 + Math.abs(i) * .08, .05, .56, gold); }
    W.box(x, .86, z + .4, .7, .1, .22, dark);
    W.solid(x, .5, z, 3, 1, 1.3); }
  /* roulette: a long table with the wheel at one end */
  { const { x, z } = TABLES.r;
    W.box(x, .72, z, 4.2, .16, 1.7, wood); W.box(x + .65, .81, z, 2.7, .03, 1.5, felt);
    for (const s of [-1, 1]) W.box(x + s * 1.6, .36, z, .18, .72, 1.1, dark);
    W.cyl(x - 1.35, .86, z, .72, .14, wood); W.cyl(x - 1.35, .95, z, .62, .05, dark);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; W.box(x - 1.35 + Math.cos(a) * .5, .99, z + Math.sin(a) * .5, .11, .02, .11, i ? (i % 2 ? red : black) : felt); }
    W.cyl(x - 1.35, 1.02, z, .12, .16, gold);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) W.box(x - .45 + i * .27, .83, z - .4 + j * .4, .23, .006, .34, (i + j) % 2 ? black : red);
    W.solid(x, .5, z, 4.2, 1, 1.7); }
  for (const [g, t] of Object.entries(TABLES)) W.use(t.x, 1.1, t.z, t.label, () => G.api.casino.menu(g), 3.4);
  G.places.push({ name: 'Lucky Rock Casino', x0: x0 - .5, x1: x1 + .5, z0: z0 - .5, z1: z1 + .5 });
}

/* ---------- the screens ---------- */
const RED_SUIT = [false, true, true, false];
const cardHtml = (c) => (c < 0 ? '<span class="cd back"></span>' : `<span class="cd${RED_SUIT[suitOf(c)] ? ' r' : ''}">${RANKS[rankOf(c)] === 'T' ? '10' : RANKS[rankOf(c)]}<i>${SUITS[suitOf(c)]}</i></span>`);
const cardsHtml = (list) => list.map(cardHtml).join('');
const colorOfNum = (n) => (n === 0 ? 'g' : RED.has(n) ? 'r' : 'k');
const esc = (t) => String(t ?? '').slice(0, 40).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
const BUTTON = (a, label, off, cls = '') => `<button data-a="${a}" class="${cls}"${off ? ' disabled' : ''}>${label}</button>`;

export function createCasino(api) {
  const { scene, ui, audio, toast, net } = api;
  const hosted = {};                 // game -> table run on this machine
  const sent = {};                   // "id:game" -> the last view sent to that guest
  const outq = new Map();            // "id:game" -> a view waiting to go out, in pieces
  const parts = {};                  // game -> pieces of a view coming in
  const owed = new Map();            // game -> a seat we got up from, waiting for the host to say what it was worth
  let S = null, seq = 0, last = performance.now(), chip = 0, spinShow = 0;
  const me = 'me';

  const nameOf = (id) => net.peers().find((p) => p.id === id)?.name || 'Someone';
  const send = (to, d) => net.sendTo(to, { cz: 1, ...d });
  const staked = () => (S?.view ? (S.view.s[S.view.me]?.[2] || 0) : 0);

  /* dealers and a couple of regulars */
  const tag = (name) => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 48; const x = c.getContext('2d');
    x.font = 'bold 27px system-ui'; const w = x.measureText(name).width + 24;
    x.fillStyle = 'rgba(12,14,20,.72)'; x.beginPath(); x.roundRect((320 - w) / 2, 4, w, 40, 12); x.fill(); x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 160, 26);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false, depthWrite: false })); s.scale.set(1.6, .24, 1); s.position.y = 2.15; return s;
  };
  [['Dealer Dot', 80, 42.6, 0], ['Dealer Benny', 76, 57.2, Math.PI], ['Croupier Jo', 86.5, 55.5, Math.PI], [NPCS[0], 77.2, 44.5, Math.PI / 2], [NPCS[1], 82.8, 44.5, -Math.PI / 2], [NPCS[2], 74.2, 54.6, .7], [NPCS[3], 85.2, 52.6, .2]].forEach(([name, x, z, ry], i) => {
    const f = figure('player', seeded(9100 + i * 37)); f.g.position.set(x, 0, z); f.g.rotation.y = ry; scene.add(f.g);
    f.g.add(tag(name));
  });

  /* ----- money: chips at a table are kept in the save too, so closing the page loses nothing ----- */
  let escrow = 0;
  function bank() {
    const total = (S ? S.refund : 0) + [...owed.values()].reduce((a, o) => a + o.fallback, 0);
    if (total === escrow && total === (G.s.escrow || 0)) return;
    escrow = G.s.escrow = total; api.save();
  }
  function pay(chips) { if (chips > 0) { G.s.cash += chips; audio.play('cash'); } bank(); api.save(); }

  /* ----- sitting down ----- */
  function menu(g) {
    if (S) return;
    const why = api.busy(); if (why) return toast(why);
    if (owed.has(g)) return toast('The cashier is still counting your chips. Give it a second.');
    const info = GAMES[g];
    if (G.s.cash < info.min) return toast(`You need at least $${info.min} to sit down.`);
    const sizes = [...new Set([100, 200, 500, 1000, G.s.cash].filter((v) => v >= info.min && v <= G.s.cash))].slice(0, 5);
    if (G.s.cash < 100 && !sizes.includes(G.s.cash)) sizes.push(G.s.cash);
    const others = net.peers().length;
    ui.choice(info.name, `${g === 'p' ? 'Blinds $5 / $10. ' : g === 'b' ? 'Dealer stands on 17. Blackjack pays 3 to 2. ' : 'Single zero. Numbers pay 35 to 1. '}${others ? 'Anyone online who sits down joins the same table.' : 'Nobody else is online, so the house players will keep you company.'} How many chips?`,
      [...sizes.map((v) => [`$${v}`, () => sit(g, v)]), ['Not now']]);
  }
  function sit(g, chips) {
    if (S || api.busy() || chips > G.s.cash || chips < 1) return;
    G.s.cash -= chips;
    S = { g, chips, refund: chips, host: null, view: null, html: '', wait: 0, found: new Set(), askers: new Set(), yield: false, quiet: 0, hand: -1, handStart: chips, log: '' };
    bank(); open();
    if (hosted[g]) return host();
    const peers = net.peers();
    if (!peers.length) return host();
    S.wait = 2; peers.forEach((p) => send(p.id, { k: 'who', g }));
    render();
  }
  function host() {
    const g = S.g, T = (hosted[g] ||= createTable(g));
    S.host = me; S.wait = 0;
    if (!T.join(me, S.chips)) { toast('That table is full.'); delete hosted[g]; return finish(S.chips); }
    mine(T.view(me));
    S.askers.forEach((id) => send(id, { k: 'here', g }));      // whoever asked while we were still looking
  }
  function open() {
    ui.close();
    document.body.classList.add('casino');
    root.style.display = 'flex';
    G.api.unlock();
  }
  /* off the screen, with whatever the seat was worth */
  function finish(chips) {
    if (!S) return;
    S = null;
    document.body.classList.remove('casino'); root.style.display = 'none';
    pay(chips);
    if (!ui.open) G.api.resume();
  }
  function leave() {
    if (!S) return;
    const { g, host: h, view, refund } = S;
    if (h === me) {
      const T = hosted[g], chips = T ? T.worth(me) : S.chips;
      T?.leave(me);
      if (T && !T.humans().length) delete hosted[g];
      return finish(chips);
    }
    if (h === null) return finish(S.chips);             // never got a seat
    send(h, { k: 'up', g });
    const fallback = view ? view.s[view.me][1] + (view.ph === 'bet' ? staked() : 0) : refund;
    owed.set(g, { host: h, fallback, t: 3 });
    S.refund = 0;
    finish(0);
  }
  const settle = (g, chips) => { if (owed.delete(g)) pay(chips); };
  /* quit, arrested or knocked out; reset means a new life, so nothing is carried over */
  function cancel(reset) {
    if (reset) {
      if (S) { S = null; document.body.classList.remove('casino'); root.style.display = 'none'; }
      owed.clear(); escrow = 0;
      for (const g in hosted) { for (const id of hosted[g].humans()) if (id !== me) send(id, { k: 'bye', g, chips: hosted[g].refund(id) }); delete hosted[g]; }
      return;
    }
    leave();
  }

  /* ----- what our seat sees ----- */
  function mine(v) {
    if (!S) return;
    const seat = v.s[v.me];
    if (!seat) return;
    if (S.view && v.ph !== S.view.ph) sound(v, seat);
    S.view = v; S.quiet = 0; S.chips = seat[1];
    if (v.g === 'p') {
      if (v.hand !== S.hand) { S.hand = v.hand; S.handStart = seat[1] + seat[2]; }
      S.refund = v.ph === 'show' || v.ph === 'wait' ? seat[1] : S.handStart;
    } else S.refund = seat[1] + (v.ph === 'done' || v.ph === 'wait' ? 0 : seat[2] + (v.g === 'b' ? seat[3].reduce((a, h) => a + h[1], 0) : 0));
    bank(); render();
  }
  function sound(v, seat) {
    if (v.ph === 'flop' || v.ph === 'turn' || v.ph === 'river' || v.ph === 'pre' || v.ph === 'play') audio.play('clack');
    else if (v.ph === 'spin') { audio.play('rail'); spinShow = 0; }
    else if (v.ph === 'show' || v.ph === 'done') { const t = String(v.g === 'p' ? seat[5] : v.g === 'b' ? seat[4] : seat[3]); if (/^won|^wins/.test(t)) audio.play('cash'); else if (/^lost/.test(t)) audio.play('no'); }
  }

  /* ----- moves ----- */
  let acts = 0;
  function move(a) {
    if (!S || !S.view) return;
    if (S.host === me) { const T = hosted[S.g]; if (T?.act(me, a)) { mine(T.view(me)); flush(); } return; }
    if (S.host !== null && acts < 8) { acts++; send(S.host, { k: 'act', g: S.g, a }); }
  }

  /* ----- the network ----- */
  function onNet(from, d) {
    const g = d.g;
    if (!GAMES[g]) return;
    if (d.k === 'who') {
      if (hosted[g]) send(from, { k: 'here', g });
      else if (S?.g === g && S.host === null) { if (from < net.id) S.yield = true; else S.askers.add(from); }   // two of us looking at once: the lower number hosts
    } else if (d.k === 'here') { if (S?.g === g && S.host === null) { S.found.add(from); S.wait = Math.min(S.wait, .35); } }
    else if (d.k === 'sit') {
      const T = hosted[g];
      if (!T || !Number.isInteger(d.chips) || d.chips < 1 || d.chips > 1e7) return send(from, { k: 'full', g });
      if (!T.join(from, d.chips) && !T.has(from)) return send(from, { k: 'full', g });
      delete sent[`${from}:${g}`]; flush();
      toast(`${nameOf(from)} sat down at your ${GAMES[g].name} table.`);
    } else if (d.k === 'act') { const T = hosted[g]; if (T && d.a && typeof d.a === 'object' && T.act(from, d.a)) flush(); }
    else if (d.k === 'up') {
      const T = hosted[g]; if (!T?.has(from)) return;
      const chips = T.worth(from); T.leave(from); outq.delete(`${from}:${g}`);
      send(from, { k: 'bye', g, chips });
      if (!T.has(me) && !T.humans().length) delete hosted[g];
    } else if (d.k === 'bye') {
      const chips = Number.isInteger(d.chips) && d.chips >= 0 && d.chips <= 1e7 ? d.chips : null;
      if (owed.get(g)?.host === from) return settle(g, chips ?? owed.get(g).fallback);
      if (S?.g === g && S.host === from) { toast('The table closed. Your chips are back in your pocket.'); finish(chips ?? S.refund); }
    } else if (d.k === 'full') { if (S?.g === g && S.host === from && !S.view) { toast('That table is full.'); finish(S.chips); } }
    else if (d.k === 'v') {
      if (!S || S.g !== g || S.host !== from || !Number.isInteger(d.i) || !Number.isInteger(d.n) || d.n < 1 || d.n > 6 || typeof d.s !== 'string') return;
      let p = parts[g]; if (!p || p.q !== d.q || p.from !== from) p = parts[g] = { q: d.q, from, list: [], have: 0 };
      if (p.list[d.i] === undefined) { p.list[d.i] = d.s; p.have++; }
      if (p.have < d.n) return;
      delete parts[g];
      try { const v = JSON.parse(p.list.join('')); if (v.g === g && Array.isArray(v.s) && v.s[v.me]) mine(v); } catch {}
    }
  }
  function left(id) {
    for (const [g, o] of owed) if (o.host === id) settle(g, o.fallback);
    for (const g in hosted) { const T = hosted[g]; if (T.has(id)) { T.leave(id); outq.delete(`${id}:${g}`); if (!T.has(me) && !T.humans().length) delete hosted[g]; } }
    if (S && S.host === id) { toast('The player running the table left. Your chips are back.'); finish(S.refund); }
    else if (S) S.found.delete(id);
  }

  /* hand each guest the newest picture of the table */
  function flush() {
    const now = performance.now();
    for (const g in hosted) {
      const T = hosted[g];
      for (const id of T.humans()) {
        if (id === me) continue;
        const key = `${id}:${g}`, str = JSON.stringify(T.view(id)), old = sent[key];
        if (old && (old.str === str ? now - old.at < 2000 : now - old.at < 250)) continue;
        sent[key] = { str, at: now };
        const n = Math.ceil(str.length / 340), q = ++seq;
        outq.set(key, { to: id, i: 0, msgs: Array.from({ length: n }, (_, i) => ({ k: 'v', g, q, i, n, s: str.slice(i * 340, (i + 1) * 340) })) });
      }
    }
  }
  /* one piece at a time, well inside what the server allows */
  setInterval(() => {
    const next = outq.entries().next().value; if (!next) return;
    const [key, o] = next;
    send(o.to, o.msgs[o.i++]);
    outq.delete(key); if (o.i < o.msgs.length) outq.set(key, o);       // go to the back of the line
  }, 80);

  /* the tables run on their own clock, so a game carries on if the host walks away or changes tabs */
  setInterval(() => {
    const now = performance.now(), dt = Math.min(1.5, (now - last) / 1000); last = now;
    acts = 0;
    for (const [g, o] of owed) if ((o.t -= dt) <= 0) settle(g, o.fallback);
    for (const g in hosted) {
      const T = hosted[g]; T.tick(dt);
      for (const id of T.humans()) if (T.idle(id) >= 3) {
        const chips = T.worth(id); T.leave(id);
        if (id === me) { if (S?.g === g && S.host === me) { toast('You were not playing, so the dealer cashed you out.'); finish(chips); } }
        else { outq.delete(`${id}:${g}`); send(id, { k: 'bye', g, chips }); }
      }
      if (!T.humans().length) delete hosted[g];
    }
    flush();
    if (!S) return;
    if (S.host === me) { const T = hosted[S.g]; if (T?.has(me)) mine(T.view(me)); return; }
    if (S.host === null) {
      if ((S.wait -= Math.min(dt, .25)) > 0) return;          // counted in ticks, so a stutter cannot use up the wait
      if (S.found.size) { S.host = Math.min(...S.found); S.quiet = 0; send(S.host, { k: 'sit', g: S.g, chips: S.chips }); render(); }
      else if (S.yield) { S.yield = false; S.wait = 2; net.peers().forEach((p) => send(p.id, { k: 'who', g: S.g })); }
      else host();
    } else if ((S.quiet += dt) > 9) { toast('Lost the table. Your chips are back.'); send(S.host, { k: 'up', g: S.g }); finish(S.refund); }
  }, 200);
  addEventListener('pagehide', () => { if (S) leave(); });

  /* ----- drawing ----- */
  const root = document.createElement('div'); root.id = 'casino';
  root.innerHTML = '<div class="cz-head"><h2></h2><span class="cz-chips"></span><button data-a="leave">Cash out<span class="kb"> · Esc</span></button></div><div class="cz-felt"></div><div class="cz-msg"></div><div class="cz-bar"></div>';
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s), felt = $('.cz-felt'), bar = $('.cz-bar'), msg = $('.cz-msg');
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled || !S) return;
    const [a, x] = b.dataset.a.split(':'), v = S.view;
    if (a === 'leave') return leave();
    if (a === 'chip') { chip = +x; S.html = ''; return render(); }
    if (!v) return;
    if (a === 'raise') return move({ a: 'raise', to: +x });
    if (a === 'bet') return move({ a: 'bet', amt: Math.min(+x, v.s[v.me][1]) });
    if (a === 'spot') return move({ a: 'bet', spot: +x, amt: Math.min([5, 25, 100][chip], v.s[v.me][1]) });
    move({ a });
  });
  function key(e) {
    if (!S) return;
    if (e.code === 'Escape') return leave();
    if (e.repeat) return;
    const map = { p: { KeyF: 'fold', KeyC: 'call', KeyR: 'raise' }, b: { KeyH: 'hit', KeyS: 'stand', KeyD: 'double', KeyP: 'split', Space: 'ready' }, r: { Space: 'ready' } }[S.g];
    const a = map[e.code];
    if (a) bar.querySelector(`[data-a^="${a}"]:not([disabled])`)?.click();
  }

  function who(id, i) {
    const v = S.view;
    if (i === v.me) return 'You';
    if (typeof id === 'number' && id < 0) return NPCS[-id - 1] || 'House';
    return esc(id === me ? nameOf(S.host) : nameOf(id));
  }
  /* seats in the order they sit, starting with ours */
  const around = () => S.view.s.map((_, k) => (S.view.me + k) % S.view.s.length);

  function render() {
    if (!S) return;
    const v = S.view, info = GAMES[S.g];
    $('h2').textContent = info.name;
    if (!v) { felt.innerHTML = '<p class="cz-wait">Finding a table…</p>'; bar.innerHTML = ''; msg.textContent = ''; $('.cz-chips').textContent = `Chips $${S.chips}`; S.html = ''; return; }
    $('.cz-chips').textContent = `Chips $${v.s[v.me][1]}`;
    const people = v.s.filter((s) => s && !(typeof s[0] === 'number' && s[0] < 0)).length;
    msg.textContent = `${v.msg || ''}${v.msg ? ' · ' : ''}${line(v)}${people > 1 ? ` · ${people} players here` : ''}`;
    const key = JSON.stringify([v.ph, v.turn, v.me, v.s, v.b, v.pot, v.d, v.r, v.mine, v.hist, chip]);
    if (key === S.html) return;                           // only the clock moved: leave the buttons alone
    S.html = key;
    felt.className = `cz-felt cz-${S.g}`;
    ({ p: drawPoker, b: drawBlackjack, r: drawRoulette })[S.g](v);
  }
  function line(v) {
    if (v.ph === 'wait') return 'Shuffling up…';
    if (v.ph === 'bet') return v.s[v.me][2] ? `Betting closes in ${v.t}s` : `Place your bet — ${v.t}s`;
    if (v.ph === 'spin') return 'The ball is rolling…';
    if (v.ph === 'show' || v.ph === 'done') return 'Next round in a moment';
    if (v.ph === 'dealer') return 'Dealer draws…';
    const s = v.turn >= 0 ? v.s[v.turn] : null;
    return !s ? '' : v.turn === v.me ? `Your turn — ${v.t}s` : `${who(s[0], v.turn)} is thinking…`;
  }
  function drawPoker(v) {
    const spots = ['b', 'bl', 'tl', 't', 'tr', 'br'];
    felt.innerHTML = `<div class="cz-oval"><div class="cz-center"><div class="cz-board">${cardsHtml(v.b)}</div><b>${v.pot ? `Pot $${v.pot}` : ''}</b></div></div>` +
      around().map((i, k) => {
        const s = v.s[i]; if (!s) return `<div class="cz-seat ${spots[k]} empty">empty seat</div>`;
        const [id, chips, bet, folded, cards, last] = s;
        return `<div class="cz-seat ${spots[k]}${v.turn === i ? ' on' : ''}${folded ? ' out' : ''}"><div class="cz-cards">${folded ? '' : cardsHtml(cards)}</div><b>${who(id, i)}${v.btn === i ? ' <u>D</u>' : ''}</b><span>$${chips}${bet ? ` · bet ${bet}` : ''}</span><em>${esc(last)}</em></div>`;
      }).join('');
    const s = v.s[v.me], mineTurn = v.turn === v.me, call = v.bet - s[2], top = s[2] + s[1];
    if (!s[1] && s[3]) { bar.innerHTML = '<p>You are out of chips. Cash out and buy more to keep playing.</p>'; return; }
    const raises = [['Raise to', v.bet + v.mr], ['½ pot', v.bet + Math.max(v.mr, Math.round(v.pot / 2))], ['Pot', v.bet + Math.max(v.mr, v.pot)], ['All in', top]]
      .map(([label, to]) => [label, Math.min(to, top)]).filter(([, to], k, list) => to > v.bet && list.findIndex((o) => o[1] === to) === k);
    bar.innerHTML = BUTTON('fold', 'Fold', !mineTurn) + BUTTON('call', call > 0 ? `Call $${Math.min(call, s[1])}` : 'Check', !mineTurn, 'go') +
      raises.map(([label, to]) => BUTTON(`raise:${to}`, `${to === top ? 'All in' : label} $${to}`, !mineTurn)).join('');
  }
  function drawBlackjack(v) {
    const hand = (h) => { const [cards, bet, done] = h, val = bjValue(cards).total; return `<div class="cz-hand${done ? ' done' : ''}"><div class="cz-cards">${cardsHtml(cards)}</div><span>${val > 21 ? 'bust' : val} · $${bet}</span></div>`; };
    const shown = v.d.filter((c) => c >= 0);
    felt.innerHTML = `<div class="cz-dealer"><b>Dealer${shown.length ? ` · ${bjValue(shown).total}` : ''}</b><div class="cz-cards">${cardsHtml(v.d)}</div></div><div class="cz-row">` +
      v.s.map((s, i) => {
        if (!s) return '';
        const [id, chips, bet, hands, last, ready] = s;
        return `<div class="cz-player${v.turn === i ? ' on' : ''}${i === v.me ? ' me' : ''}"><div class="cz-hands">${hands.map(hand).join('')}</div>${v.ph === 'bet' && bet ? `<i class="cz-stake">$${bet}${ready ? ' ✓' : ''}</i>` : ''}<b>${who(id, i)}</b><span>$${chips}</span><em>${v.ph === 'done' ? esc(last) : ''}</em></div>`;
      }).join('') + '</div>';
    const s = v.s[v.me], [, chips, bet, hands] = s;
    if (v.ph === 'bet') { bar.innerHTML = [10, 25, 100, 500].map((a) => BUTTON(`bet:${a}`, `+$${a}`, chips < 1 || s[5])).join('') + BUTTON('clear', 'Clear', !bet) + BUTTON('ready', s[5] ? 'Waiting for the others' : 'Deal', !bet || s[5], 'go'); return; }
    const h = hands.find((x) => !x[2]), turn = v.turn === v.me && h;
    const pair = turn && hands.length === 1 && h[0].length === 2 && Math.min(10, rankOf(h[0][0]) + 2) === Math.min(10, rankOf(h[0][1]) + 2) && chips >= h[1];
    bar.innerHTML = BUTTON('hit', 'Hit', !turn, 'go') + BUTTON('stand', 'Stand', !turn) + BUTTON('double', 'Double', !(turn && h[0].length === 2 && chips >= h[1])) + BUTTON('split', 'Split', !pair);
  }
  const ROWS = [3, 2, 1].map((col) => Array.from({ length: 12 }, (_, i) => i * 3 + col));
  function drawRoulette(v) {
    const s = v.s[v.me], open = v.ph === 'bet' && !s[4] && s[1] > 0, on = new Map(v.mine);
    const cell = (spot, label, cls, span = '') => `<button data-a="spot:${spot}" class="cz-n ${cls}${v.ph === 'done' && v.r >= 0 && pays(spot, v.r) ? ' hit' : ''}" style="${span}"${open ? '' : ' disabled'}>${label}${on.has(spot) ? `<i>${on.get(spot)}</i>` : ''}</button>`;
    let grid = cell(0, '0', 'g', 'grid-column:1;grid-row:1 / span 3');
    ROWS.forEach((row, r) => { row.forEach((n, c) => (grid += cell(n, n, colorOfNum(n), `grid-column:${c + 2};grid-row:${r + 1}`))); grid += cell(48 - r, '2 to 1', 'o', `grid-column:14;grid-row:${r + 1}`); });
    [6, 7, 8].forEach((k, i) => (grid += cell(37 + k, SPOTS[k], 'o', `grid-column:${2 + i * 4} / span 4;grid-row:4`)));
    [4, 3, 0, 1, 2, 5].forEach((k, i) => (grid += cell(37 + k, SPOTS[k], k === 0 ? 'r' : k === 1 ? 'k' : 'o', `grid-column:${2 + i * 2} / span 2;grid-row:5`)));
    felt.innerHTML = `<div class="cz-wheel-row"><div class="cz-wheel ${v.ph === 'spin' ? 'spin' : v.r >= 0 ? colorOfNum(v.r) : ''}"><b>${v.ph === 'done' ? v.r : v.ph === 'spin' ? '' : '?'}</b></div><div class="cz-hist">${v.hist.map((n) => `<i class="${colorOfNum(n)}">${n}</i>`).join('')}</div></div><div class="cz-grid">${grid}</div><div class="cz-others">` +
      v.s.map((p, i) => (!p ? '' : `<span class="${i === v.me ? 'me' : ''}"><b>${who(p[0], i)}</b> $${p[1]}${p[2] ? ` · on the table $${p[2]}` : ''}${v.ph === 'done' && p[3] ? ` · ${esc(p[3])}` : ''}</span>`)).join('') + '</div>';
    bar.innerHTML = [5, 25, 100].map((a, i) => BUTTON(`chip:${i}`, `$${a} chip`, false, chip === i ? 'sel' : '')).join('') + BUTTON('clear', 'Clear', !(v.ph === 'bet' && s[2])) + BUTTON('ready', s[4] && v.ph === 'bet' ? 'Waiting for the others' : 'Spin', !(open && s[2]), 'go');
  }

  function update(dt) {
    if (!S) { if (!owed.size && G.s.escrow > 0 && !escrow) { const back = G.s.escrow; G.s.escrow = 0; G.s.cash += back; api.save(); toast(`The casino returned your $${back} in chips.`); } return; }
    if (S.view?.ph === 'spin' && (spinShow -= dt) <= 0) { spinShow = .09; const b = felt.querySelector('.cz-wheel b'); if (b) b.textContent = Math.floor(Math.random() * 37); }
  }

  return { get active() { return !!S; }, get state() { return S; }, hosted, menu, sit, leave, move, onNet, left, update, key, cancel, why: () => api.busy(),
    spot: (t) => (Object.hasOwn(TABLES, t) ? [TABLES[t].x, TABLES[t].z + 2.8, 0] : null), label: (t) => TABLES[t].label.split(' — ')[0].toLowerCase() };
}
