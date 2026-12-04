'use strict';
/* =========================================================================
   LORE — the story of Gloam, read in the Lore codex and the Bestiary.
   Everything here agrees with STORY, CHAPTERS (lines, whispers, journal
   pages) and BOSSES (last words) in data.js. Entries unlock as you play.
   ========================================================================= */

// The world: the city, the night, and the people still awake in it
const LORE_WORLD = [
  { id: 'gloam', name: 'Gloam', sub: 'The Drowned City', icon: 'bell',
    text: 'Gloam was a city of bells, built where the river gives up and becomes the sea. It sank a little more every year, and nobody minded much, because every evening the great bell rang and everyone slept soundly. Now most of Gloam lies under black water, and the rest lies under one endless night.' },
  { id: 'night', name: 'The Night the Bells Stopped', sub: 'When the long dark began', icon: 'watch',
    text: 'On her ninth birthday, Queen Ninefold put on her crown of needles. That night the bells stopped ringing, and every clock in Gloam stood still at one minute to midnight. Without the bells, the dead could not sleep. They got up and wandered, weeping and nameless, and they have been wandering ever since.' },
  { id: 'mattock', name: 'Old Mattock', sub: 'The Last Gravekeeper', icon: 'scythe',
    text: 'The last gravekeeper of Gloam. He planted roses for his wife, swept the cemetery paths, and walked the lonely mourners home. On the night the bells stopped he stole one candle from the Chandler\'s shelf, gave it a wick, and lit it with his last match. He is too old to go down into the dark himself, so he waits at the cemetery gate and writes in his journal. Pages of it turn up at the end of every place you clear.' },
  { id: 'wax', name: 'Wax Remembers', sub: 'Why the light comes back', icon: 'ember',
    text: 'When a light goes out in the dark, the wax stays behind. Old Mattock goes down after it, scrapes it up, sets a new wick in it and strikes another match. The new flame does not remember what it went through. The wax does. That is why every light he sends down carries a little more than the last.' },
  { id: 'shrine', name: 'The Wax Shrine', sub: 'Mattock\'s altar', icon: 'blackcandle',
    text: 'An old altar in Mattock\'s lodge, crusted with a hundred years of drips. Grave-coins left on it are melted down and worked into the next candle: thicker wax, a hotter flame, lighter feet. If he is feeling generous, Mattock will even set a second wick beside the first, in case the first one goes out.' },
  { id: 'tallow', name: 'Old Tallow', sub: 'Keeper of the Candle Shop', icon: 'coin',
    unlock: S => S.stats.bestChapter >= 1, hint: 'Clear Chapter I.',
    text: 'A fat old tallow candle who keeps a little shop between the dark places, trading in whatever the dead leave behind. Tallow was poured in the Waxworks too, long ago, and still remembers the heat. Tallow is fond of you, in a gruff sort of way, and follows you down as far as the Clockwork Catacomb, but no further. "I\'ll keep a flame on for you."' },
  { id: 'endless', name: 'Endless Night', sub: 'The road that never ends', icon: 'moon',
    unlock: S => S.unlocks.endless, hint: 'Clear Chapter I.',
    text: 'Not every road in Gloam leads down. Past the gardens, some of the old paths turn back on themselves, and there the night simply goes on. The dead of every dark place come at once, and they never stop coming. Nobody has ever reached morning that way. Some lights still try, just to see how long they can burn.' },
  { id: 'crown', name: 'The Crown of Needles', sub: 'Nine needles, one for each year', icon: 'needles',
    unlock: S => S.stats.bestChapter >= 5, hint: 'Clear Chapter V.',
    text: 'The princess was nine when her mother died, on the night of her birthday. The night was long, and nobody came to light her candle. So she asked for a crown that would keep the dark away, and Gloam\'s finest smiths made one from nine silver needles, one for every year she had been alive. She put it on before the night was over. It did not keep the dark away. It made the dark hers.' },
  { id: 'morning', name: 'Morning', sub: 'How the long night ends', icon: 'heart',
    unlock: S => S.stats.wins > 0, hint: 'Finish the campaign.',
    text: 'The crown falls, and nine needles ring on the stone like little bells. Beneath it sits a small girl who was only ever afraid of the dark. She looks at your light for a long time. Then she yawns. Far above, the great bell of Gloam remembers how to sing, the clocks begin to tick, and the dead lie down and close their eyes. At dawn, old Mattock finds a little puddle of wax on the throne steps. He smiles, and sets a new wick in it.' },
];

