// Renders contact sheets of every enemy and boss. Usage: node test/sheet.js <html> <outPrefix>
const { chromium } = require('playwright');
(async () => {
  const [html, out] = [process.argv[2], process.argv[3]];
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('file://' + html); await pg.waitForTimeout(1500);
  const sheets = await pg.evaluate(() => {
    const START = ['mourn', 'grub', 'eye', 'scarecrow', 'effigy'];
    const mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    const bg = (c, w, h) => { c.fillStyle = '#1c1622'; c.fillRect(0, 0, w, h); };
    const label = (c, s, x, y, col) => { txt(c, s, x, y, 22, col || P.bone, { lw: 5 }); };
    const res = {};
    // enemies
    const ids = Object.keys(ENEMIES).filter(id => EnemyArt[id]);
    const cols = 7, cw = 250, ch = 250, rows = Math.ceil(ids.length / cols);
    let cv = mk(cols * cw, rows * ch + 110), c = cv.getContext('2d'); bg(c, cv.width, cv.height);
    txt(c, 'Enemies (gold name = Chapter I starter, unchanged)', cv.width / 2, 36, 30, P.flame2, { lw: 6 });
    ids.forEach((id, i) => {
      const x = (i % cols) * cw + cw / 2, y = Math.floor(i / cols) * ch + 110 + ch / 2 - 20, d = ENEMIES[id];
      const sc = Math.min(2.6, 70 / d.r);
      c.save(); c.translate(x, y); c.scale(sc, sc);
      WorldArt.shadow(c, 0, d.r * 0.9, d.r * 0.9);
      EnemyArt[id](c, d.r, 1.3 + i * 0.37, { seed: i * 7.3, look: 0.4, face: 1, phase: 'in', state: 'move', charge: 0, st: 1, fuse: 0, wob: 0, blink: false });
      c.restore();
      label(c, d.name, x, y + 105, START.includes(id) ? P.gold : P.bone);
    });
    res.enemies = cv.toDataURL();
    // bosses
    const bids = Object.keys(BOSSES); const bc = 4, bw = 480, bh = 540;
    cv = mk(bc * bw, Math.ceil(bids.length / bc) * bh + 70); c = cv.getContext('2d'); bg(c, cv.width, cv.height);
    txt(c, 'Bosses', cv.width / 2, 36, 30, P.flame2, { lw: 6 });
    bids.forEach((id, i) => {
      const x = (i % bc) * bw + bw / 2, y = Math.floor(i / bc) * bh + 70 + bh / 2 + 10, d = BOSSES[id];
      const sc = Math.min(1.6, 150 / d.r);
      c.save(); c.translate(x, y); c.scale(sc, sc);
      WorldArt.shadow(c, 0, d.r * 0.95, d.r * 1.1);
      BossArt[id](c, d.r, 2.1 + i, { phase: 1, state: 'idle', look: 0.3, face: 1, mouth: 0, ring: 0, aim: 0, seed: i, st: 1 });
      c.restore();
      label(c, d.name, x, y + 205);
    });
    res.bosses = cv.toDataURL();
    return res;
  });
  const fs = require('fs');
  for (const k in sheets) fs.writeFileSync(out + '_' + k + '.png', Buffer.from(sheets[k].split(',')[1], 'base64'));
  await b.close();
})();
