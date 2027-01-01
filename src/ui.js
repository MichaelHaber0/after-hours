import { savedName } from './net.js';
import { bigMap } from './bigmap.js';
import { isTouch, touchText, touchHelp } from './touch.js';
import { G, clamp } from './util.js';
import { ITEMS, ITEM } from './catalog.js';
import { give, take } from './sim.js';
import { hint, PERSONA } from './npc.js';

const $ = (s) => document.querySelector(s);
const SHOPS = { quik: 'QuikStop', smoke: 'Haze House', liquor: 'Bottle & Barrel', pharm: 'Cedar Pharmacy', disp: 'Verdant Dispensary', diner: "Rosie's Diner", pawn: 'Second Chance Pawn', guns: 'Iron Sights Gun Store', cinema: 'Starlite Concessions', gas: 'uaua', club: 'Velvet Room Bar', vend: 'Vending Machine', corner: 'Corner Deli', army: 'Army Quartermaster', black: 'Black Market', trench: "Trenchcoat Tony's Coat", whisper: "Whisper's Cooler", dot: "Dizzy Dot's Trunk", fizz: "Dr. Fizz's Trip Cart" };
/* what each street dealer carries (all of it invented) */
const DEALERS = { trench: ['pistol', 'unknown', 'caps', 'driftglass', 'prismtabs', 'slowsyrup', 'bigbean'], whisper: ['salvia', 'prismtabs', 'heartbeats', 'nitro', 'phantom', 'neonwire'], dot: ['unknown', 'salvia', 'nitro', 'static', 'heartbeats', 'caps', 'toondrops', 'pixelpop'] };
const stockOf = (id) => ITEMS.filter((i) => (id === 'vend' ? ['water', 'volt', 'chips', 'choc'].includes(i.id) : DEALERS[id] ? DEALERS[id].includes(i.id) : i.shops.includes(id)));
export const price = (it, shop) => (shop === 'club' && G.happy > 0 ? Math.ceil(it.price / 2) : shop === 'vend' ? it.price + 1 : it.price);
const sellPrice = (it, shop) => it.cat === 'Fish' || it.cat === 'Scrap' ? it.price : Math.max(1, Math.floor(it.price * (it.id === 'tape' ? (shop === 'pawn' ? 1 : .5) : shop === 'pawn' ? .65 : shop === 'black' || DEALERS[shop] ? .8 : .45)));

