import data from '../atlas/walks.js'
import campaign from '../atlas/campaign.js'

export const W=1440,H=784
export const sites=[0,1,2,3,4,5,6,7],start=sites[0],diners=[8,9,10,11,12,13]
export const menus=['Булочная','Пиццерия','Лапшичная','Кофейня','Кондитерская','Бургерная']
export const areas=[
  {name:'Приморский',city:'Санкт-Петербург',landmark:'Озеро Долгое',lat:60.01616,lon:30.25788,
    bases:['Ольховая','Комендантский','Долгоозёрная','Сквер','Озеро','Западная','У пруда','Южный двор']},
  {name:'Курчатовский',city:'Челябинск',landmark:'Комсомольский проспект',lat:55.19217,lon:61.3328,
    bases:['Молодогвардейцев','Комсомольский','Ворошилова','Школа','Западный двор','Восток','Парк','Победы']},
  {name:'Арбат',label:'Арбат',city:'Москва',landmark:'Новый Арбат',lat:55.75,lon:37.587,
    bases:['Спасопесковский','Староконюшенный','Новый Арбат','Сивцев Вражек','Кривоарбатский','Смоленская площадь','Арбат','Новопесковский']},
  {name:'Центр',label:'Центр',city:'Владивосток',landmark:'Золотой Рог',lat:43.116,lon:131.8825,
    bases:['Алеутская','Тигровая','Океанский','Семёновская','Корабельная','Вокзал','Набережная','Суханова']},
  {name:'Площадь Ленина',label:'Площадь Ленина',city:'Новосибирск',landmark:'Красный проспект',lat:55.03045,lon:82.92072,
    bases:['Красный проспект','Депутатская','Урицкого','Вокзальная магистраль','Серебренниковская','Советская','Ядринцевская','Орджоникидзе']}
]
export const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function measure(line){
  let length=0
  for(let j=0;j<line.length;j++){
    const p=line[j],a=line[j-1]||p,b=line[j+1]||p
    length+=len(a,p)
    p.s=length;p.angle=Math.atan2(b.y-a.y,b.x-a.x)
  }
  return length
}
export function along(line,s,out={}){
  let i=0,j=line.length-1
  while(i+1<j){
    const mid=(i+j)>>1
    if(line[mid].s<=s)i=mid
    else j=mid
  }
  const a=line[i],b=line[j],t=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s)))
  out.x=a.x+(b.x-a.x)*t;out.y=a.y+(b.y-a.y)*t
  const d=b.angle-a.angle
  out.angle=a.angle+t*(d>Math.PI?d-2*Math.PI:d< -Math.PI?d+2*Math.PI:d)
  return out
}

function unpack({p,links,houses,works},meta){
  const {bases}=meta,points=[],addresses=[]
  for(let i=0;i<p.length;i+=2)points.push({x:p[i]/10,y:p[i+1]/10,links:[]})
  const edges=links.map(([a,b,cross,...path],id)=>{
    const line=[{x:points[a].x,y:points[a].y}]
    for(let i=0;i<path.length;i+=2)line.push({x:path[i]/10,y:path[i+1]/10})
    line.push({x:points[b].x,y:points[b].y})
    points[a].links.push({to:b,id})
    points[b].links.push({to:a,id})
    return {a,b,id,line,length:measure(line),kind:cross?'cross':'walk'}
  })
  for(const [i,name] of [...bases,...menus].entries())points[i].name=name
  const districts=houses.map(group=>group.map(name=>{
    const i=14+addresses.length
    points[i].name=name;addresses.push(i)
    return i
  }))
  return {...meta,points,edges,addresses,districts,works}
}
const atlas=data.concat(campaign).map((entry,i)=>unpack(entry,areas[i]))
let mounted
export function mount(source){
  if(mounted&&mounted.source===source)return mounted
  const {walks,meta}=source
  if(!Number.isSafeInteger(meta.id)||meta.id<atlas.length)throw RangeError('area')
  mounted={...unpack(walks,meta),source}
  return mounted
}
export const district=area=>Number.isInteger(area)&&area>=0&&area<atlas.length?atlas[area]:mounted&&area===mounted.id?mounted:undefined
export const city=g=>district(g.area)
export const areaName=a=>a.id?a.name:a.label||a.name+' район'
