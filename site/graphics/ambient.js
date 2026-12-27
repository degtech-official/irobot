import {vehicle} from './street.js'
import {city,along} from '../core/city.js'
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
function typography(c,scene,k,rot,night,near){
  if(k<.32||k>17)return
  c.save()
  c.textAlign='center';c.textBaseline='middle'
  c.globalAlpha=clamp((k-.31)*3,.66,.95)
  const sz=clamp((k<.55?9.5:11.6)/k,1,25)
  for(const [x,y,a,str,kind] of scene.labels??names[scene.area]){
    if(!near(x,y,135/k)||kind===2&&k<1.35||kind===3&&k<1.04)continue
    const light=kind===1?'#32687d':kind===3?'#3d6742':'#464d59'
    type(c,str,x,y,a,sz*(kind===1?1.34:kind===3?.9:1),night?'#f3eddd':light,night?'#273657b5':kind===1?'#d8f6ff96':'#fafdfade',rot)
  }
  if(k>2.4){
    c.globalAlpha=clamp((k-2.4)*1.2,0,.84)
    const m=clamp(11.5/k,.95,6)
    for(const h of scene.houses){
      if(!h.num||!near((h.x0+h.x1)/2,(h.y0+h.y1)/2,36))continue
      const {x,y,a}=h.bounds??=bounds(h.ring)
      type(c,h.num,x,y-(k>5.4?Math.min(h.rise,1.14):h.rise),a,m,night?'#e4e6f4':'#666b6e',night?'#1121419c':'#f9f9f9e3',rot)
    }
  }
  c.restore()
}
function fleet(scene){
  const lanes=[],rand=rng(738)
  for(const {line,length,width,lanes:n,one} of scene.streets){
    if(length<300)continue
    for(const dir of one?[1]:[1,-1]){
      const cars=[],count=Math.floor(length/120)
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
function traffic(c,lanes,g,dt,night,k,near,poses){
  const {edges}=city(g),zebras=[]
  for(const r of g.robots){
    const p=poses[r.n]
    if(p.edge>=0&&edges[p.edge].kind==='cross')zebras.push(p)
  }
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
      if(near(car.x,car.y,18))vehicle(c,car,night,dir,k)
    }
  }
}
export function person(c,x,y,a,n,t,rain,size=.23){
  at(c,x,y,a);c.scale(size,size)
  const gait=Math.sin(t*8+n),coat=colors[n%colors.length]
  seg(c,.8,.7,1.98,2.1,'#293a482e',1.72)
  for(const d of [-1,1]){
    seg(c,-.28,d*.48,d*gait,d*.52,'#364654',.56)
    seg(c,d*gait,d*.52,d*gait+.45,d*.52,'#2b2e31',.39)
    seg(c,0,d*.71,-d*gait*.85,d*1.04,coat,.48)
    dot(c,-d*gait*.85,d*1.04,.21,'#e5af85')
  }
  box(c,-.72,-1.03,1.51,2.06,.7,coat,'#1f375827',.09)
  dot(c,.23,0,.68,'#f1bf99')
  dot(c,.04,0,.65,n%3?'#675247':'#b18558')
  dot(c,-.07,-.19,.39,'#ffffff14')
  if(rain){
    dot(c,0,0,2.1,colors[(n+1)%colors.length])
    for(let i=0;i<8;i+=2){
      const theta=i*TAU/8
      poly(c,[0,0,Math.cos(theta)*2,Math.sin(theta)*2,Math.cos(theta+.78)*2,Math.sin(theta+.78)*2],'#ffffff30')
    }
    dot(c,0,0,.17,'#485365')
  }
  c.restore()
}
function walkers(c,g,t,k,near){
  if(k<1.28)return
  for(const e of city(g).edges){
    if(e.kind==='cross'||e.id%3||e.length<32)continue
    const n=(t*(1.15+e.id%4*.12)+e.id*12)%(e.length*2),go=n<e.length
    const p=along(e.line,go?n:e.length*2-n),d=e.id%2===0?.95:-.95
    if(!near(p.x,p.y,2))continue
    person(c,p.x-Math.sin(p.angle)*d,p.y+Math.cos(p.angle)*d,p.angle+(go?0:Math.PI),e.id,t,g.rain,clamp(.65/k,.23,.44))
  }
}
function dusk(scene){
  const pic=document.createElement('canvas')
  pic.width=tw;pic.height=th
  const c=pic.getContext('2d')
  c.translate(-left,-top)
  c.fillStyle='#112956bf';c.fillRect(left,top,tw,th)
  for(const [x,y] of scene.lights){
    const glow=c.createRadialGradient(x,y,0,x,y,23)
    glow.addColorStop(0,'#ffe19b73');glow.addColorStop(.24,'#ffe49740');glow.addColorStop(1,'#ffd28900')
    dot(c,x,y,23,glow)
    dot(c,x,y,1.3,'#fff6b8')
  }
  for(const [x,y,u,v] of scene.windows)seg(c,x,y,x+u,y+v,'#fee6a6d9',1.25)
  return pic
}
function weather(c,dim,t,rain,scene,k,box){
  if(rain){
    c.fillStyle='#3b57783d';c.fillRect(left,top,tw,th)
    if(!motion.matches){
      c.strokeStyle='#e2f5ffad';c.lineWidth=1.05/k
      const w=box.w*k+50,h=box.h*k+50
      c.beginPath()
      for(let j=1;j<=Math.min(440,Math.ceil(w*h/4050));j++){
        const x=box.x+((j*754.79+w-t*74%w)%w-25)/k,y=box.y+((j*123.7+510*t)%h-25)/k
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
  scene.dusk??=dusk(scene)
  if(k<3)c.drawImage(scene.dusk,left,top)
  else{
    const x=box.x-left,y=box.y-top
    c.drawImage(scene.dusk,x,y,box.w,box.h,box.x,box.y,box.w,box.h)
  }
  c.restore()
}
export function ambience(){
  let current,lanes,prev,time
  return (c,g,k,rot,frame,poses,box,watch)=>{
    const scene=layout(g.area)
    if(g!==current){current=g;lanes=fleet(scene);prev=frame;time=frame/HZ}
    const dt=motion.matches?0:clamp((frame-prev)/HZ*(watch?48:2.7),0,.15)
    prev=frame;time+=dt
    const near=(x,y,r)=>x+r>box.x&&x-r<box.x+box.w&&y+r>box.y&&y-r<box.y+box.h
    const dim=clamp((g.tick/HZ-43)/24,0,1)*(g.mode===4?1:.8)
    traffic(c,lanes,g,dt,dim>.54,k,near,poses)
    walkers(c,g,time,k,near)
    weather(c,dim,time,g.rain,scene,k,box)
    typography(c,scene,k,rot,dim>.48,near)
  }
}
