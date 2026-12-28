import {city,along,measure,sites,diners} from '../core/city.js'
import {dockAngle} from './couriers.js'
import {TAU} from './paint.js'

// Pick an open sector between paths. Prefer the far side to keep the rover in view.
const doors=new WeakMap()
export function doorway(g,node,lens){
  const point=city(g).points[node]
  let pair=doors.get(point)
  if(!pair)doors.set(point,pair=[])
  const index=lens.turn?1:0
  if(pair[index])return pair[index]
  const legs=point.links.map((_,i)=>dockAngle(g,node,i)+lens.turn)
  let road=legs[0],normal=road+(Math.cos(road)<0?1:-1)*Math.PI/2,best=-Infinity
  if(legs.length>1){
    const paths=legs.map(a=>(a+TAU)%TAU).sort((a,b)=>a-b)
    for(let i=0;i<paths.length;i++){
      const gap=(paths[i+1]??paths[0]+TAU)-paths[i],mid=paths[i]+gap/2
      const y=Math.sin(mid),score=Math.min(Math.PI,gap)-1.2*Math.max(0,y)-2*Math.max(0,y-.48)
      if(score>best){best=score;normal=mid;road=paths[i]}
    }
  }
  const u=Math.cos(normal),v=Math.sin(normal),distance=legs.length>1?1.35:1.24
  const side=Math.abs(u)<.55?(Math.cos(road)<0?-1:1):-Math.sign(u)
  return pair[index]={u,v,road,a:normal+Math.PI,distance,side}
}

const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

export function signOffset(door,k,r){
  const gap=.66+Math.max(0,door.side*door.u*door.distance)
  return door.side*(gap*k+r)*ease((k-18)/14)
}

export function depart(o,t,k,lens){
  const d=1.19*Math.max(0,t-.86)
  const delta=o.road-o.a
  o.x+=Math.cos(o.road)*d*k;o.y+=Math.sin(o.road)*d*lens.ky
  o.a+=Math.atan2(Math.sin(delta),Math.cos(delta))*ease((t-.58)/.44)
  o.u=-Math.cos(o.a);o.v=-Math.sin(o.a)
  if(d)o.phase=TAU*d/1.39
  o.alpha=1-ease((t-1.74)/.86)
}

export function paths({points,edges}){
  const used=new Set(),paths=[]
  const entry=(e,i)=>e.a===i?e.line[0].angle:e.line.at(-1).angle+Math.PI
  function extend(line,i,prev){
    let a=entry(prev,i)+Math.PI
    while(line.length<260){
      let next=null,best=.17
      for(const {id} of points[i].links){
        const e=edges[id]
        if(e.kind==='cross'||used.has(id))continue
        const score=Math.cos(entry(e,i)-a)
        if(score>best){best=score;next=e}
      }
      if(!next)return
      used.add(next.id)
      if(next.a===i){
        for(let j=1;j<next.line.length;j++)line.push(next.line[j])
        i=next.b
      }else{
        for(let j=next.line.length-2;j>=0;j--)line.push(next.line[j])
        i=next.a
      }
      a=entry(next,i)+Math.PI
    }
  }
  for(const e of edges){
    if(used.has(e.id)||e.kind==='cross')continue
    used.add(e.id)
    const chain=e.line.slice()
    extend(chain,e.b,e)
    chain.reverse()
    extend(chain,e.a,e)
    const line=chain.map(({x,y})=>({x,y})),length=measure(line)
    if(length<13)continue
    const n=Math.floor((length+e.id*17%37)/42)
    if(!n)continue
    const xs=line.map(p=>p.x),ys=line.map(p=>p.y)
    paths.push({line,length,n,id:e.id,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)})
  }
  return paths
}

