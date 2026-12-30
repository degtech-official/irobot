import {coordinate} from './places.js'
import {landscape,clean,nearestName} from './land.js'
import {sidewalks} from './sidewalks.js'
import {plan} from './plan.js'
import {dist,mix} from './geometry.js'

const middle={x:720,y:392}
function names(land){
  const {labels}=land.raw
  for(const p of land.waters)if(p.x>55&&p.x<1385&&p.y>24&&p.y<760)labels.push([p.x,p.y,0,p.name,1])
  for(const {name,line,rank,length} of land.names){
    if(length<135||!rank&&length<235)continue
    let rem=length/2
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],d=dist(a,b)
      if(rem>d){rem-=d;continue}
      const q=mix(a,b,rem/d)
      if(q.x<0||q.x>1440||q.y<0||q.y>784||labels.some(([x,y,,s])=>dist(q,{x,y})<(s===name?850:168)))break
      labels.push([q.x,q.y,Math.atan2(b.y-a.y,b.x-a.x),name,rank&&length>240&&labels.length<9?0:2])
      break
    }
    if(labels.length>=22)break
  }
}
export function compile(place,list){
  const pos=coordinate(place.lat,place.lon)
  if(!pos)throw Error('coordinates')
  const land=landscape(pos.lat,pos.lon,list,place.lang)
  const graph=sidewalks(land)
  const {walks,bases}=plan(land,graph)
  names(land)
  const near=land.places.sort((a,b)=>dist(a,middle)-dist(b,middle))
  const street=nearestName(land,middle)
  const title=near.find(a=>!['city','country','state'].includes(a.kind))?.name||street||near[0]?.name
  const name=clean(place.name||title||pos.lat.toFixed(3)+', '+pos.lon.toFixed(3),36)
  const city=clean(place.city||near.find(a=>a.kind==='city')?.name,36)
  const meta={...pos,name,city:city===name?'':city,bases,model:graph.model,metres:Math.round(graph.length)}
  return {meta,walks,raw:land.raw}
}
