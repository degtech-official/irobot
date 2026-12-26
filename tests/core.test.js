import test from 'node:test'
import assert from 'node:assert/strict'
import {N,points,distance,path,roads} from '../site/core/map.js'
import {create,step,help,transfer,buy,build,free,DAY,LIMIT,PAY,PRICE,COST,demand} from '../site/core/game.js'
function run(g,t){for(let i=0;i<t*30;i++)step(g,1/30)}
test('all pairs use connected streets at minimum cost',()=>{
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    let d=0,a=i
    for(const b of path(i,j)){
      assert(roads.some(([x,y])=>x===a&&y===b||y===a&&x===b))
      d+=Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y)
      a=b
    }
    assert.equal(a,j);assert.equal(d,distance(i,j))
    for(let k=0;k<N;k++)assert(d<=distance(i,k)+distance(k,j))
  }
})
test('pickup, payout, return, charge and reuse',()=>{
  const g=create(2),r=g.robots[2],seen=new Set()
  assert.deepEqual([g.robots.length,g.bases.length,g.diners.length],[3,1,2])
  for(let i=0;i<1800;i++){seen.add(r.mode);step(g,1/30)}
  assert.deepEqual([...seen].sort(),['charge','drop','idle','pickup','return'])
  assert(g.done>=3);assert.equal(g.cash,4500+g.done*PAY)
  assert(g.robots.every(r=>r.battery>0&&r.battery<=100))
})
test('purchases are atomic, changing home preserves the active trip',()=>{
  const g=create(1),r=g.robots[0],job=r.order,old=r.home
  for(const node of [old,g.orders[0].to,g.diners[0],-1])assert(!build(g,node))
  assert(!transfer(g,1,0));assert(!buy(g,0))
  assert(build(g,0));assert(!build(g,0));assert(buy(g,0));assert(!buy(g,0))
  assert.equal(g.cash,4500-PRICE-COST)
  assert(transfer(g,1,0));assert.equal(r.order,job)
  let reached=false
  for(let i=0;i<1600;i++){step(g,1/30);if(r.at===0&&r.mode==='charge')reached=true}
  assert(reached)
  assert(transfer(g,4,old))
})
test('a stoppage accepts one intervention or a pedestrian',()=>{
  const g=create(3),r=g.robots[0];r.wait=3
  const p=r.progress;run(g,1);assert.equal(r.progress,p)
  assert(help(g,1));assert(!help(g,1));run(g,1);assert.notEqual(r.progress,p)
  r.wait=1;run(g,2);assert.equal(r.wait,0)
  assert(g.events.some(e=>e.text.includes('Прохожий')))
})
test('late order is cancelled and diverted from its actual position',()=>{
  const g=create(42),r=g.robots[0],{x,y}=r
  g.orders[0].left=.01;step(g,1/30)
  assert.equal(g.lost,1);assert.equal(r.order,0);assert.equal(r.mode,'return')
  assert(Math.hypot(r.x-x,r.y-y)<2)
  assert.equal(g.cash,4500)
})
test('seeded save, growing demand, finite defeat and frozen score',()=>{
  const g=create(55);run(g,DAY+2)
  assert.equal(g.day,2);assert.equal(g.diners.length,3);assert(demand(1)<demand(2))
  const copy=JSON.parse(JSON.stringify(g));run(g,1500);run(copy,1500)
  assert.deepEqual(copy,g);assert.equal(g.lost,LIMIT);assert(g.done>0)
  step(g,.1);assert.deepEqual(copy,g)
})
test('simulated expanded fleets stay consistent',()=>{
  for(let s=0;s<8;s++){
    const g=create(s);build(g,22);buy(g,22)
    for(let i=0;i<30000&&g.lost<LIMIT;i++){
      if(i%300===0&&g.cash>=PRICE)buy(g,g.bases[g.robots.length%2])
      step(g,1/30)
      if(i%30)continue
      assert.equal(new Set(g.orders.map(o=>o.to)).size,g.orders.length)
      for(const o of g.orders){
        assert(!free(g,o.to));assert(o.left>0)
        if(o.bot)assert.equal(g.robots[o.bot-1].order,o.id)
      }
      for(const r of g.robots)assert(Number.isFinite(r.x)&&Number.isFinite(r.y)&&g.bases.includes(r.home))
    }
    assert(g.day>=5)
  }
})
