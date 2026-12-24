'use strict';
/* =========================================================================
   GAME CORE — run state, player, stats, spawning, enemies, damage, pickups.
   ========================================================================= */
let G = null;          // the current run
let ART_FLASH = false; // when true, art fills draw white (hit flash)
{
  const _fs = fs;
  // override fs to support hit-flash silhouettes
  fs = function (c, fill, lw) { _fs(c, fill && ART_FLASH ? (ART_FLASH === true ? '#ffffff' : ART_FLASH) : fill, lw); };
}
let _eid = 1;
// floor stains left by the dead (dark, so they never read as objects)
const SPLAT = { eye: '#4a0a16', nun: '#4a0a16', pincush: '#4a0a16', wraithling: '#3a0a14', bloat: '#2f3a10', choirling: '#4a0a16', herald: '#102a3a', drown: '#0f2630' };

function metaRank(k) { return (Save.data.meta[k] | 0); }
function chapterDef() { return G.chapterDef; }

function newRun(mode, charId, hard) {
  const ch = CHARACTERS[charId];
  G = {
    mode, hard: !!hard, charId, chapter: 0, time: 0, total: 0, kills: 0, coins: 0, coinsEarned: 0,
    level: 1, xp: 0, xpNext: xpFor(1), levelQueue: 0, chestQueue: [],
    rerolls: 1 + metaRank('reroll'), reviveLeft: metaRank('revive'),
    weapons: [], relics: {}, stats: null,
    enemies: [], proj: [], ebul: [], pickups: [], effects: [], tele: [], props: [], zones: [], hazards: [], afterimages: [],
    boss: null, bossSpawned: false, bossDead: false, door: null, evIdx: 0, spawnAcc: 0, rushT: 0,
    hitstop: 0, slow: 1, slowT: 0, trauma: 0, flash: 0, flashCol: '#fff', hurtFlash: 0,
    cam: { x: 0, y: 0, ox: 0, oy: 0 }, banner: null, bossBanner: null,
    endlessCycle: 0, chests: 0, soulStreak: 0, soulStreakT: 0, freezeT: 0, magnetAll: 0,
    dead: false, deadT: 0, won: false, leaving: 0, breakTimer: 30, regenAcc: 0, lowHpBeat: 0,
    bestHit: 0, dmgDealt: 0, bossKills: 0, elitesKilled: 0, hintT: 0, hints: [], unlocksThisRun: [],
  };
  G.player = {
    x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0, r: 17, hp: ch.hp, inv: 0, dashT: 0, dashCd: 0, dashBuf: 0, dashDx: 1, dashDy: 0,
    face: 1, look: 0, aim: 0, moving: false, blinkT: 2, blink: false, lean: 0, sq: 0, hurtT: 0, walkT: 0, stepT: 0,
  };
  addWeapon(ch.weapon, true);
  computeStats();
  G.player.hp = G.stats.maxHp;
  loadChapter(0);
  if (!Save.data.seenTutorial) G.hints = [
    { t: 0.5, text: '{move} to move', sub: 'Your light is all that keeps the dark away' },
    { t: 6, text: 'Your weapons fire on their own', sub: Save.data.settings.aim === 'auto' ? 'They lock onto the nearest foe. Just move and dodge' : '{aim}' },
    { t: 13, text: '{dash} to dash', sub: 'You cannot be hurt while dashing' },
    { t: 20, text: 'Gather souls to grow stronger', sub: 'Coins buy relics from the merchant between chapters' },
  ];
}

function computeStats() {
  const ch = CHARACTERS[G.charId], m = ch.mods || {}, rl = k => G.relics[k] || 0;
  const old = G.stats;
  const s = {
    maxHp: ch.hp + metaRank('vigor') * 10 + rl('heart') * 20 + (G.bonusHp || 0),
    speed: ch.speed * (1 + (m.speed || 0) + rl('wings') * 0.07 + metaRank('swift') * 0.04),
    might: 1 + (m.might || 0) + metaRank('might') * 0.05 + rl('blackcandle') * 0.10,
    cdMul: (1 - (m.cdr || 0)) * (1 - metaRank('haste') * 0.03) * Math.pow(0.93, rl('watch')),
    area: 1 + (m.area || 0) + rl('moon') * 0.10,
    amount: rl('eyes'),
    magnet: 130 * (1 + (m.magnet || 0) + rl('dust') * 0.30 + metaRank('reach') * 0.15),
    armor: (m.armor || 0) + rl('veil') + metaRank('ward'),
    regen: rl('tooth') * 0.5,
    crit: 0.05 + rl('nail') * 0.06,
    luck: 1 + rl('foot') * 0.12,
    greed: (1 + rl('foot') * 0.12 + metaRank('greed') * 0.10) * (G.hard ? HARD.coins : 1),
    growth: 1 + metaRank('insight') * 0.08,
    dur: 1 + rl('sandglass') * 0.12,
    pspeed: 1 + rl('sandglass') * 0.12,
    knock: 1 + (m.knock || 0),
    range: 1 + (m.range || 0) + rl('lens') * 0.12 + metaRank('sight') * 0.05,
  };
  s.melee = 1 + (s.range - 1) * 0.5;
  if (old && s.maxHp > old.maxHp) G.player.hp += s.maxHp - old.maxHp;
  G.stats = s;
  if (G.player) G.player.hp = Math.min(G.player.hp, s.maxHp);
}

/* ------------------------------ CHAPTERS ------------------------------ */
function endlessDef(cycle) {
  const N = CHAPTERS.length, base = CHAPTERS[cycle % N];
  const pool = [];
  for (let i = 0; i <= Math.min(N - 1, cycle); i++) for (const p of CHAPTERS[(cycle - i + N * 20) % N].pool) pool.push([p[0], 0, p[2] * (i === 0 ? 1 : 0.45)]);
  return { name: base.name, num: '∞', biome: base.biome, boss: base.boss, bossAt: 300, w: 3600, h: 2600, lines: base.lines,
    hp: 1, dmg: 1, rate: [2.0, 5.2], max: [80, 200], pool, events: base.events.filter(e => e[1] !== 'banner').map(e => [e[0] * 300 / base.bossAt, e[1], e[2], e[3]]) };
}
function loadChapter(i) {
  G.chapter = i;
  const C = G.mode === 'endless' ? endlessDef(i) : CHAPTERS[i];
  G.chapterDef = C;
  G.time = 0; G.evIdx = 0; G.spawnAcc = 0; G.leaving = false; G.boss = null; G.bossSpawned = false; G.bossDead = false; G.door = null;
  G.enemies.length = 0; G.proj.length = 0; G.ebul.length = 0; G.effects.length = 0; G.tele.length = 0; G.zones.length = 0; G.hazards.length = 0;
  G.pickups.length = 0;
  G.w = C.w; G.h = C.h;
  Grid.reset(C.w, C.h);
  G.floor = WorldArt.bakeFloor(C.biome, C.w, C.h);
  // props: solid obstacles + breakables
  G.props = [];
  const B = BIOMES[C.biome];
  const tryPlace = (kind, minD) => {
    for (let k = 0; k < 30; k++) {
      const x = R(120, C.w - 120), y = R(140, C.h - 100);
      if (dist2(x, y, C.w / 2, C.h / 2) < 380 * 380) continue;
      let ok = true;
      for (const p of G.props) if (dist2(x, y, p.x, p.y) < minD * minD) { ok = false; break; }
      if (!ok) continue;
      const d = PROP_DEF[kind];
      const p = { kind, x, y, r: d.r, solid: !d.hp, hp: d.hp || 0, tilt: R(-0.12, 0.12), hit: 0, light: d.light || 0, seed: R(100) };
      G.props.push(p); return p;
    }
    return null;
  };
  const nSolid = Math.round(C.w * C.h / 230000);
  for (let k = 0; k < nSolid; k++) tryPlace(pick(B.props), 220);
  for (let k = 0; k < 16; k++) tryPlace(pick(B.breakables), 160);
  const p = G.player;
  p.x = p.ox = C.w / 2; p.y = p.oy = C.h / 2; p.vx = p.vy = 0;
  G.cam.x = G.cam.ox = p.x; G.cam.y = G.cam.oy = p.y;
  G.lightR = 1;
}

