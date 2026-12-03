'use strict';
/* =========================================================================
   ART (creatures) — every character drawn with canvas paths.
   Style: bold ink outlines, flat fills, hollow eyes with pinprick glints.
   Origin (0,0) = body center. Caller handles translate/scale/flash.
   ========================================================================= */
const P = {
  ink: '#0d0812', night: '#15101c', plum: '#2b1d36', plum2: '#3f2a4f', violet: '#6d4b8f', lilac: '#a58bc4', fog: '#8f86a8',
  bone: '#efe4cf', bone2: '#cdbd9f', bone3: '#9c8b70', wax: '#f7ecd6', wax2: '#e2cfaa', crimson: '#c8243c', blood: '#7d0e20', rose: '#ff5a78',
  flame: '#ffa63d', flame2: '#ffe48a', ember: '#ff5d2b', soul: '#8fe8ff', soul2: '#3fa7d6', moss: '#5d7547', bile: '#b4cc5a',
  gold: '#ffcf4d', gold2: '#c9821c', teal: '#62cdb4', danger: '#ff2d55', danger2: '#ffd0d8', ghost: '#cfe3ea', ghost2: '#93aebc',
  skin: '#d9d2e3', skin2: '#a79fb8', rust: '#8a4b2a', burlap: '#b8945c', burlap2: '#8a6a3c', navy: '#22304a', white: '#ffffff',
};
const OUT = P.ink;
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function fs(c, fill, lw) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); } }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : (c.rect(x, y, w, h)); }
function line(c, x1, y1, x2, y2, col, lw) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
// hollow black eye with tiny glint; optional colored pinprick pupil
function hollowEye(c, x, y, rx, ry, pupil, glint) {
  ell(c, x, y, rx, ry); c.fillStyle = OUT; c.fill();
  if (pupil) { circ(c, x + rx * 0.1, y + ry * 0.15, Math.max(1.5, rx * 0.22)); c.fillStyle = pupil; c.fill(); }
  if (glint !== false) { circ(c, x - rx * 0.35, y - ry * 0.4, Math.max(1.2, rx * 0.2)); c.fillStyle = '#fff'; c.fill(); }
}
// wobbly blob path
function blobPath(c, r, n, wob, t, sq) {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, rr = r * (1 + wob * Math.sin(a * 3 + t) * 0.5 + wob * Math.sin(a * 5 - t * 1.3) * 0.5);
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr * (sq || 1);
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
}
// zigzag ragged hem along bottom of a robe
function raggedRobe(c, topW, botW, top, bot, teeth, t, sway) {
  c.beginPath();
  c.moveTo(-topW, top);
  c.lineTo(topW, top);
  c.lineTo(botW + sway, bot);
  for (let i = teeth; i >= 0; i--) {
    const x = -botW + (2 * botW) * (i / teeth) + sway;
    const y = bot + ((i % 2) ? -6 : 4) + Math.sin(t * 6 + i) * 2;
    c.lineTo(x, y);
  }
  c.closePath();
}
function stitchMouth(c, x, y, w, n, lw) {
  c.strokeStyle = OUT; c.lineWidth = lw; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.stroke();
  for (let i = 0; i < n; i++) { const sx = x - w + (2 * w) * ((i + 0.5) / n); c.beginPath(); c.moveTo(sx, y - lw * 1.4); c.lineTo(sx, y + lw * 1.4); c.stroke(); }
}
function jaggedMouth(c, x, y, w, h, n, fill) {
  c.beginPath(); c.moveTo(x - w, y);
  for (let i = 1; i <= n; i++) c.lineTo(x - w + (2 * w) * (i / n), y + ((i % 2) ? h : 0));
  c.quadraticCurveTo(x, y + h * 2.2, x - w, y);
  c.closePath(); fs(c, fill || OUT, 0);
}
function flameShape(c, x, y, s, t, seed) {
  const f = Math.sin(t * 14 + seed) * 0.12 + Math.sin(t * 23 + seed * 2) * 0.08;
  c.beginPath();
  c.moveTo(x, y + s * 0.5);
  c.bezierCurveTo(x - s * 0.62, y + s * 0.3, x - s * 0.4, y - s * 0.5, x + f * s * 2, y - s * (1.25 + f));
  c.bezierCurveTo(x + s * 0.4, y - s * 0.5, x + s * 0.62, y + s * 0.3, x, y + s * 0.5);
  c.closePath();
}

