// Before/after pairs for every redrawn creature. Usage: node test/compare.js <before.html> <after.html> <outPrefix>
const { chromium } = require('playwright');
const START = ['mourn', 'grub', 'eye', 'scarecrow', 'effigy'];
async function tiles(b, html) {
  const pg = await b.newPage(); await pg.goto('file://' + html); await pg.waitForTimeout(1200);
  const r = await pg.evaluate((START) => {
    const out = { enemies: {}, bosses: {} };
    const tile = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = '#1c1622'; c.fillRect(0, 0, w, h); draw(c); return cv.toDataURL(); };
    for (const id of Object.keys(ENEMIES)) { if (START.includes(id) || id === 'minileech' || !EnemyArt[id]) continue; const d = ENEMIES[id], sc = Math.min(3, 78 / d.r);
      out.enemies[id] = tile(240, 240, c => { c.translate(120, 116); c.scale(sc, sc); WorldArt.shadow(c, 0, d.r * 0.9, d.r * 0.9); EnemyArt[id](c, d.r, 1.7, { seed: 3, look: 0.4, face: 1, phase: 'in', state: 'move', charge: 0, st: 1, fuse: 0 }); }); }
    for (const id of Object.keys(BOSSES)) { const d = BOSSES[id], sc = 122 / 85;
      out.bosses[id] = tile(440, 470, c => { c.translate(220, 290); c.scale(sc, sc); WorldArt.shadow(c, 0, d.r * 0.95, d.r * 1.1); BossArt[id](c, d.r, 2.4, { phase: 1, state: 'idle', look: 0.3, face: 1, mouth: 0, ring: 0, seed: 1, st: 1 }); }); }
    return out;
  }, START);
  await pg.close(); return r;
}
(async () => {
  const [bh, ah, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const B = await tiles(b, bh), A = await tiles(b, ah);
  const pg = await b.newPage(); await pg.goto('file://' + ah); await pg.waitForTimeout(800);
  const res = await pg.evaluate(async ([B, A]) => {
    const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
    const names = { ...Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, v.name])), ...Object.fromEntries(Object.entries(BOSSES).map(([k, v]) => [k, v.name])) };
    const sheet = async (kind, tw, th, cols, title) => {
      const ids = Object.keys(A[kind]), pw = tw * 2 + 16, ph = th + 54, rows = Math.ceil(ids.length / cols);
      const cv = document.createElement('canvas'); cv.width = cols * (pw + 24) + 24; cv.height = rows * (ph + 24) + 100; const c = cv.getContext('2d');
      c.fillStyle = '#120d18'; c.fillRect(0, 0, cv.width, cv.height);
      txt(c, title, cv.width / 2, 46, 40, P.flame2, { lw: 7 });
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i], x = 24 + (i % cols) * (pw + 24), y = 90 + Math.floor(i / cols) * (ph + 24);
        c.fillStyle = '#241a2e'; c.fillRect(x - 8, y - 8, pw + 16, ph + 16);
        c.drawImage(await load(B[kind][id]), x, y); c.drawImage(await load(A[kind][id]), x + tw + 16, y);
        txt(c, 'BEFORE', x + tw / 2, y + 18, 18, '#8f86a8', { lw: 4 }); txt(c, 'AFTER', x + tw * 1.5 + 16, y + 18, 18, P.flame2, { lw: 4 });
        txt(c, names[id], x + pw / 2, y + th + 30, kind === 'bosses' ? 32 : 26, P.bone, { lw: 5 });
      }
      return cv.toDataURL();
    };
    return { enemies: await sheet('enemies', 240, 240, 3, 'Enemies: before and after'), bosses: await sheet('bosses', 440, 470, 2, 'Bosses: before and after') };
  }, [B, A]);
  const fs = require('fs'); for (const k in res) fs.writeFileSync(out + '_' + k + '.png', Buffer.from(res[k].split(',')[1], 'base64'));
  await b.close();
})();
