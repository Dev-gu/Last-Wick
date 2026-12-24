'use strict';
/* =========================================================================
   FX (particles, texts, banners) + WORLD RENDER (lighting, y-sort).
   ========================================================================= */
const glowCache = {};
function glowSprite(col) {
  if (glowCache[col]) return glowCache[col];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, col); g.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.45)')); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return (glowCache[col] = cv);
}
const LIGHT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cv; })();
let lightCv = null, lightCtx = null, vignetteCv = null, grainCv = null;
function initRenderAssets() {
  lightCv = document.createElement('canvas'); lightCv.width = 480; lightCv.height = 270; lightCtx = lightCv.getContext('2d');
  vignetteCv = document.createElement('canvas'); vignetteCv.width = 480; vignetteCv.height = 270;
  const v = vignetteCv.getContext('2d'), g = v.createRadialGradient(240, 135, 60, 240, 135, 290);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.75)'); v.fillStyle = g; v.fillRect(0, 0, 480, 270);
  grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 256;
  const gc = grainCv.getContext('2d'), id = gc.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const n = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = n; id.data[i + 3] = 22; }
  gc.putImageData(id, 0, 0);
}
const ZOOM_FULL = 1.32;
let ZOOM = ZOOM_FULL; // set by Screen.resize()
const DANGER = () => Save.data.settings.colorblind ? '#ffd23f' : P.danger;
const DANGER_RGB = () => Save.data.settings.colorblind ? '255,210,63' : '255,45,85';

/* ------------------------------- FX ------------------------------- */
const FX = {
  parts: [], texts: [], rings: [], banners: [], lights: [], lobs: [], slashes: [],
  clear() { this.parts.length = 0; this.texts.length = 0; this.rings.length = 0; this.banners.length = 0; this.lights.length = 0; this.lobs.length = 0; this.slashes.length = 0; },
  cap() { return Save.data.settings.reduceFx ? 350 : 1400; },
  part(o) { if (this.parts.length >= this.cap()) this.parts.shift(); this.parts.push(o); return o; },
  burst(x, y, n, o) {
    if (Save.data.settings.reduceFx) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = o.dir !== undefined ? o.dir + V(-o.spread, o.spread) : V(TAU), sp = V(0.3, 1) * o.spd;
      this.part({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), life: o.life * V(0.6, 1.1), t: 0, size: o.size * V(0.6, 1.3), col: o.col, grav: o.grav || 0, drag: o.drag || 3, type: o.shard ? 'shard' : 'dot', rot: V(TAU), vr: V(-12, 12) });
    }
  },
  smoke(x, y, n) { for (let i = 0; i < n; i++) this.part({ x: x + V(-15, 15), y: y + V(-10, 10), vx: V(-40, 40), vy: V(-70, -20), life: V(0.6, 1.1), t: 0, size: V(12, 24), col: 'rgba(20,14,26,0.6)', grav: 0, drag: 1, type: 'smoke', rot: 0, vr: 0 }); },
  dust(x, y, n) { for (let i = 0; i < (n || 2); i++) this.part({ x: x + V(-8, 8), y, vx: V(-30, 30), vy: V(-30, -5), life: V(0.3, 0.5), t: 0, size: V(4, 7), col: 'rgba(160,150,180,0.35)', grav: 0, drag: 2, type: 'smoke', rot: 0, vr: 0 }); },
  sparkle(x, y, col) { for (let i = 0; i < 3; i++) this.part({ x: x + V(-12, 12), y: y + V(-12, 12), vx: V(-40, 40), vy: V(-120, -40), life: V(0.3, 0.5), t: 0, size: V(2.5, 4.5), col, grav: 0, drag: 2, type: 'star', rot: 0, vr: 0 }); },
  text(x, y, str, col, size, big) { this.texts.push({ x, y, str: String(str), col, size, t: 0, life: big ? 1.0 : 0.8, vy: -60, big }); },
  dmgNum(e, dmg, crit) {
    const v = Math.round(dmg);
    for (let i = this.texts.length - 1; i >= Math.max(0, this.texts.length - 30); i--) {
      const t = this.texts[i];
      if (t.owner === e && t.t < 0.18 && !crit && !t.crit) { t.val += v; t.str = String(t.val); t.t = 0.02; return; }
    }
    // keep the screen readable: when crowded, only crits and big hits get numbers
    const n = this.texts.length;
    if (n > 60 || (n > 28 && !crit && !e.isBoss && v < 60)) return;
    const size = Math.round((crit ? 30 : 20) + Math.min(12, Math.log10(Math.max(1, v)) * 4));
    this.texts.push({ owner: e, val: v, x: e.x + V(-12, 12), y: e.y - e.r - 8, str: crit ? v + '!' : String(v), col: crit ? P.gold : '#fff', size, t: 0, life: crit ? 0.75 : 0.5, vy: -70, crit });
  },
  ring(x, y, r0, r1, life, col, w) { this.rings.push({ x, y, r0, r1, life, t: 0, col, w }); },
  light(x, y, r, life) { this.lights.push({ x, y, r, life, t: 0 }); },
  banner(title, sub, col, small) { if (small && this.banners.length && this.banners[this.banners.length - 1].sub === sub) return; this.banners.push({ title, sub, col, t: 0, life: small ? 2.6 : 3.4, small }); if (this.banners.length > 3) this.banners.shift(); },
  lob(x0, y0, x1, y1, dur, col, straight) { this.lobs.push({ x0, y0, x1, y1, dur, t: 0, col, straight }); },
  slashFx(x, y, a, len) { this.slashes.push({ x, y, a, len, t: 0, life: 0.3 }); },
  explosion(x, y, r, col, snd) {
    if (snd !== null) Sound.play(snd === undefined ? 'candle' : snd);
    this.ring(x, y, r * 0.2, r, 0.35, col, 10);
    this.burst(x, y, 16, { col, spd: r * 4, life: 0.45, size: 5 });
    this.burst(x, y, 8, { col: P.flame2, spd: r * 3, life: 0.3, size: 3 });
    this.smoke(x, y, 4);
    this.light(x, y, r * 2.6, 0.35);
    G.trauma = Math.min(1, G.trauma + 0.18);
    WorldArt.splat(G.floor, x, y, r * 0.5, 'rgba(10,6,12,0.6)');
  },
  death(e) {
    const big = e.elite ? 2 : 1;
    this.burst(e.x, e.y, 9 * big, { col: e.def.blood, spd: 300, life: 0.55, size: 5, grav: 500, shard: true });
    this.burst(e.x, e.y, 5 * big, { col: OUT, spd: 180, life: 0.4, size: 5 });
    if (!Save.data.settings.reduceFx) this.part({ x: e.x, y: e.y - 6, vx: V(-15, 15), vy: -90, life: 0.9, t: 0, size: 7, col: P.soul, grav: 0, drag: 0.5, type: 'wisp', rot: 0, vr: 0 });
    this.ring(e.x, e.y, 4, e.r * 1.8, 0.22, 'rgba(255,255,255,0.8)', 4);
  },
  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.t += dt;
      if (p.t >= p.life) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
      p.vy += p.grav * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.t += dt; t.y += t.vy * dt; t.vy *= Math.exp(-3 * dt); if (t.t >= t.life) this.texts.splice(i, 1); }
    for (const arr of [this.rings, this.lights, this.lobs, this.slashes]) for (let i = arr.length - 1; i >= 0; i--) { arr[i].t += dt; if (arr[i].t >= (arr[i].life || arr[i].dur)) arr.splice(i, 1); }
    for (let i = this.banners.length - 1; i >= 0; i--) { this.banners[i].t += dt; if (this.banners[i].t >= this.banners[i].life) this.banners.splice(i, 1); }
  },
};

