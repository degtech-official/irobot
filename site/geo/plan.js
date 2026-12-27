import {dist,mix,crossing,nearest,contains} from './geometry.js'
import {nearestName,clean} from './land.js'

export const unsuitable=()=>{throw Error('sparse')}
function distances(points,from){
  const q=[from],d=new Float64Array(points.length).fill(Infinity),pending=new Uint8Array(points.length)
  d[from.i]=0
  for(let i=0;i<q.length;i++){
    const p=q[i]
    pending[p.i]=0
    for(const [b,e] of p.adj){
      const cost=d[p.i]+e.d*(e.cross?1.25:1)
      if(cost>=d[b.i])continue
      d[b.i]=cost
      if(!pending[b.i]){q.push(b);pending[b.i]=1}
    }
  }
  return d
}
function frontage(land,p){
  if(land.excluded.near(p).some(h=>contains(h.rings,p)))return false
  let d=50
  for(const h of land.blocks.near(p,p,d)){
    if(!h.item||h.size<45||p.x<h.l-d||p.x>h.r+d||p.y<h.t-d||p.y>h.b+d)continue
    for(const ring of h.rings){
      let a=ring.at(-1)
      for(const b of ring){
        const r=dist(p,mix(a,b,nearest(p,a,b)))
        if(r<d){d=r;p.number=h.number}
        a=b
      }
    }
  }
  p.extra=Math.max(0,d-8)+(p.number?0:4)
  return true
}
function stops(land,graph){
  const {active,limits}=graph
  for(let i=0;i<active.length;i++)active[i].i=i
  const allowed=active.filter(p=>p.stop&&frontage(land,p))
  if(allowed.length<54||graph.length<1950||land.raw.houses.length<5)unsuitable()
  const origin={x:720,y:392},pad=p=>limits.available(p,1.9)
  const pool=allowed.filter(p=>pad(p)&&p.adj.size>=2).sort((a,b)=>dist(a,origin)-dist(b,origin))
  if(!pool.length)unsuitable()
  let start,weight=Infinity,home
  for(const p of pool.slice(0,28)){
    const row=distances(active,p)
    let count=0
    for(const q of allowed)if(row[q.i]<470)count++
    const score=dist(p,origin)+p.extra*.7+Math.abs(3-p.adj.size)*12-1.6*Math.min(180,count)
    if(score<weight){start=p;weight=score;home=row}
  }
  function take(p){
    if(!p)unsuitable()
    p.stop=false
    for(const q of allowed)if(q.stop)q.gap=Math.min(q.gap??Infinity,dist(q,p))
    return p
  }
  function choose(cost,min=30){
    let best,score=Infinity
    for(const p of allowed){
      if(!p.stop||p.gap<min)continue
      const value=cost(p)
      if(value<score){score=value;best=p}
    }
    return best
  }
  const bases=[take(start)],shops=[],rows=[]
  const padSet=new Set(pool)
  for(const [j,target] of [275,330,690,785,760,485].entries()){
    const pick=choose(p=>{
      const d=home[p.i]
      if(d>(j<2?490:1350))return Infinity
      return Math.abs(d-target)+p.extra*3+Math.max(0,(j<2?160:325)-p.gap)*2.5
        +Math.max(0,140-dist(p,start))+(p.adj.size<2?22:0)
    },60)
    if(!pick)unsuitable()
    shops.push(take(pick));rows.push(distances(active,pick))
  }
  for(const j of [2,3,4,5,0,1,2]){
    const pick=choose(p=>Math.max(0,195-p.gap)*1.6+(j===2&&bases.length===7?-p.gap:Math.abs(rows[j][p.i]-185))
      +p.extra*1.6+(padSet.has(p)?0:200)+(p.adj.size===1?35:0),65)
    bases.push(take(pick))
  }
  const groups=rows.map(()=>[])
  for(const target of [118,224,351,430,490,300]){
    for(let i=0;i<rows.length;i++){
      const row=rows[i]
      const cost=p=>{
        const d=row[p.i]
        if(d>615||d<72)return Infinity
        const remote=Math.max(0,d-dist(p,shops[i])*1.9)
        return Math.abs(d-target)+p.extra*4+remote*.28+Math.max(0,68-p.gap)*2.4+(p.adj.size===1?0:8)
      }
      const q=choose(cost,44)||choose(cost,28)||choose(cost,18)
      if(q)groups[i].push(take(q))
    }
  }
  if(groups.some(g=>g.length<4))unsuitable()
  return {bases,shops,groups}
}
function addressBook(land,bases,groups){
  const used=new Set(),places=[]
  function address(p){
    let near=p.number&&!used.has(p.number)?p.number:null,d=48
    if(!near)for(const q of land.numbers){
      if(used.has(q)||!q.num)continue
      const r=dist(p,q)
      if(r<d){d=r;near=q}
    }
    if(near){
      const name=nearestName(land,near)
      if(name){
        const full=clean(name+', '+near.num,52)
        if(!places.includes(full)){used.add(near);places.push(full);return full}
      }
    }
    const label='Двор '+(places.length+1),name=nearestName(land,p)
    places.push(label)
    return name?clean(name+' · '+label,52):label
  }
  const names=[]
  for(const p of bases){
    const street=nearestName(land,p)
    const name=street&&!names.includes(street)?street:'База '+(names.length+1)
    names.push(name)
  }
  return {bases:names,houses:groups.map(g=>g.map(address))}
}
function zebras(land,graph){
  const marks=[]
  for(const a of graph.active)for(const [b,e] of a.adj){
    if(b.i<a.i||!e.cross)continue
    for(const {p,q,rank,width} of graph.limits.asphalt.near(a,b)){
      const hit=crossing(p,q,a,b)
      if(!rank||!hit)continue
      const pos=mix(p,q,hit[0])
      if(marks.some(v=>dist(v,pos)<5.5))continue
      marks.push(pos)
      land.raw.cross.push([Math.round(pos.x*2),Math.round(pos.y*2),Math.round(Math.atan2(q.y-p.y,q.x-p.x)*100),Math.round(width*2)])
    }
  }
}
function compress(active,anchors){
  const p=[],links=[],nodes=new Map()
  function index(v){
    if(nodes.has(v))return nodes.get(v)
    nodes.set(v,p.length/2)
    p.push(Math.round(v.x*10),Math.round(v.y*10))
    return p.length/2-1
  }
  for(const v of anchors)index(v)
  const todo=[...anchors]
  for(const v of active)if(!nodes.has(v)&&(v.adj.size!==2||new Set([...v.adj.values()].map(e=>e.cross)).size>1)){
    index(v);todo.push(v)
  }
  for(let i=0;i<todo.length;i++){
    const a=todo[i]
    for(const [q,e] of a.adj){
      if(e.done)continue
      let length=e.d,b=q
      e.done=true
      const path=[]
      while(!nodes.has(b)){
        const pair=[...b.adj].find(([,edge])=>!edge.done)
        if(!pair||length+pair[1].d>74){index(b);todo.push(b);break}
        path.push(Math.round(b.x*10),Math.round(b.y*10))
        pair[1].done=true;length+=pair[1].d;b=pair[0]
      }
      if(a!==b)links.push([index(a),index(b),e.cross,...path])
    }
  }
  if(p.length>24000||links.length>24000)throw Error('dense')
  return {p,links}
}
function closures({p,links}){
  const adj=Array.from({length:p.length/2},()=>[])
  const candidates=[]
  for(let i=0;i<links.length;i++){
    const [a,b]=links[i]
    adj[a].push([b,i]);adj[b].push([a,i])
    if(a>=14&&b>=14)candidates.push(i)
  }
  const works=[]
  for(const offset of [1,3]){
    for(let j=0;j<candidates.length;j++){
      const id=candidates[(j+Math.floor(candidates.length*offset/4))%candidates.length]
      if(works.includes(id))continue
      const [a,b]=links[id]
      if(Math.hypot(p[a*2]-p[b*2],p[a*2+1]-p[b*2+1])<195)continue
      const q=[a],seen=new Set(q)
      for(let i=0;i<q.length&&i<56&&!seen.has(b);i++)for(const [n,e] of adj[q[i]]){
        if(e!==id&&!seen.has(n)){q.push(n);seen.add(n)}
      }
      if(seen.has(b)){works.push(id);break}
    }
  }
  return [works[0]??-1,works[1]??works[0]??-1]
}
export function plan(land,graph){
  const {bases,shops,groups}=stops(land,graph)
  const book=addressBook(land,bases,groups)
  zebras(land,graph)
  const walks=compress(graph.active,[...bases,...shops,...groups.flat()])
  walks.houses=book.houses;walks.works=closures(walks)
  return {walks,bases:book.bases}
}
