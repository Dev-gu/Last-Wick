'use strict';
/* =========================================================================
   BOSSES, TELEGRAPHS, ENEMY BULLETS, HAZARDS.
   ========================================================================= */
function addTele(t) {
  t.t = 0; G.tele.push(t); return t;
}
// fire a bullet from an arbitrary point
function shootFrom(x, y, ang, spd, kind, dmg, extra) {
  const s = spd * (G.hard ? HARD.bspd : 1);
  const b = { x, y, ox: x, oy: y, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, r: kind === 'needle' ? 7 : kind === 'big' ? 16 : kind === 'note' ? 10 : 9, dmg, life: 7, kind: kind || 'orb', rot: ang, t: 0, acc: 0, turn: 0 };
  if (extra) Object.assign(b, extra);
  G.ebul.push(b); return b;
}
function radial(x, y, n, spd, off, kind, dmg, gap) {
  for (let i = 0; i < n; i++) {
    if (gap && i >= gap[0] && i < gap[0] + gap[1]) continue;
    shootFrom(x, y, off + i / n * TAU, spd, kind, dmg);
  }
}

function spawnBoss(id) {
  G.bossSpawned = true;
  const d = BOSSES[id], p = G.player;
  const a = R(TAU);
  const x = clamp(p.x + Math.cos(a) * 650, 150, G.w - 150), y = clamp(p.y + Math.sin(a) * 500, 150, G.h - 150);
  let hp = d.hp * (G.hard ? HARD.boss : 1) * (1 + 0.01 * dread()) * Math.pow(G.over || 1, 0.85);
  if (G.mode === 'endless') hp *= (0.5 + G.endlessCycle * 0.6) * Math.pow(1.06, G.total / 60) * 0.5;
  G.boss = {
    isBoss: true, id, def: d, x, y, ox: x, oy: y, vx: 0, vy: 0, kx: 0, ky: 0, r: d.r, hp, maxHp: hp, phase: 1,
    state: 'intro', st: 2.2, atk: -1, flash: 0, seed: R(100), mouth: 0, ring: 0, aim: 0, reach: 0, face: 1, dead: false, active: false,
    spawnT: 0, sub: 0, n: 0, dmg: d.dmg * (G.hard ? HARD.dmg : 1) * (G.mode === 'endless' ? 1 + G.total / 600 : 1) * Math.pow(G.over || 1, 0.3) * defenseFactor(), dispHp: hp,
  };
  G.bossBanner = { name: d.name, title: d.title, t: 0 };
  Sound.play('bossRoar'); Music.set('boss'); Input.rumble(0.7, 0.4, 800);
  G.trauma = 0.8;
  addTele({ kind: 'circle', x, y, r: d.r * 1.4, dur: 2.0, soft: true });
  FX.smoke(x, y, 16);
}
function damageBoss(b, dmg, crit, o) {
  if (!b.active || b.dead) return false;
  G.dmgDealt += Math.min(dmg, Math.max(0, b.hp)); b.hp -= dmg; b.flash = 0.07;
  if (!o.noText && Save.data.settings.dmgNums) FX.dmgNum(b, dmg, crit);
  if (!o.quiet) Sound.play('bossHit');
  if (b.hp <= 0) killBoss(b);
  return true;
}
function killBoss(b) {
  b.dead = true; b.hp = 0; G.bossDead = true; Input.rumble(1, 0.9, 1000); G.bossKills++; Save.data.seen[b.id] = true;
  Save.data.stats.bossKills++;
  Sound.play('bossDie'); Music.set('menu');
  G.slow = 0.2; G.slowT = 1.6; G.trauma = 1; G.flash = 1; G.flashCol = '#fff'; G.hitstop = 0.25;
  for (let k = 0; k < 6; k++) setTimeoutGame(k * 0.15, () => FX.explosion(b.x + R(-60, 60), b.y + R(-60, 40), R(80, 140), P.crimson, k % 2 ? 'explode' : null));
  FX.burst(b.x, b.y, 60, { col: P.bone, spd: 600, life: 1.2, size: 6, grav: 300, shard: true });
  FX.burst(b.x, b.y, 40, { col: P.crimson, spd: 500, life: 1, size: 5 });
  WorldArt.splat(G.floor, b.x, b.y + 30, 120, P.blood);
  G.ebul.length = 0; G.tele.length = 0; G.hazards.length = 0;
  // the rest of the dead flee
  for (const e of G.enemies) if (!e.elite) { e.dead = true; FX.death(e); }
  dropSouls(b.x, b.y, 140 * (1 + G.chapter * 0.6));
  for (let k = 0; k < 24; k++) dropPickup('coin', b.x, b.y, 1);
  dropPickup('heart', b.x, b.y, 50);
  dropPickup('chest', b.x, b.y + 40, 3);
  G.magnetAll = 3;
  FX.banner(b.def.name.toUpperCase(), b.def.last || 'has been laid to rest', P.gold);
  if (G.mode !== 'endless') {
    const last = G.chapter >= CHAPTERS.length - 1;
    setTimeoutGame(2.2, () => {
      if (last) { G.won = true; G.wonT = 0; Sound.play('victory'); }
      else { G.door = Object.assign(clearSpot(b.x, b.y - 40), { t: 0 }); FX.banner('', 'A way down has opened. Step into the light.', P.flame, true); Sound.play('wave'); }
    });
    markChapterCleared(G.chapter);
  } else {
    G.endlessCycle++;
    setTimeoutGame(3, () => { G.endlessNext = true; });
  }
}

