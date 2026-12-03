'use strict';
/* =========================================================================
   ART v3 — redrawn creatures from Chapter II onward.
   Same house style as the player and the Chapter I dead: bold ink outlines,
   chubby shapes, pale faces with hollow eyes and pinprick glints. v3 adds
   soft form shading (light from the top left), glossy highlights and
   glowing accents so every creature reads at a glance.
   Unit space for enemies: r = 20 unless noted. Origin = body center.
   ========================================================================= */

// fill a shape, shade its lower-right crescent darker, then ink the outline
function tone(c, path, base, dark, lw, ox, oy) {
  path(); fs(c, base, 0);
  if (!ART_FLASH && dark) {
    c.save(); path(); c.clip();
    c.translate(ox === undefined ? -3 : ox, oy === undefined ? -4 : oy);
    path(); c.rect(-3000, -3000, 6000, 6000); c.fillStyle = dark; c.fill('evenodd');
    c.restore();
    // rim light: a thin lit edge along the top-left inside the silhouette
    if (lw) {
      const k = Math.max(1.2, lw * 0.45);
      c.save(); path(); c.clip(); c.translate(k, k * 1.2); path();
      c.strokeStyle = 'rgba(255,248,235,0.30)'; c.lineWidth = Math.max(1.4, lw * 0.5); c.stroke();
      c.restore();
    }
  }
  if (lw) { path(); fs(c, null, lw); }
}
function shine(c, x, y, rx, ry, rot, a) {
  if (ART_FLASH) return;
  c.globalAlpha = a || 0.5; ell(c, x, y, rx, ry, rot || -0.5); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1;
}
function glow(c, x, y, r, col, a) {
  if (ART_FLASH) return;
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a || 0.55;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function blush(c, x, y, rx, ry) { if (ART_FLASH) return; c.globalAlpha = 0.35; ell(c, x, y, rx, ry); c.fillStyle = P.rose; c.fill(); c.globalAlpha = 1; }
// glowing eye: hollow socket with a lit pupil
function litEye(c, x, y, rx, ry, col, on) {
  hollowEye(c, x, y, rx, ry, null, false);
  if (on === false) return;
  circ(c, x + rx * 0.05, y + ry * 0.1, Math.max(1.4, rx * 0.42)); fs(c, col, 0);
  glow(c, x, y, rx * 3, col, 0.5);
  if (!ART_FLASH) { circ(c, x - rx * 0.12, y - ry * 0.12, Math.max(0.8, rx * 0.14)); c.fillStyle = '#fff'; c.fill(); }
}
function candleFlame(c, x, y, sz, t, seed) {
  flameShape(c, x, y, sz, t, seed); fs(c, P.flame, Math.max(1.2, sz * 0.22));
  flameShape(c, x, y + sz * 0.2, sz * 0.5, t, seed + 1); fs(c, P.flame2, 0);
}
function tear(c, x, y, len, col) {
  c.beginPath(); c.moveTo(x - 1.6, y); c.quadraticCurveTo(x - 2.4, y + len * 0.7, x, y + len); c.quadraticCurveTo(x + 2.4, y + len * 0.7, x + 1.6, y); c.closePath(); fs(c, col || OUT, 0);
}

Object.assign(EnemyArt, {
  // Rattlebones — a big-headed little skeleton that hops on stubby bones
  rattle(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const clack = Math.abs(Math.sin(t * 9 + (e.seed || 0))) * 3;
    // legs and arms
    for (const sd of [-1, 1]) { line(c, sd * 5, 10, sd * 8, 21, OUT, 6); line(c, sd * 5, 10, sd * 8, 21, P.bone2, 3); ell(c, sd * 9, 21, 4, 2.5); fs(c, P.bone, 2.5); }
    for (const sd of [-1, 1]) { line(c, sd * 8, 4, sd * 17, 10 + Math.sin(t * 9 + sd) * 3, OUT, 5.5); line(c, sd * 8, 4, sd * 17, 10 + Math.sin(t * 9 + sd) * 3, P.bone2, 2.5); }
    // ribcage
    tone(c, () => { c.beginPath(); c.moveTo(-9, 1); c.quadraticCurveTo(-11, 13, 0, 14); c.quadraticCurveTo(11, 13, 9, 1); c.closePath(); }, P.bone2, P.bone3, 3.5, -2, -2);
    for (let i = 0; i < 3; i++) line(c, -7 + i * 0.5, 5 + i * 3, 7 - i * 0.5, 5 + i * 3, OUT, 1.8);
    // jaw
    tone(c, () => { rrect(c, -8, -3 + clack, 16, 7, 3); }, P.bone, P.bone2, 3.5, -1, -2);
    for (let i = -2; i <= 2; i++) line(c, i * 3, -2 + clack, i * 3, 2 + clack, OUT, 1.5);
    // cranium
    tone(c, () => { c.beginPath(); c.arc(0, -10, 14, Math.PI * 0.85, Math.PI * 2.15); c.quadraticCurveTo(0, 2, -12, -2); c.closePath(); }, P.bone, P.bone2, 4, -3, -3);
    shine(c, -6, -18, 4, 2.4);
    line(c, 5, -23, 8, -17, OUT, 1.8); line(c, 8, -17, 6, -14, OUT, 1.8);
    hollowEye(c, -5.5, -9, 4.4, 5, P.danger, false); hollowEye(c, 5.5, -9, 4.4, 5, P.danger, false);
    glow(c, -5.5, -8, 7, P.danger, 0.3); glow(c, 5.5, -8, 7, P.danger, 0.3);
    c.beginPath(); c.moveTo(0, -4); c.lineTo(-1.6, -1); c.lineTo(1.6, -1); c.closePath(); fs(c, OUT, 0);
    c.restore();
  },
  // Skull Moth — velvet moth with skull-marked wings and a tiny bone face
  skullmoth(c, r, t, e) {
    const s = r / 16; c.save(); c.scale(s, s);
    const f = Math.sin(t * 22 + e.seed);
    for (const sd of [-1, 1]) {
      c.save(); c.scale(sd, 1); c.rotate(f * 0.35);
      tone(c, () => { c.beginPath(); c.moveTo(3, -3); c.bezierCurveTo(14, -24, 34, -20, 30, -6); c.quadraticCurveTo(26, 2, 4, 1); c.closePath(); }, P.violet, P.plum2, 3, -2, -3);
      tone(c, () => { c.beginPath(); c.moveTo(3, 2); c.bezierCurveTo(18, 4, 24, 16, 14, 18); c.quadraticCurveTo(6, 16, 3, 4); c.closePath(); }, P.lilac, P.violet, 3, -2, -2);
      // eye-spot
      circ(c, 20, -11, 5); fs(c, P.bone, 2); circ(c, 20, -11, 2.4); fs(c, OUT, 0);
      c.restore();
    }
    // fuzzy body
    tone(c, () => { ell(c, 0, 4, 6, 11); }, '#5a4470', P.plum, 3, -1, -2);
    for (let i = 0; i < 3; i++) line(c, -5, 4 + i * 4, 5, 4 + i * 4, P.plum, 1.5);
    // antennae
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 3, -10); c.quadraticCurveTo(sd * 8, -20, sd * 11, -19); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); for (let k = 0; k < 3; k++) line(c, sd * (6 + k * 2), -15 - k * 1.3, sd * (7 + k * 2), -12 - k * 1.3, OUT, 1.2); }
    // skull face
    tone(c, () => { circ(c, 0, -6, 7.5); }, P.bone, P.bone2, 3, -1.5, -2);
    hollowEye(c, -2.8, -6.5, 2.4, 2.8); hollowEye(c, 2.8, -6.5, 2.4, 2.8);
    line(c, -2, -1.2, 2, -1.2, OUT, 1.4);
    c.restore();
  },
  // Marrow Spitter — a bone barnacle whose lamprey mouth swells before it fires
  spitter(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const ch = e.charge || 0, pul = Math.sin(t * 3) * 1.2;
    // feet / roots
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.15 + i * 0.175); line(c, Math.cos(a) * 14, 10, Math.cos(a) * 26, 22, OUT, 6); line(c, Math.cos(a) * 14, 10, Math.cos(a) * 26, 22, P.bone3, 3); }
    // mound
    tone(c, () => { c.beginPath(); c.moveTo(-24, 16); c.bezierCurveTo(-28, -10, -14, -26, 0, -26 - pul); c.bezierCurveTo(14, -26, 28, -10, 24, 16); c.quadraticCurveTo(0, 22, -24, 16); c.closePath(); }, P.bone, P.bone2, 4, -4, -5);
    // knobs
    for (const [x, y, rr] of [[-16, 0, 4], [15, -4, 3.5], [-8, -18, 3], [12, 10, 3]]) { circ(c, x, y, rr); fs(c, P.bone2, 2.5); }
    shine(c, -10, -16, 5, 2.6);
    // lamprey mouth
    const mr = 9 + ch * 4;
    circ(c, 0, -2, mr + 3); fs(c, '#7d3a4a', 3);
    circ(c, 0, -2, mr); fs(c, ch > 0 ? P.crimson : P.blood, 0);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t; c.beginPath(); c.moveTo(Math.cos(a) * mr, -2 + Math.sin(a) * mr); c.lineTo(Math.cos(a + 0.18) * (mr - 4), -2 + Math.sin(a + 0.18) * (mr - 4)); c.lineTo(Math.cos(a + 0.36) * mr, -2 + Math.sin(a + 0.36) * mr); fs(c, P.bone, 0); }
    circ(c, 0, -2, mr * 0.45); fs(c, OUT, 0);
    if (ch > 0) glow(c, 0, -2, 14 + ch * 14, P.danger, 0.4 + ch * 0.4);
    // little eyes around the rim
    for (const [x, y] of [[-12, -14], [12, -14], [-17, -4]]) hollowEye(c, x, y, 2.4, 2.8, P.danger, false);
    c.restore();
  },
  // Ossuary Warden — a coffin-shield knight with a lantern-lit visor
  warden(c, r, t, e) {
    const s = r / 30; c.save(); c.scale(s, s);
    const br = Math.sin(t * 2 + e.seed) * 1.2;
    // legs
    for (const sd of [-1, 1]) { rrect(c, sd * 10 - 5, 20, 10, 12, 3); fs(c, '#3b3a48', 3.5); }
    // body armor
    tone(c, () => { c.beginPath(); c.moveTo(-20, -6); c.quadraticCurveTo(-24, 22, -14, 26); c.lineTo(14, 26); c.quadraticCurveTo(24, 22, 20, -6); c.closePath(); }, '#6b6f80', '#474a59', 4, -4, -4);
    line(c, -16, 8, 16, 8, '#474a59', 3); line(c, 0, -4, 0, 24, '#474a59', 3);
    // helm
    tone(c, () => { c.beginPath(); c.moveTo(-16, -6 + br); c.lineTo(-16, -26 + br); c.quadraticCurveTo(0, -42 + br, 16, -26 + br); c.lineTo(16, -6 + br); c.closePath(); }, '#8a8ea0', '#5a5d6e', 4, -3, -4);
    shine(c, -8, -30 + br, 4, 2.4);
    // plume
    c.beginPath(); c.moveTo(0, -36 + br); c.bezierCurveTo(6, -50, 22, -48, 26, -38 + Math.sin(t * 4) * 2); c.bezierCurveTo(16, -42, 8, -38, 4, -34 + br); c.closePath(); fs(c, P.crimson, 3);
    // visor slit with glowing eyes
    rrect(c, -12, -22 + br, 24, 7, 3); fs(c, OUT, 0);
    const lx = Math.cos(e.look || 0) * 2;
    circ(c, -5 + lx, -18.5 + br, 2.2); fs(c, P.flame2, 0); circ(c, 5 + lx, -18.5 + br, 2.2); fs(c, P.flame2, 0);
    glow(c, lx, -18.5 + br, 16, P.flame, 0.5);
    for (let i = -1; i <= 1; i++) line(c, i * 6, -12 + br, i * 6, -8 + br, OUT, 2);
    // coffin shield
    c.save(); c.translate(-20, 6);
    tone(c, () => { c.beginPath(); c.moveTo(-6, -22); c.lineTo(8, -22); c.lineTo(13, -6); c.lineTo(8, 24); c.lineTo(-6, 24); c.lineTo(-11, -6); c.closePath(); }, '#7a5236', '#553722', 4, -3, -3);
    line(c, 1, -16, 1, 18, '#553722', 2.5);
    circ(c, 1, -2, 6); fs(c, P.bone, 2.5); hollowEye(c, -1, -3, 1.6, 2, null, false); hollowEye(c, 3, -3, 1.6, 2, null, false);
    c.restore();
    c.restore();
  },
  // Drownling — a soaked ghost-child with wet hair over its face and one eye peeking
  drown(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 5 + e.seed) * 2;
    // body
    tone(c, () => { c.beginPath(); c.moveTo(-13, -8); c.quadraticCurveTo(-16, 10, -14, 18); c.lineTo(-8 + sw, 14); c.lineTo(-3 + sw, 20); c.lineTo(3 + sw, 14); c.lineTo(9 + sw, 20); c.lineTo(14, 16); c.quadraticCurveTo(16, 8, 13, -8); c.closePath(); }, '#7aa7b6', '#527f8f', 4, -3, -3);
    // face
    tone(c, () => { circ(c, 0, -10, 13); }, '#cfe6ea', '#9ec2cb', 4, -2, -3);
    hollowEye(c, -5, -9, 3.6, 4.6, P.soul, true);
    blush(c, 6, -4, 3, 1.6);
    ell(c, 2, -2, 2.4, 3); fs(c, OUT, 0);
    // wet hair
    c.fillStyle = '#163038';
    c.beginPath(); c.moveTo(-14, -12); c.bezierCurveTo(-14, -28, 14, -28, 14, -12);
    c.quadraticCurveTo(13, 6 + sw * 0.5, 10, 14); c.lineTo(7, 6); c.quadraticCurveTo(4, -6, 1, -10); c.quadraticCurveTo(-1, -14, -2, -16); c.quadraticCurveTo(-8, -16, -12, -12);
    c.quadraticCurveTo(-15, 0, -13, 8); c.closePath(); fs(c, '#163038', 3.5);
    if (!ART_FLASH) { c.strokeStyle = '#2d5866'; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(4 + i * 3, -20); c.quadraticCurveTo(8 + i * 2, -4, 7 + i * 2, 8); c.stroke(); } }
    // seaweed and drips
    c.beginPath(); c.moveTo(-10, 4); c.quadraticCurveTo(-18, 10 + sw, -12, 18); c.strokeStyle = P.moss; c.lineWidth = 3; c.stroke();
    tear(c, -11, 16 + ((t * 0.8 + e.seed) % 1) * 6, 4, '#9fd7e6');
    c.restore();
  },
  // Mother Leech — a glossy ringed slug; its whole front is a round toothed mouth with two beady eyes
  leech(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const w = Math.sin(t * 7 + e.seed), sq = 1 + w * 0.05;
    c.save(); c.scale(sq, 1 / sq);
    const body = () => { c.beginPath(); c.moveTo(-24, 2 + w * 2); c.bezierCurveTo(-24, -10, -6, -16, 8, -13); c.bezierCurveTo(20, -10, 22, 10, 10, 13); c.bezierCurveTo(-6, 16, -24, 12, -24, 2 + w * 2); c.closePath(); };
    tone(c, body, '#5e3870', '#3a2046', 3.6, -2, -3);
    // pale belly stripe
    if (!ART_FLASH) { c.save(); body(); c.clip(); ell(c, -4, 12, 22, 5); c.fillStyle = '#9c6aa8'; c.fill(); c.restore(); }
    // ring segments
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-18 + i * 7, w * (1 - i / 4), 11, -1.15, 1.15); c.strokeStyle = '#3a2046'; c.lineWidth = 2; c.stroke(); }
    // dorsal spots
    for (let i = 0; i < 3; i++) { ell(c, -16 + i * 7, -7 + w * 0.5, 2, 1.4); fs(c, P.bile, 0); }
    shine(c, -8, -10, 8, 2.2, -0.12, 0.45);
    // mouth disc
    tone(c, () => { circ(c, 15, 1, 8.5); }, '#e07a8f', '#b3546a', 3, -1, -1.5);
    circ(c, 15, 1, 4.6); fs(c, OUT, 0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.8; c.beginPath(); c.moveTo(15 + Math.cos(a - 0.2) * 4.6, 1 + Math.sin(a - 0.2) * 4.6); c.lineTo(15 + Math.cos(a) * 7.2, 1 + Math.sin(a) * 7.2); c.lineTo(15 + Math.cos(a + 0.2) * 4.6, 1 + Math.sin(a + 0.2) * 4.6); fs(c, P.bone, 0); }
    // eyes on little stalks
    for (const [x, y] of [[8, -11], [13, -12]]) { line(c, x - 1, y + 4, x, y, OUT, 2.4); circ(c, x, y, 2.8); fs(c, P.bone, 1.8); circ(c, x + 0.4, y + 0.3, 1.3); fs(c, OUT, 0); }
    c.restore();
    c.restore();
  },
  minileech(c, r, t, e) { EnemyArt.leech(c, r, t, e); },
  // Weeping Nun — habit and wimple, eyes sewn shut, bleeding tears, rosary
  nun(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 2.5 + e.seed) * 1.5;
    // habit
    tone(c, () => { raggedRobe(c, 11, 18, -8, 24, 8, t, sw); }, '#2a2233', '#17111e', 4, -3, -3);
    // scapular
    c.beginPath(); c.moveTo(-6, -4); c.lineTo(6, -4); c.lineTo(5 + sw, 20); c.lineTo(-5 + sw, 20); c.closePath(); fs(c, '#3b3047', 2.5);
    // hands in prayer
    c.beginPath(); c.moveTo(-3, 6); c.quadraticCurveTo(0, -4, 3, 6); c.quadraticCurveTo(0, 10, -3, 6); c.closePath(); fs(c, P.skin, 2.5);
    // rosary
    for (let i = 0; i < 6; i++) { circ(c, -4 + i * 1.8 + sw * 0.3, 10 + Math.sin(i / 5 * Math.PI) * 6, 1.3); fs(c, P.crimson, 0); }
    line(c, 1 + sw * 0.3, 17, 1 + sw * 0.3, 22, P.gold, 1.8); line(c, -1 + sw * 0.3, 19, 3 + sw * 0.3, 19, P.gold, 1.8);
    // veil
    tone(c, () => { c.beginPath(); c.moveTo(-15, 4); c.bezierCurveTo(-18, -30, 18, -30, 15, 4); c.quadraticCurveTo(10, -2, 0, -2); c.quadraticCurveTo(-10, -2, -15, 4); c.closePath(); }, '#2a2233', '#17111e', 4, -2, -3);
    // wimple + face
    tone(c, () => { ell(c, 0, -12, 13, 13.5); }, P.bone, P.bone2, 3.5, -2, -2);
    tone(c, () => { ell(c, 0, -11.5, 9.5, 10); }, P.skin, P.skin2, 2.5, -1, -2);
    shine(c, -4, -18, 2.6, 1.4);
    // stitched eyes
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 4.4 - 3, -13); c.quadraticCurveTo(sd * 4.4, -11, sd * 4.4 + 3, -13); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); for (let k = -1; k <= 1; k++) line(c, sd * 4.4 + k * 2, -14.6, sd * 4.4 + k * 2, -10.6, OUT, 1.2); }
    tear(c, -4.4, -11.4, 8 + Math.sin(t * 2 + e.seed) * 1.5, P.crimson); tear(c, 4.4, -11.4, 6, P.crimson);
    ell(c, 0, -5.4, 1.8, 1.4); fs(c, OUT, 0);
    blush(c, -7, -7, 2.2, 1.2); blush(c, 7, -7, 2.2, 1.2);
    c.restore();
  },
  // Bloat — a stitched balloon belly with a tiny face; swells and glows before it bursts
  bloat(c, r, t, e) {
    const s = r / 26; c.save(); c.scale(s, s);
    const fu = e.fuse > 0 ? 1 - e.fuse / 0.85 : 0, sw = 1 + Math.sin(t * (fu ? 30 : 3) + e.seed) * (0.03 + fu * 0.05) + fu * 0.12;
    c.save(); c.scale(sw, sw);
    // stubby legs
    for (const sd of [-1, 1]) { ell(c, sd * 10, 24, 6, 4); fs(c, '#6a8a3e', 3); }
    tone(c, () => { blobPath(c, 25, 40, 0.04, t * 0.8, 0.95); }, fu > 0.5 && Math.floor(t * 16) % 2 ? '#e86a7a' : '#a3b85a', '#6f8a3a', 4.5, -5, -6);
    // veins
    if (!ART_FLASH) { c.strokeStyle = '#7d3a4a'; c.lineWidth = 1.8; c.globalAlpha = 0.6; for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.quadraticCurveTo(Math.cos(a + 0.4) * 16, Math.sin(a + 0.4) * 16, Math.cos(a + 0.2) * 22, Math.sin(a + 0.2) * 22); c.stroke(); } c.globalAlpha = 1; }
    shine(c, -10, -12, 8, 4.5);
    // stitches across the belly
    c.beginPath(); c.moveTo(-14, 8); c.quadraticCurveTo(0, 16, 14, 8); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 6; i++) { const x = -12 + i * 4.8, y = 8 + Math.sin((i + 0.5) / 6 * Math.PI) * 4; line(c, x, y - 3, x + 1, y + 3, OUT, 1.6); }
    // tiny head
    tone(c, () => { circ(c, 0, -22, 8.5); }, '#c7d68a', '#93a85a', 3.5, -1.5, -2);
    hollowEye(c, -3, -23, 2.2, 2.8); hollowEye(c, 3, -23, 2.2, 2.8);
    ell(c, 0, -18.5, 1.8, 1.3 + fu * 2); fs(c, OUT, 0);
    if (fu > 0) glow(c, 0, 0, 40, P.danger, fu * 0.7);
    c.restore();
    c.restore();
  },
  // Choirling — a choir child in a ruff collar, mouth open in a hymn
  choirling(c, r, t, e) {
    const s = r / 19; c.save(); c.scale(s, s);
    const ch = e.charge || 0, bob = Math.sin(t * 4 + e.seed) * 1;
    tone(c, () => { raggedRobe(c, 8, 14, 0, 20, 6, t, 0); }, P.crimson, P.blood, 3.5, -2, -2);
    // ruff
    c.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI, rr = i % 2 ? 13 : 11; c.lineTo(Math.cos(a) * rr * 1.1, 2 + Math.sin(-a) * -rr * 0.3); } c.closePath();
    ell(c, 0, 1, 13, 4.5); fs(c, P.bone, 3);
    for (let i = -3; i <= 3; i++) line(c, i * 3.4, -2, i * 3.6, 4, P.bone2, 1.2);
    // hymn book
    rrect(c, -6, 8, 12, 7, 1.5); fs(c, '#3a2a1c', 2.5); line(c, 0, 8, 0, 15, P.gold, 1.4);
    // head
    tone(c, () => { circ(c, 0, -9 + bob, 11); }, P.ghost, P.ghost2, 3.5, -2, -3);
    shine(c, -5, -15 + bob, 3, 1.8);
    hollowEye(c, -4, -10 + bob, 3, 3.8); hollowEye(c, 4, -10 + bob, 3, 3.8);
    ell(c, 0, -2.6 + bob, 2.6 + ch * 1.4, 3 + ch * 2.4); fs(c, OUT, 0);
    blush(c, -7, -5 + bob, 2.4, 1.4); blush(c, 7, -5 + bob, 2.4, 1.4);
    // floating note
    c.save(); c.translate(10 + Math.sin(t * 2) * 2, -22 - ((t * 0.6 + e.seed) % 1) * 6);
    if (ch > 0) glow(c, 0, 0, 12, P.rose, 0.6);
    ell(c, 0, 0, 3, 2.3, -0.4); fs(c, ch > 0 ? P.rose : P.bone, 1.6); line(c, 2.6, -0.5, 2.6, -9, OUT, 1.6);
    c.restore();
    c.restore();
  },
  // Stitched Doll — yarn pigtails, one button eye, a patched pinafore
  doll(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const ch = e.charge || 0, sw = Math.sin(t * 6) * 1.5;
    for (const sd of [-1, 1]) { line(c, sd * 5, 10, sd * 6, 19, OUT, 5); line(c, sd * 5, 10, sd * 6, 19, P.bone, 2.5); ell(c, sd * 6, 20, 3.4, 2); fs(c, OUT, 0); }
    tone(c, () => { raggedRobe(c, 7, 12, -2, 14, 5, t, sw); }, '#7a3a5a', '#552540', 3.5, -2, -2);
    rrect(c, -4, 2, 6, 5, 1); fs(c, '#c9a36a', 1.6); line(c, -3, 4.5, 1, 4.5, OUT, 1);
    // arms
    for (const sd of [-1, 1]) { line(c, sd * 7, 0, sd * 13, 7 + sw * sd, OUT, 5); line(c, sd * 7, 0, sd * 13, 7 + sw * sd, P.bone, 2.5); }
    // pigtails
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 10, -16); c.quadraticCurveTo(sd * 20, -12 + sw, sd * 17, -2); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#3a1a26'; c.lineWidth = 3; c.stroke(); circ(c, sd * 11, -16, 2.4); fs(c, P.crimson, 1.6); }
    // head
    tone(c, () => { circ(c, 0, -10, 11); }, P.bone, P.bone2, 3.5, -2, -3);
    c.beginPath(); c.arc(0, -10, 11, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(5, -15); c.lineTo(0, -12); c.lineTo(-5, -15); c.closePath(); fs(c, '#3a1a26', 3);
    // button eye + X eye
    circ(c, -4.4, -9, 3.4); fs(c, ch > 0 ? P.danger : '#2b2b45', 2); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { circ(c, -4.4 + dx, -9 + dy, 0.6); fs(c, P.bone, 0); }
    line(c, 2.6, -11, 6.4, -7, OUT, 2); line(c, 6.4, -11, 2.6, -7, OUT, 2);
    if (ch > 0) glow(c, -4.4, -9, 10, P.danger, 0.6);
    stitchMouth(c, 0, -3.6, 4.6, 4, 1.4);
    blush(c, 7, -5, 2.4, 1.4);
    c.restore();
  },
  // Crawler — a pale spider-thing wearing a human face; it scuttles, then lunges
  crawler(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const g = t * (e.lunging ? 26 : 10) + e.seed;
    // legs fan out to both sides: far side first (darker), near side last
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const ph = Math.sin(g + k * 2.1 + (sd > 0 ? 1 : 0)) * 5, ax = -10 + k * 7, ay = -2;
      const kx = ax + sd * (14 + k * 3) + (k - 1) * 6, ky = -24 + Math.abs(ph) * 0.6, fx = ax + sd * (26 + k * 4) + (k - 1) * 10 + ph, fy = 16;
      const col = (k + (sd > 0 ? 1 : 0)) % 2 ? '#b8adc8' : '#9a8fae';
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(kx, ky); c.lineTo(fx, fy);
      c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.4; c.stroke();
      circ(c, kx, ky, 3); fs(c, col, 2.2);
    }
    // abdomen
    tone(c, () => { ell(c, -10, 0, 16, 12); }, '#c8bed6', '#9286a6', 4, -3, -3);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-10, 0, 6 + i * 4, -0.9, 0.9); c.strokeStyle = '#9286a6'; c.lineWidth = 1.6; c.stroke(); }
    for (let i = 0; i < 3; i++) { circ(c, -18 + i * 6, -10 + Math.abs(i - 1) * 1.5, 2.6); fs(c, P.crimson, 1.8); }
    shine(c, -15, -7, 5, 2.4);
    // face
    tone(c, () => { ell(c, 10, -2, 13, 14); }, P.skin, P.skin2, 4, -2, -3);
    // stringy hair
    c.beginPath(); c.moveTo(-1, -8); c.bezierCurveTo(0, -20, 20, -20, 22, -8); c.quadraticCurveTo(18, -12, 14, -10); c.quadraticCurveTo(8, -14, 4, -10); c.quadraticCurveTo(2, -4, -1, -8); c.closePath(); fs(c, '#1e1626', 2);
    hollowEye(c, 6, -3, 3.4, 4.6); hollowEye(c, 15, -3, 3.4, 4.6);
    if (e.lunging) { ell(c, 10.5, 7, 6, 5); fs(c, P.blood, 2); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(10.5 + i * 3 - 1.2, 2.6); c.lineTo(10.5 + i * 3, 5.6); c.lineTo(10.5 + i * 3 + 1.2, 2.6); fs(c, P.bone, 0); } }
    else { c.beginPath(); c.moveTo(6, 6); c.quadraticCurveTo(10.5, 9.5, 15, 6); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); }
    blush(c, 2.5, 3, 2.4, 1.4); blush(c, 18.5, 3, 2.4, 1.4);
    c.restore();
  },
  // Pincushion — a sad velvet tomato, tufted with buttons and bristling with pins
  pincush(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sp = t * 0.6, cols = [P.gold, P.soul, P.bone, P.bile, P.lilac];
    for (let i = 0; i < 9; i++) { const a = sp + i / 9 * TAU, x1 = Math.cos(a) * 16, y1 = Math.sin(a) * 14, x2 = Math.cos(a) * 30, y2 = Math.sin(a) * 28; line(c, x1, y1, x2, y2, OUT, 3.2); line(c, x1, y1, x2, y2, '#d8d8e0', 1.4); circ(c, x2, y2, 3.2); fs(c, cols[i % 5], 2); }
    tone(c, () => { blobPath(c, 20, 32, 0.03, t, 0.92); }, P.crimson, P.blood, 4, -4, -4);
    // tufting dimples
    for (const [x, y] of [[-12, -8], [12, -8], [-13, 9], [13, 9]]) { circ(c, x, y, 2); fs(c, P.blood, 0); circ(c, x - 0.5, y - 0.5, 1); fs(c, '#e04a5e', 0); }
    // leafy cap
    c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; c.lineTo(Math.cos(a) * 10, -16 + Math.sin(a) * 7); c.lineTo(Math.cos(a + 0.25) * 4, -16); } c.closePath(); fs(c, P.moss, 2.5);
    line(c, 0, -18, 1, -24, OUT, 2.4);
    shine(c, -9, -9, 5, 3);
    hollowEye(c, -6, 0, 3.8, 4.6); hollowEye(c, 6, 0, 3.8, 4.6);
    c.beginPath(); c.moveTo(-4, 10); c.quadraticCurveTo(0, 7, 4, 10); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    tear(c, -7, 4.5, 6, '#9fd7e6');
    blush(c, -11, 6, 2.6, 1.4); blush(c, 11, 6, 2.6, 1.4);
    c.restore();
  },
  // Wraithling — a tattered wraith with a long porcelain mask and a thorn crown
  wraithling(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 4) * 3;
    // tail wisps
    tone(c, () => { c.beginPath(); c.moveTo(-14, -6); c.bezierCurveTo(-20, 10, -12, 18, -6 + sw, 28); c.lineTo(-2 + sw, 18); c.lineTo(4 + sw, 30); c.lineTo(6 + sw, 18); c.lineTo(12 + sw, 24); c.bezierCurveTo(14, 12, 20, 6, 14, -6); c.closePath(); }, '#2a1f38', '#170f22', 4, -2, -3);
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 12, -2); c.quadraticCurveTo(sd * 24, 4 + sw * sd, sd * 22, 14); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#2a1f38'; c.lineWidth = 2.5; c.stroke(); for (let k = 0; k < 3; k++) line(c, sd * 22, 14, sd * (20 + k * 3), 19, OUT, 1.6); }
    // hood
    tone(c, () => { c.beginPath(); c.moveTo(-15, 2); c.bezierCurveTo(-17, -28, 17, -28, 15, 2); c.closePath(); }, '#2a1f38', '#170f22', 4, -2, -3);
    // mask
    tone(c, () => { c.beginPath(); c.moveTo(-8, -18); c.quadraticCurveTo(0, -24, 8, -18); c.quadraticCurveTo(9, -4, 0, 4); c.quadraticCurveTo(-9, -4, -8, -18); c.closePath(); }, P.bone, P.bone2, 3, -1.5, -2);
    litEye(c, -3.4, -12, 2.6, 3.6, '#c68bff', e.phase !== 'out'); litEye(c, 3.4, -12, 2.6, 3.6, '#c68bff', e.phase !== 'out');
    line(c, -2, -3, 2, -3, OUT, 1.4);
    // thorn crown
    c.strokeStyle = P.crimson; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, -21, 11, 3, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 0.5; const x = Math.cos(a) * 11, y = -21 + Math.sin(a) * 3; line(c, x, y, x * 1.2, y - 5, P.crimson, 1.8); }
    c.restore();
  },
  // Thornhound — a starved bramble dog with a bone snout
  hound(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const run = Math.sin(t * 18 + e.seed);
    // legs
    for (const [x, ph] of [[-12, 0], [-6, Math.PI], [8, 0.6], [13, Math.PI + 0.6]]) { const a = Math.sin(t * 18 + e.seed + ph) * 0.6; line(c, x, 4, x + Math.sin(a) * 8, 16, OUT, 5.5); line(c, x, 4, x + Math.sin(a) * 8, 16, '#4a3434', 2.6); }
    // tail
    c.beginPath(); c.moveTo(-16, -2); c.quadraticCurveTo(-26, -10 - run * 3, -28, -2); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#3b2c2c'; c.lineWidth = 2.4; c.stroke();
    // body
    tone(c, () => { c.beginPath(); c.moveTo(-18, 0); c.bezierCurveTo(-18, -10, 10, -12, 14, -4); c.quadraticCurveTo(14, 6, 4, 6); c.lineTo(-14, 6); c.quadraticCurveTo(-19, 4, -18, 0); c.closePath(); }, '#4a3434', '#2c1e1e', 3.5, -2, -2);
    // ribs
    for (let i = 0; i < 3; i++) line(c, -6 + i * 4, -6, -7 + i * 4, 3, '#2c1e1e', 1.6);
    // thorns along the back
    for (let i = 0; i < 6; i++) { const x = -16 + i * 5, y = -8 + Math.abs(i - 2.5) * 0.8; c.beginPath(); c.moveTo(x - 2, y + 1); c.lineTo(x + 1, y - 7); c.lineTo(x + 2.6, y + 1); fs(c, P.crimson, 1.6); }
    // skull head
    c.save(); c.translate(16, -6 + run * 0.6);
    tone(c, () => { c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(2, -10, 8, -4); c.lineTo(14, 0); c.quadraticCurveTo(14, 4, 8, 5); c.lineTo(-4, 6); c.quadraticCurveTo(-8, 2, -6, -6); c.closePath(); }, P.bone, P.bone2, 3, -1, -2);
    c.beginPath(); c.moveTo(-4, -6); c.lineTo(-6, -12); c.lineTo(0, -7); fs(c, P.bone2, 2);
    litEye(c, 2, -2, 2.6, 2.6, P.danger);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(5 + i * 3, 3); c.lineTo(6 + i * 3, 6); c.lineTo(7 + i * 3, 3); fs(c, P.bone, 0); }
    c.beginPath(); c.moveTo(8, 5); c.quadraticCurveTo(10, 10 + run, 6, 12); c.strokeStyle = P.crimson; c.lineWidth = 2; c.stroke();
    c.restore();
    c.restore();
  },
  // Hollow Herald — a faceless hooded summoner holding a soul lantern
  herald(c, r, t, e) {
    const s = r / 26; c.save(); c.scale(s, s);
    const ch = e.charge || 0, sw = Math.sin(t * 2 + e.seed) * 2;
    tone(c, () => { raggedRobe(c, 12, 20, -10, 28, 8, t, sw); }, '#33284a', '#1d1630', 4, -3, -3);
    tone(c, () => { c.beginPath(); c.moveTo(-15, 0); c.bezierCurveTo(-18, -38, 18, -38, 15, 0); c.quadraticCurveTo(0, 6, -15, 0); c.closePath(); }, '#3d3058', '#231a38', 4, -2, -3);
    ell(c, 0, -14, 9.5, 12); fs(c, OUT, 0);
    litEye(c, -3.4, -15, 2.4, 3, P.soul); litEye(c, 3.4, -15, 2.4, 3, P.soul);
    // gold trim
    c.beginPath(); c.moveTo(-14, -2); c.quadraticCurveTo(0, 4, 14, -2); c.strokeStyle = P.gold2; c.lineWidth = 2.5; c.stroke();
    // staff + lantern
    line(c, 18, -30, 18, 30, OUT, 6); line(c, 18, -30, 18, 30, P.rust, 3);
    c.save(); c.translate(18, -30 + Math.sin(t * 3) * 1.5);
    line(c, 0, 0, 0, 4, OUT, 2);
    rrect(c, -6, 4, 12, 14, 3); fs(c, '#2b2b3a', 3);
    rrect(c, -4, 6.5, 8, 9, 2); fs(c, ch > 0 ? '#ffffff' : P.soul, 0);
    glow(c, 0, 11, 22 + ch * 20, P.soul, 0.55 + ch * 0.4);
    c.restore();
    // hand
    circ(c, 16, 2, 3.4); fs(c, P.skin2, 2.4);
    c.restore();
  },
  // Gutter Gargoyle — mossy stone imp with bat wings and a toothy grin
  gargoyle(c, r, t, e) {
    const s = r / 20; c.save(); c.scale(s, s);
    const f = Math.sin(t * 10 + e.seed) * (e.state === 'hop' ? 0.6 : 0.15);
    for (const sd of [-1, 1]) { c.save(); c.scale(sd, 1); c.rotate(-f); tone(c, () => { c.beginPath(); c.moveTo(8, -6); c.quadraticCurveTo(22, -30, 34, -22); c.lineTo(28, -14); c.lineTo(34, -8); c.lineTo(26, -4); c.lineTo(28, 4); c.quadraticCurveTo(16, 0, 10, 4); c.closePath(); }, '#5a5668', '#3c3948', 3, -2, -2); line(c, 12, -2, 30, -20, '#3c3948', 1.6); c.restore(); }
    for (const sd of [-1, 1]) { ell(c, sd * 8, 17, 6, 4); fs(c, '#6a6676', 3); for (let k = -1; k <= 1; k++) line(c, sd * 8 + k * 3, 19, sd * 8 + k * 3.4, 22, OUT, 1.6); }
    tone(c, () => { ell(c, 0, 6, 15, 13); }, '#7a7686', '#545060', 3.5, -3, -3);
    // horns
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 7, -14); c.quadraticCurveTo(sd * 18, -22, sd * 14, -31); c.quadraticCurveTo(sd * 10, -22, sd * 2, -16); c.closePath(); fs(c, P.bone2, 2.5); }
    tone(c, () => { ell(c, 0, -7, 14, 12); }, '#8c889a', '#625e70', 3.5, -2, -3);
    shine(c, -6, -14, 4, 2.2);
    litEye(c, -5, -8, 3.4, 3.6, P.danger); litEye(c, 5, -8, 3.4, 3.6, P.danger);
    // grin
    c.beginPath(); c.moveTo(-8, -1); c.quadraticCurveTo(0, 6, 8, -1); c.closePath(); fs(c, OUT, 0);
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3 - 1.2, -0.6); c.lineTo(i * 3, 2.2); c.lineTo(i * 3 + 1.2, -0.6); fs(c, P.bone, 0); }
    // moss + cracks
    if (!ART_FLASH) { c.globalAlpha = 0.8; ell(c, 8, 12, 5, 2.6); c.fillStyle = P.moss; c.fill(); ell(c, -10, -15, 4, 2); c.fill(); c.globalAlpha = 1; }
    line(c, -12, 6, -7, 11, '#4e4a58', 1.6); line(c, -7, 11, -8, 15, '#4e4a58', 1.6);
    c.restore();
  },
  // Lantern Angler — a drowned fish with a glowing lure and needle teeth
  angler(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 4 + e.seed) * 4, ch = e.charge || 0;
    tone(c, () => { c.beginPath(); c.moveTo(-16, 0); c.lineTo(-32, -12 + sw); c.quadraticCurveTo(-27, 0, -32, 12 + sw); c.closePath(); }, '#2e4a55', '#1c323b', 3, -1, -2);
    for (const y of [-12, 12]) { c.beginPath(); c.moveTo(-4, y * 0.8); c.lineTo(-10, y * 1.5); c.lineTo(2, y * 1.05); fs(c, '#2e4a55', 2.5); }
    tone(c, () => { c.beginPath(); c.moveTo(-18, 0); c.bezierCurveTo(-18, -18, 14, -20, 22, -6); c.lineTo(24, 4); c.bezierCurveTo(14, 18, -18, 16, -18, 0); c.closePath(); }, '#3e6470', '#294852', 4, -3, -4);
    if (!ART_FLASH) { c.globalAlpha = 0.5; ell(c, -2, 8, 13, 5); c.fillStyle = '#a9d3dc'; c.fill(); c.globalAlpha = 1; }
    for (let i = 0; i < 3; i++) { circ(c, -10 + i * 6, -6 + (i % 2) * 3, 1.4); fs(c, '#a9d3dc', 0); }
    // jaw
    c.beginPath(); c.moveTo(8, 2); c.lineTo(26, -2); c.lineTo(26, 10); c.quadraticCurveTo(16, 14, 8, 2); c.closePath(); fs(c, OUT, 0);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(12 + i * 4, 2.4 - i * 0.9); c.lineTo(13.5 + i * 4, 8); c.lineTo(15 + i * 4, 2 - i * 0.9); fs(c, P.bone, 0); }
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(13 + i * 4.4, 11); c.lineTo(14.5 + i * 4.4, 6); c.lineTo(16 + i * 4.4, 11); fs(c, P.bone, 0); }
    hollowEye(c, 8, -6, 4, 4.4, P.soul2);
    // lure
    c.beginPath(); c.moveTo(6, -14); c.quadraticCurveTo(12, -36, 26 + sw * 0.5, -26); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    glow(c, 26 + sw * 0.5, -23, 16 + ch * 14, ch > 0 ? P.rose : P.flame, 0.6 + ch * 0.3);
    circ(c, 26 + sw * 0.5, -23, 4.6 + ch * 2); fs(c, ch > 0 ? P.rose : P.flame2, 2.5);
    c.restore();
  },
  // Waxling — a little melted candle that waddles with its wick burning
  waxling(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const wob = Math.sin(t * 8 + e.seed) * 1.5;
    tone(c, () => {
      c.beginPath(); c.moveTo(-12, -8); c.quadraticCurveTo(-13, -16, 0, -17); c.quadraticCurveTo(13, -16, 12, -8);
      c.lineTo(13, 10); c.quadraticCurveTo(15, 16, 10, 16); c.lineTo(8, 12); c.quadraticCurveTo(6, 18, 2, 16); c.lineTo(-2, 12); c.quadraticCurveTo(-6, 18, -9, 15); c.quadraticCurveTo(-14, 14, -12, 8); c.closePath();
    }, P.wax, P.wax2, 3.5, -2.5, -3);
    // drips
    for (const [x, l] of [[-8, 8], [5, 11]]) { rrect(c, x, -10, 3.4, l + wob, 1.7); fs(c, P.wax2, 0); }
    ell(c, 0, -15, 9, 3); fs(c, P.wax2, 0);
    shine(c, -6, -10, 2.6, 4, 0);
    line(c, 0, -16, 0.6, -21, OUT, 2.4);
    candleFlame(c, 0.6, -23, 7, t, e.seed || 0);
    glow(c, 0.6, -25, 14, P.flame, 0.5);
    hollowEye(c, -4.4, -4, 2.8, 3.8 + Math.sin(t * 2 + e.seed) * 0.4); hollowEye(c, 4.4, -3, 2.8, 3.4);
    tear(c, -4.4, -0.6, 4, P.wax2);
    c.beginPath(); c.moveTo(-2.4, 3.6); c.quadraticCurveTo(0, 2, 2.4, 3.6); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    c.restore();
  },
  // Wick-Wife — a tall veiled candle-bride with a crown of flames
  wickwife(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const ch = e.charge || 0, sw = Math.sin(t * 2 + e.seed) * 2;
    tone(c, () => { raggedRobe(c, 9, 18, -4, 28, 9, t, sw); }, P.wax, P.wax2, 4, -3, -3);
    for (const x of [-12, -2, 9]) { rrect(c, x, 10, 3.2, 10 + Math.sin(t + x) * 2, 1.6); fs(c, P.wax2, 0); }
    // veil
    if (!ART_FLASH) { c.globalAlpha = 0.55; c.beginPath(); c.moveTo(-12, -20); c.quadraticCurveTo(-22, 0, -16 + sw, 22); c.lineTo(16 + sw, 22); c.quadraticCurveTo(22, 0, 12, -20); c.closePath(); c.fillStyle = '#e8e0f0'; c.fill(); c.globalAlpha = 1; }
    tone(c, () => { ell(c, 0, -14, 10, 12); }, P.skin, P.skin2, 3.5, -2, -3);
    litEye(c, -4, -14, 2.8, 3.8, ch > 0 ? P.danger : P.flame); litEye(c, 4, -14, 2.8, 3.8, ch > 0 ? P.danger : P.flame);
    c.beginPath(); c.moveTo(-3, -6); c.quadraticCurveTo(0, -4, 3, -6); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    // candle crown
    for (let i = 0; i < 5; i++) {
      const x = -10 + i * 5, h = 6 + (i % 2) * 3;
      rrect(c, x - 1.8, -26 - h, 3.6, h + 2, 1.2); fs(c, P.wax, 1.8);
      candleFlame(c, x, -29 - h, 4.5, t, i + (e.seed || 0));
    }
    glow(c, 0, -34, 24, P.flame, 0.45);
    // hands holding a bouquet of wicks
    circ(c, 0, 8, 4); fs(c, P.skin, 2.2); for (let k = -1; k <= 1; k++) line(c, k * 2, 6, k * 3.4, 0, OUT, 1.6);
    c.restore();
  },
  // Mold Golem — an iron candle-mould stomping on stubby legs; a wax face is pressed into its chest
  moldman(c, r, t, e) {
    const s = r / 34; c.save(); c.scale(s, s);
    const br = Math.sin(t * 1.6 + e.seed) * 1.5, step = Math.sin(t * 3 + e.seed);
    for (const sd of [-1, 1]) { rrect(c, sd * 13 - 8, 24 + (sd > 0 ? step : -step) * 1.5, 16, 14, 4); fs(c, '#3e3a46', 4); }
    // arms: iron ladles for hands
    for (const sd of [-1, 1]) {
      c.save(); c.translate(sd * 30, -10 + br); c.rotate(sd * (0.12 + step * 0.05));
      tone(c, () => { rrect(c, -8, -4, 16, 30, 7); }, '#5a5562', '#3c3844', 4, -2, -3);
      for (const y of [6, 16]) line(c, -6, y, 6, y, '#3c3844', 2);
      tone(c, () => { c.beginPath(); c.arc(0, 32, 10, 0, Math.PI); c.lineTo(-10, 28); c.lineTo(10, 28); c.closePath(); }, '#6a6574', '#46424f', 4, -1, -2);
      ell(c, 0, 30, 8, 3); fs(c, P.flame, 0); glow(c, 0, 30, 14, P.flame, 0.4);
      c.restore();
    }
    // mould body
    const body = () => { c.beginPath(); c.moveTo(-24, -24 + br); c.quadraticCurveTo(0, -32 + br, 24, -24 + br); c.lineTo(26, 22 + br); c.quadraticCurveTo(0, 30 + br, -26, 22 + br); c.closePath(); };
    tone(c, body, '#6a6574', '#46424f', 5, -4, -5);
    // iron bands + rivets
    for (const y of [-14, 14]) { line(c, -25, y + br, 25, y + br, '#46424f', 3.4); for (let i = -2; i <= 2; i++) { circ(c, i * 10, y + br, 1.8); fs(c, '#8a8598', 1.2); } }
    // wax face pressed into the chest
    tone(c, () => { ell(c, 0, 0 + br, 15, 17); }, P.wax, P.wax2, 4, -2, -3);
    litEye(c, -6, -2 + br, 3.6, 4.6, P.flame); litEye(c, 6, -2 + br, 3.6, 4.6, P.flame);
    c.beginPath(); c.moveTo(-6, 8 + br); c.quadraticCurveTo(0, 5 + br, 6, 8 + br); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    // wax oozing out of the face's edge
    for (const [x, l] of [[-12, 10], [9, 14], [2, 8]]) { rrect(c, x, 10 + br, 4, l + Math.sin(t * 2 + x) * 2, 2); fs(c, P.wax, 1.6); }
    // pouring funnel with a lit wick
    tone(c, () => { c.beginPath(); c.moveTo(-12, -27 + br); c.lineTo(-8, -40 + br); c.lineTo(8, -40 + br); c.lineTo(12, -27 + br); c.closePath(); }, '#7a7584', '#55505f', 4, -2, -2);
    ell(c, 0, -40 + br, 9, 3.6); fs(c, P.wax2, 3);
    line(c, 0, -41 + br, 0.6, -46 + br, OUT, 2.4);
    candleFlame(c, 0.6, -50 + br, 7, t, e.seed || 0); glow(c, 0.6, -52 + br, 16, P.flame, 0.5);
    c.restore();
  },
  // Porcelain Babe — a cracked doll baby in a lace bonnet, one eye missing
  babe(c, r, t, e) {
    const s = r / 18; c.save(); c.scale(s, s);
    const cr = Math.sin(t * 8 + e.seed);
    for (const sd of [-1, 1]) { ell(c, sd * 10, 12 + (sd > 0 ? cr : -cr) * 1.5, 5, 4); fs(c, P.bone, 3); }
    tone(c, () => { ell(c, 0, 8, 12, 9); }, '#e8d8e8', '#c4afc4', 3.5, -2, -2);
    for (let i = -2; i <= 2; i++) circ(c, i * 4, 14, 1.6), fs(c, '#c4afc4', 0);
    // bonnet
    tone(c, () => { c.beginPath(); c.arc(0, -6, 16, Math.PI * 0.9, Math.PI * 2.1); c.closePath(); }, '#f3c8d8', '#d39ab0', 3.5, -2, -2);
    for (let i = 0; i < 9; i++) { const a = Math.PI * 0.9 + i / 8 * Math.PI * 1.2; circ(c, Math.cos(a) * 16, -6 + Math.sin(a) * 16, 2.2); fs(c, P.white, 1.4); }
    // face
    tone(c, () => { circ(c, 0, -4, 11.5); }, P.bone, P.bone2, 3.5, -2, -3);
    shine(c, -5, -10, 3, 1.8);
    hollowEye(c, -4.4, -5, 3.4, 4.2);
    circ(c, 4.4, -5, 3.6); fs(c, OUT, 0); glow(c, 4.4, -5, 8, P.rose, 0.35);
    // crack from the empty eye
    c.beginPath(); c.moveTo(6.6, -8); c.lineTo(9, -12); c.lineTo(8, -14); c.moveTo(7, -2); c.lineTo(9, 1); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
    blush(c, -7, 0, 2.4, 1.4);
    // pacifier
    circ(c, 0, 3, 3); fs(c, P.rose, 2); ell(c, 0, 3, 5, 1.6); fs(c, '#f3c8d8', 1.6);
    c.restore();
  },
  // Rocking Nightmare — a skull-headed rocking horse with a rag mane
  rocker(c, r, t, e) {
    const s = r / 26; c.save(); c.scale(s, s);
    const rk = Math.sin(t * (e.state === 'charge' || e.charge ? 12 : 4) + e.seed) * 0.22;
    c.rotate(rk);
    // rocker
    c.beginPath(); c.moveTo(-30, 12); c.quadraticCurveTo(0, 30, 30, 12); c.strokeStyle = OUT; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#7a4a2a'; c.lineWidth = 5; c.stroke();
    for (const x of [-16, 14]) { line(c, x, 2, x - 2, 18, OUT, 6); line(c, x, 2, x - 2, 18, '#a87a50', 3); }
    // body
    tone(c, () => { ell(c, 0, 0, 22, 10); }, P.bone, P.bone2, 4, -3, -3);
    for (const [x, y] of [[-12, -2], [-2, 3], [8, -3]]) { circ(c, x, y, 2.6); fs(c, P.crimson, 0); }
    // saddle
    c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(0, -14, 6, -8); c.closePath(); fs(c, P.crimson, 2.5);
    // tail
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-20, -4); c.quadraticCurveTo(-30, -6 + k * 4, -32, 4 + k * 3); c.strokeStyle = k % 2 ? '#3a1a26' : '#5a2a3e'; c.lineWidth = 3; c.stroke(); }
    // neck + skull head
    tone(c, () => { c.beginPath(); c.moveTo(12, -6); c.lineTo(18, -24); c.lineTo(26, -22); c.lineTo(22, -4); c.closePath(); }, P.bone, P.bone2, 3.5, -1, -2);
    tone(c, () => { c.beginPath(); c.moveTo(14, -28); c.quadraticCurveTo(22, -38, 32, -30); c.lineTo(38, -22); c.quadraticCurveTo(36, -16, 30, -18); c.lineTo(18, -18); c.closePath(); }, P.bone, P.bone2, 3.5, -1, -2);
    litEye(c, 24, -27, 3, 3.4, P.danger);
    circ(c, 35, -21, 1.2); fs(c, OUT, 0);
    for (let i = 0; i < 3; i++) line(c, 28 + i * 3, -19, 28 + i * 3, -16, OUT, 1.4);
    // rag mane
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(16 + k * 2, -30 + k * 3); c.quadraticCurveTo(8 + k, -26 + k * 4, 10 + k * 2 + Math.sin(t * 6 + k) * 2, -18 + k * 3); c.strokeStyle = k % 2 ? '#3a1a26' : '#5a2a3e'; c.lineWidth = 3.4; c.stroke(); }
    c.restore();
  },
  // Jack-in-the-Grave — a grinning jester on a spring from a little coffin box
  jack(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const ch = e.charge || 0, up = 4 + ch * 10 + Math.sin(t * 6 + e.seed) * 2;
    // box
    tone(c, () => { rrect(c, -15, 4, 30, 20, 3); }, '#5a3a2c', '#3a2418', 4, -3, -3);
    line(c, -15, 12, 15, 12, '#3a2418', 2);
    c.beginPath(); c.moveTo(-15, 4); c.lineTo(-20, -6); c.lineTo(-4, -4); c.closePath(); fs(c, '#6a4a3a', 3);
    circ(c, 0, 16, 3); fs(c, P.gold, 2);
    // crank
    line(c, 15, 14, 21, 14, OUT, 3); line(c, 21, 14, 21 + Math.cos(t * 6) * 4, 14 + Math.sin(t * 6) * 4, OUT, 3);
    // spring
    c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo((i % 2 ? -4 : 4), 4 - i / 10 * up); c.strokeStyle = OUT; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#b8b8c8'; c.lineWidth = 1.6; c.stroke();
    // head
    c.save(); c.translate(0, -8 - up);
    for (const [sd, col] of [[-1, P.crimson], [1, '#2b2b45']]) { c.beginPath(); c.moveTo(sd * 4, -8); c.quadraticCurveTo(sd * 18, -18, sd * 16, -4); c.lineTo(sd * 8, -6); c.closePath(); fs(c, col, 2.5); circ(c, sd * 16, -3, 2.6); fs(c, P.gold, 1.6); }
    tone(c, () => { circ(c, 0, 0, 10); }, P.bone, P.bone2, 3.5, -2, -2);
    hollowEye(c, -3.6, -1.6, 2.6, 3.4, ch > 0 ? P.danger : null); hollowEye(c, 3.6, -1.6, 2.6, 3.4, ch > 0 ? P.danger : null);
    c.beginPath(); c.moveTo(-6, 3); c.quadraticCurveTo(0, 10, 6, 3); c.closePath(); fs(c, P.crimson, 2);
    circ(c, 0, 1.4, 1.8); fs(c, P.danger, 1.2);
    blush(c, -6.4, 3.4, 2, 1.2); blush(c, 6.4, 3.4, 2, 1.2);
    c.restore();
    c.restore();
  },
  // Cogbeetle — a brass-gear beetle on clock-hand legs
  cog(c, r, t, e) {
    const s = r / 16; c.save(); c.scale(s, s);
    const run = t * 20 + e.seed;
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const a = Math.sin(run + i * 2) * 0.5; line(c, -6 + i * 6, 0, -8 + i * 6 + Math.sin(a) * 6, sd * 14, OUT, 3.4); line(c, -6 + i * 6, 0, -8 + i * 6 + Math.sin(a) * 6, sd * 14, P.gold2, 1.6); }
    // gear shell
    c.save(); c.rotate(t * 2);
    c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, rr = i % 2 ? 13 : 10.5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); fs(c, P.gold2, 3);
    c.restore();
    tone(c, () => { circ(c, 0, 0, 9.5); }, '#d9a23e', P.gold2, 2.5, -1.5, -2);
    circ(c, 0, 0, 3); fs(c, '#5a3a1c', 1.6);
    line(c, 0, 0, Math.cos(t * 3) * 7, Math.sin(t * 3) * 7, OUT, 1.6);
    shine(c, -4, -5, 3, 1.6);
    // head
    tone(c, () => { ell(c, 13, 0, 5.5, 5); }, '#3a3446', '#24202c', 2.5, -1, -1);
    litEye(c, 15, -1.5, 2, 2, P.teal);
    line(c, 17, -3, 22, -7, OUT, 1.4); line(c, 17, 3, 22, 7, OUT, 1.4);
    c.restore();
  },
  // Pendulum Shade — a clock-faced ghost with a swinging blade hanging from its hem
  pendulum(c, r, t, e) {
    const s = r / 22; c.save(); c.scale(s, s);
    const sw = Math.sin(t * 3 + e.seed) * 0.55, bob = Math.sin(t * 2 + e.seed) * 1.5;
    // blade
    c.save(); c.translate(0, 8); c.rotate(sw);
    line(c, 0, 0, 0, 22, OUT, 4); line(c, 0, 0, 0, 22, P.gold2, 2);
    tone(c, () => { c.beginPath(); c.moveTo(-13, 20); c.quadraticCurveTo(0, 36, 13, 20); c.quadraticCurveTo(0, 27, -13, 20); c.closePath(); }, '#d6dae6', '#9aa0b4', 3, 0, -2);
    c.restore();
    c.save(); c.translate(0, bob);
    // ghost body
    tone(c, () => { c.beginPath(); c.moveTo(-19, 2); c.bezierCurveTo(-21, -34, 21, -34, 19, 2); c.lineTo(15, 13); c.lineTo(9, 7); c.lineTo(3, 15); c.lineTo(-3, 7); c.lineTo(-9, 14); c.lineTo(-15, 8); c.closePath(); }, '#2f5a55', '#1c3c38', 4, -2, -3);
    // little arms
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 17, -4); c.quadraticCurveTo(sd * 25, 0, sd * 23, 6 + Math.sin(t * 3 + sd) * 2); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#2f5a55'; c.lineWidth = 2.4; c.stroke(); }
    // clock face
    tone(c, () => { circ(c, 0, -11, 12); }, P.bone, P.bone2, 3, -1, -2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, Math.cos(a) * 9.4, -11 + Math.sin(a) * 9.4, Math.cos(a) * 11, -11 + Math.sin(a) * 11, OUT, i % 3 ? 1 : 1.8); }
    litEye(c, -4, -12.5, 2.8, 3.4, P.teal); litEye(c, 4, -12.5, 2.8, 3.4, P.teal);
    line(c, 0, -11, Math.cos(t) * 5, -11 + Math.sin(t) * 5, OUT, 1.4);
    c.beginPath(); c.moveTo(-3, -5); c.quadraticCurveTo(0, -3.4, 3, -5); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
    c.restore();
    c.restore();
  },
  // Toll-Taker — a hooded ferryman with coin eyes, a lantern and a toll bell
  tolltaker(c, r, t, e) {
    const s = r / 24; c.save(); c.scale(s, s);
    const ch = e.charge || 0, sw = Math.sin(t * 2 + e.seed) * 2;
    tone(c, () => { raggedRobe(c, 11, 18, -6, 26, 8, t, sw); }, '#22303a', '#121c24', 4, -3, -3);
    tone(c, () => { c.beginPath(); c.moveTo(-14, -2); c.bezierCurveTo(-17, -36, 17, -36, 14, -2); c.quadraticCurveTo(0, 4, -14, -2); c.closePath(); }, '#2b3c48', '#17242e', 4, -2, -3);
    ell(c, 0, -15, 9, 10.5); fs(c, OUT, 0);
    // coin eyes
    for (const sd of [-1, 1]) { circ(c, sd * 3.8, -16, 3.2); fs(c, P.gold, 1.6); line(c, sd * 3.8, -18, sd * 3.8, -14, P.gold2, 1.2); }
    glow(c, 0, -16, 14, P.gold, 0.4 + ch * 0.3);
    // oar
    line(c, -18, -26, -14, 30, OUT, 5); line(c, -18, -26, -14, 30, P.rust, 2.4);
    ell(c, -13, 30, 4, 8); fs(c, P.rust, 2.4);
    // bell
    c.save(); c.translate(15, 4 + Math.sin(t * 4) * 1.5); c.rotate(Math.sin(t * 5) * 0.2 + ch * Math.sin(t * 30) * 0.3);
    line(c, 0, -10, 0, -4, OUT, 2);
    c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-6, -6, 0, -6); c.quadraticCurveTo(6, -6, 6, 6); c.closePath(); fs(c, P.gold2, 2.5);
    circ(c, 0, 7, 1.8); fs(c, OUT, 0);
    c.restore();
    c.restore();
  },
});
