import {city} from '../core/city.js'
import {dockAngle} from './couriers.js'
import {parcel} from './rover.js'
import {at,clamp,motion} from './paint.js'
import {person} from './people.js'

export function visits(){
  const actions=new Map(),actors=new Map()
  function record({kind,node,n},now){
    const loading=kind==='pickup'
    if(!motion.matches&&(loading||kind==='paid'||kind==='hot'||kind==='express')){
      actions.set(n,{node,n,loading,start:now})
    }
  }
  function people(c,g,poses,k,project,visible,now,lens,boxes){
    actors.clear()
    for(const [i,a] of actions){
      a.t=(now-a.start)/1000
      if(a.t>1.16)actions.delete(i)
    }
    if(k<18)return
    const {points}=city(g)
    function add(node,shop){
      if(actors.has(node))return
      const p=project(points[node])
      if(!visible(p.x,p.y,2*k))return
      const angle=dockAngle(g,node)+lens.turn
      const dir=Math.cos(angle)<0?1:-1
      const a=angle+dir*Math.PI/2
      const u=Math.cos(a),v=Math.sin(a)
      const x=p.x+u*k*1.09,y=p.y+v*lens.ky*1.09
      actors.set(node,{x,y,a:a+Math.PI,u,v,shop,hold:shop,origin:p})
    }
    for(const o of g.orders){
      add(o.to,false)
      if(!o.bot||g.robots[o.bot-1].mode==='pickup')add(o.from,true)
    }
    for(const {node,loading} of actions.values())add(node,loading)
    for(const [i,a] of actions){
      const actor=actors.get(a.node)
      if(!actor)continue
      const p=poses[i]
      actor.hold=false
      a.heading??=p.direction
      // At high speed finish the transfer before the robot is out of arm's reach.
      const d=Math.hypot(p.x-points[a.node].x,p.y-points[a.node].y)
      a.progress=clamp(Math.max(a.t/.46,a.loading?d/.78:0),0,1)
      actor.reach=a.loading?1-clamp((a.t-.29)*2.65,0,1):clamp(.65+a.t*1.6,0,1)
      if(a.loading&&a.progress<1)p.loading=true
      if(!a.loading&&a.t<.85)p.happy=true
    }
    for(const [node,o] of actors){
      boxes.push({x:o.x,y:o.y-k*lens.sin*.84,rx:k*.42,ry:k*(lens.sin*.97+.2)})
      person(c,o.x,o.y,o.a,node,null,false,k,lens,o.shop,o.reach??Number(o.hold))
      if(o.hold){
        at(c,o.x-o.u*.39*k,o.y-o.v*.39*lens.ky-1.18*k*lens.sin)
        c.scale(k/100,lens.ky/100);c.rotate(o.a)
        parcel(c,k>40,0);c.restore()
      }
    }
  }
  function parcels(c,poses,k,project,lens){
    for(const a of actions.values()){
      const o=actors.get(a.node)
      if(!o||a.loading&&a.progress>=1)continue
      const p=poses[a.n],bot=a.loading?project(p):o.origin
      const t=a.loading?1-a.progress:a.progress
      const u=t*t*(3-2*t),hop=Math.sin(t*Math.PI)
      const x=bot.x+(o.x-.39*k*o.u-bot.x)*u
      const y=bot.y+(o.y-.39*lens.ky*o.v-bot.y)*u-k*(.71+.47*u)*lens.sin
      const b=(a.loading?p.direction:a.heading)+lens.turn
      const d=o.a-b,theta=b+Math.atan2(Math.sin(d),Math.cos(d))*u
      at(c,x,y-.22*k*hop)
      c.scale(k/100*(1+hop*.11),lens.ky/100*(1+hop*.11));c.rotate(theta)
      if(a.t>.85)c.globalAlpha=clamp((1.16-a.t)/.31,0,1)
      parcel(c,k>40,0);c.restore()
    }
  }
  return {record,people,parcels,actors,reset:()=>actions.clear()}
}
