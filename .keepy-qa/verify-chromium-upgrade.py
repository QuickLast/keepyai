from pathlib import Path
import argparse, os
import hashlib,json,re,threading,time
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description='Loopback/instrumented Chromium worker-upgrade regression; never sends a real push')
parser.add_argument('--old',default='keepy-0219-admin/candidate')
parser.add_argument('--new',default='keepy-0220-stability/candidate')
parser.add_argument('--chromium',default=os.getenv('KEEPY_TEST_CHROMIUM','/tmp/keepy-night-qa/chromium'))
parser.add_argument('--port',type=int,default=39928)
args=parser.parse_args()
old=Path(args.old).resolve(); new=Path(args.new).resolve(); use_mock=False
assert old.exists() and new.exists()
state={'folder':old,'upgrade':False,'receipts':[]}
instrument=r"""
const _qa={push:null,cases:[],ep:'https://push.invalid/me',keys:{p256dh:'abc',auth:'def'},shows:[]};
const qaNative=self.addEventListener.bind(self);
self.addEventListener=(type,listener,...args)=>{if(type==='push')_qa.push=listener;return qaNative(type,listener,...args)};
Object.defineProperty(self.registration.pushManager,'getSubscription',{value:async()=>({endpoint:_qa.ep,toJSON:()=>({keys:_qa.keys})})});
Object.defineProperty(self.registration,'showNotification',{value:async(title,opts)=>{_qa.shows.push({title,body:opts.body})}});
qaNative('message',evt=>{
 const p=evt.data?.__fixture;if(!p)return;
 evt.waitUntil((async()=>{
  if(p.ep!==undefined)_qa.ep=p.ep;if(p.keys!==undefined)_qa.keys=p.keys;
  if(p.tag==='background')evt.ports[0]?.postMessage('scheduled');
  if(p.delay)await new Promise(r=>setTimeout(r,p.delay));
  const cc=(await clients.matchAll({includeUncontrolled:true,type:'window'})).filter(c=>c.url.startsWith(self.registration.scope)).length;
  _qa.shows=[];let task;
  if(p.payload)_qa.push({data:{json:()=>p.payload},waitUntil:v=>{task=v}});
  await task;
  const result={shown:[..._qa.shows],clients:cc,version:VERSION,tag:p.tag};
  if(p.tag!=='background'&&evt.ports[0])evt.ports[0].postMessage(result);
  else await fetch(new URL('_qa_report',self.registration.scope),{method:'POST',body:JSON.stringify(result)});
 })());
});
"""
class H(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(state['folder']),**kw)
 def log_message(self,*a):pass
 def do_POST(self):
  if self.path=='/_qa_report':
   state['receipts'].append(json.loads(self.rfile.read(int(self.headers['Content-Length']))));self.send_response(204);self.end_headers();return
  self.send_error(404)
 def do_GET(self):
  if urlsplit(self.path).path=='/sw.js':
   if state.get('block_update'):
    self.send_error(503);return
   s=(state['folder']/'sw.js').read_text()
   if use_mock and state['upgrade']:
    s=re.sub(r"const VERSION='[^']+'","const VERSION='keepi-shell-local-mock-v2'",s)
   body=(instrument+s).encode();self.send_response(200);self.send_header('Content-Type','application/javascript');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body);return
  return super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',args.port),H);threading.Thread(target=srv.serve_forever,daemon=True).start();host=f'http://127.0.0.1:{args.port}/'
