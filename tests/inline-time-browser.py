"""Inline wheel touch, minimum duration, optional scheduling, no bar for one minute."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import button,skip_intro,set_task_time,create_task
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  c=b.new_context(viewport={'width':width,'height':852},is_mobile=True,has_touch=True)
  p=c.new_page();p.set_default_timeout(6000);p.goto(sys.argv[1]);skip_intro(p)
  create_task(p,'Старая длительность',duration=25)
  button(p,'Добавить задачу').first.click();p.get_by_label('Название задачи',exact=True).fill('Минута с точным временем')
  button(p,'Дальше').click()
  hours=p.get_by_role('spinbutton',name='Часы')
  mins=p.get_by_role('spinbutton',name='Минуты')
  expect(p.locator('.te-wheel')).to_be_visible()
  expect(button(p,'Ввести время')).to_have_count(0)
  expect(button(p,'1 мин')).to_have_attribute('aria-pressed','true')
  expect(hours).to_have_attribute('aria-valuenow','0')
  expect(mins).to_have_attribute('aria-valuenow','0')
  # Finger-scroll minutes inside the form without a separate native input.
  mins.scroll_into_view_if_needed();box=mins.bounding_box();x=round(box['x']+box['width']/2);y=round(box['y']+box['height']*.68)
  h=c.new_cdp_session(p)
  for kind,dy in [('touchStart',0),('touchMove',-22),('touchMove',-46),('touchMove',-75),('touchEnd',None)]:
   h.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if dy is None else [{'x':x,'y':y+dy}]})
  expect(mins).not_to_have_attribute('aria-valuenow','0')
  set_task_time(p,'23:43')
  expect(p.get_by_text('Выбрано: 23:43',exact=True)).to_be_visible()
  button(p,'Сбросить').click();expect(p.get_by_text('Прокрути часы и минуты')).to_be_visible()
  set_task_time(p,'18:07')
  button(p,'Своя').click();p.get_by_role('spinbutton',name='Длительность',exact=True).fill('0')
  expect(p.get_by_role('spinbutton',name='Длительность',exact=True)).to_have_value('1')
  button(p,'Дальше').click()
  expect(p.get_by_role('button',name='Начало: 18:07')).to_be_visible()
  expect(p.get_by_role('button',name='Длительность: 1 мин')).to_be_visible()
  button(p,'Сохранить задачу').click()
  p.reload()
  row=p.get_by_role('button',name='Минута с точным временем',exact=False).filter(has=p.locator('time')).first
  expect(row.locator('time')).to_have_text('18:07')
  expect(row.locator('small i')).to_have_count(0)
  expect(p.locator('.task-line').filter(has_text='Старая длительность').locator('small i')).to_have_count(1)
  data=p.evaluate("JSON.parse(localStorage['keepi-ai.v1']).tasks")
  assert [(t['minutes'],t['time']) for t in data]==[(25,''),(1,'18:07')]
  row.click();p.get_by_role('button',name='Начало: 18:07').click()
  expect(hours).to_have_attribute('aria-valuenow','18')
  expect(mins).to_have_attribute('aria-valuenow','7')
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  c.close();print('PASS inline touch time, persistence, no 1-min bar, no migration',width,flush=True)
