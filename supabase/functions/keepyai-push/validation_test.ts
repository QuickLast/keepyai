import {body,endpoint,reminders,subscription,readJson} from "./validation.ts";
const once=(ok:unknown)=>{if(!ok)throw Error("assertion")};
function reject(fn:()=>unknown){let threw=false;try{fn()}catch{threw=true}once(threw)}
const path="abcdEF12345_67";
Deno.test("fixed gateway names, standard paths, canonical HTTPS",()=>{
 for(const url of [
  "https://web.push.apple.com/"+path,
  "https://fcm.googleapis.com/fcm/send/"+path,
  "https://updates.push.services.mozilla.com/wpush/v2/"+path
 ])once(endpoint(url)===url);
 for(const url of [
  "https://web.push.apple.com:444/"+path,
  "https://web.push.apple.com:443/"+path,
  "https://web.push.apple.com.invalid/"+path,
  "http://web.push.apple.com/"+path,
  "https://web.push.apple.com/"+path+"?debug=1",
  "https://web.push.apple.com/admin/"+path,
 ])reject(()=>endpoint(url));
});
Deno.test("actual P-256 point and secret lengths",async()=>{
 const p=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
 const enc=(x:Uint8Array)=>btoa(String.fromCharCode(...x)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
 const sub={endpoint:"https://web.push.apple.com/"+path,keys:{auth:enc(crypto.getRandomValues(new Uint8Array(16))),p256dh:enc(new Uint8Array(await crypto.subtle.exportKey("raw",p.publicKey)))}};
 once((await subscription(sub)).keys.p256dh===sub.keys.p256dh);
 let threw=false;try{await subscription({...sub,keys:{...sub.keys,p256dh:enc(Uint8Array.from({length:65},(_,i)=>i===0?4:0))}})}catch{threw=true}once(threw);
});
Deno.test("bounded schedules, unicode body, and capped stream",async()=>{
 const now=Date.now();const rec={id:"test-1",body:"Пора начать.",at:new Date(now+17_000).toISOString()};
 once(reminders([rec],now)[0].body===rec.body);
 reject(()=>reminders([rec,rec],now));reject(()=>reminders([{...rec,at:new Date(now-65_000).toISOString()}],now));
 reject(()=>body("a".repeat(161)));reject(()=>body("foo\nbar"));
 let threw=false;try{await readJson(new Request("https://local.invalid",{method:"POST",body:'"abcdef"'}),2)}catch{threw=true}once(threw);
});
