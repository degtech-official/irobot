import test from 'node:test'
import assert from 'node:assert/strict'
import {district,sites,diners,start,len} from '../site/core/city.js'
import {FAST,other,network,routes,trace,nearestKitchen} from '../site/core/map.js'
import {create,live,step,buy,build,transfer,help,turbo,turboCount,line,unline,eta,preview,canKeep,fee,SLOTS,COST,PRICE,CASH,PAY,canBuild} from '../site/core/game.js'
import {HZ,PERIOD} from '../site/core/shifts.js'
import {valid,slot} from '../site/io/session.js'

test('До покупки базы виден путь по тротуару до ближайшей открытой кухни в обход ремонта',()=>{
  for(const mode of [3,4]){
    const g=create(107,mode)
    for(const closed of [-1,...district(g.area).works]){
      g.closed=closed
      const net=network(g.area,closed)
      for(const from of sites){
        const {to,length,lane}=nearestKitchen(g,from)
        assert(g.diners.includes(to))
        assert.deepEqual(lane,net.path(from,to))
        assert(!lane.includes(closed)&&length>0)
        assert.equal(length,Math.min(...g.diners.map(i=>net.path(from,i).reduce((sum,id)=>sum+net.edges[id].length,0))))
      }
    }
  }
})
const run=(g,n)=>{for(let i=0;i<n;i++)step(g)}
const {points,addresses}=district(0)
for(const area of [0,1,2,3,4]){
  const {name,points,edges,addresses,works}=district(area)
  test(name+' · registered destinations and uninterrupted walking geometry',()=>{
    const keys=[...sites,...diners,...addresses]
    assert.equal(new Set(keys).size,keys.length)
    assert(keys.every(i=>points[i].name&&points[i].links.length))
    for(const e of edges){
      assert(len(e.line[0],points[e.a])<.001&&len(e.line.at(-1),points[e.b])<.001)
      assert(e.line.every((p,i)=>Number.isFinite(p.angle)&&(!i||p.s>e.line[i-1].s)))
      assert.equal(e.length,e.line.at(-1).s)
      assert(e.length>0&&e.length<580)
      for(const i of [e.a,e.b])assert(points[i].links.some(l=>l.id===e.id&&l.to===other(e,i)))
    }
  })
  test(name+' · every pair remains reachable and optimal including roadworks and fast lines',()=>{
    for(const closed of [-1,...works]){
      const plain=network(area,closed),fast=plain.path(start,diners[0])
      for(const net of [plain,network(area,closed,FAST,fast)]){
        for(let b=0;b<points.length;b++)for(let a=0;a<points.length;a++){
          const d=net.distance(a,b),id=net.next(a,b)
          if(a===b){assert.equal(d,0);assert.equal(id,-1);continue}
          assert(Number.isFinite(d)&&d>0&&id!==closed)
          let found=false
          for(const link of points[a].links){
            if(link.id===closed)continue
            const cost=net.distance(link.to,b)+edges[link.id].length/net.rates[link.id]
            assert(d<=cost+1e-6)
            if(link.id===id)found=Math.abs(d-cost)<1e-6
          }
          assert(found)
        }
        for(const a of sites)for(const b of [...diners,...addresses]){
          let u=a
          for(const id of net.path(a,b))u=other(edges[id],u)
          assert.equal(u,b)
        }
      }
    }
  })
}
test('rerouting in flight changes ETA without moving the robot, preview respects budget',()=>{
  const g=create(3),r=g.robots[0],o=g.orders[0]
  run(g,30)
  const {x,y}=r,before=eta(g,o)
  assert.equal(trace(g,start,start),null)
  assert(!line(g,0,999))
  const t=trace(g,start,sites[4])
  assert(t.truncated&&t.length<=g.range&&t.to!==sites[4])
  const clone=structuredClone(g),hint=preview(g,start,o.from)
  assert.deepEqual(g,clone)
  assert(hint.earlier===1&&hint.shifts[o.id]>1)
  assert(line(g,start,o.from))
  assert(Math.abs(before-eta(g,o)-hint.shifts[o.id])<1e-6)
  assert(!line(g,o.from,start))
  assert(eta(g,o)<before-1)
  assert(Math.hypot(x-r.x,y-r.y)<.001)
  run(g,5*HZ)
  assert(g.done>0&&g.saved>2&&g.hot>0)
  assert(unline(g))
  assert(routes(g).distance(start,o.from)>240)
})
test('turbo is bound to the address, consumes exactly one charge, recharges in play',()=>{
  const g=create(2),o=g.orders[0],before=eta(g,o)
  assert(!turbo(g,-1))
  assert.equal(turboCount(g),1)
  assert(turbo(g,o.id));assert(!turbo(g,o.id))
  assert(eta(g,o)<before/2)
  assert.equal(turboCount(g),0)
  line(g,start,o.from)
  for(let i=0;i<PERIOD*HZ&&g.done<3;i++)step(g)
  assert.equal(g.done,3);assert.equal(turboCount(g),0)
  for(let i=0;i<PERIOD*HZ&&g.done<4;i++)step(g)
  assert.equal(g.done,4);assert.equal(turboCount(g),1)
  assert(g.cash>=CASH+g.done*PAY)
  assert(!g.robots.some(r=>r.boost))
})
test('no home, restaurant or ordinary crossing can become a depot, even on an empty map',()=>{
  const g=create(2);g.cash=1e6
  assert(!build(g,start))
  for(let i=0;i<points.length;i++){
    const eligible=sites.includes(i)&&i!==start
    assert.equal(canBuild(g,i),eligible)
    assert.equal(build(g,i),eligible)
    assert(!build(g,i))
  }
  assert.equal(g.cash,1e6-(sites.length-1)*COST)
  assert(addresses.every(i=>!g.bases.includes(i)))
})
test('purchase, reassignment, arrival, charging and finite slots',()=>{
  const g=create(1),r=g.robots[0],job=r.order,home=sites[1]
  assert(!buy(g,start));assert(!build(g,home));assert(!transfer(g,1,home))
  g.cash+=COST+PRICE*2
  assert(build(g,home));assert(buy(g,start));assert(!buy(g,start))
  assert.equal(g.cash,CASH+PRICE)
  assert(transfer(g,1,home));assert.equal(r.order,job)
  let reached=false
  for(let n=0;n<40*HZ;n++){
    step(g)
    if(r.mode==='charge'&&r.at===home)reached=true
    assert(r.battery>=0&&r.battery<=100)
  }
  assert(reached)
  assert(live(g))
})
test('pedestrians rescue a stranded robot and turbo can rescue it immediately',()=>{
  const g=create(3),r=g.robots[0];r.wait=3*HZ
  run(g,HZ);assert.equal(r.x,points[start].x)
  assert(help(g,1));assert(!help(g,1))
  run(g,HZ);assert.notEqual(r.x,points[start].x)
  r.wait=1;step(g)
  assert(g.events.some(e=>e.kind==='stranger'))
  r.wait=5;assert(turbo(g,r.order));assert.equal(r.wait,0)
})
test('expiration preserves position on the sidewalk and drops a cancelled parcel',()=>{
  const g=create(1)
  run(g,60)
  const p={...g.robots[0]}
  g.orders[0].left=1;step(g)
  assert.equal(g.lost,1);assert.equal(g.robots[0].mode,'return')
  assert(len(p,g.robots[0])<2);assert.equal(g.robots[0].order,0)
  assert.equal(g.cash,CASH)
})

