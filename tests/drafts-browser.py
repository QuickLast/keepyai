"""Touch-sized workflow: auto/manual drafts, isolation, expiry and saved task actions."""
import os,sys
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,button,create_task
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  p=b.new_page(viewport={'width':width,'height':852},timezone_id='UTC',has_touch=True,is_mobile=True)
  p.clock.install(time=datetime(2026,12,17,23,58,tzinfo=timezone.utc));p.set_default_timeout(5000);p.goto(sys.argv[1]);skip_intro(p)
  def nav(label): p.get_by_role('navigation').get_by_role('button',name=label,exact=True).click()
  def shelf():
   nav('Задачи');p.get_by_role('button',name='Черновики',exact=False).click()
   expect(p.get_by_role('heading',name='Черновики')).to_be_visible()
  def title(text):p.get_by_label('Название задачи',exact=True).fill(text)
  def add():button(p,'Добавить задачу').first.click()
  def next2():button(p,'Дальше').click();button(p,'Дальше').click()
  def snap():return p.evaluate("JSON.parse(localStorage.getItem('keepi-ai.v1:drafts-v1'))")
  def tasks():return p.evaluate("JSON.parse(localStorage.getItem('keepi-ai.v1')).tasks")
  add();button(p,'Закрыть').click();assert snap()==[]
  add();title('Быстрый автосейв')
  p.reload();shelf()
  p.get_by_role('button',name='Быстрый автосейв',exact=False).click()
  expect(p.get_by_label('Название задачи',exact=True)).to_have_value('Быстрый автосейв');next2()
  expect(button(p,'Начать фокус')).to_be_disabled()
  button(p,'Сохранить черновик').click();expect(p.get_by_role('heading',name='Черновики')).to_be_visible()
  assert len(snap())==1 and tasks()==[]
  p.get_by_role('button',name='Быстрый автосейв',exact=False).click();expect(button(p,'Сохранить задачу')).to_be_visible()
  button(p,'Сохранить задачу').click()
  assert len(tasks())==1 and not snap();expect(p.get_by_text('Черновиков пока нет.')).to_be_visible()
  button(p,'Назад').click();p.locator('.task-line').first.click()
  p.locator('.te-summary').click();title('Правки только в черновике')
  button(p,'Назад').click();button(p,'Назад').click()
  shelf();assert tasks()[0]['title']=='Быстрый автосейв'
  expect(p.get_by_role('button',name='Правки только в черновике',exact=False)).to_be_visible()
  p.clock.fast_forward(125_000)
  expect(p.get_by_text('Черновиков пока нет.')).to_be_visible()
  assert tasks()[0]['title']=='Быстрый автосейв'
  p.evaluate("localStorage.setItem('keepi-ai.v1:other:drafts-v1',JSON.stringify([{task:JSON.parse(localStorage['keepi-ai.v1']).tasks[0],phase:2,edited:Date.now(),day:'2026-12-18'}]))")
  p.reload();shelf();expect(p.get_by_text('Черновиков пока нет.')).to_be_visible()
  button(p,'Назад').click();p.locator('.task-line').first.click()
  p.get_by_label('Действия с задачей').click()
  expect(button(p,'Удалить задачу')).to_be_visible()
  button(p,'Отметить выполненной').click()
  assert tasks()[0]['done']
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  p.close();print('PASS drafts/reload/expiry/row menu',width,flush=True)