/* ------------------------------- PLAYERS ------------------------------- */
const CharArt = {
  // Wick — little wax candle-child in a plum cloak
  wick(c, t, e) {
    const walk = e.moving ? Math.sin(t * 14) : 0, lw = 4;
    // feet
    c.fillStyle = OUT;
    ell(c, -7, 20 + Math.max(0, walk) * -3, 5, 4); c.fill(); ell(c, 7, 20 + Math.max(0, -walk) * -3, 5, 4); c.fill();
    // cloak
    raggedRobe(c, 9, 17, -2, 20, 6, t, -e.lean * 4); fs(c, P.plum2, lw);
    c.beginPath(); c.moveTo(-3, 0); c.lineTo(-6 - e.lean * 3, 16); c.strokeStyle = P.plum; c.lineWidth = 3; c.stroke();
    // head (wax) with drips
    const hy = -14;
    c.beginPath(); c.arc(0, hy, 17, Math.PI, 0); c.lineTo(17, hy + 6);
    c.quadraticCurveTo(14, hy + 16, 10, hy + 9); c.quadraticCurveTo(6, hy + 18, 2, hy + 11);
    c.quadraticCurveTo(-4, hy + 15, -8, hy + 10); c.quadraticCurveTo(-13, hy + 17, -17, hy + 7); c.closePath();
    fs(c, P.wax, lw);
    // melted top rim
    c.beginPath(); c.ellipse(0, hy - 13, 9, 3.5, 0, 0, TAU); c.fillStyle = P.wax2; c.fill();
    // wick
    line(c, 0, hy - 14, 1, hy - 21, OUT, 3);
    // eyes look toward aim
    const lx = Math.cos(e.look || 0) * 2.5, ly = Math.sin(e.look || 0) * 2;
    const bl = e.blink ? 0.15 : 1;
    hollowEye(c, -6.5 + lx, hy + 1 + ly, 4.6, 6 * bl, null, !e.blink);
    hollowEye(c, 6.5 + lx, hy + 1 + ly, 4.6, 6 * bl, null, !e.blink);
    // tiny crooked smile
    c.beginPath(); c.moveTo(-3 + lx, hy + 9); c.quadraticCurveTo(0 + lx, hy + 11, 3.5 + lx, hy + 8.5); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    // blush
    c.globalAlpha = 0.35; ell(c, -11, hy + 6, 3, 2); c.fillStyle = P.rose; c.fill(); ell(c, 11, hy + 6, 3, 2); c.fill(); c.globalAlpha = 1;
  },
  wickFlame(c, t, e, glow) { // drawn above darkness layer
    const hy = -14, fy = hy - 26;
    flameShape(c, 1, fy, 9, t, 0); c.fillStyle = P.flame; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    flameShape(c, 1, fy + 2, 5, t, 1.5); c.fillStyle = P.flame2; c.fill();
  },
  // Moth — fuzzy moth child with dusty wings
  moth(c, t, e) {
    const flap = Math.sin(t * 16) * 0.35, lw = 4;
    c.save();
    for (const sd of [-1, 1]) {
      c.save(); c.scale(sd, 1); c.rotate(-0.25 + flap * 0.6);
      c.beginPath(); c.moveTo(4, -6); c.bezierCurveTo(30, -36, 46, -18, 34, 4); c.bezierCurveTo(26, 12, 12, 6, 4, 2); c.closePath(); fs(c, P.fog, lw);
      circ(c, 26, -12, 5); fs(c, P.plum2, 2); circ(c, 26, -12, 2); c.fillStyle = P.rose; c.fill();
      c.beginPath(); c.moveTo(4, 4); c.bezierCurveTo(24, 10, 26, 28, 12, 26); c.closePath(); fs(c, P.lilac, lw);
      c.restore();
    }
    c.restore();
    raggedRobe(c, 8, 13, 0, 20, 5, t, -e.lean * 3); fs(c, '#4a3f5c', lw);
    // fuzzy head
    c.beginPath();
    for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, r = 16 + (i % 2) * 2.2; i ? c.lineTo(Math.cos(a) * r, -12 + Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, -12 + Math.sin(a) * r); }
    c.closePath(); fs(c, '#d8d0c4', lw);
    // antennae
    for (const sd of [-1, 1]) {
      c.beginPath(); c.moveTo(sd * 5, -26); c.quadraticCurveTo(sd * 10, -40, sd * 18, -42); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
      c.beginPath(); for (let i = 0; i < 4; i++) { const px = sd * (8 + i * 2.6), py = -33 - i * 2.3; c.moveTo(px, py); c.lineTo(px + sd * 4, py + 3); } c.lineWidth = 2; c.stroke();
    }
    const lx = Math.cos(e.look || 0) * 2.5, ly = Math.sin(e.look || 0) * 2, bl = e.blink ? 0.15 : 1;
    hollowEye(c, -6.5 + lx, -12 + ly, 6, 7.5 * bl, null, !e.blink);
    hollowEye(c, 6.5 + lx, -12 + ly, 6, 7.5 * bl, null, !e.blink);
    c.beginPath(); c.moveTo(-2 + lx, -3); c.lineTo(0 + lx, -1); c.lineTo(2 + lx, -3); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
  },
  // Sexton — burlap-headed little gravedigger with a spade
  sexton(c, t, e) {
    const lw = 4;
    c.save(); c.rotate(-0.5 - e.lean * 0.2);
    line(c, 6, -8, 30, -40, OUT, 6); line(c, 6, -8, 30, -40, P.rust, 3);
    c.beginPath(); c.moveTo(26, -46); c.lineTo(38, -40); c.lineTo(36, -26); c.lineTo(26, -30); c.closePath(); fs(c, '#9aa3ad', 3);
    c.restore();
    raggedRobe(c, 11, 18, -2, 21, 6, t, -e.lean * 3); fs(c, '#5a3f2c', lw);
    line(c, 0, 0, 0, 18, '#3d2a1c', 3);
    // sack head
    c.beginPath(); c.moveTo(-17, -10); c.quadraticCurveTo(-19, -32, 0, -33); c.quadraticCurveTo(19, -32, 17, -10);
    c.quadraticCurveTo(0, 0, -17, -10); c.closePath(); fs(c, P.burlap, lw);
    // tie & tuft
    line(c, -14, -8, 14, -8, P.burlap2, 3);
    c.beginPath(); c.moveTo(-3, -33); c.lineTo(-6, -41); c.moveTo(1, -33); c.lineTo(2, -42); c.moveTo(4, -32); c.lineTo(9, -39); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
    const lx = Math.cos(e.look || 0) * 2;
    // button eye + X eye
    circ(c, -7 + lx, -20, 5); fs(c, '#2a2030', 2.5); circ(c, -8.5 + lx, -21, 1); circ(c, -5.5 + lx, -19, 1); c.fillStyle = P.bone; c.fill();
    c.beginPath(); c.moveTo(4 + lx, -24); c.lineTo(11 + lx, -17); c.moveTo(11 + lx, -24); c.lineTo(4 + lx, -17); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    stitchMouth(c, lx, -13, 7, 4, 1.8);
  },
  // Hush — veiled porcelain doll with red pinprick eyes
  hush(c, t, e) {
    const lw = 4, sw = Math.sin(t * 3) * 2 - e.lean * 4;
    c.beginPath(); c.moveTo(-14, -20); c.quadraticCurveTo(-22, 4, -20 + sw, 24);
    for (let i = 0; i <= 8; i++) c.lineTo(-20 + sw + i * 5, 24 + ((i % 2) ? -5 : 2));
    c.quadraticCurveTo(22, 4, 14, -20); c.closePath(); fs(c, '#efeaf2', lw);
    // lace pattern
    c.globalAlpha = 0.35; c.strokeStyle = P.fog; c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, -4 + i * 7, 12 + i * 2, 0.2, Math.PI - 0.2); c.stroke(); }
    c.globalAlpha = 1;
    // face
    ell(c, 0, -14, 12, 13); fs(c, '#f6f1f4', 3);
    c.beginPath(); c.moveTo(5, -26); c.lineTo(2, -18); c.lineTo(6, -13); c.lineTo(3, -7); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    const lx = Math.cos(e.look || 0) * 2;
    hollowEye(c, -5 + lx, -15, 3.6, e.blink ? 0.6 : 4.4, '#ff2d55', false);
    hollowEye(c, 5 + lx, -15, 3.6, e.blink ? 0.6 : 4.4, '#ff2d55', false);
    c.beginPath(); c.arc(lx, -7, 2.4, 0, Math.PI); c.fillStyle = OUT; c.fill();
    // veil top
    c.beginPath(); c.moveTo(-15, -18); c.quadraticCurveTo(0, -36, 15, -18); c.quadraticCurveTo(0, -26, -15, -18); fs(c, '#d9d2e3', 3);
    circ(c, 0, -29, 3.5); fs(c, P.crimson, 2);
  },
};