// The four lights you can carry
const LORE_CHARS = {
  wick: 'A small stub of wax from the Chandler\'s shelf, given a wick and lit with old Mattock\'s last match on the night the bells stopped. Wick is the last flame in Gloam. It does not know very much yet, but it knows that it is warm and the dark is cold, and that is enough to start with.',
  moth: 'Wherever there is a light in Gloam, Moth is never far behind. Moth followed Wick down from the cemetery gate and simply refused to leave, bringing a fluttering cloud of sisters along, every one of them hungry for light and happy to bite anything that gets between them and it.',
  sexton: 'Mattock\'s helper in better days: a gravedigger in a burlap hood who kept the plots tidy and the paths swept. Sexton is slow, sturdy and very hard to knock down, and swings the old grave scythe the way other folk swing a broom. Sexton was last seen going down the Stair of Teeth to fetch the Bonewright\'s measuring tape back.',
  hush: 'A veiled doll from the Lullaby Nursery, once the princess\'s favourite. When the long night began nobody wanted to play anymore, and Hush has been grieving ever since. Grief that will not stay quiet comes out of Hush as a wail, and the wail knocks the dead flat.',
};

// The eight dark places, top to bottom
const LORE_PLACES = [
  'The cemetery gardens at the edge of Gloam, where Mattock planted roses for his wife long ago. Since the bells stopped, the graves have opened and the roses weep black sap. Every grave still has fresh flowers, so someone still visits. Under the roots, something large is humming a lullaby.',
  'A stair of ten thousand skulls, spiralling down beneath the cemetery, each one whispering a name it has forgotten. Scraps of red thread hang from every step. This is where the Bonewright measured the dead, tall and short, and sewed them into an army for the Queen.',
  'Every candle in Gloam was poured here, including Old Tallow, and including you. The vats are full of something else now, and the shelves are lined with molds in the shape of small people. One mold is empty. It is exactly your shape.',
  'A chapel that sank into the black water with its faithful still kneeling. They are still praying, and their prayers rise as bubbles. Somewhere on the bottom lies Saint Sorrow, the great bell who used to ring Gloam to sleep.',
  'A nursery as big as a cathedral, where a little princess once slept, and every toy is awake. A birthday cake still stands with nine unlit candles, and scratched into the crib are the words I DON\'T LIKE THE DARK. Her nanny is still singing.',
  'A tower of needles and organ pipes, where a choir sings with stitched mouths. The song is a cage that holds the dead awake, and pages of sheet music drift down from the top, every note a name. Do not learn the words.',
  'Every clock in Gloam is buried here, stopped at one minute to midnight. Ten thousand clock hands point the same way. Father Tick keeps that minute from ending, and somewhere in the gears the last hour is waiting to be let go.',
  'The bottom of everything. The Queen waits on a throne of snuffed candles, every light that was ever carried down to her, and they crunch underfoot like little bones. Everyone who brings a light here goes out. Her crown is hungry for one more flame.',
];

