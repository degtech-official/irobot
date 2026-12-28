import test from 'node:test'
import assert from 'node:assert/strict'
import {lanes,zebras,paintLanes} from '../site/graphics/roads.js'
import {measure} from '../site/core/city.js'
import kurchatov from '../site/atlas/kurchatov.js'

function street(coords,width=7,one=0,lanes=2,rank=1){
  const line=[]
  for(let i=0;i<coords.length;i+=2)line.push({x:coords[i],y:coords[i+1]})
  return {line,width,lanes,one,rank,length:measure(line)}
}
test('Разворот куска двусторонней улицы на стыке тайлов не рвёт осевую',()=>{
  const roads=[[20,0,40,0],[20,0,0,0],[60,0,40,0]].map(a=>street(a))
  const original=structuredClone(roads)
  const runs=lanes(roads,[])
  assert.deepEqual(roads,original)
  assert.equal(runs.length,1)
  assert.deepEqual(runs[0].points.map(p=>p.x),[0,20,40,60])
  assert(runs[0].points.every(p=>p.nx===0&&p.ny===1))
})
test('Свободное место на пересечениях, у примыкающей улицы и на переходе',()=>{
  const rows=[street([0,0,300,0]),street([100,40,100,-40],14),
    street([200,.5,200,40]),street([50,-20,50,0],4,0,1,0)]
  const runs=lanes(rows,[[260,0,0,7]])
  const axis=runs.filter(r=>r.points.every(p=>p.y===0))
  assert.equal(axis.length,4)
  for(const [x,pad] of [[100,7],[200,3.5],[260,2.4]]){
    assert(axis.every(r=>r.to<x-pad||r.from>x+pad))
  }
  assert(axis.some(r=>r.from<50&&r.to>50))
  assert(runs.filter(r=>!axis.includes(r)).every(r=>r.points.every(p=>Math.abs(p.y)>3.5)))
})
test('Две половины перехода совмещаются, островок безопасности сохраняется',()=>{
  const rows=[0,9,25].map(y=>street([0,y,100,y],10,1,3,2))
  const marks=zebras(rows,[[31,.28,0,10],[31,8.7,Math.PI,10],[31,25.1,0,10]])
  assert.equal(marks.length,2)
  assert.deepEqual(marks.map(([x,y,a,w,rank])=>[x,y,w,rank]),[[31,4.5,19,2],[31,25,10,2]])
})
test('В Курчатовском районе нет коротких обрывков штрихов и стрелок поверх зебры',()=>{
  const roads=kurchatov.roads.map(([rank,w,l,one,...xy])=>street(xy.map(v=>v*.5),w*.5,one,l,rank))
  const marks=zebras(roads,kurchatov.cross.map(([x,y,a,w])=>[x*.5,y*.5,a*.01,w*.5]))
  const runs=lanes(roads,marks)
  let dashed=0
  const c={save(){},restore(){},translate(){},rotate(){},moveTo(){},beginPath(){},stroke(){},
    lineTo(x,y){assert(Number.isFinite(x+y))},
    setLineDash(pattern){if(pattern.length){assert(pattern[0]>=2.4&&pattern[1]>0);dashed++}}}
  for(const r of runs){
    assert(r.to-r.from>4)
    if(r.arrow)assert(marks.every(([x,y,a,w])=>Math.abs((x-r.arrow.x)*Math.cos(a)+(y-r.arrow.y)*Math.sin(a))>4||
      Math.hypot(x-r.arrow.x,y-r.arrow.y)>w*.5+1))
  }
  paintLanes(c,runs)
  assert(dashed>90)
  assert.equal(c.lineDashOffset,0)
})