/* --------------------------- boss update --------------------------- */
const BOSS_AI = {};
function updateBoss(dt) {
  const b = G.boss; if (!b || b.dead) return;
  const p = G.player;
  b.ox = b.x; b.oy = b.y;
  if (b.flash > 0) b.flash -= dt;
  b.dispHp = lerp(b.dispHp, b.hp, 0.06);
  b.mouth *= 0.92; b.ring *= 0.9; b.reach *= 0.94;
  b.spawnT = Math.min(1, b.spawnT + dt);
  const dx = p.x - b.x, dy = p.y - b.y, dist = Math.hypot(dx, dy) || 1;
  b.face = dx > 0 ? 1 : -1;
  b.look = Math.atan2(dy, dx * b.face);
  if (G.freezeT > 0 && b.state !== 'intro') { b.st -= dt * 0.25; return; }
  b.st -= dt;
  if (b.state === 'intro') { if (b.st <= 0) { b.active = true; b.state = 'idle'; b.st = 1.0; b.mouth = 1; } return; }
  // phases
  const frac = b.hp / b.maxHp;
  const np = b.id === 'queen' ? (frac < 0.3 ? 3 : frac < 0.65 ? 2 : 1) : (frac < 0.5 ? 2 : 1);
  if (np > b.phase) {
    b.phase = np; Sound.play('bossRoar'); G.trauma = 0.7; b.mouth = 1;
    FX.banner('', np === 3 ? 'The crown burns!' : b.def.name + ' is enraged!', P.danger, true);
    FX.ring(b.x, b.y, 20, 500, 0.7, P.danger, 12);
    radial(b.x, b.y, 24, 200, R(TAU), 'orb', b.dmg * 0.6);
  }
  const ai = BOSS_AI[b.id];
  if (b.state === 'idle') {
    // drift toward the player at a comfortable range
    const want = b.id === 'mire' ? 120 : 330;
    const sp = b.def.spd * (dist > want ? 1 : -0.5);
    b.vx = dx / dist * sp; b.vy = dy / dist * sp;
    if (b.st <= 0) {
      const list = ai.attacks(b);
      let i = RI(0, list.length - 1); if (i === b.atk && list.length > 1) i = (i + 1) % list.length;
      b.atk = i; b.state = 'atk'; b.sub = 0; b.n = 0; b.st = 0; b.cur = list[i];
    }
  } else if (b.state === 'atk') {
    b.vx *= 0.9; b.vy *= 0.9;
    const done = ai[b.cur](b, dt, dx, dy, dist);
    if (done) { b.state = 'idle'; b.st = (b.phase >= 2 ? 0.7 : 1.2) * (G.hard ? 0.8 : 1); }
  }
  b.kx *= 0.9; b.ky *= 0.9;
  b.x += (b.vx + b.kx) * dt; b.y += (b.vy + b.ky) * dt;
  b.x = clamp(b.x, b.r, G.w - b.r); b.y = clamp(b.y, b.r + 40, G.h - b.r);
  // contact
  const rr = b.r * 0.75 + p.r;
  if (dist2(b.x, b.y, p.x, p.y) < rr * rr) hurtPlayer(b.dmg, b.x, b.y);
}

// helper: run a timed sequence. returns true when b.n reaches count.
function every(b, dt, interval, count, fn) {
  b.st -= 0; // st already decremented in updateBoss
  if (b.st <= 0) { if (b.n >= count) return true; fn(b.n); b.n++; b.st = interval; }
  return false;
}
const bdmg = (b, m) => b.dmg * (m || 0.7);

