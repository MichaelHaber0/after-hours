/* The shape of the New Lands: where they are, which country you are in, and how high the ground is.
   No imports from the rest of the world, so anything may use it. */
export const NEW = { x0: 315, x1: 1736, z0: -700, z1: 700 };
/* a car at the gateway and one by every travel post; the server has the same list */
export const NEWCARS = [[368, -14], [679, -350], [1042, -333], [1445, -373], [409, 17], [1012, 37], [1465, 37], [579, 353], [1032, 364], [1395, 364]];
export const inNew = (x, z) => x >= NEW.x0 && x <= NEW.x1 && z >= NEW.z0 && z <= NEW.z1;
const CW = (NEW.x1 - 316) / 3, RH = (NEW.z1 - NEW.z0) / 3;

/* three columns west to east, three rows north to south */
const ROWS = [['frost', 'lava', 'bones'], ['garden', 'neon', 'moon'], ['candy', 'crystal', 'jungle']];
export const LANDS = {};
ROWS.forEach((row, j) => row.forEach((id, i) => { LANDS[id] = { id, col: i, row: j, x: Math.round(316 + CW * (i + .5)), z: Math.round(NEW.z0 + RH * (j + .5)) }; }));
const INFO = {
  frost: ['Frostbite Peaks', '#e8f4ff', 4], lava: ['The Lava Fields', '#3a2a2a', 2.6], bones: ['The Boneyard', '#b8a888', 1.6],
  garden: ['Giant\'s Garden', '#5fae3a', 2.4], neon: ['Neon Flats', '#14102a', 0], moon: ['The Moon', '#8a8c96', 1.2],
  candy: ['Candy Country', '#f7a8d0', 3.2], crystal: ['Crystal Barrens', '#3a4a7a', 2.6], jungle: ['Howling Jungle', '#1f5a2a', 2.8],
};
for (const [id, [name, color, amp]] of Object.entries(INFO)) Object.assign(LANDS[id], { name, color, amp });

export function landAt(x, z) {
  if (!inNew(x, z)) return null;
  /* wavy borders, so it does not look like graph paper */
  const wx = x + Math.sin(z * .021) * 26, wz = z + Math.sin(x * .017) * 26;
  const i = Math.max(0, Math.min(2, Math.floor((wx - 316) / CW))), j = Math.max(0, Math.min(2, Math.floor((wz - NEW.z0) / RH)));
  return LANDS[ROWS[j][i]];
}

/* the two real mountains */
export const VOLCANO = { x: LANDS.lava.x, z: LANDS.lava.z - 70, r: 125, h: 46, crater: 20, depth: 11 };
export const PEAK = { x: LANDS.frost.x - 40, z: LANDS.frost.z - 40, r: 140, h: 44, crater: 7, depth: 0 };
export const rim = (m) => m.h * Math.pow(1 - m.crater / m.r, 1.25);
/* holes in the moon */
export const CRATERS = [[-90, -80, 34, 6], [70, -110, 22, 4], [120, 40, 42, 7], [-130, 90, 26, 5], [20, 130, 30, 5], [-30, -20, 14, 3], [160, -60, 18, 3], [-160, -30, 20, 4]]
  .map(([dx, dz, r, d]) => ({ x: LANDS.moon.x + dx, z: LANDS.moon.z + dz, r, d }));
/* places that are built on, so the ground is level there */
export const FLAT = [];
export const level = (x, z, r) => FLAT.push([x, z, r]);

const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/* how hilly: blended between the middles of the countries, so there are no cliffs at the borders */
function ampAt(x, z) {
  const u = Math.max(0, Math.min(2, (x - 316) / CW - .5)), v = Math.max(0, Math.min(2, (z - NEW.z0) / RH - .5));
  const i = Math.min(1, Math.floor(u)), j = Math.min(1, Math.floor(v)), a = smooth(0, 1, u - i), b = smooth(0, 1, v - j);
  const at = (c, r) => LANDS[ROWS[r][c]].amp;
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}

export function newHeight(x, z) {
  let h = ampAt(x, z) * (.5 + .5 * Math.sin(x * .031) * Math.cos(z * .027) + .12 * (1 + Math.sin(x * .083 + z * .061)));
  for (const [fx, fz, r] of FLAT) { const d = Math.hypot(x - fx, z - fz); if (d < r + 22) h *= smooth(r, r + 22, d); }
  for (const m of [VOLCANO, PEAK]) {
    const d = Math.hypot(x - m.x, z - m.z);
    if (d >= m.r) continue;
    h += d < m.crater ? rim(m) - m.depth * (1 - (d / m.crater) ** 2) : m.h * Math.pow(1 - d / m.r, 1.25);
  }
  for (const c of CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r) h -= c.d * (1 - (d / c.r) ** 2);
    if (d > c.r * .7 && d < c.r * 1.4) h += c.d * .28 * Math.max(0, 1 - Math.abs(d - c.r * 1.02) / (c.r * .34));
  }
  return h * smooth(318, 375, x);
}
