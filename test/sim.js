const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n')[1]));
  const q = process.argv[2] || '?bot=1&speed=6&god';
  await pg.goto('file:///home/claude/lastwick/dist/index.html' + q);
  const total = +(process.argv[3] || 120);
  for (let i = 0; i < total / 10; i++) {
    await pg.waitForTimeout(10000);
    const r = await pg.evaluate(() => G ? `${App.state}${App.overlay?'/'+App.overlay:''} ch${G.chapter} t${G.time|0} tot${G.total|0} lvl${G.level} hp${G.player.hp|0}/${G.stats.maxHp} en${G.enemies.length} k${G.kills} coins${G.coins} boss${G.boss?(G.boss.hp|0)+'/'+(G.boss.maxHp|0):'-'} door${G.door?(G.door.x|0)+','+(G.door.y|0)+' p'+(G.player.x|0)+','+(G.player.y|0):'-'} eff${G.effects.length} dps${(G.dmgDealt/Math.max(1,G.total))|0} w:${G.weapons.map(w=>w.id+w.lvl).join(',')}` : App.state);
    console.log(r);
    if (process.argv[4]) await pg.screenshot({ path: '/tmp/claude-0/shots/sim_' + i + '.png' });
  }
  console.log(errs.slice(0,10).join('\n') || 'no errors'); await b.close();
})();
