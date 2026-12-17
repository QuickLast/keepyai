const VERSION='keepi-shell-281e7e9cbecdbed0';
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
  const approvedIcons=['wink','belly','cold'].flatMap(id=>[`launcher/${id}-192.png`,`launcher/${id}.png`,`manifest-${id}.webmanifest`]);
  const sceneAssets=['sun','owl','pug'].flatMap(c=>['breakfast','work','tv','sleep'].map(scene=>`scenes/today/${c}-${scene}.svg`));
  await Promise.all(fromHtml.filter(n=>n.endsWith('.css')).map(async n=>{
    const cssUrl=new URL(n,scope);
    const css=await fetch(cssUrl,{cache:'reload'});
    if(!css.ok) throw Error('No stylesheet');
    for(const m of (await css.text()).matchAll(/url\((?:["'])?([^"'()]+)(?:["'])?\)/g)){
      const u=new URL(m[1],cssUrl);
      if(u.href.startsWith(scope)) cssAssets.push(u.href);
    }
  }));
  await cache.addAll([...new Set([...cssAssets,...fromHtml,...sceneAssets,...approvedIcons,'manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','art/95-17448-img2.svg','art/95-17448-img3.svg','art/95-4721-img1.svg','art/96-2054-img.svg','art/82-364-img1.svg','art/95-16660-img1.svg','art/95-16660-img2.svg','art/95-16660-img3.svg','art/owl-blink-direct.svg','art/owl-blink-strict.svg','art/owl-gentle.svg','art/owl-strict.svg','art/pug-gentle.svg','art/pug-strict.svg'])].map(s=>new Request(new URL(s,scope),{cache:'reload'})));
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

// A compact body budget. iOS may still show fewer characters depending on display settings.
const PUSH_BODY_LIMIT=110;
const PUSH_PRIVATE_BODY='Открой Keepy, чтобы посмотреть задачу.';
const withinPushBudget=text=>Array.from(text).length<=PUSH_BODY_LIMIT;
const fitTaskName=name=>withinPushBudget(name)?name:Array.from(name).slice(0,PUSH_BODY_LIMIT-1).join('')+'…';
// iOS requires a visible notification for an incoming Web Push message.
self.addEventListener('push',event=>event.waitUntil((async()=>{
  let payload={};
  try{payload=event.data?.json()??{}}catch{}
  // Older queued notifications can still contain the display name prefix.
  const line=typeof payload?.body==='string'?payload.body.trim().replace(/^(?:Солнце|Сова|Мопс):\s*/u,'').replace(/\b(?:KeepyAI|KipiAI)\b/g,'Keepy').trim():'';
  let body=line&&withinPushBudget(line)?line:PUSH_PRIVATE_BODY;
  const id=typeof payload?.id==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(payload.id)?payload.id:undefined;
  let title='Keepy';
  try{
    const scope=self.registration.scope;
    const data=await (await caches.match(new URL('.keepyai-notifications',scope),{cacheName:'keepyai-notification-context:'+scope}))?.json();
    const item=id&&data?.items?.[id];
    if(data?.hidden===true){
      body=PUSH_PRIVATE_BODY;
      if(id)title='Напоминание о задаче';
    }else if(item&&Number.isFinite(item.due)){
      const minutes=Math.ceil((item.due-Date.now())/60000);
      const n=Math.max(1,minutes);
      const units=n%100>=11&&n%100<=14?'минут':n%10===1?'минуту':n%10>=2&&n%10<=4?'минуты':'минут';
      const returning=item.kind==='snoozed';
      const ahead=item.kind==='ahead'&&minutes>0;
      const custom=item.kind==='custom';
      title=returning?'Ты просил напомнить через 15 минут':ahead?'Задача через '+n+' '+units:custom?'Напоминание о задаче':'Пора начать задачу';
      const name=typeof item.name==='string'?item.name.trim():'';
      if(name){
        const opening=returning?'Возвращаемся к задаче':ahead?'Скоро задача':custom?'Напоминание о задаче':'Твоя задача';
        const quotedName=name.replace(/«/g,'„').replace(/»/g,'“');
        const full=opening+' «'+quotedName+'». '+line;
        body=line&&withinPushBudget(full)?full:fitTaskName(name);
      }
    }
  }catch{ /* Always show a user-visible push, even if local storage was cleared. */ }
  await self.registration.showNotification(title,{body,tag:id?'keepyai:'+id:undefined,icon:'./icon-192.png'});
})()));
self.addEventListener('notificationclick',event=>event.waitUntil((async()=>{
  event.notification.close();
  const scope=self.registration.scope;
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const app=windows.find(client=>client.url.startsWith(scope));
  if(app){await app.focus();return}
  await self.clients.openWindow(scope);
})()));
