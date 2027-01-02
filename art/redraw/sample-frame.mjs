/**
 * Bellwild drawing helpers. Pass the parsed art/new-mobs/clips.json as catalog.
 * All indices are zero-based. These functions never change simulation state.
 */
export function mobFrame(catalog,id,action,direction,phase) {
  const clip=catalog.actors[id]?.clips[action+'.'+direction]
  if(!clip) throw new RangeError([id,action,direction].join('.'))
  if(!Number.isFinite(phase)) throw new TypeError('Expected a numeric animation phase')
  const progress=clip.loop?phase-Math.floor(phase):Math.min(1,Math.max(0,phase))
  const count=clip.frames.length, index=Math.min(count-1,Math.floor(count*progress))
  const [w,h]=catalog.cell
  return {file:clip.file, frame:clip.frames[index], source:[index*w,clip.row*h,w,h],
    pivot:catalog.pivot, index, contactPose:clip.contactIndex===index}
}

// Pass milliseconds relative to the simulation's existing impact time.
// Before the attack, play windup until two strike drawings remain to show.
export function strikePhase(relativeMs,anticipationMs=140,recoveryMs=280) {
  if(!(anticipationMs>0 && recoveryMs>0)) throw new RangeError('Expected positive intervals')
  const p=relativeMs<0?(1+relativeMs/anticipationMs)*2/6:2/6+relativeMs/recoveryMs*4/6
  return Math.max(0,Math.min(p,1))
}

// Ordinary playback for non-directional effects. Supply the existing boss
// angle divided by 2*pi for clock-hand, or warning progress for telegraphs.
export function effectFrame(effects,id,phase) {
  const fx=effects[id]
  if(!fx || !Number.isFinite(phase)) throw new RangeError(id)
  const p=fx.loop?phase-Math.floor(phase):Math.min(1,Math.max(0,phase))
  const i=Math.min(fx.count-1,Math.floor(p*fx.count))
  const [w,h]=fx.cell
  return {file:fx.file,source:[i%fx.columns*w,Math.floor(i/fx.columns)*h,w,h],pivot:fx.pivot,index:i}
}

