import test from 'node:test'
import assert from 'node:assert/strict'
import {theme,nextBar,score} from '../site/io/score.js'
import {audio} from '../site/io/feedback.js'
import {instruments} from '../site/io/cues.js'
import {load} from '../site/io/session.js'
import {create} from '../site/core/game.js'
import {HZ,PERIOD} from '../site/core/shifts.js'

function mixer(){
  const nodes=[],notes=[]
  const param=()=>({value:0,setTargetAtTime(v){this.value=v},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),playbackRate:param(),start(time){this.startAt=time},stop(t){this.stopAt=t}})
  const ctx={currentTime:0,createGain:node,createBiquadFilter:node,
    createBufferSource(){const n=node();nodes.push(n);return n},
    createOscillator(){const n=node();notes.push(n);return n}}
  return {ctx,nodes,notes}
}
test('У города три части смены. Переключение музыки привязано к такту',()=>{
  for(let mode=0;mode<=5;mode++)for(let day=1;day<=4;day++){
    const parts=[0,1,2].map(n=>theme({mode,area:2,day,tick:n*HZ*PERIOD}))
    assert.equal(new Set(parts).size,3)
    if(mode===4)assert.equal(parts[2],'harbor')
  }
  for(const time of [1,2.4,2.4999,2.5,26,52.3]){
    const t=nextBar(.25,time)
    assert(t>=time+.025&&t<=time+2.526)
    assert.equal((t-.25)%2.5,0)
  }
})
test('Смена миссии во время декодирования исключает двойное воспроизведение',async()=>{
  const {ctx,nodes}=mixer(),pending=new Map()
  const run=score(ctx,{},name=>new Promise(r=>pending.set(name,r)))
  const play=g=>run(g,{},'',1,.45,.7)
  const g=create(1,2)
  play(create(1,1));play(g)
  pending.get('morning')('old');await Promise.resolve()
  assert(!nodes.length)
  pending.get('harbor')('fresh');await Promise.resolve()
  assert.equal(nodes.length,1);assert.equal(nodes[0].buffer,'fresh')
  g.tick=HZ*PERIOD;ctx.currentTime=16.8;play(g)
  pending.get('morning')('next');await Promise.resolve()
  assert.equal(nodes[1].startAt,nextBar(nodes[0].startAt,16.8))
  assert(nodes[0].stopAt>nodes[1].startAt)
  play(null);assert(nodes[1].stopAt)
})
test('Шум улицы зависит от масштаба, тяга пропадает при остановке, музыка выключается отдельно',async()=>{
  const {ctx,nodes}=mixer(),g=create(2,1)
  g.rain=true
  const run=score(ctx,{},async key=>key)
  const play=async(k,volume=1)=>{run(g,{tracking:1},'',k,0,volume);await Promise.resolve()}
  g.robots[0].edge=1;await play(1)
  assert.deepEqual(nodes.map(n=>n.buffer),['rain'])
  await play(88);await play(90)
  assert.deepEqual(nodes.map(n=>n.buffer),['rain','drive','street'])
  g.robots[0].wait=14
  await play(90)
  assert(nodes[1].stopAt&&!nodes[2].stopAt)
  await play(90,0)
  assert(nodes.every(n=>n.stopAt))
})
test('При нулевой громкости сохраняется текущий такт, новые части ждут включения звука',async()=>{
  const {ctx,nodes}=mixer(),g=create(21,1)
  const calls=[]
  const run=score(ctx,{},async key=>{calls.push(key);return key})
  const volume=async n=>{ctx.currentTime+=.4;run(g,{},'',1,n,1);await Promise.resolve()}
  await volume(0)
  assert.equal(nodes.length,0)
  for(const n of [.5,0,.7,0,1,0])await volume(n)
  assert.deepEqual(calls,['morning'])
  assert.equal(nodes.length,1)
  assert(!nodes[0].stopAt)
  g.tick=HZ*PERIOD
  await volume(0)
  assert(nodes[0].stopAt)
  assert.equal(nodes.length,1)
  await volume(.7)
  assert.deepEqual(calls,['morning','rush'])
  run(null,{},'',1,0,0)
  assert(nodes.every(n=>n.stopAt))
})
test('Сбой одного трека не глушит другие темы и не оставляет музыку после выхода',async()=>{
  const {ctx,nodes}=mixer(),g=create(7,1),calls=[]
  const run=score(ctx,{},async key=>{calls.push(key);return key==='rush'?null:key})
  const play=async g=>{run(g,{},'',1,.5,1);await Promise.resolve()}
  await play(g);g.tick=HZ*PERIOD
  await play(g);await play(g)
  assert.deepEqual(calls,['morning','rush'])
  assert(!nodes[0].stopAt)
  await play(null);assert(nodes[0].stopAt)
  await play(create(8,2))
  assert.equal(nodes.at(-1).buffer,'harbor')
  ctx.currentTime=16;await play(g);await play(g)
  assert.deepEqual(calls,['morning','rush','harbor','rush'])
  await play(null);assert(nodes.every(n=>n.stopAt))
})
test('Повторная загрузка шумов улицы и эффектов ограничена по частоте',async()=>{
  const {ctx,nodes}=mixer(),g=create(7,1),calls=[]
  const read=async n=>{calls.push(n);return ctx.currentTime>10?n:null}
  const run=score(ctx,{},read),cues=instruments(ctx,{},read)
  const play=async()=>{run(g,{},'',70,0,1);cues.prepare();await Promise.resolve()}
  await play()
  ctx.currentTime=9;await play()
  assert.deepEqual(calls,['street','foley'])
  ctx.currentTime=16;await play()
  cues.play('click')
  assert.deepEqual(nodes.map(n=>n.buffer),['street','foley'])
})
test('Серия одновременных покупок звучит один раз, важный сигнал остаётся слышен',()=>{
  const {ctx,notes}=mixer(),fx=instruments(ctx,{},async()=>null)
  fx.play('buy')
  const count=notes.length
  assert(count)
  for(let i=0;i<8;i++)fx.play('buy')
  assert.equal(notes.length,count)
  fx.play('stuck')
  assert(notes.length>count)
  assert(notes.every(n=>n.stopAt>n.startAt))
})
test('Громкость загружается в пределах шкалы, без аудиоустройства можно играть',()=>{
  globalThis.localStorage={getItem:()=>JSON.stringify({music:150,effects:0,sound:false})}
  try{
    const p=load()
    assert.equal(p.effects,0);assert.equal(p.music,42);assert.equal(p.sound,false)
    const fx=audio(p);fx.unlock();fx.play('line');fx.sync(null,{},'',1)
  }finally{delete globalThis.localStorage}
})

test('Утром в декабре звучит новогодняя тема. На льду ниже обороты мотора',async()=>{
  for(const [mode,day] of [[5,1],[0,7],[0,19],[0,31]]){
    const g=create(19,mode)
    g.day=day
    assert.equal(theme(g),'december')
    g.day++;assert.notEqual(theme(g),'december')
  }
  const {ctx,nodes}=mixer(),g=create(7,5)
  const play=score(ctx,{},async key=>key)
  g.robots[0].edge=3
  const run=async()=>{play(g,{tracking:1},'',96,1,1);await Promise.resolve()}
  await run()
  const src=nodes.find(n=>n.buffer==='drive')
  const normal=src.playbackRate.value
  g.slick=[3];await run()
  assert(src.playbackRate.value<normal)
  g.slick=[];await run()
  assert.equal(src.playbackRate.value,normal)
})
