/* Your own chest. Kept in this browser apart from the save, so arrests and blackouts never touch it. */
import { G } from './util.js';
import { ITEM } from './catalog.js';

const KEY = 'afterhours.chest.v1';

export function createChest({ ui, audio, save }) {
  let box = {};
  try { box = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(box)); } catch {} };

  /* moves some or all of a stack. Taking only some moves full ones and leaves the part-used one behind. */
  function move(from, to, id, n) {
    const a = from[id], it = ITEM[id]; if (!a || !it || it.keep) return 0;
    const b = to[id], count = Math.max(0, Math.min(a.qty, Math.floor(n ?? a.qty)));
    if (!count) return 0;
    if (it.charges) {
      const uses = (s) => (s ? (s.qty - 1) * it.charges + (s.left ?? it.charges) : 0);
      const total = uses(b) + (count === a.qty ? uses(a) : count * it.charges), qty = Math.ceil(total / it.charges);
      to[id] = { qty, left: total - (qty - 1) * it.charges };
    } else to[id] = { qty: (b?.qty || 0) + count };
    if (count === a.qty) delete from[id]; else a.qty -= count;
    return count;
  }
  function put(id, n) { move(G.s.inv, box, id, n); if (G.s.held === id && !G.s.inv[id]) G.s.held = null; keep(); save(); }
  function get(id, n) { move(box, G.s.inv, id, n); keep(); save(); }
  let ask = null;   // { side: 'put' | 'get', id } while the how-many box is up

  function open(fresh) {
    if (fresh !== false) ask = null;
    const list = (side, from) => Object.keys(side).filter((k) => ITEM[k] && !ITEM[k].keep).map((k) =>
      `<button class="slot" data-${from}="${k}">${ITEM[k].name}<em>x${side[k].qty}${ITEM[k].charges ? ` · ${side[k].left ?? ITEM[k].charges} left` : ''}</em></button>`).join('');
    ui.show('chest', `<div class="panel"><header><h2>Your Chest</h2><button data-close>Close</button></header><div class="body">
      <p class="muted">Only you can see or open this. Tap something, then pick how many.</p>${how()}
      <div class="chest"><div><h3>Pockets</h3>${list(G.s.inv, 'put') || '<p class="muted">Empty.</p>'}</div><div><h3>Chest</h3>${list(box, 'get') || '<p class="muted">Empty.</p>'}</div></div></div></div>`);
    const root = document.querySelector('#modal');
    const tap = (side, id) => {
      const s = (side === 'put' ? G.s.inv : box)[id]; audio.play('click');
      if (s.qty > 1) { ask = { side, id }; return open(false); }
      (side === 'put' ? put : get)(id); open();
    };
    root.querySelectorAll('[data-put]').forEach((b) => (b.onclick = () => tap('put', b.dataset.put)));
    root.querySelectorAll('[data-get]').forEach((b) => (b.onclick = () => tap('get', b.dataset.get)));
    const input = root.querySelector('.howmany input');
    if (input) {
      const max = +input.max, val = () => Math.max(1, Math.min(max, Math.floor(+input.value) || 1));
      const go = (n) => { (ask.side === 'put' ? put : get)(ask.id, n); audio.play('click'); open(); };
      root.querySelector('[data-less]').onclick = () => (input.value = Math.max(1, val() - 1));
      root.querySelector('[data-more]').onclick = () => (input.value = Math.min(max, val() + 1));
      root.querySelector('[data-move]').onclick = () => go(val());
      root.querySelector('[data-all]').onclick = () => go(max);
      root.querySelector('[data-no]').onclick = () => open();
      input.onkeydown = (e) => { if (e.key === 'Enter') go(val()); };
    }
    root.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ui.close()));
  }

  function how() {
    if (!ask) return '';
    const s = (ask.side === 'put' ? G.s.inv : box)[ask.id];
    if (!s) return '';
    return `<div class="howmany"><b>${ask.side === 'put' ? 'Put in' : 'Take out'} how many ${ITEM[ask.id].name}? (you have ${s.qty} there)</b><button data-less>−</button><input type="number" inputmode="numeric" min="1" max="${s.qty}" value="1"><button data-more>+</button><button data-move>${ask.side === 'put' ? 'Put in' : 'Take out'}</button><button data-all>All ${s.qty}</button><button data-no>Cancel</button></div>`;
  }

  return { open, put, get, get box() { return box; } };
}
