// After Hours — one shared world. Single file, runs on Bun.
const MAX = 100, PER_IP = 20, RATE = 30;
const HEAR = 45, CLIP = 1024;  // voice chat: how far it carries, and the biggest chunk of sound
const AFK = Number(Bun.env.AFK_MS || 600_000);  // idle this long and you are kicked
const EPOCH = Date.UTC(2026, 11, 29, 21, 32, 54);  // the world began here (7pm on day 1)
const A = ['Sunny', 'Lucky', 'Mellow', 'Neon', 'Quiet', 'Swift', 'Cosmic', 'Dusty', 'Velvet', 'Rusty', 'Chill', 'Wild', 'Misty', 'Golden', 'Sleepy', 'Jazzy'];
const B = ['Otter', 'Fox', 'Raven', 'Moose', 'Gecko', 'Heron', 'Badger', 'Lynx', 'Panda', 'Koala', 'Falcon', 'Turtle', 'Walrus', 'Bison', 'Magpie', 'Toad'];
const players = new Map<number, any>();
// eight cars, then six scoots, (then four supercar slots and two hypercars,) in the same order as the game builds them
const H = Math.PI / 2;
const cars = [[74.3, 17, 0], [70, -10.5, H], [-15.3, -47, 0], [-1.7, -47, 0], [18.7, -47, Math.PI], [35.7, -47, 0], [20, 57.8, H], [-35, 62.2, H],
  [78, 11, -H], [-12, 4, H], [30, 4, H], [6, -42, H], [128, 6, -H], [-112, 4, H]].map(([x, z, r]) => ({ x, z, r, v: 0, owner: 0, seen: 0, on: 1, fresh: false, idle: 0 }));
// then four supercar slots. Two are waiting to be found; ten minutes after one is taken another turns up.
const SUPER = 14, RESPAWN = 600_000;
const SPOTS = [[44, 484, 0], [78, 494, H], [40, -41, H], [-20, -240, 0], [62, -296, H], [-322, 30, 0], [-36, 244, H], [118, 30, 0], [-190, -372, H], [-262, -318, 0], [132, -45, 0], [-90, 4, H], [344, 12, 0], [1036, 6, H]];
for (let i = 0; i < 4; i++) cars.push({ x: 0, z: -900, r: 0, v: 0, owner: 0, seen: 0, on: 0, fresh: false, idle: 0 });
// the two hypercars at the foot of the highway ramp
for (const x of [50, 70]) cars.push({ x, z: 82, r: Math.PI, v: 0, owner: 0, seen: 0, on: 1, fresh: false, idle: 0 });
// one car at the New Lands gateway and at each travel post, after the hypercars (same order as the game)
for (const [x, z] of [[368, -14], [679, -350], [1042, -333], [1445, -373], [409, 17], [1012, 37], [1465, 37], [579, 353], [1032, 364], [1395, 364]]) cars.push({ x, z, r: -H, v: 0, owner: 0, seen: 0, on: 1, fresh: false, idle: 0 });
const due: number[] = [];
function spawnSuper() {
  const slots = cars.slice(SUPER, SUPER + 4);
  const slot = slots.find((c) => !c.on) || slots.filter((c) => !c.fresh && !c.owner).sort((a, b) => a.seen - b.seen)[0];
  if (!slot) return false;
  const free = SPOTS.filter(([x, z]) => cars.every((c) => !c.on || Math.hypot(c.x - x, c.z - z) > 14));
  const [x, z, r] = free[Math.floor(Math.random() * free.length)];
  Object.assign(slot, { x, z, r, v: 0, owner: 0, seen: 0, on: 1, fresh: true });
  return true;
}
spawnSuper(); spawnSuper();
// one hammer and one pair of web slingers exist; whoever holds one keeps it until they leave
const relics: Record<string, number> = { mjolnir: 0, webslingers: 0 };
let next = 1;

const num = (v: any, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 100) / 100)) : null);
const int = (v: any, lo: number, hi: number) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const carList = () => cars.map((c) => [c.x, c.z, c.r, c.v, c.owner, c.on]);
const release = (id: number) => { for (const c of cars) if (c.owner === id) { c.owner = 0; c.v = 0; } };
const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];
function freeName() { for (let i = 0; i < 50; i++) { const n = pick(A) + ' ' + pick(B); if (![...players.values()].some((p) => p.n === n)) return n; } return 'Player ' + next; }

