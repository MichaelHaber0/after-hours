/* Waypoints the player drops on the big map, and the walking/driving route to the first one.
   The route is only ever drawn on the minimap. */
import { LAKE, height } from './world.js';
import { inBounds } from './beyond.js';
import { along, LENGTH } from './highway.js';

const C = 2, X0 = -900, X1 = 1740, Z0 = -720, Z1 = 720, W = (X1 - X0) / C, H = (Z1 - Z0) / C, MAX = 5, REACH = 7;
const ROADS = [[306, 0, 22, 720], [5, 0, 236, 10], [-60, 5, 8, 190], [60, 5, 8, 190], [0, 60, 120, 7], [14, -44, 72, 12], [84, -17, 30, 15]];

export function createWaypoints({ G, save, toast, audio }) {
  const list = () => (G.s.way ||= []);
  let cost = null, gs, came, seen, stamp = 0, path = [], at = null, key = '', wait = 0;

  /* 0 = wall, otherwise how much we like walking there (10 = road) */
  function build() {
    cost = new Uint8Array(W * H); gs = new Float32Array(W * H); came = new Int32Array(W * H); seen = new Uint32Array(W * H * 2);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = X0 + (i + .5) * C, z = Z0 + (j + .5) * C;
      cost[j * W + i] = !inBounds(x, z) ? 0 : (x > 165 && x < 315) || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? 45 : 16;
    }
    const road = (x0, x1, z0, z1) => { for (let j = Math.max(0, Math.floor((z0 - Z0) / C)); j <= Math.min(H - 1, Math.floor((z1 - Z0) / C)); j++) for (let i = Math.max(0, Math.floor((x0 - X0) / C)); i <= Math.min(W - 1, Math.floor((x1 - X0) / C)); i++) cost[j * W + i] = 10; };
    for (const [x, z, w, d] of ROADS) road(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    for (let s = 0; s < LENGTH; s += 3) { const q = along(s, 0); road(q.x - 4, q.x + 4, q.z - 4, q.z + 4); }
    for (const c of G.colliders) {
      const x0 = c.x0 - .45, x1 = c.x1 + .45, z0 = c.z0 - .45, z1 = c.z1 + .45;
      if (x1 < X0 || x0 > X1 || z1 < Z0 || z0 > Z1) continue;
      const floor = height((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2);
      if (c.y1 <= floor + .45 || c.y0 >= floor + 1.7) continue; /* low enough to step on, or overhead */
      for (let j = Math.max(0, Math.ceil((z0 - Z0) / C - .5)); j <= Math.min(H - 1, Math.floor((z1 - Z0) / C - .5)); j++) for (let i = Math.max(0, Math.ceil((x0 - X0) / C - .5)); i <= Math.min(W - 1, Math.floor((x1 - X0) / C - .5)); i++) cost[j * W + i] = 0;
    }
  }
  const cell = (x, z) => [Math.max(0, Math.min(W - 1, Math.floor((x - X0) / C))), Math.max(0, Math.min(H - 1, Math.floor((z - Z0) / C)))];

  function route(from, to) {
    if (!cost) build();
    const [si, sj] = cell(from.x, from.z), [ti, tj] = cell(to[0], to[1]), start = sj * W + si, goal = tj * W + ti;
    const open = stamp = stamp + 2, done = open + 1;
    const h = (i, j) => { const a = Math.abs(i - ti), b = Math.abs(j - tj); return far * (Math.max(a, b) + .414 * Math.min(a, b)); };
    const far = Math.hypot(si - ti, sj - tj) > 220 ? 16.5 : 10; /* long trips look less widely */
    const heap = [], push = (n, f) => { let k = heap.length; heap.push(null); while (k) { const p = (k - 1) >> 1; if (heap[p][1] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [n, f]; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][1] < heap[c][1]) c++; if (heap[c][1] >= last[1]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top[0]; };
    seen[start] = open; gs[start] = 0; came[start] = -1; push(start, h(si, sj));
    let best = start, bestH = h(si, sj), n = 0;
    while (heap.length && n < 320000) {
      const cur = pop(); if (seen[cur] === done) continue; seen[cur] = done; n++;
      const i = cur % W, j = (cur / W) | 0, d = h(i, j);
      if (d < bestH) { bestH = d; best = cur; }
      if (cur === goal) break;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if ((!di && !dj) || a < 0 || b < 0 || a >= W || b >= H) continue;
        const nx = b * W + a; if (seen[nx] === done || !cost[nx]) continue;
        if (di && dj && (!cost[j * W + a] || !cost[b * W + i])) continue; /* no corner cutting */
        const g = gs[cur] + cost[nx] * (di && dj ? 1.414 : 1);
        if (seen[nx] !== open || g < gs[nx]) { seen[nx] = open; gs[nx] = g; came[nx] = cur; push(nx, g + h(a, b)); }
      }
    }
    const out = [];
    for (let c = best; c >= 0; c = came[c]) out.push([X0 + (c % W + .5) * C, Z0 + (((c / W) | 0) + .5) * C]);
    out.reverse();
    /* drop the points in the middle of straight runs */
    const thin = out.filter((p, k) => k === 0 || k === out.length - 1 || Math.abs((p[0] - out[k - 1][0]) - (out[k + 1][0] - p[0])) > .1 || Math.abs((p[1] - out[k - 1][1]) - (out[k + 1][1] - p[1])) > .1);
    thin.push([to[0], to[1]]);
    return thin;
  }

  /* how far we are from the drawn route, and which piece we are on */
  function nearest(pos) {
    let d = 1e9, k = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i], [bx, bz] = path[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((pos.x - ax) * vx + (pos.z - az) * vz) / (vx * vx + vz * vz || 1)));
      const e = Math.hypot(pos.x - ax - vx * t, pos.z - az - vz * t);
      if (e < d) { d = e; k = i; }
    }
    return { d, k };
  }

  return {
    get list() { return list(); },
    route,
    add(x, z) { if (list().length >= MAX) return toast(`You can only have ${MAX} waypoints. Click one to remove it.`); list().push([Math.round(x), Math.round(z)]); key = ''; save(); audio.play('click'); },
    removeAt(i) { list().splice(i, 1); key = ''; save(); audio.play('click'); },
    clear() { G.s.way = []; path = []; key = ''; save(); },
    update(dt, pos) {
      const w = list()[0];
      if (!w || pos.x < -1000) { path = []; return; }
      if (Math.hypot(w[0] - pos.x, w[1] - pos.z) < REACH) { list().shift(); path = []; key = ''; save(); audio.play('pickup'); return toast(list().length ? 'Waypoint reached. On to the next one.' : 'You have arrived.'); }
      wait -= dt;
      const k = w.join(',');
      if (k !== key || (wait <= 0 && (!path.length || nearest(pos).d > 6 || Math.hypot(pos.x - at.x, pos.z - at.z) > 60))) { key = k; wait = 1; at = { x: pos.x, z: pos.z }; path = route(pos, w); }
    },
    /* what is left of the route, starting at the player */
    path(pos) { if (path.length < 2) return []; const { k } = nearest(pos); return [[pos.x, pos.z], ...path.slice(k + 1)]; },
  };
}
