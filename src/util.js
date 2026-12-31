import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const G = { colliders: [], interact: [], lights: [], doors: [], places: [], shelves: {}, npcs: [], cars: [], hooks: [], weirdos: [], ladders: [] };
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + rnd() * (b - a);
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp0 = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function speckle(x, w, h, n, a, s = 2) {
  for (let i = 0; i < n; i++) { x.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * rnd()})`; x.fillRect(rnd() * w, rnd() * h, s * rnd() + 1, s * rnd() + 1); }
}
const texFns = {
  marble: (x, w, h) => { x.fillStyle = '#eef0f4'; x.fillRect(0, 0, w, h); speckle(x, w, h, 900, .05, 4); for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(${rr(90, 130) | 0},${rr(100, 140) | 0},${rr(115, 160) | 0},${rr(.12, .4)})`; x.lineWidth = rr(.5, 2.6); let px = rr(0, w), py = rr(0, h); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += rr(8, 40); py += rr(-22, 30); x.lineTo(px, py); } x.stroke(); } x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); },
  noise: (x, w, h) => { x.fillStyle = '#ddd'; x.fillRect(0, 0, w, h); speckle(x, w, h, 5000, .22, 3); },
  asphalt: (x, w, h) => { x.fillStyle = '#35373b'; x.fillRect(0, 0, w, h); speckle(x, w, h, 7000, .25); },
  concrete: (x, w, h) => { x.fillStyle = '#8c8b87'; x.fillRect(0, 0, w, h); speckle(x, w, h, 4000, .14, 3); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); },
  brick: (x, w, h) => { x.fillStyle = '#b9aea2'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const v = rr(-18, 18); x.fillStyle = `rgb(${200 + v},${185 + v},${175 + v})`; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } speckle(x, w, h, 2500, .2); },
  wood: (x, w, h) => { for (let i = 0; i < 8; i++) { const v = rr(-20, 20); x.fillStyle = `rgb(${190 + v},${150 + v},${110 + v})`; x.fillRect(0, i * 32, w, 32); x.fillStyle = 'rgba(60,30,10,.25)'; for (let k = 0; k < 14; k++) x.fillRect(rr(0, w), i * 32 + rr(2, 30), rr(20, 90), 1); x.fillRect(0, i * 32, w, 2); x.fillRect(rr(0, w), i * 32, 2, 32); } },
  tile: (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#d9d7d0' : '#c9c7c0'; x.fillRect(i * 64, j * 64, 64, 64); x.strokeStyle = '#8d8b85'; x.strokeRect(i * 64, j * 64, 64, 64); } speckle(x, w, h, 1500, .1); },
  siding: (x, w, h) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, i * 25.6, w, 3); } speckle(x, w, h, 1500, .1); },
  carpet: (x, w, h) => { x.fillStyle = '#6d2230'; x.fillRect(0, 0, w, h); speckle(x, w, h, 6000, .25); x.fillStyle = 'rgba(230,180,90,.35)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + 32, j * 64 + 32, 5, 0, 7); x.fill(); } },
};
const texCache = {}, matCache = {};
export function tex(name) { return texCache[name] || (texCache[name] = canvasTex(256, 256, texFns[name])); }
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache[key]) return matCache[key];
  const { map, emissive, ei = 1, rough = .85, metal = 0, opacity, side } = o;
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  if (map) m.map = tex(map);
  if (emissive !== undefined) { m.emissive.set(emissive); m.emissiveIntensity = ei; }
  if (opacity !== undefined) { m.transparent = true; m.opacity = opacity; m.depthWrite = false; }
  if (side) m.side = THREE.DoubleSide;
  return (matCache[key] = m);
}
export function boxGeo(w, h, d, s = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = dims[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a / s, uv.getY(i) * b / s); }
  return g;
}

/* static batching: everything that never moves is merged per material per map cell */
const bins = new Map();
export function bake(geo, material, matrix, shadow = true) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (Array.isArray(material)) {
    for (const gr of g.groups) {
      const part = new THREE.BufferGeometry();
      for (const [n, a] of Object.entries(g.attributes)) part.setAttribute(n, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize));
      bake(part, material[gr.materialIndex], matrix, shadow);
    }
    return;
  }
  g.applyMatrix4(matrix);
  const e = matrix.elements, key = `${Math.floor(e[12] / 45)},${Math.floor(e[14] / 45)},${material.uuid},${shadow}`;
  if (!bins.has(key)) bins.set(key, { material, shadow, list: [] });
  bins.get(key).list.push(g);
}
export function bakeObject(obj, parentMatrix, shadow = false) {
  obj.updateMatrixWorld(true);
  obj.traverse((o) => { if (o.isMesh) bake(o.geometry, o.material, parentMatrix.clone().multiply(o.matrixWorld), shadow); });
}
export function flush(scene) {
  for (const { material, shadow, list } of bins.values()) {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = shadow && !material.transparent; m.receiveShadow = true;
    m.matrixAutoUpdate = false; scene.add(m);
    list.forEach((g) => g.dispose());
  }
  bins.clear();
}

/* a "frame" is a local coordinate system for placing things (buildings, sites) */
export class Frame {
  constructor(x, y, z, rot = 0) { this.m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z); this.rot = rot; }
  p(x, y, z) { return V(x, y, z).applyMatrix4(this.m); }
  mtx(x, y, z, ry = 0, rx = 0, rz = 0) { return this.m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); }
  solid(x, y, z, w, h, d) {
    const a = this.p(x - w / 2, y - h / 2, z - d / 2), b = this.p(x + w / 2, y + h / 2, z + d / 2);
    const c = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: a.y, y1: b.y, z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) };
    G.colliders.push(c); return c;
  }
  box(x, y, z, w, h, d, material, solid = false, ry = 0) {
    bake(boxGeo(w, h, d), material, this.mtx(x, y, z, ry));
    if (solid) this.solid(x, y, z, w, h, d);
  }
  cyl(x, y, z, r, h, material, r2 = r, seg = 12) { bake(new THREE.CylinderGeometry(r, r2, h, seg), material, this.mtx(x, y, z)); }
  light(x, y, z, color, intensity = 14, range = 14) { const l = { pos: this.p(x, y, z), color, intensity, range }; G.lights.push(l); return l; }
  use(x, y, z, label, act, r = 2.6) { const it = { pos: this.p(x, y, z), label: typeof label === 'function' ? label : () => label, act, r }; G.interact.push(it); return it; }
}
export function textPlane(text, { w = 4, h = 1, color = '#fff', bg = null, font = 'bold 120px Georgia', glow = true } = {}) {
  const t = canvasTex(1024, Math.round(1024 * h / w), (x, cw, ch) => {
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, cw, ch); }
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((s, i) => {
      if (glow) { x.shadowColor = color; x.shadowBlur = 26; }
      x.fillStyle = color; x.fillText(s, cw / 2, ch * (i + .5) / lines.length, cw * .94);
    });
  }, false);
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: !bg, toneMapped: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
