"""Small-screen task appearance: palette, low-contrast confirmation, edit and reuse."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,button
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 for width in (320,402):
  p=b.new_page(viewport={'width':width,'height':852},has_touch=True,is_mobile=True)
  p.set_default_timeout(5000);p.goto(sys.argv[1]);skip_intro(p)
  def add():button(p,'Добавить задачу').first.click()
  def check_width():assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  add()
  p.get_by_label('Название задачи',exact=True).fill('Покрасить презентацию')
  button(p,'Значок задачи').click();button(p,'Почта').click()
  button(p,'Цвет задачи').click();check_width();button(p,'Фиолетовый').click();button(p,'Применить цвет').click()
  button(p,'Дальше').click();button(p,'15 мин').click();button(p,'Дальше').click();button(p,'Сохранить задачу').click()
  p.reload(); row=p.locator('.task-line').first
  expect(row.locator('.task-glyph')).to_have_css('color','rgb(120, 71, 186)')
  expect(row.locator('.task-node')).to_have_css('background-color','rgb(120, 71, 186)')
  expect(row.locator('small i')).to_have_css('background-color','rgb(120, 71, 186)')
  expect(p.locator('.lead h2 .task-glyph')).to_have_css('color','rgb(120, 71, 186)')
  row.click();expect(p.locator('.te-summary .task-glyph')).to_have_css('color','rgb(120, 71, 186)')
  p.locator('.te-summary').click()
  button(p,'Цвет задачи').click();p.get_by_label('HEX',exact=True).fill('#FFFFFE')
  expect(p.get_by_text('Этот цвет плохо виден',exact=False)).to_be_visible()
  button(p,'Отмена').click()
  assert '#7847BA' in (p.locator('.te').get_attribute('style') or '')
  button(p,'Цвет задачи').click();p.get_by_label('HEX',exact=True).fill('#FFFFFE');button(p,'Всё равно использовать').click()
  button(p,'Дальше').click();button(p,'Сохранить задачу').click()
  expect(row.locator('.task-node')).to_have_css('background-color','rgb(255, 255, 254)')
  add();p.locator('.te-recent-row').first.click()
  expect(p.locator('.te-summary .task-glyph')).to_have_css('color','rgb(255, 255, 254)')
  assert p.evaluate("JSON.parse(localStorage.getItem('keepi-ai.v1')).tasks[0].icon")=='mail'
  p.close()
  print('PASS task color',width,flush=True)
