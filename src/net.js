import { fromCode, animateForm } from './forms.js';
import { ufoModel } from './ufo.js';
import * as THREE from 'three';
import { G, V, rr, clamp } from './util.js';
import { ITEM } from './catalog.js';
import { model } from './models.js';
import { height } from './world.js';
import { figure } from './npc.js';

import { buildChair } from './vehicles.js';
import { readRide } from './carpool.js';
export const ACT = { idle: 0, sit: 1, dance: 2, smoke: 3, vape: 4, drink: 5, crouch: 6, drive: 7, scoot: 8, chair: 9 };

/* any name is fine. Control characters go, and HTML characters become look-alikes so a name can never run as code */
export const cleanName = (s) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, '').replace(/[<>&"'`]/g, (c) => ({ '<': '‹', '>': '›', '&': '＆', '"': '”', "'": '’', '`': '‘' })[c]).trim()].slice(0, 24).join('');
const NAME_KEY = 'afterhours.name';
export const savedName = () => { try { return cleanName(localStorage.getItem(NAME_KEY)); } catch { return ''; } };

function seeded(n) { return () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647); }
function tag(name) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d');
  x.font = 'bold 28px system-ui'; const w = Math.min(256, x.measureText(name).width + 24);
  x.fillStyle = 'rgba(12,14,20,.9)'; x.beginPath(); x.roundRect((256 - w) / 2, 4, w, 40, 12); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 128, 26, 236);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false, fog: false, alphaTest: .05 })); s.material.map.colorSpace = THREE.SRGBColorSpace; s.scale.set(2.1, .39, 1); s.position.y = 2.15; s.renderOrder = 20; return s;
}

