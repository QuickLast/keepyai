const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const live='https://quicklast.github.io/keepyai/',endpoint='https://fake.push.invalid/abc',keys={auth:'fixture-a',p256dh:'fixture-p'};
(async()=>{
 const hash=Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([keys.p256dh,keys.auth])))).toString('hex');
 const code=fs.readFileSync(process.argv[2]||'sw.js','utf8');
 const h={},shown=[],removed=[],nudges=[],outOfScope=[];
 const local=new Map([['keepy-general-policy:'+live,{endpoint,news:true,marketing:false,blocked:{},fingerprint:hash}],
  ['keepy-service-policy:'+live,{endpoint,enabled:true,fingerprint:hash}],['keepy-campaign-policy:'+live,{news:true}],
  ['keepy-pilot-consent:'+live,{endpoint,enabled:false}],['keepi:'+live+':explicit-old-shell',{}],
  ['keepi:https://other.example/:old',{}]]);
 let sub={endpoint,toJSON:()=>({keys})},claimed=false,hasTabs=false;
 const registration={scope:live,pushManager:{getSubscription:async()=>sub},showNotification:async(...a)=>shown.push(a)};
 const clients={claim:async()=>{claimed=true},matchAll:async()=>hasTabs?[{url:live+'?tab=1',postMessage:x=>nudges.push(x.type)},
 {url:'https://quicklast.github.io/neighbor/',postMessage:x=>outOfScope.push(x)},{url:'https://different.example/keepyai/',postMessage:x=>outOfScope.push(x)}]:[]};
 vm.runInNewContext(code,{URL,Response,Date,JSON,Number,Array,Object,TextEncoder,Uint8Array,crypto:webcrypto,registration,clients,location:{origin:new URL(live).origin},
 self:{addEventListener:(name,f)=>(h[name]??=[]).push(f),registration,clients},
 caches:{keys:async()=>Array.from(local.keys()),delete:async k=>{removed.push(k);return local.delete(k)},match:async(_,opts)=>local.has(opts?.cacheName)?Response.json(local.get(opts.cacheName)):undefined}});
 async function fire(name,data={}){let pending;h[name][0]({waitUntil:p=>{pending=p},...data});await pending;}
 const normal={kind:'keepy_campaign_v1',general:true,campaignKind:'news',id:'8e25c4bf-f62a-4753-908e-fce7ec65fc58',title:'Проверка рассылки Keepy',body:'Это контрольное уведомление для проверки доставки.'};
 const send=value=>fire('push',{data:{json:()=>value}});
 await fire('activate');
 assert.deepEqual(removed,['keepi:'+live+':explicit-old-shell']);assert.equal(claimed,true);
 await send(normal);assert.equal(shown.length,1); // No open app, original selected News.
 await send({...normal,pilot:true});assert.equal(shown.length,1); // Contradictory general+pilot.
 await send({...normal,general:undefined,pilot:true});assert.equal(shown.length,1); // Original pilot disallowed.
 local.get('keepy-pilot-consent:'+live).enabled=true;
 await send({...normal,general:undefined,pilot:true});assert.equal(shown.length,2);
 await send({...normal,general:undefined,pilot:true,title:'Not the pilot'});assert.equal(shown.length,2);
 await send({...normal,campaignKind:'marketing'});assert.equal(shown.length,2); // Offers are independently OFF.
 local.get('keepy-general-policy:'+live).blocked.news=true;
 await send(normal);assert.equal(shown.length,2);
 local.get('keepy-general-policy:'+live).blocked.news=false;
 sub={endpoint,toJSON:()=>({keys:{...keys,auth:'rotated'}})};
 await send(normal);assert.equal(shown.length,2);
 await fire('pushsubscriptionchange');assert.equal(nudges.length,0);
 hasTabs=true;await fire('pushsubscriptionchange');
 assert.deepEqual(nudges,['keepy-push-subscription-changed']);assert.deepEqual(outOfScope,[]);
 console.log('PASS upgrade cache preserves signed device policy without open tab; exact-keys display; opt-out; pilot flags; no external data posted on subscription refresh');
})().catch(err=>{console.error(err);process.exit(1)});
