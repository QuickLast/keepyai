"""Integration with simulated OS PushManager and intercepted Auth / Edge responses."""
import sys, os, time, base64, json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro
origin=sys.argv[1]
def b64(s): return base64.urlsafe_b64encode(json.dumps(s).encode()).decode().rstrip('=')
now=int(time.time())
uid='00000000-0000-4000-8000-000000000001'
session={'access_token':'.'.join([b64({'alg':'HS256','typ':'JWT'}),b64({'sub':uid,'iat':now,'exp':now+3600}),'dGVzdA']), 'token_type':'bearer','expires_in':3600,'refresh_token':'mock-token','user':{'id':uid,'email':'push@example.test','aud':'authenticated','role':'authenticated','created_at':'2026-01-01T00:00:00Z','app_metadata':{},'user_metadata':{}}}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844})
 c.add_init_script("""
   let subscription = null;
   let permission = 'default';
   Object.defineProperty(Notification,'permission',{get(){return permission}});
   Notification.requestPermission = ()=>{permission='granted';return Promise.resolve(permission)};
   const endpoint='https://web.push.apple.com/fake-test-endpoint';
   PushManager.prototype.getSubscription=async()=>subscription;
   PushManager.prototype.subscribe=async(options)=>{
     if(!options.userVisibleOnly||options.applicationServerKey.byteLength!==65)throw Error('Missing VAPID key');
     return subscription={endpoint,toJSON(){return {endpoint,keys:{auth:'fake',p256dh:'fake'}}},unsubscribe:async()=>{subscription=null;return true}};
   };
 """)
 calls=[]
 hdr={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','X-Supabase-Api-Version':'2024-01-01','Access-Control-Expose-Headers':'X-Supabase-Api-Version'}
 def mock(route):
  req=route.request; path=urlparse(req.url).path
  if req.method=='OPTIONS':return route.fulfill(status=204,headers=hdr,body='')
  if path.endswith('/token'):return route.fulfill(status=200,headers=hdr,json=session)
  if path.endswith('/logout'):return route.fulfill(status=204,headers=hdr,body='')
  if path.endswith('/keepyai-push'):
   assert req.headers['authorization']==f'Bearer {session["access_token"]}'
   calls.append(req.post_data_json)
   return route.fulfill(status=200,headers=hdr,json={'ok':True})
  raise AssertionError(path)
 c.route('https://keepy-test.supabase.co/**',mock)
 p=c.new_page(); p.goto(origin);skip_intro(p)
 roles=lambda role,name:p.get_by_role(role,name=name,exact=True)
 profile=lambda:roles('button','Профиль').click()
 def settle(predicate):
  for _ in range(50):
   if predicate(): return
   p.wait_for_timeout(100)
  assert predicate(),calls
 expect(roles('heading','Сегодня')).to_be_visible()
 profile()
 roles('button','Экран блокировки').click()
 expect(roles('heading','Экран блокировки')).to_be_visible()
 assert 'Войди в аккаунт' in p.get_by_label('Системные уведомления').inner_text()
 roles('button','Войти в аккаунт').click()
 p.get_by_label('Почта').fill('push@example.test');p.get_by_label('Пароль').fill('mock-pass');roles('button','Войти').click()
 expect(roles('heading','Сегодня')).to_be_visible()
 p.evaluate("""([uid])=>{const key='keepi-ai.v1:user:'+uid;const state=JSON.parse(localStorage.getItem(key));const at=new Date(Date.now()+3600000);
   const p=n=>String(n).padStart(2,'0');state.tasks.push({id:'private',title:'Private task title',date:[at.getFullYear(),p(at.getMonth()+1),p(at.getDate())].join('-'),time:[p(at.getHours()),p(at.getMinutes())].join(':'),minutes:25,lead:0,steps:[],done:false});localStorage.setItem(key,JSON.stringify(state));}""",[uid])
 p.reload()
 p.wait_for_function('navigator.serviceWorker.controller !== null')
 profile();roles('button','Экран блокировки').click()
 roles('button','Включить системные уведомления').click()
 expect(roles('button','Отправить тестовый пуш')).to_be_visible()
 settle(lambda:any(x['action']=='sync' and x['reminders'] for x in calls))
 assert 'Private task title' not in json.dumps(calls,ensure_ascii=False)
 names=roles('switch','Показывать название задачи в пуше')
 expect(names).not_to_be_checked()
 names.click()
 expect(names).to_be_checked()
 p.wait_for_function("""async()=>{const reg=await navigator.serviceWorker.getRegistration();
   const entry=await caches.match(new URL('.keepyai-notifications',reg.scope),{cacheName:'keepyai-notification-context:'+reg.scope});
   const context=await entry?.json();return Object.values(context?.items??{}).some(item=>item.name==='Private task title')}""")
 assert 'Private task title' not in json.dumps(calls,ensure_ascii=False)
 roles('button','Отправить тестовый пуш').click()
 expect(p.get_by_text('Тестовый пуш отправлен.',exact=False)).to_be_visible()
 roles('button','Назад').click();p.get_by_role('button',name='Тихие часы').click();roles('switch','Напоминать о задачах').click()
 settle(lambda:any(x['action']=='sync' and not x['reminders'] for x in calls))
 roles('button','Экран блокировки').click();roles('button','Выключить на этом устройстве').click()
 expect(roles('button','Включить системные уведомления')).to_be_visible()
 assert [x['action'] for x in calls].count('subscribe')==1
 assert calls[-1]['action']=='unsubscribe'
 print('PASS: guest gate, auth scope, Web Push activation, private schedules, test, opt-out and unsubscribe')
