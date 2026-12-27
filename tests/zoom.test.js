import test from 'node:test'
import assert from 'node:assert/strict'
import {create,buy,line,step} from '../site/core/game.js'
import {len} from '../site/core/city.js'
import {positions,bodyLength,stopScale} from '../site/graphics/couriers.js'
import {savedTime} from '../site/ui/panels.js'

test('На общем плане знак курьера меньше адреса, вблизи корпус длиной 1,02 м',()=>{
  let prev=0
  for(const k of [.16,.34,.7,1,1.46,2,4,8,12,16,24,44,80,124,190]){
    const length=bodyLength(k)
    assert(length>=prev)
    if(k<=2){
      assert(length>=10&&length<15)
      assert(length<44*stopScale(k,true,1))
    }
    if(k>=16)assert(Math.abs(length/k-1.02)<1e-8)
    prev=length
  }
})
test('Четыре робота занимают отдельные площадки, увеличение не меняет симуляцию',()=>{
  for(const area of [0,1]){
    const g=create(413,0,area)
    g.cash=1000
    assert(buy(g,0))
    const poses=[]
    const before=JSON.stringify(g)
    positions(g,0,poses,124,0)
    for(const a of g.robots)for(const b of g.robots)if(a.n!==b.n)assert(len(poses[a.n],poses[b.n])>1)
    assert.equal(JSON.stringify(g),before)
    line(g,0,8)
    for(let i=0;i<80;i++){
      const snapshot=JSON.stringify(g)
      for(const k of [1,6,36,95]){
        positions(g,.43,poses,k,.032)
        for(const p of poses.slice(1))assert([p.x,p.y,p.direction,p.travel].every(Number.isFinite))
      }
      assert.equal(JSON.stringify(g),snapshot)
      step(g)
    }
  }
})
test('Длительность и экономия в интерфейсе считаются на скорости 1×',()=>{
  assert.equal(savedTime({saved:1.75}),'7 с')
  assert.equal(savedTime({saved:61.5}),'4 мин 6 с')
  assert.equal(savedTime({saved:990.5}),'1 ч 6 мин 2 с')
})
