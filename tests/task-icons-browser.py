"""Choose, save, and reopen a new icon in the PWA, then open the picker offline."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,button

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(**pw.devices['iPhone 13'])
 p=c.new_page(); p.set_default_timeout(5000); p.goto(sys.argv[1]); skip_intro(p)
 p.wait_for_function('navigator.serviceWorker.controller !== null')
 p.locator('.fab').click()
 p.get_by_label('Название задачи',exact=True).fill('Покормить кота')
 button(p,'Значок задачи').click()
 picker=p.get_by_role('group',name='Выбрать значок')
 expect(picker.locator('.te-icons button')).to_have_count(40)
 field=p.get_by_label('Поиск значка')
 field.fill('zzzz');expect(p.get_by_text('Таких значков нет.')).to_be_visible()
 field.fill('питомец');expect(picker.locator('button')).to_have_count(1)
 button(p,'Питомец').click()
 expect(p.locator('.te-glyph-btn [data-task-icon=pets]')).to_be_visible()
 button(p,'Дальше').click();button(p,'Дальше').click();button(p,'Сохранить задачу').click()
 p.get_by_role('navigation').get_by_role('button',name='Задачи').click()
 row=p.locator('.task-line').filter(has_text='Покормить кота')
 expect(row.locator('[data-task-icon=pets]')).to_be_visible()
 prop=lambda el:el.evaluate('e=>[getComputedStyle(e).maskImage,getComputedStyle(e).webkitMaskImage]')
 assert any('data:image/svg+xml' in value for value in prop(row.locator('[data-task-icon=pets]')))
 c.set_offline(True)
 p.reload()
 p.get_by_role('navigation').get_by_role('button',name='Задачи').click()
 expect(row.locator('[data-task-icon=pets]')).to_be_visible()
 row.click();p.get_by_role('button',name='Название задачи: Покормить кота').click();button(p,'Значок задачи').click()
 expect(button(p,'Питомец')).to_have_attribute('aria-pressed','true')
 print('PASS 40 local icons, query feedback, select/save/reopen, offline mask and selected state')
