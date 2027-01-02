import type { HeroId, Profile, EndingId } from './types.ts';
import type { Line } from './game.ts';
import type { Prop } from './level.ts';

type Entry = {
  title:string; tale:string[]; hero:Record<HeroId,string>;
  // Orchard, Foundry, Archive, Tower. Use only what this speaker could know.
  later:string[]; calls:string[];
};
export const voices:Record<string,Entry>={
  mara:{
    title:'Who taught you to bake?',
    tale:['A woman with one good wrist and a temper like hot fat. She’d put her bad hand on top of mine and let me do the kneading.',
      'I’ve forgotten her name. Every time I make a loaf, I still put my left hand on top.'],
    hero:{ada:'You stand guard at a door that opens inwards. Sit on the step, love. You’ll catch anyone coming out.',
      kit:'One bun for you. One for the creature pretending he’s never been fed. He knows what pretending means, look at his ears.',
      sera:'Put your lamp in the window. When the children see two lights they know the buns are out.',
      ren:'You once mended that sieve with fishing line. I’ve been finding little knots in the bread ever since.'},
    later:['A handprint in the flour this morning. I laid mine over it. Half the size.',
      'Soot on the windowsill. Oren came round for a rag and left me his best shirt to wash.',
      'A book takes longer to dry than a loaf takes to bake. Same rule for both. Don’t turn it too soon.',
      'I read what it cost to keep her. I had to go outside halfway down my own page.'],
    calls:['Mind the tray, love.','Who’s pinched the heel?','Two minutes on those rolls.']
  },
  oren:{
    title:'Why the horseshoes?',
    tale:['Easy job. Heat. Bend. Punch six holes. Hang it up by the door.',
      'Some mornings I’d come to and find I’d made a seventh hole. Square. For a hinge pin.'],
    hero:{ada:'Turn your shield. See those three dents? Same height, same angle. Somebody’s teaching you to drop that elbow.',
      kit:'Wax your bowstring before you cross. I’ll take Pip’s word for it you’ve done the other one.',
      sera:'That lamp wants a new catch. Leave it here tonight. I’ll keep it lit, I promise.',
      ren:'That’s my good file sticking out of your boot. The handle still says Oren, in case you’ve forgotten too.'},
    later:['I can fix anything you can put on this bench. I’ve got my doubts about the lake.',
      'You hear that knock through the soles of your boots? Somebody’s still working the night shift over there.',
      'I’ve stamped my name on the inside of my wedding ring. I can live with forgetting the rest.',
      'Vale can have my hammer when we’re finished. He can go door to door and pull every nail himself.'],
    calls:['Hot iron. Give us room.','Mind the sparks.','Hold that end. Steady.']
  },
  lio:{
    title:'Why the shells in the soil?',
    tale:['Listen when I water them. Each little shell holds a bit of air. They sing as it gets out.',
      'I used to get complaints from the next row. Someone always wanted to hear the end of the song.'],
    hero:{ada:'You’re shading my seedlings. Two steps left, please. Lovely. Stay there till noon.',
      kit:'I’ll forgive the digging if Pip can find the other half of my glove.',
      sera:'Hold that light behind the leaf. See all the little rivers? No two are alike.',
      ren:'Could you make a box with holes in the bottom? I know. Goes against every instinct.'},
    later:['An apple tree lives longer if you let the fruit fall the first year. Try explaining that to Wenna.',
      'The ash is good for roses. I’ve left Oren a bucket and very strict instructions.',
      'I grew a bean in the spine of a ruined book. The roots followed the stitching.',
      'Leave the beds alone tonight. There are small things in there trying to get home.'],
    calls:['A little water each.','Oh, there you are, green thing.','Walk round the shoots, please.']
  },
  wenna:{
    title:'What does one memory buy?',
    tale:['Depends on the memory. Good joke’s worth a pear. A wedding gets you the whole basket.',
      'A man once told me the first thing his boy ever said. I gave him the stall for the afternoon and went for a walk.'],
    hero:{ada:'One apple for the watch. Does the watch still pay on Friday or have I been had again?',
      kit:'Pip can have the bruised one. You can have the other bruised one. Family rate.',
      sera:'Can you hold your lamp a bit higher? Everyone looks at the dark side of a pear before they pay.',
      ren:'If I give you a plum, can you get my scales level? If I give you two, can you make them lean a bit?'},
    later:['I still put half my takings in a second purse. Wish I knew who to pay.',
      'Brass dust in the pears. I’ve called them gilded and put the price up.',
      'A clerk came up in the nets. Had my brother’s way of tying his laces. I shut early.',
      'I’ve put the book of debts on the fire. If we’ve got one day, we can start it square.'],
    calls:['Two for a crown!','Keep the stalk on, it’ll last.','Who wants the last pear?']
  },
  harl:{
    title:'What are the white flowers for?',
    tale:['People who have to be told something twice. A stem in the left hand means, take your time.',
      'Mara comes in every Thursday and asks what they’re for. We have a nice little chat.'],
    hero:{ada:'There’s a loop inside your shield strap. I put it there for a little posy when you first joined the watch.',
      kit:'Pip thinks he’s invisible behind my lilies. Let him have this one.',
      sera:'If you carry jasmine next to the glass it’ll scent the whole street.',
      ren:'You owe me six feet of ribbon. That boat’s better dressed than I am.'},
    later:['Someone orders a wreath each year. Always asks for it small enough to fit round a saucer.',
      'I’ve had an order for twelve buttonholes. Nobody’s told me what we’re celebrating.',
      'The books smell of violets when they dry. We used to press them between the pages.',
      'I know who the little wreath was for now. I’ll put her name on the ribbon.'],
    calls:['Fresh cut this morning.','A sprig for your collar?','Easy with the stems.']
  },
  tobin:{
    title:'Why six seats in a boat for one?',
    tale:['First five seats were there when I woke up. Made the sixth because the weight was wrong.',
      'Every time I row past the old school, I slow down. There used to be a landing there.'],
    hero:{ada:'You can bring the shield or you can bring the hammer. Oh, give ’em here. I’ll sit on the other side.',
      kit:'Pip’s got his sea legs. Shame about you.',
      sera:'I know your lamp from three miles off. Little skip in it every seventh wave.',
      ren:'I taught you that splice. You’ve done it backwards. Show us again, it’s quicker.'},
    later:['Flour on the gunwale. Little bare heel at the end of it. Tide’s had the rest.',
      'When the furnace goes quiet, listen. You can hear the chains dragging under the pier.',
      'Lowered that diving bell myself. Line came up wet another two fathoms past the knot.',
      'I’ve got a boat tied under every bridge. If the evacuation bell rings, get the little ones aboard first.'],
    calls:['Slack away there.','Mind the wet boards!','Keep your hands inside.']
  },
  pell:{
    title:'How do you get half a duck?',
    tale:['If the front’s under and the bum’s out you count the bum as half.',
      'Minnow says you can’t count it again when the head comes up. She’s on the ducks’ side.'],
    hero:{ada:'Would your shield float with me on it? This is for a bet.',
      kit:'Pip knows how to shake hands. Can you teach him to shake all four at once?',
      sera:'If I tell your lamp a secret, does it come out when you open the little door?',
      ren:'I made a paper boat. It sank. Can I have a job with you now?'},
    later:['You can stand on the third step if both feet are on the same stone.',
      'When the big hammers go, the ducks all nod together.',
      'If you find a book with a duck drawn in the corner, that’s mine.',
      'We’re keeping a space. Minnow says a person might want to sit down after all that.'],
    calls:['Three and a half!','That duck moved!','My turn with the stick.']
  },
  minnow:{
    title:'Who taught you the counting game?',
    tale:['A girl with her sleeves all wet. If I got stuck she’d squeeze my hand once for each number.',
      'I can get to twelve on my own. Then I stand here with my hand out.'],
    hero:{ada:'Pell wants to borrow your shield. Say no. I haven’t got a towel.',
      kit:'If Pip sits in the middle, we can both have a warm foot.',
      sera:'Your lamp knows our game. See? I squeeze my hand and it blinks.',
      ren:'Will you make a boat for a snail? He’s been trying to get across all morning.'},
    later:['Pell counts the ducks. I count the gaps between them.',
      'There’s a noise under this step like a spoon in a tin.',
      'I wrote my name up my arm today. Backwards, so I can see it in the water.',
      'Nell. I said it to the water and I knew how to spell it.'],
    calls:['Only count the heads.','I’m keeping this step.','Look, a silver one!']
  },
  vale:{
    title:'Did she ask you to keep ringing?',
    tale:['Once she asked if I could stay until she fell asleep. I sat beside her bed until it grew light.',
      'She was seven then. I have used that one yes to answer a very great many questions.'],
    hero:{ada:'You took an oath before the water. So did I. It was a short oath. I’ve spent eleven years adding exceptions.',
      kit:'Your little friend won’t go near me. Animals recognise the sound of a trap.',
      sera:'I saw your lamp in the stairwell. I put my hand over it so she might have one hour of night.',
      ren:'I knew about the people in your boat. I used to count their heads from the gallery, to be sure you’d got them all.'},
    later:['The clock is perfectly sound. I was early.','I can still hear the chain.','I put a price on every morning.','Her last tooth is in a matchbox in my coat. I thought I’d have to tell her what the little box was for.'],
    calls:[]
  },
  nell:{
    title:'What would you do with a whole day?',
    tale:['Race a leaf down the gutter. There’s a shortcut under the bakery, but you have to get there before the cat.',
      'Then I’d go home with wet shoes. Papa would make that face. I’d like to see him make it again.'],
    hero:{ada:'Can I see the inside of your shield? Oh. It’s just your arm. I thought there’d be a picture for you too.',
      kit:'Pip can hear me even when I’m thinking. Sorry, Pip. I haven’t really got a sausage.',
      sera:'Your lamp gets so many people talking. How do you know which one is you?',
      ren:'Could you build a boat small enough to sail in the gutter? I’d like to beat a leaf for once.'},
    later:['I hate waiting.','Can I try?','That page smells of the lake.','Everybody keeps telling me how brave I was. I was mostly cold. Can we talk about something warm?'],
    calls:[]
  }
};

