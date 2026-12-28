/* Vibe Startup: synth audio engine (WebAudio, no assets). Optional: the game guards every call. */
(function () {
  'use strict';
  let ctx = null, master = null, musBus = null, sfxBus = null, noiseBuf = null;
  let _muted = false, _musicOn = true, _fxOn = true, unlocked = false, mode = '', step = 0, nextNoteT = 0, timer = 0;
  const BPM = { menu: 88, run: 124, battle: 150, win: 132, lose: 76 };
  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17];
  let intensity = 0;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function now() { return ctx ? ctx.currentTime : 0; }

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = _muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      master.connect(comp); comp.connect(ctx.destination);
      musBus = ctx.createGain(); musBus.gain.value = 0.34; musBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
      // shared noise buffer
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  /* ---------- primitives ---------- */
  function tone(t, freq, dur, o) {
    if (!ctx) return;
    o = o || {};
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const v = (o.vol == null ? 0.3 : o.vol);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + (o.atk == null ? 0.006 : o.atk));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = osc;
    if (o.filter) { const f = ctx.createBiquadFilter(); f.type = o.filter; f.frequency.setValueAtTime(o.f0 || 1200, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur); f.Q.value = o.q || 1; last.connect(f); last = f; }
    last.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(t, dur, o) {
    if (!ctx || !noiseBuf) return;
    o = o || {};
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2400, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur); f.Q.value = o.q || 0.9;
    const g = ctx.createGain(); const v = o.vol == null ? 0.2 : o.vol;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t, Math.random()); src.stop(t + dur + 0.02);
  }
  function kick(t, vol, bus) {
    if (!ctx) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol == null ? 0.5 : vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g); g.connect(bus || musBus); osc.start(t); osc.stop(t + 0.22);
  }

  /* ---------- SFX ---------- */
  const SFX = {
    click(t) { tone(t, 660, 0.07, { type: 'triangle', vol: 0.22, to: 990 }); },
    start(t) { tone(t, 392, 0.12, { type: 'sawtooth', vol: 0.18, filter: 'lowpass', f0: 1800 }); tone(t + 0.1, 587, 0.16, { type: 'sawtooth', vol: 0.18, filter: 'lowpass', f0: 2400 }); tone(t + 0.2, 784, 0.3, { type: 'sawtooth', vol: 0.2, filter: 'lowpass', f0: 3200 }); },
    gateGood(t, arg) {
      const lv = Math.max(0, Math.min(1, Number(arg) || 0));
      const base = 520 + lv * 260;
      tone(t, base, 0.09, { type: 'triangle', vol: 0.24, to: base * 1.5 });
      tone(t + 0.05, base * 1.5, 0.12, { type: 'sine', vol: 0.2 });
      if (lv > 0.5) tone(t + 0.1, base * 2, 0.16, { type: 'sine', vol: 0.16 });
    },
    gateBad(t) { tone(t, 220, 0.22, { type: 'sawtooth', vol: 0.26, to: 70, filter: 'lowpass', f0: 900, f1: 300 }); noise(t, 0.14, { f: 600, vol: 0.14 }); },
    cross(t) { noise(t, 0.16, { f: 1400, f1: 4200, vol: 0.12 }); },
    coin(t) { tone(t, 988, 0.07, { type: 'square', vol: 0.14 }); tone(t + 0.06, 1319, 0.16, { type: 'square', vol: 0.14 }); },
    undo(t) { tone(t, 720, 0.1, { type: 'sine', vol: 0.2, to: 360 }); tone(t + 0.08, 520, 0.14, { type: 'sine', vol: 0.16, to: 260 }); },
    overdrive(t) { for (let i = 0; i < 4; i++) tone(t + i * 0.05, 440 * Math.pow(1.26, i), 0.2, { type: 'sawtooth', vol: 0.16, filter: 'lowpass', f0: 1600 + i * 600 }); noise(t, 0.4, { f: 800, f1: 6000, vol: 0.16 }); },
    hit(t) { tone(t, 160, 0.2, { type: 'square', vol: 0.26, to: 60 }); noise(t, 0.2, { f: 500, vol: 0.2 }); },
    tap(t) { tone(t, 880 + Math.random() * 240, 0.045, { type: 'triangle', vol: 0.16 }); },
    bossHit(t) { noise(t, 0.07, { f: 1100, vol: 0.16 }); tone(t, 180, 0.08, { type: 'square', vol: 0.14, to: 90 }); },
    win(t) { const seq = [523, 659, 784, 1047, 1319]; seq.forEach((f, i) => { tone(t + i * 0.09, f, 0.26, { type: 'triangle', vol: 0.24 }); tone(t + i * 0.09, f / 2, 0.26, { type: 'sawtooth', vol: 0.08, filter: 'lowpass', f0: 1600 }); }); },
    lose(t) { [392, 330, 262, 196].forEach((f, i) => tone(t + i * 0.16, f, 0.3, { type: 'sawtooth', vol: 0.2, filter: 'lowpass', f0: 900 })); },
    shatter(t) { noise(t, 0.55, { f: 5200, f1: 700, vol: 0.3 }); tone(t, 1500, 0.2, { type: 'square', vol: 0.1, to: 300 }); },
    shot(t) { tone(t, 620 + Math.random() * 160, 0.05, { type: 'triangle', vol: 0.09, to: 380 }); },
    crit(t) { tone(t, 1180, 0.06, { type: 'square', vol: 0.1, to: 1760 }); noise(t, 0.05, { f: 3200, vol: 0.08 }); },
    kill(t, arg) { const big = arg ? 1 : 0; noise(t, 0.1 + big * 0.08, { f: 900 - big * 300, f1: 260, vol: 0.14 + big * 0.06 }); tone(t, 240 + big * 60, 0.09, { type: 'square', vol: 0.1, to: 90 }); },
    card(t) { [660, 880, 1100].forEach((f, i) => tone(t + i * 0.055, f, 0.16, { type: 'triangle', vol: 0.18 })); },
    levelUp(t) { [523, 784, 1047, 1568].forEach((f, i) => tone(t + i * 0.06, f, 0.22, { type: 'triangle', vol: 0.2 })); },
    reroll(t) { noise(t, 0.12, { f: 1800, f1: 3600, vol: 0.1 }); tone(t, 520, 0.1, { type: 'triangle', vol: 0.13, to: 760 }); },
    heart(t) { tone(t, 330, 0.18, { type: 'sine', vol: 0.24, to: 110 }); noise(t, 0.16, { f: 420, vol: 0.16 }); },
    heal(t) { tone(t, 660, 0.1, { type: 'sine', vol: 0.2, to: 990 }); tone(t + 0.08, 990, 0.16, { type: 'sine', vol: 0.16 }); },
    coffee(t) { [520, 700, 940].forEach((f, i) => tone(t + i * 0.05, f, 0.14, { type: 'triangle', vol: 0.18 })); },
    ready(t) { tone(t, 880, 0.1, { type: 'triangle', vol: 0.2 }); tone(t + 0.07, 1320, 0.16, { type: 'triangle', vol: 0.18 }); },
    deny(t) { tone(t, 180, 0.12, { type: 'square', vol: 0.14, to: 120 }); },
    wave(t) { noise(t, 0.5, { f: 300, f1: 2400, vol: 0.12 }); tone(t, 196, 0.4, { type: 'sawtooth', vol: 0.12, filter: 'lowpass', f0: 900 }); },
    bossIntro(t) { tone(t, 98, 0.7, { type: 'sawtooth', vol: 0.24, filter: 'lowpass', f0: 520 }); tone(t + 0.25, 73, 0.8, { type: 'sawtooth', vol: 0.2, filter: 'lowpass', f0: 380 }); noise(t, 0.8, { f: 160, f1: 900, vol: 0.16 }); },
    bossDie(t) { noise(t, 1.0, { f: 1400, f1: 120, vol: 0.3 }); [392, 330, 262, 196, 131].forEach((f, i) => tone(t + i * 0.1, f, 0.4, { type: 'sawtooth', vol: 0.16, filter: 'lowpass', f0: 700 })); },
    dash(t) { noise(t, 0.16, { f: 700, f1: 3600, vol: 0.12 }); },
    hazard(t) { tone(t, 140, 0.3, { type: 'sawtooth', vol: 0.12, to: 90, filter: 'lowpass', f0: 700 }); },
    pickup(t) { tone(t, 740, 0.06, { type: 'triangle', vol: 0.12, to: 990 }); },
  };

  /* ---------- music sequencer ---------- */
  // 16-step patterns per bar; -1 = rest. Modes loop 4 bars.
  function pattern(m, bar) {
    const b = bar % 4;
    if (m === 'menu') {
      const arp = [0, -1, 2, -1, 4, -1, 3, -1, 2, -1, 4, -1, 5, -1, 3, -1];
      const root = [45, 48, 43, 45][b];
      return { root, kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0], arp, bass: 0, lead: false };
    }
    if (m === 'run') {
      const roots = [45, 45, 48, 43];
      const arp = [0, 2, 4, 2, 5, 4, 2, 4, 0, 2, 4, 6, 5, 4, 2, 1];
      return { root: roots[b], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1], arp, bass: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0], lead: b >= 2 };
    }
    if (m === 'battle') {
      const roots = [40, 43, 38, 41];
      const arp = [0, 5, 2, 5, 4, 7, 4, 2, 0, 5, 2, 5, 6, 4, 2, 1];
      return { root: roots[b], kick: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1], hat: [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1], arp, bass: [1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1], lead: true };
    }
    if (m === 'win') {
      const root = [48, 53, 55, 53][b];
      return { root, kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], arp: [0, 2, 4, 5, 7, 5, 4, 2, 0, 2, 4, 5, 7, 5, 4, 2], bass: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], lead: true };
    }
    // lose
    const root = [40, 38, 36, 35][b];
    return { root, kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], arp: [0, -1, 1, -1, 2, -1, 1, -1, 0, -1, -1, -1, 3, -1, 2, -1], bass: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], lead: false };
  }

  function scheduleStep(t, i) {
    const bpm = BPM[mode] || 110;
    const barLen = 16, bar = Math.floor(step / barLen);
    const p = pattern(mode, bar);
    const s16 = 60 / bpm / 4;
    const root = p.root + 12;
    if (p.kick[i]) kick(t, mode === 'battle' ? 0.62 : 0.5);
    if (p.hat[i]) noise(t, 0.045, { type: 'highpass', f: 7200, vol: mode === 'battle' ? 0.09 : 0.06, bus: musBus });
    if (p.bass[i] || (p.bass && p.bass[i] === 1)) {
      const bm = root - 24 + (i % 4 === 3 ? 7 : 0);
      tone(t, mtof(bm), s16 * 1.7, { type: 'sawtooth', vol: 0.26, filter: 'lowpass', f0: 240 + (mode === 'battle' ? 260 : 160), f1: 180, q: 4, bus: musBus });
    }
    const a = p.arp[i];
    if (a >= 0) {
      const oct = mode === 'menu' ? 0 : 0;
      const m = root + SCALE[a] + (mode === 'battle' ? 0 : 0) + oct;
      const lead = p.lead && (i % 2 === 0) && mode !== 'menu';
      tone(t, mtof(m), s16 * (mode === 'menu' ? 3.2 : 1.6), { type: mode === 'battle' ? 'square' : 'triangle', vol: mode === 'battle' ? 0.13 : 0.17, filter: 'lowpass', f0: mode === 'battle' ? 2600 : 1800, bus: musBus });
      if (lead) tone(t, mtof(m + 12), s16 * 1.9, { type: 'sawtooth', vol: 0.085, detune: 7, filter: 'lowpass', f0: 3000, bus: musBus });
    }
    if (mode === 'battle' && i === 0 && bar % 2 === 0) noise(t, s16 * 6, { type: 'lowpass', f: 300, f1: 3000, vol: 0.1, bus: musBus });
  }

  function tick() {
    if (!ctx || !mode) return;
    const s16 = 60 / (BPM[mode] || 110) / 4;
    while (nextNoteT < ctx.currentTime + 0.14) {
      if (nextNoteT < ctx.currentTime - 0.25) nextNoteT = ctx.currentTime + 0.03;
      if (!_muted && _musicOn) scheduleStep(nextNoteT, step % 16);
      step++; nextNoteT += s16;
    }
  }
  function startLoop() {
    if (timer) return;
    nextNoteT = now() + 0.08; step = 0;
    timer = setInterval(tick, 30);
  }

  const API = {
    get muted() { return _muted; },
    get unlocked() { return unlocked; },
    unlock() {
      const c = ensure();
      if (!c) return;
      try { if (c.state === 'suspended') c.resume(); } catch (e) {}
      unlocked = true;
      if (mode) startLoop();
    },
    setMuted(m) { _muted = !!m; if (master && ctx) master.gain.setTargetAtTime(_muted ? 0 : 0.9, ctx.currentTime, 0.02); return _muted; },
    toggleMuted() { return API.setMuted(!_muted); },
    get musicOn() { return _musicOn; },
    get fxOn() { return _fxOn; },
    setMusicOn(on) {
      _musicOn = !!on;
      if (musBus && ctx) musBus.gain.setTargetAtTime(_musicOn && mode && !_muted ? (mode === 'menu' ? 0.26 : 0.34) : 0, ctx.currentTime, 0.04);
      if (_musicOn && mode && ctx) { nextNoteT = ctx.currentTime + 0.05; startLoop(); }
      return _musicOn;
    },
    setFxOn(on) { _fxOn = !!on; return _fxOn; },
    setIntensity(v) { intensity = Math.max(0, Math.min(1, Number(v) || 0)); },
    playMusic(m) {
      mode = m || '';
      if (!ctx) return;
      if (!mode) { if (musBus) musBus.gain.setTargetAtTime(0, now(), 0.05); return; }
      if (musBus) musBus.gain.setTargetAtTime(!_musicOn || _muted ? 0 : (mode === 'menu' ? 0.26 : 0.34), now(), 0.08);
      step = 0; nextNoteT = now() + 0.06; startLoop();
      if (nextNoteT > ctx.currentTime + 0.4) nextNoteT = ctx.currentTime + 0.06;
    },
    sfx(name, arg) {
      const c = ensure();
      if (!c || _muted || !_fxOn) return;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
      const fn = SFX[name];
      if (fn) { try { fn(c.currentTime + 0.005, arg); } catch (e) {} }
    },
  };
  window.VibeAudio = API;
})();
