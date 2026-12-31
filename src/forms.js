/* Animals and things. Used for the wildlife, and for whatever salvia decides you are now. All face +z. */
import * as THREE from 'three';
import { part, ball, box, cyl, cone, ring, mesh, eyes } from './creatures.js';

const pivot = (g, x, y, z, parts, mat) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(mesh(parts, mat)); g.add(p); return p; };
/* four legs that swing from the hip */
const legs4 = (g, x, y, z, r, c, paw = c) => [[-x, z], [x, z], [-x, -z], [x, -z]].map(([px, pz]) => pivot(g, px, y, pz, [cyl(r, r * .8, y, 0, -y / 2, 0, c), ball(r * 1.15, 0, -y + r * .6, r * .5, paw, 1, .6, 1.3)]));
const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .55, side: THREE.DoubleSide, roughness: .3 });

const ANIMALS = {
  dog(g, c = '#a9713c') {
    g.add(mesh([ball(.24, 0, .46, -.02, c, 1, .95, 1.6), ball(.17, 0, .68, .36, c), ball(.09, 0, .63, .52, '#e8cfa6', 1, .8, 1.3), ball(.035, 0, .66, .63, '#111'), ...eyes(.73, .49, .075, .032),
      ...[-1, 1].map((s) => ball(.075, s * .17, .7, .31, '#6b4425', .5, 1.5, 1)), cyl(.025, .04, .34, 0, .64, -.46, c, 0, -.8), box(.3, .04, .04, 0, .56, .29, '#d62828'), ball(.03, 0, .52, .32, '#ffd23f')]));
    return { legs: legs4(g, .14, .34, .24, .055, c, '#e8cfa6'), h: .85, r: .3, speed: 4.6, cam: 2.4, name: 'DOG', cry: ['Woof!', 'bark', 'Bork bork!'], sound: 'bark' };
  },
  cat(g, c = '#e08a2e') {
    g.add(mesh([ball(.15, 0, .32, -.02, c, .9, .95, 1.7), ball(.12, 0, .48, .24, c), ...[-1, 1].map((s) => cone(.045, .1, s * .07, .61, .23, c)), ball(.05, 0, .45, .34, '#fff1dc', 1.2, .8, 1), ball(.018, 0, .47, .385, '#c0565f'),
      ...eyes(.51, .33, .05, .026, '#c8ff4a'), cyl(.022, .028, .42, 0, .52, -.34, c, 0, -.35), ball(.035, 0, .73, -.41, '#fff1dc')]));
    return { legs: legs4(g, .08, .22, .16, .033, c, '#fff1dc'), h: .65, r: .22, speed: 5, cam: 2, name: 'CAT', cry: ['Meow.', 'Mrrp?', 'Hsss!'], sound: 'meow' };
  },
  bird(g, c = '#3f7fe0') {
    g.add(mesh([ball(.11, 0, .19, 0, c, 1, .95, 1.35), ball(.075, 0, .3, .11, c), cone(.028, .09, 0, .29, .21, '#f2a01c', 0, Math.PI / 2), ...eyes(.32, .16, .04, .018), ball(.08, 0, .16, .03, '#f4e9d0', .9, .9, 1.2), box(.09, .015, .16, 0, .2, -.18, c),
      ...[-1, 1].map((s) => cyl(.008, .008, .11, s * .04, .055, 0, '#f2a01c'))]));
    const wings = [-1, 1].map((s) => pivot(g, s * .09, .22, 0, [box(.22, .018, .13, s * .11, 0, -.01, c), box(.1, .016, .08, s * .25, 0, -.04, '#1d3f80')]));
    return { legs: [], wings, h: .45, r: .2, speed: 7, cam: 2.2, fly: true, name: 'BIRD', cry: ['Chirp!', 'Tweet.'], sound: 'chirp' };
  },
  fly(g) {
    g.add(mesh([ball(.075, 0, .13, -.05, '#22252b', 1, .95, 1.45), ball(.052, 0, .15, .07, '#2d3138'), ...[-1, 1].map((s) => ball(.033, s * .033, .165, .105, '#c0392b')),
      ...[-1, 0, 1].flatMap((k) => [-1, 1].map((s) => cyl(.005, .005, .11, s * .06, .08, k * .05, '#111', s * .8)))]));
    const wings = [-1, 1].map((s) => pivot(g, s * .03, .2, -.02, [ball(.11, s * .1, 0, -.04, '#cfe9ff', 1, .05, .55)], wingMat));
    return { legs: [], wings, h: .3, r: .12, speed: 6.5, cam: 1.1, fly: true, buzz: true, name: 'FLY' };
  },
  frog(g) {
    g.add(mesh([ball(.17, 0, .16, 0, '#4caf3f', 1.1, .8, 1.1), ball(.13, 0, .2, .09, '#cfe8a0', 1, .7, .8), ...[-1, 1].flatMap((s) => [ball(.06, s * .09, .31, .08, '#4caf3f'), ball(.04, s * .09, .32, .12, '#fff'), ball(.02, s * .09, .32, .155, '#111'), ball(.09, s * .18, .08, -.07, '#3a8f30', .8, .6, 1.5)]), box(.18, .012, .02, 0, .17, .2, '#1d4a18')]));
    return { legs: [], h: .45, r: .2, speed: 3.6, cam: 1.6, hop: true, name: 'FROG' };
  },
  bear(g, c = '#6a4326') {
    g.add(mesh([ball(.5, 0, .9, -.1, c, 1, .95, 1.45), ball(.36, 0, 1.08, .42, c), ball(.28, 0, 1.3, .84, c), ball(.13, 0, 1.22, 1.08, '#c39a6b', 1, .8, 1.2), ball(.055, 0, 1.27, 1.22, '#111'), ...eyes(1.4, 1.07, .11, .04, '#2b1a0c'),
      ...[-1, 1].map((s) => ball(.095, s * .21, 1.55, .78, c, 1, 1, .5)), ball(.12, 0, 1.0, -.82, c)]));
    return { legs: legs4(g, .29, .66, .46, .14, c, '#4a2d18'), h: 1.7, r: .6, speed: 3.8, cam: 4, name: 'BEAR', cry: ['GRRRAAAH!', 'Hrrmph.', 'GRRR.'], sound: 'roar', rear: true };
  },
  gorilla(g) {
    const c = '#2b2d31', skin = '#4a4240';
    g.add(mesh([ball(.42, 0, 1.05, .02, c, 1.15, 1.2, .9), ball(.3, 0, .72, -.18, c), ball(.27, 0, 1.08, .28, skin, 1.1, 1, .5), ball(.23, 0, 1.62, .18, c), ball(.15, 0, 1.55, .35, skin, 1.15, 1, .7), ball(.17, 0, 1.73, .19, c, 1, .9, 1), box(.3, .05, .06, 0, 1.66, .4, c), ...eyes(1.6, .42, .07, .03, '#d9a441'), ...[-1, 1].map((s) => ball(.022, s * .04, 1.52, .46, '#111'))]));
    const arms = [-1, 1].map((s) => pivot(g, s * .55, 1.3, .08, [cyl(.15, .12, .7, s * .03, -.35, .04, c), cyl(.12, .14, .5, s * .06, -.88, .1, c), ball(.16, s * .06, -1.15, .12, skin, 1, .85, 1.1)]));
    const legs = [-1, 1].map((s) => pivot(g, s * .22, .65, -.18, [cyl(.16, .12, .62, 0, -.31, 0, c), ball(.14, 0, -.6, .08, skin, 1, .55, 1.4)]));
    return { legs: [...arms, ...legs], arms, h: 1.9, r: .6, speed: 3.6, cam: 4, name: 'GORILLA', cry: ['OOH OOH AH AH!', '*thumps chest*', 'Hoo.'], sound: 'roar', beat: true };
  },
};

