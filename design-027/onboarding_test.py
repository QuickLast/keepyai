from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,sys
w=int(sys.argv[2])
def snap(id):
 assert not errors,errors
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.screenshot(path=f"first-{w}-{id}.png",full_page=True,animations="disabled")
def click(id):p.locator('#'+id).click()
def field(k):return p.locator('[name='+k+']')
def save():p.locator('form button.main').click()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROME"))
 p=b.new_page(viewport={'width':w,'height':844},has_touch=True,is_mobile=w<900,timezone_id='Europe/Moscow',locale='ru-RU',reduced_motion='reduce' if w==320 else 'no-preference')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(3000)
 p.route('http**/*',lambda r:(errors.append(r.request.url),r.abort()))
 p.clock.set_fixed_time('2026-12-21T10:03:00Z')
 p.goto(Path(sys.argv[1]).resolve().as_uri())
 snap('start');click('dictate');expect(p.locator('#raw')).to_be_focused()
 p.locator('#raw').fill('Завтра помыть полы в час дня… нет, в три')
 click('next');expect(field("title")).to_have_value('Помыть полы');expect(field('date')).to_have_value('2026-12-22')
 expect(field('time')).to_have_value('15:00')
 for k in ('minutes','repeat','priority'):expect(field(k)).to_have_value('')
 snap('review')
 field('minutes').fill('40');field('repeat').select_option('week');field('priority').select_option('plan')
 save();snap('saved');expect(p.locator('#toPlan')).to_contain_text('завтра')
 click('remind');snap('remind');click('both');p.locator('summary').click();snap('permission');click('deny')
 expect(p.locator('#remind')).to_be_visible();click('remind');click('both');click('allow')
 expect(p.locator('main')).to_contain_text('14:45 и 15:00')
 click('toPlan');snap('tomorrow');click('prev');expect(p.locator('#item')).to_have_count(0)
 click('nextDay');click('item');expect(p.locator('main')).to_contain_text('Каждую неделю');click('back');click('personal')
 p.locator('.choice').nth(1).tap();p.locator('#sound').focus();p.keyboard.press('Space')
 expect(p.locator('#sound')).to_have_attribute('aria-checked','true')
 assert p.evaluate('[...document.images].every(i=>i.naturalWidth)')
 snap('personal');click('skip');click('personal');expect(p.locator('#sound')).to_have_attribute('aria-checked','false')
 p.reload();p.locator('#raw').fill('Сдать отчёт до пятницы');click('next')
 expect(field('date')).to_have_value('');expect(field("title")).to_have_value('Сдать отчёт до пятницы')
 save();expect(p.locator('#remind')).to_have_count(0);snap('undated');click('inbox');snap('inbox')
 click('today');expect(p.locator('#item')).to_contain_text('Сдать отчёт до пятницы')
 click('nextDay');expect(p.locator('#item')).to_have_count(0)
 click('find');click('item');click('edit');field('date').fill("2026-12-22");field("time").fill('00:05');save();click("remind")
 expect(p.locator("#early")).to_contain_text("21 декабря в 23:50")
 p.reload();p.evaluate("document.documentElement.style.fontSize='200%'")
 p.locator('#raw').fill('Отчёт в семь');click('next');expect(field('time')).to_have_value('')
 snap('200');assert not errors and not p.evaluate('localStorage.length'),errors
 print('PASS',w,'tomorrow, priority, repeat, both, denial, day navigation, sounds, skip, deadline, midnight, ambiguity, 200%')

