import {N,points,distance,path,diners,start,id} from './map.js'
export const DAY=132, LIMIT=8, PRICE=1000, COST=3000, PAY=135, SPEED=48, TIMEOUT=34
export const missions=[null,
  {target:8,title:'Первая смена',tip:'Курьеры работают сами. Нажмите на робота со знаком «!», чтобы помочь ему.'},
  {target:20,title:'Пополнение',tip:'Купите ещё одного курьера. Пока одни заряжаются, другие забирают заказы.'},
  {target:35,title:'За рекой',tip:'Спрос растёт. Следите за дальними заказами и помогайте курьерам в пути.'},
  {target:55,title:'Час пик',tip:'Расширяйте парк заранее. К четвёртому дню город ждёт 26 заказов за смену.'}
]
export const demand=day=>[10,15,20,26,33,40,49][day-1]??Math.round(49*1.35**(day-7))
export const finished=g=>g.lost>=LIMIT||!!g.mode&&g.time>=g.mode*DAY
export const won=g=>!!g.mode&&finished(g)&&g.lost<LIMIT&&g.done>=missions[g.mode].target
export const vacancies=g=>N-g.diners.length-g.bases.length-g.orders.length
export const num=n=>'№'+String(n).padStart(3,'0')
function rand(g){
  g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0
  return g.seed/4294967296
}
function robot(n,home){
  return {n,home,at:home,...points[home],mode:'idle',via:[],progress:0,battery:100,wait:0,order:0}
}
function notice(g,text,node=-1,kind='info'){
  g.events.push({text,node,kind})
  if(g.events.length>8)g.events.shift()
}
export function free(g,i){
  return Number.isInteger(i)&&!!points[i]&&!g.bases.includes(i)&&!g.diners.includes(i)&&!g.orders.some(o=>o.to===i)
}
export const canBuild=(g,i)=>free(g,i)&&points.some((_,j)=>j!==i&&!diners.includes(j)&&!g.bases.includes(j))
export function buy(g,home){
  if(finished(g)||g.cash<PRICE||!g.bases.includes(home))return false
  g.cash-=PRICE
  const r=robot(g.robots.length+1,home)
  g.robots.push(r)
  notice(g,num(r.n)+' готов к работе',home)
  return true
}
export function build(g,at){
  if(finished(g)||g.cash<COST||!canBuild(g,at))return false
  g.cash-=COST;g.bases.push(at)
  notice(g,'База '+g.bases.length+' открыта',at)
  return true
}
function go(r,goal,mode){
  r.mode=mode
  if(r.progress>0){
    const b=r.via[0],a=r.at,d=distance(a,b)
    if(r.progress+distance(a,goal)<d-r.progress+distance(b,goal)){
      r.at=b;r.progress=d-r.progress;r.via=[a,...path(a,goal)]
    }else r.via=[b,...path(b,goal)]
  }else r.via=path(r.at,goal)
}
export function transfer(g,n,home){
  const r=g.robots[n-1]
  if(finished(g)||!r||!g.bases.includes(home)||r.home===home)return false
  r.home=home
  if(!r.order)go(r,home,'return')
  notice(g,num(n)+' → База '+(1+g.bases.indexOf(home)),home)
  return true
}
export function help(g,n,auto=false){
  const r=g.robots[n-1]
  if(finished(g)||!r||r.wait<=0)return false
  r.wait=0;notice(g,auto?'Прохожий помог '+num(n):num(n)+' снова в пути')
  return true
}
function addOrder(g,from,to){
  g.orders.push({id:++g.seq,from,to,left:TIMEOUT,bot:0})
  g.spawned++
}
function generate(g){
  const cols=g.day<2?6:8,from=g.diners[Math.floor(rand(g)*g.diners.length)]
  for(let trial=0;trial<2;trial++){
    const choices=[]
    for(let i=0;i<N;i++)if(i%8<cols&&free(g,i)&&(trial||distance(from,i)<=590))choices.push(i)
    if(choices.length){
      addOrder(g,from,choices[Math.floor(rand(g)*choices.length)])
      return
    }
  }
  g.spawned++;g.refused++;g.lost++
  notice(g,'Нет свободных адресов. Заказ отклонён',-1,'refused')
}
function dispatch(g){
  for(const o of g.orders){
    if(o.bot)continue
    let best=Infinity,bot
    for(const r of g.robots){
      if(r.mode!=='idle')continue
      const d=distance(r.home,o.from)+distance(o.to,r.home)*.36
      if(d<best){best=d;bot=r}
    }
    if(!bot)return
    o.bot=bot.n;bot.order=o.id;bot.snag=rand(g)<.12?1.5+rand(g)*6:0
    go(bot,o.from,'pickup')
  }
}
function arrive(g,r){
  if(r.mode==='return'){
    r.mode='charge'
    return
  }
  const i=g.orders.findIndex(o=>o.id===r.order),o=g.orders[i]
  if(r.mode==='pickup'){
    go(r,o.to,'drop')
    return
  }
  g.orders.splice(i,1)
  g.cash+=PAY;g.done++;r.order=r.snag=0
  notice(g,'+'+PAY+' ₽',r.at,'paid')
  go(r,r.home,'return')
}
function move(g,r,dt){
  if(r.wait>0){
    if(r.wait<=dt)help(g,r.n,true)
    else r.wait-=dt
    return
  }
  if(r.mode==='idle')return
  if(r.mode==='charge'){
    r.battery=Math.min(100,r.battery+11*dt)
    if(r.battery===100)r.mode='idle'
    return
  }
  if(r.snag>0){
    r.snag-=dt
    if(r.snag<=0){
      r.wait=9+rand(g)*9
      notice(g,num(r.n)+' застрял! Нажмите на робота',-1,'stuck')
      return
    }
  }
  if(!r.via.length){arrive(g,r);return}
  const i=r.via[0],a=points[r.at],b=points[i],len=distance(r.at,i)
  r.battery=Math.max(0,r.battery-dt*1.95)
  r.progress+=dt*SPEED
  if(r.progress>=len){
    r.at=r.via.shift();r.progress=0;r.x=b.x;r.y=b.y
    if(!r.via.length)arrive(g,r)
  }else{
    const k=r.progress/len
    r.x=a.x+(b.x-a.x)*k;r.y=a.y+(b.y-a.y)*k
  }
}
export function create(seed=Date.now(),mode=0){
  if(!Number.isInteger(mode)||mode<0||mode>=missions.length)throw RangeError('mode')
  const g={seed:seed>>>0,mode,time:0,day:1,spawned:0,done:0,lost:0,refused:0,cash:4500,
    bases:[start],diners:diners.slice(0,2),orders:[],seq:0,robots:[1,2,3].map(n=>robot(n,start)),events:[]}
  addOrder(g,diners[0],id(1,3))
  addOrder(g,diners[1],id(6,1))
  addOrder(g,diners[0],id(3,0))
  dispatch(g)
  for(const [i,s] of [8.6,6.6,2.1].entries()){
    const r=g.robots[i];r.snag=0
    for(let t=0;t<Math.round(s*30);t++)move(g,r,1/30)
  }
  g.robots[1].snag=6+rand(g)*4
  return g
}
export function step(g,dt){
  if(finished(g))return
  g.time+=dt
  const elapsed=g.time-(g.day-1)*DAY
  if(g.mode&&g.time>=g.mode*DAY-1e-8)g.time=g.mode*DAY
  else if(elapsed>=DAY){
    g.day++;g.spawned=0
    const node=diners.find(i=>free(g,i))
    if(node!==undefined){
      g.diners.push(node)
      notice(g,'День '+g.day+' · Новый ресторан',node,'opened')
    }else notice(g,'День '+g.day+' · Спрос растёт')
  }
  const count=demand(g.day)
  if(g.spawned<count&&(g.time-(g.day-1)*DAY)>=DAY*(g.day===1?(g.spawned-2)/8:g.spawned/count))generate(g)
  if(g.lost>=LIMIT)return
  for(let i=g.orders.length-1;i>=0;i--){
    const o=g.orders[i]
    if((o.left-=dt)>0)continue
    if(o.bot){
      const r=g.robots[o.bot-1]
      r.order=r.snag=0;go(r,r.home,'return')
    }
    g.orders.splice(i,1);g.lost++
    notice(g,'Клиент не дождался заказа',o.to,'late')
    if(g.lost>=LIMIT)return
  }
  dispatch(g)
  for(const r of g.robots)move(g,r,dt)
}