/* ------------------------------ WEAPONS ------------------------------ */
function weaponStats(id, lvl) {
  const d = WEAPONS[id], s = Object.assign({}, d.base);
  for (let i = 0; i < lvl - 1; i++) d.lv[i][1](s);
  return s;
}
function addWeapon(id, silent) {
  const w = G.weapons.find(w => w.id === id);
  if (w) { if (w.lvl < 6) { w.lvl++; w.s = weaponStats(id, w.lvl); } return; }
  G.weapons.push({ id, lvl: 1, s: weaponStats(id, 1), cd: 0.3, t: 0, ang: 0, acc: 0 });
}
function addRelic(id) { G.relics[id] = (G.relics[id] || 0) + 1; if (id === 'heart') G.player.hp += 0; computeStats(); }

/* ----------------------------- UPGRADES ----------------------------- */
function weaponUnlocked(id) { const u = WEAPONS[id].unlock; return !u || Save.data.weaponsUnlocked[u]; }
// In Chapter I of the campaign, the chosen character's own weapon (Ember Bolt for Wick,
// Moth Swarm for Moth, ...) is drafted far more often so each light finds its feet.
const SIGNATURE_BOOST = 3;
function signatureBoost(id) {
  const ch = CHARACTERS[G.charId];
  return G.mode === 'campaign' && G.chapter === 0 && ch && ch.weapon === id ? SIGNATURE_BOOST : 1;
}
function upgradeOptions() {
  const opts = [];
  for (const w of G.weapons) if (w.lvl < 6) opts.push({ kind: 'weapon', id: w.id, lvl: w.lvl + 1, weight: 10 * signatureBoost(w.id) });
  if (G.weapons.length < 6) for (const id of WEAPON_ORDER) if (weaponUnlocked(id) && !G.weapons.find(w => w.id === id)) opts.push({ kind: 'weapon', id, lvl: 1, weight: 6 });
  const owned = Object.keys(G.relics).length;
  for (const id of RELIC_ORDER) {
    const l = G.relics[id] || 0;
    if (l >= RELICS[id].max) continue;
    if (!l && owned >= 6) continue;
    opts.push({ kind: 'relic', id, lvl: l + 1, weight: l ? 8 : 5 });
  }
  return opts;
}
function rollChoices(n) {
  let opts = upgradeOptions(); const out = [];
  while (out.length < n && opts.length) {
    const o = weighted(opts, x => x.weight);
    out.push(o); opts = opts.filter(x => x !== o);
  }
  // when everything is maxed: offer consolation
  if (!out.length) { out.push({ kind: 'gift', id: 'heal' }); out.push({ kind: 'gift', id: 'coins' }); }
  return out;
}
function applyChoice(o) {
  if (o.kind === 'weapon') addWeapon(o.id);
  else if (o.kind === 'relic') { addRelic(o.id); if (o.id === 'heart') healPlayer(20, true); }
  else if (o.id === 'heal') healPlayer(40);
  else if (o.id === 'coins') addCoins(25);
}
function choiceInfo(o) {
  if (o.kind === 'weapon') {
    const d = WEAPONS[o.id];
    const rg = d.base.range || d.base.reach;
    return { name: d.name, icon: o.id, tag: o.lvl === 1 ? 'NEW WEAPON' : 'LEVEL ' + o.lvl, desc: o.lvl === 1 ? d.desc + (rg && o.id !== 'scythe' ? ' Range ' + rg + '.' : '') : d.lv[o.lvl - 2][0], color: P.flame };
  }
  if (o.kind === 'relic') {
    const d = RELICS[o.id];
    return { name: d.name, icon: d.icon, tag: o.lvl === 1 ? 'NEW RELIC' : 'RELIC ' + o.lvl + '/' + d.max, desc: d.desc, color: P.lilac };
  }
  return o.id === 'heal' ? { name: 'Warm Wax', icon: 'heal', tag: 'GIFT', desc: 'Heal 40 health.', color: P.rose } : { name: 'Grave Coins', icon: 'coin', tag: 'GIFT', desc: '+25 coins.', color: P.gold };
}

/* ------------------------------ PLAYER ------------------------------ */
function healPlayer(n, silent) {
  const p = G.player, before = p.hp;
  p.hp = Math.min(G.stats.maxHp, p.hp + n);
  const got = Math.round(p.hp - before);
  if (got > 0 && !silent) { FX.text(p.x, p.y - 50, '+' + got, P.rose, 30); Sound.play('heal'); FX.burst(p.x, p.y, 10, { col: P.rose, spd: 160, life: 0.6, size: 4, up: 60 }); }
}
function addCoins(n) { G.coins += n; G.coinsEarned += n; }
function hurtPlayer(dmg, sx, sy) {
  const p = G.player;
  if (G.dead || G.won || p.inv > 0 || p.dashT > 0 || DEBUG.god) return false;
  const d = Math.max(1, Math.round(Math.max(dmg * 0.3, dmg - G.stats.armor)));
  p.hp -= d; p.inv = 0.65; p.hurtT = 0.3; pressureHit();
  G.hurtFlash = 1; G.trauma = Math.min(1, G.trauma + 0.45); G.hitstop = Math.max(G.hitstop, 0.07);
  Sound.play('hurt'); Input.rumble(0.45, 0.8, 170);
  FX.text(p.x, p.y - 44, '-' + d, P.danger, 34, true);
  FX.burst(p.x, p.y - 10, 14, { col: P.wax, spd: 260, life: 0.5, size: 4, grav: 600 });
  // shove nearby enemies away for breathing room
  Grid.query(p.x, p.y, 150, e => { const a = angTo(p.x, p.y, e.x, e.y); e.kx += Math.cos(a) * 380; e.ky += Math.sin(a) * 380; });
  if (p.hp <= 0) {
    if (G.reviveLeft > 0) {
      G.reviveLeft--; p.hp = Math.round(G.stats.maxHp * 0.5); p.inv = 2.5;
      FX.banner('RELIT', 'The Second Wick catches', P.flame); Input.rumble(0.6, 0.9, 400);
      FX.ring(p.x, p.y, 20, 420, 0.6, P.flame, 14);
      G.flash = 0.8; G.flashCol = '#ffd27a';
      for (const e of G.enemies) if (dist2(e.x, e.y, p.x, p.y) < 420 * 420) damageEnemy(e, 999 * chapterDef().hp, p.x, p.y, 600, { noCrit: true });
      Sound.play('levelup');
    } else {
      p.hp = 0; G.dead = true; G.deadT = 0; RunSave.clear(); // a death ends the run for good
      Input.rumble(1, 1, 700); G.slow = 0.25; G.slowT = 1.8;
      Sound.play('gameOver'); Music.set('none');
      FX.burst(p.x, p.y - 20, 40, { col: P.wax, spd: 380, life: 1, size: 5, grav: 400 });
      FX.smoke(p.x, p.y - 40, 12);
    }
  }
  return true;
}