/* --------------------------- WORLD RENDER --------------------------- */
const EYES = {
  mourn: [[-7, -6, '#cfe3ea']], effigy: [[-8, -24, P.flame], [8, -24, P.flame]], rattle: [[-6, -5, P.danger], [6, -5, P.danger]],
  spitter: [[-9, -10, P.danger], [9, -10, P.danger], [0, -14, P.danger]], warden: [[-5, -22.5, P.danger], [5, -22.5, P.danger]],
  drown: [[-6, -9, '#bfffff']], doll: [[6, -9, P.danger]], wraithling: [[-3.5, -12, P.rose], [3.5, -12, P.rose]], hound: [[18, -3, P.danger]],
  herald: [[-3, -21, P.soul], [3, -21, P.soul]], eye: [[0, 0, P.crimson]], skullmoth: [[-4, -2, '#cfe3ea'], [4, -2, '#cfe3ea']], crawler: [[20, -2, '#ffffff']],
};
EYES.mourn.push([7, -6, '#cfe3ea']);

function lerpPos(o, a) { return [o.ox + (o.x - o.ox) * a, o.oy + (o.y - o.oy) * a]; }

function renderWorld(c, a, t) {
  const cam = G.cam;
  let cx = lerp(cam.ox, cam.x, a), cy = lerp(cam.oy, cam.y, a);
  const sh = Save.data.settings.shake > 0 ? Save.data.settings.shake * (Save.data.settings.reduceFx ? 0.4 : 1) : 0;
  const tr = G.trauma * G.trauma * sh;
  cx += (V() * 2 - 1) * 22 * tr; cy += (V() * 2 - 1) * 22 * tr;
  const rot = (V() * 2 - 1) * 0.012 * tr;
  const Z = ZOOM, VW = W / Z, VH = H / Z;
  const vx0 = cx - VW / 2, vy0 = cy - VH / 2;
  G.view = { x: vx0, y: vy0, z: Z };
  c.save();
  c.translate(W / 2, H / 2); c.scale(Z, Z); c.rotate(rot); c.translate(-cx, -cy);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // floor
  for (const ch of G.floor) if (ch.x < vx0 + VW + 50 && ch.x + 1024 > vx0 - 50 && ch.y < vy0 + VH + 50 && ch.y + 1024 > vy0 - 50) c.drawImage(ch.cv, ch.x, ch.y);
  const vis = (x, y, m) => x > vx0 - m && x < vx0 + VW + m && y > vy0 - m && y < vy0 + VH + m;
  // ground layer: hazards, ichor, door, candles
  for (const h of G.hazards) { if (!vis(h.x, h.y, 100)) continue; c.globalAlpha = Math.min(1, h.life) * 0.75; ell(c, h.x, h.y, h.r, h.r * 0.7); const wx = h.col === 'wax'; fs(c, wx ? '#8a4b1a' : '#5d6a22', 0); ell(c, h.x - h.r * 0.2, h.y - h.r * 0.1, h.r * 0.5, h.r * 0.3); c.fillStyle = wx ? P.flame : P.bile; c.fill(); c.globalAlpha = 1; }
  for (const z of G.zones) { if (!vis(z.x, z.y, 80)) continue; const k = Math.min(1, z.life / 0.4, (z.max - z.life) / 0.15 + 0.2); c.globalAlpha = 0.8 * k; ell(c, z.x, z.y, z.r, z.r * 0.6); c.fillStyle = '#2a0610'; c.fill(); ell(c, z.x - z.r * 0.15, z.y - z.r * 0.1, z.r * 0.55, z.r * 0.3); c.fillStyle = P.blood; c.fill(); c.globalAlpha = 1; }
  if (G.door) drawDoor(c, G.door, t);
  for (const f of G.effects) if (f.kind === 'candle' && f.t >= f.fly) { WorldArt.shadow(c, f.x, f.y + 4, 12); }
  // y-sorted entities
  const list = [];
  for (const o of G.props) if (vis(o.x, o.y, 160)) list.push(o);
  for (const e of G.enemies) if (vis(e.x, e.y, 80)) list.push(e);
  for (const k of G.pickups) if (k.kind === 'chest' && vis(k.x, k.y, 60)) list.push(k);
  if (G.boss && !G.boss.dead) list.push(G.boss);
  list.push(G.player);
  for (const ai of G.afterimages) list.push(ai);
  list.sort((p, q) => (p.y - (p.kind && PROP_DEF[p.kind] ? 0 : 0)) - q.y);
  for (const o of list) {
    if (o === G.player) drawPlayer(c, a, t);
    else if (o.isBoss) drawBoss(c, o, a, t);
    else if (o.def && ENEMIES[o.type]) drawEnemy(c, o, a, t);
    else if (o.kind === 'chest') { const [x, y] = lerpPos(o, a); c.save(); c.translate(x, y); WorldArt.shadow(c, 0, 18, 22); WorldArt.pickup(c, 'chest', t, o.seed, 1); c.restore(); }
    else if (o.life !== undefined && o.face !== undefined) { c.save(); c.globalAlpha = 0.35 * (1 - o.t / o.life); c.translate(o.x, o.y); c.scale(o.face, 1); ART_FLASH = true; CharArt[G.charId](c, t, G.player); ART_FLASH = false; c.restore(); }
    else if (PROP_DEF[o.kind]) WorldArt.prop(c, o, t);
  }
  // ---- darkness ----
  drawDarkness(c, vx0, vy0, t);
  // ---- above darkness: glows, flames, eyes ----
  c.globalCompositeOperation = 'lighter';
  const p = G.player, [px, py] = lerpPos(p, a);
  const fl = 1 + Math.sin(t * 11) * 0.03 + Math.sin(t * 17) * 0.02;
  c.globalAlpha = 0.22; const gw = glowSprite('rgba(255,150,60,1)'); c.drawImage(gw, px - 330 * fl, py - 40 - 330 * fl, 660 * fl, 660 * fl); c.globalAlpha = 1;
  for (const o of G.props) if (o.light && vis(o.x, o.y, 100)) { c.globalAlpha = 0.25; c.drawImage(glowSprite(o.kind === 'candles' ? 'rgba(255,60,100,1)' : 'rgba(255,170,70,1)'), o.x - 90, o.y - 150, 180, 180); }
  c.globalAlpha = 1;
  for (const b of G.proj) { if (!vis(b.x, b.y, 40)) continue; c.globalAlpha = 0.6; const s = b.kind === 'ember' ? 70 * b.r / 9 : 40; c.drawImage(glowSprite(b.kind === 'ember' ? 'rgba(255,140,40,1)' : 'rgba(140,90,200,1)'), b.x - s / 2, b.y - s / 2, s, s); }
  c.globalAlpha = 0.5;
  const dg = glowSprite('rgba(' + DANGER_RGB() + ',1)');
  for (const b of G.ebul) { if (!vis(b.x, b.y, 40)) continue; const s = b.r * 6; c.drawImage(dg, b.x - s / 2, b.y - s / 2, s, s); }
  c.globalAlpha = 1;
  if (G.boss && G.boss.id === 'queen' && !G.boss.dead) { c.globalAlpha = 0.35; c.drawImage(glowSprite('rgba(200,30,60,1)'), G.boss.x - 220, G.boss.y - 290, 440, 440); c.globalAlpha = 1; }
  c.globalCompositeOperation = 'source-over';
  // eye glows of enemies in the dark
  for (const e of G.enemies) {
    const ey = EYES[e.type]; if (!ey || !vis(e.x, e.y, 40) || e.phaseOut) continue;
    const [x, y] = lerpPos(e, a), s = e.r / e.def.r * Ease.outBack(Math.min(1, e.spawnT)), f = e.face < 0 ? -1 : 1;
    for (const q of ey) { const gx = x + q[0] * s * f, gy = y - (e.hopZ || 0) + q[1] * s; c.fillStyle = q[2]; c.globalAlpha = 0.9; c.beginPath(); c.arc(gx, gy, 1.8 * s, 0, TAU); c.fill(); c.globalAlpha = 0.25; c.beginPath(); c.arc(gx, gy, 5 * s, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
  for (const o of G.props) if (o.light && vis(o.x, o.y, 100)) WorldArt.propFlames(c, o, t);
  if (G.charId === 'wick' && !(G.dead && G.deadT > 0.2)) { c.save(); c.translate(px, py - (p.sq * 6)); c.scale(p.face, 1); CharArt.wickFlame(c, t, p); c.restore(); }
  drawTelegraphs(c, t);
  // pickups (non-chest)
  for (const k of G.pickups) {
    if (k.kind === 'chest' || !vis(k.x, k.y, 30)) continue;
    const [x, y] = lerpPos(k, a);
    c.save(); c.translate(x, y);
    if (k.kind === 'soul') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; const s = k.val >= 25 ? 60 : k.val >= 5 ? 44 : 30; c.drawImage(glowSprite(k.val >= 25 ? 'rgba(255,80,110,1)' : k.val >= 5 ? 'rgba(170,110,255,1)' : 'rgba(110,210,255,1)'), -s / 2, -s / 2, s, s); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (k.life < 5 && Math.floor(t * 8) % 2) c.globalAlpha = 0.4;
    WorldArt.pickup(c, k.kind, t, k.seed, k.val);
    c.restore();
  }
  drawEffects(c, a, t);
  drawProjectiles(c, a, t);
  drawEnemyBullets(c, a, t);
  drawParticles(c, t);
  // rings
  for (const r of FX.rings) { const k = r.t / r.life, rr = lerp(r.r0, r.r1, Ease.outCubic(k)); c.globalAlpha = 1 - k; c.strokeStyle = r.col; c.lineWidth = r.w * (1 - k) + 1; circ(c, r.x, r.y, rr); c.stroke(); }
  c.globalAlpha = 1;
  // lobbed globs
  for (const l of FX.lobs) { const k = l.t / l.dur, x = lerp(l.x0, l.x1, k), y = lerp(l.y0, l.y1, k) - (l.straight ? 0 : Math.sin(k * Math.PI) * 160); circ(c, x, y, l.straight ? 6 : 10); fs(c, l.col, 3); }
  drawTexts(c);
  // aim reticle around the player
  if (!G.dead && p.aimMode !== 'auto') { c.save(); c.translate(px + Math.cos(p.aim) * 44, py - 10 + Math.sin(p.aim) * 44); c.rotate(p.aim); c.globalAlpha = 0.55; c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, -6); c.lineTo(-1, 0); c.lineTo(-4, 6); c.closePath(); c.fillStyle = P.flame2; c.fill(); c.restore(); }
  c.restore();
  // off-screen boss arrow
  if (G.boss && !G.boss.dead) {
    const b = G.boss, sx = (b.x - vx0) * Z, sy = (b.y - vy0) * Z;
    if (sx < 0 || sx > W || sy < 0 || sy > H) { const ang = Math.atan2(sy - H / 2, sx - W / 2), ex = clamp(sx, 60, W - 60), ey = clamp(sy, 90, H - 60); c.save(); c.translate(ex, ey); c.rotate(ang); c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -16); c.lineTo(-4, 0); c.lineTo(-12, 16); c.closePath(); fs(c, DANGER(), 4); c.restore(); }
  }
  if (G.door) {
    const d = G.door, sx = (d.x - vx0) * Z, sy = (d.y - vy0) * Z;
    if (sx < 0 || sx > W || sy < 0 || sy > H) { const ang = Math.atan2(sy - H / 2, sx - W / 2), ex = clamp(sx, 60, W - 60), ey = clamp(sy, 90, H - 60); c.save(); c.translate(ex, ey); c.rotate(ang); c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -16); c.lineTo(-4, 0); c.lineTo(-12, 16); c.closePath(); fs(c, P.flame, 4); c.restore(); }
  }
}

