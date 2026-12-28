import test from 'node:test'
import assert from 'node:assert/strict'
import {create,sample,step,help,line,turbo} from '../site/core/game.js'
import {city} from '../site/core/city.js'
import {routes} from '../site/core/map.js'
import {rotation} from '../site/graphics/vehicles.js'
import {positions,tyre,bodyLength,spin,axle} from '../site/graphics/couriers.js'

const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' ≠ '+b)

test('Один оборот за длину окружности, внешнее колесо проходит длинную дугу',()=>{
  const length=bodyLength(100)/100
  const radius=tyre*length/100,d=axle*length/100
  for(const s of [-1,1]){
    close(spin(2*Math.PI*radius,0,s),-Math.PI*2)
    close(spin(0,0,s),0)
    close(spin(4,Math.PI/2,s)*-radius,4-s*d*Math.PI/2)
  }
  close(spin(100.01,0,-1)-spin(99.99,0,-1),-.02/radius)
})

test('Одометр следует длине пути и не зависит от числа кадров, паузы и увеличения',()=>{
  const g=create(173,2),r=g.robots[0],poses=[],sparse=[]
  const o=g.orders[0],{edges}=city(g)
  line(g,0,o.from);turbo(g,o.id)
  const expected=routes(g).path(0,o.from).reduce((d,i)=>d+edges[i].length,0)
  assert(expected>300)
  for(let i=0;r.mode==='pickup'&&i<3000;i++){
    if(r.wait)help(g,r.n)
    const end=sample(g,r,1)
    for(const f of [.21,.6,.81,1]){
      positions(g,f,poses,120,.01)
      assert(poses[1].travel>=r.metres&&poses[1].travel<=end.metres)
    }
    if(i%11===0){
      positions(g,1,sparse,120,.15)
      close(sparse[1].travel,poses[1].travel)
    }
    step(g)
    close(r.metres,end.metres)
  }
  assert.equal(r.mode,'drop')
  close(r.metres,expected)
  const yaw=poses[1].yaw
  for(const k of [1,15,120]){
    positions(g,0,poses,k,0)
    close(poses[1].travel,expected);close(poses[1].yaw,yaw);close(poses[1].roll,0)
  }
  const fresh=[]
  positions(JSON.parse(JSON.stringify(g)),0,fresh,120,0)
  close(fresh[1].travel,expected)
})

test('Стоящий робот и перемещение камеры над базой не прокручивают шины',()=>{
  const g=create(9,1),poses=[]
  for(const k of [1,130,50,5,120]){
    positions(g,0,poses,k,.032)
    for(const p of poses.slice(1))assert.equal(p.travel,0)
  }
  while(!g.robots[0].wait)step(g)
  const d=g.robots[0].metres
  for(let i=0;i<60;i++){
    positions(g,.5,poses,110,.032);step(g)
    close(poses[1].travel,d);close(g.robots[0].metres,d)
  }
})

test('У машин и автобусов своя длина оборота и разный путь колёс на повороте',()=>{
  for(const [r,w] of [[.315,.894],[.5,1.255]]){
    const parked={v:0}
    assert.equal(rotation(parked,w,r),0)
    const car={travel:r*2*Math.PI,yaw:0}
    close(rotation(car,w,r),2*Math.PI)
    car.yaw=Math.PI/2
    close((rotation(car,-w,r)-rotation(car,w,r))*r,w*Math.PI)
  }
})