// One entry per creature in the Bestiary
const LORE_CREATURES = {
  mourn: 'The newest of the dead, still wrapped in the sheets they were buried in. They do not mean to hurt you. They only want to be near something warm, and they have forgotten how to be gentle about it.',
  grub: 'Pale grubs that grew fat on coffin wood while the bells were silent. They wriggle about in crowds and pop like overripe berries.',
  eye: 'An eye that would not close at its own funeral. It drifts over the Weeping Gardens and spits its tears, which have gone hard and sharp with waiting.',
  effigy: 'Straw mourners that Mattock\'s neighbours stitched to keep watch over their graves. With nobody left to watch over, they lumber after the only light they can see.',
  rattle: 'Skeletons from the Stair of Teeth, jangling with the parts the Bonewright never finished sewing on. They hop everywhere because their knees were put in backwards.',
  skullmoth: 'Moths that nest in empty skulls and carry them about like lanterns with no flame inside. They swoop at anything bright.',
  spitter: 'A heap of bones that never learned to walk, so it spits instead. It flings marrow shards three at a time and is very proud of its aim.',
  warden: 'The Bonewright\'s first soldier, stitched together from the heaviest bones on the Stair. It never tires, never hurries and never, ever stops.',
  drown: 'One of the faithful from the sunken chapel, still dripping. It shuffles slowly until it is close, then rushes at you, as if it has just remembered that it is late for prayers.',
  leech: 'The leeches of the Black Mere grow fat on the drowned. Burst one open and her little ones spill out, every one of them hungry.',
  nun: 'She was praying in the chapel when it sank, and she never finished the prayer. She does not walk anywhere. She is simply somewhere else when you look again. Watch for the faint ring where she means to appear.',
  bloat: 'A drowned body, swollen with marsh gas. When it gets close it swells and glows. Step away before it bursts.',
  choirling: 'Small, round-mouthed singers from the Cantor\'s choir, their lips stitched almost shut. They sing in short bursts, and every note leaves their throats as a red bolt.',
  doll: 'Rag dolls the Bonewright sewed for the little princess when she could not sleep. They dash at you whenever they think you are not looking.',
  crawler: 'Something with too many legs that lives inside the walls of the Needle Spire. It crouches, takes careful aim, and leaps.',
  pincush: 'The Cantor kept his needles in it, and it kept a few for itself. Break it and every one of them flies out at once.',
  wraithling: 'A candle the Queen snuffed out, still wearing its smoke. It slips in and out of the world, and while it is flickering away nothing can touch it.',
  hound: 'The Queen\'s hunting dogs, grown from the brambles around her throne. They never hunt alone.',
  herald: 'It announces the Queen to anyone who comes near, and calls the hounds out to greet them. Its voice is a cold blue light.',
  scarecrow: 'It kept the crows off Mattock\'s roses for forty years. Now it keeps you off them, and lunges across the rows without warning.',
  gargoyle: 'It used to spout rainwater off the rooftops of Gloam. When the city sank it had nothing left to do, so it taught itself to pounce.',
  angler: 'A fish from the bottom of the Black Mere with a little lantern on its brow. It lures travellers close in the dark, then spits at them.',
  waxling: 'A mourner the Chandler poured into wax. Their faces are still soft, and if you look closely you can see them trying to remember who they were.',
  wickwife: 'The Chandler\'s apprentices, with wicks for hair that never go out. They flick drops of burning wax and hum while they work.',
  moldman: 'A candle mold big enough to pour a giant, which one day simply climbed off its shelf and walked away. It is still hollow inside, and still waiting to be filled.',
  babe: 'Porcelain toys from the Lullaby Nursery, cracked from being dropped. They toddle about in giggling crowds and fall to pieces if you breathe on them.',
  rocker: 'The princess\'s rocking horse, left out in the dark far too long. It rocks back to wind itself up, then charges straight down the line it is facing.',
  jack: 'A music-box clown planted in the nursery floor. When its handle turns it pops up and spits needles in a fan. Nobody is turning the handle.',
  cog: 'Gears that fell out of stopped clocks and grew little legs. They pour across the floor like spilled screws, ticking.',
  pendulum: 'The ghost of a pendulum that was stopped mid-swing. It still swings, only now it swings at you.',
  tolltaker: 'Father Tick\'s collectors, who take one second from every soul that passes. Nobody in Gloam has any seconds left, so they sing for yours.',
};