function drawDarkness(c, vx0, vy0, t) {
  const L = lightCtx, k = 0.25, C = chapterDef(), B = BIOMES[C.biome];
  const queenDark = G.boss && G.boss.id === 'queen' && G.boss.phase >= 3 && !G.boss.dead;
  L.globalCompositeOperation = 'source-over';
  L.clearRect(0, 0, 480, 270);
  L.fillStyle = `rgba(${B.dark[0]},${B.dark[1]},${B.dark[2]},${queenDark ? 0.9 : 0.7})`;
  L.fillRect(0, 0, 480, 270);
  L.globalCompositeOperation = 'destination-out';
  const p = G.player;
  const Z = G.view.z, add = (x, y, r, al) => { L.globalAlpha = al; L.drawImage(LIGHT, (x - vx0 - r) * k * Z, (y - vy0 - r) * k * Z, r * 2 * k * Z, r * 2 * k * Z); };
  const fl = 1 + Math.sin(t * 9) * 0.025 + Math.sin(t * 23) * 0.015;
  const pr = (queenDark ? 360 : 600) * fl * (G.dead ? Math.max(0, 1 - G.deadT) : 1);
  add(p.x, p.y - 20, pr, 1); add(p.x, p.y - 20, pr * 0.55, 1);
  for (const o of G.props) if (o.light) add(o.x, o.y - 50, 230, 0.9);
  let n = 0;
  for (const b of G.proj) { if (n++ > 40) break; add(b.x, b.y, 110, 0.7); }
  for (const l of FX.lights) add(l.x, l.y, l.r, 1 - l.t / l.life);
  if (G.door) add(G.door.x, G.door.y - 40, 420, 1);
  if (G.boss && !G.boss.dead) add(G.boss.x, G.boss.y, 260, 0.55);
  for (const f of G.effects) if (f.kind === 'candle' && f.t >= f.fly) add(f.x, f.y - 20, 90, 0.8);
  L.globalAlpha = 1;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.restore();
  // draw lightmap in screen space: undo camera by drawing at view origin
  c.drawImage(lightCv, 0, 0, W * k, H * k, vx0, vy0, W / Z, H / Z);
}

