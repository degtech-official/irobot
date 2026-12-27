import primorsky from '../atlas/primorsky.js'
import kurchatov from '../atlas/kurchatov.js'
import {district,measure} from '../core/city.js'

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
function footprint(data,offset=0){
  const ring=chain(data[offset])
  const p=path(ring,true)
  for(let n=offset+1;n<data.length;n++)p.addPath(path(chain(data[n]),true))
  return {ring,p}
}
function road(data){
  const line=chain(data,4)
  return {rank:data[0],width:data[1]*.5,lanes:data[2],one:data[3],line,path:path(line),length:measure(line)}
}
const atlas=[]
export function layout(area){
  if(atlas[area])return atlas[area]
  const raw=area?kurchatov:primorsky
  const scene={area,streets:raw.streets.map(road),roads:raw.roads.map(road),
    bus:raw.bus.map(([x,y])=>[x*.5,y*.5]),cross:raw.cross.map(([x,y,a,w])=>[x*.5,y*.5,a*.01,w*.5]),
    houses:raw.houses.map(a=>({...footprint(a,3),floors:a[0],kind:a[1],num:a[2]})),
    fields:raw.field.map(a=>({...footprint(a,1),type:a[0]})),paths:new Path2D(),network:new Path2D(),lights:[],windows:[]}
  for(const key of ['park','grass','water','wood','school','parking','paving','play'])
    scene[key]=raw[key].map(item=>footprint(item))
  for(const a of raw.paths)scene.paths.addPath(path(chain(a)))
  for(const {line} of district(area).edges)scene.network.addPath(path(line))
  return atlas[area]=scene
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
