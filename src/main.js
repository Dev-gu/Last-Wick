'use strict';
/* =========================================================================
   MAIN — boot, fixed-step loop, game step, state dispatch, debug.
   ========================================================================= */
const QS = new URLSearchParams(location.search);
const DEBUG = { on: QS.has('debug'), god: QS.has('god'), overlay: false, bot: QS.has('bot'), speed: +(QS.get('speed') || 1), fast: QS.has('fast') };

function stepGame(dt) {
  if (!G || App.overlay) return;
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) G.slow = 1; }
  const d = dt * G.slow;
  G.time += d; G.total += d;
  if (G.freezeT > 0) G.freezeT -= d;
  if (DEBUG.bot) botInput();
  updateAim();
  updatePlayer(d);
  updateWeapons(d);
  updateProjectiles(d);
  if (!G.dead && !G.won) { updateOver(d); spawnTick(d); }
  updateEnemies(d);
  updateBoss(d);
  updateTele(d);
  updateEnemyBullets(d);
  updatePickups(d);
  updateEffects(d);
  FX.update(d);
  // camera: by default it leans toward the aim target (auto-lock sway); with
  // "Camera sway" off it stays fixed on the player with no lean, lag or drift
  const cam = G.cam, p = G.player;
  cam.ox = cam.x; cam.oy = cam.y;
  if (Save.data.settings.camFollow) {
    const tx = p.x + Math.cos(p.aim) * 50 + p.vx * 0.12, ty = p.y + Math.sin(p.aim) * 40 + p.vy * 0.12;
    const k = 1 - Math.exp(-7 * dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  } else { cam.x = p.x; cam.y = p.y; }
  const hw = W / 2 / ZOOM, hh = H / 2 / ZOOM; cam.x = clamp(cam.x, hw - 60, G.w - hw + 60); cam.y = clamp(cam.y, hh - 80, G.h - hh + 60);
  G.trauma = Math.max(0, G.trauma - dt * 1.5);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 3);
  G.flash = Math.max(0, G.flash - dt * 2.5);
  Music.intensity = lerp(Music.intensity, clamp(G.enemies.length / 120, 0, 1), 0.02);
  // exits
  if (G.door && !G.leaving && dist2(p.x, p.y, G.door.x, G.door.y - 20) < 60 * 60) {
    G.leaving = true; Sound.play('levelup'); G.flash = 1; G.flashCol = '#ffe4a8';
    go('memory', () => { Music.set('menu'); });
  }
  if (G.dead) { G.deadT += dt; if (G.deadT > 2.6 && !App.next) { endRun(false); go('gameover'); } }
  if (G.won) { G.wonT += dt; if (G.wonT > 2.5 && !App.next) { endRun(true); go('victory'); } }
  if (G.endlessNext) {
    G.endlessNext = false;
    const hp = G.player.hp;
    go('chapter', () => { loadChapter(G.endlessCycle); G.player.hp = hp; FX.clear(); });
  }
  if (!G.dead && !G.won && !App.next) {
    if (G.chestQueue.length) openOverlay('chest');
    else if (G.levelQueue > 0) openOverlay('levelup');
  }
  if (G.level >= 25 && !Save.data.weaponsUnlocked.crows) checkUnlocks();
  if (G.mode === 'endless' && G.total >= 600 && !Save.data.weaponsUnlocked.ichor) checkUnlocks();
}

