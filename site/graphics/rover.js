import {tyre,axle,spin} from './couriers.js'
import {box,dot,poly,seg,gradient,at,clamp} from './paint.js'
import {axis,slab,level,sweep} from './projection.js'
import {ink,red,white} from './symbols.js'

function marker(c,r,angle,L,fast,active){
  const u=L/12
  if(active)dot(c,0,0,L*.96,'#ffffff8c',ink,1)
  at(c,0,0,angle);c.scale(u,u)
  if(fast&&!r.wait){
    for(const y of [-1.9,1.9])seg(c,-6,y,-10,y,r.boost?'#03ce91':white,1.55)
  }
  box(c,-6.7,-4.75,13.8,11.3,4.6,'#1b243d55')
  box(c,-6.6,-5.7,13.32,11.4,[3.5,5.5,5.5,3.5],white)
  box(c,-5.62,-4.87,11.52,9.74,[2.8,4.5,4.5,2.8],'#111621')
  box(c,-5,-2.62,7.32,5.24,[1.34,.83,.83,1.34],r.mode==='drop'?'#23ec9f':white)
  poly(c,[-4.7,-2.74,-2.55,-2.74,-1.96,2.74,-4.1,2.74],red)
  seg(c,3.94,-1.09,3.94,1.09,r.boost?'#1affc8':white,1.4)
  c.restore()
}

