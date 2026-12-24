'use strict';
/* =========================================================================
   UI — text, buttons (mouse/keyboard/gamepad focus), panels, HUD.
   ========================================================================= */
const FONT_TITLE = '"Pirata One", "UnifrakturCook", Georgia, serif';
const FONT_UI = '"Grenze", Georgia, "Times New Roman", serif';

function txt(c, s, x, y, size, col, o) {
  o = o || {};
  if (Screen.compact && size < 19) size = 19; // nothing smaller stays readable on a phone
  c.font = `${o.weight || 700} ${size}px ${o.font || FONT_UI}`;
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if (o.outline !== false) { c.lineJoin = 'round'; c.lineWidth = o.lw || Math.max(4, size * 0.16); c.strokeStyle = o.stroke || OUT; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
function wrapText(c, s, maxW, size, font) {
  c.font = `700 ${size}px ${font || FONT_UI}`;
  const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}
function panel(c, x, y, w, h, o) {
  o = o || {};
  c.save();
  if (o.shadow !== false) { rrect(c, x + 6, y + 8, w, h, o.r || 18); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill(); }
  rrect(c, x, y, w, h, o.r || 18); c.fillStyle = o.fill || '#241a2e'; c.fill();
  c.lineWidth = o.lw || 4; c.strokeStyle = o.stroke || OUT; c.stroke();
  if (o.inner !== false) { rrect(c, x + 6, y + 6, w - 12, h - 12, Math.max(4, (o.r || 18) - 6)); c.lineWidth = 2; c.strokeStyle = o.innerCol || 'rgba(255,220,180,0.08)'; c.stroke(); }
  c.restore();
}

const UI = {
  items: [], focus: 0, anim: {}, lockT: 0, prevCount: 0, activated: false,
  begin() { this.items = []; this.activated = false; if (this.lockT > 0) this.lockT -= 1 / 60; },
  reset() { this.focus = 0; this.lockT = 0.18; this.anim = {}; },
  // returns true when activated
  button(c, id, x, y, w, h, label, o) {
    o = o || {};
    const idx = this.items.length;
    const sc = Scroll.cur;
    this.items.push({ id, x, y: sc ? y - sc.y : y, w, h, disabled: o.disabled, sc });
    const m = Input.mouse;
    const inside = m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h && (!o.clip || (m.y >= o.clip[0] && m.y <= o.clip[1]));
    const hover = performance.now() / 1000 - m.lastMove < 0.05 && !(Input.usingTouch() && (sc || o.clip)); // a finger in a list may be about to scroll
    if (inside && (hover || m.pressed) && this.focus !== idx) { this.focus = idx; Sound.play('uiHover'); }
    const foc = this.focus === idx;
    const a = this.anim[id] || (this.anim[id] = { h: 0, p: 0 });
    a.h = lerp(a.h, foc ? 1 : 0, 0.25); a.p *= 0.8;
    let act = false;
    if (this.lockT <= 0 && !this.activated) {
      if (inside && m.pressed) act = true;
      if (foc && Input.confirmP() && !o.noKey) act = true;
      if (o.hotkey && Input.keyP(o.hotkey)) act = true;
      if (o.pad !== undefined && Input.gpP(o.pad)) act = true;
    }
    if (act) {
      if (o.disabled) { Sound.play('deny'); a.p = -0.5; act = false; }
      else { a.p = 1; this.activated = true; if (!o.silent) Sound.play(o.back ? 'uiBack' : 'uiClick'); }
    }
    // draw
    const s = 1 + a.h * 0.05 - a.p * 0.05;
    c.save(); c.translate(x + w / 2, y + h / 2); c.scale(s, s);
    if (o.draw) o.draw(c, w, h, foc, a);
    else {
      const fill = o.disabled ? '#1e1824' : foc ? (o.hot || '#4a2a3e') : (o.fill || '#2e2238');
      panel(c, -w / 2, -h / 2, w, h, { fill, r: o.r || 16, stroke: OUT, innerCol: foc ? 'rgba(255,190,110,0.35)' : undefined });
      if (foc) { c.globalAlpha = 0.5 + Math.sin(performance.now() / 200) * 0.2; rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, (o.r || 16) + 4); c.strokeStyle = o.glow || P.flame; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
      txt(c, label, o.icon ? 18 : 0, 2, o.size || 34, o.disabled ? '#6d6077' : foc ? '#fff1d6' : P.bone, { font: o.font });
      if (o.icon) { c.save(); c.translate(-w / 2 + 40, 0); Icons[o.icon](c, 40, performance.now() / 1000); c.restore(); }
      if (o.sub) txt(c, o.sub, 0, h / 2 - 16, 20, o.disabled ? '#5d5066' : P.fog, { lw: 4 });
    }
    c.restore();
    return act;
  },
  end() {
    const n = this.items.length; if (!n) return;
    if (this.focus >= n) this.focus = n - 1;
    const cur = this.items[this.focus];
    const dir = Input.navUp() ? [0, -1] : Input.navDown() ? [0, 1] : Input.navLeft() ? [-1, 0] : Input.navRight() ? [1, 0] : null;
    if (!dir || !cur) return;
    const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
    let best = -1, bs = 1e9;
    for (let i = 0; i < n; i++) {
      if (i === this.focus) continue;
      const it = this.items[i], ix = it.x + it.w / 2, iy = it.y + it.h / 2, dx = ix - cx, dy = iy - cy;
      const along = dx * dir[0] + dy * dir[1]; if (along <= 4) continue;
      const perp = Math.abs(dx * dir[1] - dy * dir[0]);
      const sc = along + perp * 2.2;
      if (sc < bs) { bs = sc; best = i; }
    }
    if (best < 0) { // wrap around
      let far = -1, fs2 = -1e9;
      for (let i = 0; i < n; i++) { const it = this.items[i], ix = it.x + it.w / 2, iy = it.y + it.h / 2; const along = -((ix - cx) * dir[0] + (iy - cy) * dir[1]); const perp = Math.abs((ix - cx) * dir[1] - (iy - cy) * dir[0]); if (perp < 60 && along > fs2) { fs2 = along; far = i; } }
      best = far >= 0 && far !== this.focus ? far : -1;
    }
    if (best >= 0) {
      this.focus = best; Sound.play('uiHover');
      const it = this.items[best];
      if (it.sc) { const b = it.sc.box; if (it.y < b.y + 12) it.sc.y += it.y - b.y - 12; else if (it.y + it.h > b.y + b.h - 12) it.sc.y += it.y + it.h - b.y - b.h + 12; it.sc.v = 0; }
    }
  },
};

/* ------------------------------- HUD ------------------------------- */
function fmtTime(s) { s = Math.max(0, s | 0); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }
function drawHUD(c, t) {
  const p = G.player, s = G.stats;
  // XP bar
  const xpk = G.xp / G.xpNext;
  G.xpDisp = lerp(G.xpDisp || 0, xpk, 0.2);
  c.fillStyle = OUT; c.fillRect(0, 0, W, 20);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#4b2a8a'); g.addColorStop(1, '#b06bff');
  c.fillStyle = g; c.fillRect(2, 2, (W - 4) * G.xpDisp, 14);
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(2, 2, (W - 4) * G.xpDisp, 4);
  // level badge
  panel(c, 22, 26, 118, 52, { fill: '#2e2238', r: 14 });
  txt(c, 'Lv ' + G.level, 81, 53, 32, P.bone);
  // health
  const hx = 156, hy = 30, hw = 380, hh = 34, hk = clamp(p.hp / s.maxHp, 0, 1);
  G.hpDisp = G.hpDisp === undefined ? hk : lerp(G.hpDisp, hk, 0.08);
  panel(c, hx, hy, hw, hh, { fill: '#1a1020', r: 12, inner: false });
  c.save(); rrect(c, hx + 4, hy + 4, hw - 8, hh - 8, 8); c.clip();
  c.fillStyle = '#f4e7c8'; c.fillRect(hx + 4, hy + 4, (hw - 8) * Math.max(hk, G.hpDisp), hh - 8);
  c.fillStyle = hk < 0.3 ? (Math.floor(t * 6) % 2 ? P.rose : P.crimson) : P.crimson; c.fillRect(hx + 4, hy + 4, (hw - 8) * hk, hh - 8);
  c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(hx + 4, hy + 4, (hw - 8) * hk, 7);
  c.restore();
  c.save(); c.translate(hx + 4, hy + hh / 2); Icons.heart(c, 46); c.restore();
  txt(c, Math.ceil(p.hp) + ' / ' + s.maxHp, hx + hw / 2 + 10, hy + hh / 2 + 1, 24, '#fff');
  // weapon + relic slots
  let x = 26; const y = 92;
  for (let i = 0; i < 6; i++) {
    const w = G.weapons[i];
    panel(c, x, y, 54, 54, { fill: w ? '#2e2238' : '#18121e', r: 12, shadow: false, inner: false });
    if (w) { c.save(); c.translate(x + 27, y + 25); Icons[w.id](c, 40, t); c.restore(); for (let k = 0; k < 6; k++) { c.fillStyle = k < w.lvl ? P.flame : '#3a2c44'; c.fillRect(x + 6 + k * 7.4, y + 46, 5, 4); } }
    x += 60;
  }
  x = 26;
  const rel = Object.keys(G.relics);
  for (let i = 0; i < 6; i++) {
    const id = rel[i];
    panel(c, x, y + 62, 40, 40, { fill: id ? '#2a2034' : '#18121e', r: 10, shadow: false, inner: false });
    if (id) { c.save(); c.translate(x + 20, y + 80); Icons[RELICS[id].icon](c, 30, t); c.restore(); txt(c, String(G.relics[id]), x + 34, y + 94, 16, P.lilac, { lw: 4 }); }
    x += 46;
  }
  // right side: timer, chapter, kills, coins (left of the pause button on touch screens)
  const RX = W - Touch.hudPad(), small = Screen.compact;
  const C = chapterDef();
  const timeShown = G.mode === 'endless' ? G.total : G.time;
  txt(c, fmtTime(timeShown), RX - 40, 56, 50, P.bone, { align: 'right', font: FONT_TITLE });
  txt(c, (G.mode === 'endless' ? 'Endless Night · ' : 'Chapter ' + C.num + ' · ') + C.name + (G.hard ? ' · HARD' : ''), RX - 40, 96, 22, G.hard ? P.rose : P.fog, { align: 'right' });
  // laid out right to left so long kill and coin counts never collide
  G.coinDisp = G.coinDisp === undefined ? G.coins : lerp(G.coinDisp, G.coins, 0.2);
  const coinStr = String(Math.round(G.coinDisp)), killStr = String(G.kills);
  c.font = `700 26px ${FONT_UI}`;
  const coinW = c.measureText(coinStr).width, killW = c.measureText(killStr).width;
  c.save(); c.translate(RX - 56, 132); Icons.coin(c, 26); c.restore();
  txt(c, coinStr, RX - 76, 133, 26, P.gold, { align: 'right' });
  const killR = RX - 76 - coinW - 36;
  txt(c, killStr, killR, 133, 26, P.bone, { align: 'right' });
  c.save(); c.translate(killR - killW - 22, 132); Icons.skull(c, 26); c.restore();
  { const D = dreadShown(); txt(c, 'Dread ' + D + ((G.pressure || 0) > 0.5 ? ' ▲' : ''), RX - 40, 168, 22, D > 40 ? P.rose : D > 20 ? P.flame : P.lilac, { align: 'right' }); }
  // boss countdown or boss bar
  if (G.mode !== 'endless' && !G.bossSpawned) {
    const left = C.bossAt - G.time;
    if (left < 30) txt(c, 'Something stirs below... ' + Math.ceil(left), W / 2, small ? 120 : 50, 28, P.rose, {});
  }
  if (G.mode === 'endless' && !G.bossSpawned) { const left = C.bossAt - G.time; if (left < 20) txt(c, 'A great horror approaches... ' + Math.ceil(left), W / 2, small ? 120 : 50, 28, P.rose); }
  const b = G.boss;
  if (b && !b.dead && b.state !== 'intro') {
    const bw = small ? W - 2 * 340 : 900, bx = W / 2 - bw / 2, by = H - (small ? 50 : 74); // between the thumbs on a phone
    txt(c, b.def.name, W / 2, by - 22, 34, P.bone, { font: FONT_TITLE });
    panel(c, bx, by, bw, 30, { fill: '#1a1020', r: 10, inner: false });
    c.save(); rrect(c, bx + 4, by + 4, bw - 8, 22, 6); c.clip();
    c.fillStyle = '#f4e7c8'; c.fillRect(bx + 4, by + 4, (bw - 8) * (b.dispHp / b.maxHp), 22);
    c.fillStyle = b.phase >= 2 ? P.rose : P.crimson; c.fillRect(bx + 4, by + 4, (bw - 8) * (b.hp / b.maxHp), 22);
    c.restore();
    if (b.id !== 'queen') { c.fillStyle = OUT; c.fillRect(bx + bw * 0.5 - 2, by + 2, 4, 26); } else { c.fillStyle = OUT; c.fillRect(bx + bw * 0.65 - 2, by + 2, 4, 26); c.fillRect(bx + bw * 0.3 - 2, by + 2, 4, 26); }
  }
  // banners
  let by2 = small ? 190 : 230;
  for (const bn of (App.overlay ? [] : FX.banners)) {
    const k = bn.t / bn.life, a = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1;
    c.globalAlpha = a;
    const sl = (1 - Ease.outCubic(Math.min(1, bn.t / 0.35))) * 40;
    if (bn.title) { txt(c, bn.title, W / 2, by2 + sl, 74, bn.col, { font: FONT_TITLE, lw: 10 }); txt(c, bn.sub, W / 2, by2 + 58 + sl, 30, P.bone); by2 += 120; }
    else { txt(c, bn.sub, W / 2, by2 + sl, 32, bn.col); by2 += 52; }
    c.globalAlpha = 1;
  }
  // boss intro card
  if (G.bossBanner) {
    const bb = G.bossBanner; bb.t += 1 / 60;
    const k = bb.t / 3.2; if (k >= 1) G.bossBanner = null;
    else {
      const a = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
      c.globalAlpha = a * 0.75; c.fillStyle = '#000'; c.fillRect(0, H / 2 - 110, W, 220); c.globalAlpha = a;
      c.fillStyle = DANGER(); c.fillRect(0, H / 2 - 110, W, 4); c.fillRect(0, H / 2 + 106, W, 4);
      const sx = (1 - Ease.outCubic(Math.min(1, k * 4))) * 300;
      txt(c, bb.name, W / 2 - sx, H / 2 - 20, 110, P.bone, { font: FONT_TITLE, lw: 12 });
      txt(c, bb.title, W / 2 + sx, H / 2 + 62, 34, P.rose);
      c.globalAlpha = 1;
    }
  }
  // tutorial hints
  if (G.hints && G.hints.length && !App.overlay) {
    const h = G.hints[0];
    if (G.total >= h.t) {
      h.shown = (h.shown || 0) + 1 / 60;
      const k = h.shown / 5.5, a = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
      c.globalAlpha = a; const hy2 = small ? H - 200 : H - 290; panel(c, W / 2 - 380, hy2, 760, 100, { fill: 'rgba(30,20,38,0.92)', r: 18 });
      txt(c, promptStr(h.text), W / 2, hy2 + 35, 36, P.flame2); txt(c, promptStr(h.sub), W / 2, hy2 + 75, 24, P.bone); c.globalAlpha = 1;
      if (k >= 1) { G.hints.shift(); if (!G.hints.length) { Save.data.seenTutorial = true; Save.write(); } }
    }
  }
  // door prompt
  if (G.door) { const d = G.door, sx = (d.x - G.view.x) * G.view.z, sy = (d.y - G.view.y) * G.view.z; txt(c, 'Descend', sx, sy - 160 + Math.sin(t * 3) * 6, 30, P.flame2); }
  drawToasts(c, t);
}

/* ---------------------------- toasts ---------------------------- */
const Toasts = [];
function toast(title, sub, head) { Toasts.push({ title, sub, head, t: 0 }); Sound.play('unlock'); }
function drawToasts(c, t) {
  let y = 190;
  for (let i = Toasts.length - 1; i >= 0; i--) { Toasts[i].t += 1 / 60; if (Toasts[i].t > 5) Toasts.splice(i, 1); }
  for (const to of Toasts) {
    const k = to.t / 5, sl = k < 0.06 ? (1 - k / 0.06) * 500 : k > 0.9 ? (k - 0.9) / 0.1 * 500 : 0;
    const x = W - 460 + sl;
    panel(c, x, y, 430, 92, { fill: '#2e1f2a', r: 16, stroke: OUT, innerCol: 'rgba(255,200,90,0.45)' });
    txt(c, to.head || 'UNLOCKED', x + 24, y + 26, 20, P.gold, { align: 'left' });
    txt(c, to.title, x + 24, y + 56, 30, P.bone, { align: 'left' });
    txt(c, to.sub || '', x + 24, y + 80, 17, P.fog, { align: 'left', lw: 3 });
    y += 104;
  }
}

/* ------------------- controller glyphs and input prompts ------------------- */
const PAD_COL = { A: '#5fbf5a', B: '#d9564a', X: '#4a8fd9', Y: '#e0b840' };
// draws one button glyph centered at x,y; returns its width
function padGlyph(c, b, x, y, s) {
  c.save(); c.translate(x, y);
  let w = s;
  if (PAD_COL[b]) {
    circ(c, 0, 0, s / 2); c.fillStyle = '#1a1220'; c.fill(); c.lineWidth = 3; c.strokeStyle = PAD_COL[b]; c.stroke();
    txt(c, b, 0, 1, s * 0.62, PAD_COL[b], { outline: false, font: FONT_UI });
  } else if (b === 'DP') {
    const a = s * 0.18, l = s * 0.48;
    c.beginPath(); c.moveTo(-a, -l); c.lineTo(a, -l); c.lineTo(a, -a); c.lineTo(l, -a); c.lineTo(l, a); c.lineTo(a, a); c.lineTo(a, l); c.lineTo(-a, l); c.lineTo(-a, a); c.lineTo(-l, a); c.lineTo(-l, -a); c.lineTo(-a, -a); c.closePath();
    c.fillStyle = '#d8ccbb'; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
  } else if (b === 'LS' || b === 'RS') {
    circ(c, 0, 0, s / 2); c.fillStyle = '#2a2030'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#d8ccbb'; c.stroke();
    circ(c, 0, 0, s * 0.3); c.fillStyle = '#d8ccbb'; c.fill();
    txt(c, b[0], 0, 1, s * 0.36, '#2a2030', { outline: false });
  } else {
    c.font = `700 ${s * 0.5}px ${FONT_UI}`; w = Math.max(s * 1.25, c.measureText(b).width + s * 0.5);
    rrect(c, -w / 2, -s * 0.38, w, s * 0.76, s * 0.3); c.fillStyle = '#1a1220'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#d8ccbb'; c.stroke();
    txt(c, b, 0, 1, s * 0.46, '#d8ccbb', { outline: false });
  }
  c.restore();
  return w;
}
// keyboard key cap; returns width
function keyCap(c, label, x, y, s) {
  c.font = `700 ${s * 0.5}px ${FONT_UI}`;
  const w = Math.max(s, c.measureText(label).width + s * 0.55);
  c.save(); c.translate(x, y);
  rrect(c, -w / 2, -s / 2 + 3, w, s, 8); c.fillStyle = '#0e0912'; c.fill();
  rrect(c, -w / 2, -s / 2, w, s - 2, 8); c.fillStyle = '#2e2238'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#8a7b94'; c.stroke();
  txt(c, label, 0, -1, s * 0.48, P.bone, { outline: false });
  c.restore();
  return w;
}
// a centered row of prompts: items are { pad, key, label }; shows pad glyphs or key caps for the active device
function promptBar(c, items, cx, y, s) {
  if (Input.usingTouch()) return; // fingers need no button names
  s = s || 34;
  const pad = Input.usingPad(), list = items.filter(it => pad ? it.pad : it.key);
  if (!list.length) return;
  c.font = `700 ${s * 0.68}px ${FONT_UI}`;
  const gw = it => { const g = pad ? it.pad : it.key; if (g.length <= 1 || (pad && /^(A|B|X|Y|DP|LS|RS)$/.test(g))) return s; c.font = `700 ${s * 0.5}px ${FONT_UI}`; return Math.max(s * 1.25, c.measureText(g).width + s * 0.55); };
  const widths = list.map(it => { const g = gw(it); c.font = `700 ${s * 0.68}px ${FONT_UI}`; return g + 10 + c.measureText(it.label).width; });
  const gap = s * 1.1, total = widths.reduce((a, b) => a + b, 0) + gap * (list.length - 1);
  let x = cx - total / 2;
  list.forEach((it, i) => {
    const g = gw(it);
    if (pad) padGlyph(c, it.pad, x + g / 2, y, s); else keyCap(c, it.key, x + g / 2, y, s);
    txt(c, it.label, x + g + 10, y + 1, s * 0.68, P.fog, { align: 'left', lw: 4 });
    x += widths[i] + gap;
  });
}
// device-aware words for tutorial text: {move} {dash} {aim}
function promptStr(s) {
  if (Input.usingTouch()) return s.replace('{move}', 'Drag on the left side').replace('{dash}', 'Tap the right side').replace('{aim}', 'They seek the nearest foe on their own. Just move and dodge');
  const pad = Input.usingPad(), bk = n => (Input.binds[n][0] || '').replace('Key', '').replace('Space', 'SPACE');
  return s.replace('{move}', pad ? 'Left stick' : 'WASD').replace('{dash}', pad ? 'A or RB' : bk('dash'))
    .replace('{aim}', pad ? 'Tilt the right stick to aim, or let them seek the nearest foe' : 'Move the mouse to aim, or let them seek the nearest foe');
}

/* ---------------------- controller connect / disconnect ---------------------- */
const PadToast = { t: 0, on: true, name: '' };
function handlePadEvents() {
  while (Input.padEvents.length) {
    const e = Input.padEvents.shift();
    PadToast.t = 3; PadToast.on = e.on; PadToast.name = (e.id || 'Controller').replace(/\s*\(.*$/, '').slice(0, 40) || 'Controller';
    Sound.play(e.on ? 'uiClick' : 'uiBack');
    if (e.on) Input.rumble(0.3, 0.5, 180);
    // losing the controller mid-fight pauses the run
    else if (App.state === 'play' && G && !App.overlay && !G.dead && !G.won && !App.next) openOverlay('pause');
  }
}
function drawPadToast(c) {
  if (PadToast.t <= 0) return;
  PadToast.t -= 1 / 60;
  const k = PadToast.t, a = Math.min(1, k * 3, (3 - k) * 6);
  const w = 520, x = W / 2 - w / 2, y = 24 - (1 - a) * 80;
  c.save(); c.globalAlpha = a;
  panel(c, x, y, w, 76, { fill: '#2a1d2e', r: 16, innerCol: PadToast.on ? 'rgba(120,220,120,0.35)' : 'rgba(240,110,90,0.4)' });
  c.save(); c.translate(x + 52, y + 38); drawPadIcon(c, 0.55, PadToast.on); c.restore();
  txt(c, PadToast.on ? 'Controller connected' : 'Controller disconnected', x + 100, y + 28, 26, PadToast.on ? '#9fe08f' : P.rose, { align: 'left', lw: 4 });
  txt(c, PadToast.name, x + 100, y + 56, 18, P.fog, { align: 'left', lw: 3 });
  c.restore();
}
function drawPadIcon(c, s, ok) {
  c.save(); c.scale(s, s);
  c.beginPath(); c.moveTo(-50, -18); c.bezierCurveTo(-30, -30, 30, -30, 50, -18); c.bezierCurveTo(66, 0, 70, 34, 52, 38); c.bezierCurveTo(38, 40, 30, 20, 18, 16);
  c.lineTo(-18, 16); c.bezierCurveTo(-30, 20, -38, 40, -52, 38); c.bezierCurveTo(-70, 34, -66, 0, -50, -18); c.closePath();
  fs(c, ok ? '#d8ccbb' : '#8a6b70', 4);
  c.fillStyle = OUT; c.fillRect(-38, -6, 18, 6); c.fillRect(-32, -12, 6, 18);
  for (const [bx, by] of [[30, -12], [40, -2], [20, -2], [30, 8]]) { circ(c, bx, by, 4.5); c.fill(); }
  if (!ok) { c.strokeStyle = P.rose; c.lineWidth = 7; c.beginPath(); c.moveTo(-40, -36); c.lineTo(40, 44); c.stroke(); }
  c.restore();
}

/* ---- Text modal: a small HTML dialog over the canvas, for typing names and transfer codes ---- */
const TextModal = {
  el: null,
  isOpen() { return !!this.el; },
  // o: { title, text, fields: [{ id, label, value, multiline, readonly, max, placeholder }], check: { label, value },
  //      buttons: [{ label, primary, danger, fn(values) -> true closes | string shows an error | false keeps open }] }
  open(o) {
    this.close();
    const css = (e, s) => { e.style.cssText = s; return e; };
    const back = css(document.createElement('div'), 'position:fixed;inset:0;background:rgba(6,3,9,0.78);display:flex;align-items:center;justify-content:center;z-index:50;font-family:' + FONT_UI.replace(/"/g, "'"));
    const box = css(document.createElement('div'), 'background:#241a2e;border:3px solid #0b0710;border-radius:18px;box-shadow:0 10px 0 rgba(0,0,0,0.45),inset 0 0 0 2px rgba(255,190,110,0.25);padding:min(26px,3vh) 30px;width:min(560px,90vw);box-sizing:border-box;max-height:96vh;max-height:96dvh;overflow:auto;color:#efe4cf;font-weight:700');
    const h = css(document.createElement('div'), "font-family:'Pirata One',Georgia,serif;font-size:min(40px,10vh);font-weight:400;margin-bottom:min(8px,1vh);color:#efe4cf");
    h.textContent = o.title; box.appendChild(h);
    if (o.text) { const p = css(document.createElement('div'), 'font-size:19px;color:#b8a9c4;margin-bottom:14px;line-height:1.3'); p.textContent = o.text; box.appendChild(p); }
    const inputs = {};
    for (const f of o.fields || []) {
      if (f.label) { const l = css(document.createElement('div'), 'font-size:18px;margin:10px 0 6px'); l.textContent = f.label; box.appendChild(l); }
      const inp = css(document.createElement(f.multiline ? 'textarea' : 'input'), 'width:100%;box-sizing:border-box;background:#120a16;color:#ffe9c4;border:2px solid #4a2a3e;border-radius:10px;padding:10px 12px;font-family:' + (f.multiline ? 'monospace' : 'inherit') + ';font-size:' + (f.multiline ? 16 : 20) + 'px;font-weight:600;outline:none;' + (f.multiline ? 'height:min(130px,26vh);resize:none;word-break:break-all' : ''));
      inp.value = f.value || ''; if (f.readonly) inp.readOnly = true; if (f.max) inp.maxLength = f.max; if (f.placeholder) inp.placeholder = f.placeholder;
      inp.spellcheck = false; inp.autocomplete = 'off';
      inp.addEventListener('focus', () => { inp.style.borderColor = '#ffaa50'; if (f.readonly) inp.select(); });
      inp.addEventListener('blur', () => { inp.style.borderColor = '#4a2a3e'; });
      box.appendChild(inp); inputs[f.id] = inp;
    }
    let check = null;
    if (o.check) {
      const lab = css(document.createElement('label'), 'display:flex;gap:10px;align-items:center;font-size:19px;margin-top:14px;cursor:pointer');
      check = css(document.createElement('input'), 'width:22px;height:22px;accent-color:#ffaa50'); check.type = 'checkbox'; check.checked = !!o.check.value;
      lab.appendChild(check); lab.appendChild(document.createTextNode(o.check.label)); box.appendChild(lab);
    }
    const err = css(document.createElement('div'), 'font-size:18px;color:#ff7a8a;min-height:24px;margin-top:10px'); box.appendChild(err);
    const row = css(document.createElement('div'), 'display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px;position:sticky;bottom:0;background:#241a2e;padding:6px 0');
    const values = () => { const v = {}; for (const k in inputs) v[k] = inputs[k].value; if (check) v.check = check.checked; return v; };
    const run = b => { const r = b.fn ? b.fn(values(), { error: m => { err.textContent = m; } }) : true; if (r === true) this.close(); else if (typeof r === 'string') err.textContent = r; };
    let primary = null;
    for (const b of o.buttons) {
      const btn = css(document.createElement('button'), 'font-family:inherit;font-size:22px;font-weight:700;color:#fff1d6;background:' + (b.danger ? '#6a1a2a' : b.primary ? '#5a2a36' : '#2e2238') + ';border:3px solid #0b0710;border-radius:14px;padding:10px 22px;cursor:pointer');
      btn.textContent = b.label; btn.addEventListener('click', () => { Sound.play(b.primary || b.danger ? 'uiClick' : 'uiBack'); run(b); });
      btn.addEventListener('mouseenter', () => { btn.style.boxShadow = '0 0 0 3px #ffaa50'; }); btn.addEventListener('mouseleave', () => { btn.style.boxShadow = ''; });
      if (b.primary || b.danger) primary = primary || b;
      row.appendChild(btn);
    }
    box.appendChild(row); back.appendChild(box);
    // keep keys away from the game while typing
    back.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON' && primary) { e.preventDefault(); run(primary); }
    });
    back.addEventListener('keyup', e => e.stopPropagation());
    back.addEventListener('mousedown', e => { if (e.target === back) this.close(); });
    document.body.appendChild(back); this.el = back; Input.clear();
    const first = Object.values(inputs)[0] || row.querySelector('button');
    setTimeout(() => { if (first) { first.focus(); if (first.select && !first.readOnly) first.select(); } }, 30);
    return { inputs, error: m => { err.textContent = m; } };
  },
  close() { if (this.el) { this.el.remove(); this.el = null; Input.clear(); if (UI) UI.lockT = 0.2; } },
};
function copyText(s) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s).then(() => true, () => copyTextOld(s)); } catch (e) { }
  return Promise.resolve(copyTextOld(s));
}
function copyTextOld(s) {
  const t = document.createElement('textarea'); t.value = s; t.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); return ok;
}