// How each kind of creature fights, so the Bestiary can teach it
const LORE_HABITS = {
  chase: 'Walks straight at you.', swarm: 'Comes in wriggling crowds.', shooter: 'Keeps its distance and fires bolts.',
  tank: 'Slow, heavy and hard to push back.', hopper: 'Bounds toward you in hops.', swoop: 'Weaves and swoops as it flies.',
  turret: 'Stays rooted and fires needles in a fan.', rusher: 'Shuffles, then rushes when close.', splitter: 'Splits into Leechlings when burst.',
  blinker: 'Vanishes and reappears beside you. Watch for the ring.', bomber: 'Swells and bursts when close. Step away.',
  choir: 'Sings red bolts from a distance.', dasher: 'Winds up, then dashes along the line it shows.', lunger: 'Crouches, then leaps along the line it shows.',
  needler: 'Bursts into a ring of needles when broken.', phaser: 'Flickers out of the world, where it cannot be hit.', pack: 'Hunts in packs of three.',
  summoner: 'Hangs back and calls more of the dead.',
};

// The eight great dead, in the order you meet them
const LORE_BOSSES = {
  mire: 'Mire was a mother once. When her children were laid in the Weeping Gardens she sat down beside their graves to wait for them, and she waited so long that the mud took her too. Now she nests under the roots, humming a lullaby, and everything that crawls out of the soil she calls her child. She is not cruel. She is only still waiting.',
  bonewright: 'The finest tailor in Gloam. When the Queen asked him for an army that would never tire, he sewed one from the bones on the Stair: ten thousand soldiers, every one measured to the same height. He never asked what it was for. He still carries his measuring tape, still mutters the numbers, tall, short, tall, and still takes great pride in a neat stitch.',
  chandler: 'Every candle in Gloam was poured by the Chandler. After the bells stopped she found a new wax: the dead themselves, poured into molds so they would burn as lanterns for the Queen\'s long night. You were on her shelf once, before Mattock took you. She has not forgotten, and she would very much like you back.',
  sorrow: 'She was the great bell of Gloam, and every night she rang the dead to sleep. The Queen could not bear any sound that ended the night, so she had Sorrow cut down and drowned in the Black Mere. The bell did not stop ringing until it reached the bottom. She has been weeping there ever since, and her faithful still kneel around her, praying.',
  nanny: 'She raised the princess, sang to her every night, and kept the little candle by the crib lit. On the night the princess\'s mother died, the nanny was called away, and the candle went out with nobody there to light it. She has never forgiven herself. She is still singing, still trying to put the little one to sleep, and she will not let a stranger near the crib.',
  cantor: 'Choirmaster of the Needle Spire. The Queen wanted a song that would hold the dead awake, and the Cantor wrote it. So that nothing but the song could ever come out of him, he sewed his own mouth shut. His choir sings it still, a cage of notes stretched over the whole city, and every note is someone\'s name.',
  tick: 'Keeper of every clock in Gloam. On the night of the Queen\'s ninth birthday he took the city\'s last hour and wound it up tight, so that her birthday would never end and morning could never come. He holds that hour in his hand, one minute to midnight, and his Toll-Takers make sure nobody has any time left to spend.',
  queen: 'A little princess who was afraid of the dark. On the night of her ninth birthday her mother died, and nobody came to light her candle. So she put on a crown of nine needles and made the night her own: she stopped the bells, stilled the clocks and kept the dead awake, so that nobody could ever leave her alone in the dark again. Every light in Gloam was carried down to her throne, and every one went out. She is waiting for one more.',
};

