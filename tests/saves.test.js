import test from 'node:test'
import assert from 'node:assert/strict'
import {load,slot,valid} from '../site/io/session.js'
import {chooser} from '../site/ui/panels.js'
import {create} from '../site/core/game.js'
import {PERIOD} from '../site/core/shifts.js'

test('Пятая миссия и бесконечная смена в Петербурге сохраняются раздельно',t=>{
  const before=globalThis.localStorage
  t.after(()=>{globalThis.localStorage=before})
  const p=load(),r={game:create(11,0,0),speed:1}
  p.mode=0;p.runs[5]=r
  assert.notEqual(slot(5,4),slot(0,0))
  const g=r.game
  g.waves.forEach((w,i)=>w.begin=23*i)
  g.orders[0].ttl=19;g.orders[0].left=499
  for(const job of g.jobs){job.at=Math.round(job.at*23/PERIOD);job.ttl=job.star?12:19}
  const saved=JSON.stringify(p)
  globalThis.localStorage={getItem:()=>saved}
  const a=load(),key=slot(0,0),run=a.runs[key]
  assert(valid(run,key))
  assert.equal(chooser(a).run,run.game)
  assert.equal(run.game.waves[2].begin,2*PERIOD)
  assert.equal(run.game.orders[0].left,499*1.25)
  assert.equal(run.game.orders[0].ttl,19*1.25)
  assert(!a.runs[5])
  a.runs[5]={game:create(17,5),speed:4,seen:{}}
  a.runs[5].game.events=[]
  assert.equal(chooser({...a,mode:5}).run,a.runs[5].game)
  globalThis.localStorage={getItem:()=>JSON.stringify(a)}
  assert.deepEqual(load(),a)
})
