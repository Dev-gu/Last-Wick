'use strict';
/* =========================================================================
   DATA — all content and tunable numbers.
   ========================================================================= */
const TITLE = 'LAST WICK';

const STORY = {
  prologue: [
    'In the drowned city of Gloam, the bells stopped ringing',
    'on the night Queen Ninefold put on her crown of needles.',
    'Since then the clocks have stood still and the dead will not sleep.',
    'They wander, weeping, nameless, through one endless night.',
    'You are a small thing of wax and wick, lit by old Mattock,',
    'the last gravekeeper, with the last flame in Gloam.',
    'Carry it down through eight dark places. Put the Queen out.',
  ],
  ending: [
    'The crown falls. Nine needles ring on the stone like little bells.',
    'Beneath it sits a small girl who was only ever afraid of the dark.',
    'She looks at your light for a long time. Then she yawns.',
    'Far above, the great bell of Gloam remembers how to sing,',
    'the clocks begin to tick, and the dead lie down and close their eyes.',
    'Your wick is nearly spent. It was enough.',
  ],
  epilogue: 'At dawn, old Mattock finds a little puddle of wax on the throne steps. He smiles, and sets a new wick in it.',
};

const CHARACTERS = {
  wick: { name: 'Wick', title: 'The Last Candle', hp: 100, speed: 290, weapon: 'ember', perk: 'Steady flame: +10% damage, +10% range.', mods: { might: 0.10, range: 0.10 }, unlock: null },
  moth: { name: 'Moth', title: 'Drawn to the Flame', hp: 80, speed: 315, weapon: 'moths', perk: 'Light-hungry: +35% pickup range, +5% speed.', mods: { magnet: 0.35, speed: 0.05 }, unlock: 'moth', unlockText: 'Banish 1,500 of the dead (all runs).' },
  sexton: { name: 'Sexton', title: 'Keeper of Plots', hp: 140, speed: 265, weapon: 'scythe', perk: 'Thick burlap: +1 armor, +20% knockback.', mods: { armor: 1, knock: 0.2 }, unlock: 'sexton', unlockText: 'Clear Chapter II, the Stair of Teeth.' },
  hush: { name: 'Hush', title: 'The Veiled Doll', hp: 75, speed: 300, weapon: 'wail', perk: 'Grief echoes: +15% area, -10% cooldowns.', mods: { area: 0.15, cdr: 0.10 }, unlock: 'hush', unlockText: 'Clear Chapter V, the Lullaby Nursery.' },
};
const CHAR_ORDER = ['wick', 'moth', 'sexton', 'hush'];

