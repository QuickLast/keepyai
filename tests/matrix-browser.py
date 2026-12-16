"""End-to-end priority selection, absence, completion, persistence and clearing."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,button,create_task
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  p=b.new_page(viewport={'width':width,'height':852},has_touch=True,is_mobile=True)
  p.set_default_timeout(5000)
  p.goto(sys.argv[1]);skip_intro(p)
  def shot(name):
   dest=os.getenv('KEEPI_SCREENSHOTS')
   if dest:
    Path(dest).mkdir(exist_ok=True,parents=True)
    p.screenshot(path=str(Path(dest)/f'{name}-{width}.png'),full_page=True)
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  def tasks():p.get_by_role('navigation').get_by_role('button',name='Задачи',exact=True).click()
  create_task(p,'Без метки')
  p.get_by_role('navigation').get_by_role('button',name='Добавить задачу').click()
  p.get_by_label('Название задачи',exact=True).fill('Проверить письмо')
  button(p,'Дальше').click();button(p,'Дальше').click()
  p.locator('.mx-toggle').click();shot('pick')
  p.locator('.mx-picker [data-quadrant=plan]').click();button(p,'Сохранить задачу').click()
  p.reload();tasks();shot('tasks')
  p.locator('.mx-link').click(); shot('matrix')
  expect(p.locator('.mx-loose')).to_contain_text('Без метки')
  task=p.locator('[data-quadrant=plan] .mx-task')
  expect(task).to_contain_text('Проверить письмо')
  task.locator('.mx-check').click();expect(task.locator('.mx-check')).to_have_attribute('aria-pressed','true')
  task.locator('.mx-check').click();task.locator('.mx-name').click()
  p.locator('.mx-toggle').click();button(p,'Без приоритета').click();button(p,'Сохранить задачу').click()
  expect(p.locator('.mx-loose')).to_contain_text('Проверить письмо')
  p.reload();tasks();p.locator('.mx-link').click()
  expect(p.locator('.mx-loose .mx-task')).to_have_count(2)
  p.close()
  print('PASS matrix',width,flush=True)
