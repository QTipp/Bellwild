/* Bellwild | Shared by the viewer and the integration example. No dependencies. */
(function (root) {
  const order = ['s','sw','w','nw','n','ne','e','se']
  function facing(dx,dy,previous='se') {
    if (Math.hypot(dx,dy)<0.00001) return previous
    return order[(Math.round(Math.atan2(-dx,dy)*4/Math.PI)+8)%8]
  }
  function resolve(actor,key,direction) {
    const clip=actor.clips[key]
    if (!clip || !order.includes(direction)) throw Error('Unknown animation '+key+' / '+direction)
    if(clip.views[direction])return direction
    // Two drawn profiles for combat and the companion. No vertical flipping.
    const d=['sw','w','nw'].includes(direction)?'sw':'se'
    if(!clip.views[d])throw Error('No view for '+key)
    return d
  }
  function sample(actor,key,direction,elapsedMs,durationMs,loopOverride) {
    const clip=actor.clips[key],view=resolve(actor,key,direction),sheet=clip.views[view]
    const loop=loopOverride??clip.loop,length=durationMs??clip.total
    if(!Number.isFinite(elapsedMs)||!Number.isFinite(length)||length<=0) throw Error('Invalid time')
    const t=Math.max(0,elapsedMs)
    let phase=(loop?t%length:Math.min(t,length))*clip.total/length,frame=0
    while(frame<clip.ms.length-1 && phase>=clip.ms[frame]-1e-8)phase-=clip.ms[frame++]
    const size=actor.cell
    return {file:sheet.file,view,frame,sx:frame*size,sy:sheet.row*size,size,pivot:actor.pivot,ended:!loop&&t>=length}
  }
  function draw(ctx,img,s,x,y,scale=1) {
    ctx.save()
    ctx.imageSmoothingEnabled=false
    const size=Math.round(s.size*scale)
    ctx.drawImage(img,s.sx,s.sy,s.size,s.size,Math.round(x-s.pivot[0]*size/s.size),
      Math.round(y-s.pivot[1]*size/s.size),size,size)
    ctx.restore()
  }
  function cueTime(actor,key,length) {
    const clip=actor.clips[key]
    return clip.cueMs==null?null:clip.cueMs*(length??clip.total)/clip.total
  }
  function sampleNamed(data,name,ms,length,loop) {
    const [id,key,d,extra]=name.split('.'), actor=data.actors[id]
    if(!actor||extra!==undefined||!d)throw Error('Unknown sequence '+name)
    const action=Object.keys(actor.moves||{}).find(k=>actor.moves[k].toLowerCase()===key)||key
    if(!actor.clips[action]?.views[d])throw Error('Unavailable sequence '+name)
    return sample(actor,action,d,ms,length,loop)
  }
  const api={facing,resolve,sample,sampleNamed,draw,cueTime}
  if(typeof module!=='undefined')module.exports=api
  else root.Bellwild=api
})(globalThis)

