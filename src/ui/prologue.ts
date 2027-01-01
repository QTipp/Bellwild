import story from '../data/story.json' with { type: 'json' };
import { h, btn } from './dom.ts';
import { picture } from '../render/assets.ts';
import type { HeroId } from '../sim/types.ts';

const endings:Record<HeroId,string>={
  ada:'Ada knows the sound of Mara’s kitchen. Who set the extra place?',
  kit:'Pip pricks up his ears. Kit follows him to the empty chair.',
  sera:'A child whispers from Sera’s lamp. “That’s my cup.”',
  ren:'Ren counts the chairs. There’s one more than there was last night.'
};

export function prologue(root:HTMLElement, hero:HeroId, sound:(cue:string)=>void) {
  return new Promise<void>(resolve=>{
    const words=[...story.intro,endings[hero]];
    const shots=[0,1,2,3].map(i=>h('div',{cls:'shot scene'+i,'aria-hidden':true},
      h('div',{cls:'painting',style:'background-image:url("'+picture('ui/prologue.jpg')+'")'})));
    const text=h('p',{'aria-live':'polite'}),dots=h('div',{cls:'beats'},words.map(()=>h('i')));
    const particles=h('div',{cls:'sparks','aria-hidden':true},Array.from({length:25},(_,i)=>h('i',{style:'left:'+((i*47)%100)+'%;top:'+((i*31)%97)+'%;animation-delay:-'+i*0.47+'s;animation-duration:'+(3+i%6)+'s'})));
    const skip=btn('Skip',()=>finish(),{cls:'skip',id:'b-skip'});
    let last=-1, time=0, id=0, ended=false, prev=performance.now();
    function finish(){
      if(ended)return; ended=true; cancelAnimationFrame(id);
      document.removeEventListener('keydown',key);
      skip.remove(); dots.remove(); text.textContent='Hearth Quay…'; resolve();
    }
    function key(e:KeyboardEvent){if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();finish()}}
    function advance(now:number){
      if(ended)return;
      if(!document.hidden)time+=Math.min(120,now-prev);
      prev=now;
      const i=[2700,6200,9900,13200,17200].findIndex(stop=>time<stop);
      if(i<0){finish();return}
      if(i!==last){
        last=i;shots.forEach((el,j)=>el.classList.toggle('current',j===Math.min(i,3)));
        Array.from(dots.children).forEach((el,j)=>el.classList.toggle('seen',j<=i));
        text.textContent=words[i];text.dataset.beat=String(i);
        if(i===0)sound('stroke');if(i===3)sound('spoon');
      }
      id=requestAnimationFrame(advance);
    }
    root.replaceChildren(...shots,particles,h('div',{cls:'narration'},text,dots),skip);
    root.classList.add('on','reel');document.addEventListener('keydown',key);
    advance(prev);
  });
}

