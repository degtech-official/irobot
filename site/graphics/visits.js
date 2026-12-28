import {city} from '../core/city.js'
import {calendar} from '../core/seasons.js'
import {rescueTime,HZ} from '../core/shifts.js'
import {doorway,depart} from './sidewalk.js'
import {parcel} from './rover.js'
import {at,clamp,motion,TAU} from './paint.js'
import {person,heightScale,strideBob} from './people.js'
import {queue} from './projection.js'

export function assist(c,g,p,n,wait,k,project,lens,after=0,layer){
  const origin=project(p),a=p.direction+lens.turn
  const pct=wait/(rescueTime(g)*HZ),walk=clamp((pct-.19)/.81,0,1)
  const d=Math.max(15,k*(.72+walk*3.1)),v=Math.max(2,k*(.57+.26*walk))
  const u=Math.cos(a),w=Math.sin(a)
  const o={x:origin.x+u*d-w*v,y:origin.y+(w*d+u*v)*lens.cos,a:a+Math.PI+.65*(1-walk),road:a+Math.PI,alpha:1}
  if(after)depart(o,after,k,lens)
  else if(walk)o.phase=-TAU*walk*3.1/1.39
  const bend=clamp(1.54-pct*7-after*2.7,0,1)
  queue(layer,o.y,()=>{
    c.save();c.globalAlpha*=o.alpha
    person(c,o.x,o.y,o.a,4+n,o.phase,g.rain,Math.max(6,k),lens,false,bend,calendar(g),bend)
    c.restore()
  })
  return {x:o.x,y:o.y-k*lens.sin*.78,rx:k*.41,ry:k*(lens.sin*.91+.23)}
}
export function visits(){
  const actions=new Map(),actors=new Map(),helpers=new Map()
  function record({kind,node,n},now,p){
    if(p&&kind==='stranger'&&!motion.matches)helpers.set(n,{x:p.x,y:p.y,direction:p.direction,start:now})
    const loading=kind==='pickup'
    if(!motion?.matches&&(loading||kind==='paid'||kind==='hot'||kind==='express')){
      actions.set(n,{node,n,loading,start:now})
    }
  }
  function people(c,g,poses,k,project,visible,now,lens,boxes,layer){
    actors.clear()
    for(const [i,a] of actions){
      a.t=(now-a.start)/1000
      if(a.t>(a.loading?1.16:2.6))actions.delete(i)
    }
    for(const [n,p] of helpers){
      const t=(now-p.start)/1000
      if(t>=2.6){helpers.delete(n);continue}
      if(k>13){
        assist(c,g,p,n,0,k,project,lens,t,layer)
        if(t<1.6)poses[n].happy=true
      }
    }
    if(k<18)return
    const cal=calendar(g)
    const {points}=city(g)
    function add(node,shop){
      if(actors.has(node))return
      const p=project(points[node])
      if(!visible(p.x,p.y,3.8*k))return
      const door=doorway(g,node,lens)
      const x=p.x+door.u*k*door.distance,y=p.y+door.v*lens.ky*door.distance
      actors.set(node,{...door,x,y,shop,hold:false,origin:p,alpha:1})
    }
    for(const node of g.diners)add(node,true)
    for(const o of g.orders){
      add(o.to,false)
      const actor=actors.get(o.from)
      if(actor&&(!o.bot||g.robots[o.bot-1].mode==='pickup'))actor.hold=true
    }
    for(const {node,loading} of actions.values())add(node,loading)
    for(const [i,a] of actions){
      const actor=actors.get(a.node)
      if(!actor)continue
      const p=poses[i]
      if(a.loading&&actor.hold&&a.t>.78){a.progress=1;continue}
      actor.hold=false
      a.heading??=p.direction
      // At high speed finish the transfer before the robot is out of arm's reach.
      const d=Math.hypot(p.x-points[a.node].x,p.y-points[a.node].y)
      a.progress=clamp(Math.max(a.t/.46,a.loading?d/.78:0),0,1)
      actor.reach=a.loading?1-clamp((a.t-.29)*2.65,0,1):clamp(.65+a.t*1.6,0,1)
      if(a.loading&&a.progress<1)p.loading=true
      if((a.loading?1-a.progress:a.progress)>=.5)actor.cargo=a
      if(!a.loading){
        if(a.t<.85)p.happy=true
        depart(actor,a.t,k,lens)
      }
    }
    for(const [node,o] of actors){
      boxes.push({x:o.x,y:o.y-k*lens.sin*.84,rx:k*.42,ry:k*(lens.sin*.97+.2)})
      const carry=o.hold||o.cargo?(ctx,f)=>{
        ctx.save();ctx.scale(1/(k*f),1/(k*f));ctx.translate(-o.x,-o.y)
        transfer(ctx,o.cargo,o,node,poses,k,project,lens,cal?.holiday)
        ctx.restore()
      }:null
      queue(layer,o.y,()=>{
        c.globalAlpha=o.alpha
        person(c,o.x,o.y,o.a,node,o.phase,false,k,lens,o.shop,o.reach??Number(o.hold),cal,0,null,carry)
        c.globalAlpha=1
      })
    }
  }
  function transfer(c,a,o,node,poses,k,project,lens,holiday){
    const f=heightScale(node),bob=strideBob(o.phase==null?0:Math.cos(o.phase),f)
    const p=a&&poses[a.n],bot=a?.loading?project(p):o.origin
    const t=!a?1:a.loading?1-a.progress:a.progress
    const u=t*t*(3-2*t),hop=Math.sin(t*Math.PI)
    const x=bot.x+(o.x-.415*f*k*o.u-bot.x)*u
    const y=bot.y+(o.y-.415*f*lens.ky*o.v-bot.y)*u-k*(.612+((1.174+bob)*f-.612)*u)*lens.sin
    const b=a?(a.loading?p.direction:a.heading)+lens.turn:o.a
    const d=o.a-b,theta=b+Math.atan2(Math.sin(d),Math.cos(d))*u
    const scale=(1.02+(f-1.02)*u+hop*.11)/100
    at(c,x,y-.22*k*hop)
    c.scale(k*scale,lens.ky*scale);c.rotate(theta)
    parcel(c,k>40,0,holiday);c.restore()
  }
  function parcels(c,poses,k,project,lens){
    for(const a of actions.values()){
      const o=actors.get(a.node)
      if(!o||o.cargo===a||a.loading&&a.progress>=1)continue
      transfer(c,a,o,a.node,poses,k,project,lens,poses[a.n].holiday)
    }
  }
  return {record,people,parcels,actors,reset:()=>{actions.clear();helpers.clear()}}
}
