'use strict';
/* =========================================================================
   ART (bosses) — big set pieces. Unit space: r = boss radius.
   ========================================================================= */
const BossArt = {
  // Mother Mire — a crawling many-armed horror with a hanging pale face
  mire(c, r, t, b) {
    const s = r / 80; c.save(); c.scale(s, s);
    const g = t * (b.state === 'lunge' ? 18 : 5);
    // arms (human-like, spindly)
    for (let i = 0; i < 8; i++) {
      const sd = i < 4 ? -1 : 1, k = i % 4, ph = Math.sin(g + i * 1.7) * 10;
      const bx = -40 + k * 26, by = sd * 20;
      const ex = bx + (k - 1.5) * 26 + ph, ey = sd * (82 + Math.cos(g + i) * 6);
      const mx = (bx + ex) / 2 + (k - 1.5) * 12, my = sd * 70;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx, my, ex, ey);
      c.strokeStyle = OUT; c.lineWidth = 15; c.stroke(); c.strokeStyle = '#4a3f57'; c.lineWidth = 8; c.stroke();
      // hand
      c.save(); c.translate(ex, ey);
      for (let f = -1; f <= 1; f++) line(c, 0, 0, f * 8, sd * 12, OUT, 4);
      circ(c, 0, 0, 6); fs(c, '#4a3f57', 3);
      c.restore();
    }
    // hunched body
    c.beginPath();
    c.moveTo(-82, 0); c.bezierCurveTo(-86, -48, -20, -66, 20, -48); c.bezierCurveTo(56, -40, 76, -18, 70, 8);
    c.bezierCurveTo(64, 42, 0, 54, -40, 44); c.bezierCurveTo(-70, 38, -80, 24, -82, 0); c.closePath();
    fs(c, '#3a3147', 5);
    // spine nubs + ribs
    for (let i = 0; i < 7; i++) { circ(c, -62 + i * 16, -40 + Math.abs(i - 3) * 4, 6); fs(c, P.bone2, 3); }
    c.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-30 + i * 16, 4, 20, -1.2, 1.2); c.strokeStyle = '#2a2234'; c.lineWidth = 3; c.stroke(); } c.globalAlpha = 1;
    // bloody drips down the flanks
    c.fillStyle = P.blood;
    for (let i = 0; i < 4; i++) { const x = -50 + i * 30, len = 14 + ((t * 0.7 + i * 0.3) % 1) * 18; rrect(c, x, 30, 4, len, 2); c.fill(); }
    // hanging head
    const hx = 82, hy = 14 + Math.sin(t * 2) * 4;
    c.beginPath(); c.moveTo(56, -10); c.quadraticCurveTo(80, -24, hx, hy - 20); c.lineTo(hx - 12, hy); c.closePath(); fs(c, '#3a3147', 5);
    ell(c, hx, hy, 30, 34); fs(c, P.skin, 5);
    // long black hair strands
    c.strokeStyle = '#120d18'; c.lineWidth = 5;
    for (const i of [0, 1, 4, 5]) { const sx = hx - 28 + i * 11; c.beginPath(); c.moveTo(sx, hy - 26); c.quadraticCurveTo(sx + (i < 3 ? -6 : 6) + Math.sin(t * 3 + i) * 4, hy + 20, sx + (i < 3 ? -4 : 4), hy + 56 + (i % 2) * 10); c.stroke(); }
    c.beginPath(); c.arc(hx, hy - 6, 30, Math.PI * 1.08, Math.PI * 1.92); c.lineWidth = 9; c.stroke();
    const enraged = b.phase >= 2;
    hollowEye(c, hx - 11, hy - 6, 8, 11, enraged ? P.danger : null, true);
    hollowEye(c, hx + 11, hy - 6, 8, 11, enraged ? P.danger : null, true);
    // mouth, opens when spitting/roaring
    const open = b.mouth || 0;
    ell(c, hx, hy + 16, 9, 4 + open * 10); fs(c, P.blood, 3);
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(hx + i * 3.5 - 1.5, hy + 12 - open * 6); c.lineTo(hx + i * 3.5, hy + 17 - open * 3); c.lineTo(hx + i * 3.5 + 1.5, hy + 12 - open * 6); c.fillStyle = P.bone; c.fill(); }
    c.restore();
  },
  // The Bonewright — skeletal tailor with a great needle and red thread
  bonewright(c, r, t, b) {
    const s = r / 70; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 2) * 4;
    // coat
    c.beginPath(); c.moveTo(-30, -20); c.quadraticCurveTo(-56, 30, -50, 70);
    for (let i = 0; i <= 10; i++) c.lineTo(-50 + i * 10 + sw * (i / 10), 70 + ((i % 2) ? -10 : 2));
    c.quadraticCurveTo(56, 30, 30, -20); c.closePath(); fs(c, '#2b2533', 5);
    c.beginPath(); c.moveTo(0, -20); c.lineTo(-12, 40); c.lineTo(0, 60); c.lineTo(12, 40); c.closePath(); fs(c, P.bone2, 3);
    for (let i = 0; i < 4; i++) { line(c, -10, -8 + i * 10, 10, -8 + i * 10, OUT, 3); }
    // measuring tape scarf
    c.beginPath(); c.moveTo(-26, -18); c.quadraticCurveTo(0, -4, 26, -18); c.lineTo(30, 30 + sw); c.lineTo(22, 30 + sw); c.lineTo(20, -10); c.strokeStyle = OUT; c.lineWidth = 9; c.stroke(); c.strokeStyle = P.gold; c.lineWidth = 5; c.stroke();
    // arm + needle
    const na = b.aim !== undefined ? b.aim : 0.4;
    c.save(); c.translate(30, -10); c.rotate(na);
    line(c, 0, 0, 40, 0, OUT, 9); line(c, 0, 0, 40, 0, P.bone, 4);
    c.beginPath(); c.moveTo(36, -5); c.lineTo(110, 0); c.lineTo(36, 5); c.closePath(); fs(c, '#c9ced8', 4);
    ell(c, 46, 0, 5, 2.5); c.fillStyle = OUT; c.fill();
    c.restore();
    // red thread trailing
    c.beginPath(); c.moveTo(-30, -10); c.bezierCurveTo(-60, 20 + sw * 2, -80, -20, -100, 10 + sw * 3); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
    // skull head with top hat
    c.beginPath(); c.arc(0, -46, 30, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(16, -18); c.lineTo(-16, -18); c.closePath(); fs(c, P.bone, 5);
    hollowEye(c, -11, -46, 9, 11, b.phase >= 2 ? P.danger : '#ffffff', false);
    hollowEye(c, 11, -46, 9, 11, b.phase >= 2 ? P.danger : '#ffffff', false);
    // monocle
    circ(c, 11, -46, 13); c.strokeStyle = P.gold; c.lineWidth = 3; c.stroke(); line(c, 23, -42, 28, -10, P.gold, 1.5);
    c.beginPath(); c.moveTo(0, -36); c.lineTo(-4, -28); c.lineTo(4, -28); c.closePath(); c.fillStyle = OUT; c.fill();
    for (let i = -3; i <= 3; i++) line(c, i * 4, -24, i * 4, -18, OUT, 2);
    // hat
    rrect(c, -36, -78, 72, 9, 4); fs(c, '#1a1520', 4);
    rrect(c, -22, -118, 44, 42, 5); fs(c, '#1a1520', 4);
    rrect(c, -22, -88, 44, 8, 0); c.fillStyle = P.crimson; c.fill();
    // pins stuck in hat
    for (let i = 0; i < 3; i++) { line(c, -14 + i * 12, -112, -10 + i * 12, -126, '#c9ced8', 2); circ(c, -10 + i * 12, -127, 3); fs(c, i === 1 ? P.gold : P.crimson, 1.5); }
    c.restore();
  },
  // Saint Sorrow — a drowned saint whose body is a cracked bell
  sorrow(c, r, t, b) {
    const s = r / 80; c.save(); c.scale(s, s);
    const ring = b.ring || 0;
    c.save(); c.rotate(Math.sin(t * 1.5) * 0.04 + ring * Math.sin(t * 40) * 0.05);
    // halo of water drops
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + t * 0.3, x = Math.cos(a) * 84, y = -60 + Math.sin(a) * 30;
      c.beginPath(); c.moveTo(x, y - 9); c.quadraticCurveTo(x + 6, y + 3, x, y + 6); c.quadraticCurveTo(x - 6, y + 3, x, y - 9); fs(c, '#7fc2d6', 2.5);
    }
    // bell body
    c.beginPath(); c.moveTo(-34, -40); c.bezierCurveTo(-40, -10, -52, 30, -78, 58); c.lineTo(78, 58); c.bezierCurveTo(52, 30, 40, -10, 34, -40); c.closePath();
    fs(c, '#4b6670', 5);
    c.globalAlpha = 0.35; c.beginPath(); c.moveTo(-20, -30); c.bezierCurveTo(-26, 0, -34, 30, -52, 50); c.strokeStyle = '#a9d3dc'; c.lineWidth = 8; c.stroke(); c.globalAlpha = 1;
    rrect(c, -82, 52, 164, 14, 7); fs(c, '#3a535d', 5);
    // verdigris + crack
    c.beginPath(); c.moveTo(14, -36); c.lineTo(6, -6); c.lineTo(18, 14); c.lineTo(8, 50); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    c.globalAlpha = 0.6; c.fillStyle = P.teal; for (let i = 0; i < 5; i++) { ell(c, -40 + i * 20, 30 + (i % 2) * 10, 6, 3); c.fill(); } c.globalAlpha = 1;
    // clapper (swinging)
    const cl = Math.sin(t * 3) * 10 + ring * 20;
    line(c, 0, 40, cl, 70, OUT, 6); circ(c, cl, 74, 10); fs(c, '#2e3f46', 4);
    c.restore();
    // head atop the bell
    ell(c, 0, -62, 26, 28); fs(c, '#c7d3d8', 5);
    // veil of wet hair/hood
    c.beginPath(); c.moveTo(-30, -56); c.quadraticCurveTo(-30, -96, 0, -96); c.quadraticCurveTo(30, -96, 30, -56); c.quadraticCurveTo(22, -20, 30, -2); c.lineTo(20, -40); c.quadraticCurveTo(0, -84, -20, -40); c.lineTo(-30, -2); c.quadraticCurveTo(-22, -20, -30, -56); fs(c, '#22323a', 4);
    hollowEye(c, -9, -62, 6, 9, b.phase >= 2 ? P.danger : '#bfffff', false);
    hollowEye(c, 9, -62, 6, 9, b.phase >= 2 ? P.danger : '#bfffff', false);
    // streaming tears
    c.fillStyle = '#8fd4ea'; const tt = (t * 1.5) % 1;
    rrect(c, -11, -54, 3, 14 + tt * 10, 1.5); c.fill(); rrect(c, 8, -54, 3, 10 + ((tt + 0.5) % 1) * 12, 1.5); c.fill();
    c.beginPath(); c.arc(0, -44, 5, Math.PI * 1.15, Math.PI * 1.85); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
    c.restore();
  },
  // The Stitched Cantor — many-handed conductor with a sewn mouth
  cantor(c, r, t, b) {
    const s = r / 75; c.save(); c.scale(s, s);
    // many arms behind, conducting
    for (let i = 0; i < 6; i++) {
      const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2), ph = Math.sin(t * (b.phase >= 2 ? 6 : 3) + i) * 0.5;
      c.save(); c.translate(sd * 22, -10 + k * 14); c.rotate(sd * (-0.6 - k * 0.45 + ph));
      line(c, 0, 0, sd * 56, -20, OUT, 9); line(c, 0, 0, sd * 56, -20, '#d9d2e3', 4);
      circ(c, sd * 58, -21, 7); fs(c, '#efe9f4', 3);
      if (k === 0) { line(c, sd * 60, -22, sd * 88, -44, OUT, 4); line(c, sd * 60, -22, sd * 88, -44, P.bone, 2); }
      c.restore();
    }
    // robe
    c.beginPath(); c.moveTo(-26, -24); c.quadraticCurveTo(-54, 30, -54, 66);
    for (let i = 0; i <= 10; i++) c.lineTo(-54 + i * 10.8, 66 + ((i % 2) ? -10 : 0) + Math.sin(t * 3 + i) * 2);
    c.quadraticCurveTo(54, 30, 26, -24); c.closePath(); fs(c, '#7a1628', 5);
    // ruff collar
    c.beginPath();
    for (let i = 0; i <= 14; i++) { const a = Math.PI + i / 14 * Math.PI, rr = i % 2 ? 40 : 32; c.lineTo(Math.cos(a) * rr, -26 + Math.sin(a) * rr * -0.35 + 8); }
    c.closePath(); fs(c, P.bone, 4);
    // music sheet runes floating
    c.fillStyle = P.bone; c.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) { const a = t * 0.8 + i * 2.1; const x = Math.cos(a) * 90, y = -30 + Math.sin(a) * 50; circ(c, x, y, 5); c.fill(); line(c, x + 4, y, x + 4, y - 16, P.bone, 2); }
    c.globalAlpha = 1;
    // head
    ell(c, 0, -52, 24, 28); fs(c, '#efe9f4', 5);
    hollowEye(c, -9, -58, 6, 8, b.phase >= 2 ? P.danger : null, true);
    hollowEye(c, 9, -58, 6, 8, b.phase >= 2 ? P.danger : null, true);
    // sewn-shut mouth with X stitches
    stitchMouth(c, 0, -38, 11, 5, 2.4);
    c.beginPath(); c.moveTo(-11, -38); c.quadraticCurveTo(0, -30, 11, -38); c.strokeStyle = P.crimson; c.lineWidth = 2; c.stroke();
    // pointed mitre-ish choir hat
    c.beginPath(); c.moveTo(-22, -70); c.lineTo(0, -116); c.lineTo(22, -70); c.quadraticCurveTo(0, -78, -22, -70); fs(c, '#7a1628', 4);
    line(c, 0, -112, 0, -76, P.gold, 3); line(c, -8, -94, 8, -94, P.gold, 3);
    c.restore();
  },
  // Queen Ninefold — gaunt crowned wraith with a crimson sigil halo
  queen(c, r, t, b) {
    const s = r / 85; c.save(); c.scale(s, s);
    const ph = b.phase || 1;
    // crimson halo sigil
    c.save(); c.translate(0, -74); c.rotate(t * 0.25 * (ph >= 3 ? 3 : 1));
    circ(c, 0, 0, 84); c.strokeStyle = P.crimson; c.lineWidth = 4; c.stroke();
    circ(c, 0, 0, 72); c.lineWidth = 1.5; c.stroke();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(c, Math.cos(a) * 72, Math.sin(a) * 72, Math.cos(a) * 96, Math.sin(a) * 96, P.crimson, 3); circ(c, Math.cos(a) * 99, Math.sin(a) * 99, 3.5); c.fillStyle = P.crimson; c.fill(); }
    c.beginPath(); for (let i = 0; i <= 9; i++) { const a = (i * 4 % 9) / 9 * TAU; i ? c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72) : c.moveTo(Math.cos(a) * 72, Math.sin(a) * 72); } c.lineWidth = 1.2; c.stroke();
    c.restore();
    // long tattered robe
    c.beginPath(); c.moveTo(-20, -40); c.bezierCurveTo(-40, 0, -64, 50, -70, 96);
    for (let i = 0; i <= 14; i++) c.lineTo(-70 + i * 10, 96 + ((i % 2) ? -14 : 0) + Math.sin(t * 2.5 + i * 0.8) * 4);
    c.bezierCurveTo(64, 50, 40, 0, 20, -40); c.closePath(); fs(c, '#1d1422', 5);
    c.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-14 + i * 7, -30); c.quadraticCurveTo(-30 + i * 15, 40, -40 + i * 20, 90); c.strokeStyle = '#3a2741'; c.lineWidth = 2; c.stroke(); }
    c.globalAlpha = 1;
    // crimson stain at hem
    c.fillStyle = P.blood; c.globalAlpha = 0.8; ell(c, 0, 92, 60, 8); c.fill(); c.globalAlpha = 1;
    // gaunt arms with long fingers
    for (const sd of [-1, 1]) {
      const reach = b.reach || 0;
      c.save(); c.translate(sd * 22, -26); c.rotate(sd * (0.5 - reach * 0.8) + Math.sin(t * 1.3 + sd) * 0.08);
      line(c, 0, 0, sd * 10, 60, OUT, 10); line(c, 0, 0, sd * 10, 60, '#c8c1d4', 5);
      for (let f = -2; f <= 2; f++) { c.beginPath(); c.moveTo(sd * 10, 60); c.quadraticCurveTo(sd * 10 + f * 5, 74, sd * 10 + f * 8, 88 + Math.abs(f) * -4); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#c8c1d4'; c.lineWidth = 1.8; c.stroke(); }
      c.restore();
    }
    // long gaunt face
    c.beginPath(); c.moveTo(-17, -78); c.quadraticCurveTo(-20, -44, -6, -26); c.lineTo(6, -26); c.quadraticCurveTo(20, -44, 17, -78); c.quadraticCurveTo(0, -92, -17, -78); fs(c, '#ddd6e6', 5);
    // dark hair falling
    c.beginPath(); c.moveTo(-18, -80); c.quadraticCurveTo(-34, -40, -30, -6); c.lineTo(-20, -36); c.quadraticCurveTo(-18, -60, -14, -72); c.closePath(); fs(c, '#0e0a12', 3);
    c.beginPath(); c.moveTo(18, -80); c.quadraticCurveTo(34, -40, 30, -6); c.lineTo(20, -36); c.quadraticCurveTo(18, -60, 14, -72); c.closePath(); fs(c, '#0e0a12', 3);
    hollowEye(c, -7, -62, 5, 8, ph >= 2 ? P.danger : P.rose, false);
    hollowEye(c, 7, -62, 5, 8, ph >= 2 ? P.danger : P.rose, false);
    // weeping red
    c.fillStyle = P.crimson; rrect(c, -8.5, -55, 2.5, 18, 1); c.fill(); rrect(c, 6, -55, 2.5, 13, 1); c.fill();
    c.beginPath(); c.moveTo(-5, -36); c.quadraticCurveTo(0, -33, 5, -36); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    // crown of needles — tall, nine spikes
    for (let i = 0; i < 9; i++) {
      const x = -24 + i * 6, h = 34 + (4 - Math.abs(i - 4)) * 11;
      line(c, x * 0.8, -84, x * 1.3, -84 - h, OUT, 5); line(c, x * 0.8, -84, x * 1.3, -84 - h, '#d6d0de', 2);
      circ(c, x * 1.3, -84 - h, 3); c.fillStyle = i === 4 ? P.crimson : P.bone; c.fill();
    }
    rrect(c, -22, -90, 44, 9, 4); fs(c, '#2a1e30', 3.5);
    c.restore();
  },
};
