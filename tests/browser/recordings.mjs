import assert from 'node:assert/strict';
import { BOT, phone, root, wait } from './kit.mjs';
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
/** A real fight with the Hart, from outside the ring to the boat home, listening to what comes out of the music channel. */
async function build(url) {
  const q=await phone();
  try {
    await q.open(url+'?test=1');
    const p=q.page;
    await p.addScriptTag({content:BOT});
    await p.tap('#b-new');
    await p.evaluate(async()=>{
      const m=window.BW,g=m.game;m.ui.hide();m.ui.hideTitle();g.skipIntro=true;g.start(0,'ada',5);g.p.quests.loaf='active';g.p.level=6;
      m.mode='play';m.busy=true;g.queue=[];g.enter('court');g.queue=[];await m.arrive();m.busy=false;
      const a=m.audio.ctx.createAnalyser();a.fftSize=32768;m.audio.music.connect(a);window.EAR=a;
      window.boss=()=>g.world.foes.find(f=>f.rank==='boss');
      m.override=w=>{w.p.hp=w.stats.maxHp;const b=window.boss();if(b&&!b.dead)b.hp=Math.max(b.hp,b.maxHp*.02+(b.data.floor??0));return window.BOT.bot(w,{});};
    });
    await p.waitForFunction(()=>window.BW.audio.recordings.beat,null,{timeout:20000});
    const loud=async()=>{let n=0;for(let i=0;i<10;i++){await wait(420);n+=await p.evaluate(()=>{const d=new Float32Array(window.EAR.fftSize);window.EAR.getFloatTimeDomainData(d);return d.reduce((s,v)=>s+v*v,0)/d.length;});}return Math.sqrt(n/10);};
    const now=()=>p.evaluate(()=>{const a=window.BW.audio,c=a.recordings.current;return {part:a.playing,rate:c.source.playbackRate.value,door:c.tone?.frequency.value??0,name:c.name};});
    const reach=n=>p.waitForFunction(n=>window.BW.audio.playing===n,n,{timeout:60000});
    const outside=await now();assert.equal(outside.part,0);assert.ok(outside.door<700,'muffled until it begins');
    const heard=[];
    for(const n of [1,2,3]){
      if(n>1)await p.evaluate(()=>{const b=window.boss();b.hp=b.data.floor;const o=window.BW.override;window.BW.override=w=>{window.BW.override=o;return {...window.BOT.bot(w,{})};};});
      await reach(n);await wait(900);const s=await now();assert.ok(s.door>15000,'wide open');assert.ok(Math.abs(s.rate-(n===3?2**(1/12):1))<1e-3,`phase ${n} at ${s.rate}`);heard.push(await loud());
    }
    assert.ok(heard[1]>heard[0]*1.12&&heard[2]>heard[1]*1.08,`heard ${heard.map(v=>v.toFixed(3)).join(', ')}`);
    /* she falls: it lets go at once, and the next try starts from the beginning */
    await p.evaluate(()=>{const m=window.BW,w=m.game.world;m.override=null;w.p.hp=1;w.p.grace=w.p.inv=0;w.hurt(9999,0,0);});
    await reach(0);await p.waitForFunction(()=>window.BW.ui.open,null,{timeout:20000});const fell=await now();assert.ok(Math.abs(fell.rate-1)<1e-3);assert.equal(fell.name,'hunt');
    await p.evaluate(async()=>{const m=window.BW,g=m.game;m.ui.hide();g.queue=[];g.retry();await m.arrive();m.override=w=>{w.p.hp=w.stats.maxHp;return window.BOT.bot(w,{});};});
    await reach(1);
    /* and it falls: the rest music, with nothing left over */
    await p.evaluate(()=>{const g=window.BW.game;g.world.kill(window.boss());});
    await p.waitForFunction(()=>window.BW.audio.nowPlaying==='home'&&window.BW.audio.playing===0,null,{timeout:20000});
    assert.deepEqual(q.errors,[]);
    return `loudness ${heard.map(v=>v.toFixed(3)).join(', ')} in phases 1, 2 and 3`;
  } finally {await q.close()}
}
export default {
  'the boss music builds with every phase, and lets go when she falls or the boss does': base=>build(base),
  'the score and sound effects decode on mobile web': base=>audition(base,false),
  'the score and sound effects decode offline': ()=>audition(pathToFileURL(root+'/dist/bellwild-offline.html').href,true)
};
