import {score,slew} from './score.js'
import {instruments} from './cues.js'

const asset=new URL('../assets/sound/',import.meta.url)
const level=n=>(n/100)**1.37
export function audio(profile){
  let ctx,bus,music,effects,world,cues,blocked=false,active=false
  const samples=new Map()
  function read(name){
    if(samples.has(name))return samples.get(name)
    const raw=fetch(new URL(name+(name==='foley'?'.wav':'.mp3'),asset))
      .then(reply=>reply.ok?reply.arrayBuffer():null)
      .then(bytes=>bytes?ctx.decodeAudioData(bytes):null).catch(()=>null)
    samples.set(name,raw)
    raw.then(buffer=>{
      if(!buffer||!['foley','street','drive','rain'].includes(name))samples.delete(name)
    })
    return raw
  }
  function init(){
    ctx=new AudioContext({latencyHint:'interactive'})
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-11;limit.knee.value=9;limit.ratio.value=5
    limit.attack.value=.006;limit.release.value=.17
    bus=ctx.createGain();music=ctx.createGain();effects=ctx.createGain()
    effects.gain.value=level(profile.effects)
    bus.connect(limit);limit.connect(ctx.destination)
    music.connect(bus);effects.connect(bus)
    world=score(ctx,music,read)
    cues=instruments(ctx,effects,read)
  }
  function unlock(){
    if(blocked||!profile.sound||!globalThis.AudioContext)return
    if(!ctx){
      try{init()}
      catch{blocked=true;ctx?.close?.().catch(()=>{});ctx=null;return}
    }
    if(!active||ctx.state==='interrupted'||ctx.state==='suspended'){
      active=true;ctx.resume().catch(()=>{active=false})
    }
    if(profile.effects)cues.prepare()
  }
  function sync(g,ui,panel,k){
    if(!ctx)return
    if(document.hidden){
      if(active){active=false;ctx.suspend().catch(()=>{})}
      return
    }
    if(!active&&profile.sound)unlock()
    const master=profile.sound?1:0,sfx=level(profile.effects)
    slew(ctx,bus.gain,master,.013)
    slew(ctx,effects.gain,sfx,.025)
    world(g,ui,panel,k,master*level(profile.music),master*sfx)
  }
  function play(kind){
    if(!ctx||!active||!profile.sound||!profile.effects||document.hidden)return
    if(['stuck','star','won','lost'].includes(kind)){
      const t=ctx.currentTime
      music.gain.cancelScheduledValues(t)
      music.gain.setTargetAtTime(.42,t,.042)
      music.gain.setTargetAtTime(1,t+.48,.24)
    }
    cues.play(kind)
  }
  return {unlock,play,sync}
}
