/* Games that have their own screen still feel whatever you took: the same colours, blur and sway as outside. */
import { G, clamp } from './util.js';

export function tripStyle(clock) {
  const fx = G.fx || {}, t = G.tags || {}, m = G.mode || {}, n = G.s?.active.length || 0;
  const extra = ['pixel', 'toon', 'neon', 'ghost', 'vapor', 'noir', 'therm', 'sketch', 'matrix', 'kaleido', 'ocean', 'candy', 'disco', 'gold'].some((k) => m[k] > .05);
  if (!n && !extra) return null;
  const lvl = clamp((t.high || 0) * .5 + (t.trippy || 0) * .9 + (t.out || 0) * .5 + (t.drunk || 0) * .3 + (t.wired || 0) * .2 + n * .14, 0, 1.6);
  const hue = (fx.hue || 0) * Math.sin(clock * .7) * 160 + (t.trippy || 0) * Math.sin(clock * .43) * 70 + (m.vapor || 0) * 280 + (m.matrix || 0) * 70 + (m.therm || 0) * 180 + (m.ocean || 0) * 160 + (m.disco || 0) * (clock * 90 % 360) + Math.sin(clock * .3) * lvl * 14;
  const sat = clamp(1 + (fx.sat || 0) + lvl * .35 + (m.candy || 0) + (m.neon || 0) * 1.4 + (m.toon || 0) * .7 - (m.noir || 0) - (m.sketch || 0), 0, 3.4);
  const blur = clamp((fx.blur || 0) * 2.4 + (t.drunk || 0) * .8 + (t.out || 0) * .6 + lvl * .25, 0, 3);
  const filter = `brightness(${clamp(1 + (fx.bri || 0), .65, 1.5).toFixed(2)}) contrast(${(1 + lvl * .14 + (m.sketch || 0) * .8).toFixed(2)}) saturate(${sat.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg) sepia(${clamp((fx.warm || 0) + (m.gold || 0), 0, 1).toFixed(2)}) blur(${blur.toFixed(1)}px) invert(${m.therm ? .85 : 0})`;
  const wob = clamp((fx.wob || 0) + (fx.sway || 0) * .6 + (t.drunk || 0) * .25 + lvl * .25, 0, 1.6);
  const transform = `translate(${(Math.sin(clock * 1.3) * wob * 9).toFixed(1)}px, ${(Math.cos(clock * 1.1) * wob * 6).toFixed(1)}px) rotate(${(Math.sin(clock * .9) * wob * 1.8).toFixed(2)}deg) scale(${(1 + Math.sin(clock * 1.7) * lvl * .018).toFixed(3)})`;
  return { filter, transform };
}

let worn = null;
/* put it on one element, and take it off again when the game closes */
export function wear(el, clock) {
  const s = el && tripStyle(clock);
  if (worn && (worn !== el || !s)) { worn.style.filter = worn.style.transform = ''; worn = null; }
  if (s) { el.style.filter = s.filter; el.style.transform = s.transform; worn = el; }
}
