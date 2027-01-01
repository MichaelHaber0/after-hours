/* Carl, who is very tall, very American and has lost his calves. Ari, who is made of iron and never stops running. */
import * as THREE from 'three';
import { G, V, pick, rr } from './util.js';
import { height } from './world.js';
import { give } from './sim.js';

const CALF_SPOTS = [[152, 8, 'near the pier'], [-146, 34, 'by Mirror Lake'], [-150, -74, 'by the old radio tower'], [-150, 54, 'at the pine campsite'], [0, -72, 'up at Cedar College'], [-36, -46, 'behind the cinema'],
  [-80, 98, "on Alc's lawn"], [134, -52, 'down on Driftwood Beach'], [21, -47, 'by the basketball court'], [26, 30, 'in Fountain Park'], [-92, 34, 'out by the gun store'], [66, 70, 'behind the casino']];
const BAG_SPOTS = [[-44, 8], [-12, -8], [18, 9], [40, -8], [72, -20], [-70, -8], [100, 8], [-20, 34], [44, 36], [-44, 63], [20, 63], [-92, 8], [-64, 30], [64, 30]];
const CARL_AT = [-20, -8.4];
const LOOP = [[-12, 199], [52, 199], [52, 270], [-12, 270]], PACE = 4.6;
const BAGS = 3;

export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
export function put(parent, geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r) => new THREE.SphereGeometry(r, 16, 12), tube = (r, h, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 12);
export function label(text, color, y, w = 1.8) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 48; const x = c.getContext('2d');
  x.font = 'bold 27px system-ui'; const tw = x.measureText(text).width + 24;
  x.fillStyle = 'rgba(12,14,20,.72)'; x.beginPath(); x.roundRect((320 - tw) / 2, 4, tw, 40, 12); x.fill(); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 26);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false, depthWrite: false })); s.scale.set(w, w * .15, 1); s.position.y = y; return s;
}

