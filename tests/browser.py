"""Run after serving dist, e.g. python tests/browser.py http://localhost:4173/."""
from datetime import datetime
import io, os, sys
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw
from playwright.sync_api import sync_playwright,expect
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:4316/keepi/'
outs=Path(os.environ.get('KEEPI_SCREENSHOTS','/tmp/keepi-browser'))
outs.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 c=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
 p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(url);expect(p.get_by_role('heading',name='Сегодня')).to_be_visible()
 p.evaluate('navigator.serviceWorker.ready')
 p.wait_for_function('navigator.serviceWorker.controller !== null')
 def nav(name): p.get_by_role('navigation').get_by_role('button',name=name,exact=True).click()
 def create(name,minute='',when=False):
  p.get_by_role('navigation').get_by_role('button',name='Добавить задачу').click()
  p.get_by_role('textbox',name='Название задачи').fill(name);p.get_by_role('button',name='Дальше').click()
  p.get_by_role('spinbutton',name='Длительность').fill('12')
  if minute:p.get_by_label('Начало',exact=True).fill(minute)
  if not when and minute:p.get_by_label('Напомнить').select_option('off')
  p.get_by_role('textbox',name='Новая подзадача').fill('Дописать вывод')
  p.get_by_role('button',name='Добавить подзадачу',exact=True).click();p.get_by_role('button',name='Создать задачу').click()
 def shot(name):p.screenshot(path=str(outs/(name+'.png')),animations='disabled')
 create('Доделать презентацию','10:00')
 create('Ответить на письма','12:00')
 create('Тренировка','18:30')
 create('Почитать','21:00')
 shot('01-today')
 nav('Задачи');shot('02-tasks')
 nav('Сегодня')
 p.get_by_role('button',name='Начать',exact=True).click();expect(p.get_by_text('В фокусе',exact=True)).to_be_visible()
 shot('03-focus')
 p.get_by_role('button',name='+5 мин',exact=True).click()
 p.get_by_role('button',name='Пауза',exact=True).click();expect(p.get_by_text('На паузе',exact=True)).to_be_visible()
 before=p.locator('.timer').inner_text(); p.reload()
 p.locator('.miniplayer').click();expect(p.locator('.timer')).to_have_text(before)
 p.get_by_role('button',name='Продолжить',exact=True).click();p.reload();p.locator('.miniplayer').click();expect(p.get_by_text('В фокусе',exact=True)).to_be_visible()
 p.get_by_role('button',name='Закончить',exact=True).click();expect(p.get_by_role('heading',name='Готово!')).to_be_visible()
 p.get_by_role('button',name='К плану дня').click();expect(p.locator('.task-line.completed')).to_have_count(1)
 nav('Профиль');shot('04-profile')
 p.get_by_role('button',name='Образы и голоса').click()
 p.get_by_role('button',name='Сова').click();expect(p.locator('.sample b')).to_have_text('Сова · пример'); owl=p.locator('.sample p').inner_text()
 p.get_by_role('button',name='Мопс').click();expect(p.locator('.sample b')).to_have_text('Мопс · пример');assert p.locator('.sample p').inner_text()!=owl
 shot('05-characters')
 p.reload();nav('Профиль');expect(p.get_by_role('button',name='Образы и голоса')).to_contain_text('Мопс')
 p.get_by_role('button',name='Напоминания и тихие часы').click()
 p.get_by_role('button',name='Показать пример').click()
 dialog=p.get_by_role('dialog');expect(dialog).to_be_visible();expect(dialog.locator('img')).to_have_attribute('src','./art/95-16660-img3.svg')
 dialog.get_by_role('button',name='Понятно').click()
 nav_back=p.get_by_role('button',name='Назад',exact=True)
 nav_back.click();nav_back.click();nav('Сегодня')
 local=p.evaluate('new Date().toTimeString().slice(0,5)')
 create('Собрать черновик',local,True)
 expect(dialog).to_be_visible(timeout=5000)
 expect(dialog.get_by_role('heading',name='Собрать черновик')).to_be_visible()
 expect(dialog.locator('img')).to_have_attribute('src','./art/95-16660-img3.svg')
 shot('06-nudge'); dialog.get_by_role('button',name='Закрыть напоминание').click()
 nav('Профиль');p.get_by_role('button',name='Напоминания и тихие часы').click()
 p.get_by_label('Скрывать детали задач').check();nav_back.click();nav_back.click();nav('Сегодня')
 create('Личная задача',local,True)
 expect(dialog).to_be_visible(timeout=5000)
 assert 'Личная задача' not in dialog.inner_text()
 dialog.get_by_role('button',name='Закрыть напоминание').click()
 nav('Профиль');p.get_by_role('button',name='Уведомления').click();expect(p.locator('.history')).to_have_count(2)
 p.get_by_role('button',name='Назад',exact=True).click();p.get_by_role('button',name='Резервная копия').click()
 with p.expect_download() as downloaded:p.get_by_role('button',name='Скачать копию').click()
 backup=downloaded.value.path()
 p.locator('input[type=file]').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
 expect(p.get_by_role('status')).to_contain_text('Неверный формат')
 p.once('dialog',lambda dialog:dialog.accept());p.locator('input[type=file]').set_input_files(backup);expect(p.get_by_role('status')).to_contain_text('Копия восстановлена')
 c.set_offline(True);p.reload();expect(p.get_by_role('heading',name='Сегодня')).to_be_visible()
 nav('Задачи');expect(p.get_by_text('Личная задача',exact=True)).to_be_visible()
 assert not errors,errors
 for width in [320,390]:
  p.set_viewport_size({'width':width,'height':760});assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  nav('Профиль');assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  nav('Сегодня');assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  nav('Задачи')
 c.close();browser.close()
 files=[x for x in sorted(outs.glob('*.png')) if x.stem[:2].isdigit()]
 canvas=Image.new('RGB',(3*410,2*880),'#e9e6de');draw=ImageDraw.Draw(canvas)
 for i,path in enumerate(files):
  im=Image.open(path);x=(i%3)*410+10;y=(i//3)*880+23
  canvas.paste(im,(x,y));draw.text((x+4,y-15),path.stem,fill='#1b1b1c')
 canvas.save(outs/'KeepyAI — мобильные экраны.png')
 print('PASS: /keepi/, SW control and offline reload, task/edit, focus pause +5 reload and completion, character switch, private live reminder, backup validation, 320/390 px.')
