import {diners,district} from './city.js'
import {network} from './map.js'

export const HZ=30,DAY=90,PERIOD=23,RUSH=12,RESCUE=9
export const TIME_SCALE=4
export const ticksPerSecond=speed=>HZ*speed/TIME_SCALE
export const secondsAt1x=ticks=>ticks*TIME_SCALE/HZ
export const missions=[null,
  {title:'Первая смена',area:0,target:12,orders:[14],tip:'Начните с линии от базы до булочной. Когда пойдут заказы из пиццерии, перенесите линию туда.'},
  {title:'Час пик',area:1,target:26,orders:[14,17],tip:'На второй день появится лапшичная. Постройте базу в Западном дворе и переведите туда часть парка.'},
  {title:'После дождя',area:0,target:60,orders:[17,22,25],tip:'Дождь замедляет роботов вне линии. На третий день дорожку у Ольховой закроют на ремонт.'},
  {title:'Ночной тариф',area:1,target:94,orders:[18,22,27,32],tip:'Следите за прогнозом. Сокращайте пробег до ресторанов и стройте базы рядом с новыми кухнями.'}
]
for(const m of missions.slice(1))m.total=m.orders.reduce((a,b)=>a+b,0)
export const region=mode=>missions[mode]?.area??0
export const demand=day=>[14,17,20,24,29,35,42][day-1]??Math.round(42*1.35**(day-7))
export function forecast(mode,day,area=region(mode)){
  const count=missions[mode]?.orders[day-1]??demand(day)
  const kitchens=Math.min(6,day+[1,1,1,2,2][mode])
  const rain=mode===3?day<=2:mode===4?day===2||day===4:!mode&&day%3===0
  const roadworks=mode>=3&&day===3||!mode&&day>=4&&day%2===0
  const closed=roadworks?district(area).works[day%4===2||mode===4?1:0]:-1
  return {count,kitchens,rain,closed}
}
export const perks={
  range:['route','Длинная линия','Ещё 220 м для быстрой линии.'],
  motor:['speed','Новый привод','Все роботы ездят на 12% быстрее.'],
  bank:['wallet','Субсидия','Получите 1 200 ₽ сразу.'],
  charge:['flash','Быстрая зарядка','На базе роботы заряжаются втрое быстрее.'],
  cell:['turbo','Аккумулятор','Турбо за 3 доставки вместо 4.'],
  grip:['rain','Вездеход','Дождь и бордюры больше не мешают курьерам.'],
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
const openers=[feeds[0],feeds[0],[1,0,1],[1,2,0],[0,2,1]]
export function schedule(seed,mode,day,area=region(mode)){
  const {count,kitchens,rain,closed}=forecast(mode,day,area)
  const roll=random(seed+Math.imul(day,982451653))
  const net=network(area,closed),{districts}=district(area)
  const jobs=[],waves=[],taken=new Set()
  for(let w=0;w<3;w++){
    const main=(day===1?openers[mode]:feeds[(day-1)%feeds.length])[w]%kitchens
    const n=Math.floor((w+1)*count/3)-jobs.length
    const begin=w*PERIOD
    const counts=new Uint16Array(kitchens)
    for(let i=0;i<n;i++){
      const intro=day===1&&w===0&&mode<2
      const index=intro&&i===1?1:i===0||kitchens===2&&w!==2||roll(100)<(day<=2?69:52)?main:roll(kitchens)
      counts[index]++
      const from=diners[index],district=index
      const pool=districts[index]
      const allowed=pool.filter(j=>net.distance(from,j)<=640&&!taken.has(j))
      let to=allowed[roll(allowed.length)]??pool[roll(pool.length)]
      if(intro)to=pool[[0,0,1,2][i]]
      taken.add(to)
      const at=intro?[0,1.8,6,14][i]:begin+(i<2?i*Math.min(1.6,9/(n-2)):(i-1)*18/(n-2))
      const star=i===n-1||n>=7&&i===2
      const snag=!intro&&!star&&roll(100)<13?(2+roll(5))*HZ:0
      jobs.push({at:Math.round(at*HZ),from,to,star,snag,district,ttl:star?RUSH:19})
    }
    const peak=Math.max(...counts)
    waves.push({from:diners[counts[main]===peak?main:counts.indexOf(peak)],n,peak,begin})
  }
  return {jobs,waves,rain,closed,kitchens}
}
