import {city,district,along} from './city.js'
import {slickRate} from './seasons.js'

export const FAST=2.6
const stamp=new WeakMap(),tables=new WeakMap()
function compile(area,closed,boost,fast,slick,grip){
  const {points,edges}=district(area),N=points.length
  const rates=Float64Array.from(edges,e=>e.kind==='cross'?.8:1)
  for(const id of slick)rates[id]*=grip
  const savings=new Float64Array(edges.length)
  for(const id of fast){
    savings[id]=(1-1/boost)/rates[id]
    rates[id]*=boost
  }
  const costs=Float64Array.from(edges,e=>e.id===closed?Infinity:e.length/rates[e.id])
  const rows=new Array(N),pending=new Uint8Array(N),todo=new Uint16Array(N)
  // One reverse search per requested destination. A route change only invalidates its own table.
  function solve(goal){
    if(rows[goal])return rows[goal]
    const dist=new Float64Array(N).fill(Infinity),hop=new Int16Array(N).fill(-1)
    dist[goal]=0
    todo[0]=goal
    let tail=1,head=0
    while(head!==tail){
      const at=todo[(head++)%N],base=dist[at]
      pending[at]=0
      for(const {to,id} of points[at].links){
        const d=base+costs[id]
        if(d+1e-7>=dist[to])continue
        dist[to]=d;hop[to]=id
        if(!pending[to]){todo[(tail++)%N]=to;pending[to]=1}
      }
    }
    return rows[goal]={dist,hop}
  }
  return {rates,edges,savings,
    distance:(at,goal)=>solve(goal).dist[at],
    next:(at,goal)=>solve(goal).hop[at],
    path(at,goal){
      const {hop}=solve(goal),path=[]
      while(at!==goal){
        const id=hop[at]
        if(id===-1)throw Error('Disconnected sidewalk')
        path.push(id);at=other(edges[id],at)
      }
      return path
    }}
}
export const other=(e,at)=>e.a===at?e.b:e.a
export function network(area,closed=-1,boost=FAST,fast=[],slick=[],grip=1){
  const d=district(area)
  let maps=tables.get(d)
  if(!maps)tables.set(d,maps=new Map())
  const k=closed+'/'+boost+'/'+fast.join()+(slick.length?'/'+grip+'/'+slick.join():'')
  let route=maps.get(k)
  if(!route){
    route=compile(area,closed,boost,fast,slick,grip)
    if(maps.size>=24)maps.delete(maps.keys().next().value)
    maps.set(k,route)
  }
  return route
}
export function plain(g){
  return network(g.area,g.closed,FAST,[],g.slick,slickRate(g))
}
export function boosted(g,lane,extra=g.reserve?.lane){
  const fast=extra?[...new Set([...lane,...extra])]:lane
  return network(g.area,g.closed,g.boost,fast,g.slick,slickRate(g))
}
export function routes(g){
  const map=city(g)
  let games=stamp.get(map)
  if(!games)stamp.set(map,games=new WeakMap())
  let ref=games.get(g)
  if(!ref||ref.closed!==g.closed||ref.slick!==g.slick||ref.grip!==g.perks.grip||ref.lane!==g.lane||ref.reserve!==g.reserve||ref.boost!==g.boost){
    ref={closed:g.closed,slick:g.slick,grip:g.perks.grip,boost:g.boost,lane:g.lane,reserve:g.reserve,net:boosted(g,g.lane)}
    games.set(g,ref)
  }
  return ref.net
}
export function nearestKitchen(g,from){
  const net=plain(g)
  let best
  for(const to of g.diners){
    const lane=net.path(from,to)
    const length=lane.reduce((sum,id)=>sum+net.edges[id].length,0)
    if(!best||length<best.length)best={from,to,length,lane}
  }
  return best
}
export function trace(g,from,to){
  const {points,edges}=city(g)
  if(!points[from]||!points[to]||from===to||!Number.isInteger(from)||!Number.isInteger(to))return null
  const track=plain(g).path(from,to),lane=[]
  let length=0,end=from
  for(const id of track){
    const e=edges[id]
    if(length+e.length>g.range)break
    end=other(e,end);lane.push(id);length+=e.length
  }
  return lane.length?{from,to:end,length,lane,truncated:end!==to}:null
}
function position(r,edge){
  const forward=edge.a===r.at
  along(edge.line,forward?r.progress:edge.length-r.progress,r)
  if(!forward)r.angle+=Math.PI
}
export function aim(r,goal,net){
  r.goal=goal
  if(r.edge<0)return
  const e=net.edges[r.edge],b=other(e,r.at)
  const here=net.distance(r.at,goal)+r.progress/net.rates[r.edge]
  const ahead=net.distance(b,goal)+(e.length-r.progress)/net.rates[r.edge]
  if(e.kind!=='cross'&&here+.01<ahead){
    r.at=b;r.progress=e.length-r.progress;position(r,e)
  }
}
export function remaining(r,net){
  if(r.edge<0)return net.distance(r.at,r.goal)
  const e=net.edges[r.edge]
  return (e.length-r.progress)/net.rates[r.edge]+net.distance(other(e,r.at),r.goal)
}
export {position}
