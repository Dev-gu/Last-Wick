'use strict';
/* =========================================================================
   WEAPONS — firing logic, player projectiles, damage zones, strikes.
   ========================================================================= */
function forEnemiesIn(x, y, r, fn) {
  Grid.query(x, y, r + 40, e => { if (!e.dead && dist2(x, y, e.x, e.y) < (r + e.r) * (r + e.r)) fn(e); });
  const b = G.boss;
  if (b && !b.dead && b.active && dist2(x, y, b.x, b.y) < (r + b.r) * (r + b.r)) fn(b);
}
function hitBreakables(x, y, r) {
  for (let i = G.props.length - 1; i >= 0; i--) {
    const o = G.props[i];
    if (o.solid) continue;
    if (dist2(x, y, o.x, o.y - 14) < (r + o.r + 6) * (r + o.r + 6)) breakProp(o, i);
  }
}
function breakProp(o, i) {
  G.props.splice(i, 1);
  Sound.play('break');
  FX.burst(o.x, o.y - 18, 14, { col: o.kind === 'urn' ? '#6d5a78' : o.kind === 'coffin' ? '#4a2e2a' : P.gold2, spd: 260, life: 0.6, size: 5, grav: 500, shard: true });
  FX.smoke(o.x, o.y - 10, 3);
  const L = G.stats.luck, r = RNG.g();
  if (r < 0.22 * (G.hard ? HARD.heart : 1)) dropPickup('heart', o.x, o.y, 25);
  else if (r < 0.28) dropPickup('magnet', o.x, o.y, 1);
  else if (r < 0.32) dropPickup('bomb', o.x, o.y, 1);
  else if (r < 0.36) dropPickup('freeze', o.x, o.y, 1);
  const n = RI(2, 5) + (RNG.g() < 0.1 * L ? 6 : 0);
  for (let k = 0; k < n; k++) dropPickup('coin', o.x, o.y, 1);
}

// a random living foe within r of (x,y), or null
function foeInRange(x, y, r) {
  const list = [];
  Grid.query(x, y, r + 40, e => { if (!e.dead && !e.phaseOut && dist2(x, y, e.x, e.y) < (r + e.r) * (r + e.r)) list.push(e); });
  const b = G.boss; if (b && b.active && !b.dead && dist2(x, y, b.x, b.y) < (r + b.r) * (r + b.r)) list.push(b);
  return list.length ? list[RI(0, list.length - 1)] : null;
}
// how far each weapon reaches with the player's range stat applied (melee gains half as much)
function weaponReach(w) {
  const s = w.s, S = G.stats;
  switch (w.id) {
    case 'scythe': return s.range * S.area * S.melee;
    case 'wail': return s.radius * S.area * S.melee;
    case 'thorns': return s.reach * S.range;
    case 'moths': return s.radius * S.area;
    case 'ichor': return 0;
    default: return s.range * S.range;
  }
}
function wAmount(w) { const s = G.stats.amount; return ['ember', 'moths', 'hexcandle', 'crows', 'needles'].includes(w.id) ? s : 0; }

