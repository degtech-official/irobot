import {at,box,seg,dot,TAU,rng,surface,poly} from './paint.js'
import {person} from './people.js'
import {left,top,tw} from './layout.js'
import {W,H} from '../core/city.js'

const radius=1.58,turn=Math.PI*radius
// The street mask has one pixel per metre. Only unoccupied sand has value 17.
export function beachSpots(scene,pixels){
  const rand=rng(scene.area+719),spots=[]
  if(!scene.beach.length)return spots
  const clear=(x,y)=>pixels[4*(Math.floor(x-left)+Math.floor(y-top)*tw)]===17
  const cols=Math.ceil(W/14),cells=[]
  for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8){
    const u=x+rand()*8,v=y+rand()*8
    if(!clear(u,v)||rand()<.16)continue
    const ix=u/14|0,iy=v/14|0,index=iy*cols+ix
    let close=false
    for(let i=-1;i<=1&&!close;i++)for(let j=-1;j<=1;j++){
      if(cells[index+i+j*cols]?.some(([px,py])=>(px-u)**2+(py-v)**2<115)){close=true;break}
    }
    if(close)continue
    for(let n=0;n<3;n++){
      const a=rand()*TAU,d=n===2?2:2+rand()*1.69
      const dx=Math.cos(a),dy=Math.sin(a)
      let free=true
      for(let j=-2;j<=2&&free;j+=.8)for(let i=-d-1.8;i<d+2.35;i+=.68){
        if(!clear(u+i*dx-j*dy,v+i*dy+j*dx)){free=false;break}
      }
      if(free){
        const q=[u,v,a,d,Math.floor(rand()*6000)]
        ;(cells[index]??=[]).push(q)
        spots.push(q)
        break
      }
    }
  }
  return spots
}
export function promenade(d,s,p={}){
  const end=d*2,half=end+turn
  s%=half*2
  const reverse=s>=half?-1:1
  if(reverse<0)s-=half
  const angle=Math.max(0,s-end)/radius
  p.x=reverse*(Math.min(s,end)-d+Math.sin(angle)*radius)
  p.y=-reverse*Math.cos(angle)*radius
  p.angle=angle+(reverse<0?Math.PI:0)
  return p
}

let sand
export function texture(c,scene){
  if(!scene.beach.length)return
  if(!sand){
    sand=surface(768,768)
    const b=sand.getContext('2d'),rand=rng(2696)
    b.lineCap='round'
    for(let i=0;i<1300;i++){
      const x=rand()*768,y=rand()*768,r=.54+rand()*1.7
      dot(b,x,y,r,i%2?'#ae681635':'#fff9cc85')
      if(i%11===0){
        const w=4+rand()*32
        seg(b,x,y,x+w,y-w*.15,'#cb8e403b',1.8)
        seg(b,x-1,y-2,x+w,y-2-w*.15,'#fffae784',1.3)
      }
    }
  }
  const p=c.createPattern(sand,'repeat')
  p.setTransform(new DOMMatrix().scale(1/72))
  c.fillStyle=p
  for(const {p} of scene.beach)c.fill(p,'evenodd')
}

