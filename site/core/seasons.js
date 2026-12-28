const months=['Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь','Январь','Февраль','Март','Апрель','Май']
const seasons=['summer','autumn','winter','spring']
const year=months.map((name,i)=>({
  name,season:seasons[Math.floor(i/3)],index:i%3,holiday:i===6,
  rain:i===3||i===5,works:i===4
}))

export const month=(mode,day)=>mode===0?year[(day-1)%12]:mode===5?year[day+5]:undefined
export const calendar=g=>month(g.mode,g.day)
export const winter=g=>calendar(g)?.season==='winter'
export const chargeRate=g=>(g.perks.charge?36:12)*(calendar(g)?.season==='summer'?1.25:1)
export const slickRate=g=>winter(g)?(g.perks.grip?.72:.42):(g.perks.grip?.91:.68)
export const demand=day=>[14,17,20,24,30,38,53,67,81,91,105,121][day-1]??Math.min(900,Math.round(121*1.17**(day-12)))
