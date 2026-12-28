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
  return {x:-front*slope,y:-side*slope,front,side}
}
export function level(c,a,z){
  c.save()
  c.translate(a.x*z,a.y*z)
}
export function slab(c,a,x,y,w,h,r,z,height,wall,top,line,width){
  const u=a.x*(z+height),v=a.y*(z+height)
  const dx=-a.x*height,dy=-a.y*height
  if(wall&&(dx||dy)){
    const x0=x+u+(dx<0?w-r:r),x1=x+u+(dx<0?r:w-r)
    const y0=y+v+(dy<0?h-r:r),y1=y+v+(dy<0?r:h-r)
    c.beginPath()
    c.moveTo(x0,y0);c.lineTo(x1,y0);c.lineTo(x1+dx,y0+dy)
    c.lineTo(x1+dx,y1+dy);c.lineTo(x0+dx,y1+dy);c.lineTo(x0,y1);c.closePath()
    c.fillStyle=wall;c.fill()
    if(r>0){c.lineWidth=r*2;c.strokeStyle=wall;c.stroke()}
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
