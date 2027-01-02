const CACHE="hoofdmenu-v29";
const FILES=["./","index.html","style.css","app.js","installeer.js","vinger.js","menu.js","config.js","supabase.js","manifest.json","montserrat.woff2","logo-gzvw.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"no-cache"})))));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("hoofdmenu-")&&n!==CACHE).map(n=>caches.delete(n)))))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url),map=new URL("./",self.location).pathname;
  // Alleen de eigen bestanden; de apps in submappen regelen dit zelf
  if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.slice(map.length).includes("/"))return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok&&!u.search){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