function updateWeapons(dt) {
  const p = G.player, S = G.stats;
  if (G.dead || G.won) return;
  for (const w of G.weapons) {
    const s = w.s;
    w.t += dt;
    if (w.id === 'moths') { updateMoths(w, dt); continue; }
    if (w.id === 'ichor') {
      w.acc += dt;
      if (w.acc >= s.every && (p.moving || p.dashT > 0)) { w.acc = 0; G.zones.push({ kind: 'ichor', x: p.x + R(-6, 6), y: p.y + 14, r: s.radius * S.area, dmg: s.dmg * S.might, tick: s.tick, tt: 0, life: s.dur * S.dur, max: s.dur * S.dur, seed: R(10) }); }
      continue;
    }
    w.cd -= dt;
    if (w.cd > 0) continue;
    const cdm = S.cdMul;
    switch (w.id) {
      case 'ember': {
        // only fires when a foe is inside its range; bolts fade just past it
        const reach = weaponReach(w), tgt = nearestEnemy(p.x, p.y, reach);
        if (!tgt) { w.cd = 0.08; break; }
        const aim0 = p.aimMode === 'auto' ? angTo(p.x, p.y - 10, tgt.x, tgt.y) : p.aim;
        const n = s.count + wAmount(w), sp = s.speed * S.pspeed, life = Math.max(0.35, reach * 1.15 / sp);
        for (let k = 0; k < n; k++) {
          const a = aim0 + (k - (n - 1) / 2) * 0.13 + R(-0.03, 0.03);
          G.proj.push({ kind: 'ember', x: p.x + Math.cos(a) * 16, y: p.y - 10 + Math.sin(a) * 16, ox: p.x, oy: p.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 9 * s.size, dmg: s.dmg * S.might, pierce: s.pierce, life, hit: [], rot: a, knock: 90 });
        }
        Sound.play('shoot'); p.sq = 0.08;
        FX.burst(p.x + Math.cos(p.aim) * 22, p.y - 10 + Math.sin(p.aim) * 22, 3, { col: P.flame2, spd: 160, life: 0.18, size: 3, dir: p.aim, spread: 0.6 });
        w.cd = s.cd * cdm;
        break;
      }
      case 'scythe': {
        // melee: only swings when something is inside the blade's reach
        const range = weaponReach(w), tgt = nearestEnemy(p.x, p.y, range + 14);
        if (!tgt) { w.cd = 0.06; break; }
        const a1 = p.aimMode === 'auto' ? angTo(p.x, p.y, tgt.x, tgt.y) : p.aim;
        const dirs = s.back ? [a1, a1 + Math.PI] : [a1];
        for (const a0 of dirs) {
          G.effects.push({ kind: 'slash', x: p.x, y: p.y - 6, a: a0, arc: s.arc, r: range, t: 0, life: 0.22 });
          forEnemiesIn(p.x, p.y, range, e => { const a = angTo(p.x, p.y, e.x, e.y); if (Math.abs(angDiff(a0, a)) < s.arc / 2 + 0.2) damageEnemy(e, s.dmg * S.might, p.x, p.y, s.knock); });
          for (let i = G.props.length - 1; i >= 0; i--) { const o = G.props[i]; if (!o.solid && dist2(o.x, o.y, p.x, p.y) < range * range && Math.abs(angDiff(a0, angTo(p.x, p.y, o.x, o.y))) < s.arc / 2) breakProp(o, i); }
        }
        Sound.play('scythe'); w.cd = s.cd * cdm;
        break;
      }
      case 'wail': {
        const rad = weaponReach(w);
        if (!nearestEnemy(p.x, p.y, rad + 10)) { w.cd = 0.08; break; }
        G.effects.push({ kind: 'wail', x: p.x, y: p.y - 6, r: rad, t: 0, life: 0.45, dmg: s.dmg * S.might, knock: s.knock, hit: [] });
        Sound.play('wail'); w.cd = s.cd * cdm;
        break;
      }
      case 'hexcandle': {
        const n = s.count + wAmount(w), reach = weaponReach(w);
        if (!foeInRange(p.x, p.y, reach)) { w.cd = 0.12; break; }
        for (let k = 0; k < n; k++) {
          const t = foeInRange(p.x, p.y, reach) || G.player;
          const x = t.x + R(-30, 30), y = t.y + R(-30, 30);
          G.effects.push({ kind: 'candle', x, y, sx: p.x, sy: p.y - 20, t: 0, fly: 0.3, fuse: s.fuse, r: s.radius * S.area, dmg: s.dmg * S.might });
        }
        w.cd = s.cd * cdm;
        break;
      }
      case 'thorns': {
        const reach = weaponReach(w), t0 = nearestEnemy(p.x, p.y, reach);
        if (!t0) { w.cd = 0.1; break; }
        const zap = () => {
          const hit = []; let cur = { x: p.x, y: p.y - 10 }, tgt = t0 && !t0.dead ? t0 : nearestEnemy(p.x, p.y, reach);
          const pts = [[cur.x, cur.y]];
          for (let k = 0; k <= s.chains && tgt; k++) {
            hit.push(tgt); pts.push([tgt.x, tgt.y]);
            damageEnemy(tgt, s.dmg * S.might, cur.x, cur.y, 60);
            cur = tgt; tgt = nearestEnemy(cur.x, cur.y, s.range * S.area, hit);
          }
          G.effects.push({ kind: 'chain', pts, t: 0, life: 0.25, seed: R(10) });
          Sound.play('zap');
        };
        zap(); if (s.twice) setTimeoutGame(0.15, zap);
        w.cd = s.cd * cdm;
        break;
      }
      case 'crows': {
        if (!nearestEnemy(p.x, p.y, weaponReach(w))) { w.cd = 0.1; break; }
        const n = s.count + wAmount(w);
        for (let k = 0; k < n; k++) {
          const a = R(TAU);
          G.proj.push({ kind: 'crow', x: p.x, y: p.y - 20, ox: p.x, oy: p.y - 20, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 12, dmg: s.dmg * S.might, pierce: 1, life: 3, hit: [], rot: a, knock: 120, home: s.speed * S.pspeed, target: null });
        }
        Sound.play('crow'); w.cd = s.cd * cdm;
        break;
      }
      case 'needles': {
        const n = s.count + wAmount(w), reach = weaponReach(w);
        if (!foeInRange(p.x, p.y, reach)) { w.cd = 0.12; break; }
        for (let k = 0; k < n; k++) {
          const t = foeInRange(p.x, p.y, reach) || G.player;
          const x = t.x + R(-20, 20), y = t.y + R(-20, 20);
          G.effects.push({ kind: 'needle', x, y, t: -k * 0.06, fall: 0.38, r: s.radius * S.area, dmg: s.dmg * S.might });
        }
        w.cd = s.cd * cdm;
        break;
      }
      case 'bell': {
        const reach = weaponReach(w);
        if (!foeInRange(p.x, p.y, reach)) { w.cd = 0.15; break; }
        for (let k = 0; k < s.count; k++) {
          // find the densest crowd near the player
          let best = null, bn = -1;
          for (let j = 0; j < 14; j++) {
            const e = G.enemies[RI(0, G.enemies.length - 1)];
            if (!e || dist2(e.x, e.y, p.x, p.y) > reach * reach) continue;
            let n = 0; Grid.query(e.x, e.y, 160, o => { if (dist2(o.x, o.y, e.x, e.y) < 160 * 160) n++; });
            if (n > bn) { bn = n; best = e; }
          }
          if (G.boss && G.boss.active && dist2(G.boss.x, G.boss.y, p.x, p.y) < (reach + G.boss.r) ** 2 && (!best || bn < 6)) best = G.boss;
          if (!best) { w.cd = 0.3; break; }
          G.effects.push({ kind: 'bell', x: best.x + R(-20, 20) + k * 80, y: best.y + R(-20, 20), t: 0, fall: 0.6, r: s.radius * S.area, dmg: s.dmg * S.might });
        }
        if (w.cd <= 0) w.cd = s.cd * cdm;
        break;
      }
    }
  }
}
// delayed callbacks that respect pause/hitstop (game time)
function setTimeoutGame(delay, fn) { G.effects.push({ kind: 'timer', t: 0, life: delay, fn }); }

