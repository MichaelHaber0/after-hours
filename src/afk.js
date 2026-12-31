/* Ten minutes without touching a key, the mouse or the screen and you are out of the shared world. */
export function createAfk({ limit = 600_000, onWarn, onActive, onKick, onRejoin }) {
  let last = Date.now(), told = 0, warned = false, out = false;
  const el = document.createElement('div'); el.id = 'afk';
  el.innerHTML = '<div><h2>KICKED FOR BEING AFK</h2><p>You did nothing for 10 minutes, so you were removed from the world.</p><button>Rejoin</button></div>';
  document.body.appendChild(el);
  function kick() {
    if (out) return;
    out = true; el.classList.add('on'); onKick();
  }
  function check() {
    if (out) return;
    const idle = Date.now() - last;
    if (idle >= limit) kick();
    else if (!warned && idle >= limit * .9) { warned = true; onWarn(); }
  }
  function input(e) {
    if (out || e.repeat || (e.type === 'mousemove' && !e.movementX && !e.movementY)) return;
    check(); if (out) return;          // coming back to a sleeping tab does not count in time
    last = Date.now(); warned = false;
    if (last - told > Math.min(20_000, limit / 20)) { told = last; onActive(); }
  }
  for (const n of ['keydown', 'pointerdown', 'pointermove', 'mousemove', 'wheel', 'touchstart', 'touchmove']) addEventListener(n, input, { capture: true, passive: true });
  setInterval(check, Math.min(5000, limit / 20));
  document.addEventListener('visibilitychange', check);
  el.querySelector('button').onclick = () => { out = false; warned = false; last = Date.now(); told = 0; el.classList.remove('on'); onRejoin(); };
  return { kick, get out() { return out; } };
}
