/* "Someone wants a game" cards in the top right, and the open-to-anyone tables behind them.
   A host opens a game; everyone else gets a card; Join asks the host, and the host starts the game's own handshake. */
const OPEN_FOR = 90, AGAIN = 6, CARD_FOR = 16;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function createInvites({ G, net, ui, audio, toast, games, casino, teleport }) {
  const box = document.createElement('div'); box.id = 'invites'; document.body.appendChild(box);
  const cards = new Map(), hidden = new Set();
  let mine = null, seat = null, seatT = 0;
  const touch = () => document.body.classList.contains('touch');
  const send = (to, d) => net.sendTo(to, { inv: 1, ...d });
  const all = (d) => net.peers().forEach((p) => send(p.id, d));
  const nameOf = (id) => net.peers().find((p) => p.id === id)?.name || 'Someone';

  function remove(key) { const c = cards.get(key); if (c) { c.el.remove(); cards.delete(key); } }
  /* one card per key; showing it again only keeps it alive */
  function show(key, { title, sub = '', button = 'Join', act, dismiss, ttl = CARD_FOR, own = false }) {
    if (hidden.has(key)) return;
    let c = cards.get(key);
    if (c) { c.t = ttl; c.sub.textContent = sub; return; }
    const el = document.createElement('div'); el.className = 'inv-card';
    el.innerHTML = `<div><b>${esc(title)}</b><small></small></div><button class="go">${esc(button)}${own || touch() ? '' : ' <kbd>Y</kbd>'}</button>${own ? '' : '<button class="x" aria-label="Dismiss">×</button>'}`;
    c = { el, act, t: ttl, own, sub: el.querySelector('small') };
    c.sub.textContent = sub;
    el.querySelector('.go').onclick = (e) => { e.currentTarget.blur(); c.act(); };
    const x = el.querySelector('.x'); if (x) x.onclick = () => { hidden.add(key); remove(key); dismiss?.(); };
    box.appendChild(el); cards.set(key, c);
    if (!own) audio.play('pickup');
  }

  /* ----- hosting ----- */
  const label = (g, s, n) => `${games[g].label}${n ? ` · ${n} frames` : ''}${s ? ` · $${s} each` : ' · for fun'}`;
  function announce() { all({ k: 'open', g: mine.g, s: mine.s, n: mine.n }); }
  function shut() {
    if (!mine) return;
    all({ k: 'shut', g: mine.g }); mine = null; remove('mine');
  }
  function open(g, { s = 0, n = 0 } = {}) {
    if (!net.peers().length) return toast('Nobody else is online right now.');
    const why = games[g].busy(); if (why) return toast(why);
    shut();
    mine = { g, s, n, t: OPEN_FOR, again: AGAIN };
    hidden.delete('mine');
    show('mine', { title: 'Waiting for someone to join', sub: label(g, s, n), button: 'Cancel', act: shut, own: true, ttl: OPEN_FOR });
    announce();
  }

  /* ----- joining ----- */
  function join(from, d) {
    const game = games[d.g], why = game.busy();
    if (why) return toast(why);
    if (d.s > G.s.cash) return toast(`You need $${d.s} for that one.`);
    shut();
    remove(`${d.g}:${from}`);
    game.expect(from, { s: d.s, n: d.n });
    send(from, { k: 'join', g: d.g });
  }
  function sitDown(t) {
    const why = games.casino.busy(); if (why) return toast(why);
    teleport(...casino.spot(t));
    casino.menu(t);
  }

  function onNet(from, d) {
    if (d.k === 'open') {
      const s = Number.isInteger(d.s) && d.s >= 0 ? d.s : 0, n = d.n === 3 || d.n === 10 ? d.n : 0;
      if (d.g === 'casino') {
        const t = casino.spot(d.t) ? d.t : null; if (!t) return;
        return show(`casino:${from}`, { title: `${nameOf(from)} sat down at ${casino.label(t)}`, sub: 'Pull up a chair', act: () => sitDown(t) });
      }
      if (!Object.hasOwn(games, d.g)) return;
      const info = { g: d.g, s, n };
      show(`${d.g}:${from}`, { title: `${nameOf(from)} wants a game`, sub: label(d.g, s, n), act: () => join(from, info) });
    } else if (d.k === 'shut') { const key = `${d.g}:${from}`; remove(key); hidden.delete(key); }
    else if (d.k === 'join') {
      const o = mine;
      if (!o || o.g !== d.g || games[o.g].busy() || o.s > G.s.cash) return send(from, { k: 'gone' });
      shut();
      games[o.g].start(from, nameOf(from), { s: o.s, n: o.n });
    } else if (d.k === 'gone') toast('Too late, that game is gone.');
  }

  function update(dt) {
    if (mine) {
      if ((mine.t -= dt) <= 0) { shut(); toast('Nobody joined.'); }
      else if (games[mine.g].playing()) shut();
      else if ((mine.again -= dt) <= 0) { mine.again = AGAIN; announce(); }
    }
    /* sitting at a casino table is an open invitation */
    const t = casino.state?.g || null;
    if (t !== seat) { if (seat) all({ k: 'shut', g: 'casino' }); seat = t; seatT = 0; }
    if (seat && (seatT -= dt) <= 0) { seatT = AGAIN; all({ k: 'open', g: 'casino', t: seat }); }
    for (const [key, c] of cards) if ((c.t -= dt) <= 0) remove(key);
  }
  /* Y takes the newest card: the mouse is locked while you walk around */
  function hotkey() {
    const c = [...cards.values()].filter((v) => !v.own).at(-1);
    if (c) c.act();
  }
  function left(id) { for (const key of [...cards.keys()]) if (key.endsWith(`:${id}`)) remove(key); }

  return { show, remove, open, shut, onNet, update, hotkey, left, get hosting() { return mine; }, get cards() { return [...cards.keys()]; } };
}