// The other three members of the family can always be found on the quay.
const family:Record<HeroId,[string,string,string,string,string]>={
  ada:['Why the harbour watch?', 'First night on duty I stood outside our own front door. I was ten.', 'By morning all four of us were out there. Nobody asked me to come in.', 'I’m checking names against the watch roll. There’s a blank where my own ought to be.', 'You go on. I’ve got the door.'],
  kit:['How did you find Pip?', 'I was crying in a ditch. He came along, sat down and started making the most awful noise.', 'I laughed so hard I forgot to be lost. He’s been doing it professionally ever since.', 'Pip knows the way home from places I’ve never been. I’m starting to think he’s been there without me.', 'Pip! Leave the fish alone.'],
  sera:['Who lights the last lamp?', 'The one at the end of the pier? I do. It’s the first thing you can see of home.', 'I used to light it twice. Once for the boats. Once when I knew everyone was in.', 'I can read my own handwriting through three pages of wet paper. I wish I couldn’t.', 'Wicks trimmed while you wait.'],
  ren:['What was your first boat called?', 'Borrowed. In big letters on the side, so nobody could say we’d stolen her.', 'We brought her back with one more passenger than we left with. That was the start of the business.', 'The register will have names I told people I’d never write down. I should’ve warned them about the bell.', 'Need a hand with that line?']
};
const banter:Record<HeroId,Record<HeroId,string>>={
  ada:{ada:'',kit:'Remember our whistle for danger? Pip thinks it means dinner. We need a new one.',sera:'When I see your lamp at the turn I stop counting how long you’ve been gone.',ren:'I’ve still got the warrant for your arrest. Mara uses it to line the cake tin.'},
  kit:{ada:'I’ve sewn your shield strap up with sinew. Try moving your fingers. All five, please.',kit:'',sera:'Do the voices ever want you to sing to them? I could sit up and do the low bits.',ren:'Pip found your spare key. And your spare spare key. I’d move the biscuits.'},
  sera:{ada:'You stand between us and everything. Who do you put between you and it?',kit:'I’ve got a book of paw prints. Pip’s in it under persons of interest.',sera:'',ren:'I remember your passengers by the lamps I had to put out. You’ve saved a lot of oil.'},
  ren:{ada:'You never caught me on that boat. I slowed down so you could jump on.',kit:'You bring the dog. I’ll bring a towel. We’ll call it a fishing trip.',sera:'There’s a little brass hook on every boat I make. Just the size of your lamp.',ren:''}
};
for (const [id,[title,a,b,later,call]] of Object.entries(family))
  voices[id]={title,tale:[a,b],hero:banter[id as HeroId],later:[a,b,later,later],calls:[call]};

