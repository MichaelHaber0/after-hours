/* Officers on the beat. They only act on what they can actually see; get out of sight to shake them. */
import { G } from './util.js';
import { height } from './world.js';

const SIGHT = 17, RUN = 3.7; /* you sprint at 6.6, so you pull away from them easily */

export function createPolice({ player, hits, ui, audio, nearestNode, impaired, arrest }) {
  let wanted = null, check = 0;
  const cops = () => G.npcs.filter((n) => n.role === 'cop');
  const dist = (c) => Math.hypot(c.g.position.x - player.pos.x, c.g.position.z - player.pos.z);
  function sees(c) {
    const d = dist(c); if (c.down > 0 || d > SIGHT) return false;
    const p = c.g.position;
    for (let k = .7; k < d - .7; k += .7) { const x = p.x + (player.pos.x - p.x) * k / d, z = p.z + (player.pos.z - p.z) * k / d, h = height(x, z); if (hits(x, z, .05, h + 1.3, h + 1.5).length) return false; }
    return true;
  }
  function join(c) { if (c.chase) return; c.chase = true; c.path = []; G.api.bubble(c, 'STOP! POLICE!'); }
  function end(c) { c.chase = c.running = false; c.angry = c.fighting = c.grab = 0; c.fate = c.taken = undefined; c.path = []; c.node = nearestNode(c.g.position.x, c.g.position.z); c.wait = 2; }
  function clear() { cops().forEach(end); wanted = null; }
  /* something illegal just happened: was anyone watching? */
  function crime(reason, earshot = 0) {
    if (G.shifted) return false; /* nobody arrests a fire hydrant */
    if (wanted) return true;
    const c = cops().find(sees) || (earshot && cops().find((n) => !(n.down > 0) && dist(n) < earshot)); if (!c) return false;
    wanted = { reason, lost: 0, t: 0 }; join(c); audio.play('horn'); ui.toast(`🚔 ${c.name} saw that. Run, or get out of sight.`);
    return true;
  }
  /* a shop's panic button: the nearest officer comes, however far away they are */
  function alarm(reason) {
    if (G.shifted || wanted?.alarm) return;
    const c = cops().filter((n) => !(n.down > 0)).sort((a, b) => dist(a) - dist(b))[0];
    wanted = { reason, lost: -9, t: -1, alarm: true };
    if (c) join(c); audio.play('alarm'); ui.toast('🚨 Silent alarm. The police are on the way. Get out of sight.');
  }
  function bust(reason) { clear(); return arrest(reason); }
  function update(dt) {
    if (!wanted) {
      if ((check -= dt) > 0) return; check = .5;
      if (G.driving && impaired() > .4 && Math.abs(G.driving.speed) > 3) crime('Driving while impaired');
      return;
    }
    wanted.t += dt; let seen = false, closest = 1e9;
    for (const c of cops()) {
      if (c.down > 0) continue;
      if (!c.chase) { if (sees(c)) join(c); else continue; }
      const p = c.g.position, d = dist(c); closest = Math.min(closest, d); seen ||= sees(c);
      c.running = false;
      if (d > 1.2 && wanted.t > 1.4) { /* a beat to react before they break into a run */
        const step = Math.min(RUN * dt, d - 1.1), dx = (player.pos.x - p.x) / d, dz = (player.pos.z - p.z) / d;
        for (const [sx, sz] of [[dx * step, 0], [0, dz * step]]) { const x = p.x + sx, z = p.z + sz, h = height(x, z); if (!hits(x, z, .25, h + .4, h + 1.7).length) { p.x = x; p.z = z; c.running = true; } }
        p.y = height(p.x, p.z);
      }
      c.g.rotation.y = Math.atan2(player.pos.x - p.x, player.pos.z - p.z);
      /* it takes a moment to get the cuffs on, and longer than that if you are swinging at them */
      const close = d < 1.45 && Math.abs(player.pos.y - p.y) < 1.6 && (!G.driving || Math.abs(G.driving.speed) < 2);
      c.grab = close && !(c.fighting > 0) ? (c.grab || 0) + dt : 0;
      if (c.grab > 1.4) return bust(wanted.reason);
    }
    wanted.lost = seen ? 0 : wanted.lost + dt;
    if (wanted.lost > 6 || (closest > (wanted.alarm ? 140 : 45) && closest < 1e9)) { clear(); ui.toast('You lost them.'); }
  }
  return { update, crime, alarm, clear, bust, cops, get wanted() { return wanted; } };
}