/* one lower leg, sock and all; used on Carl and for the two that are out there somewhere */
function calf() {
  const g = new THREE.Group(), skin = std('#ffe3d3'), sock = std('#ffffff'), red = std('#d62828'), blue = std('#1d3fae');
  put(g, ball(.16), skin, 0, .66, -.02).scale.set(1, 1.55, 1.05);
  put(g, tube(.1, .95, .085), skin, 0, .5, 0);
  put(g, tube(.104, .34, .095), sock, 0, .19, 0);
  put(g, tube(.108, .045), red, 0, .33, 0); put(g, tube(.108, .045), blue, 0, .26, 0);
  return g;
}
function buildCarl() {
  const g = new THREE.Group(), skin = std('#ffe3d3'), denim = std('#3b5b92'), red = std('#d62828'), white = std('#ffffff'), blue = std('#1d3fae'), dark = std('#111111'), boot = std('#7a4a22');
  /* boots stand on the ground; above them there is nothing until the calves come back */
  const calves = new THREE.Group(); g.add(calves);
  for (const s of [-1, 1]) {
    put(g, box(.22, .18, .46), boot, s * .17, .09, .07);
    const c = calf(); c.position.set(s * .17, .1, 0); calves.add(c);
    put(g, tube(.09, .82, .075), skin, s * .17, 1.5, 0);                         // long pale thigh
    put(g, tube(.13, .36, .12), denim, s * .16, 1.86, 0);                        // jean shorts
  }
  put(g, box(.56, .24, .3), denim, 0, 2.1, 0);
  for (let i = 0; i < 7; i++) put(g, box(.54, .11, .27), i % 2 ? white : red, 0, 2.27 + i * .11, 0);
  put(g, box(.27, .34, .28), blue, -.135, 2.82, .004);
  for (const [x, y] of [[-.19, 2.92], [-.08, 2.92], [-.135, 2.82], [-.19, 2.72], [-.08, 2.72]]) put(g, ball(.022), white, x, y, .15);
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * .36, 2.95, 0); g.add(a); put(a, tube(.065, .34), red, 0, -.16, 0); put(a, tube(.05, .9, .042), skin, 0, -.76, 0); put(a, ball(.075), skin, 0, -1.24, 0); return a; });
  put(arms[1], tube(.015, .6), boot, .02, -1.02, .06); put(arms[1], box(.36, .22, .015), red, .2, -.82, .06); put(arms[1], box(.15, .11, .02), blue, .095, -.765, .062);
  put(g, tube(.06, .2), skin, 0, 3.12, 0);
  const head = new THREE.Group(); head.position.set(0, 3.36, 0); g.add(head);
  put(head, ball(.19), skin, 0, 0, 0).scale.y = 1.25;
  put(head, box(.13, .065, .03), dark, -.078, .05, .18); put(head, box(.13, .065, .03), dark, .078, .05, .18); put(head, box(.06, .012, .02), dark, 0, .07, .19);
  put(head, box(.14, .04, .02), white, 0, -.11, .17); put(head, box(.04, .08, .05), skin, 0, -.01, .2);
  put(head, tube(.33, .03), boot, 0, .2, 0); put(head, tube(.18, .2, .2), boot, 0, .31, 0); put(head, tube(.205, .045), red, 0, .24, 0);
  g.add(label('Carl', '#ff6b6b', 4.1));
  return { g, calves, arms, head };
}
function buildAri() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const iron = std('#7d848c', { metalness: .85, roughness: .38 }), dark = std('#3b4046', { metalness: .9, roughness: .45 }), rivet = std('#c9ced6', { metalness: 1, roughness: .2 });
  const glow = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false });
  put(body, box(.6, .68, .34), iron, 0, 1.3, 0);
  put(body, box(.4, .16, .3), dark, 0, .9, 0);
  for (const x of [-.23, .23]) for (const y of [1.06, 1.54]) put(body, ball(.028), rivet, x, y, .18);
  put(body, box(.18, .1, .01), dark, 0, 1.38, .176); put(body, box(.14, .02, .012), glow, 0, 1.38, .178);
  put(body, tube(.07, .12), dark, 0, 1.7, 0);
  put(body, box(.34, .32, .3), iron, 0, 1.92, 0);
  for (const x of [-.08, .08]) put(body, ball(.032), glow, x, 1.95, .155);
  put(body, box(.18, .03, .02), dark, 0, 1.84, .155);
  for (const x of [-.19, .19]) put(body, tube(.05, .06), rivet, x, 1.92, 0).rotation.z = Math.PI / 2;
  const limb = (x, y, len, r, end) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); put(p, ball(r * 1.35), dark, 0, 0, 0); put(p, tube(r, len), iron, 0, -len / 2, 0); put(p, box(...end), dark, 0, -len - .02, end[2] / 4); return p; };
  const arms = [-1, 1].map((s) => limb(s * .4, 1.56, .68, .075, [.14, .14, .14])), legs = [-1, 1].map((s) => limb(s * .16, .84, .76, .095, [.18, .13, .34]));
  g.add(label('Ari Baum', '#d8dde4', 2.45));
  return { g, body, arms, legs };
}
function buildBag() {
  const g = new THREE.Group(), cloth = std('#b98d4f', { roughness: .95 });
  put(g, ball(.3), cloth, 0, .28, 0).scale.set(1, .95, 1); put(g, tube(.07, .16, .13), cloth, 0, .6, 0); put(g, tube(.09, .04), std('#5a3a1a'), 0, .57, 0);
  g.add(label('$', '#7dffb3', 1.05, 1.5));
  return g;
}

