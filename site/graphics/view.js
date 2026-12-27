import {district,W,H,sites,diners,menus} from '../core/city.js'
import {canBuild,canAdd,lineup,eta,num} from '../core/game.js'
import {HZ,PERIOD,TIME_SCALE,secondsAt1x} from '../core/shifts.js'
import {render,raster,left,top,tw,th} from './town.js'
import {ambience,person} from './ambient.js'
import {clamp,at,dot,box,seg,TAU,motion} from './paint.js'
import {station,home,rover,warning,tag,plus,ink,white,red,gold,violet,green} from './symbols.js'
import {tracks} from './tracks.js'

const mobile=matchMedia('(pointer:coarse)')
const floating={
  buy:['Новый курьер',violet],build:['База открыта',violet],transfer:['Новая база',violet],
  turbo:['Турбо!',green],paid:['',ink],hot:['Быстро!',green],express:['★',ink],
  refused:['Нет места',red],late:['Опоздание',red],stranger:['Мне помогли!',green],help:['Спасибо!',green]
}
function ring(c,x,y,r,color,t){
  const u=t%1.35/1.35
  c.save()
  c.globalAlpha=motion.matches?.8:1-u
  dot(c,x,y,r*(1+u*.58),null,color,r*.13)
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
  const hits=[],fx=[],headings=new WeakMap()
  let bg,pending,points=[],sitesText=[],area=-1,drawnTick=-1
  let w=1,h=1,pixel=1,rot=false,k=1,base,zoom=1,ox=0,oy=0,ceil=0,floor=0,small,tex=0
  let dirty=true,hover=null,px=-500,py=-500,tracking=0
  const project=({x,y})=>rot?{x:ox+(H-y)*k,y:oy+x*k}:{x:ox+x*k,y:oy+y*k}
  const pin=i=>project(points[i])
  function bound(){
    const a=rot?H:W,b=rot?W:H,cx=(w-a*k)/2,cy=(ceil+floor-b*k)/2
    ox=clamp(ox,Math.min(cx,w-38-a*k),Math.max(cx,38))
    oy=clamp(oy,Math.min(cy,floor-24-b*k),Math.max(cy,ceil+24))
    dirty=true
  }
  function fit(){
    zoom=1;k=base;tracking=0
    ox=(w-(rot?H:W)*k)/2
    oy=(ceil+floor-(rot?W:H)*k)/2
    bound()
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    pixel=Math.min(devicePixelRatio,2,Math.sqrt(4.4e6/(w*h)))
    canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)
    small=w<700||h<540
    ceil=header.getBoundingClientRect().bottom+(h<=540&&w>h?14:small?50:58)
    floor=Math.min(dock.getBoundingClientRect().top,rate.getBoundingClientRect().top)-6
    rot=w<h*.88
    base=Math.max(.16,Math.min((w-8)/(rot?H:W),(floor-ceil)/(rot?W:H)))
    fit()
  }
  async function prepare(id,warm=false){
    const res=innerWidth*innerHeight<420000?1.22:devicePixelRatio>1.3||innerWidth>1780?1.86:1.63
    if(pending&&(pending.area!==id||pending.res<res)){pending.cancel();pending=null}
    if(area===id&&tex>=res)return
    const job=pending??=render(id,res)
    if(!warm)job.required=true
    const pic=await job.ready
    if(job!==pending)return
    pending=null
    if(!pic&&!job.required)return
    bg?.close?.()
    bg=pic||raster(id,res).pic
    const map=district(id)
    points=map.points;sitesText=map.bases;area=id;tex=res
  }
  function scale(ratio,x=w/2,y=(ceil+floor)/2){
    const z=clamp(zoom*ratio,1,Math.max(5,3.8/base))
    if(z===1){fit();return}
    ox=x+(ox-x)*z/zoom;oy=y+(oy-y)*z/zoom
    zoom=z;k=base*z;bound()
  }
  function pan(dx,dy){
    tracking=0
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
    tracking=follow
    if(!follow)return fit()
    if(k<2.1)scale(2.1/k)
    center(p)
  }
  function center(p){
    const q=project(p)
    ox+=w/2-q.x;oy+=(ceil+floor)/2-q.y
    bound()
  }
  function find(x,y,markers=false){
    let best=null,low=Infinity
    for(const a of hits){
      if(markers===true?a.type==='bot':markers&&markers!==a.type)continue
      const d=Math.hypot(x-a.x,y-a.y)
      if(d>a.r)continue
      const score=d/a.r+a.rank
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
    hits.push({type,id,node,x,y,r:Math.max(r,mobile.matches?21:15),rank})
  }
  function spot(type,id,node,z){
    const p=pin(node),x=p.x,y=p.y-z*30
    register(type,id,node,x,y,28*z)
    register(type,id,node,x,p.y,15*z,.28)
    return {x,y}
  }
  function stops(g,ui,t,z,density=0){
    const wave=g.waves[Math.min(2,Math.floor(g.tick/(HZ*PERIOD)))].from
    for(const node of g.bases){
      const team=lineup(g,node),n=team.filter(r=>r.mode==='idle').length
      const chosen=hot('base',node),size=z*(chosen?1.12:ui.tool==='buy'||ui.tool==='transfer'?1.1:1)
      const {x,y}=spot('base',node,node,size)
      at(c,x,y);c.scale(size,size)
      if(ui.guide||((ui.tool==='transfer'||ui.tool==='buy')&&canAdd(g,node)&&node!==ui.origin))ring(c,0,0,33,ui.guide?red:white,t)
      station(c,'base',0,team.length,n)
      c.restore()
      if(ui.guide||chosen||k>1.9){
        const name=sitesText[sites.indexOf(node)]
        tag(c,x,y-42*size,ui.guide?'База':name+' · '+n+' своб.',white,violet,small?11:13)
      }
    }
    for(const node of g.diners){
      const index=diners.indexOf(node),chosen=hot('shop',node),size=z*(chosen?1.12:1)
      const count=g.orders.filter(o=>o.from===node&&!o.bot).length
      const {x,y}=spot('shop',node,node,size)
      at(c,x,y);c.scale(size,size)
      if(node===wave&&(ui.guide||g.tick/HZ%PERIOD<4))ring(c,0,0,29,ui.guide?red:'#ff6507',t)
      station(c,'shop',index,count)
      c.restore()
      if(chosen||k>1.4||node===wave&&(!small||ui.guide||zoom>1.1))
        tag(c,x,y-38*size,menus[index],white,ink,small?11:13)
    }
    if(ui.guide)return
    for(const o of g.orders){
      const chosen=hot('order',o.id),age=o.ttl-o.left/HZ
      const size=z*(chosen?1.17:o.star||ui.tool==='turbo'?1+.12*density:1-.09*density)*(motion.matches?1:1+.16*Math.sin(Math.min(1,age*3)*Math.PI))
      const {x,y}=spot('order',o.id,o.to,size)
      const left=o.left/HZ,risk=left<4||(o.bot&&eta(g,o)>left)||!o.bot&&left<9
      at(c,x,y);c.scale(size,size)
      if(ui.tool==='turbo'&&!o.boost||risk||o.star&&!o.boost)ring(c,0,0,26,risk?red:ui.tool==='turbo'?white:gold,t)
      home(c,left/o.ttl,o.star,o.boost,risk,Math.ceil(secondsAt1x(o.left)),!o.bot)
      c.restore()
      const delta=ui.preview?.shifts[o.id]
      if(delta!=null&&(!density||!small||Math.abs(delta)>1.2)){
        const seconds=Math.max(1,Math.round(Math.abs(delta)*TIME_SCALE))
        tag(c,x,y-39*size,(delta>0?'−':'+')+seconds+' с',white,delta>0?green:red,small?11:13)
      }else if(chosen||k>1.55||ui.tool==='turbo'&&!o.boost&&!small){
        const dist=eta(g,o)
        const arrival=isFinite(dist)?Math.ceil(dist*TIME_SCALE)+' с':'Ждёт'
        tag(c,x,y-40*size,arrival+' / '+Math.ceil(secondsAt1x(o.left))+' с',white,risk?red:ink,12)
      }
    }
  }
  function sitesLayer(g,t,z){
    for(let j=0;j<sites.length;j++){
      const node=sites[j]
      if(!canBuild(g,node))continue
      const {x,y}=pin(node),chosen=hot('site',node)
      register('site',node,node,x,y,30*z,-.45)
      at(c,x,y);c.scale(z,z);ring(c,0,0,26,white,t)
      plus(c,chosen);c.restore()
      if(chosen||!small)tag(c,x,y+34*z,sitesText[j],white,violet,12)
    }
  }
  function bots(g,ui,t,z,density=0){
    const draw=r=>{
      const chosen=hot('bot',r.n)||tracking===r.n
      const {x,y}=project(r)
      const size=chosen||r.wait?Math.max(.66,z)*1.21:z*(r.mode==='return'?.93-.35*density:1.09-.25*density)
      if(r.wait){
        const d=19+(r.wait/HZ)**2*.9
        person(c,x+d*size,y+size*5,Math.PI,4,t,g.rain,4.1*size)
        ring(c,x,y,23*size,red,t)
      }
      at(c,x,y);c.scale(size,size)
      if(chosen)dot(c,0,0,24,'#ffffff8d',white,2)
      const prev=headings.get(r)
      const dt=prev?(g.time-prev.tick)/HZ:1
      const d=r.angle-(prev?.a||0)
      const a=motion.matches||dt>.22?r.angle:prev.a+Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*20))
      headings.set(r,{tick:g.time,a})
      rover(c,r,a+(rot?Math.PI/2:0),t,r.boost||g.lane.includes(r.edge)||g.reserve?.lane.includes(r.edge))
      if(r.wait)warning(c,t)
      c.restore()
      register('bot',r.n,-1,x,y,19*size,r.wait?-.8:.03+density*.12)
      if(r.wait)register('bot',r.n,-1,x,y-33*size,21*size,-.65)
      if(r.wait&&!small)tag(c,x,y-61*size,'Застрял!',white,red)
      else if(!r.wait&&(chosen||k>1.4))tag(c,x,y-31*size,num(r.n),white,ink,12)
    }
    for(const r of g.robots)if(!r.wait&&r.mode!=='idle'&&r.mode!=='charge'&&(!ui.guide||r.edge>=0))draw(r)
    for(const r of g.robots)if(r.wait)draw(r)
  }
  function emit(g,events,now){
    for(const {kind,node,n,value} of events){
      const shape=floating[kind]
      if(!shape)continue
      const {x,y}=node>=0?points[node]:g.robots[n-1]
      const pay=['paid','hot','express'].includes(kind)
      if(pay&&kind!=='express'&&g.robots.length>15&&fx.some(e=>e.pay&&now-e.time<460))continue
      const msg=pay?(shape[0]?shape[0]+'  ':'')+'+'+value+' ₽':shape[0]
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
      if(!motion.matches&&e.pay&&a<.45)burst(c,p,a/.45,e.col)
      const size=small?12:14
      c.globalAlpha=clamp((1-a)*4,0,1)
      const y=motion.matches?p.y-44:p.y-28-46*(1-(1-a)**3)
      tag(c,clamp(p.x,62,w-62),Math.max(ceil+8,y),e.msg,white,e.col,size)
      c.globalAlpha=1
    }
  }
  function margins(x,y,w,h,dim){
    const color='rgb('+Math.round(227-190*dim)+' '+Math.round(231-181*dim)+' '+Math.round(224-152*dim)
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
  function draw(g,ui,now,force=false){
    if(!force&&!dirty&&drawnTick===g.time&&!fx.length)return
    if(tracking)center(g.robots[tracking-1])
    drawnTick=g.time;dirty=false
    hits.length=0
    const t=motion.matches?0:(ui.guide||ui.tool?now/1000:g.time/HZ)
    c.setTransform(pixel,0,0,pixel,0,0)
    c.lineCap=c.lineJoin='round'
    c.fillStyle='#d5d9d2';c.fillRect(0,0,w,h)
    c.save()
    c.translate(ox,oy);c.scale(k,k)
    if(rot){c.translate(H,0);c.rotate(Math.PI/2)}
    c.drawImage(bg,left,top,tw,th)
    city(c,g,k,rot)
    if(ui.guide||ui.tool){
      c.fillStyle=ui.guide?'#ffffff49':'#1c243742'
      c.fillRect(left,top,tw,th)
    }
    const light=clamp((g.tick/HZ-43)/24,0,1)*(g.mode===4?1:.8)
    if(rot)margins(-oy/k,H+(ox-w)/k,h/k,w/k,light)
    else margins(-ox/k,-oy/k,w/k,h/k,light)
    tracks(c,g,ui,tracking?{id:tracking,type:'bot'}:hover,k,t)
    c.restore()
    const density=clamp((g.robots.length-6)/14,0,1)*clamp((1.12-k)/.82,0,1)
    const normal=clamp(Math.pow(k,.48),small?.66:.77,1.55)
    const z=normal*(1-density*.36)
    if(ui.tool==='build'){
      c.globalAlpha=.5
      stops(g,ui,t,z,density);bots(g,ui,t,z,density)
      c.globalAlpha=1
      sitesLayer(g,t,normal)
    }else if(['turbo','buy','transfer'].includes(ui.tool)){
      c.globalAlpha=.42;bots(g,ui,t,z,density);c.globalAlpha=1
      stops(g,ui,t,z,density)
    }else{
      stops(g,ui,t,z,density);bots(g,ui,t,z,density)
    }
    effects(now)
    over(px,py)
    const style=ui.tool?'crosshair':hover?'pointer':zoom>1?'grab':'auto'
    if(canvas.style.cursor!==style)canvas.style.cursor=style
  }
  function reset(){
    fx.length=0;hits.length=0;px=py=-500;hover=null
    resize()
  }
  return {draw,intro,resize,prepare,reset,focus,pan,scale,emit,find,snap,over,fit,project,
    get tracking(){return tracking},get zoom(){return zoom}}
}