BOSS_AI.mire = {
  attacks: b => b.phase >= 2 ? ['lunge', 'spit', 'brood', 'ring', 'lunge'] : ['lunge', 'spit', 'brood', 'ring'],
  lunge(b, dt, dx, dy, dist) {
    const reps = b.phase >= 2 ? 4 : 3;
    if (b.sub === 0) { // wind up
      if (b.n >= reps) return true;
      b.la = Math.atan2(dy, dx); b.sub = 1; b.st = b.phase >= 2 ? 0.5 : 0.7; b.mouth = 0.6;
      addTele({ kind: 'line', x: b.x, y: b.y, ang: b.la, len: 640, w: b.r * 1.5, dur: b.st, follow: b });
      Sound.play('charge');
    } else if (b.sub === 1) { if (b.st <= 0) { b.sub = 2; b.st = 0.42; Sound.play('slam'); G.trauma = Math.min(1, G.trauma + 0.3); } }
    else if (b.sub === 2) {
      b.vx = Math.cos(b.la) * 1500; b.vy = Math.sin(b.la) * 1500;
      if ((G.total * 60 | 0) % 3 === 0) FX.dust(b.x, b.y + 40, 2);
      if (b.st <= 0) { b.vx = b.vy = 0; b.sub = 0; b.n++; b.st = 0.15; if (b.phase >= 2) radial(b.x, b.y, 10, 180, b.la, 'orb', bdmg(b)); }
    }
    return false;
  },
  spit(b) {
    const n = b.phase >= 2 ? 10 : 7, p = G.player;
    return every(b, 0, 0.18, n, i => {
      b.mouth = 1; Sound.play('enemyShoot');
      const x = clamp(p.x + R(-170, 170) + G.player.vx * 0.5, 40, G.w - 40), y = clamp(p.y + R(-140, 140) + G.player.vy * 0.5, 40, G.h - 40);
      addTele({ kind: 'circle', x, y, r: 70, dur: 1.0, fn: () => { FX.explosion(x, y, 70, P.bile, 'splat'); hitPlayerCircle(x, y, 70, bdmg(b, 0.8)); G.hazards.push({ x, y, r: 62, life: 3.5, dmg: bdmg(b, 0.35), tick: 0, col: 'bile' }); } });
      FX.lob(b.x + 80, b.y, x, y, 1.0, P.bile);
    });
  },
  brood(b) {
    return every(b, 0, 0.12, b.phase >= 2 ? 10 : 7, i => {
      b.mouth = 1; const a = R(TAU), e = spawnEnemy('grub', b.x + Math.cos(a) * 60, b.y + Math.sin(a) * 60); e.kx = Math.cos(a) * 400; e.ky = Math.sin(a) * 400; e.xpOverride = 0;
      if (i === 0) Sound.play('splat');
    });
  },
  ring(b) {
    return every(b, 0, b.phase >= 2 ? 0.4 : 0.55, b.phase >= 2 ? 4 : 3, i => { radial(b.x, b.y, 22, 200, i * 0.14 + b.seed, 'orb', bdmg(b)); b.mouth = 1; Sound.play('enemyShoot'); G.trauma += 0.1; });
  },
};
BOSS_AI.bonewright = {
  attacks: b => b.phase >= 2 ? ['volley', 'seams', 'spiral', 'summon', 'leap', 'seams'] : ['volley', 'seams', 'spiral', 'summon', 'leap'],
  volley(b, dt, dx, dy) {
    b.aim = Math.atan2(dy, dx);
    return every(b, 0, 0.35, b.phase >= 2 ? 5 : 4, i => { const n = 5 + (b.phase >= 2 ? 2 : 0); for (let k = 0; k < n; k++) shootFrom(b.x, b.y, b.aim + (k - (n - 1) / 2) * 0.16, 330, 'needle', bdmg(b)); Sound.play('needle'); });
  },
  seams(b) {
    const p = G.player;
    return every(b, 0, 0.5, b.phase >= 2 ? 4 : 3, i => {
      const ang = R(TAU), off = R(-60, 60);
      for (let k = -1; k <= 1; k++) {
        const cx = p.x + Math.cos(ang + Math.PI / 2) * (k * 150 + off), cy = p.y + Math.sin(ang + Math.PI / 2) * (k * 150 + off);
        const x = cx - Math.cos(ang) * 900, y = cy - Math.sin(ang) * 900;
        addTele({ kind: 'line', x, y, ang, len: 1800, w: 34, dur: 0.95, laser: 0.25, dmg: bdmg(b, 0.9), col: P.crimson });
      }
      Sound.play('charge');
    });
  },
  spiral(b) {
    if (b.n === 0) b.sp = R(TAU);
    return every(b, 0, 0.07, b.phase >= 2 ? 55 : 40, i => { b.sp += 0.33; for (let k = 0; k < (b.phase >= 2 ? 4 : 3); k++) shootFrom(b.x, b.y, b.sp + k * TAU / (b.phase >= 2 ? 4 : 3), 220, 'needle', bdmg(b)); if (i % 4 === 0) Sound.play('enemyShoot'); });
  },
  summon(b) {
    return every(b, 0, 0.15, b.phase >= 2 ? 8 : 6, i => { const a = i / 6 * TAU; const e = spawnEnemy('rattle', b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 90); e.xpOverride = 0; FX.smoke(e.x, e.y, 2); if (i === 0) Sound.play('teleport'); });
  },
  leap(b) {
    const p = G.player;
    if (b.sub === 0) { b.tx = p.x; b.ty = p.y; b.sub = 1; b.st = 0.9; addTele({ kind: 'circle', x: b.tx, y: b.ty, r: 150, dur: 0.9 }); Sound.play('charge'); b.fromX = b.x; b.fromY = b.y; }
    else if (b.sub === 1) {
      const t = 1 - Math.max(0, b.st) / 0.9;
      b.x = lerp(b.fromX, b.tx, Ease.inOutSine(t)); b.y = lerp(b.fromY, b.ty, Ease.inOutSine(t)) - Math.sin(t * Math.PI) * 140;
      b.vx = b.vy = 0;
      if (b.st <= 0) { b.x = b.tx; b.y = b.ty; Sound.play('slam'); G.trauma = 0.8; FX.ring(b.x, b.y, 20, 220, 0.4, P.bone, 10); hitPlayerCircle(b.x, b.y, 150, bdmg(b, 1)); radial(b.x, b.y, 16, 240, 0, 'needle', bdmg(b)); return true; }
    }
    return false;
  },
};
BOSS_AI.sorrow = {
  attacks: b => b.phase >= 2 ? ['toll', 'tears', 'tide', 'toll', 'drown'] : ['toll', 'tears', 'tide', 'drown'],
  toll(b) {
    return every(b, 0, b.phase >= 2 ? 0.7 : 0.9, 3, i => {
      b.ring = 1; Sound.play('bell'); G.trauma = Math.min(1, G.trauma + 0.3);
      const n = 40, ga = angTo(b.x, b.y, G.player.x, G.player.y) + R(-1, 1);
      const gapStart = Math.floor(((ga / TAU) * n + n) % n);
      radial(b.x, b.y, n, 190, 0, 'tear', bdmg(b), [gapStart - 2, 5]);
      FX.ring(b.x, b.y, 30, 260, 0.5, '#7fc2d6', 8);
    });
  },
  tears(b) {
    const p = G.player;
    return every(b, 0, 0.1, b.phase >= 2 ? 18 : 12, i => {
      const x = clamp(p.x + R(-320, 320), 40, G.w - 40), y = clamp(p.y + R(-240, 240), 40, G.h - 40);
      addTele({ kind: 'circle', x, y, r: 60, dur: 1.0, fn: () => { FX.burst(x, y, 8, { col: '#8fd4ea', spd: 200, life: 0.4, size: 4 }); FX.ring(x, y, 5, 70, 0.3, '#8fd4ea', 5); hitPlayerCircle(x, y, 60, bdmg(b, 0.8)); Sound.play('needle'); } });
      FX.lob(x + R(-30, 30), y - 600, x, y, 1.0, '#8fd4ea', true);
    });
  },
  tide(b) {
    const p = G.player;
    return every(b, 0, 0.9, b.phase >= 2 ? 3 : 2, i => {
      // a wall of water sweeping across with one gap
      const ang = R(TAU), perp = ang + Math.PI / 2, gap = RI(4, 10);
      for (let k = 0; k < 15; k++) {
        if (k >= gap && k < gap + 3) continue;
        const off = (k - 7) * 60, sx = p.x - Math.cos(ang) * 700 + Math.cos(perp) * off, sy = p.y - Math.sin(ang) * 700 + Math.sin(perp) * off;
        shootFrom(sx, sy, ang, 260, 'tear', bdmg(b), { life: 5.5 });
      }
      Sound.play('wail');
    });
  },
  drown(b) {
    return every(b, 0, 0.12, b.phase >= 2 ? 10 : 7, i => { const a = R(TAU), e = spawnEnemy('drown', b.x + Math.cos(a) * 100, b.y + Math.sin(a) * 100); e.xpOverride = 0; FX.burst(e.x, e.y, 6, { col: '#7fb6c8', spd: 150, life: 0.4, size: 4 }); });
  },
};
BOSS_AI.cantor = {
  attacks: b => b.phase >= 2 ? ['spiral', 'lasers', 'choir', 'rhythm', 'cage', 'lasers'] : ['spiral', 'lasers', 'choir', 'rhythm', 'cage'],
  spiral(b) {
    if (b.n === 0) b.sp = R(TAU);
    const arms = b.phase >= 2 ? 5 : 4;
    return every(b, 0, 0.08, 45, i => { b.sp += 0.12 * (i % 30 < 15 ? 1 : -1) + 0.08; for (let k = 0; k < arms; k++) shootFrom(b.x, b.y, b.sp + k * TAU / arms, 210, 'note', bdmg(b)); if (i % 5 === 0) Sound.play('enemyShoot'); });
  },
  lasers(b) {
    if (b.sub === 0) {
      b.sub = 1; b.st = 3.6; const n = b.phase >= 2 ? 3 : 2, base = angTo(b.x, b.y, G.player.x, G.player.y) + 0.9, dir = RNG.g() < 0.5 ? 1 : -1;
      for (let k = 0; k < n; k++) addTele({ kind: 'beam', ox: b, ang: base + k * TAU / n, spin: dir * (b.phase >= 2 ? 0.75 : 0.6), len: 1500, w: 30, dur: 1.0, active: 2.4, dmg: bdmg(b, 0.6) });
      Sound.play('charge'); setTimeoutGame(1.0, () => Sound.play('laser'));
    }
    return b.st <= 0;
  },
  choir(b) {
    return every(b, 0, 0.2, b.phase >= 2 ? 6 : 4, i => { const a = i / 4 * TAU + R(-0.3, 0.3), e = spawnEnemy('choirling', b.x + Math.cos(a) * 120, b.y + Math.sin(a) * 120); e.xpOverride = 0; FX.smoke(e.x, e.y, 2); });
  },
  rhythm(b) {
    return every(b, 0, 60 / 150, b.phase >= 2 ? 10 : 8, i => { const a = angTo(b.x, b.y, G.player.x, G.player.y); for (let k = -2; k <= 2; k++) shootFrom(b.x, b.y, a + k * 0.12, 300 + Math.abs(k) * -20, 'note', bdmg(b)); Sound.play('enemyShoot'); b.reach = 1; });
  },
  cage(b) {
    const p = G.player;
    if (b.sub === 0) {
      b.sub = 1; b.st = 1.3; const n = 12, gap = RI(0, n - 1);
      for (let k = 0; k < n; k++) { if (k === gap || k === (gap + 1) % n) continue; const a = k / n * TAU, x = p.x + Math.cos(a) * 190, y = p.y + Math.sin(a) * 190; addTele({ kind: 'circle', x, y, r: 70, dur: 1.2, fn: () => { FX.explosion(x, y, 70, P.crimson, k % 3 === 0 ? 'candle' : null); hitPlayerCircle(x, y, 70, bdmg(b, 0.9)); } }); }
      const cx = p.x, cy = p.y; b.st = 1.7; addTele({ kind: 'circle', x: cx, y: cy, r: 125, dur: 1.65, fn: () => { FX.explosion(cx, cy, 125, P.crimson, 'explode'); hitPlayerCircle(cx, cy, 125, bdmg(b, 1)); } });
      Sound.play('warn');
    }
    return b.st <= 0;
  },
};
BOSS_AI.queen = {
  attacks: b => b.phase >= 3 ? ['halo', 'slash', 'crown', 'cross', 'wraiths', 'slash', 'halo'] : b.phase >= 2 ? ['halo', 'slash', 'crown', 'cross', 'wraiths'] : ['halo', 'slash', 'crown'],
  halo(b) {
    if (b.n === 0) b.sp = R(TAU);
    return every(b, 0, b.phase >= 3 ? 0.3 : 0.42, b.phase >= 2 ? 5 : 4, i => { b.sp += 0.11; radial(b.x, b.y - 60, b.phase >= 3 ? 30 : 22, 230 + i * 10, b.sp, 'needle', bdmg(b)); Sound.play('needle'); b.reach = 0.6; });
  },
  slash(b) {
    const p = G.player, reps = b.phase >= 3 ? 4 : 3;
    if (b.sub === 0) {
      if (b.n >= reps) return true;
      // blink beside the player, then slash through
      const a = R(TAU), d = 300; b.x = b.ox = clamp(p.x + Math.cos(a) * d, b.r, G.w - b.r); b.y = b.oy = clamp(p.y + Math.sin(a) * d, b.r + 40, G.h - b.r);
      FX.smoke(b.x, b.y, 6); Sound.play('teleport');
      b.la = angTo(b.x, b.y, p.x, p.y); b.sub = 1; b.st = b.phase >= 3 ? 0.45 : 0.6; b.reach = 1;
      addTele({ kind: 'line', x: b.x, y: b.y, ang: b.la, len: 700, w: 90, dur: b.st });
    } else if (b.sub === 1) { if (b.st <= 0) { b.sub = 2; b.st = 0.25; Sound.play('scythe'); FX.slashFx(b.x, b.y, b.la, 700); hitPlayerLine(b.x, b.y, b.la, 700, 45, bdmg(b, 1)); } }
    else if (b.sub === 2) { b.vx = Math.cos(b.la) * 900; b.vy = Math.sin(b.la) * 900; if (b.st <= 0) { b.vx = b.vy = 0; b.sub = 0; b.n++; b.st = 0.2; if (b.phase >= 2) radial(b.x, b.y, 12, 200, b.la, 'needle', bdmg(b)); } }
    return false;
  },
  crown(b) {
    const p = G.player;
    return every(b, 0, 0.07, b.phase >= 3 ? 26 : 18, i => {
      const x = clamp(p.x + R(-360, 360), 40, G.w - 40), y = clamp(p.y + R(-260, 260), 40, G.h - 40);
      addTele({ kind: 'circle', x, y, r: 55, dur: 0.9, fn: () => { FX.burst(x, y, 6, { col: '#d6d0de', spd: 200, life: 0.3, size: 3 }); hitPlayerCircle(x, y, 55, bdmg(b, 0.8)); Sound.play('needle'); } });
    });
  },
  cross(b) {
    if (b.sub === 0) {
      b.sub = 1; b.st = 4.2; const n = b.phase >= 3 ? 6 : 4, base = R(TAU), dir = RNG.g() < 0.5 ? 1 : -1;
      for (let k = 0; k < n; k++) addTele({ kind: 'beam', ox: b, ang: base + k * TAU / n, spin: dir * (b.phase >= 3 ? 0.55 : 0.45), len: 1600, w: 28, dur: 1.1, active: 3.0, dmg: bdmg(b, 0.6) });
      Sound.play('charge'); setTimeoutGame(1.1, () => Sound.play('laser'));
    }
    if (b.st > 1) { b.vx = b.vy = 0; }
    return b.st <= 0;
  },
  wraiths(b) {
    return every(b, 0, 0.2, b.phase >= 3 ? 6 : 4, i => { const a = R(TAU), e = spawnEnemy('wraithling', b.x + Math.cos(a) * 120, b.y + Math.sin(a) * 120); e.xpOverride = 0; FX.smoke(e.x, e.y, 3); });
  },
};

