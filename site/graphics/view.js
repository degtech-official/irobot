import {robotNo as num,t as tr,fmt,unit,meters,seconds as secs} from '../i18n/text.js'
import {placeName} from '../i18n/places.js'
import {district,along,W,H,sites,diners} from '../core/city.js'
import {routes,other} from '../core/map.js'
import {canBuild,canAdd,lineup,eta} from '../core/game.js'
import {HZ,PERIOD,TIME_SCALE,secondsAt1x} from '../core/shifts.js'
import {render,raster,districtLayer,left,top,tw,th} from './town.js'
import {ambience,nightfall,sky} from './ambient.js'
import {clamp,at,dot,box,seg,TAU,motion} from './paint.js'
import {station,home,warning,tag,plus,ink,white,red,gold,violet,green} from './symbols.js'
import {place,captions,feedback} from './labels.js'
import {visits,assist} from './visits.js'
import {signOffset} from './sidewalk.js'
import {rover} from './rover.js'
import {pad} from './street.js'
import {positions,bodyLength,stopScale,dockAngle} from './couriers.js'
import {tracks} from './tracks.js'
import {surfaceWeather,snowbank,hazardSign} from './hazards.js'
import {winter} from '../core/seasons.js'
import {palette} from './scenery.js'
import {queue,compose,camera,advanceFlight,project as ground,footprint,fixed} from './projection.js'

