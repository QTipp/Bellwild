BELLWILD   /   SCENERY
Five regions, 100 prop frames and ten repeatable surfaces

Read manifest.json first. Each regional folder has its own frames.json and four runtime PNG files. Paths in the manifest are relative to the pack root. Paths within frames.json are relative to that region. Use region, sheet and frame key together for unique IDs. Previews are for review only.

Atlas layout
small.png     1024 × 1024   4 columns × 4 rows   256 px cells   pivot (128,216)
large.png     1024 × 1024   2 columns × 2 rows   512 px cells   pivot (256,440)

The index is zero-based in row-major order. Preview numbering begins at one on each sheet. Each frame's x, y, w, h define the full source rectangle in atlas pixels from the top left. Pivot and bounds are local to that rectangle. X increases right and Y increases down. The pivot is the centre of the intended ground contact, including for overhanging props. Bounds enclose visible pixels for culling. Define collision independently.

At native resolution, draw a full cell at (screenX − pivotX, screenY − pivotY). Apply the same zoom to the offset and dimensions. If trimming, add the local bounds offset back to the position. Preserve relative scale across both sheets. One adult is 98 pixels tall. Avoid a second isometric transform on the prop artwork.

An alternate points to a partner in the same sheet. The game decides which state to display. The standing chairs are separate props, with a decorative carving on the memorial variant. No name is fixed in the pixels. The game can supply a localised inscription.

Texture mapping
floor.png     512 × 512    4 m × 4 m     Top view, repeat horizontally and vertically
wall.png     1024 × 512   12 m × 5 m     Front view, repeat horizontally, clamp vertically

Keep the bottom of each wall on the ground line. These are surface maps for game geometry. The Orchard uses mossy paving and an ivy-clad cloister wall. Hearth Quay uses warm harbour cobbles and a timber-framed facade. For the Crown Tower, the folder name is crown-tower.
