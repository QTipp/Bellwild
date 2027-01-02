import { bytes } from '../render/assets.ts';
import { Beat, HUNT } from './layers.ts';

// The score can share a recording between cues. Switching from the title to
// the opening or from one room to the next should leave the phrase intact.
const scores: Record<string,string> = {
  title:'home', quay:'quay', orchard:'wild', rest:'home', hart:'hunt',
  foundry:'forge', foreman:'hunt', archive:'abyss', index:'hunt',
  tower:'crown', bell:'hunt', home:'home'
};
const effects = ['bell','arc','slash','smash','clang','sole1','sole2','sole3','lock','coin','light'];
type Playing={name:string; source:AudioBufferSourceNode; gain:GainNode; tone?:BiquadFilterNode; beat?:Beat};
/** Browsers can leave a few hundredths of a second of silence at the front of an MP3. Listening for the first drum says how much. */
function late(b:AudioBuffer){
  const d=b.getChannelData(0),sr=b.sampleRate,k=1-Math.exp(-2*Math.PI*160/sr),m=1-Math.exp(-1/(sr*.004)),env:number[]=[];
  let y=0,e=0;
  for(let i=0;i<sr&&i<d.length;i++){y+=(d[i]-y)*k;e+=(y*y-e)*m;if(i%32===0)env.push(Math.sqrt(e))}
  let best=0,at=HUNT.drum;
  for(let i=Math.floor(.5*sr/32);i+8<env.length&&i<.95*sr/32;i++)if(env[i+8]-env[i]>best){best=env[i+8]-env[i];at=i*32/sr}
  return Math.abs(at-HUNT.drum)<.08?at-HUNT.drum:0;
}
export class Recordings {
  private ctx:AudioContext;
  private music:GainNode;
  private fx:GainNode;
  private bank=new Map<string,AudioBuffer>();
  private current?:Playing;
  private pending=0;
  private foot=0;
  private gate:GainNode;
  fallback=false;
  get name(){return this.current?.name}
  /** The boss recording's own beat, while it plays. */
  get beat(){return this.current?.beat}
  /** How near the boss music sounds: behind a door until the fight begins, then wide open. */
  near(open:boolean,at:number){
    this.current?.tone?.frequency.setTargetAtTime(open?18000:620,at,open?.05:.35);
  }
  /** The recording and everything counted on it, faster or slower from this beat. */
  speed(at:number,rate:number){const q=this.current;if(!q?.beat||q.beat.rate===rate)return;q.source.playbackRate.setValueAtTime(rate,at);q.beat.turn(at,rate)}
  constructor(ctx:AudioContext,music:GainNode,fx:GainNode){
    this.ctx=ctx;this.music=music;this.fx=fx;
    this.gate=ctx.createGain();this.gate.connect(this.music);
    for(const key of effects)void this.decode(key+'.wav').then(b=>this.bank.set(key,b)).catch(()=>{});
  }
  private async decode(name:string){
    const file=await bytes('audio/'+name);
    return this.ctx.decodeAudioData(file.slice().buffer);
  }
  private release(){
    const old=this.current;if(!old)return;
    this.current=undefined;
    const t=this.ctx.currentTime, g=old.gain.gain;
    g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.65);
    old.source.onended=()=>{old.source.disconnect();old.tone?.disconnect();old.gain.disconnect()};
    old.source.stop(t+.7);
  }
  async play(cue:string){
    const key=scores[cue],token=++this.pending;this.fallback=false;
    if(!key){this.release();return}
    if(key===this.current?.name)return;
    try{
      const b=await this.decode(key+'.mp3');if(token!==this.pending)return;
      const c=this.ctx, src=c.createBufferSource(), fade=c.createGain();
      const t=c.currentTime, next:Playing={name:key,source:src,gain:fade};
      src.buffer=b;src.loop=true;
      if(key==='hunt'){
        const f=next.tone=c.createBiquadFilter();f.type='lowpass';f.Q.value=.4;f.frequency.value=620;
        next.beat=new Beat(t,b.duration,late(b));src.connect(f).connect(fade).connect(this.gate);
      }else src.connect(fade).connect(this.gate);
      fade.gain.setValueAtTime(0,t);fade.gain.linearRampToValueAtTime(1.32,t+.7);
      this.release();src.start(t);this.current=next;
    }catch{
      if(token===this.pending){this.release();this.fallback=true}
    }
  }
  private one(key:string,level:number,pitch=1,variation=.06){
    const buf=this.bank.get(key);if(!buf)return false;
    const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=buf;
    s.playbackRate.value=pitch*(1+(Math.random()-.5)*variation);
    g.gain.value=level;s.connect(g).connect(this.fx);
    s.onended=()=>{s.disconnect();g.disconnect()};s.start();return true;
  }
  effect(n:string,h?:string){
    switch(n){
      case 'hush': {
        const t=this.ctx.currentTime,g=this.gate.gain;
        g.cancelScheduledValues(t);g.setTargetAtTime(.06,t,.025);g.setTargetAtTime(1,t+.86,.12);return false;
      }
      case 'stroke':return this.one('bell',.66,.92,0);
      case 'bell':return this.one('bell',.36,1.54,.015);
      case 'crack':case 'mould':this.one('bell',.3,.7);return false;
      case 'tick':return this.one('lock',.14,1.54);
      case 'ok':return this.one('lock',.24,1.15);
      case 'equip':case 'crank':return this.one('lock',.31,.86);
      case 'coin':return this.one('coin',.25,1.27);
      case 'step':return this.one('sole'+(1+(this.foot++%3)),.13,1,.12);
      case 'swing':return this.one(h==='ren'?'slash':'arc',.36,h==='ren'?1.25:.86,.14);
      case 'dodge':return this.one('slash',.26,.76,.18);
      case 'shoot':return h==='sera'?this.one('light',.18,1.87):this.one('slash',.3,1.5);
      case 'hit':return this.one(h==='ada'?'smash':'clang',.38,h==='ada'?.9:1.12,.22);
      case 'guard':case 'block':return this.one('clang',.37,.84,.13);
      case 'heavy':case 'slam':this.one('smash',.45,.66);return false;
      case 'perfect':this.one('clang',.34,1.18);return false;
      case 'shield':case 'heal':case 'learn':return this.one('light',.29,1.19);
      case 'memory':case 'level':case 'reward':return this.one('light',.48,.92);
      default:return false;
    }
  }
}

