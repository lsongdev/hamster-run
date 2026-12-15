const PREFIX='hamster-run-';
const CACHE=PREFIX+'v9';
const THREE_URL='https://lsong.org/scripts/three/0.160.1/three.module.min.js';
const FILES=['./','./index.html','./style.css?v=6','./icon.svg','./manifest.webmanifest?v=3','./icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./src/pwa.mjs?v=3','./src/main.mjs?v=6','./src/world.mjs?v=5','./src/run.mjs?v=2','./src/audio.mjs?v=6','./src/music.mjs?v=6','./src/camera.mjs?v=5',THREE_URL];
self.addEventListener('install',e=>e.waitUntil((async()=>{await (await caches.open(CACHE)).addAll(FILES);await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  // The shared Three.js module lives outside this worker's URL scope.
  const shared=url.href===THREE_URL;
  const local=url.origin===location.origin&&url.pathname.startsWith(new URL(self.registration.scope).pathname);
  if(e.request.method!=='GET'||(!local&&!shared))return;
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
