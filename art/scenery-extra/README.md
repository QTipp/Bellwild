# Drop one more piece of scenery here

One object per file, named after the piece it replaces, such as `furnace.png`, `desk_on.png` or `mirror-stand.png`. The names are in `tools/forge/scenery.ts`. Then run `npm run art` and `npm run build`.

- 256 x 256 with the base centred at (128, 216), or 512 x 512 with the base centred at (256, 440), transparent PNG
- An adult is 98 px tall at either size
- `floor-foundry.png` (512 x 512, 4 m across, seen from above) and `wall-foundry.png` (1024 x 512, 12 m by 5 m, seen straight on) replace one surface

The full supplied pack is in `art/scenery/`, read through its own `manifest.json` and `frames.json`. Nothing here or there is ever written to.
