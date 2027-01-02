import assert from 'node:assert/strict';
import {phone} from './kit.mjs';

export default {
  'the complete prologue leads on to Harbour Lane with the selected hero': async base=>{
    const q=await phone({w:667,h:375});
    try {
      const p=q.page;
      await q.open(base);
      await p.tap('#b-new');
      await p.tap('#slot-0');
      await p.tap('#hero-ren');
      await p.evaluate(()=>{
        const root=document.querySelector('#black');
        window.beats=[];
        new MutationObserver(()=>{
          const el=root.querySelector('[data-beat]');
          if(!el||window.beats[+el.dataset.beat])return;
          const box=el.getBoundingClientRect();
          window.beats.push({caption:el.innerText,inside:box.top>=0&&box.bottom<=innerHeight&&box.left>=0&&box.right<=innerWidth,
            shot:Array.from(root.querySelectorAll('.shot')).findIndex(x=>x.classList.contains('current'))});
        }).observe(root,{childList:true,subtree:true,attributes:true});
      });
      await p.tap('#b-choose');
      await p.waitForFunction(()=>window.BW.mode==='play'&&!window.BW.busy,null,{timeout:75000});
      const result=await p.evaluate(()=>({
        beats:window.beats,id:window.BW.game.def.id,hero:window.BW.game.p.hero,
        closed:!document.querySelector('#black.on')&&!document.querySelector('#b-skip')
      }));
      assert.equal(result.id,'lane');assert.equal(result.hero,'ren');assert.ok(result.closed);
      assert.deepEqual(result.beats.map(x=>x.shot),[0,1,2,3,3]);
      assert.ok(result.beats.every(x=>x.inside&&x.caption));
      assert.ok(result.beats[4].caption.includes('Ren'));
      assert.deepEqual(q.errors,[]);
      return 'Four illustrations, five captions, Ren on Harbour Lane';
    } finally {await q.close()}
  }
};
