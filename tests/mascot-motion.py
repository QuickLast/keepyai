"""One-shot reactions, a still minimum-size icon, reduced motion and offline lids."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,profile,button,create_task
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True)
 p=c.new_page();p.goto(sys.argv[1]);skip_intro(p)
 p.wait_for_function('navigator.serviceWorker.controller !== null')
 profile(p);p.get_by_role('button',name='Образы и голоса',exact=False).click()
 for char,kind,n in [('Сова','owl','keepy-owl-curious'),('Мопс','pug','keepy-pug-sidestep'),('Солнце','sun','keepy-sun-warm')]:
  p.get_by_role('button',name=char,exact=False).first.click()
  portrait=p.locator('.character-showcase .mascot')
  expect(portrait).to_have_attribute('data-character',kind)
  assert portrait.evaluate("(el)=>getComputedStyle(el.querySelector('.face,.character-art')).animationName")==n
  assert p.locator('.character-card .mascot').first.get_attribute('data-reaction') is None
  assert portrait.bounding_box()['width']==108
 p.get_by_role('button',name='Сова',exact=False).first.click();button(p,'Готово').click()
 p.get_by_role('button',name='Тон',exact=False).first.click()
 p.get_by_role('button',name='Прямо',exact=False).first.click();box=p.locator('.tone-now .mascot')
 lid=box.locator('.owl-blink');expect(lid).to_have_attribute('src','./art/owl-blink-direct.svg')
 assert box.evaluate("(el)=>getComputedStyle(el.querySelector('.owl-blink')).animationDelay")=='8.5s'
 assert box.evaluate("(el)=>getComputedStyle(el.querySelector('.character-art')).animationDuration")=='0.18s'
 p.emulate_media(reduced_motion='reduce')
 assert lid.evaluate("(el)=>getComputedStyle(el).display")=='none'
 assert box.evaluate("(el)=>getComputedStyle(el.querySelector('.character-art')).animationName")=='none'
 p.emulate_media(reduced_motion='no-preference')
 c.set_offline(True)
 for tone in ['direct','strict']:
  assert p.evaluate("async (t)=>(await fetch('./art/owl-blink-'+t+'.svg')).ok",tone)
 c.set_offline(False)
 button(p,'Готово').click();p.get_by_role('navigation').get_by_role('button',name='Сегодня').click()
 create_task(p,'Тест фокуса')
 button(p,'Начать').click();face=p.locator('.focus-ring .mascot[data-reaction=start] .character-art')
 expect(face).to_be_visible()
 p.evaluate("window.startImage=document.querySelector('.focus-ring .character-art')")
 p.wait_for_timeout(1200)
 assert p.evaluate("window.startImage===document.querySelector('.focus-ring .character-art')")
 button(p,'Закончить').click()
 expect(p.locator('.done-center .mascot')).to_have_attribute('data-reaction','finish')
 print('PASS 3 distinct portraits, tone durations, stable focus node, finish, reduced motion, offline')
