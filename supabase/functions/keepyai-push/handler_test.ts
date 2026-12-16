import webPush from "npm:web-push@3.6.7";
const check=(condition:unknown, msg:string)=>{if(!condition)throw Error(msg)};
Deno.test("HTTP route rejects unverified users and tests encrypted delivery through mock gateway",async()=>{
 const creds=webPush.generateVAPIDKeys();
 const env={
  SUPABASE_URL:"https://stub-auth.supabase.co",SUPABASE_ANON_KEY:"stub-anon",
  SUPABASE_SERVICE_ROLE_KEY:"stub-admin",KEEPYAI_VAPID_SUBJECT:"mailto:dev@example.com",
  KEEPYAI_VAPID_PUBLIC_KEY:creds.publicKey,KEEPYAI_VAPID_PRIVATE_KEY:creds.privateKey,
  KEEPYAI_PUSH_CRON_SECRET:"a".repeat(64),KEEPYAI_PUSH_ALLOWED_ORIGINS:"https://keepyai.test",
 };
 Object.entries(env).forEach(([k,v])=>Deno.env.set(k,v));
 const local=globalThis.fetch;
 const testKeys=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
 const enc=(x:Uint8Array)=>btoa(String.fromCharCode(...x)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
 const keys={auth:enc(crypto.getRandomValues(new Uint8Array(16))),p256dh:enc(new Uint8Array(await crypto.subtle.exportKey("raw",testKeys.publicKey)))};
 const endpoint="https://web.push.apple.com/AaBb12345678";
 const user={id:"00000000-0000-4000-8000-000000000001",role:"authenticated"};
 const token="test.test.testtesttesttest";
 let gateway=201,sent=0,pruned=0;
 globalThis.fetch=async (input,init)=>{
  const raw=typeof input==="string"?input:(input instanceof URL?input.href:input.url);
  const u=new URL(raw);
  if(u.hostname==="localhost")return local(input,init);
  if(u.hostname==="stub-auth.supabase.co"&&u.pathname==="/auth/v1/user")return new Headers(init?.headers).get("authorization")==="Bearer "+token?Response.json(user):Response.json({}, {status:401});
  if(u.hostname==="stub-auth.supabase.co"&&u.pathname.endsWith("/keepyai_push_client")){
   const p=JSON.parse(String(init?.body));
   check(p.u===user.id,"wrong authenticated UID");
   return Response.json({ok:true,keys});
  }
  if(u.hostname==="stub-auth.supabase.co"&&u.pathname.endsWith("/keepyai_push_claim"))return Response.json([]);
  if(u.hostname==="stub-auth.supabase.co"&&u.pathname.endsWith("/keepyai_push_prune")){pruned++;return Response.json(null)}
  if(raw===endpoint){
   sent++;const h=new Headers(init?.headers);
   check(h.get("content-encoding")==="aes128gcm","payload not encrypted");
   check((h.get("authorization")??"").startsWith("vapid "),"no VAPID");
   check(init?.redirect==="error","redirects enabled");
   check(init?.body instanceof Uint8Array&&init.body.length>80,"missing encrypted payload");
   return new Response(null,{status:gateway});
  }
  throw Error("unexpected destination");
 };
 const serverFactory=Deno.serve;
 const controller=new AbortController();
 let server:Deno.HttpServer<Deno.NetAddr>|undefined;
 Deno.serve=((handler:Deno.ServeHandler<Deno.NetAddr>)=>{
  server=serverFactory({port:0,hostname:"127.0.0.1",signal:controller.signal,onListen:()=>{}},handler);
  return server;
 }) as typeof Deno.serve;
 try{
  await import("./index.ts");
  const addr=server!.addr;
  const call=(body:unknown,headers:Record<string,string>={})=>local("http://"+addr.hostname+":"+addr.port,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)});
  const browser={origin:"https://keepyai.test",authorization:"Bearer "+token};
  check((await call({action:"test",endpoint,body:"Пример"})).status===401,"anonymous call accepted");
  check((await call({action:"test",endpoint,body:"Пример"},{...browser,origin:"https://others.test"})).status===403,"foreign origin accepted");
  check((await call({action:"dispatch"},browser)).status===401,"browser can dispatch");
  check((await call({action:"dispatch"},{"x-keepyai-cron":env.KEEPYAI_PUSH_CRON_SECRET})).status===200,"cron rejected");
  check((await call({action:"subscribe",subscription:{endpoint,keys}},browser)).status===200,"subscribe failed");
  check((await call({action:"test",endpoint,body:"Пример"},browser)).status===200&&sent===1,"accepted test failed");
  gateway=410;
  check((await call({action:"test",endpoint,body:"Пример"},browser)).status===410&&pruned===1,"stale endpoint not pruned");
 }finally{controller.abort();await server?.finished;Deno.serve=serverFactory;globalThis.fetch=local;Object.keys(env).forEach(k=>Deno.env.delete(k));}
});
