const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  pg.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push('CONSOLE ' + m.text()); });
  const url = 'file:///home/claude/lastwick/dist/index.html' + (process.argv[2] || '');
  await pg.goto(url);
  await pg.waitForTimeout(3500);
  const out = '/tmp/claude-0/shots/';
  await pg.screenshot({ path: out + 'a_boot.png' });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(800);
  await pg.screenshot({ path: out + 'b_title.png' });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(900);
  await pg.screenshot({ path: out + 'c_select.png' });
  const secs = +(process.argv[3] || 0);
  if (secs) {
    await pg.evaluate(() => { DEBUG.bot = true; startRun('campaign', 'wick', false); });
    for (let i = 0; i < secs / 5; i++) { await pg.waitForTimeout(5000); await pg.screenshot({ path: out + 'play_' + i + '.png' }); }
    console.log(await pg.evaluate(() => JSON.stringify({ st: App.state, ov: App.overlay, t: G && G.time, lvl: G && G.level, hp: G && G.player.hp, en: G && G.enemies.length, k: G && G.kills })));
  }
  console.log(errs.slice(0, 15).join('\n') || 'no errors');
  await b.close();
})();