const paints=['#ff624f','#368bbe','#3bc4be','#e85676','#ffaf23','#387f87','#ca4850']
const swimsuit={wear:'swim'}
function parasol(c,k,id,lens){
  const color=paints[id%paints.length]
  if(k<7){dot(c,0,0,.92,color);return}
  dot(c,.43,.58,.98,'#85673f3d')
  dot(c,0,0,.135,'#ba9b69')
  seg(c,0,0,0,-1.95*lens.slope,'#806145',.065)
  seg(c,-.016,0,-.016,-1.95*lens.slope,'#fff2dc',.026)
  c.translate(0,-1.88*lens.slope)
  c.rotate(id)
  dot(c,0,0,1.015,'#9b795754')
  dot(c,0,0,1,'#fffbee')
  for(let i=0;i<10;i+=2){
    c.beginPath();c.moveTo(0,0);c.arc(0,0,1,0,TAU/10);c.closePath()
    c.fillStyle=color;c.fill()
    seg(c,0,0,1,0,'#2c100f26',.018)
    c.rotate(TAU/5)
  }
  if(k>16){
    const g=c.createRadialGradient(-.12,-.1,.1,0,0,1)
    g.addColorStop(0,'#fff9ec36');g.addColorStop(1,'#5d312115')
    dot(c,0,0,1,g)
    dot(c,0,0,.069,'#f8f2e7','#8d7773',.013)
  }
}
function towel(c,id,k){
  at(c,.84,.05,id%9*.043-.2)
  box(c,-.89,-.39,1.82,.82,.036,'#92683e31')
  box(c,-.91,-.41,1.82,.82,.032,paints[(id+3)%paints.length])
  for(let i=-3;i<=3;i++)box(c,i*.26-.064,-.41,.128,.82,0,'#fffae8')
  if(k>22){
    for(const s of [-1,1])for(let i=0;i<10;i++)seg(c,.91*s,i*.08-.36,.969*s,i*.08-.38,'#fff9e3',.022)
    for(const s of [-1,1]){
      at(c,1.22,s*.084,-.49+s*.23)
      box(c,-.14,-.053,.28,.106,.051,'#284871')
      seg(c,-.032,-.041,.055,0,'#f3733a',.023)
      seg(c,-.032,.041,.055,0,'#f3733a',.023)
      c.restore()
    }
  }
  c.restore()
}

function castle(c,lens){
  dot(c,.12,.17,.77,'#92623644')
  for(const [x,y,r,h] of [[-.31,-.23,.26,.42],[.27,-.23,.26,.42],[0,0,.32,.71],[-.32,.27,.25,.36],[.33,.27,.25,.36]]){
    const top=y-h*lens.slope
    seg(c,x,y,x,top,'#c78135',r*2)
    dot(c,x,top,r,'#e5ac5c','#fff0ad',.029)
    dot(c,x,top,r*.64,'#b77d3f')
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      dot(c,x+Math.cos(a)*r*.85,top+Math.sin(a)*r*.85,.047,'#ffe7a0')
    }
  }
  seg(c,0,-.71*lens.slope,0,-1.34*lens.slope,'#825934',.03)
  const v=-1.34*lens.slope
  poly(c,[0,v,.327,v-.048,.218,v+.06,.344,v+.14,0,v+.165],'#ed1638')
  box(c,.053,v+.023,.1,.111,.032,'#fff6dc')
  seg(c,.064,v+.063,.143,v+.063,'#182539',.031)
}

function prints(c,d,distance,p){
  const step=1.39/2,size=Math.floor(distance/step)
  c.save()
  for(let i=0;i<10;i++){
    const j=size-i
    promenade(d,j*step+2*(4*d+turn),p)
    at(c,p.x,p.y,p.angle)
    const side=j%2?1:-1
    c.globalAlpha=(10-i)*.02
    c.translate(0,side*.098)
    box(c,-.087,-.044,.18,.088,.042,'#aa641e')
    dot(c,.122,-side*.025,.026,'#aa641e')
    c.restore()
  }
  c.restore()
}
export function shore(c,spots,t,k,near,lens){
  if(k<1.6||!spots?.length)return
  const p={}
  for(const [x,y,a,d,id] of spots){
    if(!near(x,y,6)||k<3.6&&id%3)continue
    at(c,x,y,a)
    if(id%23===2&&k>6){
      at(c,0,0,-a-lens.turn);castle(c,lens);c.restore()
    }else if(id%4!==2){
      if(k>4)towel(c,id,k)
      if(id%4!==1){
        at(c,-1.1,0,-a-lens.turn)
        parasol(c,k,id,lens)
        c.restore()
      }
    }
    const distance=id+(1+id%7*.06)*t
    if(k>20)prints(c,d,distance,p)
    promenade(d,distance,p)
    c.translate(p.x,p.y);c.rotate(-a-lens.turn)
    c.scale(1/k,1/lens.ky)
    person(c,0,0,a+p.angle+lens.turn,id,TAU*distance/1.39,false,Math.max(k,3),lens,false,0,swimsuit)
    c.restore()
  }
}
