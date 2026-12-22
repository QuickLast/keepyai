from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlsplit
import json,os,sys,time,base64
root=Path(sys.argv[1]).resolve()
url='https://quicklast.github.io/keepyai/'
uid='00000000-1111-4444-9999-abcdef012345'
email='fixture@example.invalid'
user=dict(id=uid,email=email,user_metadata={'display_name':'Тест'},aud='authenticated',role='authenticated')
def enc(v):
 return base64.urlsafe_b64encode(json.dumps(v).encode()).decode().rstrip('=')
token=enc({'alg':'none'})+'.'+enc(dict(sub=uid,exp=int(time.time())+3600,aal='aal1'))+'.ZmFrZQ'
session=dict(access_token=token,refresh_token='fixture',token_type='bearer',expires_in=3600,user=user)
mode='none'
requests=[]
errors=[]
def route(r):
 u=r.request.url
 if u.startswith(url) and r.request.method=='GET':
  f=(root/(urlsplit(u).path[9:] or 'index.html')).resolve()
  if f.is_relative_to(root) and f.is_file(): return r.fulfill(path=f)
  return r.abort()
 path=urlsplit(u).path
 requests.append(path)
 if path=='/auth/v1/signup':return r.fulfill(json=user)
 if path=='/auth/v1/token':
  pwd=r.request.post_data_json['password']
  if pwd=='valid-fixture':return r.fulfill(json=session)
  if pwd=='fail-offline':return r.abort()
  return r.fulfill(status=400,json={'code':400,'error_code':'email_not_confirmed' if pwd=='unverified' else 'invalid_credentials','msg':'fixture'})
 if path=='/auth/v1/logout':return r.fulfill(status=204)
 if path=='/auth/v1/user':
  if r.request.method=='PUT':user['user_metadata'].update(r.request.post_data_json['data'])
  return r.fulfill(json=user)
 if path=='/rest/v1/rpc/keepy_general_operator_status':return r.fulfill(body=json.dumps(mode),content_type='application/json')
 if path=='/rest/v1/rpc/keepy_general_preview':return r.fulfill(json={'status':'preview','devices':2,'draft_id':uid})
 return r.fulfill(status=403,json={'code':'42501','message':'not allowed'})
def page(w=390):
 p=b.new_page(viewport=dict(width=w,height=844),service_workers='block')
 p.set_default_timeout(2600)
 p.route('**/*',route)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url)
 return p
def btn(label):return p.get_by_role('button',name=label,exact=True).first
def click(label):btn(label).click()
def body():return p.locator('body').inner_text()
def dump():
 p.wait_for_timeout(250)
 print(body()[:700],p.locator('input').evaluate_all('els=>els.map(e=>e.placeholder||e.ariaLabel)'),errors,requests[-5:])
def shot(label):
 p.wait_for_timeout(260)
 p.screenshot(path=label+'.png',full_page=True,animations='disabled')
def login(pwd='valid-fixture'):
 p.locator('[type=email]').fill(email)
 p.locator('[type=password]').fill(pwd)
 p.keyboard.press('Enter')

