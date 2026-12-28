import test from 'node:test'
import assert from 'node:assert/strict'
import primorsky from '../site/atlas/primorsky.js'
import kurchatov from '../site/atlas/kurchatov.js'
import arbat from '../site/atlas/arbat.js'
import vladivostok from '../site/atlas/vladivostok.js'
import novosibirsk from '../site/atlas/novosibirsk.js'
import {district,along} from '../site/core/city.js'
function contains(a,x,y){
  let inside=false
  for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
    if((a[i+1]>y)!==(a[j+1]>y)&&x<(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])+a[i])inside=!inside
  }
  return inside
}
function hit(a,b,c,d){
 const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
 return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0
}
for(const [area,raw] of [primorsky,kurchatov,arbat,vladivostok,novosibirsk].entries())test(district(area).name+' · paths avoid buildings, water and unmarked road crossings',()=>{
 const walls=raw.houses.map(h=>h.slice(3)).concat(raw.water).map(rings=>{
  const xs=rings[0].filter((_,i)=>!(i%2)),ys=rings[0].filter((_,i)=>i%2)
  return {rings,x:Math.min(...xs),x2:Math.max(...xs),y:Math.min(...ys),y2:Math.max(...ys)}
 })
 const main=[]
 for(const [rank,w,,, ...coords] of raw.roads)if(rank){
    for(let i=2;i<coords.length;i+=2)main.push([{x:coords[i-2]/2,y:coords[i-1]/2},{x:coords[i]/2,y:coords[i+1]/2}])
 }
 const {edges}=district(area)

 const seen=[]
 for(const e of edges){
   for(let i=1;i<e.line.length;i++){
    const a=e.line[i-1],b=e.line[i]
    assert(b.s-a.s>.29,'sliver on link '+e.id)
    assert(!seen.some(([p,q])=>hit(a,b,p,q)),'overlapping paths on link '+e.id)
    seen.push([a,b])
    if(e.kind==='walk')assert(!main.some(([p,q])=>hit(a,b,p,q)),'unmarked crossing on link '+e.id)
   }
   for(let s=0;s<e.length;s+=.5){
    const p=along(e.line,s),x=p.x*2,y=p.y*2
    for(const w of walls)if(x>w.x&&x<w.x2&&y>w.y&&y<w.y2&&w.rings.reduce((n,r)=>n^contains(r,x,y),0))assert.fail('obstruction at '+s+' m on link '+e.id)
   }
 }
})
