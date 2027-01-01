/* Bellwild diagonal run overlay. Works with the previous player.js draw function.
   Give each actor a separate state. Keep the original clip clock for other moves. */
(function (root) {
  'use strict'
  const order = ['s','sw','w','nw','n','ne','e','se']
  const distancePerCycle = Math.hypot(96,48)
  function create(direction='se',fraction=0) {
    if(!order.includes(direction)) throw Error('Invalid initial facing')
    return {direction,phase:fraction-Math.floor(fraction)}
  }
  // Optional. Supply the screen projection of the character's ground displacement.
  // The default slope is 0.5 for a 2:1 isometric floor. For a square projection use 1.
  function facing(dx,dy,last,slope=0.5,marginDeg=5) {
    if(!(slope>0))throw Error('Invalid slope')
    if(Math.hypot(dx,dy)<1e-6)return last||'se'
    const angle=Math.atan2(-dx,dy/slope)
    const sector=order.indexOf(last)
    if(sector>=0) {
      const gap=angle-sector*Math.PI/4
      if(Math.abs(Math.atan2(Math.sin(gap),Math.cos(gap)))<=Math.PI/8+marginDeg*Math.PI/180)return last
    }
    return order[(Math.round(angle*4/Math.PI)+8)%8]
  }
  // Call once per locomotion update with the delta actually moved AFTER collision.
  // Exclude camera pan, zoom, knockback, teleports and dodge displacement.
  // scale = rendered untrimmed cell width / 128, in the same units as dx and dy.
  function advance(state,dx,dy,scale=1,direction=null,stride=distancePerCycle) {
    if (![dx,dy,scale,stride].every(Number.isFinite)||scale<=0||stride<=0)throw Error('Invalid movement input')
    const d=Math.hypot(dx,dy)
    if(d<1e-6)return state
    state.direction=direction||facing(dx,dy,state.direction)
    state.phase=(state.phase+d/(stride*scale))%1
    return state
  }
  // Returns null for a non-diagonal or an actor outside this patch.
  function sample(manifest,id,state) {
    const name=id+'.run.'+state.direction
    const seq=manifest.sequences[name]
    if(!seq)return null
    const i=Math.floor(state.phase*seq.frames.length+0.5)%seq.frames.length
    const frame=seq.frames[i]
    return {file:seq.file,sequence:name,frame:i,frameName:frame.name,view:state.direction,
      sx:frame.x,sy:frame.y,size:frame.w,pivot:seq.pivot,ended:false}
  }
  const api={create,advance,facing,sample,distancePerCycle}
  if(typeof module!=='undefined')module.exports=api
  else root.BellwildRun=api
})(globalThis)

