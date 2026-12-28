import {contains} from '../geo/geometry.js'
import {vehicle,headlights} from './vehicles.js'
import {city,along,measure} from '../core/city.js'
import {person} from './people.js'
import {HZ} from '../core/shifts.js'
import {layout,bounds,left,top,tw,th} from './layout.js'
import {at,dot,seg,TAU,clamp,rng,motion} from './paint.js'

const colors=['#f9f8f2','#222c38','#666e74','#f1b645','#daddde','#b85549','#788a92','#b7b2ac','#fcf8f1']
const names=[
  [[346,547,1.04,'Комендантский пр.'],[441,219,-.52,'Долгоозёрная ул.'],[792,302,1.05,'пр. Королёва'],[1130,399,-.12,'Долгое озеро',1],[624,368,.24,'Ольховая ул.',2],[1350,521,-1.31,'ул. Маршала Новикова',2],[1121,683,.22,'пр. Королёва',2],[306,172,-.51,'сквер Генерала Селезнёва',3]],
  [[382,140,-.007,'Комсомольский пр.'],[1089,136,-.007,'Комсомольский пр.'],[711,388,1.563,'ул. Молодогвардейцев'],[345,749,-.005,'пр. Победы'],[1090,747,-.005,'пр. Победы'],[814,348,0,'Парк Курчатовского района',3],[38,304,1.57,'ул. Ворошилова',2]]
]
function type(c,str,x,y,theta,size,fill,rim,rot){
  const flip=Math.cos(theta+(rot?Math.PI/2:0))<-.00001
  at(c,x,y,flip?theta-Math.PI:theta)
  c.scale(size/12,size/12)
  c.lineWidth=3.15;c.strokeStyle=rim;c.strokeText(str,0,0)
  c.fillStyle=fill;c.fillText(str,0,0)
  c.restore()
}
const anchors=[[0,0],[-.27,0],[.27,0],[0,-.28],[0,.28],[-.29,-.29],[.29,.29],[.29,-.29],[-.29,.29]]
function number(c,h){
  const {x,y,a,w,h:d}=h.bounds??=bounds(h.ring)
  const u=Math.cos(a),v=Math.sin(a),l=c.measureText(h.num).width/12+.35
  for(const [i,j] of anchors){
    const p=x+u*w*i-v*d*j,q=y+v*w*i+u*d*j
    if(!contains(h.rings,{x:p,y:q}))continue
    for(const size of [4.8,3.3,2.1,1.35,1]){
      const r=size*l/2,s=size*.58
      let fits=true
      test:for(const dx of [-r,0,r])for(const dy of [-s,s]){
        if(!contains(h.rings,{x:p+u*dx-v*dy,y:q+v*dx+u*dy})){fits=false;break test}
      }
      if(fits)return {x:p,y:q,a,l,size}
    }
  }
  return false
}
function typography(c,g,scene,k,rot,night,near,box,masks){
  if(k<.32||k>17)return
  c.save()
  c.textAlign='center';c.textBaseline='middle'
  c.font='580 12px Golos, sans-serif'
  c.globalAlpha=clamp((k-.31)*3,.62,.94)
  const sz=clamp((k<.55?9.5:11.6)/k,1,25)
  const taken=masks.map(({x,y,rx,ry})=>rot?
    {x:box.x+y/k,y:box.y+box.h-x/k,r:ry/k,t:rx/k}:
    {x:box.x+x/k,y:box.y+y/k,r:rx/k,t:ry/k})
  const {points}=city(g),pad=clamp(23*k**.28,17,34)/k
  function avoid(id){
    const {x,y}=points[id]
    if(near(x,y,pad))taken.push({x,y,r:pad,t:pad})
  }
  for(const id of g.bases)avoid(id)
  for(const id of g.diners)avoid(id)
  for(const o of g.orders)avoid(o.to)
  const space=(x,y,a,w,h)=>{
    const u=Math.abs(Math.cos(a)),v=Math.abs(Math.sin(a)),r=(u*w+v*h)/2+2.7/k,t=(v*w+u*h)/2+2.7/k
    if(x-r<box.x||y-t<box.y||x+r>box.x+box.w||y+t>box.y+box.h)return false
    for(const b of taken)if(Math.abs(x-b.x)<r+b.r&&Math.abs(y-b.y)<t+b.t)return false
    taken.push({x,y,r,t})
    return true
  }
  for(const [x,y,a,str,kind] of scene.labels??names[scene.area]){
    if(!near(x,y,135/k)||kind===2&&k<1.35||kind===3&&k<1.04)continue
    const light=kind===1?'#32687d':kind===3?'#3d6742':'#464d59'
    const s=sz*(kind===1?1.32:kind===3?.9:1)
    if(!space(x,y,a,s*c.measureText(str).width/12,s))continue
    type(c,str,x,y,a,s,night?'#f3eddd':light,night?'#273657b5':kind===1?'#d8f6ff96':'#fafdfade',rot)
  }
  if(k>2.4){
    c.globalAlpha=clamp((k-2.4)*1.2,0,.81)
    const m=clamp(11.5/k,.95,6)
    for(const h of scene.houses){
      if(!h.num||!near((h.x0+h.x1)/2,(h.y0+h.y1)/2,Math.max(h.x1-h.x0,h.y1-h.y0)/2+3))continue
      const p=h.tag??=number(c,h)
      if(!p||m>p.size*1.14)continue
      const s=Math.min(m,p.size),y=p.y-(k>=5.4?Math.min(h.rise,k>=17?.36:1.14):h.rise)
      if(near(p.x,y,s*p.l)&&space(p.x,y,p.a,s*p.l,s))type(c,h.num,p.x,y,p.a,s,night?'#e4e6f4':'#666b6e',night?'#1121419c':'#f9f9f9e3',rot)
    }
  }
  c.restore()
}
function fleet(scene){
  const lanes=[],rand=rng(738)
  for(const {line,length,width,lanes:n,one,rank} of scene.streets){
    if(length<112||n<1||length<250&&rank===1&&rand()>.42)continue
    for(const dir of one||n===1?[1]:[1,-1]){
      const cars=[],count=Math.max(1,Math.floor(length/(rank===1?173:122)))
      for(let j=0;j<count;j++){
        const lane=one?Math.floor(rand()*n):Math.floor(rand()*Math.floor(n/2))
        const s=(j+rand()*.63)*length/count
        const bus=width>6&&length>300&&j%13===0&&lane===0
        cars.push({s,bus,wagon:j%4===2,offset:((n-1)*.5-lane)*width/n*dir,color:bus?'#5ea1ae':colors[Math.floor(rand()*colors.length)],v:18})
      }
      lanes.push({line,length,cars,dir,speed:rank===2?14.5:9.5})
    }
  }
  return lanes
}
function traffic(c,lanes,g,dt,night,k,near,poses,beams,lens){
  const {edges}=city(g),zebras=[]
  for(const r of g.robots){
    const p=poses[r.n]
    if(p.edge>=0&&edges[p.edge].kind==='cross')zebras.push(p)
  }
  for(const {cars,line,length,dir,speed} of lanes){
    for(let i=0;i<cars.length;i++){
      const car=cars[i],next=cars[(i+1)%cars.length]
      const space=car===next?Infinity:(next.s+length-car.s)%length-(car.bus?8:4)-(next.bus?6:3)
      let v=Math.min(speed,Math.max(0,space*1.6))
      if(v&&zebras.length&&car.angle!=null){
        const dx=Math.cos(car.angle)*dir,dy=Math.sin(car.angle)*dir
        for(const z of zebras){
          const x=z.x-car.x,y=z.y-car.y,d=x*dx+y*dy
          if(d>0&&d<28&&Math.abs(x*dy-y*dx)<12)v=Math.min(v,Math.max(0,(d-(car.bus?11:8))*2.2))
        }
      }
      car.v=Math.min(v,car.v+dt*12)
      car.s=(car.s+dt*car.v)%length
      along(line,dir>0?car.s:length-car.s,car)
      car.x-=car.offset*Math.sin(car.angle);car.y+=car.offset*Math.cos(car.angle)
      if(!near(car.x,car.y,18))continue
      const s=Math.min(car.s,length-car.s)-(car.bus?5.8:2.29)
      if(s<=0)continue
      car.alpha=Math.min(1,s/11)
      if(car.alpha<1)c.globalAlpha=car.alpha
      vehicle(c,car,night,dir,k,lens)
      if(night){car.dir=dir;beams.push(car)}
      if(car.alpha<1)c.globalAlpha=1
    }
  }
}
function paths({points,edges}){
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
function walkers(c,g,scene,t,k,near,bounds,lens,poses){
  if(k<1.6)return
  const walks=scene.footpaths??=paths(city(g))
  const r=.93,turn=Math.PI*r,p={}
  const {x,y,w,h}=bounds
  for(const route of walks){
    if(route.x0>x+w+4||route.x1<x-4||route.y0>y+h+4||route.y1<y-4)continue
    const {id,n,length,line}=route,d=length-4,total=2*(d+turn)
    const speed=1.09+id%7*.078
    for(let i=0;i<n;i++){
      const actor=id*31+i
      if(k<3.6&&actor%3)continue
      const s=(t*speed+(i+(id*47%61)/61)*total/n)%total
      const back=s>d+turn,q=back?s-d-turn:s
      along(line,2+(back?d-Math.min(d,q):Math.min(d,q)),p)
      if(!near(p.x,p.y,4))continue
      const a=p.angle+(back?Math.PI:0)+Math.max(0,q-d)/r
      const px=p.x+Math.sin(a)*r,py=p.y-Math.cos(a)*r
      if(k>=13&&poses.some(o=>o&&o.parked&&Math.abs(o.x-px)<.82&&Math.abs(o.y-py)<.82))continue
      at(c,px,py,-lens.turn)
      c.scale(1/k,1/lens.ky)
      const phase=t*TAU*speed/1.39+actor
      person(c,0,0,a+lens.turn,actor,phase,g.rain,Math.max(3,k),lens)
      c.restore()
    }
  }
}
const blue='#0c2962aa'
function lights(c,scene,k,near,lens){
  for(const [x,y,a] of scene.lights){
    if(near&&!near(x,y,18))continue
    const glow=c.createRadialGradient(x,y,0,x,y,18)
    glow.addColorStop(0,'#ffe4a888');glow.addColorStop(.24,'#ffe49745');glow.addColorStop(1,'#ffd28900')
    dot(c,x,y,18,glow)
    const r=clamp(1.05/k,.14,1.05)
    if(k>=17){
      const x1=x+Math.sin(a)-(lens.rot?4.83*lens.slope:0),y1=y-Math.cos(a)-(lens.rot?0:4.83*lens.slope)
      dot(c,x1,y1,.166,'#fff5cd');continue
    }
    if(k>8){
      dot(c,x,y,.245,'#3b434f')
      dot(c,x,y,.18,'#ffb96a')
    }
    dot(c,x,y,r,'#fff6ca')
  }
  if(k>=17&&scene.lit){c.fillStyle='#ffe0a6df';c.fill(scene.lit);return}
  for(const [x,y,u,v,rise] of scene.windows){
    if(near&&!near(x,y,4))continue
    const h=k<5.4?rise:Math.min(rise,k<17?1.14:.36),p=y-h*.54
    seg(c,x,p,x+u,p+v,'#ffe0a6e0',Math.max(h*.31,.81/k))
  }
}
function dusk(scene){
  const pic=document.createElement('canvas')
  pic.width=tw;pic.height=th
  const c=pic.getContext('2d')
  c.translate(-left,-top)
  c.fillStyle=blue;c.fillRect(left,top,tw,th)
  lights(c,scene,1)
  return pic
}
function weather(c,dim,t,rain,scene,k,box,near,lens){
  if(rain){
    c.fillStyle='#3b57782d';c.fillRect(left,top,tw,th)
    if(!motion.matches){
      c.strokeStyle='#e2f5ff7f';c.lineWidth=1.05/k
      const w=box.w*k+50,h=box.h*k+50
      c.beginPath()
      for(let j=1;j<=Math.min(350,Math.ceil(w*h/5140));j++){
        const x=box.x+((j*754.79+w-t*74%w)%w-25)/k,y=box.y+((j*123.7+(390+j%7*32)*t)%h-25)/k
        c.moveTo(x,y);c.lineTo(x-1.6/k,y+(8+j%9)/k)
      }
      c.stroke()
    }
  }
  if(dim<=0)return
  c.save()
  c.globalAlpha=clamp(1.7*dim*(1-dim),0,.38)
  c.fillStyle='#f6aa5e96';c.fillRect(left,top,tw,th)
  c.globalAlpha=dim
  if(k<2.1){
    scene.dusk??=dusk(scene)
    c.drawImage(scene.dusk,left,top)
  }else{
    c.fillStyle=blue;c.fillRect(left,top,tw,th)
    lights(c,scene,k,near,lens)
  }
  c.restore()
}
export function ambience(){
  const beams=[]
  let current,lanes,prev,time
  return (c,g,k,rot,frame,poses,box,watch,masks=[],lens)=>{
    const scene=layout(g.area)
    if(g!==current){current=g;lanes=fleet(scene);prev=frame;time=frame/HZ}
    const dt=motion.matches?0:clamp((frame-prev)/HZ*(watch?48:2.7),0,.15)
    prev=frame;time+=dt
    const near=(x,y,r)=>x+r>box.x&&x-r<box.x+box.w&&y+r>box.y&&y-r<box.y+box.h
    const dim=clamp((g.tick/HZ-43)/24,0,1)*(g.mode===4?1:.8)
    beams.length=0
    traffic(c,lanes,g,dt,dim>.46,k,near,poses,beams,lens)
    walkers(c,g,scene,time,k,near,box,lens,poses)
    weather(c,dim,time,g.rain,scene,k,box,near,lens)
    if(beams.length)headlights(c,beams,k,clamp((dim-.46)*2.65,0,1),lens,g.rain)
    typography(c,g,scene,k,rot,dim>.48,near,box,masks)
  }
}
