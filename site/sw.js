const CACHE='irobot-0.3.1'
const files=[
  './','./index.html','./style.css','./ui/hud.css','./ui/panels.css',
  './assets/icon.svg','./assets/wordmark.svg','./assets/rover.webp','./assets/GolosText.ttf','./assets/streets.svg',
  './atlas/primorsky.js','./atlas/kurchatov.js','./atlas/walks.js',
  './core/city.js','./core/shifts.js','./core/map.js','./core/game.js',
  './graphics/ambient.js','./graphics/blocks.js','./graphics/layout.js','./graphics/paint.js','./graphics/town.js',
  './graphics/symbols.js','./graphics/tracks.js','./graphics/view.js','./graphics/worker.js',
  './io/feedback.js','./io/session.js','./ui/app.js','./ui/pointer.js','./ui/hud.js','./ui/panels.js'
]
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE)
  await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('irobot-')&&name!==CACHE)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(u.origin!==location.origin||e.request.method!=='GET'||u.pathname.startsWith('/classic/'))return
  const key=e.request.mode==='navigate'&&['/','/index.html'].includes(u.pathname)?'./':e.request
  e.respondWith(caches.open(CACHE).then(async c=>await c.match(key)||fetch(e.request)))
})
