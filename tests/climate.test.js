import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normals,regional} from '../site/io/climate.js'

import {mount} from '../site/core/city.js'
import campaign from '../site/atlas/campaign.js'
import {calendar,month} from '../site/core/seasons.js'
import {forecast,schedule} from '../site/core/shifts.js'
import {scenery,palette} from '../site/graphics/scenery.js'
import {outfit} from '../site/graphics/wardrobe.js'
import {seasonTip,chooser,dayTitle} from '../site/ui/panels.js'
import {slot} from '../site/io/session.js'
import {coordinate} from '../site/geo/places.js'

const blob=readFileSync(new URL('../site/atlas/climate.bin',import.meta.url))
const atlas=blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)
const at=(lat,lon)=>normals(atlas,lat,lon)

test('Региональные нормы ERA5 · Каир, Мурманск и Рио, январь и июль',async()=>{
  for(const [lat,lon,jan,jul] of [[30.05,31.25,14,29],[68.97,33.08,-11,13],[-22.97411,-43.187,27,21]]){
    const {temp,wet}=await at(lat,lon)
    assert.equal(temp.length,12)
    assert.equal(temp[0],jan)
    assert.equal(temp[6],jul)
    assert.equal(wet.length,12)
    assert.equal(wet.every(n=>n===0),jan===14)
  }
})
test('Все пояса, крайние широты, стыки, переход 180°',async()=>{
  for(let lat=-85;lat<=85;lat+=10){
    const c=await at(lat,180)
    assert.ok(c.temp.every(v=>Number.isInteger(v)&&v>-90&&v<60))
    assert.ok(c.wet.every(v=>Number.isInteger(v)&&v>=0&&v<=4))
    assert.deepEqual(await at(lat,-180),c)
    assert.deepEqual(await at(lat,179.99999),c)
    if(lat>-85)assert.deepEqual(await at(lat-.00001,-180),c)
  }
})

async function region(lat,lon,id){
  const meta={id,lat,lon,bases:Array(8).fill('База'),climate:await at(lat,lon)}
  return mount({meta,walks:campaign[0]}).id
}

test('В Египте Новый год без снега, заносов, гололёда и удвоенных сроков',async()=>{
  const area=await region(30.04645,31.23809,819)
  for(let day=1;day<=24;day++){
    const cal=calendar({day,area,mode:0})
    const skin=palette(scenery(0,day,area))
    assert.ok(!cal.snow&&!cal.rain&&!cal.puddles&&!skin.snow)
    assert.equal(!!skin.holiday,day%12===7)
    assert.doesNotMatch(seasonTip(cal),/снег|лёд|сугроб|лужи/i)
    assert.equal(forecast(0,day,area).regular,23.75)
    for(const job of schedule(82,0,day,area).jobs)assert.equal(job.ttl,job.star?15:23.75)
  }
  const sea=await region(27.21966,33.83873,820)
  assert.ok(month(0,1,sea).beach)
  assert.ok(!month(0,7,sea).beach)
})
test('В Мурманске летом нет шорт и коротких рукавов, зимой помогают прохожие',async()=>{
  const area=await region(68.96939,33.07712,821)
  for(const day of [1,2,3]){
    const c=month(0,day,area)
    assert.equal(c.season,'summer')
    assert.ok(!c.beach&&!c.snow)
    for(let i=0;i<60;i++){
      const suit=outfit(c,i,false,c.rain)
      assert.ok(!suit.short&&!suit.shorts)
    }
  }
  assert.ok(month(0,7,area).snow)
  assert.equal(forecast(0,7,area).regular,47.5)
  assert.equal(scenery(0,7,area),'holiday')
  assert.ok(month(0,11,area).snow)
  assert.ok(month(0,12,area).puddles)
})
test('В южном полушарии декабрь летний, июнь зимний, в ливень пляж пуст',async()=>{
  const area=await region(-22.97411,-43.187,822)
  const summer=month(0,1,area),winter=month(0,7,area)
  assert.equal(summer.name,'Декабрь')
  assert.equal(summer.season,'summer')
  assert.ok(summer.holiday&&summer.beach&&!summer.snow)
  assert.equal(winter.name,'Июнь')
  assert.equal(winter.season,'winter')
  assert.ok(!winter.holiday&&!winter.snow)
  const jan=month(0,2,area)
  assert.ok(jan.rain&&jan.puddles&&!jan.beach)
  assert.equal(month(0,13,area),summer)
  assert.equal(month(0,1,0).name,'Июнь')
})

test('При недоступности основной сетки местные температуры остаются доступны из резервной',async t=>{
  const backup=readFileSync(new URL('../site/atlas/climate-low.bin',import.meta.url))
  const request=t.mock.method(globalThis,'fetch',async url=>{
    if(url.pathname.endsWith('/climate-low.bin'))return new Response(backup)
    throw Error('offline')
  })
  const egypt={lat:30.05,lon:31.25}
  await regional(egypt)
  assert(egypt.climate.temp.every(v=>v>10))
  assert.equal(request.mock.callCount(),2)
  t.mock.property(globalThis,'DecompressionStream',undefined)
  const murmansk={lat:68.97,lon:33.08}
  await regional(murmansk)
  assert(murmansk.climate.temp[0]<0)
  assert(murmansk.climate.temp[6]<18)
  assert.equal(request.mock.callCount(),2)
})

test('Меню до чтения карты показывает тот же месяц, что и открытая смена в обоих полушариях',async()=>{
  for(const [lat,lon,first] of [[-22.97411,-43.187,'Декабрь'],[68.96939,33.07712,'Июнь']]){
    const place={...coordinate(lat,lon),name:'Район'},area=place.id
    const game={area,mode:0,day:1,done:0,cash:540}
    const profile={mode:0,area,places:[place],runs:{[slot(0,area)]:{game}},records:{[area]:0}}
    assert.ok(chooser(profile).body.includes('День 1 · '+first))
    const labels=[]
    for(game.day=1;game.day<=25;game.day++)labels.push(chooser(profile).body)
    await region(lat,lon,area)
    for(game.day=1;game.day<=25;game.day++){
      assert.ok(labels[game.day-1].includes(dayTitle(game)+' · Доставлено'))
      assert.equal(chooser(profile).body,labels[game.day-1])
    }
    game.area=profile.area=0;game.day=1
    profile.runs[slot(0,0)]={game}
    assert.match(chooser(profile).body,/День 1 · Июнь/)
  }
})
