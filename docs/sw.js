// 인터넷 없이도 열리게 한다. 화면 파일은 새것을 먼저 찾고, 큰 신경망 파일은 한 번만 받는다.
const C='janggi-2a0b53fffe',N='janggi-net-1';
self.addEventListener('install',e=>e.waitUntil((async()=>{await(await caches.open(C)).addAll(['./','privacy.html','manifest.json','manifest.en.json','manifest.ja.json','manifest.zh.json','icon-192.png','icon-512.png','ui.woff2','ui-bold.woff2','head.woff2','head-ja.woff2','head-zh.woff2','hero.webp']);const n=await caches.open(N);if(!await n.match('janggi-net.bin'))await n.add('janggi-net.bin').catch(()=>{});self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!=C&&k!=N&&k.startsWith('janggi-'))await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET')return;
  if(u.pathname.endsWith('janggi-net.bin'))return e.respondWith(caches.match('janggi-net.bin').then(r=>r||fetch(e.request)));
  if(u.origin==location.origin)e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type=='opaque'){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