// Wheels project as a rubber cylinder with a circular hub on the visible end.
function wheel(c,a,x,y,angle,detail,roll){
  const r=tyre,z=r+.12,dx=x+a.x*z,dy=y+a.y*z
  const side=Math.sign(a.side),edge=Math.atan2(1,-a.x)-Math.PI/2
  at(c,dx,dy)
  const rim=(u,h)=>{
    const t=Math.sin(u)*r
    c.lineTo(Math.cos(u)*r+a.x*t,h+a.y*t)
  }
  c.beginPath()
  for(let i=0;i<=12;i++)rim(edge+i*Math.PI/12,-6.2)
  for(let i=12;i>=0;i--)rim(edge+i*Math.PI/12,6.2)
  c.closePath()
  c.fillStyle=gradient(c,-14,0,14,0,'#2e3138','#101118')
  c.fill()
  // Fade the repeating pattern before the turn per frame exceeds half a tread.
  const step=Math.PI/6
  if(detail&&roll<step/2){
    c.save()
    c.globalAlpha*=clamp(3-6*roll/step,0,1)
    c.clip()
    c.strokeStyle='#4b4d55';c.lineWidth=1.36
    c.beginPath()
    for(let i=edge+((angle-edge)%step+step)%step;i<edge+Math.PI;i+=step){
      const k=r*Math.sin(i)
      c.moveTo(r*Math.cos(i)+a.x*k,-6.3+a.y*k)
      rim(i-.1,0);rim(i,6.3)
    }
    c.stroke()
    c.restore()
  }
  if(Math.abs(a.y)>.026){
    c.transform(1,0,-a.x,-a.y,0,side*6.2)
    dot(c,0,0,r,'#101218')
    dot(c,0,0,11.3,'#222630','#3f4149',.64)
    dot(c,0,0,8.35,'#0e1117',red,1.08)
    dot(c,0,0,3.54,'#2f3440','#424957',.63)
    if(detail){
      if(roll<Math.PI/3){
        c.save();c.globalAlpha*=clamp((Math.PI/3-roll)*3,0,1)
        for(let i=0;i<3;i++){
          const b=2*Math.PI*i/3-angle
          dot(c,5.7*Math.cos(b),5.7*Math.sin(b),.85,'#858893')
        }
        c.restore()
      }
      const arc=clamp(roll*.42,.33,2*Math.PI)
      c.beginPath();c.arc(0,0,9.85,-angle-arc/2,-angle+arc/2)
      c.strokeStyle='#e3e7ed';c.lineWidth=1.42
      c.globalAlpha*=Math.min(1,.43/arc);c.stroke()
    }
  }
  c.restore()
}
function visor(c,r,blink,detail,happy){
  const color=r.wait?'#ff3651':r.boost||happy?'#54ffca':'#f7fbff'
  const glass=gradient(c,16,-24,36,25,'#363e4b','#080a10')
  glass.addColorStop(.58,'#181c24')
  box(c,15,-26.7,34,53.4,[7,15,15,7],glass,'#0b0d13',1.22)
  if(detail){
    box(c,16.3,-25.5,31.6,51,[6.3,14,14,6.3],null,'#ffffff25',.63)
    box(c,18,-22.3,5.3,44.6,2.64,'#ffffff08')
    seg(c,18.3,-18,18.3,-8,'#f3f5ff69',.91)
    seg(c,18.3,8,18.3,18,'#f3f5ff69',.91)
  }
  for(const d of [-1,1]){
    at(c,32.4,d*10.6)
    if(happy){
      seg(c,1,-5,-4,0,color,4.35);seg(c,-4,0,1,5,color,4.35)
    }else{
      const w=blink?2.45:15.2
      if(detail){
        box(c,-w/2-2.2,-5.7,w+4.4,11.4,5.7,color+'12')
        box(c,-w/2-1,-4.45,w+2,8.9,4.45,color+'2f')
      }
      box(c,-w/2,-3.18,w,6.36,3.18,color)
    }
    c.restore()
  }
}
function gift(c,detail){
  box(c,-18,-21,34,42,4,'#a31431','#8c0f20',1)
  box(c,-18,-21,34,38,4,gradient(c,-18,-21,15,14,'#ff6167','#cb0225'))
  box(c,-4,-21,6,42,.65,'#efb042')
  box(c,-18,-5,34,6,.45,'#ffce58')
  if(!detail)return
  box(c,-17,-20,32,36,3.5,null,'#fff6d265',.75)
  seg(c,-3,-20,-3,16,'#ffe381',1.6)
  seg(c,-17,-3,14,-3,'#ffe993',1.37)
  for(const s of [-1,1]){
    at(c,-1,-2);c.scale(s,s)
    poly(c,[0,0,9,5,5,6,5,9,0,2],'#ffda68')
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(13,-15,14,3,0,0)
    c.fillStyle='#dd782f';c.fill()
    c.strokeStyle='#ffed91';c.lineWidth=2.3;c.stroke()
    c.restore()
  }
  dot(c,-1,-2,3.05,'#ffc347','#fff1a1',.84)
}
export function parcel(c,detail,lift,holiday=false){
  at(c,-5,0)
  box(c,-17, -19,35,42,5,'#0b433e65')
  c.translate(0,-lift)
  if(holiday){gift(c,detail);c.restore();return}
  box(c,-18,-21,34,42,4,'#00755a','#074b3d',1.2)
  box(c,-18,-21,34,38,4,gradient(c,-18,-21,15,14,'#53f5bf','#03b681'))
  box(c,-5,-21,7.6,41,.65,'#baffdf')
  if(detail){
    box(c,-17,-20,32,36,3.5,null,'#effff89c',.75)
    box(c,4,-15,8.5,12,1,white)
    for(const y of [-13,-11,-8,-7])seg(c,5.6,y,10.7,y,'#267160',.64)
  }
  c.restore()
}
function flag(c,r,a,lens,t,fast,holiday){
  const x=-41*a.side+16*a.front,y=(-41*a.front-16*a.side)*lens.cos-61*lens.sin
  const flutter=Math.sin(t*(fast?16:9)+r.n)
  const h=38*lens.sin+1.6,dx=-25*a.side-6*Math.abs(a.front),dy=-25*a.front*lens.cos+3*flutter
  dot(c,x,y,3.16,ink,'#f6f7fa',.92)
  seg(c,x,y,x,y-h,'#ffffffa6',3.3)
  seg(c,x,y,x,y-h,ink,1.92)
  at(c,x,y-h,Math.atan2(dy,dx))
  const sway=flutter*1.35
  const edge=[0,-6.5,10,-6.2+sway,26,2*sway,10,6.2+sway,0,6.5]
  poly(c,edge,gradient(c,0,-6,0,6,'#fa2642','#d00020'),white,1.17)
  seg(c,1,-5,9,-4.7+sway,'#ffffff6b',.92)
  seg(c,0,-5.7,0,5.7,'#c4051b',1.8)
  if(holiday){
    at(c,9,sway)
    for(let i=0;i<3;i++){
      seg(c,-3.6,0,3.6,0,white,1.34)
      c.rotate(Math.PI/3)
    }
    c.restore()
  }
  dot(c,0,0,1.34,ink)
  c.restore()
}
function lamps(c,night,r,fast,t){
  if(night&&!r.wait&&r.mode!=='charge'&&r.mode!=='idle'){
    for(const d of [-1,1]){
      const beam=gradient(c,43,d*15,204,d*37,'#fff8cd9e','#fff8cd00')
      poly(c,[42,d*9,205,d*-12,205,d*72,42,d*19],beam)
    }
  }
  if(fast&&!r.wait)for(const d of [-1,1]){
    const x=-53-(t*60%18)
    seg(c,x,d*26,x-23,d*26,r.boost?'#05efb7':'#ffffffd6',2.45)
    seg(c,x-12,d*19,x-20,d*19,white,1.35)
  }
}
function shell(c,r,p,a,angle,detail,blink,night){
  const z=60
  const side=gradient(c,-42+a.x*z,-29+a.y*z,42+a.x*z,30+a.y*z,'#f3f5fa','#a8b1bf')
  const lacquer=gradient(c,-42+a.x*z,-29+a.y*z,42+a.x*z,30+a.y*z,white,'#e1e5ed')
  lacquer.addColorStop(.54,'#fbfcff')
  slab(c,a,-48.5,-29.4,97,58.8,13,26,10,'#20232c','#686d76')
  slab(c,a,-49,-29,98,58,14,35,25,side,lacquer,'#b7bfc9',.71)
  if(a.y){
    const x=-29,y=Math.sign(a.side)*29
    poly(c,[x+a.x*z,y+a.y*z,x+9+a.x*z,y+a.y*z,x+9+a.x*35,y+a.y*35,x+a.x*35,y+a.y*35],'#d30823')
  }
  if(detail){
    if(a.front<0){
      level(c,a,42)
      for(const d of [-1,1])box(c,-50,d*14-3.1,2.4,6.2,1.1,r.wait||night?'#ff3a52':'#a8001e')
      c.restore()
    }
  }
  slab(c,a,13.8,-27.1,36,54.2,13,37,22.4,'#191d27','#2d333d')
  level(c,a,z)
  box(c,-48,-28.3,96,56.6,13.2,lacquer,'#e4e6ed',.66)
  if(detail)box(c,-46.8,-27.2,93.6,54.4,12.3,null,'#ffffffcd',1.17)
  box(c,-29,-29.35,9,58.7,.32,gradient(c,0,-29,0,29,'#f01833','#d30823'))
  if(detail){
    box(c,-38.5,-23.6,50.2,47.2,8,null,'#14192852',.8)
    seg(c,-19,-22.3,3,-22.3,'#ffffffc0',1.14)
  }
  if(r.mode==='drop'&&!p.loading)parcel(c,detail,0,p.holiday)
  else{
    if(detail){
      at(c,-5,0,-angle)
      c.scale(1,Math.hypot(a.x,a.y,1))
      c.font='850 12px Golos, sans-serif';c.fillStyle='#748092';c.textAlign='center';c.textBaseline='middle'
      c.fillText(String(r.n).padStart(3,'0'),0,0)
      c.restore()
    }
    if(r.mode==='charge'){
      box(c,-17,-15,3.8,30,1.9,'#90a097')
      box(c,-17,15-30*r.battery/100,3.8,30*r.battery/100,1.9,'#04c98a')
    }
  }
  visor(c,r,blink,detail,p.happy)
  c.restore()
}
export function rover(c,r,p,angle,t,L,fast,active,night,lens){
  if(L<17){marker(c,r,angle,L,fast,active);return}
  const detail=L>=41,blink=t>0&&(t+r.n*.68)%3.4<.094
  const a=axis(angle,lens.slope),near=a.side>0?1:-1
  c.save();c.scale(L/100,L/100)
  c.save();c.scale(1,lens.cos);c.rotate(angle)
  c.beginPath()
  sweep(c,-49,-29,98,58,14,a.sx*60,a.sy*60)
  for(const side of [-1,1]){
    sweep(c,-44,axle*side-6.2,88,12.4,5.5,a.sx*tyre,a.sy*tyre)
  }
  c.fillStyle='#1a2a3d42';c.fill()
  lamps(c,night,r,fast,t)
  const row=s=>{
    const angle=spin(p.travel,p.yaw,s)
    for(const x of [-30,0,30])wheel(c,a,x,axle*s,angle,detail,p.roll)
  }
  row(-near)
  slab(c,a,-47,-30,95,60,14,12,15,'#151921','#303642')
  row(near)
  shell(c,r,p,a,angle,detail,blink,night)
  c.restore()
  flag(c,r,a,lens,t,fast,p.holiday)
  c.restore()
}
