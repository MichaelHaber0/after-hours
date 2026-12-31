/* The casino's rules: Texas Hold'em, blackjack and roulette. No graphics and no network, so it can be tested on its own.
   A table holds seats; people and house players sit in them. tick() runs the clock, act() takes a move, view() is what
   one seat is allowed to see. Money at a table is "chips": bought on the way in, cashed on the way out. */
export const RANKS = '23456789TJQKA', SUITS = ['♠', '♥', '♦', '♣'];
export const NPCS = ['Vinny the Hat', 'Lady Luck', 'Old Sal', 'Jimmy Two-Times', 'Duchess', 'Moe Money', 'Tex', 'Aunt Rose'];
export const rankOf = (c) => c % 13, suitOf = (c) => Math.floor(c / 13);
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const HANDS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

export function shuffled(rng, decks = 1) {
  const d = []; for (let k = 0; k < decks; k++) for (let c = 0; c < 52; c++) d.push(c);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

/* ---------- poker hands ---------- */
const straightHigh = (mask) => { for (let h = 12; h >= 4; h--) if (((mask >> (h - 4)) & 31) === 31) return h; return (mask & 0x100f) === 0x100f ? 3 : -1; };
/* 5 to 7 cards -> a number: bigger is better. Math.floor(score / 16 ** 5) is the kind of hand */
export function evaluate(cards) {
  const count = Array(13).fill(0), suits = [[], [], [], []];
  let mask = 0;
  for (const c of cards) { count[rankOf(c)]++; suits[suitOf(c)].push(rankOf(c)); mask |= 1 << rankOf(c); }
  const score = (kind, list) => { let v = kind; for (let i = 0; i < 5; i++) v = v * 16 + (list[i] ?? 0); return v; };
  const flush = suits.find((s) => s.length >= 5);
  if (flush) { const sf = straightHigh(flush.reduce((m, r) => m | (1 << r), 0)); if (sf >= 0) return score(8, [sf]); }
  const groups = count.map((n, r) => [n, r]).filter((g) => g[0]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const kickers = (used, n) => groups.map((g) => g[1]).filter((r) => !used.includes(r)).sort((a, b) => b - a).slice(0, n);
  const [a, b] = groups;
  if (a[0] === 4) return score(7, [a[1], ...kickers([a[1]], 1)]);
  if (a[0] === 3 && b && b[0] >= 2) return score(6, [a[1], b[1]]);
  if (flush) return score(5, flush.sort((x, y) => y - x));
  const st = straightHigh(mask); if (st >= 0) return score(4, [st]);
  if (a[0] === 3) return score(3, [a[1], ...kickers([a[1]], 2)]);
  if (a[0] === 2 && b && b[0] === 2) return score(2, [a[1], b[1], ...kickers([a[1], b[1]], 1)]);
  if (a[0] === 2) return score(1, [a[1], ...kickers([a[1]], 3)]);
  return score(0, kickers([], 5));
}
export const handName = (cards) => HANDS[Math.floor(evaluate(cards) / 16 ** 5)];

/* ---------- blackjack counting ---------- */
export const bjValue = (cards) => {
  let total = 0, aces = 0;
  for (const c of cards) { const r = rankOf(c); if (r === 12) { aces++; total += 11; } else total += Math.min(10, r + 2); }
  while (total > 21 && aces) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
};
const natural = (cards) => cards.length === 2 && bjValue(cards).total === 21;

/* ---------- roulette ---------- */
/* a spot is 0..36 for a single number, then: red black odd even 1-18 19-36, three dozens, three columns */
export const SPOTS = ['Red', 'Black', 'Odd', 'Even', '1-18', '19-36', '1st 12', '2nd 12', '3rd 12', 'Col 1', 'Col 2', 'Col 3'];
export function pays(spot, n) {   // what one chip on a spot returns (stake included) when n comes up
  if (spot <= 36) return spot === n ? 36 : 0;
  if (!n) return 0;
  const k = spot - 37;
  const won = [RED.has(n), !RED.has(n), n % 2 === 1, n % 2 === 0, n <= 18, n > 18, n <= 12, n > 12 && n <= 24, n > 24, n % 3 === 1, n % 3 === 2, n % 3 === 0][k];
  return won ? (k < 6 ? 2 : 3) : 0;
}

/* ---------- a table ---------- */
export const GAMES = {
  p: { name: "Texas Hold'em", seats: 6, min: 100, npcs: 3, npcStack: 500 },
  b: { name: 'Blackjack', seats: 5, min: 10, npcs: 2, npcStack: 300 },
  r: { name: 'Roulette', seats: 6, min: 5, npcs: 3, npcStack: 300 },
};
export const BLINDS = [5, 10];
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

export function createTable(g, rng = Math.random) {
  const G = GAMES[g], seats = Array(G.seats).fill(null);
  const T = { g, seats, phase: 'wait', timer: 3, msg: '', turn: -1, hand: 0, button: -1, board: [], deck: [], dealer: [], bet: 0, minRaise: BLINDS[1], wait: 0, result: -1, history: [], npcNext: Math.floor(rng() * NPCS.length) };
  const humans = () => seats.filter((s) => s && !s.npc && !s.gone);
  const at = (id) => seats.findIndex((s) => s && s.id === id && !s.gone);
  const seated = () => seats.map((s, i) => [s, i]).filter(([s]) => s);
  const nextSeat = (from, ok) => { for (let k = 1; k <= seats.length; k++) { const i = (from + k + seats.length) % seats.length; if (seats[i] && ok(seats[i], i)) return i; } return -1; };
  const fresh = (id, chips, npc) => ({ id, chips, npc, cards: [], bet: 0, put: 0, folded: true, acted: false, last: '', hands: [], bets: {}, ready: false, idle: 0, gone: false, think: 0 });

  function addNpc() {
    const i = seats.indexOf(null); if (i < 0) return false;
    let n = T.npcNext; for (let k = 0; k < NPCS.length && seats.some((s) => s && s.id === -(n + 1)); k++) n = (n + 1) % NPCS.length;
    T.npcNext = (n + 1) % NPCS.length;
    seats[i] = fresh(-(n + 1), G.npcStack, true); return true;
  }
  /* house players fill the empty chairs, and get up to make room for people */
  function houseKeeping() {
    seats.forEach((s, i) => { if (s && (s.gone || (s.npc && s.chips < (g === 'p' ? BLINDS[1] * 2 : G.min)))) seats[i] = null; });
    const people = humans().length, want = Math.max(0, Math.min(G.npcs, G.seats - people - 1));
    let have = seats.filter((s) => s?.npc).length;
    while (have < want && addNpc()) have++;
    while (have > want) { seats[seats.findIndex((s) => s?.npc)] = null; have--; }
  }
  function join(id, chips) {
    if (at(id) >= 0 || !whole(chips, 1, 1e7)) return false;
    let i = seats.indexOf(null);
    if (i < 0) { i = seats.findIndex((s) => s?.npc && (T.phase === 'wait' || s.folded)); if (i < 0) return false; }
    seats[i] = fresh(id, chips, false);
    return true;
  }
  function leave(id) {
    const i = at(id); if (i < 0) return;
    const s = seats[i];
    if (T.phase === 'wait' || T.phase === 'bet') { seats[i] = null; return; }
    s.gone = true; s.chips = 0;
    if (g === 'p' && !s.folded) { s.folded = true; s.last = 'left'; if (T.turn === i) advance(i); else if (live().length < 2) finishPoker(); }
    if (g === 'b') { s.hands.forEach((h) => (h.done = true)); if (T.turn === i) nextHand(); }
  }

  /* ===== poker ===== */
  const live = () => seated().filter(([s]) => !s.folded).map(([, i]) => i);
  const canAct = (s) => !s.folded && s.chips > 0;
  const pot = () => seats.reduce((a, s) => a + (s ? s.put : 0), 0) + (T.dead || 0);
  function put(s, amount) { const a = Math.min(s.chips, amount); s.chips -= a; s.bet += a; s.put += a; return a; }
  function startPoker() {
    houseKeeping();
    const playing = seated().filter(([s]) => s.chips > 0);
    seats.forEach((s) => { if (s) Object.assign(s, { cards: [], bet: 0, put: 0, folded: true, acted: false, last: '' }); });
    T.board = []; T.dead = 0; T.msg = ''; T.bet = 0; T.turn = -1;
    if (playing.length < 2 || !humans().some((s) => s.chips > 0)) { T.phase = 'wait'; T.timer = 2; if (humans().length) T.msg = 'Waiting for chips…'; return; }
    T.deck = shuffled(rng); T.hand++;
    for (const [s] of playing) { s.folded = false; s.cards = [T.deck.pop(), T.deck.pop()]; }
    const inHand = (s) => !s.folded;
    T.button = nextSeat(T.button, inHand);
    const sb = playing.length === 2 ? T.button : nextSeat(T.button, inHand), bb = nextSeat(sb, inHand);
    put(seats[sb], BLINDS[0]); seats[sb].last = 'small blind'; put(seats[bb], BLINDS[1]); seats[bb].last = 'big blind';
    T.bet = BLINDS[1]; T.minRaise = BLINDS[1]; T.phase = 'pre';
    setTurn(nextSeat(bb, canAct));
    if (T.turn < 0) street();
  }
  function setTurn(i) { T.turn = i; T.timer = 30; if (i >= 0) seats[i].think = .9 + rng() * 1.3; }
  function advance(from) {
    if (live().length < 2) return finishPoker();
    const i = nextSeat(from, (s) => canAct(s) && (!s.acted || s.bet < T.bet));
    /* one player with chips left and nothing to call: nothing more to decide */
    const able = seated().filter(([s]) => canAct(s));
    if (i < 0 || (able.length === 1 && able[0][0].bet >= T.bet)) return street();
    setTurn(i);
  }
  function street() {
    seats.forEach((s) => { if (s) { s.bet = 0; s.acted = false; if (!s.folded && s.chips > 0) s.last = ''; } });
    T.bet = 0; T.minRaise = BLINDS[1]; T.turn = -1;
    if (T.phase === 'river') return finishPoker();
    const deal = T.phase === 'pre' ? 3 : 1;
    for (let k = 0; k < deal; k++) T.board.push(T.deck.pop());
    T.phase = T.phase === 'pre' ? 'flop' : T.phase === 'flop' ? 'turn' : 'river';
    if (seated().filter(([s]) => canAct(s)).length < 2) { T.timer = 1.1; return; }   // all in: run the cards out one at a time
    setTurn(nextSeat(T.button, canAct));
  }
  function finishPoker() {
    const inIt = live();
    const won = new Map(), give = (i, n) => won.set(i, (won.get(i) || 0) + n);
    if (inIt.length === 1) give(inIt[0], pot());
    else {
      const score = new Map(inIt.map((i) => [i, evaluate([...seats[i].cards, ...T.board])]));
      /* side pots: peel off one all-in level at a time */
      const paid = seats.map((s) => (s ? s.put : 0)); let dead = T.dead || 0;
      for (;;) {
        const open = inIt.filter((i) => paid[i] > 0); if (!open.length) break;
        const level = Math.min(...open.map((i) => paid[i]));
        let pile = dead; dead = 0;
        for (let i = 0; i < paid.length; i++) { const t = Math.min(level, paid[i]); pile += t; paid[i] -= t; }
        const best = Math.max(...open.map((i) => score.get(i))), winners = open.filter((i) => score.get(i) === best);
        winners.forEach((i, k) => give(i, Math.floor(pile / winners.length) + (k < pile % winners.length ? 1 : 0)));
      }
      /* chips nobody left in the hand could win go back to whoever put them in */
      for (let i = 0; i < paid.length; i++) if (paid[i] > 0) give(i, paid[i]);
    }
    const names = [];
    for (const [i, n] of won) { const s = seats[i]; if (!s || s.gone) continue; s.chips += n; if (!s.folded) { s.last = `wins ${n}`; names.push([s.id, n]); } }
    T.winners = names;
    T.msg = inIt.length > 1 && names.length ? handName([...seats[seats.findIndex((s) => s && s.id === names[0][0])].cards, ...T.board]) : 'Everyone else folded';
    T.shown = inIt.length > 1;
    seats.forEach((s) => { if (s) { s.put = 0; s.bet = 0; } });
    T.dead = 0; T.phase = 'show'; T.turn = -1; T.timer = 6;
  }
  function pokerAct(i, a) {
    const s = seats[i];
    if (T.turn !== i || !canAct(s)) return false;
    const call = T.bet - s.bet;
    if (a.a === 'fold') { s.folded = true; s.last = 'fold'; T.dead = (T.dead || 0); }
    else if (a.a === 'call') { if (call > 0) { put(s, call); s.last = s.chips ? 'call' : 'all in'; } else s.last = 'check'; }
    else if (a.a === 'raise') {
      const top = s.bet + s.chips;
      if (!whole(a.to, 1, 1e8) || top <= T.bet) return false;
      const to = Math.min(top, Math.max(a.to, T.bet + T.minRaise));
      const size = to - T.bet; put(s, to - s.bet);
      if (size >= T.minRaise) { T.minRaise = size; seats.forEach((o, k) => { if (o && k !== i) o.acted = false; }); }
      T.bet = to; s.last = s.chips ? `raise ${to}` : 'all in';
    } else return false;
    s.acted = true; s.idle = 0;
    advance(i);
    return true;
  }
  function pokerBrain(i) {
    const s = seats[i], call = T.bet - s.bet, mood = rng();
    let strength;
    if (T.phase === 'pre') {
      const [x, y] = s.cards.map(rankOf), hi = Math.max(x, y), lo = Math.min(x, y);
      strength = x === y ? .5 + x / 24 : (hi + lo / 2) / 30 + (suitOf(s.cards[0]) === suitOf(s.cards[1]) ? .08 : 0) + (hi - lo === 1 ? .05 : 0);
    } else {
      const all = [...s.cards, ...T.board], kind = Math.floor(evaluate(all) / 16 ** 5), table = T.board.length >= 5 ? Math.floor(evaluate(T.board) / 16 ** 5) : 0;
      strength = [.12, .45, .68, .78, .86, .9, .95, .98, 1][kind] - (kind && kind === table ? .3 : 0);
      if (T.phase !== 'river' && [0, 1, 2, 3].some((u) => all.filter((c) => suitOf(c) === u).length === 4)) strength += .2;
    }
    const price = call / Math.max(1, pot() + call), size = Math.min(s.bet + s.chips, T.bet + Math.max(T.minRaise, Math.round(pot() * (.4 + mood * .6) / 5) * 5));
    if ((strength > .72 && mood < .55) || (strength < .25 && mood > .93 && call <= BLINDS[1])) return { a: 'raise', to: size };
    if (!call) return { a: 'call' };
    return strength + (mood - .5) * .3 > price + (call > s.chips / 3 ? .4 : .12) ? { a: 'call' } : { a: 'fold' };
  }

  /* ===== blackjack ===== */
  const card = () => { if (T.deck.length < 40) T.deck = shuffled(rng, 6); return T.deck.pop(); };
  function openBets() {
    houseKeeping();
    T.phase = 'bet'; T.timer = 20; T.msg = ''; T.turn = -1; T.dealer = []; T.result = g === 'r' ? T.result : -1;
    seats.forEach((s) => { if (s) Object.assign(s, { hands: [], bets: {}, ready: false, last: '', folded: true, think: .8 + rng() * 3 }); });
  }
  const staked = (s) => Object.values(s.bets).reduce((a, b) => a + b, 0);
  function deal() {
    const players = seated().filter(([s]) => staked(s) > 0);
    if (!players.length) { T.timer = 20; return; }
    for (const [s] of players) { s.folded = false; s.hands = [{ cards: [card(), card()], bet: staked(s), done: false, split: false }]; s.bets = {}; if (natural(s.hands[0].cards)) s.hands[0].done = true; }
    T.dealer = [card(), card()]; T.phase = 'play';
    if (natural(T.dealer)) return dealerStart();
    T.turn = -1; nextHand();
  }
  const current = () => (T.turn >= 0 ? seats[T.turn]?.hands.find((h) => !h.done) : null);
  function nextHand() {
    if (current()) { T.timer = 25; seats[T.turn].think = .7 + rng() * .8; return; }
    const i = seats.findIndex((s) => s && !s.gone && s.hands.some((h) => !h.done));
    if (i < 0) return dealerStart();
    T.turn = i; T.timer = 25; seats[i].think = .7 + rng() * .8;
  }
  function dealerStart() { T.phase = 'dealer'; T.turn = -1; T.timer = 1; }
  function dealerStep() {
    const waiting = seats.some((s) => s && s.hands.some((h) => bjValue(h.cards).total <= 21 && !(natural(h.cards) && !h.split)));
    if (waiting && !natural(T.dealer) && bjValue(T.dealer).total < 17) { T.dealer.push(card()); T.timer = .8; return; }
    const d = bjValue(T.dealer).total, dn = natural(T.dealer);
    for (const [s] of seated()) {
      let back = 0, cost = 0;
      for (const h of s.hands) {
        const v = bjValue(h.cards).total, n = natural(h.cards) && !h.split;
        const win = v > 21 ? 0 : dn ? (n ? 1 : 0) : n ? 2.5 : d > 21 || v > d ? 2 : v === d ? 1 : 0;
        back += Math.floor(h.bet * win); cost += h.bet; h.done = true;
      }
      if (cost) { if (!s.gone) s.chips += back; s.last = back > cost ? `won ${back - cost}` : back === cost ? 'push' : back ? `lost ${cost - back}` : `lost ${cost}`; }
    }
    T.msg = d > 21 ? 'Dealer busts' : dn ? 'Dealer has blackjack' : `Dealer has ${d}`;
    T.phase = 'done'; T.timer = 6;
  }
  function blackjackAct(i, a) {
    const s = seats[i];
    if (T.phase === 'bet') {
      if (a.a === 'bet' && whole(a.amt, 1, s.chips) && staked(s) + a.amt <= 2000) { s.chips -= a.amt; s.bets.main = (s.bets.main || 0) + a.amt; s.idle = 0; return true; }
      if (a.a === 'clear') { s.chips += staked(s); s.bets = {}; s.ready = false; return true; }
      if (a.a === 'ready' && staked(s)) { s.ready = true; return true; }
      return false;
    }
    const h = current();
    if (T.phase !== 'play' || T.turn !== i || !h) return false;
    if (a.a === 'hit') { h.cards.push(card()); if (bjValue(h.cards).total >= 21) h.done = true; }
    else if (a.a === 'stand') h.done = true;
    else if (a.a === 'double' && h.cards.length === 2 && s.chips >= h.bet) { s.chips -= h.bet; h.bet *= 2; h.cards.push(card()); h.done = true; }
    else if (a.a === 'split' && s.hands.length === 1 && h.cards.length === 2 && Math.min(10, rankOf(h.cards[0]) + 2) === Math.min(10, rankOf(h.cards[1]) + 2) && s.chips >= h.bet) {
      s.chips -= h.bet;
      const aces = rankOf(h.cards[0]) === 12, two = { cards: [h.cards.pop(), card()], bet: h.bet, done: aces, split: true };
      h.cards.push(card()); h.split = true; h.done = aces || bjValue(h.cards).total === 21; if (bjValue(two.cards).total === 21) two.done = true;
      s.hands.push(two);
    } else return false;
    s.idle = 0; nextHand();
    return true;
  }
  function blackjackBrain(i) {
    const h = current(), v = bjValue(h.cards), up = Math.min(10, rankOf(T.dealer[0]) + 2), ace = rankOf(T.dealer[0]) === 12;
    if (h.cards.length === 2 && (v.total === 11 || (v.total === 10 && up < 10 && !ace)) && seats[i].chips >= h.bet) return { a: 'double' };
    if (v.soft) return { a: v.total >= 18 ? 'stand' : 'hit' };
    return { a: v.total >= 17 || (v.total >= 13 && up <= 6 && !ace) || (v.total === 12 && up >= 4 && up <= 6) ? 'stand' : 'hit' };
  }

  /* ===== roulette ===== */
  function rouletteAct(i, a) {
    const s = seats[i];
    if (T.phase !== 'bet') return false;
    if (a.a === 'bet') {
      if (!whole(a.spot, 0, 36 + SPOTS.length) || !whole(a.amt, 1, s.chips) || staked(s) + a.amt > 2000 || (!(a.spot in s.bets) && Object.keys(s.bets).length >= 14)) return false;
      s.chips -= a.amt; s.bets[a.spot] = (s.bets[a.spot] || 0) + a.amt; s.idle = 0; return true;
    }
    if (a.a === 'clear') { s.chips += staked(s); s.bets = {}; s.ready = false; return true; }
    if (a.a === 'ready' && staked(s)) { s.ready = true; return true; }
    return false;
  }
  function spin() {
    if (!seats.some((s) => s && staked(s))) { T.timer = 20; return; }
    T.result = Math.floor(rng() * 37); T.phase = 'spin'; T.timer = 4.5; T.msg = 'No more bets';
  }
  function payRoulette() {
    for (const [s] of seated()) {
      const cost = staked(s); if (!cost) continue;
      const back = Object.entries(s.bets).reduce((a, [spot, amt]) => a + amt * pays(+spot, T.result), 0);
      if (!s.gone) s.chips += back;
      s.last = back > cost ? `won ${back - cost}` : back === cost ? 'even' : `lost ${cost - back}`;
      s.bets = {};
    }
    T.history = [T.result, ...T.history].slice(0, 8);
    T.msg = `${T.result} ${!T.result ? 'green' : RED.has(T.result) ? 'red' : 'black'}`;
    T.phase = 'done'; T.timer = 5;
  }

  /* ===== moves and the clock ===== */
  function act(id, a) {
    const i = at(id);
    if (i < 0 || !a) return false;
    return g === 'p' ? pokerAct(i, a) : g === 'b' ? blackjackAct(i, a) : rouletteAct(i, a);
  }
  function tick(dt) {
    T.timer -= dt;
    if (g === 'p') {
      if (T.phase === 'wait' || T.phase === 'show') { if (T.timer <= 0) startPoker(); return; }
      if (T.turn < 0) { if (T.timer <= 0) street(); return; }
      const s = seats[T.turn];
      if (s.npc) { if ((s.think -= dt) <= 0) { if (!pokerAct(T.turn, pokerBrain(T.turn))) pokerAct(T.turn, { a: 'call' }); } }
      else if (T.timer <= 0) { s.idle++; pokerAct(T.turn, { a: s.bet < T.bet ? 'fold' : 'call' }); }
      return;
    }
    if (T.phase === 'wait') { if (T.timer <= 0) openBets(); return; }
    if (T.phase === 'bet') {
      for (const [s, i] of seated()) if (s.npc && !s.ready && (s.think -= dt) <= 0) {
        if (g === 'b') { const amt = Math.min(s.chips, [10, 10, 25, 50][Math.floor(rng() * 4)]); blackjackAct(i, { a: 'bet', amt }); }
        else for (let k = 1 + Math.floor(rng() * 3); k > 0; k--) rouletteAct(i, { a: 'bet', spot: rng() < .6 ? 37 + Math.floor(rng() * SPOTS.length) : Math.floor(rng() * 37), amt: Math.min(s.chips, rng() < .7 ? 5 : 25) });
        s.ready = true;
      }
      const people = humans().filter((s) => s.chips > 0 || staked(s));
      const all = people.length && people.every((s) => s.ready) && seats.every((s) => !s || s.ready || !s.npc);
      if (all || T.timer <= 0) (g === 'b' ? deal : spin)();
      return;
    }
    if (g === 'b') {
      if (T.phase === 'play') {
        const s = seats[T.turn];
        if (!s || !current()) return nextHand();
        if (s.npc) { if ((s.think -= dt) <= 0) { s.think = .9; blackjackAct(T.turn, blackjackBrain(T.turn)); } }
        else if (T.timer <= 0) { s.idle++; blackjackAct(T.turn, { a: 'stand' }); }
      } else if (T.phase === 'dealer') { if (T.timer <= 0) dealerStep(); }
      else if (T.timer <= 0) openBets();
      return;
    }
    if (T.phase === 'spin') { if (T.timer <= 0) payRoulette(); }
    else if (T.timer <= 0) openBets();
  }

  /* ===== what one seat sees ===== */
  function view(id) {
    const me = at(id), v = { g, ph: T.phase, t: Math.max(0, Math.ceil(T.timer)), me, turn: T.turn, msg: T.msg };
    if (g === 'p') {
      const open = T.phase === 'show' && T.shown;
      Object.assign(v, { b: T.board, pot: pot(), bet: T.bet, mr: T.minRaise, btn: T.button, hand: T.hand });
      v.s = seats.map((s, i) => (!s || s.gone ? 0 : [s.id, s.chips, s.bet, s.folded ? 1 : 0, s.cards.length ? (i === me || (open && !s.folded) ? s.cards : [-1, -1]) : [], s.last]));
    } else if (g === 'b') {
      const hidden = T.phase === 'play';
      v.d = T.dealer.length ? (hidden ? [T.dealer[0], -1] : T.dealer) : [];
      v.s = seats.map((s) => (!s || s.gone ? 0 : [s.id, s.chips, staked(s), s.hands.map((h) => [h.cards, h.bet, h.done ? 1 : 0]), s.last, s.ready ? 1 : 0]));
    } else {
      v.r = T.phase === 'spin' || T.phase === 'done' ? T.result : -1; v.hist = T.history;
      v.s = seats.map((s) => (!s || s.gone ? 0 : [s.id, s.chips, staked(s), s.last, s.ready ? 1 : 0]));
      v.mine = me >= 0 ? Object.entries(seats[me].bets).map(([k, a]) => [+k, a]) : [];
    }
    return v;
  }
  /* chips a person takes home if they get up now */
  const worth = (id) => { const i = at(id); if (i < 0) return 0; const s = seats[i]; return s.chips + (T.phase === 'bet' ? staked(s) : 0); };
  /* what a seat is owed if the table itself shuts down: nothing in play is lost */
  const refund = (id) => {
    const i = at(id); if (i < 0) return 0;
    const s = seats[i];
    if (g === 'p') return s.chips + s.put;
    return T.phase === 'done' || T.phase === 'wait' ? s.chips : s.chips + staked(s) + s.hands.reduce((a, h) => a + h.bet, 0);
  };
  return { g, join, leave, act, tick, view, worth, refund, has: (id) => at(id) >= 0, humans: () => humans().map((s) => s.id), idle: (id) => seats[at(id)]?.idle || 0, state: T };
}
