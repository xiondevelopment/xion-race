const CACHE='xion-race-graphics-5';
const CORE=['./index.html','./manifest.webmanifest','./icon.svg','./game.js','./three.js','./xion-crew.css'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(CORE.map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('xion-race-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin)return;
 const nav=req.mode==='navigate';
 const resource=nav?'./index.html':req;
 const mapLoad=nav?url.searchParams.has('map'):req.referrer&&new URL(req.referrer).searchParams.has('map');
 const refresh=async()=>{
  const response=await fetch(req);
  if(response.ok||response.type==='opaque')await (await caches.open(CACHE)).put(resource,response.clone()).catch(()=>{});
  return response
 };
 if(mapLoad||url.pathname.endsWith('/three.js')){
  const saved=caches.match(resource);
  if(mapLoad)event.waitUntil(saved.then(hit=>hit&&refresh()).catch(()=>{}));
  event.respondWith(saved.then(hit=>hit||refresh()))
 }else event.respondWith(refresh().catch(()=>caches.match(resource)))
});
