import {along} from '../core/city.js'
import {box,at,dot,seg,poly} from './paint.js'
import {line} from './layout.js'

export function paving(c,scene,detail){
  const p=scene.network
  line(c,p,'#aab5ac',3.24)
  line(c,p,'#f9faf5',3.07)
  if(detail<2)return
  line(c,p,'#c7c9c4',2.93)
  line(c,p,'#f1f0eb',2.86)
  c.lineCap='butt'
  line(c,p,'#b8bdb882',2.86,[.024,1.396])
  line(c,p,'#b8bdb882',.022)
  if(detail>2){
    line(c,p,'#fffcf761',2.81,[1.34,2.92])
    line(c,p,'#b5bcb9c9',3.21,[.012,2.828])
  }
  c.lineCap='round'
}
function bench(c,x,y,angle,d){
  at(c,x,y,angle+(d<0?Math.PI:0))
  c.translate(0,1.99)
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
  for(const [x,y] of scene.bus){
    box(c,x-3.5,y,7.3,1.98,.12,'#6f7f8844')
    box(c,x-3.6,y-.57,7,1.56,.12,'#bed2d6','#819098',.1)
    box(c,x-3.6,y-.56,7,.38,.04,'#fff')
    for(let i=-3;i<4;i++)seg(c,x+i,y-.54,x+i,y+.98,'#f8f8f8',.07)
  }
  for(const {id,line,length,kind} of scene.walks){
    if(kind==='cross'||length<13)continue
    for(let d=5+id%13,j=0;d<length-5;d+=22,j++){
      const p=along(line,d),i=(j+id)%6
      if(i===2||i===4)grate(c,p.x,p.y,p.angle)
      if(i===3)cover(c,p.x+.58*Math.sin(p.angle),p.y-.58*Math.cos(p.angle))
      if(i===1)bench(c,p.x,p.y,p.angle,id%2?1:-1)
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

export function vehicle(c,car,night,dir,k){
  const {color,bus,x,y,angle}=car
  at(c,x,y,angle+(dir<0?Math.PI:0))
  const w=bus?5.8:2.29,h=bus?1.28:.97
  if(k<1.7){
    box(c,-w,-h,2*w,2*h,h*.4,night?'#ffebc5':bus?'#5e939e':'#f9faf7c2')
    c.restore();return
  }
  if(night){
    poly(c,[w,-1,w+11,-2.5,w+11,2.5,w,1],'#ffedaa54')
    seg(c,w,-.9,w,.9,'#fffae0',.85)
  }
  box(c,.39-w,.49-h,2*w,2*h,.45,'#13283d4f')
  box(c,-w,-h,2*w,2*h,.5,color)
  box(c,.77-w,.11-h,2*w-1.6,h*2-.22,.34,'#374655')
  box(c,1.25-w,.22-h,2*w-2.85,h*2-.44,.17,bus?'#f6f7ee':color)
  if(k>9&&!bus){
    for(const d of [-1,1]){
      seg(c,-1,d*.71,.69,d*.71,'#ffffff3b',.06)
      seg(c,.15,d*.79,.15,d*.94,color,.17)
    }
    seg(c,1.16,-.58,1.45,.04,'#ffffff23',.18)
    seg(c,2.14,-.43,2.14,.43,'#2736486a',.09)
  }
  if(k>6){
    for(const d of [-1,1]){
      box(c,w-.26,d*(h-.26)-.17,.23,.34,.06,'#fffae4')
      box(c,-w,d*(h-.26)-.17,.19,.34,.04,night||car.v<5?'#ff6957':'#b95349')
      box(c,w-1.46,d*h-.08,.21,.16,.05,color)
    }
    if(bus)for(let i=-1;i<=1;i++)box(c,i*2.7-.58,-.54,1.16,1.08,.12,'#c7cfd2')
  }
  c.restore()
}
