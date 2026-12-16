import {cloud} from './auth';
import type {PushContext,PushReminder} from './push-plan';

const publicKey=String(import.meta.env.VITE_KEEPY_VAPID_PUBLIC_KEY??'').trim();
export const systemPushConfigured=Boolean(cloud&&/^[A-Za-z0-9_-]{87}$/.test(publicKey));
export const pushStorageKey=(scope:string)=>scope+':push-endpoint';
export const pushEnvironment=()=>{
 const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 const installed=window.matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone;
 if(appleMobile&&!installed)return 'install';
 if(!window.isSecureContext||!('serviceWorker' in navigator)||!('Notification' in window)||!('PushManager' in window))return 'unsupported';
 return Notification.permission==='denied'?'denied':'available';
};
async function getPushWorker(){
 const registration=await navigator.serviceWorker.getRegistration();
 if(!registration?.active)throw Error('Обнови KeepyAI и снова открой его с экрана «Домой».');
 return registration;
}
const contextCache=(scope:string)=>'keepyai-notification-context:'+scope;
export async function writePushContext(value:PushContext){
 const registration=await getPushWorker();
 const cache=await caches.open(contextCache(registration.scope));
 await cache.put(new URL('.keepyai-notifications',registration.scope),new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));
}
export async function clearPushContext(){
 const registration=await navigator.serviceWorker.getRegistration().catch(()=>undefined);
 if(registration)await caches.delete(contextCache(registration.scope));
}
function decodeKey(input:string):ArrayBuffer{
 const normal=input.replace(/-/g,'+').replace(/_/g,'/');
 return Uint8Array.from(atob(normal+'='.repeat((4-normal.length%4)%4)),c=>c.charCodeAt(0)).buffer;
}
type PushAction=
 |{action:'subscribe';subscription:PushSubscriptionJSON}
 |{action:'unsubscribe'|'test';endpoint:string;body?:string}
 |{action:'sync';endpoint:string;reminders:PushReminder[]};
export async function callPush(body:PushAction){
 if(!cloud)throw Error('Войди в аккаунт KeepyAI.');
 const {data,error}=await cloud.functions.invoke('keepyai-push',{body,timeout:14000});
 if(error||data?.ok!==true){
  if(!navigator.onLine)throw Error('Нет интернета. Подключись и попробуй снова.');
  throw Error('Не удалось связаться с сервером пушей. Попробуй ещё раз.');
 }
}
export function savedEndpoint(scope:string){
 try{return localStorage.getItem(pushStorageKey(scope))}catch{return null}
}
export async function subscribePush(scope:string){
 if(!systemPushConfigured||pushEnvironment()!=='available')throw Error('Системные уведомления здесь недоступны.');
 // Call from the click handler before the first asynchronous browser operation.
 const result=await Notification.requestPermission();
 if(result!=='granted')throw Error(result==='denied'?'Разреши уведомления KeepyAI в настройках устройства.':'Уведомления не разрешены.');
 const registration=await getPushWorker();
 let sub=await registration.pushManager.getSubscription();
 let needsRollback=false;
 if(!sub){sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(publicKey)});needsRollback=true}
 try{
  await callPush({action:'subscribe',subscription:sub.toJSON()});
  try{localStorage.setItem(pushStorageKey(scope),sub.endpoint)}catch{
   await callPush({action:'unsubscribe',endpoint:sub.endpoint});
   throw Error('Не удалось сохранить настройку. Разреши хранение данных на этом устройстве.');
  }
 }catch(error){if(needsRollback)await sub.unsubscribe().catch(()=>false);throw error}
 return sub.endpoint;
}
export async function removePush(scope:string,endpoint:string){
 // Drop lock-screen details immediately, even while the server is unreachable.
 await clearPushContext().catch(()=>{});
 // Clear scheduled work on the server first; don't promise logout privacy before it does.
 await callPush({action:'unsubscribe',endpoint});
 const registration=await navigator.serviceWorker.getRegistration().catch(()=>undefined);
 const sub=await registration?.pushManager.getSubscription().catch(()=>null);
 if(sub?.endpoint===endpoint)await sub.unsubscribe().catch(()=>false);
 localStorage.removeItem(pushStorageKey(scope));
}
