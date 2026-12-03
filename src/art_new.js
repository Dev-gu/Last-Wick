'use strict';
/* =========================================================================
   ART (expansion) — the Waxworks, the Lullaby Nursery and the Clockwork
   Catacomb: their creatures, bosses, props and floors, plus three extra
   denizens for the older chapters. Same rules as the rest: bold ink outline,
   flat fills, hollow eyes with pinprick glints.
   ========================================================================= */
Object.assign(EnemyArt, {
  // ---------- Chapter I extra ----------
  // Scarecrow: a stitched sack-head on a pole that lunges
  scarecrow(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 3 + e.seed) * 0.08;
    c.rotate(sw);
    line(c, 0, 0, 0, 30, OUT, 8); line(c, 0, 0, 0, 30, P.rust, 4);
    // straw arms on a crossbar
    line(c, -26, -2, 26, -2, OUT, 8); line(c, -26, -2, 26, -2, P.rust, 4);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) line(c, sd * 26, -2, sd * (32 + k * 2), -8 + k * 6, P.gold2, 2.5);
    // tattered coat
    c.beginPath(); c.moveTo(-14, -6); c.lineTo(14, -6); c.lineTo(17, 16); c.lineTo(10, 12); c.lineTo(6, 19); c.lineTo(0, 13); c.lineTo(-6, 19); c.lineTo(-11, 12); c.lineTo(-17, 16); c.closePath(); fs(c, '#3a3147', 3.5);
    rrect(c, -4, 0, 8, 6, 2); fs(c, P.moss, 2);
    // sack head
    c.beginPath(); c.moveTo(-14, -12); c.quadraticCurveTo(-18, -34, 0, -34); c.quadraticCurveTo(18, -34, 14, -12); c.quadraticCurveTo(0, -6, -14, -12); fs(c, P.burlap, 3.5);
    line(c, -14, -13, 14, -13, P.burlap2, 3);
    hollowEye(c, -6, -23, 4, 4.5, e.charge > 0 ? P.danger : null, false);
    // X-stitched eye
    line(c, 3, -26, 9, -20, OUT, 2.5); line(c, 9, -26, 3, -20, OUT, 2.5);
    stitchMouth(c, 0, -16, 7, 4, 1.6);
    c.restore();
  },
  // ---------- Chapter II extra ----------
  // Gargoyle: a stubby stone imp that hops at you
  gargoyle(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    const f = Math.sin(t * 10 + e.seed) * (e.state === 'hop' ? 0.6 : 0.15);
    for (const sd of [-1, 1]) { c.save(); c.scale(sd, 1); c.rotate(-f); c.beginPath(); c.moveTo(8, -6); c.lineTo(30, -24); c.lineTo(26, -12); c.lineTo(34, -10); c.lineTo(24, -2); c.lineTo(28, 4); c.lineTo(10, 4); c.closePath(); fs(c, '#4e4a58', 3); c.restore(); }
    ell(c, 0, 4, 16, 15); fs(c, '#6a6676', 3.5);
    // horns
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 8, -12); c.quadraticCurveTo(sd * 16, -22, sd * 12, -28); c.lineTo(sd * 5, -14); c.closePath(); fs(c, P.bone2, 2.5); }
    ell(c, 0, -6, 13, 11); fs(c, '#7a7686', 3.5);
    hollowEye(c, -5, -8, 3.5, 4, P.danger, false);
    hollowEye(c, 5, -8, 3.5, 4, P.danger, false);
    jaggedMouth(c, 0, 0, 7, 3, 5);
    // stone cracks
    line(c, -12, 8, -6, 14, '#4e4a58', 2); line(c, 8, 10, 12, 16, '#4e4a58', 2);
    c.restore();
  },
  // ---------- Chapter IV extra ----------
  // Lantern Angler: a drowned fish with a lure that spits light
  angler(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 4 + e.seed) * 4, ch = e.charge || 0;
    // tail
    c.beginPath(); c.moveTo(-16, 0); c.lineTo(-30, -10 + sw); c.lineTo(-26, 0); c.lineTo(-30, 10 + sw); c.closePath(); fs(c, '#2e4a55', 3);
    ell(c, 0, 0, 20, 15); fs(c, '#3e6470', 3.5);
    c.globalAlpha = 0.4; ell(c, -4, 6, 12, 5); c.fillStyle = '#a9d3dc'; c.fill(); c.globalAlpha = 1;
    // lure
    c.beginPath(); c.moveTo(6, -12); c.quadraticCurveTo(14, -34, 24 + sw * 0.5, -24); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    circ(c, 24 + sw * 0.5, -22, 5 + ch * 3); fs(c, ch > 0 ? P.rose : P.flame2, 2.5);
    // huge jaw with needle teeth
    c.beginPath(); c.moveTo(6, 2); c.lineTo(22, -4); c.lineTo(22, 10); c.closePath(); c.fillStyle = OUT; c.fill();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(9 + i * 3.5, 1); c.lineTo(10.5 + i * 3.5, 6); c.lineTo(12 + i * 3.5, 1); c.fillStyle = P.bone; c.fill(); }
    hollowEye(c, 4, -5, 4, 4.5, P.soul, true);
    c.restore();
  },
  // ---------- Chapter III: the Waxworks ----------
  // Waxling: a melting candle child, face sliding off
  waxling(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 5 + e.seed) * 1.5;
    c.beginPath(); c.moveTo(-14, 18); c.lineTo(-13, -10); c.quadraticCurveTo(-12, -20, 0, -20); c.quadraticCurveTo(12, -20, 13, -10); c.lineTo(14, 18);
    for (let i = 6; i >= 0; i--) c.lineTo(-14 + i * 28 / 6, 18 + ((i % 2) ? 4 : 0) + Math.sin(t * 3 + i + e.seed) * 1.5);
    c.closePath(); fs(c, P.wax2, 3.5);
    // drips
    for (const [x, l] of [[-9, 10], [3, 14], [10, 7]]) { rrect(c, x - 2.5, -18, 5, l + ((t * 0.6 + x) % 1) * 4, 2.5); fs(c, P.wax2, 2.5); }
    // tiny flame
    flameShape(c, sw * 0.4, -26, 6, t, e.seed); c.fillStyle = P.flame; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    line(c, 0, -20, sw * 0.3, -24, OUT, 2);
    // sliding face
    hollowEye(c, -5, -6 + sw * 0.3, 3.5, 5);
    hollowEye(c, 6, -4 - sw * 0.3, 3.5, 6);
    c.beginPath(); c.moveTo(-4, 6); c.quadraticCurveTo(1, 10 + sw, 6, 7); c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke();
    c.restore();
  },
  // Wick-Wife: tall, thin candle-woman with a burning head and veil
  wickwife(c, r, t, e) {
    const s = r / 21; c.save(); c.scale(s, s);
    const ch = e.charge || 0;
    raggedRobe(c, 8, 16, -4, 22, 7, t, 0); fs(c, '#3a2a22', 3.5);
    rrect(c, -9, -24, 18, 24, 6); fs(c, P.wax, 3.5);
    rrect(c, -6, -24, 4, 12, 2); c.fillStyle = P.wax2; c.fill();
    // veil
    c.beginPath(); c.moveTo(-12, -22); c.quadraticCurveTo(0, -30, 12, -22); c.lineTo(14, 2); c.quadraticCurveTo(0, -8, -14, 2); c.closePath(); c.globalAlpha = 0.55; c.fillStyle = '#1a121d'; c.fill(); c.globalAlpha = 1; c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    hollowEye(c, -4, -14, 2.6, 3.5, ch > 0 ? P.danger : P.flame2, false);
    hollowEye(c, 4, -14, 2.6, 3.5, ch > 0 ? P.danger : P.flame2, false);
    // head flame, swells when about to fire
    flameShape(c, 0, -32, 8 + ch * 6, t, e.seed); c.fillStyle = ch > 0 ? P.ember : P.flame; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    flameShape(c, 0, -30, 4 + ch * 3, t, e.seed + 1); c.fillStyle = P.flame2; c.fill();
    c.restore();
  },
  // Mold Golem: a hulking cast of grey wax with seams and a cast-iron mold for a head
  moldman(c, r, t, e) {
    const s = r / 30; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 2 + e.seed) * 2;
    for (const sd of [-1, 1]) { rrect(c, sd * 26 - 7, -10 + sw * sd, 14, 34, 7); fs(c, '#b9a582', 3.5); }
    c.beginPath(); c.moveTo(-24, 26); c.lineTo(-22, -14); c.quadraticCurveTo(-20, -24, 0, -24); c.quadraticCurveTo(20, -24, 22, -14); c.lineTo(24, 26); c.closePath(); fs(c, '#cdb890', 4);
    line(c, 0, -22, 0, 24, '#a08a64', 3); line(c, -20, 4, 20, 4, '#a08a64', 2);
    // mold-head (iron) clamped shut
    rrect(c, -16, -46, 32, 26, 6); fs(c, '#3a3540', 4);
    line(c, -18, -33, 18, -33, OUT, 3);
    for (const sd of [-1, 1]) { rrect(c, sd * 18 - 3, -40, 6, 14, 2); fs(c, '#5a5464', 2.5); }
    hollowEye(c, -6, -38, 3, 3, P.flame, false); hollowEye(c, 6, -38, 3, 3, P.flame, false);
    // wax oozing from the seam
    c.fillStyle = P.wax2; rrect(c, -10, -34, 5, 8 + Math.sin(t + e.seed) * 2, 2.5); c.fill(); rrect(c, 4, -34, 5, 5, 2.5); c.fill();
    c.restore();
  },
  // ---------- Chapter V: the Lullaby Nursery ----------
  // Porcelain Babe: a crawling cracked doll-baby in a bonnet
  babe(c, r, t, e) {
    const s = r / 15; c.save(); c.scale(s, s);
    const cr = Math.sin(t * 16 + e.seed);
    // crawling arms/legs
    for (const [x, ph] of [[-8, 0], [8, 2]]) { line(c, x, 6, x + Math.sin(t * 16 + ph + e.seed) * 5, 14, OUT, 6); line(c, x, 6, x + Math.sin(t * 16 + ph + e.seed) * 5, 14, '#f1e7ea', 3); }
    ell(c, -4, 4, 12, 9); fs(c, '#d8c8e0', 3);
    // big head + bonnet
    circ(c, 6, -4 + cr * 0.6, 11); fs(c, '#f4eef0', 3);
    c.beginPath(); c.arc(6, -4 + cr * 0.6, 13, Math.PI * 0.7, Math.PI * 2.05); c.lineTo(18, -2); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(6, -4 + cr * 0.6, 13, Math.PI * 0.75, Math.PI * 2); c.strokeStyle = '#e6b4c8'; c.lineWidth = 2; c.stroke();
    hollowEye(c, 3, -5 + cr * 0.6, 2.6, 3.2);
    hollowEye(c, 10, -5 + cr * 0.6, 2.6, 3.2);
    // crack across the face
    c.beginPath(); c.moveTo(0, -12); c.lineTo(4, -8); c.lineTo(2, -4); c.lineTo(6, 0); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
    ell(c, 7, 1 + cr * 0.6, 2, 1.5); c.fillStyle = OUT; c.fill();
    c.restore();
  },
  // Rocking Nightmare: a rocking horse with a skull face that charges
  rocker(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const rock = e.state === 'dash' ? 0 : Math.sin(t * 5 + e.seed) * 0.18;
    c.rotate(rock);
    // rocker base
    c.beginPath(); c.arc(0, -30, 46, Math.PI * 0.32, Math.PI * 0.68); c.strokeStyle = OUT; c.lineWidth = 9; c.stroke(); c.strokeStyle = P.rust; c.lineWidth = 4; c.stroke();
    for (const x of [-14, 14]) line(c, x, 2, x * 1.2, 12, OUT, 5);
    // body
    ell(c, -2, -2, 20, 10); fs(c, '#e8dccb', 3.5);
    for (let i = 0; i < 3; i++) { ell(c, -10 + i * 8, -4, 2.5, 2); c.fillStyle = P.crimson; c.fill(); }
    // tail of thread
    c.beginPath(); c.moveTo(-20, -4); c.quadraticCurveTo(-30, -8, -28, 4); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
    // neck + skull head
    c.beginPath(); c.moveTo(10, -8); c.lineTo(14, -22); c.lineTo(22, -20); c.lineTo(18, -4); c.closePath(); fs(c, '#e8dccb', 3);
    c.beginPath(); c.moveTo(12, -30); c.quadraticCurveTo(22, -34, 30, -24); c.lineTo(28, -18); c.lineTo(16, -18); c.closePath(); fs(c, P.bone, 3);
    hollowEye(c, 19, -25, 3, 3.4, e.charge > 0 ? P.danger : null, false);
    for (let i = 0; i < 3; i++) line(c, 22 + i * 2.5, -20, 22 + i * 2.5, -17, OUT, 1.5);
    // mane
    c.strokeStyle = '#2a1622'; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(12 + i * 2, -30 + i * 3); c.quadraticCurveTo(6 + i * 2, -26 + i * 3, 6 + i * 2 + Math.sin(t * 6 + i) * 2, -20 + i * 3); c.stroke(); }
    c.restore();
  },
  // Jack-in-the-Grave: a jester popping out of a tiny coffin-box
  jack(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const ch = e.charge || 0, pop = Math.sin(t * 3 + e.seed) * 3 - ch * 6;
    // spring
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i <= 6; i++) { const y = 4 - i * (4 - pop * 0.3) ; c.lineTo(i % 2 ? 5 : -5, y); } c.stroke();
    // box
    rrect(c, -16, 2, 32, 20, 3); fs(c, '#4a2e2a', 3.5);
    line(c, -16, 8, 16, 8, OUT, 2); circ(c, 0, 15, 3); fs(c, P.gold, 2);
    // head with jester hat
    const hy = -22 + pop;
    for (const [sd, col] of [[-1, P.crimson], [1, '#2a1622']]) { c.beginPath(); c.moveTo(0, hy - 6); c.quadraticCurveTo(sd * 18, hy - 18, sd * 18, hy - 2); c.quadraticCurveTo(sd * 10, hy - 8, 0, hy - 4); fs(c, col, 2.5); circ(c, sd * 18, hy, 3); fs(c, P.gold, 2); }
    circ(c, 0, hy + 4, 10); fs(c, '#f4eef0', 3);
    hollowEye(c, -4, hy + 2, 2.4, 3.2, ch > 0 ? P.danger : null, false); hollowEye(c, 4, hy + 2, 2.4, 3.2, ch > 0 ? P.danger : null, false);
    c.beginPath(); c.arc(0, hy + 7, 5, 0.15, Math.PI - 0.15); c.strokeStyle = P.crimson; c.lineWidth = 2; c.stroke();
    c.restore();
  },
  // ---------- Chapter VII: the Clockwork Catacomb ----------
  // Cogbeetle: brass beetle with a gear shell
  cog(c, r, t, e) {
    const s = r / 15; c.save(); c.scale(s, s);
    const g = t * 18 + e.seed;
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) line(c, -6 + i * 6, 0, -8 + i * 7 + Math.sin(g + i) * 2, sd * 13, OUT, 2.5);
    // gear shell
    c.save(); c.rotate(t * 2 + e.seed);
    c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = i % 2 ? 13 : 10.5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); fs(c, P.gold2, 3);
    circ(c, 0, 0, 4); fs(c, '#4a3a1c', 2);
    c.restore();
    // head
    ell(c, 12, 0, 6, 5); fs(c, '#3a3044', 2.5);
    hollowEye(c, 14, -1.5, 1.6, 1.8, P.teal, false);
    line(c, 16, -3, 21, -7, OUT, 1.5); line(c, 16, 3, 21, 7, OUT, 1.5);
    c.restore();
  },
  // Pendulum Shade: hooded ghost whose lower half is a swinging blade
  pendulum(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 4 + e.seed) * 0.5;
    c.save(); c.rotate(sw);
    line(c, 0, -4, 0, 22, OUT, 5); line(c, 0, -4, 0, 22, P.gold2, 2);
    c.beginPath(); c.moveTo(-14, 20); c.quadraticCurveTo(0, 34, 14, 20); c.quadraticCurveTo(0, 26, -14, 20); fs(c, '#c9ced8', 3);
    c.restore();
    c.beginPath(); c.moveTo(-14, 4); c.quadraticCurveTo(-16, -22, 0, -24); c.quadraticCurveTo(16, -22, 14, 4); c.lineTo(8, 0); c.lineTo(3, 6); c.lineTo(-3, 0); c.lineTo(-8, 6); c.closePath(); fs(c, '#244a46', 3.5);
    ell(c, 0, -10, 8, 8); c.fillStyle = OUT; c.fill();
    circ(c, -3, -11, 1.8); c.fillStyle = P.teal; c.fill(); circ(c, 3, -11, 1.8); c.fill();
    c.restore();
  },
  // Toll-Taker: a cloaked collector with coin eyes and a hand-bell
  tolltaker(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const ch = e.charge || 0;
    raggedRobe(c, 10, 18, -8, 22, 7, t, 0); fs(c, '#1d2224', 3.5);
    c.beginPath(); c.moveTo(-13, -4); c.quadraticCurveTo(-14, -30, 0, -30); c.quadraticCurveTo(14, -30, 13, -4); c.closePath(); fs(c, '#2a3234', 3.5);
    ell(c, 0, -14, 9, 10); c.fillStyle = OUT; c.fill();
    // two coin eyes
    for (const x of [-4, 4]) { circ(c, x, -15, 3.4); fs(c, ch > 0 ? P.danger : P.gold, 1.5); line(c, x - 1.5, -15, x + 1.5, -15, OUT, 1); }
    // hand bell
    c.save(); c.translate(16, 2); c.rotate(Math.sin(t * (ch > 0 ? 30 : 4)) * 0.4);
    line(c, 0, -10, 0, -4, OUT, 3); c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-5, -5, 0, -5); c.quadraticCurveTo(5, -5, 6, 6); c.closePath(); fs(c, P.gold2, 2.5);
    c.restore();
    c.restore();
  },
});
Object.assign(EYE_GLOW, {
  scarecrow: [[-6, -23]], gargoyle: [[-5, -8], [5, -8]], angler: [[4, -5]], waxling: [], wickwife: [[-4, -14], [4, -14]], moldman: [[-6, -38], [6, -38]],
  babe: [], rocker: [], jack: [], cog: [[14, -1.5]], pendulum: [[-3, -11], [3, -11]], tolltaker: [[-4, -15], [4, -15]],
});