function updateMoths(w, dt) {
  const p = G.player, S = G.stats, s = w.s;
  const n = s.count + wAmount(w), rad = s.radius * S.area;
  w.ang += s.spin * S.pspeed * dt;
  w.pts = w.pts || [];
  w.pts.length = n;
  for (let k = 0; k < n; k++) {
    const a = w.ang + k / n * TAU, rr = rad + Math.sin(G.total * 3 + k) * 10;
    const x = p.x + Math.cos(a) * rr, y = p.y - 10 + Math.sin(a) * rr * 0.9;
    const old = w.pts[k] || { x, y };
    w.pts[k] = { x, y, a: a + Math.PI / 2, ox: old.x, oy: old.y };
    forEnemiesIn(x, y, 14, e => {
      e.mothT = e.mothT || {};
      const last = e['m' + w.id + k] || -9;
      if (G.total - last >= s.hitCd) { e['m' + w.id + k] = G.total; damageEnemy(e, s.dmg * S.might, p.x, p.y, 140); if (RNG.g() < 0.3) Sound.play('moth'); }
    });
    if ((G.total * 60 | 0) % 6 === k % 6) hitBreakables(x, y, 10);
  }
}

function updateProjectiles(dt) {
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const b = G.proj[i];
    b.ox = b.x; b.oy = b.y;
    b.life -= dt;
    if (b.home) {
      if (!b.target || b.target.dead) b.target = nearestEnemy(b.x, b.y, 700, b.hit);
      let tx = b.vx, ty = b.vy;
      if (b.target) { const a = angTo(b.x, b.y, b.target.x, b.target.y); tx = Math.cos(a) * b.home; ty = Math.sin(a) * b.home; }
      b.vx = lerp(b.vx, tx, Math.min(1, dt * 5)); b.vy = lerp(b.vy, ty, Math.min(1, dt * 5));
      b.rot = Math.atan2(b.vy, b.vx);
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    let dead = b.life <= 0 || b.x < -50 || b.y < -50 || b.x > G.w + 50 || b.y > G.h + 50;
    if (!dead) {
      forEnemiesIn(b.x, b.y, b.r, e => {
        if (b.pierce <= 0 || b.hit.includes(e)) return;
        b.hit.push(e); b.pierce--;
        damageEnemy(e, b.dmg, b.x - b.vx * 0.05, b.y - b.vy * 0.05, b.knock);
        FX.burst(b.x, b.y, 4, { col: b.kind === 'crow' ? '#6b5a80' : P.flame2, spd: 220, life: 0.25, size: 3, dir: Math.atan2(b.vy, b.vx), spread: 1.4 });
      });
      if (b.pierce <= 0) dead = true;
      hitBreakables(b.x, b.y, b.r);
      // solid props stop bolts
      for (const o of G.props) if (o.solid && dist2(b.x, b.y, o.x, o.y - 20) < (o.r + 4) * (o.r + 4)) { dead = true; FX.burst(b.x, b.y, 5, { col: P.flame, spd: 160, life: 0.25, size: 3 }); break; }
    }
    if (dead) { if (b.kind === 'ember') FX.burst(b.x, b.y, 3, { col: P.ember, spd: 120, life: 0.2, size: 3 }); G.proj.splice(i, 1); }
  }
}

