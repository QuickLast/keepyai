"""Profile layouts and previous guest sessions; use a public-demo or local build."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,profile
out=Path(os.environ.get('KEEPI_SCREENSHOTS','/tmp/keepyai-account-screens'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 p.goto(sys.argv[1]); skip_intro(p)
 p.get_by_role('heading',name='Сегодня').wait_for()
 profile(p)
 expect(p.locator('.profile-hero h1')).to_have_text('Гость')
 for name in ['Пользователь',' Пользоваель ', '', '   ', 'Тимур', 'А'*80]:
  p.evaluate("""name=>{const key='keepi-ai.v1';localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),name}))}""",name)
  p.reload(); profile(p)
  expected=name if name in ['Тимур','А'*80] else 'Гость'
  expect(p.locator('.profile-hero h1')).to_have_text(expected)
  for width in [320,390]:
   p.set_viewport_size({'width':width,'height':760})
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
   assert p.locator('.profile-hero h1').evaluate("e=>e.getBoundingClientRect().right<=document.querySelector('.profile-hero .mascot').getBoundingClientRect().left")
  p.get_by_role('button',name='Аккаунт и данные').click()
  field=p.get_by_label('Имя',exact=True)
  expect(field).to_have_value(expected)
  expect(field).to_have_css('text-align','left')
  expect(field).to_have_css('border-radius','12px')
  expect(p.get_by_text('Без входа',exact=True)).to_be_visible()
  expect(p.get_by_role('button',name='Скачать копию')).to_have_count(0)
  if name=='Тимур':p.screenshot(path=str(out/'account.png'),animations='disabled')
  p.get_by_role('button',name='Назад').click()
 p.get_by_role('button',name='Аккаунт и данные').click()
 p.get_by_label('Имя',exact=True).fill('  Ника ')
 p.get_by_role('button',name='Сохранить',exact=True).click()
 expect(p.locator('.profile-hero h1')).to_have_text('Ника')
 p.reload();profile(p);expect(p.locator('.profile-hero h1')).to_have_text('Ника')
 p.screenshot(path=str(out/'profile.png'),animations='disabled')
 p.get_by_role('button',name='Резервное копирование').click()
 expect(p.get_by_role('button',name='Скачать копию')).to_be_visible()
 p.screenshot(path=str(out/'backup.png'),animations='disabled')
 print('PASS profile: legacy placeholders, long names, backup route, 320/390 px bounds, name editing and reload')
