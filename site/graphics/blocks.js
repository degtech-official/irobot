import {area,contains,Grid} from '../geo/geometry.js'
import {evergreen,garland,palm} from './scenery.js'
import {beachSpots} from './shore.js'
import {vehicle} from './vehicles.js'
import {cast} from './projection.js'
import {along} from '../core/city.js'
import {box,seg,dot,at,poly,TAU,surface,rng,gradient} from './paint.js'
import {fill,line,bounds,left,top,tw,th} from './layout.js'

const roofs=[['#eeeae1','#f0eee7','#e7e8e3'],['#faf9f5','#f6f7f4','#f8f8f4'],['#f5e7db','#f2ece1','#ebeeec'],['#d7dcda','#dfe1de']]
const soft='#223f5424'
function side(c,h,dy,lights,detail){
  const ring=h.ring,sign=h.winding??=Math.sign(area(ring))
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],u=b.x-a.x,v=b.y-a.y,d=Math.hypot(u,v)
    if(d<1||u*sign>-.2)continue
    if(detail)poly(c,[a.x,a.y,b.x,b.y,b.x,b.y-dy,a.x,a.y-dy],u*v>0?'#cbc9c3':'#b4bec2')
    if(detail===1||h.floors<3||d<5||Math.abs(u)<Math.abs(v))continue
    const n=Math.floor(d/4.2),ax=u*1.52/d,ay=v*1.52/d
    for(let j=0;j<n;j++){
      const x=a.x+u*(j+.5)/n-ax/2,y=a.y+v*(j+.5)/n-ay/2
      if(detail)seg(c,x,y-dy*.54,x+ax,y+ay-dy*.54,'#5a6c798c',dy*.34)
      else if((h.id+i+j*7)%5<2&&!contains(h.rings,{x:x+ax*.5,y:y+ay*.5+dy*.5}))lights.push([x,y,ax,ay,dy])
    }
  }
}
function facade(c,h,lens,lights,s){
  const floors=h.floors===1?1:2,height=floors*3.12+.18,scale=.24/height+lens.slope
  const dx=lens.rot?-scale:0,dy=lens.rot?0:-scale
  const {id}=h
  const wall=s.snow?['#c4d2de','#aebfd0','#bed1d9','#c8cbd3'][id%4]:['#d9d4c9','#cfbfb3','#c1cccb','#c1c8cc'][id%4]
  for(const ring of h.rings){
    const sign=Math.sign(area(ring))*(ring===h.ring?1:-1)
    panel(ring,sign)
  }
  return height*scale
  function panel(ring,sign){
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b.x-a.x,b.y-a.y)
      if(l<.2)continue
      const u=(b.x-a.x)/l,v=(b.y-a.y)/l,normal=lens.rot?-v:u
      if(normal*sign>=-1e-5)continue
      c.save()
      c.transform(u,v,dx,dy,a.x,a.y)
      c.fillStyle=wall;c.fillRect(-.018,-.003,l+.036,height+.01)
      c.fillStyle=gradient(c,0,0,0,height,'#28374618',u*v>0?'#ffffff2e':'#4154641c')
      c.fillRect(0,0,l,height)
      c.fillStyle='#809091aa';c.fillRect(0,0,l,.366)
      c.fillStyle='#f8f6ea';c.fillRect(0,.366,l,.072)
      for(let j=1;j<=floors;j++){
        c.fillStyle='#2d3f461f';c.fillRect(0,j*3.12-.094,l,.108)
        c.fillStyle='#ffffffad';c.fillRect(0,j*3.12,l,.065)
      }
      const n=Math.floor(l/3.39)
      if(n&&Math.abs(normal)>.12&&scale>.12){
        const door=l>=9&&(id+i)%2===0?Math.floor(n/2):-1
        for(let j=0;j<n;j++){
          const x=(j+.5)*l/n
          for(let f=0;f<floors;f++){
            if(!f&&j===door){
              box(c,x-.73,0,1.46,2.45,.025,'#526575','#efebe0',.092)
              box(c,x-.591,.371,1.181,1.889,.018,'#819aad')
              seg(c,x,0,x,2.34,'#51616a',.074)
              seg(c,x-.131,1.118,x-.131,1.59,'#e1e6e5',.045)
              box(c,x-1.08,2.44,2.16,.182,.042,'#414857')
              box(c,x-1.17,2.609,2.34,.148,.039,s.snow?'#ffffff':'#eaeadd')
              if(s.holiday){
                dot(c,x,1.81,.236,null,'#285f46',.087)
                dot(c,x,2.03,.084,'#ec2341')
              }
              continue
            }
            const y=.948+f*3.12
            c.fillStyle='#20313929';c.fillRect(x-.734,y-.066,1.58,1.672)
            c.fillStyle='#f7f6ec';c.fillRect(x-.796,y,1.592,1.598)
            c.fillStyle=(j+i)%2?'#8aa5b5':'#829bab';c.fillRect(x-.708,y+.077,1.416,1.44)
            c.fillStyle='#34455430';c.fillRect(x-.708,y+1.184,1.416,.33)
            seg(c,x-.157,y+.084,x-.157,y+1.509,'#f9f8ee',.067)
            seg(c,x-.873,y,x+.873,y,'#faf9f4',.119)
            if((id+i+j*7+f)%5<2){
              const px=a.x+u*x,py=a.y+v*x
              if(contains(h.rings,{x:px+dx*(y+.8-height),y:py+dy*(y+.8-height)}))continue
              const window=new Path2D()
              window.rect(x-.698,y+.124,.489,1.329);window.rect(x-.107,y+.124,.786,1.329)
              lights.addPath(window,new DOMMatrix([u,v,dx,dy,a.x,a.y]))
            }
          }
        }
      }
      if(s.holiday&&l>3&&Math.abs(normal)>.32)garland(c,.19,2.97,l-.38,.46)
      c.restore()
    }
  }
}
function roof(c,h){
  const {p,ring,rings,floors,kind}=h
  const {x,y,w,h:depth,a}=h.bounds??=bounds(ring)
  if(kind!==3&&(w<12||depth<7||floors<3))return
  const u=Math.cos(a),v=Math.sin(a)
  c.save();c.clip(p,'evenodd')
  at(c,x,y,a)
  const l=-w*.5,t=-depth*.5
  if(kind===3){
    for(let i=l;i<w/2;i+=4.5)seg(c,i,t,i,-t,'#686c7328',.15)
  }else{
    for(let j=t+2;j<-t;j+=10)seg(c,l,j,-l,j,'#8e94931a',.12)
    for(let j=t+5.3;j<-t-2.7;j+=17){
      vents:for(let i=l+5.2;i<-l-3.1;i+=22.4){
        if(h.num&&Math.abs(j)<3&&Math.abs(i)<6)continue
        for(const z of [-2.9,0,2.9])for(const q of [-2.3,2.3]){
          if(!contains(rings,{x:x+(i+z)*u-(j+q)*v,y:y+(i+z)*v+(j+q)*u}))continue vents
        }
        box(c,i-1.11,j-.68,3.8,2.8,.18,'#1a2e3c21')
        box(c,i-1.8,j-1.3,3.6,2.85,.16,'#c7cecb','#abb5b7',.1)
        box(c,i-1.8,j-1.31,3.6,2.38,.13,'#f3f5f2')
        for(let g=-1;g<=1;g++)seg(c,i-1.33,j-.12+g*.34,i-.31,j-.12+g*.34,'#c5cecb',.12)
        dot(c,i+.79,j-.12,.62,'#d7dcd9','#a8b7b6',.08)
        dot(c,i+.79,j-.12,.37,null,'#f4f4f0',.11)
      }
    }
  }
  c.restore();c.restore()
}
export function buildings(c,scene,detail,lens,s){
  const close=detail>2
  if(close)scene.lit=new Path2D()
  if(!detail)scene.windows.length=0
  const shade=new Path2D(),turn=lens?.rot
  for(const h of scene.houses){
    if(!h.shade||h.turn!==turn){
      const sun=Math.min(11,h.floors*.65+1)
      h.shade=new Path2D();h.turn=turn
      cast(h.shade,h.rings,(turn?.74:.55)*sun,(turn?-.55:.74)*sun)
    }
    shade.addPath(h.shade)
  }
  c.fillStyle=detail?'#45566724':'#45566719';c.fill(shade)
  if(close)scene.houses.sort(turn?(a,b)=>a.x1-b.x1:(a,b)=>a.y1-b.y1)
  for(const h of scene.houses){
    const {p,kind}=h
    let rise=detail>1?Math.min(h.rise,1.14):h.rise
    fill(c,p,s.snow?'#9eb1c5':detail?'#b4bfc1':'#c3cbca')
    if(close)rise=facade(c,h,lens,scene.lit,s)
    else side(c,h,rise,scene.windows,detail)
    if(close&&lens.rot)at(c,-rise,0)
    else at(c,0,-rise)
    const tones=s.roofs||roofs[kind],col=tones[h.id%tones.length]
    line(c,p,detail?'#909da882':'#adb8c167',detail?.4:1.12)
    fill(c,p,col)
    if(detail>1)roof(c,h)
    if(s.snow&&detail>1)fill(c,p,'#fcfeff82')
    if(detail){
      c.clip(p,'evenodd')
      line(c,p,'#c2cacda1',.88)
      line(c,p,'#fffffc',.54)
    }else line(c,p,'#ffffffaa',.68)
    c.restore()
  }
}
function field(c,area,playground,detail,s){
  const {p,ring,type}=area
  const rand=rng(area.x0*6+area.y0*14)
  const {x,y,a,w,h}=bounds(ring)
  if(w<1||h<1)return
  const football=type===1&&w>20&&h>16
  const tartan=type===3||type===2
  const color=s.snow?(playground?'#d8dfe6':'#b5d7e5'):playground?'#dfc8b3':tartan?'#d6ac98':football?'#94bcaa':'#c0d0b9'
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
export function courts(c,scene,detail,s){
  for(const a of scene.fields)field(c,a,false,detail,s)
  for(const a of scene.play)field(c,a,true,detail,s)
}
const carPaint=['#fcf9f1','#35424b','#eef0ec','#a8abae','#768995','#d0d5d7','#3a4b60','#8c5651','#7e8184']
function placeCars(scene,m){
  m.fillStyle='#fff';m.fillRect(left,top,tw,th)
  for(const name of ['water','houses','fields','play'])for(const {p} of scene[name])fill(m,p,'#000')
  for(const {path,width,rank} of scene.roads)if(rank)line(m,path,'#000',width+1)
  for(const {p} of scene.rails)line(m,p,'#000',3.1)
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
export function parked(c,scene,detail,lens,s){
  for(const [x,y,angle,color] of scene.cars)vehicle(c,{x,y,angle,color,snow:s.snow,wagon:(x*3+y*7|0)%3===1},false,1,lens.k,lens)
}
function lamps(scene,m){
  const mask=m.getImageData(0,0,tw,th).data,index=new Grid(20)
  scene.lights.length=0
  for(const {line,length,width,rank} of scene.streets){
    if(rank<2&&length<125)continue
    for(let d=15;d<length-9;d+=rank===2?40:71){
      const p=along(line,d),h=width*.5+1.05
      for(const sign of [1,-1]){
        const x=p.x-h*sign*Math.sin(p.angle),y=p.y+h*sign*Math.cos(p.angle)
        const r=Math.floor(x-left),s=Math.floor(y-top)
        if(r<0||r>=tw||s<0||s>=th||mask[4*(s*tw+r)]<70)continue
        const a={x,y}
        if(index.near(a,a,16).some(b=>(x-b.x)**2+(y-b.y)**2<256))break
        index.add(a,a)
        scene.lights.push([x,y,p.angle+(sign===1?0:Math.PI)])
        break
      }
    }
  }
}
function shelters(scene,mask){
  const put=(x,y,a,l,w,type)=>{
    const u=Math.cos(a),v=Math.sin(a),checked=[]
    for(let i=-l;i<=l+.01;i+=l/Math.ceil(l/.45)){
      for(let j=-w;j<=w+.01;j+=w/2){
        const r=Math.floor(x+i*u-j*v-left),s=Math.floor(y+i*v+j*u-top),index=(s*tw+r)*4
        if(r<0||s<0||r>=tw||s>=th||mask[index]<72)return false
        checked.push(index)
      }
    }
    for(const i of checked)mask[i]=0
    scene.furniture.push([x,y,a,type])
    return true
  }
  for(const [x,y] of scene.bus){
    let best=19,site
    for(const road of scene.roads){
      if(!road.rank||x<road.x0-best||x>road.x1+best||y<road.y0-best||y>road.y1+best)continue
      for(let i=1;i<road.line.length;i++){
        const a=road.line[i-1],b=road.line[i],l=b.s-a.s
        if(l<1)continue
        const u=(b.x-a.x)/l,v=(b.y-a.y)/l,s=Math.min(l,Math.max(0,(x-a.x)*u+(y-a.y)*v))
        const px=a.x+u*s,py=a.y+v*s,d=Math.hypot(x-px,y-py)
        if(d>best)continue
        best=d
        const side=(y-py)*u>=(x-px)*v?1:-1
        site={px,py,u:u*side,v:v*side,r:road.width/2}
      }
    }
    if(!site)continue
    const {px,py,u,v,r}=site
    outer:for(const d of [r+2.1,r+5.6,r+7.8]){
      for(const s of [0,-5,5]){
        if(put(px+u*s-v*d,py+v*s+u*d,Math.atan2(v,u),3.36,1.05,3))break outer
      }
    }
  }
  for(const {id,line,length,kind} of scene.walks){
    if(kind==='cross'||length<13)continue
    for(let d=5+id%13,j=0;d<length-5;d+=22,j++){
      const i=(j+id)%6
      if(i===5)continue
      const p=along(line,d),q=along(line,d-1.6),b=along(line,d+1.6)
      const dx=b.x-q.x,dy=b.y-q.y,l=Math.hypot(dx,dy)
      if(l<3.19)continue
      const a=Math.atan2(dy,dx),u=dx/l,v=dy/l
      if(i<=1){
        const side=id%2?1:-1
        for(const z of [side,-side]){
          if(put(p.x-v*2.49*z,p.y+u*2.49*z,z===1?a:a+Math.PI,i?1.21:.73,i?.6:.42,i?0:4))break
        }
      }else if(i===3)scene.furniture.push([p.x+.66*v,p.y-.66*u,a,2])
      else scene.furniture.push([p.x,p.y,a,1])
    }
  }
}
const offsets=Array.from({length:16},(_,i)=>[Math.cos(TAU*i/16),Math.sin(TAU*i/16)])
export function plant(scene){
  const rand=rng(1825+scene.area)
  const mask=surface(tw,th)
  const m=mask.getContext('2d',{willReadFrequently:true})
  m.translate(-left,-top)
  m.lineJoin=m.lineCap='round'
  placeCars(scene,m)
  m.fillStyle='#565656';m.fillRect(left,top,tw,th)
  for(const k of ['grass','park','wood'])for(const {p} of scene[k])fill(m,p,k==='wood'?'#ffffff':k==='park'?'#e1e1e1':'#999')
  for(const {p} of scene.beach){fill(m,p,'#111');line(m,p,'#000',2.1)}
  for(const {p} of scene.cycles)line(m,p,'#000',2.5)
  for(const k of ['fields','play','parking','paving','water','houses'])for(const {p} of scene[k]){fill(m,p,'#000');line(m,p,'#000',.8)}
  for(const {path,width} of scene.roads)line(m,path,'#000',width+.68)
  for(const {p} of scene.rails)line(m,p,'#000',3)
  lamps(scene,m)
  line(m,scene.paths,'#000',2.1);line(m,scene.network,'#000',3.3)
  const pixels=m.getImageData(0,0,tw,th).data
  scene.spots=beachSpots(scene,pixels)
  scene.furniture=[]
  shelters(scene,pixels)
  const list=[],cols=Math.ceil(tw/12),cells=[]
  outer:for(let i=0;i<17700;i++){
    const x=rand()*tw|0,y=rand()*th|0,green=pixels[(y*tw+x)*4]
    if(green<60||rand()*249>green)continue
    const r=(2.65+rand()*2.9)*(green>=150?1.12:.9)
    if(x<r||x>=tw-r||y<r||y>=th-r)continue
    for(const [u,v] of offsets)if(pixels[(Math.floor(y+v*r)*tw+Math.floor(x+u*r))*4]<60)continue outer
    const col=Math.floor(x/12),row=Math.floor(y/12)
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const others=cells[(row+j)*cols+col+i]
      if(others)for(const a of others)if((x-a.x)**2+(y-a.y)**2<((a.r+r)*(green>140?.84:1.04))**2)continue outer
    }
    ;(cells[row*cols+col]??=[]).push({x,y,r})
    list.push([x+left,y+top,r,Math.floor(rand()*30)])
  }
  scene.trees=list.sort((a,b)=>a[1]-b[1])
}
const silhouettes=[]
function canopy(i){
  const rand=rng(i*7891+3706),p=new Path2D()
  const n=10+i%6,step=TAU/n
  p.moveTo(.83,0)
  for(let j=0;j<n;j++){
    const a=step*(j+.5),end=step*(j+1),r=1.02+rand()*.16,s=j+1===n?.83:.77+rand()*.12
    p.quadraticCurveTo(r*Math.cos(a),r*Math.sin(a),s*Math.cos(end),s*Math.sin(end))
  }
  p.closePath()
  return p
}
export function trees(c,scene,detail,lens,s){
  const list=scene.trees
  c.beginPath()
  const sx=lens?.rot?.45:.33,sy=lens?.rot?-.33:.45
  for(const [x,y,r] of list){
    c.moveTo(x+(1+sx)*r,y+sy*r);c.arc(x+sx*r,y+sy*r,r,0,TAU)
  }
  c.fillStyle=s.snow?'#4166821a':detail?'#365d4925':'#4673631c';c.fill()
  for(const [x,y,r,i] of list){
    if(s.snow){evergreen(c,x,y,r,i,detail,lens,s.holiday);continue}
    if(s.palms&&i%3===0){palm(c,x,y,r,i,detail,lens);continue}
    const color=s.crowns[i%5]
    if(!detail){
      dot(c,x,y,r,color)
      dot(c,x-r*.17,y-r*.21,r*.69,'#e5f7cf28')
      continue
    }
    if(detail>2){
      const size=r*.83,height=r*1.04+1.23,dy=height*lens.slope
      at(c,x,y,-lens.turn)
      dot(c,.025,.02,.264,'#5d655336')
      seg(c,0,0,0,-dy,'#6e5948',.214)
      seg(c,-.044,0,-.044,-dy,'#96715d',.079)
      for(const d of [-1,1])seg(c,0,-dy*.45,r*.36*d,-dy*.9,'#765c48',.102)
      c.translate(0,-dy)
      c.scale(size,size/lens.cos)
    }else{
      at(c,x,y)
      c.scale(r,r)
    }
    const p=silhouettes[i]??=canopy(i)
    fill(c,p,color)
    fill(c,p,gradient(c,-.58,-.8,.57,.72,'#eaf9ba66','#1a5d492f'))
    if(detail>1){
      c.clip(p)
      for(let j=0;j<7;j++){
        const a=i+TAU*j/7,u=Math.cos(a)*.56,v=Math.sin(a)*.55,s=.42+.06*Math.sin(j+i)
        at(c,u,v)
        c.scale(s,s)
        const n=(j*3+i)%30
        const part=silhouettes[n]??=canopy(n)
        fill(c,part,gradient(c,-.5,-.7,.6,.77,'#f1ffc33b','#215f4513'))
        c.restore()
      }
      at(c,-.11,-.15)
      c.scale(.69,.66)
      fill(c,p,gradient(c,-.55,-.7,.5,.75,'#e6fbb94a','#325d3612'))
      c.restore()
      if(s.bloom&&(i%5===1||i%5===3)){
        const flowers=rng(i*772+1)
        for(let j=0;j<68;j++){
          const a=TAU*flowers(),r=Math.sqrt(flowers())*.87
          const x=r*Math.cos(a),y=r*Math.sin(a)
          dot(c,x,y,.048,j%4?'#ffe9e8':'#fff9f3')
          dot(c,x,y,.017,'#ec9692')
        }
      }
    }
    c.restore()
  }
}
