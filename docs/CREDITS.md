# Asset credits

| What | Where it came from |
| --- | --- |
| Design, names, story outline, paintings | The Bellwild design brief |
| Four heroes, 17 enemies and bosses, 12 townspeople and Pip, with every animation | Supplied animation pack. Unmodified, checksums in `art/animations.sha256` |
| The four heroes' diagonal runs | Supplied footwork pack. Unmodified, checksums in `art/footwork.sha256` |
| The player that times those animations | Supplied with the pack (`art/animations/player.js`). Unmodified |
| Foundry, archive and tower scenery, floors and walls, plus barrels and the gondola | Supplied scenery pack. Unmodified, checksums in `art/scenery.sha256` |
| Portraits, hero line-up, title and gear icons | Cropped from the brief's paintings, or from the supplied sprites |
| The bakery cat, the ducks | Cut out of the brief's paintings and given simple movement in code |
| Orchard and quay scenery, water, round arena floors, carpets, planks, effects, icons | Drawn in code for this game (`tools/forge`) |
| Prologue | Four original illustrations generated for Bellwild with OpenAI image generation. Composed for the opening in `assets/ui/prologue.jpg` |
| Music and sound | Seven instrumental loops and eleven effects made for Bellwild with OpenAI Sound, edited, mixed and encoded for local use. The original synthesis code supplies ambience, additional cues and fallback playback |
| Rooms, dialogue and scene text | Written for this game, following the brief |
| Crimson Pro, Lora, Inter, Outfit | SIL Open Font License 1.1. Texts in `licences/` |

Building uses esbuild (MIT) and TypeScript (Apache 2.0). Neither ships inside the game.
