const CACHE='xion-race-mobile-17';
const CORE=['index.html','manifest.webmanifest','icon.svg','game.js','three.js','postfx.js','xion-crew.css','GLTFLoader.js','RGBELoader.js','woodland.js',
 'scenery/aggregate.webp',
 'scenery/boughs.webp',
 'scenery/crowd.webp',
 'scenery/daylight.hdr',
 'scenery/daylight.webp',
 'scenery/evening.hdr',
 'scenery/evening.webp',
 'scenery/grit.webp',
 'scenery/meadow.webp',
 'scenery/stone.webp',
 'scenery/track.webp',
 'scenery/treeline.webp',
 'scenery/wear.webp',
 'scenery/woodland.glb']
 .map(file=>new URL(file,self.registration.scope).href);
const MODELS=['abandoned-hospital-building.glb','art-deco-skyscraper.glb','modern-apartment-building.glb'].map(file=>new URL(file,self.registration.scope).href);
async function saveGame(){
 const cache=await caches.open(CACHE);
 const missing=[];
 for(const url of CORE)if(!(await cache.match(url))?.ok)missing.push(new Request(url,{cache:'reload'}));
 if(missing.length)await cache.addAll(missing);
 return (await Promise.all(CORE.map(url=>cache.match(url)))).every(r=>r?.ok)
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 if(!await saveGame())throw Error('Incomplete offline files');
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('xion-race-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 if(event.data==='SAVE_GAME'&&event.ports[0])event.waitUntil(saveGame().then(async ok=>{if(!ok)return false;const cache=await caches.open(CACHE);await Promise.all(MODELS.map(async url=>{if(!(await cache.match(url))?.ok)await cache.add(url)}));return true}).catch(()=>false).then(ok=>event.ports[0].postMessage(ok)))
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);url.search='';url.hash='';
 const key=url.href===self.registration.scope?CORE[0]:url.href;
 if(!CORE.includes(key)&&!MODELS.includes(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const saved=await cache.match(key);
  if(saved)return saved;
  const response=await fetch(key);
  if(response.ok)await cache.put(key,response.clone()).catch(()=>{});
  return response
 })())
});
