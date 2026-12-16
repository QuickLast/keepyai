"""Run against configured test build with intercepted, local-only Supabase responses."""
import sys, os, time, base64, json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,create_task
origin=sys.argv[1]
public_demo='--public-demo' in sys.argv
def b64(s): return base64.urlsafe_b64encode(json.dumps(s).encode()).decode().rstrip('=')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844}); ids={}; users={}; tokens={}
 def mock(route):
  req=route.request; path=urlparse(req.url).path
  hdr={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS','X-Supabase-Api-Version':'2024-01-01','Access-Control-Expose-Headers':'X-Supabase-Api-Version'}
  if req.method=='OPTIONS':return route.fulfill(status=204,headers=hdr,body='')
  if path.endswith('/logout'):return route.fulfill(status=204,headers=hdr,body='')
  values=req.post_data_json
  if path.endswith('/user') and req.method=='PUT':
   current=users[tokens[req.headers['authorization'].split()[-1]]]
   current['user_metadata'].update(values['data'])
   return route.fulfill(status=200,headers=hdr,json=current)
  email=values['email']
  if path.endswith('/signup'): ids[email]='00000000-0000-4000-8000-'+str(len(ids)+1).zfill(12)
  if email not in ids or values['password']!='local-only-pass':return route.fulfill(status=400,headers=hdr,json={'code':'invalid_credentials','error_code':'invalid_credentials','msg':'Invalid login credentials'})
  uid=ids[email]; now=int(time.time())
  token='.'.join([b64({'alg':'HS256','typ':'JWT'}),b64({'sub':uid,'iat':now,'exp':now+3600}), 'dGVzdA'])
  if path.endswith('/signup'): users[email]={'id':uid,'email':email,'aud':'authenticated','role':'authenticated','created_at':'2026-01-01T00:00:00Z','app_metadata':{},'user_metadata':values['data']}
  tokens[token]=email; user=users[email]
  route.fulfill(status=200,headers=hdr,json={'access_token':token,'token_type':'bearer','expires_in':3600,'refresh_token':'mock-'+uid,'user':user})
 c.route('https://keepy-test.supabase.co/**',mock)
 p=c.new_page(); p.goto(origin)
 def open_login():
  p.get_by_role('navigation').get_by_role('button',name='Профиль').click()
  p.get_by_role('button',name='Войти в аккаунт').click()
  expect(p.get_by_role('heading',name='Войти в KeepyAI')).to_be_visible()
 if public_demo:
  skip_intro(p)
  expect(p.get_by_role('heading',name='Сегодня')).to_be_visible()
  open_login()
  expect(p.get_by_text('Публичный тест.',exact=False)).to_be_visible()
  p.get_by_role('button',name='Продолжить без входа').click()
  expect(p.get_by_role('heading',name='Сегодня')).to_be_visible()
  open_login()
 expect(p.get_by_role('heading',name='Войти в KeepyAI')).to_be_visible()
 p.evaluate("""localStorage.setItem('keepi-ai.v1', JSON.stringify({guestSentinel:true}))""")
 def auth(email,create=False,secret='local-only-pass'):
  expect(p.get_by_label('Как к вам обращаться?')).to_have_count(0)
  if create:
   p.get_by_role('button',name='Создать аккаунт',exact=True).click()
   p.get_by_label('Как к вам обращаться?').fill('  Анна  ' if email.startswith('one') else 'Борис')
  p.get_by_label('Почта').fill(email);p.get_by_label('Пароль').fill(secret)
  p.get_by_role('button',name='Зарегистрироваться' if create else 'Войти',exact=True).click()
 def task(title):create_task(p,title)
 def logout():
  p.get_by_role('navigation').get_by_role('button',name='Профиль').click()
  p.get_by_role('button',name='Выйти из аккаунта').click()
  expect(p.get_by_role('heading',name='Войти в KeepyAI')).to_be_visible()
 auth('one@example.test',True);expect(p.get_by_role('heading',name='Сегодня')).to_be_visible();task('Задача A')
 p.reload();expect(p.get_by_role('heading',name='Задача A')).to_be_visible()
 p.get_by_role('navigation').get_by_role('button',name='Профиль').click()
 expect(p.get_by_role('heading',name='Анна',exact=True)).to_be_visible()
 assert users['one@example.test']['user_metadata']['display_name']=='Анна'
 p.get_by_role('button',name='Аккаунт и данные').click()
 expect(p.get_by_text('one@example.test',exact=True)).to_be_visible()
 expect(p.get_by_role('button',name='Скачать копию')).to_have_count(0)
 p.get_by_label('Имя',exact=True).fill('Аня')
 p.get_by_role('button',name='Сохранить',exact=True).click()
 expect(p.get_by_role('heading',name='Аня',exact=True)).to_be_visible()
 assert users['one@example.test']['user_metadata']['display_name']=='Аня'
 logout()
 auth('two@example.test',True);expect(p.get_by_role('heading',name='Сегодня')).to_be_visible()
 expect(p.get_by_role('heading',name='Задача A')).to_have_count(0); task('Задача B')
 p.get_by_role('navigation').get_by_role('button',name='Профиль').click()
 expect(p.get_by_role('heading',name='Борис')).to_be_visible();logout()
 auth('one@example.test',secret='wrong');expect(p.get_by_role('alert')).to_contain_text('Проверь почту и пароль')
 auth('one@example.test');expect(p.get_by_role('heading',name='Задача A')).to_be_visible()
 expect(p.get_by_role('heading',name='Задача B')).to_have_count(0)
 p.evaluate('navigator.serviceWorker.ready');p.wait_for_function('navigator.serviceWorker.controller !== null')
 c.set_offline(True);p.reload();expect(p.get_by_role('heading',name='Задача A')).to_be_visible()
 p.get_by_role('navigation').get_by_role('button',name='Профиль').click()
 expect(p.get_by_role('heading',name='Аня',exact=True)).to_be_visible()
 assert 'local-only-pass' not in p.evaluate('JSON.stringify(localStorage)')
 assert p.evaluate("JSON.parse(localStorage.getItem('keepi-ai.v1')).guestSentinel")
 print('PASS mocked auth transport: signup A/B, failed password, login, signed-in reload offline, logout, UID isolation, untouched guest storage, no persistence of password')
