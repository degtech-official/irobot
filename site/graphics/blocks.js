import {vehicle} from './street.js'
import {along} from '../core/city.js'
import {box,seg,dot,at,poly,TAU,surface,rng} from './paint.js'
import {fill,line,bounds,left,top,tw,th} from './layout.js'

const roofs=[['#eeeae1','#eeeae4','#e0e0da'],['#fbfaf5','#f8f8f5','#f6f6f3'],['#f5e6d7','#f0ece1','#e9edec'],['#d4d7d4','#daddda']]
const soft='#223f5424'
function side(c,h,dy,lights,detail){
  const ring=h.ring
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],u=b.x-a.x,v=b.y-a.y,d=Math.hypot(u,v)
    if(d<2||Math.abs(u)<.8)continue
    if(detail)poly(c,[a.x,a.y,b.x,b.y,b.x,b.y-dy,a.x,a.y-dy],u*v>0?'#cbc9c3':'#b2bcc2')
    if(h.floors<3||d<5||Math.abs(u)<Math.abs(v))continue
    for(let j=2.3;j<d-1;j+=4.4){
      const x=a.x+u*j/d,y=a.y+v*j/d-.65,ax=u*1.6/d,ay=v*1.6/d
      if(detail===2)seg(c,x,y,x+ax,y+ay,'#737e8878',.48)
      if(!detail&&(h.id+i+Math.floor(j/4.4)*7)%5<2)lights.push([x,y,ax,ay])
    }
  }
}
function roof(c,h){
  const {p,ring,floors,kind}=h
  const {x,y,w,h:depth,a}=h.bounds??=bounds(ring)
  c.save();c.clip(p,'evenodd')
  at(c,x,y,a)
  const l=-w*.5,t=-depth*.5
  if(kind===3){
    for(let x=l;x<w/2;x+=4.5)seg(c,x,t,x,-t,'#686c7333',.24)
  }else if(w>12&&depth>7&&floors>=3){
    for(let j=t+6.6;j<-t+4;j+=14){
      seg(c,l,j-5,-l,j-5,'#8e949321',.21)
      for(let i=l+5;i<-l-3;i+=19){
        box(c,i+.75,j-.75,3.8,3,.18,'#1a2e3c28')
        box(c,i,j-1.6,3.6,2.9,.2,'#ced4d2','#aeb5b6',.18)
        box(c,i,j-1.6,3.5,2.4,.15,'#fcfcf9')
        box(c,i+6.8,j+1.6,1.3,1.35,.18,'#c7cecb')
      }
    }
  }
  c.restore();c.restore()
}
export function buildings(c,scene,detail){
  if(!detail)scene.windows.length=0
  for(const h of scene.houses){
    const sun=Math.min(13,h.floors*.76+1)
    if(!h.shade){
      h.shade=new Path2D(h.p)
      for(let i=1,n=Math.ceil(sun/3);i<=n;i++)
        h.shade.addPath(h.p,new DOMMatrix().translate(i*sun*.62/n,i*sun*.74/n))
    }
    c.fillStyle='#45566728';c.fill(h.shade)
    at(c,.8,.8);line(c,h.p,'#37445b21',1.8);c.restore()
  }
  for(const h of scene.houses){
    const {p,kind}=h
    const rise=detail>1?Math.min(h.rise,detail===2?1.14:.36):h.rise
    fill(c,p,'#b3bcbf')
    side(c,h,rise,scene.windows,detail)
    at(c,0,-rise)
    const tones=roofs[kind],col=tones[h.id%tones.length]
    line(c,p,'#949eac85',detail?.55:1.55)
    fill(c,p,col)
    if(detail>1)roof(c,h)
    if(detail){
      c.clip(p,'evenodd')
      line(c,p,'#c2cacda1',1.1)
      line(c,p,'#fffffc',.75)
    }else line(c,p,'#ffffffaa',.85)
    c.restore()
  }
}
function field(c,area,playground,detail){
  const {p,ring,type}=area
  const rand=rng(area.x0*6+area.y0*14)
  const {x,y,a,w,h}=bounds(ring)
  if(w<1||h<1)return
  const football=type===1&&w>20&&h>16
  const tartan=type===3||type===2
  const color=playground?'#dfc8b3':tartan?'#d6ac98':football?'#94bcaa':'#c0d0b9'
  line(c,p,'#f7f5ea',2.5);fill(c,p,color)
  if(!detail&&!football)return
  c.save();c.clip(p,'evenodd')
  at(c,x,y,a)
  if(playground){
    for(let i=0;i<Math.min(12,w*h*.02);i++){
      const u=(rand()-.5)*w*.67,v=(rand()-.5)*h*.72
      if(i%3){box(c,u+.8,v+.7,2.2,1.5,.3,soft);box(c,u,v,2,1.3,.3,i%2?'#b36841':'#8c9fa7')}
      else{dot(c,u+.9,v+1,1.9,soft);dot(c,u,v,1.8,i%2?'#f7e1b5':'#88a4a8','#fcf5e25c',.4)}
    }
  }else if(w>9&&h>7){
    const edge='#fff9ebc4',width=football?.62:.43
    if(football)for(let i=-w/2;i<w/2;i+=w/5)c.fillStyle='#feffef0e',c.fillRect(i,-h/2,w/10,h)
    box(c,-w/2+1,-h/2+1,w-2,h-2,0,null,edge,width)
    seg(c,0,-h/2+1,0,h/2-1,edge,width)
    dot(c,0,0,Math.min(w*.11,h*.16),null,edge,width)
    for(const dir of [-1,1]){
      const x=dir*(w/2-1),d=w*.14
      box(c,dir===-1?x:x-d,-h*.25,d,h*.5,0,null,edge,width)
      if(!football)dot(c,x-dir*d,0,h*.105,null,edge,width)
      else seg(c,x,-h*.085,x,h*.085,'#fff',1.25)
    }
  }
  c.restore();c.restore()
}
export function courts(c,scene,detail){
  for(const a of scene.fields)field(c,a,false,detail)
  for(const a of scene.play)field(c,a,true,detail)
}
const carPaint=['#fcf9f1','#35424b','#eef0ec','#a8abae','#768995','#d0d5d7','#3a4b60','#8c5651','#7e8184']
function placeCars(scene,m){
  m.fillStyle='#fff';m.fillRect(left,top,tw,th)
  for(const name of ['water','houses','fields','play'])for(const {p} of scene[name])fill(m,p,'#000')
  for(const {path,width,rank} of scene.roads)if(rank)line(m,path,'#000',width+.8)
  for(const [x,y,a,w] of scene.cross){
    at(m,x,y,a);box(m,-3,-w/2-2,6,w+4,0,'#000');m.restore()
  }
  line(m,scene.paths,'#000',2.2);line(m,scene.network,'#000',3.65)
  const free=m.getImageData(0,0,tw,th).data
  scene.cars=[]
  function add(x,y,a,color,lot){
    const u=Math.cos(a),v=Math.sin(a)
    for(const h of [-2.27,0,2.27])for(const w of [-.98,.98]){
      const i=x+h*u-w*v-left,j=y+h*v+w*u-top
      if(i<0||j<0||i>=tw||j>=th||free[(Math.floor(j)*tw+Math.floor(i))*4]<216)return
      if(lot&&!m.isPointInPath(lot,i,j,'evenodd'))return
    }
    scene.cars.push([x,y,a,color])
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      const r=Math.floor(x+i*u-j*v-left),s=Math.floor(y+i*v+j*u-top)
      free[(s*tw+r)*4]=0
    }
  }
  for(const {ring,p} of scene.parking){
    const {x,y,w,h,a}=bounds(ring)
    const rand=rng(x*11+y*5)
    if(w<4||h<5)continue
    for(let py=-h/2+2.7;py<h/2-2.2;py+=8){
      for(let i=-w/2+1.7;i<w/2;i+=2.95){
        if(rand()<.49)continue
        const color=carPaint[Math.floor(rand()*carPaint.length)]
        add(x+i*Math.cos(a)-py*Math.sin(a),y+i*Math.sin(a)+py*Math.cos(a),a+Math.PI*.5,color,p)
      }
    }
  }
  for(const {line,length,width,rank} of scene.roads){
    if(rank||length<30||width<5)continue
    const rand=rng(length*11+line[0].x*66),d=(rand()>.5?-1:1)*(width*.5-1.2)
    for(let i=6+rand()*11;i<length-6;i+=7.3){
      if(rand()<.57)continue
      const {x,y,angle}=along(line,i)
      const col=carPaint[Math.floor(rand()*carPaint.length)]
      add(x-d*Math.sin(angle),y+d*Math.cos(angle),angle+(d<0?Math.PI:0),col)
    }
  }
}
export function parked(c,scene,detail){
  for(const [x,y,angle,color] of scene.cars)vehicle(c,{x,y,angle,color},false,1,detail===1?4:12)
}
const crowns=['#a0c4a4','#a9c7a2','#98bfaa','#b2cfad','#a4c599']
export function plant(scene){
  const rand=rng(1825+scene.area)
  const mask=surface(tw,th)
  const m=mask.getContext('2d',{willReadFrequently:true})
  m.translate(-left,-top)
  placeCars(scene,m)
  m.fillStyle='#545454';m.fillRect(left,top,tw,th)
  for(const k of ['grass','park','wood'])for(const {p} of scene[k])fill(m,p,k==='wood'?'#ffffff':k==='park'?'#e1e1e1':'#999')
  for(const k of ['fields','play','parking','paving','water','houses'])for(const {p} of scene[k]){fill(m,p,'#000');line(m,p,'#000',6.6)}
  for(const {path,width} of scene.roads)line(m,path,'#000',width+6.6)
  line(m,scene.paths,'#000',6);line(m,scene.network,'#000',9)
  const pixels=m.getImageData(0,0,tw,th).data
  const list=[]
  for(let i=0;i<17600;i++){
    const x=rand()*tw|0,y=rand()*th|0,green=pixels[(y*tw+x)*4]
    const w=green>=150?1.13:.9
    if(!green||rand()*243>green)continue
    const r=(2.3+rand()*3.5)*w
    list.push([x+left,y+top,r,Math.floor(rand()*30)])
  }
  scene.trees=list
}
export function trees(c,scene,detail){
  const list=scene.trees
  c.beginPath()
  for(const [x,y,r] of list){c.moveTo(x+1.32*r,y+.45*r);c.arc(x+r*.32,y+.45*r,r,0,TAU)}
  c.fillStyle=detail?'#365d492e':'#4673631c';c.fill()
  for(const [x,y,r,i] of list){
    dot(c,x,y,r,crowns[i%5])
    if(!detail)continue
    dot(c,x-r*.14,y-r*.16,r*.82,'#e3f2c726')
    if(detail>1){
      for(let j=0;j<7;j++){
        const a=i+j*2.4,u=x+Math.sin(a)*r*.58,v=y+Math.cos(a)*r*.58
        dot(c,u+.13,v+.14,r*.39,'#25493911')
        dot(c,u,v,r*.39,crowns[(i+(j%3===0?1:0))%5])
      }
      dot(c,x-r*.1,y-r*.15,r*.58,'#b2d3ac')
      dot(c,x-r*.23,y-r*.29,r*.32,'#d7e6ac50')
    }
  }
}
