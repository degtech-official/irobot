import {W,H,points,path} from '../core/map.js'
import {canBuild,num,TIMEOUT} from '../core/game.js'
import {box,dot,town} from './town.js'

const ink='#17181d',red='#f21c2c',purple='#8047ec',orange='#ff761e',white='#fff'
const fork=new Path2D('M-10 -10V-3Q-10 1 -6 1Q-2 1 -2 -3V-10M-6 -10V10 M8 10V-10 Q3 -9 3 2H8')
const bolt=new Path2D('M2 -14L-11 2Q-12 4 -9 4H-2L-4 13Q-4 15 -2 13L11 -2Q12 -4 9 -4H2L4 -13Q4 -16 2 -14')
const home=new Path2D('M-9 -1L0 -9L9 -1 M-7 -2V7H-2V2H2V7H7V-2')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))

function text(c,s,x,y,color,size=12){
  c.font='750 '+size+'px Golos, sans-serif';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.fillText(s,x,y+.5)
}
function shadow(c){
  c.shadowColor='#20263840';c.shadowBlur=6;c.shadowOffsetY=3
}
function flat(c){c.shadowColor='transparent'}
function station(c,type,count){
  const base=type==='base',r=base?24:21,col=base?purple:orange
  shadow(c);box(c,-r,-r,r*2,r*2,base?15:13,col,white,3);flat(c)
  if(base){
    c.fillStyle=white;c.fill(bolt)
    dot(c,20,-20,11,ink,white,2)
    text(c,count,20,-20,white,count<10?12:10)
  }else{
    c.strokeStyle=white;c.lineWidth=2.8;c.stroke(fork)
  }
}
function client(c,o){
  const late=o.left<12
  shadow(c);dot(c,0,0,19,white);flat(c)
  dot(c,0,0,15.5,'#ffdb4f','#ffca1c',3)
  c.beginPath();c.arc(0,0,15.5,-Math.PI/2,Math.PI*(1.5-2*o.left/TIMEOUT))
  c.strokeStyle=late?red:ink;c.lineWidth=3.3;c.stroke()
  c.strokeStyle=ink;c.lineWidth=2.2;c.stroke(home)
}
function rover(c,r,angle,now,showTag){
  c.save();c.rotate(angle)
  for(const x of [-11,0,11])for(const y of [-12,12])box(c,x-4.9,y-3,9.8,6,2.4,'#191a1e')
  shadow(c);box(c,-17,-11.5,34,23,6,white,ink,2.2);flat(c)
  box(c,-12,-11,5,22,1,red)
  box(c,7,-10.8,9,21.6,4,ink)
  for(const y of [-4,4])box(c,11,y-2,2.4,4,1.2,white)
  if(r.mode==='drop'){
    box(c,-9,-8,15,16,2.5,'#12be79','#087e54',1.2)
    box(c,-3,-7.2,3,14.4,0,'#acf1c8')
  }
  c.restore()
  if(r.wait>0){
    const y=-34+(reduced.matches?0:3*Math.sin(now/145))
    shadow(c);dot(c,0,y,14,red,white,2);flat(c)
    text(c,'!',0,y+1,white,19)
  }else if(showTag){
    box(c,-19,-35,38,16,5,ink)
    text(c,num(r.n),0,-27,white,10)
  }
}
export function viewport(canvas){
  const c=canvas.getContext('2d',{alpha:false}),bg=document.createElement('canvas'),bc=bg.getContext('2d')
  let w,h,pixel,rot,k,base,zoom=1,ox=0,oy=0,top,bottom,tex=0,hits=[],hover=null,dirty=true
  const proj=({x,y})=>rot?[ox+(H-y)*k,oy+x*k]:[ox+x*k,oy+y*k]
  function limit(){
    const a=rot?H:W,b=rot?W:H
    ox=clamp(ox,Math.min(w/2-a*k/2,w-38-a*k),Math.max(w/2-a*k/2,38))
    oy=clamp(oy,Math.min((h+top-bottom-b*k)/2,h-bottom-b*k),Math.max((h+top-bottom-b*k)/2,top))
    dirty=true
  }
  function fit(){
    zoom=1;k=base
    ox=(w-(rot?H:W)*k)/2
    oy=(h+top-bottom-(rot?W:H)*k)/2
    limit()
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;pixel=Math.min(devicePixelRatio,2)
    canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)
    top=document.querySelector('.mission').getBoundingClientRect().bottom+2
    bottom=h-document.querySelector('#dock').getBoundingClientRect().top+4
    rot=w<h*.88
    base=Math.min(w/(rot?H:W),(h-top-bottom)/(rot?W:H))
    base=Math.max(.16,base)
    fit()
  }
  function scale(f,x=w/2,y=(h+top-bottom)/2){
    const z=clamp(zoom*f,1,4.5)
    ox=x-(x-ox)*z/zoom;oy=y-(y-oy)*z/zoom;zoom=z;k=base*z;limit()
  }
  function pan(dx,dy){ox+=dx;oy+=dy;limit()}
  function find(x,y){
    let best=null,dist=Infinity
    for(const item of hits){
      const d=Math.hypot(x-item.x,y-item.y)
      if(d<item.r&&d+item.z<dist){best=item;dist=d+item.z}
    }
    return best
  }
  function over(x,y){
    const next=find(x,y)
    if(next?.key!==hover?.key)dirty=true
    hover=next;canvas.style.cursor=hover?'pointer':zoom>1?'grab':'default'
  }
  function terrain(){
    const t=Math.max(.75,Math.min(1.75,base*pixel*1.55))
    if(t!==tex){
      tex=t;bg.width=Math.ceil(2200*t);bg.height=Math.ceil(1450*t)
      bc.setTransform(t,0,0,t,390*t,380*t)
      town(bc)
      bc.save();bc.globalCompositeOperation='destination-in'
      for(const grad of [bc.createLinearGradient(-390,0,1810,0),bc.createLinearGradient(0,-380,0,1070)]){
        grad.addColorStop(0,'transparent');grad.addColorStop(.15,'black')
        grad.addColorStop(.85,'black');grad.addColorStop(1,'transparent')
        bc.fillStyle=grad;bc.fillRect(-390,-380,2200,1450)
      }
      bc.restore()
    }
    c.fillStyle='#edf0f2';c.fillRect(0,0,w,h)
    c.save();c.translate(ox,oy);c.scale(k,k)
    if(rot){c.translate(H,0);c.rotate(Math.PI/2)}
    c.drawImage(bg,-390,-380,2200,1450)
    c.restore()
  }
  function draw(g,placement,now,effects,force){
    if(!dirty&&!force)return
    dirty=false;hits=[]
    c.setTransform(pixel,0,0,pixel,0,0)
    c.lineJoin=c.lineCap='round'
    terrain()
    const busy=g.orders.length>=7,compact=busy&&zoom<1.45
    const size=clamp(.65+k*.4,.65,1.65)*(w<550?.84:1)
    function mark(type,id,p,rad,fn,shift=0,z=0){
      const [x,y]=proj(p),key=type+id,hot=key===hover?.key
      if(x<-55||y<-55||x>w+55||y>h+55)return
      const scale=size*(hot?1.12:1)
      if(!placement||type==='slot')hits.push({key,type,id,x,y:y+shift,r:Math.max(20,rad*scale),z})
      c.save();c.translate(x,y+shift);c.scale(scale,scale);fn();c.restore()
    }
    function route(r,nodes,color,width,dash){
      c.beginPath();c.moveTo(...proj(r))
      for(const node of nodes)c.lineTo(...proj(points[node]))
      c.setLineDash(dash);c.lineWidth=width*size;c.strokeStyle=color;c.stroke();c.setLineDash([])
    }
    for(const r of g.robots){
      if(!r.via.length)continue
      const active=hover?.key==='bot'+r.n,back=r.mode==='return'
      if(busy&&!active&&back)continue
      if(r.mode==='pickup'&&(!busy||active)){
        const o=g.orders.find(o=>o.id===r.order)
        route(points[o.from],path(o.from,o.to),'#f41c278c',2.8,[3,7])
      }
      route(r,r.via,back?'#677280ac':busy&&!active?'#e9122388':red,active?5:busy?2.5:3.5,[7*size,7*size])
    }
    function courier(r){
      const dest=points[r.via[0]],a=Math.atan2(dest.y-r.y,dest.x-r.x)+(rot?Math.PI/2:0)
      const hot=hover?.key==='bot'+r.n
      mark('bot',r.n,r,22,()=>{
        if(compact&&!r.wait&&!hot){
          const ratio=r.mode==='return'?.45:.7
          c.scale(ratio,ratio)
          if(r.mode==='return')c.globalAlpha=.66
        }
        rover(c,r,a,now,zoom>1.45||hot)
      },0,r.wait?-20:compact?6:-2)
      if(r.wait)mark('bot',r.n,r,20,()=>{},-34*size,-20)
    }
    if(compact)for(const r of g.robots)if(r.via.length&&!r.wait)courier(r)
    for(const i of g.diners)mark('food',i,points[i],25,()=>station(c,'food'))
    for(const o of g.orders)mark('order',o.id,points[o.to],21,()=>client(c,o))
    for(const i of g.bases)mark('base',i,points[i],28,()=>station(c,'base',g.robots.filter(r=>r.home===i).length))
    for(const r of g.robots)if(r.via.length&&(!compact||r.wait))courier(r)
    for(const e of effects){
      if(busy&&e.kind==='paid')continue
      const [x,y]=proj(points[e.node]),t=(now-e.t)/1500
      c.save();c.globalAlpha=clamp(1-t*t,0,1)
      if(e.kind==='paid'){
        c.translate(x,y-32-(reduced.matches?0:30*t));box(c,-36,-13,72,26,10,'#087a50');text(c,e.text,0,0,white,14)
      }else dot(c,x,y,27*size+(reduced.matches?4:t*32),null,e.kind==='late'?red:orange,4)
      c.restore()
    }
    if(placement){
      c.fillStyle='#19152948';c.fillRect(0,0,w,h)
      points.forEach((p,i)=>{
        if(canBuild(g,i))mark('slot',i,p,26,()=>{
          dot(c,0,0,18,white,purple,3);box(c,-9,-1.5,18,3,1,purple);box(c,-1.5,-9,3,18,1,purple)
        })
      })
    }
  }
  resize()
  return {draw,find,over,scale,pan,resize,fit,get zoom(){return zoom},invalidate:()=>dirty=true}
}
