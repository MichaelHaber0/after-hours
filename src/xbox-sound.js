/* every noise in DON'T LOOK BACK is made here, on its own audio graph so the town goes quiet */
export function createSound() {
  let ctx, out, buf, drone = [], beat = 0, creak = 6, whisper = 14, box = 30, step = 0, breath = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function start() {
    if (ctx) return ctx.resume();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 12;
    out = ctx.createGain(); out.gain.value = .8; out.connect(comp).connect(ctx.destination);
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    /* a low, slightly out-of-tune hum that never settles */
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 190; lp.connect(out);
    for (const [f, g] of [[41, .16], [43.6, .13], [61.7, .05], [82.9, .025]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; a.gain.value = g; lfo.frequency.value = rnd(.03, .15); depth.gain.value = g * .8;
      lfo.connect(depth).connect(a.gain); o.connect(a).connect(lp); o.start(); lfo.start(); drone.push(o, lfo);
    }
  }
  const place = (pan) => { if (!pan || !ctx.createStereoPanner) return out; const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(out); return p; };
  function tone(f, dur, type = 'sine', gain = .2, { pan = 0, to = 0, at = 0 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(gain, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(place(pan)); o.start(t); o.stop(t + dur + .03);
  }
  function hiss(dur, f, gain, { pan = 0, at = 0, type = 'bandpass', to = 0, q = 1 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.06, dur / 4)); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl).connect(g).connect(place(pan)); s.start(t, Math.random(), dur + .05);
  }
  function say(text) {
    try { const u = new SpeechSynthesisUtterance(text); u.pitch = .1; u.rate = .55; u.volume = .8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no voice on this device */ }
  }
  const SFX = {
    /* the jumpscare: a tearing scream over a slammed door */
    scream() {
      for (const f of [620, 667, 911, 1243]) tone(f, 1.1, 'sawtooth', .2, { to: f * rnd(1.35, 1.9) });
      tone(70, .9, 'square', .5, { to: 30 }); hiss(1.1, 2600, .6, { q: .5 }); hiss(.25, 300, .8, { type: 'lowpass' });
    },
    sting() { for (const f of [311, 329, 466]) tone(f, .9, 'sawtooth', .12, { to: f * .97 }); tone(52, 1.2, 'sine', .5); },
    bang(pan = rnd(-1, 1)) { hiss(.35, 220, .7, { pan, type: 'lowpass' }); tone(68, .4, 'sine', .45, { pan, to: 38 }); },
    knock(pan = rnd(-1, 1)) { for (let i = 0; i < 3; i++) { tone(120, .09, 'triangle', .3, { pan, at: i * .28 }); hiss(.06, 500, .2, { pan, at: i * .28 }); } },
    creak(pan = rnd(-1, 1)) { tone(rnd(180, 420), rnd(.7, 1.6), 'sawtooth', .035, { pan, to: rnd(120, 560) }); },
    laugh(pan = rnd(-1, 1)) { for (let i = 0; i < 6; i++) tone(520 - i * 34 + rnd(-20, 20), .14, 'square', .05, { pan, at: i * .16, to: 300 }); },
    giggle() { for (let i = 0; i < 5; i++) tone(900 + rnd(-90, 90), .09, 'triangle', .07, { at: i * .11 + rnd(0, .03) }); },
    crawl(pan = 0, v = 1) { for (let i = 0; i < 9; i++) hiss(.035, rnd(1800, 3600), .12 * v, { pan, at: i * rnd(.035, .06), q: 6 }); },
    groan(pan = 0, v = 1) { tone(92, 1.4, 'sawtooth', .16 * v, { pan, to: 55 }); tone(97, 1.4, 'sawtooth', .12 * v, { pan, to: 61 }); hiss(1.3, 420, .12 * v, { pan, q: 4 }); },
    pickup() { tone(440, .09, 'square', .07); tone(660, .12, 'square', .07, { at: .08 }); },
    free() { for (const [i, f] of [523, 622, 784].entries()) tone(f, .5, 'triangle', .1, { at: i * .14 }); },
    click() { tone(2100, .03, 'square', .06); },
    revive() { tone(200, .8, 'sine', .2, { to: 600 }); },
    musicBox() { [880, 831, 698, 831, 880, 698, 659, 587].forEach((f, i) => tone(f * rnd(.985, 1.008), .9, 'sine', .05, { at: i * .42, pan: -.5 })); },
    open() { tone(55, 2.2, 'sawtooth', .3, { to: 110 }); hiss(2, 900, .25, { to: 200 }); },
    win() { [392, 494, 587, 784].forEach((f, i) => tone(f, 1.4, 'triangle', .1, { at: i * .25 })); },
  };
  return {
    start, say,
    /* phones only allow sound that was set up during a tap, so an invite sets it up early */
    prime() { start(); ctx.suspend(); },
    play(n, ...a) { if (ctx) SFX[n]?.(...a); },
    /* the sounds that follow what is happening: your feet, your heart, and whatever is near */
    update(dt, s) {
      if (!ctx) return;
      if (s.moving && (step -= dt) <= 0) { step = s.run ? .24 : .42; hiss(.07, s.run ? 620 : 420, s.run ? .17 : .1, { type: 'lowpass' }); }
      const danger = Math.max(0, 1 - s.near / 170);
      if ((beat -= dt) <= 0) { beat = 1.25 - danger * .9; const v = .06 + danger * .5; tone(58, .13, 'sine', v); tone(50, .15, 'sine', v * .75, { at: .17 }); }
      if (s.near < 130 && (breath -= dt) <= 0) { breath = rnd(1.4, 2.6); if (s.crawl) SFX.crawl(s.pan, 1 - s.near / 150); else { hiss(.9, 700, .25 * (1 - s.near / 140), { pan: s.pan, q: 3, to: 300 }); if (s.near < 85) SFX.groan(s.pan, 1 - s.near / 100); } }
      if ((creak -= dt) <= 0) { creak = rnd(5, 13); SFX[['creak', 'creak', 'bang', 'knock', 'laugh'][Math.floor(Math.random() * 5)]](); }
      if ((whisper -= dt) <= 0) {
        whisper = rnd(13, 27) / (1 + s.high);
        const pan = Math.random() < .5 ? -1 : 1;
        for (let i = 0; i < 5; i++) hiss(.16, rnd(1500, 3200), .09, { pan, at: i * .19, q: 5 });
        if (Math.random() < .5) say(['behind you', 'don’t look back', 'it can see your light', 'why did you leave me', 'run', `${s.name}…`, 'turn around', 'he is not real'][Math.floor(Math.random() * 8)]);
      }
      if ((box -= dt) <= 0) { box = rnd(35, 70); SFX.musicBox(); }
    },
    stop() {
      try { speechSynthesis.cancel(); } catch { /* none */ }
      ctx?.close(); ctx = null; drone = [];
    },
  };
}
