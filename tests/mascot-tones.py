"""Verify every persona/tone image, its stable size and cached offline assets."""
import os, sys, re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from ui_helpers import profile, skip_intro
origin=sys.argv[1]
screens=Path(os.environ.get('KEEPI_SCREENSHOTS','/tmp/keepy-tone-shots'))
screens.mkdir(parents=True,exist_ok=True)
panels={
 'Солнце':('sun','95-4721-img1.svg','95-17448-img3.svg','82-364-img1.svg'),
 'Сова':('owl','owl-gentle.svg','95-16660-img2.svg','owl-strict.svg'),
 'Мопс':('pug','pug-gentle.svg','95-16660-img3.svg','pug-strict.svg')}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True,device_scale_factor=2)
 p=c.new_page();p.goto(origin);skip_intro(p);p.wait_for_function('navigator.serviceWorker.controller !== null')
 for label,(character,*assets) in panels.items():
  profile(p);p.get_by_role('button',name='Образы и голоса').click()
  p.get_by_role('button',name=label,exact=False).first.click()
  p.get_by_role('button',name='Готово',exact=True).click()
  p.get_by_role('button',name=re.compile(r'^Тон ')).click()
  box=p.locator('.tone-now .mascot')
  expect(box).to_have_attribute('data-character',character)
  for tone,ru,url in zip(('gentle','direct','strict'),('Бережно','Прямо','Жёстко'),assets):
   row=p.get_by_role('button',name=ru,exact=False)
   row.click()
   expect(row).to_have_attribute('aria-pressed','true')
   expect(box).to_have_attribute('data-tone',tone)
   img=box.locator('.face' if character=='sun' else '.character-art')
   assert img.get_attribute('src').endswith(url)
   p.wait_for_function("(url)=>[...document.images].some(i=>i.src.endsWith(url)&&i.complete&&i.naturalWidth>0)",arg=url)
   assert box.bounding_box()['width']==76 and box.bounding_box()['height']==76
   if character=='pug':p.screenshot(path=str(screens/f'{character}-{tone}.png'))
  p.get_by_role('button',name='Готово',exact=True).click()
  p.get_by_role('navigation').get_by_role('button',name='Сегодня').click()
 c.set_offline(True)
 p.reload();profile(p);p.get_by_role('button',name=re.compile(r'^Тон ')).click()
 p.get_by_role('button',name='Бережно',exact=False).click()
 p.wait_for_function("document.querySelector('.tone-now .character-art')?.naturalWidth>0")
 expect(p.locator('.tone-now .character-art')).to_have_attribute('src','./art/pug-gentle.svg')
 print('PASS: all nine tone/character variants, stable size, locally persisted choice and offline asset')
