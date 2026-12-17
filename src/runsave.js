'use strict';
/* =========================================================================
   RUN SAVE — keeps the run in progress inside the account's save, so it can
   be continued after closing the tab (and travels with transfer codes).
   A death, a finished campaign or abandoning the run deletes it at once.
   Resuming restores the build, the chapter clock and the boss's health; the
   crowd of foes on screen is not kept and refills from the chapter's spawns.
   ========================================================================= */
const RUN_SAVE_V = 1;
const RunSave = {
  lastT: 0,
  // the run can be saved only while it is alive and we are inside it
  live() {
    if (!G || G.ended || G.dead || G.won || G.abandoned) return false;
    return ['story', 'chapter', 'play', 'memory', 'shop'].includes(App.state) || (App.state === 'settings' && App.settingsBack === 'play');
  },
  snapshot() {
    const p = G.player, cleared = App.state === 'memory' || App.state === 'shop' || (G.leaving && !App.next) || (App.next && App.next.state === 'memory');
    let levelQueue = G.levelQueue; const chestQueue = G.chestQueue.slice();
    // an open level-up or unopened chest is given back, not lost
    if (App.overlay === 'levelup') levelQueue++;
    if (App.overlay === 'chest' && !App.ov.applied && App.ov.n) chestQueue.unshift(App.ov.n);
    const b = G.boss;
    return {
      v: RUN_SAVE_V, at: Date.now(), phase: cleared ? 'shop' : 'play',
      mode: G.mode, hard: G.hard, charId: G.charId, chapter: G.chapter, endlessCycle: G.endlessCycle,
      time: G.time, evIdx: G.evIdx, total: G.total, kills: G.kills, coins: G.coins, coinsEarned: G.coinsEarned,
      level: G.level, xp: G.xp, levelQueue, chestQueue, rerolls: G.rerolls, reviveLeft: G.reviveLeft,
      weapons: G.weapons.map(w => [w.id, w.lvl]), relics: Object.assign({}, G.relics), bonusHp: G.bonusHp || 0,
      hp: p.hp, x: p.x, y: p.y, chests: G.chests, bestHit: G.bestHit, dmgDealt: G.dmgDealt, bossKills: G.bossKills, elitesKilled: G.elitesKilled,
      over: G.over || 1, overGoal: G.overGoal || 1, pressure: G.pressure || 0,
      bossSpawned: G.bossSpawned, bossDead: G.bossDead, bossHp: b && !b.dead ? b.hp / b.maxHp : 1, endlessNext: !!G.endlessNext,
      shop: cleared && App.shop ? JSON.parse(JSON.stringify(App.shop)) : null,
    };
  },
  save() {
    if (!this.live()) return false;
    try { Save.data.run = this.snapshot(); Save.write(); return true; } catch (e) { return false; }
  },
  clear() { if (Save.data.run) { Save.data.run = null; Save.write(); } },
  // called every frame: autosave every few seconds
  tick(now) { if (now - this.lastT > 4) { this.lastT = now; this.save(); } },
  has() { const r = Save.data.run; return !!(r && r.v === RUN_SAVE_V && CHARACTERS[r.charId] && (r.mode === 'campaign' || r.mode === 'endless')); },
  describe() {
    const r = Save.data.run, ch = CHARACTERS[r.charId].name;
    const where = r.mode === 'endless' ? 'Endless Night · ' + fmtTime(r.total) : 'Chapter ' + CHAPTERS[Math.min(r.chapter + (r.phase === 'shop' ? 1 : 0), CHAPTERS.length - 1)].num;
    return ch + ' · ' + where + ' · Level ' + r.level + (r.hard ? ' · Hard' : '');
  },
  resume() {
    if (!this.has()) return false;
    const r = Save.data.run;
    App.lastRun = { mode: r.mode, ch: r.charId, hard: r.hard };
    const build = () => {
      FX.clear();
      newRun(r.mode, r.charId, r.hard);
      G.hints = [];
      const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
      Object.assign(G, {
        total: num(r.total, 0), kills: num(r.kills, 0), coins: num(r.coins, 0), coinsEarned: num(r.coinsEarned, 0),
        level: num(r.level, 1), xp: num(r.xp, 0), levelQueue: num(r.levelQueue, 0), chestQueue: Array.isArray(r.chestQueue) ? r.chestQueue.filter(n => n === 1 || n === 3) : [],
        rerolls: num(r.rerolls, 1), reviveLeft: num(r.reviveLeft, 0), bonusHp: num(r.bonusHp, 0), endlessCycle: num(r.endlessCycle, 0),
        chests: num(r.chests, 0), bestHit: num(r.bestHit, 0), dmgDealt: num(r.dmgDealt, 0), bossKills: num(r.bossKills, 0), elitesKilled: num(r.elitesKilled, 0),
        over: num(r.over, 1), overGoal: num(r.overGoal, 1), pressure: num(r.pressure, 0),
      });
      G.xpNext = xpFor(G.level);
      G.weapons = [];
      for (const [id, lvl] of r.weapons || []) if (WEAPONS[id]) { addWeapon(id, true); const w = G.weapons[G.weapons.length - 1]; w.lvl = clamp(lvl | 0, 1, 6); w.s = weaponStats(id, w.lvl); }
      if (!G.weapons.length) addWeapon(CHARACTERS[r.charId].weapon, true);
      G.relics = {}; for (const id in r.relics || {}) if (RELICS[id]) G.relics[id] = clamp(r.relics[id] | 0, 1, RELICS[id].max);
      G.stats = null; computeStats();
      const chap = r.mode === 'endless' ? Math.max(0, r.chapter | 0) : clamp(r.chapter | 0, 0, CHAPTERS.length - 1);
      if (chap !== 0 || r.mode === 'endless') loadChapter(chap); else G.chapter = 0;
      G.player.hp = clamp(num(r.hp, G.stats.maxHp), 1, G.stats.maxHp);
      if (r.phase === 'play') {
        const C = chapterDef();
        G.time = num(r.time, 0); G.evIdx = clamp(num(r.evIdx, 0), 0, C.events.length);
        const p = G.player; p.x = p.ox = clamp(num(r.x, G.w / 2), 60, G.w - 60); p.y = p.oy = clamp(num(r.y, G.h / 2), 60, G.h - 60);
        G.cam.x = G.cam.ox = p.x; G.cam.y = G.cam.oy = p.y;
        if (r.bossDead) {
          G.bossSpawned = true; G.bossDead = true;
          if (r.mode === 'endless') G.endlessNext = true;
          else if (G.chapter >= CHAPTERS.length - 1) { G.won = true; G.wonT = 0; }
          else G.door = Object.assign(clearSpot(p.x, p.y - 220), { t: 0 });
        } else if (r.bossSpawned || G.time >= C.bossAt) {
          G.time = Math.max(G.time, C.bossAt);
          spawnBoss(C.boss);
          G.boss.hp = G.boss.dispHp = G.boss.maxHp * clamp(num(r.bossHp, 1), 0.05, 1);
        }
      }
    };
    if (r.phase === 'shop' && r.mode === 'campaign' && (r.chapter | 0) < CHAPTERS.length - 1) {
      go('shop', () => { build(); Music.set('menu'); if (r.shop && Array.isArray(r.shop.offers)) App.shop = r.shop; else rollShop(); });
    } else {
      go('play', () => { build(); Music.set(G.boss && !G.boss.dead ? 'boss' : 'play'); openOverlay('pause'); });
    }
    return true;
  },
};
// leaving the page: save what we have right now
window.addEventListener('pagehide', () => RunSave.save());
document.addEventListener('visibilitychange', () => { if (document.hidden) RunSave.save(); });
window.addEventListener('beforeunload', () => RunSave.save());
