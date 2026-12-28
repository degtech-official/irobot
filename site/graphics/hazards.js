import {along} from '../core/city.js'
import {winter} from '../core/seasons.js'
import {routes} from '../core/map.js'
import {layout,line} from './layout.js'
import {at,dot,seg,box,poly,clamp,gradient,rng,TAU} from './paint.js'

const bypass=new WeakMap()
function alternate(c,g,walks,k){
  const net=routes(g),e=net.edges[g.closed]
  let path=bypass.get(net)
  if(!path){
    path=new Path2D()
    for(const id of net.path(e.a,e.b))path.addPath(walks[id].p)
    bypass.set(net,path)
  }
  const u=clamp(1/k,.054,1.9)
  line(c,path,'#ffffffaa',3.65*u)
  line(c,path,'#1b577acc',1.85*u,[2*u,4.6*u])
}

function puddle(c,s){
  c.scale(s,s)
  c.beginPath()
  c.ellipse(0,0,1.13,.53,0,0,TAU)
  c.ellipse(.62,.27,.68,.39,.2,0,TAU)
  c.ellipse(-.51,-.24,.42,.49,0,0,TAU)
  c.fillStyle=gradient(c,0,-.7,0,.68,'#5295b8','#bfeaf3')
  c.fill()
  dot(c,-1.29,.21,.08,'#7db7cb')
  dot(c,.62,-.69,.13,'#68abc8')
  seg(c,-.86,.13,-.41,.13,'#f1ffffba',.064)
  seg(c,-.62,.24,.31,.24,'#faffff',.059)
  seg(c,.41,-.26,.66,-.26,'#d7f4ffe6',.054)
}
function glaze(c,s,t){
  c.scale(s,s)
  if(s<.73){
    poly(c,[-1.31,-.85,-.54,-1.03,-.21,.46],'#f4ffff68')
    seg(c,-1.25,-.84,-.23,-.04,'#ecffff99',.023)
    seg(c,-.23,-.04,.21,-.19,'#ecffffaa',.017)
    seg(c,.21,-.19,.67,.59,'#ecffff99',.022)
    seg(c,.67,.59,1.22,.93,'#ebffff8a',.017)
    seg(c,-.23,-.04,-.43,.83,'#f8ffffb5',.014)
    seg(c,-.43,.83,-.2,1.19,'#eaffff99',.01)
    return
  }
  if(s>.88)poly(c,[-1.26,-1,-.48,.61,-1.17,.92],'#eaffff52')
  poly(c,[-.65,-.69,-.38,-.69,.57,.67,.26,.67],'#e8ffffad')
  poly(c,[-.18,-.69,-.07,-.69,.91,.67,.77,.67],'#f4ffffba')
  seg(c,-.11,-.26,.23,.21,'#ffffffd6',.046)
  const r=.084+.082*Math.cos(t*2.7)
  dot(c,.35,.3,r*1.6,'#ffffff33')
  seg(c,.35,.3-r,.35,.3+r,'#fff',.043)
  seg(c,.35-r,.3,.35+r,.3,'#fff',.043)
}
const inView=(a,b)=>a.x0<b.x+b.w+2&&a.x1>b.x-2&&a.y0<b.y+b.h+2&&a.y1>b.y-2
export function surfaceWeather(c,g,k,t,rect){
  const {walks}=layout(g.area)
  if(g.driftUntil&&k>.6&&k<20)alternate(c,g,walks,k)
  if(!g.slick?.length)return
  const snow=winter(g),u=clamp(1/k,.21,2.1)
  for(const id of g.slick){
    const e=walks[id]
    if(!inView(e,rect))continue
    if(k<4.2){
      line(c,e.p,'#f6ffffe0',Math.max(3,10*u))
      line(c,e.p,snow?'#057ba9':'#4473ac',Math.max(2.5,7.8*u))
      line(c,e.p,snow?'#6deaff':'#94ccf5',Math.max(1.7,5.3*u))
      line(c,e.p,'#f5ffffe0',1.4*u,[2*u,7*u])
      continue
    }
    line(c,e.p,snow?'#5097b96b':'#5094bf33',2.75)
    if(snow){
      line(c,e.p,'#d5faffe8',2.6)
      line(c,e.p,'#8bd5efa8',2.46)
      line(c,e.p,'#51acdb4a',2.24)
    }
    const p={},rand=rng(id*381+78)
    for(let d=Math.min(e.length*.45,1.56);d<e.length;d+=2.18+rand()*1.97){
      along(e.line,d,p)
      const s=.62+rand()*.36,v=(rand()-.5)*.8
      if(p.x<rect.x-2||p.x>rect.x+rect.w+2||p.y<rect.y-2||p.y>rect.y+rect.h+2)continue
      at(c,p.x,p.y,p.angle)
      c.translate(0,v)
      if(snow)glaze(c,s,t+d)
      else puddle(c,s)
      c.restore()
    }
  }
}

