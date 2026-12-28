import {along,district} from '../core/city.js'
import {at,seg,box,dot,gradient,surface} from './paint.js'
import {left,top,tw,th,layout,line,fill,layer,section} from './layout.js'
import {buildings,plant,trees,courts,parked} from './blocks.js'
import {paving,streetFurniture,lawn} from './street.js'
import {texture} from './shore.js'
import {palette,scatter} from './scenery.js'

export {left,top,tw,th}
function ground(c,scene,detail,s){
  c.fillStyle=s.ground;c.fillRect(left,top,tw,th)
  layer(c,scene.school,s.school)
  layer(c,scene.grass,s.grass)
  layer(c,scene.park,s.park)
  layer(c,scene.wood,s.wood)
  if(detail>2&&!s.snow)lawn(c,scene)
  layer(c,scene.beach,s.snow?'#e1ebf3':'#f6dfae')
  if(detail>1&&!s.snow)texture(c,scene)
  for(const {p} of scene.water){
    line(c,p,'#f1f5e8',4.2)
    fill(c,p,gradient(c,0,180,180,612,...s.water))
    c.save();c.clip(p,'evenodd')
    line(c,p,'#ddf8e73d',14);line(c,p,'#ddf8e741',6)
    if(detail)line(c,p,'#e3f8f2ad',1.2)
    c.restore()
  }
  layer(c,scene.parking,s.parking,detail?'#fbfaf6':null,1.18)
  layer(c,scene.paving,s.stone)
}
function curb(c,scene,detail,lens,s){
  const {roads,paths,network}=scene
  const roadPaint=detail?s.close:s.road
  for(let r=0;r<3;r++)for(const road of roads)if(road.rank===r){
    const {path:p,width:w}=road
    if(r)line(c,p,'#f8f8f4',w+2.25)
    if(detail)line(c,p,'#acb8b9',w+.34)
  }
  for(const {rank,path,width} of roads)line(c,path,roadPaint[rank],width)
  for(const {p} of scene.rails){
    if(!detail)line(c,p,'#8895988c',1.25)
    else{
      line(c,p,'#949e9e9c',2.24,[.19,.67])
      line(c,p,'#7e898e',1.62)
      line(c,p,'#c7cdcb',1.39)
    }
  }
  if(detail){
    c.lineCap='butt'
    for(const {rank,width,lanes,one,line:track,length} of roads){
      if(!rank)continue
      for(let j=1;j<lanes;j++){
        const d=(j/lanes-.5)*width
        c.beginPath()
        for(const p of track)c.lineTo(p.x-d*Math.sin(p.angle),p.y+d*Math.cos(p.angle))
        c.strokeStyle='#fffcf1ce';c.lineWidth=.21
        if(one||j!==lanes/2)c.setLineDash([3.8,5.2])
        c.stroke();c.setLineDash([])
      }
      if(!one||length<92)continue
      const a=along(track,length*.61)
      at(c,a.x,a.y,a.angle)
      for(let i=0;i<lanes;i++){
        const u=((i+.5)/lanes-.5)*width
        seg(c,-2,u,2,u,'#fffa',.22)
        seg(c,1,u-.56,2,u,'#fffa',.22);seg(c,1,u+.56,2,u,'#fffa',.22)
      }
      c.restore()
    }
    c.lineCap='round'
    parked(c,scene,detail,lens,s)
    for(const {p} of scene.cycles){
      line(c,p,s.snow?'#b4d2de':'#c3d6c6',2.45)
      line(c,p,'#fff9e6d9',.095,[1.6,2.4])
    }
    line(c,paths,'#f8f7f1bc',1.57)
    line(c,scene.crossings,'#efece6',2.8)
    paving(c,scene,detail,s)
  }else{
    for(const {p} of scene.cycles)line(c,p,'#c7dacd',1.9)
    line(c,paths,'#fbfbf874',1.35)
    line(c,network,s.snow?'#86a3bdab':'#adc0ae75',4.72)
    line(c,network,'#ffffff',3.41)
  }
  for(const [x,y,a,w] of scene.cross){
    at(c,x,y,a)
    const n=Math.max(2,Math.round(w/1.26)),step=w/n
    box(c,-2.36,-w/2,4.72,w,.04,'#a3afb7')
    for(let i=0;i<n;i++)box(c,-2.08,(i+.24)*step-w/2,4.16,step*.52,.04,'#fdfcf5')
    if(detail>1)for(const d of [-1,1]){
      const v=(w*.5+.34)*d
      box(c,-1.62,v-.25,3.24,.5,.04,'#e4be6c')
      if(detail>2)for(let i=-1.52;i<1.6;i+=.16)seg(c,i,v-.15,i,v+.15,'#b4843e',.029)
    }
    c.restore()
  }
  if(detail>2&&(s.snow||s.fall||s.bloom))scatter(c,scene,s)
  if(detail>1)streetFurniture(c,scene,lens,s)
}
function paint(c,scene,detail,lens,s){
  c.lineCap=c.lineJoin='round'
  ground(c,scene,detail,s)
  courts(c,scene,detail,s)
  curb(c,scene,detail,lens,s)
  trees(c,scene,detail,lens,s)
  buildings(c,scene,detail,lens,s)
}
export function town(c,area=0,style='city'){
  const scene=layout(area)
  plant(scene)
  paint(c,scene,0,null,palette(style))
  return scene
}

