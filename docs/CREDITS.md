# Asset credits

| What | Where it came from |
| --- | --- |
| Design, names, story outline, paintings | The Bellwild design brief |
| The twenty chapters, the 46 optional quests and their closing lines | The supplied campaign. Its questbook and design notes are not part of the game |
| Four heroes, 12 townspeople and Pip asleep, with every animation | Supplied animation pack. Unmodified, checksums in `art/animations.sha256` |
| All 78 enemies and bosses, with every animation | Supplied pixel sprites, in `art/animations` and `art/bestiary`. Unmodified, checksums beside them. On a few sheets, scraps of background are left out as they are packed (`art/bestiary-tidy`) |
| Pip awake, in eight directions | Supplied pack, in `art/footwork/pip`. Unmodified, checksums in `art/pip.sha256` |
| The four heroes' diagonal runs | Supplied footwork pack. Unmodified, checksums in `art/footwork.sha256` |
| The player that times those animations | Supplied with the pack (`art/animations/player.js`). Unmodified |
| The icons, frames, buttons, map marks and drops, scenery, floors, arenas, the cat, the ducks and the fight effects | Supplied overhaul, in `art/redraw`. Unmodified, checksums in `art/redraw.sha256` |
| The 301 pieces of the five regions and the sea chart | Supplied world expansion, in `art/world`. Unmodified, checksums in `art/world.sha256` |
| The bow on the Shoot button | Supplied, in `art/redraw-fixes` |
| Houses, halls, quay walls, hedges, flower beds and the two moored ferries | Drawn for this game by Claude (`tools/forge/buildings.ts`, `facade.ts`, `walls.ts`, `src/render/crates.ts`) |
| The riddles' pictures, the quests' keepsakes, and the notes, gates, ladders and oddments the quests leave about | Drawn for this game by Claude (`tools/forge/pictures.ts`, `benches.ts`, `trinkets.ts`). No supplied sprite was cut up or reused |
| Foundry, archive and tower scenery, floors and walls, plus barrels, orchard pieces and the gondola | Supplied scenery pack. Unmodified, checksums in `art/scenery.sha256` |
| Moving banners, lanterns, candles, braziers, furnaces, gears, desk lamps and tower clockwork (14 loops, 272 drawings) | Supplied scenery-loops pack. Unmodified, checksums in `art/scenery-loops.sha256` |
| The helper that times those loops | Supplied with the pack (`src/render/scenery-motion.ts`). Unmodified |
| Portraits, hero line-up and title | Cropped from the brief's paintings, or from the supplied sprites |
| The Home Screen icon | The bell from the brief's title painting, cut out and set in front of a sun drawn in code (`tools/icon.py`, with the full size in `art/icon`) |
| The quay’s and orchard’s first scenery, water, round arena floors, carpets, planks, effects | Drawn in code for this game (`tools/forge`) |
| Prologue | Four original illustrations generated for Bellwild with OpenAI image generation. Composed for the opening in `assets/ui/prologue.jpg` |
| Music and sound | Seven instrumental loops and eleven effects made for Bellwild with OpenAI Sound, edited, mixed and encoded for local use. The original synthesis code supplies ambience, additional cues and fallback playback, and the drums, strings, horn, anvils, clock and bells that join the boss music |
| Rooms, dialogue and scene text | Written for this game, following the brief |
| Cardo, Lora | SIL Open Font License 1.1. Texts in `licences/` |

Building uses esbuild (MIT) and TypeScript (Apache 2.0). Neither ships inside the game.