export function createPals({ scene, player, ui, audio, hits, save, bubble }) {
  /* the nearest bit of open ground to where something was meant to go */
  const openAt = (x, z) => height(x, z) > -.4 && !hits(x, z, .5, height(x, z) + .2, height(x, z) + 1.4).length;
  const open = (x, z) => {
    for (let r = 0; r <= 9; r += 1.5) for (let a = 0; a < 8; a++) { const px = x + Math.cos(a * Math.PI / 4) * r, pz = z + Math.sin(a * Math.PI / 4) * r; if (openAt(px, pz)) return [px, pz]; if (!r) break; }
    return [x, z];
  };
  const place = (o, [x, z]) => o.position.set(x, height(x, z), z);
  const near = (p, r) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < r;
  const draw = (n, max) => { const all = Array.from({ length: max }, (_, i) => i), out = []; while (out.length < n) out.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]); return out; };

  const carlState = () => (G.s.carl ||= { st: 'idle', spots: [], got: [0, 0], wait: 0 });
  const ariState = () => (G.s.ari ||= { st: 'idle', spots: [], amt: [], got: [], cool: 0 });
  const carrying = (a) => a.amt.reduce((t, v, i) => t + (a.got[i] ? v : 0), 0);

  const carl = buildCarl(); scene.add(carl.g);
  const ari = buildAri(); scene.add(ari.g);
  const poops = [], ironMat = std('#8c939c', { metalness: .85, roughness: .35 });
  let ironIn = 4;
  function ironPoop() {
    const g = new THREE.Group();
    [[.2, .07], [.15, .18], [.1, .27]].forEach(([r, y]) => put(g, new THREE.TorusGeometry(r * .7, r * .45, 10, 20), ironMat, 0, y, 0).rotation.x = Math.PI / 2);
    put(g, new THREE.ConeGeometry(.06, .15, 10), ironMat, .015, .38, 0);
    scene.add(g); return g;
  }
  const calves = [0, 1].map(() => { const c = calf(); c.add(label('a calf?', '#ffd23f', 1.35, 1.6)); c.visible = false; scene.add(c); return c; });
  const bags = Array.from({ length: BAGS }, () => { const b = buildBag(); b.visible = false; scene.add(b); return b; });
  let carlPos = null, clock = 0, carlSaid = 6, ariSaid = 3;

  /* ----- Carl ----- */
  const where = (c) => [0, 1].filter((i) => !c.got[i]).map((i) => CALF_SPOTS[c.spots[i]]?.[2]).filter(Boolean).join(' and ');
  function talkCarl() {
    const c = carlState(), title = 'Carl <span class="muted">· very tall, very American</span>';
    if (c.st === 'idle') return ui.choice(title, '"HOWDY PARTNER! Happy Fourth of July, whatever day it is! Somebody took my CALVES. Both of \'em. A man cannot barbecue on thighs and boots alone. You find my calves, I pay you in FREEDOM. Also in dollars."', [
      ['I will find your calves', () => { c.st = 'hunt'; c.got = [0, 0]; c.spots = draw(2, CALF_SPOTS.length); audio.play('pickup'); ui.toast(`Carl: "Last seen ${where(c)}. GOD BLESS."`); save(); }], ['Not my problem']]);
    if (c.st === 'hunt') {
      if (c.got[0] && c.got[1]) return ui.choice(title, '"Are those... MY CALVES? Both of \'em? I could cry. I will not. Eagles do not cry."', [
        ['Give Carl his calves', () => { c.st = 'done'; c.wait = 600; G.s.cash += 150; audio.play('cash'); ui.toast('+$150. Carl: "I AM WHOLE. U-S-A! U-S-A!"'); save(); }]]);
      return ui.choice(title, `"Still standing on nothing over here. Try ${where(c)}. They answer to 'Lefty' and 'Right Lefty'."`, [['On it']]);
    }
    ui.choice(title, pick(['"Look at these calves. Grade A, American made."', '"I ran to the mailbox and back. Just because I CAN."', '"You ever seen a calf salute? Watch. ...You missed it."']), [['Nice calves']]);
  }
  const carlSpot = { pos: V(0, 1.4, 0), r: 3.4, label: () => 'Talk to Carl', act: talkCarl };
  G.interact.push(carlSpot);

  /* ----- Ari ----- */
  function talkAri() {
    const a = ariState(), title = 'Ari Baum <span class="muted">· made of iron, never stops</span>';
    bubble({ g: ari.g }, 'No, you can\'t come in my house. You could chill on my porch tho.');
    if (a.st === 'idle') {
      if (a.cool > 0) return ui.choice(title, '"Still counting the last lot. Cannot stop. Never stop. Come back in a minute."', [['Keep running']]);
      return ui.choice(title, '"Cannot stop. Iron rusts if it stops. Three people owe me money and they will not run with me. Go collect it, catch me, and I pay you DOUBLE whatever you bring."', [
        ['Deal', () => { a.st = 'job'; a.spots = draw(BAGS, BAG_SPOTS.length); a.amt = a.spots.map(() => 20 + 5 * Math.floor(Math.random() * 9)); a.got = a.spots.map(() => 0); audio.play('pickup'); ui.toast('Ari marked the money on your map. He is already gone.'); save(); }], ['No thanks']]);
    }
    const c = carrying(a), left = a.got.filter((g) => !g).length;
    if (!c) return ui.choice(title, '"Empty hands. Legs are working, hands are not. The money is on your map. Go."', [['Going']]);
    ui.choice(title, `"You have $${c} of mine. ${left ? `There is more out there. ` : 'That is all of it. '}Hand it over and I pay $${c * 2}."`, [
      [`Hand over $${c} — get $${c * 2}`, () => { if (a.st !== 'job') return; const now = carrying(a); G.s.cash += now * 2; a.st = 'idle'; a.cool = 60; a.got = []; a.amt = []; a.spots = []; audio.play('cash'); ui.toast(`Ari paid you $${now * 2}. He did not break stride.`); save(); }], ['Not yet']]);
  }
  const ariSpot = { pos: V(0, 1.3, 0), r: 4.2, label: () => 'Deal with Ari', act: talkAri };
  G.interact.push(ariSpot);

  /* where he is depends only on the time, so everyone online sees him in the same place */
  const legs = LOOP.map((p, i) => { const q = LOOP[(i + 1) % LOOP.length]; return { p, q, len: Math.hypot(q[0] - p[0], q[1] - p[1]) }; });
  const lap = legs.reduce((t, l) => t + l.len, 0);
  function run(t) {
    let d = (t * PACE) % lap;
    for (const l of legs) {
      if (d > l.len) { d -= l.len; continue; }
      const k = d / l.len, x = l.p[0] + (l.q[0] - l.p[0]) * k, z = l.p[1] + (l.q[1] - l.p[1]) * k;
      ari.g.position.set(x, Math.max(0, height(x, z)), z); ari.g.rotation.y = Math.atan2(l.q[0] - l.p[0], l.q[1] - l.p[1]);
      return;
    }
  }

  function update(dt) {
    clock += dt;
    const c = carlState(), a = ariState();
    if (!carlPos) { carlPos = open(...CARL_AT); place(carl.g, carlPos); carlSpot.pos.set(carlPos[0], height(...carlPos) + 1.6, carlPos[1]); }
    if (c.st === 'done' && (c.wait -= dt) <= 0) { c.st = 'idle'; save(); if (near(carl.g.position, 60)) ui.toast('Carl: "MY CALVES! THEY LEFT AGAIN!"'); }
    a.cool = Math.max(0, a.cool - dt);
    carl.calves.visible = c.st === 'done';
    const close = near(carl.g.position, 14);
    carl.g.rotation.y = close ? Math.atan2(player.pos.x - carl.g.position.x, player.pos.z - carl.g.position.z) : 0;
    carl.arms[1].rotation.z = 2.5 + Math.sin(clock * 5) * .25;                      // that flag never stops waving
    if (close && (carlSaid -= dt) <= 0) { carlSaid = rr(9, 16); bubble({ g: carl.g }, pick(c.st === 'done' ? ['U-S-A!', 'CALVES!', 'SMELL THAT FREEDOM!'] : ['HOWDY!', 'HAVE YOU SEEN MY CALVES?', 'I LOVE TRUCKS!', 'FREEDOM!'])); }

    run(Date.now() / 1000);
    const s = Math.sin(clock * 11);
    ari.legs.forEach((l, i) => (l.rotation.x = s * (i ? 1 : -1) * .95));
    ari.arms.forEach((l, i) => (l.rotation.x = s * (i ? -1 : 1) * 1.1));
    ari.body.position.y = Math.abs(Math.cos(clock * 11)) * .08; ari.body.rotation.x = .16;
    ariSpot.pos.set(ari.g.position.x, ari.g.position.y + 1.3, ari.g.position.z);
    /* he is made of iron, and so is what he leaves behind */
    if ((ironIn -= dt) <= 0 && near(ari.g.position, 70)) {
      ironIn = rr(5, 9);
      const m = poops.length < 12 ? ironPoop() : poops.shift();
      m.position.set(ari.g.position.x - Math.sin(ari.g.rotation.y) * .8, ari.g.position.y, ari.g.position.z - Math.cos(ari.g.rotation.y) * .8); m.visible = true; poops.push(m);
      if (near(ari.g.position, 30)) { audio.play('thud'); bubble({ g: ari.g }, pick(['CLANK.', 'PLOP. CLANG.', 'IRON DELIVERY!', 'THAT ONE HAD RUST IN IT!'])); }
    }
    for (const m of poops) if (m.visible && !G.driving && near(m.position, 1)) { m.visible = false; give('ironpoop'); audio.play('cash'); ui.toast('You picked up an Iron Poop. Worth $25 at any shop.'); save(); }
    if (near(ari.g.position, 12) && (ariSaid -= dt) <= 0) { ariSaid = rr(6, 11); bubble({ g: ari.g }, pick(['CANNOT STOP!', 'CLANK CLANK CLANK!', 'KEEP UP!', 'MONEY! DOUBLE MONEY!'])); }

    /* things lying around: walk into them */
    calves.forEach((m, i) => {
      const on = c.st === 'hunt' && !c.got[i] && !!CALF_SPOTS[c.spots[i]];
      if (on && !m.visible) place(m, open(CALF_SPOTS[c.spots[i]][0], CALF_SPOTS[c.spots[i]][1]));
      m.visible = on;
      if (!on) return;
      m.rotation.y += dt * 1.6; m.position.y = height(m.position.x, m.position.z) + .15 + Math.sin(clock * 3) * .08;
      if (!G.driving && near(m.position, 1.3)) { c.got[i] = 1; audio.play('pickup'); ui.toast(c.got[0] && c.got[1] ? 'Both calves! Take them back to Carl.' : `You found a calf. The other is ${where(c)}.`); save(); }
    });
    bags.forEach((m, i) => {
      const on = a.st === 'job' && !a.got[i] && !!BAG_SPOTS[a.spots[i]];
      if (on && !m.visible) place(m, open(...BAG_SPOTS[a.spots[i]]));
      m.visible = on;
      if (on && !G.driving && near(m.position, 1.3)) { a.got[i] = 1; audio.play('cash'); ui.toast(`Collected $${a.amt[i]} for Ari. You are holding $${carrying(a)}.`); save(); }
    });
  }

  function chips() {
    const c = carlState(), a = ariState(), out = [];
    if (c.st === 'hunt') out.push(c.got[0] && c.got[1] ? "Carl's calves 2/2 → see Carl" : `Carl's calves ${c.got[0] + c.got[1]}/2 — ${where(c)}`);
    if (a.st === 'job') out.push(`Ari's money $${carrying(a)} (${a.got.filter(Boolean).length}/${BAGS}) → catch Ari`);
    return out;
  }
  function marks() {
    const c = carlState(), a = ariState(), out = [];
    if (carlPos && (c.st === 'idle' || (c.st === 'hunt' && c.got[0] && c.got[1]))) out.push({ x: carlPos[0], z: carlPos[1], ch: c.st === 'idle' ? '!' : '✓', color: '#ff6b6b', label: 'Carl' });
    out.push({ x: ari.g.position.x, z: ari.g.position.z, ch: 'A', color: '#c9ced6', label: 'Ari' });
    if (a.st === 'job') bags.forEach((m) => { if (m.visible) out.push({ x: m.position.x, z: m.position.z, ch: '$', color: '#7dffb3', label: 'Money for Ari' }); });
    return out;
  }
  return { update, chips, marks, carl, ari, calves, bags, talkCarl, talkAri };
}
