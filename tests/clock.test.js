import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,HZ,PERIOD,secondsAt1x,ticksPerSecond} from '../site/core/shifts.js'
import {create,step,line,SPEED} from '../site/core/game.js'

test('Прежняя секунда равна 4 секундам на 1×, 2 на 2× и одной на 4×',()=>{
  assert.equal(secondsAt1x(HZ),4)
  assert.equal(secondsAt1x(PERIOD*HZ),120)
  assert.equal(ticksPerSecond(4),HZ)
  const runs=[1,2,4].map(speed=>{
    const g=create(312,1)
    line(g,0,8)
    const count=ticksPerSecond(speed)*(120/speed)
    assert.equal(count,PERIOD*HZ)
    for(let i=0;i<count;i++)step(g)
    return g
  })
  assert.deepEqual(runs[0],runs[1])
  assert.deepEqual(runs[0],runs[2])
})

test('Скорость −25%, все сроки доставки +25%, частоты симуляции и турбо прежние',()=>{
  assert.equal(SPEED,54*.75)
  const ttl=(m,d=1)=>schedule(79,m,d).jobs.map(o=>o.ttl)
  assert.deepEqual(ttl(1),[13,16,9,14,16,17,10,13,16,9].map(n=>n*1.25))
  assert.deepEqual(ttl(2),[15,17,10,16,15,16,14,9,17].map(n=>n*1.25))
  for(const [m,d,slow,rush] of [[0,1,19,12],[3,1,19,12],[4,1,19,12],[4,3,17,11],[4,4,13,9]]){
    for(const job of schedule(33,m,d).jobs)assert.equal(job.ttl,(job.star?rush:slow)*1.25)
  }
  const g=create(173),r=g.robots[0]
  assert.equal(secondsAt1x(g.orders[0].left),95)
  step(g)
  assert(Math.abs(r.metres-SPEED/HZ)<1e-8)
})
