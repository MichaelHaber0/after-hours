/* The round map in the corner: heading-up, with jobs, players and a tracker line underneath. */
import { G } from './util.js';
import { LAKE } from './world.js';
import { along, LENGTH, HALF, REST, RAMP, EXITS } from './highway.js';
import { NEW, LANDS, landAt } from './newterrain.js';

const SIZE = 176, R = SIZE / 2, PX = 1.25; /* screen pixels per metre */
const WORLD = { x0: -900, x1: 1760, z0: -720, z1: 720 }, BASE = 1.2; /* pre-drawn map detail */
const OPEN = [...Object.values(LANDS).map((l) => l.name), 'New Lands Gateway', 'Melting Desert', 'Glow Woods', 'Upside Fields', 'Sky Island', 'Downtown', 'Maple Street', 'Whisperpine Forest', 'The Far West', 'Fountain Park', 'Driftwood Beach', 'The Pier', 'Mirror Lake', 'Back Alley', 'The Hollow', 'Pine Campsite'];

function drawBase() {
  const c = document.createElement('canvas'); c.width = (WORLD.x1 - WORLD.x0) * BASE; c.height = (WORLD.z1 - WORLD.z0) * BASE;
  const x = c.getContext('2d'); x.scale(BASE, BASE); x.translate(-WORLD.x0, -WORLD.z0);
  paintWorld(x);
  return c;
}

/* the ground, roads and buildings, drawn in world coordinates (the big map uses this too, so it stays sharp) */
export function paintWorld(x) {
  const rect = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const centred = (col, cx, cz, w, d) => rect(col, cx - w / 2, cz - d / 2, w, d);
  rect('#2d6c96', WORLD.x0, WORLD.z0, WORLD.x1 - WORLD.x0, WORLD.z1 - WORLD.z0);
  rect('#33503a', -285, -188, 455, 376);
  rect('#b97f7a', -620, -440, 835, 252); /* melting desert */
  rect('#2b2458', -620, -188, 335, 376); /* glow woods */
  rect('#8d8a3e', -620, 188, 835, 252); /* upside fields */
  rect('#6b4a2e', -855, -440, 235, 880); /* the far west */
  rect('#233c2b', -285, -180, 167, 360); /* forest */
  rect('#3f6a44', 9, 10, 26, 24); /* park */
  rect('#c9b079', 122, -110, 45, 220); /* beach */
  rect('#2d6c96', 167, -188, 149, 376); /* sea */
  /* the New Lands, square by square so the wavy borders show */
  for (let a = 316; a < NEW.x1; a += 14) for (let b = NEW.z0; b < NEW.z1; b += 14) { const l = landAt(Math.min(NEW.x1, a + 7), Math.min(NEW.z1, b + 7)); rect(l.color, a, b, Math.min(14.6, NEW.x1 - a), Math.min(14.6, NEW.z1 - b)); }
  x.fillStyle = '#2d6c96'; x.beginPath(); x.arc(LAKE.x, LAKE.z, LAKE.r + 1, 0, 7); x.fill();
  rect('#8a6a48', 150, -3, 46, 6); /* pier */
  x.strokeStyle = '#7d6446'; x.lineWidth = 2.4; x.lineCap = 'round';
  for (const [a, b] of G.trails) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + .1, b); x.stroke(); }
  for (const [cx, cz, w, d] of [[5, 0, 236, 10], [-60, 5, 8, 190], [60, 5, 8, 190], [0, 60, 120, 7], [14, -44, 72, 12], [84, -17, 30, 15]]) centred('#777c86', cx, cz, w, d);
  for (const h of Object.values(G.houses)) centred('#b9a58c', h.x, h.z + (h.z > 60 ? 6.5 : -6.5), 9, 8);
  for (const p of G.places) if (!OPEN.includes(p.name) && !p.secret) { rect('#d3c6ae', p.x0 + .5, p.z0 + .5, p.x1 - p.x0 - 1, p.z1 - p.z0 - 1); }
  highwayPath(x, (a, b) => [a, b], 1);
}

/* the loop, its on-road and the rest stop; `to` turns world into canvas coordinates */
export function highwayPath(x, to, scale) {
  const pts = []; for (let s = 0; s <= LENGTH; s += 20) { const q = along(s, 0); pts.push(to(q.x, q.z)); }
  const line = (w, col, list) => { x.strokeStyle = col; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); list.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  line(HALF * 2 * scale, '#2a2e36', [...pts, pts[0]]); line(1.4 * scale + .6, '#f2c94c', [...pts, pts[0]]);
  line((RAMP.x1 - RAMP.x0) * scale, '#2a2e36', [to(60, RAMP.z0), to(60, RAMP.z1)]);
  for (const e of EXITS) { const ns = e.side === 'n' || e.side === 's', m = ns ? (e.x0 + e.x1) / 2 : (e.z0 + e.z1) / 2; line(10 * scale, '#2a2e36', ns ? [to(m, e.z0), to(m, e.z1)] : [to(e.x0, m), to(e.x1, m)]); }
  const [a, b] = to(REST.x0, REST.z0), [c, d] = to(REST.x1, REST.z1); x.fillStyle = '#4a505c'; x.fillRect(a, b, c - a, d - b);
}