function drawPlayer(c, a, t) {
  const p = G.player, [x, y] = lerpPos(p, a);
  if (G.dead && G.deadT > 0.25) { // melted puddle
    c.save(); c.translate(x, y + 14); const k = Math.min(1, (G.deadT - 0.25) * 2);
    ell(c, 0, 0, 26 * k + 4, 9 * k + 2); fs(c, P.wax, 3); ell(c, -6, -1, 6, 2); c.fillStyle = P.wax2; c.fill(); c.restore(); return;
  }
  WorldArt.shadow(c, x, y + 20, 18);
  // dash cooldown ring
  if (p.dashCd > 0) { c.strokeStyle = 'rgba(255,200,120,0.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + 20, 24, 9, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.dashCd / 1.25)); c.stroke(); }
  else { c.strokeStyle = 'rgba(255,200,120,0.18)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 20, 24, 9, 0, 0, TAU); c.stroke(); }
  c.save(); c.translate(x, y);
  if (p.inv > 0 && p.dashT <= 0 && Math.floor(t * 18) % 2) c.globalAlpha = 0.45;
  const bob = p.moving ? Math.abs(Math.sin(p.walkT * 14)) * -3 : Math.sin(t * 2.4) * 1;
  const br = 1 + Math.sin(t * 2.4) * 0.015;
  c.translate(0, bob + 18); c.scale((1 + p.sq * 0.6) * br * p.face, (1 - p.sq * 0.5) / br); c.translate(0, -18);
  ART_FLASH = p.hurtT > 0.2;
  CharArt[G.charId](c, t, p);
  ART_FLASH = false;
  if (Save.data.unlocks.crown && Save.data.wearCrown) drawCrown(c, G.charId === 'wick' ? -32 : -38);
  c.restore();
}
function drawCrown(c, y) {
  c.save(); c.translate(0, y); c.beginPath(); c.moveTo(-12, 4); c.lineTo(-12, -6); c.lineTo(-6, 0); c.lineTo(0, -10); c.lineTo(6, 0); c.lineTo(12, -6); c.lineTo(12, 4); c.closePath(); fs(c, P.gold, 3);
  circ(c, 0, -2, 2.2); c.fillStyle = P.crimson; c.fill(); c.restore();
}
function drawEnemy(c, e, a, t) {
  const [x, y0] = lerpPos(e, a), y = y0 - (e.hopZ || 0);
  WorldArt.shadow(c, x, y0 + e.r * 0.9, e.r * 0.9);
  c.save(); c.translate(x, y);
  const sp = Ease.outBack(Math.min(1, e.spawnT));
  if (e.elite) {
    c.save(); c.globalAlpha = 0.5 + Math.sin(t * 6) * 0.2; c.strokeStyle = P.crimson; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, e.r * 0.9, e.r * 1.2, e.r * 0.45, 0, 0, TAU); c.stroke(); c.restore();
  }
  if (e.affix) {
    const col = AFFIXES[e.affix].col;
    c.save(); c.globalAlpha = 0.65 + Math.sin(t * 5 + e.seed) * 0.2; c.strokeStyle = col; c.lineWidth = 4; c.setLineDash([10, 7]); c.lineDashOffset = -t * 30;
    c.beginPath(); c.ellipse(0, e.r * 0.9, e.r * 1.15, e.r * 0.42, 0, 0, TAU); c.stroke(); c.restore();
    if (e.ward > 0) { c.save(); c.globalAlpha = 0.18 + 0.25 * (e.ward / e.wardMax); circ(c, 0, 0, e.r * 1.35); c.fillStyle = col; c.fill(); c.globalAlpha *= 2; c.lineWidth = 2.5; c.strokeStyle = col; c.stroke(); c.restore(); }
  }
  c.scale(sp * (1 + e.sq * 0.5) * (e.face < 0 ? -1 : 1), sp * (1 - e.sq * 0.4));
  if (e.phaseOut) c.globalAlpha = 0.3;
  ART_FLASH = e.flash > 0;
  EnemyArt[e.type](c, e.r, t, e);
  ART_FLASH = false;
  c.globalAlpha = 1;
  if (e.elite) { c.save(); c.scale(e.face < 0 ? -1 : 1, 1); drawCrown(c, -e.r * 1.35); c.restore(); }
  if (G.freezeT > 0 || e.frozen > 0) { c.globalAlpha = 0.35; circ(c, 0, 0, e.r * 1.1); c.fillStyle = '#9fe0ff'; c.fill(); c.globalAlpha = 1; }
  c.restore();
  if (e.elite && e.hp < e.maxHp) { const w = e.r * 2; c.fillStyle = OUT; c.fillRect(x - w / 2 - 2, y + e.r + 12, w + 4, 8); c.fillStyle = P.crimson; c.fillRect(x - w / 2, y + e.r + 14, w * Math.max(0, e.hp / e.maxHp), 4); }
}
function drawBoss(c, b, a, t) {
  const [x, y] = lerpPos(b, a);
  const sp = b.state === 'intro' ? Ease.outBack(Math.min(1, (2.2 - b.st) / 1.6)) : 1;
  if (sp <= 0.01) return;
  WorldArt.shadow(c, x, y + b.r * 0.95, b.r * 1.1);
  c.save(); c.translate(x, y); c.scale(sp * b.face * (b.id === 'mire' ? 1 : 1), sp);
  ART_FLASH = b.flash > 0;
  BossArt[b.id](c, b.r, t, b);
  ART_FLASH = false;
  if (G.freezeT > 0) { c.globalAlpha = 0.3; circ(c, 0, 0, b.r); c.fillStyle = '#9fe0ff'; c.fill(); }
  c.restore();
}
function drawDoor(c, d, t) {
  d.t += 1 / 60;
  c.save(); c.translate(d.x, d.y);
  const k = Math.min(1, d.t * 1.5);
  c.scale(Ease.outBack(k), Ease.outBack(k));
  ell(c, 0, 10, 90, 30); c.fillStyle = 'rgba(255,190,90,0.25)'; c.fill();
  c.beginPath(); c.moveTo(-50, 10); c.lineTo(-50, -70); c.arc(0, -70, 50, Math.PI, 0); c.lineTo(50, 10); c.closePath(); fs(c, '#3a3246', 6);
  c.beginPath(); c.moveTo(-34, 10); c.lineTo(-34, -66); c.arc(0, -66, 34, Math.PI, 0); c.lineTo(34, 10); c.closePath(); fs(c, P.flame2, 4);
  c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-26, 10); c.lineTo(-26, -62); c.arc(0, -62, 26, Math.PI, 0); c.lineTo(26, 10); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const yy = 10 - ((t * 40 + i * 30) % 90); c.globalAlpha = 0.6; circ(c, -14 + i * 14, yy, 3); c.fillStyle = '#fff'; c.fill(); }
  c.globalAlpha = 1;
  c.restore();
}

