'use strict';
/* =========================================================================
   ART v3 (bosses) — the eight great dead, redrawn as big chibi set pieces
   in the house style: oversized pale faces, hollow eyes, thick ink, soft
   form shading and one signature glow each so they read across the arena.
   Unit space: r = 80 (scaled from each boss's real radius).
   ========================================================================= */
Object.assign(BossArt, {
  // Mother Mire — a weeping mother rising from a mound of mire, rose-vine arms creeping out
  mire(c, r, t, b) {
    const s = r / 80; c.save(); c.scale(s, s);
    const ph = b.phase || 1, g = t * (b.state === 'lunge' ? 16 : 4), open = b.mouth || 0;
    // gnarled root arms: tapered, knuckled, thorned, ending in clawed hands
    for (let i = 0; i < 8; i++) {
      const sd = i < 4 ? -1 : 1, k = i % 4, w = Math.sin(g + i * 1.7) * 10;
      const bx = -54 + k * 32, by = 18 + sd * 14, ex = bx + (k - 1.5) * 30 + w, ey = sd * (70 + Math.cos(g + i) * 6) + 18;
      const mx = bx + (k - 1.5) * 20, my = 18 + sd * 64;
      const pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8, x = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * mx + u * u * ex, y = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * my + u * u * ey; pts.push([x, y]); }
      for (const [col, extra] of [[OUT, 7], ['#3c4a32', 0]]) for (let j = 0; j < 8; j++) line(c, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], col, 15 - j * 1.1 + extra);
      if (!ART_FLASH) for (let j = 0; j < 7; j++) line(c, pts[j][0] - 2, pts[j][1] - 2, pts[j + 1][0] - 2, pts[j + 1][1] - 2, '#5d7047', 2.4);
      // knuckle and thorns
      circ(c, pts[4][0], pts[4][1], 7); fs(c, '#3c4a32', 3.5);
      for (const j of [2, 6]) { const [x, y] = pts[j]; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + sd * 2, y - sd * -9); c.lineTo(x + 3, y); fs(c, P.bone2, 2); }
      // hand
      c.save(); c.translate(ex, ey);
      for (let f = -2; f <= 1; f++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(f * 6, sd * 9, f * 7 + 2, sd * 16); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#4a5a3e'; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.moveTo(f * 7, sd * 15); c.lineTo(f * 7 + 3, sd * 21); c.lineTo(f * 7 + 4, sd * 14); fs(c, P.bone, 1.4); }
      circ(c, 0, 0, 8); fs(c, '#4a5a3e', 3.5);
      c.restore();
      if (k === 1 || k === 2) { const [x, y] = pts[5]; for (const [dx, dy] of [[-6, -3], [6, 2]]) { ell(c, x + dx, y + dy, 5, 2.4, 0.6); fs(c, P.moss, 1.6); } circ(c, x, y, 6.5); fs(c, ph >= 2 ? P.danger : P.crimson, 3); c.beginPath(); c.arc(x, y, 3, 0, TAU * 0.7); c.strokeStyle = P.blood; c.lineWidth = 1.6; c.stroke(); }
    }
    // mire mound
    tone(c, () => { c.beginPath(); c.moveTo(-96, 40); c.bezierCurveTo(-104, -10, -60, -34, -10, -30); c.bezierCurveTo(50, -34, 104, -6, 96, 40); c.bezierCurveTo(70, 62, -70, 62, -96, 40); c.closePath(); }, '#3a3147', '#251e30', 6, -6, -8);
    if (!ART_FLASH) { c.globalAlpha = 0.6; for (const [x, y, rx] of [[-60, 30, 18], [40, 36, 22], [70, 10, 12]]) { ell(c, x, y, rx, rx * 0.35); c.fillStyle = '#2a4a3a'; c.fill(); } c.globalAlpha = 1; }
    // mud dripping from the rim and lily pads in the muck
    for (const [x, l] of [[-70, 14], [-34, 20], [8, 12], [46, 18], [80, 10]]) { const y = -18 + Math.abs(x) * 0.18; rrect(c, x - 4, y, 8, l + Math.sin(t * 1.4 + x) * 3, 4); fs(c, '#2a2236', 0); }
    for (const [x, y] of [[-48, 44], [30, 48]]) { c.beginPath(); c.ellipse(x, y, 12, 5, 0, 0.3, TAU - 0.1); c.lineTo(x, y); c.closePath(); fs(c, P.moss, 2.5); }
    // grubs peeking from burrows
    for (const [x, y] of [[-70, 18], [64, 28], [-24, 40]]) { ell(c, x, y, 10, 5); fs(c, OUT, 0); c.save(); c.translate(x, y - 3 - Math.abs(Math.sin(t * 3 + x)) * 4); ell(c, 0, 0, 6, 5); fs(c, P.bone, 2.5); hollowEye(c, -2, -1, 1.4, 1.8, null, false); hollowEye(c, 2, -1, 1.4, 1.8, null, false); c.restore(); }
    // roses on the mound
    for (const [x, y] of [[-40, -14], [20, -20], [76, 14], [-84, 28]]) { for (const sd of [-1, 1]) { ell(c, x + sd * 9, y + 4, 6, 3, sd * 0.5); fs(c, P.moss, 2); } circ(c, x, y, 8); fs(c, ph >= 2 ? P.danger : P.crimson, 3.5); c.beginPath(); c.arc(x, y, 4, 0, TAU * 0.75); c.strokeStyle = P.blood; c.lineWidth = 2; c.stroke(); if (ph >= 2) glow(c, x, y, 18, P.danger, 0.35); }
    // hair mass behind the face
    const hy = -38 + Math.sin(t * 1.6) * 3;
    c.beginPath(); c.moveTo(-50, hy - 6); c.bezierCurveTo(-60, hy - 66, 60, hy - 66, 50, hy - 6);
    c.quadraticCurveTo(58, hy + 40, 46, hy + 64); c.lineTo(34, hy + 30); c.lineTo(24, hy + 60); c.lineTo(14, hy + 34); c.lineTo(-14, hy + 34); c.lineTo(-24, hy + 62); c.lineTo(-34, hy + 30); c.lineTo(-46, hy + 66); c.quadraticCurveTo(-58, hy + 40, -50, hy - 6); c.closePath();
    fs(c, '#120d18', 6);
    // face
    tone(c, () => { ell(c, 0, hy, 38, 42); }, P.ghost, P.ghost2, 6, -5, -6);
    shine(c, -16, hy - 26, 9, 5);
    // parted fringe
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, hy - 42); c.bezierCurveTo(sd * 30, hy - 46, sd * 44, hy - 20, sd * 40, hy + 24); c.quadraticCurveTo(sd * 30, hy - 6, sd * 26, hy - 22); c.quadraticCurveTo(sd * 14, hy - 34, 0, hy - 36); c.closePath(); fs(c, '#120d18', 0); }
    const eyeC = ph >= 2 ? P.danger : null;
    hollowEye(c, -14, hy - 2, 10, 13, eyeC); hollowEye(c, 14, hy - 2, 10, 13, eyeC);
    if (ph >= 2) { glow(c, -14, hy, 22, P.danger, 0.4); glow(c, 14, hy, 22, P.danger, 0.4); }
    // black tears
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 17, hy + 8); c.quadraticCurveTo(sd * 21, hy + 24, sd * 17, hy + 34 + Math.sin(t * 2 + sd) * 4); c.quadraticCurveTo(sd * 13, hy + 22, sd * 12, hy + 8); c.closePath(); fs(c, OUT, 0); }
    // mouth
    ell(c, 0, hy + 22, 7 + open * 4, 4 + open * 12); fs(c, OUT, 0);
    if (open > 0.2) for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3.4 - 1.6, hy + 14 - open * 4); c.lineTo(i * 3.4, hy + 20 - open * 2); c.lineTo(i * 3.4 + 1.6, hy + 14 - open * 4); fs(c, P.bone, 0); }
    blush(c, -26, hy + 14, 6, 3); blush(c, 26, hy + 14, 6, 3);
    c.restore();
  },
  // The Bonewright — a big-skulled tailor: top hat bristling with pins, monocle, tape-measure scarf, giant needle
  bonewright(c, r, t, b) {
    const s = r / 70; c.save(); c.scale(s, s);
    const ph = b.phase || 1, sw = Math.sin(t * 2) * 3;
    let na = b.aim !== undefined ? b.aim : 0.4;
    if ((b.face || 1) < 0) na = Math.PI - na;
    // tailcoat
    // red thread (behind) trailing from the needle's eye
    c.beginPath(); const tx = 26 + Math.cos(na) * 40, ty = -2 + Math.sin(na) * 40;
    c.moveTo(tx, ty); c.bezierCurveTo(tx - 20, ty + 40, -60, 40 + sw * 2, -84, 10 + Math.sin(t * 3) * 10);
    c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
    tone(c, () => { c.beginPath(); c.moveTo(-30, -10); c.quadraticCurveTo(-52, 30, -48, 66); c.lineTo(-30 + sw, 74); c.lineTo(-18 + sw, 62); c.lineTo(-6, 72); c.lineTo(6, 72); c.lineTo(18 + sw, 62); c.lineTo(30 + sw, 74); c.lineTo(48, 66); c.quadraticCurveTo(52, 30, 30, -10); c.closePath(); }, '#2e2438', '#1b1424', 6, -5, -5);
    // waistcoat + ribs
    c.beginPath(); c.moveTo(-14, -8); c.lineTo(14, -8); c.lineTo(10, 46); c.lineTo(0, 54); c.lineTo(-10, 46); c.closePath(); fs(c, '#5a1a2e', 4);
    for (let i = 0; i < 4; i++) { circ(c, 0, 4 + i * 11, 3); fs(c, P.gold, 2); }
    // lapels
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 14, -8); c.lineTo(sd * 26, -4); c.lineTo(sd * 12, 30); c.closePath(); fs(c, '#3e3050', 3.5); }
    // tape-measure scarf
    c.beginPath(); c.moveTo(-24, -12); c.quadraticCurveTo(0, 0, 24, -12); c.lineTo(20, 40 + sw); c.lineTo(12, 40 + sw); c.lineTo(14, -2); c.quadraticCurveTo(0, 6, -18, -4); c.closePath(); fs(c, P.gold, 3.5);
    for (let i = 0; i < 6; i++) line(c, 13 + i * 0.2, 4 + i * 6, 17, 4 + i * 6, OUT, 1.6);
    // spool on the back arm
    c.save(); c.translate(-44, 16 + sw * 0.5);
    line(c, 14, -20, 2, -4, OUT, 9); line(c, 14, -20, 2, -4, P.bone2, 4.5);
    rrect(c, -12, -6, 24, 26, 4); fs(c, '#7a5236', 4); rrect(c, -9, -1, 18, 16, 2); fs(c, P.crimson, 3);
    c.restore();
    // needle arm toward aim
    c.save(); c.translate(26, -2); c.rotate(na);
    line(c, 0, 0, 34, 0, OUT, 10); line(c, 0, 0, 34, 0, P.bone2, 5);
    circ(c, 36, 0, 7); fs(c, P.bone, 3.5);
    c.beginPath(); c.moveTo(30, -5); c.lineTo(112, 0); c.lineTo(30, 5); c.closePath(); fs(c, '#d6dae6', 4);
    ell(c, 40, 0, 5, 2.4); fs(c, OUT, 0);
    shine(c, 60, -1.6, 18, 1.2, 0, 0.6);
    c.restore();
    // big skull
    tone(c, () => { c.beginPath(); c.arc(0, -40, 32, Math.PI * 0.82, Math.PI * 2.18); c.quadraticCurveTo(18, -6, 0, -6); c.quadraticCurveTo(-18, -6, -26, -22); c.closePath(); }, P.bone, P.bone2, 6, -5, -5);
    shine(c, -14, -58, 8, 4);
    hollowEye(c, -12, -38, 9, 11, ph >= 2 ? P.danger : null, ph < 2);
    hollowEye(c, 12, -38, 9, 11, ph >= 2 ? P.danger : null, ph < 2);
    // monocle
    circ(c, 12, -38, 13); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = P.gold; c.lineWidth = 3.5; c.stroke();
    if (!ART_FLASH) { c.globalAlpha = 0.25; circ(c, 12, -38, 11); c.fillStyle = '#cfe8ff'; c.fill(); c.globalAlpha = 1; }
    c.beginPath(); c.moveTo(24, -32); c.quadraticCurveTo(32, -10, 22, 8); c.strokeStyle = P.gold; c.lineWidth = 2; c.stroke();
    // nose + grin
    c.beginPath(); c.moveTo(0, -27); c.lineTo(-3.4, -21); c.lineTo(3.4, -21); c.closePath(); fs(c, OUT, 0);
    rrect(c, -14, -17, 28, 8, 3); fs(c, OUT, 0);
    for (let i = -3; i <= 3; i++) { rrect(c, i * 4 - 1.6, -17, 3.2, 3.6, 1); fs(c, P.bone, 0); rrect(c, i * 4 - 1.6, -12.6, 3.2, 3.6, 1); fs(c, P.bone, 0); }
    // top hat with pins
    c.save(); c.translate(0, -70); c.rotate(-0.08);
    ell(c, 0, 0, 38, 7); fs(c, '#1b1424', 5);
    tone(c, () => { rrect(c, -24, -46, 48, 46, 5); }, '#2e2438', '#1b1424', 5, -3, -3);
    rrect(c, -24, -14, 48, 9, 2); fs(c, P.crimson, 3);
    const pins = [P.gold, P.soul, P.rose, P.bile, P.lilac];
    for (let i = 0; i < 5; i++) { const x = -16 + i * 8; line(c, x, -40, x + (i - 2) * 3, -62 - (i % 2) * 6, OUT, 3.4); line(c, x, -40, x + (i - 2) * 3, -62 - (i % 2) * 6, '#d6dae6', 1.6); circ(c, x + (i - 2) * 3, -63 - (i % 2) * 6, 3.6); fs(c, pins[i], 2); }
    c.restore();
    c.restore();
  },
  // The Chandler — a lumpy wax giant with a candelabra crown, one great eye and a ladle of molten wax
  chandler(c, r, t, b) {
    const s = r / 78; c.save(); c.scale(s, s);
    const ph = b.phase || 1, melt = b.melt || 0, open = b.mouth || 0;
    c.save(); c.scale(1 + melt * 0.2, 1 - melt * 0.25); c.translate(0, melt * 30);
    // feet puddle
    ell(c, 0, 66, 76, 14); fs(c, P.wax2, 5);
    // body
    tone(c, () => {
      c.beginPath(); c.moveTo(-62, 60); c.bezierCurveTo(-78, 10, -66, -50, -40, -64); c.quadraticCurveTo(0, -80, 40, -64); c.bezierCurveTo(66, -50, 78, 10, 62, 60);
      for (let i = 0; i <= 8; i++) { const x = 62 - i * 15.5; c.lineTo(x, 60 + ((i % 2) ? 10 + Math.sin(t * 2 + i) * 3 + melt * 10 : 0)); }
      c.closePath();
    }, P.wax, P.wax2, 6, -8, -8);
    // drips
    for (const [x, l] of [[-50, 26], [-22, 34], [30, 22], [52, 30]]) { rrect(c, x - 4, -40, 8, l + 20 + Math.sin(t * 1.5 + x) * 5 + melt * 26, 4); fs(c, P.wax2, 0); }
    shine(c, -34, -46, 12, 6);
    // leather apron
    tone(c, () => { c.beginPath(); c.moveTo(-34, -8); c.lineTo(34, -8); c.lineTo(40, 54); c.lineTo(-40, 54); c.closePath(); }, '#6a3f24', '#4a2a16', 5, -4, -4);
    rrect(c, -18, 14, 36, 18, 4); fs(c, '#4a2a16', 3);
    for (let i = 0; i < 3; i++) { rrect(c, -14 + i * 10, 8, 4, 12, 2); fs(c, P.wax, 2); }
    // great eye
    const lx = Math.cos(b.look || 0) * 6, ly = Math.sin(b.look || 0) * 4;
    tone(c, () => { ell(c, 0, -38, 26, 22); }, P.white, '#e3d8c8', 5, -3, -3);
    circ(c, lx, -38 + ly, 13); fs(c, ph >= 2 ? P.danger : P.flame, 3);
    circ(c, lx, -38 + ly, 6.5); fs(c, OUT, 0);
    circ(c, lx - 4, -42 + ly, 2.6); fs(c, '#fff', 0);
    glow(c, lx, -38 + ly, 30, ph >= 2 ? P.danger : P.flame, 0.35);
    // heavy lid + brows of wax
    c.beginPath(); c.moveTo(-30, -44); c.quadraticCurveTo(0, -70 + Math.sin(t * 0.8) * 2, 30, -44); c.quadraticCurveTo(0, -56, -30, -44); c.closePath(); fs(c, P.wax2, 4);
    // grin
    c.beginPath(); c.moveTo(-22, -12); c.quadraticCurveTo(0, -2 + open * 12, 22, -12); c.quadraticCurveTo(0, 2 + open * 18, -22, -12); c.closePath(); fs(c, OUT, 0);
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 5.6 - 2, -10 + Math.abs(i) * 0.6); c.lineTo(i * 5.6, -5 + Math.abs(i) * 0.4); c.lineTo(i * 5.6 + 2, -10 + Math.abs(i) * 0.6); fs(c, P.wax, 0); }
    // candelabra crown
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32, x = Math.cos(a) * 52, y = -32 + Math.sin(a) * 52, h = 18 + (3 - Math.abs(i - 3)) * 5;
      rrect(c, x - 5, y - h, 10, h + 6, 3); fs(c, P.wax, 3.5);
      line(c, x, y - h, x, y - h - 5, OUT, 2.4);
      candleFlame(c, x, y - h - 9, ph >= 2 ? 13 : 10, t, i * 3);
      glow(c, x, y - h - 12, 26, ph >= 2 ? P.ember : P.flame, 0.4);
    }
    // ladle arm
    c.save(); c.translate(56, -14); c.rotate(-0.6 + Math.sin(t * 1.4) * 0.12 - open * 0.3);
    line(c, 0, 0, 52, 0, OUT, 12); line(c, 0, 0, 52, 0, P.wax2, 6);
    line(c, 52, 0, 100, -4, OUT, 7); line(c, 52, 0, 100, -4, '#8a8598', 3.5);
    c.beginPath(); c.arc(106, -2, 14, -0.2, Math.PI + 0.2); c.closePath(); fs(c, '#6a6574', 4);
    ell(c, 106, -2, 12, 4); fs(c, P.flame, 0); glow(c, 106, -4, 26, P.flame, 0.55);
    c.restore();
    c.restore();
    c.restore();
  },
  // Saint Sorrow — a drowned saint whose skirt is a great bronze bell; she weeps without end
  sorrow(c, r, t, b) {
    const s = r / 80; c.save(); c.scale(s, s);
    const ph = b.phase || 1, ring = b.ring || 0, sway = Math.sin(t * 1.6) * 0.04 + ring * Math.sin(t * 30) * 0.05;
    // halo
    c.save(); c.translate(0, -60);
    glow(c, 0, 0, 90 + ring * 30, ph >= 2 ? P.danger : P.gold, 0.35 + ring * 0.3);
    circ(c, 0, 0, 56 + ring * 6); c.strokeStyle = OUT; c.lineWidth = 12; c.stroke(); c.strokeStyle = ph >= 2 ? P.crimson : P.gold; c.lineWidth = 6; c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.2; line(c, Math.cos(a) * 62, Math.sin(a) * 62, Math.cos(a) * 74, Math.sin(a) * 74, ph >= 2 ? P.crimson : P.gold, 3); }
    if (ph >= 2) { c.beginPath(); c.moveTo(30, -46); c.lineTo(22, -30); c.lineTo(30, -24); c.lineTo(20, -8); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke(); }
    c.restore();
    c.save(); c.rotate(sway);
    // bell skirt
    tone(c, () => { c.beginPath(); c.moveTo(-26, -24); c.bezierCurveTo(-46, -10, -54, 30, -76, 66); c.quadraticCurveTo(0, 82, 76, 66); c.bezierCurveTo(54, 30, 46, -10, 26, -24); c.closePath(); }, '#4b8a8a', '#2e5e62', 6, -8, -8);
    ell(c, 0, 68, 78, 12); fs(c, '#3a7272', 5);
    // stained glass panels
    for (let i = 0; i < 3; i++) {
      const x = -30 + i * 30, col = [P.soul2, P.crimson, P.gold][i];
      c.beginPath(); c.moveTo(x - 9, 50); c.lineTo(x - 7, 14); c.quadraticCurveTo(x, 2, x + 7, 14); c.lineTo(x + 9, 50); c.closePath(); fs(c, col, 4);
      line(c, x - 8, 32, x + 8, 32, OUT, 2.4);
    }
    shine(c, -30, -2, 6, 22, 0.35, 0.3);
    // clapper
    line(c, 0, 66, 0, 84, OUT, 5); circ(c, Math.sin(t * 2) * 4, 90, 9); fs(c, '#3a4040', 4);
    // hooded head
    tone(c, () => { c.beginPath(); c.moveTo(-34, -20); c.bezierCurveTo(-42, -96, 42, -96, 34, -20); c.quadraticCurveTo(0, -10, -34, -20); c.closePath(); }, '#2e5e62', '#1d3e42', 6, -4, -5);
    tone(c, () => { ell(c, 0, -52, 26, 28); }, P.ghost, P.ghost2, 5, -3, -4);
    shine(c, -10, -68, 6, 3.4);
    const ec = ph >= 2 ? P.danger : null;
    hollowEye(c, -10, -52, 7, 9, ec); hollowEye(c, 10, -52, 7, 9, ec);
    // brows of grief
    line(c, -16, -66, -5, -62, OUT, 3); line(c, 16, -66, 5, -62, OUT, 3);
    c.beginPath(); c.moveTo(-6, -34); c.quadraticCurveTo(0, -38, 6, -34); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    // endless tears
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const p = (t * 0.9 + k / 3 + (sd > 0 ? 0.5 : 0)) % 1; tear(c, sd * 11, -44 + p * 46, 7, P.soul); }
    // clasped hands
    c.beginPath(); c.moveTo(-8, -8); c.quadraticCurveTo(0, -26, 8, -8); c.quadraticCurveTo(0, -2, -8, -8); c.closePath(); fs(c, P.ghost, 3.5);
    c.restore();
    c.restore();
  },
  // Nanny Nocturne — a porcelain governess under a black umbrella, pram of something at her side
  nanny(c, r, t, b) {
    const s = r / 78; c.save(); c.scale(s, s);
    const ph = b.phase || 1, open = b.mouth || 0, reach = b.reach || 0, sw = Math.sin(t * 1.8) * 3;
    // pram
    c.save(); c.translate(-62, 30 + Math.sin(t * 6) * 1.5);
    for (const x of [-20, 20]) { circ(c, x, 30, 12); fs(c, '#2b2333', 4.5); circ(c, x, 30, 4); fs(c, '#8a8598', 2); }
    tone(c, () => { c.beginPath(); c.moveTo(-32, -6); c.quadraticCurveTo(-34, 22, -16, 22); c.lineTo(22, 22); c.quadraticCurveTo(34, 22, 32, -6); c.closePath(); }, '#3a2a48', '#241a30', 5, -3, -3);
    c.beginPath(); c.moveTo(-32, -6); c.bezierCurveTo(-34, -40, 6, -44, 10, -6); c.closePath(); fs(c, '#4a3658', 5);
    ell(c, 18, -6, 12, 6); fs(c, OUT, 0);
    litEye(c, 13, -6, 2.4, 2.4, ph >= 2 ? P.danger : P.rose); litEye(c, 22, -7, 2.4, 2.4, ph >= 2 ? P.danger : P.rose);
    line(c, 32, -6, 46, -24, OUT, 4);
    c.restore();
    // dress
    tone(c, () => { raggedRobe(c, 24, 56, -16, 72, 12, t, sw); }, '#251d2e', '#140f1a', 6, -5, -5);
    // apron
    tone(c, () => { c.beginPath(); c.moveTo(-18, -10); c.lineTo(18, -10); c.lineTo(26, 62); c.lineTo(-26, 62); c.closePath(); }, P.bone, P.bone2, 4.5, -3, -3);
    for (let i = 0; i < 4; i++) { circ(c, 0, 6 + i * 13, 3); fs(c, P.crimson, 2); }
    c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-26 + i * 6.5, 62 + (i % 2) * 5); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    // puff sleeves + scissor arm
    for (const sd of [-1, 1]) { ell(c, sd * 28, -8, 14, 12); fs(c, '#3a2a48', 5); }
    c.save(); c.translate(32, -2); c.rotate(-0.2 - reach * 0.9);
    line(c, 0, 0, 10, 40 + reach * 34, OUT, 10); line(c, 0, 0, 10, 40 + reach * 34, '#3a2a48', 5);
    c.translate(10, 44 + reach * 34);
    const cut = Math.abs(Math.sin(t * (reach > 0 ? 18 : 3))) * 0.4;
    for (const sd of [-1, 1]) { c.save(); c.rotate(sd * cut); c.beginPath(); c.moveTo(0, 0); c.lineTo(sd * 3, 34); c.lineTo(sd * -2, 34); c.closePath(); fs(c, '#c8ccd8', 3); circ(c, sd * -6, -4, 5); c.strokeStyle = OUT; c.lineWidth = 3.5; c.stroke(); c.restore(); }
    c.restore();
    // umbrella arm and umbrella
    line(c, -30, -8, -40, -40, OUT, 9); line(c, -30, -8, -40, -40, '#3a2a48', 4.5);
    c.save(); c.translate(-40, -110 + sw);
    line(c, 0, 0, 0, 72, OUT, 5); line(c, 0, 0, 0, 72, '#6a4a3a', 2.4);
    c.beginPath(); c.moveTo(-60, 10); c.quadraticCurveTo(-56, -40, 0, -40); c.quadraticCurveTo(56, -40, 60, 10);
    for (let i = 0; i < 6; i++) c.quadraticCurveTo(60 - i * 20 - 10, 0, 60 - (i + 1) * 20, 10);
    c.closePath(); fs(c, '#1a1420', 5);
    for (let i = -2; i <= 2; i++) line(c, 0, -40, i * 24, 6, '#2e2638', 2.4);
    line(c, 0, -40, 0, -52, OUT, 4);
    c.restore();
    // collar
    c.beginPath(); c.moveTo(-16, -18); c.lineTo(0, -6); c.lineTo(16, -18); c.lineTo(0, -12); c.closePath(); fs(c, P.bone, 3);
    // porcelain face
    tone(c, () => { ell(c, 0, -46, 24, 27); }, P.bone, P.bone2, 5, -3, -4);
    shine(c, -9, -60, 5, 3);
    hollowEye(c, -9, -48, 6.4, 8, ph >= 2 ? P.danger : null); hollowEye(c, 9, -48, 6.4, 8, ph >= 2 ? P.danger : null);
    c.beginPath(); c.moveTo(14, -58); c.lineTo(18, -50); c.lineTo(15, -44); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    // sewn smile that tears open when she sings
    if (open > 0.15) { ell(c, 0, -32, 11, 3 + open * 9); fs(c, OUT, 0); }
    c.beginPath(); c.moveTo(-12, -33); c.quadraticCurveTo(0, -26, 12, -33); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 5; i++) line(c, -9 + i * 4.5, -34 + Math.abs(i - 2) * 0.6, -9 + i * 4.5, -28.6 + Math.abs(i - 2) * 0.6, OUT, 1.6);
    blush(c, -16, -38, 4, 2.4); blush(c, 16, -38, 4, 2.4);
    // bonnet
    tone(c, () => { c.beginPath(); c.arc(0, -50, 30, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(24, -60, 0, -66); c.quadraticCurveTo(-24, -60, -30, -52); c.closePath(); }, '#3a2a48', '#241a30', 5, -2, -3);
    for (const [x, col] of [[-20, P.rose], [-10, P.lilac], [18, P.rose]]) { circ(c, x, -70, 5); fs(c, col, 2.5); }
    c.beginPath(); c.moveTo(-24, -36); c.quadraticCurveTo(-30, -16, -22, -4); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
    // music-box notes when singing
    if (open > 0.2) for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3) % 1; c.save(); c.translate(24 + p * 40, -40 - p * 50 + Math.sin(p * 9) * 6); c.globalAlpha = 1 - p; ell(c, 0, 0, 5, 4, -0.4); fs(c, P.lilac, 2); line(c, 4.4, -1, 4.4, -14, OUT, 2); c.restore(); }
    c.globalAlpha = 1;
    c.restore();
  },
  // The Stitched Cantor — a conductor in crimson with organ pipes for wings and a mouth sewn wide open
  cantor(c, r, t, b) {
    const s = r / 75; c.save(); c.scale(s, s);
    const ph = b.phase || 1, beat = Math.sin(t * 6), sw = Math.sin(t * 2) * 3;
    // organ pipes
    for (let i = 0; i < 7; i++) {
      const sd = i < 3 ? -1 : i > 3 ? 1 : 0, k = Math.abs(i - 3), x = (i - 3) * 20, h = 70 - k * 12;
      tone(c, () => { rrect(c, x - 8, -40 - h, 16, h + 40, 4); }, '#c9a14a', '#8f6c2a', 4, -2, -2);
      rrect(c, x - 6, -40 - h + 12, 12, 6, 2); fs(c, OUT, 0);
      if (ph >= 2) glow(c, x, -40 - h + 15, 18, P.rose, 0.4 + 0.2 * Math.sin(t * 8 + i));
    }
    // robe
    tone(c, () => { raggedRobe(c, 26, 52, -16, 70, 12, t, sw); }, P.crimson, P.blood, 6, -5, -5);
    c.beginPath(); c.moveTo(-6, -14); c.lineTo(-10 + sw, 70); c.moveTo(6, -14); c.lineTo(10 + sw, 70); c.strokeStyle = P.gold; c.lineWidth = 4; c.stroke();
    // embroidered crosses on the robe
    for (const [x, y] of [[-26, 30], [26, 30], [-34, 54], [34, 54]]) { line(c, x, y - 6, x, y + 6, P.gold, 2.6); line(c, x - 4, y - 2, x + 4, y - 2, P.gold, 2.6); }
    // baton arm (beats time)
    c.save(); c.translate(26, -10); c.rotate(-1.1 + beat * 0.4);
    line(c, 0, 0, 0, -42, OUT, 10); line(c, 0, 0, 0, -42, P.bone, 5);
    circ(c, 0, -44, 6); fs(c, P.bone, 3);
    line(c, 0, -44, 0, -96, OUT, 5); line(c, 0, -44, 0, -96, P.white, 2.4);
    c.restore();
    // other hand open
    c.save(); c.translate(-28, -10); c.rotate(0.9 - beat * 0.2);
    line(c, 0, 0, 0, -36, OUT, 10); line(c, 0, 0, 0, -36, P.bone, 5);
    for (let f = -2; f <= 2; f++) line(c, 0, -38, f * 4, -50, OUT, 3);
    c.restore();
    // ruff
    c.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, rr = i % 2 ? 36 : 30; c.lineTo(Math.cos(a) * rr, -18 + Math.sin(a) * rr * 0.32); } c.closePath(); fs(c, P.bone, 4.5);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; line(c, Math.cos(a) * 12, -18 + Math.sin(a) * 4, Math.cos(a) * 30, -18 + Math.sin(a) * 9.6, P.bone2, 1.4); }
    // porcelain face
    tone(c, () => { ell(c, 0, -50, 26, 28); }, P.bone, P.bone2, 5, -3, -4);
    shine(c, -10, -66, 6, 3.4);
    const sing = Math.abs(beat);
    hollowEye(c, -11, -54, 6.6, 8.4, ph >= 2 ? P.rose : null); hollowEye(c, 11, -54, 6.6, 8.4, ph >= 2 ? P.rose : null);
    // brows pinched in rapture
    line(c, -17, -66, -6, -63, OUT, 2.6); line(c, 17, -66, 6, -63, OUT, 2.6);
    // mouth sewn open into an O: a clean ring of red stitches
    const mr = 7.5 + sing * 2.5;
    ell(c, 0, -34, mr, mr * 1.1); fs(c, OUT, 0);
    ell(c, 0, -34, mr + 3.4, (mr + 3.4) * 1.1); c.strokeStyle = P.crimson; c.lineWidth = 1.8; c.stroke();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; line(c, Math.cos(a) * (mr + 0.5), -34 + Math.sin(a) * (mr + 0.5) * 1.1, Math.cos(a) * (mr + 6), -34 + Math.sin(a) * (mr + 6) * 1.1, P.crimson, 1.6); }
    blush(c, -18, -42, 4.4, 2.4); blush(c, 18, -42, 4.4, 2.4);
    // biretta
    c.beginPath(); c.moveTo(-20, -70); c.lineTo(20, -70); c.lineTo(14, -90); c.lineTo(-14, -90); c.closePath(); fs(c, P.crimson, 4);
    circ(c, 0, -94, 5); fs(c, P.gold, 2.5);
    // floating notes
    for (let i = 0; i < 4; i++) { const p = (t * 0.4 + i / 4) % 1, x = -60 + i * 40 + Math.sin(t + i) * 10, y = -20 - p * 80; c.save(); c.globalAlpha = Math.sin(p * Math.PI); ell(c, x, y, 5, 4, -0.4); fs(c, ph >= 2 ? P.rose : P.bone, 2); line(c, x + 4.4, y - 1, x + 4.4, y - 14, OUT, 2); c.restore(); }
    c.restore();
  },
  // Father Tick — a grandfather clock with a face in its dial, clock-hand arms and a heart for a pendulum
  tick(c, r, t, b) {
    const s = r / 78; c.save(); c.scale(s, s);
    const ph = b.phase || 1, reach = b.reach || 0, sec = Math.floor(t) + Math.min(1, (t % 1) * 6);
    // feet
    for (const sd of [-1, 1]) { rrect(c, sd * 26 - 10, 70, 20, 10, 3); fs(c, '#3a2418', 4); }
    // case
    tone(c, () => { c.beginPath(); c.moveTo(-30, -10); c.lineTo(30, -10); c.lineTo(36, 72); c.lineTo(-36, 72); c.closePath(); }, '#7a4a2a', '#52301a', 6, -5, -5);
    // pendulum window
    rrect(c, -18, 0, 36, 60, 10); fs(c, '#1a1014', 4);
    c.save(); c.translate(0, 4); c.rotate(Math.sin(t * Math.PI) * 0.35);
    line(c, 0, 0, 0, 40, P.gold2, 3);
    // heart bob
    c.save(); c.translate(0, 44); c.scale(1 + Math.max(0, Math.sin(t * Math.PI * 2)) * 0.12, 1 + Math.max(0, Math.sin(t * Math.PI * 2)) * 0.12);
    c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -8, -12, 0, -5); c.bezierCurveTo(8, -12, 14, -2, 0, 8); c.closePath(); fs(c, ph >= 2 ? P.danger : P.crimson, 3);
    if (ph >= 2) glow(c, 0, 0, 20, P.danger, 0.5);
    c.restore(); c.restore();
    // gold trim
    for (const y of [-6, 66]) { rrect(c, -34, y - 3, 68, 7, 3); fs(c, P.gold2, 3); }
    // shoulder gears
    for (const sd of [-1, 1]) { c.save(); c.translate(sd * 38, -20); c.rotate(t * sd * 1.5); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = i % 2 ? 16 : 12; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); fs(c, P.gold2, 3.5); circ(c, 0, 0, 5); fs(c, '#52301a', 2.5); c.restore(); }
    // clock-hand arms
    for (const sd of [-1, 1]) {
      c.save(); c.translate(sd * 40, -16); c.rotate(sd * (0.4 + reach * 1.0) + Math.sin(t * 2 + sd) * 0.08);
      line(c, 0, 0, 0, 52 + reach * 30, OUT, 9); line(c, 0, 0, 0, 52 + reach * 30, P.gold, 4);
      c.beginPath(); c.moveTo(0, 50 + reach * 30); c.lineTo(-9, 62 + reach * 30); c.lineTo(0, 80 + reach * 30); c.lineTo(9, 62 + reach * 30); c.closePath(); fs(c, P.gold, 4);
      c.restore();
    }
    // hood / pediment
    tone(c, () => { c.beginPath(); c.moveTo(-46, -30); c.bezierCurveTo(-50, -100, 50, -100, 46, -30); c.closePath(); }, '#7a4a2a', '#52301a', 6, -4, -4);
    for (const sd of [-1, 1]) { circ(c, sd * 40, -84, 7); fs(c, P.gold2, 3.5); }
    c.beginPath(); c.moveTo(-10, -96); c.lineTo(0, -112); c.lineTo(10, -96); c.closePath(); fs(c, P.gold2, 3.5);
    // dial face
    tone(c, () => { circ(c, 0, -56, 36); }, P.bone, P.bone2, 5, -3, -4);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, Math.cos(a) * 28, -56 + Math.sin(a) * 28, Math.cos(a) * 33, -56 + Math.sin(a) * 33, OUT, i % 3 ? 1.8 : 3.4); }
    shine(c, -16, -76, 8, 4);
    // face inside the dial
    hollowEye(c, -12, -58, 7, 9, ph >= 2 ? P.danger : null); hollowEye(c, 12, -58, 7, 9, ph >= 2 ? P.danger : null);
    if (ph >= 2) { glow(c, -12, -58, 18, P.danger, 0.4); glow(c, 12, -58, 18, P.danger, 0.4); }
    // hands as moustache and brow
    c.save(); c.translate(0, -44);
    c.rotate(sec / 60 * TAU); line(c, 0, 0, 0, -30, OUT, 3); c.restore();
    c.beginPath(); c.moveTo(-18, -42); c.quadraticCurveTo(-8, -48, 0, -42); c.quadraticCurveTo(8, -48, 18, -42); c.quadraticCurveTo(8, -38, 0, -40); c.quadraticCurveTo(-8, -38, -18, -42); c.closePath(); fs(c, '#3a2a20', 2.5);
    circ(c, 0, -44, 3.4); fs(c, P.gold, 2);
    blush(c, -22, -48, 4, 2.4); blush(c, 22, -48, 4, 2.4);
    c.restore();
  },
  // Queen Ninefold — the last flame's enemy: a towering pale queen, nine burning needles in her crown
  queen(c, r, t, b) {
    const s = r / 85; c.save(); c.scale(s, s);
    const ph = b.phase || 1, reach = b.reach || 0, spin = t * 0.25 * (ph >= 3 ? 3 : ph >= 2 ? 1.6 : 1);
    // needle wheel halo
    c.save(); c.translate(0, -70); c.rotate(spin);
    glow(c, 0, 0, 130, P.crimson, 0.25 + (ph - 1) * 0.1);
    circ(c, 0, 0, 92); c.strokeStyle = OUT; c.lineWidth = 10; c.stroke(); c.strokeStyle = P.crimson; c.lineWidth = 5; c.stroke();
    circ(c, 0, 0, 76); c.strokeStyle = P.blood; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU, l = i % 2 ? 108 : 120;
      line(c, Math.cos(a) * 92, Math.sin(a) * 92, Math.cos(a) * l, Math.sin(a) * l, OUT, 6);
      line(c, Math.cos(a) * 92, Math.sin(a) * 92, Math.cos(a) * l, Math.sin(a) * l, '#d6dae6', 2.4);
    }
    c.restore();
    // gown
    tone(c, () => { c.beginPath(); c.moveTo(-24, -30); c.bezierCurveTo(-46, 10, -70, 50, -84, 96); for (let i = 0; i <= 14; i++) c.lineTo(-84 + i * 12, 96 + ((i % 2) ? -14 : 0) + Math.sin(t * 2.5 + i * 0.8) * 4); c.bezierCurveTo(70, 50, 46, 10, 24, -30); c.closePath(); }, '#2a1730', '#170c1c', 6, -6, -6);
    // crimson underskirt panel with gold trim
    c.beginPath(); c.moveTo(-10, -20); c.lineTo(10, -20); c.lineTo(34, 92); c.lineTo(-34, 92); c.closePath(); fs(c, P.crimson, 4.5);
    for (let i = 0; i < 5; i++) { const y = 0 + i * 20; c.beginPath(); c.moveTo(-6 - i * 5, y); c.lineTo(0, y + 8); c.lineTo(6 + i * 5, y); c.strokeStyle = P.gold; c.lineWidth = 2.4; c.stroke(); }
    if (!ART_FLASH) { c.globalAlpha = 0.85; ell(c, 0, 94, 70, 8); c.fillStyle = P.blood; c.fill(); c.globalAlpha = 1; }
    // four arms with needle fingers
    for (const sd of [-1, 1]) for (const k of [0, 1]) {
      c.save(); c.translate(sd * 26, -22 + k * 18); c.rotate(-sd * (0.35 + k * 0.45 + reach * (0.9 - k * 0.3)) + Math.sin(t * 1.3 + sd + k) * 0.08);
      line(c, 0, 0, sd * 8, 54, OUT, 11); line(c, 0, 0, sd * 8, 54, '#d8d0e4', 5.5);
      for (let f = -2; f <= 2; f++) { line(c, sd * 8, 54, sd * 8 + f * 7, 82 - Math.abs(f) * 4, OUT, 4.4); line(c, sd * 8, 54, sd * 8 + f * 7, 82 - Math.abs(f) * 4, '#d6dae6', 1.8); }
      c.restore();
    }
    // high collar
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 8, -26); c.quadraticCurveTo(sd * 40, -50, sd * 46, -84); c.quadraticCurveTo(sd * 30, -52, sd * 12, -36); c.closePath(); fs(c, P.crimson, 4); }
    // face
    tone(c, () => { c.beginPath(); c.moveTo(-26, -82); c.bezierCurveTo(-30, -40, -12, -24, 0, -24); c.bezierCurveTo(12, -24, 30, -40, 26, -82); c.quadraticCurveTo(0, -100, -26, -82); c.closePath(); }, '#e6dfee', '#b9afc9', 6, -4, -5);
    shine(c, -11, -80, 6, 3.6);
    // hair
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 26, -86); c.quadraticCurveTo(sd * 44, -40, sd * 38, -4); c.lineTo(sd * 28, -40); c.quadraticCurveTo(sd * 26, -62, sd * 20, -76); c.closePath(); fs(c, '#0e0a12', 4); }
    const ec = ph >= 3 ? '#ffffff' : ph >= 2 ? P.danger : P.rose;
    litEye(c, -10, -60, 7, 10, ec); litEye(c, 10, -60, 7, 10, ec);
    for (const [x, l] of [[-11, 18], [9, 13]]) { rrect(c, x - 1.6, -51, 3.2, l, 1.4); fs(c, P.crimson, 0); }
    c.beginPath(); c.moveTo(-6, -36); c.quadraticCurveTo(0, -33, 6, -36); c.strokeStyle = OUT; c.lineWidth = 2.4; c.stroke();
    // crown of nine burning needles
    rrect(c, -26, -96, 52, 11, 4); fs(c, P.gold2, 4);
    for (let i = 0; i < 9; i++) {
      const x = -24 + i * 6, h = 28 + (4 - Math.abs(i - 4)) * 9, tx = x * 1.35, ty = -96 - h;
      line(c, x, -96, tx, ty, OUT, 5.4); line(c, x, -96, tx, ty, '#e0dcea', 2.2);
      candleFlame(c, tx, ty - 6, i === 4 ? 11 : 8, t, i * 2);
      glow(c, tx, ty - 8, 18, i === 4 ? P.danger : P.flame, 0.35);
    }
    circ(c, 0, -91, 4); fs(c, P.crimson, 2);
    c.restore();
  },
});
