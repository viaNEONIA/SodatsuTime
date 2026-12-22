const CACHE='sodatsu-phase41-8-0';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./vendor/qrcode.js','./vendor/jsQR.js'];
const CACHE_SCOPE='sodatsu-';
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))));
 // New versions wait until all old windows close, unless user requests activation.
});
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(CACHE_SCOPE)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 // Cache-first versioned app shell keeps the HTML and service-worker version in sync.
 if(event.request.mode==='navigate'){
  event.respondWith(caches.open(CACHE).then(async cache=>await cache.match('./index.html')||fetch(event.request)));
 }else{
  event.respondWith(caches.open(CACHE).then(async cache=>await cache.match(event.request)||fetch(event.request)));
 }
});
