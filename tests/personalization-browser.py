from ui_helpers import set_task_time
import os,sys,re
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,profile,button
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in [320,402]:
  c=b.new_context(**{**pw.devices['iPhone 13'],'viewport':{'width':width,'height':874}})
  p=c.new_page();p.clock.install();p.goto(sys.argv[1]);skip_intro(p)
  p.evaluate("window.testDate=(h)=>{const a=new Date();a.setHours(h,0,0,0);return +a}")
  for h,scene in [(7,'breakfast'),(12,'work'),(20,'tv'),(23,'sleep')]:
   p.clock.set_fixed_time(datetime.fromtimestamp(p.evaluate('window.testDate('+str(h)+')')/1000,timezone.utc))
   p.evaluate("window.dispatchEvent(new Event('focus'))")
   expect(p.locator('.today-mascot')).to_have_attribute('src',re.compile('sun-'+scene+r'\.svg$'))
  profile(p); p.get_by_role('button',name=re.compile('Образы и голоса')).click()
  p.get_by_role('button',name=re.compile('Мопс')).first.click();button(p,'Готово').click()
  p.get_by_role('button',name=re.compile('^Тон')).first.click()
  p.get_by_role('button',name=re.compile('^Жёстко')).click();button(p,'Готово').click()
  expect(p.locator('.profile-hero .mascot img.character-art')).to_have_attribute('src',re.compile('pug-strict'))
  button(p,'Иконка приложения').click()
  expect(p.locator('.app-icon-preview img')).to_have_attribute('src',re.compile(r'/icon-192\.png$'))
  expect(p.get_by_role('link',name='Скачать PNG')).to_have_attribute('href',re.compile(r'/icon-512\.png$'))
  assert p.evaluate("document.querySelector('[rel=apple-touch-icon]').getAttribute('href')")== './apple-touch-icon.png'
  p.reload()
  expect(p.locator('.today-mascot')).to_have_attribute('src',re.compile(r'/scenes/today/pug-sleep'))
  expect(p.locator('link[rel=icon]')).to_have_attribute('href',re.compile(r'/icon-192\.png$'))
  p.wait_for_function('navigator.serviceWorker.controller !== null')
  c.set_offline(True)
  assert p.evaluate("async ()=>(await fetch('./scenes/today/pug-tv.svg')).ok&&(await fetch('./icon-192.png')).ok")
  c.set_offline(False)
  button(p,'Добавить задачу').first.click()
  p.get_by_label('Название задачи',exact=True).fill('Нативное время и тост')
  button(p,'Дальше').click()
  expect(p.locator('.te-wheel')).to_be_visible()
  set_task_time(p,'23:43')
  button(p,'Дальше').click()
  p.get_by_label('Напомнить',exact=True).select_option('off')
  button(p,'Сохранить задачу').click()
  t=p.locator('.toast-created');expect(t).to_be_visible()
  assert t.evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(27, 27, 28)'
  assert t.bounding_box()['y']>730
  button(p,'Закрыть сообщение').click()
  expect(p.locator('.lead .today-mascot')).to_have_attribute('src',re.compile('pug-sleep'))
  button(p,'Начать').click();button(p,'Свернуть').click()
  mini=p.locator('.miniplayer');expect(mini).to_be_visible()
  assert mini.bounding_box()['height']==64 and mini.evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(27, 27, 28)'
  assert all(q['width']==44 and q['height']==44 for q in [mini.locator('.mini-control').nth(i).bounding_box() for i in [0,1]])
  assert p.evaluate("document.fonts.ready.then(()=>document.fonts.check('24px KeepyPlayer'))")
  button(p,'Поставить фокус на паузу').click()
  expect(mini.locator('.mini-copy small')).to_contain_text('На паузе')
  button(p,'Продолжить фокус').click()
  expect(mini.locator('.mini-copy small')).not_to_contain_text('На паузе')
  button(p,'Развернуть фокус').click();expect(p.locator('.focus-ring')).to_be_visible()
  button(p,'Закончить').click()
  button(p,'К плану дня').click()
  expect(p.locator('.hero .today-mascot')).to_have_attribute('src',re.compile('pug-sleep'))
  assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
  c.close()
 print('PASS 320/402: 4 time-based scenes separate from approved launcher icon, offline, fixed icon after reload, native time, toast, pause/resume and opening focus')