/* --------------------------- WEAPONS --------------------------- */
// lv[i] is applied when reaching level i+2
const WEAPONS = {
  ember: { name: 'Ember Shot', desc: 'Flings bolts of candlefire where you aim.', base: { dmg: 11, cd: 0.46, count: 1, pierce: 1, speed: 980, size: 1, range: 540 },
    lv: [['+1 bolt', s => s.count++], ['+5 damage', s => s.dmg += 5], ['+1 pierce, fires 15% faster, +80 range', s => { s.pierce++; s.cd *= 0.85; s.range += 80; }], ['+1 bolt', s => s.count++], ['+9 damage, +1 pierce, larger bolts', s => { s.dmg += 9; s.pierce++; s.size = 1.35; }]] },
  moths: { name: 'Moth Swarm', desc: 'Moths circle you, biting what they touch.', base: { dmg: 8, count: 2, radius: 100, spin: 3.0, hitCd: 0.45 },
    lv: [['+1 moth', s => s.count++], ['+4 damage, wider orbit', s => { s.dmg += 4; s.radius += 22; }], ['+1 moth', s => s.count++], ['+5 damage, faster orbit', s => { s.dmg += 5; s.spin += 1.1; }], ['+2 moths', s => s.count += 2]] },
  scythe: { name: 'Grave Scythe', desc: 'A wide sweep toward your aim. Huge knockback.', base: { dmg: 28, cd: 1.1, range: 170, arc: 2.3, knock: 460, back: 0 },
    lv: [['+9 damage', s => s.dmg += 9], ['+30 reach', s => s.range += 30], ['Also sweeps behind you', s => s.back = 1], ['+9 damage, swings 20% faster', s => { s.dmg += 9; s.cd *= 0.8; }], ['+40 reach, +14 damage', s => { s.range += 40; s.dmg += 14; }]] },
  wail: { name: 'Wail', desc: 'A ring of grief bursts out from you.', base: { dmg: 16, cd: 2.5, radius: 240, knock: 540 },
    lv: [['+50 radius', s => s.radius += 50], ['+9 damage', s => s.dmg += 9], ['Wails 20% more often', s => s.cd *= 0.8], ['+60 radius', s => s.radius += 60], ['+16 damage, 15% more often', s => { s.dmg += 16; s.cd *= 0.85; }]] },
  hexcandle: { name: 'Hex Candles', desc: 'Drops cursed candles near foes. They burst.', base: { dmg: 36, cd: 1.9, count: 1, radius: 100, fuse: 0.85, range: 460 },
    lv: [['+1 candle', s => s.count++], ['+15 damage', s => s.dmg += 15], ['+30 blast radius, +60 range', s => { s.radius += 30; s.range += 60; }], ['+1 candle', s => s.count++], ['+22 damage, 20% faster', s => { s.dmg += 22; s.cd *= 0.8; }]] },
  thorns: { name: 'Thorn Chain', desc: 'A crimson thorn leaps from foe to foe.', base: { dmg: 15, cd: 1.3, chains: 3, range: 230, reach: 400 },
    lv: [['+2 jumps', s => s.chains += 2], ['+7 damage', s => s.dmg += 7], ['Strikes 20% faster, +70 reach', s => { s.cd *= 0.8; s.reach += 70; }], ['+2 jumps', s => s.chains += 2], ['+13 damage, fires twice', s => { s.dmg += 13; s.twice = 1; }]] },
  crows: { name: 'Crow Familiars', desc: 'Crows hunt the nearest foe.', base: { dmg: 13, cd: 1.15, count: 2, speed: 560, range: 620 }, unlock: 'crows', unlockText: 'Reach level 25 in a single run.',
    lv: [['+1 crow', s => s.count++], ['+6 damage', s => s.dmg += 6], ['Released 20% faster, +80 range', s => { s.cd *= 0.8; s.range += 80; }], ['+2 crows', s => s.count += 2], ['+11 damage', s => s.dmg += 11]] },
  needles: { name: 'Needle Rain', desc: 'Needles fall on foes from the dark above.', base: { dmg: 32, cd: 1.75, count: 3, radius: 55, range: 600 }, unlock: 'needles', unlockText: 'Open 8 reliquaries (all runs).',
    lv: [['+2 needles', s => s.count += 2], ['+13 damage', s => s.dmg += 13], ['+20 impact radius, +80 range', s => { s.radius += 20; s.range += 80; }], ['+3 needles', s => s.count += 3], ['+20 damage, 20% faster', s => { s.dmg += 20; s.cd *= 0.8; }]] },
  ichor: { name: 'Ichor Trail', desc: 'You bleed black ichor that eats at foes.', base: { dmg: 8, every: 0.2, dur: 2.2, radius: 42, tick: 0.35 }, unlock: 'ichor', unlockText: 'Survive 10 minutes in Endless Night.',
    lv: [['+4 damage', s => s.dmg += 4], ['+12 pool size', s => s.radius += 12], ['Pools last 40% longer', s => s.dur *= 1.4], ['+6 damage', s => s.dmg += 6], ['+16 pool size, +7 damage', s => { s.radius += 16; s.dmg += 7; }]] },
  bell: { name: 'Requiem Bell', desc: 'A funeral bell drops on the thickest crowd.', base: { dmg: 85, cd: 4.2, radius: 165, count: 1, range: 660 }, unlock: 'bell', unlockText: 'Finish the campaign.',
    lv: [['+35 damage', s => s.dmg += 35], ['Tolls 20% more often', s => s.cd *= 0.8], ['+40 radius', s => s.radius += 40], ['+55 damage', s => s.dmg += 55], ['Two bells, 15% faster', s => { s.count = 2; s.cd *= 0.85; }]] },
};
const WEAPON_ORDER = ['ember', 'moths', 'scythe', 'wail', 'hexcandle', 'thorns', 'crows', 'needles', 'ichor', 'bell'];

