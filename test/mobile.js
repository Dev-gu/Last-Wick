// Touch play on emulated phones: real touch events, both orientations, every menu.
//   node test/mobile.js [screenshot folder] [part]   parts: land port small tab desk (default: all, one after another)
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../dist/index.html');
const out = process.argv[2] || '/tmp/lastwick-mobile'; fs.mkdirSync(out, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const errs = [], part = process.argv[3], run = p => !part || part === p;
async function open(b, w, h) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2 });
  const pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
  pg.on('pageerror', e => errs.push(e.stack));
  await pg.goto(URL); await pg.waitForFunction(() => App.t > 0.5);
  const pts = {};
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(pts).map(([id, p]) => ({ id: +id, x: p[0], y: p[1] })) });
  // positions are given in game units and converted the same way the screen is drawn
  const css = (x, y) => pg.evaluate(([x, y]) => { const a = x * Screen.scale + Screen.ox, b = y * Screen.scale + Screen.oy; return Screen.rot ? [Screen.cw - b, a] : [a, b]; }, [x, y]);
  const T = {
    pg, ctx,
    down: async (id, x, y) => { pts[id] = await css(x, y); await send('touchStart'); },
    move: async (id, x, y) => { pts[id] = await css(x, y); await send('touchMove'); },
    up: async id => { delete pts[id]; await send('touchEnd'); },
    wait: ms => pg.waitForTimeout(ms),
    ev: (f, a) => pg.evaluate(f, a),
    shot: n => pg.screenshot({ path: out + '/' + n + '.png' }),
    st: () => pg.evaluate(() => App.state + (App.overlay ? ':' + App.overlay : '')),
    size: () => pg.evaluate(() => [W, H]),
  };
  T.tap = async (x, y) => { await T.down(9, x, y); await T.wait(60); await T.up(9); await T.wait(120); };
  T.btn = async id => { // tap a button by its id, wherever the layout put it
    await T.wait(700);
    const p = await pg.evaluate(id => { const i = UI.items.find(i => i.id === id); return i && [i.x + i.w / 2, i.y + i.h / 2]; }, id);
    if (!p) { ok(false, 'button ' + id + ' exists'); return; }
    await T.tap(p[0], p[1]);
  };
  T.until = async (s, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await T.st() === s) return true; await T.wait(100); } return false; };
  return T;
}
async function playthrough(T, tag) {
  await T.shot(tag + '_boot');
  const [W, H] = await T.size();
  await T.tap(W / 2, H / 2); ok(await T.until('title'), tag + ': a tap leaves the boot screen');
  await T.wait(700); await T.shot(tag + '_title');
  await T.btn('play'); ok(await T.until('select'), tag + ': Play'); await T.wait(600); await T.shot(tag + '_select');
  await T.btn('begin'); ok(await T.until('story'), tag + ': Light the Wick'); await T.wait(5000); await T.shot(tag + '_story');
  await T.tap(W / 2, H / 2); ok(await T.until('chapter'), tag + ': tap skips the story'); await T.wait(2500); await T.shot(tag + '_chapter');
  await T.tap(W / 2, H / 2); ok(await T.until('play'), tag + ': tap starts the chapter');
  await T.wait(1500); await T.shot(tag + '_play');
  await T.ev(() => { DEBUG.god = true; });
  // thumbstick
  const pos = () => T.ev(() => [G.player.x, G.player.y]);
  const p0 = await pos();
  await T.down(1, 300, H - 200); await T.move(1, 420, H - 200); await T.wait(700);
  const p1 = await pos(); ok(p1[0] - p0[0] > 60 && Math.abs(p1[1] - p0[1]) < 40, tag + `: dragging right moves right (${Math.round(p1[0] - p0[0])}, ${Math.round(p1[1] - p0[1])})`);
  await T.move(1, 420, H - 420); await T.move(1, 330, H - 560); await T.wait(700); await T.shot(tag + '_stick');
  const p2 = await pos(); ok(p2[1] < p1[1] - 40, tag + ': dragging up moves up');
  // second finger dashes while the first keeps steering
  await T.down(2, W - 170, H - 170); await T.wait(60);
  const dashed = await T.ev(() => G.player.dashCd > 0 && !!Touch.stick); await T.up(2);
  ok(dashed, tag + ': the other thumb dashes while moving');
  // level-up opens under a moving thumb: lifting it must not pick a card
  await T.ev(() => { G.levelQueue++; }); await T.wait(900);
  ok(await T.st() === 'play:levelup', tag + ': level-up opens'); await T.shot(tag + '_levelup');
  await T.up(1); await T.wait(200); ok(await T.st() === 'play:levelup', tag + ': lifting the steering thumb picks nothing');
  await T.btn('lu1'); ok(await T.st() === 'play', tag + ': tapping a card picks it');
  const q0 = await pos(); await T.wait(400); const q1 = await pos(); ok(Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) < 3, tag + ': lifting the thumb stops');
  // pause button
  const r = await T.ev(() => Touch.pauseRect()); await T.tap(r.x + r.s / 2, r.y + r.s / 2);
  ok(await T.st() === 'play:pause', tag + ': pause button'); await T.wait(300); await T.shot(tag + '_pause');
  await T.btn('resume'); ok(await T.st() === 'play', tag + ': resume');
}
(async () => {
  const b = await chromium.launch();
  let T;
  if (run('land')) {
  T = await open(b, 844, 390); await playthrough(T, 'land');
  // every other screen, with a filled-in save
  await T.ev(() => { const S = Save.data; S.coins = 4321; for (const k in S.unlocks) S.unlocks[k] = true; for (const k of Object.keys(ENEMIES).concat(Object.keys(BOSSES))) S.seen[k] = true; S.stats.bestChapter = 8; S.stats.wins = 1; S.wearCrown = true; });
  await T.ev(() => { for (const w of ['moths', 'bell', 'needles', 'crows', 'ichor']) addWeapon(w); for (const r of Object.keys(RELICS).slice(0, 6)) addRelic(r); G.coins = 5000; G.kills = 12345; G.xp = 0; G.levelQueue = 0; G.time = chapterDef().bossAt - 1; });
  await T.wait(6500); await T.shot('land_boss');
  await T.ev(() => { G.chestQueue.push(3); }); await T.wait(4500); await T.shot('land_chest');
  await T.btn('chestok');
  await T.ev(() => { openOverlay('pause'); }); await T.wait(300); await T.shot('land_pause2');
  await T.btn('abandon'); await T.wait(300); await T.shot('land_abandon'); await T.btn('ab_no');
  await T.btn('psettings'); await T.until('settings'); await T.wait(500); await T.shot('land_settings');
  // drag scrolls, and a drag that starts on a button does not press it
  const [W, H] = await T.size(), s0 = await T.ev(() => JSON.stringify(Save.data.settings));
  await T.down(3, W / 2, 600); for (let y = 580; y >= 200; y -= 40) { await T.move(3, W / 2, y); await T.wait(16); } await T.up(3); await T.wait(500);
  ok(await T.ev(() => Scroll.st.settings.y) > 200, 'settings scroll by dragging'); ok(await T.ev(() => JSON.stringify(Save.data.settings)) === s0, 'dragging changes no setting');
  await T.shot('land_settings2');
  await T.btn('rumble'); ok(await T.ev(() => JSON.stringify(Save.data.settings)) !== s0, 'a button in a scrolled list can be tapped');
  await T.btn('back'); ok(await T.until('play:pause'), 'settings go back to the paused run');
  for (const [st, prep] of [['memory'], ['shop', () => rollShop()], ['title'], ['select'], ['shrine'], ['grimoire'], ['bestiary'], ['accounts'], ['credits'], ['settings', () => { App.settingsBack = 'title'; }], ['gameover'], ['victory']]) {
    await T.ev(([st, prep]) => { App.overlay = null; if (prep) eval('(' + prep + ')()'); if (st === 'gameover' || st === 'victory') { Save.data.run = null; } setStateNow(st); }, [st, prep && prep.toString()]);
    await T.wait(st === 'memory' ? 6000 : 1500); await T.shot('x_' + st);
    if (st === 'victory') { await T.wait(7000); await T.shot('x_victory1'); await T.wait(3000); await T.shot('x_victory2'); }
    if (st === 'bestiary') {
      await T.down(3, W / 2, 600); for (let y = 580; y >= 120; y -= 40) { await T.move(3, W / 2, y); await T.wait(16); } await T.up(3); await T.wait(900); await T.shot('x_bestiary2');
      ok(await T.st() === 'bestiary', 'dragging the bestiary opens nothing');
      await T.btn('bt_queen'); ok(await T.until('lore'), 'tapping a creature opens its lore'); await T.wait(700); await T.shot('x_lore');
      const sel = await T.ev(() => App.lore.sel);
      await T.down(3, 200, 300); for (let y = 320; y <= 600; y += 40) { await T.move(3, 200, y); await T.wait(16); } await T.up(3); await T.wait(600);
      ok(await T.ev(() => App.lore.sel) === sel, 'dragging the lore list keeps the open page'); await T.shot('x_lore2');
    }
  }
  await T.ctx.close();
  }
  // held upright: the game is drawn sideways and touches follow it
  if (run('port')) {
  T = await open(b, 390, 844); ok(await T.ev(() => Screen.rot), 'upright phone draws sideways'); await playthrough(T, 'port');
  await T.pg.setViewportSize({ width: 844, height: 390 }); await T.wait(700);
  ok(await T.ev(() => !Screen.rot && Screen.compact), 'turning the phone switches to the normal view'); await T.ctx.close();
  }
  // small phone with the browser bars showing, and a tablet
  if (run('small')) {
  T = await open(b, 667, 331); await playthrough(T, 'se');
  await T.ev(() => { Save.data.coins = 4321; rollShop(); setStateNow('shop'); }); await T.wait(1000); await T.shot('se_shop');
  await T.ev(() => { G.rerolls = 1; setStateNow('play'); openOverlay('levelup'); App.ov.choices = rollChoices(4); }); await T.wait(1000); await T.shot('se_levelup4');
  await T.ev(() => { App.overlay = null; setStateNow('accounts'); }); await T.wait(700); await T.shot('se_accounts'); await T.btn('acc_new'); await T.wait(300); await T.shot('se_modal'); await T.ctx.close();
  }
  if (run('tab')) { T = await open(b, 1024, 768); ok(await T.ev(() => !Screen.compact && W === 1920), 'tablets keep the full layout'); await playthrough(T, 'tab'); await T.ctx.close(); }
  // desktop is untouched
  if (run('desk')) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); await pg.goto(URL); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => W === 1920 && H === 1080 && ZOOM === ZOOM_FULL && !Screen.touch && !Touch.visible()), 'desktop layout and zoom are unchanged');
  }
  await b.close();
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join('\n'));
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