function updatePlayer(dt) {
  const p = G.player, s = G.stats;
  p.ox = p.x; p.oy = p.y;
  if (p.inv > 0) p.inv -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.dashBuf > 0) p.dashBuf -= dt;
  p.blinkT -= dt; if (p.blinkT <= 0) { p.blink = !p.blink; p.blinkT = p.blink ? 0.12 : R(2, 4.5); }
  const [mx, my] = Input.move();
  p.moving = Math.abs(mx) + Math.abs(my) > 0.05;
  if (p.dashBuf > 0 && p.dashCd <= 0 && p.dashT <= 0) {
    let dx = mx, dy = my;
    if (!p.moving) { dx = Math.cos(p.aim); dy = Math.sin(p.aim); }
    const l = Math.hypot(dx, dy) || 1; p.dashDx = dx / l; p.dashDy = dy / l;
    p.dashT = 0.17; p.dashCd = 1.25; p.dashBuf = 0; p.sq = 0.35;
    Sound.play('dash');
    FX.burst(p.x, p.y + 10, 10, { col: P.fog, spd: 140, life: 0.4, size: 5, dir: Math.atan2(-p.dashDy, -p.dashDx), spread: 1.2 });
  }
  if (p.dashT > 0) {
    p.dashT -= dt;
    const sp = 1100;
    p.vx = p.dashDx * sp; p.vy = p.dashDy * sp;
    if (G.afterimages.length < 12 && Math.floor(p.dashT * 120) % 2 === 0) G.afterimages.push({ x: p.x, y: p.y, life: 0.25, t: 0, face: p.face });
    if (p.dashT <= 0) { p.vx *= 0.35; p.vy *= 0.35; }
  } else {
    const tx = mx * s.speed, ty = my * s.speed;
    // snappy acceleration; reversing is stronger
    const dot = p.vx * tx + p.vy * ty;
    const rate = (p.moving ? (dot < 0 ? 2.2 : 1) * s.speed / 0.075 : s.speed / 0.055) * dt;
    const dx = tx - p.vx, dy = ty - p.vy, dl = Math.hypot(dx, dy);
    if (dl <= rate) { p.vx = tx; p.vy = ty; } else { p.vx += dx / dl * rate; p.vy += dy / dl * rate; }
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
  // obstacles: push out per circle (slides along)
  for (const o of G.props) {
    if (!o.solid) continue;
    const rr = o.r + p.r, dx = p.x - o.x, dy = p.y - o.y, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr && d2 > 0.0001) { const d = Math.sqrt(d2); p.x = o.x + dx / d * rr; p.y = o.y + dy / d * rr; }
  }
  p.x = clamp(p.x, p.r + 10, G.w - p.r - 10); p.y = clamp(p.y, p.r + 30, G.h - p.r - 10);
  if (Math.abs(p.vx) > 20) p.face = p.vx > 0 ? 1 : -1;
  p.lean = lerp(p.lean, clamp(p.vx / s.speed, -1, 1), 0.2);
  p.sq *= 0.85;
  if (p.moving && p.dashT <= 0) {
    p.walkT += dt; p.stepT -= dt;
    if (p.stepT <= 0) { p.stepT = 0.22; FX.dust(p.x, p.y + 18); }
  }
  // regen
  if (s.regen > 0 && p.hp < s.maxHp && !G.dead) { G.regenAcc += s.regen * dt; if (G.regenAcc >= 1) { const n = Math.floor(G.regenAcc); G.regenAcc -= n; p.hp = Math.min(s.maxHp, p.hp + n); } }
  // low health heartbeat
  if (p.hp / s.maxHp < 0.3 && !G.dead) { G.lowHpBeat -= dt; if (G.lowHpBeat <= 0) { G.lowHpBeat = 0.9; Sound.play('heartbeat'); } }
}

// aim: mouse (when used recently), right stick, or nearest enemy
function updateAim() {
  const p = G.player, set = Save.data.settings;
  const now = performance.now() / 1000;
  const gp = Input.gp;
  if (gp.connected && Math.hypot(gp.rx, gp.ry) > 0.35) { p.aim = Math.atan2(gp.ry, gp.rx); p.aimMode = 'stick'; return; }
  const useMouse = !Input.usingTouch() && (set.aim === 'mouse' || (set.aim === 'hybrid' && now - Input.mouse.lastMove < 2.5 && Input.lastDevice !== 'pad'));
  if (useMouse) {
    const Z = ZOOM, sx = W / 2 + (p.x - G.cam.x) * Z, sy = H / 2 + (p.y - G.cam.y - 12) * Z;
    p.aim = Math.atan2(Input.mouse.y - sy, Input.mouse.x - sx); p.aimMode = 'mouse';
  } else {
    const t = nearestEnemy(p.x, p.y, 900);
    if (t) p.aim = angTo(p.x, p.y, t.x, t.y); else if (p.moving) p.aim = Math.atan2(p.vy, p.vx);
    p.aimMode = 'auto';
  }
  p.look = p.aim;
}

