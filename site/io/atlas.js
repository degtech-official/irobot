import {coordinate} from '../geo/places.js'
import {regional} from './climate.js'
import {clean} from '../geo/land.js'

let db
async function index(){
  if(!db)db=new Promise((resolve,reject)=>{
    const req=indexedDB.open('irobot.atlas',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('maps')
    req.onerror=req.onblocked=()=>reject(Error('storage'))
    req.onsuccess=()=>resolve(req.result)
  })
  return db
}
export async function saved(id){
  const database=await index()
  const source=await new Promise((resolve,reject)=>{
    const tx=database.transaction('maps'),req=tx.objectStore('maps').get(id)
    tx.onabort=()=>reject(Error('storage'))
    tx.oncomplete=()=>resolve(req.result)
  })
  if(source&&!source.meta.climate){
    await regional(source.meta)
    if(source.meta.climate)await remember(source).catch(()=>{})
  }
  return source
}
export async function remember(source){
  const database=await index()
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('maps','readwrite')
    tx.objectStore('maps').put(source,source.meta.id)
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(Error('storage'))
  })
}
export function summary(meta){
  const pos=coordinate(meta?.lat,meta?.lon)
  if(pos&&meta.id===pos.id&&typeof meta.name==='string'){
    return {...pos,name:clean(meta.name,36),city:clean(meta.city,36)}
  }
}
