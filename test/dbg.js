const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,3).join(' ')));
  await pg.goto('file:///home/claude/lastwick/dist/index.html?bot=1&speed=8&god');
  await pg.waitForTimeout(3000);
  await pg.evaluate(() => { loadChapter(1); G.time = 505; });
  for (let i=0;i<8;i++){ await pg.waitForTimeout(3000);
    console.log(await pg.evaluate(() => JSON.stringify({st:App.state, ov:App.overlay, ch:G.chapter, t:G.time|0, boss: G.boss && [G.boss.id, G.boss.hp|0, G.boss.dead, G.boss.state], door:G.door, bd:G.bossDead, eff:G.effects.map(e=>e.kind).join(','), p:[G.player.x|0,G.player.y|0]})));
    if (i==2) await pg.evaluate(() => { if (G.boss) damageEnemy(G.boss, 1e7, 0,0,0,{noCrit:true}); });
  }
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
