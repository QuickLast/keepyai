"""Responsive keyboard/input/plan/inline focus regression tests against an isolated build."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from ui_helpers import create_task,button,profile
import os,sys
url=sys.argv[1]
out=Path(os.environ.get('KEEPI_POLISH_SCREENSHOTS','/tmp/keepy-polish-qa'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 context=b.new_context(viewport={'width':402,'height':874},is_mobile=True,has_touch=True,device_scale_factor=1)
 p=context.new_page(); errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(url)
 expect(p.get_by_role('heading',name='Выбери Кипи')).to_be_visible()
 p.screenshot(path=str(out/'01-onboarding.png'),animations='disabled')
 button(p,'Мопс').click()
 expect(button(p,'Мопс')).to_have_attribute('aria-pressed','true')
 button(p,'Дальше').click();button(p,'Прямо').click()
 expect(button(p,'Прямо')).to_have_attribute('aria-pressed','true')
 button(p,'Дальше').click();button(p,'Пропустить').click()
 expect(p.get_by_role('heading',name='С чего начнём?')).to_be_visible()
 assert not p.get_by_text('0/0',exact=True).is_visible()
 assert not p.get_by_role('heading',name='План дня').is_visible()
 p.screenshot(path=str(out/'02-empty.png'),animations='disabled')
 p.get_by_role('navigation').get_by_role('button',name='Добавить задачу').click()
 field=p.get_by_label('Название задачи')
 expect(field).to_be_focused()
 focus=field.evaluate("(el)=>({size:parseFloat(getComputedStyle(el).fontSize),halo:getComputedStyle(el.closest('.te-title')).boxShadow})")
 assert focus['size']>=16 and 'rgba' in focus['halo'] and focus['halo']!='none',focus
 p.screenshot(path=str(out/'03-field-focus.png'),animations='disabled')
 field.fill('Черновик теста')
 button(p,'Дальше').click()
 expect(p.get_by_role('heading',name='Когда?')).to_be_visible()
 h=p.get_by_role('spinbutton',name='Часы');h.focus();h.press('ArrowUp')
 expect(h).to_have_attribute('aria-valuenow','1')
 assert p.locator('.te-wheel').evaluate("(el)=>getComputedStyle(el).boxShadow")!='none'
 p.screenshot(path=str(out/'04-time-wheel.png'),animations='disabled')
 button(p,'Назад').click();button(p,'Закрыть').click()
 create_task(p,'Доделать презентацию','19:30',6,'Открыть файл',icon='Презентация')
 expect(p.get_by_role('heading',name='Доделать презентацию')).to_be_visible()
 assert p.evaluate("document.fonts.check('16px KeepyMaterial') && document.fonts.check('900 19px KeepySolid')")
 expect(p.locator('.timeline .task-glyph')).to_have_text('\uE24B')
 p.screenshot(path=str(out/'05-today.png'),animations='disabled')
 button(p,'Начать').click()
 p.evaluate("""()=>{const k='keepi-ai.v1',s=JSON.parse(localStorage.getItem(k));
  s.focus.end=Date.now()+255000;s.focus.left=255000;localStorage.setItem(k,JSON.stringify(s));}""")
 p.reload();p.get_by_role('button',name='Развернуть фокус',exact=True).click()
 expect(p.get_by_text('Успеваешь?',exact=False)).to_be_visible()
 before=p.locator('.timer').inner_text()
 p.screenshot(path=str(out/'06-inline-check.png'),animations='disabled')
 button(p,'+5 мин').click()
 expect(button(p,'Успеваю')).to_have_count(0)
 after=p.locator('.timer').inner_text()
 minute=lambda s: int(s.split(':')[0])
 assert minute(after)>=minute(before)+4
 button(p,'Пауза').click();button(p,'Свернуть').click()
 profile(p);p.get_by_role('button',name='Тихие часы').click()
 sw=p.get_by_role('switch',name='Тихие часы')
 sw.focus();sw.press('Space');expect(sw).to_have_attribute('aria-checked','true')
 expect(p.get_by_label('Тихие часы с')).to_be_visible()
 button(p,'Показать пример в приложении').click()
 expect(p.get_by_role('dialog')).to_be_visible()
 p.keyboard.press('Escape');expect(p.get_by_role('dialog')).to_have_count(0)
 for width in (320,390,402):
  p.set_viewport_size({'width':width,'height':844})
  p.locator('.screen-stage').evaluate("(el)=>el.scrollWidth")
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
 assert not errors,errors
 print('PASS welcome, 402px design, input focus, arrows, icons, inline five-minute prompt, pause, Apple switch keyboard, 320/390/402 px, no JS errors.')
