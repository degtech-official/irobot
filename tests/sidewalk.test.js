import test from 'node:test'
import assert from 'node:assert/strict'
import {create} from '../site/core/game.js'
import {areas,city,diners} from '../site/core/city.js'
import {camera} from '../site/graphics/projection.js'
import {circuit,paths,clearances,doorway,signOffset,depart} from '../site/graphics/sidewalk.js'

test('Пешеход обходит парковку и место выдачи в обеих ориентациях района',()=>{
  for(const area of areas.keys()){
    const g=create(11,0,area),routes=paths(city(g))
    assert(routes.length)
    for(const rot of [false,true]){
      const blocks=clearances(g,camera(120,rot))
      for(const path of routes){
        const {line,length}=circuit(path,blocks)
        assert(length>0&&line[0].x===line.at(-1).x&&line[0].y===line.at(-1).y)
        const nearby=blocks.filter(o=>o.x>path.x0-5&&o.x<path.x1+5&&o.y>path.y0-5&&o.y<path.y1+5)
        for(let i=1;i<line.length;i++){
          const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y
          assert(b.s>a.s&&Number.isFinite(b.angle))
          for(const o of nearby){
            const x=o.x-a.x,y=o.y-a.y
            if(Math.abs(x)>4||Math.abs(y)>4)continue
            const u=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy)))
            assert((x-u*dx)**2+(y-u*dy)**2>=(o.r-.05)**2)
          }
        }
      }
    }
  }
})

test('У вывески есть своя сторона. При повороте получателя пакет остаётся в руках',()=>{
  for(const area of areas.keys()){
    const g=create(11,0,area)
    for(const rot of [false,true]){
      const lens=camera(135,rot)
      for(const id of [...diners,...city(g).addresses]){
        const door=doorway(g,id,lens)
        assert.equal(Math.abs(signOffset(door,18,24)),0)
        for(const k of [35,75,135,190]){
          const offset=signOffset(door,k,24)
          assert(Math.abs(offset-door.u*door.distance*k)>k*.5+24)
          assert.equal(Math.sign(offset),door.side)
        }
        let alpha=1
        for(const t of [0,.45,.67,.91,1.3,1.9,2.4,2.6]){
          const o={...door,x:0,y:0}
          depart(o,t,lens.k,lens)
          const d=Math.hypot(o.x/lens.k,o.y/lens.ky)
          assert(Math.abs(d-Math.max(0,t-.86)*1.19)<1e-8)
          assert(Math.hypot(Math.cos(o.a)+o.u,Math.sin(o.a)+o.v)<1e-8)
          if(t<.5)assert.equal(o.a,door.a)
          assert(o.alpha>=0&&o.alpha<=alpha)
          alpha=o.alpha
        }
        assert.equal(alpha,0)
      }
    }
  }
})
