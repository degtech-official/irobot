import {areas,district} from './city.js'

const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']
const seasons=['summer','autumn','winter','spring']
const year=first=>months.map((_,i)=>{
  const m=(i+first)%12
  return {m,name:months[m],season:seasons[Math.floor(i/3)],index:i%3,holiday:m===11,
    rain:i===3||i===5,works:i===4,snow:i>=6&&i<9,puddles:i>=9}
})
const north=year(5),south=year(11)
const seasonsAt=lat=>lat<0?south:north

const local=new WeakMap()
export function climateYear({climate:{temp,wet},lat}){
  const dry=wet.reduce((a,b)=>a+b,0)<10
  const mild=Math.min(...temp)>=10,hot=mild&&Math.max(...temp)>=22
  return seasonsAt(lat).map(({m,name,season,index,holiday},i)=>{
    const t=temp[m],water=wet[m]
    const snow=t<=0&&(water>=1||t<=-6)
    const rain=!snow&&water>=2&&(i===3||i===5||water>=3&&index===1||water>=4&&index===2)
    const thaw=t>0&&temp[(m+11)%12]<=0
    const puddles=!snow&&(thaw||season==='spring'&&water>=2||rain&&water>=3)
    const works=i===4&&!snow&&!rain
    const wear=t<3?'winter':t<11?'autumn':t<18?'spring':'summer'
    const style=snow?'winter':dry&&hot?'dry':hot?(water>=3?'tropical':'coast'):mild?'summer':
      season==='winter'?'city':season==='autumn'&&t>=18?'summer':season
    return {m,name,season,index,holiday,rain,works,snow,puddles,wear,style,
      temperature:t,beach:t>=21&&!rain}
  })
}
export function month(mode,day,area,place){
  if(mode!==0)return mode===5?north[day+5]:undefined
  const i=(day-1)%12
  if(!(area>=areas.length))return north[i]
  // Before the saved map is opened only its location is available to the menu.
  const city=district(area)??(place?.id===area?place:undefined)
  if(!city?.climate)return seasonsAt(city?.lat)[i]
  let values=local.get(city)
  if(!values)local.set(city,values=climateYear(city))
  return values[i]
}
export const calendar=(g,place)=>month(g.mode,g.day,g.area,place)
export const winter=g=>!!calendar(g)?.snow
export const chargeRate=g=>(g.perks.charge?36:12)*(calendar(g)?.season==='summer'?1.25:1)
export const slickRate=g=>winter(g)?(g.perks.grip?.72:.42):(g.perks.grip?.91:.68)
export const demand=day=>[14,17,20,24,30,38,53,67,81,91,105,121][day-1]??Math.min(900,Math.round(121*1.17**(day-12)))
