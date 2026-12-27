import {along} from '../core/city.js'
import {rng,at,seg,box,dot,gradient,TAU,surface} from './paint.js'
import {left,top,tw,th,layout,line,fill,layer} from './layout.js'
import {buildings,trees,courts,parked} from './blocks.js'

export {left,top,tw,th}
function ground(c,scene,rand){
  c.fillStyle='#dedfd0';c.fillRect(left,top,tw,th)
  layer(c,scene.school,'#e7e2d7','#d6d3c9',1.8)
  layer(c,scene.grass,'#c9d6b9')
  layer(c,scene.park,'#b7d0ac')
  layer(c,scene.wood,'#a5bd98')
  for(let i=0;i<2700;i++){
    const x=left+rand()*tw,y=top+rand()*th,r=rand()*35+6
    dot(c,x,y,r,i%2?'#afb98b0c':'#f3edc513')
  }
  for(const {p} of scene.water){
    line(c,p,'#82997e65',8)
    line(c,p,'#edf1e9',3.2)
    fill(c,p,gradient(c,0,180,180,612,'#90c2c5','#6ba3b7'))
    c.save();c.clip(p,'evenodd')
    line(c,p,'#d7e6c83f',18);line(c,p,'#d7e6c83c',10)
    line(c,p,'#628e7a65',4)
    for(let i=0;i<500;i++){
      const x=420+rand()*980,y=210+rand()*282
      seg(c,x,y,x+1+rand()*10,y-.35,i%3?'#dff4e940':'#527c8e36',.65)
    }
    c.restore()
  }
  layer(c,scene.parking,'#bfc4c1','#f5f2ea',2.2)
  layer(c,scene.paving,'#eae6df')
}
function curb(c,scene){
  const paths=scene.paths,network=scene.network,roads=scene.roads
  const roadPaint=['#bec1bf','#939da6','#818d9a']
  for(let r=0;r<3;r++)for(const road of roads)if(road.rank===r){
    const {path:p,width:w}=road
    line(c,p,r?'#b9bdbb':'#b0b4b12b',w+(r?5:1.55))
    line(c,p,r?'#f8f6ee':'#eeeee9',w+(r?3:1))
  }
  for(const {rank,path,width} of roads)line(c,path,roadPaint[rank],width)
  c.lineCap='butt'
  for(const {rank,path,width,lanes,one,line:track,length} of roads){
    if(!rank)continue
    for(let j=1;j<lanes;j++){
      const d=(j/lanes-.5)*width
      c.beginPath()
      for(const p of track)c.lineTo(p.x-d*Math.sin(p.angle),p.y+d*Math.cos(p.angle))
      c.strokeStyle='#fffcf1ce';c.lineWidth=.47
      if(one||j!==lanes/2)c.setLineDash([3.8,5.2])
      c.stroke();c.setLineDash([])
    }
    if(!one||length<92)continue
    const a=along(track,length*.61)
    at(c,a.x,a.y,a.angle)
    for(let i=0;i<lanes;i++){
      const u=((i+.5)/lanes-.5)*width
      seg(c,-3,u,3,u,'#fff9',.48)
      seg(c,1,u-.72,3,u,'#fffa',.46);seg(c,1,u+.72,3,u,'#fffa',.46)
    }
    c.restore()
  }
  c.lineCap='round'
  line(c,paths,'#bec3b47a',3.4)
  line(c,paths,'#f1f0e9',2.25)
  line(c,network,'#8597848c',5.9)
  line(c,network,'#fffcf6',4.35)
  for(const [x,y,a,w] of scene.cross){
    at(c,x,y,a)
    box(c,-3.3,-w/2,6.6,w,0,'#89939b')
    for(let j=.75;j<w;j+=1.46)box(c,-2.8,j-w/2-.45,5.6,.82,.16,'#fcfcf6')
    for(const d of [-1,1])box(c,-2.7,w*.5*d-.54,5.4,1.08,.1,'#e1ba79')
    c.restore()
  }
  for(const [x,y] of scene.bus){
    box(c,x-3.5,y,8,2.4,.4,'#7c8989')
    box(c,x-4,y-1,8,1.5,.4,'#fff')
  }
}
function lamps(scene){
  scene.lights.length=0
  for(const {line,length,width} of scene.streets){
    for(let d=11;d<length;d+=40){
      const p=along(line,d),h=width*.5+1
      scene.lights.push([p.x-h*Math.sin(p.angle),p.y+h*Math.cos(p.angle)])
    }
  }
}
export function town(c,area=0){
  const rand=rng(1825+area),scene=layout(area)
  c.lineCap=c.lineJoin='round'
  ground(c,scene,rand)
  courts(c,scene,rand)
  curb(c,scene)
  parked(c,scene,rand)
  trees(c,scene,rand)
  buildings(c,scene,rand)
  lamps(scene)
  return scene
}

export function raster(area,res){
  const pic=surface(Math.round(tw*res),Math.round(th*res))
  const b=pic.getContext('2d',{alpha:false})
  b.scale(res,res);b.translate(-left,-top)
  const scene=town(b,area)
  return {pic,scene}
}
export function render(area,res){
  let worker,timeout,finish
  const ready=new Promise(resolve=>{
    finish=resolve
    if(!globalThis.Worker||!globalThis.OffscreenCanvas)return resolve(null)
    try{
      worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=e=>{e.preventDefault();resolve(null)}
      timeout=setTimeout(()=>resolve(null),8000)
      worker.postMessage({area,res})
    }catch{resolve(null)}
  }).then(data=>{
    worker?.terminate();clearTimeout(timeout)
    if(data&&!data.cancelled){
      const scene=layout(area)
      scene.lights=data.lights;scene.windows=data.windows
      scene.houses.forEach((h,i)=>h.rise=data.rise[i])
    }
    return data?.pic
  })
  return {area,res,ready,cancel:()=>finish({cancelled:true})}
}
