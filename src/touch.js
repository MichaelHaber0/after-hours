/* Phone and tablet controls: a thumb stick on the left, drag anywhere to look, a few round buttons on the right. */
import { G } from './util.js';

/* Touch controls are for iPhone only. A laptop or tablet with a touch screen keeps keyboard and mouse.
   (An iPhone asking for the desktop site calls itself a Mac, so a phone-sized touch "Mac" counts too.) */
const ua = typeof navigator === 'object' ? navigator.userAgent : '';
const iphone = /iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 500);
export const isTouch = () => document.body.classList.contains('touch');

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  use: svg('<path d="M9 11V5a1.6 1.6 0 0 1 3.2 0v5m0-1.5a1.6 1.6 0 0 1 3.2 0V11m0-.8a1.6 1.6 0 0 1 3.1 0V15c0 3.6-2.5 6-6 6-2.6 0-4-1-5.6-3.4L4.6 14a1.6 1.6 0 0 1 2.6-1.8L9 14z"/>'),
  jump: svg('<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>'),
  down: svg('<path d="M12 5v13M6.5 12.5 12 18l5.5-5.5"/>'),
  slide: svg('<path d="M4 18h16M6 6l7 6h5m-8-3-4 6"/>'),
  punch: svg('<path d="M6 10.5V8a1.5 1.5 0 0 1 3 0v-.5a1.5 1.5 0 0 1 3 0V8a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v4.5c0 4-2.6 6.5-6 6.5s-6-2.2-6-5.5zM9 8v3m3-3.5V11m3-3v3"/>'),
  bag: svg('<path d="M6 8h12l1 12H5zM9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>'),
  pause: svg('<path d="M9 6v12M15 6v12"/>'),
};

export const touchHelp = [['Left thumb', 'Move · push past the ring to sprint'], ['Drag', 'Look around'], ['Yellow button', 'Talk, open, drive, pick up, sit, stand'], ['Hand', 'Use what you are holding · hold to puff longer'], ['Arrow', 'Jump · brake · fly up'],  ['Fist', 'Punch'], ['Slide', 'Hold to slide'], ['Bag', 'Inventory'], ['Map', 'Tap the round map'], ['···', 'Dance, quests, flashlight, pass, drop, crouch'], ['II', 'Pause']];

/* toasts are written for a keyboard; say the same thing for thumbs */
const SWAPS = [
  ['E interacts. Tab opens your pockets. M opens the map.', 'Drag to look. The yellow button interacts. Tap the round map to open it.'],
  ['WASD to roll, Shift for turbo.', 'Push the stick to roll, past the ring for turbo.'],
  ['W go · Shift turbo · A/D steer · Space brake · E hop off', 'Stick to ride and steer · past the ring for turbo'],
  ['W/S drive · A/D steer · Space brake · H horn · E get out', 'Stick to drive and steer · past the ring for more speed'],
  ['Open inventory (Tab).', 'Open your bag.'],
  ['Space up, C down, Shift faster.', 'Use the up and down arrows.'],
  ['Space up, C down.', 'Use the up and down arrows.'],
  ['(E to leave)', '(tap STAND to leave)'], ['(V to stop)', '(move to stop)'],
  ['Press F', 'Tap the hand'], ['F to drink.', 'Tap the hand to drink.'], ['F to light it.', 'Tap the hand to light it.'], ['F uses what is in your hand. Tab to switch.', 'The hand button uses what you hold. Switch in your bag.'],
];
export const touchText = (msg) => (isTouch() ? SWAPS.reduce((s, [a, b]) => s.replace(a, b), String(msg)) : msg);

