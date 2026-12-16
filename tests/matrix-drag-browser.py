"""Use Chromium's actual touch pointer input and test the keyboard fallback."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,button,create_task
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  c=b.new_context(viewport={'width':width,'height':852},has_touch=True,is_mobile=True)
  p=c.new_page();p.set_default_timeout(5000);p.goto(sys.argv[1]);skip_intro(p)
  create_task(p,'Перенести')
  def matrix():
   p.get_by_role('navigation').get_by_role('button',name='Задачи',exact=True).click()
   p.locator('.mx-link').click()
  matrix()
  grip=p.get_by_role('button',name='Переместить задачу: Перенести')
  def mid(locator):
   bb=locator.bounding_box()
   return {'x':round(bb['x']+bb['width']*.5),'y':round(bb['y']+bb['height']*.5)}
  def drag_to(name):
   p.wait_for_timeout(210)
   start=mid(grip);target=mid(p.locator(f'[data-mx-target="{name}"]'))
   session=c.new_cdp_session(p)
   session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
   for n in range(1,7):
    point={k:round(start[k]+(target[k]-start[k])*n/6) for k in ('x','y')}
    session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
   expect(p.locator(f'[data-mx-target="{name}"]')).to_have_attribute('data-mx-over','true')
   expect(p.locator('.mx-drag-preview')).to_be_visible()
   session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   expect(p.locator(f'[data-mx-target="{name}"] .mx-name')).to_have_text('Перенести')
   assert not p.get_by_role('dialog',name='Переместить задачу').is_visible()
  drag_to('now');drag_to('later')
  p.reload();matrix()
  expect(p.locator('[data-mx-target=later] .mx-name')).to_have_text('Перенести')
  grip.focus();grip.press('Enter')
  sheet=p.get_by_role('dialog',name='Переместить задачу')
  expect(sheet).to_be_visible()
  sheet.get_by_role('button',name='Без приоритета').press('Enter')
  expect(p.locator('[data-mx-target=none] .mx-name')).to_have_text('Перенести')
  expect(grip).to_be_focused()
  p.locator('.mx-check').click();expect(p.locator('.mx-check')).to_have_attribute('aria-pressed','true')
  p.locator('.mx-check').click()
  button(p,'Перенести').click();expect(p.get_by_role('heading',name='Редактировать задачу')).to_be_visible()
  button(p,'Назад').click()
  expect(p.get_by_role('heading',name='Приоритеты')).to_be_visible()
  expect(p.locator('[data-mx-target=none] .mx-name')).to_have_text('Перенести')
  button(p,'Назад').click()
  p.get_by_role('navigation').get_by_role('button',name='Сегодня',exact=True).click()
  p.locator('.timeline .task-line').get_by_text('Перенести',exact=True).click()
  button(p,'Назад').click()
  expect(p.get_by_role('heading',name='Сегодня')).to_be_visible()
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  c.close();print('PASS touch drag, keyboard reset, row actions, reload',width,flush=True)