/* ---------------------------- RELICS ---------------------------- */
const RELICS = {
  heart: { name: 'Cracked Heart', desc: '+20 max health (and heals 20).', max: 5, icon: 'heart' },
  wings: { name: 'Wax Wings', desc: '+7% move speed.', max: 5, icon: 'wings' },
  dust: { name: 'Grave Dust', desc: '+30% pickup range.', max: 5, icon: 'dust' },
  blackcandle: { name: 'Black Candle', desc: '+10% damage.', max: 5, icon: 'blackcandle' },
  watch: { name: 'Stopped Watch', desc: '-7% weapon cooldowns.', max: 5, icon: 'watch' },
  veil: { name: 'Funeral Veil', desc: '+1 armor (each hit deals 1 less).', max: 3, icon: 'veil' },
  eyes: { name: 'Many Eyes', desc: '+1 projectile for bolts, moths, candles, crows, needles.', max: 2, icon: 'eyes' },
  moon: { name: 'Moon Shard', desc: '+10% area of effect.', max: 5, icon: 'moon' },
  tooth: { name: 'Leech Tooth', desc: '+0.5 health regenerated per second.', max: 5, icon: 'tooth' },
  nail: { name: 'Coffin Nail', desc: '+6% critical chance (crits deal double).', max: 5, icon: 'nail' },
  foot: { name: "Mummified Paw", desc: '+12% luck and +12% coins.', max: 5, icon: 'foot' },
  sandglass: { name: 'Sandglass', desc: '+12% effect duration and projectile speed.', max: 5, icon: 'sandglass' },
  lens: { name: 'Lantern Lens', desc: '+12% weapon range (melee reach +6%).', max: 5, icon: 'lens' },
};
const RELIC_ORDER = Object.keys(RELICS);

