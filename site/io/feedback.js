const spec={
  click:[626,318,.043,.033],line:[230,790,.14,.05],turbo:[133,1070,.31,.06],
  help:[830,1340,.11,.041],paid:[1090,1450,.11,.056],hot:[1250,1620,.15,.06],express:[1360,2070,.21,.057],
  stuck:[480,274,.18,.057],late:[291,178,.18,.065],refused:[290,161,.18,.065],
  pickup:[850,650,.055,.022],buy:[510,945,.115,.06],build:[245,708,.19,.07],
  charged:[1510,1740,.1,.036],combo:[665,1930,.28,.05],lost:[322,115,.46,.075],
  won:[385,1250,.4,.06],break:[584,1010,.22,.059],star:[931,1265,.087,.033]
}
export function audio(profile){
  let ctx,bus,last=0,active=false
  function unlock(){
    if(!profile.sound||!window.AudioContext)return
    if(!ctx){
      try{
        ctx=new AudioContext()
        bus=ctx.createGain();bus.gain.value=.78;bus.connect(ctx.destination)
      }catch{return}
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    active=true
  }
  function play(kind){
    if(!active||!profile.sound||!spec[kind]||!bus)return
    const t=ctx.currentTime
    if(t-last<.035&&(kind==='pickup'||kind==='click'||kind==='paid'))return
    last=t
    const [f,to,d,v]=spec[kind]
    const wave=ctx.createOscillator(),amp=ctx.createGain()
    wave.type=['late','lost','turbo','stuck'].includes(kind)?'triangle':'sine'
    wave.frequency.setValueAtTime(f,t)
    wave.frequency.exponentialRampToValueAtTime(to,t+d*.72)
    amp.gain.setValueAtTime(.0001,t)
    amp.gain.linearRampToValueAtTime(v,t+.006)
    amp.gain.exponentialRampToValueAtTime(.0001,t+d)
    wave.connect(amp);amp.connect(bus)
    wave.start(t);wave.stop(t+d+.01)
  }
  return {unlock,play}
}
