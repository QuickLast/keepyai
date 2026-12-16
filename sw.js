const VERSION='keepi-shell-d63c36bed55a0f35';
const prefix='keepi:'+registration.scope+':';
const cacheName=prefix+VERSION;
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache=await caches.open(cacheName);
  const scope=registration.scope;
  const root=await fetch(scope,{cache:'reload'});
  if(!root.ok) throw Error('No app shell');
  const html=await root.clone().text();
  await cache.put(scope,root);
  const fromHtml=[...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m=>m[1]);
  const cssAssets=[];
  await Promise.all(fromHtml.filter(n=>n.endsWith('.css')).map(async n=>{
    const cssUrl=new URL(n,scope);
    const css=await fetch(cssUrl,{cache:'reload'});
    if(!css.ok) throw Error('No stylesheet');
    for(const m of (await css.text()).matchAll(/url\((?:["'])?([^"'()]+)(?:["'])?\)/g)){
      const u=new URL(m[1],cssUrl);
      if(u.href.startsWith(scope)) cssAssets.push(u.href);
    }
  }));
  await cache.addAll([...new Set([...cssAssets,...fromHtml,'manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','art/95-17448-img2.svg','art/95-17448-img3.svg','art/95-4721-img1.svg','art/96-2054-img.svg','art/82-364-img1.svg','art/95-16660-img1.svg','art/95-16660-img2.svg','art/95-16660-img3.svg'])].map(s=>new URL(s,scope)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
  await clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||!r.url.startsWith(registration.scope)||u.origin!==location.origin) return;
  event.respondWith((async()=>{
    const c=await caches.open(cacheName);
    if(r.mode==='navigate'){
      try{return await fetch(r)}catch{return await c.match(registration.scope)||Response.error()}
    }
    const hit=await c.match(r); if(hit) return hit; return fetch(r);
  })());
});

// iOS requires a visible notification for an incoming Web Push message.
self.addEventListener('push',event=>event.waitUntil((async()=>{
  let payload={};
  try{payload=event.data?.json()??{}}catch{}
  const body=typeof payload?.body==='string'&&payload.body.trim()
    ?Array.from(payload.body.trim()).slice(0,220).join(''):'Открой KeepyAI, когда будет удобно.';
  const tag=typeof payload?.id==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(payload.id)?'keepyai:'+payload.id:undefined;
  await self.registration.showNotification('KeepyAI',{body,tag,icon:'./icon-192.png'});
})()));
self.addEventListener('notificationclick',event=>event.waitUntil((async()=>{
  event.notification.close();
  const scope=self.registration.scope;
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const app=windows.find(client=>client.url.startsWith(scope));
  if(app){await app.focus();return}
  await self.clients.openWindow(scope);
})()));