/* ------------------------------- ENEMIES ------------------------------- */
// each: (c, r, t, e) — r is radius; drawn around center
const EnemyArt = {
  mourn(c, r, t, e) {
    const s = r / 20, sw = Math.sin(t * 4 + e.seed) * 3;
    c.save(); c.scale(s, s);
    c.beginPath(); c.moveTo(-17, 0); c.bezierCurveTo(-18, -30, 18, -30, 17, 0);
    c.lineTo(15 + sw, 16); c.lineTo(8 + sw, 11); c.lineTo(3 + sw, 21); c.lineTo(-3 + sw, 12); c.lineTo(-9 + sw, 19); c.lineTo(-15 + sw, 12); c.closePath();
    fs(c, P.ghost, 4);
    c.globalAlpha = 0.5; ell(c, -6, -14, 5, 3, -0.4); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1;
    hollowEye(c, -7, -6, 5.5, 7);
    hollowEye(c, 7, -6, 5.5, 7);
    // black tears
    c.fillStyle = OUT; c.beginPath(); c.moveTo(-9, -1); c.quadraticCurveTo(-11, 8, -8, 12 + Math.sin(t * 3 + e.seed) * 2); c.quadraticCurveTo(-6, 6, -7, -1); c.fill();
    c.beginPath(); c.moveTo(9, -1); c.quadraticCurveTo(11, 6, 8, 9); c.quadraticCurveTo(6, 5, 7, -1); c.fill();
    ell(c, 0, 6, 2.6, 3.4 + Math.sin(t * 5 + e.seed)); c.fill();
    c.restore();
  },
  grub(c, r, t, e) {
    const s = r / 14; c.save(); c.scale(s, s);
    const wig = Math.sin(t * 18 + e.seed);
    for (let i = 2; i >= 0; i--) {
      const x = -i * 9, y = Math.sin(t * 18 + e.seed - i) * 2;
      ell(c, x, y, 9 - i, 8 - i); fs(c, i % 2 ? P.bone2 : P.bone, 3.5);
    }
    // head
    ell(c, 6, wig, 10, 9); fs(c, P.bone, 3.5);
    hollowEye(c, 9, -2 + wig, 2.6, 3.2);
    hollowEye(c, 3, -2 + wig, 2.2, 2.8);
    c.beginPath(); c.moveTo(13, 3 + wig); c.lineTo(18, 1 + wig); c.moveTo(13, 6 + wig); c.lineTo(18, 8 + wig); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
    c.restore();
  },
  eye(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    const f = Math.sin(t * 14 + e.seed) * 0.5;
    // wings
    for (const sd of [-1, 1]) {
      c.save(); c.scale(sd, 1); c.rotate(f * 0.6);
      c.beginPath(); c.moveTo(14, -4); c.lineTo(34, -16); c.lineTo(30, -6); c.lineTo(38, 0); c.lineTo(28, 2); c.lineTo(30, 10); c.lineTo(14, 4); c.closePath(); fs(c, P.plum2, 3.5);
      c.restore();
    }
    // tail nerve
    c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(Math.sin(t * 5) * 8, 26, Math.sin(t * 5 + 1) * 4, 34); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); c.strokeStyle = P.crimson; c.lineWidth = 2.5; c.stroke();
    circ(c, 0, 0, 18); fs(c, P.bone, 4);
    c.strokeStyle = P.crimson; c.lineWidth = 1.5; c.globalAlpha = 0.7;
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; c.beginPath(); c.moveTo(Math.cos(a) * 17, Math.sin(a) * 17); c.quadraticCurveTo(Math.cos(a + 0.3) * 12, Math.sin(a + 0.3) * 12, Math.cos(a) * 8, Math.sin(a) * 8); c.stroke(); }
    c.globalAlpha = 1;
    const la = e.look || 0, ix = Math.cos(la) * 6, iy = Math.sin(la) * 6;
    const charge = e.charge || 0;
    circ(c, ix, iy, 9); fs(c, charge > 0 ? P.rose : P.crimson, 2.5);
    circ(c, ix, iy, 4.5 * (1 - charge * 0.5)); c.fillStyle = OUT; c.fill();
    circ(c, ix - 3, iy - 3, 2); c.fillStyle = '#fff'; c.fill();
    if (e.blink) { c.beginPath(); c.arc(0, 0, 18, Math.PI, 0); fs(c, P.plum2, 4); }
    c.restore();
  },
  effigy(c, r, t, e) {
    const s = r / 30; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 2 + e.seed) * 0.08;
    c.rotate(sw);
    line(c, 0, -10, 0, 34, OUT, 8); line(c, 0, -10, 0, 34, P.rust, 4);
    line(c, -34, -2, 34, -2, OUT, 8); line(c, -34, -2, 34, -2, P.rust, 4);
    // tattered coat
    raggedRobe(c, 18, 24, -4, 28, 7, t, 0); fs(c, '#3b3a2e', 4);
    // straw hands
    for (const sd of [-1, 1]) { c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(sd * 32, -2); c.lineTo(sd * (40 + i), -8 + i * 5); } c.strokeStyle = P.gold2; c.lineWidth = 3; c.stroke(); }
    // sack head
    c.beginPath(); c.moveTo(-18, -10); c.quadraticCurveTo(-22, -44, 0, -44); c.quadraticCurveTo(22, -44, 18, -10); c.quadraticCurveTo(0, -4, -18, -10); fs(c, P.burlap, 4);
    // hat
    c.beginPath(); c.moveTo(-26, -36); c.lineTo(26, -36); c.lineTo(10, -42); c.lineTo(4, -62); c.lineTo(-12, -44); c.closePath(); fs(c, '#2a2420', 4);
    // eyes: buttons, glowing
    circ(c, -8, -24, 6); fs(c, OUT, 0); circ(c, 8, -24, 6); fs(c, OUT, 0);
    circ(c, -8, -24, 2); c.fillStyle = P.flame; c.fill(); circ(c, 8, -24, 2); c.fill();
    // stitched grin
    c.beginPath(); c.moveTo(-12, -15); c.quadraticCurveTo(0, -8, 12, -15); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 4.5, -15 + Math.abs(i) * -0.8 + 3); c.lineTo(i * 4.5, -9 - Math.abs(i) * 0.8 - 2); c.lineWidth = 2; c.stroke(); }
    c.restore();
  },
  rattle(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    // ribs/body
    ell(c, 0, 12, 8, 9); fs(c, P.bone2, 3.5);
    for (let i = 0; i < 3; i++) line(c, -6, 8 + i * 4, 6, 8 + i * 4, OUT, 2);
    line(c, -6, 20, -8, 26, OUT, 3.5); line(c, 6, 20, 8, 26, OUT, 3.5);
    // big skull
    c.beginPath(); c.arc(0, -6, 16, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(9, 9); c.lineTo(-9, 9); c.closePath(); fs(c, P.bone, 4);
    hollowEye(c, -6, -5, 5, 6, P.danger, false); hollowEye(c, 6, -5, 5, 6, P.danger, false);
    c.beginPath(); c.moveTo(0, 1); c.lineTo(-2, 5); c.lineTo(2, 5); c.closePath(); c.fillStyle = OUT; c.fill();
    for (let i = -2; i <= 2; i++) line(c, i * 3, 6, i * 3, 9, OUT, 1.5);
    // crack
    c.beginPath(); c.moveTo(-4, -21); c.lineTo(-1, -15); c.lineTo(-5, -12); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    c.restore();
  },
  skullmoth(c, r, t, e) {
    const s = r / 16; c.save(); c.scale(s, s);
    const f = Math.sin(t * 22 + e.seed);
    for (const sd of [-1, 1]) {
      c.save(); c.scale(sd, 1); c.rotate(f * 0.5);
      c.beginPath(); c.moveTo(6, 0); c.bezierCurveTo(20, -30, 40, -14, 30, 2); c.bezierCurveTo(24, 8, 12, 6, 6, 4); c.closePath(); fs(c, '#5b4a6e', 3.5);
      c.beginPath(); c.moveTo(6, 3); c.bezierCurveTo(20, 8, 22, 22, 10, 18); c.closePath(); fs(c, '#7d6a92', 3);
      circ(c, 22, -10, 3.5); c.fillStyle = P.bone; c.fill();
      c.restore();
    }
    c.beginPath(); c.arc(0, -2, 11, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(6, 9); c.lineTo(-6, 9); c.closePath(); fs(c, P.bone, 3.5);
    hollowEye(c, -4, -2, 3.4, 4, null, false); hollowEye(c, 4, -2, 3.4, 4, null, false);
    for (let i = -1; i <= 1; i++) line(c, i * 3, 5, i * 3, 9, OUT, 1.5);
    c.restore();
  },
  spitter(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const open = e.charge || 0;
    // bone spikes
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + 0.2;
      c.beginPath(); c.moveTo(Math.cos(a - 0.2) * 18, Math.sin(a - 0.2) * 18); c.lineTo(Math.cos(a) * 31, Math.sin(a) * 31); c.lineTo(Math.cos(a + 0.2) * 18, Math.sin(a + 0.2) * 18); fs(c, P.bone2, 3);
    }
    circ(c, 0, 0, 21); fs(c, P.bone, 4);
    // mouth
    ell(c, 0, 2, 9 + open * 4, 5 + open * 8); fs(c, P.blood, 3);
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3.4 - 1.5, -3 - open * 6); c.lineTo(i * 3.4, 1 - open * 4); c.lineTo(i * 3.4 + 1.5, -3 - open * 6); c.fillStyle = P.bone; c.fill(); }
    hollowEye(c, -9, -10, 3, 3.5, P.danger, false); hollowEye(c, 9, -10, 3, 3.5, P.danger, false); hollowEye(c, 0, -14, 2.5, 3, P.danger, false);
    c.restore();
  },
  warden(c, r, t, e) {
    const s = r / 30; c.save(); c.scale(s, s);
    const step = Math.sin(t * 5 + e.seed) * 2;
    line(c, -9, 20, -11, 32 + step, OUT, 6); line(c, 9, 20, 11, 32 - step, OUT, 6);
    // armored torso
    rrect(c, -18, -6, 36, 30, 8); fs(c, '#4b4f5c', 4);
    line(c, -18, 6, 18, 6, OUT, 2.5); line(c, 0, -6, 0, 24, OUT, 2.5);
    // helm skull
    c.beginPath(); c.moveTo(-17, -6); c.lineTo(-17, -28); c.quadraticCurveTo(0, -46, 17, -28); c.lineTo(17, -6); c.closePath(); fs(c, '#6b7080', 4);
    rrect(c, -12, -26, 24, 7, 3); c.fillStyle = OUT; c.fill();
    circ(c, -5, -22.5, 2); c.fillStyle = P.danger; c.fill(); circ(c, 5, -22.5, 2); c.fill();
    c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -54); c.lineTo(6, -48); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    // bone shield in front (faces player)
    c.save(); c.rotate((e.look || 0) * 0 + 0); c.translate(16, 6);
    c.beginPath(); c.moveTo(-4, -22); c.quadraticCurveTo(16, -18, 14, 4); c.quadraticCurveTo(10, 22, -4, 26); c.quadraticCurveTo(0, 2, -4, -22); fs(c, P.bone2, 4);
    circ(c, 5, 0, 5); fs(c, P.bone, 2.5); hollowEye(c, 3.5, -0.5, 1.4, 1.8, null, false); hollowEye(c, 6.5, -0.5, 1.4, 1.8, null, false);
    c.restore();
    c.restore();
  },
  drown(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    raggedRobe(c, 9, 15, 0, 22, 5, t, Math.sin(t * 3 + e.seed) * 2); fs(c, '#4f6170', 4);
    circ(c, 0, -10, 15); fs(c, '#b7c7cc', 4);
    // wet hair: a cap and two heavy curtains that leave a sliver of face
    c.beginPath(); c.moveTo(-16, -6); c.quadraticCurveTo(-18, -29, 0, -28); c.quadraticCurveTo(18, -29, 16, -6);
    c.quadraticCurveTo(10, -20, 3, -20); c.quadraticCurveTo(-8, -20, -16, -6); c.closePath(); fs(c, '#141a22', 3);
    c.beginPath(); c.moveTo(-16, -10); c.quadraticCurveTo(-20, 4, -15 + Math.sin(t * 4) * 1.5, 16); c.lineTo(-9, 10); c.quadraticCurveTo(-8, -6, -6, -18); c.closePath(); fs(c, '#141a22', 3);
    c.beginPath(); c.moveTo(16, -10); c.quadraticCurveTo(20, 4, 15 + Math.sin(t * 4 + 1) * 1.5, 18); c.lineTo(9, 12); c.quadraticCurveTo(6, -6, 4, -19); c.closePath(); fs(c, '#141a22', 3);
    // strands across the face
    line(c, 1, -19, -1, 2, '#141a22', 2.5);
    hollowEye(c, -2.5, -9, 3, 4.2, '#bfffff', false);
    hollowEye(c, 5.5, -8, 2.2, 3.4, '#bfffff', false);
    c.beginPath(); c.arc(1, 1, 3.5, Math.PI * 1.1, Math.PI * 1.9, false); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    // drips
    c.fillStyle = '#7fb6c8'; const d = (t * 1.3 + e.seed) % 1;
    ell(c, 8, 16 + d * 14, 2, 3); c.globalAlpha = 1 - d; c.fill(); c.globalAlpha = 1;
    c.restore();
  },
  leech(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const k = Math.sin(t * 8 + e.seed);
    c.beginPath();
    c.moveTo(-20, 0); c.bezierCurveTo(-18, -14 - k * 2, 10, -14 + k * 2, 18, -4); c.bezierCurveTo(22, 4, 10, 14 - k, -6, 12); c.bezierCurveTo(-16, 10, -22, 6, -20, 0);
    fs(c, '#3a2340', 4);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-12 + i * 7, -10); c.quadraticCurveTo(-10 + i * 7, 0, -12 + i * 7, 10); c.strokeStyle = '#5b3963'; c.lineWidth = 2; c.stroke(); }
    // round mouth with teeth
    circ(c, 15, -1, 7); fs(c, P.blood, 3);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.beginPath(); c.moveTo(15 + Math.cos(a) * 6, -1 + Math.sin(a) * 6); c.lineTo(15 + Math.cos(a) * 2.5, -1 + Math.sin(a) * 2.5); c.strokeStyle = P.bone; c.lineWidth = 1.5; c.stroke(); }
    hollowEye(c, 4, -7, 2.5, 3, null, true);
    c.restore();
  },
  nun(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const fade = e.phase === 'out' ? 0.35 : 1; c.globalAlpha *= fade;
    c.beginPath(); c.moveTo(-14, -12); c.quadraticCurveTo(-22, 10, -20, 26);
    for (let i = 0; i <= 8; i++) c.lineTo(-20 + i * 5, 26 + ((i % 2) ? -4 : 1));
    c.quadraticCurveTo(22, 10, 14, -12); c.closePath(); fs(c, '#1d1824', 4);
    // wimple
    c.beginPath(); c.arc(0, -12, 17, Math.PI * 0.9, Math.PI * 2.1); c.lineTo(14, 2); c.lineTo(-14, 2); c.closePath(); fs(c, '#1d1824', 4);
    ell(c, 0, -10, 11, 13); fs(c, P.bone, 3);
    // sewn eyes
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 2, -12); c.lineTo(sd * 8, -12); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sd * (3 + i * 2.2), -14); c.lineTo(sd * (3 + i * 2.2), -10); c.lineWidth = 1.3; c.stroke(); } }
    // blood tears
    c.fillStyle = P.crimson; c.fillRect(-6, -11, 1.8, 9 + Math.sin(t * 2 + e.seed) * 2); c.fillRect(5, -11, 1.8, 7);
    // praying hands
    ell(c, 0, 10, 4, 6); fs(c, P.bone, 2.5);
    c.restore();
  },
  bloat(c, r, t, e) {
    const s = r / 26; c.save(); c.scale(s, s);
    const pulse = 1 + Math.sin(t * (e.fuse > 0 ? 30 : 5) + e.seed) * (e.fuse > 0 ? 0.08 : 0.03);
    c.save(); c.scale(pulse, pulse);
    blobPath(c, 24, 20, 0.08, t * 2 + e.seed, 0.95); fs(c, e.fuse > 0 && Math.floor(t * 12) % 2 ? '#e3c3ef' : '#a986b6', 4);
    // glowing veins
    c.strokeStyle = P.bile; c.lineWidth = 2; c.globalAlpha = 0.8;
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.quadraticCurveTo(Math.cos(a + 0.5) * 14, Math.sin(a + 0.5) * 14, Math.cos(a) * 20, Math.sin(a) * 20); c.stroke(); }
    c.globalAlpha = 1;
    // stitches
    c.beginPath(); c.moveTo(-10, 10); c.lineTo(10, 14); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-8 + i * 5.5, 8 + i); c.lineTo(-7 + i * 5.5, 15 + i); c.stroke(); }
    c.restore();
    // tiny head
    circ(c, 0, -24, 8); fs(c, '#c9b3d1', 3.5);
    hollowEye(c, -3, -25, 2, 2.5, null, false); hollowEye(c, 3, -25, 2, 2.5, null, false);
    c.restore();
  },
  choirling(c, r, t, e) {
    const s = r / 19; c.save(); c.scale(s, s);
    raggedRobe(c, 10, 15, -2, 22, 4, t, 0); fs(c, '#8c1a2e', 4);
    // white collar
    c.beginPath(); c.moveTo(-12, -2); c.quadraticCurveTo(0, 8, 12, -2); c.quadraticCurveTo(0, 2, -12, -2); fs(c, P.bone, 3);
    circ(c, 0, -12, 13); fs(c, P.skin, 4);
    hollowEye(c, -5, -15, 3, 4, null, true); hollowEye(c, 5, -15, 3, 4, null, true);
    // singing O mouth, stitched corners
    const sing = (e.charge || 0) > 0 ? 1.6 : 1 + Math.sin(t * 6 + e.seed) * 0.15;
    ell(c, 0, -5, 3.5 * sing, 4 * sing); c.fillStyle = OUT; c.fill();
    line(c, -6, -5, -4, -5, OUT, 1.5); line(c, 4, -5, 6, -5, OUT, 1.5);
    // tiny candle in hands
    rrect(c, 8, 2, 5, 10, 2); fs(c, P.wax, 2);
    c.restore();
  },
  doll(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    raggedRobe(c, 8, 15, 0, 20, 6, t, 0); fs(c, '#5a2a46', 4);
    c.beginPath(); c.moveTo(-14, 16); c.lineTo(14, 16); c.strokeStyle = P.bone; c.lineWidth = 2; c.stroke();
    circ(c, 0, -10, 14); fs(c, '#f1e7ea', 4);
    // hair
    c.beginPath(); c.arc(0, -11, 15, Math.PI, 0); c.lineTo(15, -2); c.quadraticCurveTo(10, -18, 0, -18); c.quadraticCurveTo(-10, -18, -15, -2); c.closePath(); fs(c, '#2a1622', 3);
    // one button eye, one empty socket
    circ(c, -5, -9, 4); fs(c, '#3d1d36', 2); circ(c, -6, -10, 0.9); circ(c, -4, -8, 0.9); c.fillStyle = P.bone; c.fill();
    hollowEye(c, 6, -9, 3.5, 4, e.charge > 0 ? P.danger : null, false);
    // crack and smile
    c.beginPath(); c.moveTo(3, -24); c.lineTo(5, -16); c.lineTo(2, -12); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.moveTo(-4, -2); c.quadraticCurveTo(0, 1, 4, -2); c.strokeStyle = P.crimson; c.lineWidth = 2; c.stroke();
    c.restore();
  },
  crawler(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const g = t * (e.lunging ? 30 : 10) + e.seed;
    // spindly legs
    for (let i = 0; i < 6; i++) {
      const sd = i < 3 ? -1 : 1, k = i % 3, ph = Math.sin(g + i * 2) * 5;
      const bx = (k - 1) * 10, kx = bx + (k - 1) * 8 + ph, ky = sd * 26, fx = bx + (k - 1) * 16 - ph, fy = sd * 34;
      c.beginPath(); c.moveTo(bx, sd * 6); c.lineTo(kx, ky); c.lineTo(fx, fy); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#5a5068'; c.lineWidth = 2.5; c.stroke();
    }
    ell(c, -4, 0, 22, 14); fs(c, '#433a52', 4);
    // spine ridges
    for (let i = 0; i < 5; i++) { circ(c, -18 + i * 7, -2 + Math.sin(i) * 1, 2.4); c.fillStyle = P.bone2; c.fill(); }
    // hanging pale face
    ell(c, 18, 2, 11, 10); fs(c, P.skin, 4);
    hollowEye(c, 20, -2, 3.5, 4.5, null, true); hollowEye(c, 20, 6, 3, 4, null, true);
    jaggedMouth(c, 26, 2, 2, 3, 3, P.blood);
    c.restore();
  },
  pincush(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + Math.sin(t + i) * 0.05;
      line(c, Math.cos(a) * 12, Math.sin(a) * 12 - 2, Math.cos(a) * 32, Math.sin(a) * 32 - 2, OUT, 3);
      line(c, Math.cos(a) * 12, Math.sin(a) * 12 - 2, Math.cos(a) * 31, Math.sin(a) * 31 - 2, '#c9ced8', 1.3);
      circ(c, Math.cos(a) * 32, Math.sin(a) * 32 - 2, 3); fs(c, i % 2 ? P.gold : P.bone, 2);
    }
    blobPath(c, 21, 16, 0.05, t, 0.9); fs(c, P.crimson, 4);
    c.beginPath(); c.moveTo(-21, 0); c.quadraticCurveTo(0, 8, 21, 0); c.strokeStyle = P.blood; c.lineWidth = 2; c.stroke();
    hollowEye(c, -7, -5, 4, 5, null, true); hollowEye(c, 7, -5, 4, 5, null, true);
    c.beginPath(); c.arc(0, 6, 4, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.restore();
  },
  wraithling(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const phased = e.phase === 'out'; if (phased) c.globalAlpha *= 0.3;
    // crimson halo
    circ(c, 0, -14, 20); c.strokeStyle = P.crimson; c.lineWidth = 2.5; c.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t; line(c, Math.cos(a) * 18, -14 + Math.sin(a) * 18, Math.cos(a) * 23, -14 + Math.sin(a) * 23, P.crimson, 2); }
    c.beginPath(); c.moveTo(-10, -6); c.quadraticCurveTo(-18, 12, -12, 26);
    for (let i = 0; i <= 6; i++) c.lineTo(-12 + i * 4, 26 + ((i % 2) ? -6 : 0) + Math.sin(t * 5 + i) * 2);
    c.quadraticCurveTo(18, 12, 10, -6); c.closePath(); fs(c, '#231a2b', 4);
    ell(c, 0, -12, 9, 12); fs(c, '#d6cfe0', 3.5);
    hollowEye(c, -3.5, -12, 2.8, 4.5, null, false); hollowEye(c, 3.5, -12, 2.8, 4.5, null, false);
    line(c, -2, -3, 2, -3, OUT, 1.5);
    // needle crown
    c.beginPath(); for (let i = 0; i < 5; i++) { const x = -8 + i * 4; c.moveTo(x, -22); c.lineTo(x * 1.2, -32 - (i === 2 ? 5 : 0)); } c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
    c.restore();
  },
  hound(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const g = Math.sin(t * 20 + e.seed);
    for (const [x, ph] of [[-12, 0], [-6, 2], [8, 1], [13, 3]]) line(c, x, 4, x + Math.sin(t * 20 + ph) * 4, 16, OUT, 4);
    ell(c, 0, 0, 18, 9); fs(c, '#3b2c2c', 4);
    for (let i = 0; i < 4; i++) { line(c, -10 + i * 5, -6, -10 + i * 5, 6, P.bone2, 2); }
    // thorns
    c.beginPath(); c.moveTo(-18, -2); for (let i = 0; i < 6; i++) { c.quadraticCurveTo(-14 + i * 6, -14 - g, -12 + i * 6, -4); } c.strokeStyle = '#1e3b1e'; c.lineWidth = 2.5; c.stroke();
    // skull head
    c.beginPath(); c.moveTo(14, -10); c.lineTo(28, -4); c.lineTo(27, 4); c.lineTo(14, 6); c.closePath(); fs(c, P.bone, 3.5);
    circ(c, 18, -3, 2.5); c.fillStyle = P.danger; c.fill();
    c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(19 + i * 3, 4); c.lineTo(20 + i * 3, 7); } c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    c.restore();
  },
  herald(c, r, t, e) {
    const s = r / 26; c.save(); c.scale(s, s);
    c.beginPath(); c.moveTo(-10, -18); c.quadraticCurveTo(-22, 14, -18, 30);
    for (let i = 0; i <= 7; i++) c.lineTo(-18 + i * 5.1, 30 + ((i % 2) ? -5 : 1));
    c.quadraticCurveTo(22, 14, 10, -18); c.closePath(); fs(c, '#2c2238', 4);
    // hood
    c.beginPath(); c.moveTo(-14, -6); c.quadraticCurveTo(-16, -38, 0, -40); c.quadraticCurveTo(16, -38, 14, -6); c.quadraticCurveTo(0, -12, -14, -6); fs(c, '#3e2f50', 4);
    ell(c, 0, -20, 8, 11); c.fillStyle = OUT; c.fill();
    circ(c, -3, -21, 1.6); c.fillStyle = P.soul; c.fill(); circ(c, 3, -21, 1.6); c.fill();
    // soul lantern on staff
    line(c, 18, -30, 18, 28, OUT, 5); line(c, 18, -30, 18, 28, P.rust, 2);
    const sw = Math.sin(t * 2 + e.seed) * 3;
    line(c, 18, -30, 18 + sw, -20, OUT, 2);
    rrect(c, 12 + sw, -20, 12, 14, 3); fs(c, '#30485a', 3);
    circ(c, 18 + sw, -13, 3.5 + (e.charge || 0) * 3); c.fillStyle = P.soul; c.fill();
    c.restore();
  },
  minileech(c, r, t, e) { EnemyArt.leech(c, r, t, e); },
};
// where each enemy's eyes are (unit = r/20) for the glow pass drawn above darkness
const EYE_GLOW = {
  mourn: [[-7, -6], [7, -6]], grub: [], eye: [[0, 0]], effigy: [[-5.3, -16], [5.3, -16]], rattle: [[-6.6, -5.5], [6.6, -5.5]],
  skullmoth: [], spitter: [[-7.5, -8.3], [7.5, -8.3]], warden: [[-3.3, -15], [3.3, -15]], drown: [[-6, -9]],
  leech: [], nun: [], bloat: [], choirling: [], doll: [[6.6, -10]], crawler: [], pincush: [], wraithling: [[-3.2, -11], [3.2, -11]],
  hound: [[20, -3.3]], herald: [[-2.3, -16], [2.3, -16]], minileech: [],
};
