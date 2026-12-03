// "Statue test": put a given build in a given chapter, never move, never dash.
// Usage: node test/statue.js <chapterIdx> <buildName> [startTime] [seconds]
const { chromium } = require('playwright');
const BUILDS = {
  start: { w: { ember: 1 }, r: {} },
  ok2: { w: { ember: 4, moths: 3, hexcandle: 3 }, r: { blackcandle: 1, heart: 1 } },
  strong3: { w: { ember: 6, hexcandle: 6, thorns: 5, moths: 4, wail: 3 }, r: { blackcandle: 4, watch: 4, eyes: 2, moon: 3, heart: 2, veil: 2, tooth: 2 } },
  strong4: { w: { ember: 6, hexcandle: 6, thorns: 6, moths: 6, wail: 5, scythe: 4 }, r: { blackcandle: 5, watch: 5, eyes: 2, moon: 4, nail: 3, heart: 3, veil: 3, tooth: 3 } },
  ch1mid: { w: { ember: 4, hexcandle: 5, thorns: 1, scythe: 1 }, r: { foot: 1 } },
  ch1end: { w: { ember: 4, hexcandle: 6, thorns: 1, scythe: 3, moths: 1 }, r: { foot: 2, wings: 2, heart: 1, nail: 1, veil: 1 } },
  bot2: { w: { ember: 4, hexcandle: 6, thorns: 3, scythe: 6, moths: 2, wail: 2 }, r: { foot: 2, wings: 2, heart: 2, nail: 1, veil: 1, eyes: 1, sandglass: 1 } },
  bot3: { w: { ember: 6, hexcandle: 6, thorns: 6, scythe: 6, moths: 6, wail: 6 }, r: { foot: 4, wings: 4, heart: 2, nail: 4, veil: 3, eyes: 2, sandglass: 5 } },
  maxed: { w: { ember: 6, hexcandle: 6, thorns: 6, moths: 6, wail: 6, scythe: 6 }, r: { blackcandle: 5, watch: 5, eyes: 2, moon: 5, nail: 5, heart: 5, veil: 3, tooth: 5, lens: 5, sandglass: 5 } },
};
(async () => {
  const [ch, bn, t0, secs] = [+(process.argv[2] || 2), process.argv[3] || 'strong3', +(process.argv[4] || 200), +(process.argv[5] || 90)];
  const tune = process.env.TUNE ? JSON.parse(process.env.TUNE) : null;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  if (process.env.MOVE) await pg.addInitScript(() => { window.__move = 1; });
  await pg.goto('file:///home/claude/lastwick/dist/index.html?speed=4' + (process.env.SHOT ? '' : '&fast'));
  await pg.waitForTimeout(1200);
  await pg.evaluate(([ch, B, t0, tune]) => {
    if (tune) Object.assign(OVER_TUNE, tune);
    if (window.__move) DEBUG.bot = true;
    Sound.start(); Save.data.seenTutorial = true;
    App.next = null; FX.clear(); newRun('campaign', 'wick', false);
    setStateNow('play'); App.overlay = null; App.fade = 0;
    G.weapons = []; for (const [id, l] of Object.entries(B.w)) { addWeapon(id, true); for (let i = 1; i < l; i++) addWeapon(id, true); }
    G.relics = {}; for (const [id, n] of Object.entries(B.r)) G.relics[id] = n;
    loadChapter(ch); computeStats(); G.player.hp = G.stats.maxHp; G.time = t0; G.evIdx = 0;
    while (G.evIdx < chapterDef().events.length && chapterDef().events[G.evIdx][0] < t0) G.evIdx++;
    G.level = 30; G.xpNext = 1e12; G.levelQueue = 0;
    window.__minHp = 1e9; window.__lost = 0; let last = G.player.hp;
    setInterval(() => { if (!G) return; G.levelQueue = 0; G.chestQueue.length = 0; if (App.overlay) App.overlay = null; const h = G.player.hp; if (h < last) window.__lost += last - h; last = h; window.__minHp = Math.min(window.__minHp, h); }, 50);
  }, [ch, BUILDS[bn], t0, tune]);
  const t = Date.now(); let r;
  while (true) {
    await pg.waitForTimeout(3000);
    r = await pg.evaluate(() => ({ t: G.time | 0, hp: G.player.hp | 0, max: G.stats.maxHp, dead: G.dead, en: G.enemies.length, k: G.kills, lost: __lost | 0, min: __minHp | 0, dps: buildDPS() | 0, ov: G.over ? +G.over.toFixed(2) : 0, pr: +(G.pressure || 0).toFixed(2), boss: !!G.boss }));
    if (process.env.SHOT) await pg.screenshot({ path: '/tmp/claude-0/shots/statue_' + (r.t) + '.png' });
    if (r.dead || r.boss || Date.now() - t > secs * 1000 / 4 * 1.1) break;
  }
  console.log(`${process.env.MOVE ? "MOVE " : "STILL"} ch${ch + 1} ${bn}: ${r.dead ? 'DIED at t' + r.t : 'alive t' + r.t + ' hp' + r.hp + '/' + r.max} lost${r.lost} (${(r.lost / Math.max(1, r.t - t0) * 60) | 0}/min) kills${r.k} en${r.en} dps${r.dps} over${r.ov} pr${r.pr}`);
  if (errs.length) console.log(errs.slice(0, 5).join('\n'));
  await b.close();
})();
