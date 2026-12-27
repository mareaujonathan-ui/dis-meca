// Garde l'application sur le téléphone et reçoit les captures partagées depuis un site constructeur
const V='dis-meca-10',PAGE=['./','index.html','ia.js','guide.json','manifest.webmanifest','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(PAGE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dis-meca-')&&n!==V&&n!=='dis-meca-partage').map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  if(e.request.method==='POST'&&u.pathname.endsWith('/partage')){
    e.respondWith((async()=>{const f=(await e.request.formData()).get('doc');
      if(f&&f.size)await(await caches.open('dis-meca-partage')).put('doc',new Response(f,{headers:{'content-type':f.type}}));
      return Response.redirect('./?partage=1',303)})());return}
  if(e.request.method==='GET')e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
