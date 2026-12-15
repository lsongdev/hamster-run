const CACHE='hamster-dash-v2';
const FILES=['./','./index.html','./style.css','./icon.svg','./manifest.webmanifest','./src/main.mjs?v=2','./src/world.mjs?v=2','./src/run.mjs?v=2','./src/audio.mjs?v=2','./vendor/three.module.min.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{await (await caches.open(CACHE)).addAll(FILES);await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('hamster-dash-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const r=await fetch(e.request);
      if(r.ok)await cache.put(e.request,r.clone());
      return r;
    }catch{
      return await cache.match(e.request)||(e.request.mode==='navigate'&&await cache.match('./'))||Response.error();
    }
  })());
});