test('a paid second line is atomic, cannot stack speed, expires and reroutes without a jump',()=>{
  const g=create(81)
  assert(line(g,0,8))
  g.cash=1e6
  assert(!line(g,0,9,true))
  for(const i of sites){
    if(i)assert(build(g,i))
    while(buy(g,i)){}
  }
  assert.equal(g.robots.length,sites.length*SLOTS)
  g.cash=fee(g)-1
  assert(!canKeep(g)&&!line(g,0,9,true))
  g.cash+=1
  const old=g.lane,copy=structuredClone(g)
  const p=preview(g,0,9,true)
  assert(!line(g,8,0,true))
  assert.deepEqual(g,copy)
  assert(!p.later)
  assert(line(g,0,9,true))
  assert.equal(g.cash,0);assert.equal(g.rent,fee(g))
  g.cash=fee(g)
  assert(!line(g,0,8,true))
  const restored=JSON.parse(JSON.stringify(g))
  assert(valid({game:restored,speed:1},slot(0,g.area)))
  assert.deepEqual(routes(restored).rates,routes(g).rates)
  restored.reserve.lane[0]=-1
  assert(!valid({game:restored,speed:1},slot(0,g.area)))
  const net=routes(g)
  for(const id of [...old,...g.lane])assert.equal(net.rates[id],network(g.area).rates[id]*FAST)
  assert(line(g,0,8))
  for(const id of old)assert.equal(routes(g).rates[id],net.rates[id])
  assert(unline(g))
  assert(g.reserve&&routes(g).rates[old[0]]>1)
  run(g,PERIOD*HZ-1)
  assert(g.reserve)
  const prev=structuredClone(g.robots)
  step(g)
  assert(!g.reserve)
  assert.deepEqual(routes(g).rates,network(g.area).rates)
  for(const r of g.robots)assert(len(r,prev[r.n-1])<6)
})