// Only the area around the camera needs street-level resolution.
export function districtLayer(){
  let buffer,region=-1,l,t,r,b,res,level=0,tilt,turn
  return (c,bg,area,k,pixel,x,y,w,h,transition,lens,style)=>{
    const moving=transition&&k<55
    const detail=k<1.98?0:k<(moving?9:5.4)?1:k<(moving?22:17)?2:3
    if(!detail||transition&&k<4){
      c.drawImage(bg,left,top,tw,th)
      return
    }
    // Hold the backing store at a fixed pixel size as the camera tilts.
    const scale=moving?Math.min(k,Math.sqrt(8.6e5/(w*h*lens.cos))):Math.min(k*pixel,Math.sqrt(4.6e6/(w*h)))
    if(!buffer||region!==bg||level!==detail||turn!==lens.rot||Math.abs(tilt-lens.slope)>.008||x<l||y<t||x+w>r||y+h>b||scale/res>1.17||scale/res<.76){
      const pad=moving?.032:detail===1?.06:.16
      const sx=moving&&lens.rot?scale*lens.cos:scale,sy=moving&&!lens.rot?scale*lens.cos:scale
      const width=Math.round(w*sx*(1+pad*2)),height=Math.round(h*sy*(1+pad*2))
      buffer??=surface(width,height)
      if(buffer.width!==width)buffer.width=width
      if(buffer.height!==height)buffer.height=height
      l=x-w*pad;t=y-h*pad;r=l+width/sx;b=t+height/sy
      const ctx=buffer.getContext('2d',{alpha:false})
      ctx.setTransform(sx,0,0,sy,-l*sx,-t*sy)
      if(l<left||t<top||r>left+tw||b>top+th){
        ctx.fillStyle=palette(style).ground;ctx.fillRect(l-1,t-1,r-l+2,b-t+2)
      }
      const scene=layout(area),part=section(scene,l,t,r-l,b-t)
      paint(ctx,part,detail,lens,palette(style))
      scene.lit=part.lit
      tilt=lens.slope;turn=lens.rot
      region=bg;res=scale;level=detail
    }
    c.drawImage(buffer,l,t,r-l,b-t)
  }
}
export function raster(area,res,style){
  const pic=surface(Math.round(tw*res),Math.round(th*res))
  const b=pic.getContext('2d',{alpha:false})
  b.scale(res,res);b.translate(-left,-top)
  const scene=town(b,area,style)
  return {pic,scene}
}
let streetPrepared=false
export function render(area,res,style){
  const map=district(area)
  let worker,timeout,finish
  const ready=new Promise(resolve=>{
    finish=resolve
    if(!globalThis.Worker||!globalThis.OffscreenCanvas)return resolve(null)
    try{
      worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
      worker.onmessage=e=>{streetPrepared=true;worker=null;resolve(e.data)}
      worker.onerror=e=>{e.preventDefault();resolve(null)}
      timeout=setTimeout(()=>resolve(null),8000)
      worker.postMessage({area,res,style,source:map.source,street:!streetPrepared})
    }catch{resolve(null)}
  }).then(data=>{
    worker?.terminate();clearTimeout(timeout)
    if(data&&!data.cancelled){
      const scene=layout(area)
      scene.lights=data.lights;scene.windows=data.windows
      scene.trees=data.trees;scene.cars=data.cars;scene.furniture=data.furniture;scene.spots=data.spots
    }
    return data?.pic
  })
  return {map,res,style,ready,cancel:()=>finish({cancelled:true})}
}
