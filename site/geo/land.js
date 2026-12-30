import {stitch} from './stitch.js'
import {decode,metres,project} from './tiles.js'
import {dist,lines,area,bounds,polygon,contains,clamp,Grid,mix,nearest} from './geometry.js'

const layers=new Set(['building','housenumber','place','water','park','landuse','landcover','transportation','transportation_name','water_name','poi'])
export const outer=[-430,-370,1870,1154]
export function clean(s,limit=44){
  return String(s??'').replace(/[<>&"\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().slice(0,limit)
}
export const label=(t,lang='ru')=>clean(t['name:'+lang]||t.name||t.name_int||t['name:en'])
export const streetName=(t,lang)=>label(t,lang).replace(/улица /i,'ул. ').replace(/ улица/i,' ул.').replace(/ проспект/i,' пр.').replace(/проспект /i,'пр. ').replace(/переулок /i,'пер. ')
export function road(t){
  const k=t.class,one=+!!t.oneway
  const rank=['motorway','trunk','primary','secondary'].includes(k)?2:k==='tertiary'||k==='minor'?1:0
  const express=k==='motorway'||k==='trunk'
  const lanes=rank===2?(t.ramp?1:one?2:4):rank===1&&k==='tertiary'?(one?1:2):k==='minor'&&!one?2:1
  const width=rank===2?Math.max(4.5,lanes*3.35):k==='tertiary'?one?4.6:7:k==='minor'?one?4.5:6:k==='service'?4:3
  return {rank,one,express,lanes,width}
}
const walk=new Set(['footway','path','pedestrian','living_street'])
const paved=new Set(['motorway','trunk','primary','secondary','tertiary','minor','service','track'])
function ground(k,t){
  if(k==='water'||k==='building')return k
  if(k==='landcover'&&t.subclass==='beach')return 'beach'
  if(k==='landcover')return t.class==='wood'?'wood':t.subclass==='park'?'park':t.class==='grass'?'grass':null
  if(k==='landuse')return ({cemetery:'park',school:'school',hospital:'school',university:'school',college:'school',kindergarten:'school',playground:'play',pitch:'field',parking:'parking'})[t.class]
  if(k==='park'&&['park','garden'].includes(t.class))return 'park'
  if(k==='transportation'&&t.subclass==='pedestrian')return 'paving'
}
function pack(line){
  const arr=[]
  for(const p of line){
    const x=Math.round(p.x*2),y=Math.round(p.y*2)
    if(x!==arr.at(-2)||y!==arr.at(-1))arr.push(x,y)
  }
  return arr
}
function unpack(s){
  const line=[]
  for(let i=0;i<s.length;i+=2)line.push({x:s[i]*.5,y:s[i+1]*.5})
  return line
}
function part(pts,origin,m){
  const out=[]
  for(let i=0;i<pts.length;i+=2)out.push({x:origin.x+pts[i]*m,y:origin.y+pts[i+1]*m})
  return out
}
function surface(kind,t,rings,crop,land){
  const {raw,blocks}=land
  let [l,u,r,d]=bounds(rings[0])
  if(r<crop[0]||d<crop[1]||l>crop[2]||u>crop[3])return
  const clipped=l<crop[0]||r>crop[2]||u<crop[1]||d>crop[3]
  const shape=[]
  for(const points of rings){
    const coords=pack(clipped?polygon(points,crop):points)
    if(coords.length>=6)shape.push(coords)
    else if(points===rings[0])return
  }
  if(!shape.length)return
  const shell=unpack(shape[0]),size=Math.abs(area(shell))
  if(size<(kind==='building'?12:18))return
  if(t.class==='cemetery'||kind==='play'||kind==='field'||kind==='beach'){
    const [x,y,a,b]=bounds(shell)
    land.excluded.add({rings:[shell,...shape.slice(1).map(unpack)]},{x,y},{x:a,y:b})
  }
  if(kind==='building'||kind==='water'){
    const [x,y,a,b]=bounds(shell)
    const solid={rings:[shell,...shape.slice(1).map(unpack)],l:x,t:y,r:a,b,kind}
    blocks.add(solid,{x,y},{x:a,y:b},1.6)
    if(kind==='building'){
      const h=Number(t.render_height)||5,floors=clamp(Math.round(h/3),1,38)
      const type=h>11||size>250?1:h<4&&size<95?3:0
      const item=[floors,type,'',...shape]
      solid.item=item;solid.size=size
      raw.houses.push(item)
      return
    }
  }
  if(kind==='field')shape.unshift(0)
  raw[kind].push(shape)
}
function streets(line,t,kind,land,lang){
  const {raw,paths,roads}=land,k=t.class
  const arr=pack(line)
  if(arr.length<4)return
  const {rank,width,one,lanes,express}=road(t)
  if(kind==='transportation_name'){
    const name=streetName(t,lang)
    if(!name||!paved.has(k))return
    const length=line.reduce((s,p,i)=>i?s+dist(p,line[i-1]):0,0)
    land.names.push({line,length,name,rank})
    return
  }
  const access=t.foot!=='no'&&t.access!=='no'&&t.access!=='private'
  if(k==='path'){
    if(walk.has(t.subclass)&&access){
      line.bridge=t.brunnel==='bridge'
      paths.push(line);raw.paths.push(arr)
    }else if(t.subclass==='cycleway'&&t.bicycle!=='no'&&t.access!=='no'&&t.access!=='private')raw.cycles.push(arr)
  }else if(paved.has(k)){
    if(t.oneway===-1)line.reverse()
    const width2=Math.round(2*width)
    const coords=t.oneway===-1?pack(line):arr
    roads.push({line:unpack(coords),bridge:t.brunnel==='bridge',rank,width:width2/2,model:!express&&!t.ramp&&t.access!=='no',express})
    raw.roads.push([rank,width2,lanes,one,...coords])
  }else if(k==='rail')raw.rails.push(arr)
}
export function landscape(lat,lon,list,lang){
  const [x,y]=project(lat,lon),length=metres(lat)
  const raw={houses:[],water:[],park:[],wood:[],grass:[],play:[],field:[],parking:[],school:[],paving:[],
    beach:[],cycles:[],paths:[],roads:[],cross:[],rails:[],bus:[],labels:[]}
  const land={raw,blocks:new Grid(),excluded:new Grid(),roads:[],paths:[],names:[],numbers:[],places:[],waters:[]}
  const seams=[new Set(),new Set()]
  for(const tile of list){
    const n=2**tile.z,m=length/n,origin={x:720+(tile.x-x*n)*m,y:392+(tile.y-y*n)*m}
    const crop=[Math.max(outer[0],origin.x),Math.max(outer[1],origin.y),Math.min(outer[2],origin.x+m),Math.min(outer[3],origin.y+m)]
    for(let i=0;i<4;i++)if(crop[i]!==outer[i])seams[i%2].add(Math.round(crop[i]*2))
    decode(tile.buf,layers,(k,type,t,paths)=>{
      if(t.brunnel==='tunnel'||t.layer<0||t.render_min_height>=3)return
      if(type===1){
        if(k==='poi'&&t.subclass!=='bus_stop')return
        for(const v of paths){
          const p={x:origin.x+m*v[0],y:origin.y+m*v[1]}
          if(p.x<crop[0]||p.y<crop[1]||p.x>=crop[2]||p.y>=crop[3])continue
          if(k==='housenumber'&&t.housenumber)land.numbers.push({...p,num:clean(t.housenumber,12).replace(' к','к')})
          if(k==='place'&&label(t,lang))land.places.push({...p,name:label(t,lang),kind:t.class})
          if(k==='poi')raw.bus.push(pack([p]))
          if(k==='water_name'&&label(t,lang))land.waters.push({...p,name:label(t,lang)})
        }
      }else if(type===3){
        const kind=ground(k,t)
        if(!kind||typeof kind!=='string')return
        let rings=[]
        for(const path of paths){
          if(path.length<6)continue
          const ring=part(path,origin,m)
          if(area(ring)>0&&rings.length){surface(kind,t,rings,crop,land);rings=[]}
          rings.push(ring)
        }
        if(rings.length)surface(kind,t,rings,crop,land)
      }else if(type===2&&(k==='transportation'||k==='transportation_name')){
        for(const path of paths)lines(part(path,origin,m),crop,line=>streets(line,t,k,land,lang))
      }
    })
  }
  for(const p of land.numbers)for(const h of land.blocks.near(p)){
    if(h.item&&!h.item[2]&&p.num.length<=8&&contains(h.rings,p)){h.item[2]=p.num;h.number=p}
  }
  raw.water=stitch(raw.water,0,seams)
  raw.beach=stitch(raw.beach,0,seams)
  raw.houses=stitch(raw.houses,3,seams)
  raw.roads.sort((a,b)=>a[0]-b[0])
  raw.houses.sort((a,b)=>a[0]-b[0])
  land.names.sort((a,b)=>b.length-a.length)
  return land
}
export function nearestName(land,p){
  let best=Infinity,title
  for(const {line,name} of land.names){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],d=dist(mix(a,b,nearest(p,a,b)),p)
      if(d<best){best=d;title=name}
    }
  }
  return best<300?title:''
}
