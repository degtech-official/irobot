import {diners,district} from './city.js'
import {month,demand,winter} from './seasons.js'
import {network} from './map.js'

export const HZ=30,PERIOD=30,DAY=3*PERIOD+48,RUSH=12,RESCUE=9
export const TIME_SCALE=4,ORDER_TIME=1.25
export const ticksPerSecond=speed=>HZ*speed/TIME_SCALE
export const secondsAt1x=ticks=>ticks*TIME_SCALE/HZ
export const missions=[null,
  {title:'Первая помощь',area:1,target:9,orders:[10],robots:4,
    tip:'Помогайте застрявшим курьерам. Сохраните турбо для домов со звездой, туда вовремя доедет только ускоренный робот.'},
  {title:'Дальняя линия',area:0,target:8,orders:[9],robots:4,range:1100,
    tip:'Соединяйте базу с кухней, откуда идут заказы. Переносите линию при смене спроса. На срочных адресах используйте турбо.'},
  {title:'Час пик',area:2,target:35,orders:[39],cash:13500,
    tip:'Откройте базы у дальних кухонь и купите на каждой по несколько роботов. Пустая база заказы не забирает.'},
  {title:'Две бухты',area:3,target:115,orders:[16,22,32,52],cash:3540,
    deadlines:[[19,12],[19,12],[17,11],[13,9]],
    tip:'Каждый день заказов больше. Открывайте базы ближе к новым кухням и выбирайте улучшения с учётом завтрашней погоды.'},
  {title:'Снежная смена',area:4,target:152,orders:[26,46,87],cash:7540,
    tip:'На доставку вдвое больше времени. Ищите пути в обход льда. Сугробы перекроют тротуары, а прохожие выручат застрявших курьеров.'}
]
for(const m of missions.slice(1))m.total=m.orders.reduce((a,b)=>a+b,0)
export const days=mode=>missions[mode]?.orders.length
export const linesAllowed=g=>g.mode!==1
export const fleetAllowed=g=>g.mode!==1&&g.mode!==2
export const region=mode=>missions[mode]?.area??0
export {demand}
export const rescueTime=g=>winter(g)?(g.perks.grip?2.5:4):RESCUE
export function forecast(mode,day,area=region(mode)){
  const count=missions[mode]?.orders[day-1]??demand(day)
  const cal=month(mode,day),ice=cal?.season==='winter'
  const kitchens=!mode?[2,3,3,4,5][day-1]??6:mode===3?6:Math.min(6,day+(mode===5?3:mode===2||mode===4?2:1))
  const rain=mode===4?day===4:!!cal?.rain
  const roadworks=mode===4&&day>=3||cal?.works
  const works=district(area).works
  const closed=roadworks?works[mode===4?day-3:Math.floor(day/12)%works.length]??-1:-1
  const [regular,express]=missions[mode]?.deadlines?.[day-1]??[19,RUSH]
  const factor=ORDER_TIME*(ice?2:1)
  return {count,kitchens,rain,closed,regular:regular*factor,express:express*factor,cal}
}
export const perks={
  range:['route','Длинная линия','Ещё 220 м для быстрой линии.'],
  motor:['speed','Новый привод','Все роботы ездят на 12% быстрее.'],
  bank:['wallet','Субсидия','Получите 1 200 ₽ сразу.'],
  charge:['flash','Быстрая зарядка','На базе роботы заряжаются втрое быстрее.'],
  cell:['turbo','Аккумулятор','Турбо за 3 доставки вместо 4.'],
  grip:['rain','Вездеход','Защита от дождя и бордюров. Лучше сцепление на льду и в лужах.'],
  crew:['star','Добрые соседи','Снимите две жалобы.']
}
function random(seed){
  let a=seed>>>0
  return n=>{
    a=(Math.imul(a,1664525)+1013904223)>>>0
    return Math.floor((a/4294967296)*n)
  }
}
export function offers(g){
  const roll=random(g.seed+g.day*314159)
  const list=['range','motor','bank']
  if(!g.perks.charge)list.push('charge')
  if(!g.perks.grip)list.push('grip')
  if(!g.perks.cell)list.push('cell')
  if(!g.mode&&g.lost>0)list.push('crew')
  const pick=()=>list.splice(roll(list.length),1)[0]
  return [pick(),pick(),pick()]
}
const feeds=[[0,1,0],[1,2,2],[3,2,0],[4,1,3],[5,2,0]]
// Local time, address in the restaurant's group, deadline, snag time, express.
const lessons=[null,[
  [8,[[0,0,13,2],[8,1,16],[17,2,9,0,true]]],
  [9,[[0,0,14,2],[7,1,16,3],[16,2,17]]],
  [8,[[0,3,10,0,true],[7,0,13,2],[13,1,16,4],[21,5,9,0,true]]]
],[
  [10,[[0,0,15],[5,1,17,3],[12,2,10,0,true]]],
  [11,[[0,0,16,3],[5,3,15],[13,1,16,4]]],
  [12,[[0,0,14],[5,1,9,0,true],[13,2,17,3]]]
]]
function lesson(mode,area){
  const {districts}=district(area),jobs=[],waves=[],stops=[]
  for(const [w,[from,orders]] of lessons[mode].entries()){
    const begin=w*PERIOD,index=diners.indexOf(from)
    if(!stops.includes(from))stops.push(from)
    waves.push({from,begin,n:orders.length,peak:orders.length})
    for(const [at,j,ttl,snag=0,star=false] of orders){
      jobs.push({at:(begin+at)*HZ,from,to:districts[index][j],star,snag:snag*HZ,district:index,ttl:ttl*ORDER_TIME})
    }
  }
  return {jobs,waves,stops,kitchens:stops.length,rain:false,closed:-1}
}
const port=[[0,1,2],[1,2,3],[3,4,0],[5,2,4]]
const frost=[[0,2,3],[4,3,1],[5,4,2]]
export function schedule(seed,mode,day,area=region(mode)){
  if(lessons[mode])return lesson(mode,area)
  const {count,kitchens,rain,closed,regular,express,cal}=forecast(mode,day,area)
  const ice=cal?.season==='winter'
  const roll=random(seed+Math.imul(day,982451653))
  const net=network(area,closed),{districts}=district(area)
  const jobs=[],waves=[],taken=new Set()
  for(let w=0;w<3;w++){
    const main=(mode===5?frost[day-1]:mode===4?port[day-1]:mode===3?[2,3,4]:feeds[(day-1)%feeds.length])[w]%kitchens
    const n=Math.floor((w+1)*count/3)-jobs.length
    const begin=w*PERIOD
    const counts=new Uint16Array(kitchens)
    for(let i=0;i<n;i++){
      const intro=!mode&&day===1&&w===0
      const index=mode===3&&i<6?(main+i)%kitchens:
        intro&&i===1?1:i===0||kitchens===2&&w!==2||roll(100)<(mode===3?52:day<=2?69:52)?main:roll(kitchens)
      counts[index]++
      const from=diners[index],district=index
      const pool=districts[index]
      const allowed=pool.filter(j=>net.distance(from,j)<=640&&!taken.has(j))
      let to=allowed[roll(allowed.length)]??pool[roll(pool.length)]
      if(intro)to=pool[[0,0,1,2][i]]
      taken.add(to)
      const at=intro?[0,2.4,8,18][i]:begin+(i<2?i*Math.min(2.1,11.75/(n-2)):(i-1)*23.5/(n-2))
      const star=i===n-1||n>=7&&i===2
      const snag=!intro&&!star&&roll(100)<(ice?43+cal.index*5:13)?(2+roll(5))*HZ:0
      jobs.push({at:Math.round(at*HZ),from,to,star,snag,district,ttl:star?express:regular})
    }
    const peak=Math.max(...counts)
    waves.push({from:diners[counts[main]===peak?main:counts.indexOf(peak)],n,peak,begin})
  }
  if(mode===3)for(const job of jobs)if(job.at<PERIOD*HZ)job.at+=2*HZ
  return {jobs,waves,rain,closed,kitchens,stops:diners.slice(0,kitchens)}
}
