import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normals} from '../site/io/climate.js'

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