function drawTelegraphs(c, t) {
  const D = DANGER(), rgb = DANGER_RGB();
  for (const g of G.tele) {
    const k = clamp(g.t / g.dur, 0, 1);
    if (g.kind === 'circle') {
      const pulse = 0.5 + Math.sin(t * 20) * 0.2;
      c.globalAlpha = g.soft ? 0.25 : 0.18 + k * 0.2; circ(c, g.x, g.y, g.r); c.fillStyle = g.soft ? P.lilac : D; c.fill();
      c.globalAlpha = g.soft ? 0.5 : pulse + 0.2; c.strokeStyle = g.soft ? P.lilac : D; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -t * 40; c.stroke(); c.setLineDash([]);
      c.globalAlpha = 0.6; circ(c, g.x, g.y, g.r * k); c.lineWidth = 4; c.stroke();
      c.globalAlpha = 1;
    } else if (g.kind === 'line') {
      c.save(); c.translate(g.x, g.y); c.rotate(g.ang);
      if (g.laser && g.t >= g.dur) {
        const lk = (g.t - g.dur) / g.laser;
        c.globalAlpha = 1 - lk; c.fillStyle = D; c.fillRect(0, -g.w / 2, g.len, g.w); c.fillStyle = '#fff'; c.fillRect(0, -g.w / 6, g.len, g.w / 3);
      } else {
        c.globalAlpha = 0.16 + k * 0.18; c.fillStyle = D; c.fillRect(0, -g.w / 2, g.len, g.w);
        c.globalAlpha = 0.55; c.fillRect(0, -g.w / 2, g.len * k, g.w);
        c.globalAlpha = 0.8; c.strokeStyle = D; c.lineWidth = 2; c.strokeRect(0, -g.w / 2, g.len, g.w);
        // chevrons
        c.globalAlpha = 0.7; c.lineWidth = 3;
        for (let i = 1; i < 6; i++) { const xx = ((i / 6) * g.len + t * 200) % g.len; c.beginPath(); c.moveTo(xx - 8, -g.w * 0.25); c.lineTo(xx, 0); c.lineTo(xx - 8, g.w * 0.25); c.stroke(); }
      }
      c.restore(); c.globalAlpha = 1;
    } else if (g.kind === 'beam') {
      c.save(); c.translate(g.x, g.y); c.rotate(g.ang);
      if (g.t < g.dur) { c.globalAlpha = 0.25 + k * 0.4; c.fillStyle = D; c.fillRect(0, -2 - k * 3, g.len, 4 + k * 6); }
      else {
        const f = 1 + Math.sin(t * 40) * 0.1;
        c.globalAlpha = 0.35; c.fillStyle = D; c.fillRect(0, -g.w * f, g.len, g.w * 2 * f);
        c.globalAlpha = 1; c.fillRect(0, -g.w / 2 * f, g.len, g.w * f);
        c.fillStyle = '#fff'; c.fillRect(0, -g.w / 6, g.len, g.w / 3);
      }
      c.restore(); c.globalAlpha = 1;
    }
  }
}