/* ------------------------------- BOSSES ------------------------------- */
Object.assign(BossArt, {
  // The Chandler — a vast lumpy candle-maker crowned with burning wicks, ladle in hand
  chandler(c, r, t, b) {
    const s = r / 78; c.save(); c.scale(s, s);
    const melt = b.melt || 0;
    c.scale(1 + melt * 0.5, 1 - melt * 0.6);
    // apron body
    c.beginPath(); c.moveTo(-58, 70); c.bezierCurveTo(-74, 20, -62, -40, -36, -60); c.lineTo(36, -60); c.bezierCurveTo(62, -40, 74, 20, 58, 70); c.closePath(); fs(c, P.wax2, 5);
    c.beginPath(); c.moveTo(-36, -20); c.lineTo(36, -20); c.lineTo(42, 66); c.lineTo(-42, 66); c.closePath(); fs(c, '#5a3f2a', 4);
    for (let i = 0; i < 3; i++) { rrect(c, -30 + i * 22, 10, 16, 18, 3); fs(c, '#4a3322', 2.5); }
    // wax drips over the shoulders
    for (const [x, l] of [[-54, 30], [-40, 50], [44, 40], [56, 22]]) { rrect(c, x - 6, -40, 12, l + Math.sin(t * 1.3 + x) * 4, 6); fs(c, P.wax2, 3.5); }
    // ladle arm
    const pour = b.mouth || 0;
    c.save(); c.translate(50, -20); c.rotate(-0.4 - pour * 0.9);
    line(c, 0, 0, 70, 0, OUT, 12); line(c, 0, 0, 70, 0, P.wax2, 6);
    line(c, 66, 0, 96, -10, OUT, 6); line(c, 66, 0, 96, -10, '#5a5464', 3);
    c.beginPath(); c.arc(104, -10, 14, 0, Math.PI); c.closePath(); fs(c, '#5a5464', 4);
    ell(c, 104, -10, 12, 4); c.fillStyle = P.flame; c.fill();
    c.restore();
    // head: a molten lump with one huge eye and many wicks
    c.beginPath(); c.moveTo(-38, -56); c.bezierCurveTo(-44, -100, -10, -118, 6, -110); c.bezierCurveTo(30, -112, 46, -90, 38, -56); c.closePath(); fs(c, P.wax, 5);
    for (let i = 0; i < 5; i++) {
      const x = -26 + i * 13, y = -104 + Math.abs(i - 2) * 6;
      line(c, x, y, x + (i - 2) * 1.5, y - 10, OUT, 2.5);
      flameShape(c, x + (i - 2) * 1.5, y - 16, b.phase >= 2 ? 10 : 7, t, i * 3); c.fillStyle = b.phase >= 2 ? P.ember : P.flame; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    }
    ell(c, 0, -82, 18, 20); fs(c, '#fff8e8', 4);
    const lx = Math.cos(b.look || 0) * 5, ly = Math.sin(b.look || 0) * 5;
    circ(c, lx, -82 + ly, 10); fs(c, b.phase >= 2 ? P.danger : P.flame, 3);
    circ(c, lx, -82 + ly, 4.5); c.fillStyle = OUT; c.fill();
    circ(c, lx - 3, -85 + ly, 2); c.fillStyle = '#fff'; c.fill();
    // smile of dripping wax
    c.beginPath(); c.moveTo(-20, -62); c.quadraticCurveTo(0, -52, 20, -62); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    for (const x of [-12, 0, 12]) { rrect(c, x - 2, -60, 4, 8 + ((t + x) % 1) * 6, 2); c.fillStyle = OUT; c.fill(); }
    c.restore();
  },
  // Nanny Nocturne — tall porcelain nanny in a bonnet, pushing a pram of eyes
  nanny(c, r, t, b) {
    const s = r / 78; c.save(); c.scale(s, s);
    const sway = Math.sin(t * 1.6) * 4;
    // pram in front
    c.save(); c.translate(64, 30 + Math.sin(t * 3) * 2);
    for (const x of [-22, 22]) { circ(c, x, 34, 14); fs(c, '#2a1e2e', 4); circ(c, x, 34, 4); fs(c, P.gold2, 2); }
    c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-34, 26, 0, 26); c.quadraticCurveTo(34, 26, 34, 0); c.closePath(); fs(c, '#3a2340', 4);
    c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-36, -34, -2, -36); c.lineTo(-2, 0); c.closePath(); fs(c, '#4a2f4a', 4);
    for (let i = 0; i < 3; i++) hollowEye(c, 8 + i * 9, 6 + (i % 2) * 6, 3.5, 4.5, b.phase >= 2 ? P.danger : P.rose, true);
    line(c, -34, 0, -60, -36, OUT, 5);
    c.restore();
    // long dress
    c.beginPath(); c.moveTo(-24, -40); c.bezierCurveTo(-40, 0, -60, 50, -62, 84);
    for (let i = 0; i <= 12; i++) c.lineTo(-62 + i * 10.3 + sway * (i / 12), 84 + ((i % 2) ? -8 : 0));
    c.bezierCurveTo(56, 50, 40, 0, 24, -40); c.closePath(); fs(c, '#2a1e30', 5);
    c.beginPath(); c.moveTo(-22, -30); c.lineTo(22, -30); c.lineTo(30, 60); c.lineTo(-30, 60); c.closePath(); fs(c, '#efe4ea', 4);
    for (let i = 0; i < 4; i++) { circ(c, 0, -16 + i * 18, 3); fs(c, P.crimson, 1.5); }
    // long porcelain arms reaching to the pram handle
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 20, -30); c.quadraticCurveTo(sd * 30 + 20, 0, 22 + (sd > 0 ? 10 : 0), -6 - b.reach * 20); c.strokeStyle = OUT; c.lineWidth = 10; c.stroke(); c.strokeStyle = '#f1e7ea'; c.lineWidth = 5; c.stroke(); }
    // porcelain face, cracked
    ell(c, 0, -64, 24, 27); fs(c, '#f6f0f2', 5);
    c.beginPath(); c.moveTo(10, -90); c.lineTo(4, -76); c.lineTo(12, -66); c.lineTo(6, -52); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    hollowEye(c, -9, -68, 6, 8, b.phase >= 2 ? P.danger : null, true);
    hollowEye(c, 9, -68, 6, 8, b.phase >= 2 ? P.danger : null, true);
    ell(c, -15, -56, 5, 3); c.fillStyle = '#f0b8c8'; c.fill(); ell(c, 15, -56, 5, 3); c.fill();
    // a small sweet smile, too wide
    c.beginPath(); c.moveTo(-12, -50); c.quadraticCurveTo(0, -42 - (b.mouth || 0) * 6, 12, -50); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
    // bonnet
    c.beginPath(); c.arc(0, -66, 32, Math.PI * 0.8, Math.PI * 2.2); c.quadraticCurveTo(0, -84, -26, -46); fs(c, '#4a2f4a', 4);
    c.beginPath(); c.moveTo(-26, -44); c.quadraticCurveTo(-30, -30, -20, -22); c.moveTo(26, -44); c.quadraticCurveTo(30, -30, 20, -22); c.strokeStyle = P.crimson; c.lineWidth = 4; c.stroke();
    c.restore();
  },
  // Father Tick — a gaunt undertaker with a grandfather-clock body
  tick(c, r, t, b) {
    const s = r / 78; c.save(); c.scale(s, s);
    // coat tails
    c.beginPath(); c.moveTo(-34, -40); c.lineTo(-56, 84); c.lineTo(-30, 74); c.lineTo(-16, 86); c.lineTo(16, 86); c.lineTo(30, 74); c.lineTo(56, 84); c.lineTo(34, -40); c.closePath(); fs(c, '#1d2224', 5);
    // clock case body
    rrect(c, -30, -44, 60, 118, 8); fs(c, '#4a3322', 5);
    rrect(c, -20, 6, 40, 60, 6); fs(c, '#1a1210', 3.5);
    // pendulum heart
    const pa = Math.sin(t * (b.phase >= 2 ? 5 : 3)) * 0.45;
    c.save(); c.translate(0, 10); c.rotate(pa);
    line(c, 0, 0, 0, 40, P.gold2, 3); circ(c, 0, 44, 10); fs(c, P.crimson, 3);
    c.restore();
    // long arms with skeletal hands
    for (const sd of [-1, 1]) { c.save(); c.translate(sd * 30, -34); c.rotate(sd * (0.4 + Math.sin(t * 2 + sd) * 0.1 - (b.reach || 0) * 0.7)); line(c, 0, 0, sd * 8, 70, OUT, 10); line(c, 0, 0, sd * 8, 70, '#2a3234', 5); for (let f = -1; f <= 1; f++) line(c, sd * 8, 70, sd * 8 + f * 6, 84, P.bone, 2.5); c.restore(); }
    // clock-face head
    circ(c, 0, -76, 34); fs(c, '#efe4cf', 5);
    circ(c, 0, -76, 27); c.strokeStyle = '#9c8b70'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, Math.cos(a) * 23, -76 + Math.sin(a) * 23, Math.cos(a) * 28, -76 + Math.sin(a) * 28, OUT, i % 3 ? 1.5 : 3); }
    // the two hands are its eyes
    const hr = t * (b.phase >= 2 ? 1.2 : 0.5), mn = t * (b.phase >= 2 ? 6 : 3);
    line(c, 0, -76, Math.cos(hr) * 14, -76 + Math.sin(hr) * 14, OUT, 4);
    line(c, 0, -76, Math.cos(mn) * 22, -76 + Math.sin(mn) * 22, b.phase >= 2 ? P.danger : P.crimson, 3);
    circ(c, 0, -76, 4); fs(c, P.gold, 2);
    hollowEye(c, -11, -84, 4, 5, b.phase >= 2 ? P.danger : P.teal, false);
    hollowEye(c, 11, -84, 4, 5, b.phase >= 2 ? P.danger : P.teal, false);
    // undertaker's top hat with a black ribbon
    rrect(c, -30, -114, 60, 8, 4); fs(c, '#141010', 4);
    rrect(c, -18, -150, 36, 38, 4); fs(c, '#141010', 4);
    rrect(c, -18, -124, 36, 7, 0); c.fillStyle = '#3a2a2a'; c.fill();
    c.beginPath(); c.moveTo(18, -122); c.quadraticCurveTo(34, -112 + Math.sin(t * 3) * 4, 30, -96); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    c.restore();
  },
});

