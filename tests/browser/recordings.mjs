import assert from 'node:assert/strict';
import { phone, root } from './kit.mjs';
import { pathToFileURL } from 'node:url';

async function audition(url,offline) {
  const q=await phone({offline});
  try {
    await q.open(url+'?test=1');
    const p=q.page;
    await p.tap('#b-new');
    await p.waitForFunction(()=>window.BW.audio.recordings?.bank.size===11);
    const names=[];
    for(const [cue,key] of Object.entries({title:'home',quay:'quay',orchard:'wild',foundry:'forge',archive:'abyss',tower:'crown',bell:'hunt'})){
      await p.evaluate(cue=>window.BW.audio.play(cue),cue);
      await p.waitForFunction(key=>window.BW.audio.nowPlaying===key || window.BW.audio.recordings.fallback,key,{timeout:12000});
      const current=await p.evaluate(()=>window.BW.audio.nowPlaying);
      assert.equal(current,key);names.push(current);
    }
    assert.deepEqual(q.errors,[]);
    return names.join(', ')+' and 11 effects';
  } finally {await q.close()}
}
export default {
  'the score and sound effects decode on mobile web': base=>audition(base,false),
  'the score and sound effects decode offline': ()=>audition(pathToFileURL(root+'/dist/bellwild-offline.html').href,true)
};
