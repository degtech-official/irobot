import {along} from '../core/city.js'
import {box,seg,dot,at,poly,gradient,TAU,surface} from './paint.js'
import {fill,line,bounds,left,top,tw,th} from './layout.js'

const roofs=[['#d8d6ca','#e5e2dc','#babebd','#b7c1c6'],['#edece8','#f4f3ef','#eeefed','#e6e5df','#dfe2e2'],['#e1d4c7','#dbdcd8','#e6dfce','#d3dadd'],['#bcbdb9','#c9cbc8']]
const soft='#223f5433'
function side(c,h,dy,lights,rand){
  const ring=h.ring
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],u=b.x-a.x,v=b.y-a.y,d=Math.hypot(u,v)
    if(d<2||Math.abs(u)<.8)continue
    const light=u*v>0
    poly(c,[a.x,a.y,b.x,b.y,b.x,b.y-dy,a.x,a.y-dy],light?'#a4a39c':'#848d96')
    if(h.floors<3||d<5)continue
    for(let j=2.3;j<d-1;j+=4.4){
      const x=a.x+u*j/d,y=a.y+v*j/d-.65
      const ax=u*1.6/d,ay=v*1.6/d
      seg(c,x,y,x+ax,y+ay,'#414857a3',.9)
      if(rand()<.52&&Math.abs(u)>Math.abs(v))lights.push([x,y,ax,ay])
    }
  }
}
function units(c,h,rand){
  const {p,ring,floors,kind}=h
  const {x,y,w,h:depth,a}=bounds(ring)
  c.save();c.clip(p,'evenodd')
  at(c,x,y,a)
  const l=-w*.5,t=-depth*.5
  if(kind===3){
    for(let x=l;x<w/2;x+=3.8)seg(c,x,t,x,-t,'#686c7342',.55)
  }else if(w>12&&depth>7){
    const shift=rand()
    if(floors>=3){
      const pitch=kind===1?17:24
      for(let j=t+6.6;j<-t+4;j+=13){
        seg(c,l,j-5,-l,j-5,'#8e949335',.45)
        for(let i=l+5;i<-l-3;i+=pitch){
          box(c,i+.9,j-.6,4.2,3.8,.22,'#1a2e3c33')
          box(c,i,j-1.6,4,3.25,.25,'#c7c9c7','#9ba4a6',.4)
          box(c,i,j-1.6,3.5,2.4,.15,'#f3f5f0')
          box(c,i+6.8,j+1.6,1.3,1.5,.18,'#8c9699')
          if(shift<.68)box(c,i+9,j+1.6,1.2,1.4,.18,'#8c9699')
        }
      }
    }else{
      for(let j=t+4;j<-t;j+=9)seg(c,l,j,-l,j,'#73787730',.65)
      if(shift<.58)box(c,l+2,t+3,Math.min(w-4,9),3,.25,'#71828962')
    }
  }
  c.restore();c.restore()
}
export function buildings(c,scene,rand){
  scene.windows.length=0
  for(const h of scene.houses){
    const dy=Math.min(5.5,.48+h.floors*.29)
    h.rise=dy
    const sun=Math.min(24,h.floors*1.21+1.1)
    const shade=new Path2D(h.p),dx=sun*.73,sy=sun*.52
    for(let i=1,n=Math.ceil(sun/3);i<=n;i++)
      shade.addPath(h.p,new DOMMatrix().translate(i*dx/n,i*sy/n))
    at(c,dx,sy);line(c,h.p,'#37414810',4);c.restore()
    c.fillStyle='#3345563d';c.fill(shade)
    at(c,1,1);line(c,h.p,'#3443582a',3);fill(c,h.p,soft);c.restore()
  }
  for(const h of scene.houses){
    const {p,rise,kind}=h
    fill(c,p,'#8f989e')
    side(c,h,rise,scene.windows,rand)
    at(c,0,-rise)
    const tones=roofs[kind],col=tones[Math.floor(rand()*tones.length)]
    line(c,p,'#656e737d',1.45)
    fill(c,p,col)
    units(c,h,rand)
    line(c,p,'#fafaf5',1)
    if(h.floors>2){c.clip(p,'evenodd');line(c,p,'#fffdf9a6',3)}
    c.restore()
  }
}
function field(c,area,playground,rand){
  const {p,ring,type}=area
  const {x,y,a,w,h}=bounds(ring)
  if(w<1||h<1)return
  const football=type===1&&w>20&&h>16
  const tartan=type===3||type===2
  const color=playground?'#d9b69a':tartan?'#c08c77':football?'#8fb09c':'#b3bfa4'
  line(c,p,'#f7f5ea',2.5);fill(c,p,color)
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
export function courts(c,scene,rand){
  for(const a of scene.fields)field(c,a,false,rand)
  for(const a of scene.play)field(c,a,true,rand)
}
const carPaint=['#fcf9f1','#35424b','#eef0ec','#a8abae','#768995','#d0d5d7','#3a4b60','#8c5651','#7e8184']
export function parked(c,scene,rand){
  for(const {line,length,width,rank} of scene.roads){
    if(rank||length<30||width<3)continue
    const d=(rand()>.5?-1:1)*.92
    for(let i=5+rand()*11;i<length-5;i+=7.3){
      if(rand()<.34)continue
      const {x,y,angle}=along(line,i)
      at(c,x,y,angle);c.translate(0,d)
      const col=carPaint[Math.floor(rand()*carPaint.length)]
      box(c,-1.7,-.45,4.6,2.1,.42,'#26385168')
      box(c,-2.25,-1,4.5,2,.4,col)
      box(c,-1.5,-.88,2.7,1.76,.3,'#484f59')
      box(c,-1,-.8,1.5,1.6,.18,col)
      c.restore()
    }
  }
  for(const {ring,p} of scene.parking){
    const {x,y,w,h,a}=bounds(ring)
    if(w<4||h<3)continue
    c.save();c.clip(p,'evenodd')
    at(c,x,y,a)
    for(let row=0;row<Math.min(8,Math.max(1,Math.floor(h/8)));row++){
      const py=-h/2+3.1+row*8
      for(let i=-w/2+1.7;i<w/2;i+=2.95){
        seg(c,i-1.5,py-2.45,i-1.5,py+2.45,'#f8f6e2af',.35)
        if(rand()<.38)continue
        const color=carPaint[Math.floor(rand()*carPaint.length)]
        box(c,i-.4,py-1.7,2.2,4.7,.5,'#646b708a')
        box(c,i-1,py-2.2,2,4.4,.45,color)
        box(c,i-.83,py-1.48,1.66,2.67,.35,'#434d58')
        box(c,i-.79,py-.8,1.57,1.57,.29,color)
      }
    }
    c.restore();c.restore()
  }
}
const leaves=[['#658562','#91ac70','#b1c48b'],['#628657','#95ac77','#b3ca8e'],['#477762','#719e79','#9fbe94'],['#5d8868','#89b194','#a8c9a0'],['#819262','#a3b679','#c6ce91']]
function grove(){
  const pic=surface(48*30,48),b=pic.getContext('2d')
  for(let i=0;i<30;i++){
    b.setTransform(1,0,0,1,i*48,0)
    const [rim,mid,lite]=leaves[i%leaves.length]
    const crown=14+Math.cos(i*31)*2
    dot(b,25,25,crown,rim)
    dot(b,22,22,crown,mid)
    for(let k=0;k<15;k++){
      const a=k*2.4,d=crown*(.35+.48*Math.sin(k*21+i)),x=23+Math.cos(a)*d,y=23+Math.sin(a)*d
      const r=4+.65*Math.sin(i+k*11)
      dot(b,x+1.6,y+2,r,rim+'56')
      dot(b,x,y,r,k%3?mid:lite)
    }
    const g=gradient(b,8,7,27,34,'#ffffe04d','#192c3500')
    dot(b,21,21,crown*.9,g)
  }
  return pic
}
let bank
// A low-resolution mask keeps tree crowns off roofs, courts, and pavements.
export function trees(c,scene,rand){
  bank??=grove()
  const mask=surface(tw,th)
  const m=mask.getContext('2d',{willReadFrequently:true})
  m.translate(-left,-top)
  m.fillStyle='#545454';m.fillRect(left,top,tw,th)
  for(const k of ['grass','park','wood'])for(const {p} of scene[k])fill(m,p,k==='wood'?'#ffffff':k==='park'?'#e1e1e1':'#999')
  for(const k of ['fields','play','parking','paving','water','houses'])for(const {p} of scene[k]){fill(m,p,'#000');line(m,p,'#000',6.6)}
  for(const {path,width} of scene.roads)line(m,path,'#000',width+6.6)
  line(m,scene.paths,'#000',6);line(m,scene.network,'#000',9)
  const pixels=m.getImageData(0,0,tw,th).data
  const list=[]
  for(let i=0;i<51400;i++){
    const x=rand()*tw|0,y=rand()*th|0,green=pixels[(y*tw+x)*4]
    const w=green>=150?1.13:.9
    if(!green||rand()*243>green)continue
    const r=(3.4+rand()*5.7)*w
    list.push([x+left,y+top,r,Math.floor(rand()*30)])
  }
  c.beginPath()
  for(const [x,y,r] of list){c.moveTo(x+1.1*r,y+.4*r);c.arc(x+r*.36,y+.4*r,r*.74,0,TAU)}
  c.fillStyle='#2f554547';c.fill()
  for(const [x,y,r,i] of list)c.drawImage(bank,i*48,0,48,48,x-r,y-r,2*r,2*r)
}
