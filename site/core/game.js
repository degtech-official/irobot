import {city,district,sites,diners,start} from './city.js'
import {FAST,trace,plain,boosted,routes,other,aim,position,remaining} from './map.js'
import {chargeRate,winter} from './seasons.js'
import {conditions} from './weather.js'
import {HZ,PERIOD,rescueTime,missions,schedule,offers,region,days,linesAllowed,fleetAllowed} from './shifts.js'

export const LIMIT=8,PRICE=1000,COST=1500,PAY=135,SPEED=40.5,SLOTS=4,CASH=540
export const lossLimit=g=>g.mode?Math.min(LIMIT,missions[g.mode].total-missions[g.mode].target+1):LIMIT
export const full=g=>g.robots.length===sites.length*SLOTS
export const fee=g=>g.jobs.length*100
export const canKeep=g=>live(g)&&full(g)&&!g.reserve&&g.lane.length>0&&g.cash>=fee(g)
export const finished=g=>g.state==='lost'||g.state==='won'
export const won=g=>g.state==='won'
export const num=n=>'№'+String(n).padStart(3,'0')
export const vacancies=g=>city(g).addresses.length-g.orders.length
export const limit=g=>g.perks.cell?3:4
export const turboCount=g=>Math.floor(g.charge/limit(g))
export const lineup=(g,home)=>g.robots.filter(r=>r.home===home)
export const canBuild=(g,i)=>fleetAllowed(g)&&sites.includes(i)&&!g.bases.includes(i)
export const canAdd=(g,home)=>fleetAllowed(g)&&g.bases.includes(home)&&lineup(g,home).length<SLOTS
export const wet=g=>g.rain&&!g.perks.grip
export const weather=g=>wet(g)?.85:1
export const pace=g=>SPEED*(1+g.perks.motor*.12)
export const live=g=>g.state==='playing'

