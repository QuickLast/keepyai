const VERSION='keepi-shell-0.2.45-4f057dd063cf337b';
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
  await cache.addAll([...new Set([...cssAssets,...fromHtml,...sceneAssets,...approvedIcons,'assets/reward-d-5aea22fc.mp3','version.json',"assets/pro-ugolyok-4ea5cb540c101ef2.svg","assets/pro-kremen-eca5427dbdd6d30d.svg","assets/pro-shoroh-32834d7238cbe80c.svg","assets/pro-tochka-020ba89f648d543e.svg",'manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','art/95-17448-img2.svg','art/95-17448-img3.svg','art/95-4721-img1.svg','art/96-2054-img.svg','art/82-364-img1.svg','art/95-16660-img1.svg','art/95-16660-img2.svg','art/95-16660-img3.svg','art/owl-blink-direct.svg','art/owl-blink-strict.svg','art/owl-gentle.svg','art/owl-strict.svg','art/pug-gentle.svg','art/pug-strict.svg'])].map(s=>new Request(new URL(s,scope),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
  await clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||!r.url.startsWith(registration.scope)||u.origin!==location.origin) return;
  const wiki=new URL('wiki',registration.scope).pathname;
  if(u.pathname===wiki||u.pathname.startsWith(wiki+'/')){
    event.respondWith(fetch(r,{cache:'no-store'}));return;
  }
  event.respondWith((async()=>{
    const c=await caches.open(cacheName);
    if(u.href===new URL('version.json',registration.scope).href){
      try{const response=await fetch(r,{cache:'no-store'});if(response.ok)return response}catch{}
      return await c.match(u.href)||Response.error();
    }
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
// Notification targets are data, never URLs supplied by a payload.
const notificationRouteMessage='keepy-notification-route';
const validReviewDate=date=>{
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const stamp=Date.parse(date+'T00:00:00Z');
  return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===date;
};
const keepyRoute=value=>{
  if(value?.kind==='day'){return validReviewDate(value.date)&&typeof value.owner==='string'&&/^keepi-ai\.v1:user:[A-Za-z0-9_-]{1,100}$/.test(value.owner)?{kind:'day',date:value.date,owner:value.owner}:undefined;}
  if(value?.kind==='week'){
    if(value.date===undefined)return {kind:'week'};
    return validReviewDate(value.date)?{kind:'week',date:value.date}:undefined;
  }
  if(value?.kind!=='task'||typeof value.taskId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9:_-]{0,639}$/.test(value.taskId))return undefined;
  if(value.owner===undefined)return {kind:'task',taskId:value.taskId};
  if(typeof value.owner!=='string'||!/^keepi-ai\.v1:user:[A-Za-z0-9_-]{1,100}$/.test(value.owner))return undefined;
  return {kind:'task',taskId:value.taskId,owner:value.owner};
};
// Store only the last displayed day for this endpoint/owner; no titles or task data.
let kyDayShowing=Promise.resolve();
async function kyShowDayOnce(reg,route,title,opts){
 const run=async()=>{const cache=await caches.open('keepy-day-shown-v1:'+reg.scope);
   const k=new URL('.keepy-evening-shown',reg.scope),prev=await(await cache.match(k))?.json().catch(()=>null);
   if(prev?.owner===route.owner&&prev.date>=route.date)return;
   await reg.showNotification(title,opts);
   await cache.put(k,Response.json({owner:route.owner,date:route.date}));
 };const p=kyDayShowing.then(run,run);kyDayShowing=p.catch(()=>{});return p;
}
/* Derive a virtual task route only from this device's locally accepted account context. */
const ky42RepeatPattern=/^r2-(s-[0-9a-z]{1,7}-[0-9a-z]{1,7})-(\d{4})(\d\d)(\d\d)-([01])$/;
const ky42RepeatWall=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
async function ky42EndpointActive(data){
 try{
   if(typeof data?.repeatEndpoint!=='string')return false;
   const sub=await self.registration.pushManager.getSubscription();
   return sub?.endpoint===data.repeatEndpoint;
 }catch{return false}
}
function ky42RepeatItem(data,id,at,now=Date.now()){
 const match=ky42RepeatPattern.exec(id??'');
 if(!match||typeof data?.owner!=='string'||!/^keepi-ai\.v1:user:[A-Za-z0-9_-]{1,100}$/.test(data.owner)||!data?.repeatRules||!Object.hasOwn(data.repeatRules,match[1]))return null;
 const meta=data.repeatRules[match[1]],r=meta?.rule,i=Number(match[5]),day=match.slice(2,5).join('-');
 if(!r||!validReviewDate(day)||!validReviewDate(r.date)||day<=r.date||r.tz!==Intl.DateTimeFormat().resolvedOptions().timeZone||r.skip.includes(day)||r.skipSlots.includes(day+':'+i))return null;
 const date=Date.parse(day+'T00:00:00Z'),start=Date.parse(r.date+'T00:00:00Z'),diff=(date-start)/86400000,dow=n=>(new Date(n).getUTCDay()+6)%7;
 if(r.unit==='day'?diff%r.interval!==0:Math.floor((diff+dow(start))/7)%r.interval!==0||!r.days.includes(dow(date)))return null;
 const slot=r.slots[i];if(!slot)return null;
 const due=+new Date(day+'T'+r.time),custom=slot.kind==='custom'?ky42RepeatWall(slot.value):null;
 const expected=custom?+new Date(day+'T'+custom):due-slot.value*60000;
 // Ignore stale schedule edits or delayed/replayed packets, even if rule key is unchanged.
 if(typeof at!=='string'||!Number.isFinite(expected)||Date.parse(at)!==expected||now<expected-60000||now>expected+600000)return null;
 const t=new Date(expected),min=t.getHours()*60+t.getMinutes(),q=r.quiet;
 if(q&&q.start!==q.end&&(q.start<q.end?min>=q.start&&min<q.end:min>=q.start||min<q.end))return null;
 const taskId='repeat:'+day+':'+meta.rootId;
 if(!keepyRoute({kind:'task',taskId,owner:data.owner}))return null;
 const marker=(i?'ontime:':'')+'start:'+taskId+':'+due+':0'+(custom?':'+custom:'');
 return {taskId,due,marker,kind:custom?'custom':expected<due?'ahead':'start',...typeof meta.name==='string'&&!data.hidden?{name:meta.name}:{}};
}
function ky42LegacyId(marker){
 const hf=s=>{let h=0;for(let i=0;i<s.length;i++)h=Math.imul(31,h)+s.charCodeAt(i)|0;return h>>>0};
 return 's-'+hf(marker).toString(36)+'-'+hf(marker.split('').reverse().join('')).toString(36);
}
self.addEventListener('message',e=>{if(e.data?.type==='keepy-repeat-push-capability'&&e.ports[0])e.ports[0].postMessage('keepy-repeat-push-v2')});

const weekPushDate=id=>{
  const date=/^week-(\d{4}-\d{2}-\d{2})$/.exec(id??'')?.[1];
  return validReviewDate(date)?date:undefined;
};
const coldNotificationUrl=(scope,route)=>{
  if(!route)return scope;
  const url=new URL(scope);
  const fields=new URLSearchParams({'keepy-notification':route.kind});
  if(route.kind==='task'){fields.set('id',route.taskId);if(route.owner)fields.set('owner',route.owner)}
  else if(route.date){fields.set('date',route.date);if(route.kind==='day')fields.set('owner',route.owner)}
  url.hash=fields.toString();
  return url.href;
};
// iOS requires a visible notification for an incoming Web Push message.
let ky42PushChain=Promise.resolve();
self.addEventListener('push',event=>{
  let payload={};
  try{payload=event.data?.json()??{}}catch{}
  const run=async()=>{
  // Dedicated campaign and verification paths; never derive a URL from a campaign payload.
  const campaignId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  if(payload?.kind==='keepy_admin_self_test_v1'){
    if(typeof payload.id!=='string'||!campaignId.test(payload.id)
       ||typeof payload.title!=='string'||!payload.title.trim()||[...payload.title].length>60
       ||typeof payload.body!=='string'||!payload.body.trim()||[...payload.body].length>110
       ||/[\u0000-\u001f\u007f]/.test(payload.title+payload.body))return;
    const scope=self.registration.scope,cache=await caches.open('keepy-own-push:'+scope),url=new URL('.keepy-own-push/'+payload.id,scope);
    const grant=await (await cache.match(url))?.json().catch(()=>null);
    if(!grant||grant.expiresAt<Date.now()||grant.title!==payload.title||grant.body!==payload.body)return;
    const sub=await self.registration.pushManager.getSubscription(),keys=sub?.toJSON?.()?.keys;
    if(!sub||sub.endpoint!==grant.endpoint||!keys?.p256dh||!keys?.auth)return;
    const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([keys.p256dh,keys.auth])));
    if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("")!==grant.fingerprint||!await cache.delete(url))return;
    await self.registration.showNotification(payload.title,{body:payload.body,tag:'keepy-own-push:'+payload.id,icon:'./icon-192.png'});
    return;
  }
  if(payload?.kind==='keepy_verify_staging_v1'){
    if(typeof payload.id!=='string'||!campaignId.test(payload.id)||typeof payload.challenge!=='string'||!(/^[a-f0-9]{64}$/).test(payload.challenge))return;
    const code=typeof payload.pairingCode==='string'&&/^[0-9]{8}$/.test(payload.pairingCode)?payload.pairingCode:null;
    try{
      const scope=self.registration.scope,cc=await caches.open('keepy-verify-staging:'+scope),prior=await cc.keys();
      for(const request of prior.slice(0,Math.max(0,prior.length-4)))await cc.delete(request);
      await cc.put(new URL('.keepy-staging-challenge/'+payload.id,scope),Response.json({challenge:payload.challenge,time:Date.now()}));
    }catch(error){if(!code)throw error}
    const body=code?'Код проверки Keepy: '+code+'. Введи его только в Keepy. Никому не сообщай код.':'Подтверди это устройство в настройках Keepy.';
    await self.registration.showNotification('Keepy',{body,tag:'keepy-device-check',icon:'./icon-192.png'});
    return;
  }
  if(payload?.kind==='keepy_campaign_v1'){
    if((payload.pilot!==undefined&&typeof payload.pilot!=="boolean")||(payload.general!==undefined&&typeof payload.general!=="boolean"))return;
    if(payload.pilot===true&&(payload.general===true||payload.campaignKind!=="news"))return;
    if(typeof payload.id!=='string'||!campaignId.test(payload.id)||!['news','marketing','service'].includes(payload.campaignKind)||
       typeof payload.title!=='string'||!payload.title.trim()||[...payload.title].length>60||
       typeof payload.body!=='string'||!payload.body.trim()||[...payload.body].length>110||
       /[\u0000-\u001f\u007f]/.test(payload.title+payload.body))return;
    const scope=self.registration.scope;
    if(payload.campaignKind==='service'){
      const allowed=[
        ['Сбой в работе Keepy','Часть функций Keepy может быть недоступна. Мы проверяем причину.'],
        ['Важное сообщение о безопасности','Откройте Keepy и проверьте настройки безопасности своего аккаунта.'],
        ['Работа Keepy восстановлена','Ранее недоступные функции Keepy снова работают.']
      ];
      if(!allowed.some(([title,body])=>payload.title===title&&payload.body===body))return;
      const service=await (await caches.match(new URL('.keepy-service-policy',scope),{cacheName:'keepy-service-policy:'+scope}))?.json().catch(()=>null);
      const current=await self.registration.pushManager.getSubscription();
      if(service?.enabled!==true||!current||service.endpoint!==current.endpoint)return;
      if(payload.general===true||service.fingerprint){
        const keys=current.toJSON?.()?.keys;if(!keys?.p256dh||!keys?.auth||!service.fingerprint)return;
        const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([keys.p256dh,keys.auth])));
        if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("")!==service.fingerprint)return;
      }
      await self.registration.showNotification(payload.title,{body:payload.body,tag:'keepy-service:'+payload.id,icon:'./icon-192.png'});
      return;
    }
    const policyName=payload.general===true?'keepy-general-policy':'keepy-campaign-policy';
    const policy=await (await caches.match(new URL('.'+policyName,scope),{cacheName:policyName+':'+scope}))?.json().catch(()=>null);
    if(policy?.[payload.campaignKind]!==true||policy?.blocked?.[payload.campaignKind]===true)return;
    if(payload.general===true){
      const sub=await self.registration.pushManager.getSubscription();if(!sub||policy.endpoint!==sub.endpoint)return;
      if(policy.fingerprint){
        const keys=sub.toJSON?.()?.keys;if(!keys?.p256dh||!keys?.auth)return;
        const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([keys.p256dh,keys.auth])));
        if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("")!==policy.fingerprint)return;
      }
    }
    const fixedPilot=payload.campaignKind==='news'&&payload.title==='Проверка рассылки Keepy'&&payload.body==='Это контрольное уведомление для проверки доставки.';
    if(payload.pilot===true){
      if(!fixedPilot)return;
      const pilot=await(await caches.match(new URL('.keepy-pilot-consent',scope),{cacheName:'keepy-pilot-consent:'+scope}))?.json().catch(()=>null);
      const sub=await self.registration.pushManager.getSubscription();
      if(pilot?.enabled!==true||pilot.pending||!sub||pilot.endpoint!==sub.endpoint)return;
    }
    await self.registration.showNotification(payload.title,{body:payload.body,tag:'keepy-campaign:'+payload.id,icon:'./icon-192.png'});
    return;
  }

  // Older queued notifications can still contain the display name prefix.
  const line=typeof payload?.body==='string'?payload.body.trim().replace(/^(?:Солнце|Сова|Мопс):\s*/u,'').replace(/\b(?:KeepyAI|KipiAI)\b/g,'Keepy').trim():'';
  let body=line&&withinPushBudget(line)?line:PUSH_PRIVATE_BODY;
  const id=typeof payload?.id==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(payload.id)?payload.id:undefined;
  const day=/^day-(\d{4}-\d\d-\d\d)-s-[0-9a-z]+-[0-9a-z]+$/.exec(id||'')?.[1];const week=weekPushDate(id);
  let title=week?'Итоги недели':'Keepy';
  let receipt;
  let recurringName42;
  let route=week?{kind:'week',date:week}:undefined;
  try{
    const scope=self.registration.scope;
    const data=await (await caches.match(new URL('.keepyai-notifications',scope),{cacheName:'keepyai-notification-context:'+scope}))?.json();
    const recurring=typeof id==='string'&&id.startsWith('r2-');
    const item=recurring?ky42RepeatItem(data,id,payload.at):id&&data?.items&&Object.hasOwn(data.items,id)?data.items[id]:undefined;
    if(recurring){
      if(!item||!await ky42EndpointActive(data))return;recurringName42=item.name;
    }
    const virtualMarker42=typeof item?.marker==='string'&&/^(?:ontime:)?start:repeat:/.test(item.marker);
    if(virtualMarker42&&typeof data.owner==='string'&&/^keepi-ai[.]v1:user:[A-Za-z0-9_-]{1,100}$/.test(data.owner)){
      const markerKey=new URL('.keepy-receipts/'+ky42LegacyId(item.marker),scope);
      const seenCache=await caches.open('keepy-task-receipts-v1:'+scope+':'+data.owner);
      const shownCache=await caches.open('keepy-repeat-shown-v2:'+scope+':'+data.owner);
      if(await seenCache.match(markerKey)||await shownCache.match(markerKey))return;
    }
    if(day){if(!validReviewDate(day)||item?.kind!=='day'||item.date!==day||!Number.isFinite(item.at)||Date.now()<item.at-60000||Date.now()-item.at>3600000)return;route=keepyRoute({kind:'day',date:day,owner:data.owner});if(!route)return;title=data.hidden?'Keepy':'Вечерний итог';body='Можно подвести итоги дня в Keepy.';}
    if(!day&&!week&&item)route=keepyRoute({kind:'task',taskId:item.taskId,owner:data.owner});
    if(!week&&route?.kind==='task'&&typeof item?.marker==='string'&&typeof data.owner==='string')receipt={owner:data.owner,m:item.marker,task:item.taskId};
    if(day){}else if(week){
      if(data?.hidden===true)title='Keepy';
    }else if(data?.hidden===true){
      body=PUSH_PRIVATE_BODY;
      if(id)title='Напоминание о задаче';
    }else if(item&&Number.isFinite(item.due)){
      const minutes=Math.ceil((item.due-Date.now())/60000);
      const n=Math.max(1,minutes);
      const units=n%100>=11&&n%100<=14?'минут':n%10===1?'минуту':n%10>=2&&n%10<=4?'минуты':'минут';
      const returning=item.kind==='snoozed';
      const ahead=item.kind==='ahead'&&minutes>0;
      const custom=item.kind==='custom';
      const overdue=item.kind==='overdue';
      const workcheck=item.kind==='work-checkin';
      title=workcheck?'Как успехи?':returning?'Отложенное напоминание':ahead?'Задача через '+n+' '+units:custom?'Напоминание о задаче':overdue?'Вернуться к задаче?':'Пора начать задачу';
      const name=typeof item.name==='string'?item.name.trim():'';
      if(name){
        const opening=returning?'Возвращаемся к задаче':ahead?'Скоро задача':custom?'Напоминание о задаче':overdue?'Просрочена задача':'Твоя задача';
        const quotedName=name.replace(/«/g,'„').replace(/»/g,'“');
        const full=workcheck?'Ты начинал работу над «'+quotedName+'». Как успехи?':opening+' «'+quotedName+'». '+line;
        body=line&&withinPushBudget(full)?full:workcheck?'Ты начинал работу над задачей. Как успехи?':fitTaskName(name);
      }
    }
  }catch{if(day||id?.startsWith("r2-"))return; /* Generic task and weekly fallbacks are unchanged. */}
  // Never show names, notes or summaries from the weekly report on the lock screen.
  if(week)body='Открой итоги недели, чтобы посмотреть свои отметки.';
  // Re-check owner and rule validity after async cache operations before showing personal data.
  if(id?.startsWith('r2-')){
    try{
      const latest=await(await caches.match(new URL('.keepyai-notifications',self.registration.scope),{cacheName:'keepyai-notification-context:'+self.registration.scope}))?.json();
      const item=ky42RepeatItem(latest,id,payload.at);
      if(!item||latest.owner!==receipt?.owner||item.marker!==receipt.m||!await ky42EndpointActive(latest))return;
      if(latest.hidden){body=PUSH_PRIVATE_BODY;title='Напоминание о задаче'}
      else if(!item.name){body=PUSH_PRIVATE_BODY}
      else if(item.name!==recurringName42)return;
    }catch{return}
  }
  const opts={body,tag:id?'keepyai:'+(receipt&&id.startsWith('r2-')?ky42LegacyId(receipt.m):id):undefined,icon:'./icon-192.png',...(route?{data:{keepyRoute:route}}:{})};
  if(day){await kyShowDayOnce(self.registration,route,title,opts);return}
  await self.registration.showNotification(title,opts);
  if(receipt&&/^(?:ontime:)?start:repeat:/.test(receipt.m))try{
    const scope=self.registration.scope,shown=await caches.open('keepy-repeat-shown-v2:'+scope+':'+receipt.owner),k=new URL('.keepy-receipts/'+ky42LegacyId(receipt.m),scope);
    await shown.put(k,new Response(String(Date.now())));
    const keys=await shown.keys();await Promise.all(keys.slice(0,Math.max(0,keys.length-1024)).map(k=>shown.delete(k)));
  }catch{}
  if(receipt)try{const scope=self.registration.scope,cache=await caches.open('keepy-task-receipts-v1:'+scope+':'+receipt.owner),k=new URL('.keepy-receipts/'+(id?.startsWith('r2-')?ky42LegacyId(receipt.m):id),scope);const current=await(await caches.match(new URL('.keepyai-notifications',scope),{cacheName:'keepyai-notification-context:'+scope}))?.json();if(current?.owner!==receipt.owner||(id?.startsWith("r2-")?ky42RepeatItem(current,id,payload.at)?.marker:current.items?.[id]?.marker)!==receipt.m)return;if(!await cache.match(k))await cache.put(k,new Response(JSON.stringify({...receipt,at:Date.now()})));const keys=await cache.keys();await Promise.all(keys.slice(0,Math.max(0,keys.length-100)).map(r=>cache.delete(r)));for(const tab of await self.clients.matchAll({type:'window'}))tab.postMessage({type:'keepy-task-receipt'})}catch{}

  };
  if(typeof payload?.id==='string'&&(payload.id.startsWith('r2-')||payload.id.startsWith('s-'))){
    const next=ky42PushChain.then(run,run);ky42PushChain=next.catch(()=>{});event.waitUntil(next);
  }else event.waitUntil(run());
});
self.addEventListener('notificationclick',event=>event.waitUntil((async()=>{
  event.notification.close();
  const scope=self.registration.scope;
  const route=keepyRoute(event.notification.data?.keepyRoute);
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const eligible=windows.filter(client=>{
    const url=new URL(client.url),base=new URL(scope);
    return url.origin===base.origin&&(url.pathname===base.pathname||url.pathname===base.pathname+'index.html');
  });
  const app=eligible.find(client=>client.focused)||eligible.find(client=>client.visibilityState==='visible')||eligible[0];
  if(app){
    try{
      const focused=await app.focus();
      if(route)(focused??app).postMessage({type:notificationRouteMessage,route});
      return;
    }catch{ /* If the app closed during focus, open the same-origin cold path. */ }
  }
  await self.clients.openWindow(coldNotificationUrl(scope,route));
})()));

