// Continue-a-run: autosave, close/reopen, resume mid-chapter, mid-boss and at the shop,
// death deletes the run, transfer codes carry it.  node test/runsave.js
const { chromium } = require('playwright');
const URL = 'file:///home/claude/lastwick/dist/index.html';
const out = '/tmp/claude-0/shots/';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  let pg = await ctx.newPage();
  const errs = []; const watch = p => p.on('pageerror', e => errs.push(e.message));
  watch(pg);
  await pg.goto(URL); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(1200);
  // play a little of Chapter III with a build
  const before = await pg.evaluate(() => {
    DEBUG.god = true; Sound.start(); setStateNow('play');
    newRun('campaign', 'moth', false); loadChapter(2);
    addWeapon('ember'); addWeapon('moths'); addWeapon('moths'); addRelic('heart'); addRelic('lens'); G.coins = 123; G.level = 9; G.kills = 456;
    for (let i = 0; i < 600; i++) stepGame(DT);
    return { lvl: G.level, coins: G.coins, kills: G.kills, ch: G.chapter, t: G.time, w: G.weapons.map(w => w.id + w.lvl).join(), r: JSON.stringify(G.relics) };
  });
  await pg.waitForTimeout(4600); // autosave runs every few seconds on its own
  let r = await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('lastwick_save_v1')); return s.run && { ch: s.run.chapter, phase: s.run.phase }; });
  ok(r && r.ch === 2 && r.phase === 'play', 'autosave stored the run ' + JSON.stringify(r));
  // close the tab without pressing anything, reopen
  await pg.evaluate(() => { for (let i = 0; i < 60; i++) stepGame(DT); window.__t = G.time; });
  const tClose = await pg.evaluate(() => window.__t);
  await pg.close({ runBeforeUnload: true });
  pg = await ctx.newPage(); watch(pg);
  await pg.goto(URL); await pg.waitForTimeout(1500);
  r = await pg.evaluate(() => ({ has: RunSave.has(), t: Save.data.run && Save.data.run.time, d: RunSave.has() && RunSave.describe() }));
  ok(r.has && Math.abs(r.t - tClose) < 0.5, 'closing the tab saves the latest moment ' + JSON.stringify(r) + ' vs ' + tClose.toFixed(2));
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(700);
  await pg.screenshot({ path: out + 'run_title.png' });
  await pg.evaluate(() => RunSave.resume()); await pg.waitForTimeout(1500);
  r = await pg.evaluate(() => ({ st: App.state, ov: App.overlay, lvl: G.level, coins: G.coins, kills: G.kills, ch: G.chapter, t: G.time, w: G.weapons.map(w => w.id + w.lvl).join(), r: JSON.stringify(G.relics), hp: G.player.hp, max: G.stats.maxHp }));
  await pg.screenshot({ path: out + 'run_resumed.png' });
  ok(r.st === 'play' && r.ov === 'pause', 'resumes paused in the run');
  ok(r.lvl === before.lvl && r.coins >= before.coins && r.kills >= before.kills && r.ch === 2 && r.w === before.w && r.r === before.r && Math.abs(r.t - tClose) < 0.5, 'build, chapter and clock restored ' + JSON.stringify(r));
  // mid-boss
  r = await pg.evaluate(() => { closeOverlay(); G.time = chapterDef().bossAt; for (let i = 0; i < 200; i++) { stepGame(DT); App.overlay = null; G.levelQueue = 0; G.chestQueue.length = 0; } G.boss.hp = G.boss.maxHp * 0.4; RunSave.save(); return !!G.boss; });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => RunSave.resume()); await pg.waitForTimeout(1500);
  r = await pg.evaluate(() => ({ boss: !!G.boss, frac: G.boss && G.boss.hp / G.boss.maxHp }));
  ok(r.boss && Math.abs(r.frac - 0.4) < 0.01, 'boss returns with the health it had ' + JSON.stringify(r));
  // chapter cleared, at the shop
  await pg.evaluate(() => { G.boss = null; G.bossDead = true; rollShop(); App.shop.offers[0].sold = true; App.overlay = null; setStateNow('shop'); RunSave.save(); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => RunSave.resume()); await pg.waitForTimeout(1500);
  r = await pg.evaluate(() => ({ st: App.state, ch: G.chapter, sold: App.shop.offers[0].sold }));
  ok(r.st === 'shop' && r.ch === 2 && r.sold, 'resumes at Tallow\'s shop after a cleared chapter ' + JSON.stringify(r));
  await pg.screenshot({ path: out + 'run_shop.png' });
  // transfer code carries the run
  const code = await pg.evaluate(() => Profiles.exportCode());
  const pg2 = await (await b.newContext()).newPage(); watch(pg2);
  await pg2.goto(URL); await pg2.waitForTimeout(1200);
  r = await pg2.evaluate(c => { const x = Profiles.parseCode(c); Profiles.switchTo(Profiles.create(x.name, x.save)); return RunSave.has() && RunSave.describe(); }, code);
  ok(!!r, 'transfer code brings the saved run: ' + r);
  // death deletes it immediately
  await pg.evaluate(() => { go('chapter', () => { loadChapter(G.chapter + 1); }); });
  await pg.waitForTimeout(1500);
  r = await pg.evaluate(() => { setStateNow('play'); DEBUG.god = false; G.player.inv = 0; G.player.dashT = 0; G.reviveLeft = 0; hurtPlayer(99999, 0, 0); return { dead: G.dead, run: Save.data.run, stored: JSON.parse(localStorage.getItem('lastwick_save_v1')).run }; });
  ok(r.dead && r.run === null && r.stored === null, 'dying deletes the saved run at once');
  await pg.waitForTimeout(4600);
  r = await pg.evaluate(() => JSON.parse(localStorage.getItem('lastwick_save_v1')).run);
  ok(r === null, 'nothing re-saves a dead run');
  // save & quit from the pause menu
  await pg.evaluate(() => { newRun('endless', 'wick', true); setStateNow('play'); for (let i = 0; i < 120; i++) stepGame(DT); openOverlay('pause'); });
  await pg.waitForTimeout(500); await pg.screenshot({ path: out + 'run_pause.png' });
  r = await pg.evaluate(() => { RunSave.save(); return RunSave.describe(); });
  ok(/Endless/.test(r) && /Hard/.test(r), 'endless hard runs save too: ' + r);
  // a new run replaces the saved one
  r = await pg.evaluate(() => { startRun('campaign', 'wick', false); return Save.data.run; });
  ok(r === null, 'starting a new run clears the old save');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
