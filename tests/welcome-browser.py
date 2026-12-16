import os,sys
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright,expect
from ui_helpers import button
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  page=b.new_page(viewport={'width':width,'height':852},timezone_id='UTC',has_touch=True,is_mobile=True)
  page.clock.install(time=datetime(2026,12,16,12,0,tzinfo=timezone.utc))
  page.goto(sys.argv[1])
  expect(page.get_by_role('heading',name='Выбери Кипи')).to_be_visible()
  button(page,'Мопс').click();button(page,'Дальше').click()
  expect(page.locator('.welcome-picture .mascot')).to_have_attribute('data-tone','gentle')
  button(page,'Жёстко').click()
  expect(page.locator('.welcome-picture .mascot')).to_have_attribute('data-tone','strict')
  expect(page.locator('.welcome-preview')).to_contain_text('Файл сам себя не откроет.')
  button(page,'Дальше').click()
  page.get_by_label('Задача',exact=True).fill('Проверить презентацию')
  page.get_by_label('Время',exact=True).fill('12:01')
  button(page,'Поставить напоминание').click()
  page.reload()
  expect(page.locator('.lead h2')).to_have_text('Проверить презентацию')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  page.clock.fast_forward(61_000)
  expect(page.get_by_role('dialog',name='Напоминание Кипи')).to_be_visible()
  page.close()
  skip=b.new_page()
  skip.goto(sys.argv[1]);button(skip,'Продолжить без входа').click()
  assert skip.evaluate("JSON.parse(localStorage.getItem('keepi-ai.v1')).tasks.length") == 0
  skip.reload()
  expect(skip.get_by_role('heading',name='С чего начнём?')).to_be_visible()
  skip.close()
  print('PASS welcome',width,flush=True)
