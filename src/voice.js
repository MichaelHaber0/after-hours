/* Proximity voice chat. Always on: T only mutes your own microphone.
   Sound goes through the game server in small chunks, so it works on any network the game itself works on.
   (Sending it straight from browser to browser is blocked by many home and phone networks.) */
const NEAR = 4, FAR = 35, RATE = 16000, CHUNK = 1024;   // CHUNK: 64 ms of sound, one byte per sample
const OPEN = .008, HOLD = 400, AHEAD = .12, LATE = .6;  // how loud counts as talking, and playback cushions
const MUTE_KEY = 'afterhours.muted';

/* 8-bit mu-law: telephone coding, keeps quiet speech clear */
const toByte = (v) => { const s = Math.max(-1, Math.min(1, v)); return Math.round((Math.sign(s) * Math.log1p(255 * Math.abs(s)) / Math.log(256) + 1) * 127.5); };
const TABLE = Float32Array.from({ length: 256 }, (_, i) => { const u = i / 127.5 - 1; return Math.sign(u) * (Math.pow(256, Math.abs(u)) - 1) / 255; });

/* mic rate down to 16 kHz in fixed chunks. Self-contained: its source is also loaded into the audio thread */
function shrink(step, size, emit) {
  let buf = new Float32Array(size), n = 0, sum = 0, count = 0, pos = 0;
  return (input) => {
    for (let i = 0; i < input.length; i++) {
      sum += input[i]; count++;
      if (++pos < step) continue;
      pos -= step; buf[n++] = sum / count; sum = count = 0;
      if (n === size) { emit(buf); buf = new Float32Array(size); n = 0; }
    }
  };
}
async function tapMic(ctx, stream, emit) {
  const src = ctx.createMediaStreamSource(stream), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
  let node;
  try {
    const code = `${shrink.toString()}
      registerProcessor('tap', class extends AudioWorkletProcessor {
        constructor() { super(); this.f = ${shrink.name}(sampleRate / ${RATE}, ${CHUNK}, (b) => this.port.postMessage(b)); }
        process(inputs) { if (inputs[0][0]) this.f(inputs[0][0]); return true; }
      });`;
    const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    node = new AudioWorkletNode(ctx, 'tap'); node.port.onmessage = (e) => emit(e.data);
  } catch {                                        // older browsers
    const f = shrink(ctx.sampleRate / RATE, CHUNK, emit);
    node = ctx.createScriptProcessor(2048, 1, 1); node.onaudioprocess = (e) => f(e.inputBuffer.getChannelData(0));
  }
  src.connect(node); node.connect(mute);
  return () => { src.disconnect(); node.disconnect(); mute.disconnect(); if (node.port) node.port.onmessage = null; else node.onaudioprocess = null; };
}