function powder(c,x,y,r){
  dot(c,x+.04,y+.06,r*1.04,'#51789832')
  dot(c,x,y,r,gradient(c,x,y-r,x+.34*r,y+r,'#ffffff','#b0cde4'))
  dot(c,x-.16*r,y-.26*r,.7*r,'#ffffffaa')
}
let contour
function mound(){
  const p=new Path2D()
  p.moveTo(-1,-.47)
  p.bezierCurveTo(-1.39,-1.16,-.52,-1.65,-.13,-1.5)
  p.bezierCurveTo(.36,-2.14,1.27,-1.63,.88,-.73)
  p.bezierCurveTo(1.7,-.31,.73,.58,.82,.83)
  p.bezierCurveTo(.98,1.68,.17,1.99,-.48,1.54)
  p.bezierCurveTo(-1.05,1.66,-1.4,.78,-1.03,.31)
  p.bezierCurveTo(-1.4,-.01,-1.32,-.34,-1,-.47)
  p.closePath()
  return p
}
export function snowbank(c,g,k,rot){
  const e=layout(g.area).walks[g.closed],p=along(e.line,e.length*.5)
  if(k<12){
    const u=clamp(1/k,.14,2.4)
    line(c,e.p,'#ffffffc4',8*u)
    line(c,e.p,'#456285b0',3.24*u,[1.26*u,6.8*u])
  }
  const scale=clamp(5/k,1,6)
  at(c,p.x,p.y,p.angle)
  c.scale(scale,scale)
  contour??=mound()
  const a=-p.angle-(rot?Math.PI/2:0),x=Math.sin(a),y=-Math.cos(a)
  for(const [d,s,color] of [[-.23,1.05,'#395a7f34'],[0,1,'#93b4d2'],[.045,.989,'#b9d1e4'],[.13,.955,gradient(c,x*.64,y*.7,-x,-y,'#fbfeff','#cddfef')],[.26,.84,gradient(c,x,.86*y,-x,-y,'#fff','#eaf4fb')]]){
    at(c,d*x,d*y)
    c.scale(s,s);c.fillStyle=color;c.fill(contour);c.restore()
  }
  if(k>9){
    for(const [u,v,r] of [[-.02,-.46,.86],[.48,.16,.58],[-.44,.68,.73],[.24,1.16,.35],[-.71,-.86,.42]]){
      const f=c.createRadialGradient(u+x*r*.34,v+y*r*.34,0,u,v,r)
      f.addColorStop(0,'#ffffff');f.addColorStop(.63,'#f6fcffc8');f.addColorStop(1,'#dbedfb09')
      dot(c,u,v,r,f)
    }
    const rand=rng(5071)
    for(let i=0;i<94;i++){
      const u=(rand()-.5)*3.14,v=(rand()-.5)*3.62
      if(Math.abs(u)>1.16&&i%3===0)powder(c,u,v,.033+rand()*.122)
      else dot(c,u,v,.006+rand()*.024,i%3?'#ffffffca':'#8cb0d03f')
    }
  }
  c.restore()
}
export function hazardSign(c,x,y,r,kind){
  at(c,x,y)
  c.scale(r,r)
  dot(c,.02,.12,1.15,'#14324635')
  dot(c,0,0,1,kind==='drift'?'#f33144':kind==='ice'?'#056893':'#3c64a2','#fff',.18)
  if(kind==='drift'){
    box(c,-.64,-.18,1.28,.36,.08,'#fff')
  }else if(kind==='ice'){
    for(let i=0;i<6;i++){
      seg(c,0,0,.7,0,'#fff',.14)
      seg(c,.415,0,.575,.185,'#fff',.122)
      seg(c,.415,0,.575,-.185,'#fff',.122)
      c.rotate(TAU/6)
    }
  }else{
    c.beginPath()
    c.moveTo(0,-.76);c.bezierCurveTo(.19,-.45,.53,-.11,.53,.17)
    c.arc(0,.17,.53,0,Math.PI)
    c.bezierCurveTo(-.53,-.11,-.19,-.45,0,-.76)
    c.fillStyle='#fff';c.fill()
    seg(c,-.31,.2,-.18,.36,'#5789b8',.13)
  }
  c.restore()
}
