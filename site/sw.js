const BUILD='0.8.0'
const CACHE='irobot-'+BUILD
const files=[
  './assets/iRobotArabic.woff2','./assets/iRobotDevanagari.woff2','./assets/iRobotJP.woff2','./assets/iRobotSC.woff2','./i18n/font.js','./i18n/fonts.css',
  './privacy/content.js','./privacy/page.js',
  './assets/wordmark-latin.svg','./i18n/ar.js','./i18n/de.js','./i18n/en.js','./i18n/es.js','./i18n/fr.js','./i18n/hi.js',
  './i18n/it.js','./i18n/ja.js','./i18n/layout.css','./i18n/menu.css','./i18n/menu.js','./i18n/page.js','./i18n/places.js','./i18n/ru.js','./i18n/text.js','./i18n/zh.js',
  './','./index.html','./privacy/index.html','./style.css','./ui/hud.css','./ui/panels.css','./ui/explore.css',
  './assets/icon.svg','./assets/wordmark.svg','./assets/rover.webp','./assets/GolosText.ttf','./assets/streets.svg','./assets/garland.svg',
  './atlas/climate.bin','./atlas/climate-low.bin','./atlas/primorsky.js','./atlas/kurchatov.js','./atlas/walks.js','./atlas/arbat.js','./atlas/vladivostok.js','./atlas/novosibirsk.js','./atlas/campaign.js',
  './geo/tiles.js','./geo/geometry.js','./geo/stitch.js','./geo/land.js','./geo/sidewalks.js','./geo/places.js','./geo/plan.js','./geo/district.js','./geo/worker.js',
  './core/city.js','./core/seasons.js','./core/weather.js','./core/shifts.js','./core/map.js','./core/game.js',
  './graphics/ambient.js','./graphics/scenery.js','./graphics/hazards.js','./graphics/blocks.js','./graphics/couriers.js','./graphics/rover.js','./graphics/layout.js','./graphics/labels.js','./graphics/paint.js','./graphics/town.js','./graphics/roads.js',
  './graphics/sidewalk.js','./graphics/joints.js','./graphics/people.js','./graphics/companions.js','./graphics/cycling.js','./graphics/wardrobe.js','./graphics/shore.js','./graphics/projection.js','./graphics/symbols.js','./graphics/tracks.js','./graphics/street.js','./graphics/vehicles.js','./graphics/visits.js','./graphics/view.js','./graphics/worker.js',
  './io/climate.js','./io/atlas.js','./io/world.js','./ui/explore.js','./graphics/preview.js',
  './assets/sound/december.mp3','./assets/sound/morning.mp3','./assets/sound/rush.mp3','./assets/sound/harbor.mp3',
  './assets/sound/street.mp3','./assets/sound/rain.mp3','./assets/sound/drive.mp3','./assets/sound/foley.wav',
  './io/score.js','./io/cues.js','./io/feedback.js','./io/session.js','./ui/app.js','./ui/pointer.js','./ui/hud.js','./ui/panels.js'
]
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE)
  await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
  await self.skipWaiting()
})()))
function current(client){
  return new Promise(resolve=>{
    const channel=new MessageChannel()
    const timer=setTimeout(()=>done(false),600)
    function done(ok){clearTimeout(timer);channel.port1.close();resolve(ok)}
    channel.port1.onmessage=e=>done(e.data===BUILD)
    client.postMessage('release',[channel.port2])
  })
}
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const stale=(await caches.keys()).filter(n=>n.startsWith('irobot-')&&n!==CACHE)
  await self.clients.claim()
  await Promise.all(stale.map(name=>caches.delete(name)))
  if(!stale.length)return
  const windows=await self.clients.matchAll({type:'window'})
  await Promise.all(windows.map(async client=>{
    const path=new URL(client.url).pathname
    if((path==='/'||path==='/index.html')&&!await current(client)){
      client.navigate(client.url).catch(()=>{})
    }
  }))
})()))
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url)
  if(u.origin!==location.origin||req.method!=='GET'||u.pathname==='/site-version.json'||u.pathname.startsWith('/maps/'))return
  if(u.pathname.startsWith('/assets/sound/')||u.pathname.startsWith('/atlas/climate')){
    e.respondWith(caches.open(CACHE).then(async cache=>await cache.match(req)||fetch(req)))
    return
  }
  const key=req.mode!=='navigate'?req:['/','/index.html'].includes(u.pathname)?'./':
    ['/privacy','/privacy/'].includes(u.pathname)?'./privacy/index.html':req
  e.respondWith(fetch(req,{cache:'no-cache'}).catch(async()=>{
    const cache=await caches.open(CACHE)
    return await cache.match(key)||Response.error()
  }))
})
