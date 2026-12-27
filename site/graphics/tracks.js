import {city,along,start,diners} from '../core/city.js'
import {routes,other,trace} from '../core/map.js'
import {clamp,at,dot,box,poly,motion} from './paint.js'
import {red,white,ink,green} from './symbols.js'

function append(p,e,at,s=0){
  if(e.a===at){
    for(let i=1;i<e.line.length;i++){
      const q=e.line[i]
      if(q.s>s)p.lineTo(q.x,q.y)
    }
  }else{
    for(let i=e.line.length-2;i>=0;i--){
      const q=e.line[i]
      if(q.s<e.length-s)p.lineTo(q.x,q.y)
    }
  }
}
function extend(edges,path,from,lane){
  for(const id of lane){
    append(path,edges[id],from)
    from=other(edges[id],from)
  }
}
function stroke(c,path,col,w,dash,offset=0){
  if(dash){c.setLineDash(dash);c.lineDashOffset=offset}
  c.strokeStyle=col;c.lineWidth=w;c.stroke(path)
  if(dash){c.setLineDash([]);c.lineDashOffset=0}
}
function delivery(c,points,net,r,o,fade,q,t,poses,k){
  const {edges}=net
  const path=new Path2D()
  let from=r?.at??o.from
  const p=r?poses[r.n]:points[from]
  path.moveTo(p.x,p.y)
  if(r)from=p.at
  if(r&&p.edge>=0){append(path,edges[p.edge],from,p.progress);from=other(edges[p.edge],from)}
  if(r)extend(edges,path,from,net.path(from,r.goal))
  if(o&&(!r||r.mode==='pickup'))extend(edges,path,o.from,net.path(o.from,o.to))
  const boost=o?.boost
  c.globalAlpha=fade
  if(k>12){
    const width=clamp(2.5/k,.045,.16)
    stroke(c,path,boost?green:o?red:ink,width,[.21,.36],-(t*.68%.57));return
  }
  stroke(c,path,white,5.6*q)
  stroke(c,path,boost?green:o?red:ink,3.8*q,[3*q,7*q],-(t*19%10)*q)
}
function orders(c,g,focus,q,t,poses,k){
  const {points}=city(g),net=routes(g),busy=g.orders.length>7
  c.save()
  for(const o of g.orders){
    const r=g.robots[o.bot-1]
    const seen=focus&&(focus.type==='bot'?o.bot===focus.id:focus.type==='order'?o.id===focus.id:focus.type==='shop'?o.from===focus.id:r?.home===focus.id)
    if(!seen&&(focus||busy&&!o.star&&!o.boost))continue
    delivery(c,points,net,r,o,seen?1:busy?.54:.84,q,t,poses,k)
  }
  if(focus?.type==='bot'){
    const r=g.robots[focus.id-1]
    if(r?.mode==='return')delivery(c,points,net,r,null,.82,q,t,poses,k)
  }
  c.restore()
}
const paths=new WeakMap()
function linePath({points,edges},track){
  let p=paths.get(track.lane)
  if(!p){
    const a=points[track.from]
    p=new Path2D();p.moveTo(a.x,a.y)
    extend(edges,p,track.from,track.lane)
    paths.set(track.lane,p)
  }
  return p
}
const borders=new WeakMap()
function laneBorders(map,track){
  let pair=borders.get(track.lane)
  if(pair)return pair
  const path=[]
  let from=track.from
  for(const id of track.lane){
    const e=map.edges[id],line=e.line
    for(let i=0;i<line.length-1;i++)path.push(line[e.a===from?i:line.length-1-i])
    from=other(e,from)
  }
  path.push(map.points[from])
  pair=new Path2D()
  for(const dir of [-1,1]){
    let ux,uy
    for(let i=0;i<path.length;i++){
      const p=path[i],next=path[i+1]
      const d=next?Math.hypot(next.x-p.x,next.y-p.y):0
      const x=d?(next.x-p.x)/d:ux,y=d?(next.y-p.y)/d:uy
      ux??=x;uy??=y
      const w=dir*.65/Math.max(.58,1+x*ux+y*uy)
      const a=p.x-w*(y+uy),b=p.y+w*(x+ux)
      if(i)pair.lineTo(a,b)
      else pair.moveTo(a,b)
      ux=x;uy=y
    }
  }
  borders.set(track.lane,pair)
  return pair
}
function express(c,map,track,q,t,k,ghost=false,color=red){
  const {points}=map,p=linePath(map,track)
  if(k>10&&!ghost){
    stroke(c,p,color+'1c',1.31)
    stroke(c,laneBorders(map,track),color+'a6',clamp(1.7/k,.031,.12))
    return
  }
  stroke(c,p,'#631c303f',14*q)
  stroke(c,p,white,12*q)
  stroke(c,p,ghost?'#fe4252':color,8.5*q)
  stroke(c,p,'#ffffffcd',2.7*q,[8*q,21*q],-(t*38%30)*q)
  for(const i of [track.from,track.to]){
    const a=points[i]
    dot(c,a.x,a.y,9*q,white,color,4*q)
    dot(c,a.x,a.y,3*q,color)
  }
}
function barrier(c,e,q,k,rot){
  const p=along(e.line,e.length*.5)
  for(const s of [.19,.81]){
    const a=along(e.line,e.length*s)
    at(c,a.x,a.y,a.angle)
    const z=clamp(1/k,.086,.4)
    c.scale(z,z);box(c,-4,-18,8,36,2,white,ink,1)
    for(let y=-13;y<18;y+=10)poly(c,[-3.8,y,3.8,y-4,3.8,y+1,-3.8,y+5],red)
    c.restore()
  }
  dot(c,p.x,p.y,15*q,red,white,3*q)
  at(c,p.x,p.y,rot?-Math.PI/2:0)
  box(c,-9*q,-2.6*q,18*q,5.2*q,1.8*q,white);c.restore()
}
const sample=trace({area:0,closed:-1,range:580},start,diners[0])
function guide(c,map,q,t){
  const {edges}=map
  const s=motion.matches?1:clamp((t%2.6-.42)/1.45,0,1)
  const p=linePath(map,sample),length=sample.length
  stroke(c,p,white,10*q)
  stroke(c,p,red,4.4*q,[5*q,10*q])
  if(!s)return
  stroke(c,p,red,8*q,[length*s,length+5])
  let at=sample.from,d=length*s
  for(const id of sample.lane){
    const e=edges[id]
    if(d<=e.length+.001){
      const a=along(e.line,e.a===at?d:e.length-d)
      dot(c,a.x,a.y,14*q,'#ffffffe6',red,2*q)
      dot(c,a.x,a.y,6*q,red)
      return
    }
    at=other(edges[id],at);d-=e.length
  }
}
export function tracks(c,g,ui,focus,k,t,poses,rot){
  const map=city(g),{points,edges}=map,q=clamp(k**.2*.73,.55,1.08)/k
  if(g.closed>=0)barrier(c,edges[g.closed],q,k,rot)
  const drawing=ui.tool==='line'
  if(!drawing&&!ui.guide)orders(c,g,focus,q,t,poses,k)
  const second='#4651ce'
  if(g.reserve)express(c,map,g.reserve,q,t,k,false,second)
  if(g.lane.length){
    c.globalAlpha=ui.preview&&!ui.keep ? .28 : 1
    express(c,map,g,q,t,k,false,ui.keep?second:red)
    c.globalAlpha=1
  }
  if(ui.guide&&!drawing)guide(c,map,q,t)
  if(!drawing)return
  const dots=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],on=i===ui.source||i===ui.target
    if(!on&&dots.some(d=>(d.x-p.x)**2+(d.y-p.y)**2<(26*q)**2))continue
    dots.push(p)
    dot(c,p.x,p.y,(on?9:3.2)*q,on?red:white,on?white:'#565b72b5',(on?3:1.4)*q)
  }
  if(ui.preview)express(c,map,ui.preview,q,t,k,true)
}