function drawEffects(c, a, t) {
  const p = G.player;
  for (const f of G.effects) {
    switch (f.kind) {
      case 'slash': {
        const k = f.t / f.life;
        c.save(); c.translate(p.x, p.y - 6); c.rotate(f.a);
        const a0 = -f.arc / 2, sweep = a0 + f.arc * Ease.outCubic(Math.min(1, k * 1.6));
        c.globalAlpha = 1 - k;
        c.beginPath(); c.arc(0, 0, f.r, a0, sweep); c.arc(0, 0, f.r * 0.55, sweep, a0, true); c.closePath();
        c.fillStyle = 'rgba(220,226,240,0.75)'; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
        c.beginPath(); c.arc(0, 0, f.r * 0.92, a0, sweep); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
        c.restore(); c.globalAlpha = 1; break;
      }
      case 'wail': {
        const k = Math.min(1, f.t / f.life), r = f.r * Ease.outCubic(k);
        c.globalAlpha = (1 - k) * 0.9; c.strokeStyle = P.ghost; c.lineWidth = 16 * (1 - k) + 2; circ(c, f.x, f.y, r); c.stroke();
        c.globalAlpha = (1 - k) * 0.3; c.lineWidth = 40 * (1 - k); circ(c, f.x, f.y, r * 0.9); c.stroke();
        c.globalAlpha = 1; break;
      }
      case 'candle': {
        if (f.t < f.fly) { const k = f.t / f.fly, x = lerp(f.sx, f.x, k), y = lerp(f.sy, f.y, k) - Math.sin(k * Math.PI) * 80; c.save(); c.translate(x, y); c.rotate(k * 8); Icons.hexcandle(c, 30, t); c.restore(); }
        else {
          const k = (f.t - f.fly) / f.fuse;
          c.globalAlpha = 0.18 + k * 0.22; circ(c, f.x, f.y, f.r * k); c.fillStyle = '#b06bff'; c.fill(); c.globalAlpha = 0.5; circ(c, f.x, f.y, f.r); c.strokeStyle = '#c08bff'; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
          c.save(); c.translate(f.x, f.y - 10); const s = 1 + k * 0.2 + Math.sin(t * 40) * 0.05 * k; c.scale(s, s); Icons.hexcandle(c, 34, t); c.restore();
        }
        break;
      }
      case 'needle': {
        if (f.t < 0) break;
        const k = Math.min(1, f.t / f.fall);
        c.globalAlpha = 0.3 + k * 0.3; ell(c, f.x, f.y, f.r * 0.5 * k + 4, f.r * 0.2 * k + 2); c.fillStyle = OUT; c.fill(); c.globalAlpha = 1;
        if (!f.done) { const y = f.y - (1 - k) * 600; c.save(); c.translate(f.x, y); c.beginPath(); c.moveTo(-3, -40); c.lineTo(0, 8); c.lineTo(3, -40); c.closePath(); fs(c, '#d6dbe6', 2.5); c.restore(); }
        else { const fade = 1 - (f.t - f.fall) / 0.5; c.globalAlpha = fade; c.save(); c.translate(f.x, f.y); c.beginPath(); c.moveTo(-3, -36); c.lineTo(0, 4); c.lineTo(3, -36); c.closePath(); fs(c, '#d6dbe6', 2.5); c.restore(); c.globalAlpha = 1; }
        break;
      }
      case 'bell': {
        const k = Math.min(1, f.t / f.fall);
        c.globalAlpha = 0.25 + k * 0.35; circ(c, f.x, f.y, f.r * (0.3 + k * 0.7)); c.strokeStyle = P.gold; c.lineWidth = 3; c.stroke(); ell(c, f.x, f.y, 50 * k, 18 * k); c.fillStyle = OUT; c.fill(); c.globalAlpha = 1;
        const y = f.done ? f.y : f.y - (1 - Ease.inCubic(k)) * 700;
        const fade = f.done ? 1 - (f.t - f.fall) / 0.9 : 1;
        c.save(); c.globalAlpha = fade; c.translate(f.x, y - 30); Icons.bell(c, 110); c.restore(); c.globalAlpha = 1;
        break;
      }
      case 'chain': {
        const k = f.t / f.life;
        c.globalAlpha = 1 - k;
        for (let i = 0; i < f.pts.length - 1; i++) {
          const [x1, y1] = f.pts[i], [x2, y2] = f.pts[i + 1];
          c.beginPath(); c.moveTo(x1, y1);
          for (let s = 1; s < 6; s++) { const q = s / 6; c.lineTo(lerp(x1, x2, q) + V(-10, 10), lerp(y1, y2, q) + V(-10, 10)); }
          c.lineTo(x2, y2);
          c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = P.crimson; c.lineWidth = 4; c.stroke(); c.strokeStyle = P.rose; c.lineWidth = 1.5; c.stroke();
          circ(c, x2, y2, 8 * (1 - k)); c.fillStyle = P.rose; c.fill();
        }
        c.globalAlpha = 1; break;
      }
    }
  }
  // moths
  for (const w of G.weapons) if (w.id === 'moths' && w.pts) for (const m of w.pts) {
    if (!m) continue;
    c.save(); c.translate(m.x, m.y); c.rotate(m.a); const f = Math.sin(t * 30 + m.a) * 0.4 + 0.6; c.scale(0.55, 0.55 * f + 0.2);
    Icons.moths(c, 48); c.restore();
  }
  // queen slashes
  for (const s of FX.slashes) { const k = s.t / s.life; c.save(); c.translate(s.x, s.y); c.rotate(s.a); c.globalAlpha = 1 - k; c.fillStyle = DANGER(); c.fillRect(0, -40 * (1 - k), s.len, 80 * (1 - k)); c.fillStyle = '#fff'; c.fillRect(0, -10 * (1 - k), s.len, 20 * (1 - k)); c.restore(); c.globalAlpha = 1; }
}

