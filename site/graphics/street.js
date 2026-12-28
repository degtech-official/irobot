import {box,at,dot,seg,poly} from './paint.js'
import {line} from './layout.js'

function joints({line}){
  const seams=new Path2D(),slabs=new Path2D()
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],d=b.s-a.s
    if(d<3.6)continue
    const u=(b.x-a.x)/d,v=(b.y-a.y)/d
    const n=Math.max(2,Math.round((d-2)/1.44))
    const dx=u*(d-2)/n,dy=v*(d-2)/n
    seams.moveTo(a.x+u,a.y+v);seams.lineTo(b.x-u,b.y-v)
    for(let j=1;j<n;j++){
      const x=a.x+u+j*dx,y=a.y+v+j*dy
      seams.moveTo(x-v*1.39,y+u*1.39)
      seams.lineTo(x+v*1.39,y-u*1.39)
      if((j+3*i)%7)continue
      const w=j%2?1.39:-1.39
      slabs.moveTo(x,y);slabs.lineTo(x-v*w,y+u*w)
      slabs.lineTo(x-v*w+dx,y+u*w+dy)
      slabs.lineTo(x+dx,y+dy);slabs.closePath()
    }
  }
  return {seams,slabs}
}
export function paving(c,scene,detail){
  const p=scene.network
  line(c,p,'#a8b5ae',3.24)
  line(c,p,'#fffcf6',3.05)
  if(detail<2)return
  line(c,p,'#c7ccc7',2.93)
  line(c,p,'#f1f0eb',2.84)
  c.lineCap='butt'
  for(const e of scene.walks){
    if(e.kind==='cross')continue
    const {seams,slabs}=e.joints??=joints(e)
    c.fillStyle='#fffcf767';c.fill(slabs)
    line(c,seams,'#9da9a560',.019)
  }
  c.lineCap='round'
}
function bench(c,x,y,angle){
  at(c,x,y,angle)
  box(c,-1.13,-.54,2.26,1.08,.12,'#dadcd4','#f2f1e9',.04)
  box(c,-.79,-.26,1.92,.75,.12,'#273b4442')
  box(c,-.9,-.35,1.8,.7,.055,'#3b4c52')
  for(let i=0;i<4;i++)box(c,-.94,i*.164-.34,1.88,.145,.028,i%2?'#c28b61':'#d69c69')
  for(const s of [-1,1])box(c,s*.7-.032,-.36,.064,.7,.024,'#4e5860')
  c.restore()
}
function grate(c,x,y,a){
  at(c,x,y,a);c.translate(0,-1.16)
  box(c,-.32,-.17,.64,.34,.048,'#9babae','#d1d2c9',.045)
  for(let i=-4;i<=4;i++)seg(c,i*.062,-.105,i*.062,.105,'#606d72',.029)
  c.restore()
}
function cover(c,x,y){
  dot(c,x,y,.335,'#879598','#dddeda',.065)
  dot(c,x,y,.27,'#929e9f','#677579',.014)
  dot(c,x,y,.18,null,'#bac2c0',.024)
  for(const s of [-1,1])dot(c,x+s*.21,y,.021,'#455863')
}
export function streetFurniture(c,scene){
  for(const [x,y,a,type] of scene.furniture){
    if(type===0)bench(c,x,y,a)
    else if(type===1)grate(c,x,y,a)
    else if(type===2)cover(c,x,y)
    else{
      at(c,x,y,a)
      box(c,-3.04,-.43,6.6,1.9,.18,'#35465842')
      box(c,-3.2,-.91,6.4,1.82,.14,'#adc9ce','#82959e',.11)
      box(c,-3.18,-.9,6.36,.33,.06,'#fbfff7')
      for(let j=-2;j<3;j++)seg(c,1.04*j,-.58,1.04*j,.9,'#efffff',.075)
      box(c,-3.1,-.28,.6,.85,.04,'#5478a1')
      c.restore()
    }
  }
}

export function pad(c,x,y,a){
  at(c,x,y,a)
  box(c,-1.43,-1.17,2.86,2.34,.16,'#2638513a')
  box(c,-1.46,-1.22,2.86,2.34,.16,'#6e60c5','#fdfaff',.08)
  for(const u of [-.68,.68])for(const v of [-.54,.54]){
    box(c,u-.62,v-.48,1.24,.96,.11,'#484268','#ada4ee',.025)
    box(c,u-.45,v-.33,.9,.66,.075,'#635a8d','#d5d0ff',.015)
    poly(c,[u+.03,v-.2,u-.16,v+.02,u-.02,v+.02,u-.055,v+.21,u+.16,v-.04,u+.02,v-.04],'#d2cdf7')
    box(c,u-.568,v-.2,.032,.4,.01,'#8dffc5')
  }
  c.restore()
}
