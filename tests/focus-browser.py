"""A quick mobile pass through the actual planner with a deterministic local clock."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,create_task,button,profile

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='UTC')
 p=c.new_page(); p.set_default_timeout(6000)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.clock.install(time='2026-02-02T08:00:00Z')
 p.goto(sys.argv[1]);skip_intro(p)
 create_task(p,'Записать идею',duration=5)
 expect(p.locator('.plan-title .day-picker')).to_be_visible()
 expect(p.locator('.morning-action')).to_have_count(0)
 button(p,'Следующий день').click()
 expect(p.get_by_role('heading',name='3 февраля')).to_be_visible()
 button(p,'Предыдущий день').click()
 profile(p);button(p,'Команды Siri').click()
 p.get_by_role('switch',name='Команда настроена').click()
 button(p,'Назад').click()
 p.get_by_role('navigation').get_by_role('button',name='Сегодня').click()
 expect(p.locator('.morning-action')).to_be_visible()
 button(p,'Начать').click()
 expect(p.locator('.focus-adjust button')).to_have_count(4)
 expect(button(p,'−5 мин')).to_be_disabled()
 expect(button(p,'Успеваю')).to_have_count(0)
 before=p.locator('.focus-arc circle').first.get_attribute('stroke-dashoffset')
 p.clock.fast_forward(241000)
 expect(button(p,'Успеваю')).to_be_visible()
 assert p.locator('.orbit').evaluate('(el)=>getComputedStyle(el).transform')=='none'
 assert float(p.locator('.focus-arc circle').first.get_attribute('stroke-dashoffset'))<float(before)
 button(p,'+1 мин').click()
 expect(button(p,'Успеваю')).to_have_count(0)
 button(p,'Пауза').click()
 text=p.locator('.timer').inner_text()
 for label in ['+5 мин','−5 мин','−1 мин','+1 мин']:button(p,label).click()
 expect(p.locator('.timer')).to_have_text(text)
 button(p,'Свернуть').click()
 expect(p.locator('.task-line small')).to_have_text('6 мин')
 profile(p)
 p.locator('.profile-tiles .card').last.click()
 sample=p.locator('.screen-tone .row-label small').first
 first=sample.inner_text()
 p.clock.fast_forward(3000);expect(sample).to_have_text(first)
 p.clock.fast_forward(3200);expect(sample).not_to_have_text(first)
 assert sample.evaluate('(el)=>getComputedStyle(el).textOverflow')=='ellipsis'
 # A drag in the leftmost quarter of the screen returns to Profile.
 cdp=c.new_cdp_session(p)
 for kind,x in [('touchStart',40),('touchMove',120),('touchEnd',None)]:
  cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':195}]})
 expect(p.locator('.profile-tiles')).to_be_visible()
 p.clock.fast_forward(4*3600000)
 p.get_by_role('navigation').get_by_role('button',name='Сегодня').click()
 expect(p.locator('.morning-action')).to_have_count(0)
 assert not errors,errors
 print('PASS: morning toggle, noon cutoff, day arrows, stationary dial, 5-minute check, four buttons, pause, tone refresh, swipe back.')
