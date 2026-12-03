# Last Wick

**[▶ Play Last Wick in your browser](https://dev-gu.github.io/Last-Wick/)**

To play offline, grab `Last-Wick.html` from the [latest release](https://github.com/Dev-gu/Last-Wick/releases/latest) and open it in any browser.

A gothic, creepy-cute roguelike. You are a little wax candle lit by Gloam's last gravekeeper, carrying the last flame down through eight haunted places to put out Queen Ninefold.

Everything is drawn in code with bold-stroke vector art, and every sound and note of music is synthesized live. There are no image or audio files.

## Controls
- **Move:** WASD or arrow keys
- **Dash:** Space (you can't be hurt while dashing)
- **Pause:** Esc or P
- **Weapons fire on their own.** Each one locks onto the nearest foe, but only when something is inside its range. Melee weapons only swing when a foe is within reach.
- Mouse aim can be turned on in Settings.

### Controller
Plug in any standard controller (Xbox, PlayStation, Switch Pro) and press a button. Prompts switch to controller buttons automatically.

| Input | Action |
|---|---|
| Left stick / D-pad | Move |
| Right stick | Aim (overrides auto-aim while held) |
| A, RB or RT | Dash |
| Start | Pause (B resumes) |
| D-pad / left stick, A, B | Navigate menus, choose, back |
| Y | Reroll a level-up |

Vibration can be turned off in Settings > Controller. Unplugging the controller mid-run pauses the game.

## What's in it
- **Campaign:** 8 chapters, about 2 hours, each with its own biome, creatures, story whispers, a boss and a page from the gravekeeper's journal. Old Tallow's candle market sits between chapters.
- **Endless Night:** unlocked by clearing Chapter I. Every biome and boss cycles with rising difficulty.
- **Hard mode:** unlocked by clearing Chapter III.
- **Dread:** the dead scale with *your* power. Every weapon level and relic stack raises Dread. From Chapter II on, enemies are also matched to your build's real damage output: if you outgrow a chapter, they get tougher, hit harder, come in larger numbers and shrug off knockback. From Chapter III, going untouched for a while builds pressure (shown as ▲ next to Dread) until the dark finds a way through.
- **Range:** every weapon has a range. Raise it with the Lantern Lens relic, the Far Sight shrine upgrade and weapon level-ups.
- **Creatures:** 32 enemy types and 8 bosses, plus 6 variant types (Swift, Hulking, Warded, Splitting, Vengeful, Gilded) that show up more as you go deeper. A Bestiary records what you've banished.
- **Builds:** 10 weapons (levels 1 to 6), 13 relics, treasure chests, rerolls and a shop.
- **Unlockables:** 3 extra characters (Moth, Sexton, Hush), 4 extra weapons, Ninefold's Crown, and the Wax Shrine's permanent upgrades, including a once-per-run revive.

## Run it locally
Download `index.html` and open it in any modern browser. It works offline (fonts load from Google Fonts when online).

## Build from source
`./build.sh` concatenates `src/*.js` into `template.html` and writes `dist/index.html`. Copy that to `index.html` at the repo root, then push it to the `gh-pages` branch to update the live site. Pushing a tag like `v2.1` builds a new release automatically.

- `src/data.js`: characters, weapons, relics, enemies, bosses, chapters, story and shrine upgrades (all tuning lives here)
- `src/art_*.js`: every creature, boss, prop and icon, drawn with canvas paths
- `src/audio.js`: synthesized sound effects and the generative gothic waltz
- `src/game_*.js`: run state, spawning, enemy AI, weapons, bosses
- `src/render.js`, `src/ui.js`, `src/screens.js`: drawing, HUD and menus

Debug URL flags: `?debug` (F-key cheats, F3 overlay), `?gallery` (art sheet), `?bot=1&speed=8&god` (autoplay bot; add `&char=sexton`, `&mode=endless`, `&hard`, `&fast`).

## Credits
Created by Aiden. Design, code, art and sound by Claude (Anthropic).
