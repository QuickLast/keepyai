"""Approved mask previews, stable install identity, scoped selection and offline assets."""
import json,os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,profile
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  c=b.new_context(viewport={'width':width,'height':852},has_touch=True,is_mobile=True)
  p=c.new_page();p.set_default_timeout(5000);p.goto(sys.argv[1]);skip_intro(p)
  p.wait_for_function('navigator.serviceWorker.controller !== null')
  def settings():
   profile(p);p.get_by_role('button',name='Иконка приложения').click()
   options=p.get_by_role('group',name='Выбрать иконку')
   expect(options.get_by_role('button')).to_have_count(4)
   return options
  options=settings()
  original=p.evaluate("async ()=>await (await fetch('./manifest.webmanifest')).json()")
  for title,key in [('Подмигивание','wink'),('Живот болит','belly'),('Холодно','cold')]:
   button=options.get_by_role('button',name=title)
   button.click();expect(button).to_have_attribute('aria-pressed','true')
   expect(p.locator('link[rel=apple-touch-icon]')).to_have_attribute('href','./launcher/'+key+'.png')
   expect(p.get_by_role('link',name='Скачать PNG')).to_have_attribute('href','./launcher/'+key+'.png')
   manifest=p.evaluate("async ()=>await (await fetch(document.querySelector('link[rel=manifest]').href)).json()")
   assert all(manifest[k]==original[k] for k in ('id','scope','start_url','name'))
  p.reload();options=settings()
  expect(options.get_by_role('button',name='Холодно')).to_have_attribute('aria-pressed','true')
  assert p.evaluate("localStorage.getItem('keepi-ai.v1:launcher-approved-v1')")=='cold'
  c.set_offline(True)
  for key in ['wink','belly','cold']:
   assert p.evaluate("async (k)=>(await fetch('./launcher/'+k+'.png')).ok&&(await fetch('./manifest-'+k+'.webmanifest')).ok",key)
  assert len(p.evaluate("async ()=>{const cache=await caches.open((await caches.keys()).find(x=>x.startsWith('keepi:')));return (await cache.keys()).filter(x=>x.url.includes('/scenes/today/')).map(x=>x.url)}"))==12
  options.get_by_role('button',name='Белая маска').click()
  expect(p.locator('link[rel=manifest]')).to_have_attribute('href','./manifest.webmanifest')
  expect(p.locator('link[rel=apple-touch-icon]')).to_have_attribute('href','./apple-touch-icon.png')
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  c.close();print('PASS 4 approved icons, reload, stable id, offline assets and 12 scenes',width,flush=True)