function nearestEnemy(x, y, maxD, exclude) {
  let best = null, bd = maxD * maxD;
  for (const e of G.enemies) { if (e.dead || e.phaseOut || (exclude && exclude.includes(e))) continue; const d = dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
  if (G.boss && !G.boss.dead && !(exclude && exclude.includes(G.boss))) { const d = dist2(x, y, G.boss.x, G.boss.y) - G.boss.r * G.boss.r; if (d < bd) best = G.boss; }
  return best;
}

/* ------------------------------ SPAWNING ------------------------------ */
function spawnPos(minD, maxD) {
  const p = G.player;
  for (let k = 0; k < 20; k++) {
    const a = R(TAU), d = R(minD, maxD);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (x < 40 || y < 40 || x > G.w - 40 || y > G.h - 40) continue;
    let bad = false; for (const o of G.props) if (o.solid && dist2(x, y, o.x, o.y) < (o.r + 30) * (o.r + 30)) { bad = true; break; }
    if (!bad) return [x, y];
  }
  return [clamp(p.x + R(-1, 1) * maxD, 60, G.w - 60), clamp(p.y + R(-1, 1) * maxD, 60, G.h - 60)];
}
// Dread: the stronger your build (every weapon level and relic stack), the harder the dead push back
/* ---- build strength: a rough damage-per-second estimate of the current loadout ----
   Counts every weapon at its real stats with might, cooldowns, crits, area, extra
   projectiles and duration, assuming a typical crowd. Only ratios matter. */
function weaponDPS(w, S) {
  const s = w.s, n = k => (s.count || 1) + (k ? S.amount : 0), cd = v => v * S.cdMul, ar = S.area;
  switch (w.id) {
    case 'ember': return s.dmg * n(1) * (1 + 0.6 * Math.min(4, s.pierce - 1)) * (s.size > 1 ? 1.15 : 1) / cd(s.cd);
    case 'moths': return s.dmg * n(1) * 0.75 / s.hitCd * (1 + (s.spin - 3) * 0.15) * Math.sqrt(s.radius / 100);
    case 'scythe': return s.dmg * 3.2 * (1 + s.back * 0.8) * ar * Math.sqrt(S.melee * s.range / 170) / cd(s.cd);
    case 'wail': return s.dmg * 3.5 * Math.pow(s.radius * ar * S.melee / 240, 1.6) / cd(s.cd);
    case 'hexcandle': return s.dmg * n(1) * 2.4 * Math.pow(s.radius * ar / 100, 1.6) / cd(s.cd);
    case 'thorns': return s.dmg * s.chains * (s.twice ? 2 : 1) * 0.85 / cd(s.cd);
    case 'crows': return s.dmg * n(1) * 1.1 / cd(s.cd);
    case 'needles': return s.dmg * n(1) * 1.4 * Math.pow(s.radius * ar / 55, 1.4) / cd(s.cd);
    case 'ichor': return s.dmg / s.tick * Math.min(6, s.dur * S.dur / s.every) * 0.35 * Math.pow(s.radius * ar / 42, 1.4);
    case 'bell': return s.dmg * s.count * 6 * Math.pow(s.radius * ar / 165, 1.6) / cd(s.cd);
  }
  return 0;
}
function buildDPS() {
  const S = G.stats; let d = 0;
  for (const w of G.weapons) d += weaponDPS(w, S);
  return d * S.might * (1 + S.crit) * Math.sqrt(S.range);
}
function playerPower() { let n = 0; for (const w of G.weapons) n += w.lvl; for (const k in G.relics) n += G.relics[k]; return n; }
function dread() { return Math.max(0, playerPower() - 1); }
// enemy health and damage before the player-strength factor
function baseDifficulty() {
  const C = chapterDef(), tt = clamp(G.time / C.bossAt, 0, 1), D = dread();
  let hp = C.hp * (1 + 0.55 * tt) * (1 + 0.012 * D), dmg = C.dmg * (1 + 0.25 * tt) * (1 + 0.005 * D);
  if (G.mode === 'endless') {
    const mins = G.total / 60;
    hp = Math.pow(1.13, mins) * (1 + mins * 0.35) * (1 + 0.008 * D); dmg = (1 + mins * 0.11) * (1 + 0.004 * D);
  }
  if (G.hard) { hp *= HARD.hp; dmg *= HARD.dmg; }
  return { hp, dmg, tt, D };
}
/* ---- Overpower: keeps the dead matched to the player's CURRENT stats ----
   Compares the build's damage output to the health enemies already have. Once the
   build outgrows the chapter (past a grace threshold that is generous in Chapter I),
   enemies gain health, damage, numbers and speed to close the gap. A long stretch
   without being hurt adds "pressure" on top. Recomputed each second, eased in. */
const OVER_REF = [620, 520, 330, 320, 360, 500, 600, 680];
const OVER_TUNE = { hp: 0.9, ref: 1, rate: 0.15, rateMax: 1.35, max: 0.1, maxMax: 1.25, dmg: 0.2 };
function overTarget() {
  const b = baseDifficulty(), K = buildDPS() / b.hp;
  const ref = G.mode === 'endless' ? 260 : OVER_REF[Math.min(G.chapter, OVER_REF.length - 1)];
  return Math.max(1, K / (ref * OVER_TUNE.ref));
}
function updateOver(dt) {
  G.overT = (G.overT || 0) - dt;
  if (G.overT <= 0) { G.overT = 1; G.overGoal = overTarget(); }
  G.over = G.over || 1;
  G.over += ((G.overGoal || 1) - G.over) * Math.min(1, dt * 0.25);
  // pressure: keeps climbing while nothing touches you (never in Chapters I and II).
  // Every hit you take bleeds some of it off, so it settles where you start getting hurt.
  G.calmT = (G.calmT || 0) + dt;
  G.pressure = G.pressure || 0;
  if ((G.mode === 'endless' ? G.total > 300 : G.chapter >= 2) && G.calmT > 20 && !G.boss) {
    const was = G.pressure;
    G.pressure = Math.min(4, G.pressure + dt / 40);
    if (was < 1 && G.pressure >= 1 && !G.pressureWarned) { G.pressureWarned = true; FX.banner('', 'The dark grows bolder while your flame stays untouched', P.lilac, true); Sound.play('whisper'); }
  }
}
function pressureHit() { G.calmT = 0; G.pressure = (G.pressure || 0) * 0.85; }
function difficulty() {
  const d = baseDifficulty(), o = G.over || 1, pr = G.pressure || 0;
  d.over = o; d.pressure = pr;
  d.hp *= Math.pow(o, OVER_TUNE.hp) * (1 + 0.3 * pr);
  d.dmg *= Math.pow(o, OVER_TUNE.dmg) * defenseFactor() * (1 + 0.1 * pr);
  d.rate = Math.min(OVER_TUNE.rateMax, 1 + OVER_TUNE.rate * (o - 1)) * Math.min(2, 1 + 0.25 * pr);
  d.max = Math.min(OVER_TUNE.maxMax, 1 + OVER_TUNE.max * (o - 1)) * (1 + 0.15 * pr);
  d.spd = Math.min(1.22, 1 + 0.05 * (o - 1)) * (1 + 0.05 * Math.min(2, pr));
  return d;
}
// enemies hit harder when the player is far tougher than the chapter expects
function defenseFactor() {
  const S = G.stats, exp = 100 + 14 * (G.mode === 'endless' ? Math.min(7, G.total / 240) : G.chapter);
  const tough = (S.maxHp / exp) * (1 + S.regen * 0.06) * (1 + S.armor * 0.06);
  return Math.max(1, Math.pow(tough, 0.4));
}
// what the HUD shows as Dread: power count plus how far the dead have risen to meet you
function dreadShown() { return dread() + Math.round(((G.over || 1) - 1) * 25 + (G.pressure || 0) * 10); }
function spawnEnemy(type, x, y, opts) {
  const d = ENEMIES[type], df = difficulty(), elite = opts && opts.elite;
  const e = {
    id: _eid++, type, def: d, x, y, ox: x, oy: y, vx: 0, vy: 0, kx: 0, ky: 0,
    r: d.r * (elite ? 1.55 : 1), hp: d.hp * df.hp * (elite ? 11 : 1), spd: d.spd * R(0.92, 1.08) * df.spd * (G.hard ? HARD.spd : 1) * (elite ? 0.9 : 1),
    dmg: d.dmg * df.dmg * (elite ? 1.4 : 1), elite: !!elite, flash: 0, seed: R(100), st: R(0.5, 2.5), state: 'move', face: 1, look: 0,
    charge: 0, spawnT: 0, sq: 0, dead: false, blink: false, blinkT: R(1, 4), phase: 'in', fuse: 0, hitCd: 0, wob: R(TAU), frozen: 0,
  };
  e.maxHp = e.hp;
  // overpowered builds meet dead that shrug off knockback
  e.kres = 1 / (1 + 0.25 * (df.over - 1) + 0.3 * df.pressure);
  G.enemies.push(e);
  if (elite) { FX.banner('', 'An elite ' + d.name + ' approaches', P.danger, true); Sound.play('spawnElite'); }
  return e;
}
/* ---- affixes: variants that make the dead more varied as the descent goes on ---- */
const AFFIXES = {
  swift: { name: 'Swift', desc: 'faster than the rest', col: '#62cdb4' },
  hulking: { name: 'Hulking', desc: 'huge and hard to kill', col: '#ffa63d' },
  warded: { name: 'Warded', desc: 'a ward soaks up the first hits', col: '#8fe8ff' },
  splitting: { name: 'Splitting', desc: 'splits in two when it dies', col: '#b4cc5a' },
  vengeful: { name: 'Vengeful', desc: 'bursts into thorns when it dies', col: '#ff2d55' },
  gilded: { name: 'Gilded', desc: 'drops a pile of coins', col: '#ffcf4d' },
};
const AFFIX_ORDER = Object.keys(AFFIXES);
function rollAffix(e) {
  if (e.elite || e.def.xp === 0) return;
  const C = chapterDef(), tt = clamp(G.time / C.bossAt, 0, 1);
  const chance = G.mode === 'endless' ? Math.min(0.3, 0.04 + G.total / 3000) : Math.min(0.3, (G.chapter ? 0.025 + G.chapter * 0.03 : 0.012) + tt * 0.04);
  if (RNG.g() >= chance * (G.hard ? 1.3 : 1)) return;
  const unlockedN = G.mode === 'endless' ? 6 : Math.min(6, 2 + G.chapter);
  applyAffix(e, AFFIX_ORDER[RI(0, unlockedN - 1)]);
}
function applyAffix(e, a) {
  e.affix = a;
  if (a === 'swift') { e.spd *= 1.45; e.hp *= 0.8; }
  else if (a === 'hulking') { e.r *= 1.4; e.hp *= 2.6; e.dmg *= 1.3; e.spd *= 0.85; }
  else if (a === 'warded') { e.ward = e.hp * 0.9; e.wardMax = e.ward; }
  else if (a === 'gilded') { e.hp *= 1.3; }
  e.maxHp = e.hp;
  G.seenAffix = G.seenAffix || {};
  if (!G.seenAffix[a]) { G.seenAffix[a] = true; FX.banner('', AFFIXES[a].name + ' dead: ' + AFFIXES[a].desc, AFFIXES[a].col, true); }
}
function spawnTick(dt) {
  const C = chapterDef(), df = difficulty();
  // scripted events
  while (G.evIdx < C.events.length && G.time >= C.events[G.evIdx][0]) {
    const ev = C.events[G.evIdx++];
    const kind = ev[1];
    if (kind === 'banner') FX.banner('', ev[2], P.bone, true);
    else if (kind === 'story') { if (G.mode !== 'endless') { FX.banner('', ev[2], P.lilac, true); Sound.play('whisper'); } }
    else if (kind === 'elite') { const [x, y] = spawnPos(700, 900); spawnEnemy(ev[2], x, y, { elite: true }); }
    else if (kind === 'ring') {
      const n = Math.round(ev[3] * (G.hard ? 1.2 : 1)), p = G.player;
      for (let i = 0; i < n; i++) { const a = i / n * TAU, x = clamp(p.x + Math.cos(a) * 640, 40, G.w - 40), y = clamp(p.y + Math.sin(a) * 640, 40, G.h - 40); rollAffix(spawnEnemy(ev[2], x, y)); }
      FX.banner('', 'They are closing in!', P.danger, true); Sound.play('warn');
    } else if (kind === 'swarm') {
      const n = Math.round(ev[3] * (G.hard ? 1.2 : 1)), a0 = R(TAU), p = G.player;
      for (let i = 0; i < n; i++) { const a = a0 + R(-0.35, 0.35), d = R(820, 1100); rollAffix(spawnEnemy(ev[2], clamp(p.x + Math.cos(a) * d, 40, G.w - 40), clamp(p.y + Math.sin(a) * d, 40, G.h - 40))); }
      FX.banner('', 'A swarm stirs in the dark...', P.danger, true); Sound.play('warn');
    }
  }
  if (G.time >= C.bossAt && !G.bossSpawned) spawnBoss(C.boss);
  let rate = lerp(C.rate[0], C.rate[1], df.tt) * (1 + 0.004 * df.D) * df.rate * (G.hard ? HARD.rate : 1) * (G.boss ? 0.3 : 1) * (G.bossDead ? 0 : 1);
  if (G.mode === 'endless') rate = (2 + Math.min(5, G.total / 120)) * df.rate * (G.hard ? HARD.rate : 1) * (G.boss ? 0.4 : 1);
  const maxA = Math.min(300, (G.mode === 'endless' ? Math.min(240, 90 + G.total / 6) : lerp(C.max[0], C.max[1], df.tt)) * df.max);
  G.spawnAcc += rate * dt;
  while (G.spawnAcc >= 1) {
    G.spawnAcc -= 1;
    if (G.enemies.length >= maxA) continue;
    const avail = C.pool.filter(pp => G.time >= pp[1]);
    const ty = weighted(avail, pp => pp[2])[0];
    const [x, y] = spawnPos(1000, 1250);
    // pack enemies come in threes
    const n = ENEMIES[ty].ai === 'pack' ? 3 : 1;
    for (let i = 0; i < n; i++) rollAffix(spawnEnemy(ty, x + R(-40, 40), y + R(-40, 40)));
  }
  // breakables regrow
  G.breakTimer -= dt;
  if (G.breakTimer <= 0) {
    G.breakTimer = 25;
    if (G.props.filter(p => !p.solid).length < 14) {
      const [x, y] = spawnPos(700, 1100), B = BIOMES[C.biome], k = pick(B.breakables), d = PROP_DEF[k];
      G.props.push({ kind: k, x, y, r: d.r, solid: false, hp: 1, tilt: R(-0.1, 0.1), hit: 0, light: d.light || 0, seed: R(100) });
    }
  }
}

/* ------------------------------ ENEMY AI ------------------------------ */
function enemyShoot(e, ang, spd, kind, dmg) {
  const s = spd * (G.hard ? HARD.bspd : 1);
  G.ebul.push({ x: e.x, y: e.y, ox: e.x, oy: e.y, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, r: kind === 'needle' ? 7 : kind === 'note' ? 10 : 9, dmg: dmg, life: 6, kind: kind || 'orb', rot: ang, t: 0, acc: 0, turn: 0 });
}
function updateEnemies(dt) {
  const p = G.player, df = difficulty();
  Grid.clear();
  for (const e of G.enemies) Grid.insert(e);
  const frozen = G.freezeT > 0;
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    if (e.dead) { G.enemies.splice(i, 1); continue; }
    e.ox = e.x; e.oy = e.y;
    if (e.flash > 0) e.flash -= dt;
    e.spawnT = Math.min(1, e.spawnT + dt * 2.5);
    e.blinkT -= dt; if (e.blinkT <= 0) { e.blink = !e.blink; e.blinkT = e.blink ? 0.12 : R(1.5, 4); }
    e.sq *= 0.88;
    if (e.hitCd > 0) e.hitCd -= dt;
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist;
    e.look = Math.atan2(dy, dx);
    let mvx = ux, mvy = uy, sp = e.spd;
    if (frozen || e.frozen > 0) { e.frozen -= dt; sp = 0; mvx = mvy = 0; }
    else {
      e.st -= dt;
      switch (e.def.ai) {
        case 'swarm': { const w = Math.sin(G.total * 6 + e.seed) * 0.6; mvx = ux * Math.cos(w) - uy * Math.sin(w); mvy = ux * Math.sin(w) + uy * Math.cos(w); break; }
        case 'shooter': case 'choir': case 'turret': {
          const rng = e.def.range;
          if (e.def.ai === 'turret') sp *= dist > rng ? 1 : 0;
          else if (dist < rng * 0.7) { mvx = -ux; mvy = -uy; sp *= 0.8; } else if (dist < rng) { mvx = -uy * (e.seed > 50 ? 1 : -1); mvy = ux * (e.seed > 50 ? 1 : -1); sp *= 0.6; }
          if (dist < rng + 100 && e.st <= 0 && e.state !== 'charge') { e.state = 'charge'; e.st = 0.7; e.charge = 0.01; Sound.play('warn'); }
          if (e.state === 'charge') {
            e.charge = Math.min(1, e.charge + dt / 0.7); sp *= 0.2;
            if (e.st <= 0) {
              e.state = 'move'; e.charge = 0; e.st = e.def.fire * R(0.85, 1.2); Sound.play('enemyShoot');
              const a = e.look, bd = e.def.bdmg * df.dmg;
              if (e.def.ai === 'shooter') { enemyShoot(e, a, e.def.bspd, 'orb', bd); if (e.elite) { enemyShoot(e, a - 0.25, e.def.bspd, 'orb', bd); enemyShoot(e, a + 0.25, e.def.bspd, 'orb', bd); } }
              else if (e.def.ai === 'turret') { for (let k = -1; k <= 1; k++) enemyShoot(e, a + k * 0.28, e.def.bspd, 'needle', bd); if (e.elite) for (let k = 0; k < 8; k++) enemyShoot(e, k / 8 * TAU, e.def.bspd * 0.8, 'needle', bd); }
              else { const n = e.elite ? 9 : 5; for (let k = 0; k < n; k++) enemyShoot(e, a + (k - (n - 1) / 2) * 0.22, e.def.bspd, 'note', bd); }
              e.sq = -0.25;
            }
          }
          break;
        }
        case 'hopper': {
          if (e.state === 'move') { sp *= 0.15; if (e.st <= 0) { e.state = 'hop'; e.st = 0.42; e.hx = ux; e.hy = uy; e.sq = 0.3; } }
          else { mvx = e.hx; mvy = e.hy; sp *= 2.6; e.hopZ = Math.sin((1 - e.st / 0.42) * Math.PI) * 18; if (e.st <= 0) { e.state = 'move'; e.st = R(0.35, 0.6); e.sq = -0.3; e.hopZ = 0; } }
          break;
        }
        case 'swoop': { const w = Math.sin(G.total * 3 + e.seed) * 1.1; mvx = ux * Math.cos(w) - uy * Math.sin(w); mvy = ux * Math.sin(w) + uy * Math.cos(w); break; }
        case 'rusher': if (dist < 320) sp *= 2.5; break;
        case 'blinker': {
          if (e.state === 'move' && e.st <= 0 && dist < 900) { e.state = 'fade'; e.st = 0.55; e.phase = 'out'; Sound.play('teleport');
            const a = R(TAU); e.tx = clamp(p.x + Math.cos(a) * 140, 40, G.w - 40); e.ty = clamp(p.y + Math.sin(a) * 140, 40, G.h - 40);
            addTele({ kind: 'circle', x: e.tx, y: e.ty, r: 40, dur: 0.55, soft: true }); }
          if (e.state === 'fade') { sp = 0; if (e.st <= 0) { e.x = e.ox = e.tx; e.y = e.oy = e.ty; e.state = 'move'; e.phase = 'in'; e.st = R(3.5, 5); e.sq = 0.4; FX.smoke(e.x, e.y, 4); } }
          break;
        }
        case 'bomber': {
          if (e.fuse > 0) { e.fuse -= dt; sp *= 0.25; if (e.fuse <= 0) { bloatBlast(e); continue; } }
          else if (dist < 110) { e.fuse = 0.85; Sound.play('warn'); addTele({ kind: 'circle', x: e.x, y: e.y, r: 120 * (e.elite ? 1.4 : 1), dur: 0.85, follow: e }); }
          break;
        }
        case 'dasher': case 'lunger': {
          const isL = e.def.ai === 'lunger';
          if (e.state === 'move' && e.st <= 0 && dist < (isL ? 380 : 520)) { e.state = 'wind'; e.st = isL ? 0.45 : 0.6; e.da = e.look; e.charge = 0.01;
            addTele({ kind: 'line', x: e.x, y: e.y, ang: e.da, len: isL ? 330 : 470, w: e.r * 1.6, dur: e.st, follow: e }); }
          if (e.state === 'wind') { sp = 0; e.charge = 1; if (e.st <= 0) { e.state = 'dash'; e.st = isL ? 0.3 : 0.38; e.lunging = true; e.sq = 0.4; } }
          else if (e.state === 'dash') { mvx = Math.cos(e.da); mvy = Math.sin(e.da); sp = e.spd * (isL ? 11 : 10); if (e.st <= 0) { e.state = 'move'; e.st = R(1.6, 2.6); e.lunging = false; e.charge = 0; } }
          break;
        }
        case 'phaser': {
          if (e.st <= 0) { e.phase = e.phase === 'in' ? 'out' : 'in'; e.st = e.phase === 'out' ? 1.1 : R(1.8, 2.6); }
          e.phaseOut = e.phase === 'out'; if (e.phaseOut) sp *= 1.5;
          break;
        }
        case 'pack': { const w = Math.sin(G.total * 2 + e.seed) * 0.5; mvx = ux * Math.cos(w) - uy * Math.sin(w); mvy = ux * Math.sin(w) + uy * Math.cos(w); break; }
        case 'summoner': {
          if (dist < e.def.range) { mvx = -ux; mvy = -uy; sp *= 0.6; }
          if (e.st <= 0 && dist < 1000) { e.st = 5.5; e.charge = 1; Sound.play('teleport');
            const n = e.elite ? 5 : 3; for (let k = 0; k < n; k++) { const a = k / n * TAU; const m = spawnEnemy(G.chapter >= 6 || G.mode === 'endless' ? 'hound' : 'grub', e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 50); m.xpOverride = 0; }
            for (let k = 0; k < 8; k++) enemyShoot(e, k / 8 * TAU + 0.2, 160, 'orb', 10 * df.dmg); }
          e.charge *= 0.97;
          break;
        }
      }
    }
    // knockback decays
    e.kx *= Math.pow(0.0008, dt); e.ky *= Math.pow(0.0008, dt);
    const heavy = e.def.heavy || e.elite ? 0.45 : 1;
    e.vx = mvx * sp + e.kx * heavy; e.vy = mvy * sp + e.ky * heavy;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (Math.abs(mvx) > 0.1 && sp > 0) e.face = mvx > 0 ? 1 : -1;
    // separation
    Grid.query(e.x, e.y, e.r + 30, o => {
      if (o === e || o.dead) return;
      const ddx = e.x - o.x, ddy = e.y - o.y, rr = (e.r + o.r) * 0.85, d2 = ddx * ddx + ddy * ddy;
      if (d2 < rr * rr && d2 > 0.01) { const d = Math.sqrt(d2), push = (rr - d) * 0.35; e.x += ddx / d * push; e.y += ddy / d * push; }
    });
    for (const o of G.props) {
      if (!o.solid) continue;
      const rr = o.r + e.r * 0.8, ddx = e.x - o.x, ddy = e.y - o.y, d2 = ddx * ddx + ddy * ddy;
      if (d2 < rr * rr && d2 > 0.01) { const d = Math.sqrt(d2); e.x = o.x + ddx / d * rr; e.y = o.y + ddy / d * rr; }
    }
    e.x = clamp(e.x, 20, G.w - 20); e.y = clamp(e.y, 20, G.h - 20);
    // contact damage
    if (!e.phaseOut && e.spawnT > 0.6) {
      const rr = e.r * 0.8 + p.r;
      if (dist2(e.x, e.y, p.x, p.y) < rr * rr) { if (hurtPlayer(e.dmg, e.x, e.y)) { e.kx -= ux * 300; e.ky -= uy * 300; } }
    }
  }
}
function bloatBlast(e) {
  const r = 120 * (e.elite ? 1.4 : 1), p = G.player;
  e.hp = 0; killEnemy(e, true);
  FX.explosion(e.x, e.y, r, P.bile);
  if (dist2(e.x, e.y, p.x, p.y) < (r + p.r) * (r + p.r)) hurtPlayer(e.dmg, e.x, e.y);
  Grid.query(e.x, e.y, r, o => { if (o !== e && !o.dead && dist2(o.x, o.y, e.x, e.y) < r * r) damageEnemy(o, 40 * G.stats.might, e.x, e.y, 400, { noText: false }); });
}

