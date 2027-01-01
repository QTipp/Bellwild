# Bellwild

An offline, landscape action RPG for two thumbs. Four heroes, four regions, three endings.
Built with HTML5, TypeScript and its own small WebGL2 renderer, bundled locally. It has no runtime dependencies and never uses the network while you play.

## Play it now

**On a computer.** Open `dist/bellwild-offline.html` in Chrome, Edge, Safari or Firefox. That one file is the whole game.

**On your phone, over your own Wi-Fi.** You need Node 22.18 or later on a computer.

1. In this folder, run `node tools/serve.mjs`
2. Open the "On your phone" address it prints, using Safari on iPhone or Chrome on Android
3. Turn the phone sideways

This route needs the computer to stay on, because phones only allow offline storage on secure (https) addresses.

**On your phone, offline.** Put the contents of `dist/web` on any https host, such as GitHub Pages, Netlify or your own site. Open it once, then use Add to Home Screen. After that first visit it runs with no connection.

If this folder is a GitHub repository, GitHub Pages can do that for you. In the repository's Settings, open Pages, pick the `main` branch and the root folder, and save. A few minutes later the game is at `https://YOUR-NAME.github.io/Bellwild/dist/web/`.

## Working on the source

Start with [CLAUDE-HANDOFF.md](CLAUDE-HANDOFF.md). It explains the newest revision: the dialogue and its choices, the illustrated opening, the recorded score, the menus, and the new bridges and dials. It was written for a source-only ZIP. This repository also holds the built game in `dist/`, so you only need to build after a change. Use Node 22.18+ or Node 24:

```sh
npm ci
npm run all
```

## Controls

| | Touch | Keyboard |
| --- | --- | --- |
| Move | Slide your left thumb anywhere on the left half | WASD or arrows |
| Attack | Hold the big button | Hold J |
| Skill | Tap, or drag to aim and release. Drag back to cancel | K |
| Finisher | Same, once three pips are lit | L |
| Dodge | Tap. Always free | Space |
| Talk, open, travel | Tap the gold button | E or Enter |
| Pause | Top right | Esc or P |

Settings has aim assist, tap-to-keep-attacking, a left-handed layout, large text, extra hazard shapes, sound captions, and switches for flashes, shake, vibration and market chatter.

## What's in this folder

| | |
| --- | --- |
| `dist/` | The built game: `web/` (installable) and `bellwild-offline.html` (one file) |
| `src/sim/` | The rules and fights. No screen code, so tests can play it |
| `src/render/`, `src/ui/`, `src/input/`, `src/audio/`, `src/save/` | Drawing, menus, touch, sound and saves |
| `src/data/` | **Everything you can edit**: heroes, talents, items, enemies, rooms, story and tuning |
| `art/` | Supplied animations, footwork, scenery and paintings, untouched, with checksums |
| `assets/` | Runtime scenery, interface images, fonts, prologue art, score and effects. Character sheets are copied straight from `art/animations` and `art/footwork` |
| `tools/` | Art, build and serve scripts |
| `tests/` | The test suites |
| `docs/` | Playthrough, decisions, test results, artwork still needed, credits |

## Change something and rebuild

The build needs Node 22.18 or later and `npm ci` once (esbuild and TypeScript, for building only).

```
npm run check    # types
npm run art      # rebuild images from art/
npm run build    # writes dist/
npm test         # rules, fights, rooms and whole campaigns
npm run test:touch   # browser tests; needs Playwright and Chrome
```

`npm run all` runs the check, the build and the main tests. The `dist/` folder is already built, so you only need this after a change.

To watch any character in any clip and direction, open the game with `#lab` at the end of its address. When each move takes effect is in `src/data/animations.json`.

To place a piece of scenery, add a line to `props` in a room: its name, then x and z in metres. Foundry, archive and tower pieces use the short names in `tools/forge/scenery.ts`. Orchard and quay pieces use their own, such as `["orchard/ivy-arch", 12, 14]` or `["quay/bench", 9, 20]`. The game loads those sheets only for rooms that use them.

Useful places to start: `src/data/tuning.json` for damage, prices and drop rates, `src/data/enemies.json` for warnings and health, `src/data/story.json` for quests and story scenes, `src/sim/conversations.ts` for everyone’s topics and promises, and `src/data/rooms*.json` for maps.
