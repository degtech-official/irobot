import test from 'node:test'
import assert from 'node:assert/strict'
import {camera} from '../site/graphics/projection.js'
import {person} from '../site/graphics/people.js'
import {skeleton,bodyShadow} from '../site/graphics/joints.js'
import {month} from '../site/core/seasons.js'

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const tau=Math.PI*2
test('Опорная ступня и её тень соприкасаются во всех фазах шага и при наклоне камеры',()=>{
  for(const size of [8,36,110])for(let i=0;i<24;i++)for(let j=0;j<20;j++){
    const a=i/24*tau,phase=j/20*tau
    const body=skeleton(a,camera(size),.202,Math.sin(phase),Math.cos(phase),.03,0,0,false,false)
    const foot=body.legs.find(leg=>distance(leg.heel.p,leg.heel.shadow)<1e-8)
    assert.ok(foot)
    assert.ok(distance(foot.toe.p,foot.toe.shadow)<1e-8)
    assert.ok(body.legs[0].foot.depth<=body.legs[1].foot.depth)
    for(const arm of body.arms){
      assert.ok(distance(arm.shoulder.p,body.chest.p)<.211)
      assert.ok(distance(arm.wrist.p,arm.hand.p)<.16)
    }
  }
})

test('У помощника рюкзак наклоняется вместе с плечами, силуэт тени заливается один раз',()=>{
  const lens=camera(130)
  let fills=0
  const blank=()=>{}
  const c={beginPath:blank,moveTo:blank,arc:blank,closePath:blank,fill:()=>fills++}
  for(let i=0;i<=10;i++){
    const bend=i/10
    const body=skeleton(0,lens,.19,0,0,0,bend,bend,false,false)
    assert.ok(distance(body.chest.p,body.bag.p)<.28)
    assert.ok(body.bag.p[0]>=-.172&&body.bag.p[0]<=-.01)
    bodyShadow(c,body,{cold:true},true,false,lens)
    assert.equal(fills,i+1)
  }
})

test('Обе подошвы рисуются до брюк при любом ракурсе и фазе шага',()=>{
  const lens=camera(126),palette=month(5,1)
  for(let i=0;i<24;i++)for(let j=0;j<8;j++){
    const colors=[]
    const c=new Proxy({fill(){colors.push(this.fillStyle)}},{get(o,k){return o[k]??(()=>c)}})
    person(c,0,0,i*tau/24,2,j*tau/8,false,126,lens,false,0,palette)
    const sole=colors.lastIndexOf('#292934'),shin=colors.indexOf('#63514d')
    assert.equal(colors.filter(v=>v==='#292934').length,2)
    assert.ok(sole>=0&&shin>sole)
  }
})
