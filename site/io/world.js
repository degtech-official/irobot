import {tiles,project,metres} from '../geo/tiles.js'
import {coordinate} from '../geo/places.js'
import {label,clean,outer} from '../geo/land.js'

const origin='https://tiles.openfreemap.org'
const search='https://photon.komoot.io/api/'
const answers=new Map(),parts=new Map()
let planet,next=0
async function request(url,signal){
  const stop=new AbortController()
  const abort=()=>stop.abort()
  if(signal?.aborted)abort()
  const timer=setTimeout(abort,19000)
  signal?.addEventListener('abort',abort,{once:true})
  try{
    const r=await fetch(url,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'})
    if(!r.ok)throw Error('network')
    return await (url.endsWith('pbf')?r.arrayBuffer():r.json())
  }finally{
    clearTimeout(timer)
    signal?.removeEventListener('abort',abort)
  }
}
async function endpoint(){
  const v=await request(origin+'/planet')
  const url=v.tiles[0]
  if(!url.startsWith(origin+'/planet/')||!url.endsWith('{z}/{x}/{y}.pbf'))throw Error('network')
  return url
}
export function tile({key}){
  let promise=parts.get(key)
  if(!promise){
    planet??=endpoint().catch(e=>{planet=null;throw e})
    promise=planet.then(url=>request(url.replace('{z}/{x}/{y}',key))).then(buf=>{
      if(buf.byteLength>12e6)throw Error('dense')
      return buf
    }).catch(e=>{parts.delete(key);throw e})
    if(parts.size>=24)parts.delete(parts.keys().next().value)
    parts.set(key,promise)
  }
  return promise
}
export async function findPlaces(q,abort){
  const key=q.toLowerCase().trim()
  if(answers.has(key))return answers.get(key)
  if(Date.now()<next)throw Error('slow')
  next=Date.now()+1400
  const json=await request(search+'?limit=8&lang=default&q='+encodeURIComponent(q),abort)
  const list=[]
  for(const entry of json.features){
    const [lon,lat]=entry.geometry.coordinates,p=entry.properties,point=coordinate(lat,lon)
    const name=clean(p.housenumber&&p.street?p.street+', '+p.housenumber:label(p)||p.street,46)
    if(!point||!name||list.some(a=>a.id===point.id))continue
    const city=clean(p.city||p.district||p.locality||p.state,36)
    const parts=[...new Set([p.city,p.district,p.state,p.country].filter(s=>s&&s!==name))]
    list.push({...point,city,name,detail:clean(parts.join(' · '),68)})
  }
  if(answers.size>24)answers.clear()
  answers.set(key,list)
  return list
}
async function build(place,list,signal){
  if(!globalThis.Worker)return (await import('../geo/district.js')).compile(place,list)
  const worker=new Worker(new URL('../geo/worker.js',import.meta.url),{type:'module'})
  let abort
  try{
    return await new Promise((resolve,reject)=>{
      abort=()=>reject(Error('cancelled'))
      signal.addEventListener('abort',abort,{once:true})
      worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data)
      worker.onerror=()=>reject(Error('geometry'))
      worker.postMessage({place,list})
    })
  }finally{
    signal.removeEventListener('abort',abort)
    worker.terminate()
  }
}
export async function assemble(place,signal,progress){
  const [x,y]=project(place.lat,place.lon),m=metres(place.lat)
  const list=tiles(x,y,(outer[2]-outer[0])/m,(outer[3]-outer[1])/m,14)
  let i=0,done=0,total=0
  const load=async()=>{
    while(i<list.length){
      if(signal.aborted)throw Error('cancelled')
      const t=list[i++]
      t.buf=await tile(t)
      total+=t.buf.byteLength
      if(total>38e6)throw Error('dense')
      progress(++done,list.length)
    }
  }
  await Promise.all([load(),load(),load(),load()])
  if(signal.aborted)throw Error('cancelled')
  return build(place,list,signal)
}