// Flavour for each weapon
const LORE_WEAPONS = {
  ember: 'The first thing a candle learns: a little flame, flung hard enough, goes a long way.',
  moths: 'They come for the light and stay for the biting.',
  scythe: 'Mattock\'s old grave scythe, notched from a hundred years of weeds. It cuts the dead down as easily as nettles.',
  wail: 'Grief that will not stay quiet. It leaves the throat as a ring and knocks the dead off their feet.',
  hexcandle: 'Black candles from the Chandler\'s back room, poured with a curse in the wax. They burn very short and very loud.',
  thorns: 'A cutting from the brambles around the throne. It remembers the way from one heart to the next, and leaps.',
  crows: 'The crows that Mattock\'s scarecrow kept away from the roses. They forgave him long ago, and they will hunt for anyone who carries his light.',
  needles: 'One needle slipped from the Queen\'s crown, fell into the dark, and multiplied. They fall wherever they are pointed, and they are always pointed down.',
  ichor: 'Black sap from the weeping roses. It runs off you like wax down a candle and eats at whatever walks through it.',
  bell: 'A small cousin of Saint Sorrow, rung at every funeral in Gloam. It still remembers its old work: laying the dead to rest.',
};

// Flavour for each relic
const LORE_RELICS = {
  heart: 'Somebody\'s heart, cracked straight down the middle. It still beats when you hold it close.',
  wings: 'Wax wings, made for someone who meant to fly too close to the sun. There is no sun down here, so they hold together nicely.',
  dust: 'Dust swept off a hundred graves. Lost souls drift toward it, thinking it is home.',
  blackcandle: 'A candle poured from soot and spite. Every flame near it burns a little meaner.',
  watch: 'Stopped at one minute to midnight, like every clock in Gloam. Somehow, holding it makes your own hands quicker.',
  veil: 'A mourner\'s veil. What cannot see you clearly cannot hit you quite as hard.',
  eyes: 'A handful of glass eyes from the Lullaby Nursery. Wherever one of them looks, another bolt follows.',
  moon: 'A sliver of the moon that fell into the Black Mere the night the bells stopped. Light spreads further around it.',
  tooth: 'Pulled from a Mother Leech. It never stopped drinking, but now it drinks for you.',
  nail: 'Pulled from a coffin lid that was never quite shut. It always finds the weak spot.',
  foot: 'Lucky for somebody, once. Grave-coins seem to follow it about.',
  sandglass: 'The sand inside falls slower than it should. Everything you set loose lingers a little longer.',
  lens: 'The lens from the lighthouse that once guided boats home to Gloam. It still throws light further than it has any right to.',
};

// Things you find lying in the dark
const LORE_FINDS = [
  { id: 'soul', name: 'Souls', text: 'When the dead are banished they leave a little blue light behind. Gather it, and your own flame grows brighter and learns new tricks.' },
  { id: 'coin', name: 'Grave-Coins', text: 'The coins laid on the eyes of the dead, to pay their way. They have no use for them now. Old Tallow and the Wax Shrine both take them gladly.' },
  { id: 'heart', name: 'Warm Hearts', text: 'A heart still warm from someone who was loved, once. It mends a little of your wax.' },
  { id: 'magnet', name: 'Lodestone Skull', text: 'A skull packed full of lodestone. Break it, and every loose soul nearby comes flying to you.' },
  { id: 'bomb', name: 'Holy Fire', text: 'A blessed taper from the sunken chapel. Light it, and holy fire rolls over everything you can see.' },
  { id: 'freeze', name: 'The Frozen Hour', text: 'A single second stolen back from the Toll-Takers. Spend it, and the dead stand still for a little while.' },
  { id: 'chest', name: 'Reliquary', text: 'A gilded box of saints\' bones, carried by the strongest of the dead. Open it for something precious. A great reliquary holds even more.' },
];

const LORE_TABS = [
  { id: 'world', name: 'World' }, { id: 'lights', name: 'Lights' }, { id: 'places', name: 'Places' },
  { id: 'creatures', name: 'Creatures' }, { id: 'bosses', name: 'Great Dead' }, { id: 'weapons', name: 'Weapons' }, { id: 'relics', name: 'Relics & Finds' },
];

