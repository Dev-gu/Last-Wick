'use strict';
/* =========================================================================
   SCREENS — title, select, shrine, grimoire, settings, credits, story,
   chapter card, level-up, chest, shop, pause, game over, victory.
   ========================================================================= */
const App = { state: 'boot', t: 0, st: 0, fade: 1, fadeDir: -1, next: null, overlay: null, ov: {}, confirm: null, sel: {} };
function go(state, fn) { if (App.next) return; App.next = { state, fn }; App.fadeDir = 1; }
function setStateNow(state) {
  // scrolled lists start at the top, except when coming back from a lore page to the bestiary
  if (!(App.state === 'lore' && state === 'bestiary') && state !== 'lore') Scroll.reset();
  App.state = state; App.st = 0; UI.reset();
}
// Phones use Screen.compact: a 720-tall screen, so each menu below picks its own positions for it
const backBox = () => Screen.compact ? [16, 12, 180, 72] : [60, H - 110, 220, 64];

/* --------------------------- backgrounds --------------------------- */
const TitleBG = { embers: [], init() { for (let i = 0; i < 70; i++) this.embers.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 2 + 1, v: Math.random() * 30 + 15, ph: Math.random() * 10 }); } };
function drawMenuBG(c, t, dim) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a16'); g.addColorStop(0.6, '#1d1022'); g.addColorStop(1, '#0a060c');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // crimson moon
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35; c.drawImage(glowSprite('rgba(200,30,60,1)'), W * 0.72 - 300, 150 - 300, 600, 600); c.restore();
  circ(c, W * 0.72, 150, 92); c.fillStyle = '#b01e38'; c.fill(); circ(c, W * 0.72 - 24, 136, 80); c.fillStyle = 'rgba(255,120,140,0.15)'; c.fill();
  // drifting clouds
  c.fillStyle = 'rgba(18,10,22,0.8)';
  for (let i = 0; i < 4; i++) { const x = ((t * (8 + i * 4) + i * 600) % (W + 600)) - 300; ell(c, x, 140 + i * 40, 220, 26); c.fill(); }
  // far spires
  c.fillStyle = '#140c18';
  const sp = [[120, 420], [260, 520], [380, 380], [520, 460], [1400, 480], [1560, 400], [1700, 540], [1840, 430]];
  for (const [x, h] of sp) { c.beginPath(); c.moveTo(x - 40, H); c.lineTo(x - 40, H - h + 60); c.lineTo(x, H - h); c.lineTo(x + 40, H - h + 60); c.lineTo(x + 40, H); c.fill(); rrect(c, x - 8, H - h + 90, 16, 26, 8); c.fillStyle = 'rgba(255,170,70,' + (0.25 + Math.sin(t * 2 + x) * 0.1) + ')'; c.fill(); c.fillStyle = '#140c18'; }
  // graves silhouette
  c.fillStyle = '#0b070e';
  c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 60) c.lineTo(x, H - 150 - Math.sin(x * 0.01) * 20); c.lineTo(W, H); c.fill();
  for (let i = 0; i < 16; i++) { const x = i * 127 + 40, h = 60 + (i * 37 % 50); c.beginPath(); c.moveTo(x - 22, H - 120); c.lineTo(x - 22, H - 120 - h); c.arc(x, H - 120 - h, 22, Math.PI, 0); c.lineTo(x + 22, H - 120); c.fill(); }
  // fog
  for (let i = 0; i < 3; i++) { c.globalAlpha = 0.12; const x = ((t * (15 + i * 10)) % (W + 800)) - 400; c.drawImage(glowSprite('rgba(150,130,170,1)'), x - 400, H - 300 - i * 60, 900, 300); }
  c.globalAlpha = 1;
  // embers
  for (const e of TitleBG.embers) { e.y -= e.v / 60; e.x += Math.sin(t + e.ph) * 0.4; if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; } c.globalAlpha = 0.6 + Math.sin(t * 3 + e.ph) * 0.3; circ(c, e.x, e.y, e.s); c.fillStyle = e.ph > 5 ? P.flame : P.rose; c.fill(); }
  c.globalAlpha = 1;
  if (dim) { c.fillStyle = `rgba(8,4,10,${dim})`; c.fillRect(0, 0, W, H); }
  c.drawImage(vignetteCv, 0, 0, W, H);
}
function drawLogo(c, x, y, size, t) {
  c.save();
  c.font = `400 ${size}px ${FONT_TITLE}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const tw = c.measureText(TITLE).width, x0 = x - tw / 2;
  const g = c.createLinearGradient(0, y - size * 0.8, 0, y); g.addColorStop(0, '#fff6e2'); g.addColorStop(0.65, P.wax); g.addColorStop(1, '#d8b88a');
  c.lineJoin = 'round';
  c.lineWidth = size * 0.11; c.strokeStyle = OUT; c.strokeText(TITLE, x0, y);
  // wax drips hang from chosen letters (drawn between stroke and fill so they fuse)
  const drips = [[0, 0.3, 0.0], [1, 0.6, 0.4], [3, 0.45, 0.7], [5, 0.3, 0.2], [7, 0.55, 0.9], [8, 0.7, 0.5]];
  const dripPath = [];
  for (const [i, fx, ph] of drips) {
    const pre = c.measureText(TITLE.slice(0, i)).width, w = c.measureText(TITLE[i]).width;
    const dx = x0 + pre + w * fx, len = size * 0.08 + ((t * 0.22 + ph) % 1) * size * 0.2, dw = size * 0.045;
    dripPath.push([dx, len, dw]);
  }
  for (const [dx, len, dw] of dripPath) { rrect(c, dx - dw, y - size * 0.2, dw * 2, size * 0.2 + len, dw); c.lineWidth = size * 0.05; c.strokeStyle = OUT; c.stroke(); circ(c, dx, y + len, dw * 1.35); c.stroke(); }
  for (const [dx, len, dw] of dripPath) { rrect(c, dx - dw, y - size * 0.2, dw * 2, size * 0.2 + len, dw); c.fillStyle = '#d8b88a'; c.fill(); circ(c, dx, y + len, dw * 1.35); c.fill(); }
  c.fillStyle = g; c.fillText(TITLE, x0, y);
  // flame above the I of WICK
  const pre = c.measureText('LAST W').width, iw = c.measureText('I').width;
  const fx = x0 + pre + iw / 2, fy = y - size * 0.82;
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(glowSprite('rgba(255,150,60,1)'), fx - 110, fy - 130, 220, 220); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  line(c, fx, fy + 10, fx, fy - 6, OUT, 5);
  flameShape(c, fx, fy - 16, size * 0.16, t, 0); c.fillStyle = P.flame; c.fill(); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke();
  flameShape(c, fx, fy - 12, size * 0.09, t, 2); c.fillStyle = P.flame2; c.fill();
  c.restore();
}
function drawCharPortrait(c, id, x, y, s, t, locked, walk) {
  c.save(); c.translate(x, y); c.scale(s, s);
  WorldArt.shadow(c, 0, 20, 20);
  const fake = { moving: !!walk, look: Math.sin(t * 0.8) * 0.6, blink: Math.sin(t * 1.3 + x) > 0.97, lean: 0, face: 1 };
  if (locked) ART_FLASH = false;
  c.translate(0, Math.sin(t * 2.4) * 1.5);
  if (locked) { c.globalAlpha = 1; c.filter = 'brightness(0)'; }
  CharArt[id](c, t, fake);
  if (id === 'wick') { if (!locked) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(glowSprite('rgba(255,150,60,1)'), -60, -100, 120, 120); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } CharArt.wickFlame(c, t, fake); }
  c.filter = 'none';
  if (!locked && Save.data.unlocks.crown && Save.data.wearCrown) drawCrown(c, id === 'wick' ? -32 : -38);
  c.restore();
}

/* ------------------------------ TITLE ------------------------------ */
function screenTitle(c, t) {
  drawMenuBG(c, t, 0);
  const K = Screen.compact, lx = K && App.state !== 'boot' ? (W - 520) / 2 + 10 : W / 2; // phones: logo on the left, buttons on the right
  drawLogo(c, lx, K ? 270 : 330, K ? 150 : 190, t);
  txt(c, 'a small flame against the endless dark', lx, K ? 366 : 452, 30, P.fog);
  drawCharPortrait(c, 'wick', lx, K ? 490 : 575, 2.1, t);
  if (App.state === 'boot') {
    const a = 0.6 + Math.sin(t * 3) * 0.4; c.globalAlpha = a;
    txt(c, Input.usingTouch() ? 'Tap to begin' : Input.gp.connected ? 'Press any button to begin' : 'Press any key or click to begin', W / 2, K ? 620 : 800, 36, P.bone); c.globalAlpha = 1;
    if (Input.anyPressed || Input.mouse.pressed) { Sound.start(); Music.set('menu'); Sound.play('uiClick'); setStateNow('title'); }
    return;
  }
  const bx = K ? W - 520 : W / 2 - 210, bw = K ? 470 : 420, bh = K ? 84 : 64, gy = bh + (K ? 16 : 12), tw = (bw - 24) / 3, tx = i => bx + i * (tw + 12);
  let y = K ? (RunSave.has() ? 102 : 162) : 650;
  if (RunSave.has()) {
    if (!K) y = 628;
    const desc = RunSave.describe();
    if (UI.button(c, 'continue', bx, y, bw, 84, '', { hot: '#5a2a36', draw: (c, w, h, foc) => {
      panel(c, -w / 2, -h / 2, w, h, { fill: foc ? '#5a2a36' : '#3a2234', r: 16, stroke: OUT, innerCol: 'rgba(255,190,110,0.4)' });
      if (foc) { c.globalAlpha = 0.5 + Math.sin(performance.now() / 200) * 0.2; rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 20); c.strokeStyle = P.flame; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
      txt(c, 'Continue', 0, -12, 38, foc ? '#fff1d6' : P.bone);
      txt(c, desc, 0, 24, 19, P.flame2, { lw: 4 });
    } })) RunSave.resume();
    y += K ? 100 : 96;
    if (UI.button(c, 'play', bx, y, bw, bh, 'New Run', { size: 36 })) go('select'); y += gy;
  } else { if (UI.button(c, 'play', bx, y, bw, bh, 'Play', { size: 40, hot: '#5a2a36' })) go('select'); y += gy; }
  if (UI.button(c, 'shrine', bx, y, bw, bh, 'Wax Shrine', { sub: '' })) go('shrine'); y += gy;
  if (UI.button(c, 'grim', tx(0), y, tw, bh, 'Grimoire', { size: 27 })) go('grimoire');
  if (UI.button(c, 'best', tx(1), y, tw, bh, 'Bestiary', { size: 27 })) go('bestiary');
  if (UI.button(c, 'lore', tx(2), y, tw, bh, 'Lore', { size: 30 })) openLore(null, 'title'); y += gy;
  if (UI.button(c, 'set', tx(0), y, tw, bh, 'Settings', { size: 27 })) { App.settingsBack = 'title'; go('settings'); }
  if (UI.button(c, 'acct', tx(1), y, tw, bh, 'Accounts', { size: 27 })) go('accounts');
  if (UI.button(c, 'cred', tx(2), y, tw, bh, 'Credits', { size: 27 })) go('credits');
  txt(c, 'Account: ' + Profiles.current().name, 40, 44, 24, P.fog, { align: 'left', lw: 4 });
  c.save(); c.translate(70, H - 44); Icons.coin(c, 30); c.restore();
  txt(c, String(Save.data.coins), 94, H - 43, 30, P.gold, { align: 'left' });
  txt(c, 'v2.0', W - 30, H - 30, 20, '#5d5066', { align: 'right', lw: 3 });
  if (!Save.ok) txt(c, 'Progress cannot be saved in this browser.', W / 2, H - 30, 20, P.rose);
}

/* ------------------------------ SELECT ------------------------------ */
function charUnlocked(id) { const u = CHARACTERS[id].unlock; return !u || Save.data.unlocks[u]; }
function screenSelect(c, t) {
  const K = Screen.compact;
  drawMenuBG(c, t, 0.45);
  txt(c, 'Choose your light', W / 2, K ? 48 : 90, K ? 58 : 76, P.bone, { font: FONT_TITLE, lw: 10 });
  const sel = App.sel;
  if (!sel.char) sel.char = charUnlocked(Save.data.lastChar) ? Save.data.lastChar : 'wick';
  if (!sel.mode) sel.mode = 'campaign';
  if (sel.hard === undefined) sel.hard = Save.data.hardSelected && Save.data.unlocks.hard;
  const gap = K ? 16 : 26, cw = K ? Math.min(300, (W - 60 - 3 * gap) / 4) : 300, ch = 430, x0 = W / 2 - (4 * cw + 3 * gap) / 2, y0 = K ? 98 : 150;
  CHAR_ORDER.forEach((id, i) => {
    const d = CHARACTERS[id], un = charUnlocked(id), x = x0 + i * (cw + gap), chosen = sel.char === id;
    if (UI.button(c, 'ch_' + id, x, y0, cw, ch, '', {
      disabled: !un,
      draw: (c, w, h, foc) => {
        panel(c, -w / 2, -h / 2, w, h, { fill: chosen ? '#3a2234' : '#241a2e', r: 20, innerCol: chosen ? 'rgba(255,170,80,0.6)' : undefined });
        if (foc || chosen) { rrect(c, -w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 24); c.strokeStyle = chosen ? P.flame : 'rgba(255,200,140,0.5)'; c.lineWidth = 4; c.stroke(); }
        if (K) c.translate(0, -24); // room for the perk text on phones
        drawCharPortrait(c, id, 0, K ? -58 : -70, (foc || chosen ? 3.1 : 2.9) * (K ? 0.88 : 1), t, !un, foc);
        txt(c, un ? d.name : '???', 0, 50, 44, un ? P.bone : '#5d5066', { font: FONT_TITLE });
        if (un) {
          txt(c, d.title, 0, 86, 22, P.fog);
          txt(c, 'Health ' + d.hp + '  ·  Speed ' + d.speed, 0, 120, 20, P.bone, { lw: 4 });
          c.save(); c.translate(-90, 160); Icons[d.weapon](c, 36, t); c.restore();
          txt(c, WEAPONS[d.weapon].name, -64, 160, 22, P.flame2, { align: 'left', lw: 4 });
          const lines = wrapText(c, d.perk, w - 40, 19); lines.forEach((l, k) => txt(c, l, 0, 190 + k * 22, 19, P.lilac, { lw: 4 }));
        } else {
          c.save(); c.translate(0, 110); Icons.lock(c, 44); c.restore();
          const lines = wrapText(c, d.unlockText, w - 40, 20); lines.forEach((l, k) => txt(c, l, 0, 158 + k * 24, 20, P.fog, { lw: 4 }));
        }
      },
    })) { sel.char = id; }
  });
  // modes
  const my = K ? 542 : 620, mw = K ? Math.min(400, (W - 100) / 3) : 400, mh = K ? 84 : 110, mg = K ? mw + 20 : 430, mx = i => W / 2 - mw / 2 + (i - 1) * mg, ms = K ? 20 : 26;
  const endlessOk = Save.data.unlocks.endless, hardOk = Save.data.unlocks.hard;
  const modeBtn = (id, x, label, sub, ok, lockText) => UI.button(c, 'm_' + id, x, my, mw, mh, '', {
    disabled: !ok,
    draw: (c, w, h, foc) => {
      const on = sel.mode === id;
      panel(c, -w / 2, -h / 2, w, h, { fill: on ? '#3a2234' : '#241a2e', r: 18, innerCol: on ? 'rgba(255,170,80,0.6)' : undefined });
      if (foc || on) { rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 22); c.strokeStyle = on ? P.flame : 'rgba(255,200,140,0.5)'; c.lineWidth = 4; c.stroke(); }
      txt(c, label, 0, -16, K ? 34 : 40, ok ? P.bone : '#5d5066', { font: FONT_TITLE });
      txt(c, ok ? sub : lockText, 0, ms, 20, ok ? P.fog : '#6d6077', { lw: 4 });
      if (!ok) { c.save(); c.translate(w / 2 - 30, -h / 2 + 30); Icons.lock(c, 28); c.restore(); }
    },
  });
  if (modeBtn('campaign', mx(0), 'The Descent', '8 chapters · about two hours', true)) sel.mode = 'campaign';
  if (modeBtn('endless', mx(1), 'Endless Night', 'No end. How long can you burn?', endlessOk, 'Clear Chapter I to unlock')) sel.mode = 'endless';
  if (UI.button(c, 'm_hard', mx(2), my, mw, mh, '', {
    disabled: !hardOk,
    draw: (c, w, h, foc) => {
      panel(c, -w / 2, -h / 2, w, h, { fill: sel.hard ? '#4a1424' : '#241a2e', r: 18, innerCol: sel.hard ? 'rgba(255,60,90,0.6)' : undefined });
      if (foc || sel.hard) { rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 22); c.strokeStyle = sel.hard ? P.danger : 'rgba(255,200,140,0.5)'; c.lineWidth = 4; c.stroke(); }
      txt(c, 'Hard Mode: ' + (sel.hard ? 'ON' : 'OFF'), 0, -16, K ? 32 : 36, hardOk ? (sel.hard ? P.rose : P.bone) : '#5d5066', { font: FONT_TITLE });
      txt(c, hardOk ? 'Tougher, faster dead · +50% coins' : 'Clear Chapter III to unlock', 0, ms, 20, hardOk ? P.fog : '#6d6077', { lw: 4 });
      if (!hardOk) { c.save(); c.translate(w / 2 - 30, -h / 2 + 30); Icons.lock(c, 28); c.restore(); }
    },
  })) { sel.hard = !sel.hard; Save.data.hardSelected = sel.hard; Save.write(); }
  if (Save.data.unlocks.crown) {
    if (UI.button(c, 'crown', K ? mx(0) : W / 2 - 630, K ? 636 : 760, 300, K ? 72 : 54, 'Crown: ' + (Save.data.wearCrown ? 'Worn' : 'Off'), { size: 26 })) { Save.data.wearCrown = !Save.data.wearCrown; Save.write(); }
  }
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go('title'); }
  if (RunSave.has()) txt(c, 'This replaces your saved run (' + RunSave.describe() + ')', W / 2 + (K ? 220 : 0), K ? 672 : 975, 22, P.rose, { lw: 4, align: K ? 'left' : 'center' });
  if (UI.button(c, 'begin', W / 2 - 200, K ? 634 : 860, 400, K ? 76 : 90, 'Light the Wick', { size: 42, hot: '#6a2a2a', glow: P.flame2 })) {
    Save.data.lastChar = sel.char; Save.write();
    startRun(sel.mode, sel.char, sel.hard && hardOk);
  }
}
function startRun(mode, ch, hard) {
  App.lastRun = { mode, ch, hard };
  RunSave.clear();
  go(mode === 'campaign' ? 'story' : 'chapter', () => { FX.clear(); newRun(mode, ch, hard); });
}

/* ------------------------------ STORY & CHAPTER ------------------------------ */
function screenStory(c, t) {
  c.fillStyle = '#07040a'; c.fillRect(0, 0, W, H);
  const lines = STORY.prologue, st = App.st;
  const K = Screen.compact, y0 = K ? 266 : 450, dy = K ? Math.min(54, 370 / lines.length) : 58;
  drawCharPortrait(c, 'wick', W / 2, K ? 160 : 260, 2.2, t);
  lines.forEach((l, i) => { const a = clamp((st - 0.6 - i * 1.0) / 0.8, 0, 1); c.globalAlpha = a; txt(c, l, W / 2, y0 + i * dy + (1 - a) * 10, 34, i === lines.length - 1 ? P.flame2 : P.bone, { lw: 6 }); });
  c.globalAlpha = 1;
  if (st > 2) { c.globalAlpha = 0.5 + Math.sin(t * 3) * 0.3; txt(c, pressWord() + ' to continue', W / 2, H - (K ? 40 : 70), 26, P.fog); c.globalAlpha = 1; }
  if (st > 1 && (Input.confirmP() || Input.mouse.pressed || Input.backP())) { Sound.play('uiClick'); go('chapter'); }
}
const pressWord = () => Input.usingTouch() ? 'Tap' : 'Press';
function screenChapter(c, t) {
  c.fillStyle = '#07040a'; c.fillRect(0, 0, W, H);
  const C = chapterDef(), st = App.st, up = Screen.compact ? 180 : 0;
  const a1 = clamp(st / 0.6, 0, 1);
  c.globalAlpha = a1;
  txt(c, G.mode === 'endless' ? 'Endless Night' : 'Chapter ' + C.num, W / 2, 330 - up, 40, P.rose, { lw: 6 });
  const s = 1 + (1 - Ease.outCubic(a1)) * 0.15;
  c.save(); c.translate(W / 2, 450 - up); c.scale(s, s); txt(c, C.name, 0, 0, 120, P.bone, { font: FONT_TITLE, lw: 12 }); c.restore();
  c.globalAlpha = 1;
  C.lines.forEach((l, i) => { const a = clamp((st - 1 - i * 0.9) / 0.7, 0, 1); c.globalAlpha = a; txt(c, l, W / 2, 580 - up + i * 54, 34, P.fog, { lw: 5 }); });
  c.globalAlpha = 1;
  if (G.hard) txt(c, 'HARD MODE', W / 2, 760 - up, 30, P.danger);
  if (App.st === 0) Sound.play('wave');
  if (st > 1.2) { c.globalAlpha = 0.5 + Math.sin(t * 3) * 0.3; txt(c, pressWord() + ' to begin', W / 2, H - 70, 26, P.fog); c.globalAlpha = 1; }
  if ((st > 1.0 && (Input.confirmP() || Input.mouse.pressed)) || st > 7) go('play', () => { Music.set('play'); });
}

// a page of Mattock's journal, found at each chapter's exit
function screenMemory(c, t) {
  drawMenuBG(c, t, 0.75);
  const C = CHAPTERS[G.chapter], st = App.st, L = C.memory || [], up = Screen.compact ? 150 : 0;
  const a0 = Ease.outCubic(clamp(st / 0.8, 0, 1));
  c.save(); c.translate(W / 2, 520 - up + (1 - a0) * 30); c.rotate(-0.012); c.globalAlpha = a0;
  panel(c, -620, -260, 1240, 500, { fill: '#e8dcc0', r: 14, stroke: OUT, inner: false });
  for (let k = 0; k < 9; k++) line(c, -560, -150 + k * 46, 560, -150 + k * 46, 'rgba(90,60,40,0.18)', 2);
  c.fillStyle = 'rgba(125,14,32,0.5)'; circ(c, 540, 190, 34); c.fill(); circ(c, 500, 210, 12); c.fill();
  c.restore(); c.globalAlpha = 1;
  txt(c, 'Chapter ' + C.num + ' · ' + C.name, W / 2, 180 - up, 34, P.fog, { lw: 5 });
  L.forEach((l, i) => { const a = clamp((st - 0.6 - i * 1.1) / 0.8, 0, 1); c.globalAlpha = a * a0; txt(c, l, W / 2, 380 - up + i * 76, i ? 38 : 30, i ? '#2a1a14' : '#7a5a44', { font: i ? FONT_TITLE : FONT_UI, outline: false }); });
  c.globalAlpha = 1;
  if (st > 1.4) { c.globalAlpha = 0.5 + Math.sin(t * 3) * 0.3; txt(c, pressWord() + ' to continue', W / 2, H - (up ? 46 : 70), 26, P.fog); c.globalAlpha = 1; }
  if (st > 1.2 && (Input.confirmP() || Input.mouse.pressed || Input.backP())) { Sound.play('uiClick'); go('shop', () => { rollShop(); }); }
}

/* ------------------------------ PLAY ------------------------------ */
function screenPlay(c, t, alpha) {
  const paused = App.overlay !== null;
  renderWorld(c, paused ? 1 : alpha, G.total);
  renderScreenFx(c, t);
  drawHUD(c, t);
  Touch.draw(c, t);
  if (App.overlay === 'levelup') overlayLevelUp(c, t);
  else if (App.overlay === 'chest') overlayChest(c, t);
  else if (App.overlay === 'pause') overlayPause(c, t);
  // custom reticle
  if (!App.overlay && G.player.aimMode === 'mouse' && Input.lastDevice === 'mouse') {
    const m = Input.mouse; c.save(); c.translate(m.x, m.y); c.rotate(t * 0.8);
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(8, 0); c.lineTo(16, -4); c.lineTo(16, 4); c.closePath(); fs(c, P.flame2, 2.5); }
    c.restore();
  }
}
function openOverlay(name) {
  App.overlay = name; App.ov = { t: 0 }; UI.reset(); UI.lockT = Input.usingTouch() && name !== 'pause' ? 0.6 : 0.35; // a dash tap must not pick a card
  if (name === 'levelup') { App.ov.choices = rollChoices(Math.random() < 0.08 * G.stats.luck + 0.1 ? 4 : 3); Sound.play('levelup'); Input.rumble(0.1, 0.35, 140); G.levelQueue--; FX.ring(G.player.x, G.player.y, 10, 300, 0.6, '#b06bff', 10); }
  if (name === 'chest') { const n = G.chestQueue.shift(); App.ov.n = n; App.ov.items = rollChoices(n); App.ov.coins = Math.round((n === 3 ? 30 : 10 + RI(0, 10)) * G.stats.greed); App.ov.applied = false; G.chests++; Save.data.stats.chests++; Sound.play('chest'); }
  if (name === 'pause') Sound.play('uiClick');
}
function overlayLevelUp(c, t) {
  const ov = App.ov; ov.t += 1 / 60;
  c.fillStyle = 'rgba(8,4,12,0.72)'; c.fillRect(0, 0, W, H);
  const K = Screen.compact, k = Ease.outBack(Math.min(1, ov.t / 0.4));
  c.save(); c.translate(W / 2, K ? 52 : 160); c.scale(k, k); txt(c, 'Level ' + G.level, 0, 0, K ? 66 : 96, P.flame2, { font: FONT_TITLE, lw: 12 }); c.restore();
  txt(c, 'Choose a gift from the dark', W / 2, K ? 104 : 235, K ? 26 : 30, P.fog);
  const n = ov.choices.length, gap = K ? 20 : 30, cw = K ? Math.min(350, (W - 60 - (n - 1) * gap) / n) : 330, chh = 440, x0 = W / 2 - (n * cw + (n - 1) * gap) / 2;
  ov.choices.forEach((o, i) => {
    const info = choiceInfo(o), x = x0 + i * (cw + gap);
    const ap = Ease.outBack(clamp((ov.t - 0.1 - i * 0.07) / 0.35, 0, 1));
    const y = (K ? 140 : 300) + (1 - ap) * 300;
    if (UI.button(c, 'lu' + i, x, y, cw, chh, '', {
      hotkey: 'Digit' + (i + 1), silent: true,
      draw: (c, w, h, foc) => {
        c.globalAlpha = Math.min(1, ap);
        panel(c, -w / 2, -h / 2, w, h, { fill: foc ? '#3a2438' : '#271c31', r: 22, innerCol: foc ? 'rgba(255,190,110,0.5)' : undefined });
        if (foc) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25; c.drawImage(glowSprite('rgba(255,150,60,1)'), -150, -h / 2 - 40, 300, 300); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; rrect(c, -w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 26); c.strokeStyle = info.color; c.lineWidth = 4; c.stroke(); }
        circ(c, 0, -h / 2 + 110, 66); fs(c, '#170f1d', 4);
        c.save(); c.translate(0, -h / 2 + 110); const bob = foc ? Math.sin(t * 4) * 4 : 0; c.translate(0, bob); Icons[info.icon](c, 90, t); c.restore();
        txt(c, info.tag, 0, -h / 2 + 205, 22, info.color, { lw: 4 });
        const nl = wrapText(c, info.name, w - 30, 38, FONT_TITLE);
        nl.forEach((l, k2) => txt(c, l, 0, -h / 2 + 248 + k2 * 38, 38, P.bone, { font: FONT_TITLE }));
        const dl = wrapText(c, info.desc, w - 44, 24);
        dl.forEach((l, k2) => txt(c, l, 0, -h / 2 + 300 + (nl.length - 1) * 38 + k2 * 30, 24, '#e6dccb', { lw: 4 }));
        if (o.kind === 'weapon' && o.lvl > 1) { for (let k2 = 0; k2 < 6; k2++) { c.fillStyle = k2 < o.lvl - 1 ? P.flame : k2 === o.lvl - 1 ? (Math.floor(t * 4) % 2 ? P.flame2 : P.flame) : '#3a2c44'; c.fillRect(-60 + k2 * 21, h / 2 - 42, 16, 8); } }
        if (!Input.usingTouch()) txt(c, String(i + 1), -w / 2 + 26, -h / 2 + 28, 22, '#6d6077', { lw: 3 });
        c.globalAlpha = 1;
      },
    })) { applyChoice(o); Sound.play('pick'); FX.burst(G.player.x, G.player.y, 24, { col: info.color, spd: 360, life: 0.6, size: 4 }); closeOverlay(); }
  });
  if (G.rerolls > 0 && UI.button(c, 'reroll', W / 2 - 150, K ? 612 : 790, 300, K ? 80 : 60, 'Reroll (' + G.rerolls + ')', { size: 28, hotkey: 'KeyR', pad: 3, icon: 'reroll', sub: Input.usingPad() ? undefined : undefined })) { G.rerolls--; ov.choices = rollChoices(ov.choices.length); ov.t = 0.1; }
  promptBar(c, [{ pad: 'DP', key: '1-' + n, label: 'Pick' }, { pad: 'A', key: 'Enter', label: 'Choose' }].concat(G.rerolls > 0 ? [{ pad: 'Y', key: 'R', label: 'Reroll' }] : []), W / 2, H - 60, 32);
}
function closeOverlay() { App.overlay = null; UI.reset(); }
function overlayChest(c, t) {
  const ov = App.ov; ov.t += 1 / 60;
  c.fillStyle = 'rgba(8,4,12,0.78)'; c.fillRect(0, 0, W, H);
  const openT = 1.1, up = Screen.compact ? 150 : 0;
  c.save(); c.translate(W / 2, 470 - up);
  if (ov.t < openT) { const sh = ov.t / openT * 8; c.translate(V(-sh, sh), V(-sh, sh)); c.scale(4 + ov.t * 0.5, 4 + ov.t * 0.5); WorldArt.pickup(c, 'chest', 0, 0, 1); if (ov.t > 0.2 && Math.floor(ov.t * 10) % 3 === 0) Sound.play('tick', { pitch: 1 + ov.t }); }
  else {
    if (!ov.opened) { ov.opened = true; Sound.play('chestOpen'); Input.rumble(0.5, 0.7, 350); G.flash = 0.5; G.flashCol = '#ffe4a8'; }
    // light rays
    c.save(); c.translate(0, 230); c.scale(2.6, 2.6); WorldArt.shadow(c, 0, 18, 24);
    c.beginPath(); c.moveTo(-16, -10); c.lineTo(16, -10); c.lineTo(24, -10); c.lineTo(16, 18); c.lineTo(-16, 18); c.lineTo(-24, -10); c.closePath(); fs(c, '#3a1a2a', 4);
    ell(c, 0, -10, 22, 5); c.fillStyle = P.flame2; c.fill(); c.restore();
    c.save(); c.rotate(t * 0.3); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.globalAlpha = 0.12; c.beginPath(); c.moveTo(0, 0); c.lineTo(-60, -700); c.lineTo(60, -700); c.closePath(); c.fillStyle = P.flame2; c.fill(); }
    c.restore(); c.globalAlpha = 1;
  }
  c.restore();
  txt(c, ov.n === 3 ? 'A Great Reliquary' : 'A Reliquary', W / 2, up ? 60 : 140, up ? 64 : 76, P.gold, { font: FONT_TITLE, lw: 10 });
  if (ov.t >= openT) {
    const items = ov.items, n = items.length, gap = 300;
    if (!ov.applied) { ov.applied = true; for (const o of items) applyChoice(o); addCoins(ov.coins); }
    items.forEach((o, i) => {
      const k = clamp((ov.t - openT - i * 0.45) / 0.5, 0, 1);
      if (k <= 0) return;
      const info = choiceInfo(o), x = W / 2 + (i - (n - 1) / 2) * gap, y = 470 - up - Ease.outBack(k) * 40;
      const roll = k < 0.6;
      c.save(); c.translate(x, y); c.scale(Ease.outBack(k), Ease.outBack(k));
      circ(c, 0, 0, 80); fs(c, '#1d1424', 5);
      if (roll) { const all = WEAPON_ORDER.concat(RELIC_ORDER.map(r => RELICS[r].icon)); Icons[all[Math.floor(t * 20) % all.length]](c, 100, t); if (Math.floor(t * 20) % 2) Sound.play('tick'); }
      else Icons[info.icon](c, 110, t);
      c.restore();
      if (!roll) { txt(c, info.name, x, y + 120, 34, P.bone, { font: FONT_TITLE }); txt(c, info.tag, x, y + 156, 20, info.color, { lw: 4 }); }
    });
    const done = ov.t > openT + n * 0.45 + 0.6;
    if (done) {
      txt(c, '+' + ov.coins + ' coins', W / 2, up ? 548 : 740, 34, P.gold);
      if (UI.button(c, 'chestok', W / 2 - 160, up ? 592 : 800, 320, up ? 88 : 70, 'Continue', { size: 34, pad: 1 })) closeOverlay();
      promptBar(c, [{ pad: 'A', key: 'Enter', label: 'Continue' }], W / 2, H - 60, 32);
    }
  }
}
function overlayPause(c, t) {
  c.fillStyle = 'rgba(8,4,12,0.8)'; c.fillRect(0, 0, W, H);
  // phones: the build on the left, the buttons on the right
  const K = Screen.compact, mx = K ? (W - 460) / 2 : W / 2, up = K ? 70 : 0;
  txt(c, 'Paused', mx, 150 - up, K ? 84 : 100, P.bone, { font: FONT_TITLE, lw: 12 });
  // build summary
  txt(c, 'Your light', mx, 260 - up, 30, P.fog);
  let x = mx - (G.weapons.length * 90) / 2 + 45;
  for (const w of G.weapons) { circ(c, x, 330 - up, 38); fs(c, '#241a2e', 4); c.save(); c.translate(x, 328 - up); Icons[w.id](c, 54, t); c.restore(); txt(c, 'Lv ' + w.lvl, x, 384 - up, 20, P.flame2, { lw: 4 }); x += 90; }
  const rel = Object.keys(G.relics);
  x = mx - (rel.length * 74) / 2 + 37;
  for (const id of rel) { circ(c, x, 440 - up, 30); fs(c, '#241a2e', 3); c.save(); c.translate(x, 440 - up); Icons[RELICS[id].icon](c, 42, t); c.restore(); txt(c, String(G.relics[id]), x + 22, 462 - up, 18, P.lilac, { lw: 4 }); x += 74; }
  const bx = K ? W - 440 : W / 2 - 200, bh = K ? 92 : 68, gy = K ? 112 : 78, by = i => (K ? 146 : 520) + i * gy;
  if (App.confirm === 'abandon') {
    const ax = K ? mx - 200 : bx, ay = K ? 540 : 610;
    txt(c, 'Abandon this run? Your coins will be kept.', mx, ay - 50, 32, P.rose);
    if (UI.button(c, 'ab_yes', ax - 110, ay, 300, K ? 88 : 70, 'Abandon', { hot: '#6a1a2a' })) { App.confirm = null; App.overlay = null; G.abandoned = true; endRun(false); go('gameover'); }
    if (UI.button(c, 'ab_no', ax + 210, ay, 300, K ? 88 : 70, 'Keep going', { back: true }) || Input.backP()) { App.confirm = null; UI.reset(); }
    return;
  }
  if (UI.button(c, 'resume', bx, by(0), 400, bh, 'Resume', { size: 38 }) || ((Input.pauseP() || Input.gpP(1)) && UI.lockT <= 0)) { closeOverlay(); Sound.play('uiBack'); }
  if (UI.button(c, 'psettings', bx, by(1), 400, bh, 'Settings')) { App.settingsBack = 'play'; go('settings'); }
  if (UI.button(c, 'psave', bx, by(2), 400, bh, 'Save & Quit', { size: 34 })) { RunSave.save(); App.overlay = null; go('title', () => { Music.set('menu'); toast('Run saved', 'Choose Continue on the title screen', 'SAVED'); }); }
  if (UI.button(c, 'abandon', bx, by(3), 400, bh, 'Abandon Run', { hot: '#5a1a2a' })) { App.confirm = 'abandon'; UI.reset(); }
  txt(c, 'Kills ' + G.kills + '   ·   Coins ' + G.coins + '   ·   Time ' + fmtTime(G.total), mx, K ? 470 : 858, 26, P.fog);
  const Sx = G.stats, pct = v => (v >= 1 ? '+' : '') + Math.round((v - 1) * 100) + '%';
  const bits = ['Damage ' + pct(Sx.might), 'Range ' + pct(Sx.range), 'Area ' + pct(Sx.area), 'Cooldowns ' + pct(Sx.cdMul), 'Armor ' + Sx.armor, 'Dread ' + dreadShown()], sep = '   ·   ';
  if (K) { txt(c, bits.slice(0, 3).join(sep), mx, 520, 24, P.lilac); txt(c, bits.slice(3).join(sep), mx, 558, 24, P.lilac); }
  else txt(c, bits.join(sep), W / 2, 902, 24, P.lilac);
  txt(c, 'Your run saves on its own. Close the game any time and Continue later.', mx, K ? 620 : 946, 20, P.fog, { lw: 3 });
}

/* ------------------------------ SHOP ------------------------------ */
function drawMerchant(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  WorldArt.shadow(c, 0, 60, 60);
  // body: lumpy giant candle
  c.beginPath(); c.moveTo(-44, 60); c.lineTo(-48, -20); c.quadraticCurveTo(-50, -60, -30, -64); c.lineTo(30, -64); c.quadraticCurveTo(50, -60, 48, -20); c.lineTo(44, 60); c.closePath(); fs(c, P.wax, 5);
  for (const [dx, l] of [[-40, 22], [-30, 12], [30, 16], [40, 26]]) { rrect(c, dx - 5, -64, 10, l + Math.sin(t + dx) * 3, 5); fs(c, P.wax, 4); }
  // small candles on head
  for (const [dx, h] of [[-26, 26], [0, 40], [24, 20]]) { rrect(c, dx - 7, -64 - h, 14, h, 4); fs(c, P.wax2, 4); line(c, dx, -64 - h, dx, -70 - h, OUT, 2.5); }
  // eyes & grin
  const look = Math.sin(t * 0.7) * 3;
  hollowEye(c, -16 + look, -24, 10, 13); hollowEye(c, 16 + look, -24, 10, 13);
  c.beginPath(); c.moveTo(-22, 8); c.quadraticCurveTo(0, 26, 22, 8); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke();
  for (let i = -2; i <= 2; i++) line(c, i * 8, 10 + (2 - Math.abs(i)) * 2.5, i * 8, 18 + (2 - Math.abs(i)) * 2.5, OUT, 2.5);
  // arms + lantern
  line(c, 44, 0, 70, 20, OUT, 7); line(c, 70, 20, 70, 40, OUT, 2);
  rrect(c, 60, 40, 20, 24, 4); fs(c, '#30283a', 3); circ(c, 70, 52, 5); c.fillStyle = P.soul; c.fill();
  c.restore();
  for (const [dx, h] of [[-26, 26], [0, 40], [24, 20]]) { flameShape(c, x + dx * s, y + (-74 - h) * s, 7 * s, t, dx); c.fillStyle = P.flame; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke(); }
}
function rollShop() {
  const opts = rollChoices(3);
  const ch = G.chapter + 1;
  App.shop = {
    offers: opts.map(o => ({ o, price: Math.round((o.kind === 'weapon' && o.lvl === 1 ? 45 : o.kind === 'relic' && o.lvl === 1 ? 40 : 30) * (1 + ch * 0.35)), sold: false })),
    heal: Math.round(20 * (1 + ch * 0.3)), wax: Math.round(45 * (1 + ch * 0.3)), reroll: 12, waxBought: false,
    line: (G.mode !== 'endless' && CHAPTERS[G.chapter].tallow) || pick(['Light is precious down here, little one.', 'Coins for comforts. Comforts for coins.', 'I melt a little more each time you visit. Buy something.', 'Mind the dark. It is hungrier below.']),
  };
}
function screenShop(c, t) {
  drawMenuBG(c, t, 0.55);
  const S = App.shop;
  const K = Screen.compact, cg = K ? 16 : 24, cw = K ? clamp((W - 290) / 3 - cg, 290, 330) : 330, x0 = K ? W - 3 * (cw + cg) - 8 : 560;
  const mx = K ? x0 / 2 : 260, bb = K ? 300 : 320, tx = K ? (x0 + W) / 2 : W / 2 + 120; // merchant, speech bubble bottom, title
  drawMerchant(c, mx, K ? 470 : 600, K ? 1.5 : 2.4, t);
  const pw = K ? Math.min(340, x0 - 24) : 340, ll = wrapText(c, S.line, pw - 40, 22), bh = 34 + ll.length * 26;
  panel(c, mx + 10 - pw / 2 - (K ? 10 : 0), bb - bh, pw, bh, { fill: '#f1e4c8', r: 18, stroke: OUT, inner: false });
  ll.forEach((l, i) => txt(c, l, K ? mx : 270, bb - bh + 30 + i * 26, 22, OUT, { outline: false }));
  txt(c, 'Old Tallow\'s Candle Market', tx, K ? 46 : 90, K ? 52 : 70, P.bone, { font: FONT_TITLE, lw: 10 });
  if (!K) txt(c, 'Chapter ' + CHAPTERS[G.chapter].num + ' cleared. Spend your coins before you descend.', W / 2 + 120, 150, 28, P.fog);
  c.save(); c.translate(K ? mx - 40 : W - 220, K ? 620 : 210); Icons.coin(c, 40); c.restore();
  txt(c, String(G.coins), K ? mx - 10 : W - 190, K ? 622 : 212, 44, P.gold, { align: 'left' });
  txt(c, 'Health ' + Math.ceil(G.player.hp) + ' / ' + G.stats.maxHp, K ? mx : W - 120, K ? 670 : 260, 24, P.rose, { align: K ? 'center' : 'right' });
  const chh = K ? 380 : 400, y0 = K ? 92 : 290;
  S.offers.forEach((of, i) => {
    const info = choiceInfo(of.o), x = x0 + i * (cw + cg), afford = G.coins >= of.price;
    if (UI.button(c, 'sh' + i, x, y0, cw, chh, '', {
      disabled: of.sold || !afford, silent: true,
      draw: (c, w, h, foc) => {
        c.globalAlpha = of.sold ? 0.4 : 1;
        panel(c, -w / 2, -h / 2, w, h, { fill: foc ? '#3a2438' : '#271c31', r: 22 });
        if (foc && !of.sold) { rrect(c, -w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 26); c.strokeStyle = info.color; c.lineWidth = 4; c.stroke(); }
        circ(c, 0, -h / 2 + 92, 58); fs(c, '#170f1d', 4); c.save(); c.translate(0, -h / 2 + 92); Icons[info.icon](c, 80, t); c.restore();
        txt(c, info.tag, 0, -h / 2 + 172, 20, info.color, { lw: 4 });
        txt(c, info.name, 0, -h / 2 + 210, 34, P.bone, { font: FONT_TITLE });
        wrapText(c, info.desc, w - 40, 22).forEach((l, k) => txt(c, l, 0, -h / 2 + 252 + k * 27, 22, '#e6dccb', { lw: 4 }));
        if (of.sold) txt(c, 'SOLD', 0, h / 2 - 40, 34, P.fog);
        else { c.save(); c.translate(-36, h / 2 - 40); Icons.coin(c, 30); c.restore(); txt(c, String(of.price), -14, h / 2 - 39, 34, afford ? P.gold : P.rose, { align: 'left' }); }
        c.globalAlpha = 1;
      },
    })) { G.coins -= of.price; of.sold = true; applyChoice(of.o); Sound.play('buy'); }
  });
  const by = K ? 488 : 730, bw = cw, sh = K ? 80 : 76;
  const full = G.player.hp >= G.stats.maxHp;
  if (UI.button(c, 'heal', x0, by, bw, sh, 'Mend · ' + S.heal, { size: 28, icon: 'heal', disabled: G.coins < S.heal || full, sub: '' })) { G.coins -= S.heal; healPlayer(Math.round(G.stats.maxHp * 0.5)); Sound.play('buy'); }
  if (UI.button(c, 'wax', x0 + bw + cg, by, bw, sh, (S.waxBought ? 'Sold out' : 'Wax Heart · ' + S.wax), { size: 26, icon: 'maxhp', disabled: G.coins < S.wax || S.waxBought })) { G.coins -= S.wax; S.waxBought = true; G.bonusHp = (G.bonusHp || 0) + 15; computeStats(); G.player.hp += 15; Sound.play('buy'); }
  if (UI.button(c, 'rer', x0 + 2 * (bw + cg), by, bw, sh, 'New wares · ' + S.reroll, { size: 26, icon: 'reroll', disabled: G.coins < S.reroll })) { G.coins -= S.reroll; S.reroll = Math.round(S.reroll * 1.6); const keep = S.offers; rollShop(); App.shop.reroll = S.reroll; App.shop.heal = S.heal; App.shop.wax = S.wax; App.shop.waxBought = S.waxBought; App.shop.line = 'Fresh from the grave, these.'; Sound.play('coin'); }
  txt(c, 'Mend heals half your health. Wax Heart adds 15 max health.', K ? tx : x0 + 517, K ? 590 : 836, 20, P.fog, { lw: 3 });
  if (UI.button(c, 'descend', tx - 230, K ? 616 : 900, 460, 88, 'Descend to Chapter ' + CHAPTERS[G.chapter + 1].num, { size: 36, hot: '#5a2a36', glow: P.flame2 })) {
    go('chapter', () => { loadChapter(G.chapter + 1); FX.clear(); });
  }
}

/* ------------------------------ RESULTS ------------------------------ */
function endRun(won) {
  if (G.ended) return; G.ended = true;
  Save.data.run = null;
  const S = Save.data, st = S.stats;
  S.coins += G.coins; st.coinsEarned += G.coinsEarned;
  st.kills += G.kills; st.runs++; if (won) { st.wins++; if (G.hard) st.hardWins++; } else st.deaths++;
  st.bestLevel = Math.max(st.bestLevel, G.level);
  st.playTime += G.total;
  if (G.mode === 'endless') st.bestEndless = Math.max(st.bestEndless, G.total);
  G.banked = G.coins;
  checkUnlocks();
  Save.write();
}
function markChapterCleared(i) {
  const st = Save.data.stats;
  st.bestChapter = Math.max(st.bestChapter, i + 1);
  if (G.hard) st.hardBest = Math.max(st.hardBest, i + 1);
  checkUnlocks(); Save.write();
}
function checkUnlocks() {
  const S = Save.data, st = S.stats, U = S.unlocks, WU = S.weaponsUnlocked;
  const un = (obj, key, cond, title, sub) => { if (!obj[key] && cond) { obj[key] = true; toast(title, sub); if (G) G.unlocksThisRun.push(title); } };
  un(U, 'endless', st.bestChapter >= 1, 'Endless Night', 'A new mode on the select screen');
  un(U, 'moth', st.kills + (G && !G.ended ? G.kills : 0) >= 1500, 'Moth', 'A new light to carry');
  un(U, 'sexton', st.bestChapter >= 2, 'Sexton', 'A new light to carry');
  un(U, 'hard', st.bestChapter >= 3, 'Hard Mode', 'Toggle it on the select screen');
  un(U, 'hush', st.bestChapter >= 5, 'Hush', 'A new light to carry');
  un(U, 'crown', st.wins >= 1, "Ninefold's Crown", 'A crown for any character');
  un(WU, 'crows', st.bestLevel >= 25 || (G && G.level >= 25), 'Crow Familiars', 'New weapon in the pool');
  un(WU, 'needles', st.chests >= 8, 'Needle Rain', 'New weapon in the pool');
  un(WU, 'ichor', st.bestEndless >= 600 || (G && G.mode === 'endless' && G.total >= 600), 'Ichor Trail', 'New weapon in the pool');
  un(WU, 'bell', st.wins >= 1, 'Requiem Bell', 'New weapon in the pool');
  Save.write();
}
function resultStats(c, y) {
  const rows = [
    ['Time', fmtTime(G.total)], ['Reached', G.mode === 'endless' ? 'Endless · ' + Math.floor(G.total / 60) + ' min' : 'Chapter ' + CHAPTERS[G.chapter].num],
    ['Level', String(G.level)], ['The dead banished', String(G.kills)], ['Coins kept', String(G.banked || 0)],
  ];
  if (G.mode === 'endless') rows.push(['Best night', fmtTime(Save.data.stats.bestEndless)]);
  rows.forEach((r, i) => { txt(c, r[0], W / 2 - 20, y + i * 46, 30, P.fog, { align: 'right' }); txt(c, r[1], W / 2 + 20, y + i * 46, 30, P.bone, { align: 'left' }); });
  if (G.unlocksThisRun.length) txt(c, 'Unlocked: ' + G.unlocksThisRun.join(', '), W / 2, y + rows.length * 46 + 20, 26, P.gold);
}
function screenGameOver(c, t) {
  drawMenuBG(c, t, 0.65);
  const st = App.st;
  const K = Screen.compact, k = Ease.outCubic(Math.min(1, st / 1.2));
  c.globalAlpha = k;
  txt(c, G.abandoned ? 'You let the flame gutter' : 'Your flame went out', W / 2, K ? 80 : 180, K ? 80 : 96, P.rose, { font: FONT_TITLE, lw: 12 });
  txt(c, 'The dark of Gloam closes over a little puddle of wax.', W / 2, K ? 144 : 260, 28, P.fog);
  c.globalAlpha = 1;
  resultStats(c, K ? 214 : 360);
  if (st < 0.8) return;
  if (UI.button(c, 'again', W / 2 - 330, K ? 590 : 760, 310, K ? 92 : 80, 'Try again', { size: 36, hot: '#5a2a36' })) { const L = App.lastRun; startRun(L.mode, L.ch, L.hard); }
  if (UI.button(c, 'menu', W / 2 + 20, K ? 590 : 760, 310, K ? 92 : 80, 'Main menu', { size: 36 })) { go('title', () => Music.set('menu')); }
}
function screenVictory(c, t) {
  drawMenuBG(c, t, 0.4);
  const st = App.st;
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; c.drawImage(glowSprite('rgba(255,190,90,1)'), W / 2 - 600, -300, 1200, 900); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const K = Screen.compact, sa = clamp((st - 9.6) / 0.8, 0, 1), y0 = K ? 230 : 330;
  drawCharPortrait(c, G.charId, W / 2, K ? 120 : 200, K ? 2 : 2.4, t);
  const fadeOut = K ? 1 - sa : 1; // phones show the ending first, then the results in its place
  const E = STORY.ending; E.forEach((l, i) => { const a = fadeOut * clamp((st - 0.5 - i * 1.3) / 0.9, 0, 1); c.globalAlpha = a; txt(c, l, W / 2, y0 + i * 46, 30, i === E.length - 1 ? P.flame2 : P.bone, { lw: 6 }); });
  { const a = fadeOut * clamp((st - 0.5 - E.length * 1.3) / 0.9, 0, 1); c.globalAlpha = a; txt(c, STORY.epilogue, W / 2, y0 + E.length * 46 + 16, 24, P.fog, { lw: 4 }); }
  c.globalAlpha = 1;
  if (sa <= 0) { if (st > 1 && (Input.confirmP() || Input.mouse.pressed)) App.st = 9.6; return; }
  c.globalAlpha = sa;
  txt(c, G.hard ? 'The Descent is complete · HARD' : 'The Descent is complete', W / 2, K ? 240 : 660, 48, P.gold, { font: FONT_TITLE, lw: 8 });
  resultStats(c, K ? 306 : 715);
  c.globalAlpha = 1;
  if (UI.button(c, 'menu', W / 2 - 180, K ? 612 : 985, 360, K ? 84 : 72, 'Main menu', { size: 34 })) go('title', () => Music.set('menu'));
}

/* ------------------------------ SHRINE ------------------------------ */
function screenShrine(c, t) {
  drawMenuBG(c, t, 0.55);
  const K = Screen.compact;
  txt(c, 'The Wax Shrine', W / 2, K ? 48 : 90, K ? 60 : 80, P.bone, { font: FONT_TITLE, lw: 10 });
  txt(c, 'Offer coins to the shrine. Its blessings last through every death.', W / 2, K ? 100 : 150, K ? 24 : 28, P.fog);
  c.save(); c.translate(K ? W - 170 : W / 2 - 40, K ? 48 : 205); Icons.coin(c, 36); c.restore();
  txt(c, String(Save.data.coins), K ? W - 144 : W / 2 - 14, K ? 50 : 207, 40, P.gold, { align: 'left' });
  const cols = K ? 2 : 3, gx = K ? 20 : 30, cw = K ? Math.min(640, (W - 80 - gx) / 2) : 540, ch = 112, gy = 16, x0 = W / 2 - (cols * cw + (cols - 1) * gx) / 2, y0 = K ? 142 : 260;
  if (K) Scroll.begin(c, 'shrine', 0, 128, W, H - 128);
  META_ORDER.forEach((id, i) => {
    const m = META[id], r = metaRank(id), max = m.costs.length, cost = m.costs[r], afford = r < max && Save.data.coins >= cost;
    const x = x0 + (i % cols) * (cw + gx), y = y0 + Math.floor(i / cols) * (ch + gy);
    if (UI.button(c, 'meta' + id, x, y, cw, ch, '', {
      disabled: r >= max || !afford, silent: true,
      draw: (c, w, h, foc) => {
        panel(c, -w / 2, -h / 2, w, h, { fill: foc ? '#3a2438' : '#271c31', r: 18 });
        if (foc) { rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 22); c.strokeStyle = P.flame; c.lineWidth = 3; c.stroke(); }
        circ(c, -w / 2 + 56, 0, 38); fs(c, '#170f1d', 3); c.save(); c.translate(-w / 2 + 56, 0); Icons[m.icon](c, 52, t); c.restore();
        txt(c, m.name, -w / 2 + 110, -24, 30, P.bone, { align: 'left', font: FONT_TITLE });
        txt(c, m.desc, -w / 2 + 110, 10, 21, '#e6dccb', { align: 'left', lw: 4 });
        for (let k = 0; k < max; k++) { rrect(c, -w / 2 + 110 + k * 26, 30, 20, 12, 4); c.fillStyle = k < r ? P.flame : '#3a2c44'; c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke(); }
        if (r >= max) txt(c, 'MAX', w / 2 - 24, 0, 28, P.flame2, { align: 'right' });
        else { c.save(); c.translate(w / 2 - 96, 0); Icons.coin(c, 26); c.restore(); txt(c, String(cost), w / 2 - 76, 1, 30, afford ? P.gold : P.rose, { align: 'left' }); }
      },
    })) { Save.data.coins -= cost; Save.data.meta[id] = r + 1; Save.write(); Sound.play('buy'); }
  });
  if (K) Scroll.end(c, y0 + Math.ceil(META_ORDER.length / cols) * (ch + gy) + 10);
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go('title'); }
}

/* ------------------------------ GRIMOIRE ------------------------------ */
function screenGrimoire(c, t) {
  drawMenuBG(c, t, 0.6);
  const K = Screen.compact, up = K ? 60 : 0;
  txt(c, 'Grimoire', W / 2, K ? 48 : 90, K ? 60 : 80, P.bone, { font: FONT_TITLE, lw: 10 });
  const S = Save.data, st = S.stats;
  const rows = [
    ['Endless Night', 'Clear Chapter I', S.unlocks.endless], ['Moth', 'Banish 1,500 of the dead (' + Math.min(1500, st.kills) + ')', S.unlocks.moth],
    ['Sexton', 'Clear Chapter II', S.unlocks.sexton], ['Hard Mode', 'Clear Chapter III', S.unlocks.hard], ['Hush', 'Clear Chapter V', S.unlocks.hush],
    ["Ninefold's Crown", 'Finish the campaign', S.unlocks.crown], ['Crow Familiars', 'Reach level 25 (best ' + st.bestLevel + ')', S.weaponsUnlocked.crows],
    ['Needle Rain', 'Open 8 reliquaries (' + Math.min(8, st.chests) + ')', S.weaponsUnlocked.needles], ['Ichor Trail', 'Survive 10:00 in Endless Night', S.weaponsUnlocked.ichor],
    ['Requiem Bell', 'Finish the campaign', S.weaponsUnlocked.bell],
  ];
  if (K) Scroll.begin(c, 'grim', 0, 96, W, H - 96);
  rows.forEach((r, i) => {
    const x = W / 2 - 560 + (i % 2) * 580, y = 170 - up + Math.floor(i / 2) * 104;
    panel(c, x, y, 540, 88, { fill: r[2] ? '#2e2238' : '#1d1624', r: 16 });
    c.save(); c.translate(x + 44, y + 44); if (r[2]) { circ(c, 0, 0, 18); fs(c, P.flame, 3); line(c, -7, 0, -2, 6, OUT, 4); line(c, -2, 6, 8, -6, OUT, 4); } else Icons.lock(c, 34); c.restore();
    txt(c, r[0], x + 84, y + 30, 30, r[2] ? P.bone : '#8a7d96', { align: 'left', font: FONT_TITLE });
    txt(c, r[1], x + 84, y + 64, 21, r[2] ? P.fog : '#6d6077', { align: 'left', lw: 4 });
  });
  const ss = [['Runs', st.runs], ['Victories', st.wins], ['Hard victories', st.hardWins], ['Dead banished', st.kills], ['Bosses laid to rest', st.bossKills], ['Best endless', fmtTime(st.bestEndless)], ['Highest level', st.bestLevel], ['Time in the dark', fmtTime(st.playTime)]];
  ss.forEach((r, i) => { const x = W / 2 - 600 + (i % 4) * 300, y = 720 - up + Math.floor(i / 4) * 80; txt(c, String(r[1]), x + 150, y, 36, P.bone); txt(c, r[0], x + 150, y + 34, 20, P.fog, { lw: 3 }); });
  if (K) Scroll.end(c, 806);
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go('title'); }
}

/* ------------------------------ BESTIARY ------------------------------ */
// draws a creature as a flat one-colour silhouette (undiscovered entries), so no colour or detail leaks through
const _silCv = document.createElement('canvas');
function drawSilhouette(c, half, draw, col) {
  const res = 2, n = Math.ceil(half * 2 * res);
  if (_silCv.width < n) { _silCv.width = n; _silCv.height = n; }
  const o = _silCv.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, n, n);
  o.translate(n / 2, n / 2); o.scale(res, res); draw(o);
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-in'; o.fillStyle = col; o.fillRect(0, 0, n, n); o.globalCompositeOperation = 'source-over';
  c.drawImage(_silCv, 0, 0, n, n, -half, -half, half * 2, half * 2);
}
// every creature you have banished, drawn and named; the rest stay shadows. Pick one to read its lore.
function screenBestiary(c, t) {
  drawMenuBG(c, t, 0.6);
  const K = Screen.compact;
  txt(c, 'Bestiary', W / 2, K ? 42 : 70, K ? 56 : 76, P.bone, { font: FONT_TITLE, lw: 10 });
  const seen = Save.data.seen, ids = Object.keys(ENEMIES).filter(k => ENEMIES[k].xp > 0), bids = Object.keys(BOSSES);
  const known = ids.filter(k => seen[k]).length + bids.filter(k => seen[k]).length;
  txt(c, known + ' of ' + (ids.length + bids.length) + ' known' + (K ? ' · Tap one to read its lore' : ''), W / 2, K ? 88 : 124, K ? 22 : 26, P.fog);
  if (!App.next && App.bestFocus != null) { UI.focus = App.bestFocus; App.bestFocus = null; }
  let pick = null;
  const tile = (id, key, x, y, w, h, drawFn, name, nameCol, k) => {
    if (UI.button(c, 'bt_' + id, x - w / 2, y - h / 2, w, h, '', { silent: true, draw: (c, w2, h2, foc) => {
      if (!Scroll.sees(y - h / 2, h)) return;
      if (foc) { rrect(c, -w2 / 2, -h2 / 2, w2, h2, 18); c.fillStyle = 'rgba(255,170,80,0.10)'; c.fill(); c.strokeStyle = 'rgba(255,190,110,0.55)'; c.lineWidth = 3; c.stroke(); }
      drawFn(c, foc);
      txt(c, k ? name : '???', 0, h2 / 2 - 18, 19, k ? nameCol : '#6d6077', { lw: 4 });
    } }) && k) { Sound.play('uiClick'); pick = key; }
  };
  if (K) Scroll.begin(c, 'best', 0, 110, W, H - 110);
  const top = K ? 196 : 220, cols = K ? Math.floor((W - 40) / 160) : 11, cw = 160, x0 = W / 2 - (cols * cw) / 2 + cw / 2;
  ids.forEach((id, i) => {
    const x = x0 + (i % cols) * cw, y = top + Math.floor(i / cols) * 158, d = ENEMIES[id], k = seen[id];
    tile(id, 'e_' + id, x, y, 152, 152, (c) => {
      c.save(); c.translate(0, -12 + Math.sin(t * 2 + i) * 3); const sc = 34 / Math.max(18, d.r); c.scale(1.3 * sc, 1.3 * sc); if (!k) c.globalAlpha = 0.6;
      WorldArt.shadow(c, 0, d.r * 0.9, d.r * 0.9);
      const ea = { seed: i, look: Math.sin(t + i), face: 1, charge: 0 };
      if (k) EnemyArt[id](c, d.r, t, ea); else drawSilhouette(c, d.r * 2.3, o => EnemyArt[id](o, d.r, t, ea), '#3a2d46');
      c.restore();
    }, d.name, P.bone, k);
  });
  const by = top + Math.ceil(ids.length / cols) * 158 + 20, bcols = K && W < bids.length * 188 + 30 ? 4 : bids.length, bw = K ? 188 : 200, brow = 206, bx0 = W / 2 - (bcols * bw) / 2 + bw / 2;
  bids.forEach((id, i) => {
    const x = bx0 + (i % bcols) * bw, k = seen[id], d = BOSSES[id];
    tile(id, 'b_' + id, x, by + Math.floor(i / bcols) * brow, bw - 10, 180, (c) => {
      c.save(); c.translate(0, -18); c.scale(0.52, 0.52);
      const ba = { phase: 1, state: 'idle', look: 0, face: 1 };
      if (k) BossArt[id](c, d.r, t, ba); else { c.globalAlpha = 0.75; drawSilhouette(c, d.r * 2.5, o => BossArt[id](o, d.r, t, ba), '#3a2d46'); }
      c.restore();
    }, d.name, P.gold, k);
  });
  if (K) Scroll.end(c, by + Math.ceil(bids.length / bcols) * brow - 96);
  else bestiaryPanel(c, ids, bids, by, seen);
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go('title'); }
  else if (pick) openLore(pick, 'bestiary');
}
// lore for whichever creature is in focus
function bestiaryPanel(c, ids, bids, by, seen) {
  const all = ids.map(id => ({ id, boss: false })).concat(bids.map(id => ({ id, boss: true }))), f = all[UI.focus];
  const px = 320, py = by + 104, pw = W - px - 60, ph = H - py - 22;
  panel(c, px, py, pw, ph, { fill: '#1c1424', r: 16 });
  if (f) {
    const k = seen[f.id], d = f.boss ? BOSSES[f.id] : ENEMIES[f.id];
    if (k) {
      txt(c, d.name, px + 30, py + 32, 34, f.boss ? P.gold : P.bone, { align: 'left', font: FONT_TITLE, lw: 6 });
      c.font = '700 34px ' + FONT_TITLE; const nw = c.measureText(d.name).width;
      txt(c, f.boss ? d.title : (LORE_HABITS[d.ai] || ''), px + 30 + nw + 24, py + 34, 22, P.flame2, { align: 'left', lw: 4 });
      const body = f.boss ? LORE_BOSSES[f.id] : LORE_CREATURES[f.id];
      const lines = wrapText(c, body, pw - 60, 24), maxL = Math.floor((ph - 74) / 31);
      lines.slice(0, maxL).forEach((l, j) => txt(c, j === maxL - 1 && lines.length > maxL ? l + ' ...' : l, px + 30, py + 74 + j * 31, 24, P.bone, { align: 'left', lw: 4 }));
      promptBar(c, [{ pad: 'A', key: 'Enter', label: 'Read in Lore' }], px + pw - 150, py + 32, 28);
    } else {
      txt(c, '???', px + 30, py + 32, 34, '#6d6077', { align: 'left', font: FONT_TITLE, lw: 6 });
      txt(c, f.boss ? 'Lay it to rest to learn its story.' : 'Banish one to learn more about it.', px + 30, py + 74, 24, P.fog, { align: 'left', lw: 4 });
    }
  } else txt(c, 'Pick a creature to read about it.', px + 30, py + ph / 2, 24, P.fog, { align: 'left', lw: 4 });
}

/* ------------------------------ LORE ------------------------------ */
// The codex: every page of Gloam's story, unlocked as you play. Tabs on top, pages on the left, the page on the right.
const LORE_LIST = { x: 60, y: 232, w: 500, h: 718, row: 62 }, LORE_LIST_PHONE = { x: 28, y: 186, w: 390, h: 510, row: 74 };
function openLore(key, back) {
  const L = App.lore || (App.lore = { tab: 0, sel: 0, scroll: 0, sy: 0 });
  if (key) { // jump straight to one page, e.g. from the Bestiary
    LORE_TABS.forEach((tb, ti) => { const k = loreEntries(tb.id).findIndex(e => e.key === key); if (k >= 0) { L.tab = ti; L.sel = k; } });
  }
  L.back = back || 'title'; L.focusPending = true; L.snap = true;
  if (back === 'bestiary') App.bestFocus = UI.focus;
  go('lore');
}
function loreArt(c, e, size, t, sil) {
  const a = e.art, open = e.open, small = size < 80;
  c.save();
  if (a.kind === 'icon') { if (!open) c.globalAlpha = 0.35; Icons[a.id](c, size * (small ? 0.85 : 0.62), t); }
  else if (a.kind === 'pickup') { const s = size / (small ? 30 : 44); c.scale(s, s); WorldArt.pickup(c, a.id, t, 0, 1); }
  else if (a.kind === 'char') drawCharPortrait(c, a.id, 0, size * 0.16, size / 80, t, !open);
  else if (a.kind === 'place') {
    const ch = CHAPTERS[a.id];
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = open ? 0.55 : 0.15; c.drawImage(glowSprite('rgba(255,140,60,1)'), -size * 0.55, -size * 0.55, size * 1.1, size * 1.1);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    txt(c, ch.num, 0, 0, size * 0.5, open ? P.bone : '#5d5066', { font: FONT_TITLE, lw: Math.max(4, size * 0.06) });
  } else if (a.kind === 'enemy') {
    const d = ENEMIES[a.id], sc = size / (small ? 2.7 : 2.4) / Math.max(18, d.r); c.scale(sc, sc);
    const ea = { seed: 3, look: Math.sin(t), face: 1, charge: 0 };
    if (open) { WorldArt.shadow(c, 0, d.r * 0.9, d.r * 0.9); EnemyArt[a.id](c, d.r, t, ea); }
    else drawSilhouette(c, d.r * 2.3, o => EnemyArt[a.id](o, d.r, t, ea), sil || '#3a2d46');
  } else if (a.kind === 'boss') {
    const d = BOSSES[a.id], sc = size / (small ? 2.6 : 3.4) / d.r; c.translate(0, small ? 0 : size * 0.08); c.scale(sc, sc);
    const ba = { phase: 1, state: 'idle', look: 0, face: 1 };
    if (open) BossArt[a.id](c, d.r, t, ba); else drawSilhouette(c, d.r * 2.5, o => BossArt[a.id](o, d.r, t, ba), sil || '#3a2d46');
  }
  c.restore();
}
function screenLore(c, t) {
  drawMenuBG(c, t, 0.62);
  const L = App.lore || (App.lore = { tab: 0, sel: 0, scroll: 0, sy: 0, back: 'title' });
  const K = Screen.compact;
  txt(c, 'Lore', W / 2, K ? 42 : 70, K ? 56 : 76, P.bone, { font: FONT_TITLE, lw: 10 });
  // page counts across every tab
  let all = 0, found = 0; const tabs = LORE_TABS.map(tb => { const es = loreEntries(tb.id); all += es.length; const f = es.filter(e => e.open).length; found += f; return { es, f }; });
  txt(c, found + ' of ' + all + ' pages found', K ? W - 30 : W / 2, K ? 46 : 122, 24, P.fog, { lw: 4, align: K ? 'right' : 'center' });
  // tabs (LB/RB or Q/E to flip)
  const NT = LORE_TABS.length, tg = K ? 8 : 12, tw = K ? (W - 32 - (NT - 1) * tg) / NT : 214, tx0 = W / 2 - (NT * tw + (NT - 1) * tg) / 2, ty = K ? 96 : 150, th = K ? 68 : 58;
  let newTab = -1;
  LORE_TABS.forEach((tb, i) => {
    const on = L.tab === i;
    if (UI.button(c, 'lt_' + tb.id, tx0 + i * (tw + tg), ty, tw, th, '', { draw: (c, w, h, foc) => {
      panel(c, -w / 2, -h / 2, w, h, { fill: on ? '#4a2a3e' : foc ? '#3a2838' : '#241a2e', r: 14, innerCol: on ? 'rgba(255,170,80,0.55)' : undefined });
      if (foc) { rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 18); c.strokeStyle = 'rgba(255,190,110,0.6)'; c.lineWidth = 3; c.stroke(); }
      txt(c, tb.name, 0, K ? -9 : -6, K ? 25 : 27, on ? '#fff1d6' : P.bone, { lw: 5 });
      txt(c, tabs[i].f + '/' + tabs[i].es.length, 0, 17, 15, on ? P.flame2 : P.fog, { lw: 3 });
    } })) newTab = i;
  });
  const prevT = Input.gpP(4) || Input.keyP('KeyQ'), nextT = Input.gpP(5) || Input.keyP('KeyE');
  if (UI.lockT <= 0 && (prevT || nextT)) { newTab = (L.tab + (nextT ? 1 : NT - 1)) % NT; Sound.play('uiHover'); }
  if (Input.usingPad()) { padGlyph(c, 'LB', tx0 - 44, ty + 29, 34); padGlyph(c, 'RB', tx0 + NT * (tw + tg) - tg + 44, ty + 29, 34); }
  else if (!Input.usingTouch()) { keyCap(c, 'Q', tx0 - 40, ty + 29, 30); keyCap(c, 'E', tx0 + NT * (tw + tg) - tg + 40, ty + 29, 30); }
  if (newTab >= 0 && newTab !== L.tab) { L.tab = newTab; L.sel = 0; L.scroll = 0; L.snap = true; L.focusPending = true; }
  const es = tabs[L.tab].es;
  if (L.sel >= es.length) L.sel = 0;
  // the page list (scrolls; only rows inside the list can be clicked)
  const LL = K ? LORE_LIST_PHONE : LORE_LIST, base = UI.items.length;
  if (L.focusPending) { UI.focus = base + L.sel; L.focusPending = false; }
  const fIdx = UI.focus - base; if (fIdx >= 0 && fIdx < es.length && fIdx !== L.sel) { L.sel = fIdx; L.follow = true; }
  const maxScroll = Math.max(0, es.length * LL.row - 8 - LL.h);
  const m = Input.mouse;
  if (m.wheel && m.x >= LL.x && m.x <= LL.x + LL.w && m.y >= LL.y && m.y <= LL.y + LL.h) L.scroll += m.wheel * LL.row * 2;
  const td = Touch.drag;
  if (td.on && td.x0 >= LL.x && td.x0 <= LL.x + LL.w && td.y0 >= LL.y && td.y0 <= LL.y + LL.h) { L.scroll -= td.dy; L.sy -= td.dy; L.fling = lerp(L.fling || 0, -td.dy, 0.5); }
  else if (L.fling) { L.scroll += L.fling; L.fling *= 0.93; if (Math.abs(L.fling) < 0.3) L.fling = 0; }
  if (L.follow || L.snap) { const sy = L.sel * LL.row; if (sy < L.scroll) L.scroll = sy; if (sy + LL.row > L.scroll + LL.h) L.scroll = sy + LL.row - LL.h; L.follow = false; }
  L.scroll = clamp(L.scroll, 0, maxScroll);
  if (L.snap) { L.sy = L.scroll; L.snap = false; } else L.sy = lerp(L.sy, L.scroll, 0.3);
  panel(c, LL.x - 12, LL.y - 12, LL.w + 24, LL.h + 24, { fill: '#160f1c', r: 18 });
  c.save(); rrect(c, LL.x - 6, LL.y - 6, LL.w + 12, LL.h + 12, 14); c.clip();
  es.forEach((e, i) => {
    const y = LL.y + i * LL.row - L.sy, vis = y + LL.row > LL.y - 10 && y < LL.y + LL.h + 10, chosen = L.sel === i;
    if (UI.button(c, 'le_' + e.key, LL.x, y, LL.w, LL.row - 8, '', { clip: [LL.y, LL.y + LL.h], silent: true, draw: (c, w, h, foc) => {
      if (!vis) return;
      panel(c, -w / 2, -h / 2, w, h, { fill: chosen ? '#3a2234' : '#241a2e', r: 12, shadow: false, innerCol: chosen ? 'rgba(255,170,80,0.5)' : undefined });
      if (foc) { rrect(c, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 14); c.strokeStyle = P.flame; c.globalAlpha = 0.6; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
      c.save(); c.translate(-w / 2 + 34, 0); if (e.open || e.art.kind !== 'icon') loreArt(c, e, 46, t, '#4a3d58'); else Icons.lock(c, 28); c.restore();
      txt(c, e.open ? e.name : '???', -w / 2 + 70, 1, 25, e.open ? (chosen ? '#fff1d6' : P.bone) : '#6d6077', { align: 'left', lw: 4 });
    } })) { L.sel = i; }
  });
  c.restore();
  if (maxScroll > 0) { // scroll bar
    const bh = LL.h * LL.h / (LL.h + maxScroll), by = LL.y + (LL.h - bh) * (L.sy / maxScroll);
    rrect(c, LL.x + LL.w + 2, LL.y, 6, LL.h, 3); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fill();
    rrect(c, LL.x + LL.w + 2, by, 6, bh, 3); c.fillStyle = 'rgba(255,190,110,0.5)'; c.fill();
  }
  // the page itself
  const e = es[L.sel], px = K ? 446 : 610, py = K ? 176 : 220, pw = W - px - (K ? 16 : 60), ph = H - py - (K ? 12 : 40);
  // phones: a smaller picture, and long pages scroll
  const as = K ? 150 : 230, ax = K ? 110 : 170, ay = K ? 100 : 150, ty0 = K ? 72 : 110, body = K ? 220 : 340;
  panel(c, px, py, pw, ph, { fill: '#1c1424', r: 20 });
  if (L.shown !== e.key) { L.shown = e.key; Scroll.reset('lorepage'); }
  if (K) Scroll.begin(c, 'lorepage', px + 6, py + 6, pw - 12, ph - 12);
  let bottom = 0;
  for (let k = 0; k < 3; k++) { c.globalAlpha = 0.05; line(c, px + 30, py + body - 44 + k * 6, px + pw - 30, py + body - 44 + k * 6, P.bone, 2); } c.globalAlpha = 1;
  c.save(); c.translate(px + ax, py + ay + Math.sin(t * 2) * 4); loreArt(c, e, as, t); c.restore();
  const tx = px + (K ? 216 : 330), tmax = pw - (K ? 240 : 370);
  if (e.open) {
    const nameSize = K ? 48 : e.name.length > 18 ? 58 : 68;
    txt(c, e.name, tx, py + ty0, nameSize, L.tab === 4 ? P.gold : P.bone, { align: 'left', font: FONT_TITLE, lw: 9 });
    wrapText(c, e.sub || '', tmax, 26).slice(0, 2).forEach((l, k) => txt(c, l, tx, py + ty0 + (K ? 50 : 65) + k * 32, 26, P.flame2, { align: 'left', lw: 4 }));
    let y = py + body; const bw = pw - 100;
    wrapText(c, e.text, bw, 30).forEach(l => { txt(c, l, px + 50, y, 30, P.bone, { align: 'left', lw: 4 }); y += 42; });
    if (e.quote) { y += 16; wrapText(c, 'Last words: "' + e.quote + '"', bw, 27).forEach(l => { txt(c, l, px + 50, y, 27, P.gold, { align: 'left', lw: 4 }); y += 38; }); }
    (e.extra || []).forEach(x => { y += 16; wrapText(c, x, bw, 25).forEach(l => { txt(c, l, px + 50, y, 25, P.lilac, { align: 'left', lw: 4 }); y += 34; }); });
    bottom = y + 10;
  } else {
    txt(c, '???', tx, py + ty0, K ? 48 : 68, '#6d6077', { align: 'left', font: FONT_TITLE, lw: 9 });
    txt(c, 'This page is still lost in the dark.', tx, py + ty0 + 65, 26, P.fog, { align: 'left', lw: 4 });
    c.save(); c.translate(px + 80, py + body + 20); Icons.lock(c, 44); c.restore();
    if (e.hint) wrapText(c, 'To find it: ' + e.hint, pw - 200, 30).forEach((l, k) => txt(c, l, px + 120, py + body + 20 + k * 40, 30, P.fog, { align: 'left', lw: 4 }));
  }
  if (K) Scroll.end(c, bottom);
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go(L.back || 'title'); }
}

/* ------------------------------ SETTINGS ------------------------------ */
function screenSettings(c, t) {
  if (App.settingsBack === 'play') { renderWorld(c, 1, G.total); c.fillStyle = 'rgba(8,4,12,0.88)'; c.fillRect(0, 0, W, H); }
  else drawMenuBG(c, t, 0.6);
  const K = Screen.compact;
  txt(c, 'Settings', W / 2, K ? 48 : 80, K ? 60 : 80, P.bone, { font: FONT_TITLE, lw: 10 });
  const S = Save.data.settings, lx = K ? W / 2 - 340 : W / 2 - 760, rx = K ? W / 2 - 260 : W / 2 + 120, bh = K ? 78 : 64; // phones: one scrolling column
  let y = K ? 112 : 150;
  if (K) Scroll.begin(c, 'settings', 0, 96, W, H - 96);
  const slider = (id, label, key) => {
    txt(c, label, lx, y + 32, 30, P.bone, { align: 'left' });
    if (UI.button(c, id + '-', lx + 220, y, 64, 64, '–', { size: 40 })) { S[key] = Math.max(0, Math.round((S[key] - 0.1) * 10) / 10); Sound.applyVolumes(); Save.write(); }
    rrect(c, lx + 300, y + 22, 300, 20, 10); fs(c, '#1a1020', 3); rrect(c, lx + 300, y + 22, 300 * S[key], 20, 10); c.fillStyle = P.flame; c.fill();
    txt(c, Math.round(S[key] * 100) + '%', lx + 450, y + 33, 20, '#fff', { lw: 4 });
    if (UI.button(c, id + '+', lx + 616, y, 64, 64, '+', { size: 40 })) { S[key] = Math.min(1, Math.round((S[key] + 0.1) * 10) / 10); Sound.applyVolumes(); Save.write(); }
    y += 80;
  };
  slider('mv', 'Master', 'master'); slider('muv', 'Music', 'music'); slider('sv', 'Effects', 'sfx');
  const toggle = (id, label, val, fn, sub) => { if (UI.button(c, id, lx, y, 680, bh, label + ': ' + val, { size: 30, sub })) fn(); y += bh + 12; };
  toggle('shake', 'Screen shake', S.shake > 0 ? 'On' : 'Off', () => { S.shake = S.shake > 0 ? 0 : 1; Save.write(); });
  toggle('camf', 'Camera lock-on sway', S.camFollow ? 'On' : 'Off', () => { S.camFollow = !S.camFollow; Save.write(); });
  toggle('rfx', 'Reduce effects', S.reduceFx ? 'On' : 'Off', () => { S.reduceFx = !S.reduceFx; Save.write(); });
  toggle('cb', 'Colorblind danger color', S.colorblind ? 'Yellow' : 'Red', () => { S.colorblind = !S.colorblind; Save.write(); });
  toggle('dn', 'Damage numbers', S.dmgNums ? 'On' : 'Off', () => { S.dmgNums = !S.dmgNums; Save.write(); });
  const aimNames = { auto: 'Auto-target nearest', hybrid: 'Mouse when moved, else auto', mouse: 'Always mouse' };
  if (!Input.usingTouch()) toggle('aim', 'Aim', aimNames[S.aim], () => { S.aim = S.aim === 'auto' ? 'hybrid' : S.aim === 'hybrid' ? 'mouse' : 'auto'; Save.write(); });
  if (document.fullscreenEnabled || !Input.usingTouch()) toggle('fs', 'Fullscreen', document.fullscreenElement ? 'On' : 'Off', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) { } });
  // right column: keyboard rebinding, controller layout or touch help
  let ry = K ? y : 150;
  if (Input.usingTouch() && !Input.gp.connected) {
    if (UI.button(c, 'rumble', K ? lx : rx - 40, ry, K ? 680 : 600, bh, 'Vibration: ' + (S.rumble ? 'On' : 'Off'), { size: 30 })) { S.rumble = !S.rumble; Save.write(); if (S.rumble) Input.rumble(0.4, 0.6, 220); }
    ry += bh + 40;
    ['Drag anywhere on the left side to move.', 'Tap anywhere on the right side to dash.', 'Your weapons aim and fire on their own.'].forEach(l => { txt(c, l, rx + 260, ry, 26, P.fog, { lw: 4 }); ry += 38; });
    ry -= 30;
  } else {
    if (App.ctlTab === undefined) App.ctlTab = Input.usingPad() ? 'pad' : 'kb';
    if (UI.button(c, 'tabkb', rx + 40, ry, 250, 56, 'Keyboard', { size: 26, fill: App.ctlTab === 'kb' ? '#4a2a3e' : '#221a2a' })) App.ctlTab = 'kb';
    if (UI.button(c, 'tabpad', rx + 310, ry, 250, 56, 'Controller', { size: 26, fill: App.ctlTab === 'pad' ? '#4a2a3e' : '#221a2a' })) App.ctlTab = 'pad';
    ry += 76;
    if (App.ctlTab === 'kb') {
      for (const k of ['up', 'left', 'down', 'right', 'dash']) {
        const waiting = App.rebind === k;
        txt(c, k[0].toUpperCase() + k.slice(1), rx + 40, ry + 32, 28, P.bone, { align: 'left' });
        const keyName = Input.binds[k][0].replace('Key', '').replace('Arrow', '').replace('Left', ' L').replace('Right', ' R');
        if (UI.button(c, 'rb' + k, rx + 220, ry, 300, 64, waiting ? 'Press a key...' : keyName, { size: 28, hot: waiting ? '#5a2a36' : undefined })) {
          App.rebind = k;
          Input.capture = code => { if (code !== 'Escape') { Save.data.settings.binds = Save.data.settings.binds || {}; Save.data.settings.binds[k] = code; Save.applyBinds(); Save.write(); } App.rebind = null; Sound.play('uiClick'); };
        }
        ry += 76;
      }
      if (UI.button(c, 'rbreset', rx + 220, ry, 300, 56, 'Default keys', { size: 24 })) { Save.data.settings.binds = null; Save.applyBinds(); Save.write(); }
      ry += 70;
      txt(c, 'Arrow keys always move. Esc or P pauses.', rx + 260, ry + 10, 20, P.fog, { lw: 3 });
    } else {
      const rows = [['LS', 'Move (D-pad too)'], ['RS', 'Aim (overrides auto-aim)'], ['A', 'Dash  ·  RB and RT dash too'], ['Start', 'Pause  ·  B resumes'], ['DP', 'Menus  ·  A choose, B back'], ['Y', 'Reroll a level-up']];
      rows.forEach(([g, l], i) => { const yy = ry + 22 + i * 46; padGlyph(c, g, rx + 80, yy, 36); txt(c, l, rx + 130, yy + 1, 24, P.bone, { align: 'left', lw: 4 }); });
      ry += rows.length * 46 + 10;
      if (UI.button(c, 'rumble', rx + 40, ry, 520, 60, 'Vibration: ' + (S.rumble ? 'On' : 'Off'), { size: 28 })) { S.rumble = !S.rumble; Save.write(); if (S.rumble) Input.rumble(0.4, 0.6, 220); }
      ry += 72;
      txt(c, Input.gp.connected ? 'Connected: ' + Input.gp.id.replace(/\s*\(.*$/, '').slice(0, 44) : 'No controller found. Press any button on it.', rx + 300, ry + 6, 20, Input.gp.connected ? '#9fe08f' : P.fog, { lw: 3 });
    }
  }
  if (App.settingsBack !== 'play') {
    if (App.confirm === 'reset') {
      txt(c, 'Erase all progress, coins and unlocks of "' + Profiles.current().name + '"?', rx + 260, ry + 70, 24, P.rose);
      if (UI.button(c, 'rs_yes', rx + 10, ry + 100, 240, bh, 'Erase', { hot: '#6a1a2a', size: 28 })) { Save.reset(); App.confirm = null; Sound.play('deny'); }
      if (UI.button(c, 'rs_no', rx + 270, ry + 100, 240, bh, 'Cancel', { size: 28 })) App.confirm = null;
    } else if (UI.button(c, 'reset', K ? rx + 110 : rx + 220, ry + 60, 300, K ? 78 : 56, 'Reset progress', { size: 24, hot: '#5a1a2a' })) App.confirm = 'reset';
  }
  if (K) Scroll.end(c, ry + 210);
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0 && !App.rebind)) {
    if (!UI.activated) Sound.play('uiBack');
    App.confirm = null;
    if (App.settingsBack === 'play') go('play', () => { App.overlay = 'pause'; App.ov = { t: 0 }; });
    else go('title');
  }
}

/* ------------------------------ CREDITS ------------------------------ */
function screenCredits(c, t) {
  drawMenuBG(c, t, 0.6);
  const K = Screen.compact;
  drawLogo(c, W / 2, K ? 140 : 230, K ? 100 : 130, t);
  const lines = ['Created by Aiden', 'Design, code, art and sound by Claude (Anthropic)', '', 'Every creature is drawn with paths. Every sound is synthesized.', 'No images. No audio files. Just a little wax and a lot of dark.', '', 'Fonts: Pirata One and Grenze (Google Fonts)'];
  lines.forEach((l, i) => txt(c, l, W / 2, K ? 232 + i * 44 : 360 + i * 50, i < 2 ? 34 : 30, i < 2 ? P.flame2 : P.bone, { lw: 5 }));
  ['mourn', 'rattle', 'drown', 'doll', 'wraithling', 'bloat', 'choirling'].forEach((id, i) => { c.save(); c.translate(W / 2 - 480 + i * 160, (K ? 620 : 820) + Math.sin(t * 2 + i) * 6); c.scale(1.8, 1.8); EnemyArt[id](c, ENEMIES[id].r, t, { seed: i, look: Math.sin(t + i), face: 1 }); c.restore(); });
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true }) || (Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go('title'); }
}

/* ------------------------------ ACCOUNTS ------------------------------ */
function saveHasProgress(d) { return !!d && ((d.stats && (d.stats.runs > 0 || d.stats.kills > 0)) || d.coins > 0); }
function accountSummary(d) {
  if (!d) return 'No progress yet';
  const st = d.stats || {}, bits = [];
  bits.push(st.wins > 0 ? 'Campaign finished' + (st.wins > 1 ? ' ' + st.wins + ' times' : '') : 'Chapters cleared ' + (st.bestChapter || 0) + ' of ' + CHAPTERS.length);
  bits.push((d.coins || 0).toLocaleString() + ' coins');
  bits.push((st.runs || 0) + (st.runs === 1 ? ' run' : ' runs'));
  return bits.join('  ·  ');
}
function afterAccountSwitch() {
  Sound.applyVolumes(); App.sel = {}; App.ctlTab = undefined;
  toast('Playing as ' + Profiles.current().name, 'Progress now saves to this account', 'ACCOUNT');
}
function newAccountDialog() {
  if (Profiles.full()) { toast('Account limit reached', 'Remove an account first (' + PROFILE_MAX + ' max)', 'ACCOUNTS'); return; }
  const cur = Profiles.current(), has = saveHasProgress(Save.data);
  TextModal.open({
    title: 'New account',
    text: 'Accounts are kept in this browser. To play on another device, use a transfer code.',
    fields: [{ id: 'name', label: 'Name', value: '', max: 20, placeholder: 'Player ' + (Profiles.list().length + 1) }],
    check: { label: 'Bring the progress from "' + cur.name + '" (it stays there too)', value: has },
    buttons: [
      { label: 'Cancel' },
      { label: 'Create', primary: true, fn: v => {
        const id = Profiles.create(v.name, v.check ? JSON.parse(JSON.stringify(Save.data)) : null);
        if (!id) return 'This browser could not save the account.';
        Profiles.switchTo(id); afterAccountSwitch(); return true;
      } },
    ],
  });
}
function renameAccountDialog(id) {
  const p = Profiles.get(id); if (!p) return;
  TextModal.open({
    title: 'Rename account', fields: [{ id: 'name', label: 'Name', value: p.name, max: 20 }],
    buttons: [{ label: 'Cancel' }, { label: 'Save', primary: true, fn: v => { Profiles.rename(id, v.name); return true; } }],
  });
}
function deleteAccountDialog(id) {
  const p = Profiles.get(id); if (!p) return;
  TextModal.open({
    title: 'Remove "' + p.name + '"?',
    text: 'This erases that account\'s progress from this browser for good. Copy its transfer code first if you might want it back.',
    buttons: [{ label: 'Keep it', primary: true }, { label: 'Remove', danger: true, fn: () => { Profiles.remove(id); Sound.play('deny'); return true; } }],
  });
}
function exportCodeDialog() {
  const code = Profiles.exportCode();
  TextModal.open({
    title: 'Transfer code',
    text: 'Copy this code, then on the other device open Accounts and choose "Enter transfer code". It holds all of "' + Profiles.current().name + '"\'s progress.',
    fields: [{ id: 'code', value: code, multiline: true, readonly: true }],
    buttons: [
      { label: 'Close' },
      { label: 'Copy code', primary: true, fn: (v, m) => { copyText(code).then(ok => m.error(ok ? 'Copied!' : 'Select the code and copy it by hand.')); return false; } },
    ],
  });
}
function importCodeDialog() {
  if (Profiles.full()) { toast('Account limit reached', 'Remove an account first (' + PROFILE_MAX + ' max)', 'ACCOUNTS'); return; }
  TextModal.open({
    title: 'Enter transfer code',
    text: 'Paste a code from another device. It becomes a new account here, so nothing on this device is replaced.',
    fields: [{ id: 'code', multiline: true, placeholder: 'LW1.…' }],
    buttons: [
      { label: 'Cancel' },
      { label: 'Add account', primary: true, fn: v => {
        const r = Profiles.parseCode(v.code); if (r.error) return r.error;
        let name = r.name; const taken = n => Profiles.list().some(q => q.name === n);
        for (let i = 2; taken(name) && i < 99; i++) name = r.name.slice(0, 17) + ' ' + i;
        const id = Profiles.create(name, r.save); if (!id) return 'This browser could not save the account.';
        Profiles.switchTo(id); afterAccountSwitch(); return true;
      } },
    ],
  });
}
function screenAccounts(c, t) {
  drawMenuBG(c, t, 0.6);
  const K = Screen.compact;
  txt(c, 'Accounts', W / 2, K ? 48 : 80, K ? 60 : 80, P.bone, { font: FONT_TITLE, lw: 10 });
  txt(c, 'Each account keeps its own progress in this browser. Use a transfer code to move one to another device.', W / 2, K ? 104 : 150, K ? 22 : 24, P.fog, { lw: 4 });
  const modal = TextModal.isOpen();
  const list = Profiles.list(), active = Profiles.current().id;
  const rw = K ? Math.min(840, W - 80 - 352) : 840, rx = K ? W / 2 - (rw + 352) / 2 : W / 2 - 600, rh = 76;
  let y = K ? 146 : 200;
  if (K) Scroll.begin(c, 'accts', 0, 134, W, 460);
  for (const p of list) {
    const isAct = p.id === active, d = Profiles.peek(p.id);
    if (UI.button(c, 'acc_' + p.id, rx, y, rw, rh, '', {
      noKey: modal,
      draw: (c, w, h, foc) => {
        panel(c, -w / 2, -h / 2, w, h, { fill: isAct ? '#3a2234' : foc ? '#4a2a3e' : '#2e2238', r: 16, innerCol: isAct || foc ? 'rgba(255,170,80,0.45)' : undefined });
        if (foc && !modal) { rrect(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 20); c.strokeStyle = P.flame; c.lineWidth = 3; c.stroke(); }
        txt(c, p.name, -w / 2 + 28, -12, 32, isAct ? P.flame2 : P.bone, { align: 'left', lw: 5 });
        txt(c, accountSummary(d), -w / 2 + 28, 20, 19, P.fog, { align: 'left', lw: 3 });
        txt(c, isAct ? 'Playing' : 'Switch to', w / 2 - 26, 0, 22, isAct ? P.flame : P.lilac, { align: 'right', lw: 4 });
      },
    }) && !modal && !isAct) { Profiles.switchTo(p.id); afterAccountSwitch(); }
    if (UI.button(c, 'accr_' + p.id, rx + rw + 16, y + 6, 160, rh - 12, 'Rename', { size: 24, noKey: modal }) && !modal) renameAccountDialog(p.id);
    if (UI.button(c, 'accd_' + p.id, rx + rw + 192, y + 6, 160, rh - 12, 'Remove', { size: 24, noKey: modal, disabled: isAct, hot: '#5a1a2a' }) && !modal) deleteAccountDialog(p.id);
    y += rh + 12;
  }
  if (K) Scroll.end(c, y);
  const by = K ? 612 : H - 110, bw = K ? Math.min(400, (W - 80 - 40) / 3) : 330, ah = K ? 84 : 64, ax = i => K ? W / 2 - bw / 2 + (i - 1) * (bw + 20) : W / 2 - 520 + i * 350;
  if (UI.button(c, 'acc_new', ax(0), by, bw, ah, 'New account', { size: 28, hot: '#5a2a36', noKey: modal, disabled: Profiles.full() }) && !modal) newAccountDialog();
  if (UI.button(c, 'acc_exp', ax(1), by, bw, ah, 'Copy transfer code', { size: 26, noKey: modal }) && !modal) exportCodeDialog();
  if (UI.button(c, 'acc_imp', ax(2), by, bw, ah, 'Enter transfer code', { size: 26, noKey: modal, disabled: Profiles.full() }) && !modal) importCodeDialog();
  if (UI.button(c, 'back', ...backBox(), 'Back', { back: true, noKey: modal }) && !modal || (!modal && Input.backP() && UI.lockT <= 0)) { if (!UI.activated) Sound.play('uiBack'); go('title'); }
}

/* ------------------------------ GALLERY (debug) ------------------------------ */
function screenGallery(c, t) {
  c.fillStyle = '#2a2230'; c.fillRect(0, 0, W, H);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const ids = Object.keys(ENEMIES);
  ids.forEach((id, i) => { const x = 90 + (i % 11) * 172, y = 100 + Math.floor(i / 11) * 165; c.save(); c.translate(x, y); c.scale(2, 2); WorldArt.shadow(c, 0, ENEMIES[id].r * 0.9, ENEMIES[id].r * 0.9); EnemyArt[id](c, ENEMIES[id].r, t, { seed: i, look: t, face: 1, charge: 0 }); c.restore(); txt(c, id, x, y + 80, 18, '#fff'); });
  CHAR_ORDER.forEach((id, i) => drawCharPortrait(c, id, 90 + i * 120, 600, 1.8, t));
  Object.keys(BossArt).forEach((id, i) => { c.save(); c.translate(560 + i * 175, 660); c.scale(0.8, 0.8); BossArt[id](c, BOSSES[id].r, t, { phase: 1, state: 'idle' }); c.restore(); });
  ['soul', 'coin', 'heart', 'magnet', 'bomb', 'freeze', 'chest'].forEach((k, i) => { c.save(); c.translate(100 + i * 80, 760); c.scale(2, 2); WorldArt.pickup(c, k, t, i, k === 'soul' ? 1 : 1); c.restore(); });
  Object.keys(Icons).forEach((k, i) => { c.save(); c.translate(60 + i * 62, 1000); Icons[k](c, 48, t); c.restore(); });
  const props = Object.keys(PROP_DEF);
  props.forEach((k, i) => WorldArt.prop(c, { kind: k, x: 80 + i * 80, y: 900, tilt: 0, hit: 0 }, t));
}
