import {city,along,len} from '../core/city.js'
import {sample} from '../core/game.js'
import {motion,clamp} from './paint.js'

export const bodyLength=k=>Math.max(1.02*k,clamp(12.4*k**.19,10.2,15.8))
export const stopScale=(k,small,density=0)=>clamp(.65*k**.28,small?.54:.58,.9)*(1-density*.26)
export const dock=i=>[(i%2?1:-1)*.68,(i<2?1:-1)*.54]
export function dockAngle(g,node){
  const {points,edges}=city(g),e=edges[points[node].links[0].id]
  return e.a===node?e.line[0].angle:e.line.at(-1).angle+Math.PI
}
function bay(g,r,p){
  const base=city(g).points[r.home],d=len(p,base)
  if(d>=2.6||r.mode==='drop')return
  const i=g.robots.filter(b=>b.home===r.home&&b.n<r.n).length
  const [u,v]=dock(i),a=dockAngle(g,r.home),f=1-d/2.6
  p.x+=f*(u*Math.cos(a)-v*Math.sin(a))
  p.y+=f*(u*Math.sin(a)+v*Math.cos(a))
  if(d===0)p.angle=a
}
function tangent(p,e){
  const alongEdge=p.at===e.a
  const s=alongEdge?p.progress:e.length-p.progress
  const a=along(e.line,s-.52),b=along(e.line,s+.52)
  return Math.atan2(b.y-a.y,b.x-a.x)+(alongEdge?0:Math.PI)
}
export function positions(g,phase,poses,k,dt){
  const {edges}=city(g)
  for(const r of g.robots){
    const p=poses[r.n]??={},x=p.x,y=p.y,prev=p.direction
    sample(g,r,phase,p)
    p.happy=p.loading=false
    if(p.edge>=0)p.angle=tangent(p,edges[p.edge])
    if(k>13)bay(g,r,p)
    const a=prev??p.angle,d=p.angle-a
    p.direction=motion?.matches||dt>.28||!dt?p.angle:a+Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*(k<14?17:10)))
    if(x!=null)p.travel=(p.travel+Math.hypot(x-p.x,y-p.y))%100
    else p.travel=0
  }
  poses.length=g.robots.length+1
}