// chapters a creature can be met in (from the spawn pools, plus summons)
function creatureHaunts(id) {
  const out = [];
  CHAPTERS.forEach(ch => { if (ch.pool.some(p => p[0] === id) || ch.events.some(e => (e[1] === 'elite' || e[1] === 'ring' || e[1] === 'swarm') && e[2] === id)) out.push(ch.name); });
  if (id === 'hound' && !out.length) out.push(CHAPTERS[7].name);
  return out;
}

// Builds the entries for one tab: { key, name, sub, text, extra[], quote, open, hint, art }
function loreEntries(tab) {
  const S = Save.data, st = S.stats, seen = S.seen || {};
  switch (tab) {
    case 'world':
      return LORE_WORLD.map(e => ({ key: 'w_' + e.id, name: e.name, sub: e.sub, text: e.text, open: !e.unlock || !!e.unlock(S), hint: e.hint, art: { kind: 'icon', id: e.icon } }));
    case 'lights':
      return CHAR_ORDER.map(id => { const d = CHARACTERS[id]; return { key: 'c_' + id, name: d.name, sub: d.title, text: LORE_CHARS[id], extra: ['Carries the ' + WEAPONS[d.weapon].name + '. ' + d.perk], open: charUnlocked(id), hint: d.unlockText, art: { kind: 'char', id } }; });
    case 'places':
      return CHAPTERS.map((ch, i) => {
        const cleared = st.bestChapter >= i + 1, journal = ch.memory ? ch.memory.slice(1).join(' ') : null;
        return { key: 'p_' + i, name: ch.name, sub: 'Chapter ' + ch.num, text: LORE_PLACES[i],
          extra: [cleared && journal ? 'From the journal of Mattock: "' + journal + '"' : null, cleared && ch.tallow ? 'Old Tallow: "' + ch.tallow + '"' : null].filter(Boolean),
          open: i === 0 || st.bestChapter >= i, hint: 'Clear Chapter ' + CHAPTERS[i - 1 < 0 ? 0 : i - 1].num + '.', art: { kind: 'place', id: i } };
      });
    case 'creatures':
      return Object.keys(ENEMIES).filter(k => ENEMIES[k].xp > 0).map(id => {
        const d = ENEMIES[id], h = creatureHaunts(id);
        return { key: 'e_' + id, name: d.name, sub: LORE_HABITS[d.ai] || '', text: LORE_CREATURES[id], extra: h.length ? ['Found in ' + h.join(', ') + '.'] : [], open: !!seen[id], hint: 'Banish one to learn more.', art: { kind: 'enemy', id } };
      });
    case 'bosses':
      return Object.keys(BOSSES).map((id, i) => {
        const d = BOSSES[id];
        return { key: 'b_' + id, name: d.name, sub: d.title, text: LORE_BOSSES[id], quote: d.last, extra: ['Waits at the end of ' + (CHAPTERS.find(ch => ch.boss === id) || CHAPTERS[i]).name + '.'], open: !!seen[id], hint: 'Lay it to rest to learn more.', art: { kind: 'boss', id } };
      });
    case 'weapons':
      return WEAPON_ORDER.map(id => {
        const d = WEAPONS[id];
        return { key: 'x_' + id, name: d.name, sub: d.desc, text: LORE_WEAPONS[id], open: !d.unlock || !!S.weaponsUnlocked[d.unlock], hint: d.unlockText, art: { kind: 'icon', id } };
      });
    case 'relics':
      return RELIC_ORDER.map(id => { const d = RELICS[id]; return { key: 'r_' + id, name: d.name, sub: d.desc, text: LORE_RELICS[id], open: true, art: { kind: 'icon', id: d.icon } }; })
        .concat(LORE_FINDS.map(f => ({ key: 'f_' + f.id, name: f.name, sub: 'Found in the dark', text: f.text, open: true, art: { kind: 'pickup', id: f.id } })));
  }
  return [];
}