const THINGS = {
  'PARK BENCH': (g) => { g.add(mesh([box(1.7, .09, .5, 0, .5, 0, '#8a3f26'), box(1.7, .4, .08, 0, .82, -.25, '#8a3f26'), ...[-1, 1].flatMap((s) => [box(.09, .5, .09, s * .72, .25, .18, '#222'), box(.09, .95, .09, s * .72, .48, -.24, '#222')]), ...eyes(.85, -.2, .14, .07)])); return { h: 1.1, r: .6 }; },
  'TRASH CAN': (g) => { g.add(mesh([cyl(.33, .28, .85, 0, .44, 0, '#57706a'), cyl(.36, .36, .08, 0, .9, 0, '#2f403c'), ball(.07, 0, .99, 0, '#2f403c'), ...eyes(.6, .3, .1, .06)])); return { h: 1.05, r: .38 }; },
  'TRAFFIC CONE': (g) => { g.add(mesh([cone(.27, .85, 0, .48, 0, '#ff6a13'), box(.6, .06, .6, 0, .03, 0, '#ff6a13'), cyl(.13, .17, .13, 0, .48, 0, '#fff'), ...eyes(.3, .2, .08, .045)])); return { h: .95, r: .32 }; },
  'FIRE HYDRANT': (g) => { g.add(mesh([cyl(.2, .22, .6, 0, .32, 0, '#d62828'), ball(.21, 0, .63, 0, '#d62828', 1, .8, 1), cyl(.05, .05, .12, 0, .83, 0, '#ffd23f'), cyl(.09, .09, .5, 0, .42, 0, '#b51f1f', Math.PI / 2), cyl(.28, .28, .07, 0, .04, 0, '#b51f1f'), ...eyes(.6, .2, .08, .05)])); return { h: .9, r: .32 }; },
  'TOILET': (g) => { g.add(mesh([cyl(.16, .2, .4, 0, .2, .05, '#f4f6f8'), cyl(.27, .19, .14, 0, .46, .1, '#f4f6f8'), ring(.2, .045, 0, 0, 0, '#dfe4ea').rotateX(Math.PI / 2).translate(0, .54, .1), box(.5, .46, .18, 0, .72, -.24, '#f4f6f8'), box(.08, .04, .05, .16, .88, -.14, '#c9ced6'), ...eyes(.76, -.14, .1, .055)])); return { h: 1.05, r: .34 }; },
  'FLOOR LAMP': (g) => { g.add(mesh([cyl(.2, .24, .06, 0, .03, 0, '#2a2a2e'), cyl(.025, .025, 1.35, 0, .72, 0, '#8a6a3a'), cyl(.18, .32, .36, 0, 1.55, 0, '#ffe3a0'), ...eyes(1.55, .27, .08, .045)])); return { h: 1.75, r: .34 }; },
  'TELEVISION': (g) => { g.add(mesh([box(.9, .68, .5, 0, .48, 0, '#8a6238'), box(.66, .5, .02, -.08, .5, .255, '#1b2b3a'), ball(.035, .35, .62, .27, '#ddd'), ball(.035, .35, .48, .27, '#ddd'), cyl(.012, .012, .45, -.17, 1.0, 0, '#bbb', .5), cyl(.012, .012, .45, .17, 1.0, 0, '#bbb', -.5), ...[-1, 1].map((s) => box(.08, .14, .3, s * .32, .07, 0, '#3a2a18')), ...eyes(.53, .27, .12, .07)])); return { h: 1.2, r: .45 }; },
  'VENDING MACHINE': (g) => { g.add(mesh([box(.95, 1.85, .7, 0, .93, 0, '#1f4fbf'), box(.58, 1.1, .03, -.12, 1.15, .355, '#bfe6ff'), box(.2, .5, .03, .32, 1.1, .36, '#222'), box(.5, .16, .04, -.1, .3, .36, '#111'), ...Array.from({ length: 12 }, (_, i) => cyl(.05, .05, .15, -.34 + (i % 3) * .22, .72 + ((i / 3) | 0) * .28, .39, ['#e63946', '#ffb703', '#06d6a0'][i % 3])), ...eyes(1.77, .34, .14, .07)])); return { h: 1.9, r: .55 }; },
  'ROCK': (g) => { g.add(mesh([part(new THREE.DodecahedronGeometry(.45, 1).scale(1.15, .75, .9).translate(0, .32, 0), '#8b8a84'), ...eyes(.42, .4, .11, .065)])); return { h: .7, r: .45 }; },
  'PINE TREE': (g) => { g.add(mesh([cyl(.14, .18, .7, 0, .35, 0, '#5a3a22'), cone(.85, 1.1, 0, 1.15, 0, '#2f6b3a'), cone(.66, 1.0, 0, 1.75, 0, '#357a42'), cone(.45, .85, 0, 2.3, 0, '#3c8a4a'), ...eyes(1.05, .66, .15, .08)])); return { h: 2.8, r: .5 }; },
  'SLICE OF PIZZA': (g) => { g.add(mesh([part(new THREE.CylinderGeometry(.75, .75, .1, 8, 1, false, -.5, 1).rotateX(-Math.PI / 2).translate(0, 1.0, 0), '#f6c443'), box(.82, .14, .14, 0, .36, 0, '#c8862f'), ...[[-.12, .6], [.14, .72], [0, .46]].map(([x, y]) => cyl(.08, .08, .04, x, y, .07, '#b02a20', 0, Math.PI / 2)), ...eyes(.86, .08, .07, .045)])); return { h: 1.15, r: .42 }; },
  'BANANA': (g) => { g.add(mesh([...[[.22, .17, -1.1], [-.02, .13, -1.45], [-.28, .16, -1.9]].map(([x, y, rz]) => cyl(.12, .13, .34, x, y, 0, '#ffd93b', rz)), ball(.05, .4, .24, 0, '#5a3a22'), ...eyes(.24, .11, .08, .045)])); return { h: .45, r: .35 }; },
};