function clearance(o,p,loop){
  const dx=p.x-o.x,dy=p.y-o.y
  const d=Math.hypot(dx,dy)
  if(d>=o.r+.32)return
  const extra=Math.max(0,d-o.r+.32)
  const r=o.r+extra*extra/1.28
  if(d<1e-6)p.x=o.x+r
  else {p.x=o.x+dx*r/d;p.y=o.y+dy*r/d}
  const prev=loop.at(-1)
  if(!prev||(prev.x-p.x)**2+(prev.y-p.y)**2<.39**2)return
  const x=prev.x-o.x,y=prev.y-o.y
  if(x*x+y*y>(o.r+.32)**2)return
  const start=Math.atan2(y,x),delta=Math.atan2(dy,dx)-start
  const span=Math.atan2(Math.sin(delta),Math.cos(delta)),n=Math.ceil(Math.abs(span)/.24)
  for(let i=1;i<n;i++){
    const a=start+span*i/n
    loop.push({x:o.x+Math.cos(a)*o.r,y:o.y+Math.sin(a)*o.r})
  }
}

export function clearances(g,lens){
  const {points,addresses}=city(g)
  const blocks=sites.map(i=>({x:points[i].x,y:points[i].y,r:2.17}))
  for(const node of [...diners,...addresses]){
    const p=points[node],{u,v,distance}=doorway(g,node,lens)
    blocks.push({x:p.x+(lens.rot?v:u)*distance,y:p.y+(lens.rot?-u:v)*distance,r:.69})
  }
  return blocks
}

// Sample each return walk once, then use distance along it for both gait and motion.
export function circuit(route,blocks,lane=0){
  const {line,length,x0,x1,y0,y1}=route
  const near=blocks.filter(o=>o.x>x0-4&&o.x<x1+4&&o.y>y0-4&&o.y<y1+4)
  const r=.93,turn=Math.PI*r,margin=3.12,d=length-margin*2,total=2*(d+turn)
  const loop=[],p={}
  for(let s=0;s<total;){
    const back=s>d+turn,q=back?s-d-turn:s
    along(line,margin+(back?d-Math.min(d,q):Math.min(d,q)),p)
    const a=p.angle+(back?Math.PI:0)+Math.max(0,q-d)/r
    let width=r,step=q>=d?.19:Math.max(.19,Math.min(1.35,d-q))
    let block=null
    if(lane&&q<d)width=lane+(r-lane)*(1-ease(Math.min(q,d-q)/4))
    for(const o of near){
      if(Math.abs(p.x-o.x)>4||Math.abs(p.y-o.y)>4)continue
      step=.17
      const delta=(p.x-o.x)**2+(p.y-o.y)**2
      if(delta>12)continue
      block=o
      if(!lane&&o.r<1&&delta<9)width=.64+.29*Math.max(0,(Math.sqrt(delta)-1.6)/1.4)
    }
    const point={x:p.x+Math.sin(a)*width,y:p.y-Math.cos(a)*width}
    if(block)clearance(block,point,loop)
    loop.push(point)
    s+=step
  }
  loop.push({x:loop[0].x,y:loop[0].y})
  const size=measure(loop)
  const a=loop[1],b=loop.at(-2)
  loop[0].angle=loop.at(-1).angle=Math.atan2(a.y-b.y,a.x-b.x)
  return {line:loop,length:size}
}

// Marked cycle paths take priority. On shared walks, keep riders inside the pedestrian stream.
export function bikeRoutes(scene,walks){
  const routes=[]
  for(const path of scene.cycles)if(path.length>=23)routes.push({...path,lane:.56})
  const step=routes.length?9:3
  for(const path of walks){
    if(path.length<72||path.id%step!==0)continue
    routes.push({...path,lane:.33})
  }
  for(const [id,path] of routes.entries()){
    path.loop=null;path.id=id+731
    path.n=Math.max(1,Math.round(path.length/(path.lane>.5?84:194)))
  }
  return routes
}
// Use longer travel times through tight curves, but keep the odometer in metres.
export function ride(route,blocks){
  const loop=circuit(route,blocks,route.lane)
  const {line}=loop,clock=new Float64Array(line.length)
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],delta=b.angle-a.angle
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
    clock[i]=clock[i-1]+Math.hypot(b.s-a.s,2.25*turn)
  }
  return {...loop,clock,duration:clock.at(-1)}
}
export function travelled({line,length,clock,duration},t){
  const turns=Math.floor(t/duration),q=t-turns*duration
  let i=0,j=line.length-1
  while(i+1<j){
    const m=(i+j)>>1
    if(clock[m]<=q)i=m
    else j=m
  }
  const f=(q-clock[i])/(clock[j]-clock[i])
  return turns*length+line[i].s+(line[j].s-line[i].s)*f
}