/* ---------------------------- ENEMIES ---------------------------- */
// ai: chase, swarm, shooter, tank, hopper, swoop, turret, rusher, splitter, blinker, bomber, choir, dasher, lunger, needler, phaser, pack, summoner
const ENEMIES = {
  mourn: { name: 'Mourneling', hp: 12, spd: 88, r: 20, dmg: 10, xp: 1, ai: 'chase', blood: '#93aebc' },
  grub: { name: 'Gravegrub', hp: 6, spd: 132, r: 14, dmg: 6, xp: 1, ai: 'swarm', blood: '#cdbd9f' },
  eye: { name: 'Wisp-Eye', hp: 16, spd: 78, r: 20, dmg: 8, xp: 2, ai: 'shooter', range: 430, fire: 2.8, bspd: 235, bdmg: 10, blood: '#c8243c' },
  effigy: { name: 'Hollow Effigy', hp: 75, spd: 52, r: 30, dmg: 18, xp: 5, ai: 'tank', blood: '#b8945c', heavy: 1 },
  rattle: { name: 'Rattlebones', hp: 20, spd: 125, r: 18, dmg: 12, xp: 2, ai: 'hopper', blood: '#efe4cf' },
  skullmoth: { name: 'Skull Moth', hp: 13, spd: 155, r: 16, dmg: 10, xp: 1, ai: 'swoop', blood: '#7d6a92' },
  spitter: { name: 'Marrow Spitter', hp: 34, spd: 36, r: 24, dmg: 10, xp: 3, ai: 'turret', range: 520, fire: 2.6, bspd: 250, bdmg: 12, blood: '#efe4cf' },
  warden: { name: 'Ossuary Warden', hp: 120, spd: 58, r: 30, dmg: 22, xp: 6, ai: 'tank', blood: '#6b7080', heavy: 1 },
  drown: { name: 'Drownling', hp: 28, spd: 70, r: 20, dmg: 14, xp: 2, ai: 'rusher', blood: '#7fb6c8' },
  leech: { name: 'Mother Leech', hp: 38, spd: 78, r: 18, dmg: 12, xp: 3, ai: 'splitter', blood: '#3a2340' },
  minileech: { name: 'Leechling', hp: 9, spd: 140, r: 10, dmg: 6, xp: 0, ai: 'swarm', blood: '#3a2340' },
  nun: { name: 'Weeping Nun', hp: 34, spd: 62, r: 22, dmg: 16, xp: 3, ai: 'blinker', blood: '#c8243c' },
  bloat: { name: 'Bloat', hp: 44, spd: 74, r: 26, dmg: 30, xp: 3, ai: 'bomber', blood: '#b4cc5a' },
  choirling: { name: 'Choirling', hp: 28, spd: 72, r: 19, dmg: 10, xp: 3, ai: 'choir', range: 380, fire: 3.0, bspd: 220, bdmg: 11, blood: '#c8243c' },
  doll: { name: 'Stitched Doll', hp: 32, spd: 92, r: 18, dmg: 16, xp: 3, ai: 'dasher', blood: '#5a2a46' },
  crawler: { name: 'Crawler', hp: 44, spd: 100, r: 24, dmg: 18, xp: 4, ai: 'lunger', blood: '#433a52' },
  pincush: { name: 'Pincushion', hp: 38, spd: 78, r: 22, dmg: 12, xp: 3, ai: 'needler', bdmg: 12, blood: '#c8243c' },
  wraithling: { name: 'Wraithling', hp: 44, spd: 112, r: 22, dmg: 18, xp: 4, ai: 'phaser', blood: '#c8243c' },
  hound: { name: 'Thornhound', hp: 32, spd: 190, r: 18, dmg: 14, xp: 3, ai: 'pack', blood: '#3b2c2c' },
  herald: { name: 'Hollow Herald', hp: 90, spd: 54, r: 26, dmg: 16, xp: 6, ai: 'summoner', range: 460, blood: '#8fe8ff' },
  scarecrow: { name: 'Scarecrow', hp: 40, spd: 74, r: 22, dmg: 15, xp: 3, ai: 'lunger', blood: '#b8945c' },
  gargoyle: { name: 'Gutter Gargoyle', hp: 46, spd: 120, r: 20, dmg: 15, xp: 3, ai: 'hopper', blood: '#6a6676' },
  angler: { name: 'Lantern Angler', hp: 36, spd: 76, r: 22, dmg: 12, xp: 3, ai: 'shooter', range: 460, fire: 2.7, bspd: 245, bdmg: 12, blood: '#62cdb4' },
  // Chapter III, the Waxworks
  waxling: { name: 'Waxling', hp: 26, spd: 86, r: 20, dmg: 12, xp: 2, ai: 'chase', blood: '#e2cfaa' },
  wickwife: { name: 'Wick-Wife', hp: 30, spd: 70, r: 21, dmg: 11, xp: 3, ai: 'shooter', range: 440, fire: 2.6, bspd: 240, bdmg: 11, blood: '#ffa63d' },
  moldman: { name: 'Mold Golem', hp: 115, spd: 50, r: 30, dmg: 20, xp: 6, ai: 'tank', blood: '#c9a66b', heavy: 1 },
  // Chapter V, the Lullaby Nursery
  babe: { name: 'Porcelain Babe', hp: 14, spd: 130, r: 15, dmg: 9, xp: 1, ai: 'swarm', blood: '#efe4cf' },
  rocker: { name: 'Rocking Nightmare', hp: 50, spd: 82, r: 24, dmg: 18, xp: 4, ai: 'dasher', blood: '#8a4b2a' },
  jack: { name: 'Jack-in-the-Grave', hp: 42, spd: 32, r: 22, dmg: 12, xp: 3, ai: 'turret', range: 500, fire: 2.4, bspd: 250, bdmg: 12, blood: '#c8243c' },
  // Chapter VII, the Clockwork Catacomb
  cog: { name: 'Cogbeetle', hp: 22, spd: 142, r: 15, dmg: 10, xp: 1, ai: 'swarm', blood: '#c9821c' },
  pendulum: { name: 'Pendulum Shade', hp: 42, spd: 150, r: 20, dmg: 16, xp: 3, ai: 'swoop', blood: '#62cdb4' },
  tolltaker: { name: 'Toll-Taker', hp: 52, spd: 64, r: 22, dmg: 13, xp: 4, ai: 'choir', range: 420, fire: 2.8, bspd: 230, bdmg: 13, blood: '#ffcf4d' },
};

