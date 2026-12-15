const CACHE='hamster-dash-v4';
const FILES=['./','./index.html','./style.css?v=3','./icon.svg','./manifest.webmanifest?v=3','./icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./src/pwa.mjs?v=3','./src/main.mjs?v=4','./src/world.mjs?v=2','./src/run.mjs?v=2','./src/audio.mjs?v=4','./src/music.mjs?v=4','./vendor/three.module.min.js'];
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
