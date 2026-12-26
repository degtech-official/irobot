const KEY='irobot.v1'
export function load(){
  try{
    const v=JSON.parse(localStorage.getItem(KEY))
    if(v?.game?.robots?.length&&Array.isArray(v.game.orders)&&[1,2,4].includes(v.speed))return v
  }catch{}
}
export function save(game,speed,paused,best){
  try{localStorage.setItem(KEY,JSON.stringify({game,speed,paused,best}))}catch{}
}
export function connect(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