// simple autoplay bot for balance testing (?bot=1)
function botInput() {
  const p = G.player;
  let fx = 0, fy = 0;
  let close = 0;
  for (const e of G.enemies) { const d2 = dist2(e.x, e.y, p.x, p.y); if (d2 < 320 * 320) { const d = Math.sqrt(d2) || 1, w = (320 - d) * (320 - d) / 320; fx -= (e.x - p.x) / d * w; fy -= (e.y - p.y) / d * w; if (d < 70 + e.r) close++; } }
  // circle-strafe: drift sideways around the crowd instead of backing into a wall
  { const tx = -fy, ty = fx; p.botSide = p.botSide || 1; if (Math.random() < 0.002) p.botSide *= -1; fx += tx * 0.6 * p.botSide; fy += ty * 0.6 * p.botSide; }
  if (close >= 2 && p.dashCd <= 0) p.dashBuf = 0.1;
  for (const b of G.ebul) { const d2 = dist2(b.x, b.y, p.x, p.y); if (d2 < 200 * 200) { const d = Math.sqrt(d2) || 1; fx -= (b.x - p.x) / d * (200 - d) * 1.5; fy -= (b.y - p.y) / d * (200 - d) * 1.5; } }
  if (G.boss && !G.boss.dead) { const b = G.boss, d = Math.hypot(b.x - p.x, b.y - p.y) || 1; if (d < 380) { fx -= (b.x - p.x) / d * 400; fy -= (b.y - p.y) / d * 400; } }
  for (const t of G.tele) if (t.kind === 'circle' && !t.soft && dist2(t.x, t.y, p.x, p.y) < (t.r + 40) * (t.r + 40)) { const d = Math.hypot(p.x - t.x, p.y - t.y) || 1; fx += (p.x - t.x) / d * 500; fy += (p.y - t.y) / d * 500; }
  // seek pickups when safe
  if (Math.hypot(fx, fy) < 150) { let best = null, bd = 1e12; for (const k of G.pickups) { const d = dist2(k.x, k.y, p.x, p.y); if (d < bd) { bd = d; best = k; } } if (best) { const d = Math.sqrt(bd) || 1; fx += (best.x - p.x) / d * 200; fy += (best.y - p.y) / d * 200; } }
  // stay away from walls
  fx += (G.w / 2 - p.x) * 0.12; fy += (G.h / 2 - p.y) * 0.12;
  if (G.door) { fx = G.door.x - p.x; fy = G.door.y - 20 - p.y; }
  // unstick from obstacles: steer sideways when barely moving
  if (Math.hypot(p.vx, p.vy) < 40 && Math.hypot(fx, fy) > 50) { const tx = fx; fx = -fy; fy = tx; }
  const l = Math.hypot(fx, fy) || 1;
  const keys = Input.down;
  keys.KeyD = fx / l > 0.3; keys.KeyA = fx / l < -0.3; keys.KeyS = fy / l > 0.3; keys.KeyW = fy / l < -0.3;
  if (p.hp / G.stats.maxHp < 0.5 && G.ebul.some(b => dist2(b.x, b.y, p.x, p.y) < 90 * 90)) p.dashBuf = 0.1;
}
function botMenus() {
  if (App.overlay === 'levelup') { const ch = App.ov.choices; let best = ch.find(o => o.kind === 'weapon') || ch[0]; applyChoice(best); closeOverlay(); }
  else if (App.overlay === 'chest' && App.ov.t > 0.1) { if (!App.ov.applied) { App.ov.applied = true; for (const o of App.ov.items) applyChoice(o); addCoins(App.ov.coins); } closeOverlay(); }
  else if (App.state === 'shop' && !App.next) { for (const of of App.shop.offers) if (!of.sold && G.coins >= of.price) { G.coins -= of.price; of.sold = true; applyChoice(of.o); } go('chapter', () => { loadChapter(G.chapter + 1); FX.clear(); }); }
  else if (App.state === 'chapter' && App.st > 0.2 && !App.next) go('play', () => Music.set('play'));
  else if (App.state === 'story' && App.st > 0.2 && !App.next) go('chapter');
  else if (App.state === 'memory' && App.st > 0.2 && !App.next) go('shop', () => rollShop());
}

