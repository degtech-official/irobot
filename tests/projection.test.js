import test from 'node:test'
import assert from 'node:assert/strict'
import {area,contains} from '../site/geo/geometry.js'
import {camera,advanceFlight,project,footprint,fixed,axis,cast,sweep} from '../site/graphics/projection.js'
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

test('Цельная проекция углов и внутренних дворов при обоих обходах контура',()=>{
  const walls=[[[0,0],[12,0],[12,7],[9,7],[9,10],[0,10]],[[2,2],[8,2],[8,8],[2,8]]]
  for(const [dx,dy] of [[3,2],[2,-3],[-1,3],[-3,-1]])for(const reverse of [0,1,2,3]){
    const rings=walls.map((points,i)=>{
      const ring=points.map(([x,y])=>({x,y}))
      return reverse&(1<<i)?ring.reverse():ring
    })
    const polys=[]
    cast({moveTo(x,y){polys.push([{x,y}])},lineTo(x,y){polys.at(-1).push({x,y})},closePath(){}},rings,dx,dy)
    const signs=polys.map(r=>Math.sign(area(r)))
    for(let i=-3;i<15;i++)for(let j=-3;j<13;j++){
      const p={x:i+.213,y:j+.619}
      let projected=false
      for(let k=0;k<=60&&!projected;k++)projected=contains(rings,{x:p.x-k*dx/60,y:p.y-k*dy/60})
      const winding=polys.reduce((s,r,k)=>s+(contains([r],p)?signs[k]:0),0)
      assert.equal(winding>0,projected)
    }
  }
})

test('У закруглённых панелей и теней нет изломов в точках касания на поворотах',()=>{
  for(let i=0;i<48;i++){
    const a=axis(Math.PI*i/24,.57),dx=a.sx*2.7,dy=a.sy*2.7
    const points=[]
    sweep({moveTo(){},closePath(){},arc(x,y,r,from,to){
      assert.ok(to>=from&&to-from<=Math.PI*.5+1e-8)
      for(let j=0;j<=32;j++){
        const yaw=from+(to-from)*j/32
        points.push([x+r*Math.cos(yaw),y+r*Math.sin(yaw)])
      }
    }},-2,-1,4,2,.3,dx,dy)
    for(let j=0;j<48;j++){
      const u=Math.cos(Math.PI*j/24),v=Math.sin(Math.PI*j/24)
      const expected=1.7*Math.abs(u)+.7*Math.abs(v)+.3+Math.max(0,dx*u+dy*v)
      const extent=Math.max(...points.map(([x,y])=>x*u+y*v))
      assert(Math.abs(extent-expected)<.0001)
    }
  }
})
