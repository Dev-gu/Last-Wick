'use strict';
/* =========================================================================
   AUDIO — fully synthesized SFX + generative gothic waltz music.
   ========================================================================= */
const Sound = {
  ctx: null, master: null, sfxBus: null, musicBus: null, comp: null, verb: null, verbSend: null,
  noise: null, started: false, voices: Object.create(null), muted: false,

  start() {
    if (this.started) { if (this.ctx && this.ctx.state !== 'running') { const r = this.ctx.resume(); if (r && r.catch) r.catch(() => { }); } return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.started = true;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -16; this.comp.knee.value = 12; this.comp.ratio.value = 6;
    this.comp.attack.value = 0.003; this.comp.release.value = 0.2;
    this.master = c.createGain();
    this.master.connect(this.comp); this.comp.connect(c.destination);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.connect(this.master);
    // reverb from generated impulse
    this.verb = c.createConvolver();
    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    this.verb.buffer = ir;
    this.verbSend = c.createGain(); this.verbSend.gain.value = 0.5;
    this.verbSend.connect(this.verb); this.verb.connect(this.master);
    // noise buffer
    const nl = c.sampleRate * 1.5; this.noise = c.createBuffer(1, nl, c.sampleRate);
    const nd = this.noise.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    Music.init();
  },
  applyVolumes() {
    if (!this.ctx) return;
    const s = Save.data.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : s.master, t, 0.03);
    this.sfxBus.gain.setTargetAtTime(s.sfx * 0.9, t, 0.03);
    this.musicBus.gain.setTargetAtTime(s.music * 0.55, t, 0.05);
  },
  // voice limit: max n of a kind within window ms
  allow(name, n, win) {
    const now = performance.now();
    let arr = this.voices[name]; if (!arr) arr = this.voices[name] = [];
    while (arr.length && now - arr[0] > win) arr.shift();
    if (arr.length >= n) return false;
    arr.push(now); return true;
  },
  // ---- primitives ----
  tone(o) {
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.slide || o.dur));
    if (o.detune) osc.detune.value = o.detune;
    const a = o.a || 0.005, v = o.v || 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
    node.connect(g);
    g.connect(o.dest || this.sfxBus);
    if (o.verb) { const s = c.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(this.verbSend); }
    osc.start(t); osc.stop(t + o.dur + 0.05);
  },
  hiss(o) {
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource(); src.buffer = this.noise;
    src.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + o.dur);
    const g = c.createGain(), a = o.a || 0.004, v = o.v || 0.3;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(o.dest || this.sfxBus);
    if (o.verb) { const s = c.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(this.verbSend); }
    src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.05);
  },
  play(name, p) {
    if (!this.ctx || this.muted) return;
    const fn = SFX[name]; if (!fn) return;
    try { fn(this, p || {}); } catch (e) { /* never let audio break the game */ }
  },
};

const vr = (a) => 1 + (Math.random() * 2 - 1) * a; // pitch variation
// Scale used for pickup streaks (D harmonic minor, ascending)
const STREAK = [293.66, 329.63, 349.23, 392, 440, 466.16, 554.37, 587.33, 659.25, 698.46, 783.99, 880, 932.33, 1108.73, 1174.66];

