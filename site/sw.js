const CACHE='irobot-0.2.1'
const files=['./','./index.html','./style.css','./assets/icon.svg','./assets/wordmark.svg','./assets/rover.webp','./assets/GolosText.ttf','./core/map.js','./core/game.js','./graphics/town.js','./graphics/view.js','./io/session.js','./ui/app.js','./ui/pointer.js']
files.push('./assets/streets.svg')
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('irobot-')&&name!==CACHE)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(u.origin!==location.origin||e.request.method!=='GET')return
  const key=e.request.mode==='navigate'&&['/','/index.html'].includes(u.pathname)?'./':e.request
  e.respondWith(caches.open(CACHE).then(async c=>await c.match(key)||fetch(e.request)))
})
