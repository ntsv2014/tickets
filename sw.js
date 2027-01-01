/* Service Worker. Die App startet immer sofort aus dem Speicher, damit ein Ticket auch bei
   schlechtem Netz am Einlass da ist. Bei jeder Änderung an der App CACHE hochzählen, sonst
   bekommt kein Gerät die neue Fassung. LIB nur hochzählen, wenn sich etwas in lib/ ändert. */
const CACHE='tickets-v34', LIB='tickets-lib-v1', POST='tickets-geteilt';
const FILES=['./','./app.css','./krypto.js','./felder.js','./zuschnitt.js','./import.js','./app.js','./weitergabe.js','./farbe.js','./plan.js','./gast.html','./gast.js','./hell.avif','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const LIBS=['./lib/zxing.js','./lib/zxing_full.wasm','./lib/pdf.min.mjs','./lib/pdf.worker.min.mjs','./lib/jbig2.wasm','./lib/openjpeg.wasm','./lib/qcms_bg.wasm','./lib/tesseract.min.js','./lib/tesseract.worker.min.js','./lib/tesseract-core-simd-lstm.wasm.js','./lib/deu.traineddata.gz'];
const frisch=l=>l.map(u=>new Request(u,{cache:'reload'}));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  await (await caches.open(CACHE)).addAll(frisch(FILES));
  const c=await caches.open(LIB), fehlt=[]; for(const u of LIBS) if(!await c.match(u)) fehlt.push(u);
  await c.addAll(frisch(fehlt));
  await self.skipWaiting();
})()));
/* nur eigene alte Stände löschen – alle Apps unter ntsv2014.github.io teilen sich den Speicher */
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(/^tickets-(lib-)?v\d+$/.test(k)&&k!==CACHE&&k!==LIB) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin) return;
  /* „Teilen → Tickets“: Dateien kurz ablegen, die App holt sie ab und löscht sie sofort */
  if(e.request.method==='POST'&&u.pathname.endsWith('/teilen')){
    e.respondWith((async()=>{
      const c=await caches.open(POST); let i=0;
      for(const f of (await e.request.formData()).getAll('dateien'))
        if(f instanceof File) await c.put('./geteilt/'+Date.now()+'-'+i++,new Response(f,{headers:{'content-type':f.type||'application/octet-stream','x-name':encodeURIComponent(f.name)}}));
      return Response.redirect('./?geteilt',303);
    })());
    return;
  }
  if(e.request.method!=='GET') return;
  e.respondWith((async()=>{
    // Manifest mit der gewählten Farbe, siehe leiste() in app.js
    if(u.pathname.endsWith('/manifest.webmanifest')&&!u.search){const m=await caches.has('tickets-manifest')&&await (await caches.open('tickets-manifest')).match(u.href);if(m) return m}
    const key=e.request.mode==='navigate'&&!u.pathname.endsWith('/gast.html')?'./':u.origin+u.pathname;
    return await (await caches.open(CACHE)).match(key)||await (await caches.open(LIB)).match(key)||fetch(e.request);
  })());
});