/* ------------------------------- WORLD ------------------------------- */
Object.assign(BIOMES, {
  wax: { floor: '#211a14', floor2: '#2b2219', accent: '#5a3f1e', fog: 'rgba(210,160,90,', dark: [12, 8, 4], props: ['vat', 'waxfig', 'vat', 'moldrack', 'waxfig'], breakables: ['candelabra', 'urn'] },
  nursery: { floor: '#1d1720', floor2: '#271e2b', accent: '#4a2f4a', fog: 'rgba(210,160,200,', dark: [10, 6, 12], props: ['crib', 'rockhorse', 'crib', 'toybox', 'statue'], breakables: ['urn', 'candelabra'] },
  clock: { floor: '#141a1c', floor2: '#1b2326', accent: '#5a4a24', fog: 'rgba(150,200,190,', dark: [5, 10, 10], props: ['gear', 'grandclock', 'gear', 'pillar', 'grandclock'], breakables: ['coffin', 'candelabra'] },
});
Object.assign(PROP_DEF, {
  vat: { r: 32, h: 70, light: 1 }, waxfig: { r: 20, h: 90 }, moldrack: { r: 30, h: 80 },
  crib: { r: 32, h: 60 }, rockhorse: { r: 26, h: 56 }, toybox: { r: 24, h: 40 },
  gear: { r: 34, h: 70 }, grandclock: { r: 24, h: 130 },
});
{
  const baseProp = WorldArt.prop;
  WorldArt.prop = function (c, p, t) {
    const k = p.kind;
    if (!['vat', 'waxfig', 'moldrack', 'crib', 'rockhorse', 'toybox', 'gear', 'grandclock'].includes(k)) return baseProp(c, p, t);
    c.save(); c.translate(p.x, p.y);
    if (p.hit > 0) c.translate(Math.sin(t * 80) * 3 * p.hit, 0);
    WorldArt.shadow(c, 0, 2, PROP_DEF[k].r * 1.2);
    switch (k) {
      case 'vat': {
        rrect(c, -32, -50, 64, 50, 10); fs(c, '#3a3540', 4);
        line(c, -32, -34, 32, -34, OUT, 3); line(c, -32, -14, 32, -14, OUT, 3);
        ell(c, 0, -50, 30, 9); fs(c, P.wax2, 4);
        ell(c, 0, -50, 24, 6); c.fillStyle = P.flame; c.globalAlpha = 0.5 + Math.sin(t * 3 + p.seed) * 0.2; c.fill(); c.globalAlpha = 1;
        const bb = (t * 0.8 + p.seed) % 1; circ(c, -8 + p.seed % 16, -52 - bb * 10, 4 * (1 - bb)); fs(c, P.wax, 2);
        for (const x of [-20, 6, 22]) { rrect(c, x - 3, -50, 6, 10 + (x % 7), 3); fs(c, P.wax2, 2.5); }
        for (const x of [-18, 0, 18]) { flameShape(c, x, 6, 7, t, x + p.seed); c.fillStyle = P.ember; c.fill(); }
        break;
      }
      case 'waxfig': {
        c.rotate(p.tilt);
        c.beginPath(); c.moveTo(-18, 0); c.lineTo(-16, -50); c.quadraticCurveTo(-14, -66, 0, -66); c.quadraticCurveTo(14, -66, 16, -50); c.lineTo(18, 0); c.closePath(); fs(c, '#d8c49a', 4);
        circ(c, 0, -76, 13); fs(c, '#e2cfaa', 4);
        hollowEye(c, -5, -78, 3, 4, null, false); hollowEye(c, 5, -76, 3, 5, null, false);
        c.beginPath(); c.moveTo(-14, -46); c.quadraticCurveTo(-26, -30, -20, -12); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#d8c49a'; c.lineWidth = 3; c.stroke();
        for (const [x, l] of [[-8, 20], [6, 30], [12, 14]]) { rrect(c, x - 3, -64, 6, l, 3); fs(c, '#e2cfaa', 2.5); }
        break;
      }
      case 'moldrack': {
        line(c, -28, 0, -28, -76, OUT, 7); line(c, 28, 0, 28, -76, OUT, 7);
        line(c, -28, 0, -28, -76, '#5a3f2a', 3); line(c, 28, 0, 28, -76, '#5a3f2a', 3);
        for (const y of [-26, -54]) { line(c, -32, y, 32, y, OUT, 7); line(c, -32, y, 32, y, '#6a4a32', 3);
          for (let i = 0; i < 3; i++) { const x = -16 + i * 16; c.beginPath(); c.moveTo(x - 6, y - 2); c.lineTo(x - 5, y - 18); c.quadraticCurveTo(x, y - 24, x + 5, y - 18); c.lineTo(x + 6, y - 2); c.closePath(); fs(c, '#3a3540', 2.5); } }
        break;
      }
      case 'crib': {
        rrect(c, -34, -44, 68, 10, 4); fs(c, '#e8dccb', 3.5);
        rrect(c, -34, -12, 68, 10, 4); fs(c, '#e8dccb', 3.5);
        for (let i = 0; i < 7; i++) line(c, -28 + i * 9.3, -34, -28 + i * 9.3, -12, OUT, 3);
        line(c, -34, -2, -34, 2, OUT, 5); line(c, 34, -2, 34, 2, OUT, 5);
        // something small peeking over the rail
        circ(c, 6, -46, 9); fs(c, '#f4eef0', 3); hollowEye(c, 3, -47, 2, 2.5, null, false); hollowEye(c, 9, -47, 2, 2.5, null, false);
        // mobile above
        line(c, 0, -76, 0, -60, OUT, 2); line(c, -18, -60, 18, -60, OUT, 2.5);
        for (const x of [-18, 18]) { const y = -52 + Math.sin(t * 2 + x) * 2; line(c, x, -60, x, y, OUT, 1.5); c.save(); c.translate(x, y); c.rotate(Math.sin(t + x)); c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 2.5 : 6, a = i / 10 * TAU; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); fs(c, P.gold, 1.5); c.restore(); }
        break;
      }
      case 'rockhorse': {
        c.rotate(Math.sin(t * 1.2 + p.seed) * 0.08);
        c.beginPath(); c.arc(0, -40, 46, Math.PI * 0.3, Math.PI * 0.7); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke(); c.strokeStyle = P.rust; c.lineWidth = 3; c.stroke();
        line(c, -12, -4, -12, -22, OUT, 5); line(c, 12, -4, 12, -22, OUT, 5);
        ell(c, 0, -28, 20, 10); fs(c, '#c9b8a3', 3.5);
        c.beginPath(); c.moveTo(12, -32); c.lineTo(18, -52); c.lineTo(30, -46); c.lineTo(22, -30); c.closePath(); fs(c, '#c9b8a3', 3);
        hollowEye(c, 22, -46, 2.5, 3, null, false);
        c.beginPath(); c.moveTo(-20, -30); c.quadraticCurveTo(-30, -32, -28, -20); c.strokeStyle = P.crimson; c.lineWidth = 3; c.stroke();
        break;
      }
      case 'toybox': {
        rrect(c, -24, -32, 48, 32, 4); fs(c, '#4a2f4a', 4);
        c.save(); c.translate(-24, -32); c.rotate(-0.5); rrect(c, 0, -8, 48, 8, 3); fs(c, '#5a3a5a', 3.5); c.restore();
        // a doll arm dangling out
        c.beginPath(); c.moveTo(10, -32); c.quadraticCurveTo(22, -22, 20, -6); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#f1e7ea'; c.lineWidth = 3; c.stroke();
        for (let i = 0; i < 3; i++) { rrect(c, -18 + i * 12, -20, 10, 10, 2); fs(c, [P.crimson, P.gold, P.soul2][i], 2); }
        break;
      }
      case 'gear': {
        c.rotate(p.tilt * 3);
        c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rr = i % 2 ? 36 : 30; c.lineTo(Math.cos(a) * rr, -24 + Math.sin(a) * rr * 0.6); } c.closePath(); fs(c, '#6a5428', 4);
        ell(c, 0, -24, 20, 12); fs(c, '#4a3a1c', 3); ell(c, 0, -24, 7, 4); fs(c, '#2a2010', 2.5);
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; line(c, Math.cos(a) * 7, -24 + Math.sin(a) * 4, Math.cos(a) * 19, -24 + Math.sin(a) * 11, OUT, 3); }
        break;
      }
      case 'grandclock': {
        rrect(c, -22, -126, 44, 126, 6); fs(c, '#4a3322', 4);
        circ(c, 0, -102, 15); fs(c, '#efe4cf', 3.5);
        const hh = p.seed; line(c, 0, -102, Math.cos(hh) * 8, -102 + Math.sin(hh) * 8, OUT, 2.5); line(c, 0, -102, Math.cos(hh * 7) * 12, -102 + Math.sin(hh * 7) * 12, P.crimson, 2);
        rrect(c, -14, -78, 28, 66, 4); fs(c, '#1a1210', 3);
        const pa = Math.sin(t * 2 + p.seed) * 0.3; c.save(); c.translate(0, -74); c.rotate(pa); line(c, 0, 0, 0, 44, P.gold2, 2.5); circ(c, 0, 48, 6); fs(c, P.gold, 2); c.restore();
        rrect(c, -26, -134, 52, 12, 4); fs(c, '#3a2618', 3.5);
        break;
      }
    }
    c.restore();
  };
}
// floor decals for the new biomes (drawn once into the baked chunks)
function bakeExtraDecals(biome, c, x, y, a, b) {
  if (biome === 'wax') {
    if (a < 0.2) { c.fillStyle = 'rgba(226,207,170,0.22)'; c.beginPath(); c.ellipse(x, y, 14 + b * 30, 8 + b * 14, b * 2, 0, TAU); c.fill(); }
    else if (a < 0.28) { c.fillStyle = 'rgba(255,166,61,0.14)'; c.beginPath(); c.arc(x, y, 5 + b * 6, 0, TAU); c.fill(); }
    else if (a < 0.36) { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 8); c.lineTo(x + 22, y + 4); c.stroke(); }
  } else if (biome === 'nursery') {
    if (a < 0.08) { c.save(); c.translate(x, y); c.rotate(b * 3); c.fillStyle = ['#5a2a46', '#2e4a55', '#6a5428'][Math.floor(b * 3)]; c.fillRect(-7, -7, 14, 14); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.strokeRect(-7, -7, 14, 14); c.restore(); }
    else if (a < 0.16) { c.fillStyle = 'rgba(230,180,200,0.18)'; c.beginPath(); c.arc(x, y, 4 + b * 4, 0, TAU); c.fill(); }
    else if (a < 0.22) { c.strokeStyle = 'rgba(200,36,60,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 10, x + 26, y + 4); c.stroke(); }
  } else if (biome === 'clock') {
    if (a < 0.1) { c.strokeStyle = 'rgba(201,130,28,0.25)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 12; i++) { const aa = i / 12 * TAU, rr = i % 2 ? 6 + b * 4 : 9 + b * 5; c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } c.closePath(); c.stroke(); }
    else if (a < 0.18) { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + k * 5, y); c.lineTo(x + k * 5, y + 12); c.stroke(); } c.beginPath(); c.moveTo(x - 2, y + 10); c.lineTo(x + 18, y + 2); c.stroke(); }
    else if (a < 0.24) { c.fillStyle = 'rgba(98,205,180,0.1)'; c.beginPath(); c.ellipse(x, y, 20 + b * 30, 10 + b * 10, 0, 0, TAU); c.fill(); }
  }
}
