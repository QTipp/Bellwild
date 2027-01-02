# Bellwild

An offline, landscape action RPG for two thumbs. Four heroes, a harbour town and four regions beyond it, twenty chapters, 46 optional quests, 40 bosses and three endings.
Built with HTML5, TypeScript and its own small WebGL2 renderer, bundled locally. It has no runtime dependencies, no accounts and no tracking. It never contacts anything but the place it was opened from, and plays without a signal once it is on your device.

**Drawing for Bellwild?** Start with [docs/FOR_ASTRA.md](docs/FOR_ASTRA.md). It says where every sheet is and which ones to send again.

## Play it now

Open <https://qtipp.github.io/Bellwild/> on a phone or a computer.

**On a phone**, use Add to Home Screen, which gives it the full screen. Then open it from there and turn the phone sideways.

On an iPhone, do that before you start a story. The Home Screen copy keeps its own saves, so one begun in Safari won't be in it. Safari also clears a site's saves if you leave it for a week, and the Home Screen copy is spared that.

The first visit fetches about 26 MB before you are playing, and the rest as you reach it. Opened from the Home Screen, the game also keeps the rest of itself while you play (149 MB in all). Settings shows how far it has got, and once it says Ready you can play without a signal. After an update, the next launch fetches only what has changed.

**Where that address comes from.** GitHub Pages serves it straight from this repository, so a push to `main` reaches it a few minutes later. To do the same with a copy of your own, open its Settings, then Pages. Leave the source as "Deploy from a branch", pick `main` and `/ (root)`, and press Save. Any other https host works too: give it the contents of `dist/web`.

**Without the internet at all.** Run `npm ci` and `npm run build`, then open `dist/bellwild-offline.html` in a browser on a computer. That one file is the whole game. At about 200 MB it is too large for GitHub and for most phones.

**From your own computer, over Wi-Fi.** You need Node 22.18 or later.

1. In this folder, run `node tools/serve.mjs`
2. Open the "On your phone" address it prints, using Safari on iPhone or Chrome on Android

This route needs the computer to stay on, because phones only allow offline storage on secure (https) addresses.

## Working on the source

Start with [CLAUDE-HANDOFF.md](CLAUDE-HANDOFF.md). It explains the newest revision first: the regions, the optional bosses and the campaign. Then the joined zones and packs, tempering, the interface, the dialogue, the opening and the score. On GitHub the built game is in `dist/`, so there you only need to build after a change. Use Node 22.18+ or Node 24:

```sh
npm ci
npm run all
```

## Controls

| | Touch | Keyboard |
| --- | --- | --- |
| Move | Slide your left thumb anywhere on the left half | WASD or arrows |
| Attack | Hold the big button. As Kit or Sera, drag from it to choose where you shoot | Hold J |
| Skill | Tap, or drag to aim and release. Drag back to cancel | K |
| Finisher | Same, once three pips are lit | L |
| Dodge | Tap. Always free | Space |
| Talk, open, travel | Tap the gold button | E or Enter |
| Map | Tap the round map | M |
| Satchel | Tap your portrait | I |
| Pause | Top right | Esc or P |

Settings has aim assist, tap-to-keep-attacking, a left-handed layout, large text, extra hazard shapes, sound captions, and switches for flashes, shake, vibration and market chatter.

## What's in this folder

| | |
| --- | --- |
| `dist/` | The built game. `web/` is the one on the web, and the one that can be installed. `bellwild-offline.html` is the same thing in one file, and only your own build has it |
| `src/sim/` | The rules and fights. No screen code, so tests can play it |
| `src/render/`, `src/ui/`, `src/input/`, `src/audio/`, `src/save/` | Drawing, menus, touch, sound and saves |
| `src/data/` | **Everything you can edit**: heroes, talents, items, enemies, rooms, story and tuning |
| `art/` | Supplied artwork, untouched, with checksums: animations, footwork, scenery, the overhaul (`redraw/`), the five regions (`world/`), the bestiary and the notes that came with the newest enemies (`pixel-sprites/`) |
| `assets/` | Runtime scenery, interface images, fonts, prologue art, score and effects. Character sheets are copied straight from `art/` |
| `tools/` | Art, build and serve scripts. `tools/places` is the world set out by hand, `tools/dress.ts` checks and writes it, `tools/fill.ts` lays out side paths and packs, and `tools/forge` holds what was drawn for the game |
| `tests/` | The test suites |
| `docs/` | Playthrough, [every quest with its answers](docs/QUESTS.md), decisions, test results, credits and the artwork |

## Change something and rebuild

The build needs Node 22.18 or later and `npm ci` once (esbuild and TypeScript, for building only).

```
npm run check    # types
npm run art      # rebuild images from art/
npm run build    # writes dist/
npm test         # rules, fights, rooms and whole campaigns
npm run test:touch   # browser tests; needs Playwright and Chrome
```

`npm run all` runs the check, the build and the main tests.

To watch any character in any clip and direction, open the game with `#lab` at the end of its address. When each move takes effect is in `src/data/animations.json`.

To place a piece of scenery, add a line to `put` in one of the files in `tools/places`, such as `['apple-ladder', 60.2, 131.4]`, then run `node tools/dress.ts`. It says so if the piece stands on nothing, blocks a path or sits in a boss's ring. Coordinates are metres on the joined map. To change what a quest says, where it is or how its riddle works, edit `src/data/quests.json`.

Useful places to start: `src/data/tuning.json` for damage and drop rates, `src/data/items.json` for tempering, keepsakes, finds and bags, `src/data/enemies.json` for warnings and health, `src/data/story.json` for the story's scenes, `src/data/quests.json` for the optional quests, `src/sim/conversations.ts` for everyone’s topics and promises, `src/data/rooms*.json` for the areas, and `src/data/zones.json` for how they join. `src/data/fill.json` is written by `node tools/fill.ts`, so change the tool rather than the file.