function drawProjectiles(c, a, t) {
  for (const b of G.proj) {
    const [x, y] = lerpPos(b, a);
    c.save(); c.translate(x, y); c.rotate(b.rot);
    if (b.kind === 'ember') {
      const s = b.r / 9;
      c.scale(s, s);
      c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(2, -10, -22, 0); c.quadraticCurveTo(2, 10, 14, 0); fs(c, P.flame, 3);
      c.beginPath(); c.moveTo(10, 0); c.quadraticCurveTo(2, -5, -10, 0); c.quadraticCurveTo(2, 5, 10, 0); c.fillStyle = P.flame2; c.fill();
    } else if (b.kind === 'crow') {
      const f = Math.sin(t * 30 + b.x * 0.01);
      c.beginPath(); c.moveTo(12, 0); c.lineTo(4, -3); c.quadraticCurveTo(-4, -18 * f, -12, -14 * f); c.lineTo(-6, 0); c.lineTo(-12, 14 * f); c.quadraticCurveTo(-4, 18 * f, 4, 3); c.closePath(); fs(c, '#221c2a', 3);
      circ(c, 6, -1, 1.6); c.fillStyle = P.danger; c.fill();
    }
    c.restore();
  }
}
function drawEnemyBullets(c, a, t) {
  const D = DANGER();
  for (const b of G.ebul) {
    const [x, y] = lerpPos(b, a);
    c.save(); c.translate(x, y);
    switch (b.kind) {
      case 'needle': c.rotate(Math.atan2(b.vy, b.vx)); c.beginPath(); c.moveTo(14, 0); c.lineTo(-10, -5); c.lineTo(-6, 0); c.lineTo(-10, 5); c.closePath(); fs(c, D, 3); c.fillStyle = '#fff'; c.fillRect(-2, -1.5, 10, 3); break;
      case 'tear': c.rotate(Math.atan2(b.vy, b.vx)); c.beginPath(); c.moveTo(13, 0); c.quadraticCurveTo(0, -11, -9, 0); c.quadraticCurveTo(0, 11, 13, 0); fs(c, D, 3); circ(c, 2, 0, 3.5); c.fillStyle = '#fff'; c.fill(); break;
      case 'note': { const s = 1 + Math.sin(t * 12 + b.t * 4) * 0.12; c.scale(s, s); circ(c, 0, 2, 8); fs(c, D, 3); line(c, 6, 2, 6, -14, OUT, 5); line(c, 6, 2, 6, -14, D, 2); circ(c, -2, 0, 2.5); c.fillStyle = '#fff'; c.fill(); break; }
      case 'big': circ(c, 0, 0, b.r); fs(c, D, 4); circ(c, 0, 0, b.r * 0.45); c.fillStyle = '#fff'; c.fill(); break;
      default: { // orb with spikes: danger shape
        c.rotate(t * 4 + b.t);
        c.beginPath(); for (let i = 0; i < 12; i++) { const r = i % 2 ? b.r : b.r * 1.35, aa = i / 12 * TAU; i ? c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : c.moveTo(Math.cos(aa) * r, Math.sin(aa) * r); } c.closePath(); fs(c, D, 3);
        circ(c, 0, 0, b.r * 0.45); c.fillStyle = '#fff'; c.fill();
      }
    }
    c.restore();
  }
}
function drawParticles(c, t) {
  for (const p of FX.parts) {
    const k = p.t / p.life, s = p.size * (1 - k * 0.6);
    if (p.type === 'smoke') { c.globalAlpha = (1 - k) * 0.9; circ(c, p.x, p.y, p.size * (0.6 + k)); c.fillStyle = p.col; c.fill(); }
    else if (p.type === 'shard') { c.globalAlpha = 1 - k * k; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.moveTo(-s, -s * 0.6); c.lineTo(s * 1.2, 0); c.lineTo(-s * 0.4, s); c.closePath(); c.fillStyle = p.col; c.fill(); c.lineWidth = 1.5; c.strokeStyle = OUT; c.stroke(); c.restore(); }
    else if (p.type === 'star') { c.globalAlpha = 1 - k; c.save(); c.translate(p.x, p.y); c.rotate(k * 3); c.fillStyle = p.col; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.35 : s * 1.6, aa = i / 8 * TAU; i ? c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : c.moveTo(Math.cos(aa) * r, Math.sin(aa) * r); } c.fill(); c.restore(); }
    else if (p.type === 'wisp') { c.globalAlpha = (1 - k) * 0.8; c.save(); c.translate(p.x + Math.sin(p.t * 8) * 6, p.y); flameShape(c, 0, 0, s, t, p.x); c.fillStyle = p.col; c.fill(); c.restore(); }
    else { c.globalAlpha = 1 - k; circ(c, p.x, p.y, s); c.fillStyle = p.col; c.fill(); }
  }
  c.globalAlpha = 1;
}
function drawTexts(c) {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const tx of FX.texts) {
    const k = tx.t / tx.life, pop = tx.t < 0.12 ? Ease.outBack(tx.t / 0.12) * 1.25 : 1 + (1 - Math.min(1, (tx.t - 0.12) / 0.2)) * 0.25;
    c.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    c.font = `900 ${Math.round(tx.size * pop)}px ${FONT_UI}`;
    c.lineWidth = 6; c.strokeStyle = OUT; c.strokeText(tx.str, tx.x, tx.y); c.fillStyle = tx.col; c.fillText(tx.str, tx.x, tx.y);
  }
  c.globalAlpha = 1;
}

