'use strict';
/* =========================================================================
   TOUCH — phones and tablets: floating thumbstick, dash and pause buttons,
   taps and drags for menus, scroll areas, fullscreen and the turn-your-phone
   hint. Screen.compact (engine.js) switches the menus to their phone layout.
   ========================================================================= */
const Touch = {
  pts: new Map(), stick: null, dashP: false, pauseP: false, dashFx: 0,
  drag: { on: false, x0: 0, y0: 0, dy: 0 },
  init(canvas) {
    const each = fn => e => { e.preventDefault(); for (const t of e.changedTouches) fn(t); };
    canvas.addEventListener('touchstart', each(t => this.start(t)), { passive: false });
    canvas.addEventListener('touchmove', each(t => this.moveTo(t)), { passive: false });
    canvas.addEventListener('touchend', each(t => this.end(t, false)), { passive: false });
    canvas.addEventListener('touchcancel', each(t => this.end(t, true)), { passive: false });
  },
  playing() { return App.state === 'play' && !App.overlay && !App.next && !!G && !G.dead && !G.won; },
  // on-screen controls are drawn while touch is the device in use
  visible() { return Input.lastDevice === 'touch'; },
  // sizes are set in finger-sized CSS pixels, then converted to game units
  u() { return 1 / Screen.scale; },
  radius() { return 56 * this.u(); },
  dashPos() { const u = this.u(); return { x: W - 88 * u, y: H - 84 * u, r: 44 * u }; },
  pauseRect() { const s = Math.max(76, 44 * this.u()); return { x: W - 20 - s, y: 32, s }; },
  // room the pause button takes from the right side of the HUD
  hudPad() { return this.visible() ? this.pauseRect().s + 16 : 0; },
  start(t) {
    Screen.sawTouch();
    Input.lastDevice = 'touch'; Input.anyPressed = true;
    const [x, y] = Screen.toLogical(t.clientX, t.clientY);
    const p = { role: 'ui', x, y, cx: t.clientX, cy: t.clientY, moved: false };
    this.pts.set(t.identifier, p);
    if (this.playing()) {
      const r = this.pauseRect(), m = 14;
      if (x > r.x - m && y < r.y + r.s + m) { p.role = 'none'; this.pauseP = true; }
      else if (x < W / 2) this.grab(p);
      else { p.role = 'dash'; this.dashP = true; this.dashFx = 1; }
      return;
    }
    Input.mouse.x = x; Input.mouse.y = y; Input.mouse.down = true; Input.mouse.lastMove = performance.now() / 1000;
    this.drag.on = true; this.drag.x0 = x; this.drag.y0 = y; this.drag.dy = 0;
  },
  grab(p) {
    if (this.stick) { p.role = 'none'; return; }
    p.role = 'stick'; p.bx = p.x; p.by = p.y; this.stick = p;
  },
  moveTo(t) {
    const p = this.pts.get(t.identifier); if (!p) return;
    const [x, y] = Screen.toLogical(t.clientX, t.clientY), dy = y - p.y;
    p.x = x; p.y = y;
    // a thumb already resting on the screen when the fight begins takes the stick
    if (p.role === 'ui' && this.playing() && x < W / 2) { this.drag.on = false; Input.mouse.down = false; this.grab(p); }
    if (p.role === 'stick') {
      const dx = x - p.bx, dy2 = y - p.by, d = Math.hypot(dx, dy2), R = this.radius();
      if (d > R) { p.bx = x - dx / d * R; p.by = y - dy2 / d * R; } // the base trails a far thumb, so turning back is instant
    } else if (p.role === 'ui') {
      if (Math.hypot(t.clientX - p.cx, t.clientY - p.cy) > 12) p.moved = true;
      if (p.moved) this.drag.dy += dy;
      Input.mouse.x = x; Input.mouse.y = y;
    }
  },
  end(t, cancelled) {
    const p = this.pts.get(t.identifier); if (!p) return;
    this.pts.delete(t.identifier);
    if (p === this.stick) this.stick = null;
    if (p.role !== 'ui') return;
    Input.mouse.down = false; this.drag.on = false;
    if (cancelled) return;
    Input.mouse.released = true;
    if (!p.moved) { Input.mouse.x = p.x; Input.mouse.y = p.y; Input.mouse.pressed = true; }
    if (App.state === 'boot') this.goFullscreen();
  },
  clear() { this.pts.clear(); this.stick = null; this.drag.on = false; this.drag.dy = 0; },
  endFrame() { this.dashP = false; this.pauseP = false; this.drag.dy = 0; },
  move() {
    const p = this.stick; if (!p) return [0, 0];
    const dx = p.x - p.bx, dy = p.y - p.by, d = Math.hypot(dx, dy), k = d / this.radius();
    if (k < 0.14) return [0, 0];
    const s = Math.min(1, (k - 0.14) / 0.5) / d;
    return [dx * s, dy * s];
  },
  // Android hides its bars and holds landscape; iPhones without this API just skip it
  goFullscreen() {
    if (!Screen.compact || !document.fullscreenEnabled || document.fullscreenElement) return;
    try {
      const r = document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { });
    } catch (e) { }
  },
  draw(c, t) {
    if (!this.visible() || !this.playing()) return;
    const u = this.u(), R = this.radius(), s = this.stick;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // thumbstick: a faint resting spot until a thumb lands anywhere on the left half
    const bx = s ? s.bx : 100 * u, by = s ? s.by : H - 92 * u, kx = s ? s.x : bx, ky = s ? s.y : by;
    c.globalAlpha = s ? 0.5 : 0.28;
    circ(c, bx, by, R); c.fillStyle = 'rgba(20,12,26,0.6)'; c.fill(); c.lineWidth = 3 * u; c.strokeStyle = P.bone; c.stroke();
    c.globalAlpha = s ? 0.85 : 0.4;
    circ(c, kx, ky, 24 * u); c.fillStyle = s ? P.flame : P.bone; c.fill(); c.lineWidth = 3 * u; c.strokeStyle = OUT; c.stroke();
    // dash: the ring refills with the cooldown
    const d = this.dashPos(), k = clamp(1 - G.player.dashCd / 1.25, 0, 1), ready = k >= 1;
    this.dashFx *= 0.85;
    const r = d.r * (1 - this.dashFx * 0.1);
    c.globalAlpha = ready ? 0.8 : 0.5;
    circ(c, d.x, d.y, r); c.fillStyle = 'rgba(46,28,42,0.75)'; c.fill(); c.lineWidth = 4 * u; c.strokeStyle = 'rgba(239,228,207,0.25)'; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.strokeStyle = P.flame; c.stroke();
    c.strokeStyle = ready ? P.flame2 : P.fog; c.lineWidth = 4.5 * u;
    for (const ox of [-9, 3]) { c.beginPath(); c.moveTo(d.x + ox * u, d.y - 17 * u); c.lineTo(d.x + (ox + 9) * u, d.y - 7 * u); c.lineTo(d.x + ox * u, d.y + 3 * u); c.stroke(); }
    txt(c, 'Dash', d.x, d.y + 20 * u, 15 * u, ready ? P.bone : P.fog, { lw: 3 * u });
    // pause
    const q = this.pauseRect();
    c.globalAlpha = 0.85;
    panel(c, q.x, q.y, q.s, q.s, { fill: '#2e2238', r: 16, shadow: false });
    c.fillStyle = P.bone; c.fillRect(q.x + q.s * 0.32, q.y + q.s * 0.28, q.s * 0.12, q.s * 0.44); c.fillRect(q.x + q.s * 0.56, q.y + q.s * 0.28, q.s * 0.12, q.s * 0.44);
    c.restore();
  },
};

