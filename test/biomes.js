const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
 const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
 await pg.goto('file:///home/claude/lastwick/dist/index.html?god'); await pg.waitForTimeout(1500);
 for (const ch of (process.argv[2] ? process.argv[2].split(',').map(Number) : [2, 4, 6])) {
   await pg.evaluate(ch => { Sound.start(); startRun('campaign', 'wick', false); }, ch); await pg.waitForTimeout(400);
   await pg.evaluate(ch => { loadChapter(ch); G.time = 300; for (let i = 0; i < 4; i++) addWeapon('ember'); addWeapon('thorns'); setStateNow('play'); App.overlay = null; }, ch);
   await pg.waitForTimeout(6000);
   await pg.evaluate(() => { for (let i = 0; i < 4; i++) { const e = spawnEnemy(chapterDef().pool[i % 3][0], G.player.x + 200 + i * 60, G.player.y - 120); applyAffix(e, AFFIX_ORDER[i]); } });
   await pg.waitForTimeout(1200);
   await pg.screenshot({ path: '/tmp/claude-0/shots/ch' + ch + '_a.png' });
   await pg.evaluate(() => { G.time = chapterDef().bossAt; DEBUG.god = true; }); for (let k = 0; k < 18; k++) { await pg.evaluate(() => { G.levelQueue = 0; G.chestQueue.length = 0; App.overlay = null; G.hints = []; }); await pg.waitForTimeout(500); }
   await pg.screenshot({ path: '/tmp/claude-0/shots/ch' + ch + '_b.png' });
 }
 await pg.evaluate(() => { G.chapter = 2; setStateNow('memory'); }); await pg.waitForTimeout(5000);
 await pg.screenshot({ path: '/tmp/claude-0/shots/memory.png' });
 await pg.evaluate(() => { G.chapter = 4; rollShop(); setStateNow('shop'); }); await pg.waitForTimeout(800);
 await pg.screenshot({ path: '/tmp/claude-0/shots/shop2.png' });
 await pg.evaluate(() => { App.overlay = 'pause'; setStateNow('play'); App.overlay = 'pause'; }); await pg.waitForTimeout(800);
 await pg.screenshot({ path: '/tmp/claude-0/shots/pause2.png' });
 console.log(errs.join('\n') || 'ok'); await b.close(); })();