// The Chandler: pours burning wax, flares his wicks, casts waxlings, melts and resurfaces
BOSS_AI.chandler = {
  attacks: b => b.phase >= 2 ? ['pour', 'flare', 'wicks', 'molds', 'melt', 'pour'] : ['pour', 'flare', 'wicks', 'molds'],
  pour(b) {
    const p = G.player, n = b.phase >= 2 ? 9 : 6;
    return every(b, 0, 0.22, n, i => {
      b.mouth = 1; Sound.play('pour');
      const x = clamp(p.x + R(-200, 200) + p.vx * 0.45, 40, G.w - 40), y = clamp(p.y + R(-160, 160) + p.vy * 0.45, 40, G.h - 40);
      addTele({ kind: 'circle', x, y, r: 76, dur: 1.05, fn: () => { FX.explosion(x, y, 76, P.flame, 'splat'); hitPlayerCircle(x, y, 76, bdmg(b, 0.85)); G.hazards.push({ x, y, r: 64, life: 4, dmg: bdmg(b, 0.35), tick: 0, col: 'wax' }); } });
      FX.lob(b.x + 90 * b.face, b.y - 40, x, y, 1.05, P.flame);
    });
  },
  flare(b) {
    if (b.n === 0) b.sp = R(TAU);
    const arms = b.phase >= 2 ? 5 : 4;
    return every(b, 0, 0.09, 36, i => { b.sp += 0.17; for (let k = 0; k < arms; k++) shootFrom(b.x, b.y - 90, b.sp + k * TAU / arms, 230, 'orb', bdmg(b)); if (i % 5 === 0) Sound.play('enemyShoot'); });
  },
  wicks(b, dt, dx, dy) {
    return every(b, 0, 0.4, b.phase >= 2 ? 5 : 4, i => {
      const a = Math.atan2(dy, dx), n = b.phase >= 2 ? 9 : 7;
      for (let k = 0; k < n; k++) shootFrom(b.x, b.y - 80, a + (k - (n - 1) / 2) * 0.14, 300 - Math.abs(k - (n - 1) / 2) * 12, 'big', bdmg(b), { r: 12 });
      Sound.play('shoot'); b.mouth = 0.6;
    });
  },
  molds(b) {
    return every(b, 0, 0.12, b.phase >= 2 ? 9 : 6, i => { const a = i / 6 * TAU + R(-0.2, 0.2), e = spawnEnemy(b.phase >= 2 && i % 3 === 0 ? 'wickwife' : 'waxling', b.x + Math.cos(a) * 110, b.y + Math.sin(a) * 110); e.xpOverride = 0; FX.burst(e.x, e.y, 6, { col: P.wax2, spd: 160, life: 0.4, size: 4 }); if (i === 0) Sound.play('splat'); });
  },
  melt(b) {
    const p = G.player;
    if (b.sub === 0) { b.sub = 1; b.st = 0.6; Sound.play('pour'); }
    else if (b.sub === 1) { b.melt = Math.min(1, (b.melt || 0) + 0.05); if (b.st <= 0) { b.sub = 2; b.st = 1.1; b.tx = p.x; b.ty = p.y; addTele({ kind: 'circle', x: b.tx, y: b.ty, r: 170, dur: 1.1 }); Sound.play('charge'); } }
    else if (b.sub === 2) { b.x = lerp(b.x, b.tx, 0.08); b.y = lerp(b.y, b.ty, 0.08); if (b.st <= 0) { b.x = b.tx; b.y = b.ty; b.sub = 3; b.st = 0.5; Sound.play('slam'); G.trauma = 0.8; FX.explosion(b.x, b.y, 170, P.flame, 'explode'); hitPlayerCircle(b.x, b.y, 170, bdmg(b, 1)); radial(b.x, b.y, 18, 230, R(TAU), 'orb', bdmg(b)); } }
    else { b.melt = Math.max(0, b.melt - 0.08); if (b.st <= 0) { b.melt = 0; return true; } }
    return false;
  },
};
// Nanny Nocturne: a music-box lullaby, a pram charge, a spinning mobile, and her babes
BOSS_AI.nanny = {
  attacks: b => b.phase >= 2 ? ['lullaby', 'pram', 'mobile', 'babes', 'scissors', 'pram'] : ['lullaby', 'pram', 'mobile', 'babes'],
  lullaby(b) {
    if (b.n === 0) b.sp = R(TAU);
    return every(b, 0, b.phase >= 2 ? 0.32 : 0.42, b.phase >= 2 ? 9 : 7, i => {
      const n = 18; b.sp += i % 2 ? 0.17 : -0.09;
      for (let k = 0; k < n; k++) shootFrom(b.x, b.y - 40, b.sp + k / n * TAU, 150 + (i % 3) * 25, 'note', bdmg(b), { wave: 1.6, wt: R(TAU) });
      Sound.play('musicbox'); b.mouth = 1;
    });
  },
  pram(b, dt, dx, dy) {
    const reps = b.phase >= 2 ? 3 : 2;
    if (b.sub === 0) {
      if (b.n >= reps) return true;
      b.la = Math.atan2(dy, dx); b.sub = 1; b.st = 0.75; b.reach = 1;
      addTele({ kind: 'line', x: b.x, y: b.y, ang: b.la, len: 760, w: b.r * 1.7, dur: b.st, follow: b }); Sound.play('charge');
    } else if (b.sub === 1) { if (b.st <= 0) { b.sub = 2; b.st = 0.5; Sound.play('slam'); } }
    else if (b.sub === 2) {
      b.vx = Math.cos(b.la) * 1500; b.vy = Math.sin(b.la) * 1500;
      if ((G.total * 60 | 0) % 6 === 0) { const e = spawnEnemy('babe', b.x, b.y); e.xpOverride = 0; e.spawnT = 0.5; }
      if (b.st <= 0) { b.vx = b.vy = 0; b.sub = 0; b.n++; b.st = 0.3; radial(b.x, b.y, 12, 190, b.la, 'note', bdmg(b)); }
    }
    return false;
  },
  mobile(b) {
    const p = G.player;
    if (b.sub === 0) {
      b.sub = 1; b.st = 2.4; const cx = p.x, cy = p.y, n = b.phase >= 2 ? 10 : 8, rot = R(TAU);
      for (let k = 0; k < n; k++) {
        const a = rot + k / n * TAU, x = clamp(cx + Math.cos(a) * 210, 40, G.w - 40), y = clamp(cy + Math.sin(a) * 210, 40, G.h - 40);
        addTele({ kind: 'circle', x, y, r: 72, dur: 0.7 + k * 0.14, fn: () => { FX.explosion(x, y, 72, P.gold, null); hitPlayerCircle(x, y, 72, bdmg(b, 0.85)); Sound.play('musicbox'); } });
      }
      addTele({ kind: 'circle', x: cx, y: cy, r: 110, dur: 0.7 + n * 0.14 + 0.25, fn: () => { FX.explosion(cx, cy, 110, P.rose, 'explode'); hitPlayerCircle(cx, cy, 110, bdmg(b, 1)); } });
      Sound.play('warn');
    }
    return b.st <= 0;
  },
  babes(b) {
    return every(b, 0, 0.1, b.phase >= 2 ? 12 : 8, i => { const a = R(TAU), e = spawnEnemy(i % 4 === 3 ? 'rocker' : 'babe', b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 90); e.xpOverride = 0; e.kx = Math.cos(a) * 300; e.ky = Math.sin(a) * 300; if (i === 0) Sound.play('musicbox'); });
  },
  scissors(b) {
    const p = G.player;
    return every(b, 0, 0.75, 3, i => {
      const a0 = R(TAU);
      for (const a of [a0, a0 + Math.PI / 2]) addTele({ kind: 'line', x: p.x - Math.cos(a) * 900, y: p.y - Math.sin(a) * 900, ang: a, len: 1800, w: 40, dur: 0.95, laser: 0.25, dmg: bdmg(b, 0.9), col: P.crimson });
      Sound.play('charge'); b.reach = 1;
    });
  },
};
// Father Tick: clock-hand beams, the twelve chimes, the great pendulum and his cogs
BOSS_AI.tick = {
  attacks: b => b.phase >= 2 ? ['hands', 'chime', 'pendulum', 'cogs', 'skip', 'chime'] : ['hands', 'chime', 'pendulum', 'cogs'],
  hands(b) {
    if (b.sub === 0) {
      b.sub = 1; b.st = 4.2; const base = angTo(b.x, b.y, G.player.x, G.player.y) + 1.2;
      addTele({ kind: 'beam', ox: b, ang: base, spin: b.phase >= 2 ? 0.35 : 0.25, len: 1100, w: 36, dur: 1.0, active: 3.0, dmg: bdmg(b, 0.6) });
      addTele({ kind: 'beam', ox: b, ang: base + Math.PI, spin: b.phase >= 2 ? 0.95 : 0.7, len: 1500, w: 24, dur: 1.0, active: 3.0, dmg: bdmg(b, 0.6) });
      Sound.play('charge'); setTimeoutGame(1.0, () => Sound.play('laser'));
    }
    if ((b.st * 4 | 0) !== (b.lastTk | 0)) { b.lastTk = b.st * 4 | 0; Sound.play('tick'); }
    return b.st <= 0;
  },
  chime(b) {
    const p = G.player;
    if (b.sub === 0) {
      b.sub = 1; const cx = p.x, cy = p.y, step = b.phase >= 2 ? 0.12 : 0.16; b.st = 0.9 + 12 * step + 0.3;
      for (let k = 0; k < 12; k++) {
        const a = -Math.PI / 2 + k / 12 * TAU, x = clamp(cx + Math.cos(a) * 240, 40, G.w - 40), y = clamp(cy + Math.sin(a) * 240, 40, G.h - 40);
        addTele({ kind: 'circle', x, y, r: 90, dur: 0.9 + k * step, fn: () => { FX.ring(x, y, 10, 100, 0.3, P.gold, 6); hitPlayerCircle(x, y, 90, bdmg(b, 0.85)); Sound.play('tick'); if (k === 11) Sound.play('bell'); } });
      }
      Sound.play('warn');
    }
    return b.st <= 0;
  },
  pendulum(b) {
    const p = G.player;
    return every(b, 0, 0.7, b.phase >= 2 ? 4 : 3, i => {
      const a = (i % 2 ? 0.6 : -0.6) + Math.PI / 2 + R(-0.2, 0.2);
      addTele({ kind: 'line', x: p.x - Math.cos(a) * 900, y: p.y - Math.sin(a) * 900, ang: a, len: 1800, w: 110, dur: 1.0, laser: 0.2, dmg: bdmg(b, 1), col: P.gold });
      Sound.play('charge'); b.reach = 1;
    });
  },
  cogs(b) {
    return every(b, 0, 0.1, b.phase >= 2 ? 12 : 9, i => { const a = R(TAU), e = spawnEnemy(i % 5 === 4 ? 'pendulum' : 'cog', b.x + Math.cos(a) * 100, b.y + Math.sin(a) * 100); e.xpOverride = 0; if (i % 3 === 0) Sound.play('tick'); });
  },
  skip(b) {
    const p = G.player;
    return every(b, 0, 0.55, 4, i => {
      const a = R(TAU); b.x = b.ox = clamp(p.x + Math.cos(a) * 360, b.r, G.w - b.r); b.y = b.oy = clamp(p.y + Math.sin(a) * 300, b.r + 40, G.h - b.r);
      FX.smoke(b.x, b.y, 6); Sound.play('teleport');
      const n = 30, ga = angTo(b.x, b.y, p.x, p.y) + Math.PI + R(-0.6, 0.6), g0 = Math.floor(((ga / TAU) * n + n * 2) % n);
      radial(b.x, b.y, n, 210, 0, 'needle', bdmg(b), [g0 - 2, 5]);
    });
  },
};

