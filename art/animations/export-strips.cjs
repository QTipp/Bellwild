// Optional Node utility. Requires sharp. Run in the extracted folder.
// node export-strips.cjs ada.technique.se
// node export-strips.cjs all
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const {sequences, aliases} = require('./sequences.json')
const keys = process.argv.slice(2)
const dest = path.join(__dirname, 'strips')
async function exportStrips() {
  if (!keys.length) throw Error('Pass a sequence name or all.')
  const names = keys.includes('all') ? Object.keys(sequences) : keys
  const byFile = new Map()
  for (const name of names) {
    const seq = sequences[Object.hasOwn(aliases,name)?aliases[name]:name]
    if (!seq?.frames) throw Error('Unknown sequence '+name)
    if (!byFile.has(seq.file)) byFile.set(seq.file, [])
    byFile.get(seq.file).push([name,seq])
  }
  fs.mkdirSync(dest,{recursive:true})
  for (const [file,list] of byFile) {
    const {data,info} = await sharp(path.join(__dirname,file)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    for (const [name,seq] of list) {
      const {x,y,w,h} = seq.frames[0]
      const width=w*seq.frames.length
      if (x!==0 || width!==info.width) throw Error('Invalid row '+name)
      const row = data.subarray(y*width*4,(y+h)*width*4)
      await sharp(row,{raw:{width,height:h,channels:4}}).png().toFile(path.join(dest,name+'.png'))
    }
  }
  console.log(names.length+' strips exported to '+dest)
}
exportStrips().catch(e=>{console.error(e.message);process.exitCode=1})
