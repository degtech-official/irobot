import {missions,finished} from '../core/game.js'
const KEY='irobot.v2'
const valid=v=>v?.game?.robots?.length&&Array.isArray(v.game.orders)&&[1,2,4].includes(v.speed)
export function load(){
  const profile={mode:1,runs:{},won:{},best:0}
  try{
    const p=JSON.parse(localStorage.getItem(KEY))
    if(p?.runs&&p.won&&Number.isInteger(p.mode)&&p.mode>=0&&p.mode<missions.length){
      for(const [id,r] of Object.entries(p.runs))if(!valid(r)||r.game.mode!==+id||finished(r.game))delete p.runs[id]
      return p
    }
    const v=JSON.parse(localStorage.getItem('irobot.v1'))
    if(valid(v)&&!finished(v.game)){
      Object.assign(v.game,{mode:0,refused:0,legacy:true,events:[]})
      profile.runs[0]=v;profile.mode=0
    }
  }catch{}
  return profile
}
export function save(profile){
  try{localStorage.setItem(KEY,JSON.stringify(profile));return true}catch{return false}
}
export function connect(){
  if(!('serviceWorker' in navigator))return
  const sw=navigator.serviceWorker
  sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)reg.update().catch(()=>{})
    })
  }).catch(()=>{})
}
