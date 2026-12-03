// logs build DPS vs chapter HP curve during a god-bot campaign run
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file:///home/claude/lastwick/dist/index.html' + (process.argv[2] || '?bot=1&speed=8&god&fast'));
  const total = +(process.argv[3] || 600);
  for (let i = 0; i < total / 10; i++) {
    await pg.waitForTimeout(10000);
    console.log(await pg.evaluate(() => { if (!G || App.state !== 'play') return App.state; const df = difficulty(), C = chapterDef(); return `ch${G.chapter} t${G.time | 0} lvl${G.level} dps${buildDPS().toFixed(0)} base${(C.hp * (1 + 0.55 * df.tt)).toFixed(2)} ehp${df.hp.toFixed(2)} D${df.D} ${df.over ? 'over' + df.over.toFixed(2) : ''} hp${G.player.hp | 0}/${G.stats.maxHp} arm${G.stats.armor} en${G.enemies.length} w:${G.weapons.map(w => w.id + w.lvl).join(',')} r:${Object.entries(G.relics).map(([k, v]) => k + v).join(',')}`; }));
  }
  console.log(errs.slice(0, 5).join('\n') || 'no errors'); await b.close();
})();