/* api: { ui, player, scene, bubble(n,text), puffAt(pos,n,color), placeCar(i,x,z,r,v,dt), local() } */
export function createNet(url, api) {
  const peers = new Map();
  let ws = null, id = 0, name = '', offset = 0, epoch = 0, retry = 1500, status = url ? 'connecting' : 'off', sent = '', sentAt = 0, cars = [], mine = -1, wanted = savedName(), again = 0;
  const sendName = () => { if (wanted && wanted !== name && ws?.readyState === 1 && status === 'on') ws.send(JSON.stringify({ t: 'n', n: wanted })); };

  function add({ id: pid, n, s }) {
    if (pid === id || peers.has(pid)) return;
    n = cleanName(n);
    const f = figure('player', seeded(s + 7)); f.g.visible = false; f.g.add(tag(n)); api.scene.add(f.g);
    f.label = f.g.children[f.g.children.length - 1];
    peers.set(pid, { ...f, id: pid, seed: s, name: n, to: null, act: 0, held: 0, item: null, phase: rr(0, 6), puff: 0 });
  }
  function remove(pid) { const p = peers.get(pid); if (!p) return; api.scene.remove(p.g); peers.delete(pid); }
  const clear = () => { for (const k of [...peers.keys()]) remove(k); };

  function onMessage(e) {
    // sound: four bytes say who is talking, the rest is their voice
    if (e.data instanceof ArrayBuffer) return api.voice(new DataView(e.data).getUint32(0, true), new Uint8Array(e.data, 4));
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'hi') { setTimeout(() => api.relics?.(m.relics)); clear(); id = m.id; name = m.n; epoch = m.epoch; offset = m.now - Date.now(); cars = m.cars; status = 'on'; retry = 1500; sent = ''; m.players.forEach(add); if (!wanted) api.ui.toast(`You joined the world as ${name}.`); else sendName(); }
    else if (m.t === 'n') {
      const n = cleanName(m.n), p = peers.get(m.id);
      if (m.id === id) { name = n; api.ui.toast(`You are ${name}.`); }
      else if (p) { p.g.remove(p.label); p.label = tag(n); p.g.add(p.label); p.name = n; }
    }
    else if (m.t === 'full') { status = 'full'; }
    else if (m.t === 'j') add(m);
    else if (m.t === 'l') { remove(m.id); api.left(m.id); }
    else if (m.t === 'b') api.ball(m.from, m.d);
    else if (m.t === 'r') api.relics?.(m.r);
    else if (m.t === 'x') {
      const by = peers.get(m.from), at = peers.get(m.to);
      if (by) by.jab = .3; if (at) at.flinch = .3;
      if (m.to === id && by) api.punched(by.g.position);
    }
    else if (m.t === 'w') {
      offset = m.now - Date.now(); cars = m.w[1];
      for (const [pid, x, y, z, r, a, h] of m.w[0]) {
        const p = peers.get(pid); if (!p) continue;
        const to = V(x, y, z); if (!p.to || p.g.position.distanceTo(to) > 12) p.g.position.copy(to);
        Object.assign(p, { to, ry: r + Math.PI, act: a, held: h });
      }
    }
  }
  function connect() {
    if (!url || status === 'afk') return;
    try { ws = new WebSocket(url); } catch { status = 'off'; return; }
    const sock = ws;
    ws.binaryType = 'arraybuffer';
    ws.onmessage = onMessage;
    ws.onclose = (e) => {
      if (sock !== ws) return;
      clear(); cars = []; mine = -1;
      if (e.code === 4001) return api.afk();          // the server decided we were away
      if (status !== 'full') status = 'connecting'; again = setTimeout(connect, status === 'full' ? 15000 : retry); retry = Math.min(15000, retry * 1.6);
    };
  }
  connect();

  /* a timer, not the render loop, so a background tab stays connected */
  setInterval(() => {
    if (ws?.readyState !== 1 || status !== 'on') return;
    const s = api.local(); if (!s) return;
    const msg = { t: 's', p: s.p.map((v) => Math.round(v * 100) / 100), r: Math.round(s.r * 100) / 100, a: s.a, h: s.h };
    if (s.car) { msg.c = [...s.car, 1]; mine = s.car[0]; }
    else if (mine >= 0) { const c = api.carPose(mine); msg.c = [mine, ...c, 0, 0]; mine = -1; }
    const body = JSON.stringify(msg), now = Date.now();
    if (body === sent && now - sentAt < 1500) return;
    sent = body; sentAt = now; ws.send(body);
  }, 110);

  function animate(p, dt, t) {
    if (!p.to) return;
    const d = p.g.position.distanceTo(p.to), moving = d > .06;
    p.g.position.lerp(p.to, Math.min(1, dt * 10));
    let a = p.ry - p.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); p.g.rotation.y += a * Math.min(1, dt * 12);
    p.g.visible = !G.private && !p.ghosted && !p.inMatch && p.g.position.distanceTo(api.player.pos) < (String(p.held || '').startsWith('ufo_') ? 320 : 110);
    const sky = !!String(p.held || '').startsWith('ufo_');
    if (sky !== !!p.sky) {
      p.sky = sky;
      if (sky && !p.ufo) { p.ufo = ufoModel(); p.ufo.g.position.y = 1.2; p.ufo.legs.visible = p.ufo.grime.visible = false; p.g.add(p.ufo.g); }
      for (const c of p.g.children) c.visible = c.isSprite || (sky ? c === p.ufo.g : c !== p.ufo?.g && c !== p.chair?.g && (!p.form || c === p.form.g));
      p.rolling = false;
    }
    if (sky) return;
    /* riding: stuck to the car as we see it, so nobody trails behind. Inside a car only the name shows */
    const ride = readRide(p.held), car = ride && api.carAt(ride.car);
    if (car) p.g.position.copy(ride.seat ? car.g.position : api.roofSpot(car, ride.al, ride.lat));
    const wheel = p.act === ACT.drive ? cars.findIndex((c) => c[4] === p.id) : -1;
    if (wheel >= 0) p.g.position.copy(api.carAt(wheel).g.position);
    const inside = p.act === ACT.drive || !!(car && ride.seat);
    if (inside !== !!p.inside) {
      p.inside = inside; p.rolling = false;
      for (const c of p.g.children) c.visible = c.isSprite || (!inside && c !== p.chair?.g && c !== p.ufo?.g && (!p.form || c === p.form.g));
      if (!inside) { p.label.position.y = 2.15; p.label.visible = true; }
    }
    /* standing right on top of them, their name would fill the screen */
    if (inside) { p.label.visible = p.g.position.distanceTo(api.player.pos) > 4.5; p.label.position.y = 2.15 + (ride?.seat === 'b' ? .42 : ride?.seat === 'c' ? .84 : 0); return; }
    const taken = p.held === 'abducted';
    if (taken && !p.beam) { p.beam = new THREE.Mesh(new THREE.CylinderGeometry(.7, 1.6, 11, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#9dff8a', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide })); p.beam.position.y = 3; p.g.add(p.beam); }
    if (p.beam) p.beam.visible = taken;
    const [al, ar] = p.arms, [ll, lr] = p.legs, w = t * 8 + p.phase;
    al.rotation.set(0, 0, -.06); ar.rotation.set(0, 0, .06); ll.rotation.x = lr.rotation.x = 0; p.body.position.y = 0; p.body.scale.y = 1;
    if (p.act === ACT.scoot) { al.rotation.set(-1.13, 0, -.03); ar.rotation.set(-1.13, 0, .03); p.body.position.y = .2; }
    else if (p.act === ACT.sit) { ll.rotation.x = lr.rotation.x = -1.5; al.rotation.x = ar.rotation.x = -.5; p.body.position.y = -.32; }
    else if (p.act === ACT.dance) { const b = t * 13 + p.phase; p.body.position.y = Math.abs(Math.sin(b / 2)) * .09; al.rotation.z = -1.6 - Math.sin(b / 2 + 1) * .9; ar.rotation.z = 1.6 + Math.sin(b / 2 + 2.4) * .9; }
    else {
      if (moving) { ll.rotation.x = Math.sin(w) * .55; lr.rotation.x = -ll.rotation.x; al.rotation.x = -ll.rotation.x * .8; ar.rotation.x = ll.rotation.x * .8; p.body.position.y = Math.abs(Math.cos(w)) * .04; }
      if (p.act === ACT.crouch) p.body.scale.y = .72;
    }
    if (p.act === ACT.smoke || p.act === ACT.vape) p.pull = (p.pull || 0) + dt;
    else if (p.pull) {
      if (p.g.visible && p.pull > 4) { const r = p.g.rotation.y, big = p.pull >= 11; api.puffAt(V(p.g.position.x + Math.sin(r) * .25, p.g.position.y + 1.66, p.g.position.z + Math.cos(r) * .25), big ? 110 : 45, '#e6eefc'); if (big) api.bubble(p, 'BLINKER! *cough*'); }
      p.pull = 0;
    }
    const using = p.act >= ACT.smoke && p.act <= ACT.drink;
    if (using) { const k = .5 + .5 * Math.sin(t * 2.4 + p.phase); ar.rotation.set(-1.25 - k * .75, 0, -.32 - k * .12); }
    if (p.jab > 0) { p.jab -= dt; ar.rotation.set(-1.1 - Math.sin(Math.PI * Math.max(0, p.jab / .3)) * .7, 0, -.15); }
    p.body.rotation.x = p.flinch > 0 ? -.4 * Math.sin(Math.PI * Math.max(0, (p.flinch -= dt) / .3)) : 0;
    // salvia: show whatever they have turned into instead of the person
    const code = typeof p.held === 'string' && p.held.startsWith('form_') ? p.held : null;
    if (code !== (p.formCode || null)) {
      if (p.form) p.g.remove(p.form.g);
      p.formCode = code; p.form = code ? fromCode(code) : null; if (p.form) p.g.add(p.form.g);
      for (const c of p.g.children) c.visible = c.isSprite || (c !== p.chair?.g && (!p.form || c === p.form.g));
      p.rolling = false;
    }
    if (p.form) animateForm(p.form, t, moving);
    /* someone in robot mode: their chair, with them in it, instead of the walking figure */
    const rolling = p.act === ACT.chair && !p.form;
    if (rolling !== !!p.rolling) {
      p.rolling = rolling;
      if (rolling && !p.chair) { p.chair = buildChair(); p.g.add(p.chair.g); }
      for (const c of p.g.children) c.visible = c.isSprite || (rolling ? c === p.chair.g : c !== p.chair?.g && (!p.form || c === p.form.g));
    }
    if (rolling) p.chair.roll(d * Math.min(1, dt * 10), t);
    // what is in their hand
    const want = ITEM[p.held] || p.held === 'bball' ? p.held : null;
    if (p.item?.id !== (want || undefined)) {
      if (p.item) p.arms[1].remove(p.item.m);
      p.item = null;
      if (want) { const m = want === 'bball' ? new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), new THREE.MeshStandardMaterial({ color: '#d96b1e', roughness: .75 })) : model(ITEM[want]); m.scale.multiplyScalar(1.1); m.position.set(0, -.68, .08); p.arms[1].add(m); p.item = { id: want, m }; }
    }
    if ((p.act === ACT.smoke || p.act === ACT.vape) && p.g.visible && (p.puff -= dt) < 0) {
      p.puff = p.act === ACT.vape ? 1.6 : 2.1;
      const r = p.g.rotation.y; api.puffAt(V(p.g.position.x + Math.sin(r) * .25, p.g.position.y + 1.66, p.g.position.z + Math.cos(r) * .25), p.act === ACT.vape ? 14 : 7, p.act === ACT.vape ? '#e6eefc' : '#c4c1ba');
    }
  }

  return {
    update(dt, t) {
      if (status !== 'on') return;
      for (const p of peers.values()) animate(p, dt, t);
      cars.forEach((c, i) => { if (c[4] !== id) api.placeCar(i, c[0], c[1], c[2], c[3], dt, c[4] !== 0, c[5] !== 0); });
    },
    /* minutes of shared game time since the world began, or null while offline */
    minutes: () => (status === 'on' ? Math.max(0, (Date.now() + offset - epoch) / 1000) : null),
    /* remembered in this browser and sent again every time you join */
    setName(v) { wanted = cleanName(v); try { wanted ? localStorage.setItem(NAME_KEY, wanted) : localStorage.removeItem(NAME_KEY); } catch {} sendName(); },
    /* AFK: tell the server someone is really there, leave, and come back */
    active() { if (status === 'on') ws.send('{"t":"a"}'); },
    relic(k, on) { if (status === 'on') ws.send(JSON.stringify({ t: 'r', k, on })); },
    kick() { if (!url) return; clearTimeout(again); const old = ws; ws = null; status = 'afk'; old?.close(); clear(); cars = []; mine = -1; },
    rejoin() { if (status !== 'afk') return; status = 'connecting'; retry = 1500; connect(); },
    sendTo(to, d) { if (status === 'on') ws.send(JSON.stringify({ t: 'b', id: to, d })); },
    /* your own voice; skipped while the line is backed up rather than arriving late */
    voice(bytes) { if (status === 'on' && ws.bufferedAmount < 24000) ws.send(bytes); },
    punch(to) { if (status === 'on') ws.send(JSON.stringify({ t: 'x', id: to })); },
    peers: () => [...peers.values()].filter((p) => p.to),
    carTaken: (i) => status === 'on' && !!cars[i] && cars[i][4] !== 0 && cars[i][4] !== id,
    chip: () => (status === 'on' ? `${peers.size + 1} online · you are ${name}` : status === 'full' ? 'World is full · retrying' : status === 'afk' ? 'Kicked for AFK' : status === 'off' ? 'Offline' : 'Connecting to the world…'),
    get status() { return status; }, get name() { return name; }, get id() { return id; },
  };
}
