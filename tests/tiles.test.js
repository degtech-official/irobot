import test from 'node:test'
import assert from 'node:assert/strict'
import {tileStore} from '../site/io/world.js'

const relay='https://game.invalid/maps',source='https://tiles.openfreemap.org'
const path='/planet/20261220_080001_pt/{z}/{x}/{y}.pbf'
const catalog=()=>Response.json({tiles:[source+path]})
const data=()=>new Response(Uint8Array.of(26,3,10,1,65))
const point={key:'14/10194/5075'}
function stub(t,handler){
  const before=globalThis.fetch,requests=[]
  t.after(()=>{globalThis.fetch=before})
  globalThis.fetch=async (url,options)=>{
    requests.push(url)
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    assert.equal(options.redirect,'error')
    if(url.startsWith(relay)){
      assert.equal(options.mode,'same-origin')
      assert.equal(options.headers['X-Map-Data'],'1')
    }else assert(!options.headers)
    return handler(url,options)
  }
  return requests
}

test('Карта и построение путей делят загрузку с сайта игры без внешнего запроса',async t=>{
  const requests=stub(t,url=>url.endsWith('planet')?catalog():data())
  const tile=tileStore(relay)
  const [a,b]=await Promise.all([tile(point),tile(point)])
  assert.equal(a,b)
  assert.equal(await tile(point),a)
  assert.equal(a.byteLength,5)
  assert.deepEqual(requests,[relay+'/planet',relay+path.replace('{z}/{x}/{y}',point.key)])
})
test('Повреждённые или недоступные тайлы с сайта игры повторяются у поставщика',async t=>{
  const requests=stub(t,url=>{
    if(url.endsWith('planet'))return catalog()
    if(url.startsWith(source))return data()
    if(url.endsWith('5075.pbf'))return new Response('error',{status:503})
    if(url.endsWith('5076.pbf'))return new Response('<html>')
    return new Response(Uint8Array.of(26,201,4))
  })
  const tile=tileStore(relay)
  for(const n of [5075,5076,5077])assert.equal((await tile({key:'14/10194/'+n})).byteLength,5)
  assert.equal(requests.length,7)
  assert.equal(requests.filter(u=>u.startsWith(source)).length,3)
})
test('При задержке выигрывает первый корректный тайл, второй запрос останавливается',async t=>{
  let aborted=0
  const requests=stub(t,(url,{signal})=>{
    if(url.endsWith('planet'))return catalog()
    if(url.startsWith(source))return data()
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted++;reject(signal.reason)},{once:true}))
  })
  const tile=tileStore(relay,5)
  assert.equal((await tile(point)).byteLength,5)
  assert.equal(aborted,1)
  assert.equal(requests.length,3)
})
test('После ошибки сбрасываются и неудачный запрос, и устаревший каталог',async t=>{
  let online=false
  const requests=stub(t,(url,opts)=>{
    if(url.endsWith('planet')){
      assert.equal(opts.cache,online?'reload':'default')
      return catalog()
    }
    if(!online)throw Error('offline')
    return data()
  })
  const tile=tileStore(relay)
  await assert.rejects(tile(point),/offline/)
  online=true
  assert.equal((await tile(point)).byteLength,5)
  assert.equal(requests.filter(x=>x.endsWith('/planet')).length,2)
})
test('Подмена источника данных в каталоге не меняет адрес запросов',async t=>{
  const requests=stub(t,()=>Response.json({tiles:['https://other.invalid'+path]}))
  await assert.rejects(tileStore(relay)(point),/network/)
  assert.deepEqual(requests,[relay+'/planet',source+'/planet'])
})
test('На статическом хостинге без маршрута карты достаточно одной проверки',async t=>{
  const requests=stub(t,url=>url.startsWith(relay)?new Response('',{status:404}):url.endsWith('planet')?catalog():data())
  const tile=tileStore(relay)
  assert.equal((await tile(point)).byteLength,5)
  assert.equal((await tile({key:'14/9902/5122'})).byteLength,5)
  assert.equal(requests.filter(u=>u.startsWith(relay)).length,1)
  await assert.rejects(tile({key:'../invalid'}),/coordinates/)
  assert.equal(requests.length,4)
})