/* ----------------------------- BOSSES ----------------------------- */
const BOSSES = {
  mire: { name: 'Mother Mire', title: 'She Who Nests Below', hp: 4600, r: 80, spd: 80, dmg: 20, last: 'Tell my children... I waited for them.' },
  bonewright: { name: 'The Bonewright', title: 'Tailor of the Stair', hp: 10000, r: 70, spd: 90, dmg: 24, last: 'My stitches... were so very neat.' },
  chandler: { name: 'The Chandler', title: 'Who Pours the Dead', hp: 15500, r: 78, spd: 72, dmg: 27, last: 'You were... my finest candle.' },
  sorrow: { name: 'Saint Sorrow', title: 'The Bell That Weeps', hp: 21000, r: 80, spd: 70, dmg: 30, last: 'The bell rings once, softly, and is still.' },
  nanny: { name: 'Nanny Nocturne', title: 'Hush Now, Little Light', hp: 27000, r: 78, spd: 84, dmg: 32, last: 'Be gentle with her. She was only ever afraid.' },
  cantor: { name: 'The Stitched Cantor', title: 'Conductor of Cages', hp: 33000, r: 75, spd: 85, dmg: 34, last: 'The song unravels, thread by thread.' },
  tick: { name: 'Father Tick', title: 'Keeper of the Last Hour', hp: 42000, r: 78, spd: 80, dmg: 36, last: 'The hour... is yours now.' },
  queen: { name: 'Queen Ninefold', title: 'Crown of Needles', hp: 72000, r: 85, spd: 95, dmg: 40, last: 'It is so bright...' },
};

