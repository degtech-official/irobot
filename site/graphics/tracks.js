import {city,along,start} from '../core/city.js'
import {routes,other,trace} from '../core/map.js'
import {clamp,at,dot,box,poly,motion,curve,TAU} from './paint.js'
import {red,white,ink,green,violet} from './symbols.js'

function append(p,e,at,s=0){
  if(e.a===at){
    for(let i=1;i<e.line.length;i++){
      const q=e.line[i]
      if(q.s>s)p.push(q)
    }
  }else{
    for(let i=e.line.length-2;i>=0;i--){
      const q=e.line[i]
      if(q.s<e.length-s)p.push(q)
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
  let from=r?.at??o.from
  const p=r?poses[r.n]:points[from]
  const steps=[p]
  if(r)from=p.at
  if(r&&p.edge>=0){append(steps,edges[p.edge],from,p.progress);from=other(edges[p.edge],from)}
  if(r)extend(edges,steps,from,net.path(from,r.goal))
  const boost=o?.boost
  if(o&&(!r||r.mode==='pickup')){
    const next=[points[o.from]]
    extend(edges,next,o.from,net.path(o.from,o.to))
    if(r&&steps.length>1){
      c.globalAlpha=fade*.78
      const leg=curve(next),ink=boost?green:red
      if(k>12)stroke(c,leg,ink,clamp(2/k,.038,.12),[.14,.36])
      else{
        stroke(c,leg,white,5.1*q)
        stroke(c,leg,ink,3.35*q,[2*q,7*q])
      }
    }else steps.push(...next.slice(1))
  }
  const path=curve(steps)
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
    const steps=[points[track.from]]
    extend(edges,steps,track.from,track.lane)
    p=curve(steps)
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
    const border=[]
    let ux,uy
    for(let i=0;i<path.length;i++){
      const p=path[i],next=path[i+1]
      const d=next?Math.hypot(next.x-p.x,next.y-p.y):0
      const x=d?(next.x-p.x)/d:ux,y=d?(next.y-p.y)/d:uy
      ux??=x;uy??=y
      const w=dir*.65/Math.max(.58,1+x*ux+y*uy)
      const a=p.x-w*(y+uy),b=p.y+w*(x+ux)
      border.push({x:a,y:b})
      ux=x;uy=y
    }
    pair.addPath(curve(border,.8))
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
  stroke(c,p,'#ffffffcd',2.7*q,[8*q,21*q],-(t*38%29)*q)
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
let sample
function guide(c,map,q,t,g){
  sample??=trace(g,start,g.waves[0].from)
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
const guides=new WeakMap()
function anchors(c,points,q){
  let grid=guides.get(points)
  if(grid?.q!==q){
    const step=26*q,cells=new Map(),path=new Path2D()
    outer:for(const p of points){
      const x=Math.floor(p.x/step),y=Math.floor(p.y/step)
      for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
        const a=cells.get(i+j*32768)
        if(a)for(const d of a)if((d.x-p.x)**2+(d.y-p.y)**2<step*step)continue outer
      }
      const key=x+y*32768,cell=cells.get(key)
      if(cell)cell.push(p)
      else cells.set(key,[p])
      path.moveTo(p.x+3.2*q,p.y)
      path.arc(p.x,p.y,3.2*q,0,TAU)
    }
    grid={q,path}
    guides.set(points,grid)
  }
  c.fillStyle=white;c.fill(grid.path)
  stroke(c,grid.path,'#565b72b5',1.4*q)
}
export function tracks(c,g,ui,focus,k,t,poses,rot){
  const map=city(g),{points,edges}=map,q=clamp(k**.2*.73,.55,1.08)/k
  if(g.closed>=0&&!g.driftUntil)barrier(c,edges[g.closed],q,k,rot)
  if(ui.tool==='build'){
    const a=focus?.type==='site'&&ui.approaches[focus.id]
    if(a){
      const road=linePath(map,a)
      stroke(c,road,white,7*q)
      stroke(c,road,violet,4*q,[5*q,7*q],-(t*18%12)*q)
      dot(c,points[a.to].x,points[a.to].y,11*q,white,violet,3*q)
    }
    return
  }
  const drawing=ui.tool==='line'
  if(!drawing&&!ui.guide)orders(c,g,focus,q,t,poses,k)
  const second='#4651ce'
  if(g.reserve)express(c,map,g.reserve,q,t,k,false,second)
  if(g.lane.length){
    c.globalAlpha=ui.preview&&!ui.keep ? .28 : 1
    express(c,map,g,q,t,k,false,ui.keep?second:red)
    c.globalAlpha=1
  }
  if(ui.guide&&!drawing)guide(c,map,q,t,g)
  if(!drawing)return
  anchors(c,points,q)
  for(const id of [ui.source,ui.target]){
    const p=points[id]
    if(p)dot(c,p.x,p.y,9*q,red,white,3*q)
  }
  if(ui.preview)express(c,map,ui.preview,q,t,k,true)
}
