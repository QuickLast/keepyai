import sys,os
from pathlib import Path
base=Path(sys.argv[1]).resolve()
ui=(base/'design-027/ui.py').read_text().replace('Path(__file__).with_name("fixture.py")','(base/"design-027/fixture.py")')
exec(ui.replace('base/"design-027.html"','Path("app.html")').replace('  return route(r)','''  if r.request.url.endswith("/mascot-interaction-027/app.js"):return r.fulfill(path=Path("app.js"))
  if r.request.url.endswith("/assets/mascot-interaction-027.css"):return r.fulfill(path=Path("app.css"))
  return route(r)'''))

w=int(sys.argv[2])
def capture(n):
 p.wait_for_timeout(220)
 assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
 p.screenshot(path=f'png/{w}-{n}.png',animations='disabled')
def notices():
 p.get_by_role('button',name='Настройки уведомлений').first.click()
def switch(text):return p.get_by_role('switch',name=text,exact=True)
def say():return p.locator('.km-say')
def tap():p.locator('.ky-playmate').first.tap()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
 start(w,'after','guest')
 expect(say()).to_have_text('Добрый день!');capture('hello')
 tap();capture('tap');expect(say()).to_have_attribute('data-kind','tap')
 old=say().text_content()
 p.locator('.ky-playmate').press('Enter');assert old!=say().text_content()
 p.locator('.ky-playmate').press('Space');tap();expect(say()).to_have_attribute('data-kind','egg');capture('egg')
 profile();click('Сегодня');p.locator('.screen-today h1').tap();expect(say()).to_have_text('')
 p.reload();p.locator('.screen-today h1').tap();p.wait_for_timeout(100);expect(say()).to_have_text('')
 profile();tap();capture('profile')
 notices();name=switch('Обращаться ко мне по имени в приложении');speech=switch('Реплики маскота')
 expect(name).to_be_disabled()
 old=switch('Напоминать о задачах').get_attribute('aria-checked')
 speech.press('Space');expect(speech).to_have_attribute('aria-checked','false')
 assert old==switch('Напоминать о задачах').get_attribute('aria-checked')
 assert p.evaluate('!localStorage.getItem("keepy.interface-sound.v1")')
 p.reload();profile();tap();expect(say()).to_have_text('')
 notices();expect(speech).to_have_attribute('aria-checked','false');speech.tap()
 p.close()
 start(w,'after','none');pro();profile();notices();name=switch('Обращаться ко мне по имени в приложении')
 expect(name).to_have_attribute('aria-checked','false');name.press('Space')
 expect(name).to_have_attribute('aria-checked','true');capture('settings')
 privacy=switch('Скрывать детали задач');privacy.tap();expect(name).to_be_disabled()
 expect(name).to_have_attribute('aria-checked','false');capture('privacy');privacy.tap()
 expect(name).to_have_attribute('aria-checked','true');back();choose('Образы и голоса')
 for i,who in enumerate(['sun','owl','pug','ugolyok','kremen','shoroh','tochka']):
  p.locator('.character-card').nth(i).tap()
  actor=p.locator('.character-showcase .ky-playmate')
  actor.scroll_into_view_if_needed();r=actor.bounding_box()
  assert min(r['width'],r['height'])>=44
  lines=[];poses=[]
  for key in ['Enter','Space','Enter']:
   actor.press(key);lines.append(say().text_content())
   poses.append(actor.evaluate("e=>e.kyGesture?.effect.getKeyframes()[1].transform"))
   assert poses[-1] and lines[-1] and (len(poses)<2 or (poses[-1]!=poses[-2] and lines[-1]!=lines[-2])),(poses,lines)
  if i==2:
   p.wait_for_timeout(4600);actor.click(delay=740);expect(say()).to_have_attribute('data-kind','egg')
  capture(who)
  assert say().evaluate("e=>e.getBoundingClientRect().top>=document.querySelector('.character-showcase button').getBoundingClientRect().bottom-1")
  p.emulate_media(reduced_motion='reduce');actor.tap()
  assert actor.evaluate('e=>!e.getAnimations({subtree:true}).length')
  p.emulate_media(reduced_motion='no-preference')
 click('Готово');choose('Тон');tap();expect(say()).not_to_have_text('');capture('tone')
 assert not errors,errors
 print('PASS',w,'daily, no menu/reload replay, keyboard, 4 taps, 740ms hold, guest, persisted mute, privacy, Pro x7, target, no overlap, reduced')