/* ------------------------------ DAMAGE ------------------------------ */
function damageEnemy(e, dmg, sx, sy, knock, o) {
  if (e.dead || e.phaseOut) return false;
  o = o || {};
  let crit = false;
  if (!o.noCrit && RNG.g() < G.stats.crit) { dmg *= 2; crit = true; }
  if (e.isBoss) return damageBoss(e, dmg, crit, o);
  if (e.ward > 0) { const soak = Math.min(e.ward, dmg); e.ward -= soak; dmg -= soak; e.flash = 0.06; if (e.ward <= 0) { FX.ring(e.x, e.y, e.r, e.r * 2.4, 0.3, '#8fe8ff', 4); Sound.play('break'); } if (dmg <= 0) { if (!o.quiet) Sound.play('hit', { pitch: 1.6 }); return true; } }
  G.dmgDealt += Math.min(dmg, Math.max(0, e.hp));
  e.hp -= dmg; e.flash = 0.09; e.sq = 0.22;
  if (knock) { const a = angTo(sx, sy, e.x, e.y), k = knock * G.stats.knock * (e.kres || 1); e.kx += Math.cos(a) * k; e.ky += Math.sin(a) * k; }
  if (!o.noText && Save.data.settings.dmgNums) FX.dmgNum(e, dmg, crit);
  if (crit) Sound.play('crit'); else if (!o.quiet) Sound.play('hit');
  if (!Save.data.settings.reduceFx) FX.burst(e.x, e.y, crit ? 5 : 2, { col: e.def.blood, spd: 180, life: 0.3, size: 3 });
  if (e.hp <= 0) killEnemy(e);
  return true;
}
function killEnemy(e, silent) {
  if (e.dead) return;
  e.dead = true; G.kills++;
  Save.data.seen[e.type] = true;
  const d = e.def;
  FX.death(e);
  if (!silent) Sound.play('kill', { pitch: e.elite ? 0.6 : 1 });
  WorldArt.splat(G.floor, e.x, e.y + e.r * 0.5, e.r * (e.elite ? 1.6 : 1), SPLAT[e.type] || 'rgba(14,8,18,0.9)');
  // xp drop
  const xp = (e.xpOverride !== undefined ? e.xpOverride : d.xp) * (e.elite ? 12 : e.affix ? 2.5 : 1) * (1 + G.chapter * 0.28) * G.stats.growth;
  if (xp > 0) dropSouls(e.x, e.y, xp);
  // loot
  const L = G.stats.luck;
  if (e.elite) {
    G.elitesKilled++;
    dropPickup('chest', e.x, e.y, 1);
    for (let i = 0; i < 6; i++) dropPickup('coin', e.x, e.y, 2);
    G.trauma = Math.min(1, G.trauma + 0.5); G.hitstop = 0.08;
    Sound.play('splat');
  } else {
    if (RNG.g() < 0.024 * L) dropPickup('coin', e.x, e.y, 1);
    if (RNG.g() < 0.006 * (G.hard ? HARD.heart : 1) * L) dropPickup('heart', e.x, e.y, 25);
    if (RNG.g() < 0.0012 * L) dropPickup('magnet', e.x, e.y, 1);
    if (RNG.g() < 0.0008 * L) dropPickup(RNG.g() < 0.5 ? 'bomb' : 'freeze', e.x, e.y, 1);
  }
  // on-death behaviors
  if (e.affix === 'splitting') for (let k = 0; k < 2; k++) { const m = spawnEnemy(e.type, e.x + R(-20, 20), e.y + R(-20, 20)); m.r *= 0.72; m.hp = m.maxHp = e.maxHp * 0.35; m.spd *= 1.15; m.xpOverride = 0; m.spawnT = 0.6; m.kx = R(-320, 320); m.ky = R(-320, 320); }
  else if (e.affix === 'vengeful') { for (let k = 0; k < 8; k++) enemyShoot(e, k / 8 * TAU + R(0, 0.4), 210, 'needle', e.dmg * 0.7); Sound.play('needle'); }
  else if (e.affix === 'gilded') { for (let k = 0; k < 3; k++) dropPickup('coin', e.x, e.y, 1); FX.burst(e.x, e.y, 10, { col: P.gold, spd: 220, life: 0.5, size: 4 }); }
  if (d.ai === 'splitter') for (let k = 0; k < (e.elite ? 6 : 3); k++) { const m = spawnEnemy('minileech', e.x + R(-15, 15), e.y + R(-15, 15)); m.spawnT = 0.7; m.kx = R(-300, 300); m.ky = R(-300, 300); }
  if (d.ai === 'needler') { const n = e.elite ? 16 : 8, bd = d.bdmg * difficulty().dmg; for (let k = 0; k < n; k++) enemyShoot(e, k / n * TAU + e.seed, 210, 'needle', bd); Sound.play('needle'); }
}
function dropSouls(x, y, xp) {
  let v = Math.max(1, Math.round(xp));
  while (v > 0) {
    const piece = v >= 25 && v >= 40 ? 25 : v >= 8 ? 5 : 1;
    dropPickup('soul', x, y, piece); v -= piece;
  }
}
function dropPickup(kind, x, y, val) {
  if (kind === 'soul') {
    let n = 0; for (const p of G.pickups) if (p.kind === 'soul') n++;
    if (n > 380) { // merge into an existing faraway soul
      const t = G.pickups[RI(0, G.pickups.length - 1)];
      if (t && t.kind === 'soul') { t.val += val; return; }
    }
  }
  const a = R(TAU), sp = R(80, 220);
  G.pickups.push({ kind, x, y, ox: x, oy: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, val, mag: false, msp: 0, t: 0, seed: R(10), life: kind === 'soul' || kind === 'coin' || kind === 'chest' ? 9999 : 45 });
}
function updatePickups(dt) {
  const p = G.player, mr = G.stats.magnet;
  if (G.soulStreakT > 0) { G.soulStreakT -= dt; if (G.soulStreakT <= 0) G.soulStreak = 0; }
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const k = G.pickups[i];
    k.ox = k.x; k.oy = k.y; k.t += dt; k.life -= dt;
    if (k.life <= 0) { G.pickups.splice(i, 1); continue; }
    const d2 = dist2(k.x, k.y, p.x, p.y);
    const range = k.kind === 'chest' ? 60 : k.kind === 'heart' || k.kind === 'magnet' || k.kind === 'bomb' || k.kind === 'freeze' ? mr * 0.7 : mr;
    if (!k.mag && (d2 < range * range || (G.magnetAll > 0 && (k.kind === 'soul' || k.kind === 'coin')))) { k.mag = true; k.msp = -180; }
    if (k.mag) {
      const d = Math.sqrt(d2) || 1;
      k.msp += 2100 * dt; // starts negative: a little hop away, then a rush in
      const step = Math.min(d, k.msp * dt);
      k.x += (p.x - k.x) / d * step; k.y += (p.y - k.y) / d * step;
    } else {
      k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= Math.pow(0.02, dt); k.vy *= Math.pow(0.02, dt);
    }
    if (dist2(k.x, k.y, p.x, p.y) < (p.r + 14) * (p.r + 14) && (k.mag || k.kind === 'chest')) { collect(k); G.pickups.splice(i, 1); }
  }
  if (G.magnetAll > 0) G.magnetAll -= dt;
}
function collect(k) {
  const p = G.player;
  switch (k.kind) {
    case 'soul':
      G.xp += k.val; G.soulStreak++; G.soulStreakT = 0.55;
      Sound.play('xp', { streak: Math.floor(G.soulStreak / 2) });
      FX.sparkle(p.x, p.y - 10, k.val >= 25 ? P.rose : k.val >= 5 ? '#c08bff' : P.soul);
      while (G.xp >= G.xpNext) { G.xp -= G.xpNext; G.level++; G.xpNext = xpFor(G.level); G.levelQueue++; }
      break;
    case 'coin': addCoins(Math.round(k.val * G.stats.greed)); Sound.play('coin'); FX.sparkle(p.x, p.y - 10, P.gold); break;
    case 'heart': healPlayer(k.val); break;
    case 'magnet': G.magnetAll = 2.5; Sound.play('magnet'); FX.ring(p.x, p.y, 10, 600, 0.6, P.soul, 6); FX.banner('', 'Lodestone Skull: souls drawn in', P.soul, true); break;
    case 'bomb': {
      Sound.play('bomb'); G.flash = 1; G.flashCol = '#ffe4a8'; G.trauma = 1;
      FX.ring(p.x, p.y, 10, 1200, 0.8, P.flame, 24);
      const hw = W / 2 + 100, hh = H / 2 + 100;
      for (const e of G.enemies) if (Math.abs(e.x - p.x) < hw && Math.abs(e.y - p.y) < hh) { if (e.elite) damageEnemy(e, e.maxHp * 0.4, p.x, p.y, 500, { noCrit: true }); else damageEnemy(e, 1e9, p.x, p.y, 600, { noCrit: true, noText: true, quiet: true }); }
      if (G.boss) damageEnemy(G.boss, G.boss.maxHp * 0.04, p.x, p.y, 0, { noCrit: true });
      FX.banner('', 'Holy Fire!', P.flame, true);
      break;
    }
    case 'freeze': G.freezeT = 5; Sound.play('freeze'); G.flash = 0.6; G.flashCol = '#bfe9ff'; FX.banner('', 'The Frozen Hour: the dead stand still', P.soul, true); break;
    case 'chest': G.chestQueue.push(k.val === 3 ? 3 : 1); Sound.play('chest'); break;
  }
}
