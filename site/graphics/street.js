import {box,at,dot,seg,poly,surface,rng} from './paint.js'
import {axis,slab,level,sweep} from './projection.js'
import {segment} from './joints.js'
import {line} from './layout.js'
import {district,sites} from '../core/city.js'
import {garland,star} from './scenery.js'
import {dockAngle} from './couriers.js'

let leaves
export function lawn(c,scene){
  if(!leaves){
    const pic=surface(975,975),q=pic.getContext('2d'),rand=rng(399)
    q.scale(2.5,2.5);q.lineCap='round'
    for(let i=0;i<320;i++){
      const x=rand()*390,y=rand()*390
      if(i<70){
        const color=i%3?'#5c954952':'#f3ffe887'
        for(let j=0;j<4;j++){
          const a=x+rand()*9,b=y+rand()*5
          seg(q,a,b,a-2.7+j*1.6,b-rand()*3-1.6,color,.65+rand()*.84)
        }
        if(i%9===0)for(let j=0;j<4;j++){
          const a=x+rand()*14,b=y+rand()*6
          dot(q,a,b,1.15,'#fffef1ca')
          dot(q,a,b,.56,'#ecbd42')
        }
      }else seg(q,x,y,x+1+rand()*3,y-.68,i%3?'#3c612927':'#fffefaa3',1)
    }
    leaves=c.createPattern(pic,'repeat')
    leaves.setTransform(new DOMMatrix().scale(.0096))
  }
  c.save()
  const {x,y,w,h}=scene.rect
  c.fillStyle=leaves
  c.fillRect(x-1,y-1,w+2,h+2)
  c.restore()
}
// Split the paving at the bisector of each pair of neighbouring paths.
function corner(map,id,i,dir){
  const edge=map.edges[id],line=edge.line
  const p=line[i],q=line[i+dir],l=Math.abs(q.s-p.s),x=(q.x-p.x)/l,y=(q.y-p.y)/l
  let left=0,right=0
  function branch(b){
    const u=b.x-p.x,v=b.y-p.y,cross=x*v-y*u
    const cut=Math.abs(cross)/Math.max(.0001,Math.hypot(u,v)-x*u-y*v)
    if(cross<0)left=Math.max(left,cut)
    else right=Math.max(right,cut)
  }
  if(line[i-dir])branch(line[i-dir])
  else{
    const node=i?edge.b:edge.a
    for(const link of map.points[node].links){
      const other=map.edges[link.id]
      if(other.id!==id&&other.kind!=='cross')branch(other.a===node?other.line[1]:other.line.at(-2))
    }
  }
  return [left,right]
}
function joints({line,id},map){
  const seams=new Path2D(),slabs=new Path2D(),rand=rng(id+451)
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],d=b.s-a.s
    if(d<.4)continue
    const u=(b.x-a.x)/d,v=(b.y-a.y)/d
    const [al,ar]=corner(map,id,i-1,1),[br,bl]=corner(map,id,i,-1)
    const n=Math.max(1,Math.round(d/.719)),step=d/n
    const joint=(s,w,t,z)=>{
      seams.moveTo(a.x+u*s-v*w,a.y+v*s+u*w)
      seams.lineTo(a.x+u*t-v*z,a.y+v*t+u*z)
    }
    if(ar){
      const w=Math.min(1.394,d/(ar+br))
      joint(0,0,ar*w,w)
    }
    if(bl){
      const w=Math.min(1.394,d/(al+bl))
      joint(d,0,d-bl*w,-w)
    }
    for(const w of [-.7,0,.7]){
      const lead=w<0?-w*al:w*ar,end=d-(w<0?-w*bl:w*br)
      if(end>lead)joint(lead,w,end,w)
    }
    for(let j=0;j<=n;j++){
      const s=j===n?d:j*step
      const l=Math.min(1.394,al?s/al:2,bl?(d-s)/bl:2)
      const r=Math.min(1.394,ar?s/ar:2,br?(d-s)/br:2)
      if(l+r>.01)joint(s,-l,s,r)
      if(j===n||rand()>.42)continue
      const w=(Math.floor(rand()*4)-2)*.7
      if(s<Math.max(-w*al,(w+.7)*ar)||d-s-step<Math.max(-w*bl,(w+.7)*br))continue
      const x=a.x+u*s-v*w,y=a.y+v*s+u*w
      slabs.moveTo(x,y);slabs.lineTo(x-v*.7,y+u*.7)
      slabs.lineTo(x-v*.7+u*step,y+u*.7+v*step)
      slabs.lineTo(x+u*step,y+v*step);slabs.closePath()
    }
  }
  return {seams,slabs}
}
function landing(c,x,y,angle){
  at(c,x,y,angle)
  box(c,-2.51,-2.51,5.02,5.02,1.21,'#e7e6e1','#b7beba',.02)
  c.clip()
  for(let i=-3;i<=3;i++){
    const t=i*.72
    seg(c,t,-2.52,t,2.52,'#909b987a',.017)
    seg(c,-2.52,t,2.52,t,'#909b987a',.017)
    seg(c,t+.016,-2.52,t+.016,2.52,'#fffffaae',.017)
    seg(c,-2.52,t+.016,2.52,t+.016,'#fffffaae',.017)
  }
  c.restore()
}
export function paving(c,scene,detail,s){
  const p=scene.network,map=district(scene.area),landings=[]
  if(detail>1){
    const {x,y,w,h}=scene.rect
    for(const node of sites){
      const p=map.points[node]
      if(p.x<x-3||p.x>x+w+3||p.y<y-3||p.y>y+h+3)continue
      const angle=dockAngle(scene,node)
      landings.push([p.x,p.y,angle])
      at(c,p.x,p.y,angle)
      box(c,-2.62,-2.62,5.24,5.24,1.31,'#fffdf7','#a7b3ae',.08)
      c.restore()
    }
  }
  if(detail>2){
    at(c,.066,.094)
    line(c,p,'#31453625',3.31)
    c.restore()
  }
  if(s.snow){
    line(c,p,'#a6bcd273',3.88)
    line(c,p,'#fcfdff',3.69)
  }
  line(c,p,s.snow?'#b3c5d3':'#a8b5ae',3.24)
  line(c,p,'#fffcf6',3.05)
  if(detail<2)return
  line(c,p,'#b7beba',2.93)
  line(c,p,s.walk,2.84)
  c.lineCap='butt'
  for(const e of scene.walks){
    if(e.kind==='cross')continue
    const {seams,slabs}=e.joints??=joints(e,map)
    c.fillStyle='#fffcf790';c.fill(slabs)
    if(detail>2){
      at(c,.009,.012)
      line(c,seams,'#fffefa',.022)
      c.restore()
    }
    line(c,seams,'#949e9a6b',.013)
  }
  c.lineCap='round'
  if(s.snow){
    line(c,p,'#ffffff8f',2.8)
    line(c,p,'#c9d6e331',1.64)
  }
  for(const location of landings)landing(c,...location)
}
function bench(c,a){
  box(c,-1.13,-.54,2.26,1.08,.12,'#dadcd4','#f2f1e9',.04)
  c.beginPath()
  c.roundRect(-.924+a.sx*.45,-.271+a.sy*.45,1.848,.552,.043)
  sweep(c,-.932+a.sx*.54,.24+a.sy*.54,1.864,.064,.013,a.sx*.34,.026+a.sy*.34)
  for(const s of [-1,1]){
    for(const d of [-1,1])segment(c,[s*.711,d*.18],[s*.711+a.sx*.45,d*.18+a.sy*.45],.032)
    segment(c,[s*.71,.26],[s*.71+a.sx*.88,.26+a.sy*.88],.029)
  }
  c.fillStyle='#273b4442';c.fill()
  for(const s of [-1,1]){
    for(const d of [-1,1])seg(c,s*.711,d*.18,s*.711+a.x*.446,d*.18+a.y*.446,'#42555b',.064)
    seg(c,s*.71,.26,s*.71+a.x*.88,.26+a.y*.88,'#31474e',.058)
  }
  slab(c,a,-.91,-.271,1.82,.552,.043,.375,.072,'#815e49','#534741')
  level(c,a,.455)
  for(let i=0;i<5;i++)box(c,-.924,i*.112-.271,1.848,.1,.016,i%2?'#c28b61':'#d69c69')
  for(const s of [-1,1])box(c,s*.71-.022,-.273,.044,.54,.017,'#4e5860')
  c.restore()
  for(let i=0;i<3;i++)slab(c,a,-.932,.24+i*.013,1.864,.064,.013,.539+.119*i,.1,'#a46b46','#d59d70')
}
function planter(c,a,seed,s){
  c.beginPath()
  sweep(c,-.602,-.276,1.204,.552,.091,a.sx*.54,a.sy*.54)
  c.fillStyle='#37563b32';c.fill()
  slab(c,a,-.602,-.276,1.204,.552,.091,0,.37,'#a79c8f','#e3ddd2','#faf8ea',.024)
  level(c,a,.37)
  box(c,-.539,-.212,1.078,.424,.054,'#725445')
  const rand=rng(seed*63)
  for(let i=0;i<29;i++){
    const x=rand()-.5,y=(rand()-.5)*.381,z=.076+rand()*.223
    const px=x+a.x*z,py=y+a.y*z
    if(z>.11&&a.x*a.x+a.y*a.y>.04)seg(c,x,y,px,py,s.snow?'#416661':'#628653',.034)
    dot(c,px,py,.084,s.snow?'#4c7970':i%2?'#65916c':'#80a052')
    dot(c,px-.033,py-.024,s.snow?.066:.042,s.snow?'#f8fdff':'#b1ce7b')
    if(i>10&&!s.snow){
      dot(c,px+.014,py+.017,.04,i%4?'#ef8d77':'#f6edd6')
      dot(c,px+.021,py+.011,.019,'#fadb80')
    }
  }
  c.restore()
}
function light(c,x,y,angle,lens,s){
  const a=axis(angle+lens.turn,lens.slope)
  at(c,x,y,angle)
  const h=4.83,dx=a.x*h,dy=a.y*h
  const u=h*a.sx,v=h*a.sy
  c.beginPath()
  segment(c,[0,0],[u,v],.054)
  segment(c,[u,v],[u,v-.82],.049)
  c.roundRect(u-.143,v-1.26,.286,.653,.128)
  c.fillStyle='#2c3b4e29';c.fill()
  dot(c,0,0,.2,'#859798','#babfba',.04)
  seg(c,0,0,dx,dy,'#3b5058',.096)
  seg(c,0,0,dx,dy,'#829394',.051)
  seg(c,dx,dy,dx,dy-.82,'#42545f',.098)
  box(c,dx-.143,dy-1.26,.286,.653,.128,'#68838b','#e7e5d8',.021)
  box(c,dx-.084,dy-1.169,.168,.454,.077,s.snow?'#fff1c8':'#b8c5c6')
  if(s.holiday){
    at(c,.76*dx,.76*dy,-angle-lens.turn)
    dot(c,0,0,.307,null,'#23705a',.111)
    for(let i=0;i<8;i++)dot(c,.31*Math.cos(i*.786),.31*Math.sin(i*.786),.046,i%2?'#fff3c0':'#ee3441')
    star(c,0,0,.139);c.restore()
  }
  c.restore()
}
function shelter(c,a){
  const u=2.58*a.sx,v=2.58*a.sy
  c.beginPath()
  c.roundRect(-3.2+u,-.91+v,6.4,1.82,.14)
  for(const x of [-3.039,3.039])for(const y of [-.64,.77])segment(c,[x,y],[x+u,y+v],.051)
  c.fillStyle='#35465842';c.fill()
  for(const s of [-1,1]){
    const x=3.039*s
    poly(c,[x,-.64,x,.77,x+a.x*2.47,.77+a.y*2.47,x+a.x*2.47,-.64+a.y*2.47],'#92b9c15c')
    seg(c,x,-.64,x,.77,'#547983',.077)
    for(const y of [-.64,.77])seg(c,x,y,x+a.x*2.49,y+a.y*2.49,'#536675',.101)
  }
  slab(c,a,-3.2,-.91,6.4,1.82,.14,2.45,.13,'#6e8893','#adc9ce','#82959e',.071)
  level(c,a,2.58)
  box(c,-3.16,-.872,6.32,.224,.06,'#fbfff7')
  for(let j=-2;j<3;j++)seg(c,1.04*j,-.58,1.04*j,.805,'#efffff',.055)
  box(c,-3.04,-.366,.64,.84,.042,'#5478a1')
  box(c,-2.947,-.265,.454,.635,.066,'#f7f6f1')
  box(c,-2.89,-.167,.34,.395,.039,'#5478a1')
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
function snowCourier(c,x,y,lens){
  at(c,x,y,-lens.turn)
  c.beginPath()
  segment(c,[.043,.061],[.215,.295],.35,.298)
  segment(c,[.215,.295],[.278,.38],.29,.224)
  for(const d of [-1,1])segment(c,[d*.23+.12,.164],[d*.514+.18,.243],.017)
  c.fillStyle='#355d8136';c.fill()
  const h=lens.sin
  c.scale(1,1/lens.cos)
  for(const d of [-1,1]){
    seg(c,d*.23,-.512*h,d*.514,-.76*h,'#745440',.034)
    seg(c,d*.423,-.693*h,d*.452,-.89*h,'#745440',.028)
    for(let i=-1;i<2;i++){
      const u=d*.298,v=i*.171*lens.cos-.115*h
      dot(c,u,v,.113,'#425978','#ecf5fb',.014)
      dot(c,u,v,.053,'#96acbc')
    }
  }
  const ball=(x,y,r)=>{
    const g=c.createRadialGradient(x-.117,y-.13,.014,x,y,r)
    g.addColorStop(0,'#fff');g.addColorStop(.58,'#f3fcff');g.addColorStop(1,'#b4d7ec')
    dot(c,x,y,r,g,'#f9ffff',.014)
  }
  ball(0,-.394*h,.352)
  if(h>.2)for(const z of [.341,.488])dot(c,0,.263*lens.cos-z*h,.028,'#405369')
  seg(c,.188,-.56*h,.311,.257*lens.cos-.26*h,'#c81938',.088)
  seg(c,-.204,-.653*h,.204,-.653*h,'#ef2542',.149)
  ball(0,-.924*h,.292)
  const face=.179*lens.cos-.94*h
  box(c,-.235,face-.099,.47,.193,.094,'#142339','#d8e6e9',.013)
  for(const d of [-1,1]){
    const x=.101*d
    seg(c,x-.034,face+.012,x,face-.019,'#55e4f8',.027)
    seg(c,x,face-.019,x+.034,face+.012,'#55e4f8',.027)
  }
  const hat=-.068*lens.cos-1.144*h
  seg(c,-.132,hat,.128,hat,'#e2233e',.182)
  seg(c,-.012,hat,-.178,hat-.183*h,'#e2233e',.127)
  seg(c,-.184,hat+.065,.171,hat+.065,'#fff',.062)
  dot(c,-.211,hat-.187*h,.072,'#fff')
  c.restore()
}
export function streetFurniture(c,scene,lens,s){
  for(const [x,y,a,type] of scene.furniture){
    if(s.snow&&type===4&&Math.floor(x+y)%5===0)snowCourier(c,x,y,lens)
    else if(type===1)grate(c,x,y,a)
    else if(type===2)cover(c,x,y)
    else{
      at(c,x,y,a)
      const axes=axis(a+lens.turn,lens.slope)
      if(!type)bench(c,axes)
      else if(type===3)shelter(c,axes)
      else planter(c,axes,x+y,s)
      if(s.snow&&(!type||type===3)){
        const z=type===3?2.586:.91
        level(c,axes,z)
        if(type===3){
          box(c,-3.18,-.9,6.36,1.787,.14,'#f3f9ffdd')
          if(s.holiday)garland(c,-3,-.727,6,.29,.72)
        }else box(c,-.93,.253,1.86,.074,.034,'#fff')
        c.restore()
      }
      c.restore()
    }
  }
  if(lens.k>17)for(const [x,y,a] of scene.lights)light(c,x,y,a,lens,s)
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
