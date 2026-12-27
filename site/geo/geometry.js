export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
export const cross=(a,b,c,d)=>a*d-b*c

export function nearest(p,a,b){
  const u=b.x-a.x,v=b.y-a.y,w=u*u+v*v
  return w?clamp(((p.x-a.x)*u+(p.y-a.y)*v)/w,0,1):0
}
export function crossing(a,b,p,q){
  const x=b.x-a.x,y=b.y-a.y,u=q.x-p.x,v=q.y-p.y,m=p.x-a.x,n=p.y-a.y
  const d=cross(x,y,u,v)
  if(Math.abs(d)<1e-8)return
  const t=cross(m,n,u,v)/d,s=cross(m,n,x,y)/d
  if(t>=0&&t<=1&&s>=0&&s<=1)return [t,s]
}
export function clip(a,b,[l,t,r,d]){
  let lo=0,hi=1
  const u=b.x-a.x,v=b.y-a.y
  if(!u&&(a.x<l||a.x>r)||!v&&(a.y<t||a.y>d))return
  if(u){lo=Math.max(lo,((u>0?l:r)-a.x)/u);hi=Math.min(hi,((u>0?r:l)-a.x)/u)}
  if(v){lo=Math.max(lo,((v>0?t:d)-a.y)/v);hi=Math.min(hi,((v>0?d:t)-a.y)/v)}
  if(lo<hi)return [lo?mix(a,b,lo):a,hi<1?mix(a,b,hi):b]
}
export function lines(line,box,visit){
  let run=[]
  for(let i=1;i<line.length;i++){
    const pair=clip(line[i-1],line[i],box)
    if(!pair)continue
    const [a,b]=pair
    if(dist(a,b)<.06)continue
    if(run.length&&dist(run.at(-1),a)>.1){visit(run);run=[]}
    if(!run.length)run.push(a)
    run.push(b)
  }
  if(run.length)visit(run)
}
export function area(line){
  let sum=0,p=line.at(-1)
  for(const q of line){sum+=cross(p.x,p.y,q.x,q.y);p=q}
  return sum*.5
}
export function polygon(line,box){
  for(let i=0;i<4;i++){
    const result=[],key=i%2?'y':'x',v=box[i],sign=i<2?1:-1
    let a=line.at(-1)
    if(!a)break
    for(const b of line){
      const inA=(a[key]-v)*sign>=0,inB=(b[key]-v)*sign>=0
      if(inA!==inB)result.push(mix(a,b,(v-a[key])/(b[key]-a[key])))
      if(inB)result.push(b)
      a=b
    }
    line=result
  }
  return line
}
export function bounds(ring){
  let l=Infinity,r=-Infinity,t=Infinity,d=-Infinity
  for(const p of ring){l=Math.min(l,p.x);t=Math.min(t,p.y);r=Math.max(r,p.x);d=Math.max(d,p.y)}
  return [l,t,r,d]
}
export function contains(rings,p){
  let yes=false
  for(const ring of rings){
    let a=ring.at(-1)
    for(const b of ring){
      if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes
      a=b
    }
  }
  return yes
}
export class Grid{
  constructor(size=32){this.size=size;this.cells=new Map();this.seq=0}
  add(item,a,b=a,pad=0){
    this.iterate(a,b,pad,id=>{
      let list=this.cells.get(id)
      if(!list)this.cells.set(id,list=[])
      list.push(item)
    })
    return item
  }
  iterate(a,b,r,fn){
    const l=Math.floor((Math.min(a.x,b.x)-r)/this.size),t=Math.floor((Math.min(a.y,b.y)-r)/this.size)
    const u=Math.floor((Math.max(a.x,b.x)+r)/this.size),v=Math.floor((Math.max(a.y,b.y)+r)/this.size)
    for(let i=l;i<=u;i++)for(let j=t;j<=v;j++)fn(i+j*8192)
  }
  near(a,b=a,r=0){
    const out=[],k=++this.seq
    this.iterate(a,b,r,id=>{
      const list=this.cells.get(id)
      if(list)for(const e of list)if(e.seen!==k){e.seen=k;out.push(e)}
    })
    return out
  }
}
