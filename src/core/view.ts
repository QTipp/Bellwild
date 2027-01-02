// The view that every drawing, every warning and every thumb shares.

/** Pixels across the screen for a metre of ground, and up it for a metre of height. The scene is drawn 738 lines tall. */
export const MX = 44, MH = 54, VH = 738;
/** Pixels up the screen for a metre of ground. LEVEL is the plain two-to-one of the kitchen table and the little stages in the menus: a circle on the floor is half as
 *  tall as it is wide. Outdoors the ground is seen from lower down, because that is how the buildings were drawn. Their walls climb at about 0.28, the foundry, archive and
 *  tower pieces at 0.36 and the small furniture at 0.5, so LOW sits where the large pieces rest flat and the small ones never stray by more than a few pixels. */
export const LEVEL = 22, LOW = 16;
const TILT: Record<string, number> = { quay: LOW, orchard: LOW, court: LOW, foundry: LOW, archive: LOW, tower: LOW };
export const tiltOf = (biome: string) => TILT[biome] ?? LEVEL;
/** The angle in use. The scene sets it as a room opens. */
export const view = { my: LEVEL };
export const isoX = (x: number, z: number) => (x - z) * MX;
export const isoY = (x: number, z: number, y = 0) => (x + z) * view.my - y * MH;
