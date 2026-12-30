import {lang,t,fmt,ltr} from './text.js'
import {areas,diners,menus} from '../core/city.js'
import ru from './ru.js'

export const cityName=a=>a.id?a.city:t.cities[areas.findIndex(p=>p.city===a.city)]
export const mapLabel=name=>lang==='ar'&&/^-?\d+\.\d+, -?\d+\.\d+$/.test(name)?ltr(name):name
export const areaName=a=>a.id?mapLabel(a.name):t.districts[areas.findIndex(p=>p.city===a.city)]
export const shopName=n=>t.restaurants[n-diners[0]]

// Atlas addresses stay stable in saves and in the routing graph.
const latin=Object.fromEntries([...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'].map((c,i)=>
  [c,['a','b','v','g','d','e','yo','zh','z','i','y','k','l','m','n','o','p','r','s','t','u','f','kh','ts','ch','sh','shch','','y','','e','yu','ya'][i]]))
const roman=s=>s.replace(/[а-яё]/gi,c=>{
  const low=c.toLowerCase(),v=latin[low]
  return c===low?v:v.charAt(0).toUpperCase()+v.slice(1)
})
const types=['ул.','пр.','пер.','бульвар','набережная','магистраль']
function address(s){
  const special=ru.landmarks.indexOf(s)
  if(special>=0)return t.landmarks[special]
  const part=s.match(/^(Двор|База) (\d+)$/)
  if(part)return part[1]==='База'?t.base+' '+part[2]:fmt(t.yard,part[2])
  const road=s.replace('переулок','пер.')
  for(let i=0;i<types.length;i++){
    const type=types[i]
    if(road.startsWith(type+' ')||road.endsWith(' '+type))return fmt(t.roads[i],roman(road.replace(type,'').trim()))
  }
  return roman(s)
}

let active
const cache=new Map()
export function placeName(s){
  if(lang==='ru'||!s||!/[а-яё]/i.test(s))return s
  if(active!==lang||cache.size>2048){cache.clear();active=lang}
  if(cache.has(s))return cache.get(s)
  const kitchen=menus.indexOf(s)
  const value=kitchen>=0?t.restaurants[kitchen]:s.split(/(, | · )/).map(address).join('')
  cache.set(s,value)
  return value
}
