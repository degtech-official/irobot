import test from 'node:test'
import assert from 'node:assert/strict'
import {camera,advanceFlight,project,footprint,fixed,axis} from '../site/graphics/projection.js'
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' ≠ '+y)
test('Приближение меняет ракурс, сохраняя под пальцем выбранную точку тротуара',()=>{
  for(const rotated of [false,true]){
    let lens=camera(.45,rotated),ox=2,oy=41
    const p={x:893,y:354}
    const q=project(lens,ox,oy,p)
    for(const k of [.48,1.8,9,10,14,23,36,49,60,67,80,164,1]){
      const next=camera(k,rotated)
      ;[ox,oy]=fixed(lens,next,ox,oy,q.x,q.y)
      const foot=project(next,ox,oy,p)
      near(foot.x,q.x);near(foot.y,q.y)
      const head=project(next,ox,oy,p,1.78)
      near(head.x,foot.x)
      near(foot.y-head.y,k*1.78*next.sin)
      if(k<=10)near(head.y,foot.y)
      if(k>=64)near(next.sin,Math.sin(Math.PI/5))
      const box=footprint(next,ox,oy,320,690)
      const a=project(next,ox,oy,box),b=project(next,ox,oy,{x:box.x+box.w,y:box.y+box.h})
      near(Math.abs(b.x-a.x),320);near(b.y-a.y,690)
      near(Math.min(a.x,b.x),0);near(a.y,0)
      lens=next
    }
  }
})
test('Пропущенный кадр не пропускает половину приближения',()=>{
  const flight={last:13,elapsed:0}
  near(advanceFlight(flight,10),0)
  near(advanceFlight(flight,48),35/590)
  near(advanceFlight(flight,502),87/590)
  for(let i=1;i<=16;i++)advanceFlight(flight,502+i*32)
  near(advanceFlight(flight,1040),1)
})
test('Вертикали остаются вертикальными при любом курсе на обеих ориентациях карты',()=>{
  for(const k of [1,28,72])for(const rot of [false,true]){
    const lens=camera(k,rot)
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16+lens.turn,v=axis(a,lens.slope)
      near(v.x*Math.cos(a)-v.y*Math.sin(a),0)
      near((v.x*Math.sin(a)+v.y*Math.cos(a))*lens.ky,-k*lens.sin)
    }
  }
})
