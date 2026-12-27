import {dist,mix,nearest,clip,contains,crossing,Grid} from './geometry.js'

const play=[32,33,1408,751]
const snap=p=>({x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10})
const parallel=(a,b,p,q)=>Math.abs((b.x-a.x)*(q.x-p.x)+(b.y-a.y)*(q.y-p.y))>.79*dist(a,b)*dist(p,q)
function segments(line,add){
  for(let i=1;i<line.length;i++){
    const pair=clip(line[i-1],line[i],play)
    if(!pair)continue
    const [a,b]=pair,n=Math.ceil(dist(a,b)/22)
    let p=a
    for(let j=1;j<=n;j++){
      const q=j===n?b:mix(a,b,j/n)
      if(dist(p,q)>.12)add(p,q)
      p=q
    }
  }
}
function offset(line,width){
  const out=[]
  let u,v
  for(let i=0;i<line.length;i++){
    const p=line[i],q=line[i+1],d=q?dist(p,q):0
    const x=d?(q.x-p.x)/d:u,y=d?(q.y-p.y)/d:v
    u??=x;v??=y
    const w=width/Math.max(.7,1+x*u+y*v)
    out.push({x:p.x-(v+y)*w,y:p.y+(u+x)*w})
    u=x;v=y
  }
  return out
}
function barriers({blocks,roads}){
  const asphalt=new Grid()
  for(const {line,width,rank,express} of roads){
    for(let i=1;i<line.length;i++){
      const p=line[i-1],q=line[i]
      asphalt.add({p,q,width,rank,express},p,q,width/2+2)
    }
  }
  function occupied(a,b,r=0,bridge=false){
    const l=Math.min(a.x,b.x)-r,t=Math.min(a.y,b.y)-r,u=Math.max(a.x,b.x)+r,d=Math.max(a.y,b.y)+r
    for(const h of blocks.near(a,b,r)){
      if(bridge&&h.kind==='water')continue
      if(h.l>u||h.r<l||h.t>d||h.b<t)continue
      if(contains(h.rings,a)||contains(h.rings,b))return true
      for(const ring of h.rings){
        let p=ring.at(-1)
        for(const q of ring){
          if(Math.min(p.x,q.x)<=u&&Math.max(p.x,q.x)>=l&&Math.min(p.y,q.y)<=d&&Math.max(p.y,q.y)>=t){
            if(crossing(a,b,p,q)||r&&(dist(a,mix(p,q,nearest(a,p,q)))<r||dist(p,mix(a,b,nearest(p,a,b)))<r||dist(b,mix(p,q,nearest(b,p,q)))<r))return true
          }
          p=q
        }
      }
    }
    return false
  }
  function classify(a,b,bridge){
    if(occupied(a,b,.38,bridge))return -1
    let cross=0
    const mid=mix(a,b,.5)
    for(const {p,q,width,express} of asphalt.near(a,b)){
      const hit=crossing(a,b,p,q)
      const close=dist(mid,mix(p,q,nearest(mid,p,q)))<width*.5
      if(!hit&&!close)continue
      if(express||close&&parallel(a,b,p,q))return -1
      cross=1
    }
    return cross
  }
  function available(p,r){
    if(occupied(p,p,r))return false
    return !asphalt.near(p,p,r).some(e=>dist(p,mix(e.p,e.q,nearest(p,e.p,e.q)))<e.width*.5+r)
  }
  return {classify,available,asphalt}
}
function strokes(land,model){
  const grid=new Grid(),strokes=[]
  function add(a,b,auto=false,bridge=false){
    const near=grid.near(a,b,auto?5:1)
    if(auto){
      const m=mix(a,b,.5)
      for(const e of near)if(parallel(a,b,e.a,e.b)&&dist(m,mix(e.a,e.b,nearest(m,e.a,e.b)))<(e.auto?2.6:5))return
    }
    const s={a,b,auto,bridge,cuts:[0,1]}
    for(const e of near){
      const hit=crossing(a,b,e.a,e.b)
      if(hit){s.cuts.push(hit[0]);e.cuts.push(hit[1]);continue}
      for(const [u,v] of [[s,e],[e,s]]){
        for(const p of [u.a,u.b]){
          const t=nearest(p,v.a,v.b)
          if(t>0&&t<1&&dist(p,mix(v.a,v.b,t))<.72)v.cuts.push(t)
        }
      }
    }
    grid.add(s,a,b);strokes.push(s)
  }
  for(const line of land.paths)segments(line,(a,b)=>add(a,b,false,line.bridge))
  if(model)for(const {line,width,model:ok,rank,bridge} of land.roads)if(ok&&(rank||model>1)){
    for(const dir of [-1,1])segments(offset(line,dir*(width*.5+1.94)),(a,b)=>add(a,b,true,bridge))
  }
  return strokes
}
function graph(land,limits,model){
  const all=[],index=new Grid(12)
  function vertex(p){
    for(const q of index.near(p,p,.74))if(dist(p,q)<.74)return q
    const v={...snap(p),adj:new Map(),id:all.length}
    all.push(v)
    return index.add(v,v)
  }
  function connect(a,b,auto,bridge=false){
    if(a===b||a.adj.has(b))return
    const cross=limits.classify(a,b,bridge)
    if(cross<0)return
    const e={a,b,cross,auto,d:dist(a,b)}
    a.adj.set(b,e);b.adj.set(a,e)
  }
  for(const {a,b,cuts,auto,bridge} of strokes(land,model)){
    cuts.sort((x,y)=>x-y)
    let p=vertex(a)
    for(let i=1;i<cuts.length;i++){
      if(cuts[i]===cuts[i-1])continue
      const q=vertex(mix(a,b,cuts[i]))
      connect(p,q,auto,bridge);p=q
    }
  }
  const root=v=>{
    while(v.parent){if(v.parent.parent)v.parent=v.parent.parent;v=v.parent}
    return v
  }
  function union(a,b){
    a=root(a);b=root(b)
    if(a===b)return
    if(a.mass<b.mass)[a,b]=[b,a]
    b.parent=a;a.mass+=b.mass
  }
  let active=all.filter(v=>v.adj.size)
  for(const p of active)p.mass=1
  for(const p of active)for(const q of p.adj.keys())union(p,q)
  // Close short gaps between separately mapped paths only where there is a clear line of sight.
  const bridges=[],reach=model?18:13
  for(const a of active){
    if(a.adj.size>2)continue
    for(const b of index.near(a,a,reach)){
      if(!b.adj.size||b.id<=a.id||root(a)===root(b))continue
      const d=dist(a,b)
      if(d<reach)bridges.push({a,b,d})
    }
  }
  bridges.sort((a,b)=>a.d-b.d)
  for(const {a,b} of bridges){
    if(root(a)===root(b))continue
    connect(a,b,true)
    if(a.adj.has(b))union(a,b)
  }
  const components=new Map()
  for(const p of active){
    const r=root(p)
    let c=components.get(r)
    if(!c)components.set(r,c={score:0,points:[]})
    c.points.push(p)
    for(const e of p.adj.values())c.score+=e.d*(1.9-Math.hypot((p.x-720)/840,(p.y-392)/650))
  }
  active=[...components.values()].sort((a,b)=>b.score-a.score)[0]?.points||[]
  for(const v of active){
    if(v.adj.size!==1)continue
    let p=v,prev,d=0
    const chain=[]
    while(d<16&&p.adj.size<3){
      const next=[...p.adj.keys()].find(q=>q!==prev)
      if(!next)break
      d+=p.adj.get(next).d;chain.push(p)
      prev=p;p=next
    }
    if(d<16&&p.adj.size>=3){
      p.adj.delete(prev)
      for(const q of chain)q.adj.clear()
    }
  }
  active=active.filter(p=>p.adj.size)
  const cells=new Set()
  let length=0,count=0
  for(const p of active){
    cells.add(Math.floor(p.x/240)+6*Math.floor(p.y/196))
    p.stop=limits.available(p,1.12)
    if(p.stop)count++
    for(const e of p.adj.values())length+=e.d*.5
  }
  return {active,model,count,length,coverage:cells.size}
}
export function sidewalks(land){
  const limits=barriers(land)
  let best
  for(const model of [0,1,2]){
    const result=graph(land,limits,model)
    const {length,coverage,count}=result
    const rating=coverage*2+Math.min(16,length/800)+Math.min(11,count/20)
    if(!best||rating>best.rating)best={...result,rating,limits}
    if(coverage>=17&&length>8500&&count>=180)break
  }
  return best
}
