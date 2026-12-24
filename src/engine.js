'use strict';
/* =========================================================================
   ENGINE — math, RNG, screen scaling, input (keyboard/mouse/gamepad),
   pools, spatial hash, save storage.
   ========================================================================= */
let W = 1920, H = 1080; // the logical screen; Screen.resize() changes it on phones
const TAU = Math.PI * 2, DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const angTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const Ease = {
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inCubic: t => t * t * t,
  outQuad: t => 1 - (1 - t) * (1 - t),
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1,
};

// ---- seeded RNG: gameplay stream (G) and visual-only stream (V) ----
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const RNG = {
  g: mulberry32((Date.now() ^ 0x5f3759df) >>> 0),
  v: mulberry32((Date.now() * 7 ^ 0x1234567) >>> 0),
  seed(s) { this.g = mulberry32(s >>> 0); },
};
function R(a, b) { return b === undefined ? RNG.g() * (a === undefined ? 1 : a) : a + RNG.g() * (b - a); }
function RI(a, b) { return Math.floor(R(a, b + 1)); }
function V(a, b) { return b === undefined ? RNG.v() * (a === undefined ? 1 : a) : a + RNG.v() * (b - a); }
function pick(arr) { return arr[Math.floor(RNG.g() * arr.length)]; }
function vpick(arr) { return arr[Math.floor(RNG.v() * arr.length)]; }
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(RNG.g() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
function weighted(list, wf) {
  let tot = 0; for (const it of list) tot += wf(it);
  if (tot <= 0) return list[0];
  let r = RNG.g() * tot;
  for (const it of list) { r -= wf(it); if (r <= 0) return it; }
  return list[list.length - 1];
}

// ---- Screen: fixed logical 1920x1080, letterboxed, DPR aware ----
// Phones get a compact screen instead: 720 units tall and as wide as the phone, so
// text and buttons come out about 1.5x bigger. Held upright, a phone gets the game
// drawn sideways, so it plays even with rotation lock on.
const PHONE_MAX = 560; // shortest side in CSS px that still counts as a phone
const Screen = {
  canvas: null, ctx: null, scale: 1, ox: 0, oy: 0, dpr: 1, px: 1,
  touch: false, compact: false, rot: false, quality: 1, slowN: 0,
  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    if (this.touch) Input.lastDevice = 'touch';
    window.addEventListener('resize', () => this.resize());
    // some phones report the old size until the turn has finished
    window.addEventListener('orientationchange', () => { Touch.clear(); setTimeout(() => this.resize(), 100); setTimeout(() => this.resize(), 500); });
    this.resize();
  },
  sawTouch() {
    if (this.touch) return;
    if (Math.min(window.innerWidth, window.innerHeight) < PHONE_MAX) { this.touch = true; this.resize(); }
  },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    const cw = Math.max(1, window.innerWidth), ch = Math.max(1, window.innerHeight);
    this.compact = this.touch && Math.min(cw, ch) < PHONE_MAX;
    this.rot = this.compact && ch > cw;
    const iw = this.rot ? ch : cw, ih = this.rot ? cw : ch;
    H = this.compact ? 720 : 1080;
    W = this.compact ? Math.round(clamp(H * iw / ih, 1280, 1728)) : 1920;
    ZOOM = this.compact ? ZOOM_FULL * W / 1920 * 0.94 : ZOOM_FULL;
    this.dpr = dpr;
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    this.canvas.style.width = cw + 'px';
    this.canvas.style.height = ch + 'px';
    this.cw = cw;
    this.scale = Math.min(iw / W, ih / H);
    this.ox = (iw - W * this.scale) / 2;
    this.oy = (ih - H * this.scale) / 2;
    this.px = this.scale * dpr;
  },
  // touch devices that cannot keep up draw at a lower resolution
  watchFps(fps) {
    if (!this.touch || this.quality <= 0.5) return;
    this.slowN = fps < 42 ? this.slowN + 1 : 0;
    if (this.slowN >= 4) { this.slowN = 0; this.quality = Math.max(0.5, this.quality * 0.8); this.resize(); }
  },
  begin() {
    const c = this.ctx, p = this.px, ox = this.ox * this.dpr, oy = this.oy * this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#000';
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.rot) c.setTransform(0, p, -p, 0, this.canvas.width - oy, ox);
    else c.setTransform(p, 0, 0, p, ox, oy);
    c.save();
    c.beginPath(); c.rect(0, 0, W, H); c.clip();
  },
  end() { this.ctx.restore(); },
  toLogical(px, py) {
    if (this.rot) { const x = py; py = this.cw - px; px = x; }
    return [(px - this.ox) / this.scale, (py - this.oy) / this.scale];
  },
};

