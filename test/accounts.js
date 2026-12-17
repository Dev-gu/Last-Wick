// Accounts, transfer codes, camera/shake settings and the Chapter I signature-card boost.
// node test/accounts.js  (writes screenshots to /tmp/claude-0/shots/)
const { chromium } = require('playwright');
const URL = 'file:///home/claude/lastwick/dist/index.html';
const out = '/tmp/claude-0/shots/';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL);
  // an old (pre-accounts) save with shake off
  const legacy = { v: 1, coins: 4321, aimV2: true, stats: { runs: 17, kills: 900, bestChapter: 3 }, unlocks: { moth: true }, settings: { shake: 0, aim: 'hybrid' } };
  await pg.evaluate(l => { localStorage.clear(); localStorage.setItem('lastwick_save_v1', JSON.stringify(l)); }, legacy);
  await pg.reload(); await pg.waitForTimeout(1500);
  let r = await pg.evaluate(() => ({ coins: Save.data.coins, moth: Save.data.unlocks.moth, cam: Save.data.settings.camFollow, aim: Save.data.settings.aim, n: Profiles.list().length, key: Save.key, raw: JSON.parse(localStorage.getItem('lastwick_save_v1')).coins }));
  ok(r.coins === 4321 && r.moth && r.raw === 4321 && r.key === 'lastwick_save_v1' && r.n === 1, 'legacy save kept as the first account ' + JSON.stringify(r));
  ok(r.cam === false && r.aim === 'hybrid', 'shake-off players also get the still camera');
  // new account, bringing progress
  r = await pg.evaluate(() => { const id = Profiles.create('Aiden', JSON.parse(JSON.stringify(Save.data))); Profiles.switchTo(id); return { coins: Save.data.coins, key: Save.key, name: Profiles.current().name }; });
  ok(r.coins === 4321 && r.key !== 'lastwick_save_v1' && r.name === 'Aiden', 'new account copies device progress');
  await pg.evaluate(() => { Save.data.coins = 10; Save.write(); });
  // a fresh account keeps device settings but no progress
  r = await pg.evaluate(() => { const id = Profiles.create('Fresh', null); Profiles.switchTo(id); return { coins: Save.data.coins, cam: Save.data.settings.camFollow, shake: Save.data.settings.shake }; });
  ok(r.coins === 0 && r.cam === false && r.shake === 0, 'fresh account starts empty with this device\'s settings');
  // reload keeps the active account; original untouched
  await pg.reload(); await pg.waitForTimeout(1200);
  r = await pg.evaluate(() => ({ name: Profiles.current().name, orig: JSON.parse(localStorage.getItem('lastwick_save_v1')).coins, n: Profiles.list().length }));
  ok(r.name === 'Fresh' && r.orig === 4321 && r.n === 3, 'reload keeps the active account and original save ' + JSON.stringify(r));
  // transfer code round-trip into a brand-new browser
  const code = await pg.evaluate(() => { Profiles.switchTo(Profiles.list().find(p => p.name === 'Aiden').id); return Profiles.exportCode(); });
  const bad = await pg.evaluate(c => Profiles.parseCode(c.slice(0, -3) + 'zzz').error, code);
  ok(!!bad, 'tampered code is rejected');
  const pg2 = await (await b.newContext()).newPage({ viewport: { width: 1920, height: 1080 } });
  pg2.on('pageerror', e => errs.push(e.message));
  await pg2.goto(URL); await pg2.waitForTimeout(1200);
  r = await pg2.evaluate(c => { const x = Profiles.parseCode(c); const id = Profiles.create(x.name, x.save); Profiles.switchTo(id); return { coins: Save.data.coins, name: Profiles.current().name, n: Profiles.list().length }; }, code);
  ok(r.coins === 10 && r.name === 'Aiden' && r.n === 2, 'transfer code moves an account to another browser ' + JSON.stringify(r));
  // remove rules
  r = await pg.evaluate(() => ({ act: Profiles.remove(Profiles.current().id), other: Profiles.remove(Profiles.list().find(p => p.name === 'Fresh').id), n: Profiles.list().length }));
  ok(!r.act && r.other && r.n === 2, 'cannot remove the account in use; can remove another');
  // UI screenshots
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: out + 'acc_title.png' });
  await pg.evaluate(() => setStateNow('accounts')); await pg.waitForTimeout(700);
  await pg.screenshot({ path: out + 'acc_list.png' });
  await pg.evaluate(() => newAccountDialog()); await pg.waitForTimeout(400);
  await pg.keyboard.type('Moth fan'); await pg.screenshot({ path: out + 'acc_new.png' });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  r = await pg.evaluate(() => ({ name: Profiles.current().name, open: TextModal.isOpen(), state: App.state }));
  ok(r.name === 'Moth fan' && !r.open && r.state === 'accounts', 'typing in the dialog creates the account and does not move the menu ' + JSON.stringify(r));
  await pg.evaluate(() => exportCodeDialog()); await pg.waitForTimeout(400); await pg.screenshot({ path: out + 'acc_code.png' });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  await pg.evaluate(() => { App.settingsBack = 'title'; setStateNow('settings'); }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: out + 'acc_settings.png' });
  // camera: with sway off the camera sits exactly on the player
  r = await pg.evaluate(() => { Save.data.settings.camFollow = false; FX.clear(); newRun('campaign', 'wick', false); setStateNow('play'); for (let i = 0; i < 120; i++) { Input.down.KeyD = true; stepGame(DT); } Input.down.KeyD = false; return { dx: G.cam.x - G.player.x, dy: G.cam.y - G.player.y }; });
  ok(Math.abs(r.dx) < 0.01 && Math.abs(r.dy) < 0.01, 'camera locked on player with sway off ' + JSON.stringify(r));
  r = await pg.evaluate(() => { Save.data.settings.camFollow = true; let m = 0; for (let i = 0; i < 120; i++) { Input.down.KeyD = true; stepGame(DT); m = Math.max(m, Math.abs(G.cam.x - G.player.x)); } Input.down.KeyD = false; return m; });
  ok(r > 5, 'camera leans with sway on (' + r.toFixed(1) + 'px)');
  // signature boost: Chapter I campaign only
  r = await pg.evaluate(() => {
    const w = (ch, mode, chap) => { newRun(mode, ch, false); G.chapter = chap; const o = upgradeOptions(); const sig = CHARACTERS[ch].weapon; return o.find(x => x.id === sig).weight; };
    const freq = ch => { newRun('campaign', ch, false); G.chapter = 0; let n = 0; for (let i = 0; i < 4000; i++) if (rollChoices(3).some(x => x.id === CHARACTERS[ch].weapon)) n++; return n / 4000; };
    const freq2 = ch => { newRun('campaign', ch, false); G.chapter = 1; let n = 0; for (let i = 0; i < 4000; i++) if (rollChoices(3).some(x => x.id === CHARACTERS[ch].weapon)) n++; return n / 4000; };
    return { wick1: w('wick', 'campaign', 0), wick2: w('wick', 'campaign', 1), moth1: w('moth', 'campaign', 0), end: w('moth', 'endless', 0), f1: freq('moth'), f2: freq2('moth') };
  });
  ok(r.wick1 === 30 && r.moth1 === 30 && r.wick2 === 10 && r.end === 10, 'signature weapon weight x3 in Chapter I only ' + JSON.stringify(r));
  console.log('signature card offered per level-up, Moth: Chapter I ' + (r.f1 * 100).toFixed(0) + '% vs Chapter II ' + (r.f2 * 100).toFixed(0) + '%');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close();
  process.exit(fails ? 1 : 0);
})();
