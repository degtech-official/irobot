import {face} from '../i18n/font.js'
import {lang} from '../i18n/text.js'
import {placeName} from '../i18n/places.js'
import {decode,metres,project,tiles,unproject} from '../geo/tiles.js'
import {tile} from '../io/world.js'
import {label,streetName} from '../geo/land.js'
import {coordinate} from '../geo/places.js'
import {at,clamp,dot,surface} from './paint.js'
import {W,H,areas,district} from '../core/city.js'
import {layout,layer,line,left,top,tw,th} from './layout.js'

const layers=new Set(['boundary','water','park','landcover','landuse','transportation','transportation_name','building','place','water_name'])
const colors=['#c0d8bc','#d2e0cb','#eae4d7','#9cced9','#fbfcf9','#ced4d8','#a7b6c4','#859aac','#faf9f5','#ffffff','#b0aa99']
function render(buf,z){
  const n=768,pic=surface(n,n),c=pic.getContext('2d',{alpha:false}),labels=[]
  const ink=colors.map(()=>new Path2D())
  function color(k,t,type){
    if(k==='water')return 3
    if(k==='park'||t.class==='cemetery'||k==='landcover'&&t.class==='wood')return 0
    if(k==='landcover')return 1
    if(k==='landuse'&&['school','hospital','university'].includes(t.class))return 2
    if(k==='building')return 8
    if(k==='boundary'&&t.admin_level<=2&&z<9)return 10
    if(k!=='transportation'||type!==2||t.brunnel==='tunnel')return
    if(['motorway','trunk','primary','secondary'].includes(t.class))return 7
    if(['minor','tertiary'].includes(t.class))return 6
    if(t.class==='service')return 5
    if(t.class==='path'&&t.subclass!=='steps')return 9
  }
  decode(buf,layers,(k,type,t,paths)=>{
    if(type===1&&['place','water_name'].includes(k)){
      const text=label(t,lang),[x,y]=paths[0],local=['hamlet','quarter','suburb','neighbourhood'].includes(t.class)
      if(text&&x>=0&&x<1&&y>=0&&y<1)labels.push({text,x,y,rank:k==='water_name'?2:local?1:0,angle:0})
      return
    }
    if(k==='transportation_name'&&z>=13){
      const text=placeName(streetName(t,lang))
      if(!text)return
      for(const path of paths){
        let max=0,chosen
        for(let i=2;i<path.length;i+=2){
          const dx=path[i]-path[i-2],dy=path[i+1]-path[i-1],len=Math.hypot(dx,dy)
          if(len>max){
            max=len
            chosen={text,x:path[i]-dx/2,y:path[i+1]-dy/2,rank:3,angle:Math.atan2(dy,dx)+(dx<0?Math.PI:0)}
          }
        }
        if(max>.075)labels.push(chosen)
      }
      return
    }
    const p=ink[color(k,t,type)]
    if(!p)return
    for(const arr of paths){
      p.moveTo(n*arr[0],n*arr[1])
      for(let j=2;j<arr.length;j+=2)p.lineTo(n*arr[j],n*arr[j+1])
      if(type===3)p.closePath()
    }
  })
  c.fillStyle='#e3e7df';c.fillRect(0,0,n,n)
  c.lineCap=c.lineJoin='round'
  for(const [i,p] of ink.entries()){
    if(i<4||i===8){
      if(i===8){c.lineWidth=1.6;c.strokeStyle='#c9cfce';c.stroke(p)}
      c.fillStyle=colors[i];c.fill(p)
    }else{
      c.strokeStyle=colors[i];c.lineWidth=[0,0,0,0,0,2.4,4,6.7,0,1.3,1.1][i]*(z>=14?1:z>11?.76:.5)
      c.stroke(p)
    }
  }
  return {pic,labels}
}
function lettering(c,names,w,h,k){
  const rects=[]
  c.textAlign='center';c.textBaseline='middle'
  c.lineJoin='round'
  for(const {text,x,y,rank,angle} of names.sort((a,b)=>a.rank-b.rank)){
    const size=[15,13,12,11][rank]
    if(x<12||x>w-12||y<8||y>h-8)continue
    c.font=(rank<=1?'740 ':'580 ')+size+'px '+face
    const l=c.measureText(text).width/2
    const a=12+l*Math.abs(Math.cos(angle)),b=12+l*Math.abs(Math.sin(angle))
    const dx=Math.abs(x-w/2),dy=Math.abs(y-h/2)
    if(dx<a+5&&dy<b+5||dx<a+W*k/2&&dy<b+H*k/2&&(Math.abs(dx-W*k/2)<a||Math.abs(dy-H*k/2)<b))continue
    if(x<a-8||x>w-a+8||y<b-7||y>h-b+7||x+a>w-50&&dy<b+66)continue
    if(rects.some(r=>Math.abs(x-r.x)<a+r.a&&Math.abs(y-r.y)<b+r.b||r.text===text&&Math.hypot(x-r.x,y-r.y)<380))continue
    rects.push({x,y,a,b,text})
    at(c,x,y,angle)
    c.strokeStyle='#fffffff2';c.lineWidth=3.5;c.strokeText(text,0,0)
    c.fillStyle=rank===2?'#206084':rank===3?'#515966':'#29394a';c.fillText(text,0,0)
    c.restore()
  }
}
function frame(c,w,h,k){
  const x=w/2,y=h/2,a=W*k/2,b=H*k/2
  c.fillStyle='#24334131'
  c.beginPath();c.rect(0,0,w,h);c.rect(x-a,y-b,2*a,2*b);c.fill('evenodd')
  c.lineWidth=3;c.strokeStyle='#fff';c.strokeRect(x-a,y-b,2*a,2*b)
  c.lineWidth=1.4;c.strokeStyle='#ec152d';c.strokeRect(x-a,y-b,2*a,2*b)
  const len=Math.min(19,b*.75)
  for(const u of [-1,1])for(const v of [-1,1]){
    const i=x+a*u,j=y+b*v
    c.beginPath();c.moveTo(i-len*u,j);c.lineTo(i,j);c.lineTo(i,j-len*v)
    c.strokeStyle='#fff';c.lineWidth=7;c.stroke()
    c.strokeStyle='#eb1428';c.lineWidth=4;c.stroke()
  }
  dot(c,x,y,6,'#eb1428','white',2.4)
}
function backdrop(index,p){
  const scene=layout(index),pic=surface(tw/2,th/2)
  const c=pic.getContext('2d',{alpha:false})
  c.setTransform(.5,0,0,.5,-left/2,-top/2)
  c.fillStyle='#e3e7df';c.fillRect(left,top,tw,th)
  c.lineCap=c.lineJoin='round'
  for(const [key,i] of [['grass',1],['wood',0],['park',0],['school',2],['water',3]])layer(c,scene[key],colors[i])
  for(const {path,width,rank} of scene.roads)line(c,path,colors[5+rank],Math.max(width,3+rank*2))
  line(c,scene.paths,colors[9],1.7)
  layer(c,scene.houses,colors[8],'#c9cfce',1.8)
  const [x,y]=project(p.lat,p.lon)
  return {pic,x,y,m:metres(p.lat),index}
}
export function preview(canvas,change){
  const c=canvas.getContext('2d',{alpha:false}),cache=new Map()
  let x,y,scale,w,h,raf,ended=false,loader=0,active=[],local
  const screen=()=>unproject(x,y)
  const fit=()=>metres(screen()[0])*Math.min((w-92)/W,(h-65)/H)
  function redraw(){
    if(!ended&&!raf)raf=requestAnimationFrame(draw)
  }
  function queue(){
    while(!ended&&loader<3){
      const part=active.find(t=>!cache.has(t.key))
      if(!part)break
      const {key,z}=part
      loader++
      const token={}
      cache.set(key,token)
      tile(part).then(buf=>{
        if(!ended&&cache.get(key)===token)Object.assign(token,render(buf,z))
      }).catch(()=>{token.error=true}).finally(()=>{loader--;redraw();queue()})
    }
  }
  function draw(){
    raf=0
    const dpr=Math.min(devicePixelRatio,2)
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){
      w=canvas.clientWidth;h=canvas.clientHeight
      if(!w||!h)return
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    c.setTransform(dpr,0,0,dpr,0,0)
    c.fillStyle='#e3e7df';c.fillRect(0,0,w,h)
    c.lineCap=c.lineJoin='round'
    const z=clamp(Math.floor(Math.log2(scale/310)),1,14),n=2**z,size=scale/n
    active=tiles(x,y,w/scale,h/scale,z)
    const keys=new Set(active.map(t=>t.key))
    if(cache.size>15)for(const key of cache.keys())if(!keys.has(key)&&cache.size>10)cache.delete(key)
    queue()
    if(local&&active.some(t=>!cache.get(t.key)?.pic)){
      const k=scale/local.m
      const l=w/2+(local.x-x)*scale+(left-W/2)*k,u=h/2+(local.y-y)*scale+(top-H/2)*k
      if(k>.025&&l<w&&u<h&&l+tw*k>0&&u+th*k>0)c.drawImage(local.pic,l,u,tw*k,th*k)
    }
    let ok=0,bad=0
    const names=[]
    for(const t of active){
      const a=cache.get(t.key)
      if(a?.error)bad++
      if(!a?.pic)continue
      const l=w/2+(t.x/n-x)*scale,u=h/2+(t.y/n-y)*scale
      c.drawImage(a.pic,l,u,size+.5,size+.5)
      for(const p of a.labels)names.push({...p,x:l+p.x*size,y:u+p.y*size})
      ok++
    }
    const [lat,lon]=screen()
    lettering(c,names,w,h,scale/metres(lat))
    frame(c,w,h,scale/metres(lat))
    change(coordinate(lat,lon),bad?'error':ok===active.length?'ready':'loading')
  }
  function pan(dx,dy,k=1){
    const next=clamp(scale*k,1024,metres(screen()[0])*2)
    x+=dx/scale;y+=dy/scale
    x-=Math.floor(x);y=clamp(y,.0017,.9983);scale=next
    redraw()
  }
  function set(p){
    const index=district(p.id)?p.id:areas.findIndex(a=>a.lat===p.lat&&a.lon===p.lon)
    if(index>=0&&local?.index!==index)local=backdrop(index,p)
    ;[x,y]=project(p.lat,p.lon)
    w=canvas.clientWidth;h=canvas.clientHeight
    scale=fit()
    w=h=0
    redraw()
  }
  const obs=new ResizeObserver(()=>{if(x!=null)redraw()})
  obs.observe(canvas)
  const down=new Map()
  let base,last,moved=false
  const pointer=e=>{
    const rect=canvas.getBoundingClientRect()
    down.set(e.pointerId,{x:e.clientX-rect.left,y:e.clientY-rect.top})
    const [a,b]=down.values()
    return !b?{...a,d:0}:{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  canvas.onpointerdown=e=>{
    if(e.button)return
    canvas.setPointerCapture(e.pointerId)
    base=last=pointer(e);moved=down.size>1
  }
  canvas.onpointermove=e=>{
    if(!down.has(e.pointerId))return
    const p=pointer(e)
    moved||=Math.hypot(p.x-base.x,p.y-base.y)>4
    if(moved)pan(last.x-p.x,last.y-p.y,last.d&&p.d?p.d/last.d:1)
    last=p
  }
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(!down.delete(e.pointerId))return
    if(!moved&&e.type==='pointerup')pan(last.x-w/2,last.y-h/2)
    if(down.size)last={...down.values().next().value,d:0}
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    const ratio=clamp(Math.exp(-e.deltaY*.0017),.55,1.8)
    const f=1-1/ratio
    pan((e.offsetX-w/2)*f,(e.offsetY-h/2)*f,ratio)
  }
  canvas.onkeydown=e=>{
    const arrow={ArrowLeft:[-50,0],ArrowRight:[50,0],ArrowUp:[0,-50],ArrowDown:[0,50],'+':[0,0,1.5],'-':[0,0,1/1.5]}[e.key]
    if(arrow){e.preventDefault();pan(...arrow)}
  }
  return {set,zoom:k=>{if(k)pan(0,0,k);else{scale=fit();redraw()}},
    retry(){for(const [k,v] of cache)if(v.error)cache.delete(k);redraw()},
    stop(){ended=true;cancelAnimationFrame(raf);obs.disconnect();cache.clear()}}
}
