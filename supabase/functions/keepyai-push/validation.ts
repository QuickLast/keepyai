const text = new TextEncoder();
const paths: Record<string, RegExp> = {
 "web.push.apple.com": /^\/[A-Za-z0-9_=-]{12,1024}$/,
 "fcm.googleapis.com": /^\/fcm\/send\/[A-Za-z0-9_:=.-]{12,1024}$/,
 "updates.push.services.mozilla.com": /^\/wpush\/v[12]\/[A-Za-z0-9_=-]{12,1024}$/,
};
export function endpoint(input: unknown): string {
 if(typeof input!=="string"||input.length>1200||!/^https:\/\/[a-z0-9.]+\//.test(input))throw Error("endpoint");
 const u=new URL(input);
 if(!paths[u.hostname]?.test(u.pathname)||u.href!==input||u.port||u.username||u.password||u.search||u.hash)throw Error("endpoint");
 return input;
}
function decoded(x:unknown,size:number):Uint8Array<ArrayBuffer>{
 if(typeof x!=="string"||!new RegExp("^[A-Za-z0-9_-]{"+Math.ceil(size*8/6)+"}$").test(x))throw Error("keys");
 const s=atob(x.replace(/-/g,"+").replace(/_/g,"/"));const a=Uint8Array.from(s,c=>c.charCodeAt(0));
 if(a.length!==size||btoa(s).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")!==x)throw Error("keys");return a;
}
export async function subscription(input:any) {
 if(!input||typeof input!=="object")throw Error("subscription");
 const p256dh=input.keys?.p256dh,auth=input.keys?.auth;
 const point=decoded(p256dh,65);decoded(auth,16);
 // Some WebCrypto implementations accept a raw point at import before use.
 // Reject coordinates not on P-256 before allowing them into the database.
 const p=0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
 const b=0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
 const coordinate=(start:number)=>point.slice(start,start+32).reduce((n,v)=>(n<<8n)+BigInt(v),0n);
 const x=coordinate(1),y=coordinate(33);
 if(point[0]!==4||x>=p||y>=p||(y*y-x*x*x+3n*x-b)%p!==0n)throw Error("keys");
 await crypto.subtle.importKey("raw",point,{name:"ECDH",namedCurve:"P-256"},false,[]);
 return {endpoint:endpoint(input.endpoint),keys:{p256dh:p256dh as string,auth:auth as string}};
}
export function body(input:unknown):string{
 if(typeof input!=="string"||!input.trim()||[...input].length>160||text.encode(input).length>480||/[\u0000-\u001f\u007f]/.test(input))throw Error("body");
 return input.trim();
}
export function reminders(input: unknown, now=Date.now()){
 if(!Array.isArray(input)||input.length>24)throw Error("reminders");
 const seen=new Set<string>();
 return input.map(r=>{
  if(!r||typeof r.id!=="string"||!/^[-A-Za-z0-9_:/]{1,128}$/.test(r.id)||seen.has(r.id)||typeof r.at!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(r.at))throw Error("reminder");
  const at=new Date(r.at);const ts=+at;
  if(!Number.isFinite(ts)||ts<now-60_000||ts>now+14*86400_000)throw Error("at");
  seen.add(r.id);return {id:r.id,at:at.toISOString(),body:body(r.body)};
 });
}
export async function readJson(req:Request,max=24576){
 if(!req.body)throw Error("body");
 const reader=req.body.getReader();const decoder=new TextDecoder("utf-8",{fatal:true});let str="",n=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();throw Error("size")}str+=decoder.decode(value,{stream:true})}return JSON.parse(str+decoder.decode())}
 finally{reader.releaseLock()}
}