export const chapter=(p:Profile)=>p.flags.done_index || p.quests.register==='done' || p.flags.bell ? 3 :
  p.flags.done_mould || p.quests.foundry==='done' ? 2 : p.quests.loaf==='done' ? 1 : 0;

type Answer={
  say:string; reply:string; record:string; witness:Line;
  prop?:Prop; echo:string;
};
interface Decision {
  when:(p:Profile)=>boolean;
  question:string; prompt:string; options:[Answer,Answer];
}

// Stored as 1 or 2 in the existing flags map. The speaker ID is stable even
// when a different sibling handles the Archive quest.
export const decisions:Record<string,Decision>={
  mara:{when:()=>true,question:'Where does the spare loaf go?',
    prompt:'There’s a loaf over. I usually remember who it’s for by the time it cools. Will you choose today?',
    options:[
      {say:'Split it between the children.',reply:'Two heels, then. I’ll have to cut it down the middle the long way. They’ll measure.',
       record:'Mara sends a loaf down to the steps.',witness:['pell','She cut it longways! Mine’s a sword. Minnow ate the handle.'],prop:['basket',20.02,26.23,{r:0}],
       echo:'There are crumbs all the way from the kitchen to the water.'},
      {say:'Save it for the last boat home.',reply:'I’ll wrap it in my good towel. Tobin brings the towel back with a fish inside.',
       record:'Mara keeps warm bread for the last crossing.',witness:['tobin','That loaf went round six of us. Save me the towel, will you? I’ve a trout to deliver.'],prop:['loaves',13.37,31.1,{r:0}],
       echo:'A warm loaf is waiting under a striped towel for the last passenger.'}
    ]},
  tobin:{when:()=>true,question:'What’s that little light for?',
    prompt:'One good storm lamp left. I can mark the steps for the little ones, or take her out on the bow. Where’s she needed?',
    options:[
      {say:'Light the steps.',reply:'Low enough to read by, high enough to keep the oil dry. Tell Minnow I said no more snails in it.',
       record:'Tobin hangs the storm lamp above the steps.',witness:['minnow','There’s a circle of light on the water now. We put our hands in it and the shadows hold hands too.'],prop:['lantern_stone',22.75,26.4,{r:0}],
       echo:'A small yellow circle trembles on the water below the steps.'},
      {say:'Guide the ferry in.',reply:'On the pier it goes. You’ll see a steady yellow eye all the way from the trees.',
       record:'Tobin marks the orchard ferry landing.',witness:['harl','My brother steers by that yellow light. Last night he brought the flowers home dry.'],prop:['lantern_stone',34.3,15.55,{r:0}],
       echo:'From the water, the ferry landing looks like a single bright eye.'}
    ]},
  lio:{when:p=>p.memories.seed==='returned',question:'Where should we grow a cutting?',
    prompt:'A shoot from Nell’s tree has taken. We can give it to Harl for the market, or put it by the bakery. Where would you like to see it flower?',
    options:[
      {say:'Give Harl the cutting.',reply:'He says he’s hopeless with trees. He says that every time he wants me round for tea.',
       record:'Harl grows Nell’s blossom among the market flowers.',witness:['harl','Lio brought a tree and stayed for three cups. I’ve asked her to come and check the roots on Friday.'],prop:['sapling',21.87,16.7,{r:0}],
       echo:'The flower seller ties a white ribbon to the youngest branch.'},
      {say:'Let it shade the bakery.',reply:'I’ll put it under the high window. In a year or two you’ll be able to pick an apple from bed.',
       record:'Lio plants Nell’s cutting beside the bakery.',witness:['mara','There’s a little tree at my window. I’ve promised it a pie dish of its very own.'],prop:['sapling',9.48,16.89,{r:0}],
       echo:'A small green branch taps once against the bakery window.'}
    ]},
  oren:{when:p=>p.quests.foundry==='done',question:'What will you make from the last casting?',
    prompt:'One sound piece of brass left. Enough for a handbell for the school boat, or a plate to stamp the missing names on.',
    options:[
      {say:'Cast the handbell.',reply:'A low note, I think. A little one should be able to tell it from the tower with their eyes shut.',
       record:'Oren casts a handbell for the school boat.',witness:['tobin','Oren’s bell goes bong instead of clang. Scattered the ducks for half a mile. The children are delighted.'],prop:['waybell',16.48,29.7,{r:0}],
       echo:'A low, round note calls the children to the boat.'},
      {say:'Make the plate for the names.',reply:'I’ll set one letter at a time. Anyone can come and steady the punch.',
       record:'The forge keeps a brass roll of missing names.',witness:['wenna','Oren let me strike the first letter. Missed and hit his thumb. He wouldn’t let me stop.'],
       echo:'A row of bright letters catches the first light at the forge.'}
    ]},
  wenna:{when:p=>!!p.flags.done_scriptorium||chapter(p)===3,question:'What shall we do with his share?',
    prompt:'His name was on a mask. My brother. There’s eleven years of his wages in that purse. What would you do?',
    options:[
      {say:'Keep his stall open.',reply:'Right. I’ll put the small scales back out. He always gave a bit too much.',
       record:'Wenna keeps a basket out for her brother.',witness:['lio','Two sets of scales on the stall this morning. I gave Wenna twice the usual order.'],prop:['basket',12.8,21.85,{r:0}],
       echo:'Two sets of scales balance in the morning breeze.'},
      {say:'Pay for anyone who needs supper.',reply:'I’ll settle with Mara on Fridays. I think he’d have liked a tab that big.',
       record:'Wenna pays for an open table at the bakery.',witness:['mara','Wenna’s paid up to midsummer. I’ve stopped asking people how many crowns they’ve got. I just ask how hungry.'],prop:['basket',10.4,17.25,{r:0}],
       echo:'A second basket goes round the table. Nobody reaches for a purse.'}
    ]},
  nell:{when:p=>p.room==='hatch'&&!!p.flags.met_nell,question:'What should I tell your father?',
    prompt:'Papa keeps saying sorry into the bell. I want him to hear something back. Will you help me tell him?',
    options:[
      {say:'Tell him to sit with you.',reply:'Yes. He can sit right here. I want to put my head on his knee for a minute.',
       record:'You asked Vale to put the rope down and sit with Nell.',witness:['vale','She used to fall asleep on my knee. I’d wait until my leg went quite dead before I moved. We have time for that.'],
       echo:'Vale sits on the boards. At his knee, the dust settles into the shape of a small, round cheek.'},
      {say:'Tell him to listen to you.',reply:'Good. It’s my turn to do the talking. There’s a great deal he ought to know about gutters.',
       record:'You asked Vale to listen while Nell told her own story.',witness:['vale','She’s explaining how to race leaves. I thought I knew the rules. I have been disqualified twice.'],
       echo:'Nell explains the rules of the race. This time her father lets her finish.'}
    ]}
};
export const answer=(p:Profile,id:string):Answer|undefined=>decisions[id]?.options[p.flags['word_'+id]-1];
export const answers=(p:Profile)=>Object.keys(decisions).map(id=>answer(p,id)).filter((a):a is Answer=>!!a);
export function commit(p:Profile,id:string,index:number){
  const d=decisions[id];
  if(!d || ![0,1].includes(index) || answer(p,id) || !d.when(p))return false;
  p.flags['word_'+id]=index+1;
  return true;
}

