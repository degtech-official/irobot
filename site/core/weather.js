import {city} from './city.js'
import {network,other} from './map.js'
import {calendar} from './seasons.js'
import {HZ,PERIOD} from './shifts.js'

// A drift is legal only where another sidewalk connects both ends.
const alternatives=new WeakMap()
export function detour(area,edge){
  let extra=alternatives.get(edge)
  if(extra===undefined){
    extra=network(area,edge.id).distance(edge.a,edge.b)-edge.length
    alternatives.set(edge,extra)
  }
  return extra
}
function traffic(g,net){
  const paths=[]
  for(const r of g.robots){
    if(!r.order&&r.mode!=='return')continue
    const to=r.edge<0?r.at:other(net.edges[r.edge],r.at)
    const path=net.path(to,r.goal)
    if(r.mode==='pickup'){
      const order=g.orders.find(o=>o.id===r.order)
      if(order)path.push(...net.path(r.goal,order.to))
    }
    if(path.length)paths.push({path,delivery:!!r.order})
  }
  return paths.sort((a,b)=>b.delivery-a.delivery||b.path.length-a.path.length)
}
function slick(g,net,seed,length){
  const paths=traffic(g,net)
  const ids=new Set()
  for(let i=0;i<paths.length;i++){
    const {path}=paths[(i+seed%Math.min(paths.length,3))%paths.length]
    for(const id of path){
      const e=net.edges[id]
      if(e.kind==='cross'||ids.has(id))continue
      ids.add(id);length-=e.length
      if(length<=0||ids.size===18)return [...ids]
    }
  }
  return [...ids]
}
function drift(g,net,seed){
  const used=new Set([...g.slick,...g.robots.map(r=>r.edge)])
  const candidates=[]
  for(const {path} of traffic(g,net)){
    let depth=0
    for(const id of path){
      const e=net.edges[id]
      if(!used.has(id)&&e.kind==='walk'&&e.length>=6){
        candidates.push(e);used.add(id)
      }
      depth+=e.length
      if(depth>280||candidates.length>=42)break
    }
    if(candidates.length>=42)break
  }
  let best=-1,score=0
  for(let j=0;j<Math.min(candidates.length,16);j++){
    const e=candidates[(seed+j)%candidates.length]
    const extra=detour(g.area,e)
    if(extra>=36&&extra<=245)return e.id
    if(extra>=0&&extra<350&&extra>score){best=e.id;score=extra}
  }
  if(best>=0)return best
  return city(g).works.find(id=>net.edges[id]?.kind==='walk'&&!g.slick.includes(id)&&!g.robots.some(r=>r.edge===id))??-1
}
export function conditions(g,net){
  if(g.tick%HZ)return
  const cal=calendar(g)
  const snow=cal?.season==='winter'
  if(!snow&&cal?.season!=='spring')return
  const time=g.tick/HZ,w=Math.floor(time/PERIOD),t=time%PERIOD
  const seed=Math.imul(g.seed+g.day*119+w*37,2654435761)>>>0
  if(g.slickUntil&&g.tick>=g.slickUntil){
    g.slick=[];g.slickUntil=0
    return 'dry'
  }
  if(g.driftUntil&&g.tick>=g.driftUntil){
    g.closed=-1;g.driftUntil=0
    return 'clear'
  }
  if(w>=3)return
  if(t===4+seed%4){
    g.slick=slick(g,net,seed,snow?205+cal.index*48:172-cal.index*32)
    if(!g.slick.length)return
    g.slickUntil=g.tick+HZ*(snow?14+cal.index:14-3*cal.index)
    return snow?'ice':'puddle'
  }
  if(snow&&t===11+(seed>>8&3)){
    const id=drift(g,net,seed)
    if(id===-1)return
    g.closed=id;g.driftUntil=g.tick+HZ*(13+cal.index)
    return 'drift'
  }
}