// ---- Input ----
const DEFAULT_BINDS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  dash: ['Space', 'ShiftLeft', 'ShiftRight'], pause: ['Escape', 'KeyP'], confirm: ['Enter', 'NumpadEnter', 'Space'],
  back: ['Escape', 'Backspace'],
};
const Input = {
  down: Object.create(null), pressed: Object.create(null),
  binds: JSON.parse(JSON.stringify(DEFAULT_BINDS)),
  mouse: { x: W / 2, y: H / 2, down: false, pressed: false, released: false, rpressed: false, lastMove: -99, wheel: 0 },
  lastDevice: 'kb', anyPressed: false, capture: null,
  gp: { connected: false, index: -1, id: '', lx: 0, ly: 0, rx: 0, ry: 0, btn: [], prev: [], pressed: [], held: [] },
  padEvents: [], rumbleUntil: 0, rumbleMag: 0,
  init(canvas) {
    window.addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); this.capture(e.code); this.capture = null; return; }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
      if (!e.repeat) { this.down[e.code] = true; this.pressed[e.code] = true; this.anyPressed = true; }
      this.lastDevice = 'kb';
    });
    window.addEventListener('keyup', e => { this.down[e.code] = false; });
    window.addEventListener('blur', () => this.clear());
    const pos = e => { const p = Screen.toLogical(e.clientX, e.clientY); this.mouse.x = p[0]; this.mouse.y = p[1]; };
    canvas.addEventListener('mousemove', e => { pos(e); this.mouse.lastMove = performance.now() / 1000; this.lastDevice = 'mouse'; });
    canvas.addEventListener('mousedown', e => {
      pos(e);
      if (e.button === 0) { this.mouse.down = true; this.mouse.pressed = true; }
      if (e.button === 2) this.mouse.rpressed = true;
      this.anyPressed = true; this.lastDevice = 'mouse';
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) { this.mouse.down = false; this.mouse.released = true; } });
    // controller hot-plug: queued and handled by the main loop (toast, auto-pause)
    window.addEventListener('gamepadconnected', e => { this.padEvents.push({ on: true, id: e.gamepad.id }); this.lastDevice = 'pad'; });
    window.addEventListener('gamepaddisconnected', e => { this.padEvents.push({ on: false, id: e.gamepad.id }); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    Touch.init(canvas);
  },
  clear() {
    for (const k in this.down) this.down[k] = false;
    this.mouse.down = false;
    Touch.clear();
  },
  key(code) { return !!this.down[code]; },
  keyP(code) { return !!this.pressed[code]; },
  act(name) { const b = this.binds[name]; for (let i = 0; i < b.length; i++) if (this.down[b[i]]) return true; return false; },
  actP(name) { const b = this.binds[name]; for (let i = 0; i < b.length; i++) if (this.pressed[b[i]]) return true; return false; },
  gpP(i) { return !!this.gp.pressed[i]; },
  // movement vector (normalized), keyboard + left stick + thumbstick
  move() {
    let x = (this.act('right') ? 1 : 0) - (this.act('left') ? 1 : 0);
    let y = (this.act('down') ? 1 : 0) - (this.act('up') ? 1 : 0);
    if (this.gp.connected) {
      const gx = this.gp.lx, gy = this.gp.ly, m = Math.hypot(gx, gy);
      if (m > 0.2) { const s = Math.min(1, (m - 0.2) / 0.8) / m; x += gx * s; y += gy * s; }
      if (this.gp.btn[14]) x -= 1; if (this.gp.btn[15]) x += 1; if (this.gp.btn[12]) y -= 1; if (this.gp.btn[13]) y += 1;
    }
    const tm = Touch.move(); x += tm[0]; y += tm[1];
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return [x, y];
  },
  pollGamepad() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    let g = null;
    for (let i = 0; i < gps.length; i++) if (gps[i] && gps[i].connected) { g = gps[i]; break; }
    const gp = this.gp;
    gp.prev = gp.btn; gp.btn = []; gp.pressed = [];
    if (!g) { gp.connected = false; gp.index = -1; if (this.lastDevice === 'pad') this.lastDevice = Screen.touch ? 'touch' : 'kb'; return; }
    gp.connected = true; gp.index = g.index; gp.id = g.id;
    gp.lx = g.axes[0] || 0; gp.ly = g.axes[1] || 0; gp.rx = g.axes[2] || 0; gp.ry = g.axes[3] || 0;
    for (let i = 0; i < g.buttons.length; i++) {
      gp.btn[i] = g.buttons[i].pressed;
      if (gp.btn[i] && !gp.prev[i]) { gp.pressed[i] = true; this.lastDevice = 'pad'; this.anyPressed = true; }
      // held d-pad repeats in menus after a short delay
      if (gp.btn[i] && i >= 12 && i <= 15) { gp.held[i] = (gp.held[i] || 0) + 1; if (gp.held[i] > 24 && (gp.held[i] - 24) % 7 === 0) gp.pressed[i] = true; }
      else gp.held[i] = 0;
    }
    if (Math.hypot(gp.lx, gp.ly) > 0.4 || Math.hypot(gp.rx, gp.ry) > 0.5) this.lastDevice = 'pad';
  },
  usingPad() { return this.gp.connected && this.lastDevice === 'pad'; },
  usingTouch() { return this.lastDevice === 'touch'; },
  // dual-motor rumble; weaker requests never cut off a stronger one that is still playing
  rumble(strong, weak, ms) {
    try {
      if (!Save.data.settings.rumble) return;
      // phones that can vibrate only buzz for the big moments
      if (this.usingTouch()) { if (strong >= 0.4 && navigator.vibrate) navigator.vibrate(Math.min(ms, 300) * 0.5); return; }
      if (!this.gp.connected) return;
      const now = performance.now();
      if (now < this.rumbleUntil && Math.max(strong, weak) < this.rumbleMag) return;
      const g = navigator.getGamepads()[this.gp.index], va = g && g.vibrationActuator;
      if (!va || !va.playEffect) return;
      this.rumbleUntil = now + ms; this.rumbleMag = Math.max(strong, weak);
      const r = va.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) });
      if (r && r.catch) r.catch(() => { });
    } catch (e) { }
  },
  // menu-level semantic presses
  navUp() { return this.keyP('ArrowUp') || this.keyP('KeyW') || this.gpP(12) || this.stickEdge('up'); },
  navDown() { return this.keyP('ArrowDown') || this.keyP('KeyS') || this.gpP(13) || this.stickEdge('down'); },
  navLeft() { return this.keyP('ArrowLeft') || this.keyP('KeyA') || this.gpP(14) || this.stickEdge('left'); },
  navRight() { return this.keyP('ArrowRight') || this.keyP('KeyD') || this.gpP(15) || this.stickEdge('right'); },
  confirmP() { return this.keyP('Enter') || this.keyP('NumpadEnter') || this.keyP('Space') || this.gpP(0); },
  backP() { return this.keyP('Escape') || this.keyP('Backspace') || this.gpP(1) || this.mouse.rpressed; },
  pauseP() { return this.actP('pause') || this.gpP(9); },
  _stick: { up: false, down: false, left: false, right: false }, _stickNow: {}, _stickHeld: { up: 0, down: 0, left: 0, right: 0 },
  updateStickEdges() {
    const gp = this.gp, s = this._stick, n = this._stickNow, h = this._stickHeld;
    const st = { up: gp.ly < -0.6, down: gp.ly > 0.6, left: gp.lx < -0.6, right: gp.lx > 0.6 };
    for (const k in st) {
      n[k] = st[k] && !s[k]; s[k] = st[k];
      h[k] = st[k] ? h[k] + 1 : 0;
      if (h[k] > 24 && (h[k] - 24) % 7 === 0) n[k] = true;
    }
  },
  stickEdge(d) { return !!this._stickNow[d]; },
  endFrame() {
    for (const k in this.pressed) delete this.pressed[k];
    this.mouse.pressed = false; this.mouse.released = false; this.mouse.rpressed = false; this.mouse.wheel = 0;
    this.anyPressed = false;
    Touch.endFrame();
    for (const k in this._stickNow) this._stickNow[k] = false;
  },
};

