/* The full-screen map: drag to move, scroll or pinch to zoom, click to drop or remove a waypoint. */
import { G } from './util.js';
import { paintWorld } from './minimap.js';
import { LANDS } from './newterrain.js';

const W = 1100, H = 620;
let view = { x: 0, z: 0, s: 2 };

export function bigMap(ui, panel, $, pick) {
  const p0 = G.player.pos, off = p0.x < -1000;
  view = off ? { x: -20, z: 0, s: 2 } : { x: p0.x, z: p0.z, s: p0.x < -270 || p0.x > 225 || Math.abs(p0.z) > 135 ? 1.1 : 2.4 };
  ui.show('map', panel(pick ? 'Where should the portal go?' : 'Cedar Falls', `<p class="row maprow"><button id="mme">Me</button><button id="m0">Town</button><button id="m1">Whole world</button><button id="mout">−</button><button id="min">+</button><button id="mclr">Clear waypoints</button></p><canvas id="mapc" width="${W}" height="${H}"></canvas><p class="muted">${pick ? 'Click or tap any spot and a portal opens there. Drag to move, scroll or pinch to zoom.' : 'Click the map to drop a waypoint (up to 5); click a pin to remove it. The route shows on your minimap. Drag to move, scroll or pinch to zoom. ! job · blue target · X buried cash · ★ supercar. J opens the quest log.'}</p>`));
  const cv = $('#mapc'), x = cv.getContext('2d');
  const X = (v) => (v - view.x) * view.s + W / 2, Z = (v) => (v - view.z) * view.s + H / 2;
  const world = (a, b) => [view.x + (a - W / 2) / view.s, view.z + (b - H / 2) / view.s];
  let spots = [];

  function draw() {
    spots = [];
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#14324a'; x.fillRect(0, 0, W, H);
    x.setTransform(view.s, 0, 0, view.s, W / 2 - view.x * view.s, H / 2 - view.z * view.s);
    paintWorld(x);
    for (const p of G.places) if (p.secret && G.s.found.includes(p.name)) { x.strokeStyle = '#b08cff'; x.lineWidth = 2 / view.s; x.setLineDash([5 / view.s, 5 / view.s]); x.strokeRect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0); x.setLineDash([]); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle';
    const used = [];
    const label = (t, a, b, size, col, force) => {
      x.font = `700 ${size}px system-ui`; const w = x.measureText(t).width / 2 + 3;
      if (!force && used.some(([c, d, e]) => Math.abs(c - a) < e + w && Math.abs(d - b) < size + 1)) return;
      used.push([a, b, w]); x.lineWidth = 3; x.strokeStyle = '#000c'; x.strokeText(t, a, b); x.fillStyle = col; x.fillText(t, a, b);
    };
    const mark = (wx, wz, r, col, ch, name) => {
      const a = X(wx), b = Z(wz); spots.push({ a, b, wx, wz });
      x.fillStyle = col; x.strokeStyle = '#000a'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.stroke();
      if (ch) { x.fillStyle = '#111'; x.font = 'bold 11px system-ui'; x.fillText(ch, a, b + .5); }
      if (name) label(name, a, b - r - 8, 11, col);
    };
    if (view.s < 1) for (const [t, a, b, c] of [['MELTING DESERT', -200, -300], ['GLOW WOODS', -450, 0], ['UPSIDE FIELDS', -200, 310], ['CEDAR FALLS', -20, 0], ['THE HIGHWAY', -290, -520, '#ffd23f'], ...Object.values(LANDS).map((l) => [l.name.toUpperCase(), l.x, l.z]), ['THE FAR WEST', -738, 0, '#ffb060'], ['REST STOP', 60, 486]]) label(t, X(a), Z(b), 15, c || '#fff', true);
    for (const p of G.places) {
      if (p.secret && !G.s.found.includes(p.name)) continue;
      const wx = (p.x0 + p.x1) / 2, wz = (p.z0 + p.z1) / 2, a = X(wx), b = Z(wz);
      if (a < 0 || a > W || b < 0 || b > H || p.name === 'Downtown' || (view.s < 1 && p.x0 > 316) || (view.s < 1 && (p.x1 - p.x0) * view.s < 14)) continue;
      spots.push({ a, b, wx, wz }); label(p.name, a, b, view.s < 1.5 ? 11 : 13, '#f2f3f8');
    }
    for (const [name, pos] of G.people?.() || []) if (pos.x > -1000) mark(pos.x, pos.z, 4, '#ff9ad5', '', view.s > 1 ? name : '');
    for (const c of G.cars) if (c.it && c.on) label('★', X(c.g.position.x), Z(c.g.position.z), 22, '#ffd23f', true);
    for (const q of G.questMarks()) mark(q.x, q.z, q.ch === '•' ? 4 : 8, q.color, q.ch === '•' ? '' : q.ch);
    if (G.job) { const h = G.houses[G.job.num]; mark(h.x, h.z, 8, '#ffcf4a', 'D', `Deliver → ${G.job.num}`); }
    for (const p of G.peers()) mark(p.g.position.x, p.g.position.z, 7, '#b6ff2e', '', p.name);
    (G.way?.list || []).forEach(([wx, wz], i) => {
      const a = X(wx), b = Z(wz);
      x.fillStyle = '#22e6ff'; x.strokeStyle = '#04222a'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a - 16, b - 14, a - 11, b - 30, a, b - 30); x.bezierCurveTo(a + 11, b - 30, a + 16, b - 14, a, b); x.fill(); x.stroke();
      x.fillStyle = '#04222a'; x.font = 'bold 12px system-ui'; x.fillText(i + 1, a, b - 19);
    });
    if (!off) { x.save(); x.translate(X(p0.x), Z(p0.z)); x.rotate(-G.player.yaw); x.fillStyle = '#ff5c7a'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(0, 4); x.lineTo(-8, 9); x.closePath(); x.fill(); x.stroke(); x.restore(); }
    else label('You are somewhere that is not on any map.', W / 2, 24, 18, '#ff9ad5', true);
  }

  const zoom = (f, a = W / 2, b = H / 2) => { const [wx, wz] = world(a, b); view.s = Math.max(.36, Math.min(7, view.s * f)); view.x = wx - (a - W / 2) / view.s; view.z = wz - (b - H / 2) / view.s; draw(); };
  const tap = (a, b) => {
    if (pick) return pick(...world(a, b));
    const way = G.way; if (!way) return;
    const i = way.list.findIndex(([wx, wz]) => Math.hypot(X(wx) - a, Z(wz) - 17 - b) < 18);
    if (i >= 0) way.removeAt(i);
    else { const s = spots.map((s) => [Math.hypot(s.a - a, s.b - b), s]).sort((p, q) => p[0] - q[0])[0]; const [wx, wz] = s && s[0] < 14 ? [s[1].wx, s[1].wz] : world(a, b); way.add(wx, wz); }
    draw();
  };
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const down = new Map(); let moved = 0;
  cv.onpointerdown = (e) => { cv.setPointerCapture?.(e.pointerId); if (!down.size) moved = 0; down.set(e.pointerId, pt(e)); };
  cv.onpointermove = (e) => {
    const was = down.get(e.pointerId); if (!was) return;
    const now = pt(e), others = [...down].filter(([id]) => id !== e.pointerId).map(([, v]) => v);
    moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
    down.set(e.pointerId, now);
    if (others.length) { const o = others[0], d0 = Math.hypot(was[0] - o[0], was[1] - o[1]), d1 = Math.hypot(now[0] - o[0], now[1] - o[1]); moved += 20; if (d0 > 5) zoom(d1 / d0, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2); return; }
    view.x -= (now[0] - was[0]) / view.s; view.z -= (now[1] - was[1]) / view.s; draw();
  };
  cv.onpointerup = (e) => { if (down.delete(e.pointerId) && !down.size && moved < 8) tap(...pt(e)); };
  cv.onpointercancel = (e) => down.delete(e.pointerId);
  cv.onwheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...pt(e)); };
  const jump = (v) => { view = v; draw(); };
  $('#mme').onclick = () => !off && jump({ x: p0.x, z: p0.z, s: 3 });
  $('#m0').onclick = () => jump({ x: -10, z: 0, s: 2.2 });
  $('#m1').onclick = () => jump({ x: 430, z: 0, s: .41 });
  $('#min').onclick = () => zoom(1.4); $('#mout').onclick = () => zoom(1 / 1.4);
  $('#mclr').onclick = () => { G.way?.clear(); draw(); };
  if (pick) $('#mclr').style.display = 'none';
  draw();
}