function robot(area,n,home){
  const {x,y}=district(area).points[home]
  return {n,home,x,y,angle:0,metres:0,at:home,edge:-1,progress:0,goal:home,mode:'idle',battery:100,wait:0,order:0,snag:0,boost:false,done:0}
}
function notice(g,kind,node=-1,n=0,value=0){
  if(g.events.length===22)g.events.shift()
  g.events.push({kind,node,n,value})
}
function setMode(r,goal,mode,net){
  r.mode=mode
  aim(r,goal,net)
}
function back(r,net){
  r.order=r.snag=0;r.boost=false
  setMode(r,r.home,'return',net)
}
export function buy(g,home){
  if(!live(g)||g.cash<PRICE||!canAdd(g,home))return false
  g.cash-=PRICE
  const r=robot(g.area,g.robots.length+1,home)
  g.robots.push(r)
  notice(g,'buy',home,r.n)
  dispatch(g,routes(g))
  return true
}
export function build(g,at){
  if(!live(g)||g.cash<COST||!canBuild(g,at))return false
  g.cash-=COST;g.bases.push(at)
  notice(g,'build',at)
  return true
}
export function transfer(g,n,home){
  const r=g.robots[n-1]
  if(!live(g)||!r||r.home===home||!canAdd(g,home))return false
  r.home=home
  if(!r.order)back(r,routes(g))
  notice(g,'transfer',home,n)
  return true
}
export function help(g,n,auto=false){
  const r=g.robots[n-1]
  if(!live(g)||!r||!r.wait)return false
  r.wait=0
  if(auto)g.strangers=(g.strangers||0)+1
  else g.rescues++
  notice(g,auto?'stranger':'help',-1,r.n)
  return true
}
export function turbo(g,id){
  const o=g.orders.find(o=>o.id===id)
  if(!live(g)||!o||o.boost||!turboCount(g))return false
  o.boost=true;g.charge-=limit(g);g.turbos++
  const r=g.robots[o.bot-1]
  if(r){
    r.boost=true;r.snag=0
    if(r.wait)help(g,r.n)
  }
  notice(g,'turbo',o.to,o.bot)
  dispatch(g,routes(g))
  return true
}
function reroute(g){
  const net=routes(g)
  for(const r of g.robots)if(r.edge>=0)aim(r,r.goal,net)
}
export function line(g,from,to,keep=false){
  if(!live(g)||!linesAllowed(g)||keep&&!canKeep(g))return false
  const t=trace(g,from,to)
  if(!t||t.lane.length===g.lane.length&&t.lane.every(e=>g.lane.includes(e)))return false
  if(keep){
    const cost=fee(g)
    g.reserve={from:g.from,to:g.to,lane:g.lane,until:g.time+HZ*PERIOD}
    g.cash-=cost;g.rent=(g.rent||0)+cost
    notice(g,'keep',g.to,0,cost)
  }
  g.lane=t.lane;g.from=t.from;g.to=t.to;g.lines++
  reroute(g)
  notice(g,'line',g.to,0,t.length)
  return true
}
export function unline(g){
  if(!live(g)||!linesAllowed(g)||!g.lane.length)return false
  g.lane=[];g.from=g.to=-1;reroute(g)
  return true
}
function dispatch(g,net){
  if(!g.orders.some(o=>!o.bot))return
  for(let turn=0;turn<2;turn++){
    for(const o of g.orders){
      if(o.bot||o.boost!==(turn===0))continue
      let best=Infinity,bot
      for(const r of g.robots){
        if(r.mode!=='idle')continue
        const score=net.distance(r.home,o.from)+net.distance(o.to,r.home)*.26
        if(score<best){best=score;bot=r}
      }
      if(!bot)return
      // A local courier about to dock can beat an immediate dispatch from across the district.
      if(best>480&&g.bases.length>1&&g.orders.length<g.robots.length){
        const speed=pace(g)*weather(g),rate=chargeRate(g)
        if(g.robots.some(r=>{
          if(r.home===bot.home||r.mode!=='return'&&r.mode!=='charge')return false
          const d=remaining(r,net),wait=d/speed+(100-r.battery+d*.031)/rate
          return wait<6.25&&net.distance(r.home,o.from)+net.distance(o.to,r.home)*.26+(wait+1.6)*speed*(o.boost?2.1:1)<best
        }))continue
      }
      o.bot=bot.n;bot.order=o.id;bot.boost=o.boost
      bot.snag=o.boost||g.perks.grip&&!winter(g)?0:o.snag
      setMode(bot,o.from,'pickup',net)
      notice(g,'dispatch',o.from,bot.n,o.id)
    }
  }
}
function fail(g,kind,node,from=node){
  g.misses[diners.indexOf(from)]++
  g.lost++;g.combo=0
  if(kind==='refused')g.refused++
  else g.late++
  notice(g,kind,node)
  if(g.lost>=lossLimit(g))g.state='lost'
}
function spawn(g,job){
  const {from,star,snag,district,ttl}=job
  const {districts,addresses}=city(g)
  let to=job.to
  const available=i=>!g.orders.some(o=>o.to===i)
  if(!available(to)){
    to=districts[district].find(available)
    if(to===undefined){
      let min=Infinity
      const net=routes(g)
      for(const i of addresses)if(available(i)&&net.distance(from,i)<min){to=i;min=net.distance(from,i)}
    }
    if(to===undefined){fail(g,'refused',from);return}
  }
  g.orders.push({id:++g.seq,from,to,ttl,left:ttl*HZ,bot:0,boost:false,star,snag})
  notice(g,'spawn',to,0,g.seq)
}
function arrive(g,r,net){
  if(r.mode==='return'){
    r.mode='charge';r.angle=0
    return
  }
  const i=g.orders.findIndex(o=>o.id===r.order),o=g.orders[i]
  if(r.mode==='pickup'){
    setMode(r,o.to,'drop',net)
    notice(g,'pickup',r.at,r.n,o.id)
    return
  }
  g.orders.splice(i,1)
  g.done++;r.done++;g.combo++;g.longest=Math.max(g.combo,g.longest)
  const hot=o.left>=o.ttl*HZ/2
  if(hot)g.hot++
  if(o.star)g.stars++
  const pay=PAY+(hot?60:0)+(o.star?PAY:0)+(g.combo%5===0?100:0)
  g.cash+=pay;g.earned+=pay
  const old=turboCount(g)
  g.charge=Math.min(limit(g)*2,g.charge+1)
  notice(g,o.star?'express':hot?'hot':'paid',r.at,r.n,pay)
  if(turboCount(g)>old)notice(g,'charged',r.at)
  if(g.combo%5===0)notice(g,'combo',r.at,0,g.combo)
  back(r,net)
}
const acceleration=r=>r.boost?2.1:1
export function eta(g,o,net=routes(g),r=g.robots[o.bot-1]){
  if(!r)return Infinity
  const dist=remaining(r,net)+(r.mode==='pickup'?net.distance(o.from,o.to):0)
  return r.wait/HZ+dist/(pace(g)*acceleration(r)*weather(g))
}
export function preview(g,from,to,keep=false){
  if(!linesAllowed(g))return null
  const t=trace(g,from,to)
  if(!t)return null
  const normal=plain(g),fast=boosted(g,t.lane,keep?g.lane:undefined)
  const speed=pace(g)*weather(g)
  const saving=(normal.distance(from,t.to)-fast.distance(from,t.to))/speed
  const shifts={}
  let saved=0,risk=0,earlier=0,later=0
  for(const o of g.orders){
    if(!o.bot)continue
    const copy={...g.robots[o.bot-1]}
    aim(copy,copy.goal,fast)
    const a=eta(g,o),b=eta(g,o,fast,copy),delta=a-b
    if(a*HZ>o.left&&b*HZ<=o.left)saved++
    if(a*HZ<=o.left&&b*HZ>o.left)risk++
    if(Math.abs(delta)<.3)continue
    shifts[o.id]=delta
    if(delta>0)earlier++
    else later++
  }
  return {...t,saving,shifts,saved,risk,earlier,later}
}
function move(g,r,net,speed){
  if(r.mode==='idle')return
  if(r.wait){
    if(r.wait===1)help(g,r.n,true)
    else r.wait--
    return
  }
  if(r.mode==='charge'){
    r.battery=Math.min(100,r.battery+chargeRate(g)/HZ)
    if(r.battery===100)r.mode='idle'
    return
  }
  const {edges}=net
  if(r.snag&&--r.snag===0){
    if(r.edge>=0&&edges[r.edge].kind==='cross'){r.snag=1}
    else{r.wait=rescueTime(g)*HZ;notice(g,'stuck',-1,r.n);return}
  }
  if(travel(r,net,1/HZ,speed*acceleration(r),g))arrive(g,r,net)
}
function travel(r,net,dt,speed,ledger){
  while(dt>1e-8){
    if(r.edge<0){
      if(r.at===r.goal)return true
      r.edge=net.next(r.at,r.goal)
    }
    const e=net.edges[r.edge],rate=net.rates[r.edge],v=speed*rate,left=e.length-r.progress
    const d=Math.min(left,dt*v)
    r.metres=(r.metres??0)+d
    if(ledger){
      if(net.savings[r.edge])ledger.saved+=d*net.savings[r.edge]/speed
      r.battery=Math.max(0,r.battery-d*.031)
    }
    if(d<left){r.progress+=d;position(r,e);return false}
    dt-=left/v
    const end=r.at===e.a?e.line.at(-1):e.line[0]
    r.x=end.x;r.y=end.y
    r.angle=end.angle+(r.at===e.a?0:Math.PI)
    r.at=other(e,r.at);r.edge=-1;r.progress=0
    if(r.at===r.goal)return true
  }
  return false
}
// Sub-tick positions use the same turns and edge speeds as the simulation, without settling a stop.
export function sample(g,r,fraction,out={}){
  out.at=r.at;out.edge=r.edge;out.progress=r.progress;out.goal=r.goal
  out.x=r.x;out.y=r.y;out.angle=r.angle;out.metres=r.metres??0
  if(!fraction||r.wait||r.mode==='idle'||r.mode==='charge')return out
  const net=routes(g)
  if(r.snag===1&&(r.edge<0||net.edges[r.edge].kind!=='cross'))return out
  travel(out,net,fraction/HZ,pace(g)*weather(g)*acceleration(r))
  return out
}

