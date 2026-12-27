import {city,along,len} from '../core/city.js'
import {HZ} from '../core/shifts.js'
import {layout,bounds,left,top,tw,th} from './layout.js'
import {at,dot,poly,box,seg,TAU,clamp,rng,motion} from './paint.js'

const colors=['#f9f8f2','#222c38','#666e74','#f1b645','#daddde','#b85549','#788a92','#b7b2ac','#fcf8f1']
const names=[
  [[346,547,1.04,'Комендантский пр.'],[441,219,-.52,'Долгоозёрная ул.'],[792,302,1.05,'пр. Королёва'],[1130,399,-.12,'Долгое озеро',1],[624,368,.24,'Ольховая ул.',2],[1350,521,-1.31,'ул. Маршала Новикова',2],[1121,683,.22,'пр. Королёва',2],[306,172,-.51,'сквер Генерала Селезнёва',3]],
  [[382,140,-.007,'Комсомольский пр.'],[1089,136,-.007,'Комсомольский пр.'],[711,388,1.563,'ул. Молодогвардейцев'],[345,749,-.005,'пр. Победы'],[1090,747,-.005,'пр. Победы'],[814,348,0,'Парк Курчатовского района',3],[38,304,1.57,'ул. Ворошилова',2]]
]
function type(c,str,x,y,theta,size,fill,rim,rot){
  const flip=rot?theta>.04:Math.abs(theta)>Math.PI/2
  at(c,x,y,flip?theta-Math.PI:theta)
  c.font='580 '+size+'px Golos, sans-serif'
  c.lineWidth=size*.28;c.strokeStyle=rim;c.strokeText(str,0,0)
  c.fillStyle=fill;c.fillText(str,0,0)
  c.restore()
}
function typography(c,scene,k,rot,night){
  if(k<.32)return
  c.save()
  c.textAlign='center';c.textBaseline='middle'
  c.globalAlpha=clamp((k-.31)*3,.66,.95)
  const sz=clamp((k<.55?9:11)/k,6.6,25)
  for(const [x,y,a,str,kind] of names[scene.area]){
    if(kind===2&&k<1.35||kind===3&&k<1.04)continue
    const light=kind===1?'#32687d':kind===3?'#3d6742':'#464d59'
    type(c,str,x,y,a,sz*(kind===1?1.34:kind===3?.9:1),night?'#f3eddd':light,night?'#273657b5':kind===1?'#d8f6ff96':'#fafdfade',rot)
  }
  if(k>1.17){
    c.globalAlpha=clamp((k-1.17)*1.6,0,.92)
    const m=clamp(10.5/k,5,8)
    for(const h of scene.houses){
      if(!h.num)continue
      const {x,y,a}=h.bounds??=bounds(h.ring)
      type(c,h.num,x,y-h.rise,a,m,night?'#e4e6f4':'#666b6e',night?'#1121419c':'#f9f9f9e3',rot)
    }
  }
  c.restore()
}
function fleet(scene){
  const lanes=[],rand=rng(738)
  for(const {line,length,width,lanes:n,one} of scene.streets){
    if(length<300)continue
    for(const dir of one?[1]:[1,-1]){
      const cars=[],count=Math.floor(length/83)
      for(let j=0;j<count;j++){
        const lane=one?Math.floor(rand()*n):Math.floor(rand()*Math.floor(n/2))
        const s=(j+rand()*.63)*length/count
        const bus=j%13===0&&lane===0
        cars.push({s,bus,offset:((n-1)*.5-lane)*width/n*dir,color:bus?'#5ea1ae':colors[Math.floor(rand()*colors.length)],v:18})
      }
      lanes.push({line,length,cars,dir})
    }
  }
  return lanes
}
function vehicle(c,car,night,dir){
  const {color,bus,x,y,angle}=car
  at(c,x,y,angle+(dir<0?Math.PI:0))
  const w=bus?6:2.7,h=bus?1.35:1.18
  if(night){
    poly(c,[w,-1,w+11,-2.5,w+11,2.5,w,1],'#ffedaa54')
    seg(c,w,-.9,w,.9,'#fffae0',.85)
  }
  box(c,.75-w,.84-h,2*w,2*h,.5,'#13283d70')
  box(c,-w,-h,2*w,2*h,.5,color)
  box(c,1-w,.2-h,2*w-2,h*2-.4,.3,'#334052')
  box(c,1.6-w,.25-h,2*w-3.25,h*2-.5,.2,bus?'#f6f7ee':color)
  if(night||car.v<5)seg(c,-w,-.8,-w,.8,'#ff6957',.65)
  c.restore()
}
function traffic(c,lanes,g,dt,night){
  const {edges}=city(g),zebras=[]
  for(const r of g.robots)if(r.edge>=0&&edges[r.edge].kind==='cross')zebras.push(r)
  for(const {cars,line,length,dir} of lanes){
    for(let i=0;i<cars.length;i++){
      const car=cars[i],next=cars[(i+1)%cars.length]
      const space=(next.s+length-car.s)%length-(car.bus?8:4)-(next.bus?6:3)
      let v=Math.min(18,Math.max(0,space*1.6))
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
      vehicle(c,car,night,dir)
    }
  }
}
export function person(c,x,y,a,n,t,rain,size=1){
  at(c,x,y,a);c.scale(size,size)
  const gait=Math.sin(t*9+n)
  seg(c,.8,.7,2.2,2.4,'#1d33474b',1.8)
  for(const d of [-1,1])seg(c,-.4,d*.5,d*gait,d*.5,'#374551',.62)
  box(c,-.93,-1.22,1.8,2.44,1,colors[n%colors.length])
  dot(c,.2,0,.85,n%3?'#66503d':'#bb9365')
  if(rain){dot(c,0,0,1.7,colors[(n+1)%colors.length]);dot(c,-.3,-.4,.89,'#ffffff3d')}
  c.restore()
}
function walkers(c,g,t){
  for(const e of city(g).edges){
    if(e.kind==='cross'||e.id%5||e.length<48)continue
    const n=(t*(2.5+e.id%3)+e.id*12)%(e.length*2),go=n<e.length
    const p=along(e.line,go?n:e.length*2-n),d=e.id%2===0?1.6:-1.6
    person(c,p.x-Math.sin(p.angle)*d,p.y+Math.cos(p.angle)*d,p.angle+(go?0:Math.PI),e.id,t,g.rain)
  }
}
function dusk(scene){
  const pic=document.createElement('canvas')
  pic.width=tw;pic.height=th
  const c=pic.getContext('2d')
  c.translate(-left,-top)
  c.fillStyle='#132242b5';c.fillRect(left,top,tw,th)
  for(const [x,y] of scene.lights){
    const glow=c.createRadialGradient(x,y,0,x,y,23)
    glow.addColorStop(0,'#ffe19b73');glow.addColorStop(.24,'#ffe49740');glow.addColorStop(1,'#ffd28900')
    dot(c,x,y,23,glow)
    dot(c,x,y,1.3,'#fff6b8')
  }
  for(const [x,y,u,v] of scene.windows)seg(c,x,y,x+u,y+v,'#fee6a6d9',1.25)
  return pic
}
function weather(c,dim,t,rain,scene){
  if(rain){
    c.fillStyle='#3b57783d';c.fillRect(left,top,tw,th)
    if(!motion.matches){
      c.strokeStyle='#e2f5ffad';c.lineWidth=1.15
      c.beginPath()
      for(let j=1;j<=620;j++){
        const x=(j*754.79+tw-t*74%tw)%tw+left,y=(j*123.7+540*t)%th+top
        c.moveTo(x,y);c.lineTo(x-1.6,y+8+j%9)
      }
      c.stroke()
    }
  }
  if(dim<=0)return
  c.save()
  c.globalAlpha=clamp(1.7*dim*(1-dim),0,.38)
  c.fillStyle='#f6aa5e96';c.fillRect(left,top,tw,th)
  c.globalAlpha=dim
  scene.dusk??=dusk(scene)
  c.drawImage(scene.dusk,left,top)
  c.restore()
}
export function ambience(){
  let current,lanes,prev
  return (c,g,k,rot)=>{
    const scene=layout(g.area)
    if(g!==current){current=g;lanes=fleet(scene);prev=g.time}
    const t=motion.matches?0:g.time/HZ,dt=motion.matches?0:clamp((g.time-prev)/HZ,0,.2)
    prev=g.time
    const dim=clamp((g.tick/HZ-43)/24,0,1)*(g.mode===4?1:.8)
    traffic(c,lanes,g,dt,dim>.54)
    walkers(c,g,t)
    weather(c,dim,t,g.rain,scene)
    typography(c,scene,k,rot,dim>.48)
  }
}