// ---- Generic object pool ----
class Pool {
  constructor(make, size) { this.items = []; this.free = []; this.make = make; for (let i = 0; i < size; i++) this.free.push(make()); }
  get() { const o = this.free.length ? this.free.pop() : this.make(); this.items.push(o); return o; }
  // call during iteration from the end: releases index i (swap remove)
  release(i) { const o = this.items[i]; const last = this.items.pop(); if (i < this.items.length) this.items[i] = last; this.free.push(o); }
  clear() { while (this.items.length) this.free.push(this.items.pop()); }
}

// ---- Spatial hash for enemies ----
const Grid = {
  cell: 96, cols: 0, rows: 0, cells: [], w: 0, h: 0,
  reset(w, h) {
    this.w = w; this.h = h;
    this.cols = Math.ceil(w / this.cell) + 2; this.rows = Math.ceil(h / this.cell) + 2;
    this.cells = new Array(this.cols * this.rows);
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = [];
  },
  clear() { for (let i = 0; i < this.cells.length; i++) this.cells[i].length = 0; },
  idx(x, y) {
    const cx = clamp(Math.floor(x / this.cell) + 1, 0, this.cols - 1), cy = clamp(Math.floor(y / this.cell) + 1, 0, this.rows - 1);
    return cy * this.cols + cx;
  },
  insert(e) { this.cells[this.idx(e.x, e.y)].push(e); },
  // calls fn(e) for enemies in cells overlapping circle
  query(x, y, r, fn) {
    const c = this.cell;
    const x0 = clamp(Math.floor((x - r) / c) + 1, 0, this.cols - 1), x1 = clamp(Math.floor((x + r) / c) + 1, 0, this.cols - 1);
    const y0 = clamp(Math.floor((y - r) / c) + 1, 0, this.rows - 1), y1 = clamp(Math.floor((y + r) / c) + 1, 0, this.rows - 1);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const cell = this.cells[cy * this.cols + cx];
      for (let i = 0; i < cell.length; i++) if (fn(cell[i]) === true) return;
    }
  },
};