export function beast(kind, color) { const g = new THREE.Group(), made = ANIMALS[kind](g, color); g.userData.h = made.h; return { g, kind, wings: [], ...made }; }
export function thing(name) { const g = new THREE.Group(), made = THINGS[name](g); g.userData.h = made.h; return { g, kind: name, name, legs: [], wings: [], speed: 2.6, cam: made.h + 1.8, hop: true, ...made }; }
export const ANIMAL_KINDS = ['dog', 'cat', 'bird', 'frog', 'bear', 'gorilla'];
export const THING_NAMES = Object.keys(THINGS);
export const formCode = (f) => 'form_' + f.kind.toLowerCase().replace(/ /g, '_');
export function fromCode(code) {
  const k = code.slice(5); if (Object.hasOwn(ANIMALS, k)) return beast(k);
  const n = k.toUpperCase().replace(/_/g, ' '); return Object.hasOwn(THINGS, n) ? thing(n) : null;
}
/* legs, wings and hops */
export function animateForm(f, t, moving) {
  const swing = moving ? Math.sin(t * (f.h > 1.4 ? 7 : 12)) * .6 : 0;
  f.legs.forEach((l, i) => (l.rotation.x = swing * ([1, -1, -1, 1][i] ?? 1)));
  f.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(t * (f.buzz ? 90 : moving ? 22 : 9)) * (f.buzz ? .7 : .6)));
}
