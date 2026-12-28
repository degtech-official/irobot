import {calendar,slickRate} from '../core/seasons.js'
import {HZ,PERIOD} from '../core/shifts.js'

const bar=2.5
const tracks=['morning','rush','harbor']
const cities=[[0,1,2],[0,1,2],[2,0,1],[1,0,2],[0,1,2],[2,1,0]]
export function theme(g){
  const period=Math.min(2,Math.floor(g.tick/(HZ*PERIOD)))
  if(calendar(g)?.holiday)return period?tracks[period]:'december'
  if(g.mode===4)return period===2?'harbor':tracks[(g.day-1+period)%2]
  const start=g.mode?0:(g.area+g.day-1)%3
  return tracks[(cities[g.mode][period]+start)%3]
}
export const nextBar=(start,t)=>start+bar*Math.ceil(Math.max(0,t+.025-start)/bar)
const targets=new WeakMap()
export function slew(ctx,param,value,seconds=.074){
  if(targets.get(param)===value)return
  targets.set(param,value)
  param.setTargetAtTime(value,ctx.currentTime,seconds)
}
function fadeOut(track,t,duration){
  const {source,gain}=track
  gain.cancelScheduledValues(t)
  gain.setTargetAtTime(0,t,duration*.207)
  source.stop(t+duration+.01)
}
export function score(ctx,output,read){
  const room=ctx.createBiquadFilter(),level=ctx.createGain(),beds=new Map()
  room.type='lowpass';room.frequency.value=17000
  level.connect(room);room.connect(output)
  const failed=new Map()
  const retry=name=>ctx.currentTime>=(failed.get(name)??0)
  let current,wanted='',version=0
  function loop(buffer,bus,t){
    const src=ctx.createBufferSource(),node=ctx.createGain()
    src.buffer=buffer;src.loop=true
    node.gain.value=0
    src.connect(node);node.connect(bus)
    src.onended=()=>{src.disconnect();node.disconnect()}
    src.start(t)
    return {source:src,gain:node.gain,t}
  }
  async function change(name){
    if(name===wanted||!retry(name))return
    wanted=name
    const request=++version
    if(!name){
      if(current)fadeOut(current,ctx.currentTime,.45)
      current=null;return
    }
    if(name===current?.name)return
    const buffer=await read(name)
    if(request!==version)return
    if(!buffer){
      wanted=current?.name??''
      failed.set(name,ctx.currentTime+15)
      return
    }
    const now=ctx.currentTime
    const t=current?nextBar(current.t,now):now+.022
    const next=loop(buffer,level,t)
    if(current)fadeOut(current,Math.max(now,t-.22),1.2)
    next.gain.setTargetAtTime(1,t,.206)
    next.name=name;current=next
  }
  async function environment(name,volume,rate=1){
    let bed=beds.get(name)
    if(!bed){
      if(!volume||!retry(name))return
      bed={volume,rate};beds.set(name,bed)
      const buffer=await read(name)
      if(!buffer)failed.set(name,ctx.currentTime+15)
      if(!buffer||!bed.volume){beds.delete(name);return}
      Object.assign(bed,loop(buffer,output,ctx.currentTime))
    }else{
      bed.volume=volume;bed.rate=rate
      if(!bed.source)return
    }
    slew(ctx,bed.gain,bed.volume,name==='drive'?.087:.31)
    if(name==='drive')slew(ctx,bed.source.playbackRate,bed.rate,.139)
    if(!bed.volume){
      fadeOut(bed,ctx.currentTime,.54)
      beds.delete(name)
    }
  }
  return (g,ui,panel,k,music,effects)=>{
    const quiet=!g||ui.paused||ui.guide||ui.coach||ui.plan||ui.tool||panel
    const atRest=panel==='end'||panel==='upgrade'
    const part=g?theme(g):''
    // Mute the current loop in place. Never load a subsequent part while muted.
    if(music||part!==wanted)change(music?part:'')
    slew(ctx,level.gain,music*(atRest?.19:quiet?.42:1),music?.13:.028)
    slew(ctx,room.frequency,quiet?1850:16500,.21)
    const close=Math.min(1,Math.max(0,(k-6)/52))
    const world=g&&!atRest?effects*(quiet?.25:1):0
    const r=g&&ui.tracking?g.robots[ui.tracking-1]:null
    const moving=r&&r.edge>=0&&!r.wait&&!quiet
    const fast=moving&&(g.lane.includes(r.edge)||g.reserve?.lane.includes(r.edge))
    const traction=moving&&g.slick?.includes(r.edge)?Math.sqrt(slickRate(g)):1
    environment('drive',moving?world*.23*close:0,(r?.boost?1.39:fast?1.17:.96)*traction)
    environment('street',world*close*.158)
    environment('rain',g?.rain?world*(.082+close*.166):0)
  }
}
