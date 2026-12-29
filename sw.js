// Offline copy. Always asks the server first; the saved copy is only for when there is no connection.
// Nothing here needs changing when you update the app or add pieces.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const c=await caches.open('violon');
    try{const a=await fetch(r.mode==='navigate'?r.url:r,{cache:'no-cache'});if(a.ok)e.waitUntil(c.put(r,a.clone()));return a}
    catch(x){return await c.match(r,{ignoreSearch:true})||Response.error()}
  })());
});
