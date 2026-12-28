import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sample,live,step,line,turbo,help,buy} from '../site/core/game.js'
import {len,city} from '../site/core/city.js'
import {position} from '../site/core/map.js'

for(const mission of [1,2,3,4,5])test('Миссия '+mission+' · между тактами робот проходит те же повороты без изменения партии',()=>{
  const g=create(173,mission)
  const {edges}=city(g)
  const point={},half={}
  let corners=0
  for(let i=0;i<2400&&live(g);i++){
    if(i%57===0)line(g,0,g.diners[Math.floor(i/57)%g.diners.length])
    if(g.orders.length&&i%61===0)turbo(g,g.orders[0].id)
    if(i%30===0)buy(g,0)
    for(const r of g.robots)if(r.wait&&r.wait<50)help(g,r.n)
    const snapshot=i%67===0?JSON.stringify(g):null
    const next=g.robots.map(r=>{
      sample(g,r,0,point)
      assert.equal(len(r,point),0)
      sample(g,r,.5,half)
      if(half.edge>=0){
        Object.assign(point,half)
        position(point,edges[half.edge])
        assert.ok(len(point,half)<1e-6)
      }
      const end=sample(g,r,1)
      if(r.edge>=0&&end.edge!==r.edge)corners++
      return end
    })
    if(snapshot)assert.equal(JSON.stringify(g),snapshot)
    step(g)
    g.robots.forEach((r,j)=>assert.ok(len(r,next[j])<1e-6))
  }
  assert.ok(corners>10)
})
