// Bellwild scenery. Use the existing scene clock in seconds and the placed world position.
type Frame = readonly [atlas: string, key: string]
type Loop = { fps: number, frames: Frame[] }
const clips = new Map<string, Map<string,Loop>>()
function add(sheet: string, prop: string, atlas: string, stem: string, length: number, fps: number) {
  let table = clips.get(sheet)
  if (!table) { table = new Map(); clips.set(sheet, table) }
  const frames: Frame[] = Array.from({length}, (_, i) => [atlas, stem + '.' + String(i).padStart(2, '0')] as const)
  table.set(prop, { fps, frames })
}
add("scene4", "clockwork", "env4", "tower.clockwork.turn", 24, 12)
add("scene2", "gear_up", "env2", "foundry.gear_up.turn", 24, 12)
add("scene3", "candles_tall", "env3", "archive.candles_tall.flicker", 16, 16)
add("scene4", "candelabra", "env4", "tower.candelabra.flicker", 16, 16)
add("scene4", "brazier_gold", "env4", "tower.brazier_gold.burn", 24, 24)
add("scene2", "brazier", "env2", "foundry.brazier.embers", 16, 16)
add("scene2", "banner_red", "env2", "foundry.banner_red.flutter", 24, 12)
add("scene4", "banner_green", "env4", "tower.banner_green.flutter", 24, 12)
add("scene4", "lantern_tassel", "env4", "tower.lantern_tassel.sway", 24, 12)
add("scene3", "lamp_brass", "env3", "archive.lamp_brass.flicker", 16, 16)
add("scene2", "lantern_iron", "env2", "foundry.lantern_iron.flicker", 16, 16)
add("scene3", "desk_on", "env3", "archive.desk_on.flicker", 16, 16)
add("scene2", "furnace", "env2", "foundry.furnace.blaze", 16, 16)
add("scene", "candles", "env", "common.candles.flicker", 16, 16)

export function sceneryFrame(sheet: string, prop: string, seconds: number, x: number, z: number): Frame | undefined {
  const clip = clips.get(sheet)?.get(prop)
  if (!clip) return
  // Stable placement offsets prevent neighbouring flames from pulsing together.
  const seed = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  const n = clip.frames.length
  const offset = Math.floor((seed - Math.floor(seed)) * n)
  const index = (Math.floor(seconds * clip.fps) + offset) % n
  return clip.frames[index < 0 ? index + n : index]
}
