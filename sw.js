const CACHE='csai-v5-94-hardening-2';
const CORE=['/','/index.html','/manifest.webmanifest','/icon.svg'];
// Copy before the page starts reading the response; afterwards there is nothing left to save.
const keep=(request,response)=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{});}return response;};
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)));self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))));self.clients.claim();});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.startsWith('/api/')||url.pathname.startsWith('/.netlify/functions/'))return;if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{return keep(request,response);}).catch(async()=>await caches.match(request)||await caches.match('/index.html')));return;}event.respondWith(fetch(request).then(response=>{return keep(request,response);}).catch(()=>caches.match(request)));});
