// Offline-Betrieb: Seite immer zuerst frisch aus dem Netz, Aufnahmen und Bilder aus dem Speicher.
const CACHE='bg-abenteuer-v1';
const CORE=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','images/quellen.html'];
const url=path=>new URL(path,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(url))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bg-abenteuer-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Die Seite nennt alle Aufnahmen und Fotos; was fehlt, wird nachgeladen.
self.addEventListener('message',e=>{const files=e.data&&e.data.files;if(!Array.isArray(files))return;e.waitUntil((async()=>{const c=await caches.open(CACHE),todo=[...files];let failed=0;
await Promise.all([1,2,3,4].map(async()=>{while(todo.length){const u=url(todo.pop());try{if(await c.match(u))continue;const r=await fetch(u);if(r.status!==200)throw 0;await c.put(u,r)}catch{failed++}}}));
e.source&&e.source.postMessage({offlineReady:failed===0,total:files.length,failed})})())});
// Safari verlangt bei Tonaufnahmen Teilstücke (206).
async function slice(request,response){const m=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range')||'');if(!m||response.status!==200)return response;const data=await response.arrayBuffer(),size=data.byteLength;
const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':response.headers.get('Content-Type')||'application/octet-stream','Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}})}
async function pageFirst(request){const c=await caches.open(CACHE),u=new URL(request.url),key=u.origin+u.pathname.replace(/index\.html$/,'');
try{const r=await fetch(request.url,{cache:'no-cache'});if(r.status===200)await c.put(key,r.clone());return r}catch{return await c.match(key)||await c.match(url('./'))}}
async function storedFirst(event){const request=event.request,c=await caches.open(CACHE),key=request.url.split('?')[0],hit=await c.match(key);
const load=async()=>{const r=await fetch(key,{cache:'no-cache'});if(r.status===200)await c.put(key,r.clone());return r};
// Aufnahmen ändern sich nie (Name = Inhalt), Bilder schon: die im Hintergrund erneuern.
if(hit){if(!key.includes('/audio/'))event.waitUntil(load().catch(()=>{}));return slice(request,hit)}
return slice(request,await load())}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
if(r.mode==='navigate')e.respondWith(pageFirst(r));else if(/\/(audio|images|icons)\/|manifest\.webmanifest/.test(r.url))e.respondWith(storedFirst(e))});