other=ThreadingHTTPServer(('127.0.0.1',args.port+10),H);threading.Thread(target=other.serve_forever,daemon=True).start();otherhost=f'http://127.0.0.1:{args.port+10}/'
scope='general';ep='https://push.invalid/me';keys={'p256dh':'abc','auth':'def'};fp=hashlib.sha256(json.dumps(['abc','def'],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
ident='8e25c4bf-f62a-4753-908e-fce7ec65fc58'
news={'kind':'keepy_campaign_v1','general':True,'id':ident,'campaignKind':'news','title':'Новости Keepy','body':'Тест обновления'}
offers={**news,'campaignKind':'marketing'};pilot={**news,'title':'Проверка рассылки Keepy','body':'Это контрольное уведомление для проверки доставки.'}
service={**news,'campaignKind':'service','title':'Работа Keepy восстановлена','body':'Ранее недоступные функции Keepy снова работают.'}
def ask(p,payload=None,** kw):
 return p.evaluate("""x=>new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error("worker fixture timeout")),3500);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data)};navigator.serviceWorker.controller.postMessage({__fixture:x},[channel.port2])})""",{**kw,'payload':payload})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--single-process'])
 c=b.new_context();c.route('**/*',lambda r:r.continue_() if r.request.url.startswith((host,otherhost)) or r.request.url=='about:blank' else r.abort())
 page=c.new_page();page.goto(host);page.wait_for_function('!!navigator.serviceWorker.controller')
 page.evaluate("""async ({fp,ep})=>{for(const t of ['general','service']){const k='keepy-'+t+'-policy',cache=await caches.open(k+':'+location.href);await cache.put(new URL('.'+k,location.href),Response.json(t==='general'?{endpoint:ep,fingerprint:fp,news:true,marketing:false,blocked:{}}:{endpoint:ep,fingerprint:fp,enabled:true}));}}""",{'fp':fp,'ep':ep})
 before=ask(page,news);assert len(before['shown'])==1 and not ask(page,offers)['shown'] and len(ask(page,service)['shown'])==1
 assert not ask(page,pilot)['shown']
 keys_before=page.evaluate('caches.keys()');assert len([k for k in keys_before if k.startswith('keepi:')])==1
 state['block_update']=True
 page.evaluate("async()=>{try{await(await navigator.serviceWorker.getRegistration()).update()}catch{}}")
 assert ask(page,news)['version']==before['version'] and len(ask(page,news)['shown'])==1
 state['block_update']=False
 state['folder']=old if use_mock else new;state['upgrade']=True
 page.evaluate("""()=>new Promise(async(resolve,reject)=>{const before=navigator.serviceWorker.controller,t=setTimeout(()=>reject(Error("no controllerchange")),5000);navigator.serviceWorker.addEventListener('controllerchange',()=>{if(navigator.serviceWorker.controller!==before){clearTimeout(t);resolve()}},{once:true});await(await navigator.serviceWorker.getRegistration()).update();})""")
 after=ask(page,news);assert after['version']!=before['version'] and len(after['shown'])==1
 keys_after=page.evaluate('caches.keys()');assert all(k in keys_after for k in keys_before if k.startswith('keepy-'));assert [k for k in keys_before if k.startswith('keepi:')]!=[k for k in keys_after if k.startswith('keepi:')]
 assert not ask(page,offers)['shown'];assert len(ask(page,service)['shown'])==1
 if not use_mock:assert len(ask(page,pilot)['shown'])==1;assert not ask(page,{**pilot,'pilot':True})['shown']
 p2=c.new_page();p2.goto('about:blank')
 assert ask(page,news,tag='background',delay=1300)=='scheduled'
 page.close()
 deadline=time.monotonic()+8
 while not state['receipts'] and time.monotonic()<deadline:p2.wait_for_timeout(125)
 assert len(state['receipts'])==1 and state['receipts'][0]['clients']==0 and len(state['receipts'][0]['shown'])==1,state['receipts']
 p2.goto(host);p2.wait_for_function('!!navigator.serviceWorker.controller')
 assert len(ask(p2,news)['shown'])==1;assert not ask(p2,news,ep='https://push.invalid/rotated')['shown']
 assert not ask(p2,news,ep=ep,keys={'p256dh':'rotated','auth':'def'})['shown'];assert len(ask(p2,news,keys=keys)['shown'])==1
 p2.evaluate("""()=>caches.delete('keepy-general-policy:'+location.href)""");assert not ask(p2,news)['shown'];assert len(ask(p2,service)['shown'])==1
 alt=c.new_page();alt.goto(otherhost);alt.wait_for_function('!!navigator.serviceWorker.controller');assert not ask(alt,news)['shown'] and not ask(alt,service)['shown']
 print('PASS .19→'+after['version']+': same SW scope/policy survives activation/no reload; no controlled open tab still shows existing News; unopened Offers remain denied, rotated endpoint/key denied, eviction/new origin fail closed, unaffected service still works, failed update keeps old registration serving. Synthetic local only.',flush=True)
 b.close()
srv.shutdown();other.shutdown()
