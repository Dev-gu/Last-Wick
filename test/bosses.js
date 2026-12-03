const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,3).join(' ')));
  await pg.goto('file:///home/claude/lastwick/dist/index.html?bot=1&god');
  await pg.waitForTimeout(2500);
  const chs = (process.argv[2]||'0,1,2,3,4').split(',').map(Number);
  for (const ch of chs) {
    await pg.evaluate((ch) => { loadChapter(ch); for (const id of ['ember','thorns','hexcandle','wail','moths']) { addWeapon(id); addWeapon(id); addWeapon(id);} G.time = 200; }, ch);
    await pg.waitForTimeout(6000);
    await pg.screenshot({ path: `/tmp/claude-0/shots/ch${ch}_a.png` });
    await pg.evaluate(() => { G.time = chapterDef().bossAt - 1; });
    await pg.waitForTimeout(+(process.argv[3]||9000));
    await pg.screenshot({ path: `/tmp/claude-0/shots/ch${ch}_b.png` });
    await pg.waitForTimeout(4000);
    await pg.screenshot({ path: `/tmp/claude-0/shots/ch${ch}_c.png` });
    console.log(ch, await pg.evaluate(() => `${App.state} ${App.overlay} boss ${G.boss && (G.boss.hp|0)} en ${G.enemies.length}`));
  }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
