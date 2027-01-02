import assert from 'node:assert/strict';
import {phone} from './kit.mjs';
export default {
  'talk, decline, make a promise, check the journal, reload and hear from Pell': async base=>{
    const q=await phone({w:667,h:375}),p=q.page;
    try{
      await q.open(base);
      await p.evaluate(()=>{
        const m=window.BW;
        m.setSettings({large:true});m.ui.hideTitle();m.game.skipIntro=true;m.game.start(0,'sera',8);
        m.resolve(m.game.talk('mara'));
      });
      const tap=id=>p.tap('#'+id,{timeout:9000});
      const panel=()=>p.innerText('#panel');
      await tap('b-talk');
      assert.match(await panel(),/lamp in the window/);
      await tap('b-promise');
      if(process.env.DIALOGUE_SHOT)await p.screenshot({path:process.env.DIALOGUE_SHOT});
      await tap('b-chat-back');
      assert.equal(await p.evaluate(()=>window.BW.game.p.flags.word_mara),undefined);
      await tap('b-promise'); await tap('reply-0');
      assert.match(await panel(),/measure/);
      await tap('b-chat-end');
      assert.ok(await p.isVisible('#b-accept'));
      await p.evaluate(()=>window.BW.ui.journal(()=>{}));await tap('j-promises');
      assert.match(await panel(),/loaf down to the steps/);
      assert.equal(await p.evaluate(()=>window.BW.game.resume(0)),true);
      await p.evaluate(()=>{const m=window.BW;m.resolve(m.game.talk('pell'))});
      assert.match(await panel(),/sword/);
      await tap('b-talk');await tap('topic-0');assert.match(await panel(),/sword/);
      await tap('b-chat-end');await tap('b-next');
      await p.evaluate(()=>window.BW.ui.quest('archive'));
      assert.match(await panel(),/KIT\/FORAGER/);
      await tap('b-talk');assert.match(await panel(),/voices ever want/);
      await tap('b-chat-back');assert.ok(await p.isVisible('#b-accept'));
      await p.evaluate(()=>window.BW.ui.forge());
      await tap('b-talk');await tap('b-chat-back');assert.ok(await p.isVisible('#b-leave'));
      await p.evaluate(()=>{const m=window.BW;m.game.enter('hatch');m.game.p.flags.met_nell=1;m.ui.hatch()});
      await tap('b-talk');await tap('b-promise');await tap('reply-1');await tap('b-chat-end');
      assert.ok(await p.isVisible('#e-rope'));
      assert.deepEqual(q.errors,[]);
      return 'Large text, 667×375, Sera. Quest, Journal, Pell, Kit, forge and hatch verified.';
    }finally{await q.close()}
  }
};