/* ------------------------------ LOOP ------------------------------ */
let acc = 0, last = 0, fpsT = 0, fpsN = 0, fps = 0, fastN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  now /= 1000;
  let dt = Math.min(0.25, now - (last || now)); last = now;
  App.t += dt;
  fpsT += dt; fpsN++; if (fpsT >= 0.5) { fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (App.state === 'play' && !App.overlay && App.st > 2) Screen.watchFps(fps); }
  TurnHint.update(dt);
  Input.pollGamepad(); Input.updateStickEdges(); handlePadEvents();
  Screen.canvas.classList.toggle('padmode', Input.usingPad());
  // transitions
  if (App.next) { App.fade += dt * 4; if (App.fade >= 1) { App.fade = 1; const n = App.next; App.next = null; if (n.fn) n.fn(); setStateNow(n.state); if (n.state === 'play') App.overlay = App.overlay === 'pause' ? 'pause' : null; App.fadeDir = -1; } }
  else if (App.fade > 0) App.fade = Math.max(0, App.fade - dt * 3);
  App.st += dt;
  // gameplay input
  if (App.state === 'play' && G) {
    if (!App.overlay && !App.next) {
      if (Input.actP('dash') || Touch.dashP || Input.gpP(0) || Input.gpP(5) || Input.gpP(7)) { G.player.dashBuf = 0.12; if (Input.usingPad()) Input.rumble(0, 0.18, 60); }
      if ((Input.pauseP() || Touch.pauseP) && !G.dead && !G.won) { openOverlay('pause'); }
      if (DEBUG.on) debugKeys();
    }
    acc += dt * (DEBUG.speed || 1);
    let steps = 0;
    while (acc >= DT && steps < 8 * (DEBUG.speed || 1)) { stepGame(DT); acc -= DT; steps++; }
    if (acc > DT * 4) acc = 0;
    if (DEBUG.bot) botMenus();
  } else { acc = 0; if (DEBUG.bot && G) botMenus(); }
  // render
  // ?fast: sim-only mode for balance testing, renders rarely
  if (DEBUG.fast && (++fastN % 30) && App.state === 'play') return;
  const c = Screen.ctx;
  Screen.begin();
  UI.begin();
  const t = App.t;
  switch (App.state) {
    case 'boot': case 'title': screenTitle(c, t); break;
    case 'select': screenSelect(c, t); break;
    case 'story': screenStory(c, t); break;
    case 'chapter': screenChapter(c, t); break;
    case 'play': screenPlay(c, t, acc / DT); break;
    case 'shop': screenShop(c, t); break;
    case 'memory': screenMemory(c, t); break;
    case 'gameover': screenGameOver(c, t); break;
    case 'victory': screenVictory(c, t); break;
    case 'shrine': screenShrine(c, t); break;
    case 'grimoire': screenGrimoire(c, t); break;
    case 'bestiary': screenBestiary(c, t); break;
    case 'lore': screenLore(c, t); break;
    case 'settings': screenSettings(c, t); break;
    case 'credits': screenCredits(c, t); break;
    case 'accounts': screenAccounts(c, t); break;
    case 'gallery': screenGallery(c, t); break;
  }
  UI.end();
  if (App.state !== 'play') drawToasts(c, t);
  drawPadToast(c);
  if (App.fade > 0) { c.fillStyle = `rgba(4,2,6,${App.fade})`; c.fillRect(0, 0, W, H); }
  if (DEBUG.overlay) drawDebug(c);
  Screen.end();
  RunSave.tick(performance.now() / 1000);
  Input.endFrame();
}
function debugKeys() {
  if (Input.keyP('F1')) { G.xp = G.xpNext; G.levelQueue++; G.level++; G.xpNext = xpFor(G.level); }
  if (Input.keyP('F2')) G.time = chapterDef().bossAt - 3;
  if (Input.keyP('F4')) { for (const e of G.enemies) damageEnemy(e, 1e9, G.player.x, G.player.y, 0); if (G.boss) damageEnemy(G.boss, G.boss.hp * 0.25, 0, 0, 0, { noCrit: true }); }
  if (Input.keyP('F6')) DEBUG.god = !DEBUG.god;
  if (Input.keyP('F7')) { G.coins += 500; Save.data.coins += 500; }
  if (Input.keyP('F8')) G.chestQueue.push(1);
}
function drawDebug(c) {
  c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(W - 330, H - 200, 320, 190);
  c.font = '18px monospace'; c.fillStyle = '#9f9'; c.textAlign = 'left';
  const l = [`FPS ${fps.toFixed(0)}`, `state ${App.state} ${App.overlay || ''}`];
  if (G) l.push(`enemies ${G.enemies.length} proj ${G.proj.length}`, `ebul ${G.ebul.length} pick ${G.pickups.length}`, `parts ${FX.parts.length}`, `t ${G.time.toFixed(1)} lvl ${G.level} dps ${(G.dmgDealt / Math.max(1, G.total)).toFixed(0)}`);
  l.forEach((s, i) => c.fillText(s, W - 320, H - 180 + i * 26));
}

/* ------------------------------ BOOT ------------------------------ */
function boot() {
  Save.load();
  Screen.init();
  Input.init(Screen.canvas);
  initRenderAssets();
  TitleBG.init();
  window.addEventListener('keydown', e => { if (e.code === 'F3') { DEBUG.overlay = !DEBUG.overlay; e.preventDefault(); } if (e.code === 'KeyM' && e.ctrlKey) { Sound.muted = !Sound.muted; Sound.applyVolumes(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Input.clear(); if (App.state === 'play' && G && !App.overlay && !G.dead && !G.won) openOverlay('pause'); } });
  window.addEventListener('pointerdown', () => Sound.start(), { once: false });
  // phones only unlock sound when a finger lifts
  window.addEventListener('touchend', () => Sound.start());
  window.addEventListener('keydown', () => Sound.start());
  App.fade = 1;
  if (QS.has('gallery')) setStateNow('gallery');
  if (QS.has('bot')) { Sound.start(); setStateNow('title'); setTimeout(() => startRun(QS.get('mode') || 'campaign', QS.get('char') || 'wick', QS.has('hard')), 100); }
  requestAnimationFrame(frame);
}
const fontsReady = (document.fonts && document.fonts.load) ? Promise.race([
  Promise.all([document.fonts.load('400 40px "Pirata One"'), document.fonts.load('700 40px "Grenze"')]),
  new Promise(r => setTimeout(r, 2500)),
]) : Promise.resolve();
fontsReady.then(boot, boot);