const hardWon: Record<string,[string,string,string]>={
  mara:['breakfast','Can you remember me now?','You took your porridge standing up so you could see the boats. I kept meaning to turn the table round.'],
  oren:['blueprint','What was the hardest part?','The first weld. I knew a gate had to move. After that there were eleven more and I knew how to do them.'],
  lio:['seed','Did Nell like apples?','She liked the noise of biting one. Ate a whole row of first bites once. I was furious.'],
  nell:['testlog','May I see the last page?','My pencil went right through the paper. That’s how hard I pressed on LONGER.']
};
type Topic={label:string;lines:Line[]};
export function topics(p:Profile,id:string):Topic[]{
  const v=voices[id],say=(...texts:string[])=>texts.map(t=>[id,t] as Line);
  if(!v||p.hero===id)return [];
  const out:Topic[]=[
    {label:v.title,lines:say(...v.tale)},
    {label:'What have you noticed lately?',lines:say(v.later[chapter(p)])}
  ];
  const memory=hardWon[id];
  if(memory && p.memories[memory[0] as keyof Profile['memories']]==='returned')
    out.unshift({label:memory[1],lines:say(memory[2])});
  for(const a of answers(p))if(a.witness[0]===id)out.unshift({label:a.record,lines:[a.witness]});
  return out;
}
export function scenery(p:Profile):Prop[]{return answers(p).flatMap(a=>a.prop?[a.prop]:[])}
export function supperLines(p:Profile,id:string,lines:Line[]):Line[]{
  const key:Record<string,string>={act1:'mara',sluice:'tobin',stacks:'oren',dawn3:'wenna',casting:'lio'};
  // If Lio has had her memory back, the name in the register isn’t new to anybody. Nell’s page is then read a line at a time.
  if(id==='index'&&p.memories.seed==='returned'){
    const i=lines.findIndex(l=>l[1].startsWith('Nell Vale.')),[who,text]=lines[i],cut=text.indexOf(' And underneath');
    lines=[...lines.slice(0,i),[who,text.slice(0,cut)],[p.hero,'I know that name. Lio showed me the tree.'],['mara','Then if she’s under the tree, who’s been tapping on my cup?'],[who,text.slice(cut+1)],...lines.slice(i+1)];
  }
  const a=answer(p,key[id]);return a?[...lines,['',a.echo]]:lines;
}
export function endingLines(p:Profile,id:EndingId,lines:Line[]):Line[]{
  const result=lines.slice(),a=answer(p,'nell');
  if(a)result.unshift(['',a.echo]);
  // Keep the last image of each ending intact.
  const table=answer(p,'wenna')??answer(p,'lio')??answer(p,'mara');
  if(id==='gates'&&table)result.splice(result.length-2,0,['',table.echo]);
  if(id==='cut'&&answer(p,'tobin'))result.splice(1,0,['',answer(p,'tobin')!.echo]);
  if(id==='rope'&&answer(p,'oren'))result.splice(a?2:1,0,['',answer(p,'oren')!.echo]);
  // What she did for the neighbours along the way. It goes in where it belongs, and never after the last line.
  const did=(n:string)=>p.side['bw_'+n]?.status==='done'?Math.max(0,p.side['bw_'+n].choice):-1,put=(before:number,line:string)=>result.splice(result.length-before,0,['',line]),boat=did('s06');
  if(id==='rope'){
    if(boat>=0)put(2,boat?'The school boat goes past with the cat in the bow and the hens underneath.':'The school boat goes past with nine folded blankets in the bow.');
    if(did('s04')>=0)put(1,did('s04')?'There’s a little picture on the handle of the spoon. Your finger follows it round. You have to ask Mara what it is.':'There are marks on the handle of the spoon. Your finger follows them round. You have to ask Mara what they say.');
  }
  if(id==='cut'){
    if(did('s07')>=0)put(2,'She has Brill’s recipe out, flat under a stone, ready for the second one.');
    if(boat>=0)result.splice(result.findIndex(l=>l[0]==='ren')+1,0,['',boat?'The first boat goes out with the cat in the bow and the hens underneath.':'The first boat goes out with nine blankets stowed up high, where it’s dry.']);
  }
  if(id==='gates'){
    if(boat>=0)result.splice(result.findIndex(l=>l[1].startsWith('In the morning'))+1,0,['',boat?'The school boat comes up the new channel. The hens get off first.':'The school boat comes up the new channel with its blankets still folded.']);
    if(did('s18')>=0)put(1,'There’s a folded leaf tucked under the plate, and the chair has been left just as she’d leave it.');
  }
  return result;
}

