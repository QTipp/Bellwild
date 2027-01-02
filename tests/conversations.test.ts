import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game, STORY, type Line} from '../src/sim/game.ts';
import {HERO_IDS, type HeroId} from '../src/sim/types.ts';
import {Saves,MemoryStore} from '../src/save/save.ts';
import {ROOMS} from '../src/sim/routes.ts';
import {floorAt} from '../src/sim/level.ts';
import {answer,answers,chapter,decisions,endingLines,greeting,Market,scenery,supperLines,topics,voices} from '../src/sim/conversations.ts';
const start=(hero:HeroId='ada')=>{
  const game=new Game(new Saves(new MemoryStore()));
  game.start(0,hero,123);
  return game;
};
test('all residents and off-duty siblings have a story and a personal reaction for each playable pairing',()=>{
  let pairs=0;
  for(const hero of HERO_IDS){
    const g=start(hero);
    for(const [id,v] of Object.entries(voices)){
      if(hero===id)continue;
      pairs++;
      assert.ok(id in STORY.speakers);
      assert.ok(v.hero[hero].trim().length>16);
      assert.equal(v.later.length,4);
      assert.ok(topics(g.p,id).some(t=>t.lines.length>=2));
      for(const t of topics(g.p,id))for(const [who,line] of t.lines)assert.ok(who===id && line);
    }
    assert.notEqual(g.archivist(),hero);
    g.p.quests.archive='offered';g.p.quests.foundry='done';
    assert.deepEqual(g.talk(g.archivist()),{ui:'quest',id:'archive'});
  }
  assert.equal(pairs,52);
});
test('six decisions, twelve consequences, speech, local decoration and save recovery',()=>{
  assert.equal(Object.keys(decisions).length,6);
  for(const [id,d] of Object.entries(decisions))for(const i of [0,1]){
    const g=start('ren'),p=g.p;
    p.quests.foundry='done';p.memories.seed='returned';
    p.flags.done_scriptorium=1;p.flags.met_nell=1;
    if(id==='nell')g.enter('hatch');
    const before=JSON.stringify([p.crowns,p.xp,p.rng,p.quests,p.memories,g.endings()]);
    assert.ok(g.reply(id,i),id);
    assert.equal(g.reply(id,1-i),false);
    const option=d.options[i];
    assert.equal(answer(p,id),option);
    assert.deepEqual(answers(p),[option]);
    assert.ok(topics(p,option.witness[0]).some(t=>t.lines[0][1]===option.witness[1]));
    if(option.prop){
      const [prop]=scenery(p);
      assert.ok(g.shape(ROOMS.quay).props.includes(prop));
      assert.equal(prop[3]?.r,0);
      assert.ok(floorAt(ROOMS.quay,prop[1],prop[2]));
    }
    assert.equal(JSON.stringify([p.crowns,p.xp,p.rng,p.quests,p.memories,g.endings()]),before);
    const restored=new Game(g.saves);assert.ok(restored.resume(0));
    assert.equal(answer(restored.p,id),option);
  }
});
test('hidden choices and information stay locked until the right story beats',()=>{
  const g=start(),p=g.p;
  for(const id of ['lio','oren','wenna','nell'])assert.ok(!g.reply(id,0));
  assert.ok(!g.reply('mara',4));assert.ok(!g.reply('other',0));
  assert.equal(chapter(p),0);p.quests.loaf='done';assert.equal(chapter(p),1);
  p.flags.done_mould=1;assert.equal(chapter(p),2);
  p.flags.done_index=1;assert.equal(chapter(p),3);
  assert.ok(!topics(p,'lio').some(t=>t.label.includes('Nell')));
  p.memories.seed='returned';assert.ok(topics(p,'lio').some(t=>t.label.includes('Nell')));
});
test('keeping the log leads into the final note, with a later option to return it',()=>{
  const g=start();g.enter('hatch');g.p.memories.testlog='active';
  assert.equal(g.talk('nell').ui,'memory');
  const a=g.memory('testlog','keep');
  assert.ok(a.ui==='scene' && a.then?.ui==='scene' && a.then.then?.ui==='note');
  // The note is asked for until it has been played. After that the choice itself is next.
  const again=g.memory('testlog','keep');
  assert.ok(again.ui==='scene' && again.then?.ui==='note');
  const look=g.answered();assert.ok(look.ui==='scene' && look.then?.ui==='hatch');
  const b=g.memory('testlog','keep');
  assert.ok(b.ui==='scene' && b.then?.ui==='hatch');
  assert.ok(g.reply('nell',1));const vale=g.talk('vale');
  assert.ok(vale.ui==='scene' && vale.lines[0][1]===decisions.nell.options[1].witness[1]);
  assert.equal(g.talk('nell').ui,'memory');
  assert.equal(g.memory('testlog','return').ui,'scene');
  assert.equal(g.p.memories.testlog,'returned');
  // She has a leaf to race first. Having asked once, she doesn’t ask again.
  const leaf=g.talk('nell');assert.ok(leaf.ui==='scene' && leaf.then?.ui==='errand');
  assert.equal(g.talk('nell').ui,'hatch');
});
test('supper and all three endings reflect earlier answers without changing the base script',()=>{
  const g=start(),p=g.p;
  g.reply('mara',0);assert.equal(greeting(p,'pell',0,[]),answer(p,'mara')?.witness[1]);
  const meal=STORY.suppers.act1.lines as Line[];
  assert.equal(supperLines(p,'act1',meal).at(-1)?.[1],answer(p,'mara')?.echo);
  g.enter('hatch');p.flags.met_nell=1;g.reply('nell',0);
  for(const e of ['cut','rope','gates'] as const){
    const lines=STORY.endings[e].scene as Line[],copy=structuredClone(lines);
    const final=endingLines(p,e,lines);
    assert.equal(final[0][1],answer(p,'nell')?.echo);
    assert.deepEqual(final.at(-1),lines.at(-1));assert.deepEqual(lines,copy);
  }
});
test('market lines are proximity gated, rate limited and independent of combat randomness',()=>{
  const g=start(),m=new Market(),p=g.p,rng={...p.rng};
  assert.equal(m.sample(p,['mara'],1),'');
  const first=m.sample(p,['mara'],4);assert.match(first,/Mara/);
  assert.equal(m.sample(p,[],5),'');assert.equal(m.sample(p,['oren'],6),'');
  assert.match(m.sample(p,['oren'],16),/Oren/);assert.deepEqual(p.rng,rng);
});
test('a neighbour’s word about a promise comes before anything they would like done, and is only put first once',()=>{
  const g=start();g.reply('mara',0);const line=answer(g.p,'mara')!.witness[1];
  const first=g.talk('pell');assert.ok(first.ui==='scene' && first.lines[0][1]===line);
  assert.equal(g.talk('pell').ui,'errand');
  g.errands.home();assert.equal(g.talk('pell').ui,'errand');
  assert.ok(g.p.flags.heard_mara);
});