// voice chat: a short chunk of sound, handed to whoever is standing close. Nothing is kept.
function talk(ws: any, p: any, raw: any) {
  const now = Date.now();
  ws.data.air = Math.min(40, ws.data.air + ((now - ws.data.aired) / 1000) * 20); ws.data.aired = now;
  if (!p.d || !raw.length || raw.length > CLIP || ws.data.air < 1) return;
  ws.data.air--;
  const out = Buffer.alloc(4 + raw.length);
  out.writeUInt32LE(p.id, 0); out.set(raw, 4);
  for (const q of players.values()) {
    if (q === p || !q.d || Math.hypot(q.d[1] - p.d[1], q.d[2] - p.d[2], q.d[3] - p.d[3]) > HEAR) continue;
    if (q.ws.getBufferedAmount() < 48_000) q.ws.send(out);   // a slow listener misses bits instead of lagging
  }
}

// ---- background songs: the owner uploads an MP3 for each slot, everyone hears them ----
// day: the usual loop. night: takes over after dark anywhere outside town and off the highway.
const DIR = Bun.env.RAILWAY_VOLUME_MOUNT_PATH || Bun.env.DATA_DIR || '/data';
const SONGS = [
  { page: '/upload', file: 'music.mp3', title: 'Game background song', note: 'It loops for everyone.' },
  { page: '/upload/night', file: 'night.mp3', title: 'Night song', note: 'It takes over at night, everywhere except town and the highway.' },
];
const LIMIT = 30 * 1024 * 1024;
const KEY_HASH = '9bc38b5ce990dfa42658a464d34045c6ebdcdf12657eff5dfabcf2e93a4629fc';  // only the hash of the upload password lives here
const CORS = { 'access-control-allow-origin': '*' };
const PAGE = (s: (typeof SONGS)[number]) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>After Hours: ${s.title}</title>
<body style="background:#0e1017;color:#e8e9ee;font:16px system-ui;max-width:420px;margin:40px auto;padding:0 16px">
<h2>${s.title}</h2><p>MP3, up to 30 MB. ${s.note}</p>
<form id="f"><p><input type="password" id="k" placeholder="Upload password" required style="width:100%;padding:10px"></p>
<p><input type="file" id="m" accept=".mp3,audio/mpeg" required></p><p><button style="padding:10px 18px">Upload song</button></p></form><p id="o"></p>
<script>f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button'),file=m.files[0];if(file.size>${LIMIT}){o.textContent='That file is '+(file.size/1048576).toFixed(1)+' MB. The most this takes is 30 MB.';return}b.disabled=true;try{o.textContent='Reading your file...';let data;try{data=await file.arrayBuffer()}catch(x){o.textContent='Your computer could not read that file. Copy it to the desktop and try again.';return}o.textContent='Uploading '+(data.byteLength/1048576).toFixed(1)+' MB...';const r=await fetch(location.pathname,{method:'POST',headers:{'x-key':k.value.trim()},body:data});const t=await r.text();o.textContent=r.status>=500?'The upload was cut off ('+r.status+'). Press Upload again.':t}catch(x){o.textContent='Upload failed. Check your connection and press Upload again.'}finally{b.disabled=false}}</script>`;
async function music(req: Request, path: string) {
  const up = SONGS.find((s) => s.page === path), down = SONGS.find((s) => '/' + s.file === path);
  if (up && req.method === 'GET') return new Response(PAGE(up), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (up && req.method === 'POST') {
    const sum = new Bun.CryptoHasher('sha256').update(req.headers.get('x-key') || '').digest('hex');
    // take in the rest of a refused upload before answering, or the browser never sees the reason
    const refuse = async (why: string, status: number) => { if (req.body) for await (const _ of req.body) {} return new Response(why, { status }); };
    if (sum !== KEY_HASH) return refuse('Wrong password.', 403);
    const data = new Uint8Array(await req.arrayBuffer());
    if (!data.length || data.length > LIMIT) return new Response('File must be under 30 MB.', { status: 413 });
    const id3 = data[0] === 0x49 && data[1] === 0x44 && data[2] === 0x33, frame = data[0] === 0xff && (data[1] & 0xe0) === 0xe0;
    if (!id3 && !frame) return new Response('That is not an MP3 file.', { status: 415 });
    await Bun.write(DIR + '/' + up.file, data);
    return new Response('Done. Refresh the game to hear it.');
  }
  if (down) {
    const file = Bun.file(DIR + '/' + down.file);
    if (!(await file.exists())) return new Response('no song yet', { status: 404, headers: CORS });
    const size = file.size, head: any = { ...CORS, 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'no-cache' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
    if (m && (m[1] || m[2])) {
      const a = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), b = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
      if (a >= size || a > b) return new Response(null, { status: 416, headers: { ...head, 'content-range': `bytes */${size}` } });
      return new Response(file.slice(a, b + 1), { status: 206, headers: { ...head, 'content-range': `bytes ${a}-${b}/${size}` } });
    }
    return new Response(file, { headers: head });
  }
  return null;
}

const server = Bun.serve({
  port: Number(Bun.env.PORT || 3000),
  maxRequestBodySize: 34 * 1024 * 1024,
  async fetch(req, srv) {
    // Bun drops a request after 10 quiet seconds, which cuts off a slow song upload
    if (req.method === 'POST') srv.timeout(req, 240);
    const hit = await music(req, new URL(req.url).pathname);
    if (hit) return hit;
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return Response.json({ ok: true, players: players.size, max: MAX }, { headers: { 'access-control-allow-origin': '*' } });
    const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || srv.requestIP(req)?.address || '?';
    return srv.upgrade(req, { data: { ip, id: 0, tokens: RATE, at: Date.now(), said: 0, air: 40, aired: Date.now() } }) ? undefined : new Response('no', { status: 400 });
  },
  websocket: {
    maxPayloadLength: CLIP,
    idleTimeout: 60,
    open(ws: any) {
      const same = [...players.values()].filter((p) => p.ws.data.ip === ws.data.ip).length;
      if (players.size >= MAX || same >= PER_IP) { ws.send(JSON.stringify({ t: 'full' })); ws.close(1013, 'full'); return; }
      const id = (ws.data.id = next++), p = { ws, id, n: freeName(), s: Math.floor(Math.random() * 1e6), d: null as any, active: Date.now() };
      ws.send(JSON.stringify({ t: 'hi', id, n: p.n, epoch: EPOCH, now: Date.now(), relics, cars: carList(), players: [...players.values()].map((q) => ({ id: q.id, n: q.n, s: q.s })) }));
      players.set(id, p);
      ws.subscribe('world');
      server.publish('world', JSON.stringify({ t: 'j', id, n: p.n, s: p.s }));
    },
    message(ws: any, raw: any) {
      const p = players.get(ws.data.id);
      if (!p) return;
      if (typeof raw !== 'string') return talk(ws, p, raw);   // its own limit, so talking never counts against the game
      if (raw.length > 600) return;
      const now = Date.now();
      ws.data.tokens = Math.min(RATE, ws.data.tokens + ((now - ws.data.at) / 1000) * RATE); ws.data.at = now;
      if (--ws.data.tokens < 0) return ws.close(1008, 'slow down');
      let m: any;
      try { m = JSON.parse(raw); } catch { return; }
      // the game saw a key, the mouse or a finger; punches, names and quick-chat count too
      if (m?.t === 'a' || m?.t === 'x' || m?.t === 'n' || m?.t === 'q') p.active = now;
      // a punch: only passed on if the two really are within arm's reach
      if (m?.t === 'x') {
        const q = players.get(m.id);
        if (q && q !== p && p.d && q.d && now - (ws.data.hit || 0) > 350 && Math.hypot(p.d[1] - q.d[1], p.d[3] - q.d[3]) < 3.5 && Math.abs(p.d[2] - q.d[2]) < 2.5) {
          ws.data.hit = now; server.publish('world', JSON.stringify({ t: 'x', from: p.id, to: q.id }));
        }
        return;
      }
      if (m?.t === 'r') {
        if (typeof m.k !== 'string' || !Object.hasOwn(relics, m.k)) return;
        if (m.on ? !relics[m.k] : relics[m.k] === p.id) relics[m.k] = m.on ? p.id : 0;
        server.publish('world', JSON.stringify({ t: 'r', r: relics }));
        return;
      }
      // basketball: hand a small message to one other player, nobody else
      if (m?.t === 'b') {
        const q = players.get(m.id);
        if (q && q !== p && m.d && typeof m.d === 'object') q.ws.send(JSON.stringify({ t: 'b', from: p.id, d: m.d }));
        return;
      }
      // pick your own name. Anything goes; only characters that could break the page are swapped out
      if (m?.t === 'n') {
        if (typeof m.n !== 'string' || now - (ws.data.named || 0) < 300) return;
        const n = [...m.n.replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, '').replace(/[<>]/g, (c: string) => (c === '<' ? '‹' : '›')).trim()].slice(0, 24).join('');
        if (n && n !== p.n) { ws.data.named = now; p.n = n; server.publish('world', JSON.stringify({ t: 'n', id: p.id, n })); }
        return;
      }
      if (m?.t === 'q') {
        const i = int(m.i, 0, 7);
        if (i !== null && now - ws.data.said > 1500) { ws.data.said = now; server.publish('world', JSON.stringify({ t: 'q', id: p.id, i })); }
        return;
      }
      if (m?.t !== 's' || !Array.isArray(m.p)) return;
      const x = num(m.p[0], -1500, 1760), y = num(m.p[1], -8, 260), z = num(m.p[2], -720, 720), r = num(m.r, -1e4, 1e4), a = int(m.a, 0, 9);
      if (x === null || y === null || z === null || r === null || a === null) return;
      // moving or looking around counts, for pages loaded before the game reported input
      if (!p.d || Math.hypot(x - p.d[1], y - p.d[2], z - p.d[3]) > .3 || Math.abs(r - p.d[4]) > .02) p.active = now;
      p.d = [p.id, x, y, z, r, a, typeof m.h === 'string' && /^[a-z_]{1,20}$/.test(m.h) ? m.h : 0];
      if (Array.isArray(m.c)) {
        const c = cars[int(m.c[0], 0, cars.length - 1) ?? -1];
        const cx = num(m.c[1], -940, 1760), cz = num(m.c[2], -720, 720), cr = num(m.c[3], -1e4, 1e4), cv = num(m.c[4], -8, 170);
        if (c && c.on && (!c.owner || c.owner === p.id) && cx !== null && cz !== null && cr !== null && cv !== null) {
          if (!c.owner) release(p.id);
          if (c.fresh && m.c[5]) { c.fresh = false; due.push(now + RESPAWN); }
          Object.assign(c, { x: cx, z: cz, r: cr, v: m.c[5] ? cv : 0, owner: m.c[5] ? p.id : 0, seen: now });
        }
      }
    },
    close(ws: any) {
      const id = ws.data.id;
      if (!id || !players.delete(id)) return;
      release(id);
      server.publish('world', JSON.stringify({ t: 'l', id }));
      let freed = false;
      for (const k in relics) if (relics[k] === id) { relics[k] = 0; freed = true; }
      if (freed) server.publish('world', JSON.stringify({ t: 'r', r: relics }));
    },
  },
});

let quiet = '';
setInterval(() => {
  if (!players.size) return;
  const now = Date.now();
  // the game kicks itself first; this is the backstop, with a little grace
  for (const p of players.values()) if (now - p.active > AFK + 15_000) p.ws.close(4001, 'afk');
  for (const c of cars) if (c.owner && now - c.seen > 8000) { c.owner = 0; c.v = 0; }
  if (due.length && now >= due[0] && spawnSuper()) due.shift();
  const body = JSON.stringify([[...players.values()].filter((p) => p.d).map((p) => p.d), carList()]);
  // nothing moved: only send an occasional heartbeat
  if (body === quiet && now % 2000 > 110) return;
  quiet = body;
  server.publish('world', `{"t":"w","now":${now},"w":${body}}`);
}, 110);

console.log('After Hours world on port', server.port);
