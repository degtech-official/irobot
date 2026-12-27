self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim()
  for(const name of await caches.keys())if(name.startsWith('classic-'))await caches.delete(name)
  const windows=await self.clients.matchAll({type:'window'})
  await self.registration.unregister()
  for(const client of windows)client.navigate(self.location.origin+'/').catch(()=>{})
})()))