/* ---------------------- player hit tests ---------------------- */
function hitPlayerCircle(x, y, r, dmg) {
  const p = G.player;
  if (r > 0 && dist2(x, y, p.x, p.y) < (r + p.r * 0.7) * (r + p.r * 0.7)) hurtPlayer(dmg, x, y);
}
function distToSeg(px, py, x, y, ang, len) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const t = clamp((px - x) * dx + (py - y) * dy, 0, len);
  const cx = x + dx * t, cy = y + dy * t;
  return Math.hypot(px - cx, py - cy);
}
function hitPlayerLine(x, y, ang, len, halfW, dmg) {
  const p = G.player;
  if (distToSeg(p.x, p.y, x, y, ang, len) < halfW + p.r * 0.6) hurtPlayer(dmg, x, y);
}

/* ---------------------- telegraphs, bullets, hazards ---------------------- */
function updateTele(dt) {
  for (let i = G.tele.length - 1; i >= 0; i--) {
    const t = G.tele[i];
    t.t += dt;
    if (t.follow) { if (t.follow.dead) { G.tele.splice(i, 1); continue; } if (t.kind === 'circle') { t.x = t.follow.x; t.y = t.follow.y; } else { t.x = t.follow.x; t.y = t.follow.y; } }
    if (t.kind === 'beam') {
      const b = t.ox; if (!b || b.dead) { G.tele.splice(i, 1); continue; }
      t.x = b.x; t.y = b.y;
      if (t.t > t.dur) { t.ang += t.spin * dt; if (t.t < t.dur + t.active) hitPlayerLine(t.x, t.y, t.ang, t.len, t.w / 2, t.dmg); }
      if (t.t >= t.dur + t.active) G.tele.splice(i, 1);
      continue;
    }
    if (t.laser) { // line that becomes a damaging laser for t.laser seconds
      if (t.t >= t.dur && t.t < t.dur + t.laser) { if (!t.fired) { t.fired = true; Sound.play('zap'); G.trauma = Math.min(1, G.trauma + 0.15); } hitPlayerLine(t.x, t.y, t.ang, t.len, t.w / 2, t.dmg); }
      if (t.t >= t.dur + t.laser) G.tele.splice(i, 1);
      continue;
    }
    if (t.t >= t.dur) { G.tele.splice(i, 1); if (t.fn) t.fn(); }
  }
}
function updateEnemyBullets(dt) {
  const p = G.player;
  const frozen = G.freezeT > 0;
  for (let i = G.ebul.length - 1; i >= 0; i--) {
    const b = G.ebul[i];
    b.ox = b.x; b.oy = b.y; b.t += dt; b.life -= dt;
    const m = frozen ? 0.15 : 1;
    if (b.wave) { const a = Math.sin(b.t * 3 + b.wt) * b.wave * dt * 1.6; const cs = Math.cos(a), sn = Math.sin(a), vx = b.vx; b.vx = vx * cs - b.vy * sn; b.vy = vx * sn + b.vy * cs; }
    b.x += b.vx * dt * m; b.y += b.vy * dt * m;
    if (b.life <= 0 || b.x < -100 || b.y < -100 || b.x > G.w + 100 || b.y > G.h + 100) { G.ebul.splice(i, 1); continue; }
    const rr = b.r + p.r * 0.55;
    if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
      if (hurtPlayer(b.dmg, b.x, b.y) || p.dashT > 0) { if (p.dashT <= 0) { FX.burst(b.x, b.y, 6, { col: P.danger, spd: 200, life: 0.3, size: 3 }); G.ebul.splice(i, 1); } }
    }
  }
  for (let i = G.hazards.length - 1; i >= 0; i--) {
    const h = G.hazards[i];
    h.life -= dt; h.tick -= dt;
    if (h.life <= 0) { G.hazards.splice(i, 1); continue; }
    if (h.tick <= 0 && dist2(h.x, h.y, p.x, p.y) < h.r * h.r) { h.tick = 0.5; hurtPlayer(h.dmg, h.x, h.y); }
  }
}

// a spot near (x,y) that is not inside a solid prop
function clearSpot(x, y) {
  for (let k = 0; k < 40; k++) {
    const a = R(TAU), d = k * 12;
    const px = clamp(x + Math.cos(a) * d, 200, G.w - 200), py = clamp(y + Math.sin(a) * d, 220, G.h - 200);
    if (G.props.every(o => !o.solid || dist2(px, py, o.x, o.y) > (o.r + 90) * (o.r + 90))) return { x: px, y: py };
  }
  return { x: clamp(x, 200, G.w - 200), y: clamp(y, 220, G.h - 200) };
}
