import test from 'node:test'
import assert from 'node:assert/strict'
import {month} from '../site/core/seasons.js'
import {outfit} from '../site/graphics/wardrobe.js'

test('Прохожие переодеваются по сезону и сохраняют одежду при перерисовке',()=>{
  let summerCaps=0,hoods=0,festive=0
  for(let id=0;id<60;id++){
    const dress=d=>outfit(month(0,d),id,false,month(0,d).rain)
    const a=dress(1),b=dress(4),c=dress(8),d=dress(10)
    assert.equal(new Set([a.coat,b.coat,c.coat,d.coat]).size,4)
    assert.equal(dress(1),dress(13))
    assert.equal(dress(8),dress(9))
    assert(a.short&&!b.short&&!c.short&&!d.short)
    assert(!b.shorts&&!c.shorts&&!d.shorts)
    assert(b.fall&&c.cold&&c.hat&&c.boots&&d.mild)
    assert(!c.festive)
    if(a.cap)summerCaps++
    if(b.hood)hoods++
    if(dress(7).festive)festive++
    assert.equal(dress(7),outfit(month(5,1),id,false,false))
    for(const day of [1,4,7,10])assert.equal(outfit(month(0,day),id,true,false).coat,'#ee6224')
  }
  for(const n of [summerCaps,hoods,festive])assert(n>0&&n<60)
})
