/* everything is synthesised with WebAudio — no sound files */
export function createAudio() {
  let ctx, master, noiseBuf, music, musicGain, musicFilter, wind, windGain, waveGain, engine, engineGain, cineGain, next = 0, step = 0, chirp = 0, heart = 0;
  const vol = { value: .7 };
  function init() {
    if (ctx) { ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = vol.value; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (freq, type) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); return [f, g]; };
    [wind, windGain] = loop(400, 'lowpass'); waveGain = loop(700, 'lowpass')[1];
    musicFilter = ctx.createBiquadFilter(); musicFilter.type = 'lowpass'; musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(musicFilter).connect(master);
    cineGain = ctx.createGain(); cineGain.gain.value = 0; cineGain.connect(master);
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engineGain = ctx.createGain(); engineGain.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; engine.connect(lp).connect(engineGain).connect(master); engine.start();
  }
  function tone(freq, dur, type = 'sine', gain = .2, out = master, when = 0, slide) {
    if (!ctx) return;
    const t = when || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, freq, gain, type = 'bandpass', out = master, when = 0) {
    if (!ctx) return;
    const t = when || ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random(), dur + .05);
  }
  const SFX = {
    click: () => tone(900, .05, 'square', .04),
    swing: () => noise(.14, 700, .18, 'bandpass'),
    gun: () => { noise(.16, 1400, .9, 'lowpass'); tone(160, .12, 'square', .18, master, 0, 40); },
    shotgun: () => { noise(.4, 700, 1, 'lowpass'); tone(90, .3, 'sawtooth', .22, master, 0, 30); setTimeout(() => noise(.08, 2600, .3), 320); },
    alarm: () => [0, .28, .56, .84, 1.12, 1.4].forEach((d, i) => tone(i % 2 ? 660 : 880, .25, 'square', .07, master, d)),
    punch: () => { noise(.12, 220, .8, 'lowpass'); tone(120, .1, 'sine', .25, master, 0, 60); },
    cash: () => { tone(1320, .12, 'triangle', .15); setTimeout(() => tone(1760, .25, 'triangle', .15), 90); },
    no: () => tone(180, .25, 'square', .1),
    clack: () => tone(2100, .035, 'square', .09),
    laser: () => tone(1500, .16, 'sawtooth', .12, master, 0, 240),
    zapped: () => tone(110, .2, 'sawtooth', .14, master, 0, 45),
    rail: () => tone(240, .06, 'sine', .12),
    potted: () => tone(150, .18, 'triangle', .25),
    pins: () => { noise(.22, 1800, .55, 'bandpass'); noise(.3, 600, .5, 'lowpass'); [520, 690, 450].forEach((f, i) => tone(f, .09, 'triangle', .12, master, ctx ? ctx.currentTime + i * .035 : 0, f * .7)); },
    roll: () => { noise(1.9, 120, .5, 'lowpass'); noise(1.9, 260, .18, 'bandpass'); },
    bark: () => { tone(330, .09, 'square', .09, master, 0, 180); tone(300, .1, 'square', .09, master, .14, 160); },
    meow: () => tone(620, .35, 'triangle', .08, master, 0, 390),
    chirp: () => { tone(2300, .06, 'sine', .05, master, 0, 3100); tone(2600, .05, 'sine', .05, master, .09, 3300); },
    roar: () => { tone(140, .7, 'sawtooth', .14, master, 0, 60); tone(95, .8, 'sawtooth', .1, master, .03, 45); },
    robot: () => { [520, 780, 390, 940, 660, 1180].forEach((f, i) => tone(f, .09, 'square', .07, master, i * .08)); tone(60, .8, 'sawtooth', .12, master, .1, 240); },
    swish: () => { noise(.28, 5200, .3, 'highpass'); tone(880, .12, 'triangle', .06); },
    rim: () => { tone(410, .3, 'triangle', .16); tone(623, .22, 'sine', .08); },
    bounce: () => tone(130, .14, 'sine', .28, master, 0, 70),
    dribble: () => tone(120, .09, 'sine', .14, master, 0, 75),
    buzz: () => tone(190, .24, 'sawtooth', .035, master, 0, 215),
    pickup: () => tone(500, .14, 'sine', .2, master, 0, 1100),
    lighter: () => { noise(.05, 5000, .5); setTimeout(() => noise(.6, 900, .12), 120); },
    vape: () => noise(1.1, 2600, .16),
    cough: () => [0, 420, 700, 1300, 1600].forEach((ms) => setTimeout(() => noise(.17, 650, .45, 'lowpass'), ms)),
    blink: () => [0, 260, 520, 780, 1040].forEach((ms) => setTimeout(() => noise(.07, 4200, .22), ms)),
    exhale: () => noise(1.3, 700, .14, 'lowpass'),
    laugh: () => { const base = 190 + Math.random() * 180; for (let i = 0; i < 4 + Math.random() * 6; i++) { tone(base * (1 + Math.sin(i * 1.7) * .12) - i * 7, .085, 'sawtooth', .07, master, i * .13, base * .8); tone(base * 3.1, .06, 'triangle', .035, master, i * .13); } },
    drink: () => [0, 260, 520].forEach((d) => setTimeout(() => tone(240, .12, 'sine', .25, master, 0, 120), d)),
    can: () => { noise(.08, 3500, .5); setTimeout(() => noise(.5, 6000, .1, 'highpass'), 60); },
    eat: () => [0, 220, 450, 700].forEach((d) => setTimeout(() => noise(.09, 1500, .35), d)),
    pouch: () => noise(.2, 2000, .2),
    abstract: () => { tone(330, 1.4, 'sine', .15, master, 0, 990); tone(335, 1.4, 'triangle', .08, master, 0, 660); },
    door: () => noise(.35, 500, .12, 'lowpass'),
    crash: () => { noise(.5, 250, .9, 'lowpass'); noise(.2, 3000, .3); },
    boing: () => { tone(160, .28, 'sine', .22, master, 0, 620); tone(320, .2, 'triangle', .08, master, .05, 900); },
    quack: () => [0, .22].forEach((d) => tone(520, .16, 'sawtooth', .09, master, d, 300)),
    whoosh: () => noise(.3, 1100, .3, 'bandpass'),
    horn: () => { tone(330, .5, 'square', .12); tone(415, .5, 'square', .12); },
  };
  return {
    init, vol,
    setVolume(v) { vol.value = v; if (master) master.gain.value = v; },
    play: (n) => SFX[n]?.(),
    step(surface, loud) { noise(.09, surface === 'grass' ? 2200 : surface === 'wood' ? 350 : 900, (surface === 'grass' ? .09 : .16) * loud, surface === 'grass' ? 'highpass' : 'lowpass'); },
    update(dt, s) {
      if (!ctx) return;
      const now = ctx.currentTime;
      windGain.gain.value = s.inside ? .006 : .035 + s.forest * .07 + (s.rain ? .2 : 0); wind.frequency.value = s.rain ? 3000 : 350 + Math.sin(now * .3) * 150;
      waveGain.gain.value = s.beach * (.08 + .07 * Math.sin(now * .8));
      chirp -= dt;
      if (chirp < 0 && !s.inside) { chirp = .5 + Math.random() * (s.night ? .6 : 3); if (s.night) for (let i = 0; i < 4; i++) tone(4300, .04, 'sine', .012 + s.forest * .015, master, now + i * .07); else if (s.forest > .2) { const f = 2200 + Math.random() * 1500; tone(f, .12, 'sine', .05, master, 0, f * 1.3); tone(f * 1.2, .1, 'sine', .04, master, now + .15); } }
      musicGain.gain.value = s.club; musicFilter.frequency.value = s.inClub ? 9000 : 260;
      cineGain.gain.value = s.movie ? .5 : 0;
      if (next < now) next = now + .05;
      while (next < now + .2) {
        const i = step % 64, beat = i % 4 === 0;
        if (s.club > .001) {
          if (beat) tone(150, .22, 'sine', .7, musicGain, next, 40);
          if (i % 4 === 2) noise(.05, 8000, .18, 'highpass', musicGain, next);
          if (i % 8 === 4) noise(.14, 1800, .25, 'bandpass', musicGain, next);
          const bass = [55, 55, 65.4, 49][Math.floor(i / 16)];
          if (i % 4 !== 0) tone(bass, .11, 'sawtooth', .16, musicGain, next);
          if ([0, 3, 6, 10, 12].includes(i % 16)) tone(bass * [8, 9.5, 12, 8, 6][i % 5], .16, 'square', .05, musicGain, next);
        }
        if (s.movie && i % 8 === 0) { const c = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]][Math.floor(step / 32) % 4]; if (i % 32 === 0) c.forEach((f) => tone(f, 3.4, 'triangle', .07, cineGain, next)); tone(c[(i / 8) % 3] * 2, .5, 'sine', .08, cineGain, next); }
        step++; next += 60 / 124 / 4;
      }
      engineGain.gain.value = s.driving ? .09 : 0; if (s.driving) engine.frequency.value = 45 + Math.abs(s.speed) * 7;
      if (s.heart > .3) { heart -= dt; if (heart < 0) { heart = 1 - s.heart * .55; tone(60, .12, 'sine', s.heart * .6); tone(55, .12, 'sine', s.heart * .4, master, now + .18); } }
    },
  };
}