/* ---------------------------- CHAPTERS ---------------------------- */
// pool: [enemy, fromSecond, weight]; events: scripted moments ('story' lines are whispers in the dark)
// tallow: what Old Tallow says after the chapter; memory: a page from Mattock's journal found at the exit
const CHAPTERS = [
  { name: 'The Weeping Gardens', num: 'I', biome: 'gardens', boss: 'mire', bossAt: 540, w: 3400, h: 2400,
    lines: ['The graves are open, and the gardens weep black sap.', 'Mattock planted these roses for his wife, long ago.', 'Something large is nesting under the roots.'],
    hp: 1, dmg: 1, rate: [1.5, 5.6], max: [50, 170],
    pool: [['mourn', 0, 10], ['grub', 25, 7], ['eye', 70, 4], ['scarecrow', 150, 3], ['effigy', 220, 2]],
    events: [[45, 'banner', 'The dead have noticed your light...'], [100, 'ring', 'grub', 18], [140, 'story', 'A voice in the roots: "Is it morning yet?"'], [170, 'elite', 'mourn'], [250, 'swarm', 'grub', 26], [300, 'story', 'Every grave here has fresh flowers. Someone still visits.'], [330, 'elite', 'effigy'], [390, 'ring', 'mourn', 24], [440, 'story', 'Something under the roots is humming a lullaby.'], [460, 'elite', 'eye'], [500, 'swarm', 'mourn', 30]],
    memory: ['From the journal of Mattock, gravekeeper:', 'Mire was a mother once. She sat by her children\'s graves', 'so long that the mud took her too. I should have walked her home.'],
    tallow: 'One down, little light. The way only gets darker from here. Buy something warm.' },
  { name: 'The Stair of Teeth', num: 'II', biome: 'stair', boss: 'bonewright', bossAt: 600, w: 3400, h: 2400,
    lines: ['Ten thousand skulls line the stair.', 'Each one whispers a name it has forgotten.', 'Somewhere below, a tailor is measuring the dead.'],
    hp: 1.8, dmg: 1.15, rate: [2.0, 6.0], max: [65, 185],
    pool: [['rattle', 0, 10], ['skullmoth', 20, 6], ['mourn', 0, 3], ['gargoyle', 60, 4], ['spitter', 80, 3], ['warden', 220, 2]],
    events: [[60, 'ring', 'skullmoth', 20], [120, 'story', 'The skulls whisper: "Tall... short... tall... she wants them all the same."'], [150, 'elite', 'rattle'], [230, 'swarm', 'rattle', 28], [300, 'elite', 'warden'], [340, 'story', 'Scraps of red thread hang from every step.'], [370, 'ring', 'rattle', 26], [440, 'elite', 'spitter'], [480, 'story', 'A measuring tape snakes down the stair ahead of you.'], [510, 'swarm', 'skullmoth', 34], [560, 'elite', 'warden']],
    memory: ['From the journal of Mattock:', 'The Queen asked the Bonewright to sew her an army that never tires.', 'He did. He never asked what it was for. Neither did I.'],
    tallow: 'Thread and bone. Nasty business. Below is where I was poured, you know. Mind the heat.' },
  { name: 'The Waxworks', num: 'III', biome: 'wax', boss: 'chandler', bossAt: 600, w: 3500, h: 2500,
    lines: ['Every candle in Gloam was poured in this place.', 'Now the vats are filled with something else.', 'You remember this smell. You were made here.'],
    hp: 2.7, dmg: 1.3, rate: [2.2, 6.4], max: [75, 195],
    pool: [['waxling', 0, 10], ['wickwife', 40, 5], ['mourn', 0, 3], ['skullmoth', 60, 3], ['moldman', 200, 2]],
    events: [[50, 'swarm', 'waxling', 22], [110, 'story', 'Rows of molds, each the shape of a small person.'], [140, 'elite', 'wickwife'], [210, 'ring', 'waxling', 26], [270, 'story', 'The Chandler pours the dead into wax, so they will burn as her lanterns.'], [290, 'elite', 'moldman'], [360, 'swarm', 'waxling', 30], [420, 'story', 'One mold is empty. It is exactly your shape.'], [440, 'elite', 'waxling'], [500, 'ring', 'wickwife', 14], [560, 'elite', 'moldman']],
    memory: ['From the journal of Mattock:', 'I stole one candle from the Chandler\'s shelf, the night the bells stopped.', 'I gave it a wick and my last match. I hope it forgives me.'],
    tallow: 'So now you know where you come from. Doesn\'t change what you are. Wet roads ahead.' },
  { name: 'The Black Mere', num: 'IV', biome: 'mere', boss: 'sorrow', bossAt: 630, w: 3600, h: 2500,
    lines: ['The chapel sank with its faithful still kneeling.', 'They are still praying.', 'They are praying for you.'],
    hp: 3.8, dmg: 1.45, rate: [2.4, 6.8], max: [85, 205],
    pool: [['drown', 0, 10], ['leech', 30, 5], ['angler', 50, 4], ['nun', 80, 4], ['bloat', 140, 3], ['eye', 0, 2]],
    events: [[60, 'swarm', 'drown', 24], [120, 'story', 'Bubbles rise from the black water, each one a word of a prayer.'], [150, 'elite', 'leech'], [220, 'ring', 'drown', 28], [290, 'elite', 'nun'], [330, 'story', 'Saint Sorrow was the great bell of Gloam. She rang the dead to sleep.'], [360, 'ring', 'bloat', 10], [420, 'elite', 'bloat'], [470, 'story', 'The Queen had her cut down and drowned, so no one would ever sleep again.'], [500, 'swarm', 'drown', 36], [580, 'elite', 'nun']],
    memory: ['From the journal of Mattock:', 'I heard the bell go into the water. It did not stop ringing', 'until it reached the bottom. Some nights I still hear it.'],
    tallow: 'Drenched! Here, dry off by my flames. The next place... used to be full of laughter.' },
  { name: 'The Lullaby Nursery', num: 'V', biome: 'nursery', boss: 'nanny', bossAt: 630, w: 3500, h: 2500,
    lines: ['A nursery as big as a cathedral, and every toy is awake.', 'This is where a little princess once slept.', 'Her nanny is still singing.'],
    hp: 5.1, dmg: 1.6, rate: [2.6, 7.0], max: [90, 210],
    pool: [['babe', 0, 10], ['rocker', 50, 5], ['jack', 100, 4], ['doll', 0, 3], ['bloat', 200, 2]],
    events: [[50, 'swarm', 'babe', 26], [110, 'story', 'Nine little candles stand on a birthday cake. None are lit.'], [140, 'elite', 'rocker'], [210, 'ring', 'babe', 30], [270, 'story', 'Scratched into the crib: "I DON\'T LIKE THE DARK."'], [300, 'elite', 'jack'], [370, 'swarm', 'rocker', 14], [430, 'story', 'The princess asked for a crown that would keep the dark away. Nine needles, one for each year.'], [450, 'elite', 'babe'], [520, 'ring', 'jack', 10], [580, 'elite', 'rocker']],
    memory: ['From the journal of Mattock:', 'Ninefold was nine when her mother died. The night was long', 'and nobody came to light her candle. So she made the night her own.'],
    tallow: 'Poor child. Poor everyone. Up next is a spire full of singing. Cover your ears.' },
  { name: 'The Needle Spire', num: 'VI', biome: 'spire', boss: 'cantor', bossAt: 660, w: 3400, h: 2600,
    lines: ['High in the spire, a choir sings with stitched mouths.', 'The song is a cage that holds the dead awake.', 'Do not learn the words.'],
    hp: 6.6, dmg: 1.75, rate: [2.7, 7.3], max: [95, 220],
    pool: [['choirling', 0, 6], ['doll', 0, 8], ['crawler', 60, 5], ['pincush', 120, 4], ['gargoyle', 0, 3], ['babe', 200, 3]],
    events: [[60, 'ring', 'doll', 22], [120, 'story', 'Pages of sheet music drift down. Every note is a name.'], [150, 'elite', 'crawler'], [220, 'swarm', 'crawler', 18], [290, 'elite', 'choirling'], [330, 'story', 'The Cantor sewed his own mouth shut, so only the song could come out.'], [360, 'ring', 'pincush', 14], [430, 'elite', 'doll'], [480, 'story', 'Under the song, very faintly, something is ticking.'], [510, 'swarm', 'doll', 34], [600, 'elite', 'crawler']],
    memory: ['From the journal of Mattock:', 'Without the song the dead would only be tired. With it they are hungry.', 'Below the spire, Father Tick holds the hour in his hand.'],
    tallow: 'Quiet at last. My ears thank you. Below us, time itself is stuck. Don\'t dawdle.' },
  { name: 'The Clockwork Catacomb', num: 'VII', biome: 'clock', boss: 'tick', bossAt: 660, w: 3600, h: 2600,
    lines: ['Every clock in Gloam is buried here, stopped at the same minute.', 'Father Tick keeps that minute from ending.', 'Somewhere in the gears, the last hour is waiting.'],
    hp: 8.4, dmg: 1.9, rate: [2.8, 7.6], max: [100, 225],
    pool: [['cog', 0, 10], ['pendulum', 30, 6], ['tolltaker', 100, 4], ['crawler', 60, 3], ['pincush', 150, 2], ['warden', 220, 2]],
    events: [[50, 'swarm', 'cog', 30], [110, 'story', 'Ten thousand clock hands, all pointing at one minute to midnight.'], [140, 'elite', 'pendulum'], [210, 'ring', 'cog', 32], [270, 'story', 'The Toll-Takers collect a second from every soul that passes. Nobody has any left.'], [300, 'elite', 'tolltaker'], [370, 'swarm', 'pendulum', 16], [430, 'story', 'Father Tick wound the night up tight, so the Queen\'s birthday would never end.'], [460, 'elite', 'cog'], [530, 'ring', 'tolltaker', 12], [600, 'elite', 'pendulum']],
    memory: ['From the journal of Mattock:', 'When the clocks start again, morning will come for Gloam.', 'All that is left is her. Be kind, if you can. Be brave, if you can\'t.'],
    tallow: 'This is where I stop, little light. The throne is just below. I\'ll keep a flame on for you.' },
  { name: 'The Candleless Throne', num: 'VIII', biome: 'throne', boss: 'queen', bossAt: 690, w: 3600, h: 2600,
    lines: ['The Queen waits on a throne of snuffed candles.', 'Every light in Gloam ended up here.', 'Her crown is hungry for one more flame. Yours.'],
    hp: 10.5, dmg: 2.05, rate: [3.0, 8.0], max: [110, 235],
    pool: [['wraithling', 0, 8], ['hound', 30, 6], ['herald', 120, 2], ['crawler', 0, 3], ['nun', 60, 3], ['pendulum', 90, 3], ['bloat', 120, 2]],
    events: [[50, 'swarm', 'hound', 22], [110, 'story', 'Snuffed candles crunch under your feet like little bones.'], [130, 'elite', 'wraithling'], [200, 'ring', 'wraithling', 26], [270, 'elite', 'herald'], [310, 'story', 'A small voice in the dark: "Go away. You\'ll go out like all the others."'], [340, 'swarm', 'hound', 30], [410, 'elite', 'crawler'], [470, 'ring', 'nun', 20], [520, 'story', '"Everyone who brings a light goes out."'], [560, 'elite', 'wraithling'], [620, 'swarm', 'wraithling', 30]] },
];