export function createMinimap(hud) {
  const wrap = document.createElement('div'); wrap.id = 'minimap'; wrap.addEventListener('click', () => G.api.openMap());
  wrap.innerHTML = `<canvas></canvas><div id="track"></div>`; hud.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), track = wrap.querySelector('#track'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cv.height = SIZE * dpr; cv.style.width = cv.style.height = SIZE + 'px';
  const x = cv.getContext('2d');
  let base = null, wait = 0, last = '';
  return {
    update(dt, read) {
      if ((wait -= dt) > 0) return; wait = 1 / 20;
      const { pos, heading, marks, peers, cars, job, cops, wanted, way, route } = read();
      base ||= drawBase();
      const cos = Math.cos(heading), sin = Math.sin(heading);
      /* world → minimap: centre on the player and turn so that "ahead" is up */
      const to = (wx, wz) => { const dx = (wx - pos.x) * PX, dz = (wz - pos.z) * PX; return [R + dx * cos - dz * sin, R + dx * sin + dz * cos]; };
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, SIZE, SIZE);
      x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.clip();
      x.fillStyle = pos.x < -1000 ? '#17131f' : '#2d6c96'; x.fillRect(0, 0, SIZE, SIZE);
      x.translate(R, R); x.rotate(heading); x.scale(PX, PX); x.translate(-pos.x, -pos.z);
      x.drawImage(base, WORLD.x0, WORLD.z0, WORLD.x1 - WORLD.x0, WORLD.z1 - WORLD.z0);
      if (route.length > 1) { x.lineJoin = x.lineCap = 'round'; for (const [w, col] of [[5.5, '#04222a'], [3, '#22e6ff']]) { x.lineWidth = w / PX; x.strokeStyle = col; x.beginPath(); route.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } }
      x.restore();
      const dot = (wx, wz, r, col, ch) => {
        let [a, b] = to(wx, wz); const d = Math.hypot(a - R, b - R), max = R - 10;
        const far = d > max; if (far) { a = R + (a - R) * max / d; b = R + (b - R) * max / d; }
        x.fillStyle = col; x.strokeStyle = '#000a'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, far ? r * .75 : r, 0, 7); x.fill(); x.stroke();
        if (ch && !far) { x.fillStyle = '#111'; x.font = 'bold 10px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, a, b + .5); }
      };
      for (const c of cars) { if (c.it) { if (c.on && G.driving !== c) dot(c.g.position.x, c.g.position.z, 6, '#ffd23f', '★'); continue; } const [a, b] = to(c.g.position.x, c.g.position.z); if (Math.hypot(a - R, b - R) < R - 6) { x.fillStyle = c.kind ? '#35f08a' : '#6fb6ff'; x.fillRect(a - 2.5, b - 2.5, 5, 5); } }
      for (const m of marks) dot(m.x, m.z, m.ch === '•' ? 4 : 7, m.color, m.ch === '•' ? '' : m.ch);
      if (job) dot(job.x, job.z, 7, '#ffcf4a', 'D');
      way.forEach(([wx, wz], i) => dot(wx, wz, 7, '#22e6ff', String(i + 1)));
      for (const c of cops) { const [a, b] = to(c.g.position.x, c.g.position.z); if (Math.hypot(a - R, b - R) < R - 6) { x.fillStyle = wanted && (performance.now() / 250 | 0) % 2 ? '#ff3b30' : '#3d7bff'; x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); x.stroke(); } }
      for (const p of peers) {
        let [a, b] = to(p.g.position.x, p.g.position.z); const d = Math.hypot(a - R, b - R), max = R - 12, far = d > max;
        if (far) { a = R + (a - R) * max / d; b = R + (b - R) * max / d; }
        const k = (performance.now() / 700) % 1;
        x.strokeStyle = `rgba(182,255,46,${1 - k})`; x.lineWidth = 2; x.beginPath(); x.arc(a, b, 6 + k * 7, 0, 7); x.stroke();
        x.save(); x.translate(a, b); x.rotate(far ? Math.atan2(b - R, a - R) + Math.PI / 2 : heading - p.g.rotation.y + Math.PI);
        x.fillStyle = '#b6ff2e'; x.strokeStyle = '#10220a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(0, 2.5); x.lineTo(-6, 6); x.closePath(); x.stroke(); x.fill(); x.restore();
        x.font = 'bold 9px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 2.5; x.strokeStyle = '#000c'; const ty = b > R ? b - 13 : b + 13, tx = Math.min(SIZE - 28, Math.max(28, a));
        const name = [...p.name].slice(0, 10).join(''); x.strokeText(name, tx, ty); x.fillStyle = '#d9ff8a'; x.fillText(name, tx, ty);
      }
      x.fillStyle = '#ff5c7a'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(R, R - 8); x.lineTo(R + 6, R + 6); x.lineTo(R, R + 3); x.lineTo(R - 6, R + 6); x.closePath(); x.fill(); x.stroke();
      const [nx, ny] = to(pos.x, pos.z - 1000), nd = Math.hypot(nx - R, ny - R);
      x.fillStyle = '#fff'; x.font = 'bold 11px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', R + (nx - R) / nd * (R - 9), R + (ny - R) / nd * (R - 9));
      x.strokeStyle = '#ffffff66'; x.lineWidth = 2; x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.stroke();

      /* tracker: the nearest thing to do next, with an arrow relative to where you face */
      const near = (list) => list.reduce((a, m) => { const d = Math.hypot(m.x - pos.x, m.z - pos.z); return !a || d < a.d ? { m, d } : a; }, null);
      const pin = way[0] && { m: { x: way[0][0], z: way[0][1], label: 'Waypoint' }, d: Math.hypot(way[0][0] - pos.x, way[0][1] - pos.z) };
      const best = pin || near(marks.filter((m) => m.active)) || near(marks.filter((m) => m.ch === '!'));
      let html = '';
      if (best) {
        const [a, b] = to(best.m.x, best.m.z), ang = Math.round(Math.atan2(a - R, R - b) * 180 / Math.PI / 10) * 10;
        html = `<i style="transform:rotate(${ang}deg)">▲</i><span>${best.m.label}<small>${Math.round(best.d / 5) * 5} m</small></span>`;
      }
      if (html !== last) { last = html; track.innerHTML = html; }
    },
  };
}