const SFX = {
  shoot(S, p) { if (!S.allow('shoot', 4, 60)) return; const f = 520 * vr(0.08) * (p.pitch || 1);
    S.tone({ type: 'triangle', f, f2: f * 0.45, dur: 0.09, v: 0.08 }); S.hiss({ f: 3000, dur: 0.04, v: 0.03, ft: 'highpass' }); },
  hit(S, p) { if (!S.allow('hit', 6, 50)) return; const f = 180 * vr(0.15);
    S.tone({ type: 'sine', f: f * 1.6, f2: f * 0.6, dur: 0.07, v: 0.14 }); S.hiss({ f: 1800 * vr(0.2), dur: 0.05, v: 0.07, q: 2 }); },
  crit(S) { if (!S.allow('crit', 3, 80)) return; S.tone({ type: 'square', f: 900, f2: 300, dur: 0.08, v: 0.06, lp: 2500 }); S.hiss({ f: 4000, dur: 0.08, v: 0.08, q: 4 }); },
  kill(S, p) { if (!S.allow('kill', 5, 45)) return; const f = 240 * vr(0.2) * (p.pitch || 1);
    S.tone({ type: 'sine', f: f * 2.2, f2: f * 0.35, dur: 0.16, v: 0.16 });
    S.hiss({ f: 900 * vr(0.3), f2: 220, dur: 0.18, v: 0.12, q: 1.5 });
    S.tone({ type: 'triangle', f: f * 3.5, f2: f * 5, dur: 0.06, v: 0.05, delay: 0.02 }); },
  splat(S) { if (!S.allow('splat', 3, 70)) return; S.hiss({ f: 500, f2: 120, dur: 0.25, v: 0.16, ft: 'lowpass', q: 3 }); S.tone({ type: 'sine', f: 120, f2: 50, dur: 0.2, v: 0.18 }); },
  xp(S, p) { if (!S.allow('xp', 5, 40)) return; const i = Math.min(STREAK.length - 1, p.streak || 0), f = STREAK[i] * 2;
    S.tone({ type: 'sine', f, dur: 0.18, v: 0.07, verb: 0.3 }); S.tone({ type: 'triangle', f: f * 2, dur: 0.07, v: 0.025 }); },
  coin(S) { if (!S.allow('coin', 4, 50)) return; const f = 1320 * vr(0.03);
    S.tone({ type: 'square', f, dur: 0.06, v: 0.04, lp: 5000 }); S.tone({ type: 'square', f: f * 1.5, dur: 0.22, v: 0.04, delay: 0.055, lp: 5000, verb: 0.2 }); },
  heal(S) { [523, 659, 784, 1046].forEach((f, i) => S.tone({ type: 'sine', f, dur: 0.35, v: 0.09, delay: i * 0.05, verb: 0.5 })); },
  levelup(S) {
    const ch = [293.66, 349.23, 440, 587.33, 698.46, 880];
    ch.forEach((f, i) => { S.tone({ type: 'triangle', f, dur: 0.9, v: 0.09, delay: i * 0.055, verb: 0.7 }); S.tone({ type: 'sine', f: f * 2, dur: 0.6, v: 0.04, delay: i * 0.055 + 0.02, verb: 0.5 }); });
    S.hiss({ f: 6000, f2: 2000, dur: 0.8, v: 0.05, ft: 'highpass', verb: 0.5 });
    S.tone({ type: 'sine', f: 73.4, dur: 0.9, v: 0.25, a: 0.02 });
  },
  pick(S) { S.tone({ type: 'triangle', f: 587, f2: 1174, dur: 0.15, v: 0.12, slide: 0.08 }); S.tone({ type: 'sine', f: 1760, dur: 0.4, v: 0.06, delay: 0.06, verb: 0.6 }); S.hiss({ f: 5000, dur: 0.2, v: 0.05, ft: 'highpass' }); },
  dash(S) { S.hiss({ f: 600, f2: 3200, dur: 0.18, v: 0.2, q: 0.8 }); S.tone({ type: 'sine', f: 200, f2: 500, dur: 0.12, v: 0.06 }); },
  hurt(S) { if (!S.allow('hurt', 1, 120)) return; S.tone({ type: 'sawtooth', f: 160, f2: 55, dur: 0.28, v: 0.22, lp: 900 }); S.hiss({ f: 700, f2: 200, dur: 0.25, v: 0.22, q: 0.8 }); S.tone({ type: 'square', f: 90, f2: 40, dur: 0.18, v: 0.12, lp: 400 }); },
  enemyShoot(S) { if (!S.allow('eshoot', 3, 90)) return; const f = 340 * vr(0.1); S.tone({ type: 'sine', f, f2: f * 1.8, dur: 0.12, v: 0.06 }); S.tone({ type: 'triangle', f: f / 2, f2: f, dur: 0.12, v: 0.04 }); },
  warn(S) { if (!S.allow('warn', 2, 150)) return; S.tone({ type: 'sine', f: 880, dur: 0.12, v: 0.05 }); S.tone({ type: 'sine', f: 932, dur: 0.12, v: 0.04 }); },
  explode(S) { if (!S.allow('explode', 3, 80)) return; S.hiss({ f: 1200, f2: 80, dur: 0.6, v: 0.32, ft: 'lowpass', q: 1 }); S.tone({ type: 'sine', f: 140, f2: 30, dur: 0.5, v: 0.4 }); S.tone({ type: 'square', f: 70, f2: 30, dur: 0.3, v: 0.1, lp: 300 }); },
  scythe(S) { if (!S.allow('scythe', 2, 80)) return; S.hiss({ f: 1800, f2: 500, dur: 0.2, v: 0.15, q: 3 }); S.tone({ type: 'triangle', f: 900, f2: 300, dur: 0.15, v: 0.04 }); },
  wail(S) { if (!S.allow('wail', 2, 200)) return; S.tone({ type: 'sawtooth', f: 440, f2: 220, dur: 0.6, v: 0.06, lp: 1400, verb: 0.6 }); S.tone({ type: 'sawtooth', f: 445, f2: 210, dur: 0.6, v: 0.05, lp: 1200, verb: 0.6 }); S.hiss({ f: 1200, f2: 300, dur: 0.5, v: 0.08, q: 6 }); },
  zap(S) { if (!S.allow('zap', 3, 80)) return; for (let i = 0; i < 3; i++) S.tone({ type: 'square', f: 1200 * vr(0.3), f2: 200, dur: 0.06, v: 0.03, delay: i * 0.025, lp: 4000 }); S.hiss({ f: 3000, dur: 0.1, v: 0.06, q: 3 }); },
  candle(S) { if (!S.allow('candle', 3, 100)) return; S.hiss({ f: 800, f2: 120, dur: 0.4, v: 0.22, ft: 'lowpass' }); S.tone({ type: 'sine', f: 200, f2: 60, dur: 0.3, v: 0.2 }); },
  bell(S) { const f = 196; [1, 2.4, 3.01, 4.2, 5.4].forEach((m, i) => S.tone({ type: 'sine', f: f * m, dur: 2.2 / (1 + i * 0.4), v: 0.12 / (1 + i * 0.5), verb: 0.8 })); S.hiss({ f: 400, f2: 60, dur: 0.4, v: 0.2, ft: 'lowpass' }); },
  needle(S) { if (!S.allow('needle', 4, 60)) return; S.tone({ type: 'sine', f: 2400, f2: 600, dur: 0.12, v: 0.05 }); S.hiss({ f: 300, f2: 80, dur: 0.15, v: 0.12, ft: 'lowpass' }); },
  crow(S) { if (!S.allow('crow', 2, 150)) return; S.tone({ type: 'sawtooth', f: 900, f2: 600, dur: 0.12, v: 0.03, lp: 2000 }); },
  moth(S) { if (!S.allow('moth', 2, 120)) return; S.hiss({ f: 2500, dur: 0.06, v: 0.04, q: 5 }); },
  break(S) { if (!S.allow('break', 3, 60)) return; S.hiss({ f: 2600, f2: 600, dur: 0.2, v: 0.18, q: 1.2 }); for (let i = 0; i < 3; i++) S.tone({ type: 'triangle', f: 1800 * vr(0.3), dur: 0.05, v: 0.04, delay: i * 0.03 }); },
  chest(S) { S.tone({ type: 'sine', f: 110, f2: 80, dur: 0.5, v: 0.3 }); S.hiss({ f: 300, dur: 0.4, v: 0.15, ft: 'lowpass' }); },
  chestOpen(S) {
    const n = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    n.forEach((f, i) => S.tone({ type: 'triangle', f, dur: 0.6, v: 0.08, delay: i * 0.07, verb: 0.6 }));
    S.hiss({ f: 7000, f2: 3000, dur: 1.2, v: 0.06, ft: 'highpass', verb: 0.6, delay: 0.3 });
  },
  tick(S, p) { S.tone({ type: 'square', f: 1600 * (p.pitch || 1), dur: 0.03, v: 0.03, lp: 5000 }); },
  bomb(S) { S.hiss({ f: 3000, f2: 60, dur: 1.4, v: 0.4, ft: 'lowpass' }); S.tone({ type: 'sine', f: 90, f2: 25, dur: 1.2, v: 0.5 }); S.tone({ type: 'sawtooth', f: 220, f2: 40, dur: 0.8, v: 0.1, lp: 800, verb: 0.8 }); },
  freeze(S) { [1760, 2093, 2637, 3136].forEach((f, i) => S.tone({ type: 'sine', f, dur: 0.6, v: 0.05, delay: i * 0.04, verb: 0.8 })); S.hiss({ f: 6000, f2: 9000, dur: 0.6, v: 0.08, ft: 'highpass' }); },
  magnet(S) { S.tone({ type: 'sine', f: 200, f2: 1600, dur: 0.6, v: 0.12, slide: 0.6, verb: 0.5 }); S.tone({ type: 'triangle', f: 203, f2: 1610, dur: 0.6, v: 0.06, slide: 0.6 }); },
  bossRoar(S) {
    S.tone({ type: 'sawtooth', f: 90, f2: 45, dur: 1.6, v: 0.25, lp: 700, a: 0.1, verb: 0.7 });
    S.tone({ type: 'sawtooth', f: 93, f2: 42, dur: 1.6, v: 0.2, lp: 600, a: 0.1 });
    S.tone({ type: 'square', f: 46, f2: 30, dur: 1.4, v: 0.15, lp: 200, a: 0.1 });
    S.hiss({ f: 900, f2: 200, dur: 1.4, v: 0.25, q: 2, a: 0.1, verb: 0.6 });
  },
  bossHit(S) { if (!S.allow('bosshit', 3, 70)) return; S.tone({ type: 'sine', f: 110 * vr(0.1), f2: 60, dur: 0.12, v: 0.2 }); S.hiss({ f: 1200, dur: 0.06, v: 0.08, q: 2 }); },
  bossDie(S) {
    S.hiss({ f: 2000, f2: 40, dur: 2.5, v: 0.4, ft: 'lowpass', verb: 0.8 });
    S.tone({ type: 'sine', f: 120, f2: 20, dur: 2.5, v: 0.5 });
    [587.33, 698.46, 880, 1174.66].forEach((f, i) => S.tone({ type: 'triangle', f, dur: 2.5, v: 0.07, delay: 0.6 + i * 0.12, verb: 1 }));
  },
  slam(S) { if (!S.allow('slam', 2, 100)) return; S.tone({ type: 'sine', f: 80, f2: 30, dur: 0.5, v: 0.45 }); S.hiss({ f: 600, f2: 80, dur: 0.45, v: 0.3, ft: 'lowpass' }); },
  charge(S) { S.tone({ type: 'sawtooth', f: 100, f2: 400, dur: 0.6, v: 0.06, lp: 1500, slide: 0.6 }); },
  laser(S) { S.tone({ type: 'sawtooth', f: 120, dur: 1.0, v: 0.1, lp: 900, a: 0.05 }); S.tone({ type: 'square', f: 241, dur: 1.0, v: 0.04, lp: 1200, a: 0.05 }); S.hiss({ f: 2500, dur: 1.0, v: 0.08, q: 2, a: 0.05 }); },
  whisper(S) { if (!S.allow('whisper', 1, 1500)) return; S.hiss({ f: 2400, f2: 900, dur: 1.2, v: 0.05, q: 9 }); S.tone({ type: 'sine', f: 587, f2: 554, dur: 1.4, v: 0.03, verb: 1 }); },
  tick(S) { if (!S.allow('tick', 3, 60)) return; S.hiss({ f: 3800, dur: 0.03, v: 0.18, q: 4 }); S.tone({ type: 'square', f: 1800, dur: 0.03, v: 0.02, lp: 4000 }); },
  musicbox(S) { if (!S.allow('mbox', 3, 90)) return; const n = [1174.66, 1396.91, 1760, 1318.51, 1046.5]; S.tone({ type: 'sine', f: n[Math.floor(Math.random() * n.length)], dur: 0.9, v: 0.06, verb: 0.9 }); S.tone({ type: 'triangle', f: 2349.3, dur: 0.3, v: 0.015, verb: 0.9 }); },
  pour(S) { if (!S.allow('pour', 2, 200)) return; S.hiss({ f: 900, f2: 2600, dur: 0.5, v: 0.12, q: 2 }); S.tone({ type: 'sine', f: 140, f2: 70, dur: 0.4, v: 0.08 }); },
  teleport(S) { if (!S.allow('tp', 2, 150)) return; S.tone({ type: 'sine', f: 1400, f2: 200, dur: 0.25, v: 0.07, verb: 0.5 }); },
  spawnElite(S) { S.tone({ type: 'sawtooth', f: 140, f2: 70, dur: 0.8, v: 0.12, lp: 800, verb: 0.6 }); S.tone({ type: 'sine', f: 1046, dur: 0.6, v: 0.04, verb: 0.8 }); },
  heartbeat(S) { S.tone({ type: 'sine', f: 60, f2: 40, dur: 0.15, v: 0.35 }); S.tone({ type: 'sine', f: 55, f2: 38, dur: 0.15, v: 0.25, delay: 0.2 }); },
  uiHover(S) { if (!S.allow('uih', 2, 40)) return; S.tone({ type: 'sine', f: 1200, dur: 0.04, v: 0.04 }); },
  uiClick(S) { S.tone({ type: 'triangle', f: 660, f2: 990, dur: 0.08, v: 0.1 }); S.tone({ type: 'sine', f: 1320, dur: 0.15, v: 0.04, delay: 0.04, verb: 0.3 }); },
  uiBack(S) { S.tone({ type: 'triangle', f: 660, f2: 330, dur: 0.1, v: 0.08 }); },
  deny(S) { S.tone({ type: 'square', f: 140, dur: 0.12, v: 0.06, lp: 900 }); S.tone({ type: 'square', f: 110, dur: 0.14, v: 0.06, lp: 900, delay: 0.1 }); },
  buy(S) { SFX.coin(S); S.tone({ type: 'triangle', f: 784, dur: 0.3, v: 0.08, delay: 0.08, verb: 0.4 }); S.tone({ type: 'triangle', f: 1175, dur: 0.4, v: 0.07, delay: 0.14, verb: 0.4 }); },
  unlock(S) { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => S.tone({ type: 'triangle', f, dur: 1, v: 0.09, delay: i * 0.09, verb: 0.8 })); },
  gameOver(S) { [293.66, 277.18, 261.63, 220].forEach((f, i) => S.tone({ type: 'sawtooth', f, dur: 1.1, v: 0.08, delay: i * 0.45, lp: 900, verb: 0.9 })); S.tone({ type: 'sine', f: 73.4, dur: 3, v: 0.3, a: 0.1 }); },
  victory(S) { const n = [293.66, 440, 587.33, 698.46, 880, 1174.66]; n.forEach((f, i) => { S.tone({ type: 'triangle', f, dur: 2, v: 0.08, delay: i * 0.15, verb: 1 }); }); SFX.bell(S); },
  wave(S) { S.tone({ type: 'sine', f: 146.8, dur: 1.4, v: 0.15, verb: 0.9, a: 0.05 }); S.tone({ type: 'sine', f: 220, dur: 1.4, v: 0.08, verb: 0.9, a: 0.05, delay: 0.1 }); },
  type(S) { if (!S.allow('type', 1, 30)) return; S.tone({ type: 'square', f: 900 * vr(0.2), dur: 0.02, v: 0.015, lp: 3000 }); },
};

