import test from 'node:test'
import assert from 'node:assert/strict'
import {pace,create,live,step,buy,build,line,transfer,turbo,turboCount,eta,help,upgrade,finished,won,lossLimit,canBuild,canAdd,preview,PRICE,COST,CASH,SPEED,LIMIT,SLOTS} from '../site/core/game.js'
import {days,missions,forecast,schedule,HZ,PERIOD,DAY,demand} from '../site/core/shifts.js'
import {city,sites,start,len} from '../site/core/city.js'
import {network,FAST} from '../site/core/map.js'
import {valid,slot} from '../site/io/session.js'

function active(g,skip=''){
  if(g.mode){
    const count=b=>g.robots.filter(r=>r.home===b).length
    const site=[1,2,3,4,5,6,7].find(i=>!g.bases.includes(i))
    if(g.mode===5&&!g.tick&&g.day===1){
      if(skip!=='build')for(const b of [1,2])build(g,b)
      if(skip!=='buy')for(let i=1;i<=2;i++)for(const b of g.bases)if(count(b)<i)buy(g,b)
    }
    if(g.mode===3&&!g.tick){
      if(skip!=='build')for(const b of [1,2,3])build(g,b)
      if(skip!=='buy')for(let i=1;i<=4;i++)for(const b of g.bases)if(count(b)<i)buy(g,b)
    }else if(g.mode===4&&g.day===1&&!g.tick){
      build(g,1);buy(g,1)
    }
    const home=g.bases.slice().sort((a,b)=>count(a)-count(b))[0]
    if((g.mode===4&&g.bases.length<=g.day||g.mode===5&&g.bases.length<g.diners.length-1)&&count(home)>=2){if(skip!=='build')build(g,site)}
    else if(canAdd(g,home)){if(skip!=='buy')buy(g,home)}
    else if(skip!=='build')build(g,site)
    if(skip!=='help')for(const r of g.robots)if(r.wait)help(g,r.n)
    if(skip!=='line'&&g.tick<g.waves.length*HZ*PERIOD&&g.tick%(HZ*PERIOD)===0&&(skip!=='move'||!g.tick)){
      const from=g.waves[g.tick/(HZ*PERIOD)].from
      const d=b=>network(g.area,g.closed).distance(b,from)
      line(g,g.bases.reduce((a,b)=>d(a)<d(b)?a:b),from)
    }
    if(skip!=='turbo')for(const o of g.orders)if(!o.boost&&o.bot&&(o.star||g.mode>2&&eta(g,o)>o.left/HZ-.5))turbo(g,o.id)
    return
  }
  const pool=[4,2,5,6,1,3,7]
  const count=b=>g.robots.filter(r=>r.home===b).length
  if(g.bases.length*SLOTS===g.robots.length){
    const at=pool.find(j=>!g.bases.includes(j))
    if(build(g,at))transfer(g,1,at)
  }else if(g.cash>=PRICE)buy(g,[...g.bases].sort((a,b)=>count(a)-count(b))[0])
  for(const r of g.robots)if(r.wait)help(g,r.n)
  const {from}=g.waves[Math.min(2,Math.floor(g.tick/(HZ*PERIOD)))]
  const d=b=>network(g.area,g.closed).distance(b,from)
  const base=g.bases.reduce((a,b)=>d(a)<d(b)?a:b)
  if(g.tick%(HZ*PERIOD)<HZ)line(g,base,from)
  if(turboCount(g)){
    const o=g.orders.find(o=>!o.boost&&o.bot&&(o.star||eta(g,o)>o.left/HZ-1))
    if(o)turbo(g,o.id)
  }
}
function sim(g,act,inspect=false,skip=''){
 const {points,addresses}=city(g),n=missions[g.mode]?.robots??3,b=1
 for(let t=0;t<HZ*DAY*24&&!finished(g);t++){
   if(g.state==='break'){
     if(!act)break
     if(inspect){
       assert(valid({game:g,speed:1},slot(g.mode,g.area)))
       const cloned=structuredClone(g)
       step(g);assert(!upgrade(g,'invalid'));assert(!buy(g,start));assert.deepEqual(g,cloned)
     }
     const card=['motor','grip','charge','cell','bank','range','crew'].find(x=>g.cards.includes(x))
     assert(upgrade(g,card));assert(!upgrade(g,card))
   }
   if(act&&g.tick%HZ===0)active(g,skip)
   const prev=inspect?g.robots.map(({x,y})=>({x,y})):null
   step(g)
   if(!inspect)continue
   if(g.tick%HZ===0){
     if(!finished(g))assert(valid({game:g,speed:2},slot(g.mode,g.area)))
     assert.equal(g.seq,g.done+g.late+g.orders.length)
     assert.equal(g.misses.reduce((a,b)=>a+b),g.late+g.refused)
     assert.equal(g.cash,(missions[g.mode]?.cash??CASH)+g.earned+(g.perks.bank||0)*1200-(g.robots.length-n)*PRICE-(g.bases.length-b)*COST-g.rent)
     assert.equal(new Set(g.orders.map(o=>o.to)).size,g.orders.length)
     for(const o of g.orders){
       assert(addresses.includes(o.to)&&o.left>0)
       if(o.bot)assert.equal(g.robots[o.bot-1].order,o.id)
     }
     for(const r of g.robots)assert(Number.isFinite(r.x)&&points[r.at]&&g.bases.includes(r.home))
   }
   for(const r of g.robots)assert(len(r,prev[r.n-1])<=pace(g)*FAST*2.1/HZ+1e-6)
 }
 return g
}
test('waves are deterministic, ordered, disjoint from bases, and every deadline can resolve',()=>{
 for(let m=0;m<missions.length;m++)for(let d=1;d<=(days(m)||16);d++){
   const a=schedule(123,m,d),{addresses}=city(create(123,m))
   assert.deepEqual(a,schedule(123,m,d))
   assert.equal(a.jobs.length,forecast(m,d).count)
   for(const {from,n,begin,peak} of a.waves){
     const rows=a.jobs.filter(o=>o.at>=begin*HZ&&o.at<(begin+PERIOD)*HZ)
     const sizes=Map.groupBy(rows,o=>o.from)
     assert.equal(rows.length,n)
     assert.equal(sizes.get(from).length,peak)
     for(const jobs of sizes.values())assert(jobs.length<=peak)
   }
   for(const [i,o] of a.jobs.entries()){
     assert(!i||a.jobs[i-1].at<=o.at)
     assert(addresses.includes(o.to)&&!sites.includes(o.to))
     assert(Number.isInteger(o.at)&&o.at+o.ttl*HZ<DAY*HZ)
   }
 }
 for(let d=2;d<=23;d++)assert(demand(d)>demand(d-1))
})
test('В Челябинске учатся помогать и ускорять, в Петербурге переносят линию',()=>{
  for(const mode of [1,2]){
    const g=create(3,mode)
    assert.equal(city(g).city,mode===1?'Челябинск':'Санкт-Петербург')
    assert.equal(days(mode),1)
    g.cash=1e6
    const snapshot=structuredClone(g)
    for(const i of sites){
      assert(!canBuild(g,i));assert(!canAdd(g,i))
      assert(!build(g,i));assert(!buy(g,i));assert(!transfer(g,1,i))
    }
    if(mode===1){
      assert(!line(g,0,8));assert(!preview(g,0,8))
      assert(g.jobs.filter(o=>o.snag).length>=5)
    }else{
      const net=network(g.area)
      for(const o of g.jobs){
        assert(net.distance(0,o.from)>750)
        assert(net.distance(0,o.from)+net.distance(o.from,o.to)>o.ttl*SPEED)
        assert(!preview(g,0,o.from).truncated)
      }
    }
    assert.deepEqual(g,snapshot)
    for(const skip of ['help','turbo',...(mode===2?['line','move']:[])]){
      assert.equal(sim(create(5,mode),true,false,skip).state,'lost',mode+' '+skip)
    }
    const best=sim(create(6,mode),true,true)
    assert.equal(best.done,missions[mode].total)
    assert(best.rescues>=4&&best.turbos>=2)
    assert.equal(best.lines,mode===1?0:3)
  }
})
test('Арбат требует расширения парка, в порту четыре нарастающие смены',()=>{
  const g=create(4,3)
  assert.equal(city(g).city,'Москва')
  assert(g.cash>PRICE*8+COST*2&&g.diners.length===6&&!g.orders.length)
  assert.equal(days(3),1)
  for(const skip of ['build','buy'])for(const seed of [1,90,456])assert(!won(sim(create(seed,3),true,false,skip)))
  assert.equal(city(create(4,4)).city,'Владивосток')
  assert.equal(days(4),4)
  for(let i=2;i<=4;i++){
    const a=forecast(4,i-1),b=forecast(4,i)
    assert(b.count>a.count&&b.kitchens>a.kitchens)
    assert(b.regular<=a.regular&&b.express<=a.express)
  }
  assert(forecast(4,4).rain&&forecast(4,4).closed>=0)
})
test('an unattended shift fails, active play can win every mission',()=>{
 for(let m=1;m<missions.length;m++){
   let wins=0
   for(let i=1;i<=20;i++){
     const seed=Math.imul(i,2654435761)
     assert(!won(sim(create(seed,m),false)))
     const g=sim(create(seed,m),true)
     assert(finished(g))
     if(won(g))wins++
   }
   assert(wins>=(m<=2?20:m===3?14:7),'mission '+m+' wins '+wins)
 }
})
test('every job matters, including the last tick, and a finished state is immutable',()=>{
 for(const delta of [-1,0,1]){
   const g=create(1,1)
   g.done=missions[1].target+delta
   g.spawned=g.jobs.length;g.orders[0].left=1
   step(g);assert.equal(won(g),delta>=0);assert(finished(g))
   const before=structuredClone(g)
   step(g);assert(!buy(g,start));assert(!build(g,sites[1]));assert(!line(g,0,1));assert(!turbo(g,1))
   assert.deepEqual(before,g)
 }
 for(let i=1;i<missions.length;i++){
   const g=create(3,i)
   const {target,total}=missions[i]
   assert.equal(lossLimit(g),total-target+1)
   while(!g.orders.length)step(g)
   g.lost=total-target
   g.orders[0].left=1
   step(g)
   assert(finished(g)&&!won(g))
   assert.equal(total-g.lost,target-1)
   assert.equal(g.misses.reduce((a,b)=>a+b),1)
 }
})
test('full capacity counts each refused job and ends on the eighth complaint',()=>{
 const g=create(2);g.robots=[]
 g.orders=city(g).addresses.map((to,id)=>({to,id,left:300,bot:0,boost:false}))
 g.jobs=Array.from({length:32},()=>({...g.jobs[0]}));g.spawned=0
 step(g);assert.equal(g.lost,LIMIT);assert.equal(g.refused,LIMIT);assert.equal(g.spawned,LIMIT)
 assert(finished(g))
})
test('save roundtrip includes partial paths, timers, upgrade draft and line',()=>{
 const g=create(104)
 for(let t=0;t<333;t++){if(t%HZ===0)active(g);step(g)}
 const copy=JSON.parse(JSON.stringify(g))
 sim(g,true);sim(copy,true);assert.deepEqual(g,copy)
})
test('endless mode has a finite horizon for an active dispatcher, money and orders balance',()=>{
 let best=0
 for(const seed of [5,7,9,15]){
   const g=sim(create(seed),true,true)
   assert(finished(g)&&!won(g));assert.equal(g.lost,LIMIT)
   best=Math.max(best,g.day)
 }
 assert(best>=13)
})

test('saves resume independently in every district and reject broken paths or assignments',()=>{
 const keys=new Set()
 for(const [mode,area] of [[1],[2],[3],[4],[5],[0,0],[0,1],[0,2],[0,3],[0,4]]){
   const g=create(2,mode,area),k=slot(mode,area)
   assert.equal(line(g,start,g.diners[0]),mode!==1)
   for(let i=0;i<65;i++)step(g)
   const run={game:g,speed:4}
   assert(valid(run,k))
   const lastRelease=structuredClone(run)
   delete lastRelease.game.rent;delete lastRelease.game.reserve
   assert(valid(lastRelease,k))
   assert(!valid(run,0))
   keys.add(k)
   for(const edit of [r=>r.speed=9,r=>r.game.robots[0].order=99,r=>r.game.lane[0]=9999,
     r=>r.game.robots[0].goal=50000,r=>r.game.orders[0].to=0,r=>r.game.perks={},r=>r.game.bases.push(0)]){
     const copy=structuredClone(run)
     edit(copy)
     assert(!valid(copy,k))
   }
 }
 assert.equal(keys.size,10)
})
