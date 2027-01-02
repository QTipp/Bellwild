// Optional reference adapter for Bellwild. Expects the supplied manifest and zones JSON.
// All positions used by scatter() are in WORLD METRES. No game dependencies or mutations.
export function unit(seed) {
  let h = 2166136261
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ h >>> 16, 0x7feb352d)
  h = Math.imul(h ^ h >>> 15, 0x846ca68b)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}

export function sample(manifest, spriteId, stableInstanceKey, elapsedMs, reducedMotion = false) {
  const s = manifest.sprites[spriteId]
  if (!s) throw Error('Unknown scenery ' + spriteId)
  const phase = unit(stableInstanceKey + '/' + spriteId)
  const t = !s.loop || reducedMotion ? 0 : Math.max(0,elapsedMs) / s.durationMs + phase
  const index = Math.min(s.frames.length - 1, Math.floor((t - Math.floor(t)) * s.frames.length))
  const frame = s.frames[index]
  // For runtime atlases, read atlas JSON frames[frameKey]. Use its own trimmed pivot.
  return {atlas:s.atlas, frameKey:frame.name, index, fullSheet:s.sheet,
          fullRect:frame.rect, fullPivot:s.pivot}
}

// Supply PRE-CLEARED anchors outside paths, interaction zones, spawn points, boss floors,
// sightlines, door sweeps, dangers and fixed landmark bounds. Author all landmarks by hand.
// Allowed fields on candidate: key, x, z, district, layer, radius, allowed, density.
// district is the exact name. layer is props, small, ground, motion, or wild.
// allowed is an optional array of qualified sprite IDs. Use it to enforce habitat and clearance.
// Set radius to fit the largest allowed sprite. Bake once over the continuous map. Cache by key.
// Pass the chosen results into the chunk streamer. Do not reroll on camera entry.
export function scatter(manifest, regions, candidates, seed = 'bellwild') {
  const people = new Map(regions.flatMap(r=>r.districts.map(d=>[d.name,d])))
  const chosen = [], cells = new Map(), seen = new Set()
  const cell = 10
  const near = (x,z) => {
    const result=[]
    for(let u=-2;u<=2;u++) for(let v=-2;v<=2;v++)
      result.push(...(cells.get((Math.floor(x/cell)+u)+','+(Math.floor(z/cell)+v)) || []))
    return result
  }
  const order = [...candidates].map(c=>{
    if (typeof c.key!=='string' || !c.key || seen.has(c.key)) throw Error('Need a unique site key')
    if (![c.x,c.z].every(Number.isFinite) || !(c.radius>=0 && c.radius<=6)) throw Error('Check site dimensions')
    seen.add(c.key)
    return {...c,priority:unit(seed+'/order/'+c.key)}
  }).sort((a,b)=>a.priority-b.priority || (a.key<b.key?-1:a.key>b.key?1:0))
  for (const c of order) {
    const d=people.get(c.district), salt=seed+'/'+c.key
    if (!d || !['small','ground','props','motion','wild'].includes(c.layer)) throw Error('Check district and layer')
    if (unit(salt+'/chance') >= (c.density ?? {small:.56,ground:.42,props:.48,motion:.31,wild:.35}[c.layer])) continue
    const local=near(c.x,c.z).map(a=>({...a,distance:Math.hypot(c.x-a.x,c.z-a.z)}))
    if(local.some(a=>a.distance < a.radius+c.radius+.15)) continue
    let pool=d[c.layer].filter(id=>!c.allowed || c.allowed.includes(id))
    pool.sort((a,b)=>unit(salt+'/'+a)-unit(salt+'/'+b))
    for(const id of pool) {
      const s=manifest.sprites[id]
      if(!s || s.kind==='landmark' || s.kind==='nature') continue
      if(local.some(a=>a.id===id && a.distance < (s.loop?18:s.kind==='prop'?14:8))) continue
      if(s.loop && local.filter(a=>manifest.sprites[a.id].loop && a.distance<9).length>=2) continue
      const result={key:c.key,id,x:c.x,z:c.z,radius:c.radius}
      const bucket=Math.floor(c.x/cell)+','+Math.floor(c.z/cell)
      if(!cells.has(bucket)) cells.set(bucket,[])
      cells.get(bucket).push(result)
      chosen.push(result)
      break
    }
  }
  return chosen
}

// Map chart coordinates into the same aspect-fit content rect used to draw sea-chart.webp.
export function chartPoint(map, rect, xy){
  const [w,h]=map.size, scale=Math.min(rect.w/w,rect.h/h)
  return [rect.x+(rect.w-w*scale)/2+xy[0]*scale,rect.y+(rect.h-h*scale)/2+xy[1]*scale]
}
