import {face} from '../i18n/font.js'
import {placeName} from '../i18n/places.js'
import {contains} from '../geo/geometry.js'
import {vehicle,headlights} from './vehicles.js'
import {city,along} from '../core/city.js'
import {trot,follow} from './companions.js'
import {shore} from './shore.js'
import {person} from './people.js'
import {cyclist} from './cycling.js'
import {paths,clearances,circuit,bikeRoutes,ride,travelled} from './sidewalk.js'
import {HZ,PERIOD} from '../core/shifts.js'
import {calendar} from '../core/seasons.js'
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
  c.font='580 12px '+face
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
  for(const [x,y,a,raw,kind] of scene.labels??names[scene.area]){
    if(!near(x,y,135/k)||kind===2&&k<1.35||kind===3&&k<1.04)continue
    const str=placeName(raw)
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
        cars.push({s,travel:s,yaw:0,roll:0,bus,wagon:j%4===2,offset:((n-1)*.5-lane)*width/n*dir,color:bus?'#5ea1ae':colors[Math.floor(rand()*colors.length)],v:18})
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
      const prev=car.angle,ds=dt*car.v
      car.s=(car.s+ds)%length
      along(line,dir>0?car.s:length-car.s,car)
      // Account for the lane offset on bends. A wrap is hidden by the fade at either end.
      let turn=prev==null||car.s<ds?0:car.angle-prev
      if(turn>Math.PI)turn-=TAU
      if(turn< -Math.PI)turn+=TAU
      car.yaw+=turn
      const moved=Math.max(0,ds-dir*car.offset*turn)
      car.travel+=moved
      car.roll=moved?Math.max(moved,car.roll*Math.exp(-dt*7)):0
      car.x-=car.offset*Math.sin(car.angle);car.y+=car.offset*Math.cos(car.angle)
      if(!near(car.x,car.y,car.bus?(night?22:9):(night?17:4)))continue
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
function stepAround(p,drift){
  const u=Math.cos(p.angle),v=Math.sin(p.angle)
  const dx=drift.x-p.x,dy=drift.y-p.y,d=dx*u+dy*v,b=dx*v-dy*u
  if(Math.abs(d)>4.4||Math.abs(b)>2.17)return
  const side=b<0?-1:1,offset=side*(2.17-Math.abs(b)),t=d/4.4
  const w=offset*(1-t*t)**2
  p.x-=w*v;p.y+=w*u
  p.angle+=Math.atan(offset*t*(1-t*t)/1.1)
}
function walkers(c,g,scene,t,k,near,bounds,lens,greet,defer){
  if(k<1.6)return
  const cal=calendar(g)
  if(cal?.beach)shore(c,scene.spots,t,k,near,lens)
  const walks=scene.footpaths??=paths(city(g))
  const bikes=scene.bikePaths??=bikeRoutes(scene,walks)
  if(walks.rot!==lens.rot){
    walks.rot=lens.rot
    walks.blocks=clearances(g,lens)
    for(const route of walks)route.loop=null
    for(const route of bikes)route.loop=null
  }
  const block=g.driftUntil&&scene.walks[g.closed],drift=block&&along(block.line,block.length*.5)
  const p={}, {x,y,w,h}=bounds
  for(const route of bikes){
    if(route.x0>x+w+4||route.x1<x-4||route.y0>y+h+4||route.y1<y-4)continue
    const {id,n}=route
    const loop=route.loop??=ride(route,walks.blocks)
    const speed=(3.91+id%7*.159)*(cal?.snow?.63:g.rain?.78:1)
    for(let i=0;i<n;i++){
      const actor=id*31+i
      if(k<3.6&&actor%3||cal?.snow&&actor%3===1)continue
      const clock=t*speed+(i+(id*47%61)/61)*loop.duration/n
      const distance=travelled(loop,clock)
      along(loop.line,distance%loop.length,p)
      if(!near(p.x,p.y,4))continue
      if(drift)stepAround(p,drift)
      const angle=p.angle+lens.turn
      if(defer){
        defer(p,()=>cyclist(c,angle,actor,distance,k,lens,cal))
        continue
      }
      at(c,p.x,p.y,-lens.turn)
      c.scale(1/k,1/lens.ky)
      cyclist(c,angle,actor,distance,Math.max(3,k),lens,cal)
      c.restore()
    }
  }
  for(const route of walks){
    if(route.x0>x+w+4||route.x1<x-4||route.y0>y+h+4||route.y1<y-4)continue
    const {id,n}=route
    const {line,length}=route.loop??=circuit(route,walks.blocks)
    const speed=1.09+id%7*.078
    for(let i=0;i<n;i++){
      const actor=id*31+i
      if(k<3.6&&actor%3)continue
      const s=(t*speed+(i+(id*47%61)/61)*length/n)%length
      along(line,s,p)
      if(!near(p.x,p.y,4))continue
      if(drift&&Math.abs(drift.x-p.x)<5&&Math.abs(drift.y-p.y)<5)stepAround(p,drift)
      let pet
      if(actor%7===3){
        pet=trot(t*speed,line,length,s,actor,t)
        if(drift)stepAround(pet,drift)
        follow(p,pet,lens)
        if(greet&&k>22)pet.joy=greet(actor,p,pet)
      }
      const phase=t*TAU*speed/1.39+actor,angle=p.angle+lens.turn
      if(defer){
        defer(p,()=>person(c,0,0,angle,actor,phase,g.rain,k,lens,false,0,cal,0,pet))
        continue
      }
      at(c,p.x,p.y,-lens.turn)
      c.scale(1/k,1/lens.ky)
      person(c,0,0,angle,actor,phase,g.rain,Math.max(3,k),lens,false,0,cal,0,pet)
      c.restore()
    }
  }
}
const sunset={summer:2.08,autumn:1.75,winter:1.5,spring:1.95}
export function nightfall(g){
  const season=calendar(g)?.season
  return clamp((g.tick/HZ-(sunset[season]??1.87)*PERIOD)/PERIOD,0,1)*(g.mode===4||season==='winter'?1:.8)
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
function weather(c,dim,rain,scene,k,near,lens){
  if(rain){c.fillStyle='#3b57782d';c.fillRect(left,top,tw,th)}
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
// Precipitation stays vertical when the district turns on a phone.
export function sky(c,g,t,k,w,h){
  if(motion.matches)return
  const cal=calendar(g),season=cal?.style??cal?.season,snow=cal?.snow
  const leaves=season==='autumn',petals=season==='spring'
  const wind=clamp(k*.03,0,1)
  if(g.rain){
    c.strokeStyle='#e2f5ff88';c.lineWidth=1.05
    c.beginPath()
    for(let i=1;i<=Math.min(350,Math.ceil(w*h/5140));i++){
      const x=(i*754.79+w+40-t*74%(w+40))%(w+40)-20,y=(i*123.7+(390+i%7*32)*t)%(h+40)-20
      c.moveTo(x,y);c.lineTo(x-1.6,y+8+i%9)
    }
    c.stroke()
  }
  if(!snow&&(!(leaves||petals)||k<3))return
  const count=Math.ceil(Math.min(1.9e6,w*h)/(snow?6250:51500)*(1+wind*.66))
  c.save()
  const rand=rng(874),size=snow?1.26:leaves?4.6:2.6
  for(let i=0;i<count;i++){
    const z=.42+rand(),a=t*(.88+rand())+i
    const x=(rand()*(w+80)+t*19*z)%(w+80)-40+Math.sin(a)*16
    const y=(rand()*(h+20)+t*z*(snow?42:36))%(h+20)-10
    const r=size*(.87+wind*.63)*z
    if(snow){
      const high=z>1.16
      if(high)dot(c,x+.26,y+.52,r*1.41,'#3b719815')
      dot(c,x,y,r,high?'#fffefff1':'#ffffffae')
    }else{
      c.beginPath()
      c.ellipse(x,y,r,r*(.31+.28*Math.sin(a)),a,0,TAU)
      c.fillStyle=petals?(i%2?'#fff5fbcc':'#fbacbbcc'):(i%2?'#da7838bb':'#ffb92edb')
      c.fill()
    }
  }
  c.restore()
}
export function ambience(){
  const beams=[]
  let current,lanes,prev,time
  return (c,g,k,rot,frame,poses,box,watch,masks=[],lens,greet,defer)=>{
    const scene=layout(g.area)
    if(g!==current){current=g;lanes=fleet(scene);prev=frame;time=frame/HZ}
    const dt=clamp((frame-prev)/HZ*(watch?48:2.7),0,.15)
    prev=frame;time+=dt
    const near=(x,y,r)=>x+r>box.x&&x-r<box.x+box.w&&y+r>box.y&&y-r<box.y+box.h
    const dim=nightfall(g)
    beams.length=0
    traffic(c,lanes,g,dt,dim>.46,k,near,poses,beams,lens)
    if(!watch||k>=8)walkers(c,g,scene,time,k,near,box,lens,greet,defer)
    weather(c,dim,g.rain,scene,k,near,lens)
    if(beams.length)headlights(c,beams,k,clamp((dim-.46)*2.65,0,1),lens,g.rain)
    typography(c,g,scene,k,rot,dim>.48,near,box,masks)
  }
}