const mobile=matchMedia('(pointer:coarse)')
const floating={
  buy:['newCourier',violet],build:['baseOpen',violet],transfer:['newBase',violet],
  turbo:['turbo',green],paid:['',ink],hot:['fast',green],express:['★',ink],
  refused:['packed',red],late:['late',red],stranger:['savedBot',green],help:['thanks',green]
}
function ring(c,x,y,r,color,t){
  const u=t%1.35/1.35
  c.save()
  c.globalAlpha=(motion.matches?.8:1-u)*clamp(36/r,.36,1)
  dot(c,x,y,r*(1+u*.58),null,color,Math.min(3.2,r*.13))
  c.restore()
}
function burst(c,p,a,col){
  c.save()
  c.globalAlpha=1-a
  for(let i=0;i<9;i++){
    const r=22+37*a,theta=(i+a*.17)/9*TAU
    at(c,p.x+r*Math.cos(theta),p.y+r*Math.sin(theta)+24*a*a,theta)
    box(c,-4,-1.7,8,3.4,1.7,i%3===0?col:i%3===1?white:gold)
    c.restore()
  }
  c.restore()
}
export function viewport(canvas){
  const c=canvas.getContext('2d',{alpha:false}),city=ambience()
  const header=document.querySelector('header'),dock=document.querySelector('#dock'),rate=document.querySelector('#rate')
  const ruler=document.querySelector('#ruler')
  const obstacles=document.querySelectorAll('#zoom,#notice,#fleet,#sos,#strip>.pill'),panels=[]
  const overlays=[header,dock,rate,ruler.parentNode,document.querySelector('#toast')],masks=[]
  function reserve(){
    function include(el,list){
      const {x,y,width,height}=el.getBoundingClientRect()
      if(width&&height)list.push({x:x+width/2,y:y+height/2,rx:width/2+4,ry:height/2+4})
    }
    panels.length=masks.length=0
    for(const el of obstacles)include(el,panels)
    masks.push(...panels)
    for(const el of overlays)include(el,masks)
    dirty=true
  }
  const observer=new ResizeObserver(reserve)
  for(const el of [...obstacles,...overlays])observer.observe(el)
  let pal=-1,until=0,joy=0
  const street=[],hits=[],fx=[],poses=[],districtMap=districtLayer(),handoff=visits()
  let bg,pending,points=[],sitesText=[],area=-1,drawnTick=-1,look='city'
  let w=1,h=1,pixel=1,rot=false,k=1,base,zoom=1,ox=0,oy=0,ceil=0,floor=0,small,tex=0
  let dirty=true,hover=null,px=-500,py=-500,tracking=0,flight=null,last=0,clock=0,leadX=0,leadY=0
  const maxK=()=>clamp(Math.min(w,h)*.36,95,190)
  const inside=(x,y,r)=>x>-r&&x<w+r&&y>-r&&y<h+r
  let lens=camera(1)
  const project=(point,z=0)=>ground(lens,ox,oy,point,z)
  const pin=i=>project(points[i])
  function pedestrian(p,draw){
    const {x,y}=project(p)
    queue(street,y,()=>{
      at(c,x,y);draw();c.restore()
    })
  }
  function bound(){
    const a=rot?H:W,b=rot?W:H,cx=(w-a*k)/2,cy=(ceil+floor-b*lens.ky)/2
    ox=clamp(ox,Math.min(cx,w-38-a*k),Math.max(cx,38))
    oy=clamp(oy,Math.min(cy,floor-24-b*lens.ky),Math.max(cy,ceil+24))
    dirty=true
  }
  function fit(){
    zoom=1;k=base;lens=camera(k,rot);tracking=0;flight=null
    ox=(w-(rot?H:W)*k)/2
    oy=(ceil+floor-(rot?W:H)*lens.ky)/2
    bound()
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    pixel=Math.min(devicePixelRatio,2,Math.sqrt(4.4e6/(w*h)))
    canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)
    small=w<700||h<540
    ceil=header.getBoundingClientRect().bottom+(h<=540&&w>h?14:small?50:58)
    floor=Math.min(dock.getBoundingClientRect().top,rate.getBoundingClientRect().top)-6
    reserve()
    rot=w<h*.88
    base=Math.max(.16,Math.min((w-8)/(rot?H:W),(floor-ceil)/(rot?W:H)))
    fit()
  }
  async function prepare(id,warm=false,style='city'){
    const res=innerWidth*innerHeight<420000?1.04:devicePixelRatio>1.3||innerWidth>1780?1.66:1.38
    const map=district(id)
    if(pending&&(pending.map!==map||pending.res<res||pending.style!==style)){pending.cancel();pending=null}
    if(points===map.points&&tex>=res&&look===style)return
    const job=pending??=render(id,res,style)
    if(!warm)job.required=true
    const pic=await job.ready
    if(job!==pending)return
    pending=null
    if(!pic&&!job.required)return
    bg?.close?.()
    look=style;bg=pic||raster(id,res,style).pic
    points=map.points;sitesText=map.bases;area=id;tex=res
  }
  function scale(ratio,x=w/2,y=(ceil+floor)/2){
    flight=null
    const z=clamp(zoom*ratio,1,maxK()/base)
    if(tracking&&base*z<5)tracking=0
    if(z===1){fit();return}
    zoom=z;k=base*z
    const next=camera(k,rot)
    ;[ox,oy]=fixed(lens,next,ox,oy,x,y)
    lens=next;bound()
  }
  function pan(dx,dy){
    tracking=0;flight=null
    ox+=dx;oy+=dy;bound()
  }
  function intro(g){
    const pins=[...g.bases,...g.diners,...g.jobs.map(o=>o.to),...g.orders.map(o=>o.to)].map(i=>points[i])
    const xs=pins.map(p=>p.x),ys=pins.map(p=>p.y)
    const x=Math.min(...xs),y=Math.min(...ys),x2=Math.max(...xs),y2=Math.max(...ys)
    const spanX=(rot?y2-y:x2-x)+78,spanY=(rot?x2-x:y2-y)+86
    const width=w-(small?76:128),height=floor-ceil-(small?62:86)
    const s=Math.min(width/spanX,height/(spanY+50),1.46)
    if(s<=k)return
    scale(s/k)
    center({x:(x+x2)/2,y:(y+y2)/2})
  }
  function focus(p,follow=0){
    if(!follow)return fit()
    tracking=follow;leadX=leadY=0;hover=null;px=py=-500;dirty=true
    const goal=clamp(Math.min(w,h)*.156,64,96)
    const origin=project(poses[follow]||p)
    if(motion.matches||k>goal*.7){
      flight=null;k=Math.max(k,goal);lens=camera(k,rot);zoom=k/base;center(p,0,-k*lens.sin*.4)
    }else flight={last:performance.now(),elapsed:0,k,goal,origin}
  }
  function follow(now,g,dt){
    const p=poses[tracking],r=g.robots[tracking-1]
    const ahead=motion.matches||r.wait||p.edge<0?0:Math.min(k*.7,w*.12,(floor-ceil)*.12)
    const a0=p.direction+lens.turn
    const f0=1-Math.exp(-dt*4.8)
    leadX+=(Math.cos(a0)*ahead-leadX)*f0
    leadY+=(Math.sin(a0)*ahead*lens.cos-leadY)*f0
    if(!flight)return center(p,leadX,leadY-k*lens.sin*.4)
    const a=advanceFlight(flight,now)
    const t=a*a*(3-2*a)
    k=flight.k*(flight.goal/flight.k)**t;zoom=k/base;lens=camera(k,rot)
    const q=project(p),f=flight.origin
    ox+=f.x+(w/2-f.x-leadX)*t-q.x;oy+=f.y+((ceil+floor)/2-f.y-leadY+k*lens.sin*.4)*t-q.y
    bound()
    if(a===1)flight=null
  }
  function center(p,dx=0,dy=0){
    const q=project(p)
    ox+=w/2-q.x-dx;oy+=(ceil+floor)/2-q.y-dy
    bound()
  }
  function metres(g,r){
    const p=poses[r.n]||r,net=routes(g)
    let d=0,i=p.at
    if(p.edge>=0){
      const e=net.edges[p.edge]
      d=e.length-p.progress;i=other(e,i)
    }
    for(const id of net.path(i,r.goal))d+=net.edges[id].length
    return d
  }
  let marked=0,units
  function rulerSize(){
    if(!ruler||k===marked&&units===tr||flight)return
    units=tr
    marked=k
    const max=(small?88:128)/k,unit=10**Math.floor(Math.log10(max))
    const m=unit*(max>=5*unit?5:max>=2*unit?2:1)
    ruler.style.setProperty('--metres',Math.round(m*k)+'px')
    ruler.textContent=m>=1?meters(m):unit(Math.round(m*100),tr.cm)
  }
  function find(x,y,markers=false){
    let best=null,low=Infinity
    for(const a of hits){
      if(markers===true?a.type==='bot'||a.type==='dog':markers&&markers!==a.type)continue
      let score
      if(a.rx){
        if(Math.abs(x-a.x)>a.rx||Math.abs(y-a.y)>a.ry)continue
        score=a.rank
      }else{
        const r=markers&&a.type!=='bot'?Math.max(a.r,mobile.matches?28:25):a.r
        const d=Math.hypot(x-a.x,y-a.y)
        if(d>r)continue
        score=d/r+a.rank
      }
      if(score<=low){low=score;best=a}
    }
    return best
  }
  function over(x,y){
    px=x;py=y
    const a=find(x,y)
    if(a?.id!==hover?.id||a?.type!==hover?.type)dirty=true
    hover=a
  }
  function snap(x,y){
    const hit=find(x,y,true)
    if(hit)return hit.node
    let best=-1,low=Infinity
    for(let i=0;i<points.length;i++){
      const p=pin(i),d=(x-p.x)**2+(y-p.y)**2
      if(d<low){low=d;best=i}
    }
    return best
  }
  function hot(type,id){return hover?.type===type&&hover.id===id}
  function register(type,id,node,x,y,r,rank=0){
    const hit={type,id,node,x,y,r:Math.max(r,mobile.matches?21:15),rank}
    hits.push(hit)
    return hit
  }
  function greet(id,p,q){
    const center=project(p,.45)
    register('dog',id,-1,center.x+q.x*k,center.y+q.y*lens.ky,.4*k,3)
    return id===pal&&!motion.matches?joy:0
  }
  function pet(id){
    pal=id;until=performance.now()+1140;dirty=true
  }
  function heart(now){
    if(now>=until){pal=-1;return}
    const dog=hits.find(q=>q.type==='dog'&&q.id===pal)
    if(!dog)return
    const a=motion.matches?.35:joy
    at(c,dog.x,dog.y-17-Math.min(37,k*.23)-a*26)
    const r=10+Math.sin(Math.min(1,a*3)*Math.PI)*3
    c.scale(r,r)
    c.globalAlpha=clamp((1-joy)*5,0,1)
    c.beginPath();c.moveTo(0,.92)
    c.bezierCurveTo(-2,-.32,-.61,-1.47,0,-.55)
    c.bezierCurveTo(.61,-1.47,2,-.32,0,.92)
    c.strokeStyle=white;c.lineWidth=.34;c.stroke();c.fillStyle=red;c.fill()
    c.restore()
  }
  function labelTarget({type,id,node},x,y,rx,ry){
    hits.push({type,id,node,x,y,rx,ry,rank:.12})
  }
  const marks=[],labels=[],boxes=[],bodies=[]
  function branches(node){
    if(k>19)return []
    const {edges}=district(area)
    return points[node].links.map(({id})=>{
      const e=edges[id],s=Math.min(e.length,32/k)
      const q=along(e.line,e.a===node?s:e.length-s)
      const x=q.x-points[node].x,y=q.y-points[node].y,d=Math.hypot(x,y)||1
      return rot?{x:-y/d,y:x/d}:{x:x/d,y:y/d}
    })
  }
  function spot(type,id,node,z,size){
    const p=pin(node),offset=clamp(k-9,0,162)*(type==='base'?1.42:.88)
    const radius=(type==='order'?23:type==='shop'?25:29)*z
    const q={x:p.x,y:p.y-offset}
    const actor=handoff.actors.get(node)
    if(actor)q.x+=signOffset(actor,k,radius)
    if(!inside(q.x,q.y,80))return null
    const mark=place(q,radius,30*z,marks,w,ceil,floor,boxes,branches(node))
    const {x,y}=mark
    if(offset>0){
      const end=p.y-.73*offset,x1=p.x+.73*(q.x-p.x)
      seg(c,q.x,q.y,x1,end,white,3)
      seg(c,q.x,q.y,x1,end,ink,1)
    }
    mark.scale=size
    marks.push(mark)
    mark.hit=register(type,id,node,x,y,radius)
    register(type,id,node,q.x,q.y,14*z,.38)
    return mark
  }
  function caption(mark,text,color,priority,size=small?11:13){
    labels.push({mark,text,color,priority,size})
  }
  function stops(g,ui,t,z,density=0){
    const {edges}=district(g.area)
    if(g.closed>=0){
      const e=edges[g.closed],mark={...project(along(e.line,e.length*.5)),r:clamp(12*k**.2,9,16)}
      if(g.driftUntil){
        hazardSign(c,mark.x,mark.y,mark.r,'drift')
        if(k>1.3||!small)caption(mark,tr.drift+' · '+secs(Math.ceil(secondsAt1x(g.driftUntil-g.tick))),'#285476',2,11)
      }
      marks.push(mark)
    }
    if(g.slick?.length&&k<18){
      let mark,length=0
      for(const id of g.slick){
        const e=edges[id]
        if(e.length<=length)continue
        const p=project(along(e.line,e.length*.5))
        if(!inside(p.x,p.y,-12)||marks.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<27))continue
        mark={...p,r:clamp(11*k**.16,8,14)}
        length=e.length
      }
      if(mark){
        const snow=winter(g)
        hazardSign(c,mark.x,mark.y,mark.r,snow?'ice':'puddle')
        marks.push(mark)
        if(k>1.3||!small)caption(mark,(snow?tr.ice:tr.puddles)+' · '+secs(Math.ceil(secondsAt1x(g.slickUntil-g.tick))),'#07668d',1,11)
      }
    }
    const wave=g.waves[Math.min(2,Math.floor(g.tick/(HZ*PERIOD)))].from
    for(const node of g.bases){
      const team=lineup(g,node),n=team.filter(r=>r.mode==='idle').length
      const chosen=hot('base',node),size=z*(chosen?1.12:ui.tool==='buy'||ui.tool==='transfer'?1.1:1)
      const mark=spot('base',node,node,z,size)
      if(!mark)continue
      const {x,y}=mark
      at(c,x,y);c.scale(size,size)
      if(ui.guide||((ui.tool==='transfer'||ui.tool==='buy')&&canAdd(g,node)&&node!==ui.origin))ring(c,0,0,33,ui.guide?red:white,t)
      station(c,'base',0,team.length,n,mark)
      marks.push({x:x+22*size,y:y-19*size,r:11*Math.max(.7,size)})
      c.restore()
      if(ui.guide||chosen||k>2.9){
        const name=sitesText[sites.indexOf(node)]
        caption(mark,ui.guide?tr.base:placeName(name)+' · '+fmt(tr.free,n),violet,chosen?4:1)
      }
    }
    for(const node of g.diners){
      const index=diners.indexOf(node),chosen=hot('shop',node),size=z*(chosen?1.12:1)
      const count=g.orders.filter(o=>o.from===node&&!o.bot).length
      const mark=spot('shop',node,node,z,size)
      if(!mark)continue
      const {x,y}=mark
      at(c,x,y);c.scale(size,size)
      if(node===wave&&(ui.guide||g.tick/HZ%PERIOD<4))ring(c,0,0,29,ui.guide?red:'#ff6507',t)
      station(c,'shop',index,count,0,mark)
      if(count)marks.push({x:x+22*size,y:y-19*size,r:11*Math.max(.7,size)})
      c.restore()
      if(chosen||k>2.15||node===wave&&(!small||ui.guide||zoom>1.1))
        caption(mark,tr.restaurants[index],ink,chosen?4:node===wave?3:1)
    }
    if(!ui.guide)for(const o of g.orders){
      const chosen=hot('order',o.id),age=o.ttl-o.left/HZ
      const size=z*(chosen?1.17:o.star||ui.tool==='turbo'?1+.12*density:1-.09*density)*(motion.matches?1:1+.16*Math.sin(Math.min(1,age*3)*Math.PI))
      const mark=spot('order',o.id,o.to,z,size)
      if(!mark)continue
      const {x,y}=mark
      const left=o.left/HZ,risk=left<4||(o.bot&&eta(g,o)>left)||!o.bot&&left<9
      at(c,x,y);c.scale(size,size)
      if(ui.tool==='turbo'&&!o.boost||risk||o.star&&!o.boost)ring(c,0,0,26,risk?red:ui.tool==='turbo'?white:gold,t)
      home(c,left/o.ttl,o.star,o.boost,risk,Math.ceil(secondsAt1x(o.left)),!o.bot,mark)
      c.restore()
      if(risk)marks.push({x,y:y+22*size,r:15*Math.max(.76,size)})
      if(o.star||!o.bot)marks.push({x:x+17*size,y:y-17*size,r:12*Math.max(.54,size)})
      const delta=ui.preview?.shifts[o.id]
      if(delta!=null&&(!density||!small||Math.abs(delta)>1.2)){
        const seconds=Math.max(1,Math.round(Math.abs(delta)*TIME_SCALE))
        caption(mark,(delta>0?'−':'+')+secs(seconds),delta>0?green:red,3)
      }else if(chosen||k>2.7||ui.tool==='turbo'&&!o.boost&&!small){
        const dist=eta(g,o)
        const arrival=isFinite(dist)?secs(Math.ceil(dist*TIME_SCALE)):tr.wait
        caption(mark,arrival+' / '+secs(Math.ceil(secondsAt1x(o.left))),risk?red:ink,chosen?4:2,12)
      }
    }
  }
  function sitesLayer(g,t,z,approaches){
    for(let j=0;j<sites.length;j++){
      const node=sites[j]
      if(!canBuild(g,node))continue
      const {x,y}=pin(node),chosen=hot('site',node)
      const hit=register('site',node,node,x,y,30*z,-.45)
      at(c,x,y);c.scale(z,z);ring(c,0,0,26,white,t)
      plus(c,chosen);c.restore()
      const mark={x,y,r:24*z,hit}
      marks.push(mark)
      const {to,length}=approaches[node]
      caption(mark,tr.restaurants[diners.indexOf(to)]+' · '+meters(Math.round(length)),violet,chosen?6:3,small?11:12)
    }
  }
  function bots(g,ui,t,density,night,urgent=false){
    const length=bodyLength(k)
    const draw=r=>{
      const tracked=tracking===r.n,chosen=hot('bot',r.n)||tracked
      const p=poses[r.n],{x,y}=project(p)
      if(!inside(x,y,length+68))return
      const l=length<17?Math.min(16.8,length*(chosen||r.wait?1.19:1-.06*density)):length
      const fast=r.boost||g.lane.includes(p.edge)||g.reserve?.lane.includes(p.edge)
      let helper
      if(r.wait){
        ring(c,x,y,Math.max(11,l*.64),red,t)
        helper=assist(c,g,p,r.n,p.wait,k,project,lens,0,k>=18?street:null)
        if(k>20)boxes.push(helper)
      }
      const alpha=c.globalAlpha
      const model=()=>{
        at(c,x,y);c.globalAlpha=alpha
        rover(c,r,p,p.direction+lens.turn,t,l,fast,chosen,night,lens)
        c.restore()
      }
      if(k>=18)queue(street,y,model)
      else model()
      const mid=y-l*lens.sin*.4
      const body={x,y:mid,r:Math.max(.66*l,8)}
      bodies.push(body)
      body.hit=register('bot',r.n,-1,x,mid,.57*l,r.wait?-.8:(k<13?.26:.03)+density*.12)
      if(r.wait){
        const top=y-21-Math.max(0,.64*l-9)-l*lens.sin*.44
        const avoid=k>20&&Math.abs(helper.x-x)<helper.rx+16&&Math.abs(helper.y-top)<helper.ry+16
        const left=avoid?x+(helper.x>x?-1:1)*(.5*l+14):x
        queue(k>=18?street:null,Infinity,()=>{
          at(c,left,top+28);c.scale(.79,.79);warning(c,t);c.restore()
        })
        register('bot',r.n,-1,left,top,16,-.65)
        const alert={x:left,y:top,r:14,hit:body.hit}
        bodies.push(alert)
        if(!small&&!tracked)caption(alert,winter(g)?fmt(tr.rescueIn,secs(Math.ceil(secondsAt1x(r.wait)))):tr.stuck,red,5,12)
      }else if(!tracked&&(chosen||k>3.1&&k<29))caption(body,num(r.n)+(chosen?' · '+tr.follow:''),ink,chosen?5:0,11)
    }
    if(urgent){
      for(const r of g.robots)if(r.wait&&r.n!==tracking)draw(r)
      if(tracking)draw(g.robots[tracking-1])
      return
    }
    for(const r of g.robots)if(!r.wait&&r.n!==tracking&&(!ui.guide||r.edge>=0)){
      if(r.mode==='idle'||r.mode==='charge'){if(k<18)continue}
      draw(r)
    }
  }
  function emit(g,events,now){
    for(const e of events){
      const {kind,node,n,value}=e
      if(k>13)handoff.record(e,now,poses[n])
      if(kind==='buy'&&events.some(a=>a.kind===kind&&a.node===node&&a.n>n))continue
      const shape=floating[kind]
      if(!shape)continue
      const {x,y}=node>=0?points[node]:g.robots[n-1]
      const pay=['paid','hot','express'].includes(kind)
      if(pay&&kind!=='express'&&g.robots.length>15&&fx.some(e=>e.pay&&now-e.time<460))continue
      const count=kind==='buy'?events.filter(a=>a.kind===kind&&a.node===node).length:0
      const label=tr[shape[0]]??shape[0]
      const msg=pay?(label?label+'  ':'')+'+'+value+' ₽':count>1?tr.couriers+' +'+count:label
      fx.push({x,y,msg,col:shape[1],time:now,pay})
      if(fx.length>16)fx.shift()
    }
    dirty=true
  }
  function effects(now){
    for(let i=fx.length-1;i>=0;i--){
      const e=fx[i],a=clamp((now-e.time)/1280,0,1)
      if(a>=1){fx.splice(i,1);continue}
      const p=project(e)
      if(!inside(p.x,p.y,45))continue
      if(!motion.matches&&e.pay&&a<.45)burst(c,p,a/.45,e.col)
      const size=small?12:14
      const drift=motion.matches?0:16
      const y=p.y-54-(k>15?Math.min(135,k*.89):0)
      const note=feedback(c,e,p,y,size,w,ceil-3,floor,boxes,marks,drift,Math.max(22,k*.8))
      if(!note)continue
      c.globalAlpha=clamp((1-a)*4,0,1)
      tag(c,note.x,note.y+drift*((1-a)**3-.5),e.msg,white,e.col,size)
      c.globalAlpha=1
    }
  }
  function margins(x,y,w,h,dim){
    const rgb=parseInt(palette(look).ground.slice(1),16)
    const channel=(a,b)=>Math.round(a+(b-a)*dim)
    const color='rgb('+channel(rgb>>16,37)+' '+channel(rgb>>8&255,50)+' '+channel(rgb&255,72)
    const blend=(a,b,u,v)=>{
      const gradient=c.createLinearGradient(a,b,u,v)
      gradient.addColorStop(0,color+')')
      gradient.addColorStop(1,color+' / 0)')
      c.fillStyle=gradient;c.fillRect(x,y,w,h)
    }
    const right=left+tw,bottom=top+th
    if(x<left)blend(left,0,left+168,0)
    if(y<top)blend(0,top,0,top+152)
    if(x+w>right)blend(right,0,right-168,0)
    if(y+h>bottom)blend(0,bottom,0,bottom-152)
  }
  function draw(g,ui,now,force=false,phase=0){
    const frame=g.time+phase
    if(!force&&!dirty&&drawnTick===frame&&!fx.length&&!flight&&pal<0)return
    const dt=frame===drawnTick?0:Math.min((now-last)/1000,.35)
    clock+=dt;last=now
    positions(g,phase,poses,k,dt)
    if(tracking)follow(now,g,dt)
    rulerSize()
    drawnTick=frame;dirty=false
    hits.length=0
    const t=motion.matches?0:(ui.guide||ui.tool||ui.coach?now/1000:clock)
    const rect=footprint(lens,ox,oy,w,h)
    c.setTransform(pixel,0,0,pixel,0,0)
    c.lineCap=c.lineJoin='round'
    c.fillStyle=palette(look).ground;c.fillRect(0,0,w,h)
    c.save()
    c.translate(ox,oy);c.scale(k,lens.ky)
    if(rot){c.translate(H,0);c.rotate(Math.PI/2)}
    districtMap(c,bg,g.area,k,pixel,rect.x,rect.y,rect.w,rect.h,!!flight,lens,look)
    if(g.slick?.length||g.driftUntil)surfaceWeather(c,g,k,t,rect)
    if(pal>=0)joy=clamp(1-(until-now)/1140,0,1)
    city(c,g,k,rot,frame,poses,rect,!!tracking,masks,lens,ui.tool||ui.guide?null:greet,k>=18?pedestrian:null)
    if(ui.guide||ui.tool){
      c.fillStyle=ui.guide?'#ffffff49':'#1c243742'
      c.fillRect(left,top,tw,th)
    }
    const light=nightfall(g)
    margins(rect.x,rect.y,rect.w,rect.h,light)
    tracks(c,g,ui,tracking?{id:tracking,type:'bot'}:hover,k,t,poses,rot)
    if(g.driftUntil)snowbank(c,g,k,rot)
    if(k>13)for(const node of g.bases){
      const {x,y}=points[node]
      if(x>rect.x-3&&x<rect.x+rect.w+3&&y>rect.y-3&&y<rect.y+rect.h+3)pad(c,x,y,dockAngle(g,node))
    }
    c.restore()
    sky(c,g,clock,k,w,h)
    marks.length=labels.length=boxes.length=bodies.length=0
    boxes.push(...panels)
    handoff.people(c,g,poses,k,project,inside,now,lens,boxes,k>=18?street:null)
    const density=clamp((g.robots.length-6)/14,0,1)*clamp((1.12-k)/.82,0,1)
    const normal=stopScale(k,small)
    const z=ui.guide?Math.max(small?.71:.82,normal):stopScale(k,small,density)
    const building=ui.tool==='build'
    if(building||['turbo','buy','transfer'].includes(ui.tool))c.globalAlpha=.46
    if(k<13)bots(g,ui,t,density,light>.46)
    if(!building)c.globalAlpha=1
    stops(g,ui,t,z,density)
    if(k>=13)bots(g,ui,t,density,light>.46)
    c.globalAlpha=1
    if(building)labels.length=0
    bots(g,ui,t,density,light>.46,true)
    compose(street)
    handoff.parcels(c,poses,k,project,lens)
    if(building)sitesLayer(g,t,Math.max(normal,small?.63:.74),ui.approaches)
    marks.push(...bodies)
    captions(c,labels,marks,w,ceil-3,floor,boxes,labelTarget)
    effects(now)
    if(pal>=0)heart(now)
    over(px,py)
    const style=ui.tool?'crosshair':hover?'pointer':zoom>1?'grab':'auto'
    if(canvas.style.cursor!==style)canvas.style.cursor=style
  }
  function reset(){
    handoff.reset();pal=-1
    fx.length=0;hits.length=0;poses.length=0;last=clock=0;drawnTick=-1;px=py=-500;hover=null
    resize()
  }
  return {draw,intro,resize,prepare,reset,focus,pan,scale,emit,pet,find,snap,over,fit,project,metres,
    get site(){return hover?.type==='site'?hover.id:-1},
    get tracking(){return tracking},get zoom(){return zoom},get k(){return k}}
}
