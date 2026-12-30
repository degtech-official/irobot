import {clamp,box} from './paint.js'
import {H} from '../core/city.js'
import {area} from '../geo/geometry.js'

// Orthographic projection. k is measured in pixels per metre, z points up.
export function camera(k,rot=false){
  const u=clamp((k-10)/54,0,1)
  const pitch=u*u*(3-2*u)*Math.PI*.2
  const cos=Math.cos(pitch),sin=Math.sin(pitch)
  return {k,ky:k*cos,cos,sin,slope:sin/cos,rot,turn:rot?Math.PI/2:0}
}
export function scaleMetres(k,small){
  const max=(small?88:128)/k,step=10**Math.floor(Math.log10(max))
  return step*(max>=5*step?5:max>=2*step?2:1)
}
export function advanceFlight(flight,now){
  flight.elapsed+=clamp(now-flight.last,0,52)
  flight.last=Math.max(flight.last,now)
  return Math.min(1,flight.elapsed/590)
}
export function project(lens,ox,oy,p,z=0){
  const {k,ky,sin,rot}=lens
  return {x:ox+k*(rot?H-p.y:p.x),y:oy+ky*(rot?p.x:p.y)-z*k*sin}
}
export function footprint({rot,k,ky},ox,oy,w,h){
  return rot?{x:-oy/ky,y:H+(ox-w)/k,w:h/ky,h:w/k}:{x:-ox/k,y:-oy/ky,w:w/k,h:h/ky}
}
export function fixed(before,after,ox,oy,x,y){
  return [x+(ox-x)*after.k/before.k,y+(oy-y)*after.ky/before.ky]
}

// Coordinates of a vertical metre in the object's local ground plane.
export function axis(angle,slope){
  const front=Math.sin(angle),side=Math.cos(angle)
  return {x:-front*slope,y:-side*slope,front,side,sx:.235*side+.32*front,sy:.32*side-.235*front}
}
export function level(c,a,z){
  c.save()
  c.translate(a.x*z,a.y*z)
}
// Add the outline swept by a rounded rectangle. Convex arcs meet at their common tangents.
export function sweep(c,x,y,w,h,r,dx,dy){
  if(Math.abs(dx)<1e-7||Math.abs(dy)<1e-7){
    c.roundRect(x+Math.min(0,dx),y+Math.min(0,dy),w+Math.abs(dx),h+Math.abs(dy),r)
    return
  }
  const corner=Math.PI/2,angle=Math.atan2(Math.abs(dx),Math.abs(dy))
  let shifted=dx>0
  c.moveTo(x+w+(shifted?dx:0),y+h-r+(shifted?dy:0))
  for(let i=0;i<4;i++){
    const u=x+(i===0||i===3?w-r:r),v=y+(i<2?h-r:r)
    const next=i===0?dy>0:i===1?dx<0:i===2?dy<0:dx>0
    const a=corner*i,b=corner*(i+1),t=next===shifted?b:a+(i%2?corner-angle:angle)
    c.arc(u+(shifted?dx:0),v+(shifted?dy:0),r,a,t)
    if(t<b)c.arc(u+(next?dx:0),v+(next?dy:0),r,t,b)
    shifted=next
  }
  c.closePath()
}
export function slab(c,a,x,y,w,h,r,z,height,wall,top,line,width){
  const u=a.x*(z+height),v=a.y*(z+height)
  if(wall&&(a.x||a.y)){
    c.beginPath()
    sweep(c,x+u,y+v,w,h,r,-a.x*height,-a.y*height)
    c.fillStyle=wall;c.fill()
  }
  box(c,x+u,y+v,w,h,r,top,line,width)
}

// Non-zero winding unites overlapping projections while preserving open courtyards.
export function cast(path,rings,dx,dy){
  for(let i=0;i<rings.length;i++){
    const ring=rings[i],n=ring.length
    if(n<3)continue
    const forward=(area(ring)>0)===(i===0)
    path.moveTo(ring[0].x,ring[0].y)
    for(let j=1;j<n;j++){
      const b=ring[forward?j:n-j]
      path.lineTo(b.x,b.y)
    }
    path.closePath()
    for(let j=0;j<n;j++){
      const k=(j+1)%n,a=ring[forward?j:k],b=ring[forward?k:j]
      if((b.x-a.x)*dy>=(b.y-a.y)*dx)continue
      path.moveTo(a.x,a.y)
      path.lineTo(a.x+dx,a.y+dy)
      path.lineTo(b.x+dx,b.y+dy)
      path.lineTo(b.x,b.y)
      path.closePath()
    }
  }
}

export function queue(layer,y,draw){
  if(layer)layer.push({y,draw})
  else draw()
}
export function compose(layer){
  if(layer.length>1)layer.sort((a,b)=>a.y-b.y)
  for(const entry of layer)entry.draw()
  layer.length=0
}
