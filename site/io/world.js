import {decode,tiles,project,metres} from '../geo/tiles.js'
import {coordinate} from '../geo/places.js'
import {label,clean,outer} from '../geo/land.js'

const origin='https://tiles.openfreemap.org'
const search='https://photon.komoot.io/api/'
const answers=new Map(),empty=new Set()
let next=0
async function request(url,signal,read=r=>r.json(),options){
  const stop=new AbortController()
  const abort=()=>stop.abort()
  if(signal?.aborted)abort()
  const timer=setTimeout(abort,15000)
  signal?.addEventListener('abort',abort,{once:true})
  try{
    const r=await fetch(url,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',...options})
    if(!r.ok)throw Error(r.status===404?'missing':'network')
    return await read(r)
  }finally{
    clearTimeout(timer)
    signal?.removeEventListener('abort',abort)
  }
}
async function template(r){
  const url=(await r.json()).tiles?.[0]
  if(typeof url!=='string'||!url.startsWith(origin+'/planet/'))throw Error('network')
  const path=url.slice(origin.length)
  if(!/^\/planet\/[\w-]+\/\{z\}\/\{x\}\/\{y\}\.pbf$/.test(path))throw Error('network')
  return path
}
async function vector(r){
  if(+r.headers.get('Content-Length')>12e6)throw Error('dense')
  const buf=await r.arrayBuffer()
  if(buf.byteLength>12e6)throw Error('dense')
  if((buf.byteLength&&new Uint8Array(buf)[0]!==26)||r.headers.get('Content-Type')?.includes('html'))throw Error('network')
  decode(buf,empty,()=>{})
  return buf
}
export function tileStore(relay,delay=3200){
  const parts=new Map()
  let catalog,reload=false
  async function get(path,read,cache='default'){
    if(!relay)return request(origin+path,null,read,{cache})
    const stop=new AbortController()
    let later
    const primary=request(relay+path,stop.signal,read,{cache,mode:'same-origin',headers:{'X-Map-Data':'1'}})
    const backup=new Promise((resolve,reject)=>{
      function direct(){
        clearTimeout(later);later=0
        if(!stop.signal.aborted)request(origin+path,stop.signal,read,{cache}).then(resolve,reject)
      }
      later=setTimeout(direct,delay)
      primary.catch(e=>{
        if(e.message==='missing'&&path==='/planet')relay=''
        if(later)direct()
      })
    })
    try{return await Promise.any([primary,backup])}
    catch(e){throw e.errors.find(x=>x.message==='dense')||e.errors[0]}
    finally{clearTimeout(later);stop.abort()}
  }
  return function tile({key}){
    if(!/^\d{1,2}\/\d{1,5}\/\d{1,5}$/.test(key))return Promise.reject(Error('coordinates'))
    if(parts.has(key))return parts.get(key)
    catalog??=get('/planet',template,reload?'reload':'default')
    const entry=catalog
    const job=entry.then(path=>get(path.replace('{z}/{x}/{y}',key),vector)).catch(e=>{
      if(parts.get(key)===job)parts.delete(key)
      if(entry===catalog){catalog=null;reload=true}
      throw e
    })
    if(parts.size>=24)parts.delete(parts.keys().next().value)
    parts.set(key,job)
    return job
  }
}
export const tile=tileStore(import.meta.url.startsWith('http')?new URL('../maps',import.meta.url).href:'')

export async function findPlaces(q,abort,lang){
  const key=lang+'|'+q.toLowerCase().trim()
  if(answers.has(key))return answers.get(key)
  if(Date.now()<next)throw Error('slow')
  next=Date.now()+1400
  // The public Photon index rejects any language outside this set.
  const language=['en','de','fr'].includes(lang)?lang:'default'
  const json=await request(search+'?limit=8&lang='+language+'&q='+encodeURIComponent(q),abort)
  const list=[]
  for(const entry of json.features){
    const [lon,lat]=entry.geometry.coordinates,p=entry.properties,point=coordinate(lat,lon)
    const name=clean(p.housenumber&&p.street?p.street+', '+p.housenumber:label(p,lang)||p.street,46)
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
