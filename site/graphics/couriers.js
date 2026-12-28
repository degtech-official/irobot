import {city,along,len} from '../core/city.js'
import {calendar} from '../core/seasons.js'
import {sample} from '../core/game.js'
import {motion,clamp} from './paint.js'

const body=1.02
export const tyre=14.1,axle=32
export const spin=(travel,turn,side)=>(side*axle*turn-travel*100/body)/tyre
export const bodyLength=k=>Math.max(body*k,clamp(12.4*k**.19,10.2,15.8))
export const stopScale=(k,small,density=0)=>clamp(.65*k**.28,small?.54:.58,.9)*(1-density*.26)
export const dock=i=>[(i%2?1:-1)*.68,(i<2?1:-1)*.54]
export function dockAngle(g,node,i=0){
  const {points,edges}=city(g),e=edges[points[node].links[i].id]
  return e.a===node?e.line[0].angle:e.line.at(-1).angle+Math.PI
}
function bay(g,r,p){
  const base=city(g).points[r.home],d=len(p,base)
  if(d>=2.6||r.mode==='drop')return
  p.parked=true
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
function passing(poses,k){
  for(let i=1;i<poses.length;i++){
    const a=poses[i]
    if(a.edge<0||a.parked)continue
    for(let j=1;j<i;j++){
      const b=poses[j]
      if(b.edge<0||b.parked||Math.abs(a.x-b.x)>4||Math.abs(a.y-b.y)>4)continue
      const d=Math.hypot(a.x-b.x,a.y-b.y),dot=Math.cos(a.angle-b.angle)
      if(d>4||Math.abs(dot)<.79||a.edge!==b.edge&&d>1.3)continue
      const shift=clamp((4-d)/2.75,0,1)*clamp((k-13)/6,0,1)*.46
      if(shift>Math.abs(a.lane))a.lane=shift
      if(shift>Math.abs(b.lane))b.lane=dot<0?shift:-shift
    }
  }
  for(let i=1;i<poses.length;i++){
    const p=poses[i]
    if(!p.lane)continue
    p.x-=Math.sin(p.angle)*p.lane;p.y+=Math.cos(p.angle)*p.lane
  }
}
export function positions(g,phase,poses,k,dt){
  const {edges}=city(g),holiday=calendar(g)?.holiday
  for(const r of g.robots){
    const p=poses[r.n]??={},prev=p.direction,metres=p.metres
    sample(g,r,phase,p)
    p.happy=p.loading=p.parked=false
    p.holiday=holiday
    p.wait=Math.max(0,r.wait-phase)
    p.lane=0
    if(p.edge>=0)p.angle=tangent(p,edges[p.edge])
    if(k>13)bay(g,r,p)
    const a=prev??p.angle,d=p.angle-a
    p.direction=motion?.matches||dt>.28||!dt?p.angle:a+Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*(k<14?17:10)))
    p.travel=p.metres
    const ds=metres==null?0:p.metres-metres
    const da=p.direction-a,turn=ds?Math.atan2(Math.sin(da),Math.cos(da)):0
    p.yaw=(p.yaw??0)+turn
    const roll=Math.abs(spin(ds,0,1))+Math.abs(turn)*axle/tyre
    p.roll=ds?Math.max(roll,(p.roll??0)*Math.exp(-dt*9)):0
  }
  poses.length=g.robots.length+1
  if(k>13)passing(poses,k)
}