export function createTouch({ keys, look, act, state }) {
  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = `
    <div id="t-zone"><div id="t-stick"><i></i></div></div>
    <button class="tb big" id="t-use">${ICON.use}<small></small></button>
    <button class="tb" id="t-jump">${ICON.jump}<small></small></button>
    <button class="tb" id="t-punch">${ICON.punch}</button>
    <button class="tb" id="t-slide">${ICON.slide}<small>SLIDE</small></button>
    <button id="t-act"></button>
    <div id="t-top"><button class="tt" id="t-bag">${ICON.bag}</button><button class="tt" id="t-more">${ICON.more}</button><button class="tt" id="t-pause">${ICON.pause}</button></div>
    <div id="t-sheet"><button data-a="voice">Mute / unmute mic</button><button data-a="dance">Dance</button><button data-a="quests">Quests</button><button data-a="torch">Flashlight</button><button data-a="pass">Pass item</button><button data-a="stow">Put away</button><button data-a="drop">Drop item</button><button data-a="crouch">Crouch</button></div>`;
  document.body.appendChild(root);
  const turn = document.createElement('div'); turn.id = 't-turn'; turn.innerHTML = '<b>Turn your phone sideways</b><span>The game plays best in landscape.</span><button>Play like this anyway</button>';
  document.body.appendChild(turn); turn.querySelector('button').onclick = () => turn.classList.add('off');
  const $ = (id) => root.querySelector(id);

  const enable = () => { if (isTouch()) return; document.body.classList.add('touch'); dispatchEvent(new Event('resize')); };
  if (iphone) enable();
  addEventListener('contextmenu', (e) => { if (isTouch()) e.preventDefault(); });

  /* ---- the stick ---- */
  const zone = $('#t-zone'), base = $('#t-stick'), knob = base.firstElementChild, R = 56;
  let stickId = null, ox = 0, oy = 0;
  const moveKeys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft'];
  const dropStick = () => { if (stickId === null) return; stickId = null; G.stick = null; for (const k of moveKeys) keys[k] = false; base.classList.remove('on', 'run'); base.style.left = base.style.top = ''; knob.style.transform = ''; };
  const steer = (e) => {
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), run = d > R * 1.3;
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const x = dx / R, y = dy / R, live = Math.hypot(x, y) > .18;
    G.stick = live ? { x, y } : null;
    keys.KeyW = y < -.35; keys.KeyS = y > .5; keys.KeyA = x < -.35; keys.KeyD = x > .35; keys.ShiftLeft = run; base.classList.toggle('run', run);
  };
  zone.addEventListener('pointerdown', (e) => {
    if (stickId !== null) return; e.preventDefault(); act.wake(); stickId = e.pointerId; zone.setPointerCapture(e.pointerId);
    ox = e.clientX; oy = e.clientY; base.style.left = `${ox - R}px`; base.style.top = `${oy - R}px`; base.classList.add('on'); steer(e);
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) steer(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, (e) => { if (e.pointerId === stickId) dropStick(); });

  /* ---- drag anywhere else to look ---- */
  const canvas = document.querySelector('#game'), looking = new Map();
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || !isTouch()) return; e.preventDefault(); act.wake(); $('#t-sheet').classList.remove('on'); looking.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { const last = looking.get(e.pointerId); if (!last) return; look((e.clientX - last[0]) * 2.4, (e.clientY - last[1]) * 2); last[0] = e.clientX; last[1] = e.clientY; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, (e) => looking.delete(e.pointerId));

  /* ---- buttons: act the instant a thumb lands ---- */
  const held = new Map();
  let crouching = false;
  const press = (el, down, up) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); act.wake(); el.setPointerCapture(e.pointerId); el.classList.add('down'); held.set(el, up); down(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { if (!held.has(el)) return; el.classList.remove('down'); held.get(el)?.(); held.delete(el); });
  };
  press($('#t-use'), () => { if (mode === 'car') return act.horn(); keys.KeyF = true; act.use(); }, () => { keys.KeyF = false; act.useUp?.(); });
  press($('#t-jump'), () => (keys.Space = true), () => (keys.Space = false));
  press($('#t-punch'), () => { if (mode === 'fly') keys.KeyC = true; else act.punch(); }, () => { if (mode === 'fly') keys.KeyC = false; });
  press($('#t-slide'), () => (keys.KeyC = true), () => (keys.KeyC = crouching));
  /* menus open when the thumb lifts, so the same touch can't click something inside them */
  const tap = (el, fn) => el.addEventListener('click', (e) => { e.preventDefault(); act.wake(); fn(); });
  tap($('#t-act'), () => act.interact());
  tap($('#t-bag'), () => act.bag());
  tap($('#t-pause'), () => act.pause());
  tap($('#t-more'), () => $('#t-sheet').classList.toggle('on'));
  for (const b of $('#t-sheet').children) tap(b, () => {
    if (b.dataset.a === 'crouch') { crouching = !crouching; keys.KeyC = crouching; b.classList.toggle('sel', crouching); } else act[b.dataset.a]();
    $('#t-sheet').classList.remove('on');
  });

  let mode = 'foot', shown = '', wasOn = false;
  return {
    update() {
      if (!isTouch()) return;
      const s = state(), on = !!s.playing;
      root.classList.toggle('on', on); turn.classList.toggle('live', on);
      if (!on) { if (wasOn) { dropStick(); for (const [el, up] of held) { up?.(); el.classList.remove('down'); } held.clear(); looking.clear(); $('#t-sheet').classList.remove('on'); crouching = false; keys.KeyC = false; } wasOn = false; return; }
      wasOn = true; mode = s.mode;
      const sig = `${s.mode}|${s.prompt}|${s.item}|${s.ball}`; if (sig === shown) return; shown = sig;
      const car = mode === 'car', fly = mode === 'fly';
      $('#t-use').style.display = fly || (!car && !s.item) ? 'none' : '';
      $('#t-use small').textContent = car ? 'HORN' : s.item || '';
      $('#t-slide').style.display = mode === 'foot' ? '' : 'none';
      $('#t-jump').style.display = mode === 'chair' || mode === 'seat' ? 'none' : '';
      $('#t-jump small').textContent = car ? 'BRAKE' : fly ? 'UP' : '';
      $('#t-punch').style.display = car || mode === 'chair' || mode === 'seat' ? 'none' : '';
      $('#t-punch').innerHTML = fly ? `${ICON.down}<small>DOWN</small>` : ICON.punch;
      if (mode === 'hoop') { $('#t-jump small').textContent = 'JUMP'; $('#t-punch').style.display = s.ball ? '' : 'none'; $('#t-punch').innerHTML = '<small>CROSS</small>'; }
      if (mode === 'gulag') { $('#t-punch').style.display = 'none'; $('#t-use').style.display = 'none'; }
      $('#t-act').textContent = s.prompt || ''; $('#t-act').style.display = s.prompt ? '' : 'none';
    },
  };
}