// ---- Save (versioned, defensive) ----
const SAVE_KEY = 'lastwick_save_v1';
function defaultSave() {
  return {
    v: 1, coins: 0, meta: {},
    unlocks: { moth: false, sexton: false, hush: false, endless: false, hard: false, crown: false },
    weaponsUnlocked: { crows: false, needles: false, bell: false, ichor: false },
    stats: { kills: 0, runs: 0, deaths: 0, wins: 0, hardWins: 0, bestChapter: 0, bestEndless: 0, bestLevel: 0, bossKills: 0, coinsEarned: 0, playTime: 0, chests: 0, hardBest: 0 },
    settings: { master: 0.8, music: 0.5, sfx: 0.8, shake: 1, camFollow: true, reduceFx: false, colorblind: false, aim: 'auto', dmgNums: true, binds: null, rumble: true },
    seen: {}, run: null, aimV2: false, seenTutorial: false, hardSelected: false, wearCrown: false, lastChar: 'wick',
  };
}
// ---- Accounts (profiles) ----
// Each account on this device keeps its own save under its own localStorage key.
// The first account always uses the original key (SAVE_KEY), so progress from
// before accounts existed simply becomes that account: nothing is moved or reset.
// Transfer codes carry a whole save to another browser or computer.
const PROFILES_KEY = 'lastwick_profiles';
const PROFILE_MAX = 8;
const Profiles = {
  idx: null,
  init() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(PROFILES_KEY) || 'null'); } catch (e) { d = null; }
    const valid = d && typeof d === 'object' && Array.isArray(d.list) && d.list.length &&
      d.list.every(p => p && typeof p.id === 'string' && typeof p.key === 'string' && typeof p.name === 'string');
    if (!valid) d = { v: 1, active: 'main', list: [{ id: 'main', name: 'Player 1', key: SAVE_KEY, created: Date.now() }] };
    if (!d.list.find(p => p.key === SAVE_KEY)) d.list.unshift({ id: 'main', name: 'Player 1', key: SAVE_KEY, created: Date.now() });
    if (!d.list.find(p => p.id === d.active)) d.active = d.list[0].id;
    this.idx = d; this.write();
  },
  write() { try { localStorage.setItem(PROFILES_KEY, JSON.stringify(this.idx)); } catch (e) { } },
  list() { return this.idx.list; },
  current() { return this.idx.list.find(p => p.id === this.idx.active) || this.idx.list[0]; },
  get(id) { return this.idx.list.find(p => p.id === id); },
  cleanName(name, fallback) { name = String(name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 20); return name || fallback; },
  full() { return this.idx.list.length >= PROFILE_MAX; },
  // read another account's save without switching to it (for the account list)
  peek(id) {
    const p = this.get(id); if (!p) return null;
    if (p.id === this.idx.active) return Save.data;
    try { const d = JSON.parse(localStorage.getItem(p.key) || 'null'); return d && d.v === 1 ? d : null; } catch (e) { return null; }
  },
  // copyData: a save object to start the account with (e.g. this device's progress), or null for a fresh start
  create(name, copyData) {
    if (this.full()) return null;
    const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    const p = { id, name: this.cleanName(name, 'Player ' + (this.idx.list.length + 1)), key: SAVE_KEY + '_' + id, created: Date.now() };
    // a fresh account still keeps this device's settings (shake, camera, volume, keys)
    if (!copyData) { copyData = defaultSave(); copyData.aimV2 = true; copyData.settings = JSON.parse(JSON.stringify(Save.data.settings)); }
    try { localStorage.setItem(p.key, JSON.stringify(copyData)); } catch (e) { return null; }
    this.idx.list.push(p); this.write();
    return id;
  },
  rename(id, name) { const p = this.get(id); if (p) { p.name = this.cleanName(name, p.name); this.write(); } },
  switchTo(id) {
    const p = this.get(id); if (!p || id === this.idx.active) return false;
    Save.write();
    this.idx.active = id; this.write();
    Save.load();
    return true;
  },
  // only an account you are not using can be removed, and never the last one
  remove(id) {
    const p = this.get(id); if (!p || id === this.idx.active || this.idx.list.length < 2) return false;
    try { localStorage.removeItem(p.key); } catch (e) { }
    this.idx.list = this.idx.list.filter(q => q !== p); this.write();
    return true;
  },
  // transfer codes: LW1.<base64 json>.<checksum>
  hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); },
  exportCode() {
    const json = JSON.stringify({ n: this.current().name, s: Save.data });
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'LW1.' + b64 + '.' + this.hash(b64);
  },
  // returns { name, save } or { error }
  parseCode(code) {
    code = String(code || '').replace(/\s+/g, '');
    const m = /^LW1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(code);
    if (!m) return { error: 'That does not look like a Last Wick transfer code.' };
    if (this.hash(m[1]) !== m[2]) return { error: 'The code is incomplete or was changed. Copy the whole code again.' };
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
      if (!d || !d.s || typeof d.s !== 'object' || d.s.v !== 1) return { error: 'This code is from an unknown version of the game.' };
      return { name: this.cleanName(d.n, 'Imported'), save: d.s };
    } catch (e) { return { error: 'The code could not be read. Copy the whole code again.' }; }
  },
};