// Dialogue selection never consumes loot or shop randomness.
export function greeting(p:Profile,id:string,turn:number,regular:string[]):string{
  const witnesses=answers(p).filter(a=>a.witness[0]===id);
  const unique=[...witnesses.map(a=>a.witness[1]),voices[id].hero[p.hero]];
  const local=voices[id].later[chapter(p)];
  const cycle=[...unique,...(chapter(p)>0?[local]:[]),...regular];
  return cycle[turn%cycle.length];
}

const street:Record<string,string[]>={
  mara:['Bread’s out!','Mind the soot on the sill.','Turn the books, please.','Wrap one for the keeper.'],
  lio:['','Ash for my roses?','Watch those wet roots.','Let the garden sleep.'],
  oren:['','Hear those hammers?','Where’s my square punch?','Bring me the long key.'],
  tobin:['','Brasswater, next boat.','Hold the diving line.','Check the moorings twice.'],
  harl:['','Keep these clear of the ash.','Violets for the readers.','White ribbon. The good one.'],
  wenna:['','Gilded pears!','Two purses. One stall.','No debts today.'],
  pell:['','The ducks are dancing!','Has anybody seen my book?','There’s room for one more.'],
  minnow:['','Pell, listen to the step.','Can I borrow some ink?','Nell. Her name’s Nell.']
};
export class Market{
  private next=4;
  private until=0;
  private last='';
  private turns:Record<string,number>={};
  private text='';
  sample(p:Profile,nearby:string[],time:number):string {
    if(time<this.until && nearby.includes(this.last))return this.text;
    this.until=0;
    if(time<this.next||!nearby.length)return '';
    const id=nearby.find(k=>k!==this.last)??nearby[0];
    const v=voices[id];if(!v?.calls.length)return '';
    const turn=this.turns[id]??0;
    const heard=answers(p).find(a=>a.witness[0]===id);
    const pool=[...v.calls];
    const event=street[id]?.[chapter(p)];
    if(event)pool.unshift(event);
    if(heard){
      const first=heard.witness[1].match(/^.{1,54}?[.!?](?= |$)/);
      if(first)pool.unshift(first[0]);
    }
    if(turn>=pool.length)return '';
    this.turns[id]=turn+1;this.last=id;this.next=time+11;this.until=time+3.6;
    return this.text=id[0].toUpperCase()+id.slice(1)+'  ·  '+pool[turn];
  }
}
