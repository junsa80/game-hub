const V='hub-v1.7.3';
const A=['./','index.html','app.js?v=1.7.3','hub.css?v=1.7.3','games.json?v=1.7.3','manifest.webmanifest','icon-192.png'];
const extra=['sfx/bgm.mp3','thumbs/hunt-now-v2.webp','thumbs/beauty-deck-v2.webp','thumbs/srpg-prototype.webp','thumbs/rune-territories.webp','thumbs/fantasy-eleven-cover-v1.webp'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(V);
 await c.addAll(A);
 await Promise.allSettled(extra.map(path=>c.add(path)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(
 keys.filter(x=>x.startsWith('hub-v')&&x!==V).map(x=>caches.delete(x))
)).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||u.pathname.includes('/play/')||req.headers.has('range'))return;
 const path=u.pathname.slice(new URL(self.registration.scope).pathname.length);
 if(!['','index.html','app.js','hub.css','games.json','icon-192.png','manifest.webmanifest','sfx/bgm.mp3'].includes(path)&&!path.startsWith('thumbs/'))return;
 const key=path===''||path==='index.html'?new URL('index.html',self.registration.scope).href:req;
 e.respondWith((async()=>{
  const cache=await caches.open(V);
  if(path.startsWith('thumbs/')&&/-v\d+\./.test(path)){
   const hit=await cache.match(key);if(hit)return hit;
  }
  try{
   const res=await fetch(req);
   if(res.ok)await cache.put(key,res.clone()).catch(()=>{});
   return res;
  }catch{return (await cache.match(key))||Response.error()}
 })());
});
