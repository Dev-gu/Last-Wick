const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage();
 await pg.goto('file:///home/claude/lastwick/dist/index.html');
 await pg.evaluate(() => localStorage.setItem('lastwick_save_v1', JSON.stringify({ v: 1, coins: 77, settings: { aim: 'hybrid' } })));
 await pg.reload(); await pg.waitForTimeout(1500);
 console.log(await pg.evaluate(() => JSON.stringify([Save.data.settings.aim, Save.data.coins, Save.data.aimV2])));
 await pg.evaluate(() => { Save.data.settings.aim = 'mouse'; Save.write(); }); await pg.reload(); await pg.waitForTimeout(1500);
 console.log(await pg.evaluate(() => Save.data.settings.aim)); await b.close(); })();