/* ---- upright "turn your phone" hint, shown while the game is drawn sideways ---- */
const TurnHint = {
  el: null, t: 0,
  update(dt) {
    this.t = Screen.rot ? this.t + dt : 0;
    const show = Screen.rot && !TextModal.isOpen() && (App.state === 'boot' || this.t < 4);
    if (show && !this.el) {
      const e = this.el = document.createElement('div');
      e.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:40;pointer-events:none;white-space:nowrap;background:#2e1f2a;color:#ffe4a8;border:2px solid #ffaa50;border-radius:14px;padding:10px 18px;font:700 19px ' + FONT_UI.replace(/"/g, "'");
      e.textContent = '↺ Turn your phone sideways'; document.body.appendChild(e);
    } else if (!show && this.el) { this.el.remove(); this.el = null; }
  },
};

/* ---- vertical scroll area for menus: drag, wheel, or follow controller focus.
   Content is laid out in normal screen coordinates; end() takes its bottom edge. ---- */
const Scroll = {
  st: {}, cur: null,
  reset(id) { if (id) delete this.st[id]; else this.st = {}; },
  begin(c, id, x, y, w, h) {
    const s = this.st[id] || (this.st[id] = { y: 0, v: 0, max: 0, held: false }), m = Input.mouse, d = Touch.drag;
    s.box = { x, y, w, h };
    const inBox = (px, py) => px >= x && px <= x + w && py >= y && py <= y + h;
    if (d.on && inBox(d.x0, d.y0)) { s.y -= d.dy; s.v = lerp(s.v, -d.dy, 0.5); }
    else { s.y += s.v; s.v *= 0.93; if (Math.abs(s.v) < 0.2) s.v = 0; }
    if (m.wheel && inBox(m.x, m.y)) s.y += m.wheel * 90;
    s.y = clamp(s.y, 0, s.max);
    this.cur = s; s.my = m.y;
    m.y = inBox(m.x, m.y) ? m.y + s.y : -1e6;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(0, -s.y);
    return s;
  },
  end(c, bottom) {
    const s = this.cur, b = s.box; this.cur = null;
    c.restore(); Input.mouse.y = s.my;
    s.max = Math.max(0, bottom - (b.y + b.h));
    if (s.max > 0) {
      const bh = b.h * b.h / (b.h + s.max), by = b.y + (b.h - bh) * (s.y / s.max);
      rrect(c, b.x + b.w - 8, by, 6, bh, 3); c.fillStyle = 'rgba(255,190,110,0.5)'; c.fill();
    }
  },
  // is a content rectangle on screen right now?
  sees(y, h) { const s = this.cur; return !s || (y + h > s.box.y + s.y && y < s.box.y + s.box.h + s.y); },
};
