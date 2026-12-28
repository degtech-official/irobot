import {lanes,zebras,tapers,railway} from './roads.js'
import {curve} from './paint.js'
import primorsky from '../atlas/primorsky.js'
import kurchatov from '../atlas/kurchatov.js'
import arbat from '../atlas/arbat.js'
import vladivostok from '../atlas/vladivostok.js'
import novosibirsk from '../atlas/novosibirsk.js'
import {district,measure} from '../core/city.js'
const cities=[primorsky,kurchatov,arbat,vladivostok,novosibirsk]

export const left=-430,top=-370,tw=2300,th=1524
export function chain(data,n=0){
  const line=[]
  for(let i=n;i<data.length;i+=2)line.push({x:data[i]*.5,y:data[i+1]*.5})
  return line
}
function path(line,closed=false){
  const p=new Path2D()
  p.moveTo(line[0].x,line[0].y)
  for(let i=1;i<line.length;i++)p.lineTo(line[i].x,line[i].y)
  if(closed)p.closePath()
  return p
}
function extent(line){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const {x,y} of line){
    if(x<x0)x0=x
    if(x>x1)x1=x
    if(y<y0)y0=y
    if(y>y1)y1=y
  }
  return {x0,y0,x1,y1}
}
function footprint(data,offset=0){
  const rings=data.slice(offset).map(d=>chain(d)),ring=rings[0]
  const p=path(ring,true)
  for(let n=1;n<rings.length;n++)p.addPath(path(rings[n],true))
  return {rings,ring,p,...extent(ring)}
}
function road(data){
  const line=chain(data,4)
  return {...extent(line),rank:data[0],width:data[1]*.5,lanes:data[2],one:data[3],line,path:path(line),length:measure(line)}
}
const atlas=new WeakMap()
export function layout(area){
  const d=district(area)
  if(atlas.has(d))return atlas.get(d)
  const raw=d.source?.raw??cities[area]
  const roads=raw.roads.map(road)
  const scene={area,labels:raw.labels,streets:roads.filter(r=>r.rank&&r.length>48),roads,
    beach:(raw.beach??[]).map(a=>footprint(a)),cycles:[],
    bus:raw.bus.map(([x,y])=>[x*.5,y*.5]),cross:zebras(roads,raw.cross.map(([x,y,a,w])=>[x*.5,y*.5,a*.01,w*.5])),tapers:tapers(roads),
    houses:raw.houses.map((a,i)=>({...footprint(a,3),floors:a[0],kind:a[1],num:a[2],id:i,rise:Math.min(3.2,.46+a[0]*.2)})),
    fields:raw.field.map(a=>({...footprint(a,1),type:a[0]})),paths:new Path2D(),network:new Path2D(),lights:[],windows:[],walks:[],alleys:[],rails:[],trees:[],cars:[],furniture:[]}
  for(const key of ['park','grass','water','wood','school','parking','paving','play'])
    scene[key]=raw[key].map(item=>footprint(item))
  for(const a of raw.cycles??[]){
    const line=chain(a),length=measure(line)
    if(length>0)scene.cycles.push({...extent(line),line,length,p:curve(line)})
  }
  for(const {line,points} of railway(raw.rails.map(a=>chain(a)))){
    const steel=new Path2D()
    const [a,...rest]=points
    for(const d of [-.76,.76]){
      steel.moveTo(a.x+d*a.nx,a.y+d*a.ny)
      for(const b of rest)steel.lineTo(b.x+d*b.nx,b.y+d*b.ny)
      if(a.x===points.at(-1).x&&a.y===points.at(-1).y)steel.closePath()
    }
    scene.rails.push({...extent(line),line,p:path(line),steel})
  }
  for(const a of raw.paths){
    const line=chain(a),p=curve(line)
    scene.paths.addPath(p);scene.alleys.push({...extent(line),p})
  }
  for(const {line,kind,length,id} of district(area).edges){
    const p=curve(line)
    scene.network.addPath(p);scene.walks.push({...extent(line),p,line,kind,length,id})
  }
  atlas.set(d,scene)
  return scene
}
const parts=['beach','cycles','grass','park','water','wood','school','parking','paving','play','fields','houses','roads','tapers','walks','alleys','rails']
export function section(scene,x,y,w,h){
  const out={area:scene.area,rect:{x,y,w,h},paths:new Path2D(),network:new Path2D(),crossings:new Path2D()}
  const l=x-18,t=y-18,r=x+w+18,b=y+h+18
  const intersects=q=>q.x1>=l&&q.x0<=r&&q.y1>=t&&q.y0<=b
  const near=([x,y])=>x>l&&x<r&&y>t&&y<b
  for(const key of parts)out[key]=scene[key].filter(intersects)
  scene.lanes??=lanes(scene.roads,scene.cross,scene.rails).map(run=>Object.assign(run,extent(run.points)))
  out.lanes=scene.lanes.filter(intersects)
  for(const {p} of out.alleys)out.paths.addPath(p)
  for(const {p,kind} of out.walks)(kind==='cross'?out.crossings:out.network).addPath(p)
  for(const key of ['trees','cross','furniture','cars','lights'])out[key]=scene[key].filter(near)
  return out
}
export function line(c,p,col,width,dash=null){
  if(dash)c.setLineDash(dash)
  c.strokeStyle=col;c.lineWidth=width;c.stroke(p)
  if(dash)c.setLineDash([])
}
export function fill(c,p,col){
  c.fillStyle=col;c.fill(p,'evenodd')
}
export function layer(c,items,col,outline,width){
  for(const {p} of items){
    if(outline)line(c,p,outline,width)
    fill(c,p,col)
  }
}
export function bounds(ring){
  let x=0,y=0,u=1,v=0,w=0
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy
    if(d>w){w=d;x=a.x;y=a.y;u=dx/Math.sqrt(w);v=dy/Math.sqrt(w)}
  }
  if(u<0){u=-u;v=-v}
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const p of ring){
    const dx=p.x-x,dy=p.y-y,i=dx*u+dy*v,j=dy*u-dx*v
    l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)
  }
  const i=(l+r)/2,j=(t+b)/2
  return {x:x+i*u-j*v,y:y+i*v+j*u,w:r-l,h:b-t,a:Math.atan2(v,u)}
}
