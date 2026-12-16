import {createClient} from "npm:@supabase/supabase-js@2.90.1";
import webPush from "npm:web-push@3.6.7";
import {body,endpoint,readJson,reminders,subscription} from "./validation.ts";
const env=(k:string)=>Deno.env.get(k)?.trim()??"";
const allowed=new Set(env("KEEPYAI_PUSH_ALLOWED_ORIGINS").split(",").map(s=>s.trim()).filter(Boolean));
const supabaseUrl=env("SUPABASE_URL"), anon=env("SUPABASE_ANON_KEY"), adminKey=env("SUPABASE_SERVICE_ROLE_KEY");
const subject=env("KEEPYAI_VAPID_SUBJECT"), publicKey=env("KEEPYAI_VAPID_PUBLIC_KEY"), privateKey=env("KEEPYAI_VAPID_PRIVATE_KEY"), cronKey=env("KEEPYAI_PUSH_CRON_SECRET");
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=supabaseUrl&&adminKey?createClient(supabaseUrl,adminKey,opts):null;
const auth=supabaseUrl&&anon?createClient(supabaseUrl,anon,opts):null;

type Keys={auth:string,p256dh:string};
type Status="accepted"|"gone"|"retry"|"drop";
async function equalSecret(input:string,expected:string){
 if(expected.length<43||input.length!==expected.length)return false;
 const encoder=new TextEncoder();
 const hashes=await Promise.all([input,expected].map(s=>crypto.subtle.digest("SHA-256",encoder.encode(s))));
 const [a,b]=hashes.map(h=>new Uint8Array(h));let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
 return diff===0;
}
async function send(target:string,keys:Keys,phrase:string,id?:string):Promise<Status>{
 try{
  const verified=await subscription({endpoint:target,keys});
  const details=webPush.generateRequestDetails(verified,JSON.stringify({title:"KeepyAI",body:body(phrase),...(id?{id}:{})}),{
    TTL:300,urgency:"normal",contentEncoding:"aes128gcm",vapidDetails:{subject,publicKey,privateKey}
  });
  const headers=new Headers();
  for(const [name,value] of Object.entries(details.headers))if(name.toLowerCase()!=="content-length")headers.set(name,String(value));
  const packet=details.body===null?null:Uint8Array.from(details.body);
  const response=await fetch(endpoint(details.endpoint),{method:"POST",headers,body:packet,redirect:"error",signal:AbortSignal.timeout(6000)});
  const status=response.status;
  try{await response.body?.cancel()}catch{ /* status remains usable */ }
  if(status>=200&&status<300)return "accepted";
  if(status===404||status===410)return "gone";
  if(status===429||status>=500)return "retry";
  return "drop";
 }catch{return "retry"}
}
type Job={endpoint:string,id:string,body:string,keys:Keys,lease:string,attempt:number};
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")??"";
 const cors:Record<string,string>={"Vary":"Origin","Cache-Control":"no-store"};
 if(origin&&allowed.has(origin))Object.assign(cors,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"});
 const respond=(status:number,result:Record<string,unknown>)=>Response.json(result,{status,headers:cors});
 const fail=(status:number,code:string)=>respond(status,{ok:false,code});
 if(origin&&!allowed.has(origin))return fail(403,"origin");
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return fail(405,"method");
 if(!admin||!auth||!publicKey||!privateKey||!subject||cronKey.length<43)return fail(503,"unavailable");
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return fail(415,"content_type");
 let payload:any;
 try{payload=await readJson(req);if(!payload||Array.isArray(payload)||typeof payload!=="object")throw Error("payload")}catch{return fail(400,"invalid")}
 const action=payload.action;
 try{
  if(action==="dispatch"){
   if(origin||!(await equalSecret(req.headers.get("x-keepyai-cron")??"",cronKey)))return fail(401,"unauthorized");
   const {data,error}=await admin.rpc("keepyai_push_claim");
   if(error)return fail(503,"unavailable");
   const jobs=(data??[]) as Job[];
   let saveFailures=0;
   for(let i=0;i<jobs.length;i+=6)await Promise.all(jobs.slice(i,i+6).map(async job=>{
    const result=await send(job.endpoint,job.keys,job.body,job.id);
    const persisted=await admin.rpc("keepyai_push_finish",{e:job.endpoint,i:job.id,l:job.lease,result,k:job.keys});
    if(persisted.error)saveFailures++;
   }));
   return saveFailures?fail(503,"unavailable"):respond(200,{ok:true,processed:jobs.length});
  }
  if(!["subscribe","unsubscribe","test","sync"].includes(action))return fail(400,"invalid");
  const token=/^Bearer ([A-Za-z0-9._-]{20,8192})$/.exec(req.headers.get("authorization")??"")?.[1];
  if(!token)return fail(401,"unauthorized");
  const checked=await auth.auth.getUser(token);const user=checked.data.user;
  if(checked.error||!user||user.is_anonymous||user.role!=="authenticated")return fail(401,"unauthorized");
  let target="",data:unknown={},phrase="";
  try{
   if(action==="subscribe"){const sub=await subscription(payload.subscription);target=sub.endpoint;data=sub.keys;}
   else{target=endpoint(payload.endpoint);if(action==="sync")data=reminders(payload.reminders);if(action==="test")phrase=body(payload.body);}
  }catch{return fail(400,"invalid")}
  const db=await admin.rpc("keepyai_push_client",{u:user.id,a:action,e:target,data});
  if(db.error)return fail(503,"unavailable");
  if(!db.data?.ok){
   const code=db.data?.code??"unavailable";
   return fail(code==="rate"?429:code==="missing"?404:code==="cap"?409:503,code);
  }
  if(action==="test"){
   const status=await send(target,db.data.keys,phrase);
   if(status==="gone"){
    await admin.rpc("keepyai_push_prune",{u:user.id,e:target,k:db.data.keys});
    return fail(410,"gone");
   }
   if(status!=="accepted")return fail(502,"gateway");
  }
  return respond(200,{ok:true});
 }catch{return fail(503,"unavailable")}
});