export function createVoice({ net, player: P, camera, ui, touch, playing }) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, mic = null, untap = null, busy = false, blocked = '', asleep = false, told = false, retried = false;
  let muted = false; try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}
  let prev = null, open = false, lastLoud = -1e9, sent = 0;
  const mates = new Map();
  const chip = document.createElement('button'); chip.id = 'voice'; chip.type = 'button'; document.body.appendChild(chip);

  const context = () => { if (!ctx && Ctx) ctx = new Ctx(); return ctx; };
  /* phones: play-and-record lets the mic and speaker work together; playback ignores the silent switch */
  const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} };

  function captured(chunk) {
    if (muted || !playing()) { open = false; prev = null; return; }
    let sum = 0; for (const v of chunk) sum += v * v;
    const now = performance.now();
    if (Math.sqrt(sum / chunk.length) > OPEN) lastLoud = now;
    const talking = now - lastLoud < HOLD;
    if (talking) { if (!open && prev) send(prev); send(chunk); }
    open = talking; prev = talking ? null : chunk;       // keep one quiet chunk so the first word is not clipped
  }
  function send(chunk) { net.voice(Uint8Array.from(chunk, toByte)); sent++; }

  async function openMic() {
    if (busy || mic) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { blocked = 'Voice chat needs the secure address: https://4-20.duckdns.org'; return; }
    busy = true;
    try {
      session('play-and-record');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (asleep) { for (const t of stream.getTracks()) t.stop(); }
      else {
        mic = stream; blocked = '';
        for (const t of mic.getAudioTracks()) { t.enabled = !muted; t.onended = () => { closeMic(); blocked = 'Your microphone was disconnected.'; }; }
        untap = await tapMic(context(), mic, captured);
      }
    } catch (e) {
      closeMic(); session('playback');
      blocked = e?.name === 'NotFoundError' ? 'No microphone found. You can still hear people.' : 'Microphone blocked. Allow it for this site in your browser settings. You can still hear people.';
    }
    busy = false;
  }
  function closeMic() {
    untap?.(); untap = null;
    for (const t of mic?.getTracks() || []) { t.onended = null; t.stop(); }
    mic = null; open = false; prev = null;
  }

  const mate = (id) => { let m = mates.get(id); if (!m) mates.set(id, (m = { id, gain: null, pan: null, at: 0, last: 0, heard: -1e9, level: 0, chunks: 0 })); return m; };
  function place(m, p) {
    const e = camera.matrixWorld.elements, dx = p.g.position.x - P.pos.x, dz = p.g.position.z - P.pos.z, d = Math.hypot(dx, p.g.position.y - P.pos.y, dz);
    m.level = Math.min(1, Math.max(0, (FAR - d) / (FAR - NEAR))) ** 1.6;
    if (!m.gain) return;
    m.gain.gain.setTargetAtTime(m.level, ctx.currentTime, .08);
    m.pan.pan?.setTargetAtTime(d > 1.5 ? Math.max(-.8, Math.min(.8, (dx * e[0] + dz * e[2]) / d)) : 0, ctx.currentTime, .08);
  }
  /* a chunk of somebody's voice from the server */
  function hear(from, bytes) {
    if (!ctx || ctx.state !== 'running' || !playing() || !bytes.length) return;
    const m = mate(from), p = net.peers().find((q) => q.id === from);
    if (!p) return;
    if (!m.gain) {
      m.gain = ctx.createGain(); m.gain.gain.value = 0;
      m.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
      m.gain.connect(m.pan).connect(ctx.destination);
      place(m, p); m.gain.gain.value = m.level;
    }
    const step = RATE / ctx.sampleRate, n = Math.floor(bytes.length / step), buf = ctx.createBuffer(1, n, ctx.sampleRate), out = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const x = i * step, j = x | 0, a = j ? TABLE[bytes[j - 1]] : m.last; out[i] = a + (TABLE[bytes[j]] - a) * (x - j); }
    m.last = TABLE[bytes[bytes.length - 1]];
    const t = ctx.currentTime;
    if (m.at < t + .01) m.at = t + AHEAD; else if (m.at > t + LATE) return;   // fallen behind: drop, do not pile up delay
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(m.gain); src.start(m.at); m.at += buf.duration;
    m.heard = performance.now(); m.chunks++;
  }
  function drop(m) { m.gain?.disconnect(); m.pan?.disconnect(); mates.delete(m.id); }

  function draw() {
    const show = playing() && net.status === 'on';
    chip.style.display = show ? 'block' : 'none';
    if (!show) return;
    const now = performance.now(), peers = net.peers(), names = new Map(peers.map((p) => [p.id, p.name]));
    const who = [...mates.values()].filter((m) => m.level > .03 && now - m.heard < 300).map((m) => names.get(m.id));
    const near = peers.filter((p) => p.g.position.distanceTo(P.pos) < FAR).length, key = !touch();
    const mine = !mic ? (blocked ? `🎤 Mic blocked · ${key ? 'T' : 'tap'} to retry` : '🎤 Allow the microphone to talk')
      : muted ? `🔇 Mic muted · ${key ? 'T' : 'tap'} to unmute`
      : `${now - lastLoud < HOLD ? '🔴 You are talking' : '🎙️ Mic LIVE'} · ${key ? 'T' : 'tap'} to mute`;
    const text = `${mine} · ${near} near you${who.length ? `\n🔊 ${who.join(', ')}` : ''}`;
    if (chip.textContent !== text) chip.textContent = text;
    chip.classList.toggle('off', !mic || muted);
  }
  setInterval(() => {
    const here = new Map(net.peers().map((p) => [p.id, p]));
    for (const m of [...mates.values()]) { const p = here.get(m.id); if (!p) drop(m); else place(m, p); }
    if (asleep && playing() && net.status === 'on') asleep = false;
    if (!asleep && !mic && !blocked && net.status !== 'off') openMic();
    if (!told && playing() && net.status === 'on' && (mic || blocked)) {
      told = true;
      ui.toast(!mic ? blocked : muted ? `Voice chat: your mic is still muted. ${touch() ? 'Tap the mic label' : 'Press T'} to talk.` : `Voice chat is on: players near you can hear you. ${touch() ? 'Tap the mic label' : 'Press T'} to mute.`);
    }
    draw();
  }, 150);

  /* T and the label: mute or unmute. With no mic yet, they ask for it again */
  async function toggle() {
    context()?.resume();
    if (!mic) { blocked = ''; await openMic(); if (!mic && blocked) ui.toast(blocked); return draw(); }
    muted = !muted; try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
    for (const t of mic.getAudioTracks()) t.enabled = !muted;
    ui.toast(muted ? 'Mic muted. Nobody can hear you.' : 'Mic on. Players near you can hear you.');
    draw();
  }
  chip.addEventListener('click', () => { chip.blur(); toggle(); });
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !playing()) return;
    if (e.target?.closest?.('input, textarea, [contenteditable]')) return;
    toggle();
  }, true);
  /* browsers only let sound start after a click, key or tap (and pause it again after a lock screen) */
  const wake = () => {
    if (context() && ctx.state !== 'running') ctx.resume();
    if (!mic && blocked && !retried) { retried = true; blocked = ''; openMic(); }
  };
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, wake, true);
  context();

  /* kicked for being away: let go of the microphone until they are back */
  function stop() { asleep = true; closeMic(); for (const m of [...mates.values()]) drop(m); draw(); }

  return { toggle, stop, hear, get muted() { return muted; }, get live() { return !!mic && !muted; }, get mates() { return mates; }, get ctx() { return ctx; }, get sent() { return sent; } };
}