function updateEffects(dt) {
  const p = G.player;
  for (let i = G.effects.length - 1; i >= 0; i--) {
    const f = G.effects[i];
    f.t += dt;
    switch (f.kind) {
      case 'timer': if (f.t >= f.life) { G.effects.splice(i, 1); f.fn(); } continue;
      case 'wail': {
        const r = f.r * Ease.outCubic(Math.min(1, f.t / f.life));
        forEnemiesIn(f.x, f.y, r, e => { if (f.hit.includes(e)) return; f.hit.push(e); damageEnemy(e, f.dmg, f.x, f.y, f.knock); });
        // wail also pops enemy bullets it touches (only small ones)
        for (let j = G.ebul.length - 1; j >= 0; j--) { const b = G.ebul[j]; if (b.kind !== 'needle' && dist2(b.x, b.y, f.x, f.y) < r * r && dist2(b.x, b.y, f.x, f.y) > (r - 40) * (r - 40)) { FX.burst(b.x, b.y, 3, { col: P.ghost, spd: 100, life: 0.2, size: 3 }); G.ebul.splice(j, 1); } }
        hitBreakables(f.x, f.y, r);
        if (f.t >= f.life) { G.effects.splice(i, 1); continue; }
        break;
      }
      case 'candle':
        if (f.t >= f.fly + f.fuse) {
          FX.explosion(f.x, f.y, f.r, '#c08bff');
          forEnemiesIn(f.x, f.y, f.r, e => damageEnemy(e, f.dmg, f.x, f.y, 320));
          hitBreakables(f.x, f.y, f.r);
          G.effects.splice(i, 1); continue;
        }
        break;
      case 'needle':
        if (f.t >= f.fall && !f.done) {
          f.done = true; Sound.play('needle');
          forEnemiesIn(f.x, f.y, f.r, e => damageEnemy(e, f.dmg, f.x, f.y - 20, 120));
          hitBreakables(f.x, f.y, f.r);
          FX.burst(f.x, f.y, 8, { col: '#c9ced8', spd: 220, life: 0.35, size: 3 });
          FX.ring(f.x, f.y, 4, f.r, 0.25, '#c9ced8', 4);
        }
        if (f.t >= f.fall + 0.5) { G.effects.splice(i, 1); continue; }
        break;
      case 'bell':
        if (f.t >= f.fall && !f.done) {
          f.done = true; Sound.play('bell'); G.trauma = Math.min(1, G.trauma + 0.4); G.hitstop = Math.max(G.hitstop, 0.05);
          forEnemiesIn(f.x, f.y, f.r, e => damageEnemy(e, f.dmg, f.x, f.y, 600));
          hitBreakables(f.x, f.y, f.r);
          FX.ring(f.x, f.y, 10, f.r * 1.2, 0.5, P.gold, 12);
          FX.burst(f.x, f.y, 24, { col: P.gold, spd: 420, life: 0.5, size: 4 });
          FX.light(f.x, f.y, 400, 0.4);
        }
        if (f.t >= f.fall + 0.9) { G.effects.splice(i, 1); continue; }
        break;
      default:
        if (f.life !== undefined && f.t >= f.life) { G.effects.splice(i, 1); continue; }
    }
  }
  // damage zones (ichor)
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    z.life -= dt; z.tt -= dt;
    if (z.life <= 0) { G.zones.splice(i, 1); continue; }
    if (z.tt <= 0) { z.tt = z.tick; forEnemiesIn(z.x, z.y, z.r, e => damageEnemy(e, z.dmg, z.x, z.y, 0, { quiet: true })); }
  }
  // afterimages
  for (let i = G.afterimages.length - 1; i >= 0; i--) { const a = G.afterimages[i]; a.t += dt; if (a.t >= a.life) G.afterimages.splice(i, 1); }
}