export function createUI(studio) {
  const modal = $('#modal');
  let open = null, spinId = null, angle = 0, dragging = false;
  const ui = {
    get open() { return open; },
    toast(msg) { msg = touchText(msg); const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; $('#toasts').append(d); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => (d.style.opacity = 0), 4200); setTimeout(() => d.remove(), 5000); },
    show(name, html, cls = '') { open = name; spinId = null; document.body.classList.add('modal'); modal.className = 'on ' + cls; modal.innerHTML = html; G.api.unlock(); modal.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ui.close())); },
    close() { if (!open) return; open = null; spinId = null; document.body.classList.remove('modal'); modal.className = ''; modal.innerHTML = ''; queueMicrotask(() => { if (!open) G.api.resume(); }); },
    frame(dt) { if (spinId) { if (!dragging) angle += dt * .7; studio.spin(ITEM[spinId], angle); const c = $('#spin'); if (c) c.getContext('2d').clearRect(0, 0, 420, 420), c.getContext('2d').drawImage(studio.canvas, 0, 0, 420, 420); } },
  };
  const panel = (title, body, small) => `<div class="panel ${small ? 'small' : ''}"><header><h2>${title}</h2><button data-close>Close<span class="kb"> · Esc</span></button></header><div class="body">${body}</div></div>`;
  const stats = (it) => `<div class="muted">${it.brand} · ${it.cat}${it.charges ? ` · ${it.charges} uses` : ''}${it.dur ? ` · lasts ~${Math.round(it.dur)}s` : ''}${it.tox ? ` · strain on body ${'●'.repeat(clamp(Math.ceil(it.tox / 10), 1, 5))}` : ''}${it.depAmt > 0 ? ` · habit ${'●'.repeat(clamp(Math.ceil(it.depAmt / 6), 1, 5))}` : ''}</div>`;

  ui.inspect = (it, shop) => {
    const p = shop ? price(it, shop) : it.price;
    ui.show('inspect', panel(it.name, `<div class="split" style="grid-template-columns:auto 1fr"><canvas id="spin" width="420" height="420"></canvas><div class="detail">${stats(it)}<p>${it.desc}</p><p style="font-size:22px">$${p}</p><div class="row">${shop ? `<button class="go" id="buy">Buy</button>` : ''}<button data-close>Put back</button></div><p class="muted">Drag to rotate. Invented brand, invented effects.</p></div></div>`));
    spinId = it.id; studio.reset();
    const c = $('#spin'); c.onpointerdown = (e) => { dragging = e.clientX; c.setPointerCapture(e.pointerId); }; c.onpointermove = (e) => { if (dragging) { angle += (e.clientX - dragging) * .012; dragging = e.clientX; } }; c.onpointerup = () => (dragging = false);
    if (shop) $('#buy').onclick = () => G.api.buy(it, p);
  };
  ui.shop = (id, tab = id === 'pawn' ? 'sell' : 'buy', sel) => {
    const list = tab === 'buy' ? stockOf(id) : Object.keys(G.s.inv).map((k) => ITEM[k]).filter((i) => !i.keep);
    const it = list.find((i) => i.id === sel) || list[0];
    const p = it && (tab === 'buy' ? price(it, id) : sellPrice(it, id));
    const tabs = id === 'pawn' ? ['sell', 'buy'] : id === 'vend' ? ['buy'] : ['buy', 'sell'];
    ui.show('shop', panel(`${SHOPS[id]} <span class="muted">· cash $${G.s.cash}${id === 'club' && G.happy > 0 ? ' · HAPPY HOUR' : ''}</span>`,
      `<div style="display:flex;gap:6px;margin-bottom:12px">${tabs.map((t) => `<button data-tab="${t}" class="${t === tab ? 'go' : ''}">${t === 'buy' ? 'Buy' : 'Sell'}</button>`).join('')}</div>
      <div class="split"><div class="grid">${list.map((i) => `<div class="card ${i === it ? 'sel' : ''}" data-id="${i.id}"><img src="${studio.icon(i)}">${i.name}<em>$${tab === 'buy' ? price(i, id) : sellPrice(i, id)}${tab === 'sell' ? ` · x${G.s.inv[i.id].qty}` : ''}</em></div>`).join('') || '<p class="muted">Nothing to sell.</p>'}</div>
      <div class="detail">${it ? `<img src="${studio.icon(it)}"><h3>${it.name}</h3>${stats(it)}<p>${it.desc}</p><div class="row"><button class="go" id="act">${tab === 'buy' ? 'Buy' : 'Sell'} · $${p}</button><button id="look">Inspect</button></div>` : ''}</div></div>`));
    document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => ui.shop(id, b.dataset.tab)));
    document.querySelectorAll('.card').forEach((c) => (c.onclick = () => ui.shop(id, tab, c.dataset.id)));
    if (!it) return;
    $('#look').onclick = () => ui.inspect(it, tab === 'buy' ? id : null);
    $('#act').onclick = () => { if (tab === 'buy') G.api.buy(it, p, id); else { take(it.id); G.s.cash += p; G.audio.play('cash'); ui.toast(`Sold ${it.name} for $${p}`); G.api.sold(id); } ui.shop(id, tab, it.id); };
  };
  ui.inventory = (sel) => {
    const ids = Object.keys(G.s.inv), id = G.s.inv[sel] ? sel : ids[0], it = id && ITEM[id], S = G.s.stats;
    const habits = Object.entries(G.s.dep).filter(([, v]) => v > 1).map(([k, v]) => `${k} ${Math.round(v)}%`).join(' · ');
    ui.show('inv', panel(`Inventory <span class="muted">· $${G.s.cash} · cans ${G.s.cans} · names ${(G.s.names || []).length}/15</span>`,
      `<div class="split"><div><div class="grid">${ids.map((k) => `<div class="card ${k === id ? 'sel' : ''}" data-id="${k}"><img src="${studio.icon(ITEM[k])}">${ITEM[k].name}<em>x${G.s.inv[k].qty}${ITEM[k].charges ? ` · ${G.s.inv[k].left ?? ITEM[k].charges} left` : ''}${G.s.held === k ? ' · in hand' : ''}</em></div>`).join('') || '<p class="muted">Your pockets are empty.</p>'}</div>
      <p class="muted" style="margin-top:14px">Habits: ${habits || 'none'}<br>Body strain ${Math.round(S.tox)}% · lungs ${Math.round(S.lungs)} · liver ${Math.round(S.liver)}</p></div>
      <div class="detail">${it ? `<img src="${studio.icon(it)}"><h3>${it.name}</h3>${stats(it)}<p>${it.desc}</p><div class="row">${it.use ? '<button class="go" id="use">Use now</button><button id="hold">Hold</button>' : ''}<button id="look">Inspect</button>${it.keep ? '' : '<button id="drop">Drop</button>'}</div>` : ''}</div></div>`));
    document.querySelectorAll('.card').forEach((c) => (c.onclick = () => ui.inventory(c.dataset.id)));
    if (!it) return;
    if (it.use) { $('#use').onclick = () => { G.s.held = id; ui.close(); G.api.useHeld(); }; $('#hold').onclick = () => { G.s.held = id; ui.close(); }; }
    $('#look').onclick = () => ui.inspect(it);
    if ($('#drop')) $('#drop').onclick = () => { take(id); G.api.drop(id); ui.inventory(); };
  };
  ui.choice = (title, line, options) => {
    ui.show('talk', `<div class="panel small"><header><h2>${title}</h2></header><div class="body"><p class="lines">${line}</p><div class="detail"><div class="row">${options.map((o, i) => `<button data-i="${i}">${o[0]}</button>`).join('')}</div></div></div></div>`, 'bare');
    modal.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const f = options[b.dataset.i][1]; ui.close(); f?.(); }));
  };
  ui.talk = (n, line) => {
    const lines = n.lines || PERSONA[n.persona];
    line ||= (!n.lines && G.api.reaction(n)) || lines[Math.floor(Math.random() * lines.length)];
    n.talking = true;
    const done = () => (n.talking = false);
    const opts = [['Chat', () => ui.talk(n, lines[Math.floor(Math.random() * lines.length)])], ['Heard anything?', () => ui.talk(n, hint())]];
    if (n.shop) opts.unshift(['Buy / Sell', () => { done(); ui.shop(n.shop); }]);
    if (n.wants) opts.unshift(['Give a smoke', () => { done(); const id = Object.keys(G.s.inv).find((k) => ['pack', 'cigar'].includes(ITEM[k].model)); if (!id) return ui.toast("You don't have a smoke."); const s = G.s.inv[id]; s.left = (s.left ?? ITEM[id].charges ?? 1) - 1; if (s.left <= 0) take(id); n.wants = false; G.s.cash += 6; give('choc'); ui.toast(`${n.name} thanks you: $6 and a chocolate bar.`); }]);
    opts.push(['Bye', done]);
    ui.choice(`${n.name} <span class="muted">· ${n.tag ? n.tag : n.lines ? (n.shop ? 'shady dealer' : 'unexplained') : n.fixed ? n.role : n.persona}</span>`, line, opts);
  };
  ui.map = (pick) => bigMap(ui, panel, $, pick);
  const keys = [['WASD', 'Move'], ['Mouse', 'Look (click to capture, or drag)'], ['Arrow keys', 'Look around too'], ['Y', 'Join a game from the pop-up'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['C', 'Hold to slide · crouch'], ['E', 'Interact · enter/exit car · stand up'], ['Left click', 'Punch · shoot when a gun is out'], ['Q', 'Pass what you are holding to whoever you face'], ['F', 'Use the item in your hand · hold to puff longer (10s on a vape = blinker)'], ['Tab / I', 'Inventory'], ['M', 'Map'], ['V', 'Dance'], ['J', 'Quest log'], ['N', 'Join an open Gulag fight'], ['L', 'Flashlight'], ['G', 'Drop held item'], ['X', 'Empty your hand (back to inventory)'], ['T', 'Mute / unmute your mic (nearby players hear you)'], ['H', 'Horn'], ['Esc', 'Pause']];
  ui.controls = (back) => { ui.show('controls', panel('Controls', `<div class="keys">${(isTouch() ? touchHelp : keys).map(([k, v]) => `<kbd>${k}</kbd><span>${v}</span>`).join('')}</div><p style="margin-top:14px"><button id="back">Back</button></p>`, true)); $('#back').onclick = back; };
  /* Safari on iPhone can't go full screen by itself; a Home Screen icon opens the game with no address bar */
  const iosHint = () => (/iPhone|iPod|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches
    ? '<div class="a2hs"><b>Play full screen</b>Tap Share (the square with the arrow), then <em>Add to Home Screen</em>. Open After Hours from the new icon.</div>' : '');
  ui.menu = (hasSave) => {
    ui.show('menu', `<div id="title"><h1>AFTER <br>HOURS</h1><p>Cedar Falls · a life sim</p><input id="pname" maxlength="24" placeholder="Your name" autocomplete="off" spellcheck="false" style="display:block;width:230px;margin:0 0 12px;padding:9px 12px;border-radius:6px;border:1px solid #ffffff33;background:#0008;color:#fff;font:inherit;user-select:text">${hasSave ? '<button class="go" id="cont">Continue</button>' : ''}<button class="${hasSave ? '' : 'go'}" id="new">New game</button><button id="ctl">Controls</button>${iosHint()}<p style="margin-top:22px;letter-spacing:.04em;text-transform:none">One shared world for everyone. Your cash and pockets stay in this browser. 18+. Every effect is game fiction. Real drugs carry real risks.</p></div>`, 'menu');
    if (hasSave) $('#cont').onclick = () => G.api.start(true);
    $('#new').onclick = () => G.api.start(false);
    { const i = $('#pname'); i.value = savedName(); i.oninput = () => G.api.setName(i.value); i.onkeydown = i.onkeyup = (e) => e.stopPropagation(); }
    $('#ctl').onclick = () => ui.controls(() => ui.menu(hasSave));
  };
  ui.pause = () => {
    ui.show('pause', panel('Paused', `<div class="detail"><div class="row"><button class="go" data-close>Resume</button><button id="ctl">Controls</button><button id="save">Save game</button></div></div>`, true));
    $('#ctl').onclick = () => ui.controls(ui.pause); $('#save').onclick = () => { G.api.save(); ui.toast('Saved.'); };
  };
  const bars = [['health', '#ff5c6c'], ['stamina', '#7dffb3'], ['hunger', '#ffb454']];
  $('#bars').innerHTML = bars.map(([n, c]) => `<div class="bar"><span>${n}</span><i><u id="b-${n}" style="background:${c}"></u></i></div>`).join('');
  let last = '';
  ui.hud = (place) => {
    const s = G.s, m = Math.floor(s.time) % 1440;
    bars.forEach(([n]) => ($('#b-' + n).style.width = clamp(n === 'stamina' ? s.stats[n] / 2.6 : n === 'health' ? s.stats[n] / 2 : s.stats[n], 0, 100) + '%'));
    const chips = s.active.filter((a) => a.env > .03 || a.t < a.onset).map((a) => `${a.crash ? 'Comedown: ' : ''}${ITEM[a.id].name} · ${Math.ceil(a.dur - a.t)}s${a.t < a.onset && !a.crash ? ' · kicking in' : ''}`);
    if (G.withdrawal) chips.push(`Craving: ${G.withdrawal} withdrawal`);
    if (s.stats.tox > 60) chips.push(`⚠ Body strain ${Math.round(s.stats.tox)}%`);
    if (G.illName) chips.push(`🤢 ${G.illName}`);
    chips.unshift(G.netChip());
    chips.push(...G.questChips());
    if (G.job) chips.push(`Delivery → ${G.job.num} Maple St · $${G.job.pay}`);
    const h = s.held && s.inv[s.held] ? `${ITEM[s.held].name} · ${ITEM[s.held].charges ? (s.inv[s.held].left ?? ITEM[s.held].charges) + ' uses' : 'x' + s.inv[s.held].qty}<br><span class="muted"><kbd>F</kbd>use <kbd>X</kbd>put away</span>` : '';
    const str = [place, m, s.cash, chips.join(), h].join('|');
    if (str === last) return; last = str;
    $('#loc').innerHTML = `<b>${place}</b><span>Day ${s.day} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}${G.rain ? ' · rain' : ''}</span>`;
    $('#cash').innerHTML = `$${s.cash}<small>cash</small>`;
    $('#chips').innerHTML = chips.map((c) => `<div class="chip">${c}</div>`).join('');
    $('#held').innerHTML = h;
  };
  return ui;
}