const Save = {
  data: defaultSave(), ok: true, key: SAVE_KEY,
  load() {
    this.data = defaultSave();
    try { if (!Profiles.idx) Profiles.init(); this.key = Profiles.current().key; } catch (e) { this.key = SAVE_KEY; }
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) {
        let d = null;
        try { d = JSON.parse(raw); } catch (e) { try { localStorage.setItem(this.key + '_unreadable_' + Date.now(), raw); } catch (e2) { } }
        if (d && typeof d === 'object' && d.v === 1) {
          this.data = this.merge(defaultSave(), d);
          // players who had turned shake off before the separate camera option existed
          // wanted a still screen: keep the camera still for them too
          if (d.settings && d.settings.camFollow === undefined && d.settings.shake === 0) this.data.settings.camFollow = false;
        }
      }
    } catch (e) { this.ok = false; }
    // v2: auto-fire at the nearest foe is the default aim; move older saves over once
    if (!this.data.aimV2) { this.data.aimV2 = true; this.data.settings.aim = 'auto'; this.write(); }
    this.applyBinds();
  },
  merge(base, d) {
    for (const k in base) {
      if (!(k in d)) continue;
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        if (d[k] && typeof d[k] === 'object') base[k] = this.merge(base[k], d[k]);
      } else if (base[k] === null || typeof base[k] === typeof d[k]) base[k] = d[k];
    }
    // keep extra keys of meta (dynamic)
    if (d.meta && typeof d.meta === 'object') for (const k in d.meta) if (typeof d.meta[k] === 'number') base.meta[k] = d.meta[k];
    if (d.settings && d.settings.binds && typeof d.settings.binds === 'object') base.settings.binds = d.settings.binds;
    if (d.seen && typeof d.seen === 'object') for (const k in d.seen) if (d.seen[k] === true) base.seen[k] = true;
    return base;
  },
  write() {
    try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) { this.ok = false; }
  },
  reset() { const s = this.data.settings; this.data = defaultSave(); this.data.settings = s; this.write(); },
  applyBinds() {
    Input.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS));
    const b = this.data.settings.binds;
    if (b) for (const k of ['up', 'down', 'left', 'right', 'dash']) if (typeof b[k] === 'string') Input.binds[k][0] = b[k];
  },
};
