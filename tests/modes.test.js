import test from 'node:test'
import assert from 'node:assert/strict'
import {create,step,finished,won,demand,missions,DAY,PRICE,COST,buy,build,transfer,help,canBuild,vacancies,LIMIT} from '../site/core/game.js'
import {points,start} from '../site/core/map.js'

const run=(g,n)=>{for(let i=0;i<n&&!finished(g);i++)step(g,1/30)}
test('4 missions check the goal after the final tick, including a loss after reaching it',()=>{
 for(let mode=1;mode<=4;mode++){
   for(const margin of [-1,0,1]){
     const g=create(23,mode)
     g.day=mode;g.time=mode*DAY-1/30;g.done=missions[mode].target+margin
     assert(!finished(g));assert(!won(g))
     run(g,1);assert(finished(g));assert.equal(won(g),margin>=0)
     assert.equal(g.time,mode*DAY);assert.equal(g.day,mode)
     const saved=structuredClone(g)
     step(g,1/30);assert(!buy(g,start));assert(!build(g,0));assert.deepEqual(saved,g)
   }
   const loss=create(1,mode)
   loss.done=100;loss.lost=7;loss.orders[0].left=.01
   run(loss,1)
   assert(finished(loss));assert(!won(loss))
 }
})
test('mission completion stays within the simulated difficulty band',()=>{
 for(const [mode,extra] of [[1,0],[2,1],[3,2],[4,4]]){
   let wins=0
   for(let i=1;i<=32;i++){
     const g=create(Math.imul(i,2654435761)+0x10417,mode)
     for(let j=0;j<extra;j++)buy(g,start)
     run(g,3960*mode)
     assert(finished(g))
     wins+=Number(won(g))
   }
   assert(wins>=26,'mission '+mode+' wins '+wins)
 }
})
test('no disappearing orders even with a fully occupied legacy map',()=>{
 const g=create(3)
 g.day=8;g.time=7*DAY+40;g.orders=[];g.robots=[]
 g.bases=points.map((_,i)=>i).filter(i=>!g.diners.includes(i))
 const seq=g.seq
 run(g,100)
 assert.equal(g.lost,LIMIT);assert.equal(g.refused,LIMIT);assert(finished(g))
 assert.equal(g.seq,seq);assert.equal(g.spawned,3+LIMIT)
})
test('the last residential address cannot be built over or silently consumed',()=>{
 const g=create(43);g.cash=1e6
 g.orders=[];g.robots=[]
 for(let i=0;i<points.length;i++)if(canBuild(g,i))assert(build(g,i))
 assert.equal(vacancies(g),1)
 const cash=g.cash
 for(let i=0;i<points.length;i++)assert(!build(g,i))
 assert.equal(g.cash,cash)
 g.time=DAY-.01
 run(g,3000)
 assert(g.refused>0);assert.equal(g.lost,LIMIT)
})
test('survival matches the pressure curve and reaches a finite end even with immediate help',()=>{
 assert.deepEqual(Array.from({length:16},(_,i)=>demand(i+1)),[10,15,20,26,33,40,49,66,89,121,163,220,297,400,541,730])
 const g=create(17)
 for(let t=0;t<16*3960&&!finished(g);t++){
   if(t%60===0){
     if(g.bases.length<3&&g.cash>=COST&&g.day>=2*g.bases.length){
       const b=g.bases.length===1?30:17
       if(build(g,b))transfer(g,g.bases.length,b)
     }
     while(g.cash>=PRICE+(g.bases.length<3&&g.robots.length>=5?COST:0))buy(g,g.bases[g.robots.length%g.bases.length])
   }
   for(const r of g.robots)if(r.wait)help(g,r.n)
   step(g,1/30)
 }
 assert(finished(g));assert(!won(g));assert(g.day>=8&&g.day<=16)
 assert.equal(g.done+g.lost+g.orders.length,g.seq+g.refused)
 assert.equal(g.lost,8)
})
