import test from 'node:test'
import assert from 'node:assert/strict'
import {tw,th,left,top} from '../site/graphics/layout.js'
import {beachSpots,promenade} from '../site/graphics/shore.js'
import {trot,follow} from '../site/graphics/companions.js'
import {camera} from '../site/graphics/projection.js'
import {wheelAngle,pedal} from '../site/graphics/cycling.js'
import {circuit,paths,clearances,bikeRoutes,ride,travelled} from '../site/graphics/sidewalk.js'
import {create} from '../site/core/game.js'
import {areas,city,along} from '../site/core/city.js'
import {outfit} from '../site/graphics/wardrobe.js'

test('Пляжная прогулка не выходит на воду, дорожку или за край песка',()=>{
  const pixels=new Uint8ClampedArray(4*tw*th)
  const scene={area:1,beach:[{}]}
  assert.equal(beachSpots(scene,pixels).length,0)
  for(let y=100;y<220;y++)for(let x=360;x<580;x++){
    if(x>=472&&x<475)continue
    pixels[((y-top)*tw+x-left)*4]=17
  }
  const spots=beachSpots(scene,pixels)
  assert.ok(spots.length>40)
  assert.deepEqual(spots,beachSpots(scene,pixels))
  for(const [x,y,a,d] of spots){
    let prev=promenade(d,0)
    for(let s=.07;s<28;s+=.07){
      const p=promenade(d,s),u=x+p.x*Math.cos(a)-p.y*Math.sin(a),v=y+p.y*Math.cos(a)+p.x*Math.sin(a)
      assert.ok(u>360&&u<580&&v>100&&v<220&&(u<472||u>=475))
      assert.ok(Math.abs(Math.hypot(p.x-prev.x,p.y-prev.y)-.07)<.00001)
      prev=p
    }
  }
})
test('Одежда у моря не влияет на гардероб прохожих и сотрудников',()=>{
  for(let i=0;i<60;i++){
    const swim=outfit({wear:'swim'},i,false,false)
    const summer=outfit({wear:'summer'},i,false,false)
    assert.ok(swim.swim&&swim.shorts&&!swim.boots&&!swim.cold)
    assert.ok(!summer.swim&&summer.short)
    assert.ok(!outfit({wear:'summer'},i,true,false).short)
  }
})

test('На разворотах и у препятствий собака не накладывается на хозяина и не растягивает поводок',()=>{
  for(const area of areas.keys())for(const rot of [true,false]){
    const g=create(13,0,area),lens=camera(87,rot),blocks=clearances(g,lens)
    let dogs=0,hero=0
    for(const route of paths(city(g))){
      const {line,length}=circuit(route,blocks)
      for(let i=0;i<route.n;i++){
        const actor=route.id*31+i
        if(actor%7!==3)continue
        dogs++
        for(let s=0;s<length;s+=1.17){
          const p=along(line,s),q=trot(s,line,length,s,actor,s/1.26)
          if(!s&&q.id%20===0)hero++
          if(s%20<1)q.x+=1.6
          follow(p,q,lens)
          const slack=Math.hypot(q.x,q.y)
          assert.ok(slack>.819&&slack<1.491&&Number.isFinite(q.a))
        }
      }
    }
    assert.ok(dogs>=32&&hero>=1)
  }
})

test('Педали противофазны, длины ног постоянны, поворот колёс соответствует пути',()=>{
  for(let i=0;i<360;i++){
    const a=i/180*Math.PI
    const l=pedal(a,-1),r=pedal(a,1)
    assert.ok(Math.abs(l.x+r.x+.03)<1e-8&&Math.abs(l.z+r.z-.666)<1e-8)
    for(const p of [l,r]){
      assert.ok(Math.abs(Math.hypot(p.kx+.14,p.kz-.977)-.438)<1e-8)
      assert.ok(Math.abs(Math.hypot(p.kx-p.x,p.kz-p.z-.062)-.438)<1e-8)
    }
  }
  assert.equal(wheelAngle(.338*Math.PI*2),-Math.PI*2)
})

test('Велосипедист сбавляет ход на повороте. На стыке круга пробег непрерывен',()=>{
  for(const area of areas.keys()){
    const g=create(71,0,area),walks=paths(city(g))
    const bikes=bikeRoutes({cycles:[]},walks)
    const blocks=clearances(g,camera(50))
    assert.ok(bikes.length>=4)
    for(const route of bikes){
      const loop=ride(route,blocks),{duration,length}=loop
      assert.equal(travelled(loop,0),0)
      assert.equal(travelled(loop,duration),length)
      assert.ok(duration>length)
      let slow=0
      for(let t=0;t<duration+.4;t+=.28){
        const d=travelled(loop,t+.28)-travelled(loop,t)
        assert.ok(d>0&&d<=.2800001)
        if(d<.19)slow++
      }
      assert.ok(slow)
    }
  }
  const route=paths(city(create(71)))[0]
  assert.ok(bikeRoutes({cycles:[{...route,length:121}]},[]).length===1)
})
