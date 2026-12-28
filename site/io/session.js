import {summary} from './atlas.js'
import {city,sites,diners,areas} from '../core/city.js'
import {missions,region,days,linesAllowed,fleetAllowed,perks,HZ,DAY,PERIOD,ORDER_TIME} from '../core/shifts.js'
import {winter,calendar} from '../core/seasons.js'
import {detour} from '../core/weather.js'
import {live,lossLimit,SLOTS} from '../core/game.js'
const KEY='irobot.v3'
const uint=n=>Number.isSafeInteger(n)&&n>=0
const deadline=t=>t>0&&typeof t==='number'&&uint(t*4)
const ids=(x,legal)=>Array.isArray(x)&&x.length<=legal.length&&x.length===new Set(x).size&&x.every(i=>uint(i)&&legal.includes(i))
export const slot=(mode,area)=>mode||'area:'+area
export function valid({game:g,speed},key){
  if(![1,2,4].includes(speed)||!g||!uint(g.mode)||g.mode>=missions.length||!uint(g.area)||!city(g))return false
  if(g.mode&&region(g.mode)!==g.area||slot(g.mode,g.area)!==key||!live(g)&&g.state!=='break')return false
  if(![g.time,g.day,g.tick,g.done,g.cash,g.lost,g.earned,g.charge,g.seq,g.combo,g.range,g.longest,g.stars,g.hot,g.seed,g.spawned,g.refused,g.late,g.turbos,g.lines,g.rescues].every(uint))return false
  if(!g.day||g.day>(days(g.mode)||Number.MAX_SAFE_INTEGER)||g.lost>=lossLimit(g)||g.tick>DAY*HZ||!Number.isFinite(g.boost)||!Number.isFinite(g.saved))return false
  if(!Array.isArray(g.misses)||g.misses.length!==diners.length||!g.misses.every(uint))return false
  if(!g.last||![g.last.done,g.last.lost,g.last.earned,g.last.hot].every(uint))return false
  const {points,edges,addresses,works}=city(g)
  if(!ids(g.bases,sites)||!ids(g.diners,diners)||!g.bases.length||!g.diners.length)return false
  if(!uint(g.strangers??0)||!uint(g.driftUntil??0)||!uint(g.slickUntil??0))return false
  if(g.driftUntil){
    const e=edges[g.closed]
    if(!winter(g)||!uint(g.closed)||e?.kind!=='walk'||g.driftUntil<=g.tick||g.driftUntil>g.tick+HZ*PERIOD||
      g.robots.some(r=>r.edge===g.closed)||!Number.isFinite(detour(g.area,e)))return false
  }else if(![-1,...works].includes(g.closed))return false
  if(!Array.isArray(g.slick)||g.slick.length>18||!!g.slick.length!==!!g.slickUntil)return false
  if(g.slickUntil){
    const cal=calendar(g)
    if(!cal?.snow&&!cal?.puddles||g.slickUntil<=g.tick||g.slickUntil>g.tick+HZ*PERIOD||
      new Set(g.slick).size!==g.slick.length||g.slick.some(id=>!uint(id)||id===g.closed||edges[id]?.kind!=='walk'))return false
  }
  const track=({lane,from,to})=>{
    if(!Array.isArray(lane)||lane.length>edges.length||!uint(from)||!uint(to)||!points[from])return false
    for(const id of lane){
      const e=edges[id]
      if(!uint(id)||id===g.closed&&!g.driftUntil||!e||e.a!==from&&e.b!==from)return false
      from=e.a===from?e.b:e.a
    }
    return from===to
  }
  if(!Array.isArray(g.lane)||g.lane.length&&!track(g)||!uint(g.rent??0))return false
  if(g.reserve&&(!track(g.reserve)||!uint(g.reserve.until)||g.reserve.until<=g.time||g.reserve.until-g.time>HZ*PERIOD))return false
  if(!Array.isArray(g.robots)||!g.robots.length||g.robots.length>g.bases.length*SLOTS||!g.robots.every((r,i)=>r.n===i+1&&g.bases.includes(r.home)&&
      ['charge','idle','pickup','drop','return'].includes(r.mode)&&uint(r.at)&&points[r.at]&&uint(r.goal)&&points[r.goal]&&
      (r.edge===-1||uint(r.edge)&&edges[r.edge]&&[edges[r.edge].a,edges[r.edge].b].includes(r.at)&&r.progress>=0&&r.progress<edges[r.edge].length)&&
      [r.x,r.y,r.angle,r.battery,r.progress,r.metres??0].every(Number.isFinite)&&(r.metres??0)>=0&&[r.order,r.done,r.wait,r.snag].every(uint)&&!!r.order===(r.mode==='pickup'||r.mode==='drop')))return false
  if(!linesAllowed(g)&&(g.lane.length||g.lines||g.reserve)||!fleetAllowed(g)&&(g.bases.length!==1||g.bases[0]!==0||g.robots.length!==missions[g.mode].robots))return false
  if(!Array.isArray(g.orders)||!g.orders.every(o=>uint(o.id)&&o.id&&deadline(o.left)&&deadline(o.ttl)&&o.left<=o.ttl*HZ&&uint(o.snag)&&addresses.includes(o.to)&&g.diners.includes(o.from)&&uint(o.bot)&&(!o.bot||g.robots[o.bot-1]?.order===o.id)))return false
  if(!g.robots.every(r=>!r.order||g.orders.some(o=>o.id===r.order&&o.bot===r.n)))return false
  if(!Array.isArray(g.waves)||g.waves.length!==3||!g.waves.every(w=>g.diners.includes(w.from)&&uint(w.begin)&&uint(w.n)&&uint(w.peak)&&w.peak<=w.n))return false
  if(!Array.isArray(g.jobs)||!g.jobs.length||g.spawned>g.jobs.length||!g.jobs.every(o=>g.diners.includes(o.from)&&addresses.includes(o.to)&&uint(o.district)&&diners[o.district]===o.from&&uint(o.at)&&uint(o.snag)&&deadline(o.ttl)))return false
  if(!uint(g.perks?.motor)||!Object.entries(g.perks).every(([k,v])=>Object.hasOwn(perks,k)&&uint(v)))return false
  return Array.isArray(g.cards)&&g.cards.every(k=>typeof k==='string'&&Object.hasOwn(perks,k))&&g.cards.length===(live(g)?0:3)
}
function resume(g){
  if(g.waves?.[1]?.begin===23){
    const scale=PERIOD/23
    g.tick=Math.round(g.tick*scale)
    for(const w of g.waves)w.begin=Math.round(w.begin*scale)
    for(const job of g.jobs){
      job.at=Math.round(job.at*scale);job.ttl*=ORDER_TIME
    }
    for(const o of g.orders){o.ttl*=ORDER_TIME;o.left*=ORDER_TIME}
    g.span=g.jobs.reduce((end,o)=>Math.max(end,o.at/HZ+o.ttl),3*PERIOD)
  }
  g.slick??=[];g.slickUntil??=0;g.driftUntil??=0;g.strangers??=0
  g.events=[]
}
export function load(){
  const profile={campaign:2,mode:1,area:0,runs:{},won:{},records:Object.fromEntries(areas.map((a,i)=>[i,0])),places:[],sound:true,music:42,effects:76}
  try{
    const p=JSON.parse(localStorage.getItem(KEY))
    if(!p)return profile
    if(uint(p.mode)&&p.mode<missions.length)profile.mode=p.mode
    if(Array.isArray(p.places))for(const item of p.places){
      const place=summary(item)
      if(!place||profile.places.some(q=>q.id===place.id))continue
      const {id}=place
      profile.places.push(place)
      profile.records[id]=uint(p.records?.[id])?p.records[id]:0
    }
    profile.area=uint(p.area)&&p.area<areas.length||profile.places.some(q=>q.id===p.area)?p.area:0
    profile.sound=p.sound!==false
    for(const k of ['music','effects'])if(uint(p[k])&&p[k]<=100)profile[k]=p[k]
    for(const a of areas.keys())if(uint(p.records?.[a]))profile.records[a]=p.records[a]
    if(p.campaign===profile.campaign)for(let i=1;i<missions.length;i++)if(uint(p.won?.[i]))profile.won[i]=p.won[i]
    for(const r of Object.values(p.runs??{})){
      try{
        const g=r?.game
        if(!g||!uint(g.area)||!uint(g.mode)||g.mode&&p.campaign!==profile.campaign)continue
        const k=slot(g.mode,g.area)
        resume(g)
        if(!g.mode&&g.area>=areas.length){
          if(!profile.places.some(q=>q.id===g.area)||![g.day,g.done,g.cash].every(uint))continue
        }else if(!valid(r,k))continue
        if(!r.seen||typeof r.seen!=='object')r.seen={}
        profile.runs[k]=r
      }catch{}
    }
  }catch{}
  return profile
}
export function save(profile){
  try{localStorage.setItem(KEY,JSON.stringify(profile));return true}catch{return false}
}
export function connect(){
  const sw=navigator.serviceWorker,build=document.documentElement.dataset.release
  sw?.addEventListener('message',e=>{
    if(e.data==='release')e.ports[0]?.postMessage(build)
  })
  let reg
  async function check(){
    if(document.hidden||!navigator.onLine)return
    try{
      if(sw){
        if(reg)await reg.update()
        else reg=await sw.register('./sw.js',{updateViaCache:'none'})
      }else{
        const r=await fetch('./site-version.json',{cache:'no-store'})
        const {version,commit}=await r.json()
        if(version&&(commit?version+'-'+commit:version)!==build)location.reload()
      }
    }catch{}
  }
  check()
  addEventListener('online',check)
  addEventListener('pageshow',e=>{if(e.persisted)check()})
  document.addEventListener('visibilitychange',check)
  setInterval(check,45000)
}
