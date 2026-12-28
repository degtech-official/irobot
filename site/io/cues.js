// Time offset, frequency, duration, level, sweep target.
const cues={
  pet:[[0,434,.098,.061,947],[.091,873,.134,.063,487]],
  click:[[0,705,.048,.042,477]],
  spawn:[[0,508,.061,.021,626]],
  pickup:[[.064,408,.127,.032,449]],
  stuck:[[0,491,.146,.119,392],[.19,391,.28,.098,289]],
  star:[[0,657,.22,.102],[.14,990,.34,.082]],
  help:[[0,402,.127,.106,521],[.105,694,.28,.091]],
  stranger:[[0,494,.12,.063],[.125,619,.215,.049]],
  turbo:[[.012,126,.19,.09,332],[.156,337,.26,.061,674]],
  line:[[.018,310,.123,.089,510],[.072,596,.147,.067],[.167,794,.258,.065]],
  buy:[[.027,586,.105,.076],[.113,878,.246,.069]],
  build:[[.012,175,.22,.12],[.123,351,.183,.092],[.21,527,.286,.07]],
  transfer:[[.042,428,.18,.072,647]],
  paid:[[.005,781,.164,.063],[.075,981,.19,.045]],
  hot:[[.006,781,.145,.066],[.085,1172,.244,.065]],
  express:[[.031,660,.152,.069],[.099,829,.202,.06],[.173,1318,.33,.057]],
  charged:[[.22,698,.175,.057],[.321,930,.237,.066]],
  late:[[0,305,.266,.09,190],[.134,196,.335,.072,130]],
  combo:[[.202,588,.19,.075],[.292,739,.207,.065],[.389,882,.222,.063],[.471,1175,.42,.071]],
  expiry:[[0,460,.334,.077,355]],
  break:[[.021,493,.38,.07],[.154,740,.41,.091],[.306,987,.61,.082]],
  won:[[.233,392,.472,.099],[.332,494,.378,.079],[.424,588,.33,.096],[.615,784,.77,.096],[.624,988,.81,.065],[.635,1176,.86,.036]],
  lost:[[.213,349,.426,.081],[.468,311,.341,.074],[.743,233,.79,.089],[.75,147,.92,.063]]
}
const foley={
  click:[0,.072,.237,1],line:[.12,.071,.232,1.14],help:[.12,.077,.367,.89],
  pickup:[.24,.202,.173,1.26],buy:[.85,.204,.31,1.47],build:[.24,.54,.29,.88],
  transfer:[.85,.335,.239,1.14],turbo:[1.29,.98,.239,1.14],
  paid:[.85,.112,.108,1.4],hot:[.85,.112,.104,1.4],express:[.85,.127,.111,1.4],
  stuck:[.24,.245,.21,.768],late:[.85,.154,.139,.76],stranger:[.12,.071,.16,.79]
}
const gap={click:.041,spawn:.38,pickup:.33,stuck:.4,late:.32,buy:.18}
export function instruments(ctx,out,read){
  let bank,loading,retry=0,lastPaid=-1,lastBusy=-1
  const played=new Map()
  function prepare(){
    if(loading||bank||ctx.currentTime<retry)return
    loading=read('foley').then(b=>{
      bank=b;loading=null
      if(!b)retry=ctx.currentTime+15
    })
  }
  function note(t,[offset,hz,duration,amplitude,end],metal){
    t+=offset
    const osc=ctx.createOscillator(),node=ctx.createGain(),gain=node.gain
    osc.type=metal?'triangle':'sine'
    osc.frequency.value=hz
    if(end){
      osc.frequency.setValueAtTime(hz,t)
      osc.frequency.exponentialRampToValueAtTime(end,t+duration*.78)
    }
    gain.setValueAtTime(.0001,t)
    gain.linearRampToValueAtTime(amplitude,t+.009)
    gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(node);node.connect(out)
    osc.start(t);osc.stop(t+duration+.01)
  }
  function hit(t,[offset,duration,gain,rate]){
    const sound=ctx.createBufferSource(),node=ctx.createGain()
    sound.buffer=bank;sound.playbackRate.value=rate
    node.gain.setValueAtTime(gain,t)
    node.gain.setValueAtTime(gain,t+duration*.72/rate)
    node.gain.exponentialRampToValueAtTime(.0001,t+duration*.993/rate)
    sound.connect(node);node.connect(out)
    sound.start(t,offset,duration)
  }
  function play(kind){
    if(kind==='refused')kind='late'
    if(!Object.hasOwn(cues,kind))return
    const t=ctx.currentTime
    if(t-(played.get(kind)??-1)<(gap[kind]??.115))return
    const pay=kind==='paid'||kind==='express'||kind==='hot'
    if(pay&&t-lastPaid<.129)return
    if((kind==='spawn'||kind==='pickup')&&t-lastBusy<.26)return
    if(pay)lastPaid=t
    if(kind!=='spawn'&&kind!=='click')lastBusy=t
    played.set(kind,t)
    if(bank&&foley[kind])hit(t,foley[kind])
    if(kind==='click'&&bank)return
    const metal=kind==='stuck'||kind==='late'||kind==='lost'
    for(const n of cues[kind])note(t,n,metal)
  }
  return {play,prepare}
}
