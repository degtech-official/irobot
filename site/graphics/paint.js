export const TAU=Math.PI*2
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function at(c,x,y,angle=0){
  c.save();c.translate(x,y)
  if(angle)c.rotate(angle)
}
export function shape(c,fill,line,w=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
}
export function box(c,x,y,w,h,r,fill,line,lw){
  c.beginPath();c.roundRect(x,y,w,h,r)
  shape(c,fill,line,lw)
}
export function dot(c,x,y,r,fill,line,lw){
  c.beginPath();c.arc(x,y,r,0,TAU)
  shape(c,fill,line,lw)
}
export function poly(c,coords,fill,line,lw){
  c.beginPath()
  for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.closePath();shape(c,fill,line,lw)
}
export function seg(c,x1,y1,x2,y2,color,width=1){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
export function trail(c,points,width,color,dash=null){
  c.beginPath()
  for(const p of points)c.lineTo(p.x,p.y)
  if(dash)c.setLineDash(dash)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
  if(dash)c.setLineDash([])
}
export function gradient(c,x,y,u,v,a,b){
  const g=c.createLinearGradient(x,y,u,v)
  g.addColorStop(0,a);g.addColorStop(1,b)
  return g
}
export function label(c,s,x,y,color,size=12,weight=740){
  c.font=weight+' '+size+'px Golos, sans-serif';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.fillText(s,x,y+.5)
}
export const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
export function surface(w,h){
  if(typeof document==='undefined')return new OffscreenCanvas(w,h)
  const pic=document.createElement('canvas')
  pic.width=w;pic.height=h
  return pic
}
