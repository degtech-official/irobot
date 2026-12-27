import {city} from '../core/city.js'
import {dockAngle} from './couriers.js'
import {parcel} from './rover.js'
import {at,dot,box,seg,clamp,motion} from './paint.js'

const coats=['#4271b2','#9258bc','#359878','#c35457','#296482','#ba6736']
function customer(c,x,y,theta,k,node,shop,arms){
  const color=shop?'#ee6224':coats[node%coats.length]
  const skin=node%3?'#e7b689':'#bb8467'
  at(c,x,y,theta);c.scale(k/100,k/100)
  for(const d of [-1,1]){
    box(c,-8,d*11-5,24,10,5,'#2e3240')
    const u=11+arms*16,v=21-arms*7
    seg(c,-1,d*20,u,d*v,color,12)
    dot(c,u+3,d*v,5,skin)
  }
  box(c,-16,-24,31,48,15,color)
  dot(c,5,0,15,skin)
  dot(c,-1,0,15,shop?'#fffdf9':node%2?'#724f38':'#4e3431')
  if(shop)box(c,7,-14,10,28,5,'#ffa33b')
  else dot(c,-4,-3,9,'#ffffff11')
  c.restore()
}
export function visits(){
  const actions=new Map(),actors=new Map()
  function record({kind,node,n},now){
    const loading=kind==='pickup'
    if(!motion.matches&&(loading||kind==='paid'||kind==='hot'||kind==='express')){
      actions.set(n,{node,n,loading,start:now})
    }
  }
  function people(c,g,poses,k,rot,project,visible,now){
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
      const angle=dockAngle(g,node)+(rot?Math.PI/2:0)
      const dir=Math.cos(angle)<0?-1:1
      const a=angle+dir*Math.PI/2
      const u=Math.cos(a),v=Math.sin(a)
      const x=p.x+u*k*1.04,y=p.y+v*k*1.04
      actors.set(node,{x,y,a:a+Math.PI,u,v,shop,hold:shop})
    }
    for(const o of g.orders){
      add(o.to,false)
      if(!o.bot||g.robots[o.bot-1].mode==='pickup')add(o.from,true)
    }
    for(const {node,loading} of actions.values())add(node,loading)
    for(const [i,a] of actions){
      const actor=actors.get(a.node)
      if(!actor)continue
      actor.hold=false
      actor.reach=1-clamp((a.t-.46)*2,0,1)
      if(a.loading&&a.t<.46)poses[i].loading=true
      if(!a.loading&&a.t<.85)poses[i].happy=true
    }
    for(const [node,o] of actors){
      dot(c,o.x+.19*k,o.y+.19*k,.29*k,'#1c30332c')
      customer(c,o.x,o.y,o.a,k,node,o.shop,o.reach??Number(o.hold))
      if(o.hold){
        at(c,o.x-o.u*.36*k,o.y-o.v*.36*k,o.a)
        c.scale(k/100,k/100);parcel(c,k>40,0);c.restore()
      }
    }
  }
  function parcels(c,poses,k,rot,project){
    for(const a of actions.values()){
      const o=actors.get(a.node)
      if(!o||a.loading&&a.t>=.46)continue
      const p=poses[a.n],bot=project(p)
      const z=clamp(a.t/.46,0,1),t=a.loading?1-z:z
      const u=t*t*(3-2*t),hop=Math.sin(t*Math.PI)
      const x=bot.x+(o.x-.36*k*o.u-bot.x)*u
      const y=bot.y-.09*k+(o.y-.36*k*o.v-bot.y+.09*k)*u
      const b=p.direction+(rot?Math.PI/2:0)
      const d=o.a-b,theta=b+Math.atan2(Math.sin(d),Math.cos(d))*u
      at(c,x,y-.43*k*hop,theta)
      c.scale(k/100*(1+hop*.19),k/100*(1+hop*.19))
      if(a.t>.85)c.globalAlpha=clamp((1.16-a.t)/.31,0,1)
      parcel(c,k>40,0);c.restore()
    }
  }
  return {record,people,parcels,reset:()=>actions.clear()}
}