self.addEventListener('message',e=>{if(e.data?.type==='keepy-campaign-capability'&&e.ports[0])e.ports[0].postMessage('keepy-campaign-pilot-v1')});

self.addEventListener('message',e=>{
 const v=e.data,p=e.ports?.[0],source=e.source;
 if(v?.type!=='keepy-pilot-read-challenge-v1'||!p||source?.type!=='window'||typeof v.id!=='string'||!(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(v.id))return;
 const scope=new URL(self.registration.scope),u=new URL(source.url);
 if(u.origin!==scope.origin||(u.pathname!==scope.pathname&&u.pathname!==new URL('index.html',scope).pathname))return;
 e.waitUntil((async()=>{
  try{
   const c=await caches.open('keepy-verify-staging:'+scope.href),r=await c.match(new URL('.keepy-staging-challenge/'+v.id,scope)),x=await r?.json();
   if(typeof x?.challenge!=='string'||!(/^[a-f0-9]{64}$/).test(x.challenge)||!Number.isFinite(x.time))return p.postMessage({id:v.id});
   const age=Date.now()-x.time;
   if(age>120000)return p.postMessage({id:v.id,expired:true});
   if(age<0)return p.postMessage({id:v.id});
   return p.postMessage({id:v.id,challenge:x.challenge,time:x.time});
  }catch{p.postMessage({id:v.id})}
 })());
});

self.addEventListener('message',e=>{if(e.data?.type==='keepy-pilot-code-capability'&&e.ports[0])e.ports[0].postMessage('keepy-campaign-pilot-code-v1')});

self.addEventListener('message',e=>{if(e.data?.type==='keepy-general-capability'&&e.ports[0])e.ports[0].postMessage('keepy-general-v1')});

self.addEventListener('message',e=>{if(e.data?.type==='keepy-own-push-capability'&&e.ports[0])e.ports[0].postMessage('keepy-own-push-v1')});

// An OS subscription refresh can notify already-open tabs without exposing keys or persisting auth in the worker.
self.addEventListener("pushsubscriptionchange",event=>event.waitUntil((async()=>{
 const base=new URL(self.registration.scope);
 const apps=await self.clients.matchAll({type:"window",includeUncontrolled:true});
 for(const app of apps){
  let target;try{target=new URL(app.url)}catch{continue}
  if(target.origin===base.origin&&target.pathname.startsWith(base.pathname))app.postMessage({type:"keepy-push-subscription-changed"});
 }
})()));