function renderScreenFx(c, t) {
  c.drawImage(vignetteCv, 0, 0, W, H);
  if (G.hurtFlash > 0) { c.globalAlpha = G.hurtFlash * 0.35; const g = c.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1000); g.addColorStop(0, 'rgba(200,0,30,0)'); g.addColorStop(1, 'rgba(200,0,30,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  const p = G.player, s = G.stats;
  if (p.hp / s.maxHp < 0.3 && !G.dead) { c.globalAlpha = 0.18 + Math.sin(t * 7) * 0.08; const g = c.createRadialGradient(W / 2, H / 2, 400, W / 2, H / 2, 1050); g.addColorStop(0, 'rgba(160,0,20,0)'); g.addColorStop(1, 'rgba(160,0,20,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  if (G.freezeT > 0) { c.globalAlpha = Math.min(0.18, G.freezeT * 0.1); c.fillStyle = '#9fe0ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  if (G.flash > 0 && !Save.data.settings.reduceFx) { c.globalAlpha = G.flash * 0.6; c.fillStyle = G.flashCol; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  if (!Save.data.settings.reduceFx) { c.globalAlpha = 0.5; const ox = V(256) | 0, oy = V(256) | 0; c.save(); c.translate(-ox, -oy); c.fillStyle = c.createPattern(grainCv, 'repeat'); c.fillRect(0, 0, W + 256, H + 256); c.restore(); c.globalAlpha = 1; }
}
