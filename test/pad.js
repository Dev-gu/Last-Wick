// Gamepad test with a mocked navigator.getGamepads (standard mapping)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  pg.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await pg.addInitScript(() => {
    window.__rumbles = 0;
    window.__pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', index: 0, connected: true, mapping: 'standard',
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      vibrationActuator: { playEffect: () => { window.__rumbles++; return Promise.resolve('complete'); } } };
    navigator.getGamepads = () => [window.__pad.connected ? window.__pad : null];
  });
  await pg.goto('file:///home/claude/lastwick/dist/index.html');
  await pg.waitForTimeout(2500);
  const out = '/tmp/claude-0/shots/';
  const tap = async (i, hold = 90) => { await pg.evaluate(i => { __pad.buttons[i].pressed = true; __pad.buttons[i].value = 1; }, i); await pg.waitForTimeout(hold); await pg.evaluate(i => { __pad.buttons[i].pressed = false; __pad.buttons[i].value = 0; }, i); await pg.waitForTimeout(120); };
  const st = () => pg.evaluate(() => ({ s: App.state, ov: App.overlay, dev: Input.lastDevice }));
  const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) process.exitCode = 1; };
  await pg.evaluate(() => window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: __pad })));
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: out + 'pad_boot.png' });
  await tap(0); await pg.waitForTimeout(700);
  check((await st()).s === 'title', 'A leaves boot screen');
  // menu nav: down then up via d-pad and stick
  const f0 = await pg.evaluate(() => UI.focus);
  await tap(13); const f1 = await pg.evaluate(() => UI.focus);
  await pg.evaluate(() => { __pad.axes[1] = -1; }); await pg.waitForTimeout(150); await pg.evaluate(() => { __pad.axes[1] = 0; }); await pg.waitForTimeout(100);
  const f2 = await pg.evaluate(() => UI.focus);
  check(f1 !== f0 && f2 === f0, `d-pad and stick move menu focus (${f0}->${f1}->${f2})`);
  // held d-pad repeats
  await pg.evaluate(() => { __pad.buttons[13].pressed = true; }); await pg.waitForTimeout(900); await pg.evaluate(() => { __pad.buttons[13].pressed = false; }); await pg.waitForTimeout(100);
  const f3 = await pg.evaluate(() => UI.focus);
  check(f3 - f0 >= 2, 'held d-pad repeats (focus ' + f3 + ')');
  // settings via code, controller tab
  await pg.evaluate(() => { App.ctlTab = 'pad'; go('settings'); }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: out + 'pad_settings.png' });
  await tap(1); await pg.waitForTimeout(800);
  check((await st()).s === 'title', 'B backs out of settings');
  // start a run, skip story/chapter cards with A
  await pg.evaluate(() => { Save.data.seenTutorial = false; startRun('campaign', 'wick', false); }); await pg.waitForTimeout(1500);
  for (let i = 0; i < 6 && (await st()).s !== 'play'; i++) { await tap(0); await pg.waitForTimeout(900); }
  check((await st()).s === 'play', 'A advances story and chapter card into play');
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: out + 'pad_hint.png' });
  const p0 = await pg.evaluate(() => [G.player.x, G.player.y]);
  await pg.evaluate(() => { __pad.axes[0] = 1; }); await pg.waitForTimeout(600); await pg.evaluate(() => { __pad.axes[0] = 0; });
  const p1 = await pg.evaluate(() => [G.player.x, G.player.y]);
  check(p1[0] - p0[0] > 80, 'left stick moves player (' + Math.round(p1[0] - p0[0]) + 'px)');
  await pg.evaluate(() => { __pad.axes[2] = -1; __pad.axes[3] = 0; }); await pg.waitForTimeout(200);
  const aim = await pg.evaluate(() => G.player.aim); await pg.evaluate(() => { __pad.axes[2] = 0; });
  check(Math.abs(Math.abs(aim) - Math.PI) < 0.3, 'right stick aims left (' + aim.toFixed(2) + ')');
  await pg.evaluate(() => { __pad.buttons[0].pressed = true; }); await pg.waitForTimeout(50);
  const dash = await pg.evaluate(() => G.player.dashT > 0 || G.player.dashCd > 0); await pg.evaluate(() => { __pad.buttons[0].pressed = false; }); await pg.waitForTimeout(150);
  check(dash, 'A dashes');
  await tap(9); check((await st()).ov === 'pause', 'Start pauses');
  await pg.waitForTimeout(400); await tap(1); check((await st()).ov === null, 'B resumes');
  // level up overlay
  await pg.evaluate(() => { G.kills = 12345; G.coins = 98765; G.rerolls = 2; G.levelQueue++; }); await pg.waitForTimeout(700);
  check((await st()).ov === 'levelup', 'level-up opens');
  await pg.screenshot({ path: out + 'pad_levelup.png' });
  const ch0 = await pg.evaluate(() => JSON.stringify(App.ov.choices));
  await tap(3); await pg.waitForTimeout(200);
  const ch1 = await pg.evaluate(() => JSON.stringify(App.ov.choices)), rr = await pg.evaluate(() => G.rerolls);
  check(rr === 1, 'Y rerolls (' + (ch0 !== ch1 ? 'choices changed' : 'same roll') + ')');
  await tap(15); await tap(0); await pg.waitForTimeout(300);
  check((await st()).ov === null, 'A picks a gift');
  await pg.waitForTimeout(300); await pg.screenshot({ path: out + 'pad_hud.png' });
  // disconnect mid-run pauses
  await pg.evaluate(() => { __pad.connected = false; window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: __pad })); }); await pg.waitForTimeout(400);
  check((await st()).ov === 'pause', 'disconnect pauses the run');
  await pg.screenshot({ path: out + 'pad_disconnect.png' });
  check(await pg.evaluate(() => __rumbles) > 0, 'rumble fired ' + await pg.evaluate(() => __rumbles) + ' times');
  console.log(errs.slice(0, 15).join('\n') || 'no errors');
  await b.close();
})();