function release(g){
  while(g.spawned<g.jobs.length&&g.jobs[g.spawned].at<=g.tick&&live(g))spawn(g,g.jobs[g.spawned++])
}
function begin(g){
  g.tick=g.spawned=0;g.state='playing'
  const {jobs,waves,rain,closed,stops}=schedule(g.seed,g.mode,g.day,g.area)
  g.span=jobs.reduce((end,o)=>Math.max(end,o.at/HZ+o.ttl),3*PERIOD)
  g.jobs=jobs;g.waves=waves;g.rain=rain;g.closed=closed
  g.slick=[];g.slickUntil=g.driftUntil=0
  g.diners=stops
  g.boost=FAST/weather(g)
  if(g.lane.includes(closed)){g.lane=[];g.from=g.to=-1}
  g.last={done:g.done,lost:g.lost,earned:g.earned,hot:g.hot}
  g.charge=Math.max(g.charge,limit(g))
  g.cards=[]
  reroute(g)
  release(g)
  dispatch(g,routes(g))
}
export function upgrade(g,name){
  if(g.state!=='break'||!g.cards.includes(name))return false
  g.perks[name]=(g.perks[name]||0)+1
  if(name==='range')g.range+=220
  if(name==='bank')g.cash+=1200
  if(name==='crew')g.lost=Math.max(0,g.lost-2)
  if(name==='cell')g.charge=Math.min(g.charge,limit(g)*2)
  if(name==='grip')for(const r of g.robots)r.wait=r.snag=0
  g.day++
  begin(g)
  return true
}
export function create(seed=Date.now(),mode=0,area=region(mode)){
  if(!Number.isInteger(mode)||mode<0||mode>=missions.length)throw RangeError('mode')
  if(!district(area)||mode&&area!==region(mode))throw RangeError('area')
  const m=missions[mode]
  const g={seed:seed>>>0,mode,area,time:0,day:1,done:0,lost:0,late:0,refused:0,cash:m?.cash??CASH,earned:0,seq:0,
    bases:[start],misses:diners.map(()=>0),orders:[],robots:Array.from({length:m?.robots??3},(_,i)=>robot(area,i+1,start)),events:[],
    lane:[],reserve:null,rent:0,from:-1,to:-1,range:m?.range??580,lines:0,saved:0,charge:4,turbos:0,hot:0,combo:0,longest:0,stars:0,rescues:0,strangers:0,perks:{motor:0}}
  begin(g)
  return g
}
export function step(g){
  if(!live(g))return
  g.time++;g.tick++
  const speed=pace(g)*weather(g)
  let net=routes(g)
  for(const r of g.robots)move(g,r,net,speed)
  for(let i=g.orders.length-1;i>=0;i--){
    const o=g.orders[i]
    if(--o.left>0)continue
    if(o.bot)back(g.robots[o.bot-1],net)
    g.orders.splice(i,1)
    fail(g,'late',o.to,o.from)
    if(!live(g))return
  }
  release(g)
  if(!live(g))return
  const incident=conditions(g,net),expired=g.reserve&&g.time>=g.reserve.until
  if(expired){g.reserve=null;notice(g,'expiry')}
  if(incident)notice(g,incident,-1,0,incident==='drift'?g.closed:g.slick[0]??-1)
  if(expired||incident){reroute(g);net=routes(g)}
  dispatch(g,net)
  if(g.spawned===g.jobs.length&&!g.orders.length){
    g.reserve=null
    if(g.mode&&g.day===days(g.mode))g.state=g.done>=missions[g.mode].target?'won':'lost'
    else {g.state='break';g.cards=offers(g)}
  }
}
