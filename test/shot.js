const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file:///home/claude/lastwick/dist/index.html' + process.argv[2]);
  await pg.waitForTimeout(+(process.argv[4] || 3000));
  await pg.screenshot({ path: process.argv[3] });
  console.log(errs.join('\n') || 'ok'); await b.close();
})();
