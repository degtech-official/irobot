import test from 'node:test'
import assert from 'node:assert/strict'
import {HZ,PERIOD,secondsAt1x,ticksPerSecond} from '../site/core/shifts.js'
import {create,step,line} from '../site/core/game.js'

test('Прежняя секунда равна 4 секундам на 1×, 2 на 2× и одной на 4×',()=>{
  assert.equal(secondsAt1x(HZ),4)
  assert.equal(secondsAt1x(PERIOD*HZ),92)
  assert.equal(ticksPerSecond(4),HZ)
  const runs=[1,2,4].map(speed=>{
    const g=create(312,1)
    line(g,0,8)
    const count=ticksPerSecond(speed)*(92/speed)
    assert.equal(count,PERIOD*HZ)
    for(let i=0;i<count;i++)step(g)
    return g
  })
  assert.deepEqual(runs[0],runs[1])
  assert.deepEqual(runs[0],runs[2])
})
