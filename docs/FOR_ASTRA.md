# For Astra

Everything in this project can be opened from here, one file at a time. There is no need to download it all.

## Where the art is

| What | Where |
| --- | --- |
| Every enemy and boss: name, folder, cell size, pivot | [`art/pixel-sprites/roster.json`](../art/pixel-sprites/roster.json) |
| Every clip: sheet, row, timing, first and last frame | [`art/pixel-sprites/FRAME-INDEX.csv`](../art/pixel-sprites/FRAME-INDEX.csv) |
| The rules the newest sprites came with | [`art/pixel-sprites/CLAUDE-PROMPT.md`](../art/pixel-sprites/CLAUDE-PROMPT.md) |
| The 61 expansion creatures (`art/new-mobs` and `art/new-bosses` in your pack) | [`art/bestiary/new-mobs`](../art/bestiary/new-mobs) and [`art/bestiary/new-bosses`](../art/bestiary/new-bosses) |
| The heroes, the townspeople and the first 17 enemies | [`art/animations`](../art/animations) |
| The heroes' diagonal runs, and Pip | [`art/footwork`](../art/footwork) |
| Icons, frames, effects and older scenery | [`art/redraw`](../art/redraw) |
| The five regions | [`art/world`](../art/world), with [`art/scenery`](../art/scenery) and the moving pieces in [`art/scenery-loops`](../art/scenery-loops) |
| What was drawn in code and could still be redrawn | [`docs/ART_NEEDED.md`](ART_NEEDED.md) |
| The story, its people and places | [`docs/PLAYTHROUGH.md`](PLAYTHROUGH.md), [`src/data/story.json`](../src/data/story.json), [`docs/QUESTS.md`](QUESTS.md) |

## Please send these sheets again

All 78 new enemies and bosses are in the game and match the roster. Nothing was unmatched and no path was incompatible. A few sheets have small faults. The game works round them for now, so corrected files can go straight in over the old ones: same names, same cells, same rows, same 12 columns, same pivots.

Rows are counted from 0. "Combat sheets" means both `combat-se.png` and `combat-sw.png`.

### 1. The Eraser's special blow: redraw two rows

[`art/bestiary/new-bosses/Archive/eraser`](../art/bestiary/new-bosses/Archive/eraser), combat sheets, rows 7 and 8 (`specialWind` and `specialStrike`).

- The antlers, which it has in every other row, are missing.
- Most of the pale legs went when the background was removed. Loose hooves are left hanging under the body.

Please draw all four legs, both antlers and the hanging tags, as in rows 0 to 6. Until then the game shows the ordinary wind-up and strike instead.

![The Eraser's ordinary rows above, and the two damaged ones below](for-astra/eraser.png)

### 2. Background still round the figure: cut out again

On these sheets a pale grey or beige background is left between the limbs, and as a light line round the outside. On a dark map it shows as a halo.

| Who | Sheets | Rows | How much |
| --- | --- | --- | --- |
| [The Hush](../art/bestiary/new-bosses/Tower/hush) | `walk.png` | all | A lot, and inside the halo over its head |
| [Queen of the Skep](../art/bestiary/new-bosses/Orchard/queenbee) | combat sheets | all | A lot, round the wings, antennae and legs |
| [Old Clapper](../art/bestiary/new-bosses/Tower/clapper) | `walk.png` | all | Between the horns, the cloak and the boots |
| [The Last Scarecrow](../art/bestiary/new-bosses/Orchard/scarecrow) | combat sheets | 7 and 8 | Small patches between the feathers and the legs |
| [Hookjaw](../art/bestiary/new-bosses/Orchard/hookjaw) | combat sheets | 7 and 8 | Small patches under the leaves and between the legs |
| [Cantor of Rain](../art/bestiary/new-bosses/Tower/cantor) | combat sheets | 7 and 8 | A few scraps round the robe and the flames |

[The Atlas of the Deep](../art/bestiary/new-bosses/Archive/atlas) has a flat grey shadow drawn on the floor between its boots, in rows 0 to 6 of its combat sheets. The game draws its own shadows, so please leave that out.

The other sheets of the same characters are clean and show how the edges should look: a dark outline, then nothing.

![Clean sheets above, and the same three bosses with background left on below](for-astra/background.png)

### 3. Three standing figures, drawn above the ground

These walk on two feet, but they were placed above the ground line as if they could fly. Their lowest pixel should sit on the pivot row in every drawing, as it does for everybody else who walks.

| Who | Pivot | How far up they are |
| --- | --- | --- |
| [Hourling](../art/bestiary/new-mobs/Tower/hourling) | 64, 108 | 16 pixels |
| [The Stargazer](../art/bestiary/new-bosses/Archive/stargazer) | 128, 216 | 29 pixels |
| [The Pendulum](../art/bestiary/new-bosses/Tower/pendulum) | 128, 216 | 31 pixels |

Through the defeat row they come down a step at a time. Once they stand on the ground, that isn't needed.

![Two who stand on the line, and three who hang above it](for-astra/standing.png)