/* ---- Music: gothic waltz (3/4) in D harmonic minor, lookahead scheduler ---- */
const Music = {
  mode: 'none', next: 0, step: 0, bar: 0, timer: null, intensity: 0, out: null, lowHp: false,
  chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52], [50, 53, 57], [41, 45, 48], [43, 46, 50], [45, 49, 52]], // Dm Bb Gm A Dm F Gm A
  scale: [62, 64, 65, 67, 69, 70, 73, 74, 76, 77, 79, 81],
  melIdx: 4,
  init() {
    const c = Sound.ctx; this.out = c.createGain(); this.out.gain.value = 1; this.out.connect(Sound.musicBus);
    this.next = c.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 50);
  },
  set(mode) { if (mode === this.mode) return; this.mode = mode; this.bar = 0; this.step = 0; },
  mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  bpm() { return this.mode === 'boss' ? 150 : this.mode === 'play' ? 126 : this.mode === 'menu' ? 96 : 90; },
  schedule() {
    const c = Sound.ctx; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime - 0.2) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.15) {
      if (this.mode !== 'none') this.playStep(this.next);
      const spb = 60 / this.bpm() / 2; // eighth notes
      this.next += spb;
      this.step++;
      if (this.step >= 6) { this.step = 0; this.bar++; }
    }
  },
  note(t, f, dur, type, v, opt) {
    const c = Sound.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    if (opt && opt.detune) o.detune.value = opt.detune;
    const a = (opt && opt.a) || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o;
    if (opt && opt.lp) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = opt.lp; n.connect(f2); n = f2; }
    n.connect(g); g.connect(this.out);
    if (opt && opt.verb) { const s = c.createGain(); s.gain.value = opt.verb; g.connect(s); s.connect(Sound.verbSend); }
    o.start(t); o.stop(t + dur + 0.05);
  },
  kick(t, v) {
    const c = Sound.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.35);
  },
  tick(t, v) {
    const c = Sound.ctx, s = c.createBufferSource(); s.buffer = Sound.noise;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + 0.06);
  },
  playStep(t) {
    const ch = this.chords[this.bar % 8], st = this.step, spb = 60 / this.bpm() / 2;
    const mode = this.mode, inten = mode === 'boss' ? 1 : this.intensity;
    // organ pad on bar start
    if (st === 0) {
      for (const m of ch) {
        this.note(t, this.mtof(m), spb * 6.2, 'triangle', 0.028, { a: 0.25, verb: 0.6, lp: 1400 });
        this.note(t, this.mtof(m + 12), spb * 6.2, 'sine', 0.014, { a: 0.3, detune: 6, verb: 0.6 });
      }
      this.note(t, this.mtof(ch[0] - 24), spb * 5.5, 'sawtooth', mode === 'menu' ? 0.03 : 0.045, { a: 0.02, lp: 260 });
    }
    // waltz: bass on 1, chord stabs on 3 and 5 (eighths)
    if (mode !== 'menu' && (st === 2 || st === 4)) {
      for (const m of ch) this.note(t, this.mtof(m + 12), spb * 0.9, 'square', 0.009 + inten * 0.006, { lp: 1600 });
    }
    // music-box melody
    const play = mode === 'menu' ? (st % 2 === 0 || Math.random() < 0.2) : (Math.random() < 0.55 + inten * 0.3);
    if (play) {
      let target;
      if (st === 0) { // chord tone
        const opts = this.scale.map((m, i) => i).filter(i => ch.some(cm => (this.scale[i] - cm) % 12 === 0));
        target = opts.reduce((b, i) => Math.abs(i - this.melIdx) < Math.abs(b - this.melIdx) ? i : b, opts[0]);
      } else target = clamp(this.melIdx + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.25 ? 2 : 1), 0, this.scale.length - 1);
      this.melIdx = target;
      const f = this.mtof(this.scale[target] + 12);
      this.note(t, f, spb * 3, 'sine', 0.035, { verb: 0.8 });
      this.note(t, f * 4, spb * 1.2, 'sine', 0.006, { verb: 0.6 });
    }
    // intensity layer: heartbeat kick + ticks
    if (mode === 'play' || mode === 'boss') {
      if (st === 0) this.kick(t, 0.22 + inten * 0.2);
      if (inten > 0.35 && st === 3) this.kick(t, 0.12 + inten * 0.12);
      if (inten > 0.2) this.tick(t, 0.01 + inten * 0.025 * (st % 2 === 0 ? 1 : 0.5));
      if (mode === 'boss' && st % 2 === 1) this.note(t, this.mtof(ch[0] - 12), spb * 0.8, 'sawtooth', 0.03, { lp: 500 });
    }
  },
};