/* -------------------------- META (Wax Shrine) -------------------------- */
const META = {
  vigor: { name: 'Thicker Wax', desc: '+10 max health', costs: [40, 90, 160, 250, 360], icon: 'heart' },
  might: { name: 'Hotter Flame', desc: '+5% damage', costs: [50, 110, 190, 290, 420], icon: 'blackcandle' },
  haste: { name: 'Quick Hands', desc: '-3% cooldowns', costs: [60, 140, 250, 400], icon: 'watch' },
  swift: { name: 'Light Feet', desc: '+4% move speed', costs: [50, 120, 220], icon: 'wings' },
  reach: { name: 'Soul Lure', desc: '+15% pickup range', costs: [30, 80, 150], icon: 'dust' },
  greed: { name: 'Gravedigger\'s Due', desc: '+10% coins', costs: [40, 100, 180, 280], icon: 'foot' },
  insight: { name: 'Old Hymns', desc: '+8% souls (XP)', costs: [50, 120, 220, 350], icon: 'eyes' },
  ward: { name: 'Iron Coffin', desc: '+1 armor', costs: [180, 420], icon: 'veil' },
  reroll: { name: 'Second Thoughts', desc: '+1 reroll per run', costs: [60, 150, 280], icon: 'reroll' },
  sight: { name: 'Far Sight', desc: '+5% weapon range', costs: [60, 140, 240], icon: 'lens' },
  revive: { name: 'Second Wick', desc: 'Once per run, relight at 50% health', costs: [650], icon: 'ember' },
};
const META_ORDER = Object.keys(META);

const HARD = { hp: 1.55, dmg: 1.45, rate: 1.25, spd: 1.08, bspd: 1.15, heart: 0.6, coins: 1.5, boss: 1.5 };

// player XP curve
function xpFor(level) { return Math.round(5 + 14 * Math.pow(level, 1.34)); }
