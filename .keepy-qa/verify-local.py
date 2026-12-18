from pathlib import Path
from tempfile import TemporaryDirectory
import os,re,shutil,subprocess,sys,time,json
from playwright.sync_api import sync_playwright,expect
r=Path(os.environ.get('KEEPY_CANDIDATE_DIR',Path(__file__).parent.parent))
def btn(p,n):return p.get_by_role('button',name=n,exact=True)
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 path=Path(tmp);shutil.copytree(r,path,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.git','.keepy-qa'));j=re.findall(r'assets/index-[a-f0-9]+\.js',(path/'index.html').read_text())[0];s=(path/j).read_text()
 def patch(old,new):
  global s
  assert s.count(old)==1,old
  s=s.replace(old,new)
 patch('const r=s?Fh+":user:"+s.user.id:Fh;return o.jsx(_1,{scope:r,email:s?.user.email,registrationName:s?.user.user_metadata?.display_name,signOut:t,','const r=Fh+":user:fixture";return o.jsx(_1,{scope:r,email:"test@invalid",registrationName:"Fixture",signOut:async()=>{},')
 old='const {data,error}=await rn.auth.getSession();if(error)throw error;const id=';assert s.count(old)==2
 s=s.replace(old, 'const {data,error}={data:{session:window.currentOwner===null?null:{user:{id:window.currentOwner}}},error:null};if(error)throw error;const id=')
 patch('const {data,error}=await rn.auth.getSession(),id=data?.session?.user?.id;', 'const {data,error}={data:{session:window.currentOwner===null?null:{user:{id:window.currentOwner}}},error:null},id=data?.session?.user?.id;')
 patch('const{data:t,error:a}=await rn.functions.invoke("keepyai-push",{body:s,timeout:14e3});','const {data:t,error:a}=(()=>{if(s.action==="subscribe"){window.legacy=s.subscription;window.subscribeCalls++;}else if(s.action==="unsubscribe"){window.legacy=null;window.unsubscribes++;}return {data:{ok:true},error:null}})();')
 patch('const {data,error}=await rn.rpc(name,args);',"""const {data,error}=(()=>{if(name==='keepy_campaign_account_service')return {data:window.accountOn};if(name==='keepy_campaign_set_account_service'){window.accountOn=args.p_enabled;return {data:true}}if(name==='keepy_general_receiver_state')return {data:true};if(name==="keepy_campaign_pilot_state"){window.pilot++;return {data:"invite"}}if(name==="keepy_general_exact_categories"){
 const x=window.categories;if(window.legacy?.endpoint!==args.p_endpoint||window.legacy?.keys?.auth!==args.p_keys.auth||window.currentOwner!=="fixture")return {data:null};
 if(args.p_action==="read")return {data:{...x}};
 if(args.p_expected_revision!==x.revision)return {data:null};
 if(args.p_action==="news"||args.p_action==="marketing")x[args.p_action]=args.p_enabled;
 x.revision++;x.exact=true;x.timezone=args.p_timezone;return {data:{...x}}
 }if(name==="keepy_general_service_ready"){window.readiness++;return {data:window.legacy?.endpoint===args.p_endpoint&&window.legacy?.keys?.auth===args.p_keys.auth&&window.accountOn&&window.currentOwner==="fixture"}}return {data:null}})();""")
 patch("const {data,error}=await rn.functions.invoke('keepy-broadcast-campaign',{body:payload,timeout:payload.action==='dispatch_general'?35000:10000});","window.unwanted=true;throw Error('must never send'); const data=null,error=null;")
 (path/j).write_text(s)
 port=39587;host=f'http://127.0.0.1:{port}/';server=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--bind','127.0.0.1','--directory',str(path)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.4)
 try:
  b=pw.chromium.launch(executable_path=os.environ.get('KEEPY_CHROMIUM_PATH'),args=['--single-process','--no-sandbox'])
  c=b.new_context(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True);c.route('**/*',lambda route:route.continue_() if route.request.url.startswith(host) else route.abort())
  c.add_init_script("""window.currentOwner='fixture';window.accountOn=true;window.categories={news:false,marketing:false,revision:0,exact:false,quiet_start:null,quiet_end:null};window.readiness=window.pilot=window.prompts=window.subscribeCalls=window.unsubscribes=0;window.freshN=0;window.os='default';window.sub=null;window.legacy=null;
  Object.defineProperty(Notification,'permission',{get:()=>window.os});Notification.requestPermission=async()=>{window.prompts++;return window.os='granted'};
  PushManager.prototype.getSubscription=async()=>{if(window.throwSub)throw Error('offline');return window.sub};PushManager.prototype.subscribe=async()=>{let id=++window.freshN;let endpoint='https://push.invalid/device-'+id;return window.sub={endpoint,toJSON:()=>({endpoint,keys:{auth:'auth-key-'+id,p256dh:'public-key'}}),unsubscribe:async()=>{window.sub=null;window.unsubscribes++;return true}}};""")
  p=c.new_page();p.set_default_timeout(7000);p.goto(host)
  if btn(p,'Продолжить без входа').count():btn(p,'Продолжить без входа').click()
  p.wait_for_function('!!navigator.serviceWorker.controller')
  btn(p,'Профиль').click();p.get_by_role('button',name=re.compile('Системные пуши')).first.click()
  device=p.get_by_role('region',name='Важные сообщения',exact=True)
  expect(device.get_by_role('status').first).to_contain_text('Разреши их в настройках устройства')

  assert p.evaluate('[window.prompts,window.readiness]')==[0,0]
  btn(p,'Включить системные уведомления').click()
  expect(device.get_by_role('status').first).to_contain_text('Подключено для важных сообщений.')
  category=p.get_by_role('region',name='Получать рассылки',exact=True)
  news=category.get_by_role('switch',name='Новости Keepy');expect(news).to_be_enabled();news.click();expect(news).to_have_attribute('aria-checked','true')
  policy="async()=>{const scope=new URL('./',location.href).href;const local=n=>caches.match(new URL('.'+n,scope),{cacheName:n+':'+scope}).then(r=>r?.json());const one=await local('keepy-service-policy'),two=await local('keepy-general-policy');return [one?.enabled,two?.news]}"
  assert p.evaluate(policy)==[True,True]
  p.evaluate("window.currentOwner=null;window.dispatchEvent(new Event('focus'))")
  c.set_offline(True);p.wait_for_timeout(1250);assert p.evaluate(policy)==[True,True]
  p.evaluate("window.throwSub=true;window.dispatchEvent(new Event('focus'))");p.wait_for_timeout(1250);assert p.evaluate(policy)==[True,True]
  c.set_offline(False);p.evaluate("window.currentOwner='fixture';window.throwSub=false;window.dispatchEvent(new Event('focus'))")
  expect(device.get_by_role('status').first).to_contain_text('Подключено для важных сообщений.')
  assert p.evaluate(policy)==[True,True]
  p.evaluate("window.legacy=null;navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'keepy-push-subscription-changed'}}))")
  expect(device.get_by_role('status').first).to_contain_text('Сервер не подтвердил')
  p.wait_for_timeout(250);assert p.evaluate(policy)==[False,False]
  device.get_by_role('button',name='Переподключить уведомления').click()
  expect(device.get_by_role('status').first).to_contain_text('Подключено для важных сообщений.')
  assert p.evaluate('window.prompts===1&&window.subscribeCalls===2&&window.legacy.endpoint.endsWith("-2")')
  p.evaluate("window.currentOwner='different';window.throwSub=true;window.dispatchEvent(new Event('focus'))");p.wait_for_timeout(400)
  assert p.evaluate(policy)==[False,False]
  print('PASS stable authorized policies survive offline null session and transient PushManager error; change rechecks once; old route is replaced only via user reconnect, no extra permission; wrong owner closes policy.')
  b.close()
 finally:server.terminate();server.wait()
